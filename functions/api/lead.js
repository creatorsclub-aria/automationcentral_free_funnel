export async function onRequest(context) {
  const { request, env } = context;

  if (request.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  let body = {};
  try {
    const ct = request.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      body = await request.json();
    } else if (ct.includes("application/x-www-form-urlencoded") || ct.includes("multipart/form-data")) {
      const form = await request.formData();
      body = Object.fromEntries(form.entries());
    }
  } catch (e) {}

  const email = (body.email || "").toString().trim().toLowerCase();
  const role = (body.role || "").toString().trim().slice(0, 40);
  const first = (body.first || "").toString().trim().slice(0, 60);

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ ok: false, error: "Enter a valid email address." }, 400);
  }

  if (!env.LEADS) {
    return json({ ok: false, error: "KV binding LEADS is missing. Bind a KV namespace in Cloudflare Pages." }, 500);
  }
  if (!env.DOWNLOAD_TOKEN_SECRET) {
    return json({ ok: false, error: "Secret DOWNLOAD_TOKEN_SECRET is missing. Add it in Cloudflare Pages env vars." }, 500);
  }

  const ua = request.headers.get("user-agent") || "";
  const ip = request.headers.get("cf-connecting-ip") || "";
  const ts = Date.now();
  const id = crypto.randomUUID();
  const record = { id, email, role, first, ts, ua, ip };

  await env.LEADS.put(`lead:${ts}:${id}`, JSON.stringify(record));

  const token = await makeToken({ e: email, ts, n: id }, env.DOWNLOAD_TOKEN_SECRET);
  return json({ ok: true, redirect: `/download/?t=${encodeURIComponent(token)}` }, 200);
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}

function base64url(bytes) {
  let str = btoa(String.fromCharCode(...new Uint8Array(bytes)));
  return str.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function hmacSHA256(message, secret) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return crypto.subtle.sign("HMAC", key, enc.encode(message));
}

async function makeToken(payloadObj, secret) {
  const payload = base64url(new TextEncoder().encode(JSON.stringify(payloadObj)));
  const sigBytes = await hmacSHA256(payload, secret);
  const sig = base64url(sigBytes);
  return `${payload}.${sig}`;
}
