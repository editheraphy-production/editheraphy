"use client";

import { useState } from "react";
import { Sparkles, Check, ChevronDown } from "lucide-react";
import { formatCents, SERVICE_PRICES_CENTS, SERVICE_UNITS } from "@/lib/pricing";
import { VideoEditingNotice } from "@/components/VideoEditingNotice";
import { ScrollReveal } from "./ScrollReveal";

const services = [
  {
    id: "single-exposure",
    name: "Single Exposure",
    price: formatCents(SERVICE_PRICES_CENTS.basic_edit),
    description:
      "Full professional edit of a single RAW or JPEG. Color correction, white balance, perspective fix — everything an MLS listing demands.",
    includes: [
      "Color correction & grading",
      "White balance & exposure",
      "Perspective & lens distortion fix",
      "Horizon straightening",
      "MLS-sized JPEG delivery",
    ],
    premium: false,
    beforeFg: "linear-gradient(135deg, #cbd5e1 0%, #94a3b8 100%)",
    afterFg: "linear-gradient(135deg, #bfdbfe 0%, #93c5fd 50%, #ddd6fe 100%)",
  },
  {
    id: "multiple-exposure",
    name: "HDR Blend",
    price: formatCents(SERVICE_PRICES_CENTS.hdr_blend),
    description:
      "Manual HDR blending of 3–5 bracketed shots into one balanced, natural image — no halos, no artificial look.",
    includes: [
      "Manual HDR blend (3–5 brackets)",
      "Natural tone-mapping",
      "Interior & exterior balance",
      "Full color correction",
      "JPEG delivery",
    ],
    premium: false,
    beforeFg: "linear-gradient(135deg, #e2e8f0 0%, #94a3b8 100%)",
    afterFg: "linear-gradient(135deg, #a7f3d0 0%, #6ee7b7 100%)",
  },
  {
    id: "object-removal",
    name: "Object Removal",
    price: "By quote",
    unit: "",
    description:
      "Clean removal of clutter, cords, bins, vehicles — leaving pristine backgrounds that let the property speak.",
    includes: [
      "Small to medium object removal",
      "Clean background fill",
      "Power line & cord removal",
      "Spot & blemish correction",
      "Request a quote based on the objects to remove",
    ],
    premium: false,
    beforeFg: "linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%)",
    afterFg: "linear-gradient(135deg, #fde68a 0%, #fbbf24 50%, #f59e0b 100%)",
  },
  {
    id: "sky-replacement",
    name: "Sky Replacement",
    price: formatCents(SERVICE_PRICES_CENTS.sky_replacement),
    includes: [
      "Natural sky selection & blend",
      "Reflection matching (windows, pools)",
      "Exterior & drone compatible",
      "Lighting consistency",
      "Multiple sky options on request",
    ],
    premium: false,
    beforeFg: "linear-gradient(180deg, #94a3b8 0%, #cbd5e1 60%, #e2e8f0 100%)",
    afterFg:
      "linear-gradient(180deg, #3b82f6 0%, #60a5fa 40%, #93c5fd 70%, #e2e8f0 100%)",
  },
  {
    id: "twilight",
    name: "Twilight Conversion",
    price: formatCents(SERVICE_PRICES_CENTS.twilight_conversion),
    description:
      "Transform a daytime exterior into a stunning blue-hour twilight. No reshoots, no golden-hour scheduling.",
    includes: [
      "Full sky-to-dusk conversion",
      "Interior lights warmly lit",
      "Ambient window glow",
      "Lawn & landscape color shift",
      "Revision included",
    ],
    premium: true,
    beforeFg: "linear-gradient(180deg, #fde68a 0%, #fbbf24 50%, #d97706 100%)",
    afterFg:
      "linear-gradient(180deg, #1e3a5f 0%, #1d4ed8 40%, #4f46e5 70%, #312e81 100%)",
  },
  {
    id: "virtual-staging",
    name: "Virtual Staging",
    price: formatCents(SERVICE_PRICES_CENTS.virtual_staging),
    unit: SERVICE_UNITS.virtual_staging,
    description:
      "Furnish empty rooms with photorealistic virtual furniture. Sell the lifestyle, not the vacancy.",
    includes: [
      "Realistic 3D furniture placement",
      "Style choice (modern, traditional…)",
      "Lighting & shadow matching",
      "Up to 2 revision rounds",
      "High-res JPEG delivery",
    ],
    premium: true,
    beforeFg: "linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)",
    afterFg: "linear-gradient(135deg, #fef9c3 0%, #fde68a 50%, #fbbf24 100%)",
  },
];

interface ThumbnailProps {
  id: string;
  name: string;
  beforeFg: string;
  afterFg: string;
}

function ServiceThumbnail({ id, name, beforeFg, afterFg }: ThumbnailProps) {
  const [hovered, setHovered] = useState(false);
  const [beforeLoaded, setBeforeLoaded] = useState(false);
  const [afterLoaded, setAfterLoaded] = useState(false);
  const pos = hovered ? 26 : 50;
  const ease = "0.65s cubic-bezier(0.25,1,0.5,1)";

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: "relative",
        height: "190px",
        overflow: "hidden",
        borderRadius: "10px",
        marginBottom: "20px",
        cursor: "col-resize",
        userSelect: "none",
        flexShrink: 0,
        border: "1px solid var(--ep-border)",
      }}
    >
      <div style={{ position: "absolute", inset: 0, background: beforeFg }}>
        <img
          src={`/images/before-after/${id}-before.jpg`}
          alt={`${name} before`}
          draggable={false}
          onLoad={() => setBeforeLoaded(true)}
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
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: afterFg,
          clipPath: `inset(0 0 0 ${pos}%)`,
          transition: `clip-path ${ease}`,
        }}
      >
        <img
          src={`/images/before-after/${id}-after.jpg`}
          alt={`${name} after`}
          draggable={false}
          onLoad={() => setAfterLoaded(true)}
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

      {/* Divider */}
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: `${pos}%`,
          width: "2px",
          background: "#fff",
          transform: "translateX(-50%)",
          transition: `left ${ease}`,
          pointerEvents: "none",
          boxShadow: "0 0 6px rgba(0,0,0,0.2)",
        }}
      />
      {/* Handle */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: `${pos}%`,
          transform: "translate(-50%,-50%)",
          width: "28px",
          height: "28px",
          borderRadius: "50%",
          background: "#fff",
          boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transition: `left ${ease}`,
          pointerEvents: "none",
          zIndex: 2,
          border: "2px solid var(--ep-border)",
        }}
      >
        <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
          <path
            d="M3.5 5.5H7.5M3.5 5.5L2 4M3.5 5.5L2 7M7.5 5.5L9 4M7.5 5.5L9 7"
            stroke="var(--ep-blue)"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Labels */}
      <span
        style={{
          position: "absolute",
          top: 8,
          left: 8,
          zIndex: 2,
          fontFamily: "var(--font-body), DM Sans, sans-serif",
          fontSize: "9px",
          fontWeight: 600,
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          color: "#fff",
          background: "rgba(15,23,42,0.55)",
          backdropFilter: "blur(4px)",
          padding: "3px 8px",
          borderRadius: "4px",
          pointerEvents: "none",
        }}
      >
        Before
      </span>
      <span
        style={{
          position: "absolute",
          top: 8,
          right: 8,
          zIndex: 2,
          fontFamily: "var(--font-body), DM Sans, sans-serif",
          fontSize: "9px",
          fontWeight: 600,
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          color: "#fff",
          background: "var(--ep-blue)",
          padding: "3px 8px",
          borderRadius: "4px",
          pointerEvents: "none",
          opacity: hovered ? 1 : 0.7,
          transition: "opacity 0.3s ease",
        }}
      >
        After
      </span>

      {/* Hint */}
      <div
        style={{
          position: "absolute",
          bottom: 8,
          left: "50%",
          transform: "translateX(-50%)",
          fontFamily: "var(--font-body), DM Sans, sans-serif",
          fontSize: "9px",
          letterSpacing: "0.06em",
          color: "rgba(255,255,255,0.85)",
          background: "rgba(15,23,42,0.5)",
          backdropFilter: "blur(4px)",
          padding: "3px 10px",
          borderRadius: "20px",
          whiteSpace: "nowrap",
          pointerEvents: "none",
          opacity: hovered ? 0 : 1,
          transition: "opacity 0.3s ease",
          zIndex: 2,
        }}
      >
        ← drag to reveal →
      </div>
    </div>
  );
}

export function Services() {
  const [expandedService, setExpandedService] = useState<string | null>(null);

  return (
    <section
      id="services"
      style={{ padding: "100px 24px", background: "var(--ep-white)" }}
    >
      <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
        <ScrollReveal>
          <div style={{ textAlign: "center", marginBottom: "64px" }}>
            <p
              className="ep-label"
              style={{ justifyContent: "center", marginBottom: "16px" }}
            >
              Services & Pricing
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
              Pay as you go.
            </h2>
            <p
              style={{
                fontFamily: "var(--font-body), DM Sans, sans-serif",
                fontSize: "16px",
                color: "var(--ep-muted)",
                maxWidth: "440px",
                margin: "0 auto",
              }}
            >
              Six services, transparent pricing. Mix and match every order —
              your first 10 images are free.
            </p>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "20px",
                marginTop: "28px",
                padding: "12px 24px",
                background: "var(--ep-blue-50)",
                border: "1px solid var(--ep-blue-100)",
                borderRadius: "40px",
                flexWrap: "wrap",
                justifyContent: "center",
              }}
            >
              <span
                style={{
                  fontFamily: "var(--font-body), DM Sans, sans-serif",
                  fontSize: "13px",
                  color: "var(--ep-muted)",
                }}
              >
                Standard edits from
              </span>
              <span
                style={{
                  fontFamily: "var(--font-body), DM Sans, sans-serif",
                  fontSize: "20px",
                  fontWeight: 800,
                  color: "var(--ep-blue)",
                  letterSpacing: "-0.02em",
                }}
              >
                {formatCents(SERVICE_PRICES_CENTS.basic_edit)}
              </span>
              <span
                style={{
                  width: "1px",
                  height: "18px",
                  background: "var(--ep-blue-100)",
                }}
              />
              <span
                style={{
                  fontFamily: "var(--font-body), DM Sans, sans-serif",
                  fontSize: "13px",
                  color: "var(--ep-muted)",
                }}
              >
                HDR per image
              </span>
              <span
                style={{
                  fontFamily: "var(--font-body), DM Sans, sans-serif",
                  fontSize: "20px",
                  fontWeight: 800,
                  color: "var(--ep-blue)",
                  letterSpacing: "-0.02em",
                }}
              >
                {formatCents(SERVICE_PRICES_CENTS.hdr_blend)}
              </span>
            </div>
          </div>
        </ScrollReveal>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "20px",
          }}
          className="services-grid"
        >
          {services.map((service, i) => {
            const isExpanded = expandedService === service.id;
            return (
              <ScrollReveal key={service.id} delay={((i % 3) + 1) as 1 | 2 | 3}>
                <div
                  style={{
                    background: "#fff",
                    border: service.premium
                      ? "1.5px solid var(--ep-blue-100)"
                      : "1px solid var(--ep-border)",
                    borderRadius: "14px",
                    padding: "20px 20px 24px",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    position: "relative",
                    overflow: "hidden",
                    boxShadow: service.premium
                      ? "0 4px 20px rgba(37,99,235,0.1)"
                      : "0 1px 6px rgba(0,0,0,0.06)",
                    transition:
                      "border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease",
                  }}
                  className="service-card-ep"
                >
                  {service.premium && (
                    <div
                      style={{
                        position: "absolute",
                        top: 14,
                        right: 14,
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                        background: "var(--ep-blue)",
                        borderRadius: "20px",
                        padding: "3px 10px",
                        fontFamily: "var(--font-body), DM Sans, sans-serif",
                        fontSize: "10px",
                        fontWeight: 700,
                        color: "#fff",
                        letterSpacing: "0.06em",
                        textTransform: "uppercase",
                        zIndex: 1,
                      }}
                    >
                      <Sparkles size={10} /> Premium
                    </div>
                  )}

                  <ServiceThumbnail
                    id={service.id}
                    name={service.name}
                    beforeFg={service.beforeFg}
                    afterFg={service.afterFg}
                  />

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      marginBottom: "10px",
                    }}
                  >
                    <h3
                      style={{
                        fontFamily: "var(--font-body), DM Sans, sans-serif",
                        fontSize: "17px",
                        fontWeight: 700,
                        color: "var(--ep-navy)",
                        lineHeight: 1.2,
                        margin: 0,
                        flex: 1,
                        paddingRight: "12px",
                      }}
                    >
                      {service.name}
                    </h3>
                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                      <span
                        style={{
                          fontFamily: "var(--font-body), DM Sans, sans-serif",
                          fontSize: "24px",
                          fontWeight: 800,
                          color: "var(--ep-blue)",
                          lineHeight: 1,
                          display: "block",
                          letterSpacing: "-0.03em",
                        }}
                      >
                        {service.price}
                      </span>
                      <span
                        style={{
                          fontFamily: "var(--font-body), DM Sans, sans-serif",
                          fontSize: "11px",
                          color: "var(--ep-muted)",
                        }}
                      >
                        {service.unit ?? SERVICE_UNITS.basic_edit}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() =>
                      setExpandedService(isExpanded ? null : service.id)
                    }
                    className="service-expand-btn"
                    style={{
                      background: "none",
                      border: "1px solid var(--ep-border)",
                      borderRadius: "6px",
                      cursor: "pointer",
                      padding: "8px 12px",
                      display: "none",
                      alignItems: "center",
                      justifyContent: "space-between",
                      width: "100%",
                      fontFamily: "var(--font-body), DM Sans, sans-serif",
                      fontSize: "12px",
                      color: "var(--ep-muted)",
                    }}
                  >
                    <span>
                      {isExpanded ? "Show less" : "Details & includes"}
                    </span>
                    <ChevronDown
                      size={14}
                      style={{
                        color: "var(--ep-blue)",
                        transform: isExpanded
                          ? "rotate(180deg)"
                          : "rotate(0deg)",
                        transition: "transform 0.25s ease",
                      }}
                    />
                  </button>

                  <div
                    className={`service-body${isExpanded ? " expanded" : ""}`}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      flex: 1,
                    }}
                  >
                    <p
                      style={{
                        fontFamily: "var(--font-body), DM Sans, sans-serif",
                        fontSize: "13.5px",
                        color: "var(--ep-muted)",
                        lineHeight: 1.7,
                        margin: "10px 0 16px",
                      }}
                    >
                      {service.description}
                    </p>
                    <div
                      style={{
                        height: "1px",
                        background: "var(--ep-border)",
                        marginBottom: "14px",
                      }}
                    />
                    <ul
                      style={{
                        listStyle: "none",
                        padding: 0,
                        margin: 0,
                        flex: 1,
                      }}
                    >
                      {service.includes.map((item) => (
                        <li
                          key={item}
                          style={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: "8px",
                            fontFamily: "var(--font-body), DM Sans, sans-serif",
                            fontSize: "13px",
                            color: "var(--ep-muted)",
                            marginBottom: "8px",
                            lineHeight: 1.45,
                          }}
                        >
                          <Check
                            size={13}
                            style={{
                              color: "var(--ep-green)",
                              flexShrink: 0,
                              marginTop: "2px",
                            }}
                          />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </ScrollReveal>
            );
          })}
        </div>

        <div className="mt-6"><VideoEditingNotice /></div>
        <ScrollReveal>
          <p
            style={{
              textAlign: "center",
              fontFamily: "var(--font-body), DM Sans, sans-serif",
              fontSize: "14px",
              color: "var(--ep-muted)",
              marginTop: "40px",
            }}
          >
            Need object removal or pricing for recurring shoots?{" "}
            <a
              href="#get-started"
              style={{ color: "var(--ep-blue)", textDecoration: "underline" }}
            >
              Contact us for a custom quote.
            </a>
          </p>
        </ScrollReveal>
      </div>

      <style>{`
        .service-card-ep:hover {
          border-color: var(--ep-blue) !important;
          box-shadow: 0 8px 32px rgba(37,99,235,0.15) !important;
          transform: translateY(-2px);
        }
        .service-expand-btn { display: none; }
        .service-body { display: flex; flex-direction: column; flex: 1; }
        @media (max-width: 960px) { .services-grid { grid-template-columns: repeat(2,1fr) !important; } }
        @media (max-width: 560px) {
          .services-grid { grid-template-columns: 1fr !important; }
          .service-expand-btn { display: flex !important; }
          .service-body { display: none !important; }
          .service-body.expanded { display: flex !important; }
        }
      `}</style>
    </section>
  );
}
