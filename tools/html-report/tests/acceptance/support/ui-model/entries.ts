import type { Locator } from '@playwright/test';
import { Button, DurationField, Element, Field, Fold, FoldingControl, InstantField, JsonField, Link, ListField, Marker, StatusField, check } from './elements.ts';

const within = (locator: Locator, testId: string): Locator => locator.getByTestId(testId);

const capitalised = (name: string): string => `${name[0].toUpperCase()}${name.slice(1)}`;

export class Log extends Element {
    get level(): Field {
        return new Field(within(this.locator, 'log-level'), `${this.name}'s level`);
    }

    get message(): Field {
        return new Field(within(this.locator, 'log-message'), `${this.name}'s message`);
    }

    get timestamp(): InstantField {
        return new InstantField(within(this.locator, 'log-timestamp'), `${this.name}'s timestamp`);
    }

    get detail(): JsonField {
        return new JsonField(within(this.locator, 'log-detail'), `${this.name}'s detail`);
    }
}

export class Logs extends Element {
    entry(message: string): Log {
        return new Log(within(this.locator, 'log').filter({ has: this.locator.page().getByTestId('log-message').getByText(message, { exact: true }) }), `the log entry "${message}" in ${this.name}`);
    }

    async shouldHoldEntry(message: string): Promise<void> {
        await this.entry(message).shouldBeShown();
    }

    async shouldNotHoldEntry(message: string): Promise<void> {
        await this.entry(message).shouldBeAbsent();
    }

    // Compares only the entries `messages` names, so Exempla's own entries between them do not count.
    async shouldHoldInOrder(messages: string[]): Promise<void> {
        await check.poll(async () => (await this.messages()).filter((message) => messages.includes(message)), { message: `${capitalised(this.name)} should hold ${JSON.stringify(messages)} in that order` }).toEqual(messages);
    }

    async messages(): Promise<string[]> {
        return (await within(this.locator, 'log-message').allInnerTexts()).map((message) => message.trim());
    }
}

export class ErrorShown extends Element {
    get errorName(): Field {
        return new Field(within(this.locator, 'error-name'), `${this.name}'s name`);
    }

    get message(): Field {
        return new Field(within(this.locator, 'error-message'), `${this.name}'s message`);
    }

    get stack(): Fold {
        return new Fold(within(this.locator, 'stack'), `${this.name}'s stack`);
    }

    get stackTrace(): Field {
        return new Field(within(this.locator, 'stack-trace'), `${this.name}'s stack trace`);
    }

    get properties(): JsonField {
        return new JsonField(within(this.locator, 'error-properties'), `${this.name}'s cause and further properties`);
    }
}

// A span's own parts sit in its `span-details`, apart from the spans it handed out, which nest beside them.
export class Span extends Element {
    private part(testId: string): Locator {
        return this.locator.locator(':scope > [data-id="span-details"]').getByTestId(testId);
    }

    get label(): Field {
        return new Field(this.part('span-label'), `${this.name}'s label`);
    }

    get spanId(): Field {
        return new Field(this.part('span-id'), `${this.name}'s id`);
    }

    get process(): Field {
        return new Field(this.part('span-process'), `${this.name}'s process`);
    }

    get thread(): Field {
        return new Field(this.part('span-thread'), `${this.name}'s thread`);
    }

    get start(): InstantField {
        return new InstantField(this.part('span-start'), `${this.name}'s start`);
    }

    get duration(): DurationField {
        return new DurationField(this.part('span-duration'), `${this.name}'s duration`);
    }

    get unfinished(): Marker {
        return new Marker(this.part('span-unfinished'), `${this.name} as unfinished`);
    }

    get error(): ErrorShown {
        return new ErrorShown(this.part('span-error'), `${this.name}'s error`);
    }

    get logs(): Logs {
        return new Logs(this.part('span-logs'), `${this.name}'s logs`);
    }

    get children(): Spans {
        return new Spans(this.locator.locator(':scope > [data-id="span-children"]'), `the spans ${this.name} handed out`);
    }
}

export class Spans extends Element {
    private get items(): Locator {
        return this.locator.locator(':scope > [data-id="span"]');
    }

    private get labels(): Locator {
        return this.items.locator(':scope > [data-id="span-details"]').getByTestId('span-label');
    }

    span(label: string): Span {
        return new Span(this.items.filter({ has: this.locator.page().locator(':scope > [data-id="span-details"]').getByTestId('span-label').getByText(label, { exact: true }) }), `the span "${label}"`);
    }

    async shouldList(labels: string[]): Promise<void> {
        await check(this.labels, `${capitalised(this.name)} should be ${JSON.stringify(labels)}`).toHaveText(labels);
    }
}

// A phase of an execution, read as how long it took: the Given phase to where the precondition was met, the behaviour phase from there.
export class Phase extends Element {
    get duration(): DurationField {
        return new DurationField(within(this.locator, 'phase-duration'), `${this.name}'s duration`);
    }

    get unfinished(): Marker {
        return new Marker(within(this.locator, 'phase-unfinished'), `${this.name} as unfinished`);
    }
}

export class Execution extends Element {
    // Shown only where a scenario has several executions, whose statuses can differ from the scenario's.
    get status(): StatusField {
        return new StatusField(within(this.locator, 'execution-status'), `${this.name}'s status`);
    }

    get executionId(): Field {
        return new Field(within(this.locator, 'execution-id'), `${this.name}'s id`);
    }

    get process(): Field {
        return new Field(within(this.locator, 'execution-process'), `${this.name}'s process`);
    }

    get thread(): Field {
        return new Field(within(this.locator, 'execution-thread'), `${this.name}'s thread`);
    }

    get start(): InstantField {
        return new InstantField(within(this.locator, 'execution-start'), `${this.name}'s start`);
    }

    get duration(): DurationField {
        return new DurationField(within(this.locator, 'execution-duration'), `${this.name}'s duration`);
    }

    get unfinished(): Marker {
        return new Marker(within(this.locator, 'execution-unfinished'), `${this.name} as unfinished`);
    }

    get givenPhase(): Phase {
        return new Phase(within(this.locator, 'given-phase'), `${this.name}'s Given phase`);
    }

    get behaviourPhase(): Phase {
        return new Phase(within(this.locator, 'behaviour-phase'), `${this.name}'s behaviour phase`);
    }

    get logs(): Logs {
        return new Logs(within(this.locator, 'execution-logs'), `${this.name}'s logs`);
    }

    get spans(): Spans {
        return new Spans(within(this.locator, 'execution-spans'), `${this.name}'s spans`);
    }

    span(label: string): Span {
        return this.spans.span(label);
    }
}

// What the run recorded for a scenario or an example: its executions, folded beneath it behind its information icon.
export class ExecutionDetails extends Fold {
    private get items(): Locator {
        return within(this.locator, 'execution');
    }

    execution(index: number): Execution {
        return new Execution(this.items.nth(index), `execution ${index + 1} in ${this.name}`);
    }

    get soleExecution(): Execution {
        return new Execution(this.items, `the execution in ${this.name}`);
    }

    async shouldHoldExecutions(count: number): Promise<void> {
        await check(this.items, `${capitalised(this.name)} should hold ${count} executions`).toHaveCount(count);
    }

    get executionIds(): ListField {
        return new ListField(within(this.items, 'execution-id'), `the execution ids in ${this.name}`);
    }

    get executionStatuses(): ListField {
        return new ListField(within(this.items, 'execution-status'), `the execution statuses in ${this.name}`);
    }
}

// What stopped a claim, shown beneath it without unfolding anything: an execution's error, or the reason it declared its precondition unmet.
export class Stopped extends ErrorShown {
    get execution(): Field {
        return new Field(within(this.locator, 'stopped-execution'), `the execution ${this.name} names`);
    }

    get reason(): Field {
        return new Field(within(this.locator, 'reason'), `the reason in ${this.name}`);
    }
}

export class DataTable extends Element {
    async shouldHaveRows(rows: string[][]): Promise<void> {
        await check.poll(async () => Promise.all((await this.locator.locator('tr').all()).map(async (row) => (await row.locator('td, th').allInnerTexts()).map((cell) => cell.trim()))), { message: `${capitalised(this.name)} should have the rows ${JSON.stringify(rows)}` }).toEqual(rows);
    }

    async shouldSetNoRowApartAsAHeader(): Promise<void> {
        await check(this.locator.locator('thead, th'), `${capitalised(this.name)} should set no row apart as a header`).toHaveCount(0);
    }
}

export class Step extends Element {
    get keyword(): Field {
        return new Field(within(this.locator, 'step-keyword'), `${this.name}'s keyword`);
    }

    get text(): Field {
        return new Field(within(this.locator, 'step-text'), `${this.name}'s text`);
    }

    get dataTable(): DataTable {
        return new DataTable(within(this.locator, 'data-table'), `${this.name}'s data table`);
    }

    get docString(): Field {
        return new Field(within(this.locator, 'doc-string'), `${this.name}'s doc string`);
    }

    get docStringMediaType(): Field {
        return new Field(within(this.locator, 'doc-string-media-type'), `${this.name}'s doc string media type`);
    }
}

type StepReading = { keyword: string; text: string };

export class Steps extends Element {
    private get items(): Locator {
        return within(this.locator, 'step');
    }

    step(index: number): Step {
        return new Step(this.items.nth(index), `step ${index + 1} of ${this.name}`);
    }

    async shouldRead(steps: StepReading[]): Promise<void> {
        await check(within(this.items, 'step-keyword'), `${capitalised(this.name)} should have the keywords ${JSON.stringify(steps.map(({ keyword }) => keyword))}`).toHaveText(steps.map(({ keyword }) => keyword));
        await check(within(this.items, 'step-text'), `${capitalised(this.name)} should have the texts ${JSON.stringify(steps.map(({ text }) => text))}`).toHaveText(steps.map(({ text }) => text));
    }

    async shouldAllBeShown(): Promise<void> {
        for (const step of await this.items.all()) {
            await check(step, `Every one of ${this.name} should show`).toBeVisible();
        }
    }
}

export class Background extends Element {
    get keyword(): Field {
        return new Field(within(this.locator, 'background-keyword'), `${this.name}'s keyword`);
    }

    get backgroundName(): Field {
        return new Field(within(this.locator, 'background-name'), `${this.name}'s name`);
    }

    get description(): Field {
        return new Field(within(this.locator, 'background-description'), `${this.name}'s description`);
    }

    get steps(): Steps {
        return new Steps(within(this.locator, 'background-steps'), `${this.name}'s steps`);
    }
}

export class Example extends Element {
    get cells(): ListField {
        return new ListField(this.locator.locator('[data-id="example-name"], [data-id="example-cell"]'), `${this.name}'s cells`);
    }

    get status(): StatusField {
        return new StatusField(within(this.locator, 'example-status'), `${this.name}'s status`);
    }

    get stopped(): Stopped {
        return new Stopped(within(this.locator, 'example-stopped'), `what stopped ${this.name}`);
    }

    get details(): ExecutionDetails {
        return new ExecutionDetails(within(this.locator, 'example-details'), `${this.name}'s details`);
    }
}

const exampleNamed = (locator: Locator, name: string, owner: string): Example =>
    new Example(within(locator, 'example').filter({ has: locator.page().getByTestId('example-name').getByText(name, { exact: true }) }), `the example "${name}" of ${owner}`);

export class ExamplesSection extends Element {
    get keyword(): Field {
        return new Field(within(this.locator, 'examples-keyword'), `${this.name}'s keyword`);
    }

    get sectionName(): Field {
        return new Field(within(this.locator, 'examples-name'), `${this.name}'s name`);
    }

    get tags(): ListField {
        return new ListField(within(this.locator, 'examples-tags').locator(':scope > *'), `${this.name}'s tags`);
    }

    get description(): Field {
        return new Field(within(this.locator, 'examples-description'), `${this.name}'s description`);
    }

    get header(): ListField {
        return new ListField(within(this.locator, 'examples-column'), `${this.name}'s header`);
    }

    get exampleNames(): ListField {
        return new ListField(within(this.locator, 'example-name'), `the examples of ${this.name}`);
    }

    example(name: string): Example {
        return exampleNamed(this.locator, name, this.name);
    }
}

export class Scenario extends Element {
    // A scenario's line folds its Gherkin and what the run recorded with it.
    get fold(): Fold {
        return new Fold(within(this.locator, 'scenario-fold'), this.name);
    }

    get keyword(): Field {
        return new Field(within(this.locator, 'scenario-keyword'), `${this.name}'s keyword`);
    }

    get status(): StatusField {
        return new StatusField(within(this.locator, 'scenario-status'), `${this.name}'s status`);
    }

    get tags(): ListField {
        return new ListField(within(this.locator, 'scenario-tags').locator(':scope > *'), `${this.name}'s tags`);
    }

    get link(): Link {
        return new Link(within(this.locator, 'scenario-link'), `the link beside ${this.name}'s name`);
    }

    get description(): Field {
        return new Field(within(this.locator, 'scenario-description'), `${this.name}'s description`);
    }

    get steps(): Steps {
        return new Steps(within(this.locator, 'scenario-steps'), `${this.name}'s steps`);
    }

    get stopped(): Stopped {
        return new Stopped(within(this.locator, 'scenario-stopped'), `what stopped ${this.name}`);
    }

    stoppedAt(index: number): Stopped {
        return new Stopped(within(this.locator, 'scenario-stopped').nth(index), `what stopped execution ${index + 1} of ${this.name}`);
    }

    get details(): ExecutionDetails {
        return new ExecutionDetails(within(this.locator, 'scenario-details'), `${this.name}'s details`);
    }

    get detailsIcon(): Button {
        return new Button(within(this.locator, 'scenario-details-icon'), `${this.name}'s information icon`);
    }

    get noDetails(): Marker {
        return new Marker(within(this.locator, 'scenario-no-details'), `${this.name} as having no details`);
    }

    section(index: number): ExamplesSection {
        return new ExamplesSection(within(this.locator, 'examples').nth(index), `Examples section ${index + 1} of ${this.name}`);
    }

    get sectionNames(): ListField {
        return new ListField(within(this.locator, 'examples-name'), `the Examples sections of ${this.name}`);
    }

    example(name: string): Example {
        return exampleNamed(this.locator, name, this.name);
    }

    async shouldHaveHeadingLevel(level: number): Promise<void> {
        await check(within(this.locator, 'scenario-header').getByRole('heading', { level }), `${capitalised(this.name)}'s name should be a level ${level} heading`).toHaveCount(1);
    }
}

type Part = 'background' | 'scenario' | 'rule';

// A feature's or a rule's own fold: what it holds is its Gherkin, its Background, scenarios and rules.
class HolderFold extends Fold {
    protected get content(): Locator {
        return this.locator.locator(':scope > :is([data-id="background"], [data-id="scenario"], [data-id="rule"])').first();
    }
}

// What a feature and a rule share. Each part's test id carries the kind, so a feature never reads its rules' parts.
class ScenarioHolder extends Element {
    private readonly kind: 'feature' | 'rule';

    constructor(locator: Locator, name: string, kind: 'feature' | 'rule') {
        super(locator, name);
        this.kind = kind;
    }

    protected own(part: string): Locator {
        return within(this.locator, `${this.kind}-${part}`);
    }

    get keyword(): Field {
        return new Field(this.own('keyword'), `${this.name}'s keyword`);
    }

    // Its line folds everything beneath it.
    get fold(): Fold {
        return new HolderFold(this.own('fold'), this.name);
    }

    get status(): StatusField {
        return new StatusField(this.own('status'), `${this.name}'s status`);
    }

    get link(): Link {
        return new Link(this.own('link'), `the link beside ${this.name}'s name`);
    }

    // What the run recorded for it beyond its Gherkin, folded beneath its line behind its information icon.
    get details(): Fold {
        return new Fold(this.own('details'), `${this.name}'s details`);
    }

    get detailsIcon(): Button {
        return new Button(this.own('details-icon'), `${this.name}'s information icon`);
    }

    get noDetails(): Marker {
        return new Marker(this.own('no-details'), `${this.name} as having no details`);
    }

    get tags(): ListField {
        return new ListField(this.own('tags').locator(':scope > *'), `${this.name}'s tags`);
    }

    get description(): Field {
        return new Field(this.own('description'), `${this.name}'s description`);
    }

    get start(): InstantField {
        return new InstantField(this.own('start'), `${this.name}'s start`);
    }

    get duration(): DurationField {
        return new DurationField(this.own('duration'), `${this.name}'s duration`);
    }

    get unfinished(): Marker {
        return new Marker(this.own('unfinished'), `${this.name} as unfinished`);
    }

    get spans(): Spans {
        return new Spans(this.own('spans'), `${this.name}'s spans`);
    }

    // A feature's own parts are its fold's children; its rules hold Backgrounds and scenarios of their own.
    private get parts(): Locator {
        return this.own('fold').locator(':scope > :is([data-id="background"], [data-id="scenario"], [data-id="rule"])');
    }

    get background(): Background {
        return new Background(this.own('fold').locator(':scope > [data-id="background"]'), `${this.name}'s Background`);
    }

    protected get scenarios(): Locator {
        return this.own('fold').locator(':scope > [data-id="scenario"]');
    }

    scenario(name: string): Scenario {
        return new Scenario(this.scenarios.filter({ has: this.locator.page().getByTestId('scenario-header').getByRole('heading', { name, exact: true, includeHidden: true }) }), `the scenario "${name}"`);
    }

    get scenarioNames(): ListField {
        return new ListField(this.scenarios.getByTestId('scenario-header').getByRole('heading'), `the scenarios of ${this.name}`);
    }

    // The scenarios it holds itself that the page shows, those a filter hides left out.
    async shouldReadOnlyScenarios(titles: string[]): Promise<void> {
        await this.fold.shouldBeUnfolded();
        await new ListField(this.scenarios.filter({ visible: true }).getByTestId('scenario-header').getByRole('heading'), `the scenarios ${this.name} shows`).shouldList(titles);
    }

    async shouldReadPartsInOrder(parts: Part[]): Promise<void> {
        await check.poll(() => this.parts.evaluateAll((elements) => elements.map((element) => element.getAttribute('data-id'))), { message: `${capitalised(this.name)} should read its parts in the order ${parts.join(', ')}` }).toEqual(parts);
    }

    // The titles are every scenario it holds itself, in order. Its rules' scenarios are theirs.
    async shouldShowScenarioTitlesOnly(titles: string[]): Promise<void> {
        await this.fold.shouldBeUnfolded();
        await this.scenarioNames.shouldList(titles);

        for (const title of titles) {
            const scenario = this.scenario(title);
            await scenario.shouldBeShown();
            await scenario.status.shouldBeShown();
            await scenario.steps.shouldBeHidden();
        }
    }

    async shouldShowScenarioSteps(titles: string[]): Promise<void> {
        await this.fold.shouldBeUnfolded();
        await this.scenarioNames.shouldList(titles);

        for (const title of titles) {
            const scenario = this.scenario(title);
            await scenario.fold.shouldBeUnfolded();
            await scenario.steps.shouldAllBeShown();
        }
    }

    async shouldShowNoGherkin(): Promise<void> {
        await check(this.parts.first(), `None of ${this.name}'s Gherkin should show`).toBeHidden();
    }

    async shouldHaveHeadingLevel(level: number): Promise<void> {
        await check(this.own('header').getByRole('heading', { level }), `${capitalised(this.name)}'s name should be a level ${level} heading`).toHaveCount(1);
    }
}

export class Rule extends ScenarioHolder {
    constructor(locator: Locator, name: string) {
        super(locator, name, 'rule');
    }

    async unfold(): Promise<void> {
        await this.fold.unfold();
    }
}

export class Feature extends ScenarioHolder {
    constructor(locator: Locator, name: string) {
        super(locator, name, 'feature');
    }

    // Unfolds the feature alone: its rules stay as the page opened them.
    async unfold(): Promise<void> {
        await this.fold.unfold();
    }

    // The feature's folding controls lie over its line from beside its fold, as its information icon does.
    get scenarioTitles(): FoldingControl {
        return new FoldingControl(this.own('scenario-titles'), `${this.name}'s Scenario titles control`);
    }

    get unfoldAll(): FoldingControl {
        return new FoldingControl(this.own('unfold-all'), `${this.name}'s Unfold all control`);
    }

    get mirroredPath(): Field {
        return new Field(within(this.locator, 'mirrored-path'), `${this.name}'s mirrored path`);
    }

    get testFile(): Field {
        return new Field(within(this.locator, 'test-file'), `${this.name}'s test file`);
    }

    get failure(): ErrorShown {
        return new ErrorShown(within(this.locator, 'failure'), `${this.name}'s binding failure`);
    }

    private get rules(): Locator {
        return within(this.locator, 'rule');
    }

    rule(name: string): Rule {
        return new Rule(this.rules.filter({ has: this.locator.page().getByTestId('rule-header').getByRole('heading', { name, exact: true, includeHidden: true }) }), `the rule "${name}"`);
    }

    get ruleNames(): ListField {
        return new ListField(this.rules.getByTestId('rule-header').getByRole('heading'), `the rules of ${this.name}`);
    }

    async shouldShowRulesFolded(names: string[]): Promise<void> {
        await this.ruleNames.shouldList(names);

        for (const name of names) {
            await this.rule(name).shouldBeShown();
            await this.rule(name).fold.shouldBeFolded();
        }
    }
}
