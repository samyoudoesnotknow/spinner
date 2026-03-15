import { useState, useRef, useEffect } from "react";

const DEFAULT_WORDS = ["Pizza", "Tacos", "Sushi", "Burgers", "Pasta"];

const COLORS = [
  "#f87171", "#fb923c", "#fbbf24", "#a3e635", "#34d399",
  "#22d3ee", "#60a5fa", "#a78bfa", "#e879f9", "#fb7185",
  "#fdba74", "#fde68a", "#bbf7d0", "#a5f3fc", "#bfdbfe",
  "#ddd6fe", "#fbcfe8", "#fca5a5", "#6ee7b7", "#93c5fd",
  "#c4b5fd", "#f9a8d4", "#fed7aa", "#fef08a", "#86efac",
];

function getSlices(words) {
  if (words.length === 0) return [];
  const angle = 360 / words.length;
  return words.map((word, i) => ({
    word,
    color: COLORS[i % COLORS.length],
    startAngle: angle * i,
    angle,
  }));
}

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function slicePath(cx, cy, r, startAngle, sweepAngle) {
  const start = polarToCartesian(cx, cy, r, startAngle);
  const end = polarToCartesian(cx, cy, r, startAngle + sweepAngle);
  const largeArc = sweepAngle > 180 ? 1 : 0;
  return [
    `M ${cx} ${cy}`,
    `L ${start.x} ${start.y}`,
    `A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`,
    "Z",
  ].join(" ");
}

function textColor(hex) {
  const r = parseInt(hex.slice(1,3),16);
  const g = parseInt(hex.slice(3,5),16);
  const b = parseInt(hex.slice(5,7),16);
  const lum = 0.299*r + 0.587*g + 0.114*b;
  return lum < 140 ? "#ffffff" : "#1a0033";
}

export default function WordSpinner() {
  const [words, setWords] = useState(DEFAULT_WORDS);
  const [input, setInput] = useState("");
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState(null);
  const [displayRotation, setDisplayRotation] = useState(0);
  const animRef = useRef(null);
  const startTimeRef = useRef(null);
  const startRotRef = useRef(0);
  const targetRotRef = useRef(0);
  const durationRef = useRef(3000);

  const slices = getSlices(words);
  const cx = 180, cy = 180, r = 160;

  function easeOut(t) {
    return 1 - Math.pow(1 - t, 4);
  }

  function spin() {
    if (spinning || words.length < 2) return;
    setResult(null);
    const extraSpins = (5 + Math.floor(Math.random() * 5)) * 360;
    const anglePerSlice = 360 / words.length;
    const winnerIdx = Math.floor(Math.random() * words.length);
    const sliceCenter = slices[winnerIdx].startAngle + anglePerSlice / 2;
    const targetOffset = (270 - sliceCenter + 360) % 360;
    const currentAngle = displayRotation % 360;
    let delta = targetOffset - currentAngle;
    if (delta < 0) delta += 360;
    const totalRotation = extraSpins + delta;

    startRotRef.current = displayRotation;
    targetRotRef.current = displayRotation + totalRotation;
    durationRef.current = 3500 + Math.random() * 1000;
    startTimeRef.current = null;
    setSpinning(true);

    function animate(ts) {
      if (!startTimeRef.current) startTimeRef.current = ts;
      const elapsed = ts - startTimeRef.current;
      const t = Math.min(elapsed / durationRef.current, 1);
      const eased = easeOut(t);
      const current = startRotRef.current + (targetRotRef.current - startRotRef.current) * eased;
      setDisplayRotation(current);

      if (t < 1) {
        animRef.current = requestAnimationFrame(animate);
      } else {
        setDisplayRotation(targetRotRef.current);
        setSpinning(false);
        setResult(words[winnerIdx]);
      }
    }
    animRef.current = requestAnimationFrame(animate);
  }

  function addWords() {
    const lines = input.split("\n").map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length === 0) return;
    setWords(prev => {
      const existing = new Set(prev);
      const toAdd = lines.filter(l => !existing.has(l));
      return [...prev, ...toAdd].slice(0, 50);
    });
    setInput("");
    setResult(null);
  }

  function removeWord(w) {
    setWords(words.filter(x => x !== w));
    setResult(null);
  }

  function handleKey(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      addWords();
    }
  }

  useEffect(() => {
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, []);

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0a0010",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "'Abril Fatface', 'Georgia', serif",
      padding: "2rem",
      gap: "2rem",
    }}>
      <link href="https://fonts.googleapis.com/css2?family=Abril+Fatface&family=DM+Sans:wght@400;500;700&display=swap" rel="stylesheet" />

      <h1 style={{
        color: "#fffffe",
        fontSize: "clamp(2rem, 5vw, 3.5rem)",
        letterSpacing: "0.05em",
        margin: 0,
        textAlign: "center",
        textShadow: "0 0 40px rgba(100,180,200,0.4)",
      }}>
        SPIN THE WHEEL
      </h1>

      <div style={{ position: "relative", width: 360, height: 360 }}>
        <div style={{
          position: "absolute", inset: -8,
          borderRadius: "50%",
          background: "transparent",
          boxShadow: spinning
            ? "0 0 60px 20px rgba(100,180,200,0.4)"
            : "0 0 30px 8px rgba(100,180,200,0.15)",
          transition: "box-shadow 0.3s",
          pointerEvents: "none",
        }} />

        <div style={{
          position: "absolute",
          top: -16,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 10,
          filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.7))",
        }}>
          <svg width="32" height="36" viewBox="0 0 32 36">
            <polygon points="16,36 2,2 30,2" fill="#f87171" stroke="#0a0010" strokeWidth="2" />
          </svg>
        </div>

        <svg
          width={360}
          height={360}
          style={{
            transform: `rotate(${displayRotation}deg)`,
            transition: spinning ? "none" : "transform 0.1s",
            borderRadius: "50%",
            overflow: "visible",
            filter: "drop-shadow(0 4px 32px rgba(0,0,0,0.6))",
          }}
        >
          {slices.length === 0 ? (
            <circle cx={cx} cy={cy} r={r} fill="#444" />
          ) : slices.length === 1 ? (
            <circle cx={cx} cy={cy} r={r} fill={slices[0].color} />
          ) : (
            slices.map((s, i) => (
              <g key={i}>
                <path
                  d={slicePath(cx, cy, r, s.startAngle, s.angle)}
                  fill={s.color}
                  stroke="#0a0010"
                  strokeWidth="2"
                />
                <text
                  x={cx + (r * 0.62) * Math.cos(((s.startAngle + s.angle / 2 - 90) * Math.PI) / 180)}
                  y={cy + (r * 0.62) * Math.sin(((s.startAngle + s.angle / 2 - 90) * Math.PI) / 180)}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={textColor(s.color)}
                  fontSize={s.angle > 50 ? 15 : 12}
                  fontFamily="'DM Sans', sans-serif"
                  fontWeight="700"
                  style={{ userSelect: "none" }}
                  transform={`rotate(${s.startAngle + s.angle / 2}, ${cx + (r * 0.62) * Math.cos(((s.startAngle + s.angle / 2 - 90) * Math.PI) / 180)}, ${cy + (r * 0.62) * Math.sin(((s.startAngle + s.angle / 2 - 90) * Math.PI) / 180)})`}
                >
                  {s.word.length > 10 ? s.word.slice(0, 9) + "…" : s.word}
                </text>
              </g>
            ))
          )}
          <circle cx={cx} cy={cy} r={22} fill="#0a0010" stroke="#fff" strokeWidth="3" />
          <circle cx={cx} cy={cy} r={10} fill="#f87171" />
        </svg>
      </div>

      <button
        onClick={spin}
        disabled={spinning || words.length < 2}
        style={{
          background: spinning || words.length < 2 ? "#444" : "linear-gradient(135deg, #60a5fa, #34d399)",
          color: "#fff",
          border: "none",
          borderRadius: "999px",
          padding: "1rem 3rem",
          fontSize: "1.3rem",
          fontFamily: "'Abril Fatface', serif",
          letterSpacing: "0.08em",
          cursor: spinning || words.length < 2 ? "not-allowed" : "pointer",
          boxShadow: spinning || words.length < 2 ? "none" : "0 4px 24px rgba(100,180,200,0.4)",
          transition: "all 0.2s",
          transform: spinning ? "scale(0.97)" : "scale(1)",
        }}
      >
        {spinning ? "SPINNING…" : "SPIN!"}
      </button>

      {result && !spinning && (
        <div style={{
          background: "rgba(100,180,200,0.1)",
          border: "2px solid #60a5fa",
          borderRadius: "16px",
          padding: "1rem 2.5rem",
          textAlign: "center",
          animation: "fadeIn 0.5s ease",
        }}>
          <div style={{ color: "#aaa", fontFamily: "'DM Sans', sans-serif", fontSize: "0.9rem", marginBottom: 4 }}>The wheel chose…</div>
          <div style={{ color: "#c084fc", fontSize: "2rem", letterSpacing: "0.05em" }}>{result}</div>
        </div>
      )}

      <div style={{
        background: "rgba(255,255,255,0.04)",
        borderRadius: "20px",
        padding: "1.5rem",
        width: "100%",
        maxWidth: 400,
        display: "flex",
        flexDirection: "column",
        gap: "1rem",
        border: "1px solid rgba(100,180,200,0.15)",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontFamily: "'DM Sans', sans-serif", color: "#aaa", fontSize: "0.85rem" }}>
            {words.length}/50 entries
          </div>
          <button
            onClick={() => { setWords([]); setResult(null); }}
            disabled={words.length === 0}
            style={{
              background: "none",
              border: "1px solid rgba(255,255,255,0.2)",
              borderRadius: "8px",
              padding: "0.25rem 0.75rem",
              color: words.length === 0 ? "#555" : "#f87171",
              fontFamily: "'DM Sans', sans-serif",
              fontSize: "0.8rem",
              fontWeight: 600,
              cursor: words.length === 0 ? "not-allowed" : "pointer",
            }}
          >
            Clear all
          </button>
        </div>

        <div style={{ display: "flex", gap: "0.5rem", alignItems: "flex-end" }}>
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder={"Add entries…\nPaste multiple lines at once"}
            disabled={words.length >= 50}
            rows={3}
            style={{
              flex: 1,
              background: "rgba(255,255,255,0.07)",
              border: "1px solid rgba(255,255,255,0.15)",
              borderRadius: "10px",
              padding: "0.6rem 1rem",
              color: "#fffffe",
              fontFamily: "'DM Sans', sans-serif",
              fontSize: "0.95rem",
              outline: "none",
              resize: "vertical",
              lineHeight: 1.5,
            }}
          />
          <button
            onClick={addWords}
            disabled={!input.trim() || words.length >= 50}
            style={{
              background: "linear-gradient(135deg, #60a5fa, #34d399)",
              color: "#fff",
              border: "none",
              borderRadius: "10px",
              padding: "0.6rem 1.2rem",
              fontFamily: "'DM Sans', sans-serif",
              fontWeight: 700,
              fontSize: "1rem",
              cursor: !input.trim() || words.length >= 50 ? "not-allowed" : "pointer",
              opacity: !input.trim() || words.length >= 50 ? 0.4 : 1,
              whiteSpace: "nowrap",
            }}
          >
            Add
          </button>
        </div>

        <div style={{ fontSize: "0.75rem", color: "#999", fontFamily: "'DM Sans', sans-serif" }}>
          Press Enter to add · Shift+Enter for new line · Paste multiple lines
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
          {words.map((w, i) => (
            <div key={w} style={{
              background: COLORS[i % COLORS.length] + "33",
              border: `1px solid ${COLORS[i % COLORS.length]}66`,
              borderRadius: "999px",
              padding: "0.3rem 0.9rem",
              display: "flex",
              alignItems: "center",
              gap: "0.4rem",
              color: COLORS[i % COLORS.length],
              fontFamily: "'DM Sans', sans-serif",
              fontSize: "0.9rem",
              fontWeight: 600,
            }}>
              {w}
              <button
                onClick={() => removeWord(w)}
                style={{
                  background: "none",
                  border: "none",
                  color: COLORS[i % COLORS.length],
                  cursor: "pointer",
                  padding: 0,
                  lineHeight: 1,
                  fontSize: "1rem",
                  opacity: 0.7,
                }}
              >×</button>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
        textarea::placeholder { color: rgba(255,255,255,0.35); }
        textarea:focus { border-color: rgba(255,255,255,0.4) !important; }
      `}</style>
    </div>
  );
}
