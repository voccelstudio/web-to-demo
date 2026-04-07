"use client";
import { useState, useRef } from "react";

const PLATFORMS = [
  { key: "whatsapp", label: "WhatsApp", spec: "MP4 · 16:9 · 1280×720" },
  { key: "instagram", label: "Instagram Reels", spec: "MP4 · 9:16 · 1080×1920" },
  { key: "tiktok", label: "TikTok", spec: "MP4 · 9:16 · 1080×1920" },
];

const STAGES = [
  "Iniciando workflow...",
  "Cargando página con Playwright...",
  "Capturando frames...",
  "Simulando interacción...",
  "Encodando con FFmpeg...",
  "Subiendo a GitHub Releases...",
];

export default function Page() {
  const [url, setUrl] = useState("");
  const [duration, setDuration] = useState("30");
  const [state, setState] = useState("idle"); // idle | loading | done | error
  const [progress, setProgress] = useState(0);
  const [stageIdx, setStageIdx] = useState(0);
  const [downloads, setDownloads] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const pollRef = useRef(null);

  const generate = async () => {
    if (!url) return;
    setState("loading");
    setProgress(0);
    setStageIdx(0);
    setDownloads(null);
    setErrorMsg("");

    try {
      const res = await fetch("/api/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, duration: parseInt(duration) }),
      });
      const { jobId, error } = await res.json();
      if (error) throw new Error(error);

      // Poll status every 8s
      let stageI = 0;
      pollRef.current = setInterval(async () => {
        try {
          const sr = await fetch(`/api/status?jobId=${jobId}`);
          const data = await sr.json();

          if (data.progress) setProgress(data.progress);

          const newStage = Math.floor((data.progress / 100) * (STAGES.length - 1));
          if (newStage > stageI) {
            stageI = newStage;
            setStageIdx(stageI);
          }

          if (data.status === "done") {
            clearInterval(pollRef.current);
            setDownloads(data.downloads);
            setProgress(100);
            setState("done");
          } else if (data.status === "error") {
            clearInterval(pollRef.current);
            setErrorMsg(data.error || "Error generando video");
            setState("error");
          }
        } catch (e) {
          console.error(e);
        }
      }, 8000);
    } catch (err) {
      setErrorMsg(err.message);
      setState("error");
    }
  };

  const reset = () => {
    clearInterval(pollRef.current);
    setState("idle");
    setProgress(0);
    setDownloads(null);
    setErrorMsg("");
  };

  return (
    <main style={{
      minHeight: "100vh",
      background: "#0a0a0a",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "2rem",
      fontFamily: "'DM Mono', 'Courier New', monospace",
    }}>
      <div style={{ width: "100%", maxWidth: 560 }}>

        {/* Header */}
        <div style={{ marginBottom: "3rem" }}>
          <div style={{
            fontSize: 11,
            letterSpacing: "0.2em",
            color: "#555",
            textTransform: "uppercase",
            marginBottom: 12,
          }}>
            demo.engine / v1
          </div>
          <h1 style={{
            fontSize: 32,
            fontWeight: 400,
            color: "#f0f0f0",
            lineHeight: 1.1,
            margin: 0,
          }}>
            URL → Video
          </h1>
          <p style={{ color: "#555", fontSize: 13, marginTop: 8 }}>
            WhatsApp · Instagram Reels · TikTok
          </p>
        </div>

        {/* Input */}
        <div style={{ marginBottom: "1.5rem" }}>
          <div style={{
            display: "flex",
            border: "1px solid #222",
            borderRadius: 4,
            overflow: "hidden",
            background: "#111",
          }}>
            <input
              type="url"
              placeholder="https://tuproducto.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && state === "idle" && generate()}
              disabled={state === "loading"}
              style={{
                flex: 1,
                padding: "14px 16px",
                background: "transparent",
                border: "none",
                outline: "none",
                color: "#f0f0f0",
                fontSize: 14,
                fontFamily: "inherit",
              }}
            />
            <select
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              disabled={state === "loading"}
              style={{
                padding: "0 12px",
                background: "#0f0f0f",
                border: "none",
                borderLeft: "1px solid #222",
                color: "#888",
                fontSize: 12,
                fontFamily: "inherit",
                cursor: "pointer",
                outline: "none",
              }}
            >
              <option value="30">30s</option>
              <option value="60">60s</option>
              <option value="90">90s</option>
            </select>
          </div>
        </div>

        {/* Button */}
        {state === "idle" && (
          <button
            onClick={generate}
            disabled={!url}
            style={{
              width: "100%",
              padding: "14px",
              background: url ? "#f0f0f0" : "#1a1a1a",
              color: url ? "#0a0a0a" : "#333",
              border: "none",
              borderRadius: 4,
              fontSize: 13,
              fontFamily: "inherit",
              fontWeight: 500,
              cursor: url ? "pointer" : "not-allowed",
              letterSpacing: "0.05em",
              transition: "all 0.15s",
            }}
          >
            GENERAR VIDEO
          </button>
        )}

        {/* Progress */}
        {state === "loading" && (
          <div style={{ marginTop: "0.5rem" }}>
            <div style={{
              height: 1,
              background: "#1a1a1a",
              borderRadius: 1,
              marginBottom: 16,
              overflow: "hidden",
            }}>
              <div style={{
                height: "100%",
                background: "#f0f0f0",
                width: `${progress}%`,
                transition: "width 1s ease",
              }} />
            </div>
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}>
              <span style={{ fontSize: 12, color: "#555" }}>
                {STAGES[stageIdx]}
              </span>
              <span style={{ fontSize: 12, color: "#444" }}>
                {progress}%
              </span>
            </div>
            <div style={{
              marginTop: 8,
              fontSize: 11,
              color: "#333",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}>
              <Spinner />
              GitHub Actions corriendo · ~3-5 min
            </div>
          </div>
        )}

        {/* Error */}
        {state === "error" && (
          <div style={{ marginTop: "0.5rem" }}>
            <div style={{
              padding: "12px 14px",
              background: "#1a0a0a",
              border: "1px solid #3a1a1a",
              borderRadius: 4,
              fontSize: 12,
              color: "#c06060",
              marginBottom: 12,
            }}>
              {errorMsg}
            </div>
            <button onClick={reset} style={ghostBtn}>
              Reintentar
            </button>
          </div>
        )}

        {/* Done */}
        {state === "done" && downloads && (
          <div style={{ marginTop: "0.5rem" }}>
            <div style={{
              fontSize: 11,
              color: "#4a8a4a",
              letterSpacing: "0.1em",
              marginBottom: 16,
              textTransform: "uppercase",
            }}>
              ✓ Generado exitosamente
            </div>

            {PLATFORMS.map((p) => (
              <a
                key={p.key}
                href={downloads[p.key]}
                download
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "12px 14px",
                  background: "#0f0f0f",
                  border: "1px solid #1e1e1e",
                  borderRadius: 4,
                  marginBottom: 6,
                  textDecoration: "none",
                  transition: "border-color 0.1s",
                  cursor: "pointer",
                }}
                onMouseEnter={(e) => e.currentTarget.style.borderColor = "#333"}
                onMouseLeave={(e) => e.currentTarget.style.borderColor = "#1e1e1e"}
              >
                <div>
                  <div style={{ fontSize: 13, color: "#f0f0f0", marginBottom: 2 }}>
                    {p.label}
                  </div>
                  <div style={{ fontSize: 11, color: "#444" }}>{p.spec}</div>
                </div>
                <span style={{ fontSize: 12, color: "#555" }}>↓ MP4</span>
              </a>
            ))}

            <button onClick={reset} style={{ ...ghostBtn, marginTop: 16, width: "100%" }}>
              Nueva demo
            </button>
          </div>
        )}

        {/* Footer */}
        <div style={{
          marginTop: "3rem",
          paddingTop: "1.5rem",
          borderTop: "1px solid #111",
          display: "flex",
          justifyContent: "space-between",
          fontSize: 11,
          color: "#2a2a2a",
        }}>
          <span>Vercel + GitHub Actions</span>
          <span>H.264 · AAC · faststart</span>
        </div>
      </div>
    </main>
  );
}

function Spinner() {
  return (
    <span style={{
      display: "inline-block",
      width: 10,
      height: 10,
      border: "1px solid #333",
      borderTopColor: "#555",
      borderRadius: "50%",
      animation: "spin 0.8s linear infinite",
    }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </span>
  );
}

const ghostBtn = {
  padding: "10px 16px",
  background: "transparent",
  border: "1px solid #222",
  borderRadius: 4,
  color: "#555",
  fontSize: 12,
  fontFamily: "'DM Mono', monospace",
  cursor: "pointer",
  letterSpacing: "0.05em",
};
