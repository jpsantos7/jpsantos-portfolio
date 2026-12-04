---
title: "BION: one system for design and code"
outcome: "I helped turn Taquillero, the operator app behind Telpark's autonomous car parks, into one system shared by design and code, and rebuilt the codebase it runs on."
results:
  - claim: "Development rebuilds about 97% faster"
    evidence: "From about 10–13 seconds to 300–500 milliseconds per save, after moving compilation to esbuild inside webpack (2022)."
  - claim: "A 38% smaller bundle"
    evidence: "The production bundle went from 3.44 MB to 2.12 MB in the same change."
  - claim: "A design system the team kept building"
    evidence: "The font, colour, button and card phases we agreed on shipped in 2024 and 2025, after I moved on."
disclosure: named
role: "Design Engineer"
team: "Up to 15 people: UX and UI designers, a PM, a tech lead, front-end and back-end developers"
period: "2019–2024"
employer: "Premium Minds"
client: "Telpark"
stack:
  - "React"
  - "TypeScript"
  - "webpack + esbuild"
  - "Sass"
  - "React Hook Form"
  - "Figma"
sources:
  - label: "Premium Minds: BION success story"
    url: "https://www.premium-minds.com/success-stories/bion"
cover:
  image: "./bion-access-cover.jpg"
  focalPoint:
    x: 50
    y: 50
  sourceUrl: "https://example.com/PLACEHOLDER-stand-in-cover-source"
  photographer: "PLACEHOLDER: photographer of the stand-in cover"
order: 1
draft: false
---

## Challenge

BION runs Telpark's car parks without staff: plate readers open the barriers, and operators manage everything else from a web app called Taquillero. I worked on it on and off from 2019.

At first, front-end work wasn't trusted inside the real codebase. Our team handed over a minified CSS file and static mock pages, and developers copied the markup by hand. I pushed to join the product team as its front-end developer, wrote real components in the real codebase and brought the styles into its build.

When I came back in September 2022, the app had grown fast without anyone owning the front end. Most of it was still JavaScript. A half-finished TypeScript setup blocked one teammate from running the app at all. Code was grouped only by feature, so the same functions were written again in different places. Screens were styled one at a time, with hacks. The responsive layouts in the designs had been lost along the way. And every save took 10 to 13 seconds to rebuild.

## Approach

### Design and code had to speak the same language

**Starting point.** Designers drew each screen on its own and changed components by hand in Figma. Developers then styled each screen on its own in code. Nothing kept the two in step.

**What I noticed.** The same gaps came up again and again. Error, empty and loading states were missing. One component behaved differently from screen to screen. Some meaning was carried by colour alone. Portuguese and Spanish labels broke layouts sized for English. Type, weights and spacing were picked by eye.

**What I proposed.** We set up a weekly working session with the UX and UI designers, the PM, the tech lead, and the client when it made sense. These were working sessions, not hand-offs: every design came past me before it was built, and we discussed it from facts and good practice until we agreed. In those sessions I argued for a real component library and styleguide in Figma (colour variables, a type scale, spacing and radius tokens, a grid, an icon set), so that design and code would name the same things. On my advice, the team agreed to roll the system out in phases: font, colours, buttons, then cards and loading cards.

Two screens show what this changed.

- **Plate verification.** Operators check whether the camera read each plate correctly. Correcting a plate worked one way in this screen and another way elsewhere, so I designed one shared component and mapped which parts appear in each of its three contexts. I changed the grid from six cards to eight, because six left an empty gap at common screen widths. The verdicts became real buttons with visible text, instead of colour-coded icons. A car waiting at a full car park can have up to about 47 photos, so I added a counter and shrinking dots. Plates and dates are set in a monospace face, so 0 and O, 8 and B are easier to tell apart.
- **Occupancy control.** Operators couldn't tell what was what on this screen, and car parks with more than one zone didn't fit it. I proposed one collapsible panel per zone, with a summary of free, occupied and total spaces and a status badge. Blocking errors, such as reserved spaces exceeding a zone's capacity, are kept apart from warnings, such as occupancy above capacity. People without permission to edit see a read-only version. The save button only turns on once something has changed, and each form can be reset.

**What we built.** I built both screens in TypeScript in 2023, along with the shared form components they rely on. The designers built the Figma library. After I moved to other projects, I stayed in the weekly sessions as an advisor, and teammates shipped the phases, including the new font.

**What changed.** Design and code now share one vocabulary. One component serves all three plate-correction contexts. The occupancy screen is one operators can read. And the structure held: other people have since added whole sections, such as payment machines and vouchers, inside it.

### The codebase had to get out of the team's way

**Starting point.** The slow rebuild hit every developer many times an hour. TypeScript was only partly adopted, and the folder structure didn't scale with the number of screens.

**What I noticed.** Without shared places for forms, hooks and models, every new screen added more copies of the same code.

**What I proposed.** I considered replacing webpack altogether. Instead I kept it and put esbuild inside it for compiling and minifying, with type checking split out to run separately. It was lower risk, quicker to do, and the gain was already enough. Alongside it I updated React to 18 and TypeScript to 4.9, gave shared code its own folders, and moved the app to TypeScript one screen at a time.

**What we built.** The build change landed in October 2022. Files living in a clear structure went from 8 to 142 by the time I left, and TypeScript components more than doubled. A teammate finished the migration with my guidance. Together with back-end developers, I also replaced a hand-wired routing file of about 460 lines with a single permission guard for routes, menus and buttons.

**What changed.** Changes showed up almost as soon as a file was saved, and the app shipped noticeably less code. Teammates were impressed by the difference. New people now find a predictable structure.

## Results

The lasting result is the shared system: designers and developers work from the same components and names, and the team kept extending it after I left.

BION itself now runs 87 fully automated car parks, about half of Telpark's app-enabled ones, with positive reviews in 99% of cases (Premium Minds). The same designers carried this foundation into Telpark's other products.
