// stryker.config.json mutates each function's second line by number: keep the lines in step.

export const double = (value: number): number =>
    value * 2;
