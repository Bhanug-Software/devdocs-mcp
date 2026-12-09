import type { Client } from "@modelcontextprotocol/sdk/client/index.js";
import OpenAI from "openai";
import type { FunctionTool, ResponseFunctionToolCall } from "openai/resources/responses/responses";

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
    const response = await this.openai.responses.create({
      model: this.model,
      instructions: this.instructions,
      input: question,
      tools: this.tools,
    });

    // Find the tool requests in OpenAI's reply and print them
    const toolCalls = response.output.filter(
      (item): item is ResponseFunctionToolCall => item.type === "function_call",
    );
    for (const call of toolCalls) {
      console.log(`[tool request] ${call.name} ${call.arguments}`);

      const args = JSON.parse(call.arguments) as Record<string, unknown>;
      const result = await this.mcp.callTool({ name: call.name, arguments: args });
      console.log(`[tool result] ${JSON.stringify(result.content).slice(0, 800)}...`);
    }

    return response.output_text;
  }
}
