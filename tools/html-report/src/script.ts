import { SEVERITY } from './status.ts';

// The page's script, inlined into it. Everything else the page does is HTML and CSS.
export const SCRIPT = `
const SEVERITY = ${JSON.stringify(SEVERITY)};

// What each folding control sets: whether features and rules are open, then whether scenarios are.
const LEVELS = { 'fold-all': [false, true], 'scenario-titles': [true, false], 'unfold-all': [true, true] };

const setLevel = (level, within = document) => {
    const [scopes, claims] = LEVELS[level];

    within.querySelectorAll('details.scope').forEach((fold) => { fold.open = scopes; });
    within.querySelectorAll('details.claim').forEach((fold) => { fold.open = claims; });
};

const unfoldAround = (details) => {
    for (let fold = details.closest('details'); fold; fold = fold.parentElement.closest('details')) {
        fold.open = true;
    }
};

// The statuses the filter shows. Empty, it shows every scenario.
const selected = new Set();

// The address is an entry's anchor, then the filter as a query string. Anchor names are percent-encoded, so the first ? starts the filter.
const anchor = () => location.hash.split('?')[0];

const query = () => selected.size > 0 ? \`?status=\${SEVERITY.filter((status) => selected.has(status)).join(',')}\` : '';

// Hides each scenario without a selected status, and each feature and rule left with none. Then it unfolds what shows, or folds the page as it
// opened once the selection empties.
const filter = () => {
    const filtering = selected.size > 0;

    document.querySelectorAll('.scenario').forEach((scenario) => { scenario.hidden = filtering && !selected.has(scenario.dataset.status); });
    document.querySelectorAll('.rule, .feature').forEach((scope) => { scope.hidden = filtering && !scope.querySelector('.scenario:not([hidden])'); });
    document.querySelectorAll('[data-id="count-toggle"]').forEach((line) => { line.setAttribute('aria-pressed', selected.has(line.dataset.status)); });
    document.querySelectorAll('[data-id="status-option"] input').forEach((box) => { box.checked = selected.has(box.value); });
    document.querySelector('[data-id="status-menu"]').toggleAttribute('data-filtered', filtering);
    document.querySelector('[data-id="no-match"]').hidden = !filtering || document.querySelector('.scenario:not([hidden])') !== null;
    document.querySelectorAll('a.link').forEach((link) => { link.setAttribute('href', \`\${link.getAttribute('href').split('?')[0]}\${query()}\`); });
    setLevel(filtering ? 'unfold-all' : 'fold-all');
};

// The address follows every change the reader makes, and keeps its anchor.
const change = (update) => {
    update();
    filter();

    const address = new URL(location.href);
    address.hash = \`\${anchor()}\${query()}\`;
    history.replaceState(history.state, '', address);
};

// A fragment that carries a filter names no element, so the browser goes nowhere: the script goes to the entry its anchor names, unless the filter hides it.
const goToAnchor = () => {
    const entry = location.hash.includes('?') && document.getElementById(anchor().slice(1));

    if (entry && !entry.closest('[hidden]')) {
        unfoldAround(entry);
        entry.scrollIntoView();
    }
};

window.addEventListener('hashchange', goToAnchor);

document.addEventListener('click', (event) => {
    const control = event.target.closest('button[data-level]');
    const line = event.target.closest('[data-id="count-toggle"]');
    const clear = event.target.closest('[data-id="status-clear"], [data-id="no-match-clear"]');
    const button = event.target.closest('button.info');
    const details = button && document.getElementById(button.getAttribute('aria-controls'));

    if (control) {
        setLevel(control.dataset.level, control.closest('.feature') ?? document);
    }
    else if (line) {
        const { status } = line.dataset;
        change(() => selected.has(status) ? selected.delete(status) : selected.add(status));
    }
    else if (clear) {
        change(() => selected.clear());
    }
    else if (details) {
        unfoldAround(details);
    }
});

document.addEventListener('change', (event) => {
    const box = event.target.closest('[data-id="status-option"] input');

    if (box) {
        change(() => box.checked ? selected.add(box.value) : selected.delete(box.value));
    }
});

// The filter is read as the page opens. What the page does not recognise is ignored, and the address is left as it was given.
const filterAtOpening = () => {
    const at = location.hash.indexOf('?');
    const named = at === -1 ? '' : new URLSearchParams(location.hash.slice(at + 1)).get('status') ?? '';

    named.split(',').filter((status) => SEVERITY.includes(status)).forEach((status) => selected.add(status));

    if (selected.size > 0) {
        filter();
        goToAnchor();
    }
};

filterAtOpening();
`;
