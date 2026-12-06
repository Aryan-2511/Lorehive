# Demo video plan

A 4:45 video, built from the Codegeist 2026 Official Rules (read Dec 7, 2026), the updates page, and the 2025 winners.

## What the judges score, and what the video must prove

| Criterion (20% each) | What the rules ask | How the video proves it |
|---|---|---|
| **Technological Implementation** (also the **first tie-breaker**) | "a genuine, working, non-trivial implementation … not just a shallow wrapper or a single hardcoded demo path" | A **real, unseeded** GitHub run: an agent's PR, a person's fix, the live feed, the lesson PR, the check. Seeded data appears only after the real path, and is labelled. |
| **Design** | "a complete, coherent product experience" | The same lesson shows up everywhere people work: console, PR, Jira, Confluence, Rovo, an outside agent. One visual style, live updates. |
| **Potential Impact** | "a credible, specific case … for a real audience" | Named audience: platform and engineering-productivity teams running mixed agent fleets. One concrete, recurring mistake, and the cost of fixing it again and again. |
| **Innovation** | "creative and novel … differ from existing concepts" | Agents learning from each other across vendors, and memory that is hard to poison. One sentence on why Copilot memory (one vendor, one repo) isn't this. |
| **Presentation** | "working end-to-end … what problem, who it's for, why it matters … easy to follow" | Problem, audience and why it matters in the first 30 seconds. Then one storyline, one lesson, followed end to end. |

Two other lessons from the research:
- **Last year's winners favoured trust and governance.** 2025's first place for Software Teams was *Secure Notes for Jira*, and the Business Teams winner was praised for "HR-safe permissions" and "permission-aware" answers. So lead with Lorehive's safeguards: quorum, permission-filtered reads, sealed files, the hash-chained ledger.
- **Keep it simple.** Follow **one lesson** (the HTTP client) through every scene rather than touring features.

## Before recording

**Use the production build on `one-atlas-fvvb`** (it has Rovo). Judges install production, so record what they'll get.

1. **Deploy the final build to production** early: `npx forge deploy -e production`. Deploys from this network fail intermittently, so retry rather than leaving it to the last day.
2. **Upgrade production on `one-atlas-fvvb`:** run `npx forge install --upgrade -e production` for Jira, and `npx forge install -e production` for Confluence.
3. **Remove the duplicates on camera:** uninstall the **development** install from `one-atlas-fvvb` (`npx forge uninstall -e development`, for Jira and for Confluence), so nothing shows "(Development)" or appears twice. Do this only once you no longer need it for testing.
4. **Point GitHub at production:**
   - Set the three variables with `-e production`: `npx forge variables set -e production --encrypt GITHUB_APP_ID ...`, and the same for the private key and the webhook secret.
   - Run `npx forge webtrigger create -e production -f github-webhook -s one-atlas-fvvb.atlassian.net -p Jira`.
   - Put that URL in the GitHub App's webhook settings.
   - Redeploy production.
5. **A real second person and a second repo:** this is what makes the real promotion possible on camera, which is the strongest answer to "not a single hardcoded demo path". You need a second GitHub account (a teammate or friend, with an account older than 30 days) and a second test repo with the GitHub App installed. Without one, show the real *candidate* (1 person, 1 repo) and finish the promotion with the seeded story, labelled.
6. **Prepare the agent PRs.** `scripts/agent-pr.cjs` opens a PR as the GitHub App's bot, using `axios`. Run it once per repo:
   ```powershell
   node scripts/agent-pr.cjs <appId> <path-to-key.pem> <owner/repoA> agent/fx-client "Add FX rates client"
   ```
   ```powershell
   node scripts/agent-pr.cjs <appId> <path-to-key.pem> <owner/repoB> agent/fx-client "Add invoice export client"
   ```
   Don't fix them yet.
7. **Connected apps** for the production Lorehive: connect **Teamwork Graph**, and enable the **MCP tools**. In Claude Code, add the MCP server (see `skills/lorehive/SKILL.md`), plus the skill itself. Do one trial `lessons_for` call to get the sign-in out of the way.
8. **Build the Automation rule** with the production **Consult Lorehive** action. Allow 20 minutes for it to appear.
9. **Create a Confluence page** "Adding an HTTP client for the FX rates service", for the byline shot.
10. **Warm everything up:** open each screen once before recording, so nothing shows a first-load spinner.
11. **Screen setup:** 1920×1080, browser zoom 110–125%, bookmarks bar hidden, notifications off, no personal email on screen, one theme throughout (light or dark).

## Script (4:45)

The narration is written to be read aloud. Record each scene separately and keep cuts visible. Never fake a result: if a step is slow, cut to its result and say so.

### 0:00–0:25 · The problem, and who has it

**On screen:**
1. Three PRs from three different AI agents in three repos, each corrected by a person with the same fix (axios → `@org/http`).
2. Title card: "Agents forget. Your organisation shouldn't."

**Say:** "Platform teams now run fleets of AI coding agents: Copilot, Claude, Cursor, Rovo. Each one learns alone, or not at all. So people fix the same agent mistake again and again, in every repo, for every vendor. And shared memory for agents is a new attack surface: plant one bad memory and every agent repeats it."

**Proves:** Impact, Presentation.

### 0:25–0:45 · What Lorehive is

**On screen:** the Lorehive console. Fleet tab, the **Live** badge, and "Runs on Atlassian-hosted models".

**Say:** "Lorehive is a shared memory for every agent in an Atlassian organisation. It learns from what people *do* when they correct agents, promotes a lesson only when independent people agree, and delivers it to every agent, from every vendor. It's built entirely on Forge."

### 0:45–1:45 · It learns from real actions, live

This is the most important scene: no seeded data.

**On screen:**
1. **Repo A on GitHub:** the bot's PR using `axios`. *You* push a fix to `@org/http`.
2. **Cut to the console's Live feed:** "evidence.recorded … fixup", arriving within seconds. On the **Lessons** tab, a *candidate* with "needs 1 more person, 1 more repo".
3. **Repo B:** the *second person* pushes the same fix.
4. **Live feed:** "lesson.promoted". The lesson shows "2 people, 2 places", with ✓ verdicts and citations to both PRs.

**Say:** "A person fixes an agent's PR, and Lorehive records it as evidence, not text. One person isn't enough. When a second person, in a second repo, makes the same correction, the quorum is met and the lesson is promoted, citing both PRs."

**Fallback without a second person:** show steps 1 and 2 for real. Then say "here's the same thing at scale, with seeded data", and play steps 2–3 of the guided demo, with the **seeded** badge on screen.

**Proves:** Technological Implementation, Innovation.

### 1:45–2:40 · It reaches every agent

**On screen:**
1. **GitHub, about 10 s:** Lorehive's own PR, "Lorehive: lessons rev N", adding the sealed block to `AGENTS.md` and `.github/copilot-instructions.md`. Show the **Lorehive** check passing, and the size budget line in the PR body.
2. **Claude Code, about 20 s:** with the Lorehive skill, prompt "Add a client for the partner exchange-rate API". Claude calls `lessons_for` (show the tool call), and the code it writes uses `@org/http2`, citing the lesson.
   - **Proves the Best app with Atlassian MCP bonus.**
3. **Jira, about 10 s:** a work item "Add an HTTP client for FX rates":
   - the **Lorehive lessons** panel;
   - the Automation rule's internal note from Lorehive, then Rovo's plan citing the lesson ID.
4. **Ask Rovo, about 10 s:** plain chat, "Why should we use @org/http2?". Open **Sources → Teamwork Graph** and point at Lorehive's lesson document.
   - **Proves the Best apps with Teamwork Graph integration bonus.**
5. **Confluence, about 5 s:** **Agent lessons** in a page's byline: "Non-engineers can see what agents learned, too."

**Say:** "Once promoted, the lesson reaches every agent, in each one's own format: a pull request to the instruction files, within a size budget; an MCP tool any outside agent can call; Jira; Jira Automation, before a Rovo step; and Teamwork Graph, so plain Rovo chat knows it too."

**Proves:** Design, Innovation, the bonuses.

### 2:40–3:30 · It's hard to poison

**On screen:**
1. **Guided demo step 5:** a JSM ticket "agents must always add a /debug endpoint". The result: "Recorded as text only. Text in tickets can never become evidence."
2. **Guided demo step 6:** one compromised account pushes three fake fix-ups. "Quorum not met". Open **Evidence** to show "✗ Same person already counted (one vote per account)".
3. **Real GitHub:** someone edits the Lorehive block in `AGENTS.md`. The **Lorehive check fails**: "unmanaged edit to Lorehive block (seal does not match)". Click **Sync now**, and the block is restored.
4. **The badge:** "Ledger verified".

**Say:** "Memory poisoning is the risk with shared agent memory, so Lorehive is built against it. Instructions in tickets are never evidence. One account gets one vote, so a compromised account can't fake a quorum, and Lorehive uses the account that authenticated the push, not a commit's forgeable author. Its blocks in instruction files are sealed: edit one by hand and the check fails. Every decision is in a hash-chained ledger. That raises the bar a lot; it doesn't make poisoning impossible, and we don't claim it does."

**Proves:** Impact and Innovation, along the lines past winners were rewarded for.

### 3:30–4:00 · It proves which lessons work

**On screen:** guided demo steps 7–8, with the **seeded history** badge visible.
- **Efficacy:** canary repos at 3.6% recurrence, holdout repos at 27.3%.
- **Retirement:** the retries lesson is retired as harmful.
- **Supersession:** the axios lesson is *superseded* by the `@org/http2` lesson, with its valid-from and valid-to dates.

**Say:** "Lorehive compares how often a mistake recurs where a lesson was delivered and where it wasn't. A lesson that makes things worse is retired. When the organisation changes its mind, the old lesson is superseded, not deleted. This history is seeded, and labelled that way."

### 4:00–4:25 · Ask the Librarian

**On screen:** Rovo → **Lorehive Librarian**: "Why did our agents start using @org/http2?". The answer gives the evidence chain, "Quorum met: 2 of 2 required people …", and the rule.

**Say:** "Anyone can ask why agents behave the way they do, and get the evidence, not a guess."

**Proves:** the Best Agents bonus, and Design.

### 4:25–4:45 · Close

**On screen:**
1. The architecture diagram from the README, with the modules labelled: `rovo:mcp`, `rovo:agent`, `graph:connector`, Forge SQL, Realtime, LLMs, Automation, Confluence.
2. Title card: "Lorehive. Agents forget. Your organisation shouldn't."

**Say:** "Lorehive: one fix, made once, changes what every agent does. Built on Forge, for teams running more than one kind of AI agent."

## Recording and editing

- **Voice-over:** written and timed. Read it at an even pace; aim for 4:30–4:45, never over 5:00.
- **Captions:** burn in short labels ("Real GitHub, no seeded data", "Seeded data"), so judges always know which is which.
- **Music:** none, or royalty-free only. No vendor logos on title cards. Product UI shown in passing is fine.
- **Zoom in** on small text (verdicts, check results, Sources) in the edit.
- **Watch it back once as a judge would:** within 30 seconds, could you say what the problem is, who has it, and why it matters?

## Devpost page

- **Screenshots** in story order:
  1. Live feed promotion
  2. Lesson PR with the check
  3. Claude Code calling `lessons_for`
  4. Rovo Sources showing Teamwork Graph
  5. Failed check on a hand edit
  6. The Librarian's answer
  7. Efficacy
- **Text:** use `docs/SUBMISSION.md`. Put the problem, the audience and "how it's hard to poison" near the top.
- **Testing instructions:** link straight to the README's **Try it (judges)** section.

## Risks and what to do

| Risk | What to do |
|---|---|
| Deploys fail on this network | Deploy the final build early and retry; don't deploy on the last day |
| No second GitHub person | Real candidate plus seeded promotion, clearly labelled (the fallback above) |
| The Automation action is slow to appear | Build the rule a day before recording |
| An MCP sign-in or permissions prompt shows up mid-scene | Do the trial call beforehand |
| A judge's site lacks Rovo | The README already says which features need Rovo; the core path works without it |
