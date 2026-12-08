import * as fs from 'node:fs';

export const TRACE_FILE = 'HARNESS_TRACE_FILE';

export const traceHook = (tracepoint: string): void => {
    const traceFile = process.env[TRACE_FILE];

    if (!traceFile) {
        throw new Error(`Tracepoint recorded outside a run the harness launched: ${tracepoint}`);
    }

    fs.appendFileSync(traceFile, `${tracepoint}\n`);
};
