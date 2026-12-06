# Devpost submission draft

Text for the Codegeist 2026 form at https://codegeist2026.devpost.com. The deadline is **Tuesday, December 22, 2026, 12:00 PM Pacific**. Fill in the bracketed parts, and check every claim against the live build before filing.

How judging works (Official Rules, section 6):
- **Stage 1** is pass/fail: does the project fit the theme and apply the required APIs?
- **Stage 2** scores five criteria at 20% each. Ties are broken on **Technological Implementation** first, then Design, Impact, Innovation and Presentation.
- **Technological Implementation** asks whether the app is "not just a shallow wrapper or a single hardcoded demo path". Show real, unseeded flows as well as the seeded story.

One submission can win one grand prize and one bonus prize.

**Category:** Apps for Software Teams

**Bonus prizes to declare:** Best app with Atlassian MCP (lead), Best Agents (Rovo/Assignable agents), Best apps with Teamwork Graph integration. Skip Best Marketplace published app: it needs a listing or review ticket, and a licensed or listed app can't be shared by installation link.

**Tagline:** Agents forget. Your organisation shouldn't.

**Short description:** Lorehive is a shared memory, hard to poison, for every AI agent in an Atlassian organisation (Rovo, Copilot, Claude, Cursor, Rovo Dev). It learns from what people do when they correct agents, promotes a lesson only when independent people agree, and delivers it to every agent, from every vendor, through instruction files, MCP, Rovo and Teamwork Graph.

**Installation link:** [from developer console → Distribution, production environment]

**Video (under 5:00, public on YouTube):** [link]

**Repository:** https://github.com/Aryan-2511/Lorehive

**Testing instructions:** copy "Try it (judges)" from the README.

**How we built it / technology explanation:** copy "Atlassian technology used" from the README, then add:
- All processing runs inside Forge. The only outside calls are to `api.github.com`, for the optional GitHub path.
- Lesson text is written by Atlassian-hosted Claude (Forge LLMs) from structured diff fields only. A deterministic template is the fallback.
- 51 automated tests, plus two quality evaluations (harvesting precision and retrieval) in `test/eval/`.
- An open-source agent skill, `skills/lorehive/SKILL.md`, that third-party agents (Claude Code, Cursor) add to use Lorehive's MCP tools. The rules for the MCP bonus mention exactly this.

**Prior art:** copy "Prior art and honest claims" from the README, including the "Claims we don't make" list.

**Seeded data:** every seeded item is labelled "seeded" in the console, the Jira panel, Confluence, Teamwork Graph documents and Automation comments. Say the same in the video.

## Bonus-prize evidence to show in the video

| Bonus | Module | Moment to record |
|---|---|---|
| Best app with Atlassian MCP | `rovo:mcp` (`lessons_for`, `report_outcome`), plus `skills/lorehive/SKILL.md` | Claude Code, with the Lorehive skill, calls `lessons_for` through `mcp.atlassian.com/forge/<appId>`, then writes the code correctly the first time |
| Best Agents (Rovo/Assignable) | `rovo:agent` Librarian; `action` modules other agents invoke as tools (`lessons_for` over MCP, Consult Lorehive in Jira Automation ahead of Use Rovo) | The Librarian answers "Why did our agents start using @org/http2?" with the evidence chain and the quorum rule |
| Best apps with Teamwork Graph integration | `graph:connector` | Plain Rovo chat (not the Librarian) answers from a Lorehive lesson document |

## Video rules (Official Rules, section 4)

- Under 5 minutes (judges aren't required to watch past 5:00), public on YouTube, with the link on the form.
- It must show the project working on the platform it's built for.
- No third-party trademarks, or copyrighted music or other material, without permission. Use royalty-free or no music. Don't put vendor logos on title cards; showing products' own UI as part of the demo is a judgement call, so keep it incidental.
