import { threadId } from 'node:worker_threads';
import { traceHook } from '../../../../../adapters/harness/src/trace.ts';

// A scope's hooks run once in each process that enters it, so the tracepoint is marked with the process that ran it.
export const traceInEntry = (tracepoint: string): void => traceHook(`[${process.pid}.${threadId}] ${tracepoint}`);
