import * as fs from 'node:fs';
import { counted } from './lines.ts';

export interface TestList {
    tests: Set<string>;
    killers: Set<string>;
}

const SEPARATOR = ' | ';
const KILLER = 'killer';
const NOT_A_KILLER = '-';

export const readTestList = (file: string): { text: string; list: TestList } | undefined => {
    if (!fs.existsSync(file)) {
        return undefined;
    }

    const text = fs.readFileSync(file, 'utf8');
    const list: TestList = { tests: new Set(), killers: new Set() };

    for (const line of text.split(/\r?\n/).filter((line) => line !== '')) {
        const at = line.lastIndexOf(SEPARATOR);
        const title = at === -1 ? line : line.slice(0, at);

        list.tests.add(title);

        if (at !== -1 && line.slice(at + SEPARATOR.length) === KILLER) {
            list.killers.add(title);
        }
    }

    return { text, list };
};

const byTitle = (one: string, other: string): number => (one < other ? -1 : one > other ? 1 : 0);

export const testListText = ({ tests, killers }: TestList): string => [...tests]
    .sort(byTitle)
    .map((title) => `${title}${SEPARATOR}${killers.has(title) ? KILLER : NOT_A_KILLER}\n`)
    .join('');

const without = (from: Set<string>, others: Set<string>): number => [...from].filter((title) => !others.has(title)).length;

export const changeOf = (before: TestList | undefined, after: TestList): string => {
    const earlier = before ?? { tests: new Set<string>(), killers: new Set<string>() };

    return [
        `${counted(without(after.tests, earlier.tests), 'test')} added`,
        `${counted(without(earlier.tests, after.tests), 'test')} removed`,
        `${counted(without(after.killers, earlier.killers), 'killer')} added`,
        `${counted(without(earlier.killers, after.killers), 'killer')} removed`,
    ].join(', ');
};
