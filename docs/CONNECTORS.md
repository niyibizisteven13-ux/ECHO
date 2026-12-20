# Echo connector (Claude and ChatGPT)

Owner decision, Dec 2026: Echo connects to Claude and ChatGPT **only to build**. At the Build step the
person taps **Build in Claude** or **Build in ChatGPT**. That opens a new chat with
"Use the Echo connector to build this: E1.…". With the Echo connector connected, the assistant calls
`echo_build` with the code and builds what the brief asks (page, form, catalog, sheet).

## What the connector is

- A remote MCP server at `https://<domain>/api/mcp` (`app/src/app/api/mcp/route.ts`, logic in `app/src/brain/mcp.ts`).
  Streamable HTTP, JSON answers, no sessions, no sign-in.
- Two read-only tools:
  - `echo_build(code)`: Echo code (or a few words about the idea) -> build brief fitted to the business.
  - `echo_playbook(kind)`: how food, farm, transport, education, retail, service, digital, health or community ideas start, test, price and build.
- It cannot post, pay, send messages or read anyone's data. Nothing is stored.

## The Echo code

`E1.` + base64url JSON of the **public** plan only: problem title, the fix, name, price, place, kind
(`app/src/brain/connector.ts`). Phone numbers and emails are stripped before encoding and again after
decoding. No account, journey or contact data.

## Business playbooks

`app/src/brain/business.ts`. Ideas are different, so Oasis picks a playbook per problem (keyword rules)
and uses it in the starter plan, the AI plan prompt (`<playbook>`), the agent and the build brief.
Prices are starting guesses to check with real customers, not facts.

## How a person connects (checked Dec 2026)

Claude (Free, Pro, Max, Team, Enterprise; Free allows one custom connector), per
https://support.claude.com/en/articles/11175166:
1. claude.ai/customize/connectors -> Add -> Add custom connector.
2. Paste `https://<domain>/api/mcp`, Sign-in method **No sign-in**, Add.
Team/Enterprise: an owner adds it in Organization settings > Connectors, then members connect.

ChatGPT (web), per https://developers.openai.com/api/docs/guides/developer-mode:
1. chatgpt.com/plugins -> plus -> Add custom MCP server.
2. Name Echo, Server URL `https://<domain>/api/mcp`, authentication **No authentication**.
3. Confirm the warning, Create as a plugin, install it.
Plan availability for ChatGPT custom MCP servers is not stated on that page: not verified.

The app shows these steps at `/connect`.

Claude Code: the plugin in `plugin/echo` has `.mcp.json`; set `ECHO_MCP_URL` (defaults to
`http://localhost:3000/api/mcp`).

## Not done yet

- A public domain (the connector needs `https://`; localhost works only in Claude Code).
- Listing in Claude's connector directory or ChatGPT's app directory (needs review by each company).
- Sign-in. Not needed while the connector only returns public build briefs.
