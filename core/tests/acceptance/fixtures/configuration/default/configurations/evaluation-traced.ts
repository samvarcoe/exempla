import * as fs from 'node:fs';
import type { Configuration } from '#exempla';

const traceFile = process.env.CONFIGURATION_TRACE_FILE;

if (!traceFile) {
    throw new Error('This configuration file traces its evaluations and the spec named no CONFIGURATION_TRACE_FILE');
}

fs.appendFileSync(traceFile, 'evaluated\n');

export default { specification: { requirements: 'requirements/**/*.feature', tests: 'tests/**/*.spec.ts' } } satisfies Configuration;
