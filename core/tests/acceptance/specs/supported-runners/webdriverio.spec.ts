import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { rejectionOf } from '../../support/common.ts';
import type { RunFailure } from '../../../../../adapters/harness/src/index.ts';

describe('Supported Runners - WebdriverIO', () => {
    const situations = 'core/tests/acceptance/fixtures/supported-runners';

    // Only runners that offer a choice of framework: any other runs its tests on the framework its entry point supports.
    const frameworkSettings: Record<string, { setting: string; framework: string; entryPoint: string }> = {
        wdio: { setting: 'framework: \'mocha\'', framework: 'Mocha', entryPoint: 'exempla/wdio' },
    };

    const previousRun = '{"kind":"run","feature":null,"rule":null,"scenario":null,"example":null,"executionId":null,"pid":1,"threadId":0,"timestamp":0,"version":1,"tagExpression":"@previous","metadata":{},"snapshot":[]}\n';

    let outputDir: string;
    let reportFile: string;

    beforeEach(() => {
        outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-'));
        reportFile = path.join(outputDir, 'report.jsonl');
    });

    afterEach(() => {
        fs.rmSync(outputDir, { recursive: true, force: true });
    });

    describe('A run is refused unless the runner runs its tests on the framework Exempla\'s entry point supports', () => {
        it('Test framework other than the one the entry point supports', async function () {
            const required = frameworkSettings[`${process.env.VARIANT_RUNNER}`];

            if (required === undefined) {
                this.skip();
            }

            fs.writeFileSync(reportFile, previousRun);

            const error = await rejectionOf(runTests({
                project: `${situations}/other-framework`,
                tests: ['tests/refused.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile },
            })) as RunFailure;

            expect(error, 'A runner set to run its tests on another framework should refuse the run, naming the setting Exempla requires')
                .to.have.property('message').to.include(`Exempla requires ${required.setting} in your runner's configuration, so tests run on ${required.framework}, the framework ${required.entryPoint} supports`);
            expect(error.trace, 'The refused run should execute no tests: the fixture records a tracepoint as its test runs')
                .to.deep.equal([]);
            expect(fs.readFileSync(reportFile, 'utf8'), 'A refused run should open no run, leaving the previous run\'s events untouched')
                .to.equal(previousRun);
        });
    });
});
