---
title: "One design system, built to be handed over"
outcome: "I turned an earlier design system of mine into a package that gave a portal's mismatched apps one look, and left it ready for back-end developers to run."
results:
  - claim: "One look across the portal"
    evidence: "The portal shell, the user admin app, the legacy app and the login page all use the same design system."
  - claim: "The legacy app moved over in about half the estimated time"
    evidence: "Both versions of the legacy app were migrated, apart from two screens parked on the old layout, and the switch that kept the old look alive was retired."
  - claim: "Adopted without help"
    evidence: "New front-ends are joining the portal by following the docs, with no help needed so far."
disclosure: anonymised
role: "Design Engineer"
team: "It varied: up to three back-end developers, a QA tester, a tech lead and support, with me as the only front-end developer"
period: "2026"
employer: "Premium Minds"
industry: "Urban mobility"
scale: "A portal of several apps, one of them a large legacy app"
stack:
  - "Bootstrap 5.3"
  - "Sass"
  - "CUBE CSS"
  - "Angular"
  - "PHP templates"
  - "Web components"
cover:
  image: "./portal-design-system-cover.jpg"
  focalPoint:
    x: 50
    y: 50
  sourceUrl: "https://example.com/PLACEHOLDER-stand-in-cover-source"
  photographer: "PLACEHOLDER: photographer of the stand-in cover"
order: 3
draft: false
---

## Challenge

A mobility company's portal brought several web apps together in one window, each embedded as a frame. Each app had its own CSS and its own Bootstrap version, so the portal looked like several products stitched together. The largest was a legacy PHP app with three Bootstrap versions side by side, dozens of stylesheets, most of them outside any build, and one stylesheet of thousands of lines that nothing used.

I was the team's only front-end developer, and I was leaving in about five months. After that, only back-end developers would maintain whatever we built.

## Approach

### A fork could ship before I left; a rebuild couldn't

**Starting point.** The tech lead's plan ran in sequence: clean up the legacy app's CSS, then build a design system, then refactor the apps. It was estimated at more than 30 weeks. We had 14.

**What I noticed.** Done in that order, the work would stop halfway when I left, and hand back-end developers a half-finished refactor. But an earlier design system I'd built already had the tokens and component overrides we needed.

**What I proposed.** Fork that design system into its own package, so building it and adopting it could run in parallel. Copying the CSS into each app would have been quicker, but the copies would drift apart. I settled the approach with the tech lead, and the design team co-designed it, including one palette for every app instead of one per app. I recommended its own repository, so every app pulls in the same versioned build.

**What we built.** The fork took two to three days. I wrote the package on Bootstrap 5.3 and Sass. Each file mirrors the Bootstrap file it overrides, with unchanged variables kept as comments, so a Bootstrap upgrade can be checked with a diff. The compiled CSS is wrapped in `@scope`, so it can live next to an app's old styles without clashing. Icons are a small web component that loads each icon on demand and only names it for screen readers when it has a label.

**What changed.** The portal shell, the user admin app, the legacy app and the login page now share one look.

### The legacy app moved one screen at a time, never around the system

**Starting point.** The legacy app had over a thousand templates. It came in two versions, an older and a newer one. The first plan left it untouched; that was later relaxed.

**What I noticed.** Switching everything at once would put a live app at risk. And if screens could patch the system with their own CSS, the drift would start again.

**What I proposed.** The tech lead and I agreed that each screen would opt in, one pull request per screen. I added a strict rule: the design system ships the component first, then the screen migrates. A screen waiting on a missing component is parked, not patched. For the older version, I proposed grouping screens by layout, template shape and amount of old JavaScript, at most five per pull request. That traded how finely we could roll back for speed.

**What we built.** A route registry, screenshots for QA, and a cookbook of migration recipes. I fixed broken ARIA attributes along the way. I did the migration; another developer removed the old sidebar and top menu, and the tech lead chose to park two screens on the old layout.

**What changed.** The newer version moved over in about half the estimated time, and the older version followed. The switch that kept the old look alive was retired. A QA pass followed, and we fixed what it found.

### The system had to teach back-end developers by example

**Starting point.** Once I left, back-end developers would own the design system and every app that used it.

**What I noticed.** A design system nobody knows how to maintain decays. People need clear rules for where CSS goes.

**What I proposed.** Following CUBE CSS, the design system is the block layer, and layout utilities live in the apps. And the repository should teach by example, not only describe.

**What we built.** Example pages for the components, with Angular snippets next to the plain HTML. Guides for integrating with Angular, with the legacy app and with the login page, plus versioning. A design guide of dos and don'ts, including contrast rules: the orange outline button is left out because orange on white isn't readable enough. Accessibility is built into the components: icon buttons with a visible focus ring, a 32-pixel target and an accessible name, and placeholder text raised to AA contrast. Linting and formatting keep the styles consistent.

**What changed.** Other front-ends are adopting the design system from the docs and haven't needed my help so far.

## Results

The portal now looks like one product. The legacy app is on the design system, apart from two screens parked on the old layout, and the switch that kept the old look alive is gone. New front-ends are joining the portal on the same system, and the people who maintain it are back-end developers working from the docs and examples.

## Reflection

I argued for a visible text label on the modal close button. The client didn't like text there, so the close button became icon-only, overriding an earlier decision of ours. It keeps a translated label for screen readers.
