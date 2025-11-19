import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { HmacSha512 } from "https://deno.land/std@0.168.0/crypto/hmac.ts";
import { timingSafeEqual } from "https://deno.land/std@0.168.0/crypto/timing_safe_equal.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, content-type, x-paystack-signature",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const PAYSTACK_SECRET = Deno.env.get("PAYSTACK_SECRET_KEY") ?? "";

const jsonResponse = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const hexToBytes = (hex: string) => {
  const clean = hex.trim();
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(clean.substr(i * 2, 2), 16);
  }
  return bytes;
};

const verifySignature = (raw: string, signature: string | null): boolean => {
  if (!signature) return false;
  const computedHex = new HmacSha512(PAYSTACK_SECRET).update(raw).hex();
  const signatureBytes = hexToBytes(signature);
  const hashBytes = hexToBytes(computedHex);
  if (signatureBytes.length !== hashBytes.length) return false;
  return timingSafeEqual(signatureBytes, hashBytes);
};

const parseItems = (items: unknown): Array<Record<string, unknown>> => {
  if (Array.isArray(items)) return items as Array<Record<string, unknown>>;
  if (typeof items === "string") {
    try {
      const parsed = JSON.parse(items);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

const buildReceiptHtml = (order: Record<string, any>) => {
  const items = parseItems(order.items);
  const list = items
    .map((item) => {
      const lineTotal = Number(item.line_total ?? item.price ?? 0);
      return `<tr><td style="padding:8px;border:1px solid #eee;">${item.name ?? ""}</td><td style="padding:8px;border:1px solid #eee;">${
        item.quantity ?? "-"
      }</td><td style="padding:8px;border:1px solid #eee;">GHS ${lineTotal.toFixed(2)}</td></tr>`;
    })
    .join("");

  return `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
      <div style="text-align:center;margin-bottom:24px;">
        <img src="https://osnwclothing.com/logo-black.png" alt="OSNW" style="max-height:48px;" />
        <h2>Thank you for your purchase!</h2>
      </div>
      <p>Order Reference: <strong>${order.payment_reference}</strong></p>
      <p>Hello ${order.customer_name},</p>
      <p>We’ve confirmed your payment. Here’s a summary of your order:</p>
      <table style="width:100%;border-collapse:collapse;margin-top:16px;">
        <thead>
          <tr>
            <th style="text-align:left;padding:8px;border:1px solid #eee;">Item</th>
            <th style="text-align:left;padding:8px;border:1px solid #eee;">Qty</th>
            <th style="text-align:left;padding:8px;border:1px solid #eee;">Total</th>
          </tr>
        </thead>
        <tbody>${list}</tbody>
      </table>
      <p style="margin-top:16px;"><strong>Total Paid:</strong> GHS ${Number(order.total_amount ?? 0).toFixed(2)}</p>
      <p><strong>Shipping To:</strong> ${[order.address_line1, order.address_line2].filter(Boolean).join(", ")} ${order.city}, ${order.region}, ${order.country}</p>
      <p>We’ll notify you once the package is shipped.</p>
      <p>— The OSNW Team</p>
    </div>
  `;
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" });
  }

  const rawBody = await req.text();
  const signature = req.headers.get("x-paystack-signature");

  if (!verifySignature(rawBody, signature)) {
    return jsonResponse(401, { error: "Invalid signature" });
  }

  const event = JSON.parse(rawBody);
  const status = event?.data?.status;
  const reference = event?.data?.reference;

  if (!reference) {
    return jsonResponse(400, { error: "Missing reference" });
  }

  if (event.event === "charge.success" && status === "success") {
    const { data: order, error } = await supabase
      .from("orders")
      .update({ payment_status: "paid" })
      .eq("payment_reference", reference)
      .select("*")
      .single();

    if (error) {
      console.error("Order update error:", error);
      return jsonResponse(500, { error: "Failed to update order" });
    }

    if (order?.customer_email && RESEND_API_KEY) {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "OSNW Clothing <orders@osnwclothing.com>",
          to: order.customer_email,
          subject: `OSNW Order ${reference} confirmed`,
          html: buildReceiptHtml(order as Record<string, any>),
        }),
      }).catch((err) => console.error("Resend error:", err));
    }
  }

  return jsonResponse(200, { ok: true });
});
