import { describe, expect, it } from "vitest";
import { detect, generate } from "./dev-utils";

describe("dev utils", () => {
  it("generates the requested number of UUIDs", async () => {
    const result = await generate("uuid", "5", "");
    expect(result.lines).toHaveLength(5);
    for (const line of result.lines)
      expect(line).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it("refuses out-of-range counts", async () => {
    await expect(generate("uuid", "0", "")).rejects.toThrow(/between 1 and 100/);
    await expect(generate("uuid", "101", "")).rejects.toThrow(/between 1 and 100/);
    await expect(generate("uuid", "x", "")).rejects.toThrow(/between 1 and 100/);
  });

  it("generates 32-character alphanumeric keys", async () => {
    const result = await generate("key", "3", "");
    expect(result.lines).toHaveLength(3);
    for (const line of result.lines) expect(line).toMatch(/^[A-Za-z0-9]{32}$/);
  });

  it("encodes and decodes base64 by detection", async () => {
    expect((await generate("base64", "", "hello")).lines[0]).toBe("aGVsbG8=");
    expect((await generate("base64", "", "aGVsbG8=")).lines[0]).toBe("hello");
  });

  it("requires text for base64", async () => {
    await expect(generate("base64", "", "  ")).rejects.toThrow(/Enter text/);
  });

  it("percent-encodes and decodes URLs", async () => {
    expect((await generate("url", "", "a b&c=d")).lines[0]).toBe("a%20b%26c%3Dd");
    expect((await generate("url", "", "a%20b%26c%3Dd")).lines[0]).toBe("a b&c=d");
  });

  it("hashes text with four SHA algorithms", async () => {
    const result = await generate("hash", "", "abc");
    expect(result.lines).toHaveLength(4);
    expect(result.lines[1]).toBe(
      "SHA-256: ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
    for (const line of result.lines) expect(line).toMatch(/^SHA-\d+: [0-9a-f]+$/);
  });

  it("refuses to hash empty input", async () => {
    await expect(generate("hash", "", "")).rejects.toThrow(/Enter text/);
  });

  it("decodes JWT header and payload", async () => {
    const token = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.sig";
    const result = await generate("jwt", "", token);
    expect(result.lines[0]).toContain('"alg"');
    expect(result.lines[1]).toContain('"sub"');
  });

  it("rejects malformed JWTs", async () => {
    await expect(generate("jwt", "", "abc")).rejects.toThrow(/three dot-separated/);
    await expect(generate("jwt", "", "a.b")).rejects.toThrow(/three dot-separated/);
  });

  it("honours the chosen key length independently of the count", async () => {
    const result = await generate("key", "16", "", 64);
    expect(result.lines).toHaveLength(16);
    for (const line of result.lines) expect(line).toMatch(/^[A-Za-z0-9]{64}$/);
    const fallback = await generate("key", "2", "", 7);
    expect(fallback.lines[0]).toHaveLength(32);
  });

  it("round-trips Unicode through base64", async () => {
    const encoded = (await generate("base64", "", "héllo ✓ 世界")).lines[0];
    expect(encoded).toBe("aMOpbGxvIOKckyDkuJbnlYw=");
    expect((await generate("base64", "", encoded)).lines[0]).toBe("héllo ✓ 世界");
  });

  it("encodes plain words that only look like base64", async () => {
    const result = await generate("base64", "", "test");
    expect(result.label).toBe("Encoded");
    expect(result.lines[0]).toBe("dGVzdA==");
  });

  it("decodes base64url without padding", async () => {
    expect((await generate("base64", "", "aGk_Pz8")).lines[0]).toBe("hi???");
  });

  it("decodes Unicode JWT claims, strips Bearer and reports expiry", async () => {
    const part = (value: object) =>
      Buffer.from(JSON.stringify(value)).toString("base64url");
    const token = `Bearer ${part({ alg: "none" })}.${part({ name: "Zoë", exp: 1 })}.`;
    const result = await generate("jwt", "", token);
    expect(result.labeled).toBe(true);
    expect(result.lines[1]).toContain("Zoë");
    expect(result.label).toMatch(/^Expired/);
    expect(result.lines.some((line) => line.startsWith("expires: 1970-01-01T00:00:01.000Z"))).toBe(true);
  });

  it("explains which JWT section is broken", async () => {
    await expect(generate("jwt", "", "eyJhbGciOiJub25lIn0.@@@.x")).rejects.toThrow(/payload is not valid/);
    await expect(generate("jwt", "", "eyJhbGciOiJub25lIn0.WzFd.x")).rejects.toThrow(/payload is not a JSON object/);
  });

  it("formats minified JSON and minifies formatted JSON", async () => {
    const pretty = await generate("json", "", '{"a":1,"b":[true]}');
    expect(pretty.label).toMatch(/formatted/);
    expect(pretty.lines[0]).toBe('{\n  "a": 1,\n  "b": [\n    true\n  ]\n}');
    const minified = await generate("json", "", pretty.lines[0]);
    expect(minified.lines[0]).toBe('{"a":1,"b":[true]}');
  });

  it("reports invalid JSON", async () => {
    await expect(generate("json", "", "{a:1}")).rejects.toThrow(/Invalid JSON/);
  });

  it("converts Unix seconds, milliseconds and ISO dates", async () => {
    const seconds = await generate("time", "", "1735689600");
    expect(seconds.lines).toContain("ISO 8601 (UTC): 2025-01-01T00:00:00.000Z");
    const ms = await generate("time", "", "1735689600000");
    expect(ms.lines[0]).toBe("unix seconds: 1735689600");
    const iso = await generate("time", "", "2025-01-01T00:00:00Z");
    expect(iso.lines[1]).toBe("unix ms: 1735689600000");
  });

  it("uses the current time when the timestamp input is empty", async () => {
    const result = await generate("time", "", "");
    expect(result.label).toBe("Current time");
    const seconds = Number(result.lines[0].split(": ")[1]);
    expect(Math.abs(seconds - Date.now() / 1000)).toBeLessThan(5);
  });

  it("rejects unparseable dates", async () => {
    await expect(generate("time", "", "not a date")).rejects.toThrow(/Unix timestamp/);
  });

  it("converts identifiers between naming cases", async () => {
    const result = await generate("case", "", "parseHTTPResponse body-size");
    expect(result.lines).toEqual([
      "camelCase: parseHttpResponseBodySize",
      "PascalCase: ParseHttpResponseBodySize",
      "snake_case: parse_http_response_body_size",
      "kebab-case: parse-http-response-body-size",
      "CONSTANT_CASE: PARSE_HTTP_RESPONSE_BODY_SIZE",
      "Title Case: Parse Http Response Body Size",
    ]);
    await expect(generate("case", "", "!!!")).rejects.toThrow(/letters or numbers/);
  });
});

describe("detect", () => {
  it("recognises pasted formats", () => {
    expect(detect("eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.sig")).toBe("jwt");
    expect(detect("Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.sig")).toBe("jwt");
    expect(detect('{"ok": true}')).toBe("json");
    expect(detect("[1, 2]")).toBe("json");
    expect(detect("1735689600")).toBe("time");
    expect(detect("1735689600000")).toBe("time");
    expect(detect("a%20b%26c")).toBe("url");
    expect(detect("aGVsbG8gd29ybGQ=")).toBe("base64");
  });

  it("stays quiet for ordinary text", () => {
    expect(detect("")).toBeNull();
    expect(detect("hello world")).toBeNull();
    expect(detect("{not json")).toBeNull();
    expect(detect("password")).toBeNull();
  });
});
