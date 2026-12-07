---
title: "DESIGN.md: Giving AI Coding Agents a Design System"
description: What a DESIGN.md file is, what goes in it, and what we learned from redesigning voltagent.dev with an AI coding agent that read one.
tags: [ai-agents, development-tools]
slug: design-md
authors: necatiozmen
---

# DESIGN.md: Giving AI Coding Agents a Design System

Ask a coding agent for a pricing page and you get a pricing page. It works, and it looks like every other page an agent has produced: a gradient hero, rounded cards, a soft shadow under everything. Ask for a second page the next day and the buttons come back with a different radius.

The agent is not bad at CSS. It has no idea what your product is supposed to look like, so it falls back on the average of everything it has seen. A DESIGN.md fixes that by writing the design system down in a file the agent reads before it touches the UI.

We just redesigned voltagent.dev this way: the landing page, the product pages, pricing, the docs and this blog. This post covers what the file is, what goes in it, and what we learned along the way.

## What is DESIGN.md?

A DESIGN.md is a plain-text design system document that AI agents read to generate consistent UI. It is a markdown file in your project root. There is no Figma export, no JSON schema and no tooling to install. Coding agents such as Claude Code, Cursor and Codex read it like any other file in the repo, and Google Stitch understands the same format.

It sits next to a file you probably already have:

| File        | Who reads it  | What it defines                      |
| ----------- | ------------- | ------------------------------------ |
| `AGENTS.md` | Coding agents | How to build the project             |
| `DESIGN.md` | Design agents | How the project should look and feel |

If you want to read real ones before writing your own, [getdesign.md](https://getdesign.md/) is the collection our team maintains. It has more than 130 free DESIGN.md files analyzed from real websites, from Linear and Notion to Ferrari, and each one is ready to drop into a project.

## What goes in the file

A good DESIGN.md has two layers.

The first is a block of exact tokens at the top. This is the part an agent can copy without guessing. Here is a shortened piece of ours:

```yaml
name: VoltAgent

colors:
  primary: "#0aeb9d"
  canvas: "#efeeea"
  surface-stone: "#d7d6d3"
  surface-black: "#000000"
  ink: "#0d110f"
  hairline: "#cbcbc8"

typography:
  heading-lg:
    fontFamily: Host Grotesk
    fontSize: 40px
    fontWeight: 400
    lineHeight: 48px
    letterSpacing: -0.8px

rounded:
  none: 0px
  full: 50%
```

The second layer is prose. Ours is split into Overview, Colors, Typography, Layout, Elevation & Depth, Shapes, Components and Do's and Don'ts. The prose explains how the tokens are used, which is where most of the value is. A hex code tells the agent what green to use. A rule tells it when green is allowed at all.

A few lines from our Do's and Don'ts:

```md
- Show the active state the same way everywhere: `{colors.surface-black}` fill
  on a light surface, `{colors.primary}` fill on a black surface.
- Don't add drop shadows, glows or gradients on surfaces. Depth comes from the
  tone steps between `{colors.canvas}`, `{colors.surface-stone}`,
  `{colors.surface-black}` and `{colors.primary}`.
- Don't round buttons or cards, and don't introduce pill shapes.
```

The full file is in our repo: [DESIGN.md](https://github.com/VoltAgent/voltagent/blob/main/DESIGN.md).

## How it went on voltagent.dev

Our site is three different things in one codebase: custom React pages for marketing, a Docusaurus docs theme and a blog theme. They were built at different times and never looked like one product. Here is what changed once the agent worked from a single file.

**Pages that were never designed together now match.** The docs navigation and the blog's topic filter mark the active item the same way, a black fill with white text. Nobody had to remember that. The rule is in the file, so the agent applied it in both places.

**One fix instead of thirty.** Our docs and blog posts contain 33 Mermaid diagrams, many of them with their own inline colors. The file already said what a diagram looks like: a stone cell, square nodes, ink wires, green for the one node that matters. So instead of restyling each diagram, the agent built one central Mermaid theme and every diagram picked it up.

**Small decisions stopped getting lost.** During review I asked for faint vertical lines behind the hero. Once we liked the result, it went into the file as a token with exact values: a 1px line of ink at 4% every 3px. After that, putting the same texture behind diagram cells and section heads was a one-sentence request, and it came out identical every time.

## What we learned

**Exact values beat adjectives.** "Clean and modern" gives an agent nothing to work with. "1px `#cbcbc8` hairlines, cells share edges" does.

**The don'ts do more work than the dos.** Agents drift toward their defaults: shadows, rounded corners, gradients, bold headings. Naming those defaults and banning them is what removes the generic look.

**Name your components.** Our file names things like `section-kicker`, `code-panel` and `article-card`. That gives you a shared vocabulary. A request can be "use an `article-card` here" and a review comment can be "that is not a `code-panel`".

**Update the file in the same change.** Every time a decision came out of review, we had the agent write it into DESIGN.md right away. If the decision only lives in a chat, the next session starts without it.

**You still have to look.** The file removes the generic look. It does not remove review. We still caught cards with too much padding, sections with loose spacing and a diagram that scaled up too far on a wide screen. Each of those corrections became a rule, such as "Keep cards compact and let the section head carry the breathing room", so the same mistake did not come back.

## Getting started

1. **Pick a starting point.** Write the file from your existing site, or take a design close to what you want from [getdesign.md](https://getdesign.md/) and adapt it. If the site you have in mind is not in the collection, you can [request one](https://getdesign.md/request).
2. **Put it in the project root** as `DESIGN.md`.
3. **Point your agent at it.** Add a line to `AGENTS.md` or `CLAUDE.md` that says to read `DESIGN.md` before any UI work.
4. **Build one page and review it.** Feed every correction back into the file before you move to the next page.

The free collection is also open source on GitHub as [awesome-design-md](https://github.com/VoltAgent/awesome-design-md), so you can read how other teams' design systems are described and borrow the structure.

A DESIGN.md will not design your product for you. What it does is make sure that once you have decided how things should look, the agent builds it that way on every page.
