import type { ExecutionEntry, LogEntry, RunLogEntry, SpanEntry, ThrownDetail } from '../../../core/src/index.ts';
import { icon } from './icons.ts';
import { clock, duration, escape, facts, fold, json, preformatted, text, timing, unfinished } from './markup.ts';
import type { Fact } from './markup.ts';
import { status } from './status.ts';

const DETAILS = '/details';

// An entry's anchor, as an attribute carries it.
export type Anchor = string;

// A name CSS can anchor to, the same in every render of the entry: a hash of its anchor, since an anchor's own text is no CSS name.
export const anchorName = (kind: string, anchor: Anchor): string => {
    const hash = (seed: number): string => {
        let value = seed;

        for (const character of anchor) {
            value = Math.imul(value ^ character.codePointAt(0)!, 16777619);
        }

        return (value >>> 0).toString(16).padStart(8, '0');
    };

    return `--${kind}-${hash(2166136261)}${hash(84696351)}`;
};

// Where an entry's information icon sits on its line, and the details it opens beneath the line.
//
// The slot keeps the icon's place on the line. The details are a native disclosure whose summary is the icon, anchored onto the slot, and
// a line that folds has a button anchored there too, which unfolds the entry with its details.
export type Disclosure = { slot: string; panel: string; button: string };

export const disclosure = (kind: string, anchor: Anchor, content: string | null, folds: boolean): Disclosure => {
    if (content === null) {
        return { slot: `<span class="info none" data-id="${kind}-no-details" role="img" aria-label="No details recorded" title="No details recorded">${icon('info')}</span>`, panel: '', button: '' };
    }

    const name = anchorName('slot', anchor);
    const id = escape(`${anchor}${DETAILS}`);

    return {
        slot: `<span class="info slot" style="anchor-name: ${name}" aria-hidden="true"></span>`,
        panel: `<details class="disclosure" data-id="${kind}-details"><summary class="info" style="position-anchor: ${name}" aria-label="Details" title="Details">${icon('info')}</summary><div class="details" id="${id}">${content}</div></details>`,
        button: folds
            ? `<button type="button" class="info" data-id="${kind}-details-icon" style="position-anchor: ${name}" aria-controls="${id}" aria-label="Details" title="Details">${icon('info')}</button>`
            : '',
    };
};

// An error in full: its name and message, its further properties, and its stack folded.
export const thrown = (dataId: string, { name, message, stack, ...properties }: ThrownDetail, kind = '', before = ''): string => `<div class="error ${kind}" data-id="${dataId}">
${before}<p class="message">${text('error-name', name)}: ${text('error-message', message)}</p>
${Object.keys(properties).length > 0 ? json('error-properties', properties) : ''}
${stack !== undefined ? fold('stack', 'Stack', preformatted('stack-trace', stack)) : ''}
</div>`;

const ordinal = (index: number, total: number): string => `Execution ${index + 1} of ${total}`;

// What stopped a claim, beneath it on the page and in its status's colour: each execution's error, or the reason it declared its precondition unmet.
export const stoppedBy = (kind: string, executions: ExecutionEntry[]): string => executions
    .map((entry, index) => {
        const which = executions.length > 1 ? `<p class="which" data-id="stopped-execution">${ordinal(index, executions.length)}</p>` : '';

        if (entry.error !== undefined) {
            return thrown(`${kind}-stopped`, entry.error, `band is-${entry.status}`, which);
        }

        return entry.reason !== undefined
            ? `<div class="error band is-${entry.status}" data-id="${kind}-stopped">${which}<p class="message"><span class="error-name">Precondition Unmet</span>: ${text('reason', entry.reason)}</p></div>`
            : '';
    })
    .join('\n');

// A binding failure stops every claim of its feature, whatever status they roll up to, so it reads as a failure.
export const failed = (dataId: string, failure: ThrownDetail): string => thrown(dataId, failure, 'band is-failed');

const log = (entry: LogEntry): string => `<li class="log is-${entry.level}" data-id="log">
${clock('log-timestamp', entry.timestamp)}<span class="level" data-id="log-level">${entry.level}</span><span class="message" data-id="log-message">${escape(entry.message)}</span>
${'detail' in entry ? json('log-detail', entry.detail) : ''}
</li>`;

const logs = (dataId: string, entries: LogEntry[]): string => `<ol class="logs" data-id="${dataId}">${entries.map(log).join('\n')}</ol>`;

const titled = (title: string, content: string): string => `<p class="section">${title}</p>${content}`;

const writer = (kind: string, pid: number, threadId: number): Fact[] => [
    ['Process', text(`${kind}-process`, String(pid))],
    ['Thread', text(`${kind}-thread`, String(threadId))],
];

const span = (entry: SpanEntry, all: SpanEntry[]): string => {
    const children = all.filter((candidate) => candidate.parentId === entry.spanId);

    return `<li class="span" data-id="span">
<div data-id="span-details">
<p class="label" data-id="span-label">${escape(entry.label)}</p>
${facts([['ID', text('span-id', entry.spanId)], ...writer('span', entry.pid, entry.threadId), ...timing('span', entry)])}
${entry.error !== null ? thrown('span-error', entry.error) : ''}
${entry.logs.length > 0 ? titled('Logs', logs('span-logs', entry.logs)) : ''}
</div>
${children.length > 0 ? `<ol class="spans" data-id="span-children">${children.map((child) => span(child, all)).join('\n')}</ol>` : ''}
</li>`;
};

export const spans = (dataId: string, entries: SpanEntry[]): string => entries.length > 0
    ? titled('Spans', `<ol class="spans" data-id="${dataId}">${entries.filter((entry) => entry.parentId === null).map((entry) => span(entry, entries)).join('\n')}</ol>`)
    : '';

// The Given and behaviour phases, as how long each took: the split falls where the precondition was met.
const phases = ({ start, end, givenMet }: ExecutionEntry): Fact[] => {
    const lasted = (from: number, to: number | null): string => to !== null ? duration('phase-duration', from, to) : unfinished('phase-unfinished');
    const phase = (dataId: string, from: number, to: number | null): string => `<span data-id="${dataId}">${lasted(from, to)}</span>`;

    return givenMet === null
        ? [['Given', phase('given-phase', start, end)]]
        : [['Given', phase('given-phase', start, givenMet)], ['Behaviour', phase('behaviour-phase', givenMet, end)]];
};

// An execution's own status shows only where its scenario has several, where it can differ from the scenario's.
const execution = (entry: ExecutionEntry, index: number, total: number): string => `<section class="execution" data-id="execution">
${total > 1 ? `<p class="heading"><span class="label">${ordinal(index, total)}</span>${status('execution-status', entry.status)}</p>` : ''}
${facts([['ID', text('execution-id', entry.executionId)], ...writer('execution', entry.pid, entry.threadId), ...timing('execution', entry), ...phases(entry)])}
${entry.logs.length > 0 ? titled('Logs', logs('execution-logs', entry.logs)) : ''}
${spans('execution-spans', entry.spans)}
</section>`;

export const executions = (entries: ExecutionEntry[]): string | null =>
    entries.length > 0 ? entries.map((entry, index) => execution(entry, index, entries.length)).join('\n') : null;

// What a feature or a rule holds beyond its Gherkin: facts about it, and its spans.
export const holding = (items: Fact[], attached: string): string => `<section class="execution">${facts(items)}${attached}</section>`;

export const runLogs = (entries: RunLogEntry[]): string => {
    const groups = Map.groupBy(entries, (entry) => `${entry.pid}/${entry.threadId}`);

    return [...groups.values()]
        .map((group) => `<section class="execution" data-id="log-group"><div data-id="log-writer">${facts(writer('log', group[0].pid, group[0].threadId))}</div>${logs('log-group-entries', group)}</section>`)
        .join('\n');
};
