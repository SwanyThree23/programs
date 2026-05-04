import { useState, useEffect, useRef } from "react";

const T = {
  obsidian: "#0A0A0B", ink: "#111114", carbon: "#1A1A1F",
  slate: "#252530", muted: "#3A3A4A", dim: "#6B6B80",
  ghost: "#9999AA", snow: "#E8E8F0",
  gold: "#D4AF37", goldDim: "#A07C1E",
  burgundy: "#800020",
  emerald: "#10B981", crimson: "#EF4444",
  sky: "#38BDF8", amber: "#F59E0B",
  violet: "#7C3AED", rose: "#F472B6",
};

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

const LiveDot = ({ color = T.crimson }) => (
  <span style={{ display: "inline-block", width: 7, height: 7, borderRadius: "50%",
    background: color, animation: "blink 1.2s infinite", marginRight: 5 }} />
);

// ─── NAV ──────────────────────────────────────────────────────────────────────
const NAV = [
  { id: "stage",   icon: "📡", label: "STAGE" },
  { id: "pk",      icon: "⚔",  label: "PK"    },
  { id: "studio",  icon: "🎬", label: "STUDIO"},
];

function NavBar({ active, setActive }) {
  return (
    <nav style={{ position: "fixed", left: 0, top: 0, bottom: 0, width: 66, background: T.ink,
      borderRight: `1px solid ${T.muted}`, display: "flex", flexDirection: "column",
      alignItems: "center", paddingTop: 12, gap: 4, zIndex: 100 }}>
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
  const [guests, setGuests] = useState([
    { id: 1, name: "SwanyThree",   role: "HOST",  muted: false, camOff: false,
      destinations: { youtube: true, twitch: true, rtmp: false }, viewers: 247 },
    { id: 2, name: "CaliBones_23", role: "GUEST", muted: false, camOff: false,
      destinations: { youtube: true, twitch: false, rtmp: false }, viewers: 89 },
    { id: 3, name: "DominoKing",   role: "GUEST", muted: true,  camOff: false,
      destinations: { youtube: false, twitch: true, rtmp: true }, viewers: 134 },
  ]);
  const [isLive, setIsLive] = useState(false);
  const COLORS = [T.gold, T.emerald, T.sky, T.amber, T.violet];

  useEffect(() => {
    if (!isLive) return;
    const iv = setInterval(() => setGuests(gs => gs.map(g => ({
      ...g, viewers: Math.max(1, g.viewers + Math.floor(Math.random() * 9 - 4))
    }))), 2500);
    return () => clearInterval(iv);
  }, [isLive]);

  const toggleField = (id, f) => setGuests(gs => gs.map(g => g.id === id ? { ...g, [f]: !g[f] } : g));
  const toggleDest = (id, p) => setGuests(gs => gs.map(g => g.id === id
    ? { ...g, destinations: { ...g.destinations, [p]: !g.destinations[p] } } : g));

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

  const sendGift = (side, gift) => {
    if (!isActive) return;
    const setter = side === "A" ? setStreamerA : setStreamerB;
    setter(s => ({ ...s, score: s.score + gift.value }));
    setGiftFeed(f => [...f.slice(-8), {
      id: Date.now() + Math.random(), side, gift, ts: new Date().toLocaleTimeString().slice(3, 8)
    }]);
  };

  const sendChat = (side) => {
    if (!chatInput.trim()) return;
    setChat(c => [...c.slice(-20), { user: "You", side, msg: chatInput }]);
    setChatInput("");
  };

  const startBattle = () => {
    setStreamerA(s => ({ ...s, score: 0 }));
    setStreamerB(s => ({ ...s, score: 0 }));
    setWinner(null);
    setGiftFeed([]);
    setTimeLeft(180);
    setIsActive(true);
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
          <Btn variant={isActive ? "crimson" : "violet"} onClick={isActive ? () => setIsActive(false) : startBattle}>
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

// ─── STUDIO PLACEHOLDER ───────────────────────────────────────────────────────
function StudioPanel() {
  return (
    <div style={{ animation: "slide-up .3s both" }}>
      <div style={{ fontSize: 24, fontFamily: "'Bebas Neue'", color: T.gold, marginBottom: 6 }}>STUDIO</div>
      <div style={{ fontSize: 10, color: T.ghost, fontFamily: "'IBM Plex Mono'", marginBottom: 16 }}>
        OBS · RTMP Fanout · MediaMTX
      </div>
      <Card>
        <div style={{ color: T.ghost, fontSize: 12 }}>
          Studio configuration moves here. Per-guest destination routing is managed on the Stage page.
        </div>
      </Card>
    </div>
  );
}

// ─── ROOT ─────────────────────────────────────────────────────────────────────
export default function SeeWhyApp() {
  const [active, setActive] = useState("pk");
  const PANELS = { stage: <StagePanel />, pk: <PKBattlePanel />, studio: <StudioPanel /> };
  return (
    <>
      <style>{G}</style>
      <NavBar active={active} setActive={setActive} />
      <main style={{ marginLeft: 66, minHeight: "100vh", padding: 22 }}>
        {PANELS[active]}
      </main>
    </>
  );
}
