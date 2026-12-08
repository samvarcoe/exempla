// stryker.config.json mutates each function's second line by number: keep the lines in step.

export const add = (left: number, right: number): number =>
    left + right;

export const subtract = (left: number, right: number): number =>
    left - right;

export const multiply = (left: number, right: number): number =>
    left * right;
