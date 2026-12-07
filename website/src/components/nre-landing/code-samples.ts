/*
 * Code shown in the framework sections. Same examples as the previous landing
 * page, written with the current `provider/model` strings.
 */

export const TOOLS_CODE = `import { Agent, createTool } from "@voltagent/core";
import { z } from "zod";

// Define a custom tool for API requests using createTool
const fetchWeatherTool = createTool({
  name: "fetchWeather",
  description: "Get weather for a location",
  parameters: z.object({
    location: z
      .string()
      .describe("The city and state, e.g. San Francisco"),
  }),
  execute: async (args) => {
    console.log("Implement the tool logic here");
  },
});

const agent = new Agent({
  name: "Weather Agent",
  instructions: "Answer weather questions with the tool.",
  model: "openai/gpt-6.2-sol",
  tools: [fetchWeatherTool],
});`;

export const API_CODE = `import { Agent } from "@voltagent/core";

// Switch between AI providers with a single line
const agent = new Agent({
  name: "Assistant",
  instructions: "Answer questions clearly.",
  model: "openai/gpt-6.2-sol",
});

// To switch to a different provider:
const anthropicAgent = new Agent({
  name: "Assistant",
  instructions: "Answer questions clearly.",
  model: "anthropic/claude-sonnet-5-5",
});`;

export const PROMPT_CODE = `import { Agent, createPrompt } from "@voltagent/core";

// Create and tune prompts for specific tasks
const customPromptFn = createPrompt({
  template: \`You are a helpful assistant that {{role}}.
Task: {{task}}\`,
  variables: { role: "simplifies complex topics", task: "" },
});

const agent = new Agent({
  name: "Explainer",
  instructions: "Explain things simply.",
  model: "openai/gpt-6.2-sol",
});

// Generate the specific prompt string first
const specificPrompt = customPromptFn({
  task: "Explain quantum physics",
});

// Use agent.generateText with the generated prompt
await agent.generateText(specificPrompt);`;

export const MEMORY_CODE = `import { Agent, Memory } from "@voltagent/core";
import { LibSQLMemoryAdapter } from "@voltagent/libsql";

// Create memory system for long-term recall
const memory = new Memory({
  storage: new LibSQLMemoryAdapter({
    url: "file:./.voltagent/memory.db",
  }),
});

const agent = new Agent({
  name: "Assistant",
  instructions: "Remember what the user tells you.",
  model: "openai/gpt-6.2-sol",
  memory,
});

// Agent can now remember past conversations
await agent.generateText("Remember this fact: sky is blue");`;

export const SUPERVISOR_CODE = `import { Agent } from "@voltagent/core";

// Define supervisor agent
const supervisorAgent = new Agent({
  name: "Supervisor Agent",
  instructions: "You manage a workflow between specialized agents.",
  model: "openai/gpt-6.2-sol",
  subAgents: [storyAgent, translatorAgent],
});

// Define story agent
const storyAgent = new Agent({
  name: "Story Agent",
  instructions: "You are a creative story writer.",
  model: "anthropic/claude-sonnet-5-5",
});

// Define translator agent
const translatorAgent = new Agent({
  name: "Translator Agent",
  instructions: "Translate English text to German",
  model: "openai/gpt-6-luna",
});

// Stream response from supervisor agent
const result = await supervisorAgent.streamText(
  "Write a 100 word story in English."
);

for await (const chunk of result.textStream) {
  console.log(chunk);
}`;

/** 1-based line ranges of SUPERVISOR_CODE highlighted by each supervisor card. */
export const SUPERVISOR_LINES = {
  centralized: "3-9",
  specialized: "11-16",
  memory: "18-23",
  dynamic: "25-32",
};

export const WORKFLOW_CODE = `createWorkflowChain()
  .andAll({
    id: "fetch-user-data-steps",
    steps: [
      andAgent(contentAgent),
      andAgent(analysisAgent),
    ],
  })`;
