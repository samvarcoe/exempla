import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { feature } from '#exempla';
import { traceHook } from '../../../../../../../adapters/harness/src/trace.ts';

feature(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../requirements/absolute-path'), ({ scenario }) => {
    scenario('A scenario', async ({ given }) => {
        traceHook('test ran');
        given.met();
    });
});
