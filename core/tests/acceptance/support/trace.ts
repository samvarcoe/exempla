// A fixture marks each tracepoint with the process that ran it (`fixtures/support/scope-entry.ts`). Each process
// enters a scope once, so the trace splits into one entry per scope entry.
export const entriesOf = (trace: string[]): string[][] => {
    const entries = new Map<string, string[]>();

    for (const marked of trace) {
        const [, entry, tracepoint] = /^\[([\d.]+)\] (.*)$/.exec(marked)!;
        entries.set(entry, [...entries.get(entry) ?? [], tracepoint]);
    }

    return [...entries.values()];
};

export const tracepointsOf = (trace: string[], test: string): string[] => trace.filter((tracepoint) => tracepoint.startsWith(`${test}: `));
