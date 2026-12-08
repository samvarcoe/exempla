import { randomUUID } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';

import type { LoggingScope } from '../../utils/logger/src/index.ts';
import { loggerControl } from '../../utils/logger/src/index.ts';

import type { EventPayload, SnapshotFeature, SpecificationDeclarations } from './events.ts';
import { RECORD_FORMAT_VERSION } from './events.ts';
import { getExecutionRecordFile, hasRun } from './run.ts';

// Split on path.sep, not a backslash literal. The literal is a no-op on POSIX, where mutation testing runs.
export const toPosix = (relativePath: string): string => relativePath.split(path.sep).join('/');

// Workers attach as this module loads. The launching process attaches in openExecutionRecord.
const inherited = hasRun() ? getExecutionRecordFile() : undefined;

if (inherited !== undefined) {
    loggerControl.attach(inherited);
}

// Runs once, in the launching process. Workers only append, so truncating here never destroys a live record.
// Keep this the last fallible step before the run commits.
export const openExecutionRecord = (file: string | undefined, specification: SpecificationDeclarations, tagExpression: string, metadata: Record<string, unknown>, snapshot: SnapshotFeature[]): string | undefined => {
    if (file === undefined) {
        return undefined;
    }

    const resolvedRecordFile = path.resolve(file);

    fs.mkdirSync(path.dirname(resolvedRecordFile), { recursive: true });
    fs.writeFileSync(resolvedRecordFile, '');
    loggerControl.attach(resolvedRecordFile);

    loggerControl.append({ kind: 'run', runId: randomUUID(), version: RECORD_FORMAT_VERSION, specification, tagExpression, metadata, snapshot });

    return resolvedRecordFile;
};

export const emit = (event: EventPayload): void => {
    if (getExecutionRecordFile() === undefined) return;

    loggerControl.append(event);
};

export const emitAt = (context: LoggingScope, event: EventPayload): void => {
    loggerControl.runInScope(context, () => emit(event));
};
