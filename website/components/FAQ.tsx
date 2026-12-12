"use client";

import { SAMPLE_OFFER, SAMPLE_HDR } from "@/lib/sample-offer";
import { useState } from "react";
import { Plus, Minus } from "lucide-react";
import { ScrollReveal } from "./ScrollReveal";
import { VIDEO_WALKTHROUGH_LAUNCH_COPY } from "@/lib/pricing";

const faqs = [
  {
    q: "How many photos can I try for free?",
    a: `${SAMPLE_OFFER} ${SAMPLE_HDR}`,
  },
  {
    q: "How do I send my photos?",
    a: "Share a Google Drive, Dropbox, or WeTransfer link with your raw files. Include a brief style note or a reference photo — we'll match your preferred look. No special software needed.",
  },
  {
    q: "What file formats do you accept and deliver?",
    a: "We accept RAW files (CR2, ARW, NEF, DNG) and JPEGs. Delivery is MLS-compliant JPEG at the resolution you specify. We can also deliver layered PSD or XMP sidecar files on request.",
  },
  {
    q: "What if I'm not happy with the edits?",
    a: "We offer one round of revisions on every order, included in the price. Just mark up the images with your feedback and we'll turn them around within 12 hours. Premium plans include unlimited revisions.",
  },
  {
    q: "Do you handle video editing too?",
    a: VIDEO_WALKTHROUGH_LAUNCH_COPY,
  },
  {
    q: "How is my data kept private?",
    a: "All transfers are encrypted. Your photos are stored only for the duration of the project and deleted within 7 days of final delivery. We never use client images for marketing without explicit written permission.",
  },
  {
    q: "Can I get a dedicated editor?",
    a: "Yes — Premium plan clients are paired with a dedicated editor who learns your style over time, reducing revision rounds to near zero after the first few orders.",
  },
];

function FAQItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ borderBottom: "1px solid var(--ep-border)" }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          width: "100%",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "16px",
          padding: "22px 0",
          background: "none",
          border: "none",
          cursor: "pointer",
          textAlign: "left",
        }}
      >
        <span
          style={{
            fontFamily: "var(--font-body), DM Sans, sans-serif",
            fontSize: "16px",
            fontWeight: 600,
            color: "var(--ep-navy)",
            lineHeight: 1.3,
          }}
        >
          {q}
        </span>
        <span
          style={{
            flexShrink: 0,
            width: "28px",
            height: "28px",
            borderRadius: "50%",
            border: "1.5px solid var(--ep-border)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--ep-blue)",
            transition: "background 0.2s ease, border-color 0.2s ease",
            background: open ? "var(--ep-blue-50)" : "transparent",
            borderColor: open ? "var(--ep-blue)" : undefined,
          }}
        >
          {open ? <Minus size={13} /> : <Plus size={13} />}
        </span>
      </button>
      {open && (
        <div
          style={{
            paddingBottom: "22px",
            fontFamily: "var(--font-body), DM Sans, sans-serif",
            fontSize: "15px",
            color: "var(--ep-muted)",
            lineHeight: 1.75,
            maxWidth: "680px",
          }}
        >
          {a}
        </div>
      )}
    </div>
  );
}

export function FAQ() {
  return (
    <section
      id="faq"
      style={{ padding: "100px 24px", background: "var(--ep-white)" }}
    >
      <div style={{ maxWidth: "800px", margin: "0 auto" }}>
        <ScrollReveal>
          <div style={{ textAlign: "center", marginBottom: "56px" }}>
            <p
              className="ep-label"
              style={{ justifyContent: "center", marginBottom: "16px" }}
            >
              FAQ
            </p>
            <h2
              style={{
                fontFamily: "var(--font-body), DM Sans, sans-serif",
                fontSize: "var(--type-h2)",
                fontWeight: 800,
                color: "var(--ep-navy)",
                letterSpacing: "-0.03em",
                lineHeight: 1.15,
              }}
            >
              Common questions
            </h2>
          </div>
        </ScrollReveal>
        <ScrollReveal>
          <div>
            {faqs.map((item) => (
              <FAQItem key={item.q} q={item.q} a={item.a} />
            ))}
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
