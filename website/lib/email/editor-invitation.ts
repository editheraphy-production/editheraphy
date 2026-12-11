import "server-only";
import { createServiceClient } from "@/lib/supabase-server";
import { sendEmail } from "@/lib/resend";
import { SITE_URL } from "@/lib/site-url";

export async function sendEditorInvitation(
  db: ReturnType<typeof createServiceClient>, email: string, username: string, setupCode: string,
) {
  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) throw new Error("Editor invitation sender is not configured");

  let link = await db.auth.admin.generateLink({ type: "invite", email });
  let type = "invite";
  if (link.error?.code === "email_exists" || link.error?.code === "user_already_exists") {
    link = await db.auth.admin.generateLink({ type: "magiclink", email });
    type = "magiclink";
  }
  if (link.error || !link.data.properties.email_otp || !link.data.properties.hashed_token) {
    throw new Error("Could not issue an editor email verification code");
  }
  const confirmation = new URL("/auth/confirm", SITE_URL);
  confirmation.search = new URLSearchParams({ token_hash: link.data.properties.hashed_token, type, next: "/activate-studio" }).toString();

  await sendEmail({
    from: process.env.RESEND_FROM_EMAIL,
    to: email,
    subject: "Set up your Editheraphy studio login",
    text: [
      "Your studio application has been approved.",
      `Studio username: ${username}`,
      `Confirm your email at ${confirmation.href} or open ${new URL(`/activate-studio?setup=1&type=${type}`, SITE_URL).href} and enter this verification code: ${link.data.properties.email_otp}`,
      `Then enter your one-time studio setup passcode ${setupCode} and choose a password. The setup passcode expires in 24 hours.`,
    ].join("\n\n"),
  });
}
