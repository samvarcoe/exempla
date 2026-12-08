import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { rejectionOf } from '../../support/common.ts';
import type { RunFailure } from '../../../../../adapters/harness/src/index.ts';

describe('Supported Runners - Vitest', () => {
    const situations = 'core/tests/acceptance/fixtures/supported-runners';

    // Only runners that offer a hook order: any other runs after-hooks in registration order natively.
    const hookOrderSettings: Record<string, string> = {
        vitest: 'sequence.hooks: \'list\'',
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

    describe('A run is refused unless the framework runs after-hooks in registration order', () => {
        describe('Hook order other than registration order', () => {
            const rows: Array<{ name: string; situation: string }> = [
                { name: 'no hook order set, leaving the runner\'s default', situation: 'no-hook-order' },
                { name: 'a hook order that runs after-hooks in reverse order', situation: 'reverse-hook-order' },
                { name: 'a hook order that runs after-hooks concurrently', situation: 'concurrent-hook-order' },
            ];

            rows.forEach(({ name, situation }) => {
                it(name, async function () {
                    const setting = hookOrderSettings[`${process.env.VARIANT_RUNNER}`];

                    if (setting === undefined) {
                        this.skip();
                    }

                    fs.writeFileSync(reportFile, previousRun);

                    const error = await rejectionOf(runTests({
                        project: `${situations}/${situation}`,
                        tests: ['tests/refused.spec.ts'],
                        env: { EXECUTION_RECORD_FILE: reportFile },
                    })) as RunFailure;

                    expect(error, 'A runner set to run after-hooks other than in registration order should refuse the run, naming the setting Exempla requires')
                        .to.have.property('message').to.include(`Exempla requires ${setting} in your runner's configuration, so after-hooks run in registration order`);
                    expect(error.trace, 'The refused run should execute no tests: the fixture records a tracepoint as its test runs')
                        .to.deep.equal([]);
                    expect(fs.readFileSync(reportFile, 'utf8'), 'A refused run should open no run, leaving the previous run\'s events untouched')
                        .to.equal(previousRun);
                });
            });
        });
    });
});
