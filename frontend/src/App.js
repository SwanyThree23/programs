import { useState, useEffect, useCallback, useRef } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Link, useLocation } from "react-router-dom";
import axios from "axios";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import {
  LayoutDashboard,
  Workflow,
  Bot,
  Mic,
  FolderKanban,
  BarChart3,
  Settings,
  Menu,
  X,
  Play,
  Plus,
  Loader2,
  CheckCircle,
  XCircle,
  Clock,
  MessageSquare,
  Send,
  Trash2,
  Edit,
  Eye,
  Zap,
  Activity,
  TrendingUp,
  Users,
  Radio,
  Sparkles,
  Video,
  Server,
  Square,
  RotateCcw,
  ArrowUpDown,
  Tv,
  Globe,
  Youtube,
  Circle,
  Pause,
  StopCircle,
  RefreshCw,
  Terminal,
  Cpu,
  HardDrive,
  Wifi,
  WifiOff
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;
const WS_URL = BACKEND_URL.replace('https://', 'wss://').replace('http://', 'ws://');

// API Service
const api = {
  // Projects
  getProjects: () => axios.get(`${API}/projects`),
  getProject: (id) => axios.get(`${API}/projects/${id}`),
  createProject: (data) => axios.post(`${API}/projects`, data),
  updateProject: (id, data) => axios.put(`${API}/projects/${id}`, data),
  deleteProject: (id) => axios.delete(`${API}/projects/${id}`),
  
  // Workflows
  executeWorkflow: (data) => axios.post(`${API}/workflow/execute`, data),
  getWorkflow: (id) => axios.get(`${API}/workflow/${id}`),
  getWorkflows: () => axios.get(`${API}/workflows`),
  
  // Chatbots
  createChatbot: (data) => axios.post(`${API}/chatbot/create`, data),
  getChatbots: () => axios.get(`${API}/chatbots`),
  getChatbot: (id) => axios.get(`${API}/chatbot/${id}`),
  sendChatMessage: (data) => axios.post(`${API}/chatbot/message`, data),
  getChatbotConversations: (id) => axios.get(`${API}/chatbot/${id}/conversations`),
  
  // Podcasts
  generatePodcast: (data) => axios.post(`${API}/podcast/generate`, data),
  getPodcasts: () => axios.get(`${API}/podcasts`),
  getPodcast: (id) => axios.get(`${API}/podcast/${id}`),
  
  // Analytics
  getStats: () => axios.get(`${API}/analytics/stats`),
  getEvents: () => axios.get(`${API}/analytics/events`),
  
  // Streaming
  getStreams: () => axios.get(`${API}/streams`),
  getStream: (id) => axios.get(`${API}/stream/${id}`),
  createStream: (data) => axios.post(`${API}/streams`, data),
  updateStream: (id, data) => axios.put(`${API}/stream/${id}`, data),
  startStream: (id) => axios.post(`${API}/stream/${id}/start`),
  stopStream: (id) => axios.post(`${API}/stream/${id}/stop`),
  deleteStream: (id) => axios.delete(`${API}/stream/${id}`),
  
  // Deployments
  getDeployments: () => axios.get(`${API}/deployments`),
  getDeployment: (id) => axios.get(`${API}/deployment/${id}`),
  createDeployment: (data) => axios.post(`${API}/deployments`, data),
  deploymentAction: (id, data) => axios.post(`${API}/deployment/${id}/action`, data),
  getDeploymentLogs: (id) => axios.get(`${API}/deployment/${id}/logs`),
  deleteDeployment: (id) => axios.delete(`${API}/deployment/${id}`),
  getSystemHealth: () => axios.get(`${API}/system/health`),
};

// Navigation Items
const navItems = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/workflows", label: "AI Workflows", icon: Workflow },
  { path: "/chatbots", label: "Chatbots", icon: Bot },
  { path: "/podcasts", label: "Podcast Studio", icon: Mic },
  { path: "/streaming", label: "Streaming", icon: Video },
  { path: "/deployments", label: "Deployments", icon: Server },
  { path: "/projects", label: "Projects", icon: FolderKanban },
  { path: "/analytics", label: "Analytics", icon: BarChart3 },
];

// Sidebar Component
const Sidebar = ({ isOpen, setIsOpen }) => {
  const location = useLocation();

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-50 h-full w-64 bg-gradient-to-b from-slate-900 to-slate-800 transform transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-between p-4 border-b border-slate-700">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white">T-Smooth</h1>
                <p className="text-xs text-slate-400">Productions</p>
              </div>
            </div>
            <button
              className="lg:hidden text-slate-400 hover:text-white"
              onClick={() => setIsOpen(false)}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                    isActive
                      ? "bg-violet-600 text-white shadow-lg shadow-violet-500/30"
                      : "text-slate-300 hover:bg-slate-700/50 hover:text-white"
                  }`}
                  onClick={() => setIsOpen(false)}
                  data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Footer */}
          <div className="p-4 border-t border-slate-700">
            <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-slate-700/30">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center">
                <span className="text-sm font-bold text-white">TS</span>
              </div>
              <div>
                <p className="text-sm font-medium text-white">Enterprise</p>
                <p className="text-xs text-slate-400">v1.0.0</p>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

// Header Component
const Header = ({ setIsSidebarOpen }) => {
  return (
    <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-700">
      <div className="flex items-center justify-between px-4 py-3">
        <button
          className="lg:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          onClick={() => setIsSidebarOpen(true)}
          data-testid="mobile-menu-button"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex-1" />
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="hidden sm:flex gap-1 bg-emerald-50 text-emerald-700 border-emerald-200">
            <Activity className="w-3 h-3" />
            System Online
          </Badge>
        </div>
      </div>
    </header>
  );
};

// Dashboard Page
const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recentWorkflows, setRecentWorkflows] = useState([]);

  const loadData = useCallback(async () => {
    try {
      const [statsRes, workflowsRes] = await Promise.all([
        api.getStats(),
        api.getWorkflows()
      ]);
      setStats(statsRes.data);
      setRecentWorkflows(workflowsRes.data.slice(0, 5));
    } catch (error) {
      console.error("Error loading dashboard:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-violet-500" />
      </div>
    );
  }

  const statCards = [
    { label: "Projects", value: stats?.total_projects || 0, icon: FolderKanban, color: "from-blue-500 to-cyan-500" },
    { label: "Workflows", value: stats?.total_workflows || 0, icon: Workflow, color: "from-violet-500 to-purple-500" },
    { label: "Chatbots", value: stats?.total_chatbots || 0, icon: Bot, color: "from-emerald-500 to-teal-500" },
    { label: "Podcasts", value: stats?.total_podcasts || 0, icon: Mic, color: "from-orange-500 to-red-500" },
  ];

  return (
    <div className="space-y-6" data-testid="dashboard-page">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Welcome to T-Smooth Productions Platform</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="relative overflow-hidden" data-testid={`stat-${stat.label.toLowerCase()}`}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{stat.label}</p>
                    <p className="text-3xl font-bold mt-1">{stat.value}</p>
                  </div>
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Quick Actions & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-violet-500" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link to="/workflows">
              <Button className="w-full justify-start gap-2" variant="outline" data-testid="quick-action-workflow">
                <Workflow className="w-4 h-4" />
                Execute AI Workflow
              </Button>
            </Link>
            <Link to="/chatbots">
              <Button className="w-full justify-start gap-2" variant="outline" data-testid="quick-action-chatbot">
                <Bot className="w-4 h-4" />
                Create Chatbot
              </Button>
            </Link>
            <Link to="/podcasts">
              <Button className="w-full justify-start gap-2" variant="outline" data-testid="quick-action-podcast">
                <Mic className="w-4 h-4" />
                Generate Podcast
              </Button>
            </Link>
            <Link to="/projects">
              <Button className="w-full justify-start gap-2" variant="outline" data-testid="quick-action-project">
                <FolderKanban className="w-4 h-4" />
                New Project
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-500" />
              Recent Workflows
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[200px]">
              {recentWorkflows.length === 0 ? (
                <p className="text-slate-500 text-center py-8">No workflows yet</p>
              ) : (
                <div className="space-y-3">
                  {recentWorkflows.map((workflow) => (
                    <div key={workflow.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                      <div className="flex items-center gap-3">
                        <StatusIcon status={workflow.status} />
                        <div>
                          <p className="font-medium text-sm">{workflow.name}</p>
                          <p className="text-xs text-slate-500">
                            {new Date(workflow.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <Badge variant={workflow.status === "completed" ? "default" : workflow.status === "failed" ? "destructive" : "secondary"}>
                        {workflow.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Platform Stats */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-500" />
            Platform Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-emerald-500">{stats?.workflows_completed || 0}</p>
              <p className="text-sm text-slate-500">Completed Workflows</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-red-500">{stats?.workflows_failed || 0}</p>
              <p className="text-sm text-slate-500">Failed Workflows</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-blue-500">{stats?.total_conversations || 0}</p>
              <p className="text-sm text-slate-500">Conversations</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-violet-500">
                {stats?.total_workflows > 0 ? Math.round((stats?.workflows_completed / stats?.total_workflows) * 100) : 0}%
              </p>
              <p className="text-sm text-slate-500">Success Rate</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Status Icon Component
const StatusIcon = ({ status }) => {
  switch (status) {
    case "completed":
      return <CheckCircle className="w-5 h-5 text-emerald-500" />;
    case "failed":
      return <XCircle className="w-5 h-5 text-red-500" />;
    case "running":
      return <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />;
    default:
      return <Clock className="w-5 h-5 text-slate-400" />;
  }
};

// Workflows Page
const WorkflowsPage = () => {
  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [executing, setExecuting] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [selectedWorkflow, setSelectedWorkflow] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    prompt: "",
    model: "claude-sonnet-4-20250514"
  });

  const loadWorkflows = useCallback(async () => {
    try {
      const res = await api.getWorkflows();
      setWorkflows(res.data);
    } catch (error) {
      toast.error("Failed to load workflows");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkflows();
  }, [loadWorkflows]);

  const handleExecute = async () => {
    if (!formData.name || !formData.prompt) {
      toast.error("Please fill in all fields");
      return;
    }

    setExecuting(true);
    try {
      const res = await api.executeWorkflow(formData);
      toast.success("Workflow started!");
      setShowDialog(false);
      setFormData({ name: "", prompt: "", model: "claude-3-5-sonnet-20241022" });
      
      // Poll for result
      pollWorkflowStatus(res.data.workflow_id);
    } catch (error) {
      toast.error("Failed to execute workflow");
    } finally {
      setExecuting(false);
    }
  };

  const pollWorkflowStatus = async (workflowId) => {
    const maxAttempts = 30;
    let attempts = 0;
    
    const poll = async () => {
      try {
        const res = await api.getWorkflow(workflowId);
        if (res.data.status === "completed" || res.data.status === "failed") {
          loadWorkflows();
          if (res.data.status === "completed") {
            toast.success("Workflow completed!");
          } else {
            toast.error("Workflow failed");
          }
          return;
        }
        
        attempts++;
        if (attempts < maxAttempts) {
          setTimeout(poll, 2000);
        }
      } catch (error) {
        console.error("Error polling workflow:", error);
      }
    };
    
    poll();
  };

  const viewWorkflowResult = async (workflow) => {
    try {
      const res = await api.getWorkflow(workflow.id);
      setSelectedWorkflow(res.data);
    } catch (error) {
      toast.error("Failed to load workflow details");
    }
  };

  return (
    <div className="space-y-6" data-testid="workflows-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">AI Workflows</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Execute AI-powered workflow automation</p>
        </div>
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogTrigger asChild>
            <Button className="gap-2" data-testid="execute-workflow-btn">
              <Play className="w-4 h-4" />
              Execute Workflow
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Execute AI Workflow</DialogTitle>
              <DialogDescription>
                Create and execute a new AI-powered workflow using Claude
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Workflow Name</Label>
                <Input
                  placeholder="e.g., Content Analysis"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  data-testid="workflow-name-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Prompt / Task Description</Label>
                <Textarea
                  placeholder="Describe what you want the AI to do..."
                  rows={4}
                  value={formData.prompt}
                  onChange={(e) => setFormData({ ...formData, prompt: e.target.value })}
                  data-testid="workflow-prompt-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Model</Label>
                <Select value={formData.model} onValueChange={(v) => setFormData({ ...formData, model: v })}>
                  <SelectTrigger data-testid="workflow-model-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="claude-sonnet-4-20250514">Claude Sonnet 4.5</SelectItem>
                    <SelectItem value="claude-opus-4-20250514">Claude Opus 4</SelectItem>
                    <SelectItem value="claude-haiku-4-20250514">Claude Haiku 4</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
              <Button onClick={handleExecute} disabled={executing} data-testid="submit-workflow-btn">
                {executing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Play className="w-4 h-4 mr-2" />}
                Execute
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-violet-500" />
        </div>
      ) : workflows.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Workflow className="w-12 h-12 text-slate-300 mb-4" />
            <p className="text-slate-500">No workflows yet</p>
            <p className="text-sm text-slate-400">Execute your first AI workflow</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {workflows.map((workflow) => (
            <Card key={workflow.id} data-testid={`workflow-card-${workflow.id}`}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <StatusIcon status={workflow.status} />
                    <div>
                      <h3 className="font-semibold">{workflow.name}</h3>
                      <p className="text-sm text-slate-500">
                        Created: {new Date(workflow.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={workflow.status === "completed" ? "default" : workflow.status === "failed" ? "destructive" : "secondary"}>
                      {workflow.status}
                    </Badge>
                    {workflow.status === "completed" && (
                      <Button variant="outline" size="sm" onClick={() => viewWorkflowResult(workflow)} data-testid={`view-workflow-${workflow.id}`}>
                        <Eye className="w-4 h-4 mr-1" />
                        View Result
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Workflow Result Dialog */}
      <Dialog open={!!selectedWorkflow} onOpenChange={() => setSelectedWorkflow(null)}>
        <DialogContent className="sm:max-w-[700px] max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>{selectedWorkflow?.name}</DialogTitle>
            <DialogDescription>
              Completed: {selectedWorkflow?.completed_at && new Date(selectedWorkflow.completed_at).toLocaleString()}
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-[400px] mt-4">
            <div className="prose dark:prose-invert max-w-none">
              <pre className="whitespace-pre-wrap text-sm bg-slate-50 dark:bg-slate-900 p-4 rounded-lg">
                {selectedWorkflow?.result?.output || "No output"}
              </pre>
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Chatbots Page
const ChatbotsPage = () => {
  const [chatbots, setChatbots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [selectedChatbot, setSelectedChatbot] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [currentMessage, setCurrentMessage] = useState("");
  const [sessionId, setSessionId] = useState(null);
  const [sending, setSending] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    welcome_message: "Hello! How can I help you today?",
    personality: "friendly and helpful"
  });

  const loadChatbots = useCallback(async () => {
    try {
      const res = await api.getChatbots();
      setChatbots(res.data);
    } catch (error) {
      toast.error("Failed to load chatbots");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadChatbots();
  }, [loadChatbots]);

  const handleCreate = async () => {
    if (!formData.name) {
      toast.error("Please enter a name");
      return;
    }

    setCreating(true);
    try {
      await api.createChatbot(formData);
      toast.success("Chatbot created!");
      setShowDialog(false);
      setFormData({
        name: "",
        description: "",
        welcome_message: "Hello! How can I help you today?",
        personality: "friendly and helpful"
      });
      loadChatbots();
    } catch (error) {
      toast.error("Failed to create chatbot");
    } finally {
      setCreating(false);
    }
  };

  const openChat = (chatbot) => {
    setSelectedChatbot(chatbot);
    setChatMessages([{ role: "assistant", content: chatbot.welcome_message }]);
    setSessionId(crypto.randomUUID());
  };

  const sendMessage = async () => {
    if (!currentMessage.trim() || sending) return;

    const userMessage = currentMessage;
    setCurrentMessage("");
    setChatMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setSending(true);

    try {
      const res = await api.sendChatMessage({
        chatbot_id: selectedChatbot.id,
        user_message: userMessage,
        session_id: sessionId
      });
      setChatMessages((prev) => [...prev, { role: "assistant", content: res.data.response }]);
    } catch (error) {
      toast.error("Failed to send message");
      setChatMessages((prev) => [...prev, { role: "assistant", content: "Sorry, I encountered an error." }]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="chatbots-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Chatbots</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Create and manage AI-powered chatbots</p>
        </div>
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogTrigger asChild>
            <Button className="gap-2" data-testid="create-chatbot-btn">
              <Plus className="w-4 h-4" />
              Create Chatbot
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Create Chatbot</DialogTitle>
              <DialogDescription>
                Create a new AI chatbot with ManyChat integration
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input
                  placeholder="e.g., Support Bot"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  data-testid="chatbot-name-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  placeholder="Describe your chatbot's purpose..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  data-testid="chatbot-description-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Welcome Message</Label>
                <Input
                  value={formData.welcome_message}
                  onChange={(e) => setFormData({ ...formData, welcome_message: e.target.value })}
                  data-testid="chatbot-welcome-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Personality</Label>
                <Select value={formData.personality} onValueChange={(v) => setFormData({ ...formData, personality: v })}>
                  <SelectTrigger data-testid="chatbot-personality-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="friendly and helpful">Friendly & Helpful</SelectItem>
                    <SelectItem value="professional and formal">Professional & Formal</SelectItem>
                    <SelectItem value="casual and fun">Casual & Fun</SelectItem>
                    <SelectItem value="technical and precise">Technical & Precise</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={creating} data-testid="submit-chatbot-btn">
                {creating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                Create
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-violet-500" />
        </div>
      ) : chatbots.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Bot className="w-12 h-12 text-slate-300 mb-4" />
            <p className="text-slate-500">No chatbots yet</p>
            <p className="text-sm text-slate-400">Create your first AI chatbot</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {chatbots.map((chatbot) => (
            <Card key={chatbot.id} className="hover:shadow-lg transition-shadow" data-testid={`chatbot-card-${chatbot.id}`}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center">
                    <Bot className="w-5 h-5 text-white" />
                  </div>
                  <Badge variant={chatbot.status === "active" ? "default" : "secondary"}>
                    {chatbot.status}
                  </Badge>
                </div>
                <CardTitle className="mt-2">{chatbot.name}</CardTitle>
                <CardDescription>{chatbot.description || "No description"}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <MessageSquare className="w-4 h-4" />
                  {chatbot.conversation_count} conversations
                </div>
              </CardContent>
              <CardFooter>
                <Button className="w-full" onClick={() => openChat(chatbot)} data-testid={`chat-with-${chatbot.id}`}>
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Chat Now
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Chat Dialog */}
      <Dialog open={!!selectedChatbot} onOpenChange={() => setSelectedChatbot(null)}>
        <DialogContent className="sm:max-w-[600px] h-[600px] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Bot className="w-5 h-5" />
              {selectedChatbot?.name}
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-4">
              {chatMessages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] p-3 rounded-lg ${
                      msg.role === "user"
                        ? "bg-violet-500 text-white"
                        : "bg-slate-100 dark:bg-slate-800"
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex justify-start">
                  <div className="bg-slate-100 dark:bg-slate-800 p-3 rounded-lg">
                    <Loader2 className="w-4 h-4 animate-spin" />
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
          <div className="flex gap-2 p-4 border-t">
            <Input
              placeholder="Type a message..."
              value={currentMessage}
              onChange={(e) => setCurrentMessage(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && sendMessage()}
              data-testid="chat-input"
            />
            <Button onClick={sendMessage} disabled={sending} data-testid="send-message-btn">
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Continue in Part 2...
export { Dashboard, WorkflowsPage, ChatbotsPage, StatusIcon };

// Podcasts Page
const PodcastsPage = () => {
  const [podcasts, setPodcasts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [selectedPodcast, setSelectedPodcast] = useState(null);
  const [formData, setFormData] = useState({
    title: "",
    topic: "",
    duration_minutes: 30,
    host_style: "conversational",
    target_audience: "general",
    num_hosts: 2,
    include_segments: ["intro", "main_content", "qa", "outro"]
  });

  const loadPodcasts = useCallback(async () => {
    try {
      const res = await api.getPodcasts();
      setPodcasts(res.data);
    } catch (error) {
      toast.error("Failed to load podcasts");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPodcasts();
  }, [loadPodcasts]);

  const handleGenerate = async () => {
    if (!formData.title || !formData.topic) {
      toast.error("Please fill in title and topic");
      return;
    }

    setGenerating(true);
    try {
      const res = await api.generatePodcast(formData);
      toast.success("Podcast generation started!");
      setShowDialog(false);
      setFormData({
        title: "",
        topic: "",
        duration_minutes: 30,
        host_style: "conversational",
        target_audience: "general",
        num_hosts: 2,
        include_segments: ["intro", "main_content", "qa", "outro"]
      });
      
      // Poll for completion
      pollPodcastStatus(res.data.id);
    } catch (error) {
      toast.error("Failed to generate podcast");
    } finally {
      setGenerating(false);
    }
  };

  const pollPodcastStatus = async (podcastId) => {
    const maxAttempts = 30;
    let attempts = 0;
    
    const poll = async () => {
      try {
        const res = await api.getPodcast(podcastId);
        if (res.data.status === "completed" || res.data.status === "failed") {
          loadPodcasts();
          if (res.data.status === "completed") {
            toast.success("Podcast script generated!");
          } else {
            toast.error("Podcast generation failed");
          }
          return;
        }
        
        attempts++;
        if (attempts < maxAttempts) {
          setTimeout(poll, 2000);
        }
      } catch (error) {
        console.error("Error polling podcast:", error);
      }
    };
    
    poll();
  };

  const viewPodcastScript = async (podcast) => {
    try {
      const res = await api.getPodcast(podcast.id);
      setSelectedPodcast(res.data);
    } catch (error) {
      toast.error("Failed to load podcast details");
    }
  };

  return (
    <div className="space-y-6" data-testid="podcasts-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Podcast Studio</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Generate AI-powered podcast scripts</p>
        </div>
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogTrigger asChild>
            <Button className="gap-2" data-testid="generate-podcast-btn">
              <Mic className="w-4 h-4" />
              Generate Podcast
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Generate Podcast Script</DialogTitle>
              <DialogDescription>
                Create a professional podcast script with AI
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4 py-4">
              <div className="col-span-2 space-y-2">
                <Label>Podcast Title</Label>
                <Input
                  placeholder="e.g., Tech Talk Weekly"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  data-testid="podcast-title-input"
                />
              </div>
              <div className="col-span-2 space-y-2">
                <Label>Topic</Label>
                <Textarea
                  placeholder="What's this episode about?"
                  value={formData.topic}
                  onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
                  data-testid="podcast-topic-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Duration (minutes)</Label>
                <Select 
                  value={formData.duration_minutes.toString()} 
                  onValueChange={(v) => setFormData({ ...formData, duration_minutes: parseInt(v) })}
                >
                  <SelectTrigger data-testid="podcast-duration-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="15">15 minutes</SelectItem>
                    <SelectItem value="30">30 minutes</SelectItem>
                    <SelectItem value="45">45 minutes</SelectItem>
                    <SelectItem value="60">60 minutes</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Number of Hosts</Label>
                <Select 
                  value={formData.num_hosts.toString()} 
                  onValueChange={(v) => setFormData({ ...formData, num_hosts: parseInt(v) })}
                >
                  <SelectTrigger data-testid="podcast-hosts-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 Host (Solo)</SelectItem>
                    <SelectItem value="2">2 Hosts</SelectItem>
                    <SelectItem value="3">3 Hosts</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Host Style</Label>
                <Select 
                  value={formData.host_style} 
                  onValueChange={(v) => setFormData({ ...formData, host_style: v })}
                >
                  <SelectTrigger data-testid="podcast-style-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="conversational">Conversational</SelectItem>
                    <SelectItem value="educational">Educational</SelectItem>
                    <SelectItem value="interview">Interview Style</SelectItem>
                    <SelectItem value="storytelling">Storytelling</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Target Audience</Label>
                <Select 
                  value={formData.target_audience} 
                  onValueChange={(v) => setFormData({ ...formData, target_audience: v })}
                >
                  <SelectTrigger data-testid="podcast-audience-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">General</SelectItem>
                    <SelectItem value="professionals">Professionals</SelectItem>
                    <SelectItem value="beginners">Beginners</SelectItem>
                    <SelectItem value="experts">Experts</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
              <Button onClick={handleGenerate} disabled={generating} data-testid="submit-podcast-btn">
                {generating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Mic className="w-4 h-4 mr-2" />}
                Generate
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-violet-500" />
        </div>
      ) : podcasts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Mic className="w-12 h-12 text-slate-300 mb-4" />
            <p className="text-slate-500">No podcasts yet</p>
            <p className="text-sm text-slate-400">Generate your first podcast script</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {podcasts.map((podcast) => (
            <Card key={podcast.id} className="hover:shadow-lg transition-shadow" data-testid={`podcast-card-${podcast.id}`}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center">
                    <Radio className="w-5 h-5 text-white" />
                  </div>
                  <Badge variant={podcast.status === "completed" ? "default" : podcast.status === "generating" ? "secondary" : "destructive"}>
                    {podcast.status}
                  </Badge>
                </div>
                <CardTitle className="mt-2">{podcast.title}</CardTitle>
                <CardDescription className="line-clamp-2">{podcast.topic}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4 text-sm text-slate-500">
                  <span>{podcast.duration_minutes} min</span>
                  <span>{podcast.host_style}</span>
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  className="w-full" 
                  onClick={() => viewPodcastScript(podcast)}
                  disabled={podcast.status !== "completed"}
                  data-testid={`view-podcast-${podcast.id}`}
                >
                  <Eye className="w-4 h-4 mr-2" />
                  View Script
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Podcast Script Dialog */}
      <Dialog open={!!selectedPodcast} onOpenChange={() => setSelectedPodcast(null)}>
        <DialogContent className="sm:max-w-[800px] max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>{selectedPodcast?.title}</DialogTitle>
            <DialogDescription>
              {selectedPodcast?.topic}
            </DialogDescription>
          </DialogHeader>
          <Tabs defaultValue="script">
            <TabsList>
              <TabsTrigger value="script">Full Script</TabsTrigger>
              <TabsTrigger value="outline">Outline</TabsTrigger>
            </TabsList>
            <TabsContent value="script">
              <ScrollArea className="h-[400px] mt-4">
                <pre className="whitespace-pre-wrap text-sm bg-slate-50 dark:bg-slate-900 p-4 rounded-lg">
                  {selectedPodcast?.script || "Script not available"}
                </pre>
              </ScrollArea>
            </TabsContent>
            <TabsContent value="outline">
              <ScrollArea className="h-[400px] mt-4">
                <div className="space-y-2">
                  {selectedPodcast?.outline?.map((item, idx) => (
                    <div key={idx} className="p-3 bg-slate-50 dark:bg-slate-900 rounded-lg">
                      {item}
                    </div>
                  )) || <p>No outline available</p>}
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Projects Page
const ProjectsPage = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    tags: []
  });
  const [tagInput, setTagInput] = useState("");

  const loadProjects = useCallback(async () => {
    try {
      const res = await api.getProjects();
      setProjects(res.data);
    } catch (error) {
      toast.error("Failed to load projects");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const openCreateDialog = () => {
    setEditingProject(null);
    setFormData({ name: "", description: "", tags: [] });
    setShowDialog(true);
  };

  const openEditDialog = (project) => {
    setEditingProject(project);
    setFormData({
      name: project.name,
      description: project.description || "",
      tags: project.tags || []
    });
    setShowDialog(true);
  };

  const handleSave = async () => {
    if (!formData.name) {
      toast.error("Please enter a name");
      return;
    }

    setSaving(true);
    try {
      if (editingProject) {
        await api.updateProject(editingProject.id, formData);
        toast.success("Project updated!");
      } else {
        await api.createProject(formData);
        toast.success("Project created!");
      }
      setShowDialog(false);
      loadProjects();
    } catch (error) {
      toast.error(editingProject ? "Failed to update project" : "Failed to create project");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (projectId) => {
    if (!window.confirm("Are you sure you want to delete this project?")) return;
    
    try {
      await api.deleteProject(projectId);
      toast.success("Project deleted!");
      loadProjects();
    } catch (error) {
      toast.error("Failed to delete project");
    }
  };

  const addTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData({ ...formData, tags: [...formData.tags, tagInput.trim()] });
      setTagInput("");
    }
  };

  const removeTag = (tag) => {
    setFormData({ ...formData, tags: formData.tags.filter((t) => t !== tag) });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "completed": return "bg-emerald-100 text-emerald-700";
      case "in_progress": return "bg-blue-100 text-blue-700";
      case "archived": return "bg-slate-100 text-slate-700";
      default: return "bg-yellow-100 text-yellow-700";
    }
  };

  return (
    <div className="space-y-6" data-testid="projects-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Projects</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Manage your production projects</p>
        </div>
        <Button className="gap-2" onClick={openCreateDialog} data-testid="create-project-btn">
          <Plus className="w-4 h-4" />
          New Project
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-violet-500" />
        </div>
      ) : projects.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FolderKanban className="w-12 h-12 text-slate-300 mb-4" />
            <p className="text-slate-500">No projects yet</p>
            <p className="text-sm text-slate-400">Create your first project</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {projects.map((project) => (
            <Card key={project.id} data-testid={`project-card-${project.id}`}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold">{project.name}</h3>
                      <Badge className={getStatusColor(project.status)}>
                        {project.status?.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="text-slate-500 mb-3">{project.description || "No description"}</p>
                    <div className="flex flex-wrap gap-2">
                      {project.tags?.map((tag) => (
                        <Badge key={tag} variant="outline">{tag}</Badge>
                      ))}
                    </div>
                    <p className="text-xs text-slate-400 mt-3">
                      Created: {new Date(project.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => openEditDialog(project)} data-testid={`edit-project-${project.id}`}>
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleDelete(project.id)} className="text-red-500 hover:text-red-600" data-testid={`delete-project-${project.id}`}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editingProject ? "Edit Project" : "Create Project"}</DialogTitle>
            <DialogDescription>
              {editingProject ? "Update project details" : "Create a new production project"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input
                placeholder="Project name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                data-testid="project-name-input"
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                placeholder="Project description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                data-testid="project-description-input"
              />
            </div>
            <div className="space-y-2">
              <Label>Tags</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Add a tag"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
                  data-testid="project-tag-input"
                />
                <Button type="button" variant="outline" onClick={addTag}>Add</Button>
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {formData.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="cursor-pointer" onClick={() => removeTag(tag)}>
                    {tag} ×
                  </Badge>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving} data-testid="submit-project-btn">
              {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              {editingProject ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Analytics Page
const AnalyticsPage = () => {
  const [stats, setStats] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [statsRes, eventsRes] = await Promise.all([
        api.getStats(),
        api.getEvents()
      ]);
      setStats(statsRes.data);
      setEvents(eventsRes.data);
    } catch (error) {
      toast.error("Failed to load analytics");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-violet-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="analytics-page">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Analytics</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Platform metrics and insights</p>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6 text-center">
            <FolderKanban className="w-8 h-8 mx-auto mb-2 text-blue-500" />
            <p className="text-3xl font-bold">{stats?.total_projects || 0}</p>
            <p className="text-sm text-slate-500">Projects</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 text-center">
            <Workflow className="w-8 h-8 mx-auto mb-2 text-violet-500" />
            <p className="text-3xl font-bold">{stats?.total_workflows || 0}</p>
            <p className="text-sm text-slate-500">Workflows</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 text-center">
            <Bot className="w-8 h-8 mx-auto mb-2 text-emerald-500" />
            <p className="text-3xl font-bold">{stats?.total_chatbots || 0}</p>
            <p className="text-sm text-slate-500">Chatbots</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 text-center">
            <Mic className="w-8 h-8 mx-auto mb-2 text-orange-500" />
            <p className="text-3xl font-bold">{stats?.total_podcasts || 0}</p>
            <p className="text-sm text-slate-500">Podcasts</p>
          </CardContent>
        </Card>
      </div>

      {/* Workflow Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Workflow Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm">Success Rate</span>
                  <span className="text-sm font-medium">
                    {stats?.total_workflows > 0 
                      ? Math.round((stats?.workflows_completed / stats?.total_workflows) * 100) 
                      : 0}%
                  </span>
                </div>
                <Progress 
                  value={stats?.total_workflows > 0 
                    ? (stats?.workflows_completed / stats?.total_workflows) * 100 
                    : 0} 
                />
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold text-emerald-500">{stats?.workflows_completed || 0}</p>
                  <p className="text-xs text-slate-500">Completed</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-red-500">{stats?.workflows_failed || 0}</p>
                  <p className="text-xs text-slate-500">Failed</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Conversations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <MessageSquare className="w-12 h-12 mx-auto mb-4 text-blue-500" />
              <p className="text-4xl font-bold">{stats?.total_conversations || 0}</p>
              <p className="text-slate-500">Total Conversations</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Events */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[300px]">
            {events.length === 0 ? (
              <p className="text-center text-slate-500 py-8">No activity yet</p>
            ) : (
              <div className="space-y-3">
                {events.slice(0, 20).map((event) => (
                  <div key={event.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${
                        event.event_type === "created" ? "bg-emerald-500" :
                        event.event_type === "completed" ? "bg-blue-500" :
                        event.event_type === "failed" ? "bg-red-500" :
                        "bg-slate-400"
                      }`} />
                      <div>
                        <p className="text-sm font-medium">
                          {event.event_type} {event.entity_type}
                        </p>
                        <p className="text-xs text-slate-500">
                          {new Date(event.timestamp).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline">{event.entity_type}</Badge>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
};

// Streaming Page
const StreamingPage = () => {
  const [streams, setStreams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    destinations: [
      { platform: "youtube", stream_key: "", enabled: true },
      { platform: "twitch", stream_key: "", enabled: false },
      { platform: "facebook", stream_key: "", enabled: false }
    ]
  });

  const loadStreams = useCallback(async () => {
    try {
      const res = await api.getStreams();
      setStreams(res.data);
    } catch (error) {
      toast.error("Failed to load streams");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStreams();
  }, [loadStreams]);

  const handleCreate = async () => {
    if (!formData.title) {
      toast.error("Please enter a title");
      return;
    }

    setCreating(true);
    try {
      const enabledDestinations = formData.destinations.filter(d => d.enabled && d.stream_key);
      await api.createStream({
        title: formData.title,
        description: formData.description,
        destinations: enabledDestinations
      });
      toast.success("Stream created!");
      setShowDialog(false);
      setFormData({
        title: "",
        description: "",
        destinations: [
          { platform: "youtube", stream_key: "", enabled: true },
          { platform: "twitch", stream_key: "", enabled: false },
          { platform: "facebook", stream_key: "", enabled: false }
        ]
      });
      loadStreams();
    } catch (error) {
      toast.error("Failed to create stream");
    } finally {
      setCreating(false);
    }
  };

  const handleStartStream = async (streamId) => {
    try {
      await api.startStream(streamId);
      toast.success("Stream starting...");
      setTimeout(loadStreams, 3000);
    } catch (error) {
      toast.error("Failed to start stream");
    }
  };

  const handleStopStream = async (streamId) => {
    try {
      await api.stopStream(streamId);
      toast.success("Stream ended");
      loadStreams();
    } catch (error) {
      toast.error("Failed to stop stream");
    }
  };

  const handleDeleteStream = async (streamId) => {
    if (!window.confirm("Delete this stream?")) return;
    try {
      await api.deleteStream(streamId);
      toast.success("Stream deleted");
      loadStreams();
    } catch (error) {
      toast.error("Failed to delete stream");
    }
  };

  const updateDestination = (index, field, value) => {
    const newDests = [...formData.destinations];
    newDests[index] = { ...newDests[index], [field]: value };
    setFormData({ ...formData, destinations: newDests });
  };

  const getPlatformIcon = (platform) => {
    switch (platform) {
      case "youtube": return <Youtube className="w-4 h-4 text-red-500" />;
      case "twitch": return <Tv className="w-4 h-4 text-purple-500" />;
      case "facebook": return <Globe className="w-4 h-4 text-blue-500" />;
      default: return <Video className="w-4 h-4" />;
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "live": return <Badge className="bg-red-500 animate-pulse">● LIVE</Badge>;
      case "connecting": return <Badge variant="secondary">Connecting...</Badge>;
      case "ended": return <Badge variant="outline">Ended</Badge>;
      default: return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6" data-testid="streaming-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Multi-Platform Streaming</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Stream to multiple platforms simultaneously</p>
        </div>
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogTrigger asChild>
            <Button className="gap-2" data-testid="create-stream-btn">
              <Video className="w-4 h-4" />
              New Stream
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Create Stream</DialogTitle>
              <DialogDescription>
                Set up a multi-platform live stream
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Stream Title</Label>
                <Input
                  placeholder="e.g., Weekly Tech Talk"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  data-testid="stream-title-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  placeholder="What's this stream about?"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  data-testid="stream-description-input"
                />
              </div>
              <Separator />
              <div className="space-y-4">
                <Label>Streaming Destinations</Label>
                {formData.destinations.map((dest, idx) => (
                  <div key={idx} className="flex items-center gap-4 p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                    <div className="flex items-center gap-2">
                      {getPlatformIcon(dest.platform)}
                      <span className="font-medium capitalize">{dest.platform}</span>
                    </div>
                    <div className="flex-1">
                      <Input
                        placeholder="Stream Key"
                        type="password"
                        value={dest.stream_key}
                        onChange={(e) => updateDestination(idx, "stream_key", e.target.value)}
                        disabled={!dest.enabled}
                      />
                    </div>
                    <Switch
                      checked={dest.enabled}
                      onCheckedChange={(checked) => updateDestination(idx, "enabled", checked)}
                    />
                  </div>
                ))}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={creating} data-testid="submit-stream-btn">
                {creating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Video className="w-4 h-4 mr-2" />}
                Create Stream
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-violet-500" />
        </div>
      ) : streams.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Video className="w-12 h-12 text-slate-300 mb-4" />
            <p className="text-slate-500">No streams yet</p>
            <p className="text-sm text-slate-400">Create your first multi-platform stream</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {streams.map((stream) => (
            <Card key={stream.id} className={stream.status === "live" ? "border-red-500 border-2" : ""} data-testid={`stream-card-${stream.id}`}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${stream.status === "live" ? "bg-red-100 dark:bg-red-900" : "bg-slate-100 dark:bg-slate-800"}`}>
                      {stream.status === "live" ? (
                        <Circle className="w-6 h-6 text-red-500 fill-red-500 animate-pulse" />
                      ) : (
                        <Video className="w-6 h-6 text-slate-500" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">{stream.title}</h3>
                      <p className="text-sm text-slate-500">{stream.description || "No description"}</p>
                      <div className="flex items-center gap-2 mt-2">
                        {stream.destinations?.map((dest, idx) => (
                          <span key={idx} className="flex items-center gap-1 text-xs">
                            {getPlatformIcon(dest.platform)}
                          </span>
                        ))}
                        {stream.status === "live" && (
                          <span className="text-sm text-slate-500 ml-2">
                            👁 {stream.total_viewers || 0} viewers
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {getStatusBadge(stream.status)}
                    {stream.status === "idle" && (
                      <Button onClick={() => handleStartStream(stream.id)} className="gap-2" data-testid={`start-stream-${stream.id}`}>
                        <Play className="w-4 h-4" />
                        Go Live
                      </Button>
                    )}
                    {stream.status === "live" && (
                      <Button variant="destructive" onClick={() => handleStopStream(stream.id)} className="gap-2" data-testid={`stop-stream-${stream.id}`}>
                        <StopCircle className="w-4 h-4" />
                        End Stream
                      </Button>
                    )}
                    {stream.status !== "live" && (
                      <Button variant="outline" size="sm" onClick={() => handleDeleteStream(stream.id)} data-testid={`delete-stream-${stream.id}`}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>
                {stream.status === "live" && (
                  <div className="mt-4 p-3 rounded-lg bg-red-50 dark:bg-red-900/20">
                    <div className="flex items-center justify-between text-sm">
                      <span>Duration: {Math.floor((Date.now() - new Date(stream.started_at).getTime()) / 60000)} min</span>
                      <span>Peak Viewers: {stream.peak_viewers || 0}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

// Deployments Page
const DeploymentsPage = () => {
  const [deployments, setDeployments] = useState([]);
  const [systemHealth, setSystemHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [creating, setCreating] = useState(false);
  const [selectedDeployment, setSelectedDeployment] = useState(null);
  const [logs, setLogs] = useState([]);
  const [formData, setFormData] = useState({
    name: "",
    version: "1.0.0",
    environment: "development",
    replicas: 1,
    cpu_limit: "500m",
    memory_limit: "512Mi"
  });

  const loadData = useCallback(async () => {
    try {
      const [deploymentsRes, healthRes] = await Promise.all([
        api.getDeployments(),
        api.getSystemHealth()
      ]);
      setDeployments(deploymentsRes.data);
      setSystemHealth(healthRes.data);
    } catch (error) {
      toast.error("Failed to load deployments");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 10000); // Auto-refresh every 10s
    return () => clearInterval(interval);
  }, [loadData]);

  const handleCreate = async () => {
    if (!formData.name || !formData.version) {
      toast.error("Please fill in required fields");
      return;
    }

    setCreating(true);
    try {
      await api.createDeployment(formData);
      toast.success("Deployment started!");
      setShowDialog(false);
      setFormData({
        name: "",
        version: "1.0.0",
        environment: "development",
        replicas: 1,
        cpu_limit: "500m",
        memory_limit: "512Mi"
      });
      setTimeout(loadData, 2000);
    } catch (error) {
      toast.error("Failed to create deployment");
    } finally {
      setCreating(false);
    }
  };

  const handleAction = async (deploymentId, action, replicas = null) => {
    try {
      await api.deploymentAction(deploymentId, { action, replicas });
      toast.success(`Action '${action}' executed`);
      setTimeout(loadData, 1000);
    } catch (error) {
      toast.error(`Failed to ${action} deployment`);
    }
  };

  const viewLogs = async (deployment) => {
    setSelectedDeployment(deployment);
    try {
      const res = await api.getDeploymentLogs(deployment.id);
      setLogs(res.data.logs || []);
    } catch (error) {
      setLogs(["Failed to load logs"]);
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      running: "bg-emerald-500",
      building: "bg-yellow-500",
      deploying: "bg-blue-500",
      stopped: "bg-slate-500",
      failed: "bg-red-500",
      rolling_back: "bg-orange-500",
      pending: "bg-slate-400"
    };
    return <Badge className={styles[status] || "bg-slate-500"}>{status}</Badge>;
  };

  const getEnvBadge = (env) => {
    const styles = {
      production: "bg-red-100 text-red-700 border-red-200",
      staging: "bg-yellow-100 text-yellow-700 border-yellow-200",
      development: "bg-blue-100 text-blue-700 border-blue-200"
    };
    return <Badge variant="outline" className={styles[env]}>{env}</Badge>;
  };

  return (
    <div className="space-y-6" data-testid="deployments-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Deployments</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Monitor and manage your infrastructure</p>
        </div>
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogTrigger asChild>
            <Button className="gap-2" data-testid="create-deployment-btn">
              <Plus className="w-4 h-4" />
              New Deployment
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Create Deployment</DialogTitle>
              <DialogDescription>
                Deploy a new service to your infrastructure
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Service Name</Label>
                  <Input
                    placeholder="e.g., api-server"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    data-testid="deployment-name-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Version</Label>
                  <Input
                    placeholder="e.g., 1.0.0"
                    value={formData.version}
                    onChange={(e) => setFormData({ ...formData, version: e.target.value })}
                    data-testid="deployment-version-input"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Environment</Label>
                <Select value={formData.environment} onValueChange={(v) => setFormData({ ...formData, environment: v })}>
                  <SelectTrigger data-testid="deployment-env-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="development">Development</SelectItem>
                    <SelectItem value="staging">Staging</SelectItem>
                    <SelectItem value="production">Production</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Replicas</Label>
                  <Input
                    type="number"
                    min="1"
                    max="10"
                    value={formData.replicas}
                    onChange={(e) => setFormData({ ...formData, replicas: parseInt(e.target.value) })}
                    data-testid="deployment-replicas-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label>CPU Limit</Label>
                  <Select value={formData.cpu_limit} onValueChange={(v) => setFormData({ ...formData, cpu_limit: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="250m">250m</SelectItem>
                      <SelectItem value="500m">500m</SelectItem>
                      <SelectItem value="1000m">1 CPU</SelectItem>
                      <SelectItem value="2000m">2 CPU</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Memory</Label>
                  <Select value={formData.memory_limit} onValueChange={(v) => setFormData({ ...formData, memory_limit: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="256Mi">256 MB</SelectItem>
                      <SelectItem value="512Mi">512 MB</SelectItem>
                      <SelectItem value="1Gi">1 GB</SelectItem>
                      <SelectItem value="2Gi">2 GB</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={creating} data-testid="submit-deployment-btn">
                {creating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Server className="w-4 h-4 mr-2" />}
                Deploy
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* System Health Overview */}
      {systemHealth && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-500" />
              System Health
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 rounded-lg bg-slate-50 dark:bg-slate-800">
                <div className={`w-3 h-3 rounded-full mx-auto mb-2 ${systemHealth.status === "healthy" ? "bg-emerald-500" : "bg-yellow-500"}`} />
                <p className="text-sm font-medium capitalize">{systemHealth.status}</p>
                <p className="text-xs text-slate-500">Overall Status</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-slate-50 dark:bg-slate-800">
                <p className="text-2xl font-bold text-emerald-500">{systemHealth.services?.healthy || 0}</p>
                <p className="text-xs text-slate-500">Healthy Services</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-slate-50 dark:bg-slate-800">
                <p className="text-2xl font-bold text-blue-500">{systemHealth.deployments?.running || 0}</p>
                <p className="text-xs text-slate-500">Running Deployments</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-slate-50 dark:bg-slate-800">
                <p className="text-2xl font-bold text-violet-500">{systemHealth.streams?.live || 0}</p>
                <p className="text-xs text-slate-500">Live Streams</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-violet-500" />
        </div>
      ) : deployments.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Server className="w-12 h-12 text-slate-300 mb-4" />
            <p className="text-slate-500">No deployments yet</p>
            <p className="text-sm text-slate-400">Create your first deployment</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {deployments.map((deployment) => (
            <Card key={deployment.id} data-testid={`deployment-card-${deployment.id}`}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                      deployment.status === "running" ? "bg-emerald-100 dark:bg-emerald-900" : 
                      deployment.status === "failed" ? "bg-red-100 dark:bg-red-900" : 
                      "bg-slate-100 dark:bg-slate-800"
                    }`}>
                      <Server className={`w-6 h-6 ${
                        deployment.status === "running" ? "text-emerald-500" :
                        deployment.status === "failed" ? "text-red-500" :
                        "text-slate-500"
                      }`} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-lg">{deployment.name}</h3>
                        <span className="text-sm text-slate-500">v{deployment.version}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        {getStatusBadge(deployment.status)}
                        {getEnvBadge(deployment.environment)}
                      </div>
                      <div className="flex items-center gap-4 mt-3 text-sm text-slate-500">
                        <span className="flex items-center gap-1">
                          <Cpu className="w-4 h-4" />
                          {deployment.cpu_limit}
                        </span>
                        <span className="flex items-center gap-1">
                          <HardDrive className="w-4 h-4" />
                          {deployment.memory_limit}
                        </span>
                        <span className="flex items-center gap-1">
                          <Server className="w-4 h-4" />
                          {deployment.replicas}/{deployment.target_replicas} replicas
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {deployment.status === "running" && (
                      <>
                        <Button variant="outline" size="sm" onClick={() => handleAction(deployment.id, "scale", deployment.replicas + 1)} data-testid={`scale-up-${deployment.id}`}>
                          <ArrowUpDown className="w-4 h-4 mr-1" />
                          Scale
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleAction(deployment.id, "restart")} data-testid={`restart-${deployment.id}`}>
                          <RefreshCw className="w-4 h-4 mr-1" />
                          Restart
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleAction(deployment.id, "stop")} data-testid={`stop-${deployment.id}`}>
                          <Square className="w-4 h-4 mr-1" />
                          Stop
                        </Button>
                      </>
                    )}
                    {deployment.status === "stopped" && (
                      <Button variant="outline" size="sm" onClick={() => handleAction(deployment.id, "start")} data-testid={`start-${deployment.id}`}>
                        <Play className="w-4 h-4 mr-1" />
                        Start
                      </Button>
                    )}
                    {deployment.status === "failed" && (
                      <Button variant="outline" size="sm" onClick={() => handleAction(deployment.id, "rollback")} data-testid={`rollback-${deployment.id}`}>
                        <RotateCcw className="w-4 h-4 mr-1" />
                        Rollback
                      </Button>
                    )}
                    <Button variant="outline" size="sm" onClick={() => viewLogs(deployment)} data-testid={`logs-${deployment.id}`}>
                      <Terminal className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* Service Health */}
                {deployment.services && deployment.services.length > 0 && (
                  <div className="mt-4 p-4 rounded-lg bg-slate-50 dark:bg-slate-800">
                    <p className="text-sm font-medium mb-3">Services</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {deployment.services.map((service, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2 rounded bg-white dark:bg-slate-700">
                          <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${
                              service.status === "healthy" ? "bg-emerald-500" :
                              service.status === "degraded" ? "bg-yellow-500" :
                              "bg-red-500"
                            }`} />
                            <span className="text-sm">{service.name}</span>
                          </div>
                          <div className="text-xs text-slate-500">
                            CPU: {service.cpu_usage?.toFixed(1)}%
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Logs Dialog */}
      <Dialog open={!!selectedDeployment} onOpenChange={() => setSelectedDeployment(null)}>
        <DialogContent className="sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Terminal className="w-5 h-5" />
              {selectedDeployment?.name} Logs
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="h-[400px] mt-4">
            <div className="font-mono text-sm bg-slate-900 text-slate-100 p-4 rounded-lg">
              {logs.map((log, idx) => (
                <div key={idx} className="py-1 border-b border-slate-800 last:border-0">
                  {log}
                </div>
              ))}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Main App Component
function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="App min-h-screen bg-slate-50 dark:bg-slate-900">
      <BrowserRouter>
        <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
        <div className="lg:ml-64">
          <Header setIsSidebarOpen={setIsSidebarOpen} />
          <main className="p-4 md:p-6 lg:p-8">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/workflows" element={<WorkflowsPage />} />
              <Route path="/chatbots" element={<ChatbotsPage />} />
              <Route path="/podcasts" element={<PodcastsPage />} />
              <Route path="/streaming" element={<StreamingPage />} />
              <Route path="/deployments" element={<DeploymentsPage />} />
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
            </Routes>
          </main>
        </div>
        <Toaster position="top-right" />
      </BrowserRouter>
    </div>
  );
}

export default App;
