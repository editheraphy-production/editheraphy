"use client";

import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";

const TEAM_SIZES = [
  { value: "solo", label: "Solo editor" },
  { value: "2to5", label: "2–5 editors" },
  { value: "6to15", label: "6–15 editors" },
  { value: "gt15", label: "15+ editors" },
] as const;

const EXPERIENCE = [
  { value: "lt1", label: "Under 1 year" },
  { value: "1to3", label: "1–3 years" },
  { value: "3to5", label: "3–5 years" },
  { value: "gt5", label: "5+ years" },
] as const;

export function PartnerJoinForm() {
  const [teamName, setTeamName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [portfolioLink, setPortfolioLink] = useState("");
  const [teamSize, setTeamSize] = useState<string>("2to5");
  const [experienceYears, setExperienceYears] = useState<string>("1to3");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "sent" | "error">(
    "idle",
  );

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("loading");
    try {
      const res = await fetch("/api/partners/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teamName,
          contactName,
          email,
          phone: phone || undefined,
          portfolioLink,
          teamSize,
          experienceYears,
          message: message || undefined,
        }),
      });
      if (!res.ok) throw new Error("failed");
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <div className="rounded-xl bg-ep-teal/10 p-6 text-center">
        <p className="font-semibold text-ep-navy">Application received!</p>
        <p className="mt-2 text-sm text-ep-muted">
          We&apos;ll review your portfolio and reply within 3 business days. The
          next step is our standard 10-image test set — every team edits the
          same files so the comparison is fair.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="pj-team"
            className="mb-1 block text-sm font-medium text-ep-navy"
          >
            Team / studio name <span className="text-ep-coral">*</span>
          </label>
          <input
            id="pj-team"
            required
            maxLength={100}
            value={teamName}
            onChange={(e) => setTeamName(e.target.value)}
            placeholder="e.g. Pixel Estates"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ep-teal"
          />
        </div>
        <div>
          <label
            htmlFor="pj-contact"
            className="mb-1 block text-sm font-medium text-ep-navy"
          >
            Contact person <span className="text-ep-coral">*</span>
          </label>
          <input
            id="pj-contact"
            required
            maxLength={100}
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="Your name"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ep-teal"
          />
        </div>
        <div>
          <label
            htmlFor="pj-email"
            className="mb-1 block text-sm font-medium text-ep-navy"
          >
            Email <span className="text-ep-coral">*</span>
          </label>
          <input
            id="pj-email"
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="team@example.com"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ep-teal"
          />
        </div>
        <div>
          <label
            htmlFor="pj-phone"
            className="mb-1 block text-sm font-medium text-ep-navy"
          >
            Phone / WhatsApp (optional)
          </label>
          <input
            id="pj-phone"
            type="tel"
            maxLength={30}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91…"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ep-teal"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="pj-portfolio"
          className="mb-1 block text-sm font-medium text-ep-navy"
        >
          Portfolio link <span className="text-ep-coral">*</span>
        </label>
        <input
          id="pj-portfolio"
          required
          type="url"
          value={portfolioLink}
          onChange={(e) => setPortfolioLink(e.target.value)}
          placeholder="https://drive.google.com/… or your website"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ep-teal"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="pj-size"
            className="mb-1 block text-sm font-medium text-ep-navy"
          >
            Team size
          </label>
          <select
            id="pj-size"
            value={teamSize}
            onChange={(e) => setTeamSize(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ep-teal"
          >
            {TEAM_SIZES.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="pj-exp"
            className="mb-1 block text-sm font-medium text-ep-navy"
          >
            Real-estate editing experience
          </label>
          <select
            id="pj-exp"
            value={experienceYears}
            onChange={(e) => setExperienceYears(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ep-teal"
          >
            {EXPERIENCE.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor="pj-message"
          className="mb-1 block text-sm font-medium text-ep-navy"
        >
          Anything else? (optional)
        </label>
        <textarea
          id="pj-message"
          rows={3}
          maxLength={1500}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tools you use, monthly capacity, styles you're strongest at…"
          className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ep-teal"
        />
      </div>

      {status === "error" && (
        <p className="text-sm text-red-500">
          Something went wrong — please try again.
        </p>
      )}

      <button
        type="submit"
        disabled={status === "loading"}
        className="btn-primary flex w-full cursor-pointer items-center justify-center gap-2 sm:w-auto"
      >
        {status === "loading" ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Sending…
          </>
        ) : (
          "Apply to join"
        )}
      </button>
    </form>
  );
}
