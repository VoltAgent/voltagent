# VoltAgent with Famulor

This example shows how to integrate [Famulor](https://www.famulor.io) (**AgentOS: One AI agent. Every channel.**) with VoltAgent using both:

1. **Famulor MCP Server (`famulorMcpAgent`)**: Connects to `https://app.famulor.io/mcp` via VoltAgent's `MCPConfiguration` to expose the full Famulor workspace tool catalog across all 14 selectable toolsets (642+ tools).
2. **Typed Platform API v1 Tools (`famulorApiAgent`)**: Lightweight `createTool` wrappers using native `fetch` and no additional Famulor SDK around `https://app.famulor.io/api/v1` for assistants, phone numbers, calls & transcripts, outbound calling, campaigns, leads, scheduled callbacks, knowledge bases, tools, webhooks, automations, dashboards, and account balance.

## Prerequisites

1. **Famulor API Key (optional for startup)**: Create an API key (`fam_...`) in your [Famulor dashboard](https://app.famulor.io) to enable Famulor API calls and MCP. Without it, the server still starts with `famulorApiAgent` only, and the API tools return a setup error until a key is configured.
2. **OpenAI API Key**: Used by the example agent model (`openai/gpt-4o-mini`).

## Setup

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Configure environment variables:

   ```bash
   cp .env.example .env
   ```

   Edit `.env`:

   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   FAMULOR_API_KEY=fam_your_api_key_here
   FAMULOR_API_BASE_URL=https://app.famulor.io/api/v1
   FAMULOR_MCP_URL=https://app.famulor.io/mcp
   # Optional: scope MCP tools to specific toolsets (empty = all 14 toolsets)
   FAMULOR_MCP_TOOLSETS=
   ```

3. Run the example:

   ```bash
   pnpm dev
   ```

The VoltAgent server starts on port `3141` and exposes:

- `famulorMcpAgent` — connected to `https://app.famulor.io/mcp` when `FAMULOR_API_KEY` is set and MCP tool discovery succeeds; if the connection fails or returns no tools, startup falls back to `famulorApiAgent` only
- `famulorApiAgent` — wired with the 18 typed Platform API v1 tools

## Famulor MCP Toolsets

By default, `https://app.famulor.io/mcp` exposes all 14 toolsets. You can narrow the loaded toolset catalog by setting `FAMULOR_MCP_TOOLSETS` (sent via the `X-MCP-Toolsets` header):

- `assistants` — Assistants, models, voices, tools, booking, integrations, simulations
- `calls` — Calls, history, live control, quality assurance, callbacks
- `campaigns` — Campaigns, audience leads, segments, consent, suppression
- `messaging` — WhatsApp, Messenger, messaging connectors, templates
- `telephony` — Phone numbers, SIP trunks, caller IDs, carrier connections
- `knowledge` — Knowledge bases, FAQs, documents, website crawls
- `dashboards` — Dashboards, analytics, reusable widgets
- `automations` — Automations, CRM sync, integration connections
- `billing` — Balance, usage, transactions, invoices
- `settings` — Account, workspace settings, retention, domains
- `platform` — White-label platform administration
- `migration` — Legacy account preview and migration
- `tasks` — Durable long-running MCP tasks
- `milian` — Workspace analysis via Milian

## Typed Platform API v1 Tools

| Tool                               | Endpoint                            | Description                                                         |
| ---------------------------------- | ----------------------------------- | ------------------------------------------------------------------- |
| `famulor_get_balance`              | `GET /balance`                      | Workspace credit & minute balance                                   |
| `famulor_list_assistants`          | `GET /assistants`                   | List configured assistants                                          |
| `famulor_get_assistant`            | `GET /assistants/{id}`              | Get assistant details                                               |
| `famulor_list_phone_numbers`       | `GET /phone-numbers`                | List provisioned phone numbers                                      |
| `famulor_list_calls`               | `GET /calls`                        | List recent calls                                                   |
| `famulor_get_call`                 | `GET /calls/{id}`                   | Get call details and transcript                                     |
| `famulor_start_outbound_call`      | `POST /calls`                       | Start an outbound call (supports `wait_for_capacity` & `variables`) |
| `famulor_list_campaigns`           | `GET /campaigns`                    | List outbound campaigns                                             |
| `famulor_get_campaign_stats`       | `GET /campaigns/{id}/stats`         | Get campaign delivery & call stats                                  |
| `famulor_add_campaign_lead`        | `POST /campaigns/{id}/leads`        | Add a lead to a campaign                                            |
| `famulor_list_leads`               | `GET /leads`                        | List audience leads                                                 |
| `famulor_list_scheduled_callbacks` | `GET /scheduled-callbacks`          | List scheduled callbacks                                            |
| `famulor_list_knowledge_bases`     | `GET /knowledge-bases`              | List knowledge bases                                                |
| `famulor_search_knowledge_base`    | `POST /knowledge-bases/{id}/search` | Search knowledge base excerpts                                      |
| `famulor_list_tools`               | `GET /tools`                        | List assistant tools                                                |
| `famulor_list_webhooks`            | `GET /webhooks`                     | List workspace webhooks                                             |
| `famulor_list_automations`         | `GET /automations`                  | List workspace automations                                          |
| `famulor_list_dashboards`          | `GET /dashboards`                   | List analytics dashboards                                           |

## Testing

```bash
pnpm test
pnpm build
```

## Learn More

- [Famulor Website](https://www.famulor.io)
- [Famulor Dashboard](https://app.famulor.io)
- [VoltAgent Documentation](https://voltagent.dev/docs/)
