/** The evidence chain behind a lesson, in the shape the Librarian quotes. */
import { COUNTED_LABEL, evaluateTopic, explainDecision, REJECT_LABELS } from './promote';
import { Evidence } from './types';

export interface EvidenceStep {
  when: string;
  what: string;
  where?: string;
  link: string;
  counted: boolean;
  reason: string;
  seeded: boolean;
}

export interface Explanation {
  evidenceChain: EvidenceStep[];
  promotion: ReturnType<typeof explainDecision>;
}

export function explainTopic(topic: string, evidence: Evidence[]): Explanation {
  const decision = evaluateTopic(topic, evidence);
  return {
    evidenceChain: evidence.map((e) => {
      const v = decision.verdicts.find((x) => x.evidenceId === e.id);
      return {
        when: e.occurredAt,
        what: e.summary,
        where: e.scope.repo ?? e.scope.project,
        link: e.url,
        counted: !!v?.counted,
        reason: v && !v.counted ? REJECT_LABELS[v.reason] : COUNTED_LABEL,
        seeded: !!e.seeded,
      };
    }),
    promotion: explainDecision(decision),
  };
}
