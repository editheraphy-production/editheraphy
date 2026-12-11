import type { SupportChatConfig } from "@tbc/support-chat";

export const editheraphySupportChatConfig: SupportChatConfig = {
  personaName: "Edit",
  personaSubtitle: "Real Estate Editing Advisor",
  personaEmoji: "📸",
  welcomeMessage:
    "Hi! I'm **Edit**, your real estate editing advisor.\n\nI explain **how listing photos should be edited**, how Editheraphy saves you **time and money**, and why teams trust us for **ongoing shoots**. What are you working on?",
  suggestions: [
    "How should MLS listing photos be edited?",
    "How do you save time vs editing myself?",
    "Why use Editheraphy for repeat shoots?",
    "What is your turnaround time?",
  ],
  inputPlaceholder: "Ask about HDR, skies, staging, or workflow…",
  disclaimer: "AI guidance only · Talk to our studio for custom quotes",
  handoffTitle: "Request a studio callback",
  handoffDescription:
    "Share your phone or email and our editing team will follow up about your listings or volume workflow.",
  handoffSubmitLabel: "Request callback",
  triggerLabel: "Ask Edit (AI)",
  minimizedLabel: "Edit — listing media help",
  positionClassName: "bottom-6 right-6",
  theme: {
    "--sc-accent": "#2563eb",
    "--sc-accent-hover": "#1d4ed8",
    "--sc-accent-muted": "rgba(37, 99, 235, 0.12)",
    "--sc-surface": "#ffffff",
    "--sc-surface-muted": "#f8fafc",
    "--sc-text": "#1e293b",
    "--sc-text-muted": "#64748b",
    "--sc-border": "#e2e8f0",
    "--sc-user-bubble": "#0f172a",
    "--sc-user-text": "#ffffff",
  },
};
