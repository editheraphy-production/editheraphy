"use client";

import { useState, useRef, useCallback } from "react";
import { ScrollReveal } from "./ScrollReveal";

interface EditPair {
  id: string;
  service: string;
  tag: string;
  deliveredIn: string;
  beforeImage: string;
  afterImage: string;
  beforeFallback: string;
  afterFallback: string;
}

const editPairs: EditPair[] = [
  {
    id: "single-exposure",
    service: "Single Exposure Edit",
    tag: "Color · Exposure · Correction",
    deliveredIn: "11 hrs",
    beforeImage: "/images/before-after/single-exposure-before.jpg",
    afterImage: "/images/before-after/single-exposure-after.jpg",
    beforeFallback: "linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%)",
    afterFallback: "linear-gradient(135deg, #bfdbfe 0%, #93c5fd 100%)",
  },
  {
    id: "sky-replacement",
    service: "Sky Replacement",
    tag: "Exterior · Sky · Drone",
    deliveredIn: "9 hrs",
    beforeImage: "/images/before-after/sky-replacement-before.jpg",
    afterImage: "/images/before-after/sky-replacement-after.jpg",
    beforeFallback: "linear-gradient(180deg, #94a3b8 0%, #e2e8f0 100%)",
    afterFallback:
      "linear-gradient(180deg, #3b82f6 0%, #bfdbfe 70%, #e2e8f0 100%)",
  },
  {
    id: "twilight",
    service: "Twilight Conversion",
    tag: "Exterior · Premium · No reshoot",
    deliveredIn: "14 hrs",
    beforeImage: "/images/before-after/twilight-before.jpg",
    afterImage: "/images/before-after/twilight-after.jpg",
    beforeFallback: "linear-gradient(180deg, #fde68a 0%, #d97706 100%)",
    afterFallback:
      "linear-gradient(180deg, #1e3a5f 0%, #4f46e5 60%, #312e81 100%)",
  },
  {
    id: "object-removal",
    service: "Object Removal",
    tag: "Declutter · Clean · MLS-ready",
    deliveredIn: "8 hrs",
    beforeImage: "/images/before-after/object-removal-before.jpg",
    afterImage: "/images/before-after/object-removal-after.jpg",
    beforeFallback: "linear-gradient(135deg, #e2e8f0 0%, #f1f5f9 100%)",
    afterFallback: "linear-gradient(135deg, #d1fae5 0%, #6ee7b7 100%)",
  },
  {
    id: "multiple-exposure",
    service: "Multiple Exposure (HDR)",
    tag: "HDR Blend · Interior · Natural",
    deliveredIn: "12 hrs",
    beforeImage: "/images/before-after/multiple-exposure-before.jpg",
    afterImage: "/images/before-after/multiple-exposure-after.jpg",
    beforeFallback: "linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)",
    afterFallback: "linear-gradient(135deg, #a7f3d0 0%, #34d399 100%)",
  },
  {
    id: "virtual-staging",
    service: "Virtual Staging",
    tag: "Empty room · Furnished · Lifestyle",
    deliveredIn: "18 hrs",
    beforeImage: "/images/before-after/virtual-staging-before.jpg",
    afterImage: "/images/before-after/virtual-staging-after.jpg",
    beforeFallback: "linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)",
    afterFallback: "linear-gradient(135deg, #fef9c3 0%, #fde68a 100%)",
  },
];

function SliderCard({ pair }: { pair: EditPair }) {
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

  return (
    <div>
      <div
        ref={containerRef}
        onMouseDown={onMouseDown}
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
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: beforeLoaded ? "transparent" : pair.beforeFallback,
          }}
        >
          <img
            src={pair.beforeImage}
            alt={`Before — ${pair.service}`}
            onLoad={() => setBeforeLoaded(true)}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              opacity: beforeLoaded ? 1 : 0,
              transition: "opacity 0.3s ease",
            }}
            draggable={false}
          />
        </div>
        <div
          style={{
            position: "absolute",
            inset: 0,
            clipPath: `inset(0 ${100 - position}% 0 0)`,
            background: afterLoaded ? "transparent" : pair.afterFallback,
          }}
        >
          <img
            src={pair.afterImage}
            alt={`After — ${pair.service}`}
            onLoad={() => setAfterLoaded(true)}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              opacity: afterLoaded ? 1 : 0,
              transition: "opacity 0.3s ease",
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

      <div
        style={{
          marginTop: "12px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "12px",
        }}
      >
        <div>
          <p
            style={{
              fontFamily: "var(--font-body), DM Sans, sans-serif",
              fontSize: "15px",
              fontWeight: 700,
              color: "var(--ep-navy)",
              margin: 0,
              lineHeight: 1.2,
            }}
          >
            {pair.service}
          </p>
          <p
            style={{
              fontFamily: "var(--font-body), DM Sans, sans-serif",
              fontSize: "12px",
              color: "var(--ep-muted)",
              margin: "4px 0 0",
            }}
          >
            {pair.tag}
          </p>
        </div>
        <span
          style={{
            fontFamily: "var(--font-body), DM Sans, sans-serif",
            fontSize: "12px",
            fontWeight: 600,
            color: "var(--ep-blue)",
            background: "var(--ep-blue-50)",
            border: "1px solid var(--ep-blue-100)",
            padding: "4px 10px",
            borderRadius: "20px",
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          ⏱ {pair.deliveredIn}
        </span>
      </div>
    </div>
  );
}

export function BeforeAfterSection() {
  return (
    <section
      id="portfolio"
      style={{ padding: "100px 24px", background: "var(--ep-surface)" }}
    >
      <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
        <ScrollReveal>
          <div style={{ textAlign: "center", marginBottom: "64px" }}>
            <p
              className="ep-label"
              style={{ justifyContent: "center", marginBottom: "16px" }}
            >
              Before & After
            </p>
            <h2
              style={{
                fontFamily: "var(--font-body), DM Sans, sans-serif",
                fontSize: "var(--type-h2)",
                fontWeight: 800,
                color: "var(--ep-navy)",
                letterSpacing: "-0.03em",
                lineHeight: 1.15,
                marginBottom: "16px",
              }}
            >
              Drag to see the difference
            </h2>
            <p
              style={{
                fontFamily: "var(--font-body), DM Sans, sans-serif",
                fontSize: "16px",
                color: "var(--ep-muted)",
                maxWidth: "400px",
                margin: "0 auto",
              }}
            >
              Real estate images edited to MLS standards — across all six
              services.
            </p>
          </div>
        </ScrollReveal>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "28px",
          }}
          className="portfolio-grid"
        >
          {editPairs.map((pair, i) => (
            <ScrollReveal key={pair.id} delay={((i % 3) + 1) as 1 | 2 | 3}>
              <SliderCard pair={pair} />
            </ScrollReveal>
          ))}
        </div>
      </div>

      <style>{`
        @media (max-width: 960px) { .portfolio-grid { grid-template-columns: repeat(2, 1fr) !important; gap: 20px !important; } }
        @media (max-width: 560px) { .portfolio-grid { grid-template-columns: 1fr !important; max-width: 480px; margin: 0 auto; } }
      `}</style>
    </section>
  );
}
