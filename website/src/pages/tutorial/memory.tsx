import {
  A,
  Block,
  Callout,
  Cell,
  Cells,
  Chat,
  Code,
  Compare,
  CompareCol,
  Li,
  List,
  Media,
  P,
  Section,
  Step,
  Steps,
} from "../../components/nre-landing/TutorialKit";
import { TutorialLayout } from "../../components/tutorial/TutorialLayout";

export default function TutorialMemory() {
  return (
    <TutorialLayout
      currentStep={3}
      totalSteps={5}
      stepTitle="Memory: Agents That Remember"
      stepDescription="Learn how to give your agents memory to maintain context across conversations"
      nextStepUrl="/tutorial/mcp"
      prevStepUrl="/tutorial/chatbot-problem"
      video={{
        src: "https://www.youtube.com/embed/agy4YjzPEJ8",
        title: "VoltAgent Memory Tutorial - Agents That Remember",
      }}
    >
      <Section
        title="The Problem: Agents with Amnesia"
        lead="Your agent can use tools, but every conversation starts from scratch. It can't remember previous interactions, learn from past conversations, or build context over time."
      >
        <Compare>
          <CompareCol
            tone="bad"
            title="Without Memory"
            items={[
              "Asks for the same information repeatedly",
              "Can't build on previous conversations",
              "No user preferences or context",
            ]}
          />
          <CompareCol
            tone="good"
            title="With Memory"
            items={[
              "Remembers user details and preferences",
              "Builds context across conversations",
              "Learns from interactions",
            ]}
          />
        </Compare>
      </Section>

      <Section
        title="Types of Agent Memory"
        lead="Different types of memory serve different purposes. Let's understand what each one does:"
      >
        <Block title="Automatic Memory (Zero Configuration)">
          <List>
            <Li>Memory is enabled by default when you create an agent</Li>
            <Li>
              Creates <code>.voltagent/memory.db</code> file in your project
            </Li>
            <Li>Conversation history is automatically saved</Li>
            <Li marker="warn">
              <strong>Requires userId to function properly</strong>
            </Li>
          </List>
        </Block>

        <Callout
          title={
            <>
              Critical: <code>userId</code> Required for Memory
            </>
          }
        >
          <P>
            Without a <code>userId</code>, your agent can't properly isolate and store
            conversations. This is the most common reason why memory "doesn't work" in VoltAgent.
          </P>
        </Callout>
      </Section>

      <Section
        title="Memory in Action: Test Your Agent"
        lead="Run your weather agent and test memory functionality. The key is setting a userId - without it, memory won't work properly."
      >
        <Block title="Testing with VoltOps Console">
          <Steps>
            <Step>
              <p>
                Go to <A href="https://console.voltagent.dev">console.voltagent.dev</A>
              </p>
            </Step>
            <Step>
              <p>
                Click the <strong>Settings icon</strong> (gear) in the chat interface
              </p>
            </Step>
            <Step>
              <p>
                Set <code>userId</code> to something like <code>"sarah-123"</code>
              </p>
            </Step>
            <Step>
              <p>
                Set <code>conversationId</code> to <code>"test-memory"</code>
              </p>
            </Step>
            <Step>
              <p>Now test the conversation below!</p>
            </Step>
          </Steps>
        </Block>

        <Block title="See Memory in Action">
          <P>
            This demo shows how memory works with proper userId and conversationId settings in
            VoltOps:
          </P>
          <Media
            src="https://cdn.voltagent.dev/docs/tutorial/voltops-memory-demo.gif"
            width={1036}
            height={720}
            alt="VoltOps Memory Demo - Agent remembering user information"
            caption="Memory working: Agent remembers the user's name across messages"
          />
        </Block>

        <Block title="Test Scenario (with userId set)">
          <Chat
            turns={[
              { who: "1st Message:", text: '"Hi, my name is Sarah."' },
              { who: "Agent:", agent: true, text: '"Hello Sarah! How can I help you?"' },
              { who: "2nd Message:", text: '"What\'s the weather in London today?"' },
              { who: "Agent:", agent: true, text: '"Checking London weather for you..."' },
              { who: "3rd Message:", text: '"What\'s my name again?"' },
              { who: "Agent (with memory):", agent: true, text: '"Your name is Sarah!"' },
            ]}
          />
        </Block>

        <Callout title="The Power of Proper Memory Setup!">
          <P>
            With the correct userId and conversationId, your agent now remembers previous
            conversations and provides a natural, contextual experience. This transforms user
            experience from robotic to human-like.
          </P>
        </Callout>
      </Section>

      <Section
        title="User and Conversation IDs"
        lead={
          <>
            In real applications, you have multiple users and conversations. VoltAgent uses{" "}
            <code>userId</code> and <code>conversationId</code> to keep them separate.{" "}
            <strong>userId is mandatory for proper memory functionality.</strong>
          </>
        }
      >
        <Cells>
          <Cell title="userId">
            <List>
              <Li>Unique identifier for each user</Li>
              <Li>Users can't see each other's conversations</Li>
              <Li>Example: "user-123", "john@email.com"</Li>
            </List>
          </Cell>
          <Cell title="conversationId">
            <List>
              <Li>Unique identifier for each conversation thread</Li>
              <Li>Users can have multiple conversations</Li>
              <Li>Example: "support-case-456", "chat-xyz"</Li>
            </List>
          </Cell>
        </Cells>

        <Code language="typescript">
          {`// ❌ WITHOUT userId - Memory won't work properly
const badResponse = await agent.generateText("Hi, my name is Alice.");
// Uses default userId, memory isolation fails

// ✅ WITH userId - Memory works correctly
const response1 = await agent.generateText("Hi, my name is Alice.", {
  userId: "alice-123",              // REQUIRED for memory to work
  conversationId: "chat-session-1"  // Optional but recommended
});

const response2 = await agent.generateText("What's my name?", {
  userId: "alice-123",              // SAME userId = access to memory
  conversationId: "chat-session-1" // SAME conversation = full context
});
// Agent: "Your name is Alice!" ✅ Memory working!

// Different user = isolated memory
const response3 = await agent.generateText("Hello, I'm Bob.", {
  userId: "bob-456",               // DIFFERENT userId = separate memory
  conversationId: "chat-session-2"
});

// Same user, new conversation = fresh start but same user profile
const response4 = await agent.generateText("Let's talk about something new.", {
  userId: "alice-123",              // SAME user
  conversationId: "new-topic"      // NEW conversation = fresh context
});`}
        </Code>
      </Section>

      <Section
        title="Memory Options"
        lead="VoltAgent offers different memory types. Choose the one that fits your needs."
      >
        <Cells>
          <Cell title="LibSQLMemoryAdapter (SQLite/Turso)">
            <List>
              <Li>Optional persistent storage via adapter</Li>
              <Li>Local SQLite file</Li>
              <Li>Turso support</Li>
              <Li>Perfect for development</Li>
            </List>
          </Cell>
          <Cell title="Default InMemory (no persistence)">
            <List>
              <Li>Very fast</Li>
              <Li>Ideal for testing and development</Li>
              <Li marker="warn">Data lost when app restarts</Li>
            </List>
          </Cell>
          <Cell title="PostgreSQL">
            <List>
              <Li>Enterprise-grade</Li>
              <Li>Complex queries</Li>
              <Li>Perfect for production</Li>
            </List>
          </Cell>
          <Cell title="Supabase">
            <List>
              <Li>Cloud-based</Li>
              <Li>Easy setup</Li>
              <Li>Auto-scaling</Li>
            </List>
          </Cell>
        </Cells>
      </Section>

      <Section
        title="Custom Memory Options"
        lead="If the default memory isn't enough, you can create your own memory provider."
      >
        <Code language="typescript">
          {`// Completely disable memory
const statelessAgent = new Agent({
  name: "Stateless Agent",
  instructions: "This agent remembers nothing.",

  model: openai("gpt-4o-mini"),
  memory: false // Memory disabled
});`}
        </Code>

        <Code language="typescript">
          {`import { InMemoryStorage } from "@voltagent/core";

const fastAgent = new Agent({
  name: "Fast Agent",
  instructions: "This agent stores memory in RAM.",

  model: openai("gpt-4o-mini"),
  memory: new InMemoryStorage()
});`}
        </Code>

        <Code language="typescript">
          {`import { PostgreSQLStorage } from "@voltagent/postgres";

const productionAgent = new Agent({
  name: "Production Agent",
  instructions: "This agent stores memory in PostgreSQL.",

  model: openai("gpt-4o-mini"),
  memory: new PostgreSQLStorage({
    connectionString: process.env.DATABASE_URL
  })
});`}
        </Code>
      </Section>

      <Section title="Best Practices" lead="Follow these tips to use memory effectively.">
        <Compare>
          <CompareCol
            tone="good"
            title="Do This"
            items={[
              "Always use userId and conversationId",
              "Consider user privacy",
              "Use PostgreSQL/Supabase in production",
              "Use InMemory for testing",
            ]}
          />
          <CompareCol
            tone="bad"
            title="Don't Do This"
            items={[
              "Don't ignore memory limits",
              "Don't log sensitive information",
              "Don't forget to handle memory errors",
              "Don't use InMemory in production",
            ]}
          />
        </Compare>
      </Section>

      <Section
        title="Using Memory via REST API"
        lead="If you're building a web app or mobile app, you'll likely call your VoltAgent via REST API. Here's how to properly set userId and conversationId in API calls."
      >
        <Block title="API Server URL">
          <P>
            Your VoltAgent automatically starts an API server on port 3141 (or another available
            port):
          </P>
          <Code bare plain language="bash">
            {`✓ HTTP Server: http://localhost:3141
✓ Swagger UI: http://localhost:3141/ui`}
          </Code>
        </Block>

        <Code language="bash">
          {`# ❌ Without userId - Memory won't work
curl -X POST http://localhost:3141/agents/my-agent/text \\
     -H "Content-Type: application/json" \\
     -d '{
       "input": "Hi, my name is Sarah. What's the weather like?"
     }'`}
        </Code>

        <Code language="bash">
          {`# ✅ With userId and conversationId - Memory works!
curl -X POST http://localhost:3141/agents/my-agent/text \\
     -H "Content-Type: application/json" \\
     -d '{
       "input": "Hi, my name is Sarah. What\\'s the weather like?",
       "options": {
         "userId": "sarah-123",
         "conversationId": "weather-chat-001"
       }
     }'

# Follow-up message in same conversation
curl -X POST http://localhost:3141/agents/my-agent/text \\
     -H "Content-Type: application/json" \\
     -d '{
       "input": "What was my name again?",
       "options": {
         "userId": "sarah-123",
         "conversationId": "weather-chat-001"
       }
     }'
# Response: "Your name is Sarah!" ✅`}
        </Code>

        <Code language="javascript">
          {`// Frontend code example
const userId = getCurrentUserId(); // Get from your auth system
const conversationId = generateConversationId(); // Generate or get existing

async function chatWithAgent(message) {
  const response = await fetch('http://localhost:3141/agents/my-agent/text', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      input: message,
      options: {
        userId: userId,           // REQUIRED for memory
        conversationId: conversationId, // Optional but recommended
        temperature: 0.7,
        maxTokens: 500
      }
    })
  });

  const result = await response.json();
  return result.data;
}

// Usage
await chatWithAgent("Hi, I'm Sarah. What's the weather?");
await chatWithAgent("What's my name?"); // Will remember "Sarah"`}
        </Code>

        <Block title="Key Points for API Usage">
          <Steps>
            <Step>
              <p>
                Always include <code>userId</code> in the <code>options</code> object
              </p>
            </Step>
            <Step>
              <p>
                Use the same <code>userId</code> for the same user across all requests
              </p>
            </Step>
            <Step>
              <p>
                Use the same <code>conversationId</code> to maintain conversation context
              </p>
            </Step>
            <Step>
              <p>
                Generate new <code>conversationId</code> for new conversation threads
              </p>
            </Step>
            <Step>
              <p>
                Check <A href="http://localhost:3141/ui">http://localhost:3141/ui</A> for
                interactive API docs
              </p>
            </Step>
          </Steps>
        </Block>
      </Section>
    </TutorialLayout>
  );
}
