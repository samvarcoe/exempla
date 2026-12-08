import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { rejectionOf } from '../../support/common.ts';

describe('Mandatory Configuration', () => {
    const situations = 'core/tests/acceptance/fixtures/configuration';

    describe('Every run is opened before its first binding', () => {
        it('Binding in a process with no run', async () => {
            const error = await rejectionOf(runTests({
                project: `${situations}/no-entry-point`,
                tests: ['tests/bound.spec.ts'],
            }));

            expect(error, 'Binding in a process that holds no run should throw at the binding, naming Exempla\'s entry point')
                .to.have.property('message').to.include('feature() was called in a process with no run: load Exempla\'s entry point in your runner\'s configuration, so the run opens before any test file');
        });
    });
});
