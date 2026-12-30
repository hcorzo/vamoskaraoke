function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function usageFromRequest(request) {
  const cf = request.cf ?? {};
  return {
    country: typeof cf.country === "string" ? cf.country : null,
    region: typeof cf.region === "string" ? cf.region : null,
  };
}

async function ipHash(request) {
  const ip = request.headers.get("CF-Connecting-IP") || "";
  if (!ip) {
    return null;
  }
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip));
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
}

async function callRpc(env, name, body) {
  const url = env.VITE_SUPABASE_URL || env.SUPABASE_URL;
  const key = env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    return json({ error: "missing supabase env" }, 500);
  }

  const response = await fetch(`${url}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: {
      apikey: key,
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  return new Response(text, {
    status: response.status,
    headers: { "content-type": "application/json" },
  });
}

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid json" }, 400);
  }

  const location = usageFromRequest(request);
  const source = body.source === "share_link" ? "share_link" : "typed_code";
  return callRpc(env, "join_party", {
    p_code: body.code ?? "",
    p_display_name: body.displayName ?? "",
    p_client_key: body.clientKey ?? null,
    p_website: body.website ?? "",
    p_locale: body.locale ?? null,
    p_country: location.country,
    p_region: location.region,
    p_device: body.device ?? null,
    p_timezone: body.timezone ?? null,
    p_source: source,
    p_ip_hash: await ipHash(request),
  });
}
