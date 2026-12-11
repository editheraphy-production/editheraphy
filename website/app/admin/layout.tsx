import Link from "next/link";
import { cookies } from "next/headers";
import { EDITOR_SESSION_COOKIE, hasEditorSession } from "@/lib/adminAuth";
import { worksetsEnabled } from "@/lib/worksets/server";
import { LayoutDashboard, LogOut } from "lucide-react";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const editor = hasEditorSession((await cookies()).get(EDITOR_SESSION_COOKIE)?.value);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-navy text-white px-6 h-14 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <LayoutDashboard className="w-5 h-5 text-teal" />
          <Link href={editor ? "/admin/applications" : "/admin"} className="font-bold text-sm">
            {editor ? "Editor Team Admin" : "Editheraphy Admin"}
          </Link>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <Link href="/admin/applications" className="text-gray-400 hover:text-white">
            Applications
          </Link>
          {!editor && (
            <>
              <Link href="/admin/photographers" className="text-gray-400 hover:text-white">Photographers</Link>
              <Link href="/admin" className="text-gray-400 hover:text-white">
                Orders
              </Link>
              {worksetsEnabled() && <Link href="/admin/worksets" className="text-gray-400 hover:text-white">Worksets</Link>}
              <Link href="/admin/samples" className="text-gray-400 hover:text-white">
                Samples
              </Link>
              <Link
                href="/admin/partners"
                className="text-gray-400 hover:text-white"
              >
                Partner logins
              </Link>
            </>
          )}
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
