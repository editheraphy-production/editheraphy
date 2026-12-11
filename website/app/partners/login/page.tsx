import { redirect } from "next/navigation";

// Retired in favour of the single door at /signin — resolveAccountContext
// works out whether you're an editor, a photographer or a customer, so there
// is nothing left for a per-role login page to decide. Kept as a redirect so
// links already handed to partner teams keep working.
export default function LegacyLoginRedirect() {
  redirect("/signin");
}
