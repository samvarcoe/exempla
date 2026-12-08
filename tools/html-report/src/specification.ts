import type { Background, ExampleEntry, ExamplesSectionEntry, FeatureEntry, RuleEntry, ScenarioEntry, Status, Step } from '../../../core/src/index.ts';
import { anchorName, disclosure, executions, failed, holding, spans, stoppedBy } from './details.ts';
import type { Anchor } from './details.ts';
import { featureControls, featureControlsSlot } from './folding.ts';
import { NONE, escape, preformatted, text, timing } from './markup.ts';
import type { Fact } from './markup.ts';
import { status } from './status.ts';

const keyword = (dataId: string, value: string): string => `<span class="keyword" data-id="${dataId}">${escape(value)}</span>`;

const tags = (dataId: string, values: string[]): string =>
    values.length > 0 ? `<span class="tags" data-id="${dataId}">${values.map((tag) => `<span class="tag">${escape(tag)}</span>`).join('')}</span>` : '';

const description = (dataId: string, value: string): string => value !== '' ? preformatted(dataId, value, 'description') : '';

const dataTable = (rows: string[][]): string =>
    `<table class="data-table" data-id="data-table"><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escape(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

const step = ({ keyword: stepKeyword, text: stepText, dataTable: rows, docString }: Step): string => `<li data-id="step">
<span class="step-keyword" data-id="step-keyword">${escape(stepKeyword)}</span> ${text('step-text', stepText)}
${rows ? dataTable(rows) : ''}
${docString ? `<div class="doc-string">${docString.mediaType !== null ? text('doc-string-media-type', docString.mediaType) : ''}${preformatted('doc-string', docString.content)}</div>` : ''}
</li>`;

const steps = (dataId: string, values: Step[]): string => `<ol class="steps" data-id="${dataId}">${values.map(step).join('\n')}</ol>`;

const background = (value: Background | undefined): string => value
    ? `<section class="background" data-id="background">
<p class="line">${keyword('background-keyword', value.keyword)}${value.name !== '' ? ` ${text('background-name', value.name)}` : ''}</p>
${description('background-description', value.description)}
${steps('background-steps', value.steps)}
</section>`
    : '';

const within = (parent: Anchor, kind: string, name: string): Anchor => `${parent === '' ? '' : `${parent}/`}${kind}:${encodeURIComponent(name)}`;

// The `id` keeps each name percent-encoded, as a fragment carries it: decoded, a name holding `/` could pass for a deeper anchor.
const id = (anchor: Anchor): string => `id="${escape(anchor)}"`;

type Headed = { keyword: string; name: string; tags: string[]; status: Status };

// An entry's line: its tags above its keyword and name on the left, and on the right its status, then the place of its information icon.
// A feature's line keeps a place for its folding controls before its status.
// A line that folds is a `<summary>`, so it holds phrasing content and headings alone.
const header = (kind: string, level: number, entry: Headed, anchor: Anchor, slot: string, controls = ''): string => `<span class="head">${tags(`${kind}-tags`, entry.tags)}
<span class="name" data-id="${kind}-header">${keyword(`${kind}-keyword`, entry.keyword)} <h${level}>${escape(entry.name)}</h${level}><span class="link-slot" style="anchor-name: ${anchorName('link', anchor)}" aria-hidden="true"></span></span>
</span>${controls}${status(`${kind}-status`, entry.status)}${slot}`;

// What sits beside an entry's fold rather than on its line, since a `<summary>` reads as a button and hides any control inside it from
// assistive technology: the link to the entry, the button that unfolds it with its details, and a feature's folding controls. Each is
// anchored onto a place on the line.
const beside = (kind: string, anchor: Anchor, button: string): string =>
    `<a class="link" data-id="${kind}-link" href="#${escape(anchor)}" style="position-anchor: ${anchorName('link', anchor)}" aria-label="Link to this ${kind}" title="Link to this ${kind}">#</a>${button}`;

const example = (entry: ExampleEntry, columns: number, scenario: Anchor): string => {
    const [name, ...cells] = entry.cells;
    const anchor = within(scenario, 'example', entry.name);
    const { slot, panel } = disclosure('example', anchor, executions(entry.executions), false);
    const beneath = `${stoppedBy('example', entry.executions)}${panel}`;

    // A `<tbody>` per example, so what the run recorded sits in a row beneath its cells and its anchor names both.
    return `<tbody data-id="example" ${id(anchor)}>
<tr><td data-id="example-name">${escape(name)}</td>${cells.map((cell) => `<td data-id="example-cell">${escape(cell)}</td>`).join('')}<td class="spare"></td><td class="margin"><span class="cell">${status('example-status', entry.status)}${slot}</span></td></tr>
${beneath.trim() !== '' ? `<tr class="beneath"><td colspan="${columns + 2}">${beneath}</td></tr>` : ''}
</tbody>`;
};

const examplesSection = (section: ExamplesSectionEntry, scenario: Anchor): string => `<section class="examples" data-id="examples">
${tags('examples-tags', section.tags)}
<p class="line">${keyword('examples-keyword', section.keyword)}${section.name !== '' ? ` ${text('examples-name', section.name)}` : ''}</p>
${description('examples-description', section.description)}
<table>
<thead><tr>${section.header.map((column) => `<th data-id="examples-column">${escape(column)}</th>`).join('')}<td class="spare"></td><td class="margin"></td></tr></thead>
${section.examples.map((entry) => example(entry, section.header.length, scenario)).join('\n')}
</table>
</section>`;

// A scenario's line folds its Gherkin, and what the run recorded with it. Its steps come first, then what stopped it, then its details.
const scenario = (entry: ScenarioEntry, parent: Anchor, level: number): string => {
    const anchor = within(parent, 'scenario', entry.name);
    const run = 'examples' in entry ? [] : entry.executions;
    const { slot, panel, button } = disclosure('scenario', anchor, executions(run), true);

    return `<section class="scenario" data-id="scenario" data-status="${entry.status}" ${id(anchor)}>
${beside('scenario', anchor, button)}
<details class="claim" data-id="scenario-fold" open>
<summary class="row">${header('scenario', level, entry, anchor, slot)}</summary>
<div class="body">
${description('scenario-description', entry.description)}
${steps('scenario-steps', entry.steps)}
${'examples' in entry ? entry.examples.map((section) => examplesSection(section, anchor)).join('\n') : stoppedBy('scenario', run)}
${panel}
</div>
</details>
</section>`;
};

const interval = (kind: string, { start, end }: FeatureEntry | RuleEntry): Fact[] => start !== null ? timing(kind, { start, end }) : [];

const rule = (entry: RuleEntry, parent: Anchor): string => {
    const anchor = within(parent, 'rule', entry.name);
    const content = entry.start !== null || entry.spans.length > 0 ? holding(interval('rule', entry), spans('rule-spans', entry.spans)) : null;
    const { slot, panel, button } = disclosure('rule', anchor, content, true);

    return `<section class="rule" data-id="rule" ${id(anchor)}>
${beside('rule', anchor, button)}
<details class="scope" data-id="rule-fold">
<summary class="row">${header('rule', 3, entry, anchor, slot)}</summary>
<div class="body">${panel}${description('rule-description', entry.description)}</div>
${background(entry.background)}
${entry.scenarios.map((child) => scenario(child, anchor, 4)).join('\n')}
</details>
</section>`;
};

export const feature = (entry: FeatureEntry): string => {
    const anchor = within('', 'feature', entry.name);
    const content = holding([
        ['Path', text('mirrored-path', entry.mirroredPath)],
        ['Test File', text('test-file', entry.hasTestFile ? 'exists' : NONE)],
        ...interval('feature', entry),
    ], spans('feature-spans', entry.spans));
    const { slot, panel, button } = disclosure('feature', anchor, content, true);
    const controls = anchorName('controls', anchor);

    return `<section class="feature" data-id="feature" ${id(anchor)}>
${beside('feature', anchor, button)}${featureControls(controls)}
<details class="scope" data-id="feature-fold">
<summary class="row">${header('feature', 2, entry, anchor, slot, featureControlsSlot(controls))}</summary>
<div class="body">${panel}${description('feature-description', entry.description)}${entry.failure !== null ? failed('failure', entry.failure) : ''}</div>
${background(entry.background)}
${entry.scenarios.map((child) => scenario(child, anchor, 3)).join('\n')}
${entry.rules.map((child) => rule(child, anchor)).join('\n')}
</details>
</section>`;
};
