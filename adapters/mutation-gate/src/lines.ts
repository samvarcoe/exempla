const NUMBERS = new Intl.NumberFormat('en-GB');

export const numeral = (value: number): string => NUMBERS.format(value);

export const counted = (value: number, noun: string, plural = `${noun}s`): string => `${numeral(value)} ${value === 1 ? noun : plural}`;

export interface RoundSummary {
    number: number;
    description: string;
    // The first round's alone: it is the only round a checker runs in.
    compileErrors?: number;
    detected: number;
    remaining: number;
}

// Each round's line prints as the round ends, so the first round fixes the layout. Each column takes
// a bound no later line exceeds. The bounds are the run's round count, its mutant count and the
// longest description.
export interface Layout {
    label: number;
    description: number;
    numeral: number;
    compileErrors: number;
}

const GAP = '   ';

const labelOf = (round: number): string => `round ${round}`;

const compileErrorsCell = (compileErrors: number, width: number): string =>
    `${numeral(compileErrors).padStart(width)} ${compileErrors === 1 ? 'compile error' : 'compile errors'}`;

export const layOut = (first: RoundSummary & { compileErrors: number }, laterDescriptions: string[], rounds: number, mutants: number): Layout => {
    const width = numeral(mutants).length;

    return {
        label: labelOf(rounds).length,
        description: Math.max(first.description.length, ...laterDescriptions.map((description) => description.length)),
        numeral: width,
        compileErrors: compileErrorsCell(first.compileErrors, width).length,
    };
};

export const roundLine = (layout: Layout, round: RoundSummary): string => {
    const label = labelOf(round.number).padEnd(layout.label);
    const detected = `${numeral(round.detected).padStart(layout.numeral)} detected`;
    const remaining = `${numeral(round.remaining).padStart(layout.numeral)} ${round.remaining === 1 ? 'remains' : 'remain'}`;
    const columns = round.compileErrors === undefined
        ? [round.description.padEnd(layout.description + GAP.length + layout.compileErrors)]
        : [round.description.padEnd(layout.description), compileErrorsCell(round.compileErrors, layout.numeral)];

    return `${label}  ${[...columns, detected, remaining].join(GAP)}`;
};
