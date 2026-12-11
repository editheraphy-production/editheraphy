"use client";

import { BUSINESS_EMAIL } from "@/lib/business-contact";
import { useState } from "react";
import { ArrowRight, Send } from "lucide-react";
import { ScrollReveal } from "./ScrollReveal";

export function GetStarted() {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    volume: "",
    message: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Server error");
      setSubmitted(true);
    } catch {
      setError(
        `Something went wrong. Please email us at ${BUSINESS_EMAIL}.`,
      );
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: "100%",
    background: "#fff",
    border: "1.5px solid var(--ep-border)",
    borderRadius: "8px",
    padding: "12px 14px",
    color: "var(--ep-navy)",
    fontFamily: "var(--font-body), DM Sans, sans-serif",
    fontSize: "15px",
    outline: "none",
    transition: "border-color 0.2s ease",
  };

  return (
    <section
      id="get-started"
      style={{
        padding: "100px 24px",
        background: "var(--ep-blue)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* subtle bg pattern */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "radial-gradient(circle at 20% 50%, rgba(255,255,255,0.06) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(255,255,255,0.04) 0%, transparent 40%)",
          pointerEvents: "none",
        }}
      />

      <div
        style={{ maxWidth: "680px", margin: "0 auto", position: "relative" }}
      >
        <ScrollReveal>
          <div style={{ textAlign: "center", marginBottom: "48px" }}>
            <p
              style={{
                fontFamily: "var(--font-body), DM Sans, sans-serif",
                fontSize: "12px",
                fontWeight: 600,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "rgba(255,255,255,0.65)",
                marginBottom: "16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
              }}
            >
              <span
                style={{
                  display: "inline-block",
                  width: "20px",
                  height: "2px",
                  background: "rgba(255,255,255,0.4)",
                  borderRadius: "2px",
                }}
              />
              Get Started
            </p>
            <h2
              style={{
                fontFamily: "var(--font-body), DM Sans, sans-serif",
                fontSize: "var(--type-h2)",
                fontWeight: 800,
                color: "#fff",
                letterSpacing: "-0.03em",
                lineHeight: 1.1,
                marginBottom: "16px",
              }}
            >
              Start with 10 free images.
              <br />
              No commitment.
            </h2>
            <p
              style={{
                fontFamily: "var(--font-body), DM Sans, sans-serif",
                fontSize: "16px",
                color: "rgba(255,255,255,0.75)",
                maxWidth: "420px",
                margin: "0 auto",
              }}
            >
              Send us your first batch. We&apos;ll edit 10 images at no charge
              so you can judge the quality before paying a cent.
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={1}>
          {submitted ? (
            <div
              style={{
                textAlign: "center",
                padding: "56px 32px",
                background: "#fff",
                borderRadius: "16px",
              }}
            >
              <div
                style={{
                  width: "56px",
                  height: "56px",
                  borderRadius: "50%",
                  background: "var(--ep-blue-50)",
                  border: "1px solid var(--ep-blue-100)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 20px",
                }}
              >
                <Send size={22} style={{ color: "var(--ep-blue)" }} />
              </div>
              <h3
                style={{
                  fontFamily: "var(--font-body), DM Sans, sans-serif",
                  fontSize: "24px",
                  fontWeight: 800,
                  color: "var(--ep-navy)",
                  marginBottom: "12px",
                  letterSpacing: "-0.02em",
                }}
              >
                You&apos;re on the list.
              </h3>
              <p
                style={{
                  fontFamily: "var(--font-body), DM Sans, sans-serif",
                  fontSize: "15px",
                  color: "var(--ep-muted)",
                  maxWidth: "360px",
                  margin: "0 auto",
                  lineHeight: 1.7,
                }}
              >
                We&apos;ll reach out within a few hours to get your first batch
                set up. Check your inbox — and your spam folder just in case.
              </p>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              style={{
                background: "#fff",
                borderRadius: "16px",
                padding: "40px 36px",
                display: "flex",
                flexDirection: "column",
                gap: "18px",
                boxShadow: "0 20px 60px rgba(0,0,0,0.15)",
              }}
              className="contact-form"
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "16px",
                }}
                className="form-row"
              >
                <div>
                  <label
                    htmlFor="name"
                    style={{
                      fontFamily: "var(--font-body), DM Sans, sans-serif",
                      fontSize: "12px",
                      fontWeight: 600,
                      letterSpacing: "0.06em",
                      textTransform: "uppercase",
                      color: "var(--ep-muted)",
                      display: "block",
                      marginBottom: "8px",
                    }}
                  >
                    Your Name
                  </label>
                  <input
                    id="name"
                    type="text"
                    required
                    placeholder="Marcus L."
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    style={inputStyle}
                    onFocus={(e) =>
                      (e.target.style.borderColor = "var(--ep-blue)")
                    }
                    onBlur={(e) =>
                      (e.target.style.borderColor = "var(--ep-border)")
                    }
                  />
                </div>
                <div>
                  <label
                    htmlFor="email"
                    style={{
                      fontFamily: "var(--font-body), DM Sans, sans-serif",
                      fontSize: "12px",
                      fontWeight: 600,
                      letterSpacing: "0.06em",
                      textTransform: "uppercase",
                      color: "var(--ep-muted)",
                      display: "block",
                      marginBottom: "8px",
                    }}
                  >
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    placeholder="you@studio.com"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    style={inputStyle}
                    onFocus={(e) =>
                      (e.target.style.borderColor = "var(--ep-blue)")
                    }
                    onBlur={(e) =>
                      (e.target.style.borderColor = "var(--ep-border)")
                    }
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="volume"
                  style={{
                    fontFamily: "var(--font-body), DM Sans, sans-serif",
                    fontSize: "12px",
                    fontWeight: 600,
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    color: "var(--ep-muted)",
                    display: "block",
                    marginBottom: "8px",
                  }}
                >
                  Weekly image volume (approx.)
                </label>
                <select
                  id="volume"
                  required
                  value={form.volume}
                  onChange={(e) => setForm({ ...form, volume: e.target.value })}
                  style={{
                    ...inputStyle,
                    cursor: "pointer",
                    color: form.volume ? "var(--ep-navy)" : "var(--ep-muted)",
                  }}
                >
                  <option value="" disabled>
                    Select a range
                  </option>
                  <option value="lt50">Under 50 images / week</option>
                  <option value="50to150">50–150 images / week</option>
                  <option value="150to300">150–300 images / week</option>
                  <option value="gt300">300+ images / week</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="message"
                  style={{
                    fontFamily: "var(--font-body), DM Sans, sans-serif",
                    fontSize: "12px",
                    fontWeight: 600,
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    color: "var(--ep-muted)",
                    display: "block",
                    marginBottom: "8px",
                  }}
                >
                  Anything else? (optional)
                </label>
                <textarea
                  id="message"
                  rows={3}
                  placeholder="Your editing style, specific services you need, turnaround requirements..."
                  value={form.message}
                  onChange={(e) =>
                    setForm({ ...form, message: e.target.value })
                  }
                  style={{
                    ...inputStyle,
                    resize: "vertical",
                    minHeight: "90px",
                  }}
                  onFocus={(e) =>
                    (e.target.style.borderColor = "var(--ep-blue)")
                  }
                  onBlur={(e) =>
                    (e.target.style.borderColor = "var(--ep-border)")
                  }
                />
              </div>

              {error && (
                <p
                  style={{
                    fontFamily: "var(--font-body), DM Sans, sans-serif",
                    fontSize: "13px",
                    color: "#dc2626",
                    margin: 0,
                  }}
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-primary"
                style={{
                  alignSelf: "flex-start",
                  opacity: loading ? 0.7 : 1,
                  cursor: loading ? "wait" : "pointer",
                }}
              >
                {loading ? "Sending…" : "Request Free Sample Edit"}
                {!loading && <ArrowRight size={16} />}
              </button>
            </form>
          )}
        </ScrollReveal>
      </div>

      <style>{`
        @media (max-width: 600px) {
          .contact-form { padding: 28px 20px !important; }
          .form-row { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </section>
  );
}
