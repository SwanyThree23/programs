import { useState, useEffect, useCallback, useRef } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Link, useLocation } from "react-router-dom";
import axios from "axios";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import {
  LayoutDashboard, Video, Users, MessageSquare, CreditCard, Link2, Settings,
  Menu, X, Play, Plus, Loader2, CheckCircle, XCircle, Clock, Send, Trash2,
  Edit, Eye, Zap, Activity, TrendingUp, Radio, Sparkles, Globe, Youtube,
  Circle, Pause, StopCircle, RefreshCw, DollarSign, QrCode, Shield, Bot,
  Languages, Tv, Facebook, ExternalLink, Copy, Lock, Unlock, Crown, Star,
  Award, Mic, MicOff, VideoOff, UserPlus, LogOut, BarChart3, Webhook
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// API Service
const api = {
  // Platform
  getHealth: () => axios.get(`${API}/health`),
  getTiers: () => axios.get(`${API}/tiers`),
  
  // Users & Creators
  createUser: (email, username) => axios.post(`${API}/users?email=${email}&username=${username}`),
  getUser: (id) => axios.get(`${API}/users/${id}`),
  createCreator: (userId, displayName, bio) => axios.post(`${API}/creators?user_id=${userId}&display_name=${displayName}&bio=${bio}`),
  getCreator: (id) => axios.get(`${API}/creators/${id}`),
  getCreators: () => axios.get(`${API}/creators`),
  
  // Streams
  createStream: (creatorId, data) => axios.post(`${API}/streams?creator_id=${creatorId}`, data),
  getStreams: (status) => axios.get(`${API}/streams`, { params: { status } }),
  getStream: (id) => axios.get(`${API}/streams/${id}`),
  startStream: (id) => axios.post(`${API}/streams/${id}/start`),
  endStream: (id) => axios.post(`${API}/streams/${id}/end`),
  
  // Panels (20-person stages)
  joinPanel: (data) => axios.post(`${API}/panels/join`, data),
  getPanelMembers: (streamId) => axios.get(`${API}/panels/${streamId}/members`),
  leavePanel: (memberId) => axios.post(`${API}/panels/${memberId}/leave`),
  addRTMPDestination: (memberId, data) => axios.post(`${API}/panels/${memberId}/rtmp-destinations`, data),
  startRTMPFanout: (memberId, destId) => axios.post(`${API}/panels/${memberId}/rtmp-destinations/${destId}/start`),
  stopRTMPFanout: (memberId, destId) => axios.post(`${API}/panels/${memberId}/rtmp-destinations/${destId}/stop`),
  
  // Watch Parties
  createWatchParty: (hostId, data) => axios.post(`${API}/watch-parties?host_id=${hostId}`, data),
  getWatchParty: (id) => axios.get(`${API}/watch-parties/${id}`),
  joinWatchParty: (partyId, userId) => axios.post(`${API}/watch-parties/${partyId}/join?user_id=${userId}`),
  broadcastSync: (partyId, timestamp) => axios.post(`${API}/watch-parties/${partyId}/sync?video_timestamp=${timestamp}`),
  
  // Chat
  sendChat: (userId, data) => axios.post(`${API}/chat/send?user_id=${userId}`, data),
  getChatHistory: (streamId) => axios.get(`${API}/chat/${streamId}`),
  translateMessage: (msgId, lang) => axios.post(`${API}/chat/${msgId}/translate?target_language=${lang}`),
  askSwanyBot: (streamId, question) => axios.post(`${API}/chat/swanybot?stream_id=${streamId}&question=${question}`),
  
  // Subscriptions & Payments
  createSubscription: (userId, data) => axios.post(`${API}/subscriptions?user_id=${userId}`, data),
  getUserSubscriptions: (userId) => axios.get(`${API}/subscriptions/user/${userId}`),
  getCreatorSubscribers: (creatorId) => axios.get(`${API}/subscriptions/creator/${creatorId}`),
  unlockStream: (userId, data) => axios.post(`${API}/payments/unlock?user_id=${userId}`, data),
  getPaymentLinks: (creatorId, amount) => axios.get(`${API}/creators/${creatorId}/payment-links`, { params: { amount } }),
  
  // Embeds
  createEmbedSession: (streamId) => axios.post(`${API}/embed/session?stream_id=${streamId}`),
  embedHeartbeat: (sessionId, watchTime) => axios.post(`${API}/embed/session/${sessionId}/heartbeat?watch_time=${watchTime}`),
  getEmbedInfo: (streamId) => axios.get(`${API}/embed/${streamId}`),
  
  // Webhooks
  createWebhook: (creatorId, data) => axios.post(`${API}/webhooks?creator_id=${creatorId}`, data),
  getWebhooks: (creatorId) => axios.get(`${API}/webhooks/${creatorId}`),
  deleteWebhook: (id) => axios.delete(`${API}/webhooks/${id}`),
  getWebhookEvents: () => axios.get(`${API}/webhooks/events/list`),
  
  // Custom Links & QR
  generateLink: (creatorId, data) => axios.post(`${API}/links?creator_id=${creatorId}`, data),
  resolveLink: (code) => axios.get(`${API}/links/${code}`),
  getQRCode: (code) => `${API}/links/${code}/qr`,
  getCreatorLinks: (creatorId) => axios.get(`${API}/creators/${creatorId}/links`),
  
  // Vault Pro
  storeSecret: (userId, data) => axios.post(`${API}/vault/secrets?user_id=${userId}`, data),
  getSecrets: (userId) => axios.get(`${API}/vault/secrets?user_id=${userId}`),
  
  // AI Tools
  aiChat: (messages, compress) => axios.post(`${API}/ai/chat?compress=${compress}`, messages),
  aiModerate: (content, userId) => axios.post(`${API}/ai/moderate?content=${content}&user_id=${userId}`),
  getLanguages: () => axios.get(`${API}/ai/languages`),
  
  // Analytics
  getPlatformAnalytics: () => axios.get(`${API}/analytics/platform`),
  getCreatorAnalytics: (id) => axios.get(`${API}/analytics/creator/${id}`),
};

// Navigation Items
const navItems = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/streams", label: "Live Streams", icon: Video },
  { path: "/panels", label: "Panels (20)", icon: Users },
  { path: "/chat", label: "Chat & AI", icon: MessageSquare },
  { path: "/monetization", label: "Monetization", icon: DollarSign },
  { path: "/links", label: "Links & QR", icon: Link2 },
  { path: "/webhooks", label: "Webhooks", icon: Webhook },
  { path: "/vault", label: "Vault Pro", icon: Shield },
];

// Tier Colors
const tierColors = {
  free: "bg-slate-100 text-slate-700",
  silver: "bg-slate-200 text-slate-800",
  gold: "bg-yellow-100 text-yellow-800",
  platinum: "bg-purple-100 text-purple-800"
};

const tierIcons = {
  free: null,
  silver: Star,
  gold: Crown,
  platinum: Award
};

// Sidebar Component
const Sidebar = ({ isOpen, setIsOpen }) => {
  const location = useLocation();

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setIsOpen(false)} />
      )}
      <aside className={`fixed top-0 left-0 z-50 h-full w-64 bg-gradient-to-b from-indigo-950 to-purple-900 transform transition-transform duration-300 ease-in-out lg:translate-x-0 ${isOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between p-4 border-b border-indigo-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center">
                <Video className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white">SeeWhy LIVE</h1>
                <p className="text-xs text-indigo-300">SwanyThree Platform</p>
              </div>
            </div>
            <button className="lg:hidden text-indigo-300 hover:text-white" onClick={() => setIsOpen(false)}>
              <X className="w-5 h-5" />
            </button>
          </div>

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
                      ? "bg-pink-600 text-white shadow-lg shadow-pink-500/30"
                      : "text-indigo-200 hover:bg-indigo-800/50 hover:text-white"
                  }`}
                  onClick={() => setIsOpen(false)}
                  data-testid={`nav-${item.label.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="p-4 border-t border-indigo-800">
            <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-indigo-800/30">
              <Badge className="bg-gradient-to-r from-yellow-400 to-orange-500 text-black">
                90/10 Split
              </Badge>
              <span className="text-xs text-indigo-300">Creator-First</span>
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
        <button className="lg:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => setIsSidebarOpen(true)} data-testid="mobile-menu-button">
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex-1" />
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="hidden sm:flex gap-1 bg-pink-50 text-pink-700 border-pink-200">
            <Circle className="w-2 h-2 fill-pink-500 text-pink-500" />
            Platform Active
          </Badge>
        </div>
      </div>
    </header>
  );
};

// Dashboard Page
const Dashboard = () => {
  const [analytics, setAnalytics] = useState(null);
  const [tiers, setTiers] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [analyticsRes, tiersRes] = await Promise.all([
        api.getPlatformAnalytics(),
        api.getTiers()
      ]);
      setAnalytics(analyticsRes.data);
      setTiers(tiersRes.data);
    } catch (error) {
      console.error("Error loading dashboard:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  if (loading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-pink-500" /></div>;
  }

  return (
    <div className="space-y-6" data-testid="dashboard-page">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent">SeeWhy LIVE Dashboard</h1>
        <p className="text-slate-500 mt-1">SwanyThree Ultimate Streaming Platform</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-pink-200 bg-gradient-to-br from-pink-50 to-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-pink-600">Live Streams</p>
                <p className="text-3xl font-bold">{analytics?.streams?.live || 0}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-pink-500 flex items-center justify-center">
                <Radio className="w-6 h-6 text-white animate-pulse" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-purple-600">Total Creators</p>
                <p className="text-3xl font-bold">{analytics?.creators || 0}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-purple-500 flex items-center justify-center">
                <Users className="w-6 h-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50 to-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-emerald-600">Creator Payouts</p>
                <p className="text-3xl font-bold">${((analytics?.revenue?.creator_payouts_cents || 0) / 100).toFixed(2)}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-500 flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-blue-200 bg-gradient-to-br from-blue-50 to-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-600">Active Subs</p>
                <p className="text-3xl font-bold">{analytics?.subscriptions || 0}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-blue-500 flex items-center justify-center">
                <Crown className="w-6 h-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Revenue Split Showcase */}
      <Card className="border-2 border-yellow-400 bg-gradient-to-r from-yellow-50 to-orange-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-yellow-500" />
            90/10 Creator-First Revenue Split
          </CardTitle>
          <CardDescription>Creators keep 90% of all subscription and payment revenue</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <div className="flex justify-between mb-2">
                <span className="text-sm font-medium text-emerald-600">Creator: 90%</span>
                <span className="text-sm font-medium text-slate-500">Platform: 10%</span>
              </div>
              <Progress value={90} className="h-4 bg-slate-200" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Subscription Tiers */}
      <Card>
        <CardHeader>
          <CardTitle>Subscription Tiers</CardTitle>
          <CardDescription>Flexible pricing with creator-first payouts</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {tiers.map((tier) => {
              const TierIcon = tierIcons[tier.tier];
              return (
                <div key={tier.tier} className={`p-4 rounded-lg border ${tier.tier === 'gold' ? 'border-yellow-400 bg-yellow-50' : 'border-slate-200'}`}>
                  <div className="flex items-center gap-2 mb-2">
                    {TierIcon && <TierIcon className="w-5 h-5 text-yellow-500" />}
                    <span className="font-bold capitalize">{tier.tier}</span>
                  </div>
                  <p className="text-2xl font-bold">${tier.price}<span className="text-sm text-slate-500">/mo</span></p>
                  <div className="mt-2 text-xs space-y-1">
                    <p className="text-emerald-600">Creator gets: ${tier.creator_payout.toFixed(2)}</p>
                    <p className="text-slate-400">Platform fee: ${tier.platform_fee.toFixed(2)}</p>
                  </div>
                  <div className="mt-3 text-xs text-slate-500">
                    <p>• {tier.features.max_resolution}</p>
                    <p>• {tier.features.panel_guests} panel guests</p>
                    <p>• {tier.features.rtmp_destinations} RTMP destinations</p>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-pink-500" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link to="/streams">
              <Button className="w-full justify-start gap-2 bg-pink-500 hover:bg-pink-600" data-testid="quick-create-stream">
                <Video className="w-4 h-4" /> Create Stream
              </Button>
            </Link>
            <Link to="/panels">
              <Button className="w-full justify-start gap-2" variant="outline" data-testid="quick-join-panel">
                <Users className="w-4 h-4" /> Join Panel (20 guests)
              </Button>
            </Link>
            <Link to="/monetization">
              <Button className="w-full justify-start gap-2" variant="outline" data-testid="quick-monetization">
                <DollarSign className="w-4 h-4" /> Set Up Monetization
              </Button>
            </Link>
            <Link to="/vault">
              <Button className="w-full justify-start gap-2" variant="outline" data-testid="quick-vault">
                <Shield className="w-4 h-4" /> Vault Pro Secrets
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-purple-500" />
              SwanyThree Ecosystem
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="p-3 rounded-lg bg-purple-50 border border-purple-200">
              <div className="flex items-center gap-2 mb-1">
                <Shield className="w-4 h-4 text-purple-600" />
                <span className="font-medium">Vault Pro</span>
              </div>
              <p className="text-xs text-purple-600">AES-256-GCM encrypted API key storage</p>
            </div>
            <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="w-4 h-4 text-blue-600" />
                <span className="font-medium">AI Tools Wrapper Pro</span>
              </div>
              <p className="text-xs text-blue-600">LLMLingua + OpenRouter (50% token savings)</p>
            </div>
            <div className="p-3 rounded-lg bg-pink-50 border border-pink-200">
              <div className="flex items-center gap-2 mb-1">
                <Bot className="w-4 h-4 text-pink-600" />
                <span className="font-medium">SwanyBot Pro Ultimate</span>
              </div>
              <p className="text-xs text-pink-600">AI moderation & chat assistant</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

// Streams Page
const StreamsPage = () => {
  const [streams, setStreams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({ title: "", description: "", panel_mode: false });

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

  useEffect(() => { loadStreams(); }, [loadStreams]);

  const handleCreate = async () => {
    if (!formData.title) { toast.error("Please enter a title"); return; }
    setCreating(true);
    try {
      // Create a demo creator first
      const userRes = await api.createUser(`demo${Date.now()}@seewhy.live`, `creator_${Date.now()}`);
      const creatorRes = await api.createCreator(userRes.data.id, formData.title.split(" ")[0], "Demo creator");
      
      const res = await api.createStream(creatorRes.data.id, formData);
      toast.success(`Stream created! Key: ${res.data.stream_key}`);
      setShowDialog(false);
      setFormData({ title: "", description: "", panel_mode: false });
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
      toast.success("Stream started!");
      loadStreams();
    } catch (error) {
      toast.error("Failed to start stream");
    }
  };

  const handleEndStream = async (streamId) => {
    try {
      await api.endStream(streamId);
      toast.success("Stream ended");
      loadStreams();
    } catch (error) {
      toast.error("Failed to end stream");
    }
  };

  return (
    <div className="space-y-6" data-testid="streams-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Live Streams</h1>
          <p className="text-slate-500 mt-1">Create and manage your streams</p>
        </div>
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogTrigger asChild>
            <Button className="gap-2 bg-pink-500 hover:bg-pink-600" data-testid="create-stream-btn">
              <Plus className="w-4 h-4" /> New Stream
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Stream</DialogTitle>
              <DialogDescription>Set up a new live stream</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Title</Label>
                <Input placeholder="My Awesome Stream" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} data-testid="stream-title-input" />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea placeholder="What's this stream about?" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>Panel Mode (20 guests)</Label>
                  <p className="text-xs text-slate-500">Enable multi-person panel with RTMP fanout</p>
                </div>
                <Switch checked={formData.panel_mode} onCheckedChange={(checked) => setFormData({ ...formData, panel_mode: checked })} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={creating} className="bg-pink-500 hover:bg-pink-600" data-testid="submit-stream-btn">
                {creating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Video className="w-4 h-4 mr-2" />} Create
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-pink-500" /></div>
      ) : streams.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Video className="w-12 h-12 text-slate-300 mb-4" />
            <p className="text-slate-500">No streams yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {streams.map((stream) => (
            <Card key={stream.id} className={stream.status === "live" ? "border-pink-500 border-2" : ""} data-testid={`stream-card-${stream.id}`}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${stream.status === "live" ? "bg-pink-100" : "bg-slate-100"}`}>
                      {stream.status === "live" ? <Radio className="w-6 h-6 text-pink-500 animate-pulse" /> : <Video className="w-6 h-6 text-slate-500" />}
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">{stream.title}</h3>
                      <p className="text-sm text-slate-500">{stream.description || "No description"}</p>
                      <div className="flex items-center gap-2 mt-1">
                        {stream.panel_mode && <Badge variant="outline" className="text-xs">Panel Mode (20)</Badge>}
                        <span className="text-xs text-slate-400">👁 {stream.viewer_count || 0} viewers</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge className={stream.status === "live" ? "bg-pink-500 animate-pulse" : "bg-slate-500"}>{stream.status === "live" ? "● LIVE" : stream.status}</Badge>
                    {stream.status === "idle" && (
                      <Button onClick={() => handleStartStream(stream.id)} className="bg-pink-500 hover:bg-pink-600" data-testid={`start-stream-${stream.id}`}>
                        <Play className="w-4 h-4 mr-1" /> Go Live
                      </Button>
                    )}
                    {stream.status === "live" && (
                      <Button variant="destructive" onClick={() => handleEndStream(stream.id)} data-testid={`end-stream-${stream.id}`}>
                        <StopCircle className="w-4 h-4 mr-1" /> End
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

// Panels Page (20-Person Stages)
const PanelsPage = () => {
  const [streams, setStreams] = useState([]);
  const [selectedStream, setSelectedStream] = useState(null);
  const [panelMembers, setPanelMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [username, setUsername] = useState("");
  const [showRTMPDialog, setShowRTMPDialog] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [rtmpData, setRtmpData] = useState({ platform: "youtube", rtmp_url: "", stream_key: "" });

  const loadStreams = useCallback(async () => {
    try {
      const res = await api.getStreams();
      const panelStreams = res.data.filter(s => s.panel_mode);
      setStreams(panelStreams);
    } catch (error) {
      toast.error("Failed to load streams");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadStreams(); }, [loadStreams]);

  const loadPanelMembers = async (streamId) => {
    try {
      const res = await api.getPanelMembers(streamId);
      setPanelMembers(res.data);
    } catch (error) {
      console.error("Failed to load panel members");
    }
  };

  useEffect(() => {
    if (selectedStream) {
      loadPanelMembers(selectedStream.id);
      const interval = setInterval(() => loadPanelMembers(selectedStream.id), 5000);
      return () => clearInterval(interval);
    }
  }, [selectedStream]);

  const handleJoinPanel = async () => {
    if (!username || !selectedStream) { toast.error("Please enter a username"); return; }
    setJoining(true);
    try {
      await api.joinPanel({ stream_id: selectedStream.id, username, role: "guest" });
      toast.success("Joined panel!");
      setUsername("");
      loadPanelMembers(selectedStream.id);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to join panel");
    } finally {
      setJoining(false);
    }
  };

  const handleLeavePanel = async (memberId) => {
    try {
      await api.leavePanel(memberId);
      toast.success("Left panel");
      loadPanelMembers(selectedStream.id);
    } catch (error) {
      toast.error("Failed to leave panel");
    }
  };

  const handleAddRTMP = async () => {
    if (!rtmpData.rtmp_url || !rtmpData.stream_key) { toast.error("Please fill all fields"); return; }
    try {
      await api.addRTMPDestination(selectedMember.id, { panel_member_id: selectedMember.id, ...rtmpData });
      toast.success("RTMP destination added!");
      setShowRTMPDialog(false);
      setRtmpData({ platform: "youtube", rtmp_url: "", stream_key: "" });
      loadPanelMembers(selectedStream.id);
    } catch (error) {
      toast.error("Failed to add RTMP destination");
    }
  };

  const getPlatformIcon = (platform) => {
    switch (platform) {
      case "youtube": return <Youtube className="w-4 h-4 text-red-500" />;
      case "twitch": return <Tv className="w-4 h-4 text-purple-500" />;
      case "facebook": return <Facebook className="w-4 h-4 text-blue-500" />;
      default: return <Globe className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-6" data-testid="panels-page">
      <div>
        <h1 className="text-3xl font-bold">20-Person Panels</h1>
        <p className="text-slate-500 mt-1">Manage panel guests with individual RTMP fanout</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Stream Selection */}
        <Card>
          <CardHeader>
            <CardTitle>Panel Streams</CardTitle>
            <CardDescription>Select a panel-enabled stream</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Loader2 className="w-6 h-6 animate-spin mx-auto" />
            ) : streams.length === 0 ? (
              <p className="text-sm text-slate-500 text-center">No panel streams. Create one first!</p>
            ) : (
              <div className="space-y-2">
                {streams.map((stream) => (
                  <Button
                    key={stream.id}
                    variant={selectedStream?.id === stream.id ? "default" : "outline"}
                    className="w-full justify-start"
                    onClick={() => setSelectedStream(stream)}
                  >
                    {stream.status === "live" && <Circle className="w-2 h-2 fill-pink-500 text-pink-500 mr-2" />}
                    {stream.title}
                  </Button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Panel Members */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Panel Members ({panelMembers.length}/20)</CardTitle>
                <CardDescription>{selectedStream?.title || "Select a stream"}</CardDescription>
              </div>
              {selectedStream && (
                <div className="flex gap-2">
                  <Input placeholder="Your username" value={username} onChange={(e) => setUsername(e.target.value)} className="w-40" />
                  <Button onClick={handleJoinPanel} disabled={joining || panelMembers.length >= 20} className="bg-pink-500 hover:bg-pink-600">
                    {joining ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                  </Button>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {!selectedStream ? (
              <p className="text-center text-slate-500 py-8">Select a stream to view panel members</p>
            ) : panelMembers.length === 0 ? (
              <p className="text-center text-slate-500 py-8">No panel members yet. Join the panel!</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {panelMembers.map((member) => (
                  <div key={member.id} className="p-4 rounded-lg border bg-slate-50">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarFallback className="bg-pink-100 text-pink-600">{member.username?.charAt(0).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{member.username}</p>
                          <Badge variant="outline" className="text-xs capitalize">{member.role}</Badge>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button size="sm" variant="outline" onClick={() => { setSelectedMember(member); setShowRTMPDialog(true); }}>
                          <ExternalLink className="w-3 h-3" />
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleLeavePanel(member.id)}>
                          <LogOut className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                    
                    {/* RTMP Destinations */}
                    <div className="space-y-2">
                      <p className="text-xs text-slate-500 font-medium">RTMP Destinations:</p>
                      {member.rtmp_destinations?.length > 0 ? (
                        member.rtmp_destinations.map((dest, idx) => (
                          <div key={idx} className="flex items-center justify-between p-2 rounded bg-white border">
                            <div className="flex items-center gap-2">
                              {getPlatformIcon(dest.platform)}
                              <span className="text-sm capitalize">{dest.platform}</span>
                            </div>
                            <Badge className={dest.status === "live" ? "bg-pink-500" : "bg-slate-400"}>{dest.status}</Badge>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-slate-400">No destinations configured</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add RTMP Dialog */}
      <Dialog open={showRTMPDialog} onOpenChange={setShowRTMPDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add RTMP Destination</DialogTitle>
            <DialogDescription>Stream to {selectedMember?.username}'s external platforms</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Platform</Label>
              <Select value={rtmpData.platform} onValueChange={(v) => setRtmpData({ ...rtmpData, platform: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="youtube">YouTube</SelectItem>
                  <SelectItem value="twitch">Twitch</SelectItem>
                  <SelectItem value="facebook">Facebook</SelectItem>
                  <SelectItem value="tiktok">TikTok</SelectItem>
                  <SelectItem value="custom">Custom RTMP</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>RTMP URL</Label>
              <Input placeholder="rtmp://a.rtmp.youtube.com/live2" value={rtmpData.rtmp_url} onChange={(e) => setRtmpData({ ...rtmpData, rtmp_url: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Stream Key</Label>
              <Input type="password" placeholder="Your stream key" value={rtmpData.stream_key} onChange={(e) => setRtmpData({ ...rtmpData, stream_key: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRTMPDialog(false)}>Cancel</Button>
            <Button onClick={handleAddRTMP} className="bg-pink-500 hover:bg-pink-600">Add Destination</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Chat & AI Page
const ChatPage = () => {
  const [streams, setStreams] = useState([]);
  const [selectedStream, setSelectedStream] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [username, setUsername] = useState("Viewer");
  const [sending, setSending] = useState(false);
  const [languages, setLanguages] = useState([]);
  const [selectedLang, setSelectedLang] = useState("en");
  const [swanyBotQuestion, setSwanyBotQuestion] = useState("");
  const [askingBot, setAskingBot] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [streamsRes, langsRes] = await Promise.all([
          api.getStreams("live"),
          api.getLanguages()
        ]);
        setStreams(streamsRes.data);
        setLanguages(langsRes.data.languages || []);
      } catch (error) {
        console.error("Failed to load data");
      }
    };
    loadData();
  }, []);

  const loadMessages = useCallback(async () => {
    if (!selectedStream) return;
    try {
      const res = await api.getChatHistory(selectedStream.id);
      setMessages(res.data);
    } catch (error) {
      console.error("Failed to load messages");
    }
  }, [selectedStream]);

  useEffect(() => {
    if (selectedStream) {
      loadMessages();
      const interval = setInterval(loadMessages, 3000);
      return () => clearInterval(interval);
    }
  }, [selectedStream, loadMessages]);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedStream) return;
    setSending(true);
    try {
      await api.sendChat("anonymous", { stream_id: selectedStream.id, message: newMessage, username });
      setNewMessage("");
      loadMessages();
    } catch (error) {
      if (error.response?.status === 403) {
        toast.error("Message blocked by AI moderation");
      } else {
        toast.error("Failed to send message");
      }
    } finally {
      setSending(false);
    }
  };

  const handleTranslate = async (msgId) => {
    try {
      const res = await api.translateMessage(msgId, selectedLang);
      toast.success(`Translated: ${res.data.translated}`);
    } catch (error) {
      toast.error("Translation failed");
    }
  };

  const handleAskSwanyBot = async () => {
    if (!swanyBotQuestion.trim() || !selectedStream) return;
    setAskingBot(true);
    try {
      const res = await api.askSwanyBot(selectedStream.id, swanyBotQuestion);
      toast.success(`SwanyBot: ${res.data.response}`);
      setSwanyBotQuestion("");
    } catch (error) {
      toast.error("SwanyBot error");
    } finally {
      setAskingBot(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="chat-page">
      <div>
        <h1 className="text-3xl font-bold">Multilingual Chat & AI</h1>
        <p className="text-slate-500 mt-1">Real-time translation (100+ languages) + SwanyBot AI moderation</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Stream Selection */}
        <Card>
          <CardHeader>
            <CardTitle>Live Streams</CardTitle>
          </CardHeader>
          <CardContent>
            {streams.length === 0 ? (
              <p className="text-sm text-slate-500">No live streams</p>
            ) : (
              <div className="space-y-2">
                {streams.map((stream) => (
                  <Button
                    key={stream.id}
                    variant={selectedStream?.id === stream.id ? "default" : "outline"}
                    className="w-full justify-start"
                    onClick={() => setSelectedStream(stream)}
                  >
                    <Radio className="w-3 h-3 mr-2 text-pink-500" />
                    {stream.title}
                  </Button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Chat Window */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                Chat {selectedStream && `- ${selectedStream.title}`}
              </CardTitle>
              <div className="flex items-center gap-2">
                <Select value={selectedLang} onValueChange={setSelectedLang}>
                  <SelectTrigger className="w-24">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {languages.map((lang) => (
                      <SelectItem key={lang} value={lang}>{lang.toUpperCase()}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px] mb-4 p-4 rounded-lg bg-slate-50">
              {messages.length === 0 ? (
                <p className="text-center text-slate-500">No messages yet</p>
              ) : (
                <div className="space-y-3">
                  {messages.map((msg) => (
                    <div key={msg.id} className={`p-3 rounded-lg ${msg.is_moderated ? "bg-yellow-50 border border-yellow-200" : "bg-white border"}`}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-sm">{msg.username}</span>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">{msg.original_language}</Badge>
                          <Button size="sm" variant="ghost" onClick={() => handleTranslate(msg.id)}>
                            <Languages className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                      <p className="text-sm">{msg.message}</p>
                      {msg.is_moderated && (
                        <Badge className="mt-1 bg-yellow-500 text-xs">AI Flagged</Badge>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>

            {selectedStream && (
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Input placeholder="Your name" value={username} onChange={(e) => setUsername(e.target.value)} className="w-32" />
                  <Input placeholder="Type a message..." value={newMessage} onChange={(e) => setNewMessage(e.target.value)} onKeyPress={(e) => e.key === "Enter" && handleSendMessage()} className="flex-1" />
                  <Button onClick={handleSendMessage} disabled={sending} className="bg-pink-500 hover:bg-pink-600">
                    {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  </Button>
                </div>

                <Separator />

                <div className="flex gap-2">
                  <Input placeholder="Ask SwanyBot..." value={swanyBotQuestion} onChange={(e) => setSwanyBotQuestion(e.target.value)} className="flex-1" />
                  <Button onClick={handleAskSwanyBot} disabled={askingBot} variant="outline">
                    {askingBot ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bot className="w-4 h-4" />}
                    Ask AI
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

// Monetization Page
const MonetizationPage = () => {
  const [tiers, setTiers] = useState([]);
  const [creators, setCreators] = useState([]);
  const [selectedCreator, setSelectedCreator] = useState(null);
  const [paymentLinks, setPaymentLinks] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [tiersRes, creatorsRes] = await Promise.all([
          api.getTiers(),
          api.getCreators()
        ]);
        setTiers(tiersRes.data);
        setCreators(creatorsRes.data);
      } catch (error) {
        console.error("Failed to load data");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const loadPaymentLinks = async (creatorId) => {
    try {
      const res = await api.getPaymentLinks(creatorId);
      setPaymentLinks(res.data.direct_payment_links || {});
    } catch (error) {
      console.error("Failed to load payment links");
    }
  };

  useEffect(() => {
    if (selectedCreator) {
      loadPaymentLinks(selectedCreator.id);
    }
  }, [selectedCreator]);

  const handleSubscribe = async (tier) => {
    if (!selectedCreator) { toast.error("Select a creator first"); return; }
    try {
      await api.createSubscription("demo_user", { creator_id: selectedCreator.id, tier });
      toast.success(`Subscribed to ${selectedCreator.display_name} at ${tier} tier!`);
    } catch (error) {
      toast.error("Subscription failed");
    }
  };

  return (
    <div className="space-y-6" data-testid="monetization-page">
      <div>
        <h1 className="text-3xl font-bold">Monetization</h1>
        <p className="text-slate-500 mt-1">90/10 creator-first revenue split</p>
      </div>

      {/* Revenue Split Banner */}
      <Card className="border-2 border-yellow-400 bg-gradient-to-r from-yellow-50 to-orange-50">
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center">
              <Crown className="w-8 h-8 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold">90% to Creators</h3>
              <p className="text-slate-600">The most creator-friendly revenue split in the industry</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Subscription Tiers */}
        <Card>
          <CardHeader>
            <CardTitle>Subscription Tiers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {tiers.map((tier) => {
                const TierIcon = tierIcons[tier.tier];
                return (
                  <div key={tier.tier} className={`p-4 rounded-lg border ${tier.tier === "gold" ? "border-yellow-400 bg-yellow-50" : ""}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {TierIcon && <TierIcon className="w-5 h-5 text-yellow-500" />}
                        <div>
                          <p className="font-bold capitalize">{tier.tier}</p>
                          <p className="text-2xl font-bold">${tier.price}<span className="text-sm text-slate-500">/mo</span></p>
                        </div>
                      </div>
                      <Button onClick={() => handleSubscribe(tier.tier)} disabled={!selectedCreator} className={tier.tier === "gold" ? "bg-yellow-500 hover:bg-yellow-600" : ""}>
                        Subscribe
                      </Button>
                    </div>
                    <div className="mt-2 text-sm">
                      <p className="text-emerald-600">Creator gets: ${tier.creator_payout.toFixed(2)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Creator Selection */}
        <Card>
          <CardHeader>
            <CardTitle>Select Creator</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Loader2 className="w-6 h-6 animate-spin mx-auto" />
            ) : creators.length === 0 ? (
              <p className="text-slate-500 text-center">No creators yet</p>
            ) : (
              <div className="space-y-3">
                {creators.map((creator) => (
                  <Button
                    key={creator.id}
                    variant={selectedCreator?.id === creator.id ? "default" : "outline"}
                    className="w-full justify-start"
                    onClick={() => setSelectedCreator(creator)}
                  >
                    <Avatar className="w-8 h-8 mr-2">
                      <AvatarFallback>{creator.display_name?.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="text-left">
                      <p>{creator.display_name}</p>
                      <p className="text-xs opacity-70">{creator.subscriber_count || 0} subscribers</p>
                    </div>
                  </Button>
                ))}
              </div>
            )}

            {selectedCreator && Object.keys(paymentLinks).length > 0 && (
              <div className="mt-6">
                <p className="font-medium mb-3">Direct Payment (100% to creator)</p>
                <div className="space-y-2">
                  {Object.entries(paymentLinks).map(([type, url]) => (
                    <a key={type} href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 p-3 rounded-lg bg-slate-50 hover:bg-slate-100">
                      <span className="capitalize">{type}</span>
                      <ExternalLink className="w-4 h-4 ml-auto" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

// Links & QR Page
const LinksPage = () => {
  const [links, setLinks] = useState([]);
  const [creators, setCreators] = useState([]);
  const [selectedCreator, setSelectedCreator] = useState(null);
  const [showDialog, setShowDialog] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({ link_type: "stream", target_id: "" });

  useEffect(() => {
    const loadCreators = async () => {
      try {
        const res = await api.getCreators();
        setCreators(res.data);
        if (res.data.length > 0) setSelectedCreator(res.data[0]);
      } catch (error) {
        console.error("Failed to load creators");
      }
    };
    loadCreators();
  }, []);

  const loadLinks = useCallback(async () => {
    if (!selectedCreator) return;
    try {
      const res = await api.getCreatorLinks(selectedCreator.id);
      setLinks(res.data);
    } catch (error) {
      console.error("Failed to load links");
    }
  }, [selectedCreator]);

  useEffect(() => { loadLinks(); }, [loadLinks]);

  const handleCreate = async () => {
    if (!formData.target_id) { toast.error("Please enter a target ID"); return; }
    setCreating(true);
    try {
      await api.generateLink(selectedCreator.id, formData);
      toast.success("Link created!");
      setShowDialog(false);
      setFormData({ link_type: "stream", target_id: "" });
      loadLinks();
    } catch (error) {
      toast.error("Failed to create link");
    } finally {
      setCreating(false);
    }
  };

  const copyLink = (code) => {
    navigator.clipboard.writeText(`https://seewhy.live/l/${code}`);
    toast.success("Link copied!");
  };

  return (
    <div className="space-y-6" data-testid="links-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Custom Links & QR Codes</h1>
          <p className="text-slate-500 mt-1">Generate trackable short links with QR codes</p>
        </div>
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogTrigger asChild>
            <Button className="gap-2 bg-pink-500 hover:bg-pink-600" disabled={!selectedCreator}>
              <Plus className="w-4 h-4" /> New Link
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Generate Custom Link</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Link Type</Label>
                <Select value={formData.link_type} onValueChange={(v) => setFormData({ ...formData, link_type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="stream">Stream</SelectItem>
                    <SelectItem value="profile">Profile</SelectItem>
                    <SelectItem value="payment">Payment</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Target ID</Label>
                <Input placeholder="Stream/Profile/Payment ID" value={formData.target_id} onChange={(e) => setFormData({ ...formData, target_id: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={creating} className="bg-pink-500 hover:bg-pink-600">
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />} Generate
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Creator Selection */}
      {creators.length > 0 && (
        <div className="flex gap-2">
          {creators.map((creator) => (
            <Button key={creator.id} variant={selectedCreator?.id === creator.id ? "default" : "outline"} onClick={() => setSelectedCreator(creator)}>
              {creator.display_name}
            </Button>
          ))}
        </div>
      )}

      {/* Links Grid */}
      {links.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Link2 className="w-12 h-12 text-slate-300 mb-4" />
            <p className="text-slate-500">No links yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {links.map((link) => (
            <Card key={link.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <Badge variant="outline" className="capitalize mb-2">{link.link_type}</Badge>
                    <p className="font-mono text-sm text-pink-600">seewhy.live/l/{link.short_code}</p>
                  </div>
                  <img src={api.getQRCode(link.short_code)} alt="QR Code" className="w-16 h-16 rounded" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500">{link.click_count || 0} clicks</span>
                  <Button size="sm" variant="outline" onClick={() => copyLink(link.short_code)}>
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

// Webhooks Page
const WebhooksPage = () => {
  const [webhooks, setWebhooks] = useState([]);
  const [creators, setCreators] = useState([]);
  const [selectedCreator, setSelectedCreator] = useState(null);
  const [events, setEvents] = useState([]);
  const [showDialog, setShowDialog] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({ url: "", events: [] });

  useEffect(() => {
    const loadData = async () => {
      try {
        const [creatorsRes, eventsRes] = await Promise.all([
          api.getCreators(),
          api.getWebhookEvents()
        ]);
        setCreators(creatorsRes.data);
        setEvents(eventsRes.data || []);
        if (creatorsRes.data.length > 0) setSelectedCreator(creatorsRes.data[0]);
      } catch (error) {
        console.error("Failed to load data");
      }
    };
    loadData();
  }, []);

  const loadWebhooks = useCallback(async () => {
    if (!selectedCreator) return;
    try {
      const res = await api.getWebhooks(selectedCreator.id);
      setWebhooks(res.data);
    } catch (error) {
      console.error("Failed to load webhooks");
    }
  }, [selectedCreator]);

  useEffect(() => { loadWebhooks(); }, [loadWebhooks]);

  const handleCreate = async () => {
    if (!formData.url || formData.events.length === 0) { toast.error("Please fill all fields"); return; }
    setCreating(true);
    try {
      await api.createWebhook(selectedCreator.id, formData);
      toast.success("Webhook created!");
      setShowDialog(false);
      setFormData({ url: "", events: [] });
      loadWebhooks();
    } catch (error) {
      toast.error("Failed to create webhook");
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteWebhook(id);
      toast.success("Webhook deleted");
      loadWebhooks();
    } catch (error) {
      toast.error("Failed to delete webhook");
    }
  };

  const toggleEvent = (event) => {
    if (formData.events.includes(event)) {
      setFormData({ ...formData, events: formData.events.filter(e => e !== event) });
    } else {
      setFormData({ ...formData, events: [...formData.events, event] });
    }
  };

  return (
    <div className="space-y-6" data-testid="webhooks-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Webhooks</h1>
          <p className="text-slate-500 mt-1">Real-time event notifications</p>
        </div>
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogTrigger asChild>
            <Button className="gap-2 bg-pink-500 hover:bg-pink-600" disabled={!selectedCreator}>
              <Plus className="w-4 h-4" /> New Webhook
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Webhook</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Webhook URL</Label>
                <Input placeholder="https://your-server.com/webhook" value={formData.url} onChange={(e) => setFormData({ ...formData, url: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Events</Label>
                <div className="grid grid-cols-2 gap-2">
                  {events.map((event) => (
                    <Button key={event} variant={formData.events.includes(event) ? "default" : "outline"} size="sm" className="justify-start text-xs" onClick={() => toggleEvent(event)}>
                      {event}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={creating} className="bg-pink-500 hover:bg-pink-600">
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : null} Create
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Creator Selection */}
      {creators.length > 0 && (
        <div className="flex gap-2">
          {creators.map((creator) => (
            <Button key={creator.id} variant={selectedCreator?.id === creator.id ? "default" : "outline"} onClick={() => setSelectedCreator(creator)}>
              {creator.display_name}
            </Button>
          ))}
        </div>
      )}

      {/* Webhooks List */}
      {webhooks.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Webhook className="w-12 h-12 text-slate-300 mb-4" />
            <p className="text-slate-500">No webhooks configured</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {webhooks.map((webhook) => (
            <Card key={webhook.id}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-mono text-sm">{webhook.url}</p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {webhook.events?.map((event) => (
                        <Badge key={event} variant="outline" className="text-xs">{event}</Badge>
                      ))}
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => handleDelete(webhook.id)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

// Vault Pro Page
const VaultPage = () => {
  const [secrets, setSecrets] = useState([]);
  const [showDialog, setShowDialog] = useState(false);
  const [storing, setStoring] = useState(false);
  const [formData, setFormData] = useState({ service: "", api_key: "" });
  const userId = "demo_user";

  const loadSecrets = useCallback(async () => {
    try {
      const res = await api.getSecrets(userId);
      setSecrets(res.data);
    } catch (error) {
      console.error("Failed to load secrets");
    }
  }, []);

  useEffect(() => { loadSecrets(); }, [loadSecrets]);

  const handleStore = async () => {
    if (!formData.service || !formData.api_key) { toast.error("Please fill all fields"); return; }
    setStoring(true);
    try {
      await api.storeSecret(userId, formData);
      toast.success("Secret stored securely!");
      setShowDialog(false);
      setFormData({ service: "", api_key: "" });
      loadSecrets();
    } catch (error) {
      toast.error("Failed to store secret");
    } finally {
      setStoring(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="vault-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Vault Pro</h1>
          <p className="text-slate-500 mt-1">AES-256-GCM encrypted API key storage</p>
        </div>
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogTrigger asChild>
            <Button className="gap-2 bg-purple-500 hover:bg-purple-600">
              <Plus className="w-4 h-4" /> Store Secret
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Store API Key</DialogTitle>
              <DialogDescription>Your key will be encrypted with AES-256-GCM</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Service Name</Label>
                <Input placeholder="e.g., YouTube, Stripe, Twitch" value={formData.service} onChange={(e) => setFormData({ ...formData, service: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>API Key</Label>
                <Input type="password" placeholder="Your API key" value={formData.api_key} onChange={(e) => setFormData({ ...formData, api_key: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
              <Button onClick={handleStore} disabled={storing} className="bg-purple-500 hover:bg-purple-600">
                {storing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />} Encrypt & Store
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Security Info */}
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-indigo-50">
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-purple-500 flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-bold">Military-Grade Encryption</h3>
              <p className="text-sm text-purple-700">AES-256-GCM with unique salt per secret • Master key rotation • Never logs plaintext</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Secrets List */}
      {secrets.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Shield className="w-12 h-12 text-slate-300 mb-4" />
            <p className="text-slate-500">No secrets stored yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {secrets.map((secret) => (
            <Card key={secret.id}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                    <Lock className="w-5 h-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="font-medium">{secret.service}</p>
                    <p className="text-xs text-slate-500">ID: {secret.id.substring(0, 8)}...</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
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
              <Route path="/streams" element={<StreamsPage />} />
              <Route path="/panels" element={<PanelsPage />} />
              <Route path="/chat" element={<ChatPage />} />
              <Route path="/monetization" element={<MonetizationPage />} />
              <Route path="/links" element={<LinksPage />} />
              <Route path="/webhooks" element={<WebhooksPage />} />
              <Route path="/vault" element={<VaultPage />} />
            </Routes>
          </main>
        </div>
        <Toaster position="top-right" />
      </BrowserRouter>
    </div>
  );
}

export default App;
