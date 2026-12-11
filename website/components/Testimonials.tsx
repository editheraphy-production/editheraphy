import { ScrollReveal } from "./ScrollReveal";

const testimonials = [
  {
    quote:
      "I used to spend my Sundays editing. Now I upload Friday night and wake up Monday to a full delivered folder. The sky replacements alone have saved me hours every week.",
    name: "Marcus L.",
    role: "Real estate photographer",
    location: "Austin, TX",
    images: "~80 images/week",
  },
  {
    quote:
      "Quality is consistently MLS-ready. I've tried three other editing services — Editheraphy is the only one where I don't have to redo corrections before sending to clients.",
    name: "Jennifer H.",
    role: "Architectural photographer",
    location: "Denver, CO",
    images: "~120 images/week",
  },
  {
    quote:
      "The turnaround time is genuinely 24 hours. I tested them on a rush job — delivered 47 images in 11 hours. That kind of reliability lets me take on more listings.",
    name: "David K.",
    role: "Real estate photographer",
    location: "Phoenix, AZ",
    images: "~60 images/week",
  },
];

export function Testimonials() {
  return (
    <section style={{ padding: "100px 24px", background: "var(--ep-navy)" }}>
      <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
        <ScrollReveal>
          <div style={{ textAlign: "center", marginBottom: "64px" }}>
            <p
              className="ep-label"
              style={{
                justifyContent: "center",
                marginBottom: "16px",
                color: "rgba(255,255,255,0.5)",
              }}
            >
              <span
                style={{ display: "flex", alignItems: "center", gap: "8px" }}
              >
                <span
                  style={{
                    display: "block",
                    width: "20px",
                    height: "2px",
                    background: "rgba(255,255,255,0.3)",
                    borderRadius: "2px",
                  }}
                />
                Photographers Love Us
              </span>
            </p>
            <h2
              style={{
                fontFamily: "var(--font-body), DM Sans, sans-serif",
                fontSize: "var(--type-h2)",
                fontWeight: 800,
                color: "#fff",
                letterSpacing: "-0.03em",
                lineHeight: 1.15,
              }}
            >
              From the photographers we serve
            </h2>
          </div>
        </ScrollReveal>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "20px",
            alignItems: "start",
          }}
          className="testimonials-grid"
        >
          {testimonials.map((t, i) => (
            <ScrollReveal key={t.name} delay={(i + 1) as 1 | 2 | 3}>
              <div
                style={{
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: "14px",
                  padding: "32px 28px",
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  gap: "20px",
                }}
              >
                <div style={{ display: "flex", gap: "3px" }}>
                  {Array.from({ length: 5 }).map((_, s) => (
                    <svg
                      key={s}
                      width="14"
                      height="14"
                      viewBox="0 0 14 14"
                      fill="#F59E0B"
                    >
                      <path d="M7 1l1.545 3.13L12 4.635l-2.5 2.437.59 3.438L7 8.885l-3.09 1.625L4.5 7.072 2 4.635l3.455-.505L7 1z" />
                    </svg>
                  ))}
                </div>

                <blockquote
                  style={{
                    fontFamily: "var(--font-body), DM Sans, sans-serif",
                    fontSize: "16px",
                    fontWeight: 400,
                    fontStyle: "italic",
                    color: "rgba(255,255,255,0.85)",
                    lineHeight: 1.7,
                    margin: 0,
                    flex: 1,
                  }}
                >
                  &ldquo;{t.quote}&rdquo;
                </blockquote>

                <div
                  style={{
                    borderTop: "1px solid rgba(255,255,255,0.08)",
                    paddingTop: "18px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-end",
                  }}
                >
                  <div>
                    <p
                      style={{
                        fontFamily: "var(--font-body), DM Sans, sans-serif",
                        fontSize: "14px",
                        fontWeight: 600,
                        color: "#fff",
                        margin: 0,
                      }}
                    >
                      {t.name}
                    </p>
                    <p
                      style={{
                        fontFamily: "var(--font-body), DM Sans, sans-serif",
                        fontSize: "12px",
                        color: "rgba(255,255,255,0.45)",
                        margin: "3px 0 0",
                      }}
                    >
                      {t.role} · {t.location}
                    </p>
                  </div>
                  <span
                    style={{
                      fontFamily: "var(--font-body), DM Sans, sans-serif",
                      fontSize: "11px",
                      fontWeight: 500,
                      color: "rgba(255,255,255,0.5)",
                      background: "rgba(255,255,255,0.06)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      padding: "4px 10px",
                      borderRadius: "20px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {t.images}
                  </span>
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) { .testimonials-grid { grid-template-columns: 1fr !important; max-width: 500px; margin: 0 auto; } }
      `}</style>
    </section>
  );
}
