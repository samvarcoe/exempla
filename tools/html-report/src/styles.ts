// A feature file down the left, each entry's status in one column down the right. The information icon beside a status unfolds what the run
// recorded, in a band beneath the entry.

// Text meets 4.5:1 against every ground it sits on and the no-details mark 3:1, in both schemes: the greys step down only as far as that allows.
const PALETTE = `
:root {
    color-scheme: light dark;
    --ground: #f1f3f6; --surface: #ffffff; --sunken: #f6f7f9; --line: #d3d8df; --hairline: #e6e9ee;
    --text: #1b2028; --soft: #3c434d; --muted: #626a75; --faint: #69717c; --ghost: #858c96; --target: #fff3b0; --focus: #0a55b5;
    --failed: #c9222d; --inconclusive: #8f5e00; --unstable: #ae4600; --blocked: #7c4bd8; --passed: #1a7a36; --unrun: #626a75;
    --sans: system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif;
    --mono: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace;
    --bar: 2.75rem; --indent: 1.25rem; --edge: 0.875rem; --status: 9.125rem;
}
@media (prefers-color-scheme: dark) {
    :root {
        --ground: #0a0d12; --surface: #11151b; --sunken: #171c24; --line: #2d343e; --hairline: #222831;
        --text: #e3e8ee; --soft: #c4ccd5; --muted: #8a94a0; --faint: #7f8893; --ghost: #626b76; --target: #3b3100; --focus: #7cbcff;
        --failed: #f8564d; --inconclusive: #d39b25; --unstable: #e0752d; --blocked: #a77bf8; --passed: #42b656; --unrun: #8a94a0;
    }
}
`;

const BASE = `
*, ::before, ::after { box-sizing: border-box; }
body { margin: 0; font: 0.9375rem/1.5rem var(--sans); color: var(--text); background: var(--ground); }
.page { max-width: 84rem; margin: 0 auto; padding: 0 1rem; }
h1, h2, h3, h4 { display: inline; margin: 0; font: inherit; }
p, dl, dd, ol, ul { margin: 0; padding: 0; }
ol, ul { list-style: none; }
/* Without !important, any rule that sets an entry's display reveals it while the filter hides it. */
[hidden] { display: none !important; }
summary { list-style: none; cursor: pointer; }
summary::-webkit-details-marker { display: none; }
button { padding: 0; font: inherit; color: inherit; background: none; border: 0; cursor: pointer; }
time, .duration { white-space: nowrap; font-variant-numeric: tabular-nums; }
pre { margin: 0.375rem 0; padding: 0.5rem 0.75rem; overflow-x: auto; background: var(--sunken); border: 1px solid var(--hairline); border-radius: 6px; font: 0.75rem/1.25rem var(--mono); }
:is(summary, a, button):focus-visible { outline: 2px solid var(--focus); outline-offset: -2px; border-radius: 4px; }
.sprite { position: absolute; }
.icon { flex: none; width: 1rem; height: 1rem; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.unfinished { color: var(--inconclusive); font-weight: 600; }
`;

// A status reads by its name, set in capitals in a pill of one width, with its mark at the pill's end.
const STATUSES = `
.is-failed { --status-colour: var(--failed); }
.is-inconclusive { --status-colour: var(--inconclusive); }
.is-unstable { --status-colour: var(--unstable); }
.is-blocked { --status-colour: var(--blocked); }
.is-passed { --status-colour: var(--passed); }
.is-skipped, .is-unbound, .is-unimplemented { --status-colour: var(--unrun); }
.status { flex: none; display: inline-flex; flex-direction: row-reverse; align-items: center; justify-content: space-between; gap: 0.375rem; width: var(--status); padding: 0 0.5rem 0 0.75rem; font: 700 0.6875rem/1.5rem var(--sans); letter-spacing: 0.06em; text-transform: uppercase; white-space: nowrap; color: var(--status-colour); background: color-mix(in srgb, var(--status-colour) 13%, var(--surface)); border-radius: 999px; cursor: help; }
.status .icon { width: 0.75rem; height: 0.75rem; stroke-width: 2.4; }
`;

const RUN = `
.bar { position: sticky; top: 0; z-index: 5; background: var(--surface); border-bottom: 1px solid var(--line); box-shadow: 0 1px 3px rgb(0 0 0 / 0.05); }
.bar .page { padding: 0.5625rem calc(1rem + var(--edge) + 1px); }
.bar .row { padding: 0; background: none; }
.bar h1 { font-size: 1rem; font-weight: 680; }
.controls { flex: none; display: inline-flex; gap: 0.25rem; margin-left: 1rem; }
.controls button { display: grid; place-items: center; width: 1.5rem; height: 1.5rem; color: var(--muted); border-radius: 4px; }
.controls button:hover { color: var(--text); background: var(--hairline); }
.filter { flex: none; margin-left: 1rem; }
.menu { display: inline-flex; align-items: center; gap: 0.375rem; height: 1.5rem; padding: 0 0.5rem; font-size: 0.8125rem; font-weight: 600; color: var(--muted); border: 1px solid var(--line); border-radius: 4px; anchor-name: --status-menu; }
.menu::after { content: ''; width: 0.3125rem; height: 0.3125rem; margin-top: -0.1875rem; border: solid currentColor; border-width: 0 1.5px 1.5px 0; transform: rotate(45deg); }
.menu:hover { color: var(--text); background: var(--hairline); }
.menu[data-filtered] { color: var(--surface); background: var(--focus); border-color: var(--focus); }
/* The list opens beneath its button. Where a browser cannot anchor, it opens beneath the bar at the window's right. */
.options { inset: auto; top: calc(var(--bar) + 0.25rem); right: 1rem; margin: 0; padding: 0.375rem; color: var(--text); background: var(--surface); border: 1px solid var(--line); border-radius: 6px; box-shadow: 0 4px 12px rgb(0 0 0 / 0.12); }
@supports (top: anchor(top)) { .options { position-anchor: --status-menu; top: calc(anchor(bottom) + 0.25rem); right: anchor(right); } }
.option { display: flex; align-items: center; gap: 0.5rem; padding: 0.1875rem 0.375rem; border-radius: 4px; cursor: pointer; }
.option:hover { background: var(--sunken); }
.option .number { min-width: 2rem; margin-left: auto; text-align: right; font-weight: 620; font-variant-numeric: tabular-nums; color: var(--status-colour); }
.options .clear { width: 100%; margin-top: 0.25rem; padding: 0.1875rem 0.375rem; text-align: left; color: var(--muted); border-top: 1px solid var(--hairline); }
.options .clear:hover { color: var(--text); }
.no-match { display: flex; align-items: center; gap: 1rem; padding: 0.75rem 1.125rem; color: var(--soft); background: var(--surface); border: 1px dashed var(--line); border-radius: 9px; }
.no-match .clear { padding: 0 0.5rem; font-size: 0.8125rem; font-weight: 600; line-height: 1.5rem; color: var(--muted); border: 1px solid var(--line); border-radius: 4px; }
.no-match .clear:hover { color: var(--text); background: var(--hairline); }
main { display: flex; flex-direction: column; gap: 0.5rem; padding-block: 0.875rem 5rem; }
.run-card { container-type: inline-size; margin-bottom: 0.375rem; font-size: 0.8125rem; line-height: 1.375rem; background: var(--surface); border: 1px solid var(--line); border-radius: 9px; overflow: clip; }
.overview { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem 3rem; padding: 1rem 1.125rem; }
@container (min-width: 46rem) { .overview { grid-template-columns: minmax(0, 1fr) 15rem; } }
.fields { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 0.125rem 1.25rem; align-content: start; }
.fields > div { display: contents; }
.fields dt { color: var(--muted); }
.fields dd { min-width: 0; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
.fields pre { width: fit-content; max-width: 100%; margin: 0.125rem 0; }
.tally { width: 100%; height: fit-content; border-collapse: collapse; }
.tally :is(th, td) { padding: 0.25rem 0; text-align: left; vertical-align: middle; border-bottom: 1px solid var(--hairline); }
.tally th { font-size: 0.75rem; font-weight: 600; color: var(--muted); border-bottom-color: var(--line); }
.tally .number { text-align: right; font-weight: 620; font-variant-numeric: tabular-nums; }
.tally tbody .number { color: var(--status-colour); }
/* The toggle in a line's first cell spreads over the whole line, so the line selects its status. */
.tally tbody tr { position: relative; }
.tally tbody tr:hover { background: var(--sunken); }
.tally .toggle { display: block; border-radius: 999px; }
.tally .toggle::after { content: ''; position: absolute; inset: 0; }
.tally .toggle[aria-pressed='true'] .status { box-shadow: inset 0 0 0 1.5px var(--status-colour); }
.tally tbody tr:has(.toggle[aria-pressed='true']) { background: color-mix(in srgb, var(--status-colour) 7%, var(--surface)); }
.tally tfoot td { color: var(--muted); border-bottom: 0; }
.run-logs { border-top: 1px solid var(--line); }
.run-logs > summary, p.run-logs { display: flex; align-items: center; gap: 1.25rem; padding: 0.4375rem 1.125rem; }
.run-logs > summary:hover { background: var(--sunken); }
.run-logs .label { min-width: 5.875rem; color: var(--muted); }
.run-logs > .details { padding: 0 1.125rem; border-top: 1px solid var(--hairline); }
.run-logs .execution { padding: 0.75rem 0; }
.run-logs .execution + .execution { border-top: 1px solid var(--line); }
.run-logs .facts + .logs { margin-top: 0.5rem; }
`;

// A card per feature, a band per rule, a rule between scenarios. A header's tags sit above its name, and its status and icon are centred beside both.
const SCOPES = `
.feature { position: relative; background: var(--surface); border: 1px solid var(--line); border-radius: 9px; overflow: clip; scroll-margin-top: calc(var(--bar) + 0.5rem); }
.row { display: flex; align-items: center; padding: 0.5rem var(--edge) 0.5rem var(--pad); }
.row:hover { background: var(--sunken); }
.row .head { flex: 1; min-width: 0; }
.row .name { display: block; }
.row .status { margin-left: 1rem; }
.tags { display: flex; flex-wrap: wrap; gap: 0 0.5rem; font: 0.75rem/1.25rem var(--mono); color: var(--muted); }
.keyword { font-weight: 620; color: var(--muted); }
.keyword::after { content: ':'; }
.row :is(h2, h3, h4) { font-weight: 620; text-wrap: pretty; }
.link-slot { display: inline-block; width: 1.5rem; height: 1.5rem; vertical-align: top; }
.link { position: absolute; top: anchor(top); left: calc(anchor(left) + 0.25rem); width: 1.25rem; font-weight: 500; line-height: 1.5rem; text-align: center; color: var(--faint); text-decoration: none; border-radius: 4px; opacity: 0; }
@supports not (top: anchor(top)) { .link { display: none; } }
:is(.feature, .rule, .scenario):has(> details > .row:hover) > .link, .link:hover, .link:focus-visible { opacity: 1; }
.link:hover { color: var(--text); background: var(--hairline); }
/* The link and the button sit over the line but outside it, so hovering them keeps the line's hover. */
:is(.feature, .scenario):has(> :is(.link, button.info, .controls):hover) > details > .row { background: var(--sunken); }
.feature > .scope > .row { --pad: var(--edge); padding-block: 0.625rem; font-size: 1rem; }
.feature > .link { font-size: 1rem; }
/* A feature's folding controls lie over the place its line keeps for them. Where a browser cannot anchor, they are placed from the card's edge. */
.controls.slot { width: 3.25rem; height: 1.5rem; }
.feature > .controls { position: absolute; top: 0.625rem; right: calc(var(--edge) + var(--status) + 2.75rem); z-index: 1; margin: 0; }
@supports (top: anchor(top)) { .feature > .controls { top: anchor(top); left: anchor(left); right: auto; } }
.feature > .scope[open] > .row { border-bottom: 1px solid var(--line); }
.feature > .scope > .body { padding: 0.625rem var(--edge) 0.875rem calc(var(--edge) + var(--indent)); }
.feature > .scope > :is(.scenario, .rule, .background) { --pad: calc(var(--edge) + var(--indent)); }
.rule { position: relative; scroll-margin-top: var(--bar); }
.rule > .scope > .row { background: var(--sunken); border-block: 1px solid var(--hairline); }
.rule > .scope > .row:hover, .rule:has(> :is(.link, button.info):hover) > .scope > .row { background: var(--hairline); }
.rule > .scope:not([open]) > .row { border-bottom-color: transparent; }
.rule:has(> .scope:not([open])) + .rule > .scope > .row { border-top-color: var(--line); }
.rule > .scope > .body { padding: 0.5rem var(--edge) 0.75rem calc(var(--pad) + var(--indent)); }
.rule > .scope > :is(.scenario, .background) { --pad: calc(var(--edge) + 2 * var(--indent)); }
/* A body holding nothing but folded details takes no room. */
.scope > .body:not(:has(> :not(.disclosure:not([open])))) { padding-block: 0; }
.scenario { position: relative; border-top: 1px solid var(--hairline); scroll-margin-top: var(--bar); }
.claim > .row { padding-bottom: 0.25rem; }
.claim:not([open]) > .row { padding-bottom: 0.5rem; }
.claim > .body { padding: 0 var(--edge) 0.875rem calc(var(--pad) + var(--indent)); }
.claim > .body:has(> .band:last-child) { padding-bottom: 0.625rem; }
/* A fragment that carries a filter names no element, so a filtered link's entry is never :target and takes no highlight. */
:is(.feature, .rule):target > .scope > .row, .scenario:target > .claim > .row, tbody:target > tr:first-child > td:not(.spare, .margin) { background: var(--target); }
`;

const GHERKIN = `
.description { margin: 0 0 0.5rem; color: var(--soft); }
/* An Examples section runs to the card's edge, so its description steps back to the edge the others keep. */
.examples > .description { margin-right: var(--edge); }
.background { padding: 0.5rem var(--edge) 0.875rem var(--pad); }
.background > :not(.line) { margin-left: var(--indent); }
.steps { max-width: 60rem; }
.step-keyword { color: var(--muted); }
.steps :is(.data-table, .doc-string) { margin-left: var(--indent); }
table { border-collapse: collapse; font-size: 0.875rem; line-height: 1.375rem; }
th, td { padding: 0.1875rem 0.75rem; text-align: left; vertical-align: top; }
.data-table { margin-block: 0.25rem 0.375rem; }
.data-table td { border: 1px solid var(--line); }
.doc-string { position: relative; max-width: 46rem; margin-block: 0.25rem 0.375rem; }
.doc-string pre { margin: 0; }
.doc-string [data-id='doc-string-media-type'] { position: absolute; top: 0.3125rem; right: 0.625rem; font: 0.6875rem/1.25rem var(--mono); color: var(--faint); }
.examples { position: relative; margin: 0.75rem calc(-1 * var(--edge)) 0 0; }
.examples table { width: calc(100% - var(--indent)); margin: 0.25rem 0 0 var(--indent); }
.examples th { font-size: 0.75rem; font-weight: 600; color: var(--muted); border-bottom: 1px solid var(--line); }
.examples :is(th, td):not(.spare, .margin) { white-space: nowrap; }
.examples :is(th, td):first-child { padding-left: 0; }
.examples tbody { scroll-margin-top: var(--bar); }
.examples tbody > tr:first-child > td { border-top: 1px solid var(--hairline); }
.examples tbody:first-of-type > tr:first-child > td { border-top: 0; }
.examples .spare { width: 100%; padding: 0; }
.examples .margin { padding: 0.1875rem var(--edge) 0 1rem; white-space: nowrap; }
.examples .cell { display: flex; align-items: center; }
.examples .beneath > td { padding: 0 var(--edge) 0.375rem var(--indent); white-space: normal; }
`;

// The information icon, and what it opens. The details' summary and a folded entry's button are anchored onto the slot the entry's line
// keeps for them. Where a browser cannot anchor, the summary is placed from the top of the details, which sit just beneath the line.
const DETAILS = `
.info { flex: none; display: inline-grid; place-items: center; width: 1.5rem; height: 1.5rem; margin-left: 0.25rem; color: var(--muted); border-radius: 999px; text-decoration: none; }
button.info:hover, summary.info:hover { color: var(--text); background: var(--hairline); }
.info.none { color: var(--ghost); }
/* Once an entry is open its details' own summary lies over the button, so the button leaves the page to it. */
:is(.feature, .rule, .scenario):has(> details[open]) > button.info { visibility: hidden; }
button.info { position: absolute; top: 0.5rem; right: var(--edge); z-index: 1; margin: 0; }
summary.info { position: absolute; right: var(--edge); bottom: calc(100% + var(--lift, 0.5rem)); z-index: 1; margin: 0; }
.disclosure[open] > summary.info, .disclosure[open] > summary.info:hover { color: var(--surface); background: var(--text); }
.scope > .body, .claim > .body, .examples .beneath > td { position: relative; }
.feature > .scope > .body { --lift: 0.6875rem; }
.rule > .scope > .body { --lift: 0.5625rem; }
.claim > .body { --lift: 0.25rem; }
.examples .beneath > td { --lift: 0.09375rem; }
@supports (top: anchor(top)) {
    /* The slot and the summary must share a positioned ancestor: the entry itself, not the body beneath its header. */
    .scope > .body, .claim > .body, .examples .beneath > td { position: static; }
    :is(summary, button).info { top: anchor(top); left: anchor(left); right: auto; bottom: auto; }
}
.details { font-size: 0.8125rem; line-height: 1.375rem; }
.details[id] { scroll-margin-top: 40vh; }
/* The details sit in a band, indented one step under their entry and running to the card's edge. */
.disclosure > .details { margin: 0 calc(-1 * var(--edge)) 0.875rem 0; background: var(--sunken); border: solid var(--line); border-width: 1px 0 1px 1px; border-radius: 6px 0 0 6px; }
.claim > .body > .disclosure > .details { margin-top: 0.625rem; margin-bottom: 0; }
.disclosure .execution { padding: 0.875rem var(--edge) 1rem 0.75rem; }
.disclosure .execution + .execution { border-top: 1px solid var(--line); }
.disclosure pre { background: var(--surface); }
.execution > .heading { display: flex; flex-wrap: wrap; align-items: center; gap: 0 0.75rem; margin-bottom: 0.5rem; }
.label { font-weight: 620; }
.facts { display: flex; flex-wrap: wrap; gap: 0.125rem 0; padding-bottom: 0.3125rem; border-bottom: 1px solid var(--line); }
.facts > div { display: flex; align-items: baseline; gap: 0.4375rem; padding: 0 0.875rem; border-left: 1px solid var(--line); }
.facts > div:first-child { padding-left: 0; border-left: 0; }
.facts dt { font-size: 0.625rem; font-weight: 650; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
.facts dd { overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
.section { margin-top: 1rem; padding-bottom: 0.1875rem; font-size: 0.6875rem; font-weight: 650; letter-spacing: 0.05em; text-transform: uppercase; color: var(--muted); }
.logs { display: grid; grid-template-columns: max-content max-content minmax(0, 1fr); column-gap: 0.75rem; font: 0.75rem/1.375rem var(--mono); }
.log { display: grid; grid-template-columns: subgrid; grid-column: 1 / -1; }
.log + .log { border-top: 1px solid var(--hairline); }
.log time { color: var(--muted); }
.log .level { color: var(--soft); }
.log.is-debug .level { color: var(--faint); }
.log.is-warn .level { color: var(--inconclusive); }
.log.is-error .level { color: var(--failed); }
.log .message { white-space: pre-wrap; overflow-wrap: anywhere; }
.log pre { grid-column: 2 / -1; margin: 0 0 0.3125rem; }
.span { padding: 0.25rem 0; }
.span + .span { border-top: 1px solid var(--hairline); }
.span .facts { margin-block: 0.1875rem 0.25rem; }
.span .section { margin-top: 0.5rem; }
.span .spans { margin: 0.25rem 0 0 0.25rem; padding-left: 0.875rem; border-left: 2px solid var(--line); }
`;

// What stopped a claim, in its status's colour. On the page it sits in a band like the details'; inside the details, on a span, it is set in.
const ERRORS = `
.error { --error-colour: var(--status-colour, var(--failed)); margin: 0.5rem 0 0.25rem; padding: 0.375rem 0.75rem; background: color-mix(in srgb, var(--error-colour) 7%, var(--surface)); border-left: 2px solid var(--error-colour); border-radius: 0 6px 6px 0; }
.error .message { font: 0.78125rem/1.375rem var(--mono); white-space: pre-wrap; overflow-wrap: anywhere; }
.error [data-id='error-name'], .error .error-name { font-weight: 650; color: var(--error-colour); }
.error pre { padding: 0.25rem 0 0; background: none; border: 0; }
.error .which { font-size: 0.75rem; color: var(--muted); }
.band { margin: 0.625rem calc(-1 * var(--edge)) 0.25rem 0; padding: 0.5rem var(--edge) 0.5rem 0.75rem; border: solid color-mix(in srgb, var(--error-colour) 32%, var(--line)); border-width: 1px 0 1px 1px; border-radius: 6px 0 0 6px; }
.examples .band { margin-top: 0; margin-bottom: 0.5rem; }
.fold { margin-top: 0.375rem; font-size: 0.8125rem; }
.fold > summary { display: inline-flex; align-items: center; gap: 0.5rem; padding-right: 0.25rem; color: var(--muted); }
.fold > summary::before { content: ''; flex: none; width: 0.375rem; height: 0.375rem; margin: 0 0.0625rem 0 0.125rem; border: solid var(--muted); border-width: 0 1.5px 1.5px 0; transform: rotate(-45deg); transition: transform 0.1s; }
.fold[open] > summary::before { transform: translateY(-0.0625rem) rotate(45deg); }
.fold > summary:hover, .fold[open] > summary { color: var(--text); }
`;

const ELSEWHERE = `
@media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
`;

export const STYLES = `${PALETTE}${BASE}${STATUSES}${RUN}${SCOPES}${GHERKIN}${DETAILS}${ERRORS}${ELSEWHERE}`;
