import { loadConfig } from "./config.js";
import { connectToContext7, listToolSummaries } from "./mcp/context7.js";

async function main(): Promise<void> {
  const config = loadConfig();
  const client = await connectToContext7({ apiKey: config.context7ApiKey });

  try {
    const tools = await listToolSummaries(client);
    console.log(`Connected to Context7. ${tools.length} tools available:`);
    for (const tool of tools) {
      console.log(`- ${tool.name}(${tool.inputs.join(", ")})`);
    }
  } finally {
    await client.close();
  }
}

main().catch((error: unknown) => {
  console.error("Fatal:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
