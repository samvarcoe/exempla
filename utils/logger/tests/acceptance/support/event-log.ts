import fs from 'node:fs';

export type WrittenEvent = Record<string, unknown>;

// Typed `unknown`, so a field written at the wrong type fails the comparison.
export type Attribution = {
    feature: unknown;
    rule: unknown;
    scenario: unknown;
    example: unknown;
    executionId: unknown;
    spanId: unknown;
};

export const RUN_ATTRIBUTION: Attribution = {
    feature: null,
    rule: null,
    scenario: null,
    example: null,
    executionId: null,
    spanId: null,
};

// An absent file reads as no events: a failed append may never have created it.
export const readEvents = (destination: string): WrittenEvent[] => {
    const contents = fs.existsSync(destination) ? fs.readFileSync(destination, 'utf8') : '';

    return contents
        .split('\n')
        .filter((line) => line !== '')
        .map((line) => JSON.parse(line) as WrittenEvent);
};

export const attributionOf = (event: WrittenEvent): Attribution => ({
    feature: event.feature,
    rule: event.rule,
    scenario: event.scenario,
    example: event.example,
    executionId: event.executionId,
    spanId: event.spanId,
});
