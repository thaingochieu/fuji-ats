const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/* Kiểm tra token Turnstile ở server. fetchImpl để thay trong test. */
export async function verifyTurnstile(token, secret, ip, fetchImpl = fetch) {
  if (!secret) return { ok: false, reason: "not-configured" };
  if (typeof token !== "string" || !token || token.length > 2048) return { ok: false, reason: "missing-token" };
  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token);
  if (ip) form.append("remoteip", ip);
  try {
    const res = await fetchImpl(VERIFY_URL, { method: "POST", body: form });
    const data = await res.json();
    return data.success ? { ok: true } : { ok: false, reason: "rejected" };
  } catch {
    return { ok: false, reason: "unreachable" };
  }
}
