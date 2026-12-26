// Creates an authenticated unpaid bundle order draft.
// This endpoint never charges a customer or contacts TNM/Airtel.
// Real payment and fulfilment remain disabled pending provider agreements.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://blackmiors31-ui.github.io",
  "https://malawi-bundles-web-production.up.railway.app",
  ...(Deno.env.get("ALLOWED_ORIGINS") ?? "").split(",").map((value) => value.trim()).filter(Boolean),
]);

function corsHeaders(request: Request) {
  const origin = request.headers.get("Origin") ?? "";
  return {
    "Access-Control-Allow-Origin": allowedOrigins.has(origin) ? origin : "null",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
    "Content-Type": "application/json",
  };
}

function reply(status: number, body: Record<string, unknown>, request: Request) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders(request) });
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(request) });
  if (request.method !== "POST") return reply(405, { error: "Method not allowed" }, request);

  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return reply(401, { error: "Sign in is required." }, request);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return reply(503, { error: "The order service is not configured." }, request);
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: authError } = await authClient.auth.getUser();
  if (authError || !userData.user) return reply(401, { error: "Your session is invalid or expired." }, request);

  let input: { bundle_id?: unknown; recipient_msisdn?: unknown; idempotency_key?: unknown };
  try { input = await request.json(); } catch { return reply(400, { error: "A valid JSON body is required." }, request); }

  const bundleId = typeof input.bundle_id === "string" ? input.bundle_id : "";
  const recipientRaw = typeof input.recipient_msisdn === "string" ? input.recipient_msisdn.replace(/[\\s()-]/g, "") : "";
  const idempotencyKey = typeof input.idempotency_key === "string" ? input.idempotency_key : "";
  if (!/^[0-9a-f-]{36}$/i.test(bundleId)) return reply(400, { error: "A valid bundle is required." }, request);
  if (!/^(?:\\+?265)?0?[789][0-9]{8}$/.test(recipientRaw)) return reply(400, { error: "Enter a valid Malawi mobile number." }, request);
  if (!/^[A-Za-z0-9_-]{16,80}$/.test(idempotencyKey)) return reply(400, { error: "A valid idempotency key is required." }, request);

  const recipient = recipientRaw.startsWith("+265") ? recipientRaw :
    recipientRaw.startsWith("265") ? "+" + recipientRaw :
    recipientRaw.startsWith("0") ? "+265" + recipientRaw.slice(1) : "+265" + recipientRaw;

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: existing } = await adminClient.from("bundle_orders")
    .select("id,user_id,status,amount_mwk,provider,recipient_msisdn,created_at")
    .eq("idempotency_key", idempotencyKey).maybeSingle();
  if (existing) {
    if (existing.user_id !== userData.user.id) return reply(409, { error: "Idempotency key already used." }, request);
    return reply(200, { order: existing, replayed: true, message: "Existing unpaid order draft returned." }, request);
  }

  const { data: bundle, error: bundleError } = await adminClient.from("bundle_catalog")
    .select("id,provider,name,price_mwk,active")
    .eq("id", bundleId).eq("active", true).maybeSingle();
  if (bundleError || !bundle) return reply(404, { error: "This bundle is not currently available." }, request);

  const { data: order, error: insertError } = await adminClient.from("bundle_orders").insert({
    user_id: userData.user.id,
    bundle_id: bundle.id,
    recipient_msisdn: recipient,
    provider: bundle.provider,
    amount_mwk: bundle.price_mwk,
    status: "awaiting_payment",
    idempotency_key: idempotencyKey,
  }).select("id,status,amount_mwk,provider,recipient_msisdn,created_at").single();

  if (insertError) {
    if (insertError.code === "23505") {
      const { data: retry } = await adminClient.from("bundle_orders")
        .select("id,user_id,status,amount_mwk,provider,recipient_msisdn,created_at")
        .eq("idempotency_key", idempotencyKey).maybeSingle();
      if (retry?.user_id === userData.user.id) return reply(200, { order: retry, replayed: true }, request);
      return reply(409, { error: "This request has already been processed." }, request);
    }
    console.error("Bundle order draft insert failed:", insertError.message);
    return reply(500, { error: "Could not create the order draft." }, request);
  }

  return reply(201, {
    order,
    message: "Unpaid bundle order draft created. No money has been collected and no bundle has been delivered.",
    payment_enabled: false,
    fulfilment_enabled: false,
  }, request);
});
