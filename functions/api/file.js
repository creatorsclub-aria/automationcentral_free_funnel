export async function onRequest(context) {
  const { request, env } = context;

  const url = new URL(request.url);
  const t = url.searchParams.get("t") || "";

  if (!t) return new Response("Missing token", { status: 400 });

  if (!env.DOWNLOAD_TOKEN_SECRET) {
    return new Response("Secret DOWNLOAD_TOKEN_SECRET is missing.", { status: 500 });
  }
  if (!env.DOWNLOADS) {
    return new Response("R2 binding DOWNLOADS is missing.", { status: 500 });
  }

  const ok = await verifyToken(t, env.DOWNLOAD_TOKEN_SECRET);
  if (!ok) return new Response("Invalid or expired token", { status: 403 });

  const key = "AutomationCentral_Free_Starter_Kit.zip";
  const obj = await env.DOWNLOADS.get(key);

  if (!obj) return new Response("File not found in R2", { status: 404 });

  const headers = new Headers();
  headers.set("content-type", "application/zip");
  headers.set("content-disposition", `attachment; filename="${key}"`);
  headers.set("cache-control", "no-store");

  return new Response(obj.body, { headers });
}

function base64urlToBytes(b64url) {
  const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((b64url.length + 3) % 4);
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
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

function base64url(bytes) {
  let str = btoa(String.fromCharCode(...new Uint8Array(bytes)));
  return str.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function verifyToken(token, secret) {
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;

  const sigBytes = await hmacSHA256(payload, secret);
  const expected = base64url(sigBytes);
  if (expected !== sig) return false;

  try {
    const payloadJson = new TextDecoder().decode(base64urlToBytes(payload));
    const obj = JSON.parse(payloadJson);
    const ts = Number(obj.ts || 0);
    if (!ts) return false;

    // 7 days
    const maxAgeMs = 7 * 24 * 60 * 60 * 1000;
    if (Date.now() - ts > maxAgeMs) return false;

    return true;
  } catch (e) {
    return false;
  }
}
