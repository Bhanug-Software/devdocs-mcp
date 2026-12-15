# AGENTS.md

## What this project is
A terminal chat app that answers programming questions.
OpenAI (Responses API) is the brain. Context7 (an MCP server) supplies up-to-date library docs.

## Commands
- `npm run dev` – start the chat
- `npm test` – run the tests (Vitest)
- `npm run typecheck` – check types
- `npm run build` – build to `dist/`

## Where things are
- `src/index.ts` – chat loop (connect once, ask repeatedly, `exit` to quit)
- `src/agent.ts` – agent loop: model → tool calls → results → final answer (max 10 rounds)
- `src/mcp/` – Context7 connection and tool-result helpers
- `src/openai/tools.ts` – converts MCP tools to OpenAI tools
- `src/prompts/system.ts` – system prompt sent to the model
- `src/cli/prompt.ts` – terminal input
- `src/config.ts` – environment variables

## Rules (don't break these)
- Chain rounds with `previous_response_id`. Pushing `response.output` back into `input` fails the type check with this SDK.
- Use ONE readline for the whole chat session. One per question made the chat hang.
- Only pass safe environment variables to Context7. Never pass the OpenAI key.
- Tests use fake OpenAI/MCP clients. Never call real APIs in tests.

## Standards
- Strict TypeScript, small functions, add tests with every change.
- Run `npm test` and `npm run typecheck` before opening a PR.

## Git flow
- Feature branch → PR → squash merge → delete branch.
- Commit prefixes: `feat:`, `fix:`, `test:`, `docs:`, `refactor:`.
