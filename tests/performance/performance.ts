import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { runTests } from '../../adapters/harness/src/index.ts';
import type { RunResult } from '../../adapters/harness/src/index.ts';
import type { EvidenceState } from '../../adapters/reporter/src/index.ts';
import { MODES, nameOf, selectedIn } from '../../adapters/harness/src/runner-variant.ts';
import type { RunnerVariant } from '../../adapters/harness/src/runner-variant.ts';
import { RUNNERS, exemplaProject, generateFixtures, baselineProject } from './generate.ts';
import type { Runner } from './generate.ts';

// Calibrated on the reference machine in the testing guide; a variant missing here is measured but not gated.
const EXPECTED_OVERHEAD: Partial<Record<string, number>> = {
    'mocha:serial': 1.14,
    'mocha:parallel': 1.15,
    'vitest:concurrent': 0.89,
};
// Relative to the expected runtime ratio: Exempla's time over the baseline's.
const DRIFT_MARGIN = 0.05;

const WARMUP_ITERATIONS = 1;

const RUN_TIMEOUT_MS = 300_000;

const PER_FILE: Record<Runner, Counts> = {
    mocha: { passed: 54, skipped: 18, failed: 18 },
    vitest: { passed: 54, skipped: 19, failed: 27 },
    playwright: { passed: 54, skipped: 19, failed: 27 },
    wdio: { passed: 54, skipped: 18, failed: 18 },
};

const ITERATIONS = Number(process.env.PERF_ITERATIONS || 3);
const FILES = Number(process.env.PERF_FILES || 100);
const TESTS_PER_FILE = 100;

type Side = 'exempla' | 'baseline';
type Counts = Record<EvidenceState, number>;

interface Measured extends RunnerVariant {
    name: string;
    runner: Runner;
    durations: Record<Side, number[]>;
}

const variants: Measured[] = selectedIn(process.env, RUNNERS.flatMap((runner) => MODES[runner].map((mode) => ({ runner, mode }))))
    .map((variant) => ({ ...variant, runner: variant.runner as Runner, name: nameOf(variant), durations: { exempla: [], baseline: [] } }));
const runners = [...new Set(variants.map(({ runner }) => runner))];

const root = path.join('.tmp', 'performance');
const reportFile = path.join(root, 'output', 'report.jsonl');
const baselineTemplate = ['template.spec.ts'];

const projectOf = (side: Side, runner: Runner): string => (side === 'exempla' ? exemplaProject : baselineProject(runner));

const countStates = (result: RunResult): Counts => {
    const counts: Counts = { passed: 0, failed: 0, skipped: 0 };
    result.evidence.forEach((verdict) => counts[verdict.state]++);
    return counts;
};

const hasExpectedCounts = (counts: Counts, runner: Runner, files: number, context: string): void => {
    const perFile = PER_FILE[runner];
    const expected: Counts = { passed: perFile.passed * files, skipped: perFile.skipped * files, failed: perFile.failed * files };

    if (counts.passed !== expected.passed || counts.skipped !== expected.skipped || counts.failed !== expected.failed) {
        throw new Error(`${context}: expected ${expected.passed} passed / ${expected.skipped} skipped / ${expected.failed} failed, saw ${counts.passed} / ${counts.skipped} / ${counts.failed}`);
    }
};

// runTests has no timeout of its own.
const withinLiveness = <T>(run: Promise<T>, context: string): Promise<T> => {
    let expiry: NodeJS.Timeout;
    const guard = new Promise<never>((_, reject) => {
        expiry = setTimeout(() => reject(new Error(`${context} exceeded the ${RUN_TIMEOUT_MS}ms liveness timeout`)), RUN_TIMEOUT_MS);
    });

    return Promise.race([run, guard]).finally(() => clearTimeout(expiry));
};

const run = async (variant: Measured, side: Side, files: string[], expectedFiles: number, context: string): Promise<number> => {
    fs.rmSync(path.join(root, 'output'), { recursive: true, force: true });

    const t0 = performance.now();
    const launch = runTests({ project: projectOf(side, variant.runner), tests: files, env: { VARIANT_RUNNER: variant.runner, VARIANT_MODE: variant.mode } });
    const result = await withinLiveness(launch, `${variant.name} run of ${side}`);
    const t1 = performance.now();

    hasExpectedCounts(countStates(result), variant.runner, expectedFiles, context);

    return t1 - t0;
};

console.log(`Generating the measured load: ${FILES} files x ${TESTS_PER_FILE} tests per side...`);

const load = generateFixtures(root, runners, FILES);

// The Exempla project declares only the load's trees, so its template runs as the load's first copy.
for (const variant of variants) {
    console.log(`Validating the fixture templates on ${variant.name}...`);

    await run(variant, 'exempla', load.exemplaFiles.slice(0, 1), 1, `exempla template validation on ${variant.name}`);

    if (!fs.existsSync(reportFile)) {
        throw new Error(`exempla template validation on ${variant.name}: no execution record was written — the measured load would omit report cost`);
    }

    await run(variant, 'baseline', baselineTemplate, 1, `baseline template validation on ${variant.name}`);
}

// Rounds interleave the variants, so a disturbance on the machine lands on one sample of each rather than on one variant.
for (let round = 1 - WARMUP_ITERATIONS; round <= ITERATIONS; round++) {
    const warmup = round < 1;

    for (const variant of variants) {
        const context = `${variant.name} round ${round}`;
        const baseline = await run(variant, 'baseline', load.baselineFiles[variant.runner]!, FILES, `baseline ${context}`);
        const exempla = await run(variant, 'exempla', load.exemplaFiles, FILES, `exempla ${context}`);

        if (!warmup) {
            variant.durations.baseline.push(baseline);
            variant.durations.exempla.push(exempla);
        }

        const label = warmup ? 'Warm-up (discarded)' : `Round ${round}/${ITERATIONS}`;
        console.log(`  ${label}, ${variant.name}: baseline ${baseline.toFixed(0)}ms, exempla ${exempla.toFixed(0)}ms`);
    }
}

const mean = (values: number[]): number => values.reduce((sum, value) => sum + value, 0) / values.length;

const percent = (ratio: number): string => `${(ratio * 100).toFixed(1)}%`;
const signedPercent = (ratio: number): string => `${ratio < 0 ? '' : '+'}${(ratio * 100).toFixed(1)}%`;
const failures: string[] = [];

const cpus = os.cpus();
const machine = `${cpus[0]?.model ?? 'unknown CPU'}, ${cpus.length} cores, ${Math.round(os.totalmem() / 2 ** 30)} GB, ${os.platform()} ${os.release()}, Node ${process.version}`;

console.log(`\nPerformance Results (mean of ${ITERATIONS}, measured on ${machine})`);
console.log(`  ${'Variant'.padEnd(22)}${'Baseline'.padStart(9)}${'Exempla'.padStart(10)}${'Per test'.padStart(11)}${'Overhead'.padStart(11)}${'Expected'.padStart(11)}${'Drift'.padStart(9)}${'Tolerance'.padStart(12)}`);

for (const { name, durations } of variants) {
    const baseline = mean(durations.baseline);
    const exempla = mean(durations.exempla);
    const overhead = exempla / baseline - 1;
    const perTest = (exempla - baseline) * 1000 / (FILES * TESTS_PER_FILE);
    const expected = EXPECTED_OVERHEAD[name];
    const gate = expected === undefined ? undefined : { expected, drift: (1 + overhead) / (1 + expected) - 1 };

    const driftColumns = gate === undefined
        ? `${'-'.padStart(11)}${'-'.padStart(9)}${'not gated'.padStart(12)}`
        : `${percent(gate.expected).padStart(11)}${signedPercent(gate.drift).padStart(9)}${`±${percent(DRIFT_MARGIN)}`.padStart(12)}`;

    console.log(`  ${name.padEnd(22)}${`${baseline.toFixed(0)}ms`.padStart(9)}${`${exempla.toFixed(0)}ms`.padStart(10)}${`${perTest.toFixed(0)}µs`.padStart(11)}${percent(overhead).padStart(11)}${driftColumns}`);

    if (gate !== undefined && gate.drift > DRIFT_MARGIN) {
        failures.push(`${name}: runtime ratio drifted ${signedPercent(gate.drift)} above the ratio expected at ${percent(gate.expected)} overhead (measured ${percent(overhead)}), outside the ±${percent(DRIFT_MARGIN)} tolerance — a performance regression`);
    }

    if (gate !== undefined && gate.drift < -DRIFT_MARGIN) {
        failures.push(`${name}: runtime ratio drifted ${signedPercent(gate.drift)} below the ratio expected at ${percent(gate.expected)} overhead (measured ${percent(overhead)}), outside the ±${percent(DRIFT_MARGIN)} tolerance — lower the recorded expectation or widen the margin`);
    }
}

console.log(`\n  Raw: ${JSON.stringify(Object.fromEntries(variants.map(({ name, durations }) => [name, { baseline: durations.baseline.map(Math.round), exempla: durations.exempla.map(Math.round) }])))}`);
console.log('');

if (failures.length > 0) {
    failures.forEach((message) => console.error(`  FAIL: ${message}`));
    process.exit(1);
}

const gated = variants.filter(({ name }) => EXPECTED_OVERHEAD[name] !== undefined).length;
console.log(`  Performance gate passed on ${gated} of ${variants.length} variants measured`);
