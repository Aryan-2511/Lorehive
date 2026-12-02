# Devpost submission draft

Text for the Codegeist 2026 form. Fill in the bracketed parts; check every claim against the live build before filing.

**Category:** Apps for Software Teams

**Bonus prizes to declare:** Best app with Atlassian MCP (lead), Best Agents, Best Teamwork Graph integration.

**Tagline:** Agents forget. Your organisation shouldn't.

**Short description:** Lorehive is a shared memory, hard to poison, for every AI agent in an Atlassian organisation (Rovo, Copilot, Claude, Cursor, Rovo Dev). It learns from what people do when they correct agents, promotes a lesson only when independent people agree, and delivers it to every agent, from every vendor, through instruction files, MCP, Rovo and Teamwork Graph.

**Installation link:** [from developer console → Distribution, production environment]

**Video (under 5:00, public on YouTube):** [link]

**Repository:** https://github.com/Aryan-2511/Lorehive

**Testing instructions:** copy "Try it (judges)" from the README.

**How we built it / technology explanation:** copy "Atlassian technology used" from the README, then add:
- All processing runs inside Forge. The only outside calls are to `api.github.com`, for the optional GitHub path.
- Lesson text is written by Atlassian-hosted Claude (Forge LLMs) from structured diff fields only. A deterministic template is the fallback.
- 47 automated tests, plus two quality evaluations (harvesting precision and retrieval) in `test/eval/`.

**Prior art:** copy "Prior art and honest claims" from the README, including the "Claims we don't make" list.

**Seeded data:** every seeded item is labelled "seeded" in the console, the Jira panel, Confluence, Teamwork Graph documents and Automation comments. Say the same in the video.

## Bonus-prize evidence to show in the video

| Bonus | Module | Moment to record |
|---|---|---|
| Best app with Atlassian MCP | `rovo:mcp` (`lessons_for`, `report_outcome`) | Claude Code calls `lessons_for` through `mcp.atlassian.com/forge/<appId>`, then writes the code correctly the first time |
| Best Agents | `rovo:agent` Librarian, `action` modules | The Librarian answers "Why did our agents start using @org/http2?" with the evidence chain and the quorum rule |
| Best Teamwork Graph integration | `graph:connector` | Plain Rovo chat (not the Librarian) answers from a Lorehive lesson document |
