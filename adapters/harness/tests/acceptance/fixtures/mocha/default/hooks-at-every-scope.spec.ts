import { threadId } from 'node:worker_threads';
import { traceHook } from '../../../../../src/trace.ts';

const record = (tracepoint: string): void => traceHook(`[${process.pid}.${threadId}] ${tracepoint}`);
const serving = (context: Mocha.Context, tracepoint: string): void => record(`${context.currentTest!.title}: ${tracepoint}`);

describe('Outer suite', () => {
    before(() => record('outer before all'));
    beforeEach(function () {
        serving(this, 'outer before each');
    });
    afterEach(function () {
        serving(this, 'outer after each');
    });
    after(() => record('outer after all'));

    it('the outer test', () => record('the outer test: the test'));

    describe('Inner suite', () => {
        before(() => record('inner before all'));
        beforeEach(function () {
            serving(this, 'inner before each');
        });
        afterEach(function () {
            serving(this, 'inner after each');
        });
        after(() => record('inner after all'));

        it('the inner test', () => record('the inner test: the test'));
    });
});
