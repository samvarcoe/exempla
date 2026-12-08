import { feature, logger } from '#exempla';
import type { SpanFunction } from '#exempla';
import { afterAll, afterEach, beforeAll, beforeEach } from '../../../../adapters/harness/src/hooks.ts';

const establishPreconditions = (): void => {
    throw new Error('Deliberate setup failure');
};

// A site's span and the one span it nests, per "Every facility at every site" in the design.
const spanned = (span: SpanFunction, label: string, work: () => void = () => {}): Promise<void> => span(label, async ({ span: nested }) => {
    logger.debug(`${label} span breadcrumb`);
    await nested(`${label} detail`, async () => {
        logger.debug(`${label} detail breadcrumb`);
        work();
    });
});

// Hooks register through the harness, so one template serves every runner.
feature('template', ({ scenario, rule, span }) => {
    beforeAll(async () => {
        logger.debug('Feature setup breadcrumb');
        await spanned(span, 'Feature setup');
    });

    afterAll(async () => {
        logger.debug('Feature teardown breadcrumb');
        await spanned(span, 'Feature teardown');
    });

    beforeEach(async () => {
        logger.debug('Scenario setup breadcrumb');
        await spanned(span, 'Scenario setup');
    });

    afterEach(async () => {
        logger.debug('Scenario teardown breadcrumb');
        await spanned(span, 'Scenario teardown');
    });

    scenario('Passing scenario', async ({ given, span }) => {
        logger.info('Passing scenario breadcrumb');
        await spanned(span, 'Passing scenario');
        given.met();
    });

    scenario('Skipped scenario', async ({ given, span }) => {
        logger.info('Skipped scenario breadcrumb');
        await spanned(span, 'Skipped scenario', () => given.unmet('the precondition does not apply'));
    });

    scenario('Blocked scenario', async ({ given, span }) => {
        logger.info('Blocked scenario breadcrumb');
        await spanned(span, 'Blocked scenario', establishPreconditions);
        given.met();
    });

    scenario('Failing scenario', async ({ given, span }) => {
        logger.info('Failing scenario breadcrumb');
        given.met();
        await spanned(span, 'Failing scenario', () => {
            throw new Error('Deliberate failure');
        });
    });

    scenario.each({
        name: 'Parameterised scenario',
        examples: [
            { name: 'example 1', value: 1 },
            { name: 'example 2', value: 2 },
            { name: 'example 3', value: 3 },
            { name: 'example 4', value: 4 },
            { name: 'example 5', value: 5 },
        ],
        test: async ({ given, span, example: { value } }) => {
            logger.info(`Parameterised scenario breadcrumb ${value}`);
            await spanned(span, `Parameterised scenario ${value}`);
            given.met();
        },
    });

    rule('Rule 1', ({ scenario, span }) => {
        beforeAll(async () => {
            logger.debug('Rule setup breadcrumb');
            await spanned(span, 'Rule setup');
        });

        afterAll(async () => {
            logger.debug('Rule teardown breadcrumb');
            await spanned(span, 'Rule teardown');
        });

        beforeEach(async () => {
            logger.debug('Scenario setup breadcrumb');
            await spanned(span, 'Scenario setup');
        });

        afterEach(async () => {
            logger.debug('Scenario teardown breadcrumb');
            await spanned(span, 'Scenario teardown');
        });

        scenario('Passing scenario', async ({ given, span }) => {
            logger.info('Passing scenario breadcrumb');
            await spanned(span, 'Passing scenario');
            given.met();
        });

        scenario('Skipped scenario', async ({ given, span }) => {
            logger.info('Skipped scenario breadcrumb');
            await spanned(span, 'Skipped scenario', () => given.unmet('the precondition does not apply'));
        });

        scenario('Blocked scenario', async ({ given, span }) => {
            logger.info('Blocked scenario breadcrumb');
            await spanned(span, 'Blocked scenario', establishPreconditions);
            given.met();
        });

        scenario('Failing scenario', async ({ given, span }) => {
            logger.info('Failing scenario breadcrumb');
            given.met();
            await spanned(span, 'Failing scenario', () => {
                throw new Error('Deliberate failure');
            });
        });

        scenario.each({
            name: 'Parameterised scenario',
            examples: [
                { name: 'example 1', value: 1 },
                { name: 'example 2', value: 2 },
                { name: 'example 3', value: 3 },
                { name: 'example 4', value: 4 },
                { name: 'example 5', value: 5 },
            ],
            test: async ({ given, span, example: { value } }) => {
                logger.info(`Parameterised scenario breadcrumb ${value}`);
                await spanned(span, `Parameterised scenario ${value}`);
                given.met();
            },
        });
    });

    rule('Rule 2', ({ scenario, span }) => {
        beforeAll(async () => {
            logger.debug('Rule setup breadcrumb');
            await spanned(span, 'Rule setup');
        });

        afterAll(async () => {
            logger.debug('Rule teardown breadcrumb');
            await spanned(span, 'Rule teardown');
        });

        beforeEach(async () => {
            logger.debug('Scenario setup breadcrumb');
            await spanned(span, 'Scenario setup');
        });

        afterEach(async () => {
            logger.debug('Scenario teardown breadcrumb');
            await spanned(span, 'Scenario teardown');
        });

        scenario('Passing scenario', async ({ given, span }) => {
            logger.info('Passing scenario breadcrumb');
            await spanned(span, 'Passing scenario');
            given.met();
        });

        scenario('Skipped scenario', async ({ given, span }) => {
            logger.info('Skipped scenario breadcrumb');
            await spanned(span, 'Skipped scenario', () => given.unmet('the precondition does not apply'));
        });

        scenario('Blocked scenario', async ({ given, span }) => {
            logger.info('Blocked scenario breadcrumb');
            await spanned(span, 'Blocked scenario', establishPreconditions);
            given.met();
        });

        scenario('Failing scenario', async ({ given, span }) => {
            logger.info('Failing scenario breadcrumb');
            given.met();
            await spanned(span, 'Failing scenario', () => {
                throw new Error('Deliberate failure');
            });
        });

        scenario.each({
            name: 'Parameterised scenario',
            examples: [
                { name: 'example 1', value: 1 },
                { name: 'example 2', value: 2 },
                { name: 'example 3', value: 3 },
                { name: 'example 4', value: 4 },
                { name: 'example 5', value: 5 },
            ],
            test: async ({ given, span, example: { value } }) => {
                logger.info(`Parameterised scenario breadcrumb ${value}`);
                await spanned(span, `Parameterised scenario ${value}`);
                given.met();
            },
        });
    });

    rule('Rule 3', ({ scenario, span }) => {
        beforeAll(async () => {
            logger.debug('Rule setup breadcrumb');
            await spanned(span, 'Rule setup');
        });

        afterAll(async () => {
            logger.debug('Rule teardown breadcrumb');
            await spanned(span, 'Rule teardown');
        });

        beforeEach(async () => {
            logger.debug('Scenario setup breadcrumb');
            await spanned(span, 'Scenario setup');
        });

        afterEach(async () => {
            logger.debug('Scenario teardown breadcrumb');
            await spanned(span, 'Scenario teardown');
        });

        scenario('Passing scenario', async ({ given, span }) => {
            logger.info('Passing scenario breadcrumb');
            await spanned(span, 'Passing scenario');
            given.met();
        });

        scenario('Skipped scenario', async ({ given, span }) => {
            logger.info('Skipped scenario breadcrumb');
            await spanned(span, 'Skipped scenario', () => given.unmet('the precondition does not apply'));
        });

        scenario('Blocked scenario', async ({ given, span }) => {
            logger.info('Blocked scenario breadcrumb');
            await spanned(span, 'Blocked scenario', establishPreconditions);
            given.met();
        });

        scenario('Failing scenario', async ({ given, span }) => {
            logger.info('Failing scenario breadcrumb');
            given.met();
            await spanned(span, 'Failing scenario', () => {
                throw new Error('Deliberate failure');
            });
        });

        scenario.each({
            name: 'Parameterised scenario',
            examples: [
                { name: 'example 1', value: 1 },
                { name: 'example 2', value: 2 },
                { name: 'example 3', value: 3 },
                { name: 'example 4', value: 4 },
                { name: 'example 5', value: 5 },
            ],
            test: async ({ given, span, example: { value } }) => {
                logger.info(`Parameterised scenario breadcrumb ${value}`);
                await spanned(span, `Parameterised scenario ${value}`);
                given.met();
            },
        });
    });

    rule('Rule 4', ({ scenario, span }) => {
        beforeAll(async () => {
            logger.debug('Rule setup breadcrumb');
            await spanned(span, 'Rule setup');
        });

        afterAll(async () => {
            logger.debug('Rule teardown breadcrumb');
            await spanned(span, 'Rule teardown');
        });

        beforeEach(async () => {
            logger.debug('Scenario setup breadcrumb');
            await spanned(span, 'Scenario setup');
        });

        afterEach(async () => {
            logger.debug('Scenario teardown breadcrumb');
            await spanned(span, 'Scenario teardown');
        });

        scenario('Passing scenario', async ({ given, span }) => {
            logger.info('Passing scenario breadcrumb');
            await spanned(span, 'Passing scenario');
            given.met();
        });

        scenario('Skipped scenario', async ({ given, span }) => {
            logger.info('Skipped scenario breadcrumb');
            await spanned(span, 'Skipped scenario', () => given.unmet('the precondition does not apply'));
        });

        scenario('Blocked scenario', async ({ given, span }) => {
            logger.info('Blocked scenario breadcrumb');
            await spanned(span, 'Blocked scenario', establishPreconditions);
            given.met();
        });

        scenario('Failing scenario', async ({ given, span }) => {
            logger.info('Failing scenario breadcrumb');
            given.met();
            await spanned(span, 'Failing scenario', () => {
                throw new Error('Deliberate failure');
            });
        });

        scenario.each({
            name: 'Parameterised scenario',
            examples: [
                { name: 'example 1', value: 1 },
                { name: 'example 2', value: 2 },
                { name: 'example 3', value: 3 },
                { name: 'example 4', value: 4 },
                { name: 'example 5', value: 5 },
            ],
            test: async ({ given, span, example: { value } }) => {
                logger.info(`Parameterised scenario breadcrumb ${value}`);
                await spanned(span, `Parameterised scenario ${value}`);
                given.met();
            },
        });
    });

    rule('Rule 5', ({ scenario, span }) => {
        beforeAll(async () => {
            logger.debug('Rule setup breadcrumb');
            await spanned(span, 'Rule setup');
        });

        afterAll(async () => {
            logger.debug('Rule teardown breadcrumb');
            await spanned(span, 'Rule teardown');
        });

        beforeEach(async () => {
            logger.debug('Scenario setup breadcrumb');
            await spanned(span, 'Scenario setup');
        });

        afterEach(async () => {
            logger.debug('Scenario teardown breadcrumb');
            await spanned(span, 'Scenario teardown');
        });

        scenario('Passing scenario', async ({ given, span }) => {
            logger.info('Passing scenario breadcrumb');
            await spanned(span, 'Passing scenario');
            given.met();
        });

        scenario('Skipped scenario', async ({ given, span }) => {
            logger.info('Skipped scenario breadcrumb');
            await spanned(span, 'Skipped scenario', () => given.unmet('the precondition does not apply'));
        });

        scenario('Blocked scenario', async ({ given, span }) => {
            logger.info('Blocked scenario breadcrumb');
            await spanned(span, 'Blocked scenario', establishPreconditions);
            given.met();
        });

        scenario('Failing scenario', async ({ given, span }) => {
            logger.info('Failing scenario breadcrumb');
            given.met();
            await spanned(span, 'Failing scenario', () => {
                throw new Error('Deliberate failure');
            });
        });

        scenario.each({
            name: 'Parameterised scenario',
            examples: [
                { name: 'example 1', value: 1 },
                { name: 'example 2', value: 2 },
                { name: 'example 3', value: 3 },
                { name: 'example 4', value: 4 },
                { name: 'example 5', value: 5 },
            ],
            test: async ({ given, span, example: { value } }) => {
                logger.info(`Parameterised scenario breadcrumb ${value}`);
                await spanned(span, `Parameterised scenario ${value}`);
                given.met();
            },
        });
    });

    rule('Rule 6', ({ scenario, span }) => {
        beforeAll(async () => {
            logger.debug('Rule setup breadcrumb');
            await spanned(span, 'Rule setup');
        });

        afterAll(async () => {
            logger.debug('Rule teardown breadcrumb');
            await spanned(span, 'Rule teardown');
        });

        beforeEach(async () => {
            logger.debug('Scenario setup breadcrumb');
            await spanned(span, 'Scenario setup');
        });

        afterEach(async () => {
            logger.debug('Scenario teardown breadcrumb');
            await spanned(span, 'Scenario teardown');
        });

        scenario('Passing scenario', async ({ given, span }) => {
            logger.info('Passing scenario breadcrumb');
            await spanned(span, 'Passing scenario');
            given.met();
        });

        scenario('Skipped scenario', async ({ given, span }) => {
            logger.info('Skipped scenario breadcrumb');
            await spanned(span, 'Skipped scenario', () => given.unmet('the precondition does not apply'));
        });

        scenario('Blocked scenario', async ({ given, span }) => {
            logger.info('Blocked scenario breadcrumb');
            await spanned(span, 'Blocked scenario', establishPreconditions);
            given.met();
        });

        scenario('Failing scenario', async ({ given, span }) => {
            logger.info('Failing scenario breadcrumb');
            given.met();
            await spanned(span, 'Failing scenario', () => {
                throw new Error('Deliberate failure');
            });
        });

        scenario.each({
            name: 'Parameterised scenario',
            examples: [
                { name: 'example 1', value: 1 },
                { name: 'example 2', value: 2 },
                { name: 'example 3', value: 3 },
                { name: 'example 4', value: 4 },
                { name: 'example 5', value: 5 },
            ],
            test: async ({ given, span, example: { value } }) => {
                logger.info(`Parameterised scenario breadcrumb ${value}`);
                await spanned(span, `Parameterised scenario ${value}`);
                given.met();
            },
        });
    });

    rule('Rule 7', ({ scenario, span }) => {
        beforeAll(async () => {
            logger.debug('Rule setup breadcrumb');
            await spanned(span, 'Rule setup');
        });

        afterAll(async () => {
            logger.debug('Rule teardown breadcrumb');
            await spanned(span, 'Rule teardown');
        });

        beforeEach(async () => {
            logger.debug('Scenario setup breadcrumb');
            await spanned(span, 'Scenario setup');
        });

        afterEach(async () => {
            logger.debug('Scenario teardown breadcrumb');
            await spanned(span, 'Scenario teardown');
        });

        scenario('Passing scenario', async ({ given, span }) => {
            logger.info('Passing scenario breadcrumb');
            await spanned(span, 'Passing scenario');
            given.met();
        });

        scenario('Skipped scenario', async ({ given, span }) => {
            logger.info('Skipped scenario breadcrumb');
            await spanned(span, 'Skipped scenario', () => given.unmet('the precondition does not apply'));
        });

        scenario('Blocked scenario', async ({ given, span }) => {
            logger.info('Blocked scenario breadcrumb');
            await spanned(span, 'Blocked scenario', establishPreconditions);
            given.met();
        });

        scenario('Failing scenario', async ({ given, span }) => {
            logger.info('Failing scenario breadcrumb');
            given.met();
            await spanned(span, 'Failing scenario', () => {
                throw new Error('Deliberate failure');
            });
        });

        scenario.each({
            name: 'Parameterised scenario',
            examples: [
                { name: 'example 1', value: 1 },
                { name: 'example 2', value: 2 },
                { name: 'example 3', value: 3 },
                { name: 'example 4', value: 4 },
                { name: 'example 5', value: 5 },
            ],
            test: async ({ given, span, example: { value } }) => {
                logger.info(`Parameterised scenario breadcrumb ${value}`);
                await spanned(span, `Parameterised scenario ${value}`);
                given.met();
            },
        });
    });

    rule('Rule 8', ({ scenario, span }) => {
        beforeAll(async () => {
            logger.debug('Rule setup breadcrumb');
            await spanned(span, 'Rule setup');
        });

        afterAll(async () => {
            logger.debug('Rule teardown breadcrumb');
            await spanned(span, 'Rule teardown');
        });

        beforeEach(async () => {
            logger.debug('Scenario setup breadcrumb');
            await spanned(span, 'Scenario setup');
        });

        afterEach(async () => {
            logger.debug('Scenario teardown breadcrumb');
            await spanned(span, 'Scenario teardown');
        });

        scenario('Passing scenario', async ({ given, span }) => {
            logger.info('Passing scenario breadcrumb');
            await spanned(span, 'Passing scenario');
            given.met();
        });

        scenario('Skipped scenario', async ({ given, span }) => {
            logger.info('Skipped scenario breadcrumb');
            await spanned(span, 'Skipped scenario', () => given.unmet('the precondition does not apply'));
        });

        scenario('Blocked scenario', async ({ given, span }) => {
            logger.info('Blocked scenario breadcrumb');
            await spanned(span, 'Blocked scenario', establishPreconditions);
            given.met();
        });

        scenario('Failing scenario', async ({ given, span }) => {
            logger.info('Failing scenario breadcrumb');
            given.met();
            await spanned(span, 'Failing scenario', () => {
                throw new Error('Deliberate failure');
            });
        });

        scenario.each({
            name: 'Parameterised scenario',
            examples: [
                { name: 'example 1', value: 1 },
                { name: 'example 2', value: 2 },
                { name: 'example 3', value: 3 },
                { name: 'example 4', value: 4 },
                { name: 'example 5', value: 5 },
            ],
            test: async ({ given, span, example: { value } }) => {
                logger.info(`Parameterised scenario breadcrumb ${value}`);
                await spanned(span, `Parameterised scenario ${value}`);
                given.met();
            },
        });
    });

    rule('Rule 9', ({ scenario, span }) => {
        beforeEach(async () => {
            logger.debug('Scenario setup breadcrumb');
            await spanned(span, 'Scenario setup', () => {
                throw new Error('Deliberate hook failure');
            });
        });

        scenario('Passing scenario', async ({ given, span }) => {
            logger.info('Passing scenario breadcrumb');
            await spanned(span, 'Passing scenario');
            given.met();
        });

        scenario('Skipped scenario', async ({ given, span }) => {
            logger.info('Skipped scenario breadcrumb');
            await spanned(span, 'Skipped scenario', () => given.unmet('the precondition does not apply'));
        });

        scenario('Blocked scenario', async ({ given, span }) => {
            logger.info('Blocked scenario breadcrumb');
            await spanned(span, 'Blocked scenario', establishPreconditions);
            given.met();
        });

        scenario('Failing scenario', async ({ given, span }) => {
            logger.info('Failing scenario breadcrumb');
            given.met();
            await spanned(span, 'Failing scenario', () => {
                throw new Error('Deliberate failure');
            });
        });

        scenario.each({
            name: 'Parameterised scenario',
            examples: [
                { name: 'example 1', value: 1 },
                { name: 'example 2', value: 2 },
                { name: 'example 3', value: 3 },
                { name: 'example 4', value: 4 },
                { name: 'example 5', value: 5 },
            ],
            test: async ({ given, span, example: { value } }) => {
                logger.info(`Parameterised scenario breadcrumb ${value}`);
                await spanned(span, `Parameterised scenario ${value}`);
                given.met();
            },
        });
    });
});
