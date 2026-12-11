export async function completeSupportChat(
  systemPrompt: string,
  message: string,
): Promise<string | null> {
  const { SUPPORT_CHAT_BASE_URL, SUPPORT_CHAT_API_KEY, SUPPORT_CHAT_MODEL } =
    process.env;
  if (!SUPPORT_CHAT_BASE_URL || !SUPPORT_CHAT_API_KEY || !SUPPORT_CHAT_MODEL) {
    return null;
  }

  const base = new URL(SUPPORT_CHAT_BASE_URL);
  if (base.protocol !== "https:" || base.username || base.password || base.search || base.hash) {
    throw new Error("Invalid support chat provider URL");
  }
  base.pathname = base.pathname.replace(/\/$/, "") + "/chat/completions";
  const response = await fetch(base, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SUPPORT_CHAT_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: SUPPORT_CHAT_MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message },
      ],
      max_tokens: 300,
      temperature: 0.3,
    }),
    signal: AbortSignal.timeout(15_000),
    redirect: "error",
  });
  if (!response.ok) throw new Error(`Support provider failed (${response.status})`);
  const result = await response.json();
  const reply = result.choices?.[0]?.message?.content;
  return typeof reply === "string" ? reply.trim() || null : null;
}
