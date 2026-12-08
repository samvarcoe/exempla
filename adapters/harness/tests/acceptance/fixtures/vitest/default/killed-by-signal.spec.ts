import { describe, it } from 'vitest';

describe('Killed by signal', () => {
    it('kills its own process', () => {
        process.kill(process.pid, 'SIGKILL');
    });
});
