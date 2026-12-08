// Inherits rather than copies: Vitest's `expect` and `bench` are getters that are not enumerable (5.0.2).
export const overlayHelpers = (base: object, helpers: object): object => Object.assign(Object.create(base) as object, helpers);
