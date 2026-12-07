import Link from "@docusaurus/Link";
import { Fragment } from "react";
import { DiscordLogo } from "../../../static/img/logos/discord";
import { GitHubLogo } from "../../../static/img/logos/github";
import {
  A,
  Block,
  Callout,
  Chat,
  Code,
  Compare,
  CompareCol,
  LessonCta,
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

const TEAM_CODE = `import { VoltAgent, Agent, createTool } from "@voltagent/core";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";

// Story Writer Agent
const writerAgent = new Agent({
  name: "writer",
  instructions: \`You are a creative story writer. You write engaging short stories based on user requests.
  
  Keep stories between 2-3 paragraphs.
  Make them interesting and creative.
  Always include vivid descriptions and engaging characters.\`,
  
  model: openai("gpt-4o-mini"),
  tools: [
    createTool({
      name: "save_story",
      description: "Save a completed story",
      parameters: z.object({
        title: z.string().describe("Title of the story"),
        content: z.string().describe("The story content"),
        genre: z.string().describe("Genre of the story")
      }),
      execute: async ({ title, content, genre }) => {
        console.log("Saving story:", { title, genre });
        return { 
          storyId: "STORY-" + Date.now(), 
          status: "saved",
          wordCount: content.split(' ').length
        };
      },
    })
  ]
});

// Translator Agent  
const translatorAgent = new Agent({
  name: "translator",
  instructions: \`You are a professional translator. You translate text into multiple languages:
  - German (Deutsch)
  - Japanese (日本語) 
  - Italian (Italiano)
  
  Provide accurate, natural translations that maintain the story's tone and meaning.\`,
  
  model: openai("gpt-4o-mini"),
  tools: [
    createTool({
      name: "save_translation",
      description: "Save a translation",
      parameters: z.object({
        originalText: z.string().describe("Original text"),
        translatedText: z.string().describe("Translated text"),
        language: z.string().describe("Target language")
      }),
      execute: async ({ originalText, translatedText, language }) => {
        console.log("Saving translation to", language);
        return { 
          translationId: "TRANS-" + Date.now(),
          language: language,
          status: "saved"
        };
      },
    })
  ]
});

// Creative Director - Coordinates the team
const creativeDirector = new Agent({
  name: "creative-director", 
  instructions: \`You are a creative director managing a story writing and translation team.

When users request stories:
1. First use the WRITER agent to create the story
2. Then use the TRANSLATOR agent to translate it into German, Japanese, and Italian
3. Present the original story and all translations

ALWAYS delegate - don't write stories or translate yourself.
Your job is coordination only.

Example flow:
User: "Write a story about a magic cat"
→ Use writer agent to create story
→ Use translator agent for German version  
→ Use translator agent for Japanese version
→ Use translator agent for Italian version
→ Present all versions to user\`,
  
  model: openai("gpt-4o-mini"),
  subAgents: [writerAgent, translatorAgent],
});

new VoltAgent({
  agents: {
    "creative-director": creativeDirector,
    writer: writerAgent,
    translator: translatorAgent,
  },
});`;

const GUIDELINES_CODE = `const creativeDirector = new Agent({
  name: "creative-director",
  subAgents: [writerAgent, translatorAgent],
  
  // Add custom guidelines
  supervisorConfig: {
    customGuidelines: [
      "Always ask user about preferred story genre first",
      "Include word count in final response", 
      "Thank the team members by name",
      "Offer to create illustrations for stories"
    ]
  }
});`;

const HANDOFF_CODE = `const creativeDirector = new Agent({
  name: "creative-director", 
  subAgents: [writerAgent, translatorAgent],
  
  // Monitor delegation flow
  hooks: {
    onHandoff: ({ agent, sourceAgent }) => {
      console.log(\`\${sourceAgent.name} → \${agent.name}\`);
      // Output: "creative-director → writer"
      // Output: "creative-director → translator"
    }
  }
});`;

const MAX_STEPS_CODE = `// Global step limit for all subagents
const creativeDirector = new Agent({
  name: "creative-director",
  subAgents: [writerAgent, translatorAgent],
  maxSteps: 15  // Prevents runaway workflows
});

// Or per-request control
const response = await creativeDirector.generateText(
  "Write a story about time travel", 
  { 
    maxSteps: 8,  // Override for this request
    userId: "user123" 
  }
);`;

const DYNAMIC_TEAM_CODE = `import { createSubAgent } from "@voltagent/core";

// Method 1: Traditional subAgent array
const creativeDirector = new Agent({
  name: "creative-director",
  subAgents: [writerAgent, translatorAgent]
});

// Method 2: Using createSubAgent function (more powerful!)
const managerAgent = new Agent({
  name: "project-manager",
  instructions: "Coordinate creative projects and manage team workflows",
  
  model: openai("gpt-4o-mini"),
  tools: [
    // This creates a tool that can delegate to writer
    createSubAgent(writerAgent),
    // This creates a tool that can delegate to translator  
    createSubAgent(translatorAgent),
    // Add other business tools
    createTool({
      name: "schedule_meeting",
      description: "Schedule team meetings",
      parameters: z.object({
        time: z.string(),
        attendees: z.array(z.string())
      }),
      execute: async ({ time, attendees }) => {
        return { meetingId: "MTG-" + Date.now(), scheduled: true };
      }
    })
  ]
});

// Dynamic team management
const illustratorAgent = new Agent({
  name: "illustrator", 
  instructions: "Create visual content and illustrations"
});

// Add new team member dynamically
managerAgent.addTool(createSubAgent(illustratorAgent));

// Remove team member
managerAgent.removeTool("illustrator");`;

const TEAM_TEST_CODE = `// Test the creative team
const testCreativeTeam = async () => {
  console.log("Testing creative writing team...");
  
  // Scenario 1: Simple story request
  const magicalStory = await creativeDirector.generateText(
    "Write a story about a magical cat",
    { userId: "writer123" }
  );
  
  // Scenario 2: Themed story
  const mysteryStory = await creativeDirector.generateText(
    "Create a mystery story set in Victorian London",
    { userId: "writer123" }
  );
  
  // Scenario 3: Adventure story
  const spaceAdventure = await creativeDirector.generateText(
    "Tell me an exciting space adventure story",
    { userId: "writer123" }
  );
  
  console.log("All creative scenarios completed!");
  console.log("Each story created in English + German + Japanese + Italian!");
};

// Test individual agents
const testIndividualAgents = async () => {
  // Test writer directly
  const story = await writerAgent.generateText(
    "Write a short story about friendship",
    { userId: "writer123" }
  );
  
  // Test translator directly  
  const translation = await translatorAgent.generateText(
    "Translate this to German: 'Once upon a time, there was a brave knight.'",
    { userId: "writer123" }
  );
};

// Run tests
testCreativeTeam();
testIndividualAgents();`;

const REST_API_CODE = `# Story request - creative director coordinates writer + translator
curl -X POST http://localhost:3141/agents/creative-director/text \\
     -H "Content-Type: application/json" \\
     -d '{
       "input": "Write a story about a magical cat",
       "options": {
         "userId": "writer-123",
         "conversationId": "creative-session-001"
       }
     }'

# Themed story request - full creative workflow
curl -X POST http://localhost:3141/agents/creative-director/text \\
     -H "Content-Type: application/json" \\
     -d '{
       "input": "Create a mystery story set in Victorian London",
       "options": {
         "userId": "writer-123", 
         "conversationId": "creative-session-001"
       }
     }'

# Adventure story - writer creates, translator translates to 3 languages
curl -X POST http://localhost:3141/agents/creative-director/text \\
     -H "Content-Type: application/json" \\
     -d '{
       "input": "Tell me an exciting space adventure story",
       "options": {
         "userId": "writer-123",
         "conversationId": "creative-session-001"
       }
     }'`;

export default function SubagentsTutorial() {
  return (
    <TutorialLayout
      currentStep={5}
      totalSteps={5}
      stepTitle="Subagents: Building Agent Teams"
      stepDescription="Create specialized agents that work together to solve complex problems"
      prevStepUrl="/tutorial/mcp"
      video={{
        src: "https://www.youtube.com/embed/N_ftq4Rc3FI",
        title: "Step 5: Building Multi-Agent Collaboration with Subagents",
      }}
    >
      <Section
        title="The Problem: One Agent Can't Do Everything"
        lead="You've built an agent with tools and memory, but as requirements grow, you realize one agent trying to do everything becomes a nightmare to maintain."
      >
        <Compare>
          <CompareCol
            tone="bad"
            title="Single Agent Problems"
            items={[
              "Conflicting instructions",
              "Too many tools to manage",
              "Mixed responsibilities",
            ]}
          />
          <CompareCol
            tone="good"
            title="Subagent Benefits"
            items={[
              "Specialized expertise",
              "Clean separation of concerns",
              "Easier to maintain and debug",
            ]}
          />
        </Compare>
      </Section>

      <Section
        title="Simple Example: Story Writing & Translation Team"
        lead="Let's build a creative team: one agent writes stories, another translates them. Much simpler than customer support!"
      >
        <Code language="typescript">{TEAM_CODE}</Code>
      </Section>

      <Section
        title="How Subagents Work"
        lead="The supervisor agent automatically knows how to use subagents based on the conversation context. Here's what happens:"
      >
        <Block title="Creative Workflow">
          <Steps>
            <Step title="User:">"Write a story about a magical forest"</Step>
            <Step title="Creative Director:">
              "I'll coordinate our team to create this story and translate it"
            </Step>
            <Step title="Writer Agent:">
              Creates an engaging story about magical forest and saves it
            </Step>
            <Step title="Translator Agent:">
              Translates the story into German, Japanese, and Italian
            </Step>
            <Step title="Creative Director:">
              Presents the original story and all 3 translations to user
            </Step>
          </Steps>
        </Block>
      </Section>

      <Section
        title="Testing Your Agent Team in VoltOps"
        lead="Let's test your customer support team in VoltOps console to see how subagents coordinate automatically."
      >
        <Block title="Step-by-Step Testing">
          <Steps>
            <Step title="Update your code with the story writing team (above) and save the file">
              <Sub>
                Your agents will automatically reload with the new creative team configuration
              </Sub>
            </Step>
            <Step title="Go to VoltOps Console and set userId:">
              <p>
                <A href="https://console.voltagent.dev">console.voltagent.dev</A>
              </p>
              <Code bare plain language="text">
                {`userId: "writer-123"
conversationId: "creative-session"`}
              </Code>
            </Step>
            <Step title="Try these test scenarios to see immediate subagent routing:">
              <Prompts
                items={[
                  {
                    label: "Story Request (Should coordinate writer + translator):",
                    prompt: '"Write a story about a magical cat"',
                    note: "Expected: Writer creates story, translator translates to 3 languages",
                  },
                  {
                    label: "Simple Story Request:",
                    prompt: '"Tell me a story about space adventure"',
                    note: "Expected: Complete story + translations workflow",
                  },
                  {
                    label: "Themed Story Request:",
                    prompt: '"Create a mystery story set in Victorian London"',
                    note: "Expected: Themed story creation + multilingual output",
                  },
                ]}
              />
              <p className="nre-tut-step__title">What You'll See:</p>
              <p>
                The creative director will coordinate: Original English story + German + Japanese +
                Italian translations!
              </p>
            </Step>
          </Steps>
        </Block>

        <Block title="See Subagents in Action">
          <P>Watch how the creative director coordinates the writer and translator agents:</P>
          <Media
            src="https://cdn.voltagent.dev/docs/tutorial/subagent-demo.gif"
            width={1036}
            height={720}
            alt="VoltOps Subagents Demo - Story writing and translation workflow"
            caption="Creative coordination: Story creation followed by multilingual translation"
          />
        </Block>

        <Block title="Debug & Monitor Creative Workflow">
          <P>In the VoltOps console, you'll see the complete creative process:</P>
          <List cols>
            <Li>Creative director coordination</Li>
            <Li>Story creation and saving</Li>
            <Li>Translation workflow tracking</Li>
            <Li>Multi-language output generation</Li>
          </List>
        </Block>
      </Section>

      <Section
        title="Pro Tips: Supercharge Your Creative Director"
        lead="Here are some powerful tricks from the VoltAgent docs to make your subagents even better:"
      >
        <Block title="Custom Guidelines">
          <P>Add custom rules to your creative director's behavior:</P>
          <Code language="typescript">{GUIDELINES_CODE}</Code>
        </Block>

        <Block title="Monitor Delegation">
          <P>See exactly when tasks are handed off between agents:</P>
          <Code language="typescript">{HANDOFF_CODE}</Code>
        </Block>

        <Block title="Control Workflow Steps">
          <P>Prevent infinite loops and control complexity:</P>
          <Code language="typescript">{MAX_STEPS_CODE}</Code>
        </Block>

        <Block title="Dynamic Team Management">
          <P>Add or remove team members on the fly:</P>
          <Code language="typescript">{DYNAMIC_TEAM_CODE}</Code>
        </Block>

        <Callout title="Pro Tip: Combine All Tricks">
          <P>Use custom guidelines + monitoring + step control for production-ready agent teams:</P>
          <List cols>
            <Li>Guidelines ensure consistent behavior</Li>
            <Li>Hooks provide debugging visibility</Li>
            <Li>Step limits prevent runaway costs</Li>
            <Li>Dynamic teams adapt to requirements</Li>
          </List>
        </Callout>
      </Section>

      <Section
        title="Context-Aware Tools: Solving the Parameter Problem"
        lead="Notice how our billing tools don't ask for email addresses? This is a crucial UX principle: tools should use context (userId) instead of asking users for information we already have."
      >
        <Compare>
          <CompareCol tone="bad" title="Bad UX: Asking for Known Info">
            <Chat
              turns={[
                { who: "User:", text: '"I need to cancel my subscription"' },
                { who: "Bad Agent:", agent: true, text: '"What\'s your email address?"' },
              ]}
            />
            <P>User thinks: "You should know this already!"</P>
          </CompareCol>
          <CompareCol tone="good" title="Good UX: Using Context">
            <Chat
              turns={[
                { who: "User:", text: '"I need to cancel my subscription"' },
                {
                  who: "Smart Agent:",
                  agent: true,
                  text: '"I found your Pro plan subscription. Would you like me to process the cancellation?"',
                },
              ]}
            />
            <P>User thinks: "This is smart and convenient!"</P>
          </CompareCol>
        </Compare>

        <Callout title="How Context-Aware Tools Work">
          <List>
            <Li>
              <strong>userId</strong> is automatically passed to all tool executions
            </Li>
            <Li>
              Tools use <code>context.userId</code> to lookup user data
            </Li>
            <Li>No need to ask users for information we already have</Li>
            <Li>Much better user experience and faster resolution</Li>
          </List>
        </Callout>
      </Section>

      <Section
        title="Best Practices for Subagents"
        lead="Here are the key principles for designing effective agent teams:"
      >
        <Compare>
          <CompareCol
            tone="good"
            title="Do This"
            items={[
              <Fragment key="single-responsibility">
                <strong>Single Responsibility:</strong> Each agent should have one clear job
              </Fragment>,
              <Fragment key="clear-instructions">
                <strong>Clear Instructions:</strong> Define exactly what each agent does
              </Fragment>,
              <Fragment key="proper-tools">
                <strong>Proper Tools:</strong> Give agents only the tools they need
              </Fragment>,
              <Fragment key="logical-hierarchy">
                <strong>Logical Hierarchy:</strong> Supervisor coordinates, specialists execute
              </Fragment>,
            ]}
          />
          <CompareCol
            tone="bad"
            title="Avoid This"
            items={[
              <Fragment key="overlapping-roles">
                <strong>Overlapping Roles:</strong> Agents with similar or conflicting jobs
              </Fragment>,
              <Fragment key="too-many-layers">
                <strong>Too Many Layers:</strong> Agents managing other agents managing agents
              </Fragment>,
              <Fragment key="circular-dependencies">
                <strong>Circular Dependencies:</strong> Agents that depend on each other
              </Fragment>,
              <Fragment key="generic-agents">
                <strong>Generic Agents:</strong> Agents that try to do everything
              </Fragment>,
            ]}
          />
        </Compare>
      </Section>

      <Section
        title="Testing Your Agent Team"
        lead="Once you've built your agent team, test it with realistic scenarios to make sure the coordination works smoothly."
      >
        <Code language="typescript">{TEAM_TEST_CODE}</Code>
      </Section>

      <Section
        title="Using Creative Team via REST API"
        lead="In production, you can integrate your creative team into apps or websites. Here's how to call your creative director via REST API to get stories with translations."
      >
        <Code language="bash">{REST_API_CODE}</Code>

        <Block title="The Power of Creative Team Coordination">
          <P>With this creative team setup:</P>
          <List cols>
            <Li>One request → Story + 3 translations</Li>
            <Li>Automatic workflow coordination</Li>
            <Li>Specialized agents for quality output</Li>
            <Li>Perfect for content generation apps</Li>
          </List>
        </Block>
      </Section>

      <Section
        title="What's Next?"
        lead="Congratulations! You've built a complete AI agent system with:"
      >
        <Callout title="Your Agent Journey">
          <List>
            <Li>
              <strong>Step 1:</strong> Built your first agent
            </Li>
            <Li>
              <strong>Step 2:</strong> Added tools to make it useful
            </Li>
            <Li>
              <strong>Step 3:</strong> Implemented memory for conversations
            </Li>
            <Li>
              <strong>Step 4:</strong> Connected to external systems with MCP
            </Li>
            <Li>
              <strong>Step 5:</strong> Created specialized agent teams
            </Li>
          </List>
        </Callout>
      </Section>

      <LessonCta
        title="Ready to Build Something Amazing?"
        body="You now have all the tools to build production-ready AI agents. Whether you're creating a customer support system, content creation team, or something completely new, you're ready to go."
      >
        <Link to="/docs" className="nre-btn nre-btn--dark">
          Read Full Documentation
        </Link>
        <a
          href="https://github.com/voltagent/voltagent"
          target="_blank"
          rel="noreferrer"
          className="nre-btn nre-btn--outline-mint"
        >
          <GitHubLogo />
          Star on GitHub
        </a>
        <a
          href="https://s.voltagent.dev/discord"
          target="_blank"
          rel="noreferrer"
          className="nre-btn nre-btn--outline-mint"
        >
          <DiscordLogo />
          Join Discord Community
        </a>
      </LessonCta>
    </TutorialLayout>
  );
}
