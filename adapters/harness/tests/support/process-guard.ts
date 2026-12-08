const propertiesOf = (target: object): Map<string, unknown> =>
    new Map(Object.keys(target).map((name) => [name, (target as Record<string, unknown>)[name]]));

const restoreProperties = (target: object, snapshot: Map<string, unknown>): void => {
    const properties = target as Record<string, unknown>;

    for (const name of Object.keys(properties)) {
        if (!snapshot.has(name)) {
            delete properties[name];
        }
    }

    // Compare before assigning: some globals are platform-owned accessors that
    // throw on assignment even when the value is unchanged.
    for (const [name, value] of snapshot) {
        if (properties[name] !== value) {
            properties[name] = value;
        }
    }
};

let globalSnapshot: Map<string, unknown>;
let environmentSnapshot: Map<string, string | undefined>;

export const mochaHooks = {
    beforeEach(): void {
        globalSnapshot = propertiesOf(globalThis);
        environmentSnapshot = new Map(Object.entries(process.env));
    },
    afterEach(): void {
        restoreProperties(globalThis, globalSnapshot);
        restoreProperties(process.env, environmentSnapshot as Map<string, unknown>);
    },
};
