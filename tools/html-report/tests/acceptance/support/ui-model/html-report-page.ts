import type { Locator, Page } from '@playwright/test';
import { Button, CountLine, CountsField, Element, Field, Fold, FoldingControl, InstantField, JsonField, ListField, StatusField, check, hiddenWhateverIsUnfolded, readsInUtc } from './elements.ts';
import type { Count, StatusSelector } from './elements.ts';
import { Feature, Logs } from './entries.ts';

export type Coordinates = { feature: string; rule?: string; scenario?: string; example?: string };

// The documented anchor format: each level present, as `kind:name`, its name percent-encoded, joined by `/`.
export const anchorFor = (coordinates: Coordinates): string =>
    `#${(['feature', 'rule', 'scenario', 'example'] as const)
        .filter((kind) => coordinates[kind] !== undefined)
        .map((kind) => `${kind}:${encodeURIComponent(coordinates[kind]!)}`)
        .join('/')}`;

// The bar that stays at the top of the window.
export class Bar extends Element {
    async shouldHold(element: Element): Promise<void> {
        await check(this.locator.locator(element.locator), `The page's bar should hold ${element.name}`).toHaveCount(1);
    }
}

// The bar's Status menu: a button that opens and closes a list of statuses. Each action opens the list, and closes it once done.
export class StatusMenu extends Element {
    private get list(): Locator {
        return this.locator.page().getByTestId('status-options');
    }

    private get options(): Locator {
        return this.list.getByTestId('status-option');
    }

    async open(): Promise<void> {
        await this.shouldBeShown();

        if (await this.list.isHidden()) {
            await this.locator.click();
        }

        await check(this.list, `${this.title} should be open`).toBeVisible();
    }

    async close(): Promise<void> {
        if (await this.list.isVisible()) {
            await this.locator.click();
        }

        await check(this.list, `${this.title} should be closed`).toBeHidden();
    }

    option(status: string): StatusOption {
        return new StatusOption(this.options.filter({ has: this.locator.page().getByTestId('option-status').getByText(status, { exact: true }) }), `the "${status}" option in ${this.name}`, this);
    }

    async clear(): Promise<void> {
        await this.open();
        await this.list.getByTestId('status-clear').click();
        await this.close();
    }

    async shouldOfferClear(): Promise<void> {
        await this.open();
        await check(this.list.getByTestId('status-clear'), `${this.title} should offer Clear`).toBeVisible();
        await this.close();
    }

    async shouldList(counts: Count[]): Promise<void> {
        await this.open();
        await check.poll(async () => Promise.all((await this.options.all()).map(async (option) => ({ status: (await option.getByTestId('option-status').innerText()).trim().toLowerCase(), count: Number(await option.getByTestId('option-count').innerText()) }))), { message: `${this.title} should list ${counts.map(({ count, status }) => `${count} ${status}`).join(', ')}` }).toEqual(counts);
        await this.close();
    }

    async shouldShowNoStatusSelected(): Promise<void> {
        await this.open();
        await check(this.options.getByRole('checkbox'), `${this.title} should list statuses`).not.toHaveCount(0);
        await check(this.options.getByRole('checkbox', { checked: true }), `No status should show as selected in ${this.name}`).toHaveCount(0);
        await this.close();
    }

    // The highlight is styled from the button's `data-filtered` attribute.
    async shouldBeHighlighted(): Promise<void> {
        await check(this.locator, `${this.title} should be highlighted`).toHaveAttribute('data-filtered');
    }

    async shouldNotBeHighlighted(): Promise<void> {
        await this.shouldBeShown();
        await check(this.locator, `${this.title} should not be highlighted`).not.toHaveAttribute('data-filtered');
    }
}

export class StatusOption extends Element implements StatusSelector {
    private readonly menu: StatusMenu;

    constructor(locator: Locator, name: string, menu: StatusMenu) {
        super(locator, name);
        this.menu = menu;
    }

    private get checkbox(): Locator {
        return this.locator.getByRole('checkbox');
    }

    async select(): Promise<void> {
        await this.menu.open();
        await check(this.checkbox, `${this.title} should not already be selected`).not.toBeChecked();
        await this.checkbox.click();
        await this.menu.close();
    }

    async deselect(): Promise<void> {
        await this.menu.open();
        await check(this.checkbox, `${this.title} should be selected`).toBeChecked();
        await this.checkbox.click();
        await this.menu.close();
    }

    async shouldBeSelected(): Promise<void> {
        await this.menu.open();
        await check(this.checkbox, `${this.title} should show as selected`).toBeChecked();
        await this.menu.close();
    }

    async shouldNotBeSelected(): Promise<void> {
        await this.menu.open();
        await check(this.checkbox, `${this.title} should not show as selected`).not.toBeChecked();
        await this.menu.close();
    }
}

// What the page says when no scenario matches a selected status, with its offer to clear the selection.
export class NoMatch extends Element {
    get message(): Field {
        return new Field(this.locator.getByTestId('no-match-message'), 'the page\'s message that no scenario matches');
    }

    get clear(): Button {
        return new Button(this.locator.getByTestId('no-match-clear'), 'the page\'s offer to clear the selection');
    }
}

// The page's address: an entry's anchor, then the filter as a query string. The first `?` starts the filter.
export class Address {
    private readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    private read(): { anchor: string; statuses: string[] } {
        const { hash } = new URL(this.page.url());
        const at = hash.indexOf('?');

        if (at === -1) {
            return { anchor: hash, statuses: [] };
        }

        const named = new URLSearchParams(hash.slice(at + 1)).get('status') ?? '';

        return { anchor: hash.slice(0, at), statuses: named.split(',').filter((name) => name !== '') };
    }

    async shouldCarryAnchor(anchor: string): Promise<void> {
        await check.poll(() => this.read().anchor, { message: `The page's address should carry the anchor ${anchor}` }).toBe(anchor);
    }

    async shouldNameStatuses(statuses: string[]): Promise<void> {
        await check.poll(() => this.read().statuses, { message: `The page's address should name the statuses ${JSON.stringify(statuses)}, in that order` }).toEqual(statuses);
    }

    async shouldNameNoStatus(): Promise<void> {
        await this.shouldNameStatuses([]);
    }
}

export class LogGroup extends Element {
    // The process and thread that wrote the group's entries.
    get writer(): Field {
        return new Field(this.locator.getByTestId('log-writer'), `${this.name}'s writer`);
    }

    get process(): Field {
        return new Field(this.locator.getByTestId('log-process'), `${this.name}'s process`);
    }

    get thread(): Field {
        return new Field(this.locator.getByTestId('log-thread'), `${this.name}'s thread`);
    }

    get logs(): Logs {
        return new Logs(this.locator, `${this.name}'s logs`);
    }
}

// The run's logs: folded beneath the run's details, behind a line that counts them.
export class RunLogs extends Fold {
    private get groups(): Locator {
        return this.locator.getByTestId('log-group');
    }

    groupHolding(message: string): LogGroup {
        return new LogGroup(this.groups.filter({ has: this.locator.page().getByTestId('log-message').getByText(message, { exact: true }) }), `the run's log group holding "${message}"`);
    }

    async shouldGroupByWriter(): Promise<void> {
        await check.poll(async () => {
            const writers = await this.groups.getByTestId('log-writer').allInnerTexts();

            return writers.length === new Set(writers).size;
        }, { message: 'The run\'s logs should show one group per process and thread' }).toBe(true);
    }

    async shouldListGroupHoldingBefore(earlier: string, later: string): Promise<void> {
        const indexHolding = async (message: string): Promise<number> => {
            const messagesByGroup = await Promise.all((await this.groups.all()).map((group) => group.getByTestId('log-message').allInnerTexts()));

            return messagesByGroup.findIndex((messages) => messages.map((text) => text.trim()).includes(message));
        };

        await check.poll(async () => await indexHolding(earlier) < await indexHolding(later), { message: `The run's log group holding "${earlier}" should come before the one holding "${later}"` }).toBe(true);
    }
}

export class Run extends Element {
    // The run's bar stays in view with its start, status and counts; its other fields read beneath it, in the run's details.
    private part(testId: string): Locator {
        return this.locator.page().locator('[data-id="run"], [data-id="run-details"]').getByTestId(testId);
    }

    get status(): StatusField {
        return new StatusField(this.part('run-status'), 'the run\'s status');
    }

    // The status named on a row of the run's counts.
    countedStatus(name: string): StatusField {
        return new StatusField(this.part('count-status').getByText(name, { exact: true }), `the "${name}" status in the run's counts`);
    }

    // The line in the run's counts that switches a status on or off in the filter.
    countLine(name: string): CountLine {
        const row = this.part('count').filter({ has: this.locator.page().getByTestId('count-status').getByText(name, { exact: true }) });

        return new CountLine(row.getByTestId('count-toggle'), `the "${name}" line in the run's counts`);
    }

    async shouldShowNoStatusSelected(): Promise<void> {
        const lines = this.part('count-toggle');

        await check(lines, 'The run\'s counts should have lines to select').not.toHaveCount(0);
        await check(lines.and(this.locator.page().locator('[aria-pressed="true"]')), 'No status should show as selected in the run\'s counts').toHaveCount(0);
    }

    get logCount(): Field {
        return new Field(this.part('run-log-count'), 'the count of the run\'s logs');
    }

    get counts(): CountsField {
        return new CountsField(this.part('run-counts'), 'the run\'s counts');
    }

    get runId(): Field {
        return new Field(this.part('run-id'), 'the run\'s id');
    }

    get start(): InstantField {
        return new InstantField(this.part('run-start'), 'the run\'s start');
    }

    get tagExpression(): Field {
        return new Field(this.part('tag-expression'), 'the run\'s tag expression');
    }

    get requirements(): Field {
        return new Field(this.part('requirements'), 'the run\'s requirements declaration');
    }

    get tests(): Field {
        return new Field(this.part('tests'), 'the run\'s test declaration');
    }

    get metadata(): JsonField {
        return new JsonField(this.part('metadata'), 'the run\'s metadata');
    }

    async shouldHeadThePage(): Promise<void> {
        await check(this.locator.getByRole('heading', { level: 1 }), 'The run should head the page').toHaveCount(1);
    }
}

export class HtmlReportPage {
    readonly page: Page;
    readonly requests: string[];

    constructor(page: Page, requests: string[]) {
        this.page = page;
        this.requests = requests;
    }

    get run(): Run {
        return new Run(this.page.getByTestId('run'), 'the run');
    }

    get runLogs(): RunLogs {
        return new RunLogs(this.page.getByTestId('run-logs'), 'the run\'s logs');
    }

    get bar(): Bar {
        return new Bar(this.page.getByTestId('run'), 'the page\'s bar');
    }

    get address(): Address {
        return new Address(this.page);
    }

    get foldAll(): FoldingControl {
        return new FoldingControl(this.page.getByTestId('fold-all'), 'the page\'s Fold all control');
    }

    get scenarioTitles(): FoldingControl {
        return new FoldingControl(this.page.getByTestId('scenario-titles'), 'the page\'s Scenario titles control');
    }

    get unfoldAll(): FoldingControl {
        return new FoldingControl(this.page.getByTestId('unfold-all'), 'the page\'s Unfold all control');
    }

    get statusMenu(): StatusMenu {
        return new StatusMenu(this.page.getByTestId('status-menu'), 'the Status menu');
    }

    get noMatch(): NoMatch {
        return new NoMatch(this.page.getByTestId('no-match'), 'the page\'s report that no scenario matches');
    }

    private get features(): Locator {
        return this.page.getByTestId('feature');
    }

    feature(name: string): Feature {
        return new Feature(this.features.filter({ has: this.page.getByTestId('feature-header').getByRole('heading', { name, exact: true, includeHidden: true }) }), `the feature "${name}"`);
    }

    entryAt({ feature, rule, scenario, example }: Coordinates): Element {
        const onPage = this.feature(feature);
        const holder = rule ? onPage.rule(rule) : onPage;

        if (example) {
            return holder.scenario(scenario!).example(example);
        }

        return scenario ? holder.scenario(scenario) : holder;
    }

    // As the page opened: every feature and rule folded, every scenario unfolded beneath them, and none of them hidden.
    async shouldBeAsOpened(): Promise<void> {
        const entries = this.page.locator('[data-id="feature"], [data-id="rule"], [data-id="scenario"]');

        await check(this.features, 'The page should show features').not.toHaveCount(0);
        await check(this.page.locator('[data-id="feature-fold"][open], [data-id="rule-fold"][open]'), 'Every feature and rule should be folded, as the page opened').toHaveCount(0);
        await check(this.page.locator('[data-id="scenario-fold"]:not([open])'), 'Every scenario should be unfolded beneath its feature or rule, as the page opened').toHaveCount(0);
        await check.poll(async () => (await Promise.all((await entries.all()).map((entry) => entry.evaluate(hiddenWhateverIsUnfolded)))).filter(Boolean).length, { message: 'No feature, rule or scenario should be hidden, as the page opened' }).toBe(0);
    }

    get featureNames(): ListField {
        return new ListField(this.features.getByTestId('feature-header').getByRole('heading'), 'the features');
    }

    async shouldHaveFeatureHeadingLevel(name: string, level: number): Promise<void> {
        await check(this.page.getByTestId('feature-header').getByRole('heading', { level, name, exact: true }), `The feature "${name}"'s name should be a level ${level} heading`).toHaveCount(1);
    }

    async unfoldEveryFeatureAndRule(): Promise<void> {
        for (const name of await this.features.getByTestId('feature-header').getByRole('heading').allInnerTexts()) {
            const feature = this.feature(name.trim());
            await feature.unfold();

            for (const rule of await feature.ruleNames.locator.allInnerTexts()) {
                await feature.rule(rule.trim()).unfold();
            }
        }
    }

    // The root element's `clientHeight` is the window's height.
    async shouldBeLongerThanTheWindow(): Promise<void> {
        await check.poll(() => this.page.locator('html').evaluate((html) => html.scrollHeight > html.clientHeight), { message: 'The page should be longer than the window' }).toBe(true);
    }

    async scrollToEnd(): Promise<void> {
        const html = this.page.locator('html');
        await html.evaluate((root) => {
            root.scrollTop = root.scrollHeight;
        });
        await check.poll(() => html.evaluate((root) => root.scrollTop > 0 && root.scrollTop + root.clientHeight >= root.scrollHeight - 1), { message: 'The page should be scrolled to its end' }).toBe(true);
    }

    async shouldBeAtItsTop(): Promise<void> {
        await check.poll(() => this.page.locator('html').evaluate((root) => root.scrollTop), { message: 'The page should be at its top' }).toBe(0);
    }

    async shouldBeTitled(title: string): Promise<void> {
        await check(this.page, `The page should be titled "${title}"`).toHaveTitle(title);
    }

    async shouldBeAt(fragment: string): Promise<void> {
        await check.poll(() => new URL(this.page.url()).hash, { message: `The page's address should end ${fragment}` }).toBe(fragment);
    }

    async shouldNotHaveMoved(): Promise<void> {
        await check.poll(() => new URL(this.page.url()).hash, { message: 'The page\'s address should not have changed' }).toBe('');
    }

    // Folds appear only once their parent opens, so this repeats until none is left folded.
    async unfoldEverything(): Promise<void> {
        const folded = this.page.locator('details:not([open]) > summary').filter({ visible: true });

        for (let opened = 0; await folded.count(); opened++) {
            if (opened > 1000) {
                throw new Error('The page kept revealing folds');
            }

            await new Fold(folded.first().locator('..'), 'the first fold still folded').unfold();
        }
    }

    async shouldShowOnce(text: string): Promise<void> {
        await check.poll(async () => (await this.page.locator('body').innerText()).split(text).length - 1, { message: `"${text}" should show once on the page` }).toBe(1);
    }

    async shouldReadAsWritten(text: string): Promise<void> {
        await check(this.page.locator('body'), `The page should read ${JSON.stringify(text)} as written`).toContainText(text);
    }

    async shouldRenderNoMarkupHolding(text: string): Promise<void> {
        await check(this.page.locator('b', { hasText: text }), `Markup holding "${text}" should not render`).toHaveCount(0);
    }

    async shouldRunNoInjectedScript(): Promise<void> {
        await check.poll(() => this.page.evaluate(() => (globalThis as { injected?: unknown }).injected), { message: 'No script the report\'s text carries should run' }).toBe(undefined);
    }

    async shouldBeACompleteDocument(): Promise<void> {
        await check.poll(() => this.page.locator('html').evaluate((html) => html.ownerDocument.doctype?.name), { message: 'The page should be a complete HTML document' }).toBe('html');
    }

    async shouldRequestNothingBeyondItsFile(): Promise<void> {
        check(this.requests.filter((url) => url !== this.page.url()), 'The page should make no request beyond its own file').toEqual([]);
    }

    async shouldReadAs(other: HtmlReportPage): Promise<void> {
        // Playwright's `toMatchAriaSnapshot` runs only inside its own test runner (1.63.0), so the snapshots compare as text.
        check(await this.page.locator('body').ariaSnapshot(), 'The page should read as the other does').toBe(await other.page.locator('body').ariaSnapshot());
    }

    // Compares what each `<time>` reads with the instant its `datetime` states.
    async shouldReadEveryInstantInUtc(): Promise<void> {
        const times = await this.page.locator('time').all();
        const misread = await Promise.all(times.map(async (time) => readsInUtc(await time.innerText(), await time.getAttribute('datetime')) ? undefined : await time.innerText()));

        check(times.length, 'The page should show instants').toBeGreaterThan(1);
        check(misread.filter((text) => text !== undefined), 'Every instant on the page should read in UTC').toEqual([]);
    }
}
