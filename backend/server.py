from fastapi import FastAPI, APIRouter, HTTPException, WebSocket, WebSocketDisconnect, BackgroundTasks, Request
from fastapi.responses import HTMLResponse, StreamingResponse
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
import hashlib
import hmac
import base64
import io
import qrcode
from Crypto.Cipher import AES
from Crypto.Random import get_random_bytes
from Crypto.Protocol.KDF import scrypt

# Emergent LLM integration
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'seewhy_live')]

# API Keys
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')
STRIPE_SECRET_KEY = os.environ.get('STRIPE_SECRET_KEY', 'MOCK_KEY')
GOOGLE_TRANSLATE_KEY = os.environ.get('GOOGLE_TRANSLATE_KEY', 'MOCK_KEY')
WISPRFLOW_KEY = os.environ.get('WISPRFLOW_KEY', 'MOCK_KEY')
VAULT_MASTER_KEY = os.environ.get('VAULT_MASTER_KEY', get_random_bytes(32).hex())

# Create the main app
app = FastAPI(title="SeeWhy LIVE API", version="2.0.0", description="Ultimate Streaming Platform")

# Create router with /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ==================== ENUMS ====================

class UserTier(str, Enum):
    FREE = "free"
    SILVER = "silver"
    GOLD = "gold"
    PLATINUM = "platinum"

class StreamStatus(str, Enum):
    IDLE = "idle"
    CONNECTING = "connecting"
    LIVE = "live"
    ENDING = "ending"
    ENDED = "ended"

class PanelRole(str, Enum):
    HOST = "host"
    CO_HOST = "co_host"
    GUEST = "guest"
    AUDIENCE = "audience"

class ModerationSeverity(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"

class WebhookEvent(str, Enum):
    STREAM_STARTED = "stream.started"
    STREAM_ENDED = "stream.ended"
    PANEL_GUEST_JOINED = "panel.guest_joined"
    PANEL_GUEST_LEFT = "panel.guest_left"
    SUBSCRIPTION_CREATED = "subscription.created"
    SUBSCRIPTION_CANCELLED = "subscription.cancelled"
    PAYMENT_RECEIVED = "payment.received"
    MODERATION_ACTION = "moderation.action"

# ==================== PRICING CONFIG ====================

TIER_PRICING = {
    "free": {"price": 0, "features": {"max_resolution": "480p", "panel_guests": 0, "rtmp_destinations": 0, "ads": True}},
    "silver": {"price": 4.99, "features": {"max_resolution": "720p", "panel_guests": 2, "rtmp_destinations": 1, "ads": False}},
    "gold": {"price": 14.99, "features": {"max_resolution": "1080p", "panel_guests": 5, "rtmp_destinations": 3, "ads": False}},
    "platinum": {"price": 49.99, "features": {"max_resolution": "4K", "panel_guests": 20, "rtmp_destinations": 5, "ads": False}}
}

PLATFORM_FEE = 0.10  # 10% to platform
CREATOR_SPLIT = 0.90  # 90% to creator

# ==================== SWANYTHREE VAULT PRO ====================

class VaultPro:
    """Encrypted API Key Management System"""
    
    def __init__(self, master_key: str):
        self.master_key = bytes.fromhex(master_key)
    
    def encrypt(self, plaintext: str) -> str:
        """Encrypt with AES-256-GCM"""
        salt = get_random_bytes(32)
        key = scrypt(self.master_key, salt, 32, N=2**14, r=8, p=1)
        cipher = AES.new(key, AES.MODE_GCM)
        ciphertext, tag = cipher.encrypt_and_digest(plaintext.encode())
        
        # Format: salt + nonce + tag + ciphertext
        encrypted = salt + cipher.nonce + tag + ciphertext
        return base64.b64encode(encrypted).decode()
    
    def decrypt(self, encrypted: str) -> str:
        """Decrypt AES-256-GCM encrypted data"""
        try:
            data = base64.b64decode(encrypted)
            salt = data[:32]
            nonce = data[32:48]
            tag = data[48:64]
            ciphertext = data[64:]
            
            key = scrypt(self.master_key, salt, 32, N=2**14, r=8, p=1)
            cipher = AES.new(key, AES.MODE_GCM, nonce=nonce)
            plaintext = cipher.decrypt_and_verify(ciphertext, tag)
            return plaintext.decode()
        except Exception as e:
            logger.error(f"Decryption failed: {e}")
            raise HTTPException(status_code=500, detail="Decryption failed")
    
    async def store_key(self, service: str, api_key: str, user_id: str) -> str:
        """Store encrypted API key"""
        encrypted = self.encrypt(api_key)
        key_id = str(uuid.uuid4())
        
        await db.vault_secrets.insert_one({
            "id": key_id,
            "user_id": user_id,
            "service": service,
            "ciphertext": encrypted,
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        
        return key_id
    
    async def get_key(self, key_id: str, user_id: str) -> str:
        """Retrieve and decrypt API key"""
        secret = await db.vault_secrets.find_one({"id": key_id, "user_id": user_id})
        if not secret:
            raise HTTPException(status_code=404, detail="Secret not found")
        return self.decrypt(secret["ciphertext"])

vault = VaultPro(VAULT_MASTER_KEY)

# ==================== AI TOOLS WRAPPER PRO ====================

class AIToolsWrapper:
    """LLMLingua + OpenRouter Integration"""
    
    def __init__(self, api_key: str):
        self.api_key = api_key
        self.compression_enabled = True
    
    async def chat(self, messages: List[Dict], compress: bool = False, model: str = "claude-sonnet-4-20250514") -> str:
        """Send chat with optional LLMLingua compression"""
        try:
            # Simulate LLMLingua compression (50% token reduction)
            if compress and len(messages) > 2:
                context = "\n".join([m.get("content", "") for m in messages[:-1]])
                # Simplified compression simulation
                compressed = " ".join(context.split()[:len(context.split())//2])
                messages = [
                    {"role": "system", "content": compressed},
                    messages[-1]
                ]
                logger.info("LLMLingua compressed context by ~50%")
            
            session_id = str(uuid.uuid4())
            system_msg = messages[0].get("content", "") if messages and messages[0].get("role") == "system" else ""
            user_msg = messages[-1].get("content", "") if messages else ""
            
            chat = LlmChat(
                api_key=self.api_key,
                session_id=session_id,
                system_message=system_msg
            ).with_model("anthropic", model)
            
            response = await chat.send_message(UserMessage(text=user_msg))
            return response
        except Exception as e:
            logger.error(f"AI Tools error: {e}")
            return f"Error: {str(e)}"

ai_tools = AIToolsWrapper(EMERGENT_LLM_KEY)

# ==================== SWANYBOT PRO ULTIMATE ====================

class SwanyBotPro:
    """AI Moderation & Chat Assistant"""
    
    def __init__(self, ai_tools: AIToolsWrapper):
        self.ai_tools = ai_tools
    
    async def moderate_content(self, content: str, user_id: str) -> Dict[str, Any]:
        """AI-powered content moderation"""
        system_prompt = """You are SwanyBot Pro, an AI content moderator. 
Analyze the content and flag: hate speech, violence, sexual content, spam, PII (personal info).
Return JSON only: {"flagged": boolean, "severity": "low"|"medium"|"high", "categories": [], "reasoning": string}"""
        
        response = await self.ai_tools.chat([
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": f"Moderate this: {content}"}
        ])
        
        try:
            # Extract JSON from response
            import re
            json_match = re.search(r'\{.*\}', response, re.DOTALL)
            if json_match:
                result = json.loads(json_match.group())
            else:
                result = {"flagged": False, "severity": "low", "categories": [], "reasoning": "No issues found"}
        except Exception:
            result = {"flagged": False, "severity": "low", "categories": [], "reasoning": response}
        
        # Log moderation event
        await db.moderation_logs.insert_one({
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "content": content[:500],
            "result": result,
            "timestamp": datetime.now(timezone.utc).isoformat()
        })
        
        return result
    
    async def chat_response(self, stream_id: str, question: str, recent_chat: List[str]) -> str:
        """Generate helpful chat response"""
        context = "\n".join(recent_chat[-20:]) if recent_chat else "No recent chat"
        
        response = await self.ai_tools.chat([
            {"role": "system", "content": f"""You're SwanyBot, the helpful AI assistant for SeeWhy LIVE streams.
Recent chat: {context}

Be friendly, concise (under 200 chars), and promote positive interaction. Help viewers with questions about the stream."""},
            {"role": "user", "content": question}
        ])
        
        return response[:200]  # Limit response length

swanybot = SwanyBotPro(ai_tools)

# ==================== TRANSLATION SERVICE ====================

class TranslationService:
    """Google Translate + Wisprflow Integration (MOCKED)"""
    
    SUPPORTED_LANGUAGES = ["en", "es", "fr", "de", "it", "pt", "ru", "zh", "ja", "ko", "ar", "hi", "tr", "nl", "pl", "vi", "th", "id"]
    
    async def detect_language(self, text: str) -> str:
        """Detect language of text (simplified)"""
        # Simple detection based on character sets
        if any('\u4e00' <= c <= '\u9fff' for c in text):
            return "zh"
        if any('\u3040' <= c <= '\u309f' for c in text):
            return "ja"
        if any('\uac00' <= c <= '\ud7af' for c in text):
            return "ko"
        if any('\u0600' <= c <= '\u06ff' for c in text):
            return "ar"
        return "en"
    
    async def translate(self, text: str, target_lang: str, source_lang: str = "auto") -> Dict[str, Any]:
        """Translate text (MOCKED - replace with Google Translate API)"""
        if GOOGLE_TRANSLATE_KEY == "MOCK_KEY":
            # Mock translation - in production, use Google Cloud Translate
            return {
                "original": text,
                "translated": f"[{target_lang.upper()}] {text}",
                "source_language": source_lang if source_lang != "auto" else await self.detect_language(text),
                "target_language": target_lang,
                "mock": True
            }
        
        # Real Google Translate implementation would go here
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://translation.googleapis.com/language/translate/v2",
                params={"key": GOOGLE_TRANSLATE_KEY},
                json={"q": text, "target": target_lang, "source": source_lang if source_lang != "auto" else None}
            )
            data = response.json()
            return {
                "original": text,
                "translated": data["data"]["translations"][0]["translatedText"],
                "source_language": data["data"]["translations"][0].get("detectedSourceLanguage", source_lang),
                "target_language": target_lang
            }
    
    async def transcribe_audio(self, audio_data: bytes, language: str = "auto") -> Dict[str, Any]:
        """Transcribe audio using Wisprflow (MOCKED)"""
        if WISPRFLOW_KEY == "MOCK_KEY":
            return {
                "text": "[MOCK TRANSCRIPTION] Audio content here",
                "language": language if language != "auto" else "en",
                "confidence": 0.95,
                "mock": True
            }
        
        # Real Wisprflow implementation would go here
        return {"text": "", "language": language, "confidence": 0}

translation_service = TranslationService()

# ==================== MODELS ====================

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    username: str
    tier: UserTier = UserTier.FREE
    preferred_language: str = "en"
    stripe_customer_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Creator(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    display_name: str
    bio: Optional[str] = ""
    stripe_account_id: Optional[str] = None
    paypal_username: Optional[str] = None
    cashapp_tag: Optional[str] = None
    venmo_username: Optional[str] = None
    total_earnings_cents: int = 0
    subscriber_count: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Stream(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    creator_id: str
    title: str
    description: Optional[str] = ""
    stream_key: Optional[str] = None
    status: StreamStatus = StreamStatus.IDLE
    panel_mode: bool = False
    max_panelists: int = 20
    viewer_count: int = 0
    peak_viewer_count: int = 0
    chat_enabled: bool = True
    multilingual_chat: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    started_at: Optional[datetime] = None
    ended_at: Optional[datetime] = None

class PanelMember(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    stream_id: str
    user_id: str
    username: str
    role: PanelRole = PanelRole.GUEST
    rtmp_destinations: List[Dict[str, Any]] = []
    is_muted: bool = False
    is_video_on: bool = True
    joined_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class RTMPDestination(BaseModel):
    platform: str  # youtube, twitch, facebook, tiktok, custom
    rtmp_url: str
    stream_key_encrypted: Optional[str] = None
    enabled: bool = True
    status: str = "idle"
    viewers: int = 0

class WatchParty(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    stream_id: str
    host_id: str
    name: str
    max_participants: int = 50
    sync_tolerance_ms: int = 500
    participants: List[str] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatMessage(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    stream_id: str
    user_id: str
    username: str
    message: str
    original_language: str = "en"
    translations: Dict[str, str] = {}
    is_moderated: bool = False
    moderation_result: Optional[Dict] = None
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Subscription(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    creator_id: str
    tier: UserTier
    status: str = "active"
    gross_amount_cents: int
    platform_fee_cents: int
    creator_payout_cents: int
    stripe_subscription_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    expires_at: Optional[datetime] = None

class Payment(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    creator_id: str
    type: str  # subscription, unlock, tip
    gross_amount_cents: int
    platform_fee_cents: int
    creator_payout_cents: int
    status: str = "completed"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Webhook(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    creator_id: str
    url: str
    events: List[str] = []
    secret: str = Field(default_factory=lambda: hashlib.sha256(get_random_bytes(32)).hexdigest())
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CustomLink(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    creator_id: str
    short_code: str
    long_url: str
    link_type: str  # stream, profile, payment
    target_id: str
    click_count: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class EmbedSession(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    stream_id: str
    viewer_id: Optional[str] = None
    watch_time_seconds: int = 0
    preview_expired: bool = False
    unlocked: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# ==================== REQUEST MODELS ====================

class CreateStreamRequest(BaseModel):
    title: str
    description: Optional[str] = ""
    panel_mode: bool = False

class JoinPanelRequest(BaseModel):
    stream_id: str
    username: str
    role: PanelRole = PanelRole.GUEST

class AddRTMPDestinationRequest(BaseModel):
    panel_member_id: str
    platform: str
    rtmp_url: str
    stream_key: str

class CreateWatchPartyRequest(BaseModel):
    stream_id: str
    name: str
    max_participants: int = 50

class SendChatRequest(BaseModel):
    stream_id: str
    message: str
    username: str

class SubscribeRequest(BaseModel):
    creator_id: str
    tier: UserTier

class CreateWebhookRequest(BaseModel):
    url: str
    events: List[str]

class GenerateLinkRequest(BaseModel):
    link_type: str  # stream, profile, payment
    target_id: str

class UnlockStreamRequest(BaseModel):
    stream_id: str
    payment_method: str = "stripe"  # stripe, paypal, cashapp, venmo

class StoreSecretRequest(BaseModel):
    service: str
    api_key: str

# ==================== WEBSOCKET MANAGER ====================

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, Dict[str, WebSocket]] = {}  # room_id -> {client_id: websocket}
        self.watch_party_sync: Dict[str, Dict] = {}  # party_id -> sync_state
    
    async def connect(self, websocket: WebSocket, room_id: str, client_id: str):
        await websocket.accept()
        if room_id not in self.active_connections:
            self.active_connections[room_id] = {}
        self.active_connections[room_id][client_id] = websocket
        logger.info(f"Client {client_id} joined room {room_id}")
    
    def disconnect(self, room_id: str, client_id: str):
        if room_id in self.active_connections:
            self.active_connections[room_id].pop(client_id, None)
            if not self.active_connections[room_id]:
                del self.active_connections[room_id]
    
    async def broadcast_to_room(self, room_id: str, message: dict):
        if room_id in self.active_connections:
            for ws in self.active_connections[room_id].values():
                try:
                    await ws.send_json(message)
                except Exception:
                    pass
    
    async def send_sync_packet(self, party_id: str, video_timestamp: float):
        """Send watch party sync packet"""
        packet = {
            "type": "sync:packet",
            "party_id": party_id,
            "server_time": datetime.now(timezone.utc).timestamp() * 1000,
            "video_timestamp": video_timestamp
        }
        await self.broadcast_to_room(f"watchparty:{party_id}", packet)

manager = ConnectionManager()

# ==================== WEBHOOK SERVICE ====================

class WebhookService:
    async def trigger(self, event: str, creator_id: str, payload: Dict[str, Any]):
        """Trigger webhooks for an event"""
        webhooks = await db.webhooks.find({
            "creator_id": creator_id,
            "is_active": True,
            "events": event
        }).to_list(100)
        
        for webhook in webhooks:
            try:
                body = json.dumps({
                    "event": event,
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                    "data": payload
                })
                
                signature = hmac.new(
                    webhook["secret"].encode(),
                    body.encode(),
                    hashlib.sha256
                ).hexdigest()
                
                async with httpx.AsyncClient(timeout=10) as client:
                    await client.post(
                        webhook["url"],
                        content=body,
                        headers={
                            "Content-Type": "application/json",
                            "X-SeeWhy-Signature": signature,
                            "X-SeeWhy-Event": event
                        }
                    )
                
                logger.info(f"Webhook triggered: {event} -> {webhook['url']}")
            except Exception as e:
                logger.error(f"Webhook failed: {e}")

webhook_service = WebhookService()

# ==================== PAYMENT SERVICE (MOCKED) ====================

class PaymentService:
    """Stripe Connect Integration with 90/10 split (MOCKED)"""
    
    def calculate_split(self, gross_cents: int) -> Dict[str, int]:
        platform_fee = int(gross_cents * PLATFORM_FEE)
        creator_payout = gross_cents - platform_fee
        return {
            "gross": gross_cents,
            "platform_fee": platform_fee,
            "creator_payout": creator_payout
        }
    
    async def create_subscription(self, user_id: str, creator_id: str, tier: UserTier) -> Subscription:
        price_cents = int(TIER_PRICING[tier.value]["price"] * 100)
        split = self.calculate_split(price_cents)
        
        subscription = Subscription(
            user_id=user_id,
            creator_id=creator_id,
            tier=tier,
            gross_amount_cents=split["gross"],
            platform_fee_cents=split["platform_fee"],
            creator_payout_cents=split["creator_payout"],
            stripe_subscription_id=f"sub_mock_{uuid.uuid4().hex[:8]}"
        )
        
        await db.subscriptions.insert_one(serialize_datetime(subscription.model_dump()))
        
        # Update creator earnings
        await db.creators.update_one(
            {"id": creator_id},
            {"$inc": {"total_earnings_cents": split["creator_payout"], "subscriber_count": 1}}
        )
        
        # Trigger webhook
        await webhook_service.trigger(
            WebhookEvent.SUBSCRIPTION_CREATED.value,
            creator_id,
            {"subscription_id": subscription.id, "tier": tier.value, "amount_cents": price_cents}
        )
        
        return subscription
    
    async def process_unlock_payment(self, user_id: str, creator_id: str, amount_cents: int = 99) -> Payment:
        """Process $0.99 stream unlock payment"""
        split = self.calculate_split(amount_cents)
        
        payment = Payment(
            user_id=user_id,
            creator_id=creator_id,
            type="unlock",
            gross_amount_cents=split["gross"],
            platform_fee_cents=split["platform_fee"],
            creator_payout_cents=split["creator_payout"]
        )
        
        await db.payments.insert_one(serialize_datetime(payment.model_dump()))
        
        # Update creator earnings
        await db.creators.update_one(
            {"id": creator_id},
            {"$inc": {"total_earnings_cents": split["creator_payout"]}}
        )
        
        # Trigger webhook
        await webhook_service.trigger(
            WebhookEvent.PAYMENT_RECEIVED.value,
            creator_id,
            {"payment_id": payment.id, "type": "unlock", "amount_cents": amount_cents}
        )
        
        return payment
    
    def generate_direct_payment_link(self, creator: Dict, payment_type: str, amount: float = None) -> str:
        """Generate PayPal/CashApp/Venmo payment links"""
        amount_str = f"/{amount}" if amount else ""
        
        if payment_type == "paypal" and creator.get("paypal_username"):
            return f"https://paypal.me/{creator['paypal_username']}{amount_str}"
        elif payment_type == "cashapp" and creator.get("cashapp_tag"):
            return f"https://cash.app/${creator['cashapp_tag']}{amount_str}"
        elif payment_type == "venmo" and creator.get("venmo_username"):
            amount_query = f"?amount={amount}" if amount else ""
            return f"https://venmo.com/{creator['venmo_username']}{amount_query}"
        
        return ""

payment_service = PaymentService()

# ==================== QR CODE GENERATOR ====================

class QRCodeGenerator:
    def generate(self, data: str, size: int = 512) -> bytes:
        """Generate QR code as PNG bytes"""
        qr = qrcode.QRCode(version=1, box_size=10, border=4)
        qr.add_data(data)
        qr.make(fit=True)
        
        img = qr.make_image(fill_color="black", back_color="white")
        buffer = io.BytesIO()
        img.save(buffer, format="PNG")
        buffer.seek(0)
        return buffer.getvalue()

qr_generator = QRCodeGenerator()

# ==================== HELPER FUNCTIONS ====================

def serialize_datetime(obj: Any) -> Any:
    if isinstance(obj, datetime):
        return obj.isoformat()
    elif isinstance(obj, dict):
        return {k: serialize_datetime(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [serialize_datetime(item) for item in obj]
    return obj

def generate_short_code(length: int = 7) -> str:
    import string
    import random
    chars = string.ascii_letters + string.digits
    return ''.join(random.choice(chars) for _ in range(length))

def generate_stream_key() -> str:
    return f"live_{uuid.uuid4().hex}"

# ==================== API ROUTES ====================

@api_router.get("/")
async def root():
    return {
        "platform": "SeeWhy LIVE",
        "version": "2.0.0",
        "features": [
            "20-person panels with RTMP fanout",
            "Watch party sync (<1s latency)",
            "90/10 creator revenue split",
            "Multilingual chat (100+ languages)",
            "AI moderation (SwanyBot Pro)",
            "Embeddable player with Golden Paywall"
        ]
    }

@api_router.get("/health")
async def health():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

# ==================== USER & CREATOR ROUTES ====================

@api_router.post("/users", response_model=User)
async def create_user(email: str, username: str):
    user = User(email=email, username=username)
    await db.users.insert_one(serialize_datetime(user.model_dump()))
    return user

@api_router.get("/users/{user_id}")
async def get_user(user_id: str):
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@api_router.post("/creators", response_model=Creator)
async def create_creator(user_id: str, display_name: str, bio: str = ""):
    creator = Creator(user_id=user_id, display_name=display_name, bio=bio)
    await db.creators.insert_one(serialize_datetime(creator.model_dump()))
    return creator

@api_router.get("/creators/{creator_id}")
async def get_creator(creator_id: str):
    creator = await db.creators.find_one({"id": creator_id}, {"_id": 0})
    if not creator:
        raise HTTPException(status_code=404, detail="Creator not found")
    return creator

@api_router.get("/creators")
async def list_creators(limit: int = 50):
    creators = await db.creators.find({}, {"_id": 0}).sort("subscriber_count", -1).limit(limit).to_list(limit)
    return creators

# ==================== STREAM ROUTES ====================

@api_router.post("/streams", response_model=Stream)
async def create_stream(request: CreateStreamRequest, creator_id: str):
    stream_key = generate_stream_key()
    encrypted_key = vault.encrypt(stream_key)
    
    stream = Stream(
        creator_id=creator_id,
        title=request.title,
        description=request.description,
        stream_key=encrypted_key,
        panel_mode=request.panel_mode
    )
    
    await db.streams.insert_one(serialize_datetime(stream.model_dump()))
    
    return Stream(**{**stream.model_dump(), "stream_key": stream_key})  # Return decrypted key once

@api_router.get("/streams")
async def list_streams(status: Optional[StreamStatus] = None, limit: int = 50):
    query = {}
    if status:
        query["status"] = status.value
    streams = await db.streams.find(query, {"_id": 0, "stream_key": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return streams

@api_router.get("/streams/{stream_id}")
async def get_stream(stream_id: str):
    stream = await db.streams.find_one({"id": stream_id}, {"_id": 0, "stream_key": 0})
    if not stream:
        raise HTTPException(status_code=404, detail="Stream not found")
    return stream

@api_router.post("/streams/{stream_id}/start")
async def start_stream(stream_id: str, background_tasks: BackgroundTasks):
    stream = await db.streams.find_one({"id": stream_id})
    if not stream:
        raise HTTPException(status_code=404, detail="Stream not found")
    
    await db.streams.update_one(
        {"id": stream_id},
        {"$set": {"status": StreamStatus.LIVE.value, "started_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    # Trigger webhook
    await webhook_service.trigger(
        WebhookEvent.STREAM_STARTED.value,
        stream["creator_id"],
        {"stream_id": stream_id, "title": stream["title"]}
    )
    
    await manager.broadcast_to_room(f"stream:{stream_id}", {"type": "stream:started", "stream_id": stream_id})
    
    return {"message": "Stream started", "status": "live"}

@api_router.post("/streams/{stream_id}/end")
async def end_stream(stream_id: str):
    stream = await db.streams.find_one({"id": stream_id})
    if not stream:
        raise HTTPException(status_code=404, detail="Stream not found")
    
    await db.streams.update_one(
        {"id": stream_id},
        {"$set": {"status": StreamStatus.ENDED.value, "ended_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    # Trigger webhook
    await webhook_service.trigger(
        WebhookEvent.STREAM_ENDED.value,
        stream["creator_id"],
        {"stream_id": stream_id}
    )
    
    await manager.broadcast_to_room(f"stream:{stream_id}", {"type": "stream:ended", "stream_id": stream_id})
    
    return {"message": "Stream ended", "status": "ended"}

# ==================== PANEL ROUTES (20-PERSON STAGES) ====================

@api_router.post("/panels/join", response_model=PanelMember)
async def join_panel(request: JoinPanelRequest):
    stream = await db.streams.find_one({"id": request.stream_id})
    if not stream:
        raise HTTPException(status_code=404, detail="Stream not found")
    
    if not stream.get("panel_mode"):
        raise HTTPException(status_code=400, detail="Stream is not in panel mode")
    
    # Check panel capacity
    current_members = await db.panel_members.count_documents({"stream_id": request.stream_id})
    if current_members >= stream.get("max_panelists", 20):
        raise HTTPException(status_code=400, detail="Panel is full (max 20 members)")
    
    member = PanelMember(
        stream_id=request.stream_id,
        user_id=str(uuid.uuid4()),  # Would be from auth
        username=request.username,
        role=request.role
    )
    
    await db.panel_members.insert_one(serialize_datetime(member.model_dump()))
    
    # Trigger webhook
    await webhook_service.trigger(
        WebhookEvent.PANEL_GUEST_JOINED.value,
        stream["creator_id"],
        {"stream_id": request.stream_id, "member_id": member.id, "username": request.username}
    )
    
    await manager.broadcast_to_room(f"stream:{request.stream_id}", {
        "type": "panel:member_joined",
        "member": serialize_datetime(member.model_dump())
    })
    
    return member

@api_router.get("/panels/{stream_id}/members")
async def get_panel_members(stream_id: str):
    members = await db.panel_members.find({"stream_id": stream_id}, {"_id": 0}).to_list(20)
    return members

@api_router.post("/panels/{member_id}/leave")
async def leave_panel(member_id: str):
    member = await db.panel_members.find_one({"id": member_id})
    if not member:
        raise HTTPException(status_code=404, detail="Panel member not found")
    
    await db.panel_members.delete_one({"id": member_id})
    
    stream = await db.streams.find_one({"id": member["stream_id"]})
    if stream:
        await webhook_service.trigger(
            WebhookEvent.PANEL_GUEST_LEFT.value,
            stream["creator_id"],
            {"stream_id": member["stream_id"], "member_id": member_id}
        )
    
    await manager.broadcast_to_room(f"stream:{member['stream_id']}", {
        "type": "panel:member_left",
        "member_id": member_id
    })
    
    return {"message": "Left panel successfully"}

# ==================== RTMP DESTINATION ROUTES ====================

@api_router.post("/panels/{member_id}/rtmp-destinations")
async def add_rtmp_destination(member_id: str, request: AddRTMPDestinationRequest):
    member = await db.panel_members.find_one({"id": member_id})
    if not member:
        raise HTTPException(status_code=404, detail="Panel member not found")
    
    # Encrypt stream key
    encrypted_key = vault.encrypt(request.stream_key)
    
    destination = {
        "id": str(uuid.uuid4()),
        "platform": request.platform,
        "rtmp_url": request.rtmp_url,
        "stream_key_encrypted": encrypted_key,
        "enabled": True,
        "status": "idle"
    }
    
    await db.panel_members.update_one(
        {"id": member_id},
        {"$push": {"rtmp_destinations": destination}}
    )
    
    return {"message": "RTMP destination added", "destination_id": destination["id"]}

@api_router.post("/panels/{member_id}/rtmp-destinations/{dest_id}/start")
async def start_rtmp_fanout(member_id: str, dest_id: str):
    """Start RTMP fanout to destination (simulated)"""
    member = await db.panel_members.find_one({"id": member_id})
    if not member:
        raise HTTPException(status_code=404, detail="Panel member not found")
    
    # In production, this would spawn an FFmpeg worker
    # For now, we simulate the status change
    
    await db.panel_members.update_one(
        {"id": member_id, "rtmp_destinations.id": dest_id},
        {"$set": {"rtmp_destinations.$.status": "live"}}
    )
    
    return {"message": "RTMP fanout started", "status": "live"}

@api_router.post("/panels/{member_id}/rtmp-destinations/{dest_id}/stop")
async def stop_rtmp_fanout(member_id: str, dest_id: str):
    """Stop RTMP fanout to destination"""
    await db.panel_members.update_one(
        {"id": member_id, "rtmp_destinations.id": dest_id},
        {"$set": {"rtmp_destinations.$.status": "idle"}}
    )
    
    return {"message": "RTMP fanout stopped", "status": "idle"}

# ==================== WATCH PARTY ROUTES ====================

@api_router.post("/watch-parties", response_model=WatchParty)
async def create_watch_party(request: CreateWatchPartyRequest, host_id: str):
    stream = await db.streams.find_one({"id": request.stream_id})
    if not stream:
        raise HTTPException(status_code=404, detail="Stream not found")
    
    party = WatchParty(
        stream_id=request.stream_id,
        host_id=host_id,
        name=request.name,
        max_participants=request.max_participants
    )
    
    await db.watch_parties.insert_one(serialize_datetime(party.model_dump()))
    
    return party

@api_router.post("/watch-parties/{party_id}/join")
async def join_watch_party(party_id: str, user_id: str):
    party = await db.watch_parties.find_one({"id": party_id})
    if not party:
        raise HTTPException(status_code=404, detail="Watch party not found")
    
    if len(party.get("participants", [])) >= party.get("max_participants", 50):
        raise HTTPException(status_code=400, detail="Watch party is full")
    
    await db.watch_parties.update_one(
        {"id": party_id},
        {"$addToSet": {"participants": user_id}}
    )
    
    return {"message": "Joined watch party", "party_id": party_id}

@api_router.post("/watch-parties/{party_id}/sync")
async def broadcast_sync(party_id: str, video_timestamp: float):
    """Broadcast sync packet to all watch party members"""
    await manager.send_sync_packet(party_id, video_timestamp)
    return {"message": "Sync packet sent", "timestamp": video_timestamp}

@api_router.get("/watch-parties/{party_id}")
async def get_watch_party(party_id: str):
    party = await db.watch_parties.find_one({"id": party_id}, {"_id": 0})
    if not party:
        raise HTTPException(status_code=404, detail="Watch party not found")
    return party

# ==================== MULTILINGUAL CHAT ROUTES ====================

@api_router.post("/chat/send")
async def send_chat_message(request: SendChatRequest, user_id: str = "anonymous"):
    # Detect language
    original_lang = await translation_service.detect_language(request.message)
    
    # AI Moderation
    moderation_result = await swanybot.moderate_content(request.message, user_id)
    
    if moderation_result.get("flagged") and moderation_result.get("severity") == "high":
        # Auto-block high severity content
        await webhook_service.trigger(
            WebhookEvent.MODERATION_ACTION.value,
            (await db.streams.find_one({"id": request.stream_id}))["creator_id"],
            {"action": "blocked", "user_id": user_id, "reason": moderation_result.get("reasoning")}
        )
        raise HTTPException(status_code=403, detail="Message blocked by moderation")
    
    message = ChatMessage(
        stream_id=request.stream_id,
        user_id=user_id,
        username=request.username,
        message=request.message,
        original_language=original_lang,
        is_moderated=moderation_result.get("flagged", False),
        moderation_result=moderation_result if moderation_result.get("flagged") else None
    )
    
    await db.chat_messages.insert_one(serialize_datetime(message.model_dump()))
    
    # Broadcast to all viewers
    await manager.broadcast_to_room(f"stream:{request.stream_id}", {
        "type": "chat:message",
        "message": serialize_datetime(message.model_dump())
    })
    
    return message

@api_router.post("/chat/{message_id}/translate")
async def translate_message(message_id: str, target_language: str):
    message = await db.chat_messages.find_one({"id": message_id})
    if not message:
        raise HTTPException(status_code=404, detail="Message not found")
    
    # Check if translation already exists
    if target_language in message.get("translations", {}):
        return {"translation": message["translations"][target_language]}
    
    # Translate
    result = await translation_service.translate(message["message"], target_language)
    
    # Cache translation
    await db.chat_messages.update_one(
        {"id": message_id},
        {"$set": {f"translations.{target_language}": result["translated"]}}
    )
    
    return result

@api_router.get("/chat/{stream_id}")
async def get_chat_history(stream_id: str, limit: int = 100):
    messages = await db.chat_messages.find(
        {"stream_id": stream_id},
        {"_id": 0}
    ).sort("timestamp", -1).limit(limit).to_list(limit)
    
    return list(reversed(messages))

@api_router.post("/chat/swanybot")
async def ask_swanybot(stream_id: str, question: str):
    """Get AI response from SwanyBot"""
    recent_chat = await db.chat_messages.find(
        {"stream_id": stream_id},
        {"message": 1}
    ).sort("timestamp", -1).limit(20).to_list(20)
    
    chat_history = [m["message"] for m in recent_chat]
    response = await swanybot.chat_response(stream_id, question, chat_history)
    
    return {"response": response, "from": "SwanyBot Pro"}

# ==================== SUBSCRIPTION & PAYMENT ROUTES ====================

@api_router.post("/subscriptions")
async def create_subscription(request: SubscribeRequest, user_id: str):
    subscription = await payment_service.create_subscription(user_id, request.creator_id, request.tier)
    return subscription

@api_router.get("/subscriptions/user/{user_id}")
async def get_user_subscriptions(user_id: str):
    subscriptions = await db.subscriptions.find({"user_id": user_id}, {"_id": 0}).to_list(100)
    return subscriptions

@api_router.get("/subscriptions/creator/{creator_id}")
async def get_creator_subscribers(creator_id: str):
    subscriptions = await db.subscriptions.find({"creator_id": creator_id, "status": "active"}, {"_id": 0}).to_list(1000)
    return {"count": len(subscriptions), "subscriptions": subscriptions}

@api_router.get("/tiers")
async def get_subscription_tiers():
    """Get available subscription tiers with pricing"""
    tiers = []
    for tier, config in TIER_PRICING.items():
        split = payment_service.calculate_split(int(config["price"] * 100))
        tiers.append({
            "tier": tier,
            "price": config["price"],
            "platform_fee": split["platform_fee"] / 100,
            "creator_payout": split["creator_payout"] / 100,
            "features": config["features"]
        })
    return tiers

@api_router.post("/payments/unlock")
async def unlock_stream(request: UnlockStreamRequest, user_id: str):
    """Process $0.99 stream unlock payment"""
    stream = await db.streams.find_one({"id": request.stream_id})
    if not stream:
        raise HTTPException(status_code=404, detail="Stream not found")
    
    payment = await payment_service.process_unlock_payment(user_id, stream["creator_id"])
    
    # Mark stream as unlocked for user
    await db.embed_sessions.update_one(
        {"stream_id": request.stream_id, "viewer_id": user_id},
        {"$set": {"unlocked": True}},
        upsert=True
    )
    
    return {"message": "Stream unlocked", "payment_id": payment.id}

@api_router.get("/creators/{creator_id}/payment-links")
async def get_direct_payment_links(creator_id: str, amount: float = None):
    """Get direct payment links (PayPal, CashApp, Venmo)"""
    creator = await db.creators.find_one({"id": creator_id}, {"_id": 0})
    if not creator:
        raise HTTPException(status_code=404, detail="Creator not found")
    
    links = {}
    for payment_type in ["paypal", "cashapp", "venmo"]:
        link = payment_service.generate_direct_payment_link(creator, payment_type, amount)
        if link:
            links[payment_type] = link
    
    return {"creator_id": creator_id, "direct_payment_links": links}

# ==================== EMBEDDABLE PLAYER ROUTES ====================

@api_router.post("/embed/session")
async def create_embed_session(stream_id: str, viewer_id: Optional[str] = None):
    """Create embed session for tracking preview time"""
    session = EmbedSession(stream_id=stream_id, viewer_id=viewer_id)
    await db.embed_sessions.insert_one(serialize_datetime(session.model_dump()))
    return session

@api_router.post("/embed/session/{session_id}/heartbeat")
async def embed_heartbeat(session_id: str, watch_time: int):
    """Update watch time and check if preview expired (2 minutes)"""
    PREVIEW_DURATION = 120  # 2 minutes
    
    session = await db.embed_sessions.find_one({"id": session_id})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    preview_expired = watch_time >= PREVIEW_DURATION and not session.get("unlocked", False)
    
    await db.embed_sessions.update_one(
        {"id": session_id},
        {"$set": {"watch_time_seconds": watch_time, "preview_expired": preview_expired}}
    )
    
    return {
        "watch_time": watch_time,
        "preview_expired": preview_expired,
        "unlocked": session.get("unlocked", False),
        "remaining_preview": max(0, PREVIEW_DURATION - watch_time) if not session.get("unlocked") else None
    }

@api_router.get("/embed/{stream_id}")
async def get_embed_info(stream_id: str):
    """Get embed player info"""
    stream = await db.streams.find_one({"id": stream_id}, {"_id": 0, "stream_key": 0})
    if not stream:
        raise HTTPException(status_code=404, detail="Stream not found")
    
    creator = await db.creators.find_one({"id": stream["creator_id"]}, {"_id": 0})
    
    return {
        "stream": stream,
        "creator": creator,
        "preview_duration": 120,
        "unlock_price": 0.99,
        "embed_code": f'<iframe src="https://seewhy.live/embed/{stream_id}" width="640" height="360" frameborder="0" allowfullscreen></iframe>'
    }

# ==================== WEBHOOK ROUTES ====================

@api_router.post("/webhooks", response_model=Webhook)
async def create_webhook(request: CreateWebhookRequest, creator_id: str):
    webhook = Webhook(
        creator_id=creator_id,
        url=request.url,
        events=request.events
    )
    await db.webhooks.insert_one(serialize_datetime(webhook.model_dump()))
    return webhook

@api_router.get("/webhooks/{creator_id}")
async def get_webhooks(creator_id: str):
    webhooks = await db.webhooks.find({"creator_id": creator_id}, {"_id": 0, "secret": 0}).to_list(100)
    return webhooks

@api_router.delete("/webhooks/{webhook_id}")
async def delete_webhook(webhook_id: str):
    result = await db.webhooks.delete_one({"id": webhook_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Webhook not found")
    return {"message": "Webhook deleted"}

@api_router.get("/webhooks/events/list")
async def list_webhook_events():
    """List all available webhook events"""
    return [e.value for e in WebhookEvent]

# ==================== CUSTOM LINK & QR CODE ROUTES ====================

@api_router.post("/links", response_model=CustomLink)
async def generate_custom_link(request: GenerateLinkRequest, creator_id: str):
    short_code = generate_short_code()
    
    base_url = "https://seewhy.live"
    long_url = f"{base_url}/{request.link_type}/{request.target_id}"
    
    link = CustomLink(
        creator_id=creator_id,
        short_code=short_code,
        long_url=long_url,
        link_type=request.link_type,
        target_id=request.target_id
    )
    
    await db.custom_links.insert_one(serialize_datetime(link.model_dump()))
    
    return link

@api_router.get("/links/{short_code}")
async def resolve_link(short_code: str):
    link = await db.custom_links.find_one({"short_code": short_code}, {"_id": 0})
    if not link:
        raise HTTPException(status_code=404, detail="Link not found")
    
    # Increment click count
    await db.custom_links.update_one({"short_code": short_code}, {"$inc": {"click_count": 1}})
    
    return {"long_url": link["long_url"], "clicks": link.get("click_count", 0) + 1}

@api_router.get("/links/{short_code}/qr")
async def generate_qr_code(short_code: str):
    link = await db.custom_links.find_one({"short_code": short_code})
    if not link:
        raise HTTPException(status_code=404, detail="Link not found")
    
    short_url = f"https://seewhy.live/l/{short_code}"
    qr_bytes = qr_generator.generate(short_url)
    
    return StreamingResponse(io.BytesIO(qr_bytes), media_type="image/png")

@api_router.get("/creators/{creator_id}/links")
async def get_creator_links(creator_id: str):
    links = await db.custom_links.find({"creator_id": creator_id}, {"_id": 0}).to_list(100)
    return links

# ==================== VAULT PRO ROUTES ====================

@api_router.post("/vault/secrets")
async def store_secret(request: StoreSecretRequest, user_id: str):
    """Store encrypted API key in Vault Pro"""
    key_id = await vault.store_key(request.service, request.api_key, user_id)
    return {"key_id": key_id, "service": request.service, "message": "Secret stored securely"}

@api_router.get("/vault/secrets/{key_id}")
async def get_secret(key_id: str, user_id: str):
    """Retrieve decrypted API key (only for owner)"""
    api_key = await vault.get_key(key_id, user_id)
    return {"key_id": key_id, "api_key": api_key}

@api_router.get("/vault/secrets")
async def list_secrets(user_id: str):
    """List all stored secrets (metadata only)"""
    secrets = await db.vault_secrets.find(
        {"user_id": user_id},
        {"_id": 0, "ciphertext": 0}
    ).to_list(100)
    return secrets

# ==================== AI TOOLS ROUTES ====================

@api_router.post("/ai/chat")
async def ai_chat(messages: List[Dict], compress: bool = False):
    """Send chat to AI with optional LLMLingua compression"""
    response = await ai_tools.chat(messages, compress=compress)
    return {"response": response, "compressed": compress}

@api_router.post("/ai/moderate")
async def moderate_content(content: str, user_id: str = "anonymous"):
    """Moderate content using SwanyBot Pro"""
    result = await swanybot.moderate_content(content, user_id)
    return result

@api_router.get("/ai/languages")
async def get_supported_languages():
    """Get supported translation languages"""
    return {"languages": translation_service.SUPPORTED_LANGUAGES}

# ==================== ANALYTICS ROUTES ====================

@api_router.get("/analytics/platform")
async def get_platform_analytics():
    """Get platform-wide analytics"""
    total_users = await db.users.count_documents({})
    total_creators = await db.creators.count_documents({})
    total_streams = await db.streams.count_documents({})
    live_streams = await db.streams.count_documents({"status": "live"})
    total_subscriptions = await db.subscriptions.count_documents({"status": "active"})
    total_payments = await db.payments.count_documents({})
    
    # Calculate total revenue
    payments = await db.payments.find({}, {"gross_amount_cents": 1, "creator_payout_cents": 1}).to_list(10000)
    total_gross = sum(p.get("gross_amount_cents", 0) for p in payments)
    total_creator_payouts = sum(p.get("creator_payout_cents", 0) for p in payments)
    
    return {
        "users": total_users,
        "creators": total_creators,
        "streams": {"total": total_streams, "live": live_streams},
        "subscriptions": total_subscriptions,
        "payments": total_payments,
        "revenue": {
            "total_gross_cents": total_gross,
            "creator_payouts_cents": total_creator_payouts,
            "platform_revenue_cents": total_gross - total_creator_payouts
        }
    }

@api_router.get("/analytics/creator/{creator_id}")
async def get_creator_analytics(creator_id: str):
    """Get creator-specific analytics"""
    creator = await db.creators.find_one({"id": creator_id}, {"_id": 0})
    if not creator:
        raise HTTPException(status_code=404, detail="Creator not found")
    
    streams = await db.streams.count_documents({"creator_id": creator_id})
    subscribers = await db.subscriptions.count_documents({"creator_id": creator_id, "status": "active"})
    
    payments = await db.payments.find({"creator_id": creator_id}, {"creator_payout_cents": 1}).to_list(10000)
    total_earnings = sum(p.get("creator_payout_cents", 0) for p in payments)
    
    return {
        "creator_id": creator_id,
        "total_streams": streams,
        "subscriber_count": subscribers,
        "total_earnings_cents": total_earnings,
        "total_earnings_formatted": f"${total_earnings/100:.2f}"
    }

# ==================== WEBSOCKET ENDPOINTS ====================

@app.websocket("/ws/stream/{stream_id}")
async def stream_websocket(websocket: WebSocket, stream_id: str):
    client_id = str(uuid.uuid4())
    await manager.connect(websocket, f"stream:{stream_id}", client_id)
    
    try:
        # Increment viewer count
        await db.streams.update_one({"id": stream_id}, {"$inc": {"viewer_count": 1}})
        
        while True:
            data = await websocket.receive_json()
            
            if data.get("type") == "chat":
                # Process chat message
                await send_chat_message(
                    SendChatRequest(stream_id=stream_id, message=data["message"], username=data.get("username", "Anonymous")),
                    data.get("user_id", "anonymous")
                )
            elif data.get("type") == "ping":
                await websocket.send_json({"type": "pong"})
    except WebSocketDisconnect:
        manager.disconnect(f"stream:{stream_id}", client_id)
        await db.streams.update_one({"id": stream_id}, {"$inc": {"viewer_count": -1}})

@app.websocket("/ws/watchparty/{party_id}")
async def watchparty_websocket(websocket: WebSocket, party_id: str):
    client_id = str(uuid.uuid4())
    await manager.connect(websocket, f"watchparty:{party_id}", client_id)
    
    try:
        while True:
            data = await websocket.receive_json()
            
            if data.get("type") == "sync_request":
                await manager.send_sync_packet(party_id, data.get("video_timestamp", 0))
            elif data.get("type") == "ping":
                await websocket.send_json({"type": "pong"})
    except WebSocketDisconnect:
        manager.disconnect(f"watchparty:{party_id}", client_id)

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
    logger.info("SeeWhy LIVE API starting up...")
    
    # Create indexes
    await db.users.create_index("id", unique=True)
    await db.users.create_index("email", unique=True)
    await db.creators.create_index("id", unique=True)
    await db.creators.create_index("user_id", unique=True)
    await db.streams.create_index("id", unique=True)
    await db.streams.create_index("status")
    await db.panel_members.create_index("id", unique=True)
    await db.panel_members.create_index("stream_id")
    await db.watch_parties.create_index("id", unique=True)
    await db.chat_messages.create_index("stream_id")
    await db.chat_messages.create_index("timestamp")
    await db.subscriptions.create_index("id", unique=True)
    await db.subscriptions.create_index([("user_id", 1), ("creator_id", 1)])
    await db.payments.create_index("id", unique=True)
    await db.webhooks.create_index("id", unique=True)
    await db.webhooks.create_index("creator_id")
    await db.custom_links.create_index("short_code", unique=True)
    await db.vault_secrets.create_index("id", unique=True)
    await db.embed_sessions.create_index("id", unique=True)
    
    logger.info("Database indexes created successfully")

@app.on_event("shutdown")
async def shutdown_event():
    client.close()
    logger.info("Database connection closed")
