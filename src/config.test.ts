import { afterEach, describe, expect, it, vi } from "vitest";
import { loadConfig } from "./config.js";

// Tests set their own environment variables, so the values in your real .env never matter.
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("loadConfig", () => {
  it("reads the OpenAI key from the environment", () => {
    vi.stubEnv("OPENAI_API_KEY", "test-openai-key");

    expect(loadConfig().openaiApiKey).toBe("test-openai-key");
  });

  it("throws a clear error when the OpenAI key is missing", () => {
    vi.stubEnv("OPENAI_API_KEY", "");

    expect(() => loadConfig()).toThrow(
      "Missing required environment variable OPENAI_API_KEY",
    );
  });

  it("uses gpt-5.4-mini when OPENAI_MODEL is not set", () => {
    vi.stubEnv("OPENAI_API_KEY", "test-openai-key");
    vi.stubEnv("OPENAI_MODEL", "");

    expect(loadConfig().openaiModel).toBe("gpt-5.4-mini");
  });

  it("uses OPENAI_MODEL when it is set", () => {
    vi.stubEnv("OPENAI_API_KEY", "test-openai-key");
    vi.stubEnv("OPENAI_MODEL", "gpt-5.5");

    expect(loadConfig().openaiModel).toBe("gpt-5.5");
  });

  it("leaves the Context7 key undefined when it is not set", () => {
    vi.stubEnv("OPENAI_API_KEY", "test-openai-key");
    vi.stubEnv("CONTEXT7_API_KEY", "");

    expect(loadConfig().context7ApiKey).toBeUndefined();
  });

  it("reads the Context7 key when it is set", () => {
    vi.stubEnv("OPENAI_API_KEY", "test-openai-key");
    vi.stubEnv("CONTEXT7_API_KEY", "test-context7-key");

    expect(loadConfig().context7ApiKey).toBe("test-context7-key");
  });

  it("leaves the DocMind folder undefined when it is not set", () => {
    vi.stubEnv("OPENAI_API_KEY", "test-openai-key");
    vi.stubEnv("DOCMIND_DIR", "");

    expect(loadConfig().docmindDir).toBeUndefined();
  });

  it("reads the DocMind folder when it is set", () => {
    vi.stubEnv("OPENAI_API_KEY", "test-openai-key");
    vi.stubEnv("DOCMIND_DIR", "/path/to/docmind");

    expect(loadConfig().docmindDir).toBe("/path/to/docmind");
  });
});
