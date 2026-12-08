import OpenAI from "openai";

export interface AgentOptions {
  openai: OpenAI;
  model: string;
  instructions: string;
}

export class Agent {
  private readonly openai: OpenAI;
  private readonly model: string;
  private readonly instructions: string;

  constructor(options: AgentOptions) {
    this.openai = options.openai;
    this.model = options.model;
    this.instructions = options.instructions;
  }

  async ask(question: string): Promise<string> {
    const response = await this.openai.responses.create({
      model: this.model,
      instructions: this.instructions,
      input: question,
    });
    return response.output_text;
  }
}
