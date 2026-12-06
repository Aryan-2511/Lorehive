# Manual checklist

Everything below needs a person: a browser session, an admin setting, an account, or a judgement call. Code-level checks run in `npm test`.

## 1. Try the newest features on the development site

- [ ] **Upgrade the Jira install** for the new scopes (`write:jira-work` for Automation comments, `read:page:confluence` for Confluence). Run `npx forge install --upgrade`, pick Jira and `one-atlas-fvvb.atlassian.net`, and accept the scopes.
- [ ] **Install Lorehive into Confluence** on the same site. Run `npx forge install`, pick Confluence, then the same site.
- [x] **Confluence library:** open Confluence → Apps → **Lorehive lessons**. Promoted lessons are listed with evidence, and seeded ones carry the seeded badge. Forge gives the Jira and Confluence installs separate databases, so this only fills after **Sync now** in the Jira console publishes the page.
- [x] **Confluence page byline:** on the page "Adding an HTTP client for the FX rates service", **Agent lessons** in the byline shows the `@org/http2` lesson. It appeared after a reload. The same view is also in the page's **⋯** menu, as a backup for layouts that hide byline apps.
- [ ] **Automation step:**
  1. Create a Jira rule: when a work item is created → **Consult Lorehive**, with Work item set to `{{issue.key}}` → **Use Rovo agent**. The action can take up to 20 minutes to appear in the rule builder after a deploy.
  2. Create a work item "Add an HTTP client for FX rates". Lorehive comments the lesson, and the agent's reply follows.
  3. Re-run the rule on the same item. There should be no second, identical comment.
- [x] **Teamwork Graph connected:** on Dec 6 the logs showed "2 of 2 accepted".
- [x] **Teamwork Graph answer:** plain Rovo chat answers "Why should we use @org/http2?" from the lesson. Its **Sources** panel, headed "Teamwork Graph", lists the Confluence page and the connector's lesson document (a link to the console, ending `#<lesson id>`). For the video, open **Sources** and show both.
- [ ] **Guided demo on a clean site:** time it from install to the first promoted lesson. The target is under 3 minutes. Your current site already has demo data, so it can't show a judge's first run.

Already confirmed: the console, the Live badge, the Librarian quoting the quorum, the MCP `lessons_for` call from Claude Code, the Jira issue panel, the GitHub webhook, the lesson PR and its check (pass and fail), real evidence from an agent PR, the Confluence page "Lorehive: lessons our agents follow" (published by the Jira install) with the **Lorehive lessons** library reading from it, and the Automation rule (Consult Lorehive → Re-fetch work item data → Use Rovo → Comment on work item), with Lorehive's comment posted as an internal note.

The Use Rovo step only sees what its prompt passes in. Put `{{issue.comments.last.body}}` in the prompt, after a **Re-fetch work item data** step.

## 2. Production and the judges' link (before Dec 20)

- [ ] **Deploy to production:** `npm run deploy:prod` (add `-- --approve MAJOR_VERSION_RULE` if lint asks).
- [ ] **Production variables:** set the GitHub variables for production, which has its own environment. Use `npx forge variables set -e production --encrypt ...`, then create a production webhook URL with `npx forge webtrigger create -e production ...` and point a production GitHub App at it.
- [ ] **Install on a clean site:** install the production build on a **clean** site (Jira, and Confluence if you'll show it). Then, in production, confirm that each module the video relies on works: `rovo:mcp`, `rovo:agent`, `graph:connector`, the Automation action, Realtime and the console. Atlassian's docs didn't confirm that `graph:connector` and the Automation action can go to production and be shared by link. If either can't, leave it out of the judged build and say so.
- [ ] **Distribution form:** developer console → Distribution.
  - [ ] Set **Sharing with anyone**, not "within organization".
  - [ ] Answer **Yes** to "Does your app store personal data?": Lorehive stores Atlassian account IDs and display names, GitHub logins, and up to 2,000 characters of ticket text.
  - [ ] Add a support contact (GitHub issues URL or an email address).
  - [ ] Link the **privacy policy** and **terms** once they're pushed. Read them first; they aren't legal advice.
    - Privacy policy: `https://github.com/Aryan-2511/Lorehive/blob/main/docs/PRIVACY.md`
    - Terms: `https://github.com/Aryan-2511/Lorehive/blob/main/docs/TERMS.md`
  - [ ] Generate the installation link.
- [ ] **Personal data reporting:** check Atlassian's personal data reporting and erasure rules for apps that store account IDs. This isn't implemented, and the hash-chained ledger makes erasure harder; decide and document how you handle it.
- [ ] **Outside tester:** someone who has never seen the app installs it from the link and follows the README's "Try it (judges)" with no help.
- [ ] **Optional:** request the Teamwork Graph API allowlist from Atlassian support with app ID `78bf3d99-0084-4674-8a3c-2e3b85588532` (stretch goal; the connector already covers the Teamwork Graph bonus).

## 3. Video (under 5:00, public on YouTube)

- [ ] Record each scene of the plan's script separately, with the async jobs warmed up first. Never fake a live result.
- [ ] Show "seeded" on screen wherever seeded data appears.
- [ ] Show each declared bonus module working (see `docs/SUBMISSION.md`):
  - [ ] Claude Code calling `lessons_for`
  - [ ] the Librarian answering
  - [ ] plain Rovo chat answering from a Teamwork Graph lesson
- [ ] Keep the honest claims: no "% fewer mistakes", no "immune to poisoning".

## 4. Submission (file by Dec 20; deadline Dec 22, 12:00 PM PST)

- [ ] Fill in the Devpost form from `docs/SUBMISSION.md`: category, the three bonus prizes, technology explanation, testing instructions, prior art.
- [ ] Make sure the repo is public and the README is current.

## 5. Clean-up in the test repo and on your machine

- [ ] Close PR #2 (`lorehive/lessons`) and PR #3 (`agent/fx-rates-client`) in `Aryan-2511/Lorehive` without merging, and delete both branches.
- [ ] Turn **Open lesson PRs** off for `github:Aryan-2511/Lorehive` on the Delivery tab, unless you want lesson PRs there.
- [ ] Move the GitHub App private key (`.pem`) out of Downloads, or delete it; you can generate a new one at any time.
- [ ] Optional: update the Forge CLI. Version 14.2.0 is installed; 16.0.0 is out.

## Known gaps to decide on (not built)

- **Bitbucket merge check:** needs a second Forge app, because Forge won't mix Bitbucket and Jira scopes. The plan's fallback (GitHub as the code surface, Bitbucket only in the video) applies.
- **`rovo:skill`:** a stretch goal, and kept out of the judged build until it's confirmed deployable to production.
- **`global:fullPage`:** a Preview module; the console uses the GA `jira:adminPage` instead.
- **Marketplace listing:** skipped. It conflicts with sharing by installation link.
