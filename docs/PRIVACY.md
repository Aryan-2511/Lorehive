# Lorehive privacy policy

**Effective:** December 7, 2026

Lorehive is an Atlassian Forge app built by Aryan Chaudhary for the Codegeist 2026 hackathon. It learns lessons from people correcting AI agents and shares those lessons with the agents in your Atlassian organisation. This policy explains what data Lorehive handles, where it goes and how to have it removed.

Lorehive is a hackathon project, not a commercial service. If you have questions, open an issue at https://github.com/Aryan-2511/Lorehive/issues.

## Where your data lives

Lorehive runs entirely on Atlassian's Forge platform. Its data is stored in Forge's hosted storage (Forge SQL) for your installation, inside Atlassian's infrastructure. Lorehive has no servers of its own. The developer has no direct access to your installation's database, apart from the operational logs described below.

The only service outside Atlassian that Lorehive itself contacts is GitHub (`api.github.com`), and only when a GitHub App is connected.

## What Lorehive stores

**Evidence of corrections.** When a person corrects an AI agent's work, Lorehive records it:

- **Who acted:** the Atlassian account ID and display name, or the GitHub username, of the person who made the correction, and the account of the agent that was corrected. For GitHub accounts, Lorehive also records the account's age in days. It uses this to ignore brand-new accounts.
- **Where:** the repository, or the Jira project and work item, plus links to the pull request, commit or work item.
- **What changed:** up to 200 removed and 200 added lines of code from the correcting change.
- **When:** the time of the correction.

**Text claims.** If a new Jira work item tells AI agents what to do (for example "agents must always…"), Lorehive keeps up to 2,000 characters of its summary and description. It does this so the claim is visible in the console, and such text never becomes a lesson.

**Lessons.** Short rules derived from the evidence, with links to the evidence they came from.

**A decision ledger.** An append-only record of what Lorehive decided and when. It contains the IDs above, links, and the account ID of anyone who reports an outcome through the `report_outcome` tool or vetoes a lesson.

**Veto proposals.** The account ID of the person proposing a veto through the Lorehive Librarian, with the reason they gave (up to 500 characters).

**Settings.** Connected repositories, their Jira projects, counts of agent pull requests per repository, and connection details for Teamwork Graph and Confluence.

**Work item properties.** A fingerprint of the lessons last commented on a Jira work item by the "Consult Lorehive" automation step, so it doesn't post the same comment twice.

Lorehive does not store passwords, email addresses or payment information. Its demo mode uses invented people (such as "alice" and "bob") and invented repositories, all labelled "seeded".

## Where Lorehive sends data

- **Inside your Atlassian site:**
  - comments on Jira work items, from the "Consult Lorehive" automation step;
  - a Confluence page, "Lorehive: lessons our agents follow";
  - lesson pull requests and check results in connected GitHub repositories.

  The Confluence page and Teamwork Graph only carry lessons whose sources everyone on the site may see. The page's data includes who made each correction, so the Librarian can explain a lesson. An automation comment only carries lessons from the work item's own project, or from repositories that belong to no project.
- **Atlassian Teamwork Graph:** if an administrator connects it, promoted lessons visible to everyone on the site are sent to Teamwork Graph, so Rovo Search and Rovo Chat can find them.
- **Atlassian-hosted AI models (Forge LLMs):** to write a lesson, Lorehive sends the structured details of a correction: code lines, topic, counts. It never sends ticket text. To rank lessons for a task, it sends the task description and lesson titles. These models run on Atlassian's infrastructure.
- **GitHub:** only if connected. Lorehive reads pull requests, commits and public user profiles, and it creates branches, files, pull requests and check runs in repositories where the GitHub App is installed.
- **AI clients you connect:** if an administrator enables Lorehive's MCP tools and someone connects an outside agent, such as Claude Code or Cursor, the lessons that person may see are sent to that agent. Its provider's own terms then apply.
- **Live updates:** the Lorehive console receives a short notice each time something changes. The notice contains no personal data.

## Access control

An administrator can link each repository to a Jira project. A lesson learned there is shown only to people who can browse that project. Lessons from repositories with no linked project are visible to everyone on the site. The console, which shows everything, is only available to administrators.

## Logs

Forge keeps operational logs that the developer can see in order to fix problems. Lorehive's logs contain identifiers such as work item keys, repository names, lesson IDs and connection IDs. Lorehive doesn't deliberately log people's names, ticket text or code, but an error message from a connected service could include some detail.

## How long data is kept, and removing it

Lorehive keeps its data until an administrator uninstalls the app. After that, Atlassian's Forge platform handles deleting the app's stored data.

To have your data removed or anonymised, for example after leaving an organisation, ask your site administrator, or open an issue at the address above. One caveat: the decision ledger is hash-chained to detect tampering, so removing a past entry makes the chain report a break from that point on.

## Changes

If this policy changes, the new version will be published at the same address, with a new effective date.
