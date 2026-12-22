# Devpost form: ready to paste

Form: https://codegeist2026.devpost.com · Locks **December 22, 2026, 12:00 PM Pacific (20:00 UTC)**

## Short fields

| Field | Answer |
|---|---|
| **Name** | Lorehive |
| **Tagline** | Agents forget. Your organisation shouldn't. |
| **Category** | Apps for Software Teams |
| **Bonus prizes** | Best app with Atlassian MCP; Best Agents (Rovo/Assignable agents); Best apps with Teamwork Graph integration |
| **App ID** | `78bf3d99-0084-4674-8a3c-2e3b85588532` |
| **Installation link** | Copy it from developer console → Distribution |
| **Video** | Your public YouTube link |
| **Repository** | https://github.com/Aryan-2511/Lorehive |
| **Project start date** | Early November 2026. Enter the day you began. |
| **New or existing** | New, built during the submission period |
| **Built with** | Atlassian Forge, Rovo, Teamwork Graph, Atlassian MCP, Forge SQL, Forge LLMs, Forge Realtime, Jira, Jira Service Management, Confluence, Jira Automation, GitHub API, TypeScript |

## Why this category

Lorehive helps software teams ship with confidence when several AI agents write their code. It turns the corrections people already make in pull requests into rules every agent follows, and checks new pull requests against them.

## Description

### The problem

Platform teams now run several AI coding agents at once: Copilot, Claude, Cursor, Rovo. None of them learn from each other. When someone corrects an agent in one repo, the next agent makes the same mistake in another, and someone fixes it again.

A shared memory would help, but it's also a target. If anyone can write to it, one planted instruction reaches every agent.

### What Lorehive does

Lorehive is a shared memory for every agent in an Atlassian organisation.

- **It learns from actions.** Someone reverts an agent's change or fixes its pull request, and Lorehive records the correction as evidence.
- **It needs agreement.** A lesson is promoted only when two different trusted people make the same correction in two different places.
- **It reaches every agent.** Lessons go to instruction files through pull requests, to outside agents through Atlassian MCP, to Rovo through Teamwork Graph, and into Jira, Confluence and Jira Automation.
- **It resists poisoning.** Text in tickets never counts as evidence. Each account gets one vote. Lorehive's rules in instruction files are sealed, so a hand edit fails the check. Every decision goes on a tamper-evident ledger.
- **It checks itself.** Lorehive compares repos with and without a lesson, and retires lessons that make things worse.

### How it meets the technology requirement

Lorehive is built entirely on Forge and integrates with Jira, Jira Service Management, Confluence, Rovo and Teamwork Graph. It uses triggers, async queues, Forge SQL, Forge LLMs, Forge Realtime, a Rovo agent, a Rovo MCP server, a Teamwork Graph connector, a Jira Automation action, and Custom UI in Jira and Confluence. Its only outside connection is GitHub.

54 automated tests cover promotion, the poisoning cases, permissions and delivery.

### What's real and what's seeded

Demo mode uses invented people and repos so you can try Lorehive in minutes. It's labelled "seeded" everywhere, and never counts toward a real lesson. The efficacy figures are seeded, so we don't claim a measured drop in mistakes. The live GitHub scenes in the video use real pull requests. The agent in them is a GitHub App bot standing in for a coding agent.

### What's next

Per-site GitHub setup from the console, a Bitbucket companion app, and efficacy measured on real teams.

## Bonus prize write-ups

**Best app with Atlassian MCP.** Lorehive exposes `lessons_for` and `report_outcome` through `rovo:mcp`. An outside agent asks for the organisation's lessons before it writes code. The open-source skill at `skills/lorehive/SKILL.md` tells it when to ask and how to apply the answer. We tested it with Claude Code.

**Best Agents.** The Lorehive Librarian (`rovo:agent`) explains why agents behave as they do, quoting the evidence and the promotion rule. It can propose removing a lesson, but only an admin can confirm it. Its actions are reusable: other agents call `lessons_for`, and Jira Automation runs Consult Lorehive before a Rovo step.

**Best apps with Teamwork Graph integration.** Lorehive's `graph:connector` adds promoted lessons to Teamwork Graph as documents. Ordinary Rovo chat then answers from them, with no custom agent involved. Only lessons everyone on the site may see are sent.

## Testing instructions

1. Open the installation link and install Lorehive on a Jira site. The free Codegeist development site (`forge site provision`) includes Rovo; a standard trial may not.
2. In Jira, open **Settings → Apps → Lorehive** and click **Start the guided demo**. It takes about 3 minutes and needs no setup.
3. Create a work item called "Add an HTTP client for FX rates" and open its **Lorehive lessons** panel.
4. **Rovo agent:** ask the **Lorehive Librarian** "Why did our agents start using @org/http2?"
5. **Teamwork Graph:** in Atlassian Administration, go to **Apps → Sites → your site → Connected apps → Lorehive → Connections → Connect**. Wait a few minutes, then ask Rovo chat "Why should we use @org/http2?" and open **Sources**.
6. **MCP:** on the same page, enable Lorehive's tools. Run the command below, then `/mcp` to sign in, and ask for `lessons_for` on "add an HTTP client".
   ```bash
   claude mcp add --transport http lorehive https://mcp.atlassian.com/forge/78bf3d99-0084-4674-8a3c-2e3b85588532
   ```
7. **Optional, Confluence and Automation:** see "Try it (judges)" in the README.

The live GitHub path needs credentials only the app's owner can set, so it's shown in the video. The README explains how to run it from source.

## Questions only you can answer

- **AI tools used:** be open about it. For example: "I used Claude Code throughout: for research, writing code and tests, debugging and documentation. I set the direction, configured the sites, and tested every feature in Jira, Confluence and Rovo."
- **Forge feedback:** real points from this build you could use:
  - The Jira and Confluence installs of one app have separate storage, which surprised us.
  - Jira and Bitbucket scopes can't be combined in one app.
  - Forge SQL rejects a bound parameter in `LIMIT`.
  - Realtime and `rovo:mcp` worked first time.
- **Survey and eligibility boxes:** read the eligibility rules yourself before ticking them.

## Last checks

- [ ] You've clicked **Join hackathon** and any teammates have accepted.
- [ ] The installation link and the video both open in a private window.
- [ ] The form says **Submitted**, not Draft.
