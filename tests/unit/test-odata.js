import assert from "node:assert";
import { assertGuid, assertIdentifier, odataStringLiteral, parseSelect } from "../../dist/odata.js";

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
console.log("✓ OData input escaping");
