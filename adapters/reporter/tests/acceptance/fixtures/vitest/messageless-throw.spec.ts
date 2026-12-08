import { describe, it } from 'vitest';

describe('Messageless throw', () => {
    it('the test that throws a value with no message', () => {
        throw { code: 'FIXTURE_THREW_DELIBERATELY' };
    });
});
