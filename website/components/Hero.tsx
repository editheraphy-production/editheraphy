import { SampleJourneyLink } from "@/components/samples/SampleJourneyLink";
import Link from "next/link";
import { ArrowRight, Clock, CheckCircle, Star, Sparkles } from "lucide-react";
import { HeroBeforeAfter } from "./HeroBeforeAfter";
import { formatCents, SERVICE_PRICES_CENTS } from "@/lib/pricing";

const trustPoints = [
  "Try AI sky & twilight edits free",
  "Evening orders delivered by morning",
  "MLS-ready JPEG delivery",
];

const startingPrice = formatCents(SERVICE_PRICES_CENTS.basic_edit);

export function Hero() {
  return (
    <section
      style={{
        minHeight: "100vh",
        background: "var(--ep-white)",
        display: "flex",
        alignItems: "center",
        paddingTop: "64px",
      }}
    >
      <div
        style={{
          maxWidth: "1200px",
          margin: "0 auto",
          padding: "80px 24px",
          width: "100%",
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "64px",
          alignItems: "center",
        }}
        className="hero-grid"
      >
        {/* Left: Copy */}
        <div>
          {/* Badge */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              background: "var(--ep-blue-50)",
              border: "1px solid var(--ep-blue-100)",
              borderRadius: "20px",
              padding: "6px 14px",
              marginBottom: "28px",
              animation: "fadeUp 0.5s ease both",
            }}
          >
            <span
              style={{
                width: "7px",
                height: "7px",
                borderRadius: "50%",
                background: "var(--ep-green)",
                animation: "pulse-green 2s ease infinite",
                display: "inline-block",
                flexShrink: 0,
              }}
            />
            <span
              style={{
                fontFamily: "var(--font-body), DM Sans, sans-serif",
                fontSize: "12px",
                fontWeight: 600,
                color: "var(--ep-blue)",
                letterSpacing: "0.04em",
              }}
            >
              Accepting new photographers
            </span>
          </div>

          <h1
            style={{
              fontFamily: "var(--font-body), DM Sans, sans-serif",
              fontSize: "var(--type-hero)",
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacing: "-0.03em",
              color: "var(--ep-navy)",
              marginBottom: "20px",
              animation: "fadeUp 0.55s 0.08s ease both",
            }}
          >
            Real estate photo
            <br />
            editing that{" "}
            <span
              style={{
                color: "var(--ep-blue)",
                position: "relative",
                display: "inline-block",
              }}
            >
              delivers overnight
            </span>
          </h1>

          <p
            style={{
              fontFamily: "var(--font-body), DM Sans, sans-serif",
              fontSize: "17px",
              fontWeight: 400,
              color: "var(--ep-muted)",
              maxWidth: "480px",
              lineHeight: 1.7,
              marginBottom: "36px",
              animation: "fadeUp 0.55s 0.16s ease both",
            }}
          >
            Professional real estate photo editing with AI-assisted quality
            checks. Upload before you sleep — wake up to MLS-ready images.
            Starting at{" "}
            <strong style={{ color: "var(--ep-navy)", fontWeight: 600 }}>
              {startingPrice} per image.
            </strong>
          </p>

          <div
            style={{
              display: "flex",
              gap: "12px",
              flexWrap: "wrap",
              marginBottom: "40px",
              animation: "fadeUp 0.55s 0.24s ease both",
            }}
          >
            <SampleJourneyLink
              href="/#try-the-editor"
              className="btn-primary"
              style={{ gap: "8px" }}
            >
              <Sparkles size={16} />
              Try AI Editor
              <ArrowRight size={16} />
            </SampleJourneyLink>
            <Link href="/order" className="btn-outline">
              Place an order
            </Link>
            <SampleJourneyLink href="/samples/request#request" className="btn-outline">
              Get free sample
            </SampleJourneyLink>
          </div>

          <ul
            style={{
              listStyle: "none",
              padding: 0,
              margin: 0,
              display: "flex",
              flexDirection: "column",
              gap: "10px",
              animation: "fadeUp 0.55s 0.32s ease both",
            }}
          >
            {trustPoints.map((pt) => (
              <li
                key={pt}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  fontFamily: "var(--font-body), DM Sans, sans-serif",
                  fontSize: "14px",
                  color: "var(--ep-muted)",
                  fontWeight: 400,
                }}
              >
                <CheckCircle
                  size={15}
                  style={{ color: "var(--ep-green)", flexShrink: 0 }}
                />
                {pt}
              </li>
            ))}
          </ul>

          {/* Social proof */}
          <div
            style={{
              marginTop: "36px",
              paddingTop: "28px",
              borderTop: "1px solid var(--ep-border)",
              display: "flex",
              alignItems: "center",
              gap: "16px",
              flexWrap: "wrap",
              animation: "fadeUp 0.55s 0.4s ease both",
            }}
          >
            <div style={{ display: "flex", gap: "3px" }}>
              {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} size={15} fill="#F59E0B" stroke="none" />
              ))}
            </div>
            <span
              style={{
                fontFamily: "var(--font-body), DM Sans, sans-serif",
                fontSize: "14px",
                color: "var(--ep-muted)",
              }}
            >
              Trusted by photographers across the US
            </span>
            <span
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                fontFamily: "var(--font-body), DM Sans, sans-serif",
                fontSize: "13px",
                color: "var(--ep-muted)",
                background: "var(--ep-surface)",
                border: "1px solid var(--ep-border)",
                borderRadius: "20px",
                padding: "4px 12px",
              }}
            >
              <Clock size={12} style={{ color: "var(--ep-blue)" }} />
              Avg 11h turnaround
            </span>
          </div>
        </div>

        {/* Right: Before/After Slider */}
        <div style={{ animation: "fadeIn 0.8s 0.3s ease both" }}>
          <HeroBeforeAfter />
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .hero-grid {
            grid-template-columns: 1fr !important;
            gap: 48px !important;
            padding: 48px 20px 64px !important;
          }
        }
      `}</style>
    </section>
  );
}
