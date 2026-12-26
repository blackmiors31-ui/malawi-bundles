// Creates an unpaid service order draft. It does not charge, transfer funds,
// or contact TNM/Airtel. Fulfilment remains disabled until approved provider APIs exist.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("ALLOWED_ORIGIN") ?? "https://blackmiors31-ui.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function reply(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return reply(405, { error: "Method not allowed" });

  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return reply(401, { error: "Sign in is required." });

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return reply(503, { error: "The order service is not configured." });
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: authError } = await authClient.auth.getUser();
  if (authError || !userData.user) return reply(401, { error: "Your session is invalid or expired." });

  let input: { catalog_item_id?: unknown; recipient_msisdn?: unknown; idempotency_key?: unknown };
  try { input = await request.json(); } catch { return reply(400, { error: "A valid JSON body is required." }); }

  const catalogId = typeof input.catalog_item_id === "string" ? input.catalog_item_id : "";
  const recipientRaw = typeof input.recipient_msisdn === "string" ? input.recipient_msisdn.replace(/[\s()-]/g, "") : "";
  const idempotencyKey = typeof input.idempotency_key === "string" ? input.idempotency_key : "";
  if (!/^[0-9a-f-]{36}$/i.test(catalogId)) return reply(400, { error: "A valid catalogue item is required." });
  if (!/^(?:\+?265)?0?[789][0-9]{8}$/.test(recipientRaw)) return reply(400, { error: "Enter a valid Malawi mobile number." });
  if (!/^[A-Za-z0-9_-]{16,80}$/.test(idempotencyKey)) return reply(400, { error: "A valid idempotency key is required." });

  const recipient = recipientRaw.startsWith("+265") ? recipientRaw :
    recipientRaw.startsWith("265") ? "+" + recipientRaw :
    recipientRaw.startsWith("0") ? "+265" + recipientRaw.slice(1) : "+265" + recipientRaw;

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: existing } = await adminClient.from("service_orders")
    .select("id,user_id,status,amount_mwk,provider,service_type,recipient_msisdn,created_at")
    .eq("idempotency_key", idempotencyKey).maybeSingle();
  if (existing) {
    if (existing.user_id !== userData.user.id) return reply(409, { error: "Idempotency key already used." });
    return reply(200, { order: existing, replayed: true, message: "Existing unpaid order draft returned." });
  }

  const { data: item, error: itemError } = await adminClient.from("service_catalog")
    .select("id,provider,service_type,name,amount_mwk,is_active")
    .eq("id", catalogId).eq("is_active", true).maybeSingle();
  if (itemError || !item) return reply(404, { error: "This service is not currently available." });

  const { data: order, error: insertError } = await adminClient.from("service_orders").insert({
    user_id: userData.user.id,
    catalog_item_id: item.id,
    provider: item.provider,
    service_type: item.service_type,
    recipient_msisdn: recipient,
    amount_mwk: item.amount_mwk,
    status: "PENDING",
    idempotency_key: idempotencyKey,
    metadata: { catalogue_name: item.name, stage: "unpaid_draft" },
  }).select("id,status,amount_mwk,provider,service_type,recipient_msisdn,created_at").single();

  if (insertError) {
    if (insertError.code === "23505") {
      const { data: retry } = await adminClient.from("service_orders")
        .select("id,user_id,status,amount_mwk,provider,service_type,recipient_msisdn,created_at")
        .eq("idempotency_key", idempotencyKey).maybeSingle();
      if (retry?.user_id === userData.user.id) return reply(200, { order: retry, replayed: true });
      return reply(409, { error: "This request has already been processed." });
    }
    console.error("Order draft insert failed:", insertError.message);
    return reply(500, { error: "Could not create the order draft." });
  }

  return reply(201, {
    order,
    message: "Unpaid order draft created. No money has been collected and no bundle has been delivered.",
    payment_enabled: false,
    fulfilment_enabled: false,
  });
});
