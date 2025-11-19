// send-verification-email
// Simple edge function template that sends verification emails via a Resend-like service.
// This is a scaffold; configure your Resend API key in env and implement actual send logic.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

interface RequestBody {
  email: string;
}

serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  try {
    const body: RequestBody = await req.json();
    const { email } = body;

    if (!email) {
      return new Response(JSON.stringify({ error: "Missing email" }), { status: 400 });
    }

    // Example: send a verification link via Resend or any email provider
    // TODO: implement actual Resend call; this is a placeholder response for scaffold

    // Optionally: record a verification token in a table and send link pointing to /verify?token=...

    return new Response(JSON.stringify({ ok: true, message: "Verification request queued" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error(err);
    return new Response(JSON.stringify({ error: "Internal Error" }), { status: 500 });
  }
});
