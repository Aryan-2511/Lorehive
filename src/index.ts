/** Forge entry point: every handler referenced in manifest.yml. */
export { githubWebhook } from './forge/github-handlers';
export { harvestConsumer, propagateConsumer, scheduledDistil } from './forge/consumers';
export { onIssueCreated, onIssueUpdated } from './forge/jira-handlers';
export {
  explainLessonAction,
  lessonsForAction,
  listLessonsAction,
  proposeVetoAction,
  reportOutcomeAction,
} from './forge/actions';
export { handler as consoleResolver } from './forge/console';
export { onGraphConnectionChange } from './forge/graph';
export { handler as issuePanelResolver } from './forge/issue-panel';
export { handler as confluenceResolver } from './forge/confluence';
export { consultLorehiveAction } from './forge/automation';
