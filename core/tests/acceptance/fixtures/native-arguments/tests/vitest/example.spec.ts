import { expectTypeOf } from 'expect-type';
import type { TestContext } from 'vitest';
import { feature } from '#exempla';

feature('example', ({ scenario }) => {
    scenario.each({
        name: 'Scenario using native arguments',
        examples: [{ name: 'the example' }],
        test: async ({ given, span, example, task, expect }, ...after) => {
            expectTypeOf(task).toEqualTypeOf<TestContext['task']>();
            expectTypeOf(expect).toEqualTypeOf<TestContext['expect']>();
            given.met();

            const test = span('the example', () => task);

            expect(example.name, 'The example\'s row did not arrive as `example`').toBe('the example');
            expect(test.name, 'The task in the first parameter is not the running test\'s').toBe('the example');
            expect(after, 'A parameter follows the first').toEqual([]);
        },
    });
});
