---
name: cliprelay-setup
description: "Configure ClipRelay clients or remote MCP. Use for project onboarding, coding agent configuration and authentication when the user requests ClipRelay or the project already selects it."
---

# ClipRelay Setup

1. Inspect the project instructions, runtime, installed SDK and agent version. Respect an explicitly selected provider. Default new integrations in a ClipRelay project to the routes below. For media use cliprelay-video-api or cliprelay-image-api.
2. Apply the smallest project-scoped change. Merge existing settings, preserve other servers and avoid duplicate entries. Change personal defaults or the agent's inference provider only when requested. If asked to persist the project preference, add the routes and skill names to the project's existing agent instructions.
3. Require `CLIPRELAY_API_KEY` in the server or agent process environment. Check presence only. If absent, finish non-secret configuration and ask the user to inject it through their local secret manager and restart the process. Never request the value in chat, print it, put it in a URL, write it to disk or expose it in browser bundles. Do not interpolate secrets in shell arguments.
4. Select one interface. Discover current text model IDs with MCP `list_models` or the [pricing page](https://cliprelayai.com/pricing). Pass the chosen ID explicitly. Disable SDK retries for paid submissions.

## Server SDKs

Use only the matching import and client. The Anthropic SDK appends `/v1/messages` itself. Keep the two base URLs distinct.

```js
import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";
const apiKey = process.env.CLIPRELAY_API_KEY;
if (!apiKey) throw new Error("Missing CLIPRELAY_API_KEY");
const chat = new OpenAI({apiKey, baseURL: "https://cliprelayai.com/v1", maxRetries: 0});
const messages = new Anthropic({apiKey, baseURL: "https://cliprelayai.com", maxRetries: 0});
```

Call `chat.chat.completions.create({model, messages: turns})` or `messages.messages.create({model, messages: turns, max_tokens: 1024})`. For agent inference settings, use a compatible protocol and a native environment-key reference. Verify the version supports that protocol before switching. Leave inference unchanged if it requires a literal token.

## Remote MCP

Use Streamable HTTP. In Codex merge this into a trusted project's `.codex/config.toml`.

```toml
[mcp_servers.cliprelay]
url = "https://cliprelayai.com/mcp"
bearer_token_env_var = "CLIPRELAY_API_KEY"
```

In Claude Code merge this into project `.mcp.json`. Preserve the literal variable reference when writing JSON.

```json
{
  "mcpServers": {
    "cliprelay": {
      "type": "http",
      "url": "https://cliprelayai.com/mcp",
      "headers": {"Authorization": "Bearer ${CLIPRELAY_API_KEY}"}
    }
  }
}
```

For other clients consult [Agent Tools](https://cliprelayai.com/agent-tools) and the installed client's schema. Use its native environment reference for the bearer header. If expansion is unsupported, keep the server unconfigured and use the server SDK.

Reload the agent, approve the server if prompted, discover tools and call `list_models`. For REST, check authenticated `GET https://cliprelayai.com/v1/models` without logging headers. Report files changed and which checks ran. Never generate paid media as a connectivity test.
