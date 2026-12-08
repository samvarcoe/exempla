import util from 'node:util';

/**
 * A serialised thrown value. A thrown Error also carries its `stack`, its `cause` when it has one, an AggregateError's
 * `errors`, and its own enumerable properties. Any other thrown value carries only `name` and `message`.
 */
export type ThrownDetail = { name: string; message: string; stack?: string; cause?: unknown; [property: string]: unknown };

// The errors whose copies enclose the value being serialised: meeting one again is a cycle.
type Ancestors = ReadonlySet<Error>;

const NO_ANCESTORS: Ancestors = new Set();

// A Date never reaches this check: JSON.stringify applies toJSON before the replacer sees the value.
const unserialisableKind = (value: unknown): string | undefined => {
    if (typeof value === 'number') {
        return Number.isFinite(value) ? undefined : 'a non-finite number';
    }

    // Only plain objects are accepted: JSON copies a class instance or a built-in with loss, often as {}.
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        const prototype: unknown = Object.getPrototypeOf(value);

        return prototype === Object.prototype || prototype === null ? undefined : `an instance of ${(prototype as { constructor: { name: string } }).constructor.name}`;
    }

    const kinds: Record<string, string> = {
        undefined: 'undefined',
        function: 'a function',
        symbol: 'a symbol',
        bigint: 'a BigInt',
    };

    return kinds[typeof value];
};

const replacer = (ancestors: Ancestors, rejecting: boolean) => function (this: Record<string, unknown>, key: string, value: unknown): unknown {
    // The holder's own value, not the replacer's argument, which the error's toJSON has already replaced.
    const original = this[key];

    if (original instanceof Error) {
        // No message: it never surfaces, because the enclosing property's copy catches it and degrades.
        if (ancestors.has(original)) throw new TypeError();

        return errorShape(original, ancestors);
    }

    // An undefined property is omitted, as JSON omits it. In an array JSON would write null in its place.
    if (value === undefined && !Array.isArray(this)) {
        return undefined;
    }

    const kind = rejecting ? unserialisableKind(value) : undefined;

    if (kind !== undefined) {
        throw new Error(`"${key}" is ${kind}`);
    }
    return value;
};

const copyOrFormat = (value: unknown, ancestors: Ancestors): unknown => {
    try {
        return JSON.parse(JSON.stringify(value, replacer(ancestors, false))) as unknown;
    }
    catch {
        return util.format(value);
    }
};

// Each property is copied on its own, so one that cannot serialise degrades alone, in either form.
const errorShape = (error: Error, ancestors: Ancestors): ThrownDetail => {
    const within = new Set(ancestors).add(error);
    const recorded: Record<string, unknown> = {};

    for (const key of new Set(['name', 'message', 'stack', 'cause', 'errors', ...Object.keys(error)])) {
        const value: unknown = Reflect.get(error, key);

        // Skipped as JSON skips an undefined property, so an error with no cause records none.
        if (value !== undefined) {
            recorded[key] = copyOrFormat(value, within);
        }
    }

    return recorded as ThrownDetail;
};

export const serialise = (value: unknown): unknown =>
    JSON.parse(JSON.stringify(value, replacer(NO_ANCESTORS, true))) as unknown;

export const serialiseOrFormat = (value: unknown): unknown => copyOrFormat(value, NO_ANCESTORS);

// An error-like plain object keeps its message: String() would give "[object Object]".
export const serialiseThrown = (value: unknown): ThrownDetail => {
    if (value instanceof Error) {
        return errorShape(value, NO_ANCESTORS);
    }

    const message = (value as { message?: unknown } | null | undefined)?.message;
    return { name: typeof value, message: typeof message === 'string' ? message : String(value) };
};
