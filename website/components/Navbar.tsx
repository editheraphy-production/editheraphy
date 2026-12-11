"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { LogoMark } from "@/components/brand/LogoMark";
import { AccountMenu } from "@/components/account/AccountMenu";

const navLinks = [
  { label: "Try AI Editor", href: "/#try-the-editor" },
  { label: "Services", href: "/#services" },
  { label: "Editing Teams", href: "/editors" },
  { label: "For Editors", href: "/join/editor" },
  { label: "Pricing", href: "/pricing" },
  { label: "Portfolio", href: "/portfolio" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  return (
    <>
      <style>{`
        .nav-desktop-links { display: flex; align-items: center; gap: clamp(12px, 2vw, 28px); }
        .nav-desktop-cta   { display: inline-flex; }
        .nav-mobile-btn    { display: none; }
        .nav-mobile-menu   { display: none; }
        @media (max-width: 1023px) {
          .nav-desktop-links { display: none !important; }
          .nav-desktop-cta   { display: none !important; }
          .nav-mobile-btn    { display: flex !important; }
          .nav-mobile-menu   { display: flex !important; }
        }
      `}</style>

      <header
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 100,
          background: "#fff",
          borderBottom: "1px solid var(--ep-border)",
          boxShadow: scrolled ? "0 1px 12px rgba(0,0,0,0.08)" : "none",
          transition: "box-shadow 0.2s ease",
        }}
      >
        <nav
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
            padding: "0 24px",
            height: "64px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Link
            href="/"
            style={{
              fontFamily: "var(--font-body), DM Sans, sans-serif",
              fontSize: "18px",
              fontWeight: 700,
              color: "var(--ep-navy)",
              letterSpacing: "-0.02em",
              display: "inline-flex",
              alignItems: "center",
              gap: "10px",
            }}
            aria-label="Editheraphy — Home"
          >
            <LogoMark size={28} priority />
            <span>
              Edit<span style={{ color: "var(--ep-blue)" }}>heraphy</span>
            </span>
          </Link>

          <div className="nav-desktop-links">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                style={{
                  fontFamily: "var(--font-body), DM Sans, sans-serif",
                  fontSize: "14px",
                  fontWeight: 500,
                  color: "var(--ep-muted)",
                  transition: "color 0.2s ease",
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.color = "var(--ep-navy)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.color = "var(--ep-muted)")
                }
              >
                {link.label}
              </Link>
            ))}
            <AccountMenu />
          </div>

          <Link
            href="/order"
            className="btn-primary nav-desktop-cta"
            style={{
              fontSize: "14px",
              padding: "10px 20px",
              minHeight: "40px",
            }}
          >
            Order Now
          </Link>

          <button
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
            className="nav-mobile-btn"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "var(--ep-navy)",
              padding: "4px",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </nav>

        {open && (
          <div
            className="nav-mobile-menu"
            style={{
              background: "#fff",
              borderTop: "1px solid var(--ep-border)",
              padding: "20px 24px 28px",
              flexDirection: "column",
              gap: "20px",
            }}
          >
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                style={{
                  fontFamily: "var(--font-body), DM Sans, sans-serif",
                  fontSize: "16px",
                  fontWeight: 500,
                  color: "var(--ep-navy)",
                }}
              >
                {link.label}
              </Link>
            ))}

            <div
              style={{
                borderTop: "1px solid var(--ep-border)",
                paddingTop: "16px",
              }}
            >
              <AccountMenu variant="mobile" onNavigate={() => setOpen(false)} />
            </div>

            <Link
              href="/order"
              className="btn-primary"
              onClick={() => setOpen(false)}
              style={{ alignSelf: "flex-start", marginTop: "8px" }}
            >
              Order Now
            </Link>
          </div>
        )}
      </header>
    </>
  );
}
