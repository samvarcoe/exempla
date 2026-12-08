import { expect } from '@playwright/test';
import type { Locator } from '@playwright/test';

// The page is static, so anything it will show is there on load: a short wait is a long one.
export const check = expect.configure({ timeout: 2_000 });

const TIME_OF_DAY = /^\d{2}:\d{2}:\d{2}\.\d{3}$/;
const DURATION = /^(?:(\d+) ms|(\d+\.\d{2}) s|(\d+) min (\d+\.\d) s)$/;

// The page's formats, read in one place. The run's start reads whole, as `2026-04-13 10:00:00.000 UTC`, and every other instant as its
// time of day in UTC, as `10:00:00.051`. A duration reads in the unit that suits its size, as `51 ms`, `5.01 s` or `1 min 0.3 s`.
const whole = (instant: number): string => new Date(instant).toISOString().replace('T', ' ').replace('Z', ' UTC');

const timeOfDay = (instant: number): string => new Date(instant).toISOString().slice(11, 23);

// Whether what an instant shows is the instant its `datetime` states, read in UTC.
export const readsInUtc = (text: string, datetime: string | null): boolean => {
    const instant = Date.parse(datetime ?? '');

    return text.trim() === (TIME_OF_DAY.test(text.trim()) ? timeOfDay(instant) : whole(instant));
};

// A duration of a second or more shows rounded, so it is read as the range of milliseconds it stands for.
const readDuration = (text: string): { from: number; to: number } | undefined => {
    const match = DURATION.exec(text.trim());

    if (!match) {
        return undefined;
    }

    const [, milliseconds, seconds, minutes, remainder] = match;

    if (milliseconds !== undefined) {
        return { from: Number(milliseconds), to: Number(milliseconds) };
    }

    return seconds !== undefined
        ? { from: Number(seconds) * 1_000 - 5, to: Number(seconds) * 1_000 + 5 }
        : { from: Number(minutes) * 60_000 + Number(remainder) * 1_000 - 50, to: Number(minutes) * 60_000 + Number(remainder) * 1_000 + 50 };
};

export type Count = { status: string; count: number };

// On WebKit, Playwright reads visibility from the nearest `<details>` alone, so the content of an open fold inside a folded one counts as
// shown though the browser paints none of it. Verified against Playwright 1.63.0 and WebKit 26.6.
const hidden = async (locator: Locator): Promise<boolean> => await locator.isHidden() || locator.evaluate((element) => {
    for (let fold = element.parentElement?.closest('details'); fold; fold = fold.parentElement?.closest('details')) {
        if (!fold.open && !fold.querySelector(':scope > summary')?.contains(element)) {
            return true;
        }
    }

    return false;
});

// Runs in the page. A fold hides what it holds without setting `display: none` on it or any ancestor, so an entry the page hides reads
// apart from one beneath a fold.
// The suite compiles without the DOM's types, so the function names the little of an element it reads.
type InPage = { parentElement: InPage | null; ownerDocument: { defaultView: { getComputedStyle: (node: InPage) => { display: string } } | null } };

export const hiddenWhateverIsUnfolded = (element: InPage): boolean => {
    for (let node: InPage | null = element; node; node = node.parentElement) {
        if (node.ownerDocument.defaultView!.getComputedStyle(node).display === 'none') {
            return true;
        }
    }

    return false;
};

const capitalised = (name: string): string => `${name[0].toUpperCase()}${name.slice(1)}`;

// One part of the page, named as a failure message should name it.
export class Element {
    readonly locator: Locator;
    readonly name: string;

    constructor(locator: Locator, name: string) {
        this.locator = locator;
        this.name = name;
    }

    protected get title(): string {
        return capitalised(this.name);
    }

    async shouldBeShown(): Promise<void> {
        await check(this.locator, `${this.title} should show`).toBeVisible();
    }

    async shouldBeHidden(): Promise<void> {
        await check.poll(() => hidden(this.locator), { message: `${this.title} should be hidden` }).toBe(true);
    }

    async shouldBeAbsent(): Promise<void> {
        await check(this.locator, `${this.title} should not be on the page`).toHaveCount(0);
    }

    async shouldShowNowhere(): Promise<void> {
        await check(this.locator, `${this.title} should be on the page`).toHaveCount(1);
        await check.poll(() => this.locator.evaluate(hiddenWhateverIsUnfolded), { message: `${this.title} should be hidden, whatever the reader unfolds` }).toBe(true);
    }

    async shouldBeInView(): Promise<void> {
        await check(this.locator, `${this.title} should be in view`).toBeInViewport();
    }

    // The page is at an element once it has scrolled the element's top to rest just beneath the bar.
    async shouldBeScrolledTo(): Promise<void> {
        const bar = this.locator.page().getByTestId('run');

        const restsBeneathTheBar = async (): Promise<boolean> => {
            const [element, beneath] = [await this.locator.boundingBox(), await bar.boundingBox()];
            const gap = element!.y - (beneath!.y + beneath!.height);

            return gap >= -1 && gap <= 16;
        };

        await check.poll(restsBeneathTheBar, { message: `The page should be scrolled to ${this.name}` }).toBe(true);
    }

    async shouldBeTheLinkTarget(): Promise<void> {
        await check.poll(() => this.locator.evaluate((element) => element.matches(':target')), { message: `${this.title} should be the element the link opens at` }).toBe(true);
    }
}

export class Field extends Element {
    async shouldRead(text: string): Promise<void> {
        await check(this.locator, `${this.title} should read "${text}"`).toHaveText(text);
    }

    // Line breaks and indentation count, as `shouldRead` would forgive them.
    async shouldReadExactly(text: string): Promise<void> {
        await check.poll(() => this.locator.innerText(), { message: `${this.title} should read exactly ${JSON.stringify(text)}` }).toBe(text);
    }

    async shouldShowNone(): Promise<void> {
        await this.shouldRead('none');
    }

    async read(): Promise<string> {
        return (await this.locator.innerText()).trim();
    }
}

export class InstantField extends Element {
    async shouldReadInstant(instant: number): Promise<void> {
        await check.poll(async () => ({ states: Date.parse(await this.locator.getAttribute('datetime') ?? ''), reads: readsInUtc(await this.locator.innerText(), await this.locator.getAttribute('datetime')) }), { message: `${this.title} should read ${new Date(instant).toISOString()}, in UTC` }).toEqual({ states: instant, reads: true });
    }
}

export class DurationField extends Element {
    async shouldReadDuration(milliseconds: number): Promise<void> {
        await check.poll(async () => {
            const shown = readDuration(await this.locator.innerText());

            return { value: Number(await this.locator.getAttribute('value')), reads: shown !== undefined && shown.from <= milliseconds && milliseconds <= shown.to };
        }, { message: `${this.title} should read ${milliseconds} ms` }).toEqual({ value: milliseconds, reads: true });
    }
}

// A status, read by the name it shows.
export class StatusField extends Field {
    async shouldExplain(meaning: string): Promise<void> {
        await this.locator.hover();
        await check(this.locator, `${this.title} should explain itself as "${meaning}"`).toHaveAttribute('title', meaning);
    }
}

export class JsonField extends Field {
    async shouldHoldJson(value: unknown): Promise<void> {
        await check.poll(async () => JSON.parse(await this.locator.innerText()), { message: `${this.title} should hold ${JSON.stringify(value)} as JSON` }).toEqual(value);
    }
}

// The run's counts: a row for each status a scenario carries, with how many carry it.
export class CountsField extends Element {
    async shouldCount(counts: Count[]): Promise<void> {
        const rows = this.locator.getByTestId('count');

        await check.poll(async () => Promise.all((await rows.all()).map(async (row) => ({ status: (await row.getByTestId('count-status').innerText()).trim().toLowerCase(), count: Number(await row.getByTestId('count-number').innerText()) }))), { message: `${this.title} should be ${counts.map(({ count, status }) => `${count} ${status}`).join(', ')}` }).toEqual(counts);
    }
}

// A field listing items in order, such as tags or a row's cells.
export class ListField extends Element {
    async shouldList(items: string[]): Promise<void> {
        await check(this.locator, `${this.title} should list ${JSON.stringify(items)}`).toHaveText(items);
    }
}

export class Marker extends Element {
    async shouldBeMarked(): Promise<void> {
        await check(this.locator, `${this.title} should be marked`).toHaveCount(1);
    }

    async shouldNotBeMarked(): Promise<void> {
        await this.shouldBeAbsent();
    }
}

// A `<details>` disclosure, as the page folds its parts.
export class Fold extends Element {
    protected get summary(): Locator {
        return this.locator.locator(':scope > summary');
    }

    protected get content(): Locator {
        return this.locator.locator(':scope > :not(summary)').first();
    }

    async shouldBeFolded(): Promise<void> {
        await check(this.locator, `${this.title} should be folded`).not.toHaveAttribute('open');
    }

    async shouldBeUnfolded(): Promise<void> {
        await check(this.locator, `${this.title} should be unfolded`).toHaveAttribute('open');
    }

    async shouldShowItsContent(): Promise<void> {
        await check(this.content, `The content of ${this.name} should show`).toBeVisible();
    }

    async shouldHideItsContent(): Promise<void> {
        await check.poll(() => hidden(this.content), { message: `The content of ${this.name} should be hidden` }).toBe(true);
    }

    // An entry's line holds links beside its name, and a long name can bring one under the line's centre, so a reader selects the name.
    private async line(): Promise<Locator> {
        const heading = this.summary.getByRole('heading');

        return await heading.count() > 0 ? heading : this.summary;
    }

    async unfold(): Promise<void> {
        if (await this.locator.getAttribute('open') === null) {
            await (await this.line()).click();
        }
    }

    async fold(): Promise<void> {
        if (await this.locator.getAttribute('open') !== null) {
            await (await this.line()).click();
        }
    }

    // Leaves an open fold as it is: Enter on its summary would fold it.
    async unfoldWithKeyboard(): Promise<void> {
        const page = this.locator.page();

        if (await this.locator.getAttribute('open') !== null) {
            return;
        }

        for (let presses = 0; presses < 500; presses++) {
            if (await this.summary.evaluate((summary) => summary === summary.ownerDocument.activeElement)) {
                await page.keyboard.press('Enter');

                return;
            }

            await page.keyboard.press('Tab');
        }

        throw new Error(`The keyboard never reached ${this.name}`);
    }
}

// An entry the page heads with its name, as navigation by heading reaches it.
export class Headed extends Element {
    protected get heading(): Locator {
        return this.locator.getByRole('heading').first();
    }

    async shouldHaveHeadingLevel(level: number): Promise<void> {
        await check(this.locator.getByRole('heading', { level }).first(), `${this.title}'s name should be a level ${level} heading`).toHaveText(await this.heading.innerText());
    }
}

// A link on the page, such as the one beside an entry's name.
export class Link extends Element {
    async follow(): Promise<void> {
        await this.locator.click();
    }

    async shouldPointTo(fragment: string): Promise<void> {
        await check(this.locator, `${this.title} should point to ${fragment}`).toHaveAttribute('href', fragment);
    }
}

// A button on the page, such as the information icon of a folded entry.
export class Button extends Element {
    // An absent button fails here by name, where a click would wait out the test's timeout.
    async select(): Promise<void> {
        await this.shouldBeShown();
        await this.locator.click();
    }
}

// Where the reader switches a status on or off in the filter: a line in the run's counts, or an option in the Status menu.
export interface StatusSelector {
    select(): Promise<void>;
    deselect(): Promise<void>;
    shouldBeSelected(): Promise<void>;
    shouldNotBeSelected(): Promise<void>;
}

// A line in the run's counts: a toggle button that says whether its status is selected.
export class CountLine extends Element implements StatusSelector {
    async select(): Promise<void> {
        await this.shouldNotBeSelected();
        await this.locator.click();
    }

    async deselect(): Promise<void> {
        await this.shouldBeSelected();
        await this.locator.click();
    }

    async shouldBeSelected(): Promise<void> {
        await check(this.locator, `${this.title} should show as selected`).toHaveAttribute('aria-pressed', 'true');
    }

    async shouldNotBeSelected(): Promise<void> {
        await check(this.locator, `${this.title} should not show as selected`).toHaveAttribute('aria-pressed', 'false');
    }
}

// A folding control: an icon button that says its name on hover.
export class FoldingControl extends Button {
    async shouldBeNamed(name: string): Promise<void> {
        await this.shouldBeShown();
        await this.locator.hover();
        await check(this.locator, `${this.title} should show "${name}" on hover`).toHaveAttribute('title', name);
    }
}
