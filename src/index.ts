import { loadConfig } from "./config.js";
import { connectToContext7, listTools } from "./mcp/context7.js";
import { toOpenAITools } from "./openai/tools.js";

async function main(): Promise<void> {
  const config = loadConfig();
  const client = await connectToContext7({ apiKey: config.context7ApiKey });

  try {
    const mcpTools = await listTools(client);
    const openaiTools = toOpenAITools(mcpTools);

    console.log(`Converted ${openaiTools.length} Context7 tools to OpenAI format:`);
    console.log(JSON.stringify(openaiTools, null, 2));
  } finally {
    await client.close();
  }
}

main().catch((error: unknown) => {
  console.error("Fatal:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
