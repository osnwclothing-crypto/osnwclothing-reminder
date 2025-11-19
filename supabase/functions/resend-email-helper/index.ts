// resend-email-helper
// Shared helper for sending emails via Resend (or any transactional provider).

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

interface RequestBody {
  to: string;
  subject: string;
  html?: string;
  text?: string;
}

serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  try {
    const body: RequestBody = await req.json();
    const { to, subject, html, text } = body;

    if (!to || !subject) {
      return new Response(JSON.stringify({ error: "Missing to or subject" }), { status: 400 });
    }

    // TODO: Implement actual Resend API call using RESEND_API_KEY env var.

    return new Response(JSON.stringify({ ok: true, message: "Email queued (scaffold)" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error(err);
    return new Response(JSON.stringify({ error: "Internal Error" }), { status: 500 });
  }
});
