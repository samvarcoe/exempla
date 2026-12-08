import { feature } from '#exempla';

const option = { meta: { option: 'as given' } };

feature('scenario-option', ({ scenario }) => {
    scenario('Scenario registered with a native option', option, async ({ given, task, expect }) => {
        given.met();

        expect(task.meta, 'Vitest does not hold the meta option the scenario was registered with').toMatchObject(option.meta);
    });
});
