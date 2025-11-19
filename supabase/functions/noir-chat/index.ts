// noir-chat
// Simple Noir AI scaffold. This function should forward the prompt to an AI model
// and return an empathetic, non-diagnostic reply. Hotline numbers restricted to Ghana.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const GH_HOTLINE_NUMBERS = [
  "+233260000000",
  "+233240000000",
  // replace with real Ghana hotline numbers
];

interface RequestBody {
  message: string;
}

serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  try {
    const body: RequestBody = await req.json();
    const { message } = body;

    if (!message) {
      return new Response(JSON.stringify({ error: "Missing message" }), { status: 400 });
    }

    // TODO: call external AI model/api. For the scaffold reply with a friendly response.
    const reply = `Hello — I'm Noir. I'm here to listen. Tell me more about what's on your mind.`;

    return new Response(JSON.stringify({ reply, hotlines: GH_HOTLINE_NUMBERS }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error(err);
    return new Response(JSON.stringify({ error: "Internal Error" }), { status: 500 });
  }
});
