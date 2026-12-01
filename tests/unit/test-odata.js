import assert from "node:assert";
import { assertGuid, assertIdentifier, odataStringLiteral, parseSelect, parseExpand, parseSkipToken } from "../../dist/odata.js";

assert.strictEqual(assertIdentifier("account", "entity set"), "account");
assert.throws(() => assertIdentifier("account')/x", "entity set"));
assert.throws(() => assertIdentifier("a,b", "column"));
assert.strictEqual(assertGuid("00000000-0000-0000-0000-000000000000"), "00000000-0000-0000-0000-000000000000");
assert.throws(() => assertGuid("1) or (1"));
assert.strictEqual(odataStringLiteral("o'brien"), "o''brien");
assert.strictEqual(odataStringLiteral("a&b"), "a%26b");
assert.deepStrictEqual(parseSelect("name, accountid"), ["name", "accountid"]);
assert.deepStrictEqual(parseSelect(["name", "accountid"]), ["name", "accountid"]);
assert.strictEqual(parseSelect(""), undefined);
assert.strictEqual(parseSelect(undefined), undefined);
assert.throws(() => parseSelect("name,a b"));
assert.strictEqual(parseExpand(""), undefined);
assert.strictEqual(parseExpand("primarycontactid"), "primarycontactid");
assert.ok(parseExpand("primarycontactid($select=fullname,emailaddress1)"));
assert.ok(parseExpand("a($select=x;$filter=name eq 'a;b)';$expand=b($select=y)),c"));
assert.throws(() => parseExpand("a)/b"));
assert.throws(() => parseExpand("a($select=x"));
assert.throws(() => parseExpand("a($bogus=1)"));
assert.throws(() => parseExpand("a($select=x y)"));
assert.throws(() => parseExpand("a/b"));
assert.strictEqual(parseSkipToken(""), undefined);
assert.strictEqual(parseSkipToken("<cookie pagenumber=\"2\"/>"), encodeURIComponent("<cookie pagenumber=\"2\"/>"));
assert.strictEqual(
  parseSkipToken("https://x.crm.dynamics.com/api/data/v9.2/accounts?$select=name&$skiptoken=%3Ccookie%20n%3D%222%22%2F%3E"),
  encodeURIComponent('<cookie n="2"/>')
);
assert.throws(() => parseSkipToken("https://x.crm.dynamics.com/api/data/v9.2/accounts?$select=name"));
console.log("✓ OData input escaping");
