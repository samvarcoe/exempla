import type { Configuration } from '#exempla';

// The file evaluates only in the launching process. So a timer is the earliest point at which its own
// code can mutate the export after the run has opened and read it.
const configuration = {
    specification: { requirements: 'requirements/**/*.feature', tests: 'tests/**/*.spec.ts' },
    executionRecordFile: process.env.EXECUTION_RECORD_FILE,
    metadata: { environment: 'staging' },
} satisfies Configuration;

setTimeout(() => {
    configuration.metadata.environment = 'mutated-after-configuration';
}, 0);

export default configuration;
