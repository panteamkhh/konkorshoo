import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const MERCHANT_ID = Deno.env.get("ZARINPAL_MERCHANT_ID")!;
const SANDBOX = (Deno.env.get("ZARINPAL_SANDBOX") ?? "true") === "true";
const SITE_URL = Deno.env.get("SITE_URL") ?? "http://localhost";
const CALLBACK_URL = Deno.env.get("ZARINPAL_CALLBACK_URL")!;

const ZP_BASE = SANDBOX
  ? "https://sandbox.zarinpal.com/pg"
  : "https://payment.zarinpal.com/pg";

const admin = createClient(SUPABASE_URL, SERVICE_ROLE, {
  auth: { persistSession: false },
});

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...cors },
  });
}

async function getUser(req: Request) {
  const auth = req.headers.get("authorization") ?? "";
  const token = auth.replace("Bearer ", "");
  if (!token) return null;
  const client = createClient(SUPABASE_URL, ANON_KEY);
  const { data, error } = await client.auth.getUser(token);
  if (error) return null;
  return data.user;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  const url = new URL(req.url);

  if (req.method === "GET" && url.searchParams.has("Authority")) {
    return handleCallback(url);
  }

  if (req.method === "POST") {
    const user = await getUser(req);
    if (!user) return json({ error: "unauthorized" }, 401);
    return handleCreate(req, user.id);
  }

  return json({ error: "not found" }, 404);
});

async function handleCreate(req: Request, userId: string) {
  const body = await req.json().catch(() => ({}));
  const planCode = body.plan_code as string | undefined;
  if (!planCode) return json({ error: "plan_code required" }, 400);

  const { data: plan, error: planErr } = await admin
    .from("plans")
    .select("code, price_toman, duration_days")
    .eq("code", planCode)
    .eq("is_active", true)
    .single();

  if (planErr || !plan) return json({ error: "plan not found" }, 404);

  const { data: payment, error: payErr } = await admin
    .from("payments")
    .insert({
      profile_id: userId,
      plan_code: plan.code,
      amount_toman: plan.price_toman,
      gateway: "zarinpal",
      status: "created",
    })
    .select("id")
    .single();

  if (payErr || !payment) return json({ error: "could not create payment" }, 500);

  const res = await fetch(`${ZP_BASE}/v4/payment/request.json`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      merchant_id: MERCHANT_ID,
      amount: plan.price_toman * 10,
      callback_url: `${CALLBACK_URL}?payment_id=${payment.id}`,
      description: `خرید اشتراک ${plan.code}`,
      metadata: { user_id: userId },
    }),
  });

  const payload = await res.json();
  const authority = payload?.data?.authority;
  if (!authority) return json({ error: "zarinpal request failed", detail: payload }, 502);

  await admin
    .from("payments")
    .update({ authority })
    .eq("id", payment.id);

  return json({
    payment_url: `${ZP_BASE}/StartPay/${authority}`,
    payment_id: payment.id,
  });
}

async function handleCallback(url: URL) {
  const authority = url.searchParams.get("Authority") ?? "";
  const status = url.searchParams.get("Status") ?? "";
  const paymentId = url.searchParams.get("payment_id") ?? "";

  const redirect = (state: string) =>
    Response.redirect(`${SITE_URL}/?payment=${state}`, 303);

  if (!authority || status !== "OK" || !paymentId) {
    await admin.from("payments").update({ status: "failed" }).eq("id", paymentId);
    return redirect("failed");
  }

  const { data: payment } = await admin
    .from("payments")
    .select("id, profile_id, plan_code, amount_toman, status")
    .eq("id", paymentId)
    .single();

  if (!payment) return redirect("error");
  if (payment.status === "verified") return redirect("already");

  const res = await fetch(`${ZP_BASE}/v4/payment/verify.json`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      merchant_id: MERCHANT_ID,
      amount: payment.amount_toman * 10,
      authority,
    }),
  });

  const payload = await res.json();
  const ok = payload?.data?.code === 100 || payload?.data?.code === 101;

  if (!ok) {
    await admin.from("payments").update({ status: "failed" }).eq("id", payment.id);
    return redirect("failed");
  }

  await admin
    .from("payments")
    .update({
      status: "verified",
      ref_id: String(payload.data.ref_id ?? ""),
      verified_at: new Date().toISOString(),
    })
    .eq("id", payment.id);

  const { data: plan } = await admin
    .from("plans")
    .select("duration_days")
    .eq("code", payment.plan_code)
    .single();

  const now = new Date();
  const ends = new Date(now.getTime() + (plan?.duration_days ?? 30) * 86400000);

  await admin.from("subscriptions").insert({
    profile_id: payment.profile_id,
    plan_code: payment.plan_code,
    status: "active",
    starts_at: now.toISOString(),
    ends_at: ends.toISOString(),
  });

  return redirect("success");
}
