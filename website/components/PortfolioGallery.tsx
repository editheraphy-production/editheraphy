import { ScrollReveal } from "./ScrollReveal";

const fallbacks = [
  "linear-gradient(135deg,#dbeafe 0%,#bfdbfe 100%)",
  "linear-gradient(135deg,#d1fae5 0%,#a7f3d0 100%)",
  "linear-gradient(135deg,#fef3c7 0%,#fde68a 100%)",
  "linear-gradient(135deg,#e0e7ff 0%,#c7d2fe 100%)",
  "linear-gradient(135deg,#ffe4e6 0%,#fecdd3 100%)",
  "linear-gradient(135deg,#f0fdf4 0%,#bbf7d0 100%)",
  "linear-gradient(135deg,#eff6ff 0%,#dbeafe 100%)",
  "linear-gradient(135deg,#fafafa 0%,#e2e8f0 100%)",
  "linear-gradient(135deg,#fdf4ff 0%,#f3e8ff 100%)",
  "linear-gradient(135deg,#fff7ed 0%,#fed7aa 100%)",
  "linear-gradient(135deg,#f0fdfa 0%,#ccfbf1 100%)",
  "linear-gradient(135deg,#f8fafc 0%,#e2e8f0 100%)",
];

const items = Array.from({ length: 12 }, (_, i) => ({
  src: `/images/portfolio/portfolio-${String(i + 1).padStart(2, "0")}.jpg`,
  alt: `Portfolio ${i + 1}`,
  fallback: fallbacks[i],
}));

export function PortfolioGallery() {
  return (
    <section
      id="gallery"
      style={{ padding: "100px 24px", background: "var(--ep-white)" }}
    >
      <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
        <ScrollReveal>
          <div style={{ textAlign: "center", marginBottom: "64px" }}>
            <p
              className="ep-label"
              style={{ justifyContent: "center", marginBottom: "16px" }}
            >
              Portfolio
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
              Shots that sell properties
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
              A selection of recent work — every image MLS-ready.
            </p>
          </div>
        </ScrollReveal>

        <div className="pg-grid" style={{ display: "grid", gap: "8px" }}>
          {items.map((item, i) => (
            <ScrollReveal
              key={i}
              delay={Math.min(5, (i % 4) + 1) as 1 | 2 | 3 | 4 | 5}
            >
              <div
                className="pg-item"
                style={{
                  aspectRatio: "4/3",
                  overflow: "hidden",
                  borderRadius: "10px",
                  background: item.fallback,
                  position: "relative",
                  border: "1px solid var(--ep-border)",
                }}
              >
                <img
                  src={item.src}
                  alt={item.alt}
                  draggable={false}
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    transition: "transform 0.5s ease",
                  }}
                  className="pg-img"
                />
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>

      <style>{`
        .pg-grid { grid-template-columns: repeat(4, 1fr); }
        .pg-item:hover .pg-img { transform: scale(1.04); }
        @media (max-width: 960px) { .pg-grid { grid-template-columns: repeat(3, 1fr) !important; } }
        @media (max-width: 600px) { .pg-grid { grid-template-columns: repeat(2, 1fr) !important; } }
      `}</style>
    </section>
  );
}
