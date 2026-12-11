"use client";

import { useState, useEffect, useRef } from "react";
import { Upload, Moon, Download, ChevronDown } from "lucide-react";
import Link from "next/link";

const steps = [
  {
    number: "01",
    icon: Upload,
    title: "Upload & checkout",
    description:
      "Place an order with your Google Drive link, pick services (HDR, sky, twilight, staging), and pay securely. Pricing is fixed before checkout.",
  },
  {
    number: "02",
    icon: Moon,
    title: "We edit overnight",
    description:
      "Our India-based team processes your images while you sleep. Every batch gets a human quality review before delivery — MLS-ready is the baseline.",
  },
  {
    number: "03",
    icon: Download,
    title: "Download MLS-ready files",
    description:
      "Receive a delivery link by email and track progress on your order page. Evening uploads are often back in 6–7 hours; standard SLA is 24 hours.",
  },
];

export function HowItWorks() {
  const [visible, setVisible] = useState(false);
  const [expandedStep, setExpandedStep] = useState<number | null>(null);
  const stepsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisible(true);
      },
      { threshold: 0.1 },
    );
    if (stepsRef.current) observer.observe(stepsRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="how-it-works"
      style={{ padding: "100px 24px", background: "var(--ep-surface)" }}
    >
      <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: "72px" }}>
          <p
            className="ep-label"
            style={{ justifyContent: "center", marginBottom: "16px" }}
          >
            How It Works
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
            Upload → Edit overnight → Download
          </h2>
          <p
            style={{
              fontFamily: "var(--font-body), DM Sans, sans-serif",
              fontSize: "16px",
              color: "var(--ep-muted)",
              maxWidth: "520px",
              margin: "0 auto",
            }}
          >
            Editheraphy is a managed editing service — not a marketplace. You
            work directly with our team; we handle editing, QA, and delivery.
          </p>
        </div>

        <div ref={stepsRef}>
          <div className="hiw-desktop">
            <div
              style={{
                position: "relative",
                height: "3px",
                background: "var(--ep-border)",
                borderRadius: "3px",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  height: "100%",
                  width: visible ? "100%" : "0%",
                  background:
                    "linear-gradient(to right, var(--ep-blue), var(--ep-teal))",
                  transition: "width 1.6s cubic-bezier(0.25,1,0.5,1) 0.2s",
                  borderRadius: "3px",
                }}
              />
              {steps.map((_, i) => (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    top: "50%",
                    left: `${(i / (steps.length - 1)) * 100}%`,
                    transform: "translate(-50%, -50%)",
                    width: "14px",
                    height: "14px",
                    borderRadius: "50%",
                    background: visible ? "var(--ep-blue)" : "var(--ep-border)",
                    border: "3px solid #fff",
                    boxShadow: visible ? "0 0 0 2px var(--ep-blue)" : "none",
                    transition: `background 0.4s ease ${i * 0.28 + 0.7}s, box-shadow 0.4s ease ${i * 0.28 + 0.7}s`,
                    zIndex: 1,
                  }}
                />
              ))}
            </div>

            <div style={{ display: "flex", gap: 0 }}>
              {steps.map((step, i) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.number}
                    style={{
                      flex: 1,
                      padding: "32px 20px 0",
                      opacity: visible ? 1 : 0,
                      transform: visible ? "translateY(0)" : "translateY(24px)",
                      transition: `opacity 0.5s ease ${i * 0.12 + 0.4}s, transform 0.5s ease ${i * 0.12 + 0.4}s`,
                      borderRight:
                        i < steps.length - 1
                          ? "1px solid var(--ep-border)"
                          : "none",
                    }}
                  >
                    <div
                      style={{
                        fontFamily: "var(--font-body), DM Sans, sans-serif",
                        fontSize: "36px",
                        fontWeight: 800,
                        color: "var(--ep-blue-100)",
                        lineHeight: 1,
                        marginBottom: "12px",
                        letterSpacing: "-0.04em",
                      }}
                    >
                      {step.number}
                    </div>
                    <div
                      style={{
                        width: "40px",
                        height: "40px",
                        borderRadius: "10px",
                        background: "var(--ep-blue-50)",
                        border: "1px solid var(--ep-blue-100)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        marginBottom: "14px",
                      }}
                    >
                      <Icon size={18} style={{ color: "var(--ep-blue)" }} />
                    </div>
                    <h3
                      style={{
                        fontFamily: "var(--font-body), DM Sans, sans-serif",
                        fontSize: "15px",
                        fontWeight: 700,
                        color: "var(--ep-navy)",
                        lineHeight: 1.3,
                        margin: "0 0 10px",
                      }}
                    >
                      {step.title}
                    </h3>
                    <p
                      style={{
                        fontFamily: "var(--font-body), DM Sans, sans-serif",
                        fontSize: "13px",
                        color: "var(--ep-muted)",
                        lineHeight: 1.75,
                        margin: 0,
                      }}
                    >
                      {step.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="hiw-mobile">
            {steps.map((step, i) => {
              const Icon = step.icon;
              const isExpanded = expandedStep === i;
              return (
                <div
                  key={step.number}
                  style={{ borderBottom: "1px solid var(--ep-border)" }}
                >
                  <button
                    onClick={() => setExpandedStep(isExpanded ? null : i)}
                    style={{
                      width: "100%",
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      padding: "18px 0",
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      textAlign: "left",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "var(--font-body), DM Sans, sans-serif",
                        fontSize: "11px",
                        fontWeight: 700,
                        letterSpacing: "0.06em",
                        color: "var(--ep-blue)",
                        flexShrink: 0,
                        minWidth: "24px",
                      }}
                    >
                      {step.number}
                    </span>
                    <div
                      style={{
                        width: "32px",
                        height: "32px",
                        borderRadius: "8px",
                        background: "var(--ep-blue-50)",
                        border: "1px solid var(--ep-blue-100)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={15} style={{ color: "var(--ep-blue)" }} />
                    </div>
                    <span
                      style={{
                        fontFamily: "var(--font-body), DM Sans, sans-serif",
                        fontSize: "15px",
                        fontWeight: 600,
                        color: "var(--ep-navy)",
                        flex: 1,
                        lineHeight: 1.3,
                      }}
                    >
                      {step.title}
                    </span>
                    <ChevronDown
                      size={15}
                      style={{
                        color: "var(--ep-muted)",
                        flexShrink: 0,
                        transform: isExpanded
                          ? "rotate(180deg)"
                          : "rotate(0deg)",
                        transition: "transform 0.25s ease",
                      }}
                    />
                  </button>
                  {isExpanded && (
                    <div style={{ padding: "0 0 18px 68px" }}>
                      <p
                        style={{
                          fontFamily: "var(--font-body), DM Sans, sans-serif",
                          fontSize: "14px",
                          color: "var(--ep-muted)",
                          lineHeight: 1.75,
                          margin: 0,
                        }}
                      >
                        {step.description}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div
          style={{
            marginTop: "48px",
            display: "flex",
            gap: "12px",
            justifyContent: "center",
            flexWrap: "wrap",
          }}
        >
          <Link href="/order" className="btn-primary">
            Start an order
          </Link>
          <Link href="/#try-the-editor" className="btn-outline">
            Try AI editor first
          </Link>
        </div>

        <div
          style={{
            marginTop: "64px",
            padding: "32px 40px",
            background: "var(--ep-blue-50)",
            border: "1px solid var(--ep-blue-100)",
            borderRadius: "16px",
            display: "flex",
            gap: "32px",
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              fontFamily: "var(--font-body), DM Sans, sans-serif",
              fontSize: "clamp(1.75rem, 3vw, 2.25rem)",
              fontWeight: 800,
              color: "var(--ep-blue)",
              lineHeight: 1,
              flexShrink: 0,
              letterSpacing: "-0.03em",
            }}
          >
            IST → EST
          </div>
          <div
            style={{
              width: "1px",
              height: "40px",
              background: "var(--ep-blue-100)",
              flexShrink: 0,
            }}
            className="tz-divider"
          />
          <div>
            <p
              style={{
                fontFamily: "var(--font-body), DM Sans, sans-serif",
                fontSize: "16px",
                fontWeight: 700,
                color: "var(--ep-navy)",
                margin: "0 0 6px",
              }}
            >
              Evening uploads, morning delivery
            </p>
            <p
              style={{
                fontFamily: "var(--font-body), DM Sans, sans-serif",
                fontSize: "14px",
                color: "var(--ep-muted)",
                margin: 0,
                lineHeight: 1.65,
              }}
            >
              Upload before bed US time — our team works through IST morning.
              Most evening orders are back in 6–7 hours; larger shoots follow
              the 24-hour SLA.
            </p>
          </div>
        </div>
      </div>

      <style>{`
        .hiw-desktop { display: block; }
        .hiw-mobile  { display: none; }
        @media (max-width: 768px) {
          .hiw-desktop { display: none !important; }
          .hiw-mobile  { display: block !important; }
          .tz-divider  { display: none !important; }
        }
      `}</style>
    </section>
  );
}
