// Server-only — never import in client components.
// PayPal Checkout REST API v2 (Orders). Lazy token cache avoids hammering OAuth.

type PayPalMode = "sandbox" | "live";

function getPayPalBaseUrl(): string {
  const mode = (process.env.PAYPAL_MODE ?? "sandbox") as PayPalMode;
  return mode === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";
}

export function isPayPalConfigured(): boolean {
  return Boolean(
    process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET,
  );
}

let cachedToken: { value: string; expiresAt: number } | null = null;

async function getAccessToken(): Promise<string> {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("PayPal credentials not configured");
  }

  if (cachedToken && Date.now() < cachedToken.expiresAt - 60_000) {
    return cachedToken.value;
  }

  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const res = await fetch(`${getPayPalBaseUrl()}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  if (!res.ok) {
    throw new Error(`PayPal auth failed: ${res.status}`);
  }

  const json = (await res.json()) as {
    access_token: string;
    expires_in: number;
  };
  cachedToken = {
    value: json.access_token,
    expiresAt: Date.now() + json.expires_in * 1000,
  };
  return json.access_token;
}

export interface PayPalLineItem {
  name: string;
  quantity: string;
  unitAmountCents: number;
}

export async function createPayPalCheckoutOrder(params: {
  orderId: string;
  amountCents: number;
  currency?: string;
  lineItems: PayPalLineItem[];
  returnUrl: string;
  cancelUrl: string;
}): Promise<{ paypalOrderId: string; approvalUrl: string }> {
  const token = await getAccessToken();
  const currency = params.currency ?? "USD";
  const value = (params.amountCents / 100).toFixed(2);

  const res = await fetch(`${getPayPalBaseUrl()}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: params.orderId,
          custom_id: params.orderId,
          amount: {
            currency_code: currency,
            value,
            breakdown: {
              item_total: {
                currency_code: currency,
                value,
              },
            },
          },
          items: params.lineItems.map((item) => ({
            name: item.name.slice(0, 127),
            quantity: item.quantity,
            unit_amount: {
              currency_code: currency,
              value: (item.unitAmountCents / 100).toFixed(2),
            },
            category: "DIGITAL_GOODS",
          })),
        },
      ],
      application_context: {
        brand_name: "Editheraphy",
        landing_page: "NO_PREFERENCE",
        user_action: "PAY_NOW",
        return_url: params.returnUrl,
        cancel_url: params.cancelUrl,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`PayPal order create failed: ${errText}`);
  }

  const json = (await res.json()) as {
    id: string;
    links: Array<{ rel: string; href: string }>;
  };
  const approval = json.links.find((l) => l.rel === "approve");
  if (!approval?.href) {
    throw new Error("PayPal approval URL missing");
  }

  return { paypalOrderId: json.id, approvalUrl: approval.href };
}

export async function capturePayPalOrder(
  paypalOrderId: string,
): Promise<{ captureId: string }> {
  const token = await getAccessToken();
  const res = await fetch(
    `${getPayPalBaseUrl()}/v2/checkout/orders/${paypalOrderId}/capture`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    },
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`PayPal capture failed: ${errText}`);
  }

  const json = (await res.json()) as {
    purchase_units?: Array<{
      payments?: { captures?: Array<{ id: string }> };
    }>;
  };
  const captureId = json.purchase_units?.[0]?.payments?.captures?.[0]?.id ?? "";
  return { captureId };
}

export async function verifyPayPalWebhook(
  headers: Headers,
  body: string,
): Promise<boolean> {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID;
  if (!webhookId) return false;

  const token = await getAccessToken();
  const res = await fetch(
    `${getPayPalBaseUrl()}/v1/notifications/verify-webhook-signature`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        auth_algo: headers.get("paypal-auth-algo"),
        cert_url: headers.get("paypal-cert-url"),
        transmission_id: headers.get("paypal-transmission-id"),
        transmission_sig: headers.get("paypal-transmission-sig"),
        transmission_time: headers.get("paypal-transmission-time"),
        webhook_id: webhookId,
        webhook_event: JSON.parse(body),
      }),
    },
  );

  if (!res.ok) return false;
  const json = (await res.json()) as { verification_status?: string };
  return json.verification_status === "SUCCESS";
}
