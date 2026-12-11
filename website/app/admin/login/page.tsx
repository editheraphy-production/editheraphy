import { isGoogleAuthMode } from "@/lib/admin-auth";
import { GoogleSignInButton } from "@/components/admin/GoogleSignInButton";
import { AdminPasswordForm } from "@/components/admin/AdminPasswordForm";

// Server component so the auth mode is read at request time — flipping
// ADMIN_AUTH_MODE swaps the gate without a code change.
export default function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const google = isGoogleAuthMode();

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6">
      <div className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
        <h1 className="mb-1 text-xl font-bold text-navy">Admin</h1>
        <p className="mb-6 text-sm text-gray-500">
          {google
            ? "Sign in with the Editheraphy operator account."
            : "Choose your admin account and sign in."}
        </p>

        <AdminLoginError searchParams={searchParams} />

        {google && (
          <div className="mb-6 border-b border-gray-200 pb-6">
            <GoogleSignInButton />
          </div>
        )}
        <AdminPasswordForm editorOnly={google} />
      </div>
    </main>
  );
}

async function AdminLoginError({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  if (!error) return null;

  const message =
    error === "not_admin"
      ? "That Google account isn't the operator account."
      : "Sign-in failed. Please try again.";

  return <p className="mb-4 text-sm text-red-600">{message}</p>;
}
