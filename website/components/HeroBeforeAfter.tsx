"use client";

import { useState, useRef, useCallback } from "react";
import { formatCents, SERVICE_PRICES_CENTS } from "@/lib/pricing";

export function HeroBeforeAfter() {
  const [position, setPosition] = useState(40);
  const [beforeLoaded, setBeforeLoaded] = useState(false);
  const [afterLoaded, setAfterLoaded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const update = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setPosition(
      Math.max(5, Math.min(95, ((clientX - rect.left) / rect.width) * 100)),
    );
  }, []);

  const onMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    dragging.current = true;
    update(e.clientX);
    const move = (ev: MouseEvent) => {
      if (dragging.current) update(ev.clientX);
    };
    const up = () => {
      dragging.current = false;
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
  };

  return (
    <div>
      <div
        ref={containerRef}
        onMouseDown={onMouseDown}
        onTouchStart={(e) => update(e.touches[0].clientX)}
        onTouchMove={(e) => update(e.touches[0].clientX)}
        style={{
          position: "relative",
          aspectRatio: "4/3",
          borderRadius: "16px",
          overflow: "hidden",
          cursor: "col-resize",
          userSelect: "none",
          border: "1px solid var(--ep-border)",
          background: "var(--ep-surface-2)",
          boxShadow:
            "0 20px 60px rgba(0,0,0,0.12), 0 4px 16px rgba(0,0,0,0.08)",
        }}
      >
        {/* Before */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: beforeLoaded
              ? "transparent"
              : "linear-gradient(135deg,#e2e8f0 0%,#cbd5e1 100%)",
          }}
        >
          <img
            src="/images/before-after/single-exposure-before.jpg"
            alt="Before edit"
            onLoad={() => setBeforeLoaded(true)}
            draggable={false}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              opacity: beforeLoaded ? 1 : 0,
              transition: "opacity 0.4s ease",
            }}
          />
        </div>

        {/* After */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            clipPath: `inset(0 ${100 - position}% 0 0)`,
            background: afterLoaded
              ? "transparent"
              : "linear-gradient(135deg,#bfdbfe 0%,#93c5fd 100%)",
          }}
        >
          <img
            src="/images/before-after/single-exposure-after.jpg"
            alt="After edit"
            onLoad={() => setAfterLoaded(true)}
            draggable={false}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              opacity: afterLoaded ? 1 : 0,
              transition: "opacity 0.4s ease",
            }}
          />
        </div>

        {/* Labels */}
        <span
          style={{
            position: "absolute",
            top: 12,
            left: 12,
            zIndex: 3,
            fontFamily: "var(--font-body), DM Sans, sans-serif",
            fontSize: "10px",
            fontWeight: 600,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            color: "#fff",
            background: "var(--ep-blue)",
            backdropFilter: "blur(4px)",
            padding: "4px 10px",
            borderRadius: "6px",
            pointerEvents: "none",
            opacity: position > 20 ? 1 : 0,
            transition: "opacity 0.2s",
          }}
        >
          After
        </span>
        <span
          style={{
            position: "absolute",
            top: 12,
            right: 12,
            zIndex: 3,
            fontFamily: "var(--font-body), DM Sans, sans-serif",
            fontSize: "10px",
            fontWeight: 600,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            color: "#fff",
            background: "rgba(15,23,42,0.6)",
            backdropFilter: "blur(4px)",
            padding: "4px 10px",
            borderRadius: "6px",
            pointerEvents: "none",
          }}
        >
          Before
        </span>

        {/* Divider */}
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: `${position}%`,
            width: "2px",
            background: "#fff",
            transform: "translateX(-50%)",
            pointerEvents: "none",
            zIndex: 3,
            boxShadow: "0 0 8px rgba(0,0,0,0.3)",
          }}
        />

        {/* Handle */}
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: `${position}%`,
            transform: "translate(-50%,-50%)",
            width: "40px",
            height: "40px",
            borderRadius: "50%",
            background: "#fff",
            boxShadow: "0 2px 16px rgba(0,0,0,0.25)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
            zIndex: 4,
            border: "2px solid var(--ep-border)",
          }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path
              d="M5 8H11M5 8L3 6M5 8L3 10M11 8L13 6M11 8L13 10"
              stroke="var(--ep-blue)"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Footer */}
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            zIndex: 2,
            background:
              "linear-gradient(to top, rgba(15,23,42,0.85), transparent)",
            padding: "40px 20px 18px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            pointerEvents: "none",
          }}
        >
          <div>
            <p
              style={{
                fontFamily: "var(--font-body), DM Sans, sans-serif",
                fontSize: "15px",
                fontWeight: 600,
                color: "#fff",
                margin: 0,
              }}
            >
              Living Room — Single Exposure
            </p>
            <p
              style={{
                fontFamily: "var(--font-body), DM Sans, sans-serif",
                fontSize: "12px",
                color: "rgba(255,255,255,0.65)",
                margin: "3px 0 0",
              }}
            >
              Delivered in 11 hours
            </p>
          </div>
          <span
            style={{
              background: "var(--ep-blue)",
              borderRadius: "20px",
              padding: "5px 13px",
              fontFamily: "var(--font-body), DM Sans, sans-serif",
              fontSize: "13px",
              fontWeight: 600,
              color: "#fff",
            }}
          >
            {formatCents(SERVICE_PRICES_CENTS.basic_edit)} / image
          </span>
        </div>
      </div>

      {/* Trust tags */}
      <div
        style={{
          display: "flex",
          gap: "8px",
          marginTop: "14px",
          flexWrap: "wrap",
        }}
      >
        {[
          "MLS-ready",
          "RAW + JPEG",
          "Lightroom compatible",
          "24h turnaround",
        ].map((tag) => (
          <span
            key={tag}
            style={{
              fontFamily: "var(--font-body), DM Sans, sans-serif",
              fontSize: "12px",
              fontWeight: 500,
              color: "var(--ep-muted)",
              background: "var(--ep-surface)",
              border: "1px solid var(--ep-border)",
              padding: "4px 12px",
              borderRadius: "20px",
            }}
          >
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
}
