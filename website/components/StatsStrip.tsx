"use client";

import { useEffect, useRef, useState } from "react";

interface Stat {
  label: string;
  numeric: number | null;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  display: string;
}

import { formatCents, SERVICE_PRICES_CENTS } from "@/lib/pricing";

const stats: Stat[] = [
  { label: "Turnaround guaranteed", numeric: 24, suffix: "h", display: "24h" },
  {
    label: "Starting per image",
    numeric: SERVICE_PRICES_CENTS.basic_edit / 100,
    prefix: "$",
    decimals: 2,
    display: formatCents(SERVICE_PRICES_CENTS.basic_edit),
  },
  { label: "Editing services offered", numeric: 6, display: "6" },
  { label: "Timezone advantage", numeric: null, display: "IST→EST" },
];

function useCountUp(target: number, decimals = 0, active: boolean) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!active) return;
    const duration = 1200,
      steps = 50,
      interval = duration / steps;
    let step = 0;
    const timer = setInterval(() => {
      step++;
      const eased = 1 - Math.pow(1 - step / steps, 3);
      setVal(parseFloat((eased * target).toFixed(decimals)));
      if (step >= steps) clearInterval(timer);
    }, interval);
    return () => clearInterval(timer);
  }, [active, target, decimals]);
  return val;
}

function StatItem({ stat, active }: { stat: Stat; active: boolean }) {
  const val = useCountUp(
    stat.numeric ?? 0,
    stat.decimals ?? 0,
    active && stat.numeric !== null,
  );
  const display =
    stat.numeric !== null && active
      ? `${stat.prefix ?? ""}${val.toFixed(stat.decimals ?? 0)}${stat.suffix ?? ""}`
      : stat.display;

  return (
    <div
      style={{ textAlign: "center", padding: "20px 24px" }}
      className="stat-item"
    >
      <div
        style={{
          fontFamily: "var(--font-body), DM Sans, sans-serif",
          fontSize: "clamp(2rem, 3vw, 2.75rem)",
          fontWeight: 800,
          color: "var(--ep-navy)",
          lineHeight: 1,
          marginBottom: "6px",
          fontVariantNumeric: "tabular-nums",
          letterSpacing: "-0.03em",
        }}
      >
        {display}
      </div>
      <div
        style={{
          fontFamily: "var(--font-body), DM Sans, sans-serif",
          fontSize: "13px",
          fontWeight: 400,
          color: "var(--ep-muted)",
        }}
      >
        {stat.label}
      </div>
    </div>
  );
}

export function StatsStrip() {
  const [active, setActive] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setActive(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      style={{
        borderTop: "1px solid var(--ep-border)",
        borderBottom: "1px solid var(--ep-border)",
        background: "var(--ep-surface)",
        padding: "40px 24px",
      }}
    >
      <div
        style={{
          maxWidth: "1200px",
          margin: "0 auto",
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 0,
        }}
        className="stats-grid"
      >
        {stats.map((stat, i) => (
          <div
            key={stat.label}
            style={{
              borderLeft: i > 0 ? "1px solid var(--ep-border)" : "none",
            }}
          >
            <StatItem stat={stat} active={active} />
          </div>
        ))}
      </div>

      <style>{`
        @media (max-width: 640px) {
          .stats-grid { grid-template-columns: repeat(2, 1fr) !important; }
        }
      `}</style>
    </section>
  );
}
