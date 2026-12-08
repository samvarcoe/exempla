import { describe, it } from 'vitest';
import { observedMode } from '../support/observed-mode.ts';

describe('Runner variant', () => {
    it(`mode: ${observedMode()}, VARIANT_RUNNER: ${process.env.VARIANT_RUNNER}, VARIANT_MODE: ${process.env.VARIANT_MODE}`, () => {
    });
});
