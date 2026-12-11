import "server-only";
import { createServiceClient } from "@/lib/supabase-server";
import { sendEmail } from "@/lib/resend";
import { SITE_URL } from "@/lib/site-url";

export async function sendEditorInvitation(
  db: ReturnType<typeof createServiceClient>,
  email: string,
  username: string,
) {
  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) {
    throw new Error("Editor invitation sender is not configured");
  }

  let link = await db.auth.admin.generateLink({ type: "invite", email });
  let path = "/activate-studio";
  if (link.error?.code === "email_exists" || link.error?.code === "user_already_exists") {
    link = await db.auth.admin.generateLink({ type: "recovery", email });
    path = "/reset-password";
  }
  if (link.error || !link.data.properties.email_otp) {
    throw new Error("Could not issue an editor setup code");
  }

  await sendEmail({
    from: process.env.RESEND_FROM_EMAIL,
    to: email,
    subject: "Set up your Editheraphy studio login",
    text: [
      "Your studio application has been approved.",
      `Studio username: ${username}`,
      `Open ${new URL(path, SITE_URL).href} and enter your application email and this one-time code: ${link.data.properties.email_otp}`,
      "Choose your own password. Keep this code private.",
    ].join("\n\n"),
  });
}
