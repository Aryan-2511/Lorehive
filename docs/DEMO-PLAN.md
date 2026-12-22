# Final demo: record today

**Deadline: Tuesday, December 22, 2026, 12:00 PM Pacific (20:00 UTC).** The submission locks then. You can edit it until that moment, so submit early and improve it afterwards.

**Record on `one-atlas-fvvb` with the development install.** It already has GitHub, Rovo, MCP, Teamwork Graph, Automation and Confluence working. It runs the same code as production, but labels will say "(Development)". Setting up production there today would add risk and nothing a judge scores.

## Set up (about 45 minutes)

1. **Second person.** Ask someone with a GitHub account older than 30 days. They make one edit in the browser. Without them, use the fallback in scene 2.
2. **Second repo.** Create a throwaway repo with a README, install your GitHub App on it, and add the second person as a collaborator with write access.
3. **Two agent PRs**, one per repo:
   ```powershell
   node scripts/agent-pr.cjs 5685597 <key.pem> Aryan-2511/Lorehive agent/invoice-dates "Add invoice date formatting"
   ```
   ```powershell
   node scripts/agent-pr.cjs 5685597 <key.pem> Aryan-2511/<repo-b> agent/statement-dates "Add statement date formatting"
   ```
   Don't correct them yet.
4. **Turn on lesson PRs.** Console → **Delivery** → tick **Open lesson PRs** for the first repo → **Save**. The second repo appears after its first webhook.
5. **Open these tabs:** the console, both PRs, the work item with the Automation comments, Rovo chat, the Confluence page, and a terminal with Claude Code connected to `lorehive`.
6. **Screen:** 1920×1080, zoom 125%, notifications off, bookmarks hidden, no email address or secrets visible. Never show the webhook URL on the Delivery tab.

## Script (about 4:20)

Record each scene separately. Keep the on-screen labels: **LIVE** for real data, **SEEDED** for demo data.

### 1. The problem (0:00–0:25)

**Show:** the two agent PRs, side by side, both importing `moment`.

> "Two AI agents, two repos, the same mistake. Someone will fix it here, someone else will fix it there, and next week another agent will make it again. Platform teams now run several coding agents, and none of them learn from each other. Lorehive fixes that. It's a shared memory for every agent in your Atlassian organisation, built on Forge."

### 2. Learning from real work (0:25–1:25) · LIVE

**Show:**
1. On the first PR, edit the file: `moment` becomes `date-fns`. Commit.
   ```ts
   import { format } from 'date-fns';

   /** Invoice date for the PDF export, as an agent might write it. */
   export function invoiceDate(d: Date): string {
     return format(d, 'yyyy-MM-dd');
   }
   ```
2. Console → **Live feed**: the evidence arrives without a reload. **Lessons**: a candidate that needs one more person and one more repo.
3. The second person makes the same edit on the second PR.
4. The lesson is **promoted**. Open **Evidence** to show both corrections.

> "I correct the agent's pull request. Lorehive sees the correction and records it as evidence. But one person's opinion isn't a rule, so it stays a candidate. Now a colleague fixes the same mistake in a different repo. Two people, two places: the quorum is met, and the lesson is promoted, with links to both corrections. Nobody wrote a rule. Lorehive learned it from the work."

**Fallback, no second person:** do steps 1 and 2 live. Then say "Here's a second person making the same correction, using seeded data", and play guided demo steps 2 and 3 with the SEEDED label.

### 3. Every agent gets it (1:25–2:35) · LIVE

**Show:**
1. Lorehive's own pull request adding the lesson to `AGENTS.md` and `copilot-instructions.md`.
2. A third agent PR using `moment`. The **Lorehive check fails** and names the lesson. Open it with:
   ```powershell
   node scripts/agent-pr.cjs 5685597 <key.pem> Aryan-2511/Lorehive agent/due-dates "Add due dates" sandbox/due-dates.ts
   ```
3. Claude Code: "Use lessons_for, then write a function that formats invoice due dates for repo github:Aryan-2511/Lorehive." It calls Lorehive and uses `date-fns`.
4. Rovo chat, not the Librarian: "Why should we use @org/http2?" Open **Sources** to show Teamwork Graph. *(SEEDED)*
5. The Jira work item: Lorehive's note, then Rovo's plan citing the lesson. *(SEEDED)*

> "Now every agent gets it. Lorehive opens a pull request that updates each agent's instruction file. If an agent repeats the mistake, the check fails and says why. Claude Code asks Lorehive through the Atlassian MCP server before it writes anything, and gets it right first time. Through Teamwork Graph, ordinary Rovo chat knows our lessons too. And in Jira Automation, Lorehive briefs Rovo before it plans the work."

### 4. Hard to poison (2:35–3:25)

**Show:**
1. Guided demo step 5: instructions in a ticket are recorded as text only. *(SEEDED)*
2. Guided demo step 6: one account, three fake fixes, quorum not met. *(SEEDED)*
3. On Lorehive's pull request, edit a line inside the managed block. The check fails: "seal does not match". *(LIVE)*

> "A memory every agent trusts is a target, so Lorehive is built to resist poisoning. Instructions hidden in a ticket never count as evidence. One compromised account pushing three fake fixes still gets one vote. And if someone edits the rules file directly, the seal breaks and the check fails. This raises the bar. It doesn't make poisoning impossible, but every decision is on a tamper-evident ledger."

### 5. Does it work, and why? (3:25–4:00) · SEEDED

**Show:** the superseded axios lesson's efficacy chart, then the retired retries lesson. Then the **Librarian**: "Why did our agents start using @org/http2?"

> "Lorehive also checks its own lessons. On this seeded history, it compares repos that have a lesson with repos that don't, and retires the ones that make things worse. And anyone can ask the Librarian, our Rovo agent, why agents behave as they do. It answers with the evidence and the rule, not a guess."

### 6. Close (4:00–4:20)

**Show:** the README architecture diagram, then the Lorehive console.

> "Jira, Confluence, Rovo, Teamwork Graph, MCP and GitHub, joined by one Forge app. Correct an agent once, confirm it twice, and every agent learns. Agents forget. Your organisation shouldn't."

## Before you upload

- [ ] Under 5:00. Judges may stop watching there.
- [ ] No music, or music you have the rights to. No company logos on title cards.
- [ ] Every seeded scene says SEEDED.
- [ ] YouTube visibility is **Public**, not Unlisted. Check it in a private window.

## If time runs short

Cut in this order: scene 5's efficacy chart, the Jira Automation shot, the third agent PR. Never cut scene 2, the Claude Code call, the Teamwork Graph sources, or the Librarian: they prove the main criterion and the bonus prizes.
