// assign-role
// Called after signup to assign the default role for a new user. Should be deployed as an edge function

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.26.0/dist/module/index.js";

interface RequestBody {
  user_id: string;
  role: string;
}

serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  try {
    const body: RequestBody = await req.json();
    const { user_id, role } = body;

    if (!user_id || !role) {
      return new Response(JSON.stringify({ error: "Missing user_id or role" }), { status: 400 });
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { error } = await supabaseAdmin
      .from("user_roles")
      .insert({ user_id, role })
      .select();

    if (error) {
      console.error("assign-role error", error);
      return new Response(JSON.stringify({ error: error.message }), { status: 500 });
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error(err);
    return new Response(JSON.stringify({ error: "Internal Error" }), { status: 500 });
  }
});
