import { beforeAll, describe, it } from 'vitest';
import { traceHook } from '../../../../../../src/trace.ts';

describe('Further run', () => {
    beforeAll(() => traceHook('further run: before all'));

    it('the further run\'s first test', () => traceHook('further run: the first test'));

    it('the further run\'s second test', () => traceHook('further run: the second test'));
});
