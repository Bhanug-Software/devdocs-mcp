import OpenAI from "openai";
import { Agent } from "./agent.js";
import { askQuestion } from "./cli/prompt.js";
import { loadConfig } from "./config.js";
import { connectToContext7, listTools } from "./mcp/context7.js";
import { toOpenAITools } from "./openai/tools.js";

const INSTRUCTIONS = "You are a helpful assistant for developers. Answer clearly and briefly.";

async function main(): Promise<void> {
  const config = loadConfig();

  const question = await askQuestion("Ask a question: ");
  if (!question) {
    console.log("Please type a question.");
    return;
  }

  const client = await connectToContext7({ apiKey: config.context7ApiKey });

  try {
    const mcpTools = await listTools(client);
    const openaiTools = toOpenAITools(mcpTools);
    console.log(`Converted ${openaiTools.length} Context7 tools to OpenAI format.`);

    const openai = new OpenAI({ apiKey: config.openaiApiKey });
    const agent = new Agent({
      openai,
      model: config.openaiModel,
      instructions: INSTRUCTIONS,
      tools: openaiTools,
      mcp: client,
    });

    const answer = await agent.ask(question);
    console.log(answer);
  } finally {
    await client.close();
  }
}

main().catch((error: unknown) => {
  console.error("Fatal:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
