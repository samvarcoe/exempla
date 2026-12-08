import { feature } from '#exempla';

feature('duplicate-scenarios', ({ scenario }) => {
    scenario('Duplicate 1', async () => {});
    scenario('Duplicate 1', async () => {});
    scenario('Duplicate 2', async () => {});
    scenario('Duplicate 2', async () => {});
});
