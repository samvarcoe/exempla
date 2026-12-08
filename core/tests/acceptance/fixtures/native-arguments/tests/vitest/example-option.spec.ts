import { feature } from '#exempla';

const option = { meta: { option: 'as given' } };

feature('example-option', ({ scenario }) => {
    scenario.each({
        name: 'Scenario registered with a native option',
        examples: [{ name: 'the example' }],
        options: option,
        test: async ({ given, task, expect }) => {
            given.met();

            expect(task.meta, 'Vitest does not hold the meta option the scenario was registered with').toMatchObject(option.meta);
        },
    });
});
