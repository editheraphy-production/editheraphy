// Server-only — shared configuration checks for the AI photo editor.

import { isBflConfigured } from "@/lib/bfl";
import { isDemoIpSaltConfigured } from "@/lib/rate-limit";
import { isMockAiEditEnabled } from "@/lib/mock-ai-edit";

export type AiEditConfigIssue =
  | "bfl_api_key"
  | "demo_ip_salt"
  | "supabase_service_role";

export interface AiEditConfigStatus {
  ready: boolean;
  mockMode: boolean;
  bflConfigured: boolean;
  demoSaltConfigured: boolean;
  supabaseServiceRoleConfigured: boolean;
  issues: AiEditConfigIssue[];
}

export function getAiEditConfigStatus(): AiEditConfigStatus {
  const mockMode = isMockAiEditEnabled();
  const bflConfigured = isBflConfigured();
  const demoSaltConfigured = isDemoIpSaltConfigured();
  const supabaseServiceRoleConfigured = Boolean(
    process.env.SUPABASE_SERVICE_ROLE_KEY,
  );

  const issues: AiEditConfigIssue[] = [];
  if (!mockMode && !bflConfigured) {
    issues.push("bfl_api_key");
  }
  if (!demoSaltConfigured) {
    issues.push("demo_ip_salt");
  }
  if (!supabaseServiceRoleConfigured) {
    issues.push("supabase_service_role");
  }

  const ready =
    mockMode ||
    (bflConfigured && demoSaltConfigured && supabaseServiceRoleConfigured);

  return {
    ready,
    mockMode,
    bflConfigured,
    demoSaltConfigured,
    supabaseServiceRoleConfigured,
    issues,
  };
}

export function isPublicDemoConfigured(): boolean {
  const status = getAiEditConfigStatus();
  if (status.mockMode) {
    return true;
  }
  return (
    status.bflConfigured &&
    status.demoSaltConfigured &&
    status.supabaseServiceRoleConfigured
  );
}

export function isAdminAiEditConfigured(): boolean {
  const status = getAiEditConfigStatus();
  if (status.mockMode) {
    return true;
  }
  return status.bflConfigured && status.supabaseServiceRoleConfigured;
}
