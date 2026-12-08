// stryker.config.json mutates each function's second line by number: keep the lines in step.

export const add = (left: number, right: number): number =>
    left + right;

export const multiply = (left: number, right: number): number =>
    left * right;

export const double = (value: number): number =>
    value * 2;

export const negate = (value: number): number =>
    0 - value;
