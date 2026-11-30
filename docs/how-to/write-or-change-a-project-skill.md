# Write or change a project skill

Rules: [authorship-protocol](../authorship-protocol.md).

1. Invoke the `writing-for-agents` skill first.
2. Location: `.agents/skills/<name>/SKILL.md` with frontmatter `name` and `description`. Keep it at or under 150 lines; move long reference to `references/`.
3. Link the authorship protocol instead of restating it.
4. Test on a small case before first real use.
5. Claude Code link: `ln -s ../../.agents/skills/<name> .claude/skills/<name>`, then `git add` both.

## Third-party skills
Vet before install: source, scripts, network access, licence, and whether it decides visuals or writes visitor copy into the repo or without the owner asking (that breaks the authorship protocol, rules 1–3). Install the single skill needed, never the whole collection. Record the vetting in the ticket's resolution.

Copy third-party skills verbatim, so steps 2–3 (line cap, protocol link) don't apply to them. Record each in [`.agents/skills/THIRD-PARTY.md`](../../.agents/skills/THIRD-PARTY.md): source, pinned commit, licence file, and the sibling skills it names that are not installed.
