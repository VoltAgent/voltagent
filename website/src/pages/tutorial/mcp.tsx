import { ArrowRightIcon } from "@heroicons/react/24/outline";
import {
  A,
  Block,
  Cell,
  Cells,
  Code,
  Compare,
  CompareCol,
  Li,
  List,
  Media,
  P,
  Prompts,
  Section,
  Step,
  Steps,
  Sub,
} from "../../components/nre-landing/TutorialKit";
import { TutorialLayout } from "../../components/tutorial/TutorialLayout";

const FILESYSTEM_MCP_CODE = `import { VoltAgent, Agent, createTool, MCPConfiguration } from "@voltagent/core";
// Removed legacy provider in 1.x; use ai-sdk model directly
import { openai } from "@ai-sdk/openai";
import { z } from "zod";
import path from "node:path";

// Your existing weather tool
const getWeatherTool = createTool({
  name: "get_weather",
  description: "Get current weather for any city",
  parameters: z.object({
    location: z.string().describe("City and state, e.g. New York, NY"),
  }),
  execute: async ({ location }) => {
    console.log("Getting weather for " + location + "...");
    if (location.toLowerCase().includes("new york")) {
      return { temperature: "18°C", condition: "Partly cloudy" };
    }
    return { temperature: "24°C", condition: "Sunny" };
  },
});

// NEW: Add MCP for file system access
const mcpConfig = new MCPConfiguration({
  servers: {
    filesystem: {
      type: "stdio", // Connects via standard input/output
      command: "npx", // The command to execute
      args: [
        // Arguments for the command
        "-y",
        "@modelcontextprotocol/server-filesystem", // Example: A filesystem server package
        // Optional arguments for the server itself, like specifying allowed paths:
        path.join(process.env.HOME || "", "Desktop"),
      ],
      // Optional: Specify the working directory for the command
      cwd: process.env.HOME,
      // Optional: Request timeout in milliseconds (default: 30000)
      timeout: 10000,
    },
  },
});

(async () => {
  const tools = await mcpConfig.getTools();
  const agent = new Agent({
    name: "my-agent",
    instructions: \`You are a helpful assistant that can check weather and manage files. You can:
  - Get weather information for any city
  - Read and write files
  - Save weather reports to files
  - Manage data storage
  
  Always be helpful and provide clear information.\`,
    
    model: openai("gpt-4o-mini"),
    tools: [
      getWeatherTool,
      ...tools
    ],
  });

  new VoltAgent({
    agents: { agent },
  });
})();

// Now your agent can do both weather AND file operations!
// Try: "Check weather in London and save it to a file"
// Or: "What files are in the Desktop directory?"
// Or: "Read yesterday's weather report"`;

const HTTP_MCP_CODE = `import { VoltAgent, Agent, createTool, MCPConfiguration } from "@voltagent/core";
// Removed legacy provider in 1.x; use ai-sdk model directly
import { openai } from "@ai-sdk/openai";
import { z } from "zod";
import path from "node:path";

// Your existing weather tool (keep it!)
const getWeatherTool = createTool({
  name: "get_weather",
  description: "Get current weather for any city",
  parameters: z.object({
    location: z.string().describe("City and state, e.g. New York, NY"),
  }),
  execute: async ({ location }) => {
    console.log("Getting weather for " + location + "...");
    if (location.toLowerCase().includes("new york")) {
      return { temperature: "18°C", condition: "Partly cloudy" };
    }
    return { temperature: "24°C", condition: "Sunny" };
  },
});

// UPGRADE: Now we have BOTH local filesystem AND remote AI models!
const mcpConfig = new MCPConfiguration({
  servers: {
    // Local filesystem access (from previous example)
    filesystem: {
      type: "stdio",
      command: "npx",
      args: [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        path.join(process.env.HOME || "", "Desktop"),
      ],
      cwd: process.env.HOME,
      // Optional: Request timeout in milliseconds (default: 30000)
      timeout: 10000,
    },
    // NEW: Remote Hugging Face AI models
    "hf-mcp-server": {
      url: "https://huggingface.co/mcp",
      requestInit: {
        headers: { 
          Authorization: \`Bearer \${process.env.HUGGING_FACE_TOKEN}\`
        },
      },
      type: "http",
      // Optional: Request timeout in milliseconds (default: 30000)
      timeout: 30000,
    },
  },
});

(async () => {
  try {
    const tools = await mcpConfig.getTools();
    
    const agent = new Agent({
      name: "my-agent",
      instructions: \`You are a powerful assistant with comprehensive capabilities:
        
        Weather Services:
        - Get current weather for any city
        
        File Management (Local MCP):
        - Read and write files
        - List directory contents
        - Manage file storage
        - Save weather reports to files
        
        AI & ML Services (Remote MCP via Hugging Face):
        - Generate images from text descriptions
        - Analyze and classify images
        - Process and understand text
        - Translate between languages
        - Answer questions about various topics
        
        You can combine ALL these capabilities in creative ways!
        Always explain what you're doing when using different tools.\`,
      
      model: openai("gpt-4o-mini"),
      tools: [
        getWeatherTool,  // Local weather tool
        ...tools         // BOTH filesystem + AI tools
      ],
    });

    new VoltAgent({
      agents: { agent },
    });
  } catch (error) {
    console.error("Failed to initialize VoltAgent:", error);
  }
})();

// Now your agent is a POWERHOUSE with weather + files + AI!
// Try these incredible combinations:
// "Check weather in Paris, generate an image of that weather, and save the report to a file"
// "Read my todo.txt file, translate it to Spanish, and generate an image for each task"
// "Create a weather report file for Tokyo with generated weather images"`;

export default function MCPTutorial() {
  return (
    <TutorialLayout
      currentStep={4}
      totalSteps={5}
      stepTitle="MCP: Connect to External Systems"
      stepDescription="Use Model Context Protocol to give your agent access to any external system"
      prevStepUrl="/tutorial/memory"
      nextStepUrl="/tutorial/subagents"
      video={{
        src: "https://www.youtube.com/embed/ebO8UVGcLbw",
        title: "VoltAgent MCP Tutorial",
      }}
    >
      <Section
        title="The Problem: Your Agent Lives in a Bubble"
        lead="Your agent has memory and tools, but it's still isolated. It can't access your GitHub repos, your Slack channels, your databases, or any of the systems you actually use."
      >
        <Compare>
          <CompareCol
            tone="bad"
            title="Without MCP"
            items={[
              "Build custom integrations for every service",
              "Manage API keys and authentication",
              "Write boilerplate for each external tool",
            ]}
          />
          <CompareCol
            tone="good"
            title="With MCP"
            items={[
              "Plug-and-play external system access",
              "Standardized integration protocol",
              "Ready-made servers for popular services",
            ]}
          />
        </Compare>
      </Section>

      <Section
        title="What is MCP?"
        lead={
          <>
            <strong>Model Context Protocol (MCP)</strong> is an open standard that enables AI models
            to securely access external data and tools. Think of it as USB for AI agents - a
            universal connector for any external system.
          </>
        }
      >
        <Block title="How MCP Works">
          <Steps>
            <Step title="MCP Server:">
              Provides secure access to external resources (GitHub, databases, APIs, etc.)
            </Step>
            <Step title="MCP Client:">
              Your VoltAgent connects to MCP servers to access their resources
            </Step>
            <Step title="Secure Access:">
              All communication is authenticated and controlled by your permissions
            </Step>
          </Steps>
        </Block>
      </Section>

      <Section
        title="Add MCP to Your Weather Agent"
        lead="Let's upgrade your weather agent from the previous tutorial with file system access through MCP."
      >
        <Code language="typescript">{FILESYSTEM_MCP_CODE}</Code>
      </Section>

      <Section
        title="See MCP in Action"
        lead="Here's what happens when your agent uses MCP filesystem tools in VoltOps console:"
      >
        <Block title="MCP Filesystem Demo">
          <P>
            Watch your agent read files, create directories, and manage your filesystem through MCP:
          </P>
          <Media
            src="https://cdn.voltagent.dev/docs/mco-demo.gif"
            width={1032}
            height={720}
            alt="MCP Filesystem Demo - Agent managing files through MCP in VoltOps"
            caption="Real-time MCP filesystem operations: reading, writing, and managing files"
          />
        </Block>

        <Block title="What You're Seeing">
          <P>In the demo above, the agent:</P>
          <List cols>
            <Li>Connects to MCP filesystem server</Li>
            <Li>Reads and writes files</Li>
            <Li>Lists directory contents</Li>
            <Li>Provides real-time feedback</Li>
          </List>
        </Block>
      </Section>

      <Section
        title="HTTP MCP: Access AI Models & Remote Services"
        lead="MCP isn't just for local files - it works over HTTP for remote services too. Let's connect your agent to Hugging Face's massive collection of AI models."
      >
        <Block title="Setup: Get Your Hugging Face Token">
          <Steps>
            <Step>
              <p>
                Visit{" "}
                <A href="https://huggingface.co/settings/tokens">huggingface.co/settings/tokens</A>
              </p>
              <Sub>Create a free account if you don't have one</Sub>
            </Step>
            <Step>
              <p>Click "New token" → Select "Read" access</p>
              <Sub>Copy the token that starts with "hf_..."</Sub>
            </Step>
            <Step>
              <p>Add to your .env file:</p>
              <Code bare language="bash">
                HUGGING_FACE_TOKEN=hf_your_token_here
              </Code>
            </Step>
          </Steps>
        </Block>

        <Code language="typescript">{HTTP_MCP_CODE}</Code>

        <Block title="Try These Amazing AI Combinations">
          <P>
            Your agent now has access to thousands of AI models. Test these scenarios in VoltOps:
          </P>
          <Prompts
            items={[
              {
                label: "Weather + Image Generation:",
                prompt:
                  '"Check weather in San Francisco and generate an image matching those conditions"',
              },
              {
                label: "Weather + Translation:",
                prompt:
                  "\"What's the weather in Barcelona? Also translate this to Spanish: 'It's a beautiful day!'\"",
              },
              {
                label: "Image Analysis + AI:",
                prompt:
                  '"Generate an image of a rainy day, then analyze what you see in that image"',
              },
              {
                label: "Text Processing + Weather:",
                prompt:
                  "\"Summarize this text and check the weather: 'I'm planning a trip to London next week...'\"",
              },
            ]}
          />
        </Block>

        <Block title="HTTP MCP in Action: AI Models Demo">
          <P>Watch your agent use both local filesystem and remote AI models through HTTP MCP:</P>
          <Media
            src="https://cdn.voltagent.dev/docs/tutorial/mcp-hugging-face-demo.gif"
            width={1032}
            height={720}
            alt="HTTP MCP Hugging Face Demo - Agent using AI models and filesystem together"
            caption="Powerful combination: Local file operations + Remote AI model access via HTTP MCP"
          />
        </Block>

        <Block title="What Makes This Incredible">
          <P>In the demo above, you're seeing:</P>
          <List cols>
            <Li>Local weather data retrieval</Li>
            <Li>Remote AI image generation</Li>
            <Li>File system write operations</Li>
            <Li>Seamless tool coordination</Li>
          </List>
        </Block>

        <Cells>
          <Cell title="AI Capabilities You Get">
            <List>
              <Li>Image generation from text</Li>
              <Li>Image analysis & classification</Li>
              <Li>Language translation</Li>
              <Li>Text summarization</Li>
              <Li>Question answering</Li>
              <Li>Sentiment analysis</Li>
            </List>
          </Cell>
          <Cell title="Why This is Powerful">
            <List>
              <Li>Zero AI model hosting costs</Li>
              <Li>Access to latest models instantly</Li>
              <Li>Combine multiple AI capabilities</Li>
              <Li>Scale without infrastructure</Li>
              <Li>Mix local tools + remote AI</Li>
              <Li>Production-ready immediately</Li>
            </List>
          </Cell>
        </Cells>
      </Section>

      <Section
        title="Explore the Complete MCP Directory"
        lead="This is just a sample! VoltAgent maintains a growing directory of MCP servers with detailed setup instructions, code examples, and tool capabilities for each service."
      >
        <List>
          <Li>
            <strong>10+ Ready-to-use servers</strong> with copy-paste configurations
          </Li>
          <Li>
            <strong>Detailed tool listings</strong> showing exactly what each server can do
          </Li>
          <Li>
            <strong>Live examples</strong> and implementation guides
          </Li>
        </List>
        <div>
          <a
            href="https://voltagent.dev/mcp/"
            target="_blank"
            rel="noreferrer"
            className="nre-btn nre-btn--dark nre-btn--sm"
          >
            Browse Full MCP Directory
            <ArrowRightIcon width={16} height={16} strokeWidth={1.5} aria-hidden="true" />
          </a>
        </div>
      </Section>

      <Section title="What's Next?">
        <P lg>
          You now have an agent that can access external systems through MCP. In the final tutorial,
          we'll learn about subagents - creating teams of specialized agents that work together.
        </P>
      </Section>
    </TutorialLayout>
  );
}
