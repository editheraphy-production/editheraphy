"use client";

import { useCallback, useRef, useState } from "react";

interface DemoResultSliderProps {
  beforeUrl: string;
  afterUrl: string;
}

/**
 * Draggable before/after reveal slider for the public demo result. Mirrors
 * the SliderCard interaction in BeforeAfterSection.tsx (clip-path reveal +
 * pointer/touch drag) rather than inventing a new pattern.
 */
export function DemoResultSlider({
  beforeUrl,
  afterUrl,
}: DemoResultSliderProps) {
  const [position, setPosition] = useState(50);
  const [beforeLoaded, setBeforeLoaded] = useState(false);
  const [afterLoaded, setAfterLoaded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const updatePosition = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setPosition(
      Math.max(2, Math.min(98, ((clientX - rect.left) / rect.width) * 100)),
    );
  }, []);

  const onMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    dragging.current = true;
    updatePosition(e.clientX);
    const onMove = (ev: MouseEvent) => {
      if (dragging.current) updatePosition(ev.clientX);
    };
    const onUp = () => {
      dragging.current = false;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setPosition((p) => Math.max(2, p - 5));
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setPosition((p) => Math.min(98, p + 5));
    }
  };

  const bothLoaded = beforeLoaded && afterLoaded;

  return (
    <div>
      <div
        ref={containerRef}
        role="slider"
        tabIndex={0}
        aria-label="Drag to compare before and after"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(position)}
        onMouseDown={onMouseDown}
        onKeyDown={onKeyDown}
        onTouchMove={(e) => updatePosition(e.touches[0].clientX)}
        onTouchStart={(e) => updatePosition(e.touches[0].clientX)}
        style={{
          position: "relative",
          aspectRatio: "4/3",
          borderRadius: "12px",
          overflow: "hidden",
          cursor: "col-resize",
          userSelect: "none",
          border: "1px solid var(--ep-border)",
          background: "var(--ep-surface)",
          boxShadow: "0 2px 12px rgba(0,0,0,0.08)",
          outlineOffset: "2px",
        }}
      >
        {!bothLoaded && (
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(135deg, var(--ep-surface-2) 0%, var(--ep-border) 100%)",
              animation: "fadeIn 0.2s ease",
            }}
          />
        )}
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: beforeLoaded ? 1 : 0,
            transition: "opacity 0.3s ease",
          }}
        >
          <img
            src={beforeUrl}
            alt="Before AI edit"
            onLoad={() => setBeforeLoaded(true)}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
            draggable={false}
          />
        </div>
        <div
          style={{
            position: "absolute",
            inset: 0,
            clipPath: `inset(0 ${100 - position}% 0 0)`,
            opacity: afterLoaded ? 1 : 0,
            transition: "opacity 0.3s ease",
          }}
        >
          <img
            src={afterUrl}
            alt="After AI edit"
            onLoad={() => setAfterLoaded(true)}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
            draggable={false}
          />
        </div>

        <div
          style={{
            position: "absolute",
            top: "12px",
            left: "12px",
            fontFamily: "var(--font-body), DM Sans, sans-serif",
            fontSize: "10px",
            fontWeight: 600,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            color: "#fff",
            background: "var(--ep-blue)",
            padding: "4px 10px",
            borderRadius: "5px",
            pointerEvents: "none",
            opacity: position > 30 ? 1 : 0,
            transition: "opacity 0.2s ease",
          }}
        >
          After
        </div>
        <div
          style={{
            position: "absolute",
            top: "12px",
            right: "12px",
            fontFamily: "var(--font-body), DM Sans, sans-serif",
            fontSize: "10px",
            fontWeight: 600,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            color: "#fff",
            background: "rgba(15,23,42,0.55)",
            backdropFilter: "blur(6px)",
            padding: "4px 10px",
            borderRadius: "5px",
            pointerEvents: "none",
          }}
        >
          Before
        </div>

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
            boxShadow: "0 0 6px rgba(0,0,0,0.2)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: `${position}%`,
            transform: "translate(-50%,-50%)",
            width: "36px",
            height: "36px",
            borderRadius: "50%",
            background: "#fff",
            boxShadow: "0 2px 12px rgba(0,0,0,0.2)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
            border: "2px solid var(--ep-border)",
          }}
        >
          <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
            <path
              d="M5 7.5H10M5 7.5L3 5.5M5 7.5L3 9.5M10 7.5L12 5.5M10 7.5L12 9.5"
              stroke="var(--ep-blue)"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
