import {
  A,
  Block,
  Callout,
  Chat,
  Code,
  Compare,
  CompareCol,
  Li,
  List,
  Media,
  Note,
  P,
  PairTable,
  Section,
  Step,
  Steps,
  Sub,
  Walkthrough,
  type WalkthroughItem,
} from "../../components/nre-landing/TutorialKit";
import { TutorialLayout } from "../../components/tutorial/TutorialLayout";

const TOOL_CODE = `import { VoltAgent, Agent, createTool } from "@voltagent/core";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";

const getWeatherTool = createTool({
  name: "get_weather",
  description: "Get current weather for any city",
  parameters: z.object({
    location: z.string().describe("City and state, e.g. New York, NY"),
  }),
  execute: async ({ location }) => {
    // In production, you'd call a real weather API
    console.log("Getting weather for " + location + "...");
    // Simple demo logic
    if (location.toLowerCase().includes("new york")) {
      return { temperature: "18°C", condition: "Partly cloudy" };
    }
    return { temperature: "24°C", condition: "Sunny" };
  }
});

const agent = new Agent({
  name: "my-agent",
  instructions: "A helpful assistant that can check weather",
  model: openai("gpt-4o-mini"),
  tools: [getWeatherTool],
});

new VoltAgent({
  agents: { agent },
});`;

const TOOL_PARTS: WalkthroughItem[] = [
  {
    id: "tool_definition",
    title: '"I need to define what the tool does"',
    body: "createTool is your starting point. Give it a clear name and description so the LLM knows when to use it.",
    lines: "5,20",
  },
  {
    id: "tool_meta",
    title: '"What should I call it?"',
    body: "Name and description tell the LLM what this tool does and when to use it. Be descriptive but concise.",
    lines: "6-7",
  },
  {
    id: "parameters",
    title: '"What inputs does it need?"',
    body: "Use Zod schemas to define and validate inputs. This gives you type safety and runtime validation.",
    lines: "8-10",
  },
  {
    id: "execute",
    title: '"What should it actually do?"',
    body: "The execute function is where the magic happens. Call APIs, query databases, whatever you need.",
    lines: "11-19",
  },
  {
    id: "agent",
    title: '"How do I give it to my agent?"',
    body: "Add the tool to your agent's tools array. The agent will automatically understand when to use it.",
    lines: "22-27",
  },
];

function TheMagic() {
  return (
    <>
      Your agent now <strong>takes action</strong> instead of giving advice. It calls your{" "}
      <code>get_weather</code> function automatically and provides real data. This is the power of
      tools.
    </>
  );
}

export default function ChatbotProblemTutorial() {
  return (
    <TutorialLayout
      currentStep={2}
      totalSteps={5}
      stepTitle="The Chatbot Problem: Why Basic Agents Are Useless"
      stepDescription="Understanding the limitations of basic agents and why they need tools"
      prevStepUrl="/tutorial/introduction"
      nextStepUrl="/tutorial/memory"
      video={{
        src: "https://www.youtube.com/embed/QVLUGG2ZhTI",
        title: "VoltAgent Chatbot Problem Tutorial - Why Basic Agents Are Useless",
      }}
    >
      <Section
        title="Why Most Chatbots Fail"
        lead="You've probably interacted with dozens of chatbots. Most of them are frustrating, limited, and feel like talking to a very sophisticated answering machine. Here's why:"
      >
        <Compare>
          <CompareCol
            tone="bad"
            title="Traditional Chatbots"
            items={[
              "Pre-scripted responses only",
              "Can't perform real actions",
              "No memory between conversations",
              "Break with unexpected inputs",
            ]}
          />
          <CompareCol
            tone="good"
            title="AI Agents"
            items={[
              "Understand context and intent",
              "Use tools to take real actions",
              "Remember and learn from interactions",
              "Handle complex, multi-step tasks",
            ]}
          />
        </Compare>
      </Section>

      <Section
        title="Real-World Example: Customer Support"
        lead="Let's see the difference in action. Imagine a customer needs help with a billing issue:"
      >
        <PairTable
          head={["What Users Want", "What Your Agent Says"]}
          rows={[
            ['"Book a meeting room for 3pm"', "\"I can't book rooms, but here's how...\""],
            ['"Check our website\'s status"', '"I can\'t check websites, but you should..."'],
            ['"Generate a sales report"', '"I can\'t generate reports, but try..."'],
            ['"Order lunch for the team"', '"I can\'t order food, but here are some..."'],
            ['"Deploy the new feature"', '"I can\'t deploy code, but the process is..."'],
          ]}
        />
        <Callout title="The Reality Check">
          <P>
            After a week, users stop using your "AI assistant" because it's just a fancy search
            engine that can't actually assist with anything. Sound familiar?
          </P>
        </Callout>
      </Section>

      <Section
        wide
        title="The Solution: Give Your Agent Tools"
        lead="Let's fix your useless chatbot by adding a real tool. Hover over the explanations to see how each part works."
      >
        <Walkthrough
          file="src/index.ts"
          code={TOOL_CODE}
          items={TOOL_PARTS}
          label="The weather tool, part by part"
        />
        <Note title="The Magic">
          <TheMagic />
        </Note>
      </Section>

      <Section
        title="Testing in VoltOps Console"
        lead="Now let's test your tool-powered agent in the VoltOps console."
      >
        <Block title="Step-by-Step Testing">
          <Steps>
            <Step title="Update your code with the tool (above) and save the file">
              <Sub>Your agent will automatically reload with the new tool</Sub>
            </Step>
            <Step title="Go back to VoltOps Console:">
              <p>
                <A href="https://console.voltagent.dev">console.voltagent.dev</A>
              </p>
            </Step>
            <Step title="Try these inputs to see your tool in action:">
              <Code bare language="text">
                What's the weather in New York?
              </Code>
              <Code bare language="text">
                Check weather in San Francisco
              </Code>
              <Code bare language="text">
                Is it sunny in Tokyo?
              </Code>
            </Step>
          </Steps>
        </Block>

        <Block title="See Your Tool in Action">
          <P>This is what happens when you ask your agent about weather:</P>
          <Media
            src="https://cdn.voltagent.dev/docs/tutorial/voltops-tool-demo.gif"
            width={1036}
            height={720}
            alt="VoltAgent Tool Demo - Weather tool in action"
            caption="Your agent now executes tools automatically and provides real data"
          />
        </Block>

        <Block title="Debug & Monitor">
          <P>In the VoltOps console, you'll see:</P>
          <List>
            <Li>Tool execution logs</Li>
            <Li>Agent reasoning process</Li>
            <Li>Response time metrics</Li>
            <Li>Error tracking</Li>
          </List>
        </Block>
      </Section>

      <Section
        title="The Transformation: From Chatbot to Agent"
        lead="Watch how your agent's behavior completely changes with just one tool."
      >
        <Compare>
          <CompareCol tone="bad" title="Before (Useless Chatbot)">
            <Chat
              turns={[
                { who: "User:", text: '"What\'s the weather in NYC?"' },
                {
                  who: "Agent:",
                  agent: true,
                  text: '"I can\'t check current weather data. Try checking weather.com or your local weather app."',
                },
              ]}
            />
          </CompareCol>
          <CompareCol tone="good" title="After (Real Agent)">
            <Chat
              turns={[
                { who: "User:", text: '"What\'s the weather in NYC?"' },
                {
                  who: "Agent:",
                  agent: true,
                  text: '"Let me check that for you... The current weather in New York is 18°C with partly cloudy conditions."',
                },
              ]}
            />
          </CompareCol>
        </Compare>
        <Callout title="The Magic">
          <P>
            <TheMagic />
          </P>
        </Callout>
      </Section>
    </TutorialLayout>
  );
}
