import Link from "next/link";
import { LayoutDashboard, LogOut } from "lucide-react";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-navy text-white px-6 h-14 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <LayoutDashboard className="w-5 h-5 text-teal" />
          <Link href="/admin" className="font-bold text-sm">
            Editheraphy Admin
          </Link>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <Link href="/admin" className="text-gray-400 hover:text-white">
            Orders
          </Link>
          <Link href="/admin/samples" className="text-gray-400 hover:text-white">
            Samples
          </Link>
          <Link
            href="/admin/partners"
            className="text-gray-400 hover:text-white"
          >
            Partner logins
          </Link>
          <Link href="/" className="text-gray-400 hover:text-white">
            ← Site
          </Link>
          <a
            href="/api/admin/logout"
            className="flex items-center gap-1.5 text-gray-400 hover:text-white"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </a>
        </div>
      </header>
      <div className="max-w-6xl mx-auto px-6 py-8">{children}</div>
    </div>
  );
}
