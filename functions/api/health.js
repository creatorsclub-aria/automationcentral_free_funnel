export async function onRequest(context) {
  const { env } = context;
  const out = {
    ok: true,
    hasKV: !!env.LEADS,
    hasR2: !!env.DOWNLOADS,
    hasSecret: !!env.DOWNLOAD_TOKEN_SECRET
  };
  return new Response(JSON.stringify(out, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}
