const MODES: Record<string, number> = {
    serial: 1,
    parallel: 2,
};

interface Session {
    options: { maxInstances?: number };
}

// The testrunner hands each worker its resolved configuration on `browser.options` before any test file loads (9.33.1).
export const observedMode = (): string => {
    const maxInstances = (globalThis as { browser?: Session }).browser?.options.maxInstances;

    return Object.keys(MODES).find((mode) => MODES[mode] === maxInstances) ?? `no mode: maxInstances ${maxInstances}`;
};
