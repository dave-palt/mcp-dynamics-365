const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;
const GUID = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

/** Validate a logical name / entity set name before putting it in a URL path. */
export function assertIdentifier(value: string, label: string): string {
  if (typeof value !== "string" || !IDENTIFIER.test(value)) {
    throw new Error(`Invalid ${label}: '${value}'`);
  }
  return value;
}

/** Validate a record id (GUID) before putting it in a URL path. */
export function assertGuid(value: string, label = "id"): string {
  if (typeof value !== "string" || !GUID.test(value)) {
    throw new Error(`Invalid ${label}: '${value}'`);
  }
  return value;
}

/** Escape a value for use inside an OData single-quoted string literal in a URL. */
export function odataStringLiteral(value: string): string {
  return encodeURIComponent(String(value).replace(/'/g, "''"));
}

/** Accept `select` as a comma-separated string or an array and return validated column names. */
export function parseSelect(select: string | string[] | undefined): string[] | undefined {
  if (select === undefined || select === null || select === "") return undefined;
  const columns = (Array.isArray(select) ? select : String(select).split(","))
    .map((c) => String(c).trim())
    .filter((c) => c.length > 0);
  return columns.length > 0 ? columns.map((c) => assertIdentifier(c, "column")) : undefined;
}

const EXPAND_OPTIONS = ["$select", "$filter", "$orderby", "$top", "$expand"];

/** Split on a separator, ignoring separators inside parentheses or single-quoted strings. */
function splitTopLevel(value: string, separator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let inQuote = false;
  let current = "";
  for (const ch of value) {
    if (ch === "'") inQuote = !inQuote;
    if (!inQuote) {
      if (ch === "(") depth++;
      if (ch === ")") depth--;
      if (depth < 0) throw new Error(`Invalid expand: unbalanced parentheses in '${value}'`);
      if (ch === separator && depth === 0) {
        parts.push(current);
        current = "";
        continue;
      }
    }
    current += ch;
  }
  if (depth !== 0 || inQuote) throw new Error(`Invalid expand: unbalanced parentheses or quotes in '${value}'`);
  parts.push(current);
  return parts;
}

function checkExpandItem(item: string): void {
  const trimmed = item.trim();
  const open = trimmed.indexOf("(");
  const name = open === -1 ? trimmed : trimmed.slice(0, open);
  assertIdentifier(name, "expand navigation property");
  if (open === -1) return;
  if (!trimmed.endsWith(")")) throw new Error(`Invalid expand: '${item}'`);
  for (const option of splitTopLevel(trimmed.slice(open + 1, -1), ";")) {
    const eq = option.indexOf("=");
    const key = option.slice(0, eq).trim();
    const value = option.slice(eq + 1).trim();
    if (eq === -1 || !EXPAND_OPTIONS.includes(key)) {
      throw new Error(`Invalid expand option: '${option}'`);
    }
    if (key === "$select") parseSelect(value);
    else if (key === "$top" && !/^\d+$/.test(value)) throw new Error(`Invalid expand $top: '${value}'`);
    else if (key === "$expand") checkExpandList(value);
  }
}

function checkExpandList(expand: string): void {
  for (const item of splitTopLevel(expand, ",")) checkExpandItem(item);
}

/**
 * Validate an `$expand` value (navigation properties with optional nested
 * $select/$filter/$orderby/$top/$expand options) and return it URL-encoded.
 */
export function parseExpand(expand: string | undefined): string | undefined {
  if (expand === undefined || expand === null || String(expand).trim() === "") return undefined;
  checkExpandList(String(expand));
  return encodeURIComponent(String(expand).trim());
}

/**
 * Accept either a raw `$skiptoken` or a full `@odata.nextLink` URL and return the
 * URL-encoded token to send back to Dataverse.
 */
export function parseSkipToken(token: string | undefined): string | undefined {
  if (token === undefined || token === null || String(token).trim() === "") return undefined;
  let raw = String(token).trim();
  if (/^https?:\/\//i.test(raw)) {
    const fromLink = new URL(raw).searchParams.get("$skiptoken");
    if (!fromLink) throw new Error("Invalid skiptoken: the link has no $skiptoken parameter");
    raw = fromLink;
  }
  if (raw.length > 8192) throw new Error("Invalid skiptoken: too long");
  return encodeURIComponent(raw);
}
