import type { AcceptanceReport } from '../../../core/src/index.ts';
import { runLogs } from './details.ts';
import { carried, statusMenu } from './filter.ts';
import { pageControls } from './folding.ts';
import { NONE, instant, json, text } from './markup.ts';
import { scenariosOf, status } from './status.ts';

const utc = (milliseconds: number): string => new Date(milliseconds).toISOString().slice(0, 16).replace('T', ' ');

// What a browser's tab and a saved file's name say of the page: the run's status and its start.
export const title = (report: AcceptanceReport): string => `Acceptance Report · ${report.status} · ${utc(report.start)} UTC`;

// The bar that stays in view: the page's name, its folding controls, the Status menu and the run's status.
export const bar = (report: AcceptanceReport): string => `<header class="bar" data-id="run">
<div class="page"><div class="row"><div class="head"><h1>Acceptance Report</h1></div>${pageControls()}${statusMenu(carried(report))}${status('run-status', report.status)}<span class="info slot" aria-hidden="true"></span></div></div>
</header>`;

const field = (label: string, value: string): string => `<div><dt>${label}</dt><dd>${value}</dd></div>`;

// Each line of the run's counts switches its status on or off in the filter.
const tally = (report: AcceptanceReport): string => {
    const rows = carried(report).map(({ value, count }) => `<tr class="is-${value}" data-id="count"><td><button type="button" class="toggle" data-id="count-toggle" data-status="${value}" aria-pressed="false">${status('count-status', value)}</button></td><td class="number" data-id="count-number">${count}</td></tr>`);

    return `<table class="tally" data-id="run-counts">
<thead><tr><th>Status</th><th class="number">Scenarios</th></tr></thead>
<tbody>${rows.join('')}</tbody>
<tfoot><tr><td>Total</td><td class="number" data-id="run-total">${report.features.flatMap(scenariosOf).length}</td></tr></tfoot>
</table>`;
};

const plural = (count: number): string => count === 1 ? '1 entry' : `${count} entries`;

const logsLine = (report: AcceptanceReport): string => report.logs.length > 0
    ? `<details class="run-logs" data-id="run-logs"><summary><span class="label">Logs</span><span data-id="run-log-count">${plural(report.logs.length)}</span></summary><div class="details">${runLogs(report.logs)}</div></details>`
    : `<p class="run-logs"><span class="label">Logs</span><span data-id="run-log-count">${NONE}</span></p>`;

// What the run was: its declarations and metadata beside its counts, with its logs folded beneath.
export const runDetails = (report: AcceptanceReport): string => `<section class="run-card" data-id="run-details" aria-label="Run">
<div class="overview">
<dl class="fields">
${field('Requirements', text('requirements', report.specification.requirements))}
${field('Tests', text('tests', report.specification.tests))}
${field('Tag Expression', text('tag-expression', report.tagExpression === '' ? NONE : report.tagExpression))}
${field('Metadata', Object.keys(report.metadata).length > 0 ? json('metadata', report.metadata) : text('metadata', NONE))}
${field('Run ID', text('run-id', report.runId))}
${field('Started', instant('run-start', report.start))}
</dl>
${tally(report)}
</div>
${logsLine(report)}
</section>`;
