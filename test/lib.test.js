import { describe, it, expect } from "vitest";
import { toCsv } from "../src/lib/csv.js";
import { buildMime, notificationText } from "../src/lib/notify.js";
import { verifyTurnstile } from "../src/lib/turnstile.js";
import { verifyAccessJwt } from "../src/lib/access.js";

describe("toCsv", () => {
  it("adds a BOM, quotes commas and blocks formulas", () => {
    const out = toCsv(["a", "b"], [["=HYPERLINK(1)", "x, y"], ["-1", 'say "hi"']]);
    expect(out.startsWith("﻿")).toBe(true);
    expect(out).toContain("'=HYPERLINK(1)");
    expect(out).toContain('"x, y"');
    expect(out).toContain("'-1");
    expect(out).toContain('"say ""hi"""');
  });
});

describe("notification email", () => {
  it("encodes Vietnamese subject and body and strips header newlines", () => {
    const text = notificationText({ type: "quote", code: "FAABC123", name: "Lê Thị D", phone: "0942439222", payload: { note: "Hố thang 1,6 m" } }, "https://x/admin/#FAABC123");
    expect(text).toContain("Mã: FAABC123");
    const raw = buildMime({ from: "web@fuji.vn", to: "a@b.vn\r\nBcc: evil@x", subject: "Yêu cầu", text });
    expect(raw).toMatch(/^Subject: =\?UTF-8\?B\?/m);
    expect(raw).not.toMatch(/^Bcc:/m);
    const body = raw.split("\r\n\r\n")[1].replace(/\r\n/g, "");
    expect(new TextDecoder().decode(Uint8Array.from(atob(body), (c) => c.charCodeAt(0)))).toBe(text);
  });
});

describe("verifyTurnstile", () => {
  const fake = (success) => async () => ({ json: async () => ({ success }) });
  it("passes and fails according to siteverify", async () => {
    expect((await verifyTurnstile("tok", "secret", "1.1.1.1", fake(true))).ok).toBe(true);
    expect((await verifyTurnstile("tok", "secret", "", fake(false))).reason).toBe("rejected");
  });
  it("rejects missing token and missing secret without calling out", async () => {
    const boom = async () => { throw new Error("should not call"); };
    expect((await verifyTurnstile("", "secret", "", boom)).reason).toBe("missing-token");
    expect((await verifyTurnstile("tok", "", "", boom)).reason).toBe("not-configured");
  });
});

describe("verifyAccessJwt", async () => {
  const team = "fuji.cloudflareaccess.com", aud = "aud-123";
  const pair = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const jwk = { ...(await crypto.subtle.exportKey("jwk", pair.publicKey)), kid: "k1" };
  const certs = async () => ({ ok: true, json: async () => ({ keys: [jwk] }) });
  const b64u = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const enc = (o) => b64u(new TextEncoder().encode(JSON.stringify(o)));
  const sign = async (claims, key = pair.privateKey) => {
    const head = enc({ alg: "RS256", kid: "k1" }) + "." + enc(claims);
    const sig = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(head)));
    return head + "." + b64u(sig);
  };
  const now = Math.floor(Date.now() / 1000);
  const good = { aud: [aud], iss: `https://${team}`, exp: now + 600, email: "staff@fuji.vn" };

  it("returns the email for a valid token", async () => {
    expect(await verifyAccessJwt(await sign(good), { team, aud }, certs)).toBe("staff@fuji.vn");
  });
  it("rejects wrong audience, issuer, expiry and signature", async () => {
    expect(await verifyAccessJwt(await sign({ ...good, aud: ["other"] }), { team, aud }, certs)).toBeNull();
    expect(await verifyAccessJwt(await sign({ ...good, iss: "https://evil" }), { team, aud }, certs)).toBeNull();
    expect(await verifyAccessJwt(await sign({ ...good, exp: now - 10 }), { team, aud }, certs)).toBeNull();
    const other = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign"]);
    expect(await verifyAccessJwt(await sign(good, other.privateKey), { team, aud }, certs)).toBeNull();
  });
  it("rejects when Access is not configured", async () => {
    expect(await verifyAccessJwt(await sign(good), { team: "", aud: "" }, certs)).toBeNull();
  });
});
