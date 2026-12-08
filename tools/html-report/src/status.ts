import type { FeatureEntry, RuleEntry, ScenarioEntry, Status } from '../../../core/src/index.ts';
import { icon } from './icons.ts';

// Most severe first, as the acceptance report's reference orders the statuses.
export const SEVERITY: Status[] = ['failed', 'inconclusive', 'unstable', 'blocked', 'passed', 'skipped', 'unbound', 'unimplemented'];

// What each status says of a claim, in the words of the acceptance report's reference.
const MEANING: Record<Status, string> = {
    failed: 'The claim was shown broken',
    inconclusive: 'The claim has no answer: a test began and did not conclude, never ran, or its file\'s binding failed',
    unstable: 'The claim held in some executions and not others',
    blocked: 'The claim could not be exercised: setup threw before the precondition was met',
    passed: 'The claim was demonstrated',
    skipped: 'The claim was declined by the test: a declared unmet precondition',
    unbound: 'The claim has a test file the run bound nothing from',
    unimplemented: 'The claim has no test',
};

export const status = (dataId: string, value: Status): string =>
    `<span class="status is-${value}" data-id="${dataId}" title="${MEANING[value]}">${icon(value)}${value}</span>`;

export const scenariosOf = (holder: FeatureEntry | RuleEntry): ScenarioEntry[] =>
    'rules' in holder ? [...holder.scenarios, ...holder.rules.flatMap((rule) => rule.scenarios)] : holder.scenarios;
