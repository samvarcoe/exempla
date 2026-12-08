import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { rejectionOf } from '../../support/common.ts';

describe('Binding Validation - Refusals Name the Fix', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/binding-validation';

    const testFileDir = 'tests';

    it('Non-Error throw in suite callback', async function () {
        // The WebdriverIO testrunner reports a load-time throw by its stack, which a value that is not an Error lacks (9.33.1).
        if (process.env.VARIANT_RUNNER === 'wdio') {
            this.skip();
        }

        const error = await rejectionOf(runTests({
            project: defaultProject,
            tests: ['tests/non-error-throw.spec.ts'],
        }));

        expect(error, 'The thrown value should stop the run, reported by the runner as it received it')
            .to.have.property('message').to.include('non-error value');
        expect(error, 'Exempla should not append the test file path to a value that is not an Error')
            .to.have.property('message').to.not.include(`[${testFileDir}/non-error-throw.spec.ts]`);
    });
});
