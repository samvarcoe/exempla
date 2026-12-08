import * as fs from 'node:fs';
import type { Coordinates, RecordEvent, SnapshotFeature } from '../../../src/index.ts';

export type EventOfKind<K extends RecordEvent['kind']> = Extract<RecordEvent, { kind: K }>;

// A coordinate left out reads as null: `{ feature, scenario }` never matches a scenario under a rule or a row.
export type Address = Partial<Coordinates>;

export const readStream = (reportFile: string): RecordEvent[] => {
    if (!fs.existsSync(reportFile)) {
        throw new Error(`No execution record at "${reportFile}"`);
    }

    return fs.readFileSync(reportFile, 'utf8')
        .split('\n')
        .filter((line) => line !== '')
        .map((line, index) => {
            try {
                return JSON.parse(line) as RecordEvent;
            }
            catch {
                throw new Error(`Line ${index + 1} of the execution record does not parse independently: ${line}`);
            }
        });
};

export const runEventIn = (events: RecordEvent[]): EventOfKind<'run'> => {
    const event = events[0];

    if (event?.kind !== 'run') {
        throw new Error('The execution record does not open with a run event');
    }

    return event;
};

export const ofKind = <K extends RecordEvent['kind']>(events: RecordEvent[], kind: K): EventOfKind<K>[] =>
    events.filter((event): event is EventOfKind<K> => event.kind === kind);

export const coordinatesOf = ({ feature = null, rule = null, scenario = null, example = null }: Address): Coordinates => ({ feature, rule, scenario, example });

export const eventsAt = (events: RecordEvent[], address: Address): RecordEvent[] => {
    const { feature, rule, scenario, example } = coordinatesOf(address);

    return events.filter((event) => event.feature === feature && event.rule === rule && event.scenario === scenario && event.example === example);
};

// The fixtures read through this execute a scenario once, so a second started event is a defect the spec should see.
export const executionAt = (events: RecordEvent[], address: Address): RecordEvent[] => {
    const started = ofKind(eventsAt(events, address), 'test-started');

    if (started.length !== 1) {
        throw new Error(`Expected one test-started event at ${JSON.stringify(coordinatesOf(address))}, found ${started.length}`);
    }

    const { executionId } = started[0];

    return events.filter((event) => event.executionId === executionId);
};

export type SpanEvents = { label: string; started: EventOfKind<'span-started'>; ended: EventOfKind<'span-ended'> | undefined };

export const spansOf = (events: RecordEvent[]): SpanEvents[] =>
    ofKind(events, 'span-started').map((started) => {
        const concluded = ofKind(events, 'span-ended').filter((candidate) => candidate.spanId === started.spanId);

        if (concluded.length > 1) {
            throw new Error(`Expected at most one span-ended event for span "${started.spanId}", found ${concluded.length}`);
        }

        return { label: started.label, started, ended: concluded[0] };
    });

export const registrationsOf = (events: RecordEvent[], feature: string): EventOfKind<'binding'>[] =>
    ofKind(eventsAt(events, { feature }), 'binding');

// Every process that loads a test file records what the load observed. Playwright loads each file in the main
// process, and again in each worker that runs it. So a fact stated as a file loads can be on the record several times.
export const restatedFact = <Event extends RecordEvent>(events: Event[], description: string): Event => {
    const factsOf = (event: RecordEvent): string => JSON.stringify({ ...event, pid: null, threadId: null, timestamp: null });
    const [first, ...restatements] = events;

    if (first === undefined) {
        throw new Error(`Expected ${description}, found none`);
    }

    if (restatements.some((event) => factsOf(event) !== factsOf(first))) {
        throw new Error(`Expected every copy of ${description} to state the same facts, found ${events.length} that differ`);
    }

    return first;
};

export const registrationOf = (events: RecordEvent[], feature: string): EventOfKind<'binding'> =>
    restatedFact(registrationsOf(events, feature), `a binding event for feature "${feature}"`);

export const messagesOf = (events: RecordEvent[]): string[] => ofKind(events, 'log').map((event) => event.message);

export const snapshotFeatureNamed = (run: EventOfKind<'run'>, name: string): SnapshotFeature => {
    const feature = run.snapshot.find((candidate) => candidate.name === name);

    if (!feature) {
        throw new Error(`No feature named "${name}" in the snapshot`);
    }

    return feature;
};
