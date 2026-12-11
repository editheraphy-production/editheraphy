"use client";

import { SupportChatShell } from "@tbc/support-chat";
import { editheraphySupportChatConfig } from "@/lib/support-chat-config";

export function SupportChatWidget() {
  return <SupportChatShell config={editheraphySupportChatConfig} />;
}
