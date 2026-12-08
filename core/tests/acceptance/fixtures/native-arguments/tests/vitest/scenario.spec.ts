import { expectTypeOf } from 'expect-type';
import type { TestContext } from 'vitest';
import { feature } from '#exempla';

feature('scenario', ({ scenario }) => {
    scenario('Scenario using native arguments', async ({ given, span, task, expect }, ...after) => {
        expectTypeOf(task).toEqualTypeOf<TestContext['task']>();
        expectTypeOf(expect).toEqualTypeOf<TestContext['expect']>();
        given.met();

        const test = span('the scenario', () => task);

        expect(test.name, 'The task in the first parameter is not the running test\'s').toBe('Scenario using native arguments');
        expect(after, 'A parameter follows the first').toEqual([]);
    });
});
