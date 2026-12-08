import { traceHook } from '../../../../../../src/trace.ts';

const serving = (context: Mocha.Context, tracepoint: string): void => traceHook(`first file, ${context.currentTest!.title}: ${tracepoint}`);

describe('First file', () => {
    beforeEach(function () {
        serving(this, 'before each');
    });
    afterEach(function () {
        serving(this, 'after each');
    });

    it('opening test', () => traceHook('first file, opening test: the test'));
    it('closing test', () => traceHook('first file, closing test: the test'));
});
