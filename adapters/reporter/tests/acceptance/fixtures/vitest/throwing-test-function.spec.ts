import { describe, it } from 'vitest';

// Coloured as assertion libraries colour their messages: the evidence carries the reason without the escapes.
describe('Throwing test function', () => {
    it('the test that throws', () => {
        throw new Error('\u001B[31mthe fixture test threw deliberately\u001B[39m');
    });
});
