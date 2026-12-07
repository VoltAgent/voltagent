/* The five lessons of the tutorial, in order. */
export interface TutorialStep {
  number: number;
  title: string;
  url: string;
}

export const tutorialSteps: TutorialStep[] = [
  { number: 1, title: "Introduction", url: "/tutorial/introduction" },
  { number: 2, title: "Chatbot Problem", url: "/tutorial/chatbot-problem" },
  { number: 3, title: "Memory", url: "/tutorial/memory" },
  { number: 4, title: "MCP", url: "/tutorial/mcp" },
  { number: 5, title: "Subagents", url: "/tutorial/subagents" },
];

/** The step a lesson URL points at, with or without a trailing slash. */
export const getTutorialStep = (url?: string): TutorialStep | undefined => {
  if (!url) return undefined;
  const path = url.replace(/\/+$/, "");
  return tutorialSteps.find((step) => step.url === path);
};
