from fastapi import FastAPI, APIRouter, HTTPException, WebSocket, WebSocketDisconnect, BackgroundTasks
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import asyncio
import json
import httpx
from enum import Enum
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# API Keys
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')
MANYCHAT_API_KEY = os.environ.get('MANYCHAT_API_KEY', '')

# Create the main app
app = FastAPI(title="T-Smooth Productions API", version="1.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ==================== ENUMS ====================

class ProjectStatus(str, Enum):
    DRAFT = "draft"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    ARCHIVED = "archived"

class WorkflowStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"

class ChatbotStatus(str, Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    TRAINING = "training"

# ==================== MODELS ====================

class Project(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: Optional[str] = ""
    status: ProjectStatus = ProjectStatus.DRAFT
    tags: List[str] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = ""
    tags: List[str] = []

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    status: Optional[ProjectStatus] = None
    tags: Optional[List[str]] = None

# Workflow Models
class WorkflowTask(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    type: str  # "ai_task", "data_process", "notification", etc.
    config: Dict[str, Any] = {}
    dependencies: List[str] = []

class Workflow(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: Optional[str] = ""
    tasks: List[WorkflowTask] = []
    status: WorkflowStatus = WorkflowStatus.PENDING
    result: Optional[Dict[str, Any]] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    completed_at: Optional[datetime] = None

class WorkflowExecuteRequest(BaseModel):
    name: str
    prompt: str
    tasks: List[Dict[str, Any]] = []
    model: str = "claude-sonnet-4-20250514"

# Chatbot Models
class Chatbot(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: Optional[str] = ""
    platform: str = "manychat"
    welcome_message: str = "Hello! How can I help you today?"
    personality: str = "friendly and helpful"
    status: ChatbotStatus = ChatbotStatus.ACTIVE
    manychat_flow_id: Optional[str] = None
    conversation_count: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatbotCreate(BaseModel):
    name: str
    description: Optional[str] = ""
    welcome_message: str = "Hello! How can I help you today?"
    personality: str = "friendly and helpful"

class ChatbotMessage(BaseModel):
    chatbot_id: str
    user_message: str
    session_id: Optional[str] = None

class ChatbotResponse(BaseModel):
    response: str
    session_id: str
    conversation_id: str

# Conversation Model
class Conversation(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    chatbot_id: str
    session_id: str
    messages: List[Dict[str, str]] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Podcast Models
class Podcast(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    topic: str
    duration_minutes: int = 30
    script: Optional[str] = None
    outline: Optional[List[str]] = None
    host_style: str = "conversational"
    target_audience: str = "general"
    status: str = "draft"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PodcastGenerateRequest(BaseModel):
    title: str
    topic: str
    duration_minutes: int = 30
    host_style: str = "conversational"
    target_audience: str = "general"
    num_hosts: int = 2
    include_segments: List[str] = ["intro", "main_content", "qa", "outro"]

# Analytics Models
class AnalyticsEvent(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    event_type: str
    entity_type: str
    entity_id: str
    data: Dict[str, Any] = {}
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AnalyticsStats(BaseModel):
    total_projects: int
    total_workflows: int
    total_chatbots: int
    total_podcasts: int
    total_conversations: int
    total_streams: int
    total_deployments: int
    workflows_completed: int
    workflows_failed: int
    recent_activity: List[Dict[str, Any]]

# ==================== STREAMING MODELS ====================

class StreamPlatform(str, Enum):
    YOUTUBE = "youtube"
    TWITCH = "twitch"
    FACEBOOK = "facebook"
    TIKTOK = "tiktok"
    INSTAGRAM = "instagram"
    LINKEDIN = "linkedin"
    CUSTOM_RTMP = "custom_rtmp"

class StreamStatus(str, Enum):
    IDLE = "idle"
    CONNECTING = "connecting"
    LIVE = "live"
    ENDING = "ending"
    ENDED = "ended"
    ERROR = "error"

class StreamDestination(BaseModel):
    platform: StreamPlatform
    stream_key: Optional[str] = None
    rtmp_url: Optional[str] = None
    enabled: bool = True
    status: StreamStatus = StreamStatus.IDLE
    viewers: int = 0
    started_at: Optional[datetime] = None

class Stream(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: Optional[str] = ""
    destinations: List[StreamDestination] = []
    status: StreamStatus = StreamStatus.IDLE
    total_viewers: int = 0
    peak_viewers: int = 0
    duration_seconds: int = 0
    thumbnail_url: Optional[str] = None
    scheduled_at: Optional[datetime] = None
    started_at: Optional[datetime] = None
    ended_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StreamCreate(BaseModel):
    title: str
    description: Optional[str] = ""
    destinations: List[Dict[str, Any]] = []
    scheduled_at: Optional[datetime] = None

class StreamUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    destinations: Optional[List[Dict[str, Any]]] = None
    status: Optional[StreamStatus] = None

# ==================== DEPLOYMENT MODELS ====================

class DeploymentStatus(str, Enum):
    PENDING = "pending"
    BUILDING = "building"
    DEPLOYING = "deploying"
    RUNNING = "running"
    STOPPED = "stopped"
    FAILED = "failed"
    ROLLING_BACK = "rolling_back"

class DeploymentEnvironment(str, Enum):
    DEVELOPMENT = "development"
    STAGING = "staging"
    PRODUCTION = "production"

class ServiceHealth(BaseModel):
    name: str
    status: str  # healthy, degraded, unhealthy
    cpu_usage: float = 0.0
    memory_usage: float = 0.0
    response_time_ms: int = 0
    uptime_seconds: int = 0
    last_check: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Deployment(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    version: str
    environment: DeploymentEnvironment = DeploymentEnvironment.DEVELOPMENT
    status: DeploymentStatus = DeploymentStatus.PENDING
    services: List[ServiceHealth] = []
    replicas: int = 1
    target_replicas: int = 1
    cpu_limit: str = "500m"
    memory_limit: str = "512Mi"
    image: Optional[str] = None
    commit_sha: Optional[str] = None
    deployed_by: Optional[str] = None
    logs: List[str] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

class DeploymentCreate(BaseModel):
    name: str
    version: str
    environment: DeploymentEnvironment = DeploymentEnvironment.DEVELOPMENT
    replicas: int = 1
    cpu_limit: str = "500m"
    memory_limit: str = "512Mi"
    image: Optional[str] = None

class DeploymentAction(BaseModel):
    action: str  # start, stop, restart, scale, rollback
    replicas: Optional[int] = None
    target_version: Optional[str] = None

# ==================== WEBSOCKET MANAGER ====================

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}

    async def connect(self, websocket: WebSocket, client_id: str):
        await websocket.accept()
        self.active_connections[client_id] = websocket
        logger.info(f"Client {client_id} connected. Total connections: {len(self.active_connections)}")

    def disconnect(self, client_id: str):
        if client_id in self.active_connections:
            del self.active_connections[client_id]
            logger.info(f"Client {client_id} disconnected. Total connections: {len(self.active_connections)}")

    async def send_personal_message(self, message: dict, client_id: str):
        if client_id in self.active_connections:
            await self.active_connections[client_id].send_json(message)

    async def broadcast(self, message: dict):
        for connection in self.active_connections.values():
            try:
                await connection.send_json(message)
            except Exception as e:
                logger.error(f"Error broadcasting message: {e}")

manager = ConnectionManager()

# ==================== AI SERVICE ====================

async def call_claude_api(prompt: str, system_prompt: str = "", model: str = "claude-sonnet-4-20250514") -> str:
    """Call Claude API using Emergent LLM Key via emergentintegrations"""
    try:
        session_id = str(uuid.uuid4())
        system_msg = system_prompt if system_prompt else "You are a helpful AI assistant for T-Smooth Productions, specializing in content creation, podcasts, and workflow automation."
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=session_id,
            system_message=system_msg
        ).with_model("anthropic", model)
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        return response
    except Exception as e:
        logger.error(f"Error calling Claude API: {e}")
        return f"Error: {str(e)}"

# ==================== MANYCHAT SERVICE (MOCKED) ====================

class ManyChatService:
    """ManyChat integration service - MOCKED implementation"""
    
    def __init__(self, api_key: str):
        self.api_key = api_key
        self.is_mock = api_key == "MOCK_KEY_REPLACE_LATER" or not api_key
        self.base_url = "https://api.manychat.com"
    
    async def create_flow(self, name: str, welcome_message: str) -> Dict[str, Any]:
        """Create a new ManyChat flow"""
        if self.is_mock:
            logger.info(f"[MOCK] Creating ManyChat flow: {name}")
            return {
                "flow_id": f"mock_flow_{uuid.uuid4().hex[:8]}",
                "name": name,
                "status": "active",
                "mock": True
            }
        
        # Real implementation would call ManyChat API
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{self.base_url}/fb/sending/sendFlow",
                headers={"Authorization": f"Bearer {self.api_key}"},
                json={"name": name, "welcome_message": welcome_message}
            )
            return response.json()
    
    async def send_message(self, subscriber_id: str, message: str) -> Dict[str, Any]:
        """Send a message to a ManyChat subscriber"""
        if self.is_mock:
            logger.info(f"[MOCK] Sending message to {subscriber_id}: {message[:50]}...")
            return {
                "success": True,
                "message_id": f"mock_msg_{uuid.uuid4().hex[:8]}",
                "mock": True
            }
        
        # Real implementation
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{self.base_url}/fb/sending/sendContent",
                headers={"Authorization": f"Bearer {self.api_key}"},
                json={
                    "subscriber_id": subscriber_id,
                    "data": {"version": "v2", "content": {"type": "text", "text": message}}
                }
            )
            return response.json()

manychat_service = ManyChatService(MANYCHAT_API_KEY)

# ==================== HELPER FUNCTIONS ====================

def serialize_datetime(obj: Any) -> Any:
    """Recursively convert datetime objects to ISO strings"""
    if isinstance(obj, datetime):
        return obj.isoformat()
    elif isinstance(obj, dict):
        return {k: serialize_datetime(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [serialize_datetime(item) for item in obj]
    return obj

async def log_analytics_event(event_type: str, entity_type: str, entity_id: str, data: Dict = None):
    """Log an analytics event"""
    event = AnalyticsEvent(
        event_type=event_type,
        entity_type=entity_type,
        entity_id=entity_id,
        data=data or {}
    )
    doc = serialize_datetime(event.model_dump())
    await db.analytics_events.insert_one(doc)

# ==================== API ROUTES ====================

@api_router.get("/")
async def root():
    return {"message": "T-Smooth Productions API", "version": "1.0.0", "status": "operational"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

# ==================== PROJECT ROUTES ====================

@api_router.get("/projects", response_model=List[Project])
async def get_projects(status: Optional[ProjectStatus] = None, limit: int = 100):
    """Get all projects with optional status filter"""
    query = {}
    if status:
        query["status"] = status.value
    
    projects = await db.projects.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    
    for project in projects:
        for field in ['created_at', 'updated_at']:
            if isinstance(project.get(field), str):
                project[field] = datetime.fromisoformat(project[field])
    
    return projects

@api_router.get("/projects/{project_id}", response_model=Project)
async def get_project(project_id: str):
    """Get a single project by ID"""
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    for field in ['created_at', 'updated_at']:
        if isinstance(project.get(field), str):
            project[field] = datetime.fromisoformat(project[field])
    
    return project

@api_router.post("/projects", response_model=Project)
async def create_project(project_input: ProjectCreate):
    """Create a new project"""
    project = Project(**project_input.model_dump())
    doc = serialize_datetime(project.model_dump())
    await db.projects.insert_one(doc)
    
    await log_analytics_event("created", "project", project.id)
    await manager.broadcast({"type": "project_created", "data": doc})
    
    return project

@api_router.put("/projects/{project_id}", response_model=Project)
async def update_project(project_id: str, project_update: ProjectUpdate):
    """Update a project"""
    existing = await db.projects.find_one({"id": project_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Project not found")
    
    update_data = {k: v for k, v in project_update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.projects.update_one({"id": project_id}, {"$set": update_data})
    
    updated = await db.projects.find_one({"id": project_id}, {"_id": 0})
    await log_analytics_event("updated", "project", project_id, update_data)
    await manager.broadcast({"type": "project_updated", "data": serialize_datetime(updated)})
    
    return updated

@api_router.delete("/projects/{project_id}")
async def delete_project(project_id: str):
    """Delete a project"""
    result = await db.projects.delete_one({"id": project_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")
    
    await log_analytics_event("deleted", "project", project_id)
    await manager.broadcast({"type": "project_deleted", "data": {"id": project_id}})
    
    return {"message": "Project deleted successfully"}

# ==================== WORKFLOW ROUTES ====================

@api_router.post("/workflow/execute")
async def execute_workflow(request: WorkflowExecuteRequest, background_tasks: BackgroundTasks):
    """Execute an AI workflow"""
    workflow = Workflow(
        name=request.name,
        description=f"AI workflow for: {request.prompt[:100]}",
        status=WorkflowStatus.RUNNING
    )
    
    doc = serialize_datetime(workflow.model_dump())
    await db.workflows.insert_one(doc)
    
    # Broadcast workflow started
    await manager.broadcast({"type": "workflow_started", "data": {"id": workflow.id, "name": workflow.name}})
    
    # Execute workflow in background
    background_tasks.add_task(process_workflow, workflow.id, request.prompt, request.model)
    
    return {
        "workflow_id": workflow.id,
        "status": "running",
        "message": "Workflow execution started"
    }

async def process_workflow(workflow_id: str, prompt: str, model: str):
    """Background task to process workflow"""
    try:
        # Call Claude API
        system_prompt = """You are an AI workflow orchestrator for T-Smooth Productions. 
        Process the user's request and provide structured output with clear steps and results.
        Format your response as a detailed action plan with numbered steps."""
        
        result = await call_claude_api(prompt, system_prompt, model)
        
        # Update workflow with result
        await db.workflows.update_one(
            {"id": workflow_id},
            {
                "$set": {
                    "status": WorkflowStatus.COMPLETED.value,
                    "result": {"output": result, "model": model},
                    "completed_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        await log_analytics_event("completed", "workflow", workflow_id, {"success": True})
        await manager.broadcast({
            "type": "workflow_completed",
            "data": {"id": workflow_id, "status": "completed", "result": result[:500]}
        })
        
    except Exception as e:
        logger.error(f"Workflow {workflow_id} failed: {e}")
        await db.workflows.update_one(
            {"id": workflow_id},
            {"$set": {"status": WorkflowStatus.FAILED.value, "result": {"error": str(e)}}}
        )
        await manager.broadcast({
            "type": "workflow_failed",
            "data": {"id": workflow_id, "error": str(e)}
        })

@api_router.get("/workflow/{workflow_id}")
async def get_workflow(workflow_id: str):
    """Get workflow status and result"""
    workflow = await db.workflows.find_one({"id": workflow_id}, {"_id": 0})
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return workflow

@api_router.get("/workflows", response_model=List[Dict])
async def get_workflows(status: Optional[WorkflowStatus] = None, limit: int = 50):
    """Get all workflows"""
    query = {}
    if status:
        query["status"] = status.value
    
    workflows = await db.workflows.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return workflows

# ==================== CHATBOT ROUTES ====================

@api_router.post("/chatbot/create", response_model=Chatbot)
async def create_chatbot(chatbot_input: ChatbotCreate):
    """Create a new chatbot with ManyChat integration"""
    chatbot = Chatbot(**chatbot_input.model_dump())
    
    # Create ManyChat flow (mocked if no real key)
    manychat_result = await manychat_service.create_flow(
        chatbot.name,
        chatbot.welcome_message
    )
    chatbot.manychat_flow_id = manychat_result.get("flow_id")
    
    doc = serialize_datetime(chatbot.model_dump())
    await db.chatbots.insert_one(doc)
    
    await log_analytics_event("created", "chatbot", chatbot.id)
    await manager.broadcast({"type": "chatbot_created", "data": doc})
    
    return chatbot

@api_router.post("/chatbot/message", response_model=ChatbotResponse)
async def chatbot_message(message: ChatbotMessage):
    """Send a message to a chatbot and get AI response"""
    # Get chatbot
    chatbot = await db.chatbots.find_one({"id": message.chatbot_id}, {"_id": 0})
    if not chatbot:
        raise HTTPException(status_code=404, detail="Chatbot not found")
    
    # Get or create session
    session_id = message.session_id or str(uuid.uuid4())
    
    # Get existing conversation or create new one
    conversation = await db.conversations.find_one({
        "chatbot_id": message.chatbot_id,
        "session_id": session_id
    }, {"_id": 0})
    
    if not conversation:
        conversation = Conversation(
            chatbot_id=message.chatbot_id,
            session_id=session_id,
            messages=[]
        )
        await db.conversations.insert_one(serialize_datetime(conversation.model_dump()))
    
    # Build conversation history for context
    history = conversation.get("messages", []) if isinstance(conversation, dict) else conversation.messages
    history_text = "\n".join([f"{m['role']}: {m['content']}" for m in history[-10:]])
    
    # Generate AI response
    system_prompt = f"""You are a chatbot named "{chatbot['name']}" with a {chatbot['personality']} personality.
    {chatbot.get('description', '')}
    
    Previous conversation:
    {history_text}
    
    Respond naturally and helpfully to the user's message."""
    
    ai_response = await call_claude_api(message.user_message, system_prompt)
    
    # Update conversation
    new_messages = [
        {"role": "user", "content": message.user_message},
        {"role": "assistant", "content": ai_response}
    ]
    
    await db.conversations.update_one(
        {"chatbot_id": message.chatbot_id, "session_id": session_id},
        {
            "$push": {"messages": {"$each": new_messages}},
            "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
        }
    )
    
    # Update chatbot conversation count
    await db.chatbots.update_one(
        {"id": message.chatbot_id},
        {"$inc": {"conversation_count": 1}}
    )
    
    conversation_doc = await db.conversations.find_one({
        "chatbot_id": message.chatbot_id,
        "session_id": session_id
    }, {"_id": 0})
    
    return ChatbotResponse(
        response=ai_response,
        session_id=session_id,
        conversation_id=conversation_doc["id"]
    )

@api_router.get("/chatbots", response_model=List[Chatbot])
async def get_chatbots():
    """Get all chatbots"""
    chatbots = await db.chatbots.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    for chatbot in chatbots:
        if isinstance(chatbot.get('created_at'), str):
            chatbot['created_at'] = datetime.fromisoformat(chatbot['created_at'])
    
    return chatbots

@api_router.get("/chatbot/{chatbot_id}", response_model=Chatbot)
async def get_chatbot(chatbot_id: str):
    """Get a single chatbot"""
    chatbot = await db.chatbots.find_one({"id": chatbot_id}, {"_id": 0})
    if not chatbot:
        raise HTTPException(status_code=404, detail="Chatbot not found")
    return chatbot

@api_router.get("/chatbot/{chatbot_id}/conversations")
async def get_chatbot_conversations(chatbot_id: str, limit: int = 50):
    """Get conversations for a chatbot"""
    conversations = await db.conversations.find(
        {"chatbot_id": chatbot_id},
        {"_id": 0}
    ).sort("updated_at", -1).limit(limit).to_list(limit)
    
    return conversations

# ==================== PODCAST ROUTES ====================

@api_router.post("/podcast/generate", response_model=Podcast)
async def generate_podcast(request: PodcastGenerateRequest, background_tasks: BackgroundTasks):
    """Generate a podcast script with AI"""
    podcast = Podcast(
        title=request.title,
        topic=request.topic,
        duration_minutes=request.duration_minutes,
        host_style=request.host_style,
        target_audience=request.target_audience,
        status="generating"
    )
    
    doc = serialize_datetime(podcast.model_dump())
    await db.podcasts.insert_one(doc)
    
    # Generate script in background
    background_tasks.add_task(generate_podcast_script, podcast.id, request)
    
    await manager.broadcast({"type": "podcast_started", "data": {"id": podcast.id, "title": podcast.title}})
    
    return podcast

async def generate_podcast_script(podcast_id: str, request: PodcastGenerateRequest):
    """Background task to generate podcast script"""
    try:
        system_prompt = f"""You are a professional podcast script writer. Create an engaging, 
        {request.host_style} podcast script for {request.num_hosts} host(s) targeting {request.target_audience}.
        
        The podcast should be approximately {request.duration_minutes} minutes long.
        Include the following segments: {', '.join(request.include_segments)}
        
        Format the script with:
        - Clear speaker labels (HOST 1:, HOST 2:, etc.)
        - [MUSIC] and [SFX] cues where appropriate
        - Natural dialogue with conversational flow
        - Engaging hooks and transitions"""
        
        prompt = f"""Create a complete podcast script for:
        Title: {request.title}
        Topic: {request.topic}
        
        Make it informative, engaging, and professionally structured."""
        
        script = await call_claude_api(prompt, system_prompt)
        
        # Generate outline
        outline_prompt = f"Create a brief bullet-point outline for a podcast about: {request.topic}"
        outline_response = await call_claude_api(outline_prompt)
        outline = [line.strip() for line in outline_response.split('\n') if line.strip() and line.strip().startswith(('-', '•', '*'))]
        
        # Update podcast
        await db.podcasts.update_one(
            {"id": podcast_id},
            {
                "$set": {
                    "script": script,
                    "outline": outline[:10],
                    "status": "completed"
                }
            }
        )
        
        await log_analytics_event("completed", "podcast", podcast_id, {"success": True})
        await manager.broadcast({
            "type": "podcast_completed",
            "data": {"id": podcast_id, "status": "completed"}
        })
        
    except Exception as e:
        logger.error(f"Podcast generation failed: {e}")
        await db.podcasts.update_one(
            {"id": podcast_id},
            {"$set": {"status": "failed"}}
        )
        await manager.broadcast({
            "type": "podcast_failed",
            "data": {"id": podcast_id, "error": str(e)}
        })

@api_router.get("/podcasts", response_model=List[Podcast])
async def get_podcasts(limit: int = 50):
    """Get all podcasts"""
    podcasts = await db.podcasts.find({}, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    
    for podcast in podcasts:
        if isinstance(podcast.get('created_at'), str):
            podcast['created_at'] = datetime.fromisoformat(podcast['created_at'])
    
    return podcasts

@api_router.get("/podcast/{podcast_id}", response_model=Podcast)
async def get_podcast(podcast_id: str):
    """Get a single podcast"""
    podcast = await db.podcasts.find_one({"id": podcast_id}, {"_id": 0})
    if not podcast:
        raise HTTPException(status_code=404, detail="Podcast not found")
    return podcast

# ==================== ANALYTICS ROUTES ====================

@api_router.get("/analytics/stats", response_model=AnalyticsStats)
async def get_analytics_stats():
    """Get platform analytics statistics"""
    # Count totals
    total_projects = await db.projects.count_documents({})
    total_workflows = await db.workflows.count_documents({})
    total_chatbots = await db.chatbots.count_documents({})
    total_podcasts = await db.podcasts.count_documents({})
    total_conversations = await db.conversations.count_documents({})
    
    workflows_completed = await db.workflows.count_documents({"status": "completed"})
    workflows_failed = await db.workflows.count_documents({"status": "failed"})
    
    # Get recent activity
    recent_events = await db.analytics_events.find(
        {},
        {"_id": 0}
    ).sort("timestamp", -1).limit(20).to_list(20)
    
    return AnalyticsStats(
        total_projects=total_projects,
        total_workflows=total_workflows,
        total_chatbots=total_chatbots,
        total_podcasts=total_podcasts,
        total_conversations=total_conversations,
        total_streams=await db.streams.count_documents({}),
        total_deployments=await db.deployments.count_documents({}),
        workflows_completed=workflows_completed,
        workflows_failed=workflows_failed,
        recent_activity=recent_events
    )

@api_router.get("/analytics/events")
async def get_analytics_events(
    event_type: Optional[str] = None,
    entity_type: Optional[str] = None,
    limit: int = 100
):
    """Get analytics events with filters"""
    query = {}
    if event_type:
        query["event_type"] = event_type
    if entity_type:
        query["entity_type"] = entity_type
    
    events = await db.analytics_events.find(query, {"_id": 0}).sort("timestamp", -1).limit(limit).to_list(limit)
    return events

# ==================== WEBSOCKET ENDPOINT ====================

@app.websocket("/ws/{client_id}")
async def websocket_endpoint(websocket: WebSocket, client_id: str):
    """WebSocket endpoint for real-time updates"""
    await manager.connect(websocket, client_id)
    try:
        while True:
            data = await websocket.receive_text()
            # Echo back or process commands
            message = json.loads(data)
            if message.get("type") == "ping":
                await manager.send_personal_message({"type": "pong"}, client_id)
            elif message.get("type") == "subscribe":
                await manager.send_personal_message({
                    "type": "subscribed",
                    "channel": message.get("channel", "all")
                }, client_id)
    except WebSocketDisconnect:
        manager.disconnect(client_id)

# ==================== AUTH PLACEHOLDER ====================

@api_router.post("/auth/login")
async def login_placeholder():
    """Placeholder for authentication - to be implemented later"""
    return {
        "message": "Authentication will be implemented later",
        "status": "placeholder",
        "token": "placeholder_token"
    }

# ==================== INCLUDE ROUTER ====================

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_event():
    """Initialize database indexes on startup"""
    logger.info("T-Smooth Productions API starting up...")
    
    # Create indexes for better query performance
    await db.projects.create_index("id", unique=True)
    await db.projects.create_index("status")
    await db.workflows.create_index("id", unique=True)
    await db.workflows.create_index("status")
    await db.chatbots.create_index("id", unique=True)
    await db.podcasts.create_index("id", unique=True)
    await db.conversations.create_index([("chatbot_id", 1), ("session_id", 1)])
    await db.analytics_events.create_index("timestamp")
    
    logger.info("Database indexes created successfully")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
    logger.info("Database connection closed")
