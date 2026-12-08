import { describe, it } from 'vitest';

describe('Observes setup', () => {
    it(`setup: ${String(Reflect.get(globalThis, 'ADAPTERS_FIXTURE_SETUP'))}`, () => {
    });
});
