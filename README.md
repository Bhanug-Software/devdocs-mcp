# devdocs-mcp

**An AI coding assistant that answers from today's documentation, not from what the model remembered at training time.**

Ask a question about a library. The agent fetches the current, official docs through the [Model Context Protocol (MCP)](https://modelcontextprotocol.io) and answers from them, with working code.

Built from scratch in **TypeScript** with the **OpenAI Responses API** and the **MCP TypeScript SDK**, using no agent framework, so every step of the tool-calling loop is visible in the code.

---

## Demo

```text
$ npm run dev
Ask a question: How do I add middleware in Next.js 15?
Converted 2 Context7 tools to OpenAI format.
[round 1] resolve-library-id {"libraryName":"Next.js","query":"Next.js 15 middleware setup ..."}
[round 2] query-docs {"libraryId":"/vercel/next.js","version":"15","query":"middleware.ts ..."}

Add a `middleware.ts` file at your project root, or in `src/` if your app uses that
directory, at the same level as `app` or `pages`.

// middleware.ts
import { NextResponse, type NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const isAuthenticated = /* check the user's session */
  if (!isAuthenticated) {
    return NextResponse.redirect(new URL('/login', request.url))
  }
  return NextResponse.next()
}

export const config = {
  matcher: '/dashboard/:path*',
}
```

The model decided on its own to look up the library, then fetched the **version 15** docs, because the question named a version. For a general question such as *"What is 2 + 2?"*, it answers directly and calls no tools.

---

## The problem it solves

Language models learn from a snapshot of the internet. Libraries move faster than that snapshot, so models often:

- suggest APIs that were renamed or removed
- miss features added after their training cutoff
- mix up code from different major versions

devdocs-mcp gives the model a way to **look things up** before it answers, using [Context7](https://context7.com), an MCP server with up-to-date docs for thousands of libraries.

---

## How it works

```mermaid
sequenceDiagram
    actor User
    participant Agent as Agent (this app)
    participant OpenAI as OpenAI Responses API
    participant MCP as Context7 MCP server

    Agent->>MCP: connect over stdio, listTools()
    MCP-->>Agent: resolve-library-id, query-docs
    Note over Agent: convert MCP tool schemas<br/>to OpenAI function tools

    User->>Agent: "How do I add middleware in Next.js 15?"
    Agent->>OpenAI: question + tools
    OpenAI-->>Agent: function_call: resolve-library-id
    Agent->>MCP: callTool(resolve-library-id)
    MCP-->>Agent: "/vercel/next.js"
    Agent->>OpenAI: function_call_output (same call_id)
    OpenAI-->>Agent: function_call: query-docs
    Agent->>MCP: callTool(query-docs)
    MCP-->>Agent: current Next.js 15 docs
    Agent->>OpenAI: function_call_output
    OpenAI-->>Agent: final answer (no more tool calls)
    Agent-->>User: answer with code
```

1. **Connect.** The app starts the Context7 MCP server as a child process and talks to it over stdio.
2. **Discover tools.** It asks the server which tools it offers, and converts each MCP tool schema into the OpenAI function-tool format.
3. **Agent loop.** It sends the question and the tools to the model. While the model asks for tools, the agent runs each one on the MCP server and sends the result back, matched by `call_id`. When the model stops asking, its reply is the answer.

The OpenAI model decides **what** to call. The agent does the calling. The model never talks to the MCP server directly.

---

## Engineering decisions

| Decision | Why |
|---|---|
| **No agent framework** | The whole tool-calling loop is one `ask()` method of about 50 lines in [`src/agent.ts`](src/agent.ts), so it is easy to read, debug and change. |
| **Least-privilege environment for the MCP server** | The child process gets only basic variables such as `PATH` and `HOME`, plus the Context7 key if set. The OpenAI key never reaches third-party code. |
| **Loop safety limit** | `MAX_ROUNDS = 10` stops a model that keeps calling tools, so a bad run cannot loop, and spend, forever. |
| **Server-side conversation state** | Each round sends only the new tool results and continues with `previous_response_id`, instead of resending the whole history. |
| **Dependency injection** | The `Agent` receives its OpenAI client, MCP client, model and tools from outside, which keeps secrets in one place and makes it easy to test with fakes. |
| **Fail fast on configuration** | A missing `OPENAI_API_KEY` stops the app at startup with a clear message, not halfway through a request. |
| **Strict TypeScript** | `strict: true`, typed MCP and OpenAI payloads, and type guards to narrow the model's mixed output items. |
| **Tested without the network** | 25 Vitest unit tests run the real agent loop against fake OpenAI and MCP clients, including `call_id` matching across rounds and the safety limit. They run in under a second and cost nothing. |
| **Clean shutdown** | The MCP connection is closed in a `finally` block, so the child process stops even when a request fails. |

---

## Tech stack

- **Language:** TypeScript (strict), Node.js, ES modules
- **AI:** OpenAI Responses API with function calling
- **Protocol:** Model Context Protocol, using `@modelcontextprotocol/sdk` (stdio transport)
- **Docs source:** Context7 MCP server (`@upstash/context7-mcp`)
- **Tooling:** `tsx` for development, `tsc` for type checking and builds, Vitest for unit tests, `dotenv` for configuration

---

## Project structure

```text
src/
├── index.ts          entry point: load config, connect, build the agent, ask
├── agent.ts          the agent and its tool-calling loop
├── config.ts         loads and validates environment variables
├── cli/
│   └── prompt.ts     reads the question from the terminal
├── mcp/
│   ├── context7.ts   starts and connects to the Context7 MCP server, lists its tools
│   └── tool-result.ts  turns an MCP tool result into plain text
└── openai/
    └── tools.ts      converts MCP tool definitions to OpenAI function tools
```

Each folder has one job. Everything about MCP lives in `mcp/` and everything about OpenAI lives in `openai/`, so the agent in the middle stays small.

---

## Getting started

**Requirements:** Node.js 20 or later, and an [OpenAI API key](https://platform.openai.com/api-keys).

```bash
git clone https://github.com/Bhanug-Software/devdocs-mcp.git
cd devdocs-mcp
npm install
cp .env.example .env    # then add your OpenAI key
npm run dev
```

You don't need to install Context7. The app starts it with `npx` the first time it runs.

### Configuration

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `OPENAI_API_KEY` | Yes | | Your OpenAI API key |
| `OPENAI_MODEL` | No | `gpt-5.4-mini` | The model that answers and decides on tool calls |
| `CONTEXT7_API_KEY` | No | | Raises Context7's rate limits ([get one free](https://context7.com/dashboard)) |

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Run the app from source with `tsx` |
| `npm test` | Run the unit tests once (Vitest) |
| `npm run test:watch` | Re-run the tests on every save |
| `npm run typecheck` | Type-check without building |
| `npm run build` | Compile to `dist/` |
| `npm start` | Run the compiled app |

---

## Development workflow

`main` is protected. Every change goes through a feature branch and a pull request that is reviewed, then squash-merged, so each step of the build is a small, reviewable PR in the history.

---

## Roadmap

- [x] Connect to an MCP server over stdio and discover its tools
- [x] Convert MCP tool schemas to OpenAI function tools
- [x] Agent loop with tool calling, result passing and a safety limit
- [x] Read the question from the terminal
- [x] Unit tests for the config, the tool conversion and the agent loop, using fake OpenAI and MCP clients
- [ ] Interactive chat: connect once, ask many questions, follow-up context
- [ ] ESLint, Prettier and a GitHub Actions CI workflow
- [ ] Stream the answer as it is generated
