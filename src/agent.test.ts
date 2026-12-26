import type OpenAI from "openai";
import type { FunctionTool } from "openai/resources/responses/responses";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Agent } from "./agent.js";

// ---------- Fakes ----------
// The agent receives its OpenAI and MCP clients from outside (dependency injection),
// so tests can pass fakes: no internet, no cost, and the same result every time.

/** A fake OpenAI reply that contains only a text answer. */
function textReply(id: string, text: string) {
  return { id, output: [{ type: "message" }], output_text: text };
}

/** A fake OpenAI reply that asks for one or more tools. */
function toolReply(id: string, calls: Array<{ callId: string; name: string; args: object }>) {
  return {
    id,
    output: calls.map((call) => ({
      type: "function_call",
      call_id: call.callId,
      name: call.name,
      arguments: JSON.stringify(call.args),
    })),
    output_text: "",
  };
}

/** A fake MCP tool result with one text part. */
function mcpText(text: string) {
  return { content: [{ type: "text", text }] };
}

const TOOLS: FunctionTool[] = [
  { type: "function", name: "resolve-library-id", parameters: {}, strict: false },
  { type: "function", name: "query-docs", parameters: {}, strict: false },
];

function createAgent() {
  const create = vi.fn();
  const callTool = vi.fn();

  const agent = new Agent({
    openai: { responses: { create } } as unknown as OpenAI,
    mcp: { callTool },
    model: "test-model",
    instructions: "test instructions",
    tools: TOOLS,
  });

  return { agent, create, callTool };
}

// ---------- Tests ----------

beforeEach(() => {
  // The agent prints a line per tool call; keep the test output clean.
  vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Agent.ask", () => {
  it("returns the answer directly when the model needs no tools", async () => {
    const { agent, create, callTool } = createAgent();
    create.mockResolvedValueOnce(textReply("resp_1", "4"));

    const answer = await agent.ask("What is 2 + 2?");

    expect(answer).toBe("4");
    expect(create).toHaveBeenCalledTimes(1);
    expect(callTool).not.toHaveBeenCalled();
  });

  it("sends the question, model, instructions and tools in the first call", async () => {
    const { agent, create } = createAgent();
    create.mockResolvedValueOnce(textReply("resp_1", "answer"));

    await agent.ask("How do I add middleware in Next.js?");

    expect(create).toHaveBeenCalledWith({
      model: "test-model",
      instructions: "test instructions",
      tools: TOOLS,
      input: "How do I add middleware in Next.js?",
      previous_response_id: undefined,
    });
  });

  it("runs the requested tool on the MCP server with the parsed arguments", async () => {
    const { agent, create, callTool } = createAgent();
    create
      .mockResolvedValueOnce(
        toolReply("resp_1", [
          { callId: "call_AAA", name: "resolve-library-id", args: { libraryName: "Next.js" } },
        ]),
      )
      .mockResolvedValueOnce(textReply("resp_2", "final answer"));
    callTool.mockResolvedValueOnce(mcpText("ID: /vercel/next.js"));

    await agent.ask("How do I add middleware in Next.js?");

    expect(callTool).toHaveBeenCalledWith({
      name: "resolve-library-id",
      arguments: { libraryName: "Next.js" }, // an object, not the JSON text
    });
  });

  it("sends the tool result back with the same call_id and the previous response id", async () => {
    const { agent, create, callTool } = createAgent();
    create
      .mockResolvedValueOnce(
        toolReply("resp_1", [
          { callId: "call_AAA", name: "resolve-library-id", args: { libraryName: "Next.js" } },
        ]),
      )
      .mockResolvedValueOnce(textReply("resp_2", "final answer"));
    callTool.mockResolvedValueOnce(mcpText("ID: /vercel/next.js"));

    const answer = await agent.ask("How do I add middleware in Next.js?");

    expect(answer).toBe("final answer");
    expect(create).toHaveBeenCalledTimes(2);
    expect(create).toHaveBeenNthCalledWith(2, {
      model: "test-model",
      instructions: "test instructions",
      tools: TOOLS,
      input: [
        { type: "function_call_output", call_id: "call_AAA", output: "ID: /vercel/next.js" },
      ],
      previous_response_id: "resp_1",
    });
  });

  it("matches each result to its own call_id when the model asks for several tools at once", async () => {
    const { agent, create, callTool } = createAgent();
    create
      .mockResolvedValueOnce(
        toolReply("resp_1", [
          { callId: "call_AAA", name: "resolve-library-id", args: { libraryName: "React" } },
          { callId: "call_BBB", name: "resolve-library-id", args: { libraryName: "Next.js" } },
        ]),
      )
      .mockResolvedValueOnce(textReply("resp_2", "final answer"));
    callTool
      .mockResolvedValueOnce(mcpText("ID: /facebook/react"))
      .mockResolvedValueOnce(mcpText("ID: /vercel/next.js"));

    await agent.ask("Compare React and Next.js");

    expect(create.mock.calls[1]?.[0].input).toEqual([
      { type: "function_call_output", call_id: "call_AAA", output: "ID: /facebook/react" },
      { type: "function_call_output", call_id: "call_BBB", output: "ID: /vercel/next.js" },
    ]);
  });

  it("keeps looping across rounds until the model stops asking for tools", async () => {
    const { agent, create, callTool } = createAgent();
    create
      .mockResolvedValueOnce(
        toolReply("resp_1", [
          { callId: "call_AAA", name: "resolve-library-id", args: { libraryName: "Next.js" } },
        ]),
      )
      .mockResolvedValueOnce(
        toolReply("resp_2", [
          { callId: "call_BBB", name: "query-docs", args: { libraryId: "/vercel/next.js" } },
        ]),
      )
      .mockResolvedValueOnce(textReply("resp_3", "Create a middleware.ts file..."));
    callTool
      .mockResolvedValueOnce(mcpText("ID: /vercel/next.js"))
      .mockResolvedValueOnce(mcpText("Next.js middleware docs"));

    const answer = await agent.ask("How do I add middleware in Next.js?");

    expect(answer).toBe("Create a middleware.ts file...");
    expect(create).toHaveBeenCalledTimes(3);
    expect(callTool).toHaveBeenNthCalledWith(2, {
      name: "query-docs",
      arguments: { libraryId: "/vercel/next.js" },
    });
    // Round 3 continues from round 2's reply and answers round 2's request
    expect(create.mock.calls[2]?.[0]).toMatchObject({
      previous_response_id: "resp_2",
      input: [{ type: "function_call_output", call_id: "call_BBB" }],
    });
  });

  it("stops with an error after 10 rounds if the model never gives an answer", async () => {
    const { agent, create, callTool } = createAgent();
    create.mockResolvedValue(
      toolReply("resp_loop", [{ callId: "call_LOOP", name: "query-docs", args: {} }]),
    );
    callTool.mockResolvedValue(mcpText("more docs"));

    await expect(agent.ask("A question that never ends")).rejects.toThrow(
      "Stopped after 10 rounds without a final answer.",
    );
    expect(create).toHaveBeenCalledTimes(10);
  });

  it("sends a failed tool's error to the model instead of crashing, and still answers", async () => {
    const { agent, create, callTool } = createAgent();
    create
      .mockResolvedValueOnce(
        toolReply("resp_1", [{ callId: "call_DOWN", name: "docmind__search_documents", args: {} }]),
      )
      .mockResolvedValueOnce(textReply("resp_2", "DocMind is not reachable right now."));
    callTool.mockRejectedValueOnce(new Error("Connection closed"));

    const answer = await agent.ask("What does my guide say?");

    expect(answer).toBe("DocMind is not reachable right now.");
    expect(create.mock.calls[1]?.[0]).toMatchObject({
      input: [
        { type: "function_call_output", call_id: "call_DOWN", output: "Tool error: Connection closed" },
      ],
    });
  });

  it("reports broken tool arguments from the model as a tool error", async () => {
    const { agent, create, callTool } = createAgent();
    create
      .mockResolvedValueOnce({
        id: "resp_1",
        output: [{ type: "function_call", call_id: "call_BAD", name: "query-docs", arguments: "{not json" }],
        output_text: "",
      })
      .mockResolvedValueOnce(textReply("resp_2", "done"));

    await agent.ask("question");

    expect(callTool).not.toHaveBeenCalled();
    const output = create.mock.calls[1]?.[0].input[0];
    expect(output.call_id).toBe("call_BAD");
    expect(output.output).toMatch(/^Tool error: /);
  });

  it("still answers every tool call, by call_id, when one of several fails", async () => {
    const { agent, create, callTool } = createAgent();
    create
      .mockResolvedValueOnce(
        toolReply("resp_1", [
          { callId: "call_OK", name: "query-docs", args: {} },
          { callId: "call_FAIL", name: "query-docs", args: {} },
        ]),
      )
      .mockResolvedValueOnce(textReply("resp_2", "done"));
    callTool.mockResolvedValueOnce(mcpText("docs")).mockRejectedValueOnce(new Error("timeout"));

    await agent.ask("question");

    expect(create.mock.calls[1]?.[0].input).toEqual([
      { type: "function_call_output", call_id: "call_OK", output: "docs" },
      { type: "function_call_output", call_id: "call_FAIL", output: "Tool error: timeout" },
    ]);
  });
});
