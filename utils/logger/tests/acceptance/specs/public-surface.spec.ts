import { expect } from 'chai';

import { createLogger } from '../../../src/index.ts';

describe('Logger - Public Surface', () => {
    it('Consumer inspects the logger', () => {
        const { logger: log } = createLogger({ level: 'silent' });

        const publicOperations = ['debug', 'info', 'log', 'warn', 'error', 'setConsoleLevel', 'getConsoleLevel'];
        expect(Object.keys(log), 'The logger should expose exactly the public operations').to.have.members(publicOperations);
    });
});
