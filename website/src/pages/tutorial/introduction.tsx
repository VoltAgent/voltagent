import Link from "@docusaurus/Link";
import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { DiscordLogo } from "../../../static/img/logos/discord";
import { GitHubLogo } from "../../../static/img/logos/github";
import {
  A,
  Block,
  Callout,
  Cell,
  Cells,
  Code,
  Compare,
  CompareCol,
  LessonCta,
  Li,
  List,
  Media,
  Note,
  P,
  Section,
  Step,
  Steps,
  Walkthrough,
  type WalkthroughItem,
} from "../../components/nre-landing/TutorialKit";
import { TutorialLayout } from "../../components/tutorial/TutorialLayout";

const AGENT_CODE = `import { VoltAgent, Agent } from "@voltagent/core";
import { openai } from "@ai-sdk/openai";

// Define a simple agent
const agent = new Agent({
  name: "my-agent",
  instructions: "A helpful assistant that answers questions without using tools",
  model: openai("gpt-4o-mini"),
});

// Initialize VoltAgent with your agent(s)
new VoltAgent({
  agents: { agent },
});

// Your agent is now running!
// Visit console.voltagent.dev to interact`;

const AGENT_PARTS: WalkthroughItem[] = [
  {
    id: "agent",
    title: '"I need an AI agent"',
    body: "The Agent class is your AI's personality container. It defines who your AI is and how it should behave.",
    lines: "4-5,9",
  },
  {
    id: "name",
    title: '"What to call it?"',
    body: "Give it a descriptive name. Think of it like naming a function - choose something that tells you what this agent does.",
    lines: "6",
  },
  {
    id: "behavior",
    title: '"How should it behave?"',
    body: "Instructions define your agent's personality and behavior. The LLM provider handles the AI communication layer.",
    lines: "7",
  },
  {
    id: "model",
    title: '"Which AI to use?"',
    body: "Choose your AI model like a database. gpt-4o-mini is fast and cheap, gpt-4 is more powerful for complex reasoning.",
    lines: "8",
  },
  {
    id: "server",
    title: '"How to make it accessible?"',
    body: "VoltAgent is your server - like Express.js but for AI agents. Handles HTTP, WebSocket, and connects to VoltOps.",
    lines: "11-14,16-17",
  },
];

const SERVER_OUTPUT = `══════════════════════════════════════════════════
  VOLTAGENT SERVER STARTED SUCCESSFULLY
══════════════════════════════════════════════════
  ✓ HTTP Server:  http://localhost:3141
  ✓ Swagger UI:   http://localhost:3141/ui

  Test your agents with VoltOps Console: https://console.voltagent.dev
══════════════════════════════════════════════════`;

export default function TutorialIntroduction() {
  return (
    <TutorialLayout
      currentStep={1}
      totalSteps={5}
      stepTitle="Introduction: Build AI Agents That Actually Work"
      stepDescription="Learn to create production-ready AI agents with tools, memory, and real-world integrations. No fluff, just working code."
      nextStepUrl="/tutorial/chatbot-problem"
      video={{
        src: "https://www.youtube.com/embed/CZ07r351T1k",
        title: "VoltAgent Introduction - Build AI Agents That Actually Work",
      }}
    >
      <Section
        title="Why Do You Need VoltAgent?"
        lead="Building AI agents from scratch is like building a web app without React or Express. You'll spend months writing boilerplate instead of focusing on your actual business logic."
      >
        <Compare>
          <CompareCol
            tone="bad"
            title="Without a Framework"
            items={[
              "Manual API calls to OpenAI/Claude",
              "Custom conversation state management",
              "Manual tool integration and execution",
              "No debugging, monitoring, or observability",
              "Complex agent coordination logic",
            ]}
          />
          <CompareCol
            tone="good"
            title="With VoltAgent"
            items={[
              "Unified API for all LLM providers",
              "Built-in conversation memory",
              "Tool system with automatic execution",
              "VoltOps: Real-time debugging & monitoring",
              "Multi-agent coordination out of the box",
            ]}
          />
        </Compare>
      </Section>

      <Section
        title="What is VoltAgent?"
        lead={
          <>
            VoltAgent is a <strong>TypeScript-first framework</strong> for building AI agents. Think
            of it as the "Express.js for AI agents" - it handles the plumbing so you can focus on
            building.
          </>
        }
      >
        <Callout title="Core Philosophy">
          <List>
            <Li>
              <strong>Modular:</strong> Use only what you need
            </Li>
            <Li>
              <strong>Developer-First:</strong> Made for how developers actually work
            </Li>
            <Li>
              <strong>Production-Ready:</strong> Monitoring, scaling, and deployment built-in
            </Li>
          </List>
        </Callout>
      </Section>

      <Section
        title="Getting Started in 60 Seconds"
        lead="Create a new VoltAgent project and have a working AI agent in under a minute:"
      >
        <Block title="Step-by-Step Setup">
          <Steps>
            <Step title="Create Your Project">
              <Code bare language="bash">
                npm create voltagent-app@latest
              </Code>
            </Step>
            <Step title="Navigate to Project">
              <Code bare language="bash">
                cd my-voltagent-app
              </Code>
            </Step>
            <Step title="Add Your API Key">
              <p>
                Create or edit the <code>.env</code> file and add your OpenAI API key:
              </p>
              <Code bare language="bash">
                OPENAI_API_KEY=your-api-key-here
              </Code>
              <p>
                Get your API key from{" "}
                <A href="https://platform.openai.com/api-keys">OpenAI Platform</A>
              </p>
            </Step>
            <Step title="Start Your Agent">
              <Code bare language="bash">
                npm run dev
              </Code>
            </Step>
          </Steps>
        </Block>

        <Block title="Success! Your agent is running">
          <P>You should see this in your terminal:</P>
          <Code plain language="bash">
            {SERVER_OUTPUT}
          </Code>
          <P>
            Visit <A href="https://console.voltagent.dev">console.voltagent.dev</A> to find your
            agent and start chatting:
          </P>
          <Media
            src="https://cdn.voltagent.dev/docs/tutorial/voltagent-voltops-demo.gif"
            width={1036}
            height={720}
            alt="VoltOps Dashboard Demo - How to find your agent and start chatting"
          />
          <P>The code below shows exactly what you just created.</P>
        </Block>
      </Section>

      <Section
        wide
        title="Your Agent Code"
        lead="This is what gets generated for you. Hover over the explanations to see how each part works."
      >
        <Walkthrough
          centered
          file="src/index.ts"
          code={AGENT_CODE}
          items={AGENT_PARTS}
          label="Your agent code, part by part"
        />
        <Note title="The Result">
          In just 15 lines of code, you've created a production-ready AI agent with monitoring,
          debugging, and a web interface. That's the power of VoltAgent - less boilerplate, more
          building.
        </Note>
      </Section>

      <Section
        title="Meet VoltOps: Your Agent Console"
        lead={
          <>
            VoltOps is your agent's dashboard. When you start your agent, it automatically connects
            to <A href="https://console.voltagent.dev">console.voltagent.dev</A> where you can chat
            with it in real-time.
          </>
        }
      >
        <Block title="What You'll See">
          <List cols>
            <Li>Real-time chat interface</Li>
            <Li>Agent performance metrics</Li>
            <Li>Conversation logs and debugging</Li>
            <Li>Live code updates</Li>
          </List>
        </Block>
      </Section>

      <Section
        title="Your Learning Journey"
        lead="We'll build your agent step by step, each tutorial adding one crucial capability:"
      >
        <Steps>
          <Step title="The Chatbot Problem">
            Why simple chatbots fail and what makes AI agents different. Learn the fundamental
            concepts before diving into code.
          </Step>
          <Step title="Tools: Give Your Agent Superpowers">
            Create custom tools that let your agent actually do things: send emails, manage
            databases, call APIs, and more.
          </Step>
          <Step title="Memory: Remember Every Conversation">
            Add persistent memory so your agent remembers users, past conversations, and builds
            context over time.
          </Step>
          <Step title="MCP: Connect to Everything">
            Use Model Context Protocol to connect your agent to GitHub, Slack, databases, and any
            external system you need.
          </Step>
          <Step title="Subagents: Build Agent Teams">
            Create specialized agents that work together to handle complex workflows and enterprise
            use cases.
          </Step>
        </Steps>
      </Section>

      <Section title="What You Need to Know" lead="This tutorial assumes basic familiarity with:">
        <Cells>
          <Cell title="Required">
            <List>
              <Li marker="check">Basic TypeScript/JavaScript</Li>
              <Li marker="check">Node.js and npm</Li>
              <Li marker="check">Understanding of APIs</Li>
            </List>
          </Cell>
          <Cell title="Helpful (But Not Required)">
            <List>
              <Li>Experience with AI/LLMs</Li>
              <Li>Database knowledge</Li>
              <Li>DevOps experience</Li>
            </List>
          </Cell>
        </Cells>
      </Section>

      <LessonCta
        title="Ready to Build AI Agents?"
        body="Transform from chatbot builder to AI agent architect in just 5 tutorials"
        meta="4 more steps • 15 min • Production-ready"
      >
        <Link to="/tutorial/chatbot-problem" className="nre-btn nre-btn--dark">
          Start Tutorial Journey
          <ArrowRightIcon strokeWidth={1.5} aria-hidden="true" />
        </Link>
      </LessonCta>

      <div className="nre-tut-help nre-body-md">
        <span>Questions?</span>
        <a
          href="https://github.com/voltagent/voltagent"
          target="_blank"
          rel="noreferrer"
          className="nre-tut-help__link"
        >
          <GitHubLogo />
          GitHub
        </a>
        <a
          href="https://s.voltagent.dev/discord"
          target="_blank"
          rel="noreferrer"
          className="nre-tut-help__link"
        >
          <DiscordLogo />
          Discord
        </a>
      </div>
    </TutorialLayout>
  );
}
