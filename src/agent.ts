import type { Client } from "@modelcontextprotocol/sdk/client/index.js";
import OpenAI from "openai";
import type {
  FunctionTool,
  ResponseFunctionToolCall,
  ResponseInputItem,
} from "openai/resources/responses/responses";
import { toolResultToText } from "./mcp/tool-result.js";

/** Safety limit: stop if the model keeps asking for tools without answering. */
const MAX_ROUNDS = 10;

export interface AgentOptions {
  openai: OpenAI;
  model: string;
  instructions: string;
  tools: FunctionTool[];
  mcp: Client;
}

export class Agent {
  private readonly openai: OpenAI;
  private readonly model: string;
  private readonly instructions: string;
  private readonly tools: FunctionTool[];
  private readonly mcp: Client;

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

      // 4. Run each tool on Context7 and package the result
      const toolOutputs: ResponseInputItem[] = [];
      for (const call of toolCalls) {
        console.log(`[round ${round}] ${call.name} ${call.arguments}`);

        const args = JSON.parse(call.arguments) as Record<string, unknown>;
        const result = await this.mcp.callTool({ name: call.name, arguments: args });

        toolOutputs.push({
          type: "function_call_output",
          call_id: call.call_id,
          output: toolResultToText(result.content),
        });
      }

      // 5. Next round: send the results, continuing this conversation
      input = toolOutputs;
      previousResponseId = response.id;
    }

    throw new Error(`Stopped after ${MAX_ROUNDS} rounds without a final answer.`);
  }
}
