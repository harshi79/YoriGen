import { describe, expect, it } from "vitest";
import { generate } from "./dev-utils";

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
});
