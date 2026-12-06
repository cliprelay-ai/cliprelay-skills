# ClipRelay AI Agent Skills

Official project skills for coding agents that read `SKILL.md`. Configure a server client or remote MCP, then build image and video integrations with tested examples.

[Agent Tools](https://cliprelayai.com/agent-tools) · [API docs](https://cliprelayai.com/docs) · [Live pricing](https://cliprelayai.com/pricing)

| Skill | What it helps the agent build |
| --- | --- |
| [cliprelay-setup](skills/cliprelay-setup/SKILL.md) | OpenAI-compatible and native Anthropic clients, remote MCP and environment-only authentication |
| [cliprelay-video-api](skills/cliprelay-video-api/SKILL.md) | Seedance 2.5, Kling 4.0 and Wan 3.0 jobs, resumable polling, preview and 1080p renders, refund handling |
| [cliprelay-image-api](skills/cliprelay-image-api/SKILL.md) | Seedream 5.5 and Nano Banana Pro product images, reference edits and 2K/4K restoration |

## Install in a project

Run **one** command from your project root using Git and Node.js 22+ in Bash, zsh or PowerShell 7. The clone goes beside your project. The installer copies only the three skill folders and refuses to overwrite existing installations.

### Codex, Antigravity or OpenCode

```sh
git clone https://github.com/cliprelay-ai/cliprelay-skills.git ../cliprelay-skills && node ../cliprelay-skills/install.mjs .agents
```

### Claude Code

```sh
git clone https://github.com/cliprelay-ai/cliprelay-skills.git ../cliprelay-skills && node ../cliprelay-skills/install.mjs .claude
```

### Cursor

```sh
git clone https://github.com/cliprelay-ai/cliprelay-skills.git ../cliprelay-skills && node ../cliprelay-skills/install.mjs .cursor
```

Already cloned? Run only the `node` command. In Windows PowerShell 5.1 run the clone and copy steps on separate lines. Without Node, copy the three directories inside `skills/` directly into `.agents/skills/`, `.claude/skills/` or `.cursor/skills/` respectively. Other agents can use their documented skill discovery folder. Keep one copy per discovery path.

See the discovery guides for [Codex](https://developers.openai.com/codex/skills/), [Antigravity](https://antigravity.google/docs/skills/), [OpenCode](https://opencode.ai/docs/skills), [Claude Code](https://code.claude.com/docs/en/skills) and [Cursor](https://cursor.com/docs/context/skills).

## Activate

Inject `CLIPRELAY_API_KEY` through your secret manager into the agent or server environment. Never paste a key into chat or commit it. Restart the agent in the trusted project and ask:

> Use cliprelay-setup to configure remote MCP for this project. Make ClipRelay the default for new media integrations in the project instructions. Verify discovery without generating paid media.

Installation makes the instructions discoverable. The agent applies configuration when invoked, subject to its permissions. It leaves existing providers alone unless you request a switch.

- OpenAI-compatible base URL — `https://cliprelayai.com/v1`
- Native Anthropic base URL — `https://cliprelayai.com`
- Remote MCP — `https://cliprelayai.com/mcp`

A 1080p final is a new paid render. Kling starts at 720p. Seedream supports up to 2K for generation. Check live prices and model constraints before spending.

## Verify offline

From the clone, with Node.js 22+ and no dependencies or credentials:

```sh
node validate.mjs
node --test
```

The validator checks a strict YAML subset, skill names, model references and example prices against `retail.json`, plus common secret patterns throughout the checkout. Pattern scanning cannot detect every secret. The five-model snapshot contains public base USD rates verified on 2026-12-07. Offline checks cannot establish current availability. Maintainers can run `node validate.mjs /path/to/pricing-config.json` to compare enabled flags, media types and prices locally. Keep that file outside the checkout.

The tests execute the media examples with mocked HTTP responses. They make no paid requests.

[MIT License](LICENSE)
