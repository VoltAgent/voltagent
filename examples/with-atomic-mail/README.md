# Search an Atomic Mail inbox with a VoltAgent email agent

Find the latest delivery update or triage a support inbox from the terminal.
The agent connects to the [Atomic Mail MCP server](https://docs.atomicmail.ai/mcp-remote)
over Streamable HTTP. It can list recent mail, search by topic and read individual messages.

## Set up

Use Node.js 24 to follow this example.

```sh
npm create voltagent-app@latest -- --example with-atomic-mail
cd with-atomic-mail
npm install
cp .env.example .env
```

In the [Atomic Mail dashboard](https://dashboard.atomicmail.ai), open **Connect** for
a dedicated test inbox and copy its API key into `ATOMIC_MAIL_API_KEY` in `.env`.
If the inbox was created by an agent, link it to your dashboard account first.

Check the connection before adding a model key. This lists available tools without
reading messages or calling a model:

```sh
npm run check:inbox
```

You should see `atomicmail_read_inbox`, `atomicmail_search_messages` and
`atomicmail_read_message`.

## Try it

Add `OPENAI_API_KEY` to `.env`. Send a sample email with the subject
**Delivery update** to your test inbox, then run:

```sh
npm run dev -- "Find the latest delivery update and tell me when the package is due."
```

Run `npm run dev` without a question to ask which of the five latest inbox
messages need a reply. Full-text search covers the entire mailbox, including Sent.

## What the agent can access

[VoltAgent MCP authorization](https://voltagent.dev/docs/agents/mcp/authorization/)
checks the same three tool names during discovery and execution. Sending and replying
are excluded. The API key itself grants full access to the inbox. Keep it private.

The agent sends selected email content to OpenAI. Use non-sensitive test data
and treat all email as untrusted input. The example disables agent memory and
disconnects after each run.

Run `npm test` to exercise the MCP client against a simulated server without any keys.
