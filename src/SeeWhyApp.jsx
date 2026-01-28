import React, { useState } from 'react';
import { Eye, Check, X, Crown, Video, Tv, Sparkles, Headphones, Monitor, Bell, Home, Search, Plus, DollarSign, User, Crown as CrownIcon, Trophy, Star, Lock } from 'lucide-react';

// Simplified backend API (mock)
class StreamingAPI {
  async createVDONinjaRoom(config) {
    const roomId = 'seewhy_' + Math.random().toString(36).substr(2, 9);
    return {
      success: true,
      roomId,
      hostUrl: `https://vdo.ninja/?push=${roomId}&view=${config.viewerId}`,
      guestUrl: `https://vdo.ninja/?view=${roomId}&scene`,
      embedUrl: `https://vdo.ninja/?scene&room=${roomId}&grid`,
      config: {
        quality: config.quality || 'auto',
        codec: 'vp9',
        bitrate: config.bitrate || 2500
      }
    };
  }

  async getOBSStreamKey() {
    return {
      success: true,
      streamKey: 'live_' + Date.now(),
      rtmpUrl: 'rtmp://stream.seewhy.app/live',
      obsSettings: {
        encoder: 'x264',
        bitrate: 2500
      }
    };
  }

  async initializePrismLens(userId) {
    return { success: true, prismId: 'prism_' + userId };
  }

  async createAudioRoom(config) {
    return { success: true, roomId: 'audio_' + Date.now() };
  }

  async shareToExternalPlatform(contentId, platform) {
    return { success: true, shareUrl: `https://${platform}.com/shared/${contentId}` };
  }
}

const api = new StreamingAPI();

const SeeWhyApp = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [currentView, setCurrentView] = useState('home');
  const [showStreamSetup, setShowStreamSetup] = useState(false);
  const [showMonetizationPanel, setShowMonetizationPanel] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  const [vdoNinjaRoom, setVdoNinjaRoom] = useState(null);
  const [obsStreamKey, setObsStreamKey] = useState(null);

  const paymentMethods = [
    { id: 'paypal', name: 'PayPal', icon: '💰' },
    { id: 'cashapp', name: 'Cash App', icon: '💵' },
    { id: 'venmo', name: 'Venmo', icon: '💳' },
    { id: 'zelle', name: 'Zelle', icon: '🏦' },
    { id: 'chime', name: 'Chime', icon: '💸' },
    { id: 'stripe', name: 'Credit Card', icon: '💎' }
  ];

  const externalPlatforms = [
    { id: 'instagram', name: 'Instagram', icon: '📷', color: 'bg-gradient-to-br' },
    { id: 'facebook', name: 'Facebook', icon: '👥', color: 'bg-blue-600' },
    { id: 'tiktok', name: 'TikTok', icon: '🎵', color: 'bg-black' },
    { id: 'twitter', name: 'Twitter/X', icon: '🐦', color: 'bg-gray-900' },
    { id: 'youtube', name: 'YouTube', icon: '▶️', color: 'bg-red-600' }
  ];

  const handleLogin = async () => {
    try {
      const res = await fetch('http://localhost:4001/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: '@creator' }) });
      const json = await res.json();
      if (json.success) {
        setCurrentUser(json.user);
        setIsAuthenticated(true);
        if (json.token) localStorage.setItem('seewhy_token', json.token);
      }
    } catch (err) {
      console.error('login failed', err);
    }
  };

  // helper to include token
  const apiFetch = (path, opts = {}) => {
    const token = localStorage.getItem('seewhy_token');
    const headers = Object.assign({}, opts.headers || {}, { 'Content-Type': 'application/json' });
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return fetch(`http://localhost:4001${path}`, Object.assign({}, opts, { headers }));
  };

  const startVDONinjaStream = async () => {
    try {
      const res = await apiFetch('/api/stream/vdo', { method: 'POST', body: JSON.stringify({ viewerId: currentUser.id, quality: 'auto', bitrate: 2500 }) });
      const json = await res.json();
      if (json.success) {
        setVdoNinjaRoom(json);
        alert(`VDO.Ninja Room Created!\n\nShare with guests:\n${json.guestUrl}`);
      }
    } catch (err) {
      alert('Failed to create VDO.Ninja room');
    }
  };

  const startOBSStream = async () => {
    try {
      const res = await apiFetch('/api/stream/obs', { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        setObsStreamKey(json);
        alert(`OBS Stream Key Generated!\nRTMP: ${json.rtmpUrl}\nKey: ${json.streamKey}`);
      }
    } catch (err) {
      alert('Failed to generate OBS stream key');
    }
  };

  const initializePrismLens = async () => {
    try {
      const res = await apiFetch('/api/prism/init', { method: 'POST', body: JSON.stringify({ userId: currentUser.id }) });
      const json = await res.json();
      if (json.success) alert('Prism Lens activated');
    } catch (err) {
      alert('Failed to initialize Prism Lens');
    }
  };

  const createAudioRoom = async () => {
    try {
      const res = await apiFetch('/api/audio/create', { method: 'POST' });
      const json = await res.json();
      if (json.success) alert('Audio Room created!');
    } catch (err) {
      alert('Failed to create audio room');
    }
  };

  const shareToExternal = async (platform) => {
    try {
      const res = await apiFetch('/api/share', { method: 'POST', body: JSON.stringify({ contentId: 'content_123', platform }) });
      const json = await res.json();
      if (json.success) {
        alert(`Shared to ${platform}! Non-users can watch without downloading SeeWhy.`);
        setShowShareModal(false);
      }
    } catch (err) {
      alert('Share failed');
    }
  };

  // WebSocket: connect for real-time signaling/events
  React.useEffect(() => {
    const token = localStorage.getItem('seewhy_token');
    const url = `ws://localhost:4001`;
    const ws = new WebSocket(url);
    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'join', room: 'lobby' }));
    };
    ws.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data);
        console.log('WS event', data);
      } catch (e) { console.log('WS raw', ev.data); }
    };
    ws.onerror = (err) => console.error('WS error', err);
    return () => ws.close();
  }, []);

  if (!isAuthenticated) {
    return (
      <div style={{height:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:'#0f172a',padding:20}}>
          <div style={{width:'100%',maxWidth:420}}>
            <div style={{textAlign:'center',marginBottom:24}}>
            <div style={{display:'inline-flex',width:80,height:80,background:'#2563eb',borderRadius:18,marginBottom:12,alignItems:'center',justifyContent:'center'}}>
              <Eye color="white" size={36} />
            </div>
            <h1 style={{color:'white',fontSize:28,margin:0}}>SeeWhy</h1>
            <p style={{color:'#9ca3af'}}>Professional Live Streaming Platform</p>
            <p style={{color:'#9ca3af',fontSize:12}}>VDO.Ninja • OBS • Prism Lens • Fanbase Audio</p>
          </div>
          <div style={{background:'#111827',borderRadius:16,padding:18}}>
            <div style={{display:'grid',gap:12}}>
              <input placeholder="Email" style={{padding:12,borderRadius:10,background:'#1f2937',color:'white',border:'none'}} />
              <input placeholder="Password" type="password" style={{padding:12,borderRadius:10,background:'#1f2937',color:'white',border:'none'}} />
              <button onClick={handleLogin} style={{width:'100%',background:'linear-gradient(90deg,#3b82f6,#8b5cf6)',color:'white',padding:12,borderRadius:10,fontWeight:600}}>Login</button>
            </div>
            <p style={{color:'#9ca3af',textAlign:'center',marginTop:12,fontSize:12}}>Demo: Click login to start</p>
          </div>
        </div>
      </div>
    );
  }

  const StreamSetupModal = () => (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.9)',display:'flex',alignItems:'center',justifyContent:'center',padding:16}}>
      <div style={{background:'#111827',borderRadius:16,padding:20,maxWidth:1000,width:'100%'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
          <h3 style={{color:'white',fontSize:20}}>Stream Setup</h3>
          <button onClick={()=>setShowStreamSetup(false)}><X color="#9ca3af"/></button>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(2,1fr)',gap:12}}>
          <div style={{background:'linear-gradient(135deg,#2563eb,#06b6d4)',padding:16,borderRadius:12,color:'white'}}>
            <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:8}}><Monitor size={24}/><div><div style={{fontWeight:700}}>VDO.Ninja</div><div style={{fontSize:12,opacity:0.9}}>Browser-based streaming</div></div></div>
            <button onClick={startVDONinjaStream} style={{marginTop:12,width:'100%',padding:10,borderRadius:8,background:'white',color:'#2563eb',fontWeight:700}}>Start VDO.Ninja Stream</button>
          </div>
          <div style={{background:'linear-gradient(135deg,#7c3aed,#ec4899)',padding:16,borderRadius:12,color:'white'}}>
            <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:8}}><Tv size={24}/><div><div style={{fontWeight:700}}>OBS Studio</div><div style={{fontSize:12,opacity:0.9}}>Professional broadcasting</div></div></div>
            <button onClick={startOBSStream} style={{marginTop:12,width:'100%',padding:10,borderRadius:8,background:'white',color:'#7c3aed',fontWeight:700}}>Get OBS Stream Key</button>
          </div>
          <div style={{background:'linear-gradient(135deg,#ec4899,#fb7185)',padding:16,borderRadius:12,color:'white'}}>
            <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:8}}><Sparkles size={24}/><div><div style={{fontWeight:700}}>Prism Lens</div><div style={{fontSize:12,opacity:0.9}}>AI-powered effects</div></div></div>
            <button onClick={initializePrismLens} style={{marginTop:12,width:'100%',padding:10,borderRadius:8,background:'white',color:'#ec4899',fontWeight:700}}>Activate Prism Lens</button>
          </div>
          <div style={{background:'linear-gradient(135deg,#f97316,#f59e0b)',padding:16,borderRadius:12,color:'white'}}>
            <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:8}}><Headphones size={24}/><div><div style={{fontWeight:700}}>Audio Room</div><div style={{fontSize:12,opacity:0.9}}>Fanbase-style discussions</div></div></div>
            <button onClick={createAudioRoom} style={{marginTop:12,width:'100%',padding:10,borderRadius:8,background:'white',color:'#f97316',fontWeight:700}}>Create Audio Room</button>
          </div>
        </div>
      </div>
    </div>
  );

  const MonetizationPanel = () => (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.9)',display:'flex',alignItems:'center',justifyContent:'center',padding:16}}>
      <div style={{background:'#111827',borderRadius:16,padding:20,maxWidth:1000,width:'100%'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
          <div style={{display:'flex',alignItems:'center',gap:12}}><Crown color="#f59e0b" size={28}/><h3 style={{color:'white'}}>Creator Monetization</h3></div>
          <button onClick={()=>setShowMonetizationPanel(false)}><X color="#9ca3af"/></button>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12,marginBottom:12}}>
          <div style={{background:'linear-gradient(135deg,#16a34a,#10b981)',padding:12,borderRadius:12,color:'white'}}>
            <div style={{fontSize:12,opacity:0.9}}>Total Earnings</div>
            <div style={{fontSize:20,fontWeight:700}}>${currentUser.balance.toFixed(2)}</div>
          </div>
          <div style={{background:'linear-gradient(135deg,#2563eb,#06b6d4)',padding:12,borderRadius:12,color:'white'}}>
            <div style={{fontSize:12,opacity:0.9}}>Monthly Revenue</div>
            <div style={{fontSize:20,fontWeight:700}}>${currentUser.monthlyRevenue.toFixed(2)}</div>
          </div>
          <div style={{background:'linear-gradient(135deg,#7c3aed,#ec4899)',padding:12,borderRadius:12,color:'white'}}>
            <div style={{fontSize:12,opacity:0.9}}>Subscribers</div>
            <div style={{fontSize:20,fontWeight:700}}>{currentUser.subscribers}</div>
          </div>
          <div style={{background:'linear-gradient(135deg,#f97316,#f59e0b)',padding:12,borderRadius:12,color:'white'}}>
            <div style={{fontSize:12,opacity:0.9}}>Followers</div>
            <div style={{fontSize:20,fontWeight:700}}>{currentUser.followers.toLocaleString()}</div>
          </div>
        </div>
      </div>
    </div>
  );

  const PaymentModal = () => (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.9)',display:'flex',alignItems:'center',justifyContent:'center',padding:16}}>
      <div style={{background:'#111827',borderRadius:16,padding:20,maxWidth:420,width:'100%'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
          <h3 style={{color:'white'}}>Send Payment</h3>
          <button onClick={()=>setShowPaymentModal(false)}><X color="#9ca3af"/></button>
        </div>
        <div style={{display:'grid',gap:12}}>
          <input placeholder="Amount ($)" type="number" style={{padding:12,borderRadius:10,background:'#1f2937',color:'white',border:'none'}} />
          <div style={{display:'grid',gridTemplateColumns:'repeat(2,1fr)',gap:8}}>
            {paymentMethods.map(m=> (
              <button key={m.id} onClick={()=>alert(`Payment of $10 via ${m.name}`)} style={{padding:12,borderRadius:8,background:'#111827',color:'white'}}>
                <div style={{fontSize:20}}>{m.icon}</div>
                <div style={{fontSize:12,fontWeight:700}}>{m.name}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const ShareModal = () => (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.9)',display:'flex',alignItems:'center',justifyContent:'center',padding:16}}>
      <div style={{background:'#111827',borderRadius:16,padding:20,maxWidth:420,width:'100%'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
          <h3 style={{color:'white'}}>Share Content</h3>
          <button onClick={()=>setShowShareModal(false)}><X color="#9ca3af"/></button>
        </div>
        <div style={{display:'grid',gap:8}}>
          <div style={{fontSize:12,color:'#9ca3af'}}>Share to external platforms</div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(2,1fr)',gap:8}}>
            {externalPlatforms.map(p=> (
              <button key={p.id} onClick={()=>shareToExternal(p.id)} style={{padding:12,borderRadius:8,background:'#111827',color:'white'}}>
                <div style={{fontSize:20}}>{p.icon}</div>
                <div style={{fontSize:12,fontWeight:700}}>{p.name}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{height:'100vh',display:'flex',flexDirection:'column',background:'#0f172a'}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:12,borderBottom:'1px solid #111827'}}>
        <div style={{display:'flex',alignItems:'center',gap:8}}>
          <Eye color="#3b82f6" size={22} />
          <div style={{color:'white',fontWeight:700}}>SeeWhy</div>
          {currentUser.verified && <Check color="#3b82f6" size={16} />}
        </div>
        <div style={{display:'flex',alignItems:'center',gap:12}}>
          <button onClick={()=>setShowMonetizationPanel(true)} style={{background:'linear-gradient(90deg,#fbbf24,#f97316)',color:'white',padding:'8px 12px',borderRadius:999}}> <CrownIcon size={14}/> ${Math.round(currentUser.balance)}</button>
          <div style={{position:'relative'}}><Bell color="white"/></div>
          <div style={{width:32,height:32,background:'#111827',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center'}}>{currentUser.avatar}</div>
        </div>
      </div>

      <div style={{flex:1,overflow:'auto',padding:20}}>
        {currentView === 'home' && (
          <div style={{maxWidth:1100,margin:'0 auto'}}>
            <h2 style={{color:'white',fontSize:26}}>Welcome back, {currentUser.username}</h2>
            <p style={{color:'#9ca3af'}}>Professional streaming tools at your fingertips</p>

            <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12,marginTop:16}}>
              <div style={{background:'#111827',padding:12,borderRadius:12}}>
                <div style={{color:'#9ca3af',fontSize:12}}>Followers</div>
                <div style={{color:'white',fontWeight:700,fontSize:18}}>{currentUser.followers.toLocaleString()}</div>
              </div>
              <div style={{background:'#111827',padding:12,borderRadius:12}}>
                <div style={{color:'#9ca3af',fontSize:12}}>Subscribers</div>
                <div style={{color:'white',fontWeight:700,fontSize:18}}>{currentUser.subscribers}</div>
              </div>
              <div style={{background:'#111827',padding:12,borderRadius:12}}>
                <div style={{color:'#9ca3af',fontSize:12}}>This Month</div>
                <div style={{color:'#22c55e',fontWeight:700,fontSize:18}}>${Math.round(currentUser.monthlyRevenue)}</div>
              </div>
              <div style={{background:'#111827',padding:12,borderRadius:12}}>
                <div style={{color:'#9ca3af',fontSize:12}}>Total Earned</div>
                <div style={{color:'#22c55e',fontWeight:700,fontSize:18}}>${Math.round(currentUser.balance)}</div>
              </div>
            </div>

            <div style={{display:'grid',gridTemplateColumns:'repeat(2,1fr)',gap:12,marginTop:16}}>
              <button onClick={()=>setShowStreamSetup(true)} style={{background:'linear-gradient(135deg,#2563eb,#7c3aed)',padding:20,borderRadius:12,color:'white',textAlign:'left'}}>
                <Video size={32} />
                <div style={{fontWeight:700,fontSize:18}}>Start Live Stream</div>
                <div style={{opacity:0.8}}>VDO.Ninja, OBS, or Native streaming</div>
              </button>
              <button onClick={()=>setShowMonetizationPanel(true)} style={{background:'linear-gradient(135deg,#fbbf24,#f97316)',padding:20,borderRadius:12,color:'white',textAlign:'left'}}>
                <CrownIcon size={32} />
                <div style={{fontWeight:700,fontSize:18}}>Monetization</div>
                <div style={{opacity:0.8}}>Subscriptions, tips, and paywalls</div>
              </button>
            </div>
          </div>
        )}
      </div>

      <div style={{display:'flex',justifyContent:'space-around',padding:12,borderTop:'1px solid #111827'}}>
        <button onClick={()=>setCurrentView('home')} style={{color: currentView==='home' ? '#3b82f6' : '#9ca3af',display:'flex',flexDirection:'column',alignItems:'center'}}><Home size={18}/><div style={{fontSize:11}}>Home</div></button>
        <button onClick={()=>setCurrentView('discover')} style={{color: currentView==='discover' ? '#3b82f6' : '#9ca3af',display:'flex',flexDirection:'column',alignItems:'center'}}><Search size={18}/><div style={{fontSize:11}}>Discover</div></button>
        <button onClick={()=>setShowStreamSetup(true)} style={{marginTop:-24}}><div style={{width:56,height:56,borderRadius:999,background:'linear-gradient(90deg,#2563eb,#7c3aed)',display:'flex',alignItems:'center',justifyContent:'center'}}><Plus color="white" size={26}/></div></button>
        <button onClick={()=>setShowMonetizationPanel(true)} style={{color: currentView==='monetize' ? '#3b82f6' : '#9ca3af',display:'flex',flexDirection:'column',alignItems:'center'}}><DollarSign size={18}/><div style={{fontSize:11}}>Earnings</div></button>
        <button onClick={()=>setCurrentView('profile')} style={{color: currentView==='profile' ? '#3b82f6' : '#9ca3af',display:'flex',flexDirection:'column',alignItems:'center'}}><User size={18}/><div style={{fontSize:11}}>Profile</div></button>
      </div>

      {showStreamSetup && <StreamSetupModal />}
      {showMonetizationPanel && <MonetizationPanel />}
      {showPaymentModal && <PaymentModal />}
      {showShareModal && <ShareModal />}
    </div>
  );
};

export default SeeWhyApp;
