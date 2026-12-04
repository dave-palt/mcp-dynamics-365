import assert from "node:assert";
import http from "node:http";
import { generateKeyPairSync } from "node:crypto";
import jwt from "jsonwebtoken";
import { validateAccessToken } from "../../dist/auth/token-validator.js";

const makeKey = () => generateKeyPairSync("rsa", { modulusLength: 2048 });
const good = makeKey();
const other = makeKey();
const kid = "test-key";
const jwk = { ...good.publicKey.export({ format: "jwk" }), kid, use: "sig", alg: "RS256" };

const server = http.createServer((_, res) => {
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify({ keys: [jwk] }));
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const jwksUri = `http://127.0.0.1:${server.address().port}/jwks`;

const sign = (key, opts = {}) =>
  jwt.sign({ sub: "u1" }, key.privateKey, { algorithm: "RS256", keyid: kid, audience: "api://test", expiresIn: 60, ...opts });
const check = (token, extra = {}) => validateAccessToken(token, "jwt", { jwksUri, expectedAudience: "api://test", ...extra });

try {
  const ok = await check(sign(good));
  assert.strictEqual(ok.valid, true, ok.reason);
  assert.strictEqual(ok.payload.sub, "u1");

  assert.strictEqual((await check(sign(good, { keyid: "unknown" }))).valid, false);
  assert.strictEqual((await check(sign(other))).valid, false);
  assert.strictEqual((await check(sign(good, { audience: "api://other" }))).valid, false);
  assert.strictEqual((await check(sign(good, { expiresIn: -10 }))).valid, false);
  assert.strictEqual((await check("not-a-jwt")).valid, false);
  console.log("✓ JWT validation with built-in JWK import");
} finally {
  server.close();
}
