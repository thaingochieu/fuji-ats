/* Xác thực nhân viên qua Cloudflare Access (JWT RS256 trong header Cf-Access-Jwt-Assertion). */

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
let certCache = { team: "", at: 0, keys: [] };

const b64url = (s) => {
  const pad = s.length % 4 ? "=".repeat(4 - (s.length % 4)) : "";
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + pad);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};
const decodePart = (s) => JSON.parse(new TextDecoder().decode(b64url(s)));

async function getKeys(team, fetchImpl) {
  if (certCache.team === team && Date.now() - certCache.at < 3600_000 && certCache.keys.length) return certCache.keys;
  const res = await fetchImpl(`https://${team}/cdn-cgi/access/certs`);
  if (!res.ok) throw new Error("certs " + res.status);
  const { keys } = await res.json();
  certCache = { team, at: Date.now(), keys: keys || [] };
  return certCache.keys;
}

/* Trả email nếu JWT hợp lệ, ngược lại null. */
export async function verifyAccessJwt(token, { team, aud }, fetchImpl = fetch, now = Date.now()) {
  if (!token || !team || !aud) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  let header, claims;
  try { header = decodePart(parts[0]); claims = decodePart(parts[1]); } catch { return null; }
  if (header.alg !== "RS256") return null;

  const keys = await getKeys(team, fetchImpl);
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64url(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
  if (!valid) return null;

  const audList = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  const nowSec = Math.floor(now / 1000);
  if (!audList.includes(aud)) return null;
  if (claims.iss !== `https://${team}`) return null;
  if (typeof claims.exp !== "number" || claims.exp < nowSec) return null;
  if (typeof claims.nbf === "number" && claims.nbf > nowSec + 60) return null;
  return typeof claims.email === "string" ? claims.email : null;
}

/* Trả email nhân viên hoặc null. Trên localhost cho phép DEV_ADMIN_EMAIL (chỉ đặt trong .dev.vars). */
export async function adminEmail(request, env, fetchImpl = fetch) {
  const url = new URL(request.url);
  if (env.DEV_ADMIN_EMAIL && LOCAL_HOSTS.has(url.hostname)) return env.DEV_ADMIN_EMAIL;
  const token = request.headers.get("cf-access-jwt-assertion");
  try {
    return await verifyAccessJwt(token, { team: env.ACCESS_TEAM_DOMAIN, aud: env.ACCESS_AUD }, fetchImpl);
  } catch (e) {
    console.error("access verify failed", e.message);
    return null;
  }
}
