import OpenAI from "openai";
import type {
  FunctionTool,
  ResponseFunctionToolCall,
  ResponseInputItem,
} from "openai/resources/responses/responses";
import { errorMessage } from "./errors.js";
import type { ToolCaller } from "./mcp/hub.js";
import { toolResultToText } from "./mcp/tool-result.js";

/** Safety limit: stop if the model keeps asking for tools without answering. */
const MAX_ROUNDS = 10;

export interface AgentOptions {
  openai: OpenAI;
  model: string;
  instructions: string;
  tools: FunctionTool[];
  /** Runs the tools: the McpHub, which sends each call to the right MCP server. */
  mcp: ToolCaller;
}

export class Agent {
  private readonly openai: OpenAI;
  private readonly model: string;
  private readonly instructions: string;
  private readonly tools: FunctionTool[];
  private readonly mcp: ToolCaller;

  constructor(options: AgentOptions) {
    this.openai = options.openai;
    this.model = options.model;
    this.instructions = options.instructions;
    this.tools = options.tools;
    this.mcp = options.mcp;
  }

  async ask(question: string): Promise<string> {
    let input: string | ResponseInputItem[] = question;
    let previousResponseId: string | undefined;

    for (let round = 1; round <= MAX_ROUNDS; round++) {
      // 1. Call OpenAI (round 1: the question; later rounds: the tool results)
      const response = await this.openai.responses.create({
        model: this.model,
        instructions: this.instructions,
        tools: this.tools,
        input,
        previous_response_id: previousResponseId,
      });

      // 2. Find the tool requests
      const toolCalls = response.output.filter(
        (item): item is ResponseFunctionToolCall => item.type === "function_call",
      );

      // 3. No tool requests? This is the final answer
      if (toolCalls.length === 0) {
        return response.output_text;
      }

      // 4. Run each tool on its MCP server and package the result
      const toolOutputs: ResponseInputItem[] = [];
      for (const call of toolCalls) {
        console.log(`[round ${round}] ${call.name} ${call.arguments}`);

        toolOutputs.push({
          type: "function_call_output",
          call_id: call.call_id,
          output: await this.runTool(call),
        });
      }

      // 5. Next round: send the results, continuing this conversation
      input = toolOutputs;
      previousResponseId = response.id;
    }

    throw new Error(`Stopped after ${MAX_ROUNDS} rounds without a final answer.`);
  }

  /**
   * Runs one tool. If it fails, returns the error as text instead of throwing:
   * the model can then tell the user or try another tool, and every tool call
   * still gets an output with its call_id, which OpenAI requires.
   */
  private async runTool(call: ResponseFunctionToolCall): Promise<string> {
    try {
      const args = JSON.parse(call.arguments) as Record<string, unknown>;
      const result = await this.mcp.callTool({ name: call.name, arguments: args });
      return toolResultToText(result.content);
    } catch (error) {
      return `Tool error: ${errorMessage(error)}`;
    }
  }
}
