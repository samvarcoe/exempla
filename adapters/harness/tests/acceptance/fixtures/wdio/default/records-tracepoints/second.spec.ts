import { traceHook } from '../../../../../../src/trace.ts';

const serving = (context: Mocha.Context, tracepoint: string): void => traceHook(`second file, ${context.currentTest!.title}: ${tracepoint}`);

describe('Second file', () => {
    beforeEach(function () {
        serving(this, 'before each');
    });
    afterEach(function () {
        serving(this, 'after each');
    });

    it('opening test', () => traceHook('second file, opening test: the test'));
    it('closing test', () => traceHook('second file, closing test: the test'));
});
