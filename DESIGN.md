---
version: "DESIGN.md Pro"
name: VoltAgent
description: "VoltAgent's design language: a warm off-white (#efeeea) technical sheet cut into square cells by hairlines, heavy black (#000000) panels that hold code, product screenshots and live flow diagrams, one volt green (#0aeb9d) for the main action, the active state and the loudest panels, and one typeface (Host Grotesk) set at weight 400 with tight negative tracking and 14px uppercase labels. Every corner is square. Depth comes from tone, hairlines and motion, never shadow."

colors:
  primary: "#0aeb9d"
  primary-hover: "#09d890"
  on-primary: "#0d110f"
  primary-hairline: "#09c885"
  code-highlight: "#0aeb9d24"
  canvas: "#efeeea"
  surface-stone: "#d7d6d3"
  surface-stone-hover: "#cfcecb"
  surface-black: "#000000"
  surface-ghost: "#1a1a1a"
  surface-white: "#ffffff"
  ink: "#0d110f"
  ink-black: "#000000"
  ink-muted: "#515351"
  ink-inverse: "#ffffff"
  ink-inverse-muted: "#999999"
  hairline: "#cbcbc8"
  hairline-inverse: "#333333"
  hairline-inverse-soft: "#262626"
  outline-inverse: "#808080"

typography:
  display-lg:
    fontFamily: Host Grotesk
    fontSize: 51px
    fontWeight: 400
    lineHeight: 61.2px
    letterSpacing: -1.02px
  heading-lg:
    fontFamily: Host Grotesk
    fontSize: 40px
    fontWeight: 400
    lineHeight: 48px
    letterSpacing: -0.8px
  heading-md:
    fontFamily: Host Grotesk
    fontSize: 26px
    fontWeight: 400
    lineHeight: 33.8px
    letterSpacing: -0.52px
  heading-sm:
    fontFamily: Host Grotesk
    fontSize: 22px
    fontWeight: 400
    lineHeight: 30.8px
    letterSpacing: -0.88px
  body-lg:
    fontFamily: Host Grotesk
    fontSize: 19px
    fontWeight: 400
    lineHeight: 26.6px
    letterSpacing: 0
  body-md:
    fontFamily: Host Grotesk
    fontSize: 16px
    fontWeight: 400
    lineHeight: 20.8px
    letterSpacing: 0
  kicker:
    fontFamily: Host Grotesk
    fontSize: 20px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0.4px
  button:
    fontFamily: Host Grotesk
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0
  caption:
    fontFamily: Host Grotesk
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0
  tab-label:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 19.6px
    letterSpacing: 0
  code:
    fontFamily: IBM Plex Mono
    fontSize: 13px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0
  mono-label:
    fontFamily: IBM Plex Mono
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0

rounded:
  none: 0px
  full: 50%

spacing:
  xxs: 2px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 20px
  xl: 32px
  xxl: 40px
  section: 48px
  section-top: 120px
  section-bottom: 56px
  bar-top: 64px

components:
  logo-mark:
    backgroundColor: "{colors.surface-black}"
    textColor: "{colors.primary}"
    rounded: "{rounded.full}"
    size: 28px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: 20px 40px
    height: 60px
  button-dark:
    backgroundColor: "{colors.surface-black}"
    textColor: "{colors.ink-inverse}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: 20px 40px
    height: 60px
  button-outline-inverse:
    backgroundColor: "{colors.surface-black}"
    textColor: "{colors.ink-inverse}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: 20px 40px
    height: 60px
  button-command:
    backgroundColor: "{colors.surface-black}"
    textColor: "{colors.ink-inverse}"
    typography: "{typography.code}"
    rounded: "{rounded.none}"
    padding: 20px 24px
    height: 60px
  button-outline:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: 14px 30px
    height: 48px
  button-outline-mint:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: 20px 40px
    height: 60px
  button-ghost-inverse:
    backgroundColor: "{colors.surface-ghost}"
    textColor: "{colors.ink-inverse}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: 14px 30px
    height: 48px
  section-kicker:
    textColor: "{colors.ink}"
    typography: "{typography.kicker}"
    markerColor: "{colors.primary}"
    markerSize: 12px
  section-head:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.heading-lg}"
    padding: 120px 32px 56px
  tag:
    backgroundColor: "{colors.surface-stone}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.caption}"
    rounded: "{rounded.none}"
    padding: 2px 8px
  nav-bar:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    height: 60px
  nav-link:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    padding: 20px 32px
    height: 60px
  nav-menu:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    rounded: "{rounded.none}"
    padding: 14px 20px
  hero-stage:
    backgroundColor: "{colors.surface-stone}"
    textColor: "{colors.ink}"
    padding: 32px
  hero-card:
    backgroundColor: "{colors.surface-black}"
    textColor: "{colors.ink-inverse}"
    typography: "{typography.display-lg}"
    rounded: "{rounded.none}"
    padding: 32px 32px 40px
    width: 520px
  agent-flow:
    backgroundColor: "{colors.surface-stone}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    aspectRatio: 800 / 560
  flow-diagram:
    backgroundColor: "{colors.surface-stone}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    padding: 48px 32px
  flow-node:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
  flow-node-active:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
  flow-core:
    backgroundColor: "{colors.surface-black}"
    textColor: "{colors.ink-inverse}"
    typography: "{typography.caption}"
    rounded: "{rounded.none}"
  product-cell:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.heading-md}"
    padding: 32px
  showcase-panel:
    backgroundColor: "{colors.surface-black}"
    textColor: "{colors.ink-inverse}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.none}"
  tab:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink-black}"
    typography: "{typography.tab-label}"
    rounded: "{rounded.none}"
    padding: 20px 28px
    height: 60px
  tab-active:
    backgroundColor: "{colors.surface-black}"
    textColor: "{colors.ink-inverse}"
    typography: "{typography.tab-label}"
    rounded: "{rounded.none}"
    padding: 20px 28px
    height: 60px
  tab-dark:
    backgroundColor: "{colors.surface-black}"
    textColor: "{colors.ink-inverse-muted}"
    typography: "{typography.tab-label}"
    rounded: "{rounded.none}"
    padding: 20px 28px
    height: 60px
  tab-dark-active:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.tab-label}"
    rounded: "{rounded.none}"
    padding: 20px 28px
    height: 60px
  manifesto-panel:
    backgroundColor: "{colors.surface-black}"
    textColor: "{colors.ink-inverse}"
    typography: "{typography.heading-md}"
    rounded: "{rounded.none}"
    padding: 32px
  mission-card:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.heading-md}"
    rounded: "{rounded.none}"
    padding: 32px 32px 40px
    size: 380px
  problem-column:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.heading-lg}"
    padding: 32px
  option-row:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.heading-sm}"
    padding: 28px 32px
  option-row-active:
    backgroundColor: "{colors.surface-black}"
    textColor: "{colors.ink-inverse}"
    typography: "{typography.heading-sm}"
    padding: 28px 32px
  option-card:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.heading-sm}"
    padding: 24px
  option-card-active:
    backgroundColor: "{colors.surface-black}"
    textColor: "{colors.ink-inverse}"
    typography: "{typography.heading-sm}"
    padding: 24px
  code-panel:
    backgroundColor: "{colors.surface-black}"
    textColor: "{colors.ink-inverse}"
    typography: "{typography.code}"
    rounded: "{rounded.none}"
  feature-card:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.heading-sm}"
    padding: 28px 32px 36px
  quote-card:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    padding: 28px 32px
    width: 400px
    height: 250px
  article-card:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    padding: 20px 24px 24px
    width: 320px
  integration-cell:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.caption}"
    padding: 16px 8px
    height: 150px
  usecase-tile:
    backgroundColor: "{colors.surface-stone}"
    textColor: "{colors.ink}"
    typography: "{typography.heading-sm}"
    padding: 28px 32px 32px
  usecase-index:
    backgroundColor: "{colors.surface-black}"
    textColor: "{colors.ink-inverse-muted}"
    typography: "{typography.body-md}"
    rounded: "{rounded.none}"
    size: 40px
  audit-panel:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.heading-lg}"
    rounded: "{rounded.none}"
    padding: 32px
    width: 413px
  sponsor-strip:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.button}"
    padding: 28px 32px
  community-band:
    backgroundColor: "{colors.surface-black}"
    textColor: "{colors.ink-inverse}"
    typography: "{typography.heading-lg}"
    padding: 32px
  join-card:
    backgroundColor: "{colors.surface-black}"
    textColor: "{colors.ink-inverse}"
    typography: "{typography.heading-sm}"
    rounded: "{rounded.none}"
    padding: 32px
  cta-band:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.ink-black}"
    typography: "{typography.display-lg}"
    rounded: "{rounded.none}"
    padding: 48px 32px 32px
    height: 440px
  pixel-pulse:
    backgroundColor: "{colors.surface-stone}"
    cellColor: "{colors.ink}"
    rounded: "{rounded.none}"
  section-bar:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.kicker}"
    padding: 120px 32px 32px
  product-shot:
    backgroundColor: "{colors.surface-black}"
    rounded: "{rounded.none}"
    aspectRatio: 3 / 2
  feature-row:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.heading-lg}"
    padding: 32px 32px 40px
  faq-row:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.heading-sm}"
    padding: 28px 32px
  product-link-cell:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.heading-sm}"
    padding: 28px 32px 36px
  pricing-plan:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.heading-md}"
    padding: 32px
  pricing-plan-featured:
    backgroundColor: "{colors.surface-black}"
    textColor: "{colors.ink-inverse}"
    typography: "{typography.heading-md}"
    padding: 32px
  pricing-table:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    padding: 14px 32px
  usecase-diagram:
    backgroundColor: "{colors.surface-stone}"
    textColor: "{colors.ink}"
    typography: "{typography.tab-label}"
    padding: 48px 32px
  numbered-list:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-lg}"
    padding: 20px 32px
  footer:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    padding: 32px
---

## Overview

VoltAgent presents an AI agent engineering platform as an engineering document, not a product pitch. The page is a warm off-white sheet (`{colors.canvas}` #efeeea) divided into hard square cells by 1px hairlines, the kind of ruled grid you find on a spec sheet. Into that grid the site drops black panels (`{colors.surface-black}`) for the things developers came to read, code and product screenshots, and grey stone cells (`{colors.surface-stone}`) for flow diagrams that animate. Next to the black sits one saturated colour, volt green (`{colors.primary}` #0aeb9d). It marks the "Get started" button, the bolt in the logo, the active tab or step on a dark surface, the "Mission" card, the "Traceable agents across every team" panel and the closing "Ship your first AI agent today." band.

Typography is quiet and engineered. One family, Host Grotesk, sets headlines, body copy, nav and buttons at weight 400. Headlines run from 51px down to 22px with tight negative tracking, body copy sits at 19px and 16px, and every button, nav item and tag is a 14px uppercase label. IBM Plex Mono appears wherever the page shows something a developer would type or read in a terminal: code, file names, the install command, method names inside diagrams. Secondary text is the same ink at about 70% strength, not a separate grey, which keeps the palette tight.

Density is compact. Gutters are 32px, cells size to their content, and there is no empty filler inside cards. There are no rounded corners on any surface and no drop shadows. Depth comes from tone steps (canvas, stone, black, green), from the hairline grid and from motion. The home page runs its bands in this order: stone hero with a black card and the agent flow diagram, the platform section with a black product showcase, a full-bleed black manifesto with a green mission card, the canvas problem split, the agents toolkit, the supervisor section (stone diagram beside black code), the workflow section (black code beside stone diagram), the stone RAG diagram, the integrations grid, stone use-case tiles beside a green panel, the "Fast growing community" testimonial marquees, the sponsor strip, the black "Join the movement" band, the closing band with a grey Pixel Pulse bolt beside the green call to action, and a canvas footer. Black never runs for several sections in a row: a black band is followed by canvas or stone.

**Key Characteristics:**

- Warm off-white `{colors.canvas}` divided into a square-cell grid by `{colors.hairline}` rules.
- Black `{colors.surface-black}` panels for code and screenshots, grey `{colors.surface-stone}` cells for diagrams.
- One accent, `{colors.primary}`, used as a fill or a marker, never as text colour on a light surface.
- A single rule for "active": black fill on light surfaces, green fill on black surfaces.
- Host Grotesk at weight 400 everywhere, negative tracking on headings, 14px uppercase `{typography.button}` labels, IBM Plex Mono for anything code.
- A 20px uppercase section kicker with a 12px green square in front of it opens every section.
- Square corners on every button, card and panel. Only the logo mark and the 48px icon circles are round.
- Buttons come in flush pairs: a filled 60px button directly against an outlined twin, with no gap.
- Diagrams are alive: particles travel along the wires and nodes light up in sequence.

## Colors

### Brand & Accent

- **Volt Green** (`{colors.primary}`, #0aeb9d): the hero "Get started" button, the bolt in the logo mark, the square in front of every section kicker, the active tab on black panels, lit nodes in diagrams, the "Mission" card, the use-case panel and the closing band. In code it is `--nre-primary`; change it there and every use follows.
- **Volt Green Hover** (`{colors.primary-hover}`, #09d890): the hover fill of `button-primary`.
- **Green Ink** (`{colors.on-primary}`, #0d110f): labels and headlines on green surfaces.
- **Green Hairline** (`{colors.primary-hairline}`, #09c885): 15% black over green. The outline of "View pricing" and "Book a demo" on green, and the rule above each button pair.
- **Code Highlight** (`{colors.code-highlight}`, green at 14% opacity): the background of highlighted lines in code panels, with a 2px solid green bar on the left edge of each line.

### Surface

- **Canvas** (`{colors.canvas}`, #efeeea): page ground, nav bar, product cells, problem split, option rows, feature cards, testimonial cards, integration cells and footer.
- **Stone** (`{colors.surface-stone}`, #d7d6d3): 10% black over canvas. The hero stage, every diagram cell (supervisor, workflow, RAG), the Pixel Pulse panel, the use-case tiles, tags and every hover state on canvas.
- **Stone Hover** (`{colors.surface-stone-hover}`, #cfcecb): hover on a use-case tile, one step darker than stone.
- **Black** (`{colors.surface-black}`, #000000): hero card, product showcase, manifesto, code panels, the community band, the nav "Try VoltOps" block, the black buttons and the selected option on a light surface.
- **Ghost** (`{colors.surface-ghost}`, #1a1a1a): 10% white over black. Small buttons on black and hover on dark tabs and cards.
- **White** (`{colors.surface-white}`, #ffffff): hover on testimonial, article and integration cells, and a lit input node in the hero diagram.

### Text

- **Ink** (`{colors.ink}`, #0d110f): headlines, nav labels, kickers and button labels on light fills.
- **Ink Black** (`{colors.ink-black}`, #000000): the closing band headline and tab labels.
- **Ink Muted** (`{colors.ink-muted}`, #515351): ink at 70% over canvas. Body copy, descriptions, tags and the legal line.
- **Ink Inverse** (`{colors.ink-inverse}`, #ffffff): headlines and button labels on black.
- **Ink Inverse Muted** (`{colors.ink-inverse-muted}`, #999999): white at 60% over black. Body copy on black panels, the hero kicker, file names in code panels and resting labels in dark tabs.

### Semantic

- **Hairline** (`{colors.hairline}`, #cbcbc8): every rule on canvas and stone. Nav dividers, the grid between cells, outlined buttons and the footer columns.
- **Inverse Hairline** (`{colors.hairline-inverse}`, #333333): 20% white on black. The rule in the hero card, dividers inside the showcase, code panel bars, card dividers on black.
- **Inverse Hairline Soft** (`{colors.hairline-inverse-soft}`, #262626): 15% white on black, for quieter secondary rules.
- **Inverse Outline** (`{colors.outline-inverse}`, #808080): 50% white. The border of the install-command button on the black hero card.

## Typography

### Font Family

**Host Grotesk** carries the site: headlines, body copy, nav, kickers and buttons. It is a grotesk with open apertures and squared terminals that suits the technical tone, and it is used at weight 400 only. **IBM Plex Mono** sets code, file names, the install command, index numbers on option rows and method labels inside diagrams. **Inter** sets the sentence-case tab labels of the product showcase and nothing else.

### Hierarchy

| Token                     | Size | Weight | Line height | Letter spacing | Use                                                                                                 |
| ------------------------- | ---- | ------ | ----------- | -------------- | --------------------------------------------------------------------------------------------------- |
| `{typography.display-lg}` | 51px | 400    | 61.2px      | -1.02px        | Hero headline "AI Agent Engineering Platform", closing headline "Ship your first AI agent today."   |
| `{typography.heading-lg}` | 40px | 400    | 48px        | -0.8px         | Section headlines: "Supervisor agent orchestration", "Orchestrate your agents", "Join the movement" |
| `{typography.heading-md}` | 26px | 400    | 33.8px      | -0.52px        | Product names "Core Framework" and "VoltOps Console", mission and manifesto statements              |
| `{typography.heading-sm}` | 22px | 400    | 30.8px      | -0.88px        | Option, feature card, use-case and community card titles                                            |
| `{typography.body-lg}`    | 19px | 400    | 26.6px      | 0              | Hero lead, section intros, the footer mail link                                                     |
| `{typography.body-md}`    | 16px | 400    | 20.8px      | 0              | Card descriptions, testimonial text, footer links, legal line                                       |
| `{typography.kicker}`     | 20px | 400    | 26px        | 0.4px          | Uppercase section kickers: "The platform", "RAG", "Use cases", "Community"                          |
| `{typography.button}`     | 14px | 400    | 20px        | 0              | Uppercase labels on buttons, nav items, feature lists and diagram nodes                             |
| `{typography.caption}`    | 12px | 400    | 16px        | 0              | Uppercase tags, menu headings, integration names                                                    |
| `{typography.tab-label}`  | 14px | 400    | 19.6px      | 0              | Showcase tabs, sentence case, Inter                                                                 |
| `{typography.code}`       | 13px | 400    | 21px        | 0              | Code in panels and the install command. 15px / 26px in the centred workflow sample                  |
| `{typography.mono-label}` | 12px | 400    | 16px        | 0              | File bars on code panels, status readouts and method tags in diagrams                               |

### Principles

The hierarchy is built on size and tracking, never weight. Every heading is 400, and the tracking tightens as the size grows: about -2% on the 51px and 40px roles and -4% on the 22px titles. That gives the headlines a dense, engineered look without bold type. Uppercase belongs to labels: buttons, nav items, tags, kickers and diagram nodes. Sentences are never uppercase. Muted copy is the same family at 70% ink, so a paragraph never changes typeface when it steps back. Mono means "this is real": if the text is in IBM Plex Mono, a developer can type it or will see it in their editor.

### Writing

Copy is plain and specific. No em dashes anywhere; use a comma, a colon or a new sentence. Model names and code samples stay current with what the framework ships today.

### Note on Font Substitutes

Host Grotesk, IBM Plex Mono and Inter are all free on Google Fonts. The fallback stack is `"Host Grotesk", "Inter", system-ui, sans-serif` for text and `"IBM Plex Mono", ui-monospace, monospace` for code.

## Layout

### Spacing System

The base spacing is a 32px gutter (`{spacing.xl}`). Cells pad their content 32px, and the hero stage keeps 32px between the black card and its edges. Buttons use 20px 40px padding (`{spacing.lg}` / `{spacing.xxl}`) at 60px tall, or 14px 30px at 48px tall for the small variants. A section head has 120px above its kicker (`{spacing.section-top}`), 28px between kicker and headline, and 56px below the headline (`{spacing.section-bottom}`). The two kicker-only bars follow the same rhythm: "The platform" sits 64px under the hero (`{spacing.bar-top}`) and "Use cases" takes the full 120px. The air steps down with the viewport: 96px and 48px on laptops, 80px and 40px on tablets, 64px and 32px on phones. Cards are compact: 28px top padding, 10px between title and description, 20 to 28px between an icon or index and the title. `{spacing.section}` (48px) is the vertical padding around diagrams and the top inset of the closing band text.

### Grid & Container

The nav bar and the stone ground of the hero span the full viewport. The hero's content sits in its own 1680px container. Below the hero, the page is a single sheet up to 1560px wide with a hairline on its left and right edge, held off the viewport edge by the page inset (`--nre-page-inset`: 56px on desktop, 40px below 1280px, 24px below 992px, none on phones), so the sections never spread wall to wall. Content runs edge to edge in hairline-ruled cells. The main grid is a 50/50 split (problem split, section heads, closing band). Code and diagram sections split in two: options beside code in the toolkit (5/7), diagram beside code in the supervisor section (7/5), code beside diagram in the workflow section (50/50). Feature and option cards sit four across. The product showcase splits 2/3 between its text and code column and the screenshot. Use cases are three tiles across beside a 413px green panel, integrations are ten cells across, and the footer is a 2/1/1/1 grid.

Panels come in two forms. A full-bleed panel (manifesto, supervisor, RAG, community, closing band) touches both edges of the sheet. An inset panel (the product showcase) sits 32px in from the edges. Full-bleed is the default for a section that stands on its own.

### Whitespace Philosophy

Whitespace separates sections, it does not pad cards. Each section opens with a generous head (120px above the kicker, 56px below the headline) and then packs its cells tightly, so the hairline grid carries the structure. The air above a head is always about twice the air below it, so a headline visibly belongs to the content under it and not to the section before. If the page feels cramped, open the heads, never the cards. The one deliberate gap is in the problem split, where a paragraph is pushed to the bottom of its cell under the headline. Everywhere else, a card is as tall as its content needs, and a row is as tall as its code: a diagram beside a code sample is sized to fit the code, never the other way round.

### Responsive Strategy

#### Breakpoints

| Name    | Range       | Behaviour                                                                                                                                          |
| ------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Wide    | ≥ 1920px    | Type steps up one notch (51px to 54px display, 40px to 48px section headings)                                                                      |
| Desktop | 1280–1919px | Reference layout: 50/50 and 5/7 splits, four-across cards, ten-across integrations                                                                 |
| Laptop  | 992–1279px  | Hero card narrows to 440px, diagram and code stack, cards and options go two across, integrations six across, use-case panel drops below the tiles |
| Tablet  | 768–991px   | Nav collapses to logo plus menu, all splits stack, use-case tiles two across                                                                       |
| Mobile  | ≤ 767px     | Single column, panels full width, button pairs stack                                                                                               |

#### Touch Targets

Primary buttons are 60px tall and the small buttons 48px. Nav cells and tabs are 60px tall full-height blocks.

#### Collapsing Strategy

Splits stack headline cell above content cell. Four-across cards reflow to two, then one. The showcase puts its text and code above the screenshot and caps the code at 360px with its own scroll. Diagrams keep their aspect ratio and scale down as one drawing, but never up: on a wide screen a diagram stays at its design size, centred in its cell. Below a minimum width they scroll sideways inside their cell instead of shrinking to unreadable type. The closing band stacks the Pixel Pulse panel (220px tall) above the text.

#### Image Behavior

Product screenshots keep their native 2880×2048 ratio and are never cropped: the image sets the height of the showcase row and the code column fills that height. Article thumbnails are 16:9 with square corners. Brand logos in the trust strip are rendered white on black; integration and provider logos keep their own colours.

## Elevation & Depth

| Level | Treatment                                             | Use                                                                               |
| ----- | ----------------------------------------------------- | --------------------------------------------------------------------------------- |
| 0     | Flat `{colors.canvas}` with `{colors.hairline}` rules | Page ground, nav, cells, footer                                                   |
| 1     | Flat `{colors.surface-stone}` tint (10% black)        | Hero stage, diagram cells, Pixel Pulse panel, use-case tiles, hover states        |
| 2     | Flat `{colors.surface-black}` panel                   | Hero card, showcase, manifesto, code panels, community                            |
| 3     | Flat `{colors.primary}` panel                         | Mission card, use-case panel, closing band, primary button, active state on black |

No element on the site casts a shadow. Each level is a step in tone, and the hairlines draw the edges.

### Motion & Decorative Depth

Motion is the decoration, and it always explains something or stays in the background.

- **Flow diagrams.** The hero, supervisor, workflow and RAG sections each carry a diagram of square nodes joined by right-angle wires. A small ink square travels along the active wire, the wire darkens, and the node it reaches fills with `{colors.primary}`. Steps play in sequence and loop.
- **Glyph rain.** The manifesto, and only the manifesto, has a slow rain of ASCII glyphs (`3`, `>`, `*`, `#`, `%`) at low opacity behind its content, ending in a 110px fade to black.
- **Pixel Pulse.** The left half of the closing band is a stone wall of small square cells in ink greys. The cells inside the VoltAgent bolt are darker than the rest, so the mark is always readable, and a brightness wave travels outward from the centre in clean rings.
- **Marquees.** The trust logos and the three testimonial rows scroll continuously; testimonial rows alternate direction and pause on hover.

All canvas and diagram animation pauses when it is off screen or the tab is hidden, and holds a single composed frame when the visitor prefers reduced motion. Hover feedback is a 150 to 250ms change of fill or border colour. Nothing moves, scales or lifts on hover.

## Shapes

### Border Radius Scale

| Token            | Value | Use                                                          |
| ---------------- | ----- | ------------------------------------------------------------ |
| `{rounded.none}` | 0px   | Every button, card, panel, tab, tag, diagram node and avatar |
| `{rounded.full}` | 50%   | The logo mark and the 48px outline icon circles              |

### Iconography & Imagery

Icons are thin single-stroke line drawings in ink: on 48px outline circles in the problem split, free-standing at 28 to 32px on feature cards, 40px on community cards and about 22px inside diagram nodes. Third-party logos appear inside diagram nodes and provider chips to make the diagrams concrete. There is no photography of people or places as layout material; the imagery is product screenshots, code and diagrams.

### Logo

The logo is the `logo-mark` followed by the lowercase wordmark "voltagent" in Host Grotesk at 20px with -0.6px tracking. The mark is a 28px black circle with a solid 15px lightning bolt in `{colors.primary}`. The wordmark is lifted 1px so its lowercase letters centre on the mark, and a label beside it (the docs nav's "Docs") sits on the wordmark's baseline. The same bolt, larger, sits at the centre of the black core node in the hero diagram.

## Components

### Buttons

**`button-primary`**: "Get started" in the hero card, the main action of the site.

- `{colors.primary}` fill, `{colors.on-primary}` uppercase label in `{typography.button}`, `{rounded.none}`, padding 20px 40px, 60px tall. No border or shadow. Hover darkens the fill to `{colors.primary-hover}`. It sits flush against `button-command`.

**`button-dark`**: "Try VoltOps" at the right end of the nav, "Book a demo" in the use-case panel and "Start building" in the closing band.

- `{colors.surface-black}` fill, `{colors.ink-inverse}` uppercase label in `{typography.button}`, `{rounded.none}`, padding 20px 40px, 60px tall. Hover lifts the fill to `{colors.surface-ghost}`. In the nav it is a 186px block filling the bar height.

**`button-outline-inverse`**: the outlined button on a black surface, such as "Docs" in the product showcase.

- Transparent over `{colors.surface-black}`, `{colors.ink-inverse}` label in `{typography.button}`, `{rounded.none}`, 1px `{colors.outline-inverse}` border that turns white on hover. 60px tall with 20px 40px padding by default; the showcase uses the small size, 48px tall with 14px 30px padding.

**`button-command`**: "$ npm create voltagent-app" beside "Get started" in the hero.

- The same outline as `button-outline-inverse`, but the label is the install command in `{typography.code}`, not uppercase, padding 20px 24px. Clicking copies the full command and the label reads "Copied!" for a moment.

**`button-outline`**: "Become a sponsor" in the sponsor strip.

- Transparent over `{colors.canvas}`, `{colors.ink}` label in `{typography.button}`, `{rounded.none}`, 1px `{colors.hairline}` border, 48px tall with 14px 30px padding. Hover fills with `{colors.surface-stone}`.

**`button-outline-mint`**: "View pricing" in the use-case panel and "Book a demo" in the closing band, each beside a `button-dark`.

- Transparent over `{colors.primary}`, `{colors.ink}` label in `{typography.button}`, `{rounded.none}`, padding 20px 40px, 60px tall. The 1px border is `{colors.primary-hairline}` and turns ink on hover.

**`button-ghost-inverse`**: "Join the server", "See the repo" and "See docs" on the community cards.

- `{colors.surface-ghost}` fill, `{colors.ink-inverse}` label in `{typography.button}` with a small up-right arrow, `{rounded.none}`, padding 14px 30px, 48px tall. When its card is hovered the button turns `{colors.primary}` with `{colors.on-primary}` text.

### Section Furniture

**`section-kicker`**: the label that opens every section: "The platform", "Enterprise-level AI agents", "Workflow Chain API", "RAG", "Integrations", "Use cases", "Community".

- A 12px `{colors.primary}` square, then 12px of space, then the label in uppercase `{typography.kicker}` `{colors.ink}` (white on black bands). The square carries the accent so the text can stay ink.

**`section-head`**: kicker, headline and intro for a section.

- `{colors.canvas}` fill, padding 120px 32px 56px, closed by a `{colors.hairline}` rule. Left half: `section-kicker`, 28px, then the headline in `{typography.heading-lg}`. Right half: the intro in `{typography.body-lg}` `{colors.ink-muted}`, bottom-aligned with the headline.

**`tag`**: "Open source", "Cloud", "Self-hosted" beside the product names.

- `{colors.surface-stone}` fill, `{colors.ink-muted}` uppercase label in `{typography.caption}`, `{rounded.none}`, padding 2px 8px.

### Cards & Containers

**`hero-stage`**: the first band of the home page.

- `{colors.surface-stone}` ground from edge to edge of the viewport, closed by a `{colors.hairline}` rule. The stone is ruled with faint vertical pinstripes: a 1px line of ink at 4% every 3px, fine enough to read as a texture rather than as separate lines, flat and even, with no fade (`--nre-pinstripe`). The same pinstripes rule every stone diagram cell (supervisor, workflow, RAG and the use-case diagram) and, on canvas, every section head and kicker-only bar. Content cells, cards and black bands stay plain, so the ruled strips mark where a section begins. Inside it, a container up to 1680px wide with 32px padding holds a two-column grid: the 520px `hero-card` on the left and the agent flow diagram on the right. The diagram is kept compact: at most 680px wide and centred in its column, with no status readout, only the nodes, the wires and the moving request.

**`hero-card`**: the black block holding "AI Agent Engineering Platform".

- `{colors.surface-black}` fill on the stone stage, the strongest contrast on the page, `{rounded.none}`, padding 32px 32px 40px, 520px wide, at least 600px tall. Top to bottom: "The end-to-end" in uppercase `{typography.button}` `{colors.ink-inverse-muted}`, the headline in `{typography.display-lg}` `{colors.ink-inverse}`, a `{colors.hairline-inverse}` rule pushed to the lower half, the lead in `{typography.body-lg}` `{colors.ink-inverse-muted}`, then `button-primary` and `button-command` side by side.

**`product-cell`**: the two halves under "The platform": "Core Framework" and "VoltOps Console".

- `{colors.canvas}` fill, padding 32px, divided by a vertical `{colors.hairline}`. The product name in `{typography.heading-md}` with its `tag`s on the same row, a description in `{typography.body-md}` `{colors.ink-muted}`, then above a hairline a feature list in uppercase `{typography.button}` separated by slashes.

**`showcase-panel`**: the black product showcase under the product cells.

- `{colors.surface-black}` panel that runs edge to edge between the page's side hairlines, with no inset. A row of `tab-dark` tabs on top. Below, a 2/3 split: on the left an intro (label, one line of description, a "Docs" `button-outline-inverse`), then small code tabs and a code block; on the right the product screenshot at its native ratio, never cropped.

**`manifesto-panel`**: the full-bleed black panel with "Mission", "Manifesto" and the trust logos.

- `{colors.surface-black}` fill with glyph rain, padding 32px, at least 620px tall. Left: the `mission-card`. Right: a `{colors.hairline-inverse}` rule, "Manifesto" in `{typography.body-lg}` `{colors.ink-inverse-muted}`, then one sentence in `{typography.heading-md}` `{colors.ink-inverse}`. Along the bottom: "Used and tested by developers at" above a scrolling strip of white company logos with soft faded ends.

**`mission-card`**: the green square inside the manifesto panel.

- `{colors.primary}` fill, `{rounded.none}`, padding 32px 32px 40px, a 380px square. "Mission" in `{typography.body-lg}` at 70% ink at the top, the statement in `{typography.heading-md}` `{colors.on-primary}` at the bottom.

**`problem-column`**: "Most agent stacks are a black box once they ship" and "We solve this with a framework and an observability layer".

- `{colors.canvas}` fill, padding 32px, two columns divided by a vertical `{colors.hairline}`. A 48px outline-circle icon (× on the left, → on the right), the headline in `{typography.heading-lg}`, then 24px below it a paragraph in `{typography.body-md}` `{colors.ink-muted}`. The cell is as tall as its content; nothing pushes the paragraph to the bottom.

**`feature-card`**: the four static cards under the workflow and RAG sections.

- `{colors.canvas}` fill, padding 28px 32px 36px, four across with `{colors.hairline}` dividers. A 28px line icon, 14px, the title in `{typography.heading-sm}`, 10px, the description in `{typography.body-md}` `{colors.ink-muted}`. No fixed height. Titles are short enough to sit on one line ("Workflows with Chain API", "Typed with Zod schemas"); the detail goes in the description.

**`quote-card`**: one testimonial in the marquee rows under "What are they saying?".

- `{colors.canvas}` fill, 400×250px (360×190px in the compact row), padding 28px 32px, a `{colors.hairline}` right edge. A square 40px avatar, name in `{typography.body-md}`, handle in 14px `{colors.ink-muted}`, a greyscale source icon at the right, then the quote clamped to six lines. The whole card links to the source and turns `{colors.surface-white}` on hover.

**`article-card`**: a video or article in the third marquee row.

- `{colors.canvas}` fill, 320px wide, a 16:9 thumbnail on top with a hairline below it, then an uppercase "Video" or "Article" label in `{typography.button}` `{colors.ink-muted}`, the title clamped to two lines, and the author name for articles.

**`integration-cell`**: one of the logos under "Easily connect with 40+ apps in no time".

- `{colors.canvas}` fill, at least 150px tall, ten across in a full hairline grid. A 32px logo in its own colours above the name in uppercase `{typography.caption}` `{colors.ink-muted}`. Hover turns the cell `{colors.surface-white}`.

**`usecase-tile`**: "Customer Support Agent", "Finance Agent" and the other four tiles.

- `{colors.surface-stone}` fill, padding 28px 32px 32px, three across in a hairline grid, each a link. A `usecase-index` square at the top, 28px, then the title in `{typography.heading-sm}` and a description in `{typography.body-md}` `{colors.ink-muted}`. Hover darkens to `{colors.surface-stone-hover}`.

**`usecase-index`**: the "01" to "06" squares.

- `{colors.surface-black}` fill, `{colors.ink-inverse-muted}` number in `{typography.body-md}`, `{rounded.none}`, a 40px square.

**`audit-panel`**: the green panel "Traceable agents across every team" beside the use-case tiles.

- `{colors.primary}` fill, `{colors.on-primary}` headline in `{typography.heading-lg}`, padding 32px, 413px wide. A `{colors.primary-hairline}` rule pushed to the bottom, then `button-dark` "Book a demo" and `button-outline-mint` "View pricing" sharing the width equally.

**`sponsor-strip`**: the single row of sponsors.

- `{colors.canvas}` fill, padding 28px 32px, "Sponsors" in uppercase `{typography.button}` `{colors.ink-muted}`, the sponsor logos, and a small `button-outline` "Become a sponsor" at the right.

### Navigation

**`nav-bar`**: the sticky 60px bar.

- `{colors.canvas}` fill with a `{colors.hairline}` bottom rule. On the left the logo in a 198px cell closed by a vertical hairline. Then "Products", "Documentation", "Pricing", "Use Cases" and "Resources" as `nav-link`s. On the right, GitHub with the live star count and Discord as hairline-divided cells, and `button-dark` "Try VoltOps" flush right.

**`nav-link`**: each text item of the nav.

- `{colors.canvas}` fill, `{colors.ink}` uppercase label in `{typography.button}`, padding 20px 32px, 60px tall. Hover fills with `{colors.surface-stone}`. Dropdown items add a chevron that rotates when open.

**`nav-menu`**: the dropdown under "Products", "Use Cases" and "Resources".

- `{colors.canvas}` panel with a 1px `{colors.hairline}` border, attached to the bar. Groups sit side by side with hairlines between them, each with a `{typography.caption}` heading. An item is a 20px line icon, a 15px title and a 13px `{colors.ink-muted}` description, padding 14px 20px, with `{colors.surface-stone}` on hover.

**`tab` / `tab-active`**: tabs on a light surface.

- `{colors.canvas}` fill, `{colors.ink-black}` sentence-case label in `{typography.tab-label}`, padding 20px 28px, 60px tall, hairline between tabs. The selected tab is a `{colors.surface-black}` block with `{colors.ink-inverse}` text.

**`tab-dark` / `tab-dark-active`**: the showcase tabs on black.

- Transparent over black with `{colors.ink-inverse-muted}` labels and `{colors.hairline-inverse}` dividers; hover lifts to `{colors.surface-ghost}`. The selected tab is a `{colors.primary}` block with `{colors.on-primary}` text.

**`footer`**: the closing block.

- `{colors.canvas}` fill in a 2/1/1/1 hairline grid, each cell padded 32px. First cell: the logo, a two-line description in `{typography.body-md}` `{colors.ink-muted}` and the contact mail in `{typography.body-lg}` with a hairline underline. Then "Resources", "Community" and "Follow" columns: an uppercase `{typography.button}` heading in `{colors.ink-muted}` over links in `{typography.body-md}`. A last row above a hairline holds the copyright and the "Privacy Policy" and "Terms of Service" links.

### Signature Components

**`agent-flow`**: the hero diagram, built from `flow-node`, `flow-core` and wires.

- Four trigger nodes on the left ("Airtable", "GitHub", "Slack", "Gmail" with their logos) join one trunk into the core. Four output nodes on the right ("AI response", "Automations", "API response", "Webhooks") leave on one trunk. Five module nodes ("LLM", "Memory", "RAG", "Tools", "Workflow") hang from a bus below the core. Nodes are `{colors.canvas}` boxes with a `{colors.hairline}` border and uppercase `{typography.button}` labels.
- `flow-core` is a small black square with the green bolt and "VoltAgent" under it, framed by a thin offset outline that darkens while the agent works.
- One run at a time: a trigger lights up white with an ink border, an ink particle travels to the core, a module turns `{colors.primary}` while a mono status chip on the wire names the call ("memory.read", "tool.call"), then an output node turns black.

**`flow-diagram`**: the diagrams in the supervisor, workflow and RAG sections.

- Same language as the hero diagram, always on a `{colors.surface-stone}` cell ruled with the hero's vertical pinstripes: canvas nodes with a `{colors.hairline}` border, ink wires and particles, a black anchor node, and lit nodes that fill `{colors.primary}`. A dark theme exists for a diagram that must sit on black, but the page does not use it.
- Boxes are small and fine: 44 to 52px tall for a one-line node, 60 to 64px for a node with a second line. Icon and label start from the same left inset in every node, so a column of nodes lines up, and nodes in one column share a width.
- A diagram is never drawn larger than its design size.
- Node kinds: a standard node (icon, uppercase label, optional mono second line such as a model id), a core node, a mono tag for a method call (".embed()", ".query()", ".rerank()"), a dashed group frame, and provider chips that keep their logo colours (a logo that is too pale for a light surface is drawn in the text colour).

**`option-row` / `option-row-active`**: the four clickable rows of the agents toolkit ("Tool calling", "Unified API", "Dynamic Prompting", "Persistent Memory").

- `{colors.canvas}` fill, padding 28px 32px, stacked with hairlines. A mono index ("01"), the title in `{typography.heading-sm}` and a description in `{colors.ink-muted}`. Hover is `{colors.surface-stone}`. The selected row is `{colors.surface-black}` with white text and a green arrow at the right, and the `code-panel` beside it shows that feature's code.

**`option-card` / `option-card-active`**: the four cards under the supervisor diagram.

- `{colors.canvas}` cards, padding 24px, at least 210px tall, four across with `{colors.hairline}` dividers. Hover or focus selects a card: it fills with `{colors.surface-black}`, its text turns white, and the matching lines are highlighted and scrolled into view in the code panel above.

**`code-panel`**: every block of code on the page.

- `{colors.surface-black}` fill, `{rounded.none}`, no inner frame. A top bar with the file name and language in uppercase `{typography.mono-label}` `{colors.ink-inverse-muted}`, closed by a `{colors.hairline-inverse}` rule. Code in `{typography.code}` on a transparent ground with no rounded corners and no shadow. Highlighted lines get the `{colors.code-highlight}` background and a 2px `{colors.primary}` bar on the left. The panel scrolls inside its cell and never sets the row height.

**`community-band`**: the full-bleed black "Join the movement" section.

- Plain `{colors.surface-black}` fill with nothing moving behind it, padding 32px. A `{colors.hairline-inverse}` rule, 48px, then the inverse `section-kicker` "Community" and the headline in `{typography.heading-lg}` on the left, an intro in `{typography.body-lg}` `{colors.ink-inverse-muted}` on the right. 72px below, three `join-card`s in one bordered row.

**`join-card`**: "Discord", "GitHub", "Docs".

- `{colors.surface-black}` fill, padding 32px, as tall as its content, divided by `{colors.hairline-inverse}` rules. A 40px white icon at the top left; 32px below it the title in `{typography.heading-sm}` (GitHub adds the live star count as an uppercase note) and a `button-ghost-inverse`. Hover turns the card `{colors.surface-ghost}` and its button green. Nothing else animates.

**`cta-band`**: the full-bleed closing band "Ship your first AI agent today."

- 440px tall, split 50/50. The left half is the grey `pixel-pulse` panel. The right half is `{colors.primary}` with padding 48px 32px 32px: the headline in `{typography.display-lg}` `{colors.ink-black}` at the top, a `{colors.primary-hairline}` rule pushed down, one line in `{typography.body-lg}`, then `button-dark` "Start building" flush against `button-outline-mint` "Book a demo".

**`pixel-pulse`**: the animated panel in the closing band.

- `{colors.surface-stone}` ground covered by a grid of square cells about 13px apart, each cell filling 78% of its slot. Every cell is `{colors.ink}` at low opacity, so the whole panel stays in the page's greys: 3 to 10% outside the mark, 24 to 68% inside it. The mark is the VoltAgent bolt, centred, about three quarters of the panel's height, with its top and bottom ends cut flat so they do not thin out into single cells. Opacity follows a sine wave of the distance to the centre, so rings pulse outward through the bolt. No green in this panel; the green is the call to action beside it.

### Product Pages

The VoltOps product pages (Observability, Actions & Triggers, Evals, Prompt Management, Deployment, RAG) are one template fed by one data file. They reuse the home page's nav, `hero-stage`, `hero-card`, `cta-band` and `footer`, and add four components. Each page reads top to bottom: hero, "Features", an optional "F.A.Q", "More in VoltOps", closing band, footer.

**`section-bar`**: a kicker with no headline, opening a block of cells: "Features", "F.A.Q", "More in VoltOps".

- `{colors.canvas}` fill, one `section-kicker`, closed by a `{colors.hairline}` rule. Padding follows the section rhythm: 120px above (`{spacing.section-top}`) and 32px below; the first bar under a hero takes 64px above (`{spacing.bar-top}`).

**`product-shot`**: a product screenshot, in the hero and in every feature row.

- Always 3:2 and never cropped, `{rounded.none}`, no border, no shadow, on `{colors.surface-black}` while it loads. In the hero it sits on the stone stage to the right of the `hero-card`, up to 900px wide and right-aligned to the page edge; the card grows to the screenshot's height so the two stay flush. Below 1180px the screenshot drops under the card at full width.

**`feature-row`**: one feature per row.

- A 5/12 copy cell beside a 7/12 `product-shot`, divided by a `{colors.hairline}` rule, sides alternating row by row. The copy cell is `{colors.canvas}` with padding 32px 32px 40px: a 40px black index square ("01"), the title in `{typography.heading-lg}`, and the description in `{typography.body-lg}` `{colors.ink-muted}` pushed to the bottom of the cell. On tablets and phones the copy stacks above the screenshot.

**`faq-row`**: one question per hairline row.

- A full-width button with padding 28px 32px: the question in `{typography.heading-sm}` on the left, a thin 24px plus on the right that becomes a minus when open. Hover fills the row `{colors.surface-stone}`. The answer opens underneath in `{typography.body-md}` `{colors.ink-muted}`, at most 820px wide. Nothing slides or fades.

**`product-link-cell`**: the other products, one cell each.

- `{colors.canvas}` fill, padding 28px 32px 36px, hairline dividers, five across on desktop, three on laptops, two on tablets and phones. A 28px line icon, the product name in `{typography.heading-sm}`, one line in `{typography.body-md}` `{colors.ink-muted}`. The whole cell links and turns `{colors.surface-stone}` on hover.

### About and Launch Pages

The About page and the Launch Week page reuse the same furniture and add a few cells of their own.

**`story-split`**: the About page opener.

- A 5/12 cell with the `section-kicker` "About us", the headline in `{typography.display-lg}` and a one-line lead in `{typography.body-lg}` `{colors.ink-muted}` pushed to the bottom, beside a 7/12 cell of body copy in `{typography.body-lg}` at most 720px wide. A `{colors.hairline}` rule between them. On tablets and phones the copy stacks under the headline.

**`section-bar-split`**: a `section-bar` that also carries a line of copy and one small action.

- Kicker on the left 5/12; on the right a sentence in `{typography.body-lg}` `{colors.ink-muted}` and a small `button-dark` with an arrow, bottom-aligned with the kicker. Used for "GitHub Contributors" and "Supporters".

**`person-cell`**: team members and angel investors.

- `{colors.canvas}` fill, padding 28px 32px 32px, hairline dividers, two across for the team and three for investors. A square 120px photo, `{rounded.none}`, then the name in `{typography.heading-sm}`, the role in `{typography.body-md}` `{colors.ink-muted}` and 20px social icons in `{colors.ink-muted}` that turn ink on hover. Photos are never cropped to circles.

**`avatar-cell`**: contributors and supporters.

- A hairline grid of small cells (about 150px wide, ten across for supporters), padding 20px 32px. A square 48px avatar and the handle in 14px, one line, ellipsised. The cell links to the profile and turns `{colors.surface-stone}` on hover. The "+N" cell is a black square with the count in `{colors.ink-inverse}`. While data loads, the avatar and the name are plain `{colors.surface-stone}` blocks, no shimmer.

**Launch Week** uses the `hero-card` beside the grey `pixel-pulse` bolt, then one `feature-row` per day: the index square, the date as an uppercase `{typography.button}` label in `{colors.ink-muted}`, the title, the description and a small `button-dark` "Details". The media side holds a `product-shot` at its own proportions, centred on black, or a `code-panel`. The page closes with its own two-cell call ("Ready to Get Started?" and a `button-primary`), so it does not repeat the `cta-band`.

### Pricing Page

The pricing page opens with the `hero-card` ("VoltOps Pricing") and keeps every plan, limit and FAQ of the old page.

**`platform-pair`**: the two products side by side, "VoltAgent Core Framework" and "VoltOps Console", joined by a small plus square on the stone stage. Each is a `{colors.canvas}` card with a `{colors.hairline}` border: name in `{typography.heading-md}`, `tag` badges ("Open source", "Cloud", "Self-hosted"), a line of copy, the feature list as uppercase labels split by thin slashes, and a full-width button at the foot.

**`pricing-plan`**: one plan per column, hairline dividers, padding 32px. Name in `{typography.heading-md}`, one line in `{colors.ink-muted}`, the price in `{typography.display-lg}` with "/month" as a small uppercase label, a note under it, then the feature list with 4px square bullets. Plan heads and lists sit on a shared subgrid, so prices and buttons line up across columns. **`pricing-plan-featured`** is the same cell on `{colors.surface-black}` with `{colors.ink-inverse}` text and a `button-primary`; only one plan is featured. Enterprise runs as a full-width row under the plans.

**`pricing-table`**: "Compare Plans". A flat table with hairline rows, padding 14px 32px, the feature column 30% wide and one column per plan. Category rows ("Usage & Limits", "Automation", "Deployment") are `{colors.surface-stone}` bands in a 14px uppercase label. Column labels stick under the nav while the table scrolls. A check is a 20px ink line icon, a missing feature is a muted dash. On phones the table scrolls sideways and the first column stays readable.

**`calculator-sheet`**: the pricing calculator opens as a square-cornered `{colors.canvas}` sheet, at most 480px wide with a `{colors.hairline}` border, over a 70% black scrim. Plan tabs, usage sliders and a hairline breakdown follow; the total row is a `{colors.surface-stone}` band. No shadow, no blur.

The page ends with the shared `faq-row` list and the `cta-band`.

### Use Case Pages

All twelve use case pages are one template fed by the use case data. Each reads: hero, "Capabilities", "Supervisor flow", "How it works", "Examples", "Enterprise", closing band, footer.

**`usecase-diagram`**: the hero diagram and the supervisor flow, both on `{colors.surface-stone}`. Nodes are `flow-node` boxes with a line icon and an uppercase label; the core is the black `flow-core` with the green bolt. In the hero, the topics sit above the core and the connected systems below, captioned "Topics" and "Systems". In the supervisor flow, the user node is `{colors.primary}`, the supervisor a black bar with its system name in `{typography.code}`, and the sub-agents and tools sit in dashed groups. One request moves through the diagram at a time: the active path and node turn `{colors.primary}`, everything else stays quiet. On phones both diagrams stack vertically.

**`numbered-list`**: "Capabilities". Hairline rows with padding 20px 32px, a mono index ("01") in `{colors.ink-muted}` and the line in `{typography.body-lg}`. It sits beside a two-column grid of `feature-card` cells.

**`step-cell`**: "How it works". Four cells in a row, each with a 40px black index square, the step title in `{typography.heading-sm}` and one line of `{colors.ink-muted}` copy.

**`badge-grid`**: the security badges in the "Enterprise" cell ("GDPR ready", "SSO/SAML", "RBAC", "Self-hosted"): a two-by-two hairline grid of small uppercase labels with a 16px line icon each.

The "Examples" grid uses `usecase-tile` cells, and its last cell is a `{colors.surface-stone}` "Build Custom Agents" tile with a plus.

### Tutorial Pages

The five tutorial lessons share one layout: the site nav, a step bar, a hero, numbered lesson sections, an optional green lesson band, a pager and the footer.

**`step-bar`**: a hairline bar under the nav. "Step N of 5" on the left, the five steps as `tab` cells (the current one filled black), the progress percentage and "Exit Tutorial" on the right, and a 2px black progress line over its bottom hairline. Sticky on desktop; on phones it becomes two rows with number-only tabs.

**`lesson-section`**: a 4/8 split. The left cell holds a mono index ("01"), the title in `{typography.heading-lg}` and a short `{colors.ink-muted}` lead, and stays sticky while the right cell scrolls. The right cell holds the lesson content: paragraphs in `{typography.body-md}`, `code-panel` blocks with a label bar and copy button, framed screenshots, numbered steps with a black index square, marker lists (square, check, x, "!") and stone `callout` boxes. Wide content puts the head on top instead. On phones everything stacks.

**`compare-pair`**: a do and don't pair. The "good" column is `{colors.surface-stone}` with check markers, the "bad" column `{colors.canvas}` with x markers. No red or green tints.

**`walkthrough`**: an `option-row` list beside a `code-panel`; selecting a part highlights its lines in the code.

**`lesson-pager`**: two cells at the end of each lesson, previous on `{colors.canvas}` and next on `{colors.surface-black}` with a green arrow.

### Blog

The blog list, post, tag, tags list and author pages share one shell: the site nav, one page sheet, an optional `cta-band` and the footer.

**`topic-bar`**: the filter row under the blog head. One row that never wraps: "All posts", the eight most-used tags as `tab` cells (the active one filled black), and a fixed "More tags" control at the right end that opens the remaining tags as a quiet row of text links with counts. On narrow screens the tag cells scroll sideways and "More tags" stays put.

**`lead-row`**: the newest (or featured) post as a wide split, the 1200x630 cover on the left (same stone treatment as the cards) and tag, date, title in `{typography.heading-lg}`, description, author and reading time on the right.

**`article-card`** (blog variant): four across on desktop, three, two and one below. Cover, then the tags as small stone chips with the date at the right, the title at 20px, a two-line description, and a foot ruled off by a hairline with the author on the left and the reading time in small uppercase on the right. Hover fills the cell white.

**Covers.** A cover never brings its own colour or a black slab into the grid. Every cover is a `{colors.surface-stone}` tile with the artwork drawn on it in ink: the post's social card is shown in greyscale, inverted and multiplied onto the stone, so the bolt mark and the title read dark on grey. Posts without a cover show the same stone tile with the bolt. Two stone tiles side by side would swallow the page hairline, so in the grid each cover closes its right edge with a darker 1px rule (`#b9b8b5`).

**Post page**: a `post-header` (back link, tags and date, the title as h1, author, reading time), the article at a 760px measure beside a sticky 360px rail with the `toc-rail` (hairline list, active heading marked) and square share cells, then related posts and a newer/older pager. Article code uses `code-panel`, admonitions are stone cells, tables are hairline.

### Docs

The docs follow the same light system as the rest of the site. The article never sits on pure white: it sits on `{colors.canvas}`, with the sidebar one tone step down so the two columns separate without a shadow.

- **Tones.** Article and table of contents on `{colors.canvas}`. Sidebar, table heads, admonitions and inline code on `{colors.surface-stone}`. Code panels on `{colors.surface-black}`. Headings and bold text `{colors.ink}`, body copy a shade lighter (#2b2e2c), muted copy `{colors.ink-muted}`. Rules are `{colors.hairline}`.
- **Type.** Host Grotesk at 400 for everything, IBM Plex Mono for code. The page title is 40px, h2 28px with a hairline above it, h3 21px. The section label above the title is the `section-kicker` with its green square. Bold text is `{colors.ink}` at the same size, never a lighter tone.
- **Docs nav bar.** A canvas bar ruled with hairlines in two rows. The 60px top row holds the logo cell (black circle, green bolt), a mono version badge, a square search field, and at the right end 60px icon cells and the black "Try VoltOps" button with a green arrow. The 44px second row holds the section tabs as uppercase `tab` cells sharing edges, the active one filled black. On small screens it becomes a 56px bar with square 36px controls, the same tab row scrolling sideways, and a canvas menu that carries the sidebar.
- **Alignment.** The logo in the nav bar, the first section tab and the sidebar entries all start on the same 24px edge. The logo is the site `logo-mark` and wordmark, unchanged, followed by a small uppercase "Docs".
- **Ask AI.** The floating assistant button at the bottom right is a `button-dark`: black fill, white uppercase label, green icon, square corners, no shadow.
- **Sidebar.** Stone fill, hairline on the right. Entries are 14px muted; top-level entries and category heads are ink. Hover darkens the stone one step. The current page takes the light active state: `{colors.surface-black}` fill with white text. Nested lists hang off a hairline on the left. Badges are small uppercase outlined tags.
- **Article.** Links are ink with a 2px `{colors.primary}` underline; hover fills the link green. Inline code is a stone chip. Code panels are black and square. Tables are hairline grids with a stone header row. Admonitions are stone cells with one 2px rule on the left (green for tip, info and note, ink for warning, caution and danger) and no coloured fills. Tabs are a hairline row sitting flush on the code panel, the active tab filled black.
- **Diagrams.** A diagram written in the content (Mermaid, in docs and in blog posts) is drawn as a `flow-diagram`: a `{colors.surface-stone}` cell, canvas nodes with a fine grey border and square corners, 1px ink wires that turn at right angles, and quiet 12px labels on the wires. Nodes that stand for the agent, supervisor or system are black anchor nodes with white text; nodes that stand for a result or a success fill `{colors.primary}`; nodes that stand for a failure get a dashed ink frame and no fill. Group frames are dashed and unfilled. Sequence diagrams use the same parts: canvas actor boxes, grey lifelines, ink messages, green activation bars and black frame labels. A diagram never brings its own palette, gradient or rounded box, and it is never drawn larger than its design size; in blog posts a click opens it full screen.
- **Widgets.** A step is a two-column row: a black 40px square with the step number in mono ("01") and the step title on the left, the content on the right, a hairline between steps. A note is a stone cell with an outline icon. The enterprise card is a black head bar over a hairline list. Buttons inside docs are the `button-dark` with a green icon.
- **Table of contents.** A hairline on the left; the active heading turns ink with a 2px ink rule beside it.
- **Pager.** Two hairline cells, "Previous" and "Next" as small uppercase labels over the page title in 18px; hover fills stone.
- **Docs home.** The section head (kicker, the title in `{typography.display-lg}`, a one-line lead), then each product as a heading with a line icon and an outlined tag, its features as a strip of outlined uppercase cells, a code panel, and quick links as three hairline cells.
- **Footer.** The site footer, on canvas.

Square corners and no shadows hold here too, and green stays the only accent.

## Do's and Don'ts

### Do

- Keep every corner square. Buttons, cards, panels, tabs, tags, avatars and diagram nodes all use `{rounded.none}`. Only the `logo-mark` and the icon circles use `{rounded.full}`.
- Rule the page with 1px `{colors.hairline}` lines and let cells share edges, so the layout reads as one continuous grid.
- Use `{colors.primary}` as a fill or a marker: the main button, the kicker square, the active state on black, a few large panels. Put `{colors.on-primary}` text on it.
- Show the active state the same way everywhere: `{colors.surface-black}` fill on a light surface, `{colors.primary}` fill on a black surface.
- Use black where it earns its place: code, screenshots, the hero card, the manifesto and the community band. Put diagrams and decorative panels on `{colors.surface-stone}`, and follow a black band with a light one.
- Align to the page grid. Content inside a full-width band still starts and ends on the same edges as the sections around it, and boxes that sit in one column share a left edge and a width.
- Open every section with a `section-kicker`, large enough to read from a distance (20px), with its green square.
- Pair buttons flush: a filled button directly against an outlined twin, with no gap.
- Set labels in uppercase `{typography.button}` at 14px, headings in Host Grotesk at weight 400 with negative tracking, and anything a developer can type in IBM Plex Mono.
- Give diagrams icons, real product logos and motion. A diagram should show the flow happening, not just list boxes. Keep its boxes small and fine.
- Show product screenshots whole, at their native ratio.
- Keep cards compact and let the section head carry the breathing room.
- Keep code samples and model names current.

### Don't

- Don't add drop shadows, glows or gradients on surfaces. Depth comes from the tone steps between `{colors.canvas}`, `{colors.surface-stone}`, `{colors.surface-black}` and `{colors.primary}`.
- Don't round buttons or cards, and don't introduce pill shapes.
- Don't use bold. Every heading role from `{typography.display-lg}` to `{typography.heading-sm}` is weight 400.
- Don't use `{colors.primary}` as text colour on canvas or stone, and don't put white text on green.
- Don't hard-code the green. Read it from the `primary` token so the logo, buttons, diagrams and Pixel Pulse stay in step.
- Don't add hover animations that move, orbit, scale or reveal extra content. Hover changes a fill or a border colour and nothing more.
- Don't pad cards with empty space or fixed heights. If a card looks empty, tighten it. Don't let a diagram stretch a row and leave a code sample floating in a tall black box.
- Don't stack black section on black section, and don't scale a diagram up to fill a wide screen.
- Don't put moving texture behind content outside the manifesto.
- Don't crop screenshots or let a code block push a layout taller than its neighbour.
- Don't place outlined buttons on their own when a filled partner belongs beside them.
- Don't use em dashes in copy.
- Don't use sentence case on buttons or in the nav. The Inter sentence-case tabs are the one exception.
