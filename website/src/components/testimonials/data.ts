/* Community content shown in the testimonials sections of the landing page. */

export const testimonialTweetIds = [
  "1916955895709503681",
  "1929706642851193172",
  "1917264060225044707",
  "1950536117549486550",
  "1927072927213596780",
  "1927054751666999592",
  "1924486274448306320",
  "1924303206794059823",
  "1923352273452671399",
  "1920502438215250259",
  "1924058575485403362",
  "1916757463426302247",
  "1915200495461028321",
  "1924262217924653243",
];

export const linkedInPosts = [
  {
    id: "linkedin-1",
    profileImage: "https://cdn.voltagent.dev/website/testimonials/linkedin-user/luis-avi.jpeg",
    name: "Luis Aviles",
    title: "Senior Frontend Engineer | Full Stack | Angular | JavaScript | TypeScript",
    content:
      "I'm incredibly honored to be one of the top 10 contributors to the VoltAgent open-source AI agent framework! I've been contributing to this project for a few weeks now and it's been a fantastic experience. I'm a firm believer in the power of open-source to drive innovation, and this project is a perfect example of that.",
    url: "https://www.linkedin.com/feed/update/urn:li:activity:7341294748466323457/",
  },
  {
    id: "linkedin-2",
    profileImage: "https://cdn.voltagent.dev/website/testimonials/linkedin-user/emre.jpeg",
    name: "Emre Tezisci",
    title: "Product Marketer | Board Chair | Founder | Nonprofit Leader",
    content:
      "I built a 4-agent AI 'mini-team' to automate Reddit/HN research and draft content (and it kinda worked). This was not a production-ready tool. Just a scrappy experiment using: 🧠 VoltAgent (agent orchestration in TypeScript) 🔧 Composio (plug-and-play Reddit + Hacker News MCP tools) 💬 OpenAI GPT-4o (via Vercel AI SDK)",
    url: "https://www.linkedin.com/feed/update/urn:li:activity:7330969897214062592/",
  },
  {
    id: "linkedin-3",
    profileImage: "https://cdn.voltagent.dev/website/testimonials/linkedin-user/yusuf.jpeg",
    name: "Yusuf Eren",
    title: "Building AI Agents in TypeScript | LLMs | AWS | NestJS | MongoDB DBA | TypeScript",
    content:
      "Just made my first contribution to VoltAgent on GitHub! I added support for xsAI as a voice provider, making it easier to integrate voice features into AI agents. Big thanks to Omer Aplak for giving me this opportunity and trusting me to contribute.",
    url: "https://www.linkedin.com/feed/update/urn:li:activity:7326679429068316674/",
  },
  {
    id: "linkedin-4",
    profileImage: "https://cdn.voltagent.dev/website/testimonials/linkedin-user/zac-ros.jpeg",
    name: "Zac Rosenbauer",
    title: "Co-founder at Joggr | Using AI 🤖 to automate dev docs",
    content:
      "If you are building AI Agents or Agentic flows and your language of choice is TypeScript you 1000% need to checkout this framework 👇 VoltAgent - an open-source TypeScript framework for building and orchestrating AI agents with built-in visual observability and debugging capabilities. Backed by a solid team (Omer Aplak & Necati Ozmen) consisting of the former CTO/founder and head of growth at refine.dev.",
    url: "https://www.linkedin.com/feed/update/urn:li:activity:7341479739112509441/",
  },
];

export const discordMessages = [
  {
    username: "Helge Sverre",
    message: "How do you guys have the energy to ship shit so fast",
  },
  {
    username: "Bonjwa",
    message:
      "Whenever I'm feeling down I just know that no matter what, @Omer is always there for me 🤣",
  },
  {
    username: "bemijonathan",
    message:
      "Awesome job @Omer, this is impressive, also fact you started this just 2 weeks ago looking forward to pick a good first issue",
  },
  {
    username: "Gomino",
    message:
      "Hello guys great job on the DX, would love to see the console really working locally (without login required)",
  },
  {
    username: "power_of_zero",
    message:
      "Hi, firstly, I really like what you've done with VoltAgent. I've gave it a spin with Cline/DeepSeek which has done a pretty good job of spinning me up a basic Supervisor + 3 agent setup using Ragie MCP server for retrievals.",
  },
  {
    username: "Eric Muir",
    message:
      "Previously I was building it all with Langchain JS and their observability platform but yours makes tinkering a lot easier.",
  },
];

export const linkedInMessages = [
  {
    id: "linkedin-msg-1",
    username: "Can Tecim",
    title: "Senior Backend Developer",
    message:
      "I'm excited to see an innovative, well-designed typescript framework in the AI ecosystem. I hope it grows quickly with the community's support! I'm looking forward to seeing it in action within my project 🙌 .",
    avatar: "", // User will add
    url: "https://www.linkedin.com/feed/update/urn:li:activity:7320019207134273536?commentUrn=urn%3Ali%3Acomment%3A%28activity%3A7320019207134273536%2C7320029299711852546%29&dashCommentUrn=urn%3Ali%3Afsd_comment%3A%287320029299711852546%2Curn%3Ali%3Aactivity%3A7320019207134273536%29",
  },
  {
    id: "linkedin-msg-2",
    username: "Sarah Kim",
    title: "Product Manager",
    message: "That looks fantastic! will try it with the ElevenLabs module in first opportunity.",
    avatar: "", // User will add
    url: "https://www.linkedin.com/feed/update/urn:li:activity:7320007310200770560?commentUrn=urn%3Ali%3Acomment%3A%28activity%3A7320007310200770560%2C7320424868326391809%29&dashCommentUrn=urn%3Ali%3Afsd_comment%3A%287320424868326391809%2Curn%3Ali%3Aactivity%3A7320007310200770560%29",
  },
];

export const articles = [
  {
    title: "Building a ChatGPT App with VoltAgent and the Apps SDK",
    coverImage: "https://cdn.voltagent.dev/website/testimonials/community.png",
    excerpt: "Building a ChatGPT App with VoltAgent and the Apps SDK",
    author: "Ekim Cem Kaya",
    url: "https://dev.to/ekimcem/building-a-chatgpt-app-with-voltagent-and-the-apps-sdk-4j21",
    type: "article" as const,
  },
  {
    title: "The Gift of Reasoning: Enhancing Amazon Nova Lite with VoltAgent for Character Quirks",
    coverImage: "https://cdn.voltagent.dev/website/testimonials/community.png",
    excerpt:
      "Exploring how Voltagent revolutionizes AI agent development with full TypeScript support and enterprise-grade features.",
    author: "Marcos Henriquen",
    url: "https://dev.to/aws-builders/the-gift-of-reasoning-enhancing-amazon-nova-lite-with-voltagent-for-character-quirks-3k63",
    type: "article" as const,
  },
  {
    title: "VoltAgent（TypeScript の AIエージェントフレームワーク）を軽く試してみる",
    coverImage: "https://cdn.voltagent.dev/website/testimonials/community.png",
    author: "Yosuke Toyota",
    url: "https://qiita.com/youtoy/items/6990e175e92c54265580",
    type: "article" as const,
  },
  {
    title: "Connected VoltAgent + RAG and my own real intelligence copilot was born",
    type: "youtube" as const,
    videoId: "7m-ijjmPwyo",
    excerpt: "Connected VoltAgent + RAG and my own real intelligence copilot was born",
    url: "https://www.youtube.com/watch?v=7m-ijjmPwyo",
  },
  {
    title: "How to use Voltagent Framework with Gaia AI",
    type: "youtube" as const,
    videoId: "SNxfQFHbYVE",
    excerpt: "How to use Voltagent with Gaia AI",
    url: "https://www.youtube.com/watch?v=SNxfQFHbYVE",
  },
  {
    title: "Creamos un agente que verifica stock con VoltAgent",
    type: "youtube" as const,
    videoId: "HW_cqz_3Q38",
    excerpt: "Creamos un agente que verifica stock con VoltAgent",
    url: "https://www.youtube.com/watch?v=HW_cqz_3Q38",
  },
  {
    title:
      "VoltAgent: This Open-Source TypeScript Framework Makes Building Multi-Agent AI Systems Super Easy 🔥",
    type: "youtube" as const,
    videoId: "IJYgMv1wH30",
    excerpt:
      "VoltAgent: This Open-Source TypeScript Framework Makes Building Multi-Agent AI Systems Super Easy 🔥",
    url: "https://www.youtube.com/watch?v=IJYgMv1wH30",
  },
  {
    title: "Do AI with Voltagent, Composio and R2R",
    type: "youtube" as const,
    videoId: "m4DMNSVtcCE",
    excerpt: "Do AI with Voltagent, Composio and R2R",
    url: "https://www.youtube.com/watch?v=m4DMNSVtcCE",
  },
  {
    title:
      "Integra WhatsApp Business API a tu Agente de Voltagent: Tutorial + Repo de Código en GitHub",
    type: "youtube" as const,
    videoId: "mDKXbcfwCYM",
    excerpt:
      "Integra WhatsApp Business API a tu Agente de Voltagent: Tutorial + Repo de Código en GitHub",
    url: "https://www.youtube.com/watch?v=mDKXbcfwCYM",
  },
  {
    title:
      "【これ最強】AIエージェント開発の「voltagent」が熱い！画面で見やすく、シンプルで柔軟なTypescriptベースのフレームワーク",
    type: "youtube" as const,
    videoId: "5WARn6C9ITM",
    excerpt:
      "【これ最強】AIエージェント開発の「voltagent」が熱い！画面で見やすく、シンプルで柔軟なTypescriptベースのフレームワーク",
    url: "https://www.youtube.com/watch?v=5WARn6C9ITM",
  },
  {
    title: "¿Agentes de IA sin Complicaciones? ¡Este Framework es la Clave!",
    type: "youtube" as const,
    videoId: "Om03tXjDfJs",
    excerpt: "¿Agentes de IA sin Complicaciones? ¡Este Framework es la Clave!",
    url: "https://www.youtube.com/watch?v=Om03tXjDfJs",
  },
  {
    title: "0からTypeScriptでAIエージェントを開発する実践チュートリアル【React/VoltAgent】",
    type: "youtube" as const,
    videoId: "Jw3AqIYNLbs",
    excerpt: "0からTypeScriptでAIエージェントを開発する実践チュートリアル【React/VoltAgent】",
    url: "https://www.youtube.com/watch?v=Jw3AqIYNLbs",
  },
  {
    title: "Create MCP HTTP Server from Scratch with VoltAgent (No Studio)",
    type: "youtube" as const,
    videoId: "3jg0OWao0lY",
    excerpt: "Create MCP HTTP Server from Scratch with VoltAgent (No Studio)",
    url: "https://www.youtube.com/watch?v=3jg0OWao0lY&t=1227s",
  },
];
