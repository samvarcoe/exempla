import type { AcceptanceReport, Status } from '../../../core/src/index.ts';
import { SEVERITY, scenariosOf, status } from './status.ts';

export type Carried = { value: Status; count: number };

// How many of the run's scenarios carry each status, for each status at least one carries, most severe first.
export const carried = (report: AcceptanceReport): Carried[] => {
    const scenarios = report.features.flatMap(scenariosOf);

    return SEVERITY
        .map((value) => ({ value, count: scenarios.filter((scenario) => scenario.status === value).length }))
        .filter(({ count }) => count > 0);
};

const option = ({ value, count }: Carried): string =>
    `<li><label class="option is-${value}" data-id="status-option"><input type="checkbox" value="${value}">${status('option-status', value)}<span class="number" data-id="option-count">${count}</span></label></li>`;

// The bar's Status menu, a native popover anchored beneath its button: the run's counts again, each a checkbox, and Clear.
export const statusMenu = (counts: Carried[]): string => `<div class="filter">
<button type="button" class="menu" data-id="status-menu" popovertarget="status-options">Status</button>
<div class="options" id="status-options" data-id="status-options" popover>
<ul>${counts.map(option).join('')}</ul>
<button type="button" class="clear" data-id="status-clear">Clear</button>
</div>
</div>`;

// What the page says in place of its features while no scenario carries a selected status.
export const noMatch = (): string => `<p class="no-match" data-id="no-match" hidden><span data-id="no-match-message">No scenario matches a selected status</span><button type="button" class="clear" data-id="no-match-clear">Clear</button></p>`;
