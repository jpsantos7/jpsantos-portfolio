---
title: "Accessible banking, from the first screen"
outcome: "I built a large bank's web products accessible from the start, and turned what I learned into a blueprint its new projects now begin from."
results:
  - claim: "Ready before the accessibility review"
    evidence: "When the bank's accessibility team met us, nearly everything already met WCAG AA. Screen-reader testing needed only small fixes."
  - claim: "A blueprint other teams start from"
    evidence: "Account opening, built ahead of schedule by a team of two, became a reference for new projects at the bank and at Premium Minds."
  - claim: "Trusted to design new screens"
    evidence: "Product owners had us design and build new pages directly in code, inside the bank's design system."
disclosure: anonymised
role: "Design Engineer"
team: "Premium Minds teams of two to six, depending on the project"
period: "2021–2026"
employer: "Premium Minds"
industry: "Banking"
scale: "A large retail bank"
stack:
  - "Angular"
  - "TypeScript"
  - "Micro-frontends"
  - "CUBE CSS"
  - "axe"
  - "NVDA"
cover:
  image: "./account-opening-cover.jpg"
  focalPoint:
    x: 82
    y: 62
  sourceUrl: "https://unsplash.com/photos/person-holding-white-android-smartphone-in-white-shirt-q8U1YgBaRQk"
  photographer: "NordWood Themes"
order: 2
draft: false
---

## Challenge

From 2021 to 2026 I worked on a series of web products for a large retail bank, including insurance, a customer overview, an inherited product, and a new account-opening flow. Each had to be built with the bank's own design system and architecture, on the bank's locked-down machines and pipelines.

Three things made that hard. Every product had to pass the bank's accessibility review, and the European Accessibility Act would soon apply to banking services. The bank's design system had bugs, some of them serious, and we couldn't run it locally to debug. And designs often arrived incomplete, or not at all.

## Approach

### Accessibility was built in, not bolted on

**Starting point.** The bank's teams were expected to meet its accessibility team before release. Other teams retrofitted accessibility once those meetings came around.

**What I noticed.** Accessibility from day one is a principle for me, and I knew that once the European Accessibility Act applied, in June 2025, the bank would come knocking.

**What I proposed.** Build to WCAG AA from the first screen, instead of retrofitting before the review.

**What we built.** I set up accessibility linting in the Angular projects and audited with axe as we went. Screen-reader testing needed an NVDA version the bank's security team had approved, so I pushed for one for a long time. When it arrived, I ran the tests.

**What changed.** When the bank's accessibility team met us, nearly everything was already done. The NVDA tests needed only small adjustments. Other teams are still working to conform.

### A buggy design system got fixed, wrapped or replaced

**Starting point.** We had to use the bank's design system, but several of its components had bugs. The bank also required a micro-frontend architecture, and its layer on top of module federation made sharing component libraries harder. We couldn't run the project locally, and the locked-down pipeline was hard to debug.

**What I noticed.** Some components didn't work at all, the carousel among them. And every micro-frontend needed the same components behaving the same way.

**What I proposed.** A choice per component. Where the fix was simple, fix it upstream. Where it wasn't, wrap the component with an Angular directive. Where it was broken beyond that, write our own, agreed with the PM.

**What we built.** I filed bug reports on the design system's repository and sent pull requests for the simple fixes, working from the compiled bundle without source maps. I wrote directive wrappers, and our own components where needed, including a generic carousel with swipe gestures and its own indicators. I built the shared libraries that gave every micro-frontend the same components, and a CSS architecture built mostly on composition and utilities, with each custom component shipping its own styles.

**What changed.** The same components worked the same way across every micro-frontend. What I learned became the basis for the account-opening blueprint.

### Product owners trusted us to design in code

**Starting point.** The customer overview began with one design handoff, then needed many new pages with no designs at all. Earlier work with the product owner had felt like a broken telephone.

**What I noticed.** Even when designs existed, as they did for account opening, the loading, empty and error states were missing.

**What I proposed.** Design and iterate the new pages directly in code with the product owner, inside the design system's components and documentation, instead of going back and forth through Figma.

**What we built.** I designed and built the overview's new pages and reviewed them with the product owner as we went. For account opening, our PM drew the screens and gave me room to change what was needed; I added the missing states within the bank's style.

**What changed.** The product owner thanked the team for the change from how things had worked before, and kept trusting us to create new screens.

## Impact

Account opening was the first project on the bank's new Angular architecture with signals. From everything the earlier projects taught me, I put together a simpler way to combine Angular, the bank's design system, CUBE CSS and accessibility: easy to read, easy to use and accessible. A team of two, a back-end developer and I, delivered it ahead of schedule. The bank now uses it as a reference to start new projects, and other Premium Minds teams have reused it for their own work for the bank.

## Reflection

One product we inherited from another team. The bank believed it was robust and nearly ready for production; it wasn't. Much of the code didn't work or was very inefficient, almost all the logic lived in the front end, and the same components existed in several copies under different names. Getting it out took about four months and a lot out of the team, and the bank wasn't happy about the wait. At one point we stopped, stepped back with the PM and cut features to ship something that worked and could grow. My part was auditing the inherited code, merging the duplicate components, cleaning up the CSS and moving logic out of the front end.
