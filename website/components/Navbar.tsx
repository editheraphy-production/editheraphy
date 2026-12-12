"use client";

import { useEffect, useRef, useState } from "react";
import { SampleJourneyLink } from "@/components/samples/SampleJourneyLink";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, Sparkles, X } from "lucide-react";
import { LogoMark } from "@/components/brand/LogoMark";
import { AccountMenu } from "@/components/account/AccountMenu";
import { cn } from "@/lib/utils";

const customerLinks = [
  { label: "Editing Services", href: "/services" },
  { label: "Find Editing Teams", href: "/editors" },
  { label: "Portfolio", href: "/portfolio" },
  { label: "Pricing", href: "/pricing" },
  { label: "Blog", href: "/blog" },
];

const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ep-blue focus-visible:ring-offset-2";

export function Navbar() {
  const pathname = usePathname();
  const menuButton = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const updateScroll = () => setScrolled(window.scrollY > 20);
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, []);

  function closeMenu() {
    setOpen(false);
  }

  function navigationLinks(mobile = false) {
    return (
      <>
        <SampleJourneyLink
          href="/#try-the-editor"
          onClick={closeMenu}
          className={cn(
            "inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-xl border border-ep-blue/20 bg-gradient-to-r from-ep-blue-50 to-ep-mint px-3 font-semibold text-ep-blue transition hover:border-ep-blue/50 hover:shadow-sm",
            mobile ? "justify-between px-4 py-3 text-sm" : "text-sm",
            focusRing,
          )}
        >
          <span className="inline-flex items-center gap-2">
            <Sparkles size={16} aria-hidden="true" /> Try AI Editor
            <span className="rounded-full bg-blue-700 px-2 py-1 text-[9px] font-extrabold leading-none tracking-wider text-white shadow-[0_0_12px_#60a5fa]">BETA</span>
          </span>
          {mobile && <ArrowRight size={16} aria-hidden="true" />}
        </SampleJourneyLink>

        {customerLinks.map(({ href, label }) => {
          const current = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <SampleJourneyLink
              key={href}
              href={href}
              aria-current={current ? "page" : undefined}
              onClick={closeMenu}
              className={cn(
                "inline-flex min-h-10 items-center whitespace-nowrap rounded-lg font-medium transition-colors",
                current ? "bg-ep-blue-50 text-ep-blue" : "text-ep-navy hover:bg-ep-surface hover:text-ep-blue",
                mobile ? "justify-between px-4 py-3 text-sm" : "px-2 text-[13px] xl:px-3 xl:text-sm",
                focusRing,
              )}
            >
              {label}
              {mobile && <ArrowRight size={15} aria-hidden="true" className="text-ep-muted" />}
            </SampleJourneyLink>
          );
        })}
      </>
    );
  }

  function editorApplicationLink(mobile = false) {
    return (
      <Link
        href="/join/editor"
        aria-current={pathname === "/join/editor" ? "page" : undefined}
        onClick={closeMenu}
        className={cn(
          "inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-lg border border-ep-border bg-white px-3 text-sm font-semibold text-ep-navy transition hover:border-ep-blue/40 hover:bg-ep-blue-50 hover:text-ep-blue",
          mobile && "justify-between px-4 py-3",
          focusRing,
        )}
      >
        Apply as an editor
        {mobile && <ArrowRight size={15} aria-hidden="true" />}
      </Link>
    );
  }

  return (
    <header className={cn("fixed inset-x-0 top-0 z-[100] border-b border-ep-border bg-white transition-shadow", scrolled && "shadow-md")}>
      <nav
        aria-label="Main navigation"
        onKeyDown={(event) => {
          if (open && event.key === "Escape") {
            closeMenu();
            menuButton.current?.focus();
          }
        }}
        className="relative mx-auto max-w-7xl px-4 sm:px-6"
      >
        <div className="flex h-16 items-center justify-between gap-2 xl:gap-4">
          <SampleJourneyLink href="/" onClick={closeMenu} aria-label="Editheraphy home"
            className={cn("inline-flex shrink-0 items-center gap-2 rounded-lg text-base font-bold tracking-tight text-ep-navy sm:text-lg", focusRing)}>
            <LogoMark size={28} priority />
            <span>Edit<span className="text-ep-blue">heraphy</span></span>
          </SampleJourneyLink>

          <div className="hidden items-center gap-1 xl:flex xl:gap-2">{navigationLinks()}</div>

          <div className="flex shrink-0 items-center gap-2 xl:gap-3">
            <div className="hidden xl:block">{editorApplicationLink()}</div>
            <AccountMenu onNavigate={closeMenu} />
            <button
              ref={menuButton}
              type="button"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-navigation"
              onClick={() => setOpen(!open)}
              className={cn("inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-ep-navy hover:bg-ep-surface xl:hidden", focusRing)}
            >
              {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
            </button>
          </div>
        </div>

        <div
          id="mobile-navigation"
          hidden={!open}
          className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-y border-ep-border bg-white p-4 shadow-lg sm:px-6 xl:hidden"
        >
          <div className="grid gap-1">{navigationLinks(true)}</div>
          <div className="mt-3 grid border-t border-ep-border pt-3">{editorApplicationLink(true)}</div>
        </div>
      </nav>
    </header>
  );
}
