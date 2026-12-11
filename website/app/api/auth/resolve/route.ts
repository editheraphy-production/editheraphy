import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/supabase-server";
import { resolveAccountContext } from "@/lib/account-context";

// Where does the currently signed-in session belong? Used by the password
// path on /signin, which authenticates in the browser and then needs the
// server's answer — role resolution reads tables the browser must not query
// directly. The Google path never calls this: /auth/callback already resolves
// server-side before redirecting.
export async function GET() {
  const user = await getSessionUser();

  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const account = await resolveAccountContext(user);
  return NextResponse.json({
    role: account.role,
    redirectTo: account.redirectTo,
  });
}
