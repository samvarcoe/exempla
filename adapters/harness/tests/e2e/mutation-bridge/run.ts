import { strict as assert } from 'node:assert';
import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import type { schema } from '@stryker-mutator/api/core';
import { MODES, RUNNERS } from '../../../src/runner-variant.ts';

const REPORT = 'output/mutation/mutation-bridge.json';

// Stryker names a test by its full title: the scaffold's one test beneath each variant's suite.
const THE_TESTS = RUNNERS.flatMap((runner) => MODES[runner].map((mode) => `[${runner}:${mode}] Bridge end to end The subject passes its tests`));

fs.rmSync(REPORT, { force: true });

const stryker = spawnSync('npx', ['stryker', 'run', 'adapters/harness/tests/e2e/mutation-bridge/stryker.config.json'], { stdio: 'inherit' });

assert.equal(stryker.status, 0, 'Stryker did not complete its run over the fixture project');
assert.ok(fs.existsSync(REPORT), `Stryker left no report at ${REPORT}`);

const report = JSON.parse(fs.readFileSync(REPORT, 'utf8')) as schema.MutationTestResult;
const files = Object.values(report.files);

assert.equal(files.length, 1, `Mutated files in the report, expected the subject alone: ${Object.keys(report.files).join(', ')}`);

const mutants = files[0].mutants;
const tests = Object.values(report.testFiles ?? {}).flatMap((file) => file.tests);
const testNames = (ids: string[] | undefined): string[] => (ids ?? []).map((id) => tests.find((test) => test.id === id)?.name ?? id);

const describe = (mutant: schema.MutantResult): string => `${mutant.mutatorName} at line ${mutant.location.start.line} (${mutant.replacement ?? ''})`;

const theMutant = (replacement: string): schema.MutantResult => {
    const found = mutants.filter((mutant) => mutant.replacement === replacement);
    assert.equal(found.length, 1, `Mutants whose replacement is ${replacement}: ${found.map(describe).join(', ') || 'none'}`);
    return found[0];
};

const killed = theMutant('left - right');
assert.equal(killed.status, 'Killed', `Status of the mutant a test kills, ${describe(killed)}`);
assert.ok(killed.killedBy?.length, `Nothing is recorded as killing ${describe(killed)}`);
assert.deepEqual(testNames(killed.killedBy).filter((name) => !THE_TESTS.includes(name)), [], `Tests outside the proof recorded as killing ${describe(killed)}`);

const loadTime = theMutant('""');
assert.equal(loadTime.status, 'Killed', `Status of the mutant only a load-time hit covers, ${describe(loadTime)}`);
assert.equal(loadTime.static, false, `Whether ${describe(loadTime)} was classed static`);
assert.deepEqual(testNames(loadTime.coveredBy).sort(), [...THE_TESTS].sort(), `What covers ${describe(loadTime)}`);

const looping = theMutant('count--');
assert.equal(looping.status, 'Timeout', `Status of the mutant that loops, ${describe(looping)}`);

const uncovered = mutants.filter((mutant) => mutant.status === 'NoCoverage');
assert.deepEqual(uncovered.map(describe), [], 'Mutants no test covered');

const statics = mutants.filter((mutant) => mutant.static === true);
assert.deepEqual(statics.map(describe), [], 'Mutants classed static');

const survived = mutants.filter((mutant) => mutant.status === 'Survived');
assert.deepEqual(survived.map(describe), [], 'Mutants that survived');

console.log(`Mutation bridge proved end to end: ${mutants.length} mutants, ${mutants.filter((mutant) => mutant.status === 'Killed').length} killed, ${mutants.filter((mutant) => mutant.status === 'Timeout').length} timed out.`);
