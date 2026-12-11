import { deriveSessionToken as deriveToken, safeEqual } from "@tbc/admin-auth";

const APP_SALT = "editheraphy-admin-v1";

// Derives an opaque session token from the admin password.
// Stored in the cookie instead of the raw password so cookie theft
// does not directly reveal the credential.
export function deriveSessionToken(password: string): string {
  return deriveToken(password, APP_SALT);
}

export { safeEqual };
