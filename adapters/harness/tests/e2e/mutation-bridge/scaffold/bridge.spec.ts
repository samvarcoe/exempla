import { expect } from 'chai';
import { runTests } from '../../../../src/index.ts';

describe('Bridge end to end', () => {
    it('The subject passes its tests', async () => {
        const result = await runTests({ project: 'adapters/harness/tests/e2e/mutation-bridge/fixture' });

        expect(result.evidence.map((verdict) => verdict.state), 'The state of each of the subject\'s three tests').to.deep.equal(['passed', 'passed', 'passed']);
    });
});
