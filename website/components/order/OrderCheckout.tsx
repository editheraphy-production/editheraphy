"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock3, CreditCard, FolderOpen, ShieldCheck } from "lucide-react";
import { useOrderStore } from "@/store/orderStore";
import { ServiceSelector } from "@/components/order/ServiceSelector";
import { ShootPresets } from "@/components/order/ShootPresets";
import { OrderSummary } from "@/components/order/OrderSummary";
import { StepIndicator } from "@/components/ui/StepIndicator";
import { Button } from "@/components/ui/Button";
import { calculateOrderTotal, formatCents, RUSH_MULTIPLIER } from "@/lib/pricing";
import { safeHref } from "@/lib/safe-url";
import { CreateOrderSchema } from "@/lib/validations/order";

const detailsSchema = CreateOrderSchema.pick({
  clientName: true, clientEmail: true, fileLink: true, specialNotes: true,
});
type DetailsField = keyof typeof detailsSchema.shape;
type Step = 1 | 2 | 3;
type PaymentMode = "paypal" | "stripe" | "manual";
const inputClass = "w-full rounded-xl border border-ep-border bg-white px-3.5 py-3 text-sm text-ep-navy focus:border-ep-blue focus:outline-none focus:ring-2 focus:ring-ep-blue/20 aria-[invalid=true]:border-red-600";
const stepHeadings = ["Choose editing services", "Share your files", "Review your order"];

export function OrderCheckout({ paymentMode, cancelled }: { paymentMode: PaymentMode; cancelled: boolean }) {
  const router = useRouter();
  const store = useOrderStore();
  const heading = useRef<HTMLHeadingElement>(null);
  const submitting = useRef(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<DetailsField, string>>>({});

  const { totalCents } = calculateOrderTotal(store.items, store.rushDelivery);
  const hasServices = store.items.length > 0;
  const details = detailsSchema.safeParse({
    clientName: store.clientName.trim(),
    clientEmail: store.clientEmail.trim(),
    fileLink: store.fileLink.trim(),
    specialNotes: store.specialNotes.trim() || undefined,
  });
  const step = hasServices ? (store.step === 3 && !details.success ? 2 : store.step) : 1;
  const filesUrl = details.success ? safeHref(details.data.fileLink) : null;
  const live = paymentMode !== "manual";

  function goTo(next: Step) {
    setError("");
    store.setStep(next);
    requestAnimationFrame(() => heading.current?.focus());
  }

  function updateField(field: DetailsField, value: string) {
    store.setField(field, value);
    setFieldErrors((errors) => ({ ...errors, [field]: undefined }));
  }

  function review(event: FormEvent) {
    event.preventDefault();
    if (!details.success) {
      const nextErrors: Partial<Record<DetailsField, string>> = {};
      for (const issue of details.error.issues) {
        const field = issue.path[0] as DetailsField;
        nextErrors[field] ??= issue.message;
      }
      setFieldErrors(nextErrors);
      const first = Object.keys(nextErrors)[0];
      if (first) document.getElementById(first)?.focus();
      return;
    }
    goTo(3);
  }

  async function checkout() {
    if (!hasServices || !details.success || submitting.current) return;
    submitting.current = true;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...details.data,
          items: store.items,
          rushDelivery: store.rushDelivery,
          eveningWindow: store.eveningWindow,
          paymentMethod: "paypal",
        }),
      });
      const result = await res.json();
      if (!res.ok || result.error) {
        setError(typeof result.error === "string" ? result.error : "Could not create your order. Check the details and try again.");
        return;
      }
      if (result.data?.manual) {
        store.reset();
        router.push(`/order/success?manual=true&orderId=${encodeURIComponent(result.data.orderId)}`);
        return;
      }
      const url = result.data?.checkoutUrl;
      if (typeof url !== "string" || (!safeHref(url) && !/^\/(?![\\/])/.test(url))) {
        setError("Could not open checkout. Please try again.");
        return;
      }
      store.reset();
      if (safeHref(url)) window.location.assign(url);
      else router.push(url);
    } catch {
      setError("Could not connect to checkout. Please try again.");
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  const field = (id: Exclude<DetailsField, "specialNotes">, label: string, type: string, autoComplete?: string) => (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ep-navy">{label}</label>
      <input id={id} type={type} autoComplete={autoComplete} required
        value={store[id]} onChange={(event) => updateField(id, event.target.value)}
        aria-invalid={Boolean(fieldErrors[id])} aria-describedby={fieldErrors[id] ? `${id}-error` : id === "fileLink" ? "file-link-help" : undefined}
        maxLength={id === "clientName" ? 100 : undefined}
        placeholder={id === "fileLink" ? "https://drive.google.com/drive/folders/…" : undefined}
        className={inputClass} />
      {fieldErrors[id] && <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-red-700">{fieldErrors[id]}</p>}
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-9">
      <div className="rounded-3xl border border-ep-border bg-gradient-to-br from-white via-white to-ep-blue-50 px-5 py-6 sm:px-8 sm:py-8">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-ep-blue hover:underline">
          <ArrowLeft size={15} aria-hidden="true" /> Back to home
        </Link>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-ep-navy sm:text-4xl">Order real estate edits</h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-ep-muted sm:text-base">
          Choose the edits your listing needs, share your shoot folder, and review your total before checkout.
        </p>
      </div>

      {cancelled && (
        <p role="status" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Checkout was cancelled. Review your order before trying again.
        </p>
      )}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <StepIndicator currentStep={step} onStepClick={goTo}
            canReachStep={(target) => !loading && (target === 1 || (hasServices && (target === 2 || (store.step === 3 && details.success))))} />

          <section className="rounded-2xl border border-ep-border bg-white p-4 sm:p-6">
            <h2 ref={heading} id="checkout-step-title" tabIndex={-1} className="scroll-mt-24 text-xl font-bold tracking-tight text-ep-navy outline-none sm:text-2xl">
              {stepHeadings[step - 1]}
            </h2>

            {step === 1 && (
              <>
                <p className="mb-5 mt-2 text-sm text-ep-muted">Mix services in one order and set the quantity for each.</p>
                <ShootPresets />
                <ServiceSelector />
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-ep-border pt-4">
                  <span className="text-sm font-semibold text-ep-navy lg:hidden">Total {formatCents(totalCents)} USD</span>
                  <Button className="ml-auto" disabled={!hasServices} onClick={() => goTo(2)}>
                    Continue to files <ArrowRight size={16} aria-hidden="true" />
                  </Button>
                </div>
              </>
            )}

            {step === 2 && (
              <form noValidate onSubmit={review} className="mt-5 space-y-5">
                <div className="space-y-3 rounded-2xl border border-ep-border bg-ep-blue-50/40 p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-ep-navy"><FolderOpen size={18} className="text-ep-blue" aria-hidden="true" /> Shoot folder</div>
                  {field("fileLink", "Google Drive or Dropbox link", "url")}
                  <p id="file-link-help" className="text-xs leading-relaxed text-ep-muted">
                    Share a view-only link that our team can open and download. Include the RAW files, JPEGs, or footage for this order.
                  </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {field("clientName", "Full name", "text", "name")}
                  {field("clientEmail", "Email for delivery and updates", "email", "email")}
                </div>
                <div>
                  <label htmlFor="specialNotes" className="mb-1.5 block text-sm font-semibold text-ep-navy">Editing instructions <span className="font-normal text-ep-muted">(optional)</span></label>
                  <textarea id="specialNotes" rows={3} maxLength={500} value={store.specialNotes} onChange={(event) => updateField("specialNotes", event.target.value)}
                    placeholder="Style preferences, reference links, or filenames for specific edits"
                    aria-describedby={fieldErrors.specialNotes ? "specialNotes-error" : undefined} aria-invalid={Boolean(fieldErrors.specialNotes)} className={inputClass} />
                  {fieldErrors.specialNotes && <p id="specialNotes-error" role="alert" className="mt-1 text-sm text-red-700">{fieldErrors.specialNotes}</p>}
                </div>
                <fieldset className="space-y-2">
                  <legend className="mb-2 text-sm font-semibold text-ep-navy">Delivery options</legend>
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-ep-border p-3 text-sm">
                    <input type="checkbox" checked={store.eveningWindow} onChange={(event) => store.setField("eveningWindow", event.target.checked)}
                      className="mt-1 h-4 w-4 shrink-0 accent-ep-blue" />
                    <span><strong className="block text-ep-navy">Evening upload</strong><span className="text-ep-muted">Request morning delivery for an evening upload.</span></span>
                  </label>
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-ep-border p-3 text-sm">
                    <input type="checkbox" checked={store.rushDelivery} onChange={(event) => store.setField("rushDelivery", event.target.checked)}
                      className="mt-1 h-4 w-4 shrink-0 accent-ep-blue" />
                    <span><strong className="block text-ep-navy">Rush delivery <span className="text-ep-blue">+{Math.round((RUSH_MULTIPLIER - 1) * 100)}%</span></strong>
                    <span className="text-ep-muted">Priority processing with a 6–8 hour target.</span></span>
                  </label>
                </fieldset>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ep-border pt-4">
                  <p className="w-full text-sm font-semibold text-ep-navy lg:hidden">Total {formatCents(totalCents)} USD</p>
                  <Button type="button" variant="ghost" onClick={() => goTo(1)}>Back to services</Button>
                  <Button type="submit">Review order <ArrowRight size={16} aria-hidden="true" /></Button>
                </div>
              </form>
            )}

            {step === 3 && (
              <div className="mt-5 space-y-5">
                <div className="rounded-2xl border border-ep-border p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-ep-navy">Files & delivery</h3>
                    <button type="button" disabled={loading} onClick={() => goTo(2)} className="text-sm font-semibold text-ep-blue hover:underline">Edit details</button>
                  </div>
                  <dl className="grid gap-3 text-sm sm:grid-cols-2">
                    <div><dt className="text-ep-muted">Name</dt><dd className="break-words font-medium text-ep-navy">{store.clientName}</dd></div>
                    <div><dt className="text-ep-muted">Email</dt><dd className="break-words font-medium text-ep-navy">{store.clientEmail}</dd></div>
                    <div><dt className="text-ep-muted">Shoot folder</dt><dd>
                      {filesUrl && <a href={filesUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-ep-blue hover:underline">Open shared folder</a>}
                    </dd></div>
                    <div><dt className="text-ep-muted">Delivery</dt><dd className="font-medium text-ep-navy">
                      {store.rushDelivery ? "Rush" : "Standard"}{store.eveningWindow ? " · Evening upload" : ""}
                    </dd></div>
                    {store.specialNotes && <div className="sm:col-span-2"><dt className="text-ep-muted">Editing instructions</dt><dd className="whitespace-pre-wrap break-words text-ep-navy">{store.specialNotes}</dd></div>}
                  </dl>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-ep-border bg-ep-blue-50/50 p-4 text-sm">
                  <CreditCard size={19} className="mt-0.5 shrink-0 text-ep-blue" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-ep-navy">{paymentMode === "paypal" ? "PayPal checkout" : paymentMode === "stripe" ? "Secure card checkout" : "Payment by email"}</p>
                    <p className="mt-1 text-ep-muted">{live ? "Continue to the payment page to complete your order." : "We’ll follow up by email with payment instructions."}</p>
                  </div>
                </div>

                {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ep-border pt-4">
                  <Button variant="ghost" onClick={() => goTo(2)} disabled={loading}>Back to files</Button>
                  <Button onClick={checkout} disabled={loading}>
                    {loading ? "Submitting…" : live ? `Continue to pay ${formatCents(totalCents)}` : `Submit order · ${formatCents(totalCents)}`}
                    {!loading && <ArrowRight size={16} aria-hidden="true" />}
                  </Button>
                </div>
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-3 lg:sticky lg:top-24">
          <OrderSummary />
          <div className="space-y-2 px-1 text-xs text-ep-muted">
            <p className="flex items-center gap-2"><Clock3 size={15} className="text-ep-teal" aria-hidden="true" /> Standard photo target is 24 hours after file access. Confirm deadlines for your order.</p>
            <p className="flex items-center gap-2"><ShieldCheck size={15} className="text-ep-teal" aria-hidden="true" /> Check image and disclosure rules with your listing system.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
