import type { Driver } from './index.ts';

let processDriver: Driver | undefined;

export const setDriver = (driver: Driver): void => {
    processDriver = driver;
};

export const getDriver = (): Driver => {
    if (processDriver === undefined) {
        throw new Error('Exempla\'s entry point is not loaded in this process: load it in your runner\'s configuration before any test file');
    }

    return processDriver;
};
