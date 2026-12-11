import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { getAdminActor } from "@/lib/admin-session";
import { sendEmail } from "@/lib/resend";
import { SITE_URL } from "@/lib/site-url";
import { createServiceClient } from "@/lib/supabase-server";

export const metadata = { title: "Staff access" };

const roles = { admin: "Main admin", reviewer: "Editor reviewer" } as const;
const messages = {
  invited: "Staff invitation sent.",
  updated: "Staff access updated.",
  invalid: "Check the staff details and try again.",
  existing: "That Auth account already exists. Use its verified user ID to grant access.",
  unverified: "Enter the Auth user ID of an account with a verified email.",
  sender: "Set the Resend sender and API key before sending invitations.",
  failed: "Could not update staff access.",
  delivery: "Staff access was saved. Use Send setup code to retry delivery.",
  resend: "Could not send a setup code. Check the email settings and try again.",
};

function result(status: keyof typeof messages): never {
  redirect(`/admin/staff?result=${status}`);
}

async function updateStaff(form: FormData) {
  "use server";
  const actor = await getAdminActor();
  if (actor?.role !== "admin") notFound();
  const parsed = z.discriminatedUnion("action", [
    z.object({ action: z.literal("invite"), email: z.email().toLowerCase(), role: z.enum(["reviewer", "admin"]) }),
    z.object({ action: z.literal("grant"), userId: z.uuid(), role: z.enum(["reviewer", "admin"]) }),
    z.object({ action: z.enum(["revoke", "resend"]), userId: z.uuid() }),
  ]).safeParse(Object.fromEntries(form));
  if (!parsed.success) result("invalid");
  const details = parsed.data;
  const db = createServiceClient();

  if (details.action !== "invite" && details.userId === actor.userId) result("invalid");
  if (details.action === "revoke") {
    const { error } = await db.rpc("edi_staff_access", { p_user: details.userId, p_role: null, p_actor: actor.userId });
    result(error ? "failed" : "updated");
  }
  if (details.action === "grant") {
    const { data, error } = await db.auth.admin.getUserById(details.userId);
    if (error || !data.user.email_confirmed_at) result("unverified");
    const change = await db.rpc("edi_staff_access", { p_user: details.userId, p_role: details.role, p_actor: actor.userId });
    result(change.error ? "failed" : "updated");
  }

  const from = process.env.RESEND_FROM_EMAIL;
  if (!from || !process.env.RESEND_API_KEY) result("sender");
  let email: string;
  let code: string;
  const type = details.action === "invite" ? "invite" : "recovery";
  if (details.action === "invite") {
    email = details.email;
    const { data, error } = await db.auth.admin.generateLink({ type: "invite", email });
    if (error?.code === "email_exists" || error?.code === "user_already_exists") result("existing");
    if (error || !data.properties.email_otp) result("failed");
    const change = await db.rpc("edi_staff_access", { p_user: data.user.id, p_role: details.role, p_actor: actor.userId });
    if (change.error) result("failed");
    code = data.properties.email_otp;
  } else {
    const { data: staff } = await db.from("edi_staff_accounts").select("user_id").eq("user_id", details.userId).maybeSingle();
    if (!staff) result("invalid");
    const { data: account } = await db.auth.admin.getUserById(details.userId);
    if (!account.user?.email) result("invalid");
    email = account.user.email;
    const { data, error } = await db.auth.admin.generateLink({ type: "recovery", email });
    if (error || !data.properties.email_otp || data.user.id !== staff.user_id) result("resend");
    code = data.properties.email_otp;
  }

  try {
    await sendEmail({
      from, to: email, subject: "Set up your Editheraphy staff login",
      text: `Open ${new URL(`/activate-staff?type=${type}`, SITE_URL).href} and enter this email address and the one-time setup code ${code}. Choose your own password and keep the code private.`,
    });
  } catch {
    result(type === "invite" ? "delivery" : "resend");
  }
  result("invited");
}

const field = "block w-full rounded border px-3 py-2 text-sm";
const button = "rounded border px-3 py-2 text-sm font-semibold";

function RoleSelect() {
  return (
    <label className="block text-sm font-semibold">
      Staff role
      <select name="role" className={field}>
        <option value="reviewer">{roles.reviewer}</option>
        <option value="admin">{roles.admin}</option>
      </select>
    </label>
  );
}

export default async function AdminStaff({ searchParams }: { searchParams: Promise<{ result?: string; page?: string }> }) {
  const actor = await getAdminActor();
  if (actor?.role !== "admin") notFound();
  const params = await searchParams;
  const requested = Number(params.page);
  const page = Number.isSafeInteger(requested) && requested > 0 && requested <= 100_000 ? requested : 1;
  const offset = (page - 1) * 20;
  const db = createServiceClient();
  const { data, error } = await db.from("edi_staff_accounts").select("user_id, role").order("user_id").range(offset, offset + 20);
  const accounts = await Promise.all((data ?? []).slice(0, 20).map(async (entry) => {
    const { data: auth } = await db.auth.admin.getUserById(entry.user_id);
    return { ...entry, email: auth.user?.email ?? null };
  }));
  const status = params.result && Object.hasOwn(messages, params.result) ? messages[params.result as keyof typeof messages] : null;

  return (
    <main className="space-y-5">
      <h1 className="text-2xl font-bold text-navy">Staff access</h1>
      {status && <p role="status" className="rounded border bg-white p-3 text-sm">{status}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <form action={updateStaff} className="space-y-3 rounded-lg border bg-white p-4">
          <h2 className="font-bold">Invite new staff</h2>
          <input type="hidden" name="action" value="invite" />
          <label className="block text-sm font-semibold">
            Email
            <input name="email" type="email" required className={field} />
          </label>
          <RoleSelect />
          <button className={button}>Send invitation</button>
        </form>
        <form action={updateStaff} className="space-y-3 rounded-lg border bg-white p-4">
          <h2 className="font-bold">Set access for an existing verified account</h2>
          <input type="hidden" name="action" value="grant" />
          <label className="block text-sm font-semibold">
            Supabase Auth user ID
            <input name="userId" required className={field} />
          </label>
          <RoleSelect />
          <button className={button}>Save staff role</button>
        </form>
      </div>
      <h2 className="font-bold">Named staff accounts</h2>
      {error && <p role="alert">Could not load staff accounts.</p>}
      {data?.length === 0 && <p>No named staff accounts on this page.</p>}
      <ul className="space-y-2">
        {accounts.map((entry) => (
          <li key={entry.user_id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-white p-4 text-sm">
            <div className="min-w-0 break-words">
              <p className="font-semibold">{entry.email ?? entry.user_id}</p>
              <p>{roles[entry.role as keyof typeof roles]}</p>
              {entry.email && <p className="text-gray-600">{entry.user_id}</p>}
            </div>
            {entry.user_id !== actor.userId && (
              <form action={updateStaff} className="flex flex-wrap gap-2">
                <input type="hidden" name="userId" value={entry.user_id} />
                {entry.email && <button name="action" value="resend" className={button}>Send setup code</button>}
                <button name="action" value="revoke" className={button}>Revoke access</button>
              </form>
            )}
          </li>
        ))}
      </ul>
      <nav aria-label="Staff pages" className="flex gap-4 text-sm font-semibold text-blue-700">
        {page > 1 && <Link href={`?page=${page - 1}`}>Previous page</Link>}
        {data && data.length > 20 && <Link href={`?page=${page + 1}`}>Next page</Link>}
      </nav>
    </main>
  );
}
