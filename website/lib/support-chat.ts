import "server-only";

export async function completeSupportChat(systemPrompt: string, message: string): Promise<string | null> {
  const { GEMINI_API_KEY, SUPPORT_CHAT_BASE_URL, SUPPORT_CHAT_API_KEY, SUPPORT_CHAT_MODEL } = process.env;
  if (GEMINI_API_KEY) {
    try {
      const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", {
        method: "POST",
        headers: { "x-goog-api-key": GEMINI_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: message }] }],
          generationConfig: { maxOutputTokens: 160, temperature: 0.3, thinkingConfig: { thinkingBudget: 0 } },
        }),
        signal: AbortSignal.timeout(7000),
        redirect: "error",
      });
      if (response.ok) {
        const body = await response.json();
        const content = body.candidates?.[0]?.content?.parts;
        if (Array.isArray(content)) {
          const reply = content.map((part) => typeof part?.text === "string" ? part.text : "").join("").trim();
          if (reply) return reply;
        }
      }
    } catch {
      console.warn("[support/chat] Gemini was unavailable");
    }
  }

  if (!SUPPORT_CHAT_BASE_URL || !SUPPORT_CHAT_API_KEY || !SUPPORT_CHAT_MODEL) return null;
  const base = new URL(SUPPORT_CHAT_BASE_URL);
  if (base.protocol !== "https:" || base.username || base.password || base.search || base.hash) return null;
  base.pathname = base.pathname.replace(/\/$/, "") + "/chat/completions";
  const response = await fetch(base, {
    method: "POST",
    headers: { Authorization: `Bearer ${SUPPORT_CHAT_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: SUPPORT_CHAT_MODEL,
      messages: [{ role: "system", content: systemPrompt }, { role: "user", content: message }],
      max_tokens: 160, temperature: 0.3,
    }),
    signal: AbortSignal.timeout(7000),
    redirect: "error",
  });
  if (!response.ok) return null;
  const result = await response.json();
  const reply = result.choices?.[0]?.message?.content;
  return typeof reply === "string" ? reply.trim() || null : null;
}
