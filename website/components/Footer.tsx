"use client";

import Link from "next/link";
import { LogoMark } from "@/components/brand/LogoMark";

const serviceLinks = [
  { label: "Try AI Editor", href: "/#try-the-editor" },
  { label: "Order Now", href: "/order" },
  { label: "Pricing", href: "/pricing" },
  { label: "Services", href: "/services" },
  { label: "Portfolio", href: "/portfolio" },
  { label: "Property Listings", href: "/listings" },
];

const companyLinks = [
  { label: "About", href: "/about" },
  { label: "Editing Teams", href: "/editors" },
  { label: "Join as an Editor Team", href: "/editors#join" },
  { label: "Contact", href: "/contact" },
  { label: "Free Sample", href: "/samples/request" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms of Service", href: "/terms" },
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer style={{ background: "var(--ep-navy)", padding: "72px 24px 40px" }}>
      <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "2fr 1fr 1fr",
            gap: "64px",
            marginBottom: "56px",
          }}
          className="footer-grid"
        >
          <div>
            <Link
              href="/"
              style={{
                fontFamily: "var(--font-body), DM Sans, sans-serif",
                fontSize: "20px",
                fontWeight: 800,
                color: "#fff",
                letterSpacing: "-0.02em",
                display: "inline-flex",
                alignItems: "center",
                gap: "11px",
              }}
            >
              <LogoMark size={30} />
              <span>
                Edit<span style={{ color: "var(--ep-blue)" }}>heraphy</span>
              </span>
            </Link>
            <p
              style={{
                fontFamily: "var(--font-body), DM Sans, sans-serif",
                fontSize: "14px",
                color: "rgba(255,255,255,0.45)",
                lineHeight: 1.75,
                marginTop: "18px",
                maxWidth: "300px",
              }}
            >
              Professional real estate photo editing for US photographers.
              24-hour turnaround. MLS-ready. Based in India, serving North
              America.
            </p>
            <a
              href="mailto:thebraincordservices@gmail.com"
              style={{
                fontFamily: "var(--font-body), DM Sans, sans-serif",
                fontSize: "14px",
                color: "var(--ep-blue)",
                marginTop: "18px",
                display: "block",
                transition: "opacity 0.2s ease",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.7")}
              onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
            >
              thebraincordservices@gmail.com
            </a>
          </div>

          <div>
            <p
              style={{
                fontFamily: "var(--font-body), DM Sans, sans-serif",
                fontSize: "11px",
                fontWeight: 700,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "rgba(255,255,255,0.3)",
                marginBottom: "20px",
              }}
            >
              Services
            </p>
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {serviceLinks.map((item) => (
                <li key={item.label} style={{ marginBottom: "12px" }}>
                  <Link
                    href={item.href}
                    style={{
                      fontFamily: "var(--font-body), DM Sans, sans-serif",
                      fontSize: "14px",
                      color: "rgba(255,255,255,0.5)",
                      transition: "color 0.2s ease",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = "#fff")}
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.color = "rgba(255,255,255,0.5)")
                    }
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p
              style={{
                fontFamily: "var(--font-body), DM Sans, sans-serif",
                fontSize: "11px",
                fontWeight: 700,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "rgba(255,255,255,0.3)",
                marginBottom: "20px",
              }}
            >
              Company
            </p>
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {companyLinks.map((item) => (
                <li key={item.label} style={{ marginBottom: "12px" }}>
                  <Link
                    href={item.href}
                    style={{
                      fontFamily: "var(--font-body), DM Sans, sans-serif",
                      fontSize: "14px",
                      color: "rgba(255,255,255,0.5)",
                      transition: "color 0.2s ease",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = "#fff")}
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.color = "rgba(255,255,255,0.5)")
                    }
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div
          style={{
            borderTop: "1px solid rgba(255,255,255,0.07)",
            paddingTop: "28px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <p
            style={{
              fontFamily: "var(--font-body), DM Sans, sans-serif",
              fontSize: "13px",
              color: "rgba(255,255,255,0.3)",
            }}
          >
            © {year} Editheraphy Productions. Built by{" "}
            <a
              href="https://thebraincord.com"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "rgba(255,255,255,0.4)" }}
            >
              TheBrainCord
            </a>
            .
          </p>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <span
              style={{
                width: "7px",
                height: "7px",
                borderRadius: "50%",
                background: "var(--ep-green)",
                animation: "pulse-green 2s ease infinite",
                display: "inline-block",
              }}
            />
            <span
              style={{
                fontFamily: "var(--font-body), DM Sans, sans-serif",
                fontSize: "12px",
                color: "rgba(255,255,255,0.4)",
              }}
            >
              Accepting new orders
            </span>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .footer-grid { grid-template-columns: 1fr 1fr !important; gap: 40px !important; }
        }
        @media (max-width: 480px) {
          .footer-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </footer>
  );
}
