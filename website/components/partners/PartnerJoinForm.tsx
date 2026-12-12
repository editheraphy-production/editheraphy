"use client";

import { getCountries, getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/min";
import { useState, type FormEvent } from "react";
import { EXPERIENCE_LABELS, PartnerApplySchema, TEAM_SIZE_LABELS } from "@/lib/validations/partner";

const regions = new Intl.DisplayNames(["en"], { type: "region" });
const countries = getCountries().map(code => ({
  code, name: regions.of(code) ?? code, dial: getCountryCallingCode(code),
})).sort((a, b) => a.name.localeCompare(b.name, "en"));

const portfolioOptions = {
  drive: { label: "Google Drive", placeholder: "https://drive.google.com/…" },
  dropbox: { label: "Dropbox", placeholder: "https://www.dropbox.com/…" },
  website: { label: "Portfolio website", placeholder: "https://…" },
};
const fields = [
  { name: "teamName", label: "Editor / studio name", autoComplete: "organization", maxLength: 100 },
  { name: "contactName", label: "Contact person", autoComplete: "name", maxLength: 100 },
  { name: "email", label: "Email", type: "email", autoComplete: "email", maxLength: 254 },
];
const selection = [
  { name: "teamSize", label: "Team size", options: TEAM_SIZE_LABELS },
  { name: "experienceYears", label: "Real-estate editing experience", options: EXPERIENCE_LABELS },
];
const input = "w-full rounded-lg border border-ep-border bg-white px-3 py-2 text-sm text-ep-navy focus:border-ep-blue focus:outline-none";
const label = "mb-1 block text-sm font-semibold text-ep-navy";

export function PartnerJoinForm() {
  const [source, setSource] = useState<keyof typeof portfolioOptions>("drive");
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [status, setStatus] = useState<"idle" | "loading" | "sent">("idle");
  const [failure, setFailure] = useState("");
  const [email, setEmail] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "loading") return;
    const form = event.currentTarget;
    const body = new FormData(form);
    const country = body.get("country") as CountryCode;
    const number = String(body.get("phone")).trim();
    const phone = parsePhoneNumberFromString(number, { defaultCountry: country, extract: false });
    body.set("phone", phone?.number ?? (number.startsWith("+") ? number : "+" + getCountryCallingCode(country) + number));
    const parsed = PartnerApplySchema.safeParse(Object.fromEntries(body));
    setFailure("");
    if (!parsed.success) {
      const next = parsed.error.flatten().fieldErrors;
      setErrors(next);
      const first = Object.keys(next)[0];
      if (first) document.getElementById(`pj-${first}`)?.focus();
      return;
    }
    setErrors({});
    setStatus("loading");
    try {
      const response = await fetch("/api/partners/apply", {
        method: "POST", body,
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setErrors(body?.fields ?? {});
        throw new Error(body?.error ?? "Could not submit your application. Try again.");
      }
      setEmail(parsed.data.email);
      setStatus("sent");
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Could not submit your application. Try again.");
      setStatus("idle");
    }
  }

  function validation(name: string) {
    return { "aria-invalid": Boolean(errors[name]), "aria-describedby": errors[name] ? `pj-${name}-error` : undefined };
  }
  function fieldError(name: string) {
    return errors[name]?.[0] && <p id={`pj-${name}-error`} className="mt-1 text-sm text-red-700" role="alert">{errors[name]?.[0]}</p>;
  }

  if (status === "sent") {
    return <div role="status" className="rounded-xl bg-ep-teal/10 p-6 text-center">
      <p className="font-semibold text-ep-navy">Application received</p>
      <p className="mt-2 text-sm text-ep-muted">We’ll review your portfolio and contact you at <strong>{email}</strong>.</p>
    </div>;
  }

  return (
    <form noValidate onSubmit={submit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map(({ name, label: title, ...props }) => <div key={name}>
          <label className={label} htmlFor={`pj-${name}`}>{title}</label>
          <input id={`pj-${name}`} name={name} className={input} required {...props} {...validation(name)} />
          {fieldError(name)}
        </div>)}
        <div>
          <label className={label} htmlFor="pj-phone">Phone / WhatsApp</label>
          <div className="flex gap-2">
            <select aria-label="Country calling code" name="country" defaultValue="IN" className={input + " max-w-[48%]"}>
              {countries.map(({ code, name, dial }) => <option key={code} value={code}>+{dial} {name}</option>)}
            </select>
            <input id="pj-phone" name="phone" className={input + " min-w-0"} type="tel" autoComplete="tel-national" maxLength={30} required {...validation("phone")} />
          </div>
          {fieldError("phone")}
        </div>
      </div>
      <div>
        <label className={label} htmlFor="pj-logo">Studio logo (optional)</label>
        <input id="pj-logo" name="logo" type="file" className={input} accept="image/png,image/jpeg,image/webp" {...validation("logo")} />
        <p className="mt-1 text-sm text-ep-muted">PNG, JPEG or WebP up to 2 MB. Shown publicly after approval.</p>
        {fieldError("logo")}
      </div>
      <div>
        <label className={label} htmlFor="pj-source">Portfolio source</label>
        <select id="pj-source" value={source} onChange={(event) => setSource(event.target.value as keyof typeof portfolioOptions)} className={`${input} mb-3`}>
          {Object.entries(portfolioOptions).map(([value, option]) => <option key={value} value={value}>{option.label}</option>)}
        </select>
        <label className={label} htmlFor="pj-portfolioLink">Portfolio link</label>
        <input id="pj-portfolioLink" name="portfolioLink" type="url" required maxLength={2048} placeholder={portfolioOptions[source].placeholder}
          className={input} {...validation("portfolioLink")} />
        {fieldError("portfolioLink")}
        <p className="mt-1 text-sm text-ep-muted">Share a view-only link with examples you have permission to share.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {selection.map(({ name, label: title, options }) => <div key={name}>
          <label className={label} htmlFor={`pj-${name}`}>{title}</label>
          <select id={`pj-${name}`} name={name} required className={input} {...validation(name)}>
            <option value="">Choose an option</option>
            {Object.entries(options).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
          </select>
          {fieldError(name)}
        </div>)}
      </div>
      <div>
        <label className={label} htmlFor="pj-message">Specialties and availability (optional)</label>
        <textarea id="pj-message" name="message" rows={3} maxLength={1500}
          placeholder="Describe your services and when you’re available." className={input} {...validation("message")} />
        {fieldError("message")}
      </div>
      {failure && <p role="alert" className="text-sm text-red-700">{failure}</p>}
      <button disabled={status === "loading"} type="submit" className="btn-primary inline-flex">{status === "loading" ? "Sending…" : "Apply to join"}</button>
    </form>
  );
}
