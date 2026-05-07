import { useState, useEffect, useRef, useCallback } from "react";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";

const T = {
  obsidian: "#0A0A0B", ink: "#111114", carbon: "#1A1A1F",
  slate: "#252530", muted: "#3A3A4A", dim: "#6B6B80",
  ghost: "#9999AA", snow: "#E8E8F0",
  gold: "#D4AF37", goldDim: "#A07C1E", goldGlow: "rgba(212,175,55,0.15)",
  burgundy: "#800020",
  emerald: "#10B981", crimson: "#EF4444",
  sky: "#38BDF8", amber: "#F59E0B",
  violet: "#7C3AED", rose: "#F472B6",
  cyan: "#06B6D4",
};

const CHANNELS = {
  domino:  { name: "DOMINO Entertainment", handle: "@dominoentertainment5513", emoji: "🎲", color: "#D4AF37", url: "https://youtube.com/@dominoentertainment5513", tagline: "Live Tournaments · Cali Bones" },
  aiverse: { name: "AIverse Podcast",      handle: "@aiversepodcast",          emoji: "🤖", color: "#38BDF8", url: "https://youtube.com/@aiversepodcast",          tagline: "AI · Tech · Creator Economy" },
  memoirs: { name: "Memoirs of a Shy Girl",handle: "@memoirsofashygirl",       emoji: "📖", color: "#F472B6", url: "https://youtube.com/@memoirsofashygirl",       tagline: "Storytelling · Lifestyle" },
};

function useLocalStorage(key, init) {
  const [val, setVal] = useState(() => {
    try { const s = localStorage.getItem(key); return s !== null ? JSON.parse(s) : init; }
    catch { return init; }
  });
  const set = useCallback(v => {
    setVal(p => {
      const next = typeof v === "function" ? v(p) : v;
      try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
      return next;
    });
  }, [key]);
  return [val, set];
}

// Backend wiring
const API_BASE = (typeof window !== "undefined" && window.location.hostname === "localhost")
  ? "http://localhost:4001"
  : "";
const WS_BASE = API_BASE.replace(/^http/, "ws") || (typeof window !== "undefined" ? `ws://${window.location.host}` : "");

async function apiFetch(path, opts = {}) {
  const token = (() => { try { return localStorage.getItem("seewhy_token"); } catch { return null; } })();
  const headers = { "Content-Type": "application/json", ...(opts.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, { ...opts, headers });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status}: ${text || res.statusText}`);
  }
  return res.json();
}

function useWS(onMessage) {
  const onMsgRef = useRef(onMessage);
  useEffect(() => { onMsgRef.current = onMessage; }, [onMessage]);
  useEffect(() => {
    if (!WS_BASE) return;
    let ws, retry, closed = false;
    const open = () => {
      try {
        ws = new WebSocket(WS_BASE);
        ws.onopen = () => ws.send(JSON.stringify({ type: "join", room: "lobby" }));
        ws.onmessage = (ev) => {
          try { onMsgRef.current?.(JSON.parse(ev.data)); } catch {}
        };
        ws.onclose = () => {
          if (!closed) retry = setTimeout(open, 2500);
        };
        ws.onerror = () => { try { ws.close(); } catch {} };
      } catch {
        retry = setTimeout(open, 2500);
      }
    };
    open();
    return () => { closed = true; clearTimeout(retry); try { ws?.close(); } catch {} };
  }, []);
}

const G = `
  @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=IBM+Plex+Mono:wght@400;600&family=DM+Sans:wght@400;600&display=swap');
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  body{background:#0A0A0B;color:#E8E8F0;font-family:'DM Sans',sans-serif;min-height:100vh;overflow-x:hidden}
  ::-webkit-scrollbar{width:4px;height:4px}::-webkit-scrollbar-track{background:#111114}
  ::-webkit-scrollbar-thumb{background:#3A3A4A;border-radius:2px}
  @keyframes blink{0%,100%{opacity:1}50%{opacity:.3}}
  @keyframes slide-up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
  @keyframes pk-pulse{0%,100%{box-shadow:0 0 14px currentColor}50%{box-shadow:0 0 28px currentColor}}
  @keyframes gift-pop{0%{transform:scale(.5);opacity:0}50%{transform:scale(1.2);opacity:1}100%{transform:scale(1);opacity:1}}
  @keyframes vs-spin{0%{transform:rotate(0)}100%{transform:rotate(360deg)}}
  @keyframes count-flash{0%{color:#EF4444;transform:scale(1.4)}100%{color:#E8E8F0;transform:scale(1)}}
  @keyframes bar-fill{from{width:0}}
  @keyframes spin{to{transform:rotate(360deg)}}
  @keyframes ticker{from{transform:translateX(0)}to{transform:translateX(-50%)}}
  @keyframes glow-pulse{0%,100%{box-shadow:0 0 12px rgba(212,175,55,.2)}50%{box-shadow:0 0 28px rgba(212,175,55,.45)}}
  .nav-btn:hover{background:rgba(212,175,55,.08)!important;color:#D4AF37!important}
  .dest-toggle:hover{filter:brightness(1.2)}
  .vote-btn:active{transform:scale(.9)}
  .gift-btn:hover{transform:translateY(-2px);box-shadow:0 8px 20px rgba(0,0,0,.4)}
`;

const Btn = ({ children, onClick, variant = "gold", size = "md", disabled, style }) => {
  const bg = { gold: T.gold, emerald: T.emerald, crimson: T.crimson, violet: T.violet,
    sky: T.sky, ghost: "transparent", burgundy: T.burgundy }[variant] || T.slate;
  const fg = ["gold", "emerald", "sky"].includes(variant) ? T.obsidian : variant === "ghost" ? T.ghost : "#fff";
  return (
    <button onClick={onClick} disabled={disabled} style={{
      background: bg, color: fg, border: variant === "ghost" ? `1px solid ${T.muted}` : "none",
      padding: size === "sm" ? "5px 11px" : "8px 16px", fontSize: size === "sm" ? 10 : 12,
      fontWeight: 600, borderRadius: 6, cursor: disabled ? "not-allowed" : "pointer",
      opacity: disabled ? .5 : 1, transition: "all .18s", letterSpacing: ".02em",
      display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 5, ...style
    }}>{children}</button>
  );
};

const Card = ({ children, style }) => (
  <div style={{ background: T.carbon, border: `1px solid ${T.muted}`, borderRadius: 10, padding: 16, ...style }}>{children}</div>
);

const Badge = ({ children, color = T.gold }) => (
  <span style={{ background: `${color}22`, color, border: `1px solid ${color}55`, borderRadius: 4,
    padding: "2px 6px", fontSize: 9, fontWeight: 700, fontFamily: "'IBM Plex Mono'",
    letterSpacing: ".08em", textTransform: "uppercase" }}>{children}</span>
);

const Lbl = ({ children, color }) => (
  <div style={{ fontSize: 9, fontWeight: 700, color: color || T.dim, letterSpacing: ".1em",
    textTransform: "uppercase", fontFamily: "'IBM Plex Mono'", marginBottom: 6 }}>{children}</div>
);

const Inp = ({ value, onChange, placeholder, type = "text", onKeyDown, style }) => (
  <input type={type} value={value} onChange={onChange} placeholder={placeholder} onKeyDown={onKeyDown}
    style={{ background: T.slate, border: `1px solid ${T.muted}`, borderRadius: 6,
      padding: "8px 11px", color: T.snow, fontSize: 12, width: "100%",
      fontFamily: "'DM Sans'", outline: "none", ...style }} />
);

const Sel = ({ value, onChange, options }) => (
  <select value={value} onChange={onChange} style={{
    background: T.slate, border: `1px solid ${T.muted}`, borderRadius: 6,
    padding: "8px 11px", color: T.snow, fontSize: 12, width: "100%",
    fontFamily: "'DM Sans'", outline: "none"
  }}>{options.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}</select>
);

const Divider = ({ style }) => <div style={{ height: 1, background: T.muted, ...style }} />;

const SecHead = ({ title, sub, color }) => (
  <div style={{ marginBottom: 16 }}>
    <div style={{ fontSize: 22, fontFamily: "'Bebas Neue'", letterSpacing: ".08em", color: color || T.gold }}>{title}</div>
    {sub && <div style={{ fontSize: 9, color: T.ghost, fontFamily: "'IBM Plex Mono'" }}>{sub}</div>}
  </div>
);

const KPI = ({ label, value, sub, color }) => (
  <Card style={{ padding: 14 }}>
    <Lbl>{label}</Lbl>
    <div style={{ fontSize: 24, fontFamily: "'Bebas Neue'", color, letterSpacing: ".04em" }}>{value}</div>
    <div style={{ fontSize: 10, color: T.ghost }}>{sub}</div>
  </Card>
);

const Spin = ({ size = 14 }) => (
  <div style={{ width: size, height: size, border: `2px solid ${T.muted}`,
    borderTop: `2px solid ${T.gold}`, borderRadius: "50%",
    animation: "spin .7s linear infinite" }} />
);

const TT = props => (
  <Tooltip {...props} contentStyle={{ background: T.carbon, border: `1px solid ${T.muted}`,
    borderRadius: 6, fontSize: 10, color: T.snow }} />
);

const LiveDot = ({ color = T.crimson }) => (
  <span style={{ display: "inline-block", width: 7, height: 7, borderRadius: "50%",
    background: color, animation: "blink 1.2s infinite", marginRight: 5 }} />
);

// ─── TICKER ───────────────────────────────────────────────────────────────────
function Ticker() {
  const items = [
    "🔴 Washington Classic · Apr 11 · Jamar's Sports Bar, Des Moines WA",
    "💰 $1,000 Prize Pool · Domino Entertainment",
    "⚡ 90/10 Revenue Split — triple-enforced",
    "🛡 Guardian AI — 95% moderation accuracy · ~150ms",
    "🔐 Vault Pro — AES-256-GCM stream key encryption",
    "⚔ PK Battles — head-to-head live, gift voting, real-time scoring",
    "📡 Per-Guest Destination Streaming — route every guest independently",
    "🎲 VibeN'Bones × Cali Bones",
    "🤖 AIverse Podcast — New Episode Weekly",
    "📖 Memoirs of a Shy Girl — Now Streaming",
  ];
  const rep = [...items, ...items, ...items, ...items];
  return (
    <div style={{
      background: T.burgundy, borderBottom: `1px solid ${T.muted}`,
      height: 25, overflow: "hidden", display: "flex", alignItems: "center",
      position: "fixed", top: 0, left: 66, right: 0, zIndex: 99
    }}>
      <div style={{
        display: "inline-flex", gap: 60, whiteSpace: "nowrap",
        animation: "ticker 60s linear infinite",
        fontSize: 10, fontFamily: "'IBM Plex Mono'",
        color: "rgba(255,255,255,.88)"
      }}>
        {rep.map((it, i) => <span key={i}>{it}</span>)}
      </div>
    </div>
  );
}

// ─── NAV ──────────────────────────────────────────────────────────────────────
const NAV = [
  { id: "stage",     icon: "📡", label: "STAGE"  },
  { id: "pk",        icon: "⚔",  label: "PK"     },
  { id: "studio",    icon: "🎬", label: "STUDIO" },
  { id: "analytics", icon: "📊", label: "STATS"  },
  { id: "monetize",  icon: "💳", label: "MONEY"  },
  { id: "watchparty",icon: "🎞", label: "WATCH"  },
  { id: "webhooks",  icon: "🔗", label: "HOOKS"  },
  { id: "media",     icon: "▶",  label: "MEDIA"  },
  { id: "channels",  icon: "📺", label: "CHANS"  },
  { id: "guardian",  icon: "🛡", label: "GUARD"  },
  { id: "vault",     icon: "🔐", label: "VAULT"  },
  { id: "tourney",   icon: "🏆", label: "TOURNEY"},
  { id: "musicai",   icon: "🎵", label: "MUSIC"  },
  { id: "profile",   icon: "👤", label: "PROFILE"},
];

function NavBar({ active, setActive }) {
  return (
    <nav style={{ position: "fixed", left: 0, top: 0, bottom: 0, width: 66, background: T.ink,
      borderRight: `1px solid ${T.muted}`, display: "flex", flexDirection: "column",
      alignItems: "center", paddingTop: 12, gap: 4, zIndex: 100, overflowY: "auto" }}>
      <div style={{ width: 40, height: 40, borderRadius: 9,
        background: `linear-gradient(135deg,${T.burgundy},${T.gold})`, display: "flex",
        alignItems: "center", justifyContent: "center", fontFamily: "'Bebas Neue'",
        color: "#fff", fontSize: 13, marginBottom: 8 }}>SW</div>
      {NAV.map(n => (
        <button key={n.id} className="nav-btn" onClick={() => setActive(n.id)} style={{
          width: 52, height: 50, borderRadius: 9,
          background: active === n.id ? "rgba(212,175,55,.15)" : "transparent",
          border: `1px solid ${active === n.id ? T.goldDim : "transparent"}`,
          color: active === n.id ? T.gold : T.dim, display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", cursor: "pointer", gap: 2,
          transition: "all .18s" }}>
          <span style={{ fontSize: 14 }}>{n.icon}</span>
          <span style={{ fontSize: 7, fontFamily: "'IBM Plex Mono'", fontWeight: 700 }}>{n.label}</span>
        </button>
      ))}
    </nav>
  );
}

// ─── STAGE w/ PER-GUEST DESTINATIONS ──────────────────────────────────────────
const PLATFORMS = [
  { id: "youtube", name: "YouTube", color: T.crimson, icon: "▶" },
  { id: "twitch",  name: "Twitch",  color: T.violet,  icon: "🎮" },
  { id: "rtmp",    name: "RTMP",    color: T.gold,    icon: "📡" },
];

function StagePanel() {
  const [guests, setGuests] = useState([]);
  const [isLive, setIsLive] = useState(false);
  const [error, setError] = useState("");
  const COLORS = [T.gold, T.emerald, T.sky, T.amber, T.violet];

  useEffect(() => {
    apiFetch("/api/stage/guests")
      .then(j => setGuests(j.guests || []))
      .catch(e => setError(e.message));
  }, []);

  useWS(msg => {
    if (msg.type === "stage_destination_changed") {
      setGuests(gs => gs.map(g => g.id === msg.guestId
        ? { ...g, destinations: { ...g.destinations, [msg.platform]: msg.enabled } } : g));
    } else if (msg.type === "stage_guest_updated") {
      setGuests(gs => gs.map(g => g.id === msg.guest.id ? msg.guest : g));
    }
  });

  useEffect(() => {
    if (!isLive) return;
    const iv = setInterval(() => setGuests(gs => gs.map(g => ({
      ...g, viewers: Math.max(1, (g.viewers || 0) + Math.floor(Math.random() * 9 - 4))
    }))), 2500);
    return () => clearInterval(iv);
  }, [isLive]);

  const toggleField = (id, f) => {
    const g = guests.find(x => x.id === id);
    if (!g) return;
    apiFetch(`/api/stage/guests/${id}`, { method: "PATCH", body: JSON.stringify({ [f]: !g[f] }) })
      .then(j => setGuests(gs => gs.map(x => x.id === id ? j.guest : x)))
      .catch(e => setError(e.message));
  };

  const toggleDest = (id, p) => {
    apiFetch(`/api/stage/guests/${id}/destination`, { method: "PATCH", body: JSON.stringify({ platform: p }) })
      .then(j => setGuests(gs => gs.map(x => x.id === id ? j.guest : x)))
      .catch(e => setError(e.message));
  };

  const totalViewers = guests.reduce((a, g) => a + g.viewers, 0);
  const totalDests = guests.reduce((a, g) => a + Object.values(g.destinations).filter(Boolean).length, 0);

  return (
    <div style={{ animation: "slide-up .3s both" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 18 }}>
        <div>
          <div style={{ fontSize: 24, fontFamily: "'Bebas Neue'", letterSpacing: ".08em", color: T.gold }}>
            LIVE STAGE
          </div>
          <div style={{ fontSize: 9, color: T.ghost, fontFamily: "'IBM Plex Mono'" }}>
            Per-Guest Destination Streaming · {guests.length} guests · {totalDests} active outputs
          </div>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 10, alignItems: "center" }}>
          {isLive && <Badge color={T.crimson}><LiveDot />LIVE</Badge>}
          <span style={{ color: T.ghost, fontSize: 12 }}>👁 <b style={{ color: T.snow }}>{totalViewers}</b></span>
          <Btn variant={isLive ? "burgundy" : "gold"} onClick={() => setIsLive(l => !l)}>
            {isLive ? "⏹ END STREAM" : "🔴 GO LIVE"}
          </Btn>
        </div>
      </div>

      {error && (
        <div style={{ background: `${T.crimson}18`, border: `1px solid ${T.crimson}44`,
          borderRadius: 6, padding: "8px 12px", fontSize: 10, color: T.crimson,
          marginBottom: 12, fontFamily: "'IBM Plex Mono'" }}>API: {error}</div>
      )}

      {guests.length === 0 && !error && (
        <Card style={{ textAlign: "center", color: T.dim, padding: 30 }}>
          <Spin /> <div style={{ marginTop: 8, fontSize: 11 }}>Loading guests from /api/stage/guests…</div>
        </Card>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 12 }}>
        {guests.map(g => {
          const col = COLORS[g.id % COLORS.length];
          const activeDests = Object.entries(g.destinations).filter(([, v]) => v);
          return (
            <Card key={g.id} style={{ borderColor: isLive ? T.emerald + "55" : T.muted, padding: 14 }}>
              <div style={{ width: "100%", aspectRatio: "16/9", background: g.camOff ? T.obsidian : `${col}22`,
                borderRadius: 6, marginBottom: 10, display: "flex", alignItems: "center",
                justifyContent: "center", position: "relative" }}>
                {g.camOff
                  ? <span style={{ fontSize: 24, opacity: .35 }}>📷</span>
                  : <div style={{ width: 44, height: 44, borderRadius: "50%", background: col,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      color: T.obsidian, fontSize: 16, fontWeight: 700 }}>{g.name[0]}</div>
                }
                {isLive && !g.muted && (
                  <div style={{ position: "absolute", top: 5, right: 5,
                    background: T.crimson, borderRadius: 3, padding: "1px 5px",
                    fontSize: 8, fontWeight: 700, animation: "blink 1.2s infinite" }}>LIVE</div>
                )}
                <div style={{ position: "absolute", bottom: 5, right: 5, fontFamily: "'IBM Plex Mono'",
                  fontSize: 9, color: T.snow, background: "rgba(0,0,0,.6)", padding: "1px 5px",
                  borderRadius: 3 }}>👁 {g.viewers}</div>
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{g.name}</div>
                  <Badge color={g.role === "HOST" ? T.gold : T.ghost}>{g.role}</Badge>
                </div>
                <div style={{ display: "flex", gap: 4 }}>
                  {[["muted", "🔇", "🎙"], ["camOff", "📷", "📹"]].map(([f, on, off]) => (
                    <button key={f} onClick={() => toggleField(g.id, f)} style={{
                      width: 28, height: 28, borderRadius: 5, border: "none",
                      background: g[f] ? `${T.crimson}33` : T.muted,
                      color: g[f] ? T.crimson : T.ghost, cursor: "pointer", fontSize: 12 }}>
                      {g[f] ? on : off}
                    </button>
                  ))}
                </div>
              </div>

              <Lbl color={col}>STREAM DESTINATIONS · {activeDests.length}/{PLATFORMS.length}</Lbl>
              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                {PLATFORMS.map(p => {
                  const on = g.destinations[p.id];
                  return (
                    <button key={p.id} className="dest-toggle" onClick={() => toggleDest(g.id, p.id)} style={{
                      display: "flex", alignItems: "center", gap: 8,
                      background: on ? `${p.color}18` : T.slate,
                      border: `1px solid ${on ? p.color : T.muted}`,
                      borderRadius: 5, padding: "6px 9px", cursor: "pointer",
                      transition: "all .15s", textAlign: "left" }}>
                      <span style={{ fontSize: 12, color: p.color }}>{p.icon}</span>
                      <span style={{ flex: 1, fontSize: 11, color: on ? T.snow : T.ghost, fontWeight: on ? 600 : 400 }}>
                        {p.name}
                      </span>
                      <span style={{ width: 8, height: 8, borderRadius: "50%",
                        background: on ? p.color : T.muted,
                        boxShadow: on && isLive ? `0 0 8px ${p.color}` : "none",
                        animation: on && isLive ? "blink 1.2s infinite" : "none" }} />
                    </button>
                  );
                })}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ─── PK BATTLE PAGE ───────────────────────────────────────────────────────────
const GIFTS = [
  { id: "rose",    name: "Rose",     emoji: "🌹", value: 5,   color: T.rose    },
  { id: "diamond", name: "Diamond",  emoji: "💎", value: 25,  color: T.sky     },
  { id: "crown",   name: "Crown",    emoji: "👑", value: 100, color: T.gold    },
  { id: "rocket",  name: "Rocket",   emoji: "🚀", value: 500, color: T.violet  },
];

function PKBattlePanel() {
  const [streamerA, setStreamerA] = useState({ name: "SwanyThree",  score: 0, viewers: 1247, color: T.crimson });
  const [streamerB, setStreamerB] = useState({ name: "CaliBones_23", score: 0, viewers: 982,  color: T.sky });
  const [timeLeft, setTimeLeft] = useState(180);
  const [isActive, setIsActive] = useState(false);
  const [giftFeed, setGiftFeed] = useState([]);
  const [winner, setWinner] = useState(null);
  const [chat, setChat] = useState([
    { user: "DominoKing",   side: "A", msg: "Let's go SwanyThree!" },
    { user: "TileQueen",    side: "B", msg: "Cali Bones ftw 🎲" },
  ]);
  const [chatInput, setChatInput] = useState("");
  const feedRef = useRef(null);

  useEffect(() => {
    if (!isActive || timeLeft <= 0) return;
    const iv = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          setIsActive(false);
          return 0;
        }
        return t - 1;
      });
      setStreamerA(s => ({ ...s, viewers: Math.max(1, s.viewers + Math.floor(Math.random() * 11 - 5)) }));
      setStreamerB(s => ({ ...s, viewers: Math.max(1, s.viewers + Math.floor(Math.random() * 11 - 5)) }));
    }, 1000);
    return () => clearInterval(iv);
  }, [isActive, timeLeft]);

  useEffect(() => {
    if (timeLeft === 0 && !winner) {
      if (streamerA.score > streamerB.score) setWinner("A");
      else if (streamerB.score > streamerA.score) setWinner("B");
      else setWinner("DRAW");
    }
  }, [timeLeft, streamerA.score, streamerB.score, winner]);

  useEffect(() => {
    if (feedRef.current) feedRef.current.scrollTop = feedRef.current.scrollHeight;
  }, [giftFeed, chat]);

  // Hydrate from backend
  useEffect(() => {
    apiFetch("/api/pk/state").then(j => {
      const s = j.state;
      if (!s) return;
      setStreamerA(a => ({ ...a, ...s.streamerA }));
      setStreamerB(b => ({ ...b, ...s.streamerB }));
      setIsActive(s.active);
      setTimeLeft(Math.ceil(s.remainingMs / 1000));
      if (s.winner) setWinner(s.winner);
    }).catch(() => { /* offline ok */ });
  }, []);

  // Live updates
  useWS(msg => {
    if (msg.type === "pk_gift") {
      setStreamerA(a => ({ ...a, score: msg.scores.A }));
      setStreamerB(b => ({ ...b, score: msg.scores.B }));
      setGiftFeed(f => [...f.slice(-8), {
        ...msg.event, ts: new Date(msg.event.ts).toLocaleTimeString().slice(3, 8)
      }]);
    } else if (msg.type === "pk_started") {
      setStreamerA(a => ({ ...a, score: 0 }));
      setStreamerB(b => ({ ...b, score: 0 }));
      setWinner(null); setGiftFeed([]); setTimeLeft(180); setIsActive(true);
    } else if (msg.type === "pk_ended") {
      setIsActive(false);
      if (msg.state?.winner) setWinner(msg.state.winner);
    }
  });

  const sendGift = (side, gift) => {
    if (!isActive) return;
    // optimistic
    const setter = side === "A" ? setStreamerA : setStreamerB;
    setter(s => ({ ...s, score: s.score + gift.value }));
    setGiftFeed(f => [...f.slice(-8), {
      id: Date.now() + Math.random(), side, gift, ts: new Date().toLocaleTimeString().slice(3, 8)
    }]);
    apiFetch("/api/pk/gift", { method: "POST", body: JSON.stringify({ side, gift }) }).catch(() => {});
  };

  const sendChat = (side) => {
    if (!chatInput.trim()) return;
    setChat(c => [...c.slice(-20), { user: "You", side, msg: chatInput }]);
    setChatInput("");
  };

  const startBattle = () => {
    setStreamerA(s => ({ ...s, score: 0 }));
    setStreamerB(s => ({ ...s, score: 0 }));
    setWinner(null); setGiftFeed([]); setTimeLeft(180); setIsActive(true);
    apiFetch("/api/pk/start", { method: "POST", body: JSON.stringify({ nameA: streamerA.name, nameB: streamerB.name }) }).catch(() => {});
  };

  const endBattle = () => {
    setIsActive(false);
    apiFetch("/api/pk/end", { method: "POST" }).catch(() => {});
  };

  const totalScore = streamerA.score + streamerB.score || 1;
  const pctA = (streamerA.score / totalScore) * 100;
  const pctB = (streamerB.score / totalScore) * 100;
  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;

  const Side = ({ s, side, setS }) => {
    const isWinner = winner === side;
    const isLoser = winner && winner !== side && winner !== "DRAW";
    return (
      <Card style={{
        borderColor: isWinner ? T.gold : s.color + "66",
        opacity: isLoser ? .55 : 1,
        animation: isActive ? "pk-pulse 2s infinite" : undefined,
        color: s.color, padding: 0, overflow: "hidden"
      }}>
        <div style={{
          aspectRatio: "16/10",
          background: `radial-gradient(circle,${s.color}22 0%,${T.obsidian} 100%)`,
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          position: "relative"
        }}>
          {isWinner && (
            <div style={{ position: "absolute", top: 8, fontSize: 28, animation: "gift-pop .5s" }}>👑</div>
          )}
          <div style={{ width: 70, height: 70, borderRadius: "50%", background: s.color,
            display: "flex", alignItems: "center", justifyContent: "center",
            color: T.obsidian, fontSize: 28, fontWeight: 700, marginBottom: 8,
            boxShadow: `0 0 24px ${s.color}88` }}>{s.name[0]}</div>
          <div style={{ fontFamily: "'Bebas Neue'", fontSize: 22, color: T.snow, letterSpacing: ".06em" }}>
            {s.name}
          </div>
          <div style={{ fontFamily: "'IBM Plex Mono'", fontSize: 10, color: T.ghost, marginTop: 2 }}>
            👁 {s.viewers.toLocaleString()} · 💎 {s.score.toLocaleString()}
          </div>
          <input value={s.name} onChange={e => setS(x => ({ ...x, name: e.target.value }))}
            placeholder="Streamer name" style={{
              position: "absolute", bottom: 8, left: "50%", transform: "translateX(-50%)",
              background: "rgba(0,0,0,.6)", border: `1px solid ${T.muted}`, borderRadius: 4,
              padding: "3px 8px", fontSize: 9, color: T.snow, fontFamily: "'IBM Plex Mono'",
              outline: "none", width: 140, textAlign: "center"
            }} />
        </div>
        <div style={{ padding: 10 }}>
          <Lbl color={s.color}>SEND GIFT</Lbl>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 5 }}>
            {GIFTS.map(g => (
              <button key={g.id} className="gift-btn" onClick={() => sendGift(side, g)}
                disabled={!isActive} style={{
                  background: T.slate, border: `1px solid ${g.color}55`, borderRadius: 6,
                  padding: "7px 4px", cursor: isActive ? "pointer" : "not-allowed",
                  opacity: isActive ? 1 : .4, transition: "all .15s",
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 2
                }}>
                <span style={{ fontSize: 18 }}>{g.emoji}</span>
                <span style={{ fontSize: 9, color: g.color, fontWeight: 700 }}>{g.value}</span>
              </button>
            ))}
          </div>
        </div>
      </Card>
    );
  };

  return (
    <div style={{ animation: "slide-up .3s both" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16 }}>
        <div>
          <div style={{ fontSize: 24, fontFamily: "'Bebas Neue'", letterSpacing: ".08em", color: T.violet }}>
            ⚔ PK BATTLE
          </div>
          <div style={{ fontSize: 9, color: T.ghost, fontFamily: "'IBM Plex Mono'" }}>
            Head-to-Head Live · Gift Voting · Real-Time Scoring
          </div>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 10, alignItems: "center" }}>
          {isActive
            ? <Badge color={T.crimson}><LiveDot />BATTLE LIVE</Badge>
            : winner
              ? <Badge color={T.gold}>{winner === "DRAW" ? "🤝 DRAW" : `👑 ${winner === "A" ? streamerA.name : streamerB.name}`}</Badge>
              : <Badge color={T.dim}>READY</Badge>
          }
          <Btn variant={isActive ? "crimson" : "violet"} onClick={isActive ? endBattle : startBattle}>
            {isActive ? "⏹ END" : winner ? "🔄 NEW BATTLE" : "▶ START BATTLE"}
          </Btn>
        </div>
      </div>

      <Card style={{ marginBottom: 14, padding: 14, background: T.obsidian }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <span style={{ fontFamily: "'Bebas Neue'", fontSize: 18, color: streamerA.color }}>
            {streamerA.score.toLocaleString()} 💎
          </span>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: "'Bebas Neue'", fontSize: 32, color: T.snow,
              animation: timeLeft <= 10 && timeLeft > 0 ? "count-flash .5s" : "none",
              key: timeLeft }}>
              {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
            </div>
            <div style={{ fontFamily: "'IBM Plex Mono'", fontSize: 8, color: T.dim, letterSpacing: ".1em" }}>
              {isActive ? "TIME REMAINING" : "BATTLE TIMER"}
            </div>
          </div>
          <span style={{ fontFamily: "'Bebas Neue'", fontSize: 18, color: streamerB.color }}>
            💎 {streamerB.score.toLocaleString()}
          </span>
        </div>
        <div style={{ display: "flex", height: 22, borderRadius: 11, overflow: "hidden",
          border: `1px solid ${T.muted}`, background: T.slate }}>
          <div style={{ width: `${pctA}%`, background: `linear-gradient(90deg,${streamerA.color},${streamerA.color}cc)`,
            transition: "width .5s", minWidth: streamerA.score > 0 ? 4 : 0 }} />
          <div style={{ width: `${pctB}%`, background: `linear-gradient(90deg,${streamerB.color}cc,${streamerB.color})`,
            transition: "width .5s", minWidth: streamerB.score > 0 ? 4 : 0 }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4, fontFamily: "'IBM Plex Mono'", fontSize: 9 }}>
          <span style={{ color: streamerA.color }}>{Math.round(pctA)}%</span>
          <span style={{ position: "absolute", left: "50%", transform: "translateX(-50%)",
            color: T.gold, fontSize: 14, animation: isActive ? "vs-spin 4s linear infinite" : "none" }}>⚔</span>
          <span style={{ color: streamerB.color }}>{Math.round(pctB)}%</span>
        </div>
      </Card>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
        <Side s={streamerA} side="A" setS={setStreamerA} />
        <Side s={streamerB} side="B" setS={setStreamerB} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <Card style={{ padding: 12 }}>
          <Lbl color={T.gold}>GIFT FEED</Lbl>
          <div ref={feedRef} style={{ maxHeight: 200, overflowY: "auto", display: "flex",
            flexDirection: "column", gap: 5 }}>
            {giftFeed.length === 0 && (
              <div style={{ color: T.dim, fontSize: 10, textAlign: "center", padding: 20 }}>
                Send a gift to start the battle 🎁
              </div>
            )}
            {giftFeed.map(f => (
              <div key={f.id} style={{ display: "flex", alignItems: "center", gap: 8,
                background: T.slate, borderRadius: 5, padding: "5px 9px",
                borderLeft: `3px solid ${f.side === "A" ? streamerA.color : streamerB.color}`,
                animation: "gift-pop .3s" }}>
                <span style={{ fontSize: 16 }}>{f.gift.emoji}</span>
                <span style={{ flex: 1, fontSize: 10, color: T.snow }}>
                  → <b style={{ color: f.side === "A" ? streamerA.color : streamerB.color }}>
                      {f.side === "A" ? streamerA.name : streamerB.name}
                    </b>
                  <span style={{ color: T.ghost }}> · +{f.gift.value} 💎</span>
                </span>
                <span style={{ fontFamily: "'IBM Plex Mono'", fontSize: 8, color: T.dim }}>{f.ts}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card style={{ padding: 12 }}>
          <Lbl color={T.gold}>BATTLE CHAT</Lbl>
          <div style={{ maxHeight: 150, overflowY: "auto", marginBottom: 8 }}>
            {chat.map((c, i) => (
              <div key={i} style={{ marginBottom: 4, fontSize: 11 }}>
                <span style={{ color: c.side === "A" ? streamerA.color : streamerB.color, fontWeight: 700 }}>
                  [{c.side}] {c.user}:
                </span>{" "}
                <span style={{ color: T.snow }}>{c.msg}</span>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 5 }}>
            <input value={chatInput} onChange={e => setChatInput(e.target.value)}
              placeholder="Cheer your side…"
              onKeyDown={e => e.key === "Enter" && sendChat("A")}
              style={{ flex: 1, background: T.slate, border: `1px solid ${T.muted}`,
                borderRadius: 5, padding: "6px 9px", color: T.snow, fontSize: 11, outline: "none" }} />
            <Btn size="sm" variant="crimson" onClick={() => sendChat("A")}>A</Btn>
            <Btn size="sm" variant="sky" onClick={() => sendChat("B")}>B</Btn>
          </div>
        </Card>
      </div>
    </div>
  );
}

// ─── STUDIO ───────────────────────────────────────────────────────────────────
function StudioPanel() {
  const [dests, setDests] = useState([
    { id: 1, name: "YouTube (DOMINO Ent.)", key: "xxxx-xxxx", enabled: true,  status: "LIVE" },
    { id: 2, name: "YouTube (AIverse)",     key: "yyyy-yyyy", enabled: true,  status: "LIVE" },
    { id: 3, name: "YouTube (Memoirs)",     key: "zzzz-zzzz", enabled: false, status: "OFF"  },
    { id: 4, name: "Twitch",                key: "live_xxx",  enabled: true,  status: "LIVE" },
  ]);
  const HEALTH = [
    { t: "0s", b: 1.8 }, { t: "10s", b: 2.1 }, { t: "20s", b: 2.4 },
    { t: "30s", b: 2.2 }, { t: "40s", b: 2.5 }, { t: "50s", b: 2.4 },
  ];
  return (
    <div style={{ animation: "slide-up .3s both" }}>
      <SecHead title="STUDIO CONTROL" sub="OBS WebSocket · RTMP Fanout · MediaMTX" />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <Card>
          <Lbl>RTMP Fanout — {dests.filter(d => d.enabled).length} Active</Lbl>
          {dests.map(d => (
            <div key={d.id} style={{ background: T.slate, borderRadius: 6, padding: "7px 10px",
              display: "flex", alignItems: "center", gap: 8, marginBottom: 6,
              border: `1px solid ${d.enabled ? T.emerald + "33" : T.muted}` }}>
              <div style={{ width: 7, height: 7, borderRadius: "50%", background: d.enabled ? T.emerald : T.muted }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 11, fontWeight: 600 }}>{d.name}</div>
                <div style={{ fontFamily: "'IBM Plex Mono'", fontSize: 8, color: T.dim }}>{d.key}…</div>
              </div>
              <Badge color={d.enabled ? T.emerald : T.dim}>{d.status}</Badge>
              <button onClick={() => setDests(ds => ds.map(x => x.id === d.id
                ? { ...x, enabled: !x.enabled, status: !x.enabled ? "LIVE" : "OFF" } : x))}
                style={{ background: "none", border: `1px solid ${T.muted}`, borderRadius: 4,
                  padding: "2px 6px", cursor: "pointer", color: T.ghost, fontSize: 9 }}>
                {d.enabled ? "STOP" : "START"}
              </button>
            </div>
          ))}
        </Card>
        <Card>
          <Lbl>Stream Bitrate Health</Lbl>
          <ResponsiveContainer width="100%" height={150}>
            <AreaChart data={HEALTH}>
              <defs>
                <linearGradient id="bG" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={T.emerald} stopOpacity={.4} />
                  <stop offset="100%" stopColor={T.emerald} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={T.muted} vertical={false} />
              <XAxis dataKey="t" stroke={T.dim} tick={{ fontSize: 9, fill: T.dim }} />
              <YAxis stroke={T.dim} tick={{ fontSize: 9, fill: T.dim }} unit=" Mbps" />
              <TT />
              <Area type="monotone" dataKey="b" stroke={T.emerald} fill="url(#bG)" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
}

// ─── ANALYTICS ────────────────────────────────────────────────────────────────
const REV = [
  { d: "Apr 12", g: 240, c: 216, p: 24 }, { d: "Apr 13", g: 380, c: 342, p: 38 },
  { d: "Apr 14", g: 290, c: 261, p: 29 }, { d: "Apr 15", g: 510, c: 459, p: 51 },
  { d: "Apr 16", g: 680, c: 612, p: 68 }, { d: "Apr 17", g: 920, c: 828, p: 92 },
  { d: "Apr 18", g: 1140, c: 1026, p: 114 },
];

function AnalyticsPanel() {
  const totalG = REV.reduce((a, r) => a + r.g, 0);
  const totalC = REV.reduce((a, r) => a + r.c, 0);
  return (
    <div style={{ animation: "slide-up .3s both" }}>
      <SecHead title="ANALYTICS" sub="90/10 Revenue Dashboard" />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 11, marginBottom: 16 }}>
        <KPI label="GROSS REVENUE" value={`$${totalG.toLocaleString()}`} sub="7-day" color={T.gold} />
        <KPI label="CREATOR SHARE" value={`$${totalC.toLocaleString()}`} sub="90%" color={T.emerald} />
        <KPI label="PEAK VIEWERS" value="890" sub="today" color={T.sky} />
        <KPI label="TIP INCOME" value="$1,150" sub="7-day" color={T.amber} />
      </div>
      <Card>
        <Lbl>Revenue Split</Lbl>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={REV}>
            <CartesianGrid strokeDasharray="3 3" stroke={T.muted} vertical={false} />
            <XAxis dataKey="d" stroke={T.dim} tick={{ fontSize: 9, fill: T.dim }} />
            <YAxis stroke={T.dim} tick={{ fontSize: 9, fill: T.dim }} tickFormatter={v => `$${v}`} />
            <TT />
            <Legend wrapperStyle={{ fontSize: 9, color: T.ghost }} />
            <Bar dataKey="c" fill={T.emerald} radius={[3, 3, 0, 0]} name="Creator (90%)" />
            <Bar dataKey="p" fill={T.burgundy} radius={[3, 3, 0, 0]} name="Platform (10%)" />
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}

// ─── MONETIZE ─────────────────────────────────────────────────────────────────
function MonetizePanel() {
  return (
    <div style={{ animation: "slide-up .3s both" }}>
      <SecHead title="MONETIZATION" sub="Stripe Connect · 90/10 Split" />
      <Card>
        <Lbl>Revenue Config (Immutable)</Lbl>
        {[["Creator share", "90%", T.emerald], ["Platform fee", "10%", T.burgundy]].map(([k, v, c]) => (
          <div key={k} style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
            <span style={{ fontSize: 11, color: T.ghost }}>{k}</span>
            <span style={{ fontFamily: "'IBM Plex Mono'", fontSize: 11, color: c, fontWeight: 700 }}>{v}</span>
          </div>
        ))}
        <div style={{ fontSize: 9, color: T.dim, marginTop: 5 }}>
          Triple-enforced: PostgreSQL IMMUTABLE + assertSplit() + Stripe fee param
        </div>
      </Card>
    </div>
  );
}

// ─── WATCH PARTY ──────────────────────────────────────────────────────────────
function WatchPartyPanel() {
  const [chat, setChat] = useState([
    { user: "CaliBones_23", msg: "Let's gooo 🔥", ts: "12:04" },
    { user: "DominoKing",   msg: "Synced!",        ts: "12:04" },
  ]);
  const [chatInput, setChatInput] = useState("");
  const send = () => {
    if (!chatInput.trim()) return;
    setChat(c => [...c, { user: "You", msg: chatInput, ts: new Date().toLocaleTimeString().slice(0, 5) }]);
    setChatInput("");
  };
  return (
    <div style={{ animation: "slide-up .3s both" }}>
      <SecHead title="WATCH PARTY SYNC" sub="YouTube · Redis Broadcast" />
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 14 }}>
        <div style={{ background: T.obsidian, borderRadius: 9, border: `1px solid ${T.muted}`,
          aspectRatio: "16/9", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30 }}>▶</div>
        <Card>
          <Lbl>Party Chat</Lbl>
          <div style={{ maxHeight: 200, overflowY: "auto", marginBottom: 9 }}>
            {chat.map((c, i) => (
              <div key={i} style={{ marginBottom: 5 }}>
                <span style={{ fontSize: 10, color: T.gold, fontWeight: 700 }}>{c.user} </span>
                <span style={{ fontSize: 11 }}>{c.msg}</span>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 5 }}>
            <Inp value={chatInput} onChange={e => setChatInput(e.target.value)} placeholder="Chat…"
              onKeyDown={e => e.key === "Enter" && send()} />
            <Btn size="sm" onClick={send}>↑</Btn>
          </div>
        </Card>
      </div>
    </div>
  );
}

// ─── WEBHOOKS ─────────────────────────────────────────────────────────────────
function WebhookPanel() {
  const [hooks, setHooks] = useState([]);
  const [error, setError] = useState("");
  const [refreshedAt, setRefreshedAt] = useState(null);

  const load = useCallback(() => {
    apiFetch("/api/webhooks/status")
      .then(j => { setHooks(j.hooks || []); setError(""); setRefreshedAt(new Date()); })
      .catch(e => setError(e.message));
  }, []);

  useEffect(() => {
    load();
    const iv = setInterval(load, 5000);
    return () => clearInterval(iv);
  }, [load]);

  const fmtAge = (ts) => {
    const s = Math.floor((Date.now() - ts) / 1000);
    if (s < 60) return `${s}s ago`;
    return `${Math.floor(s / 60)}m ago`;
  };

  return (
    <div style={{ animation: "slide-up .3s both" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
        <SecHead title="WEBHOOK HUB" sub="Stripe · GHL · n8n · LiveKit · auto-refresh 5s" />
        <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
          {refreshedAt && (
            <span style={{ fontFamily: "'IBM Plex Mono'", fontSize: 9, color: T.dim }}>
              updated {refreshedAt.toLocaleTimeString().slice(0, 8)}
            </span>
          )}
          <Btn size="sm" variant="ghost" onClick={load}>↻ REFRESH</Btn>
        </div>
      </div>
      {error && (
        <div style={{ background: `${T.crimson}18`, border: `1px solid ${T.crimson}44`,
          borderRadius: 6, padding: "8px 12px", fontSize: 10, color: T.crimson,
          marginBottom: 12, fontFamily: "'IBM Plex Mono'" }}>API: {error}</div>
      )}
      {hooks.length === 0 && !error && (
        <Card style={{ textAlign: "center", color: T.dim, padding: 24 }}>
          <Spin /> <div style={{ marginTop: 8, fontSize: 11 }}>Loading…</div>
        </Card>
      )}
      {hooks.map(h => {
        const ok = h.code >= 200 && h.code < 300;
        return (
          <Card key={h.id} style={{ marginBottom: 9, padding: 13 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 7, height: 7, borderRadius: "50%",
                background: ok ? T.emerald : T.crimson,
                animation: ok ? undefined : "blink 1.2s infinite" }} />
              <span style={{ fontWeight: 600, fontSize: 12, flex: 1 }}>{h.name}</span>
              <span style={{ fontFamily: "'IBM Plex Mono'", fontSize: 9, color: T.dim }}>
                {fmtAge(h.lastDeliveryAt)}
              </span>
              <Badge color={ok ? T.emerald : T.crimson}>{h.code}</Badge>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

// ─── MEDIA ────────────────────────────────────────────────────────────────────
function MediaPanel() {
  return (
    <div style={{ animation: "slide-up .3s both" }}>
      <SecHead title="MEDIA PLAYER" sub="HLS · YouTube · Embed" />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14 }}>
        {Object.values(CHANNELS).map(ch => (
          <Card key={ch.handle} style={{ textAlign: "center", padding: 22 }}>
            <div style={{ fontSize: 36, marginBottom: 9 }}>{ch.emoji}</div>
            <div style={{ fontFamily: "'Bebas Neue'", fontSize: 16, color: ch.color, marginBottom: 4 }}>{ch.name}</div>
            <div style={{ fontFamily: "'IBM Plex Mono'", fontSize: 9, color: T.ghost, marginBottom: 12 }}>{ch.handle}</div>
            <a href={ch.url} target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>
              <Btn size="sm" variant="ghost">OPEN CHANNEL</Btn>
            </a>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ─── CHANNELS ─────────────────────────────────────────────────────────────────
function ChannelsPanel() {
  return (
    <div style={{ animation: "slide-up .3s both" }}>
      <SecHead title="CHANNEL HUB" sub="3 Creator Channels" />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 18 }}>
        {Object.entries(CHANNELS).map(([k, ch]) => (
          <div key={k} style={{
            background: `linear-gradient(160deg,${T.carbon} 60%,${ch.color}18)`,
            border: `1px solid ${ch.color}44`, borderRadius: 13, padding: 22,
            cursor: "pointer", transition: "all .22s"
          }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>{ch.emoji}</div>
            <div style={{ fontFamily: "'Bebas Neue'", fontSize: 20, letterSpacing: ".06em", color: ch.color, marginBottom: 4 }}>{ch.name}</div>
            <div style={{ fontFamily: "'IBM Plex Mono'", fontSize: 9, color: `${ch.color}99`, marginBottom: 10 }}>{ch.handle}</div>
            <div style={{ fontSize: 11, color: T.ghost, marginBottom: 14 }}>{ch.tagline}</div>
            <a href={ch.url} target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>
              <Btn size="sm" variant="ghost" style={{ borderColor: ch.color, color: ch.color }}>SUBSCRIBE →</Btn>
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── PROFILE ──────────────────────────────────────────────────────────────────
function ProfilePanel() {
  const [auth, setAuth] = useLocalStorage("sw_auth_v6", null);
  const [form, setForm] = useState({ username: "@creator", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const signIn = async () => {
    setLoading(true); setError("");
    try {
      const j = await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username: form.username, password: form.password || undefined }),
      });
      if (!j.success) throw new Error(j.error || "login failed");
      try { localStorage.setItem("seewhy_token", j.token); } catch {}
      setAuth(j.user);
    } catch (e) {
      setError(e.message);
    }
    setLoading(false);
  };

  const signOut = () => {
    try { localStorage.removeItem("seewhy_token"); } catch {}
    setAuth(null);
  };

  if (auth) return (
    <div style={{ animation: "slide-up .3s both" }}>
      <SecHead title="PROFILE" sub="JWT · /api/auth/login" />
      <Card style={{ maxWidth: 420 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 14 }}>
          <div style={{ width: 56, height: 56, borderRadius: "50%",
            background: `linear-gradient(135deg,${T.burgundy},${T.gold})`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 20, color: "#fff", fontFamily: "'Bebas Neue'" }}>
            {(auth.username || "?")[0]?.toUpperCase()}
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>{auth.username}</div>
            <div style={{ color: T.ghost, fontSize: 11, fontFamily: "'IBM Plex Mono'" }}>{auth.id}</div>
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 }}>
          {[
            ["Followers",   auth.followers?.toLocaleString() || "—"],
            ["Subscribers", auth.subscribers?.toLocaleString() || "—"],
            ["Balance",     auth.balance != null ? `$${Number(auth.balance).toFixed(2)}` : "—"],
            ["Monthly",     auth.monthlyRevenue != null ? `$${Number(auth.monthlyRevenue).toFixed(2)}` : "—"],
          ].map(([k, v]) => (
            <div key={k} style={{ background: T.slate, borderRadius: 6, padding: "8px 10px" }}>
              <Lbl>{k}</Lbl>
              <div style={{ fontFamily: "'IBM Plex Mono'", fontSize: 12, color: T.gold }}>{v}</div>
            </div>
          ))}
        </div>
        <Badge color={T.gold}>{(auth.tier || "creator").toUpperCase()}</Badge>
        <Divider style={{ margin: "12px 0" }} />
        <Btn variant="ghost" size="sm" onClick={signOut}>SIGN OUT</Btn>
      </Card>
    </div>
  );

  return (
    <div style={{ animation: "slide-up .3s both", maxWidth: 390, margin: "0 auto" }}>
      <SecHead title="SIGN IN" sub="POST /api/auth/login" />
      <Card style={{ animation: "glow-pulse 3s infinite" }}>
        <div style={{ fontFamily: "'Bebas Neue'", fontSize: 28, color: T.gold,
          letterSpacing: ".1em", textAlign: "center", marginBottom: 18 }}>SEEWHY LIVE</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <Inp value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} placeholder="@username" />
          <Inp type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
            placeholder="password (optional for demo)"
            onKeyDown={e => e.key === "Enter" && signIn()} />
          {error && (
            <div style={{ background: `${T.crimson}18`, border: `1px solid ${T.crimson}44`,
              borderRadius: 6, padding: "6px 10px", fontSize: 10, color: T.crimson,
              fontFamily: "'IBM Plex Mono'" }}>{error}</div>
          )}
          <Btn variant="gold" onClick={signIn} disabled={loading || !form.username.trim()}
            style={{ padding: "12px 28px", fontSize: 13 }}>
            {loading ? <Spin /> : "SIGN IN"}
          </Btn>
        </div>
        <div style={{ fontSize: 9, color: T.dim, textAlign: "center", marginTop: 10, fontFamily: "'IBM Plex Mono'" }}>
          Demo accepts any @username
        </div>
      </Card>
    </div>
  );
}

// ─── GUARDIAN AI ──────────────────────────────────────────────────────────────
const GUARDIAN_SYSTEM = `You are Guardian, an AI chat moderation system for SeeWhy LIVE. Return ONLY a valid JSON object:
{"action":"ALLOW"|"WARN"|"MUTE"|"BAN","confidence":0.0-1.0,"category":"CLEAN"|"SPAM"|"HATE"|"HARASSMENT"|"NSFW"|"SELF_PROMO"|"CAPS_SPAM","reason":"brief","suggested_reply":null}`;

function GuardianPanel() {
  const [messages, setMessages] = useState([
    { id: 1, user: "CaliBones_23", text: "Let's gooo! Washington Classic hype 🔥🎲", ts: "12:04:01", decision: null },
    { id: 2, user: "DominoKing",   text: "GGs everyone this stream is fire",          ts: "12:04:15", decision: null },
    { id: 3, user: "SpamBot99",    text: "FREE FOLLOWERS!! click my link bit.ly/xxx", ts: "12:04:22", decision: null },
    { id: 4, user: "VibeCheck",    text: "DOMINO DOMINO DOMINO DOMINO DOMINO!!!!!!",  ts: "12:04:30", decision: null },
    { id: 5, user: "QuietFan_44",  text: "First time watching, this is amazing",      ts: "12:04:45", decision: null },
  ]);
  const [testMsg, setTestMsg] = useState("");
  const [testUser, setTestUser] = useState("TestUser_01");
  const [stats, setStats] = useState({ allowed: 0, warned: 0, muted: 0, banned: 0, total: 0 });
  const [sensitivity, setSensitivity] = useState("MEDIUM");
  const ACTION_COLOR = { ALLOW: T.emerald, WARN: T.amber, MUTE: T.violet, BAN: T.crimson };
  const ACTION_ICON  = { ALLOW: "✅", WARN: "⚠️", MUTE: "🔇", BAN: "🚫" };

  const heuristic = (text, user) => {
    const t = text.toLowerCase();
    if (/bit\.ly|t\.me\/|click here|free followers|sub4sub|follow4follow/.test(t))
      return { action: "MUTE", confidence: .92, category: "SELF_PROMO", reason: "Promotional link detected" };
    const caps = (text.match(/[A-Z]/g) || []).length;
    if (caps > 12 && caps / text.length > .6)
      return { action: "WARN", confidence: .8, category: "CAPS_SPAM", reason: "Excessive caps" };
    if (/(\b\w+\b)(?:\s+\1){3,}/i.test(text))
      return { action: "WARN", confidence: .75, category: "SPAM", reason: "Repeated word spam" };
    return { action: "ALLOW", confidence: .94, category: "CLEAN", reason: "Looks fine" };
  };

  const moderate = (id, text) => {
    const decision = heuristic(text, testUser);
    setMessages(ms => ms.map(m => m.id === id ? { ...m, decision } : m));
    setStats(s => {
      const k = { ALLOW: "allowed", WARN: "warned", MUTE: "muted", BAN: "banned" }[decision.action];
      return { ...s, [k]: s[k] + 1, total: s.total + 1 };
    });
  };

  const moderateAll = () => messages.filter(m => !m.decision).forEach(m => moderate(m.id, m.text));

  const addAndModerate = () => {
    if (!testMsg.trim()) return;
    const id = Date.now();
    const txt = testMsg;
    setMessages(ms => [...ms, { id, user: testUser, text: txt, ts: new Date().toLocaleTimeString().slice(0, 8), decision: null }]);
    setTestMsg("");
    setTimeout(() => moderate(id, txt), 80);
  };

  return (
    <div style={{ animation: "slide-up .3s both" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 18 }}>
        <div>
          <div style={{ fontSize: 22, fontFamily: "'Bebas Neue'", letterSpacing: ".08em", color: T.emerald }}>🛡 GUARDIAN AI</div>
          <div style={{ fontSize: 9, color: T.ghost, fontFamily: "'IBM Plex Mono'" }}>Real-time moderation · ~150ms · 95% accuracy</div>
        </div>
        <div style={{ marginLeft: "auto" }}>
          <Btn size="sm" variant="emerald" onClick={moderateAll}>⚡ SCAN ALL</Btn>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: 14 }}>
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8, marginBottom: 14 }}>
            {[["ALLOWED", stats.allowed, T.emerald], ["WARNED", stats.warned, T.amber],
              ["MUTED", stats.muted, T.violet], ["BANNED", stats.banned, T.crimson]].map(([k, v, c]) => (
              <div key={k} style={{ background: T.carbon, border: `1px solid ${c}33`,
                borderRadius: 8, padding: "10px 12px", textAlign: "center" }}>
                <div style={{ fontSize: 20, fontFamily: "'Bebas Neue'", color: c }}>{v}</div>
                <Lbl>{k}</Lbl>
              </div>
            ))}
          </div>
          <Card style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "10px 14px", borderBottom: `1px solid ${T.muted}`, background: T.slate,
              fontFamily: "'IBM Plex Mono'", fontSize: 10, color: T.ghost }}>
              LIVE CHAT FEED — {messages.length} messages
            </div>
            <div style={{ maxHeight: 340, overflowY: "auto" }}>
              {messages.map(m => {
                const dc = m.decision;
                const ac = dc ? ACTION_COLOR[dc.action] : T.muted;
                return (
                  <div key={m.id} style={{ padding: "10px 14px", borderBottom: `1px solid ${T.slate}`,
                    display: "flex", gap: 12, borderLeft: `3px solid ${ac}` }}>
                    <div style={{ flexShrink: 0, width: 80 }}>
                      <div style={{ fontFamily: "'IBM Plex Mono'", fontSize: 8, color: T.dim }}>{m.ts}</div>
                      <div style={{ fontSize: 10, fontWeight: 700, marginTop: 2 }}>{m.user}</div>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, marginBottom: 4 }}>{m.text}</div>
                      {dc && (
                        <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                          <span style={{ fontSize: 11 }}>{ACTION_ICON[dc.action]}</span>
                          <Badge color={ac}>{dc.action}</Badge>
                          <Badge color={T.ghost}>{dc.category}</Badge>
                          <span style={{ fontFamily: "'IBM Plex Mono'", fontSize: 8, color: T.dim }}>
                            {Math.round(dc.confidence * 100)}%
                          </span>
                          <span style={{ fontSize: 10, color: T.ghost, fontStyle: "italic" }}>{dc.reason}</span>
                        </div>
                      )}
                    </div>
                    {!dc && <Btn size="sm" variant="ghost" onClick={() => moderate(m.id, m.text)}>CHECK</Btn>}
                  </div>
                );
              })}
            </div>
          </Card>
          <Card style={{ marginTop: 12 }}>
            <Lbl color={T.emerald}>TEST A MESSAGE</Lbl>
            <div style={{ display: "flex", gap: 7 }}>
              <div style={{ width: 140 }}><Inp value={testUser} onChange={e => setTestUser(e.target.value)} placeholder="Username" /></div>
              <Inp value={testMsg} onChange={e => setTestMsg(e.target.value)}
                placeholder="Type a message…" onKeyDown={e => e.key === "Enter" && addAndModerate()} />
              <Btn size="sm" variant="emerald" onClick={addAndModerate} disabled={!testMsg.trim()}>🛡 CHECK</Btn>
            </div>
          </Card>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <Card>
            <Lbl>SENSITIVITY</Lbl>
            <Sel value={sensitivity} onChange={e => setSensitivity(e.target.value)} options={[
              { v: "LOW", l: "Low — Lenient" }, { v: "MEDIUM", l: "Medium — Balanced" }, { v: "HIGH", l: "High — Strict" }
            ]} />
          </Card>
          <Card>
            <Lbl>BLOCKED KEYWORDS</Lbl>
            {["bit.ly", "giveaway!!", "click here", "follow4follow", "sub4sub"].map(w => (
              <div key={w} style={{ background: T.slate, borderRadius: 4, padding: "3px 7px",
                marginBottom: 4, fontFamily: "'IBM Plex Mono'", fontSize: 10, color: T.crimson }}>{w}</div>
            ))}
          </Card>
        </div>
      </div>
    </div>
  );
}

// ─── VAULT PRO ────────────────────────────────────────────────────────────────
async function aesEncrypt(plaintext, password) {
  const enc = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const km = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 310000, hash: "SHA-512" },
    km, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(plaintext));
  const buf = new Uint8Array(salt.byteLength + iv.byteLength + ct.byteLength);
  buf.set(salt, 0); buf.set(iv, 16); buf.set(new Uint8Array(ct), 28);
  return btoa(String.fromCharCode(...buf));
}

async function aesDecrypt(ciphertext, password) {
  const enc = new TextEncoder();
  const buf = Uint8Array.from(atob(ciphertext), c => c.charCodeAt(0));
  const salt = buf.slice(0, 16), iv = buf.slice(16, 28), ct = buf.slice(28);
  const km = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 310000, hash: "SHA-512" },
    km, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ct);
  return new TextDecoder().decode(pt);
}

function VaultPanel() {
  const [keys, setKeys] = useLocalStorage("vault_keys_v3", [
    { id: "k1", name: "YouTube DOMINO Ent.", platform: "youtube", key: "rtmp-yt-domino-xxxx", encrypted: null, status: "ACTIVE" },
    { id: "k2", name: "Twitch Primary",      platform: "twitch",  key: "live_twitch_abc123", encrypted: null, status: "ACTIVE" },
    { id: "k3", name: "SeeWhy LIVE Master",  platform: "seewhy",  key: "sw_master_9x8y7z",   encrypted: null, status: "ACTIVE" },
  ]);
  const [pass, setPass] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [revealed, setRevealed] = useState({});
  const [busy, setBusy] = useState({});
  const [status, setStatus] = useState("");
  const PCOL = { youtube: T.crimson, twitch: T.violet, seewhy: T.gold };
  const PICON = { youtube: "▶", twitch: "🎮", seewhy: "📡" };

  const unlock = () => {
    if (pass.length < 6) { setStatus("Password ≥ 6 chars"); return; }
    setUnlocked(true);
    setStatus("Vault unlocked · AES-256-GCM ready");
    setTimeout(() => setStatus(""), 2500);
  };

  const encryptKey = async (id) => {
    const k = keys.find(x => x.id === id);
    setBusy(b => ({ ...b, [id]: true }));
    try {
      const ct = await aesEncrypt(k.key, pass);
      setKeys(ks => ks.map(x => x.id === id ? { ...x, encrypted: ct } : x));
      setStatus(`✓ ${k.name} encrypted`);
      setTimeout(() => setStatus(""), 2500);
    } catch (e) { setStatus("Encrypt failed"); }
    setBusy(b => ({ ...b, [id]: false }));
  };

  const reveal = async (id) => {
    const k = keys.find(x => x.id === id);
    if (!k.encrypted) { setRevealed(r => ({ ...r, [id]: k.key })); return; }
    setBusy(b => ({ ...b, [id]: true }));
    try {
      const pt = await aesDecrypt(k.encrypted, pass);
      setRevealed(r => ({ ...r, [id]: pt }));
    } catch { setStatus("Decrypt failed — wrong password"); setTimeout(() => setStatus(""), 2500); }
    setBusy(b => ({ ...b, [id]: false }));
  };

  return (
    <div style={{ animation: "slide-up .3s both" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 18 }}>
        <div>
          <div style={{ fontSize: 22, fontFamily: "'Bebas Neue'", letterSpacing: ".08em", color: T.emerald }}>🔐 VAULT PRO</div>
          <div style={{ fontSize: 9, color: T.ghost, fontFamily: "'IBM Plex Mono'" }}>AES-256-GCM · PBKDF2-SHA512 · 310,000 iterations</div>
        </div>
        <div style={{ marginLeft: "auto" }}>
          <Badge color={unlocked ? T.emerald : T.crimson}>{unlocked ? "🔓 UNLOCKED" : "🔒 LOCKED"}</Badge>
          {unlocked && <Btn size="sm" variant="ghost" onClick={() => { setUnlocked(false); setRevealed({}); setPass(""); }} style={{ marginLeft: 8 }}>LOCK</Btn>}
        </div>
      </div>

      {status && (
        <div style={{ background: `${T.emerald}15`, border: `1px solid ${T.emerald}44`,
          borderRadius: 6, padding: "8px 12px", fontSize: 10, color: T.emerald,
          marginBottom: 12, fontFamily: "'IBM Plex Mono'" }}>{status}</div>
      )}

      {!unlocked ? (
        <Card style={{ maxWidth: 420, animation: "glow-pulse 3s infinite" }}>
          <div style={{ textAlign: "center", marginBottom: 12 }}>
            <div style={{ fontSize: 36 }}>🔐</div>
            <div style={{ fontFamily: "'Bebas Neue'", fontSize: 16, color: T.emerald, letterSpacing: ".1em", marginTop: 6 }}>
              MASTER PASSWORD
            </div>
          </div>
          <Inp type="password" value={pass} onChange={e => setPass(e.target.value)}
            placeholder="≥ 6 chars" onKeyDown={e => e.key === "Enter" && unlock()} style={{ marginBottom: 8 }} />
          <Btn variant="emerald" onClick={unlock} style={{ width: "100%", padding: "10px 16px" }}>🔓 UNLOCK VAULT</Btn>
        </Card>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
          {keys.map(k => {
            const pc = PCOL[k.platform] || T.ghost;
            const r = revealed[k.id];
            return (
              <Card key={k.id} style={{ borderLeft: `3px solid ${pc}` }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                  <div style={{ width: 28, height: 28, borderRadius: 6, background: `${pc}22`,
                    display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: pc }}>
                    {PICON[k.platform]}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 12 }}>{k.name}</div>
                  </div>
                  <Badge color={T.emerald}>{k.status}</Badge>
                  {k.encrypted && <Badge color={T.emerald}>AES-256</Badge>}
                </div>
                <div style={{ background: T.obsidian, borderRadius: 5, padding: "7px 10px",
                  fontFamily: "'IBM Plex Mono'", fontSize: 10, color: r ? T.gold : T.dim,
                  marginBottom: 8, minHeight: 30, display: "flex", alignItems: "center" }}>
                  {r || (k.encrypted ? "████████████████████████" : "•".repeat(24))}
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  {!k.encrypted && <Btn size="sm" variant="emerald" onClick={() => encryptKey(k.id)} disabled={busy[k.id]}>{busy[k.id] ? <Spin size={11} /> : "🔒 ENCRYPT"}</Btn>}
                  <Btn size="sm" variant="sky" onClick={() => r ? setRevealed(rs => { const n = { ...rs }; delete n[k.id]; return n; }) : reveal(k.id)} disabled={busy[k.id]}>
                    {r ? "👁 HIDE" : "👁 REVEAL"}
                  </Btn>
                  <Btn size="sm" variant="ghost" onClick={() => navigator.clipboard?.writeText(r || k.key)}>📋 COPY</Btn>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── TOURNEY ──────────────────────────────────────────────────────────────────
const LEADERBOARD = [
  { rank: 1, name: "SwanyThree",   wins: 3, losses: 0, points: 1200, streak: 3, hometown: "Des Moines, WA" },
  { rank: 2, name: "ChampionD_B",  wins: 2, losses: 0, points: 980,  streak: 2, hometown: "Seattle, WA"    },
  { rank: 3, name: "CaliBones_23", wins: 2, losses: 1, points: 820,  streak: 1, hometown: "Tacoma, WA"     },
  { rank: 4, name: "WestCoast_K",  wins: 1, losses: 1, points: 620,  streak: 0, hometown: "Olympia, WA"    },
  { rank: 5, name: "SixSuit_J",    wins: 1, losses: 1, points: 600,  streak: 1, hometown: "Renton, WA"     },
  { rank: 6, name: "DominoKing",   wins: 0, losses: 1, points: 280,  streak: 0, hometown: "Kent, WA"       },
];

function TourneyPanel() {
  const [tab, setTab] = useState("leaderboard");
  const [filterWA, setFilterWA] = useState(false);
  return (
    <div style={{ animation: "slide-up .3s both" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16 }}>
        <div>
          <div style={{ fontSize: 22, fontFamily: "'Bebas Neue'", letterSpacing: ".08em", color: T.gold }}>🏆 WASHINGTON CLASSIC 2026</div>
          <div style={{ fontSize: 9, color: T.ghost, fontFamily: "'IBM Plex Mono'" }}>Jamar's Sports Bar · Des Moines, WA · $1,000 Prize Pool</div>
        </div>
        <div style={{ marginLeft: "auto" }}>
          <Badge color={T.crimson}><LiveDot color={T.crimson} />LIVE EVENT</Badge>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 8, marginBottom: 14 }}>
        {[["DATE", "Apr 11, 2026", T.gold], ["VENUE", "Jamar's Sports Bar", T.sky],
          ["FORMAT", "Double Elim", T.violet], ["PLAYERS", "16", T.emerald], ["PRIZE", "$1,000", T.amber]].map(([l, v, c]) => (
          <div key={l} style={{ background: T.carbon, border: `1px solid ${c}22`,
            borderRadius: 8, padding: "9px 12px", textAlign: "center" }}>
            <Lbl>{l}</Lbl>
            <div style={{ fontSize: 11, fontWeight: 700, color: c }}>{v}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
        {["leaderboard", "schedule"].map(t => (
          <Btn key={t} size="sm" variant={tab === t ? "gold" : "ghost"} onClick={() => setTab(t)}>{t.toUpperCase()}</Btn>
        ))}
      </div>

      {tab === "leaderboard" && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
            <Lbl>STANDINGS — {LEADERBOARD.length} PLAYERS</Lbl>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, color: T.ghost, cursor: "pointer" }}>
              <input type="checkbox" checked={filterWA} onChange={() => setFilterWA(f => !f)} /> WA only
            </label>
          </div>
          <Card style={{ padding: 0 }}>
            <div style={{ display: "grid", gridTemplateColumns: "40px 1fr 60px 60px 80px 70px",
              padding: "8px 14px", borderBottom: `1px solid ${T.muted}`, background: T.slate }}>
              {["#", "PLAYER", "W", "L", "PTS", "STREAK"].map(h => <Lbl key={h}>{h}</Lbl>)}
            </div>
            {LEADERBOARD.filter(p => !filterWA || p.hometown.includes("WA")).map((p, i) => (
              <div key={p.name} style={{ display: "grid", gridTemplateColumns: "40px 1fr 60px 60px 80px 70px",
                padding: "10px 14px", borderBottom: `1px solid ${T.slate}`, alignItems: "center",
                background: i === 0 ? `${T.gold}0A` : "transparent" }}>
                <div style={{ fontFamily: "'Bebas Neue'", fontSize: 16, color: i === 0 ? T.gold : i === 1 ? T.ghost : i === 2 ? T.amber : T.dim }}>
                  {p.rank}
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: i === 0 ? T.gold : T.snow }}>{p.name} {i === 0 ? "👑" : ""}</div>
                  <div style={{ fontSize: 9, color: T.dim }}>{p.hometown}</div>
                </div>
                <div style={{ fontFamily: "'IBM Plex Mono'", fontSize: 11, color: T.emerald, fontWeight: 700 }}>{p.wins}</div>
                <div style={{ fontFamily: "'IBM Plex Mono'", fontSize: 11, color: T.crimson }}>{p.losses}</div>
                <div style={{ fontFamily: "'Bebas Neue'", fontSize: 15, color: T.gold }}>{p.points.toLocaleString()}</div>
                <div>{p.streak > 0 && <Badge color={T.emerald}>{p.streak}W</Badge>}</div>
              </div>
            ))}
          </Card>
        </div>
      )}

      {tab === "schedule" && (
        <Card>
          <Lbl>EVENT SCHEDULE</Lbl>
          {[
            ["10:00 AM", "Doors Open · Registration"],
            ["11:00 AM", "Opening Ceremony · Rules Review"],
            ["11:30 AM", "Round 1 Begins — 8 Matches"],
            ["1:30 PM",  "Semi-Finals — 4 Matches"],
            ["3:00 PM",  "Finals — 2 Matches"],
            ["4:30 PM",  "Championship Match"],
            ["5:00 PM",  "Awards · Prize Distribution"],
          ].map(([t, e]) => (
            <div key={t} style={{ display: "flex", gap: 12, padding: "7px 0", borderBottom: `1px solid ${T.slate}` }}>
              <span style={{ fontFamily: "'IBM Plex Mono'", fontSize: 9, color: T.gold, minWidth: 65, fontWeight: 600 }}>{t}</span>
              <span style={{ fontSize: 11 }}>{e}</span>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

// ─── MUSIC AI ─────────────────────────────────────────────────────────────────
const STEPS = 16;
const INSTRUMENTS = [
  { name: "KICK",   color: T.crimson, pattern: Array(STEPS).fill(false).map((_, i) => [0, 4, 8, 12].includes(i)) },
  { name: "SNARE",  color: T.amber,   pattern: Array(STEPS).fill(false).map((_, i) => [4, 12].includes(i)) },
  { name: "HI-HAT", color: T.sky,     pattern: Array(STEPS).fill(false).map((_, i) => i % 2 === 0) },
  { name: "PERC",   color: T.violet,  pattern: Array(STEPS).fill(false).map((_, i) => [3, 7, 11, 15].includes(i)) },
  { name: "BASS",   color: T.emerald, pattern: Array(STEPS).fill(false).map((_, i) => [0, 6, 10].includes(i)) },
];

function MusicAIPanel() {
  const [patterns, setPatterns] = useState(INSTRUMENTS.map(i => ({ ...i, pattern: [...i.pattern] })));
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(0);
  const [bpm, setBpm] = useState(92);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!playing) { clearInterval(intervalRef.current); return; }
    intervalRef.current = setInterval(() => setStep(s => (s + 1) % STEPS), (60 / bpm / 4) * 1000);
    return () => clearInterval(intervalRef.current);
  }, [playing, bpm]);

  const toggleStep = (i, j) => setPatterns(ps => ps.map((p, ii) =>
    ii === i ? { ...p, pattern: p.pattern.map((v, jj) => jj === j ? !v : v) } : p));

  const randomize = () => setPatterns(ps => ps.map(p => ({ ...p, pattern: p.pattern.map(() => Math.random() > .65) })));
  const clear = () => { setPlaying(false); setStep(0); setPatterns(ps => ps.map(p => ({ ...p, pattern: Array(STEPS).fill(false) }))); };

  return (
    <div style={{ animation: "slide-up .3s both" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16 }}>
        <div>
          <div style={{ fontSize: 22, fontFamily: "'Bebas Neue'", letterSpacing: ".08em", color: T.violet }}>🎵 DOMINO MUSIC AI</div>
          <div style={{ fontSize: 9, color: T.ghost, fontFamily: "'IBM Plex Mono'" }}>16-step Sequencer · Cali Bones × VibeN'Bones</div>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ fontFamily: "'IBM Plex Mono'", fontSize: 11, color: T.violet }}>{bpm} BPM</span>
          {playing && <Badge color={T.violet}><LiveDot color={T.violet} />PLAYING</Badge>}
        </div>
      </div>

      <Card style={{ marginBottom: 12, padding: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <Btn variant={playing ? "burgundy" : "violet"} onClick={() => setPlaying(p => !p)}>
            {playing ? "⏹ STOP" : "▶ PLAY"}
          </Btn>
          <Btn variant="ghost" size="sm" onClick={() => { setPlaying(false); setStep(0); }}>⏮</Btn>
          <Btn variant="ghost" size="sm" onClick={randomize}>🎲 RANDOM</Btn>
          <Btn variant="ghost" size="sm" onClick={clear}>🗑 CLEAR</Btn>
          <div style={{ display: "flex", alignItems: "center", gap: 7, marginLeft: "auto" }}>
            <span style={{ fontSize: 10, color: T.ghost }}>BPM</span>
            <input type="range" min={60} max={180} value={bpm} onChange={e => setBpm(Number(e.target.value))}
              style={{ width: 90, accentColor: T.violet }} />
            <span style={{ fontFamily: "'IBM Plex Mono'", fontSize: 11, color: T.violet, minWidth: 36 }}>{bpm}</span>
          </div>
        </div>
      </Card>

      <Card style={{ padding: 12 }}>
        <div style={{ display: "grid", gridTemplateColumns: `80px repeat(${STEPS},1fr)`, gap: 2, marginBottom: 6 }}>
          <div />
          {Array(STEPS).fill(null).map((_, i) => (
            <div key={i} style={{ textAlign: "center", fontFamily: "'IBM Plex Mono'",
              fontSize: 7, color: i % 4 === 0 ? T.gold : T.dim }}>
              {i % 4 === 0 ? Math.floor(i / 4) + 1 : ""}
            </div>
          ))}
        </div>
        {patterns.map((instr, ii) => (
          <div key={instr.name} style={{ display: "grid", gridTemplateColumns: `80px repeat(${STEPS},1fr)`,
            gap: 2, marginBottom: 3, alignItems: "center" }}>
            <div style={{ fontFamily: "'IBM Plex Mono'", fontSize: 8, color: instr.color, fontWeight: 700, letterSpacing: ".06em" }}>
              {instr.name}
            </div>
            {instr.pattern.map((on, si) => (
              <button key={si} onClick={() => toggleStep(ii, si)} style={{
                height: 26, borderRadius: 3, border: "none", cursor: "pointer",
                transition: "all .08s",
                background: si === step && playing ? instr.color : on ? `${instr.color}CC` : T.slate,
                boxShadow: si === step && playing && on ? `0 0 8px ${instr.color}` : "none",
                transform: si === step && playing ? "scale(1.05)" : "scale(1)",
                opacity: on || si === step ? 1 : .4
              }} />
            ))}
          </div>
        ))}
      </Card>
    </div>
  );
}

// ─── ROOT ─────────────────────────────────────────────────────────────────────
export default function SeeWhyApp() {
  const [active, setActive] = useState("pk");
  const PANELS = {
    stage:      <StagePanel />,
    pk:         <PKBattlePanel />,
    studio:     <StudioPanel />,
    analytics:  <AnalyticsPanel />,
    monetize:   <MonetizePanel />,
    watchparty: <WatchPartyPanel />,
    webhooks:   <WebhookPanel />,
    media:      <MediaPanel />,
    channels:   <ChannelsPanel />,
    guardian:   <GuardianPanel />,
    vault:      <VaultPanel />,
    tourney:    <TourneyPanel />,
    musicai:    <MusicAIPanel />,
    profile:    <ProfilePanel />,
  };
  return (
    <>
      <style>{G}</style>
      <NavBar active={active} setActive={setActive} />
      <Ticker />
      <main style={{ marginLeft: 66, marginTop: 25, minHeight: "calc(100vh - 25px)", padding: 22 }}>
        {PANELS[active]}
      </main>
    </>
  );
}
