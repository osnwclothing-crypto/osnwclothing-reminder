import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const resendApiKey = Deno.env.get("RESEND_API_KEY") ?? "";

const supabase = createClient(supabaseUrl, serviceRoleKey);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const jsonResponse = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

serve(async (req) => {
  // Allow manual call & cron call
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" });
  }

  try {
    // 1️⃣ Find orders that have been pending for 2+ days
    // and haven't been emailed in the last 24h
    const { data: orders, error } = await supabase
      .from("orders")
      .select(
        "id, customer_email, customer_name, total_amount, payment_status, fulfillment_status, created_at, last_status_email_at, paystack_reference"
      )
      .eq("payment_status", "pending")
      .lte(
        "created_at",
        new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
      );

    if (error) {
      console.error("Query error:", error);
      return jsonResponse(500, { error: "Failed to load orders." });
    }

    if (!orders || orders.length === 0) {
      return jsonResponse(200, { message: "No pending orders to remind." });
    }

    const now = new Date();

    const candidates = orders.filter((order: any) => {
      if (!order.last_status_email_at) return true;
      const last = new Date(order.last_status_email_at);
      const diffMs = now.getTime() - last.getTime();
      const diffHours = diffMs / (1000 * 60 * 60);
      return diffHours >= 24; // Only remind again after 24h
    });

    if (candidates.length === 0) {
      return jsonResponse(200, {
        message: "No orders need reminders (already emailed recently).",
      });
    }

    // 2️⃣ Send reminder emails via Resend
    const resendEndpoint = "https://api.resend.com/emails";

    for (const order of candidates) {
      const customerEmail = order.customer_email;
      const customerName = order.customer_name ?? "there";
      const reference = order.paystack_reference ?? order.id;
      const total = Number(order.total_amount || 0).toFixed(2);

      const html = `
        <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; padding: 24px;">
          <h2>We noticed your OSNW order is still pending</h2>
          <p>Hi ${customerName},</p>
          <p>
            You started an order on <strong>OSNW Clothing</strong>, but the payment hasn't been completed yet.
          </p>
          <p>
            <strong>Order reference:</strong> ${reference}<br/>
            <strong>Amount:</strong> GHS ${total}<br/>
            <strong>Status:</strong> Pending payment
          </p>
          <p>
            If this was intentional, you can safely ignore this email. Otherwise, you can complete your payment to secure your items.
          </p>
          <p style="margin-top: 24px; font-size: 12px; color: #666;">
            If you've already paid, please ignore this message – your payment may have just been confirmed.
          </p>
        </div>
      `;

      try {
        const emailResp = await fetch(resendEndpoint, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: "OSNW Clothing <no-reply@osnwclothing.com>",
            to: [customerEmail],
            subject: "Your OSNW order is still pending",
            html,
          }),
        });

        if (!emailResp.ok) {
          const body = await emailResp.text();
          console.error("Resend error:", body);
        } else {
          console.log("Reminder email sent to", customerEmail);
        }
      } catch (emailErr) {
        console.error("Email send error:", emailErr);
      }

      // 3️⃣ Update last_status_email_at
      const { error: updateError } = await supabase
        .from("orders")
        .update({ last_status_email_at: now.toISOString() })
        .eq("id", order.id);

      if (updateError) {
        console.error("Failed to update last_status_email_at:", updateError);
      }
    }

    return jsonResponse(200, {
      message: `Processed ${candidates.length} pending orders.`,
    });
  } catch (err) {
    console.error("Unhandled reminder error:", err);
    return jsonResponse(500, { error: "Internal server error." });
  }
});
