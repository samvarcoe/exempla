const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' };

export const NONE = 'none';

// Quotes are escaped too: anchors carry report text into `id` and `href` attributes.
export const escape = (text: string): string => text.replace(/[&<>"']/g, (character) => ENTITIES[character]);

const utc = (milliseconds: number): string => new Date(milliseconds).toISOString().replace('T', ' ').replace('Z', ' UTC');

// The run's start: the one instant the page reads with its date.
export const instant = (dataId: string, milliseconds: number): string =>
    `<time data-id="${dataId}" datetime="${new Date(milliseconds).toISOString()}">${utc(milliseconds)}</time>`;

// Every other instant reads as its time of day, in UTC. Its date is the run's, and its `datetime` and tooltip carry the whole instant.
export const clock = (dataId: string, milliseconds: number): string =>
    `<time data-id="${dataId}" datetime="${new Date(milliseconds).toISOString()}" title="${utc(milliseconds)}">${new Date(milliseconds).toISOString().slice(11, 23)}</time>`;

const lasting = (milliseconds: number): string => {
    if (milliseconds < 1_000) {
        return `${milliseconds} ms`;
    }

    return milliseconds < 60_000
        ? `${(milliseconds / 1_000).toFixed(2)} s`
        : `${Math.floor(milliseconds / 60_000)} min ${((milliseconds % 60_000) / 1_000).toFixed(1)} s`;
};

// A duration reads in the unit that suits its size, and carries its milliseconds as its value.
export const duration = (dataId: string, start: number, end: number): string =>
    `<data class="duration" data-id="${dataId}" value="${end - start}" title="${end - start} ms">${lasting(end - start)}</data>`;

export const unfinished = (dataId: string): string => `<span class="unfinished" data-id="${dataId}">unfinished</span>`;

// The parser drops a newline straight after `<pre>`, so one is written there for it to drop.
export const preformatted = (dataId: string, text: string, kind = ''): string => `<pre${kind !== '' ? ` class="${kind}"` : ''} data-id="${dataId}">\n${escape(text)}</pre>`;

export const json = (dataId: string, value: unknown): string => preformatted(dataId, JSON.stringify(value, null, 2));

export const text = (dataId: string, value: string): string => `<span data-id="${dataId}">${escape(value)}</span>`;

export type Fact = [label: string, value: string];

// One row of facts, each a title beside its value, with a rule between them.
export const facts = (items: Fact[]): string => `<dl class="facts">${items.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;

type Interval = { start: number; end: number | null };

// A scope's opening instant, then how long it lasted, or that the record stops inside it.
export const timing = (kind: string, { start, end }: Interval): Fact[] => [
    ['Started', clock(`${kind}-start`, start)],
    end !== null ? ['Duration', duration(`${kind}-duration`, start, end)] : ['Ended', unfinished(`${kind}-unfinished`)],
];

export const fold = (dataId: string, label: string, content: string): string =>
    `<details class="fold" data-id="${dataId}"><summary>${label}</summary>${content}</details>`;
