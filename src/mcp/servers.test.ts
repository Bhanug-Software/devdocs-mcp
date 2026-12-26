import { afterEach, describe, expect, it, vi } from "vitest";
import { context7Server, docmindServer, serverEnvironment } from "./servers.js";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("context7Server", () => {
  it("starts Context7 with npx", () => {
    const spec = context7Server();

    expect(spec.name).toBe("context7");
    expect(spec.command).toBe("npx");
    expect(spec.args).toEqual(["-y", "@upstash/context7-mcp"]);
  });

  it("passes the Context7 key only when one is set", () => {
    expect(context7Server().env).toEqual({});
    expect(context7Server("test-context7-key").env).toEqual({
      CONTEXT7_API_KEY: "test-context7-key",
    });
  });
});

describe("docmindServer", () => {
  it("starts DocMind's MCP server with uv, in the given folder", () => {
    const spec = docmindServer("/path/to/docmind");

    expect(spec.name).toBe("docmind");
    expect(spec.command).toBe("uv");
    expect(spec.args).toEqual([
      "--directory",
      "/path/to/docmind",
      "run",
      "python",
      "mcp_server.py",
    ]);
  });

  it("is quiet, so DocMind's logs don't fill the chat", () => {
    expect(docmindServer("/path/to/docmind").quiet).toBe(true);
  });
});

describe("serverEnvironment", () => {
  it("never passes the OpenAI key to a server", () => {
    vi.stubEnv("OPENAI_API_KEY", "secret-openai-key");

    for (const spec of [context7Server("test-context7-key"), docmindServer("/path/to/docmind")]) {
      const env = serverEnvironment(spec);

      expect(env.OPENAI_API_KEY).toBeUndefined();
      expect(Object.values(env)).not.toContain("secret-openai-key");
    }
  });
});
