"use client";

import Link from "next/link";
import { Camera } from "lucide-react";
import { usePathname } from "next/navigation";

export function StickyOrderBar() {
  const pathname = usePathname();
  if (pathname.startsWith("/order") || pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-ep-border bg-white/95 p-3 backdrop-blur md:hidden">
      <Link
        href="/order"
        className="btn-primary flex w-full cursor-pointer items-center justify-center gap-2"
      >
        <Camera size={18} aria-hidden="true" />
        Place an Order
      </Link>
    </div>
  );
}
