import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// -----------------------
// ENVIRONMENT VARIABLES
// -----------------------
const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const paystackSecretKey = Deno.env.get("PAYSTACK_SECRET_KEY") ?? "";

const supabase = createClient(supabaseUrl, serviceRoleKey);

// -----------------------
// FIXED CORS HEADERS
// -----------------------
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// -----------------------
interface CheckoutPayload {
  user_id?: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  region: string;
  country: string;
  postalCode?: string;
  deliveryNotes?: string;
  items: unknown;
  totalAmount: number;
  discount_code?: string | null;
  discount_amount?: number | null;
}

// -----------------------
const jsonResponse = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

// -----------------------
serve(async (req) => {
  // Handle browser preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" });
  }

  let payload: CheckoutPayload;

  try {
    payload = await req.json();
  } catch {
    return jsonResponse(400, { error: "Invalid JSON body." });
  }

  // Validate required fields
  const required = [
    "customer_name",
    "customer_email",
    "customer_phone",
    "addressLine1",
    "city",
    "region",
    "country",
    "items",
    "totalAmount",
  ] as const;

  for (const f of required) {
    if (!payload[f]) {
      return jsonResponse(422, { error: `Missing field: ${f}` });
    }
  }

  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    return jsonResponse(422, { error: "Order items are required." });
  }

  if (payload.totalAmount <= 0) {
    return jsonResponse(422, { error: "Invalid totalAmount." });
  }

  const amountInKobo = Math.round(payload.totalAmount * 100);

  try {
    // --------------------------------------
    // PAYSTACK INITIALIZATION
    // --------------------------------------
    const initResp = await fetch(
      "https://api.paystack.co/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${paystackSecretKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: payload.customer_email,
          amount: amountInKobo,
          currency: "GHS",
          metadata: {
            customer_name: payload.customer_name,
            customer_phone: payload.customer_phone,
          },
        }),
      }
    );

    const initData = await initResp.json();

    if (!initResp.ok || !initData?.status) {
      console.error("Paystack init error:", initData);
      return jsonResponse(502, {
        error: "Unable to initialize Paystack payment.",
      });
    }

    const reference = initData.data.reference;
    const authorizationUrl = initData.data.authorization_url;

    // --------------------------------------
    // SAVE ORDER IN DATABASE
    // --------------------------------------
    const { error: insertError } = await supabase.from("orders").insert({
      user_id: payload.user_id ?? null,
      customer_name: payload.customer_name.trim(),
      customer_email: payload.customer_email.trim(),
      customer_phone: payload.customer_phone.trim(),
      address_line1: payload.addressLine1.trim(),
      address_line2: payload.addressLine2?.trim() ?? "",
      city: payload.city.trim(),
      region: payload.region.trim(),
      country: payload.country.trim(),
      postal_code: payload.postalCode?.trim() ?? "",
      delivery_notes: payload.deliveryNotes?.trim() ?? "",
      items: payload.items,
      total_amount: payload.totalAmount,
      discount_code: payload.discount_code ?? null,
      discount_amount: payload.discount_amount ?? 0,
      payment_status: "pending",
      fulfillment_status: "processing",   // 👈 OSNW side (new)
      paystack_reference: reference,      // make sure this matches your column
    });

    if (insertError) {
      console.error("Order Insert Error:", insertError);
      return jsonResponse(500, {
        error: "Database insert failed.",
        details: insertError,
      });
    }

    return jsonResponse(200, {
      authorization_url: authorizationUrl,
      reference,
    });
  } catch (err) {
    console.error("Unhandled checkout error:", err);
    return jsonResponse(500, { error: "Internal server error." });
  }
});
