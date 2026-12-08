import { test } from '@playwright/test';

// Playwright refuses a first parameter that is not a destructuring, hence the empty patterns.
/* eslint-disable no-empty-pattern */

// A console write for each log in the Exempla template's spanned work, awaited as each span is.
const breadcrumbs = async (label: string): Promise<void> => {
    console.log(`${label} span breadcrumb`);
    console.log(`${label} detail breadcrumb`);
};

test.describe('Performance Template', () => {
    test.beforeAll(async () => {
        console.log('Feature setup breadcrumb');
        await breadcrumbs('Feature setup');
    });

    test.afterAll(async () => {
        console.log('Feature teardown breadcrumb');
        await breadcrumbs('Feature teardown');
    });

    test.beforeEach(async () => {
        console.log('Scenario setup breadcrumb');
        await breadcrumbs('Scenario setup');
    });

    test.afterEach(async () => {
        console.log('Scenario teardown breadcrumb');
        await breadcrumbs('Scenario teardown');
    });

    test('Passing scenario', async () => {
        console.log('Passing scenario breadcrumb');
        await breadcrumbs('Passing scenario');
    });

    test('Skipped scenario', async ({}, testInfo) => {
        console.log('Skipped scenario breadcrumb');
        await breadcrumbs('Skipped scenario');
        testInfo.skip();
    });

    test('Blocked scenario', async () => {
        console.log('Blocked scenario breadcrumb');
        await breadcrumbs('Blocked scenario');
        throw new Error('Deliberate setup failure');
    });

    test('Failing scenario', async () => {
        console.log('Failing scenario breadcrumb');
        await breadcrumbs('Failing scenario');
        throw new Error('Deliberate failure');
    });

    test.fixme('Unimplemented scenario', () => undefined);

    test.describe('Parameterised scenario', () => {
        test('example 1', async () => {
            console.log('Parameterised scenario breadcrumb 1');
            await breadcrumbs('Parameterised scenario 1');
        });
        test('example 2', async () => {
            console.log('Parameterised scenario breadcrumb 2');
            await breadcrumbs('Parameterised scenario 2');
        });
        test('example 3', async () => {
            console.log('Parameterised scenario breadcrumb 3');
            await breadcrumbs('Parameterised scenario 3');
        });
        test('example 4', async () => {
            console.log('Parameterised scenario breadcrumb 4');
            await breadcrumbs('Parameterised scenario 4');
        });
        test('example 5', async () => {
            console.log('Parameterised scenario breadcrumb 5');
            await breadcrumbs('Parameterised scenario 5');
        });
    });

    test.describe('Rule 1', () => {
        test.beforeAll(async () => {
            console.log('Rule setup breadcrumb');
            await breadcrumbs('Rule setup');
        });

        test.afterAll(async () => {
            console.log('Rule teardown breadcrumb');
            await breadcrumbs('Rule teardown');
        });

        test.beforeEach(async () => {
            console.log('Scenario setup breadcrumb');
            await breadcrumbs('Scenario setup');
        });

        test.afterEach(async () => {
            console.log('Scenario teardown breadcrumb');
            await breadcrumbs('Scenario teardown');
        });

        test('Passing scenario', async () => {
            console.log('Passing scenario breadcrumb');
            await breadcrumbs('Passing scenario');
        });

        test('Skipped scenario', async ({}, testInfo) => {
            console.log('Skipped scenario breadcrumb');
            await breadcrumbs('Skipped scenario');
            testInfo.skip();
        });

        test('Blocked scenario', async () => {
            console.log('Blocked scenario breadcrumb');
            await breadcrumbs('Blocked scenario');
            throw new Error('Deliberate setup failure');
        });

        test('Failing scenario', async () => {
            console.log('Failing scenario breadcrumb');
            await breadcrumbs('Failing scenario');
            throw new Error('Deliberate failure');
        });

        test.fixme('Unimplemented scenario', () => undefined);

        test.describe('Parameterised scenario', () => {
            test('example 1', async () => {
                console.log('Parameterised scenario breadcrumb 1');
                await breadcrumbs('Parameterised scenario 1');
            });
            test('example 2', async () => {
                console.log('Parameterised scenario breadcrumb 2');
                await breadcrumbs('Parameterised scenario 2');
            });
            test('example 3', async () => {
                console.log('Parameterised scenario breadcrumb 3');
                await breadcrumbs('Parameterised scenario 3');
            });
            test('example 4', async () => {
                console.log('Parameterised scenario breadcrumb 4');
                await breadcrumbs('Parameterised scenario 4');
            });
            test('example 5', async () => {
                console.log('Parameterised scenario breadcrumb 5');
                await breadcrumbs('Parameterised scenario 5');
            });
        });
    });

    test.describe('Rule 2', () => {
        test.beforeAll(async () => {
            console.log('Rule setup breadcrumb');
            await breadcrumbs('Rule setup');
        });

        test.afterAll(async () => {
            console.log('Rule teardown breadcrumb');
            await breadcrumbs('Rule teardown');
        });

        test.beforeEach(async () => {
            console.log('Scenario setup breadcrumb');
            await breadcrumbs('Scenario setup');
        });

        test.afterEach(async () => {
            console.log('Scenario teardown breadcrumb');
            await breadcrumbs('Scenario teardown');
        });

        test('Passing scenario', async () => {
            console.log('Passing scenario breadcrumb');
            await breadcrumbs('Passing scenario');
        });

        test('Skipped scenario', async ({}, testInfo) => {
            console.log('Skipped scenario breadcrumb');
            await breadcrumbs('Skipped scenario');
            testInfo.skip();
        });

        test('Blocked scenario', async () => {
            console.log('Blocked scenario breadcrumb');
            await breadcrumbs('Blocked scenario');
            throw new Error('Deliberate setup failure');
        });

        test('Failing scenario', async () => {
            console.log('Failing scenario breadcrumb');
            await breadcrumbs('Failing scenario');
            throw new Error('Deliberate failure');
        });

        test.fixme('Unimplemented scenario', () => undefined);

        test.describe('Parameterised scenario', () => {
            test('example 1', async () => {
                console.log('Parameterised scenario breadcrumb 1');
                await breadcrumbs('Parameterised scenario 1');
            });
            test('example 2', async () => {
                console.log('Parameterised scenario breadcrumb 2');
                await breadcrumbs('Parameterised scenario 2');
            });
            test('example 3', async () => {
                console.log('Parameterised scenario breadcrumb 3');
                await breadcrumbs('Parameterised scenario 3');
            });
            test('example 4', async () => {
                console.log('Parameterised scenario breadcrumb 4');
                await breadcrumbs('Parameterised scenario 4');
            });
            test('example 5', async () => {
                console.log('Parameterised scenario breadcrumb 5');
                await breadcrumbs('Parameterised scenario 5');
            });
        });
    });

    test.describe('Rule 3', () => {
        test.beforeAll(async () => {
            console.log('Rule setup breadcrumb');
            await breadcrumbs('Rule setup');
        });

        test.afterAll(async () => {
            console.log('Rule teardown breadcrumb');
            await breadcrumbs('Rule teardown');
        });

        test.beforeEach(async () => {
            console.log('Scenario setup breadcrumb');
            await breadcrumbs('Scenario setup');
        });

        test.afterEach(async () => {
            console.log('Scenario teardown breadcrumb');
            await breadcrumbs('Scenario teardown');
        });

        test('Passing scenario', async () => {
            console.log('Passing scenario breadcrumb');
            await breadcrumbs('Passing scenario');
        });

        test('Skipped scenario', async ({}, testInfo) => {
            console.log('Skipped scenario breadcrumb');
            await breadcrumbs('Skipped scenario');
            testInfo.skip();
        });

        test('Blocked scenario', async () => {
            console.log('Blocked scenario breadcrumb');
            await breadcrumbs('Blocked scenario');
            throw new Error('Deliberate setup failure');
        });

        test('Failing scenario', async () => {
            console.log('Failing scenario breadcrumb');
            await breadcrumbs('Failing scenario');
            throw new Error('Deliberate failure');
        });

        test.fixme('Unimplemented scenario', () => undefined);

        test.describe('Parameterised scenario', () => {
            test('example 1', async () => {
                console.log('Parameterised scenario breadcrumb 1');
                await breadcrumbs('Parameterised scenario 1');
            });
            test('example 2', async () => {
                console.log('Parameterised scenario breadcrumb 2');
                await breadcrumbs('Parameterised scenario 2');
            });
            test('example 3', async () => {
                console.log('Parameterised scenario breadcrumb 3');
                await breadcrumbs('Parameterised scenario 3');
            });
            test('example 4', async () => {
                console.log('Parameterised scenario breadcrumb 4');
                await breadcrumbs('Parameterised scenario 4');
            });
            test('example 5', async () => {
                console.log('Parameterised scenario breadcrumb 5');
                await breadcrumbs('Parameterised scenario 5');
            });
        });
    });

    test.describe('Rule 4', () => {
        test.beforeAll(async () => {
            console.log('Rule setup breadcrumb');
            await breadcrumbs('Rule setup');
        });

        test.afterAll(async () => {
            console.log('Rule teardown breadcrumb');
            await breadcrumbs('Rule teardown');
        });

        test.beforeEach(async () => {
            console.log('Scenario setup breadcrumb');
            await breadcrumbs('Scenario setup');
        });

        test.afterEach(async () => {
            console.log('Scenario teardown breadcrumb');
            await breadcrumbs('Scenario teardown');
        });

        test('Passing scenario', async () => {
            console.log('Passing scenario breadcrumb');
            await breadcrumbs('Passing scenario');
        });

        test('Skipped scenario', async ({}, testInfo) => {
            console.log('Skipped scenario breadcrumb');
            await breadcrumbs('Skipped scenario');
            testInfo.skip();
        });

        test('Blocked scenario', async () => {
            console.log('Blocked scenario breadcrumb');
            await breadcrumbs('Blocked scenario');
            throw new Error('Deliberate setup failure');
        });

        test('Failing scenario', async () => {
            console.log('Failing scenario breadcrumb');
            await breadcrumbs('Failing scenario');
            throw new Error('Deliberate failure');
        });

        test.fixme('Unimplemented scenario', () => undefined);

        test.describe('Parameterised scenario', () => {
            test('example 1', async () => {
                console.log('Parameterised scenario breadcrumb 1');
                await breadcrumbs('Parameterised scenario 1');
            });
            test('example 2', async () => {
                console.log('Parameterised scenario breadcrumb 2');
                await breadcrumbs('Parameterised scenario 2');
            });
            test('example 3', async () => {
                console.log('Parameterised scenario breadcrumb 3');
                await breadcrumbs('Parameterised scenario 3');
            });
            test('example 4', async () => {
                console.log('Parameterised scenario breadcrumb 4');
                await breadcrumbs('Parameterised scenario 4');
            });
            test('example 5', async () => {
                console.log('Parameterised scenario breadcrumb 5');
                await breadcrumbs('Parameterised scenario 5');
            });
        });
    });

    test.describe('Rule 5', () => {
        test.beforeAll(async () => {
            console.log('Rule setup breadcrumb');
            await breadcrumbs('Rule setup');
        });

        test.afterAll(async () => {
            console.log('Rule teardown breadcrumb');
            await breadcrumbs('Rule teardown');
        });

        test.beforeEach(async () => {
            console.log('Scenario setup breadcrumb');
            await breadcrumbs('Scenario setup');
        });

        test.afterEach(async () => {
            console.log('Scenario teardown breadcrumb');
            await breadcrumbs('Scenario teardown');
        });

        test('Passing scenario', async () => {
            console.log('Passing scenario breadcrumb');
            await breadcrumbs('Passing scenario');
        });

        test('Skipped scenario', async ({}, testInfo) => {
            console.log('Skipped scenario breadcrumb');
            await breadcrumbs('Skipped scenario');
            testInfo.skip();
        });

        test('Blocked scenario', async () => {
            console.log('Blocked scenario breadcrumb');
            await breadcrumbs('Blocked scenario');
            throw new Error('Deliberate setup failure');
        });

        test('Failing scenario', async () => {
            console.log('Failing scenario breadcrumb');
            await breadcrumbs('Failing scenario');
            throw new Error('Deliberate failure');
        });

        test.fixme('Unimplemented scenario', () => undefined);

        test.describe('Parameterised scenario', () => {
            test('example 1', async () => {
                console.log('Parameterised scenario breadcrumb 1');
                await breadcrumbs('Parameterised scenario 1');
            });
            test('example 2', async () => {
                console.log('Parameterised scenario breadcrumb 2');
                await breadcrumbs('Parameterised scenario 2');
            });
            test('example 3', async () => {
                console.log('Parameterised scenario breadcrumb 3');
                await breadcrumbs('Parameterised scenario 3');
            });
            test('example 4', async () => {
                console.log('Parameterised scenario breadcrumb 4');
                await breadcrumbs('Parameterised scenario 4');
            });
            test('example 5', async () => {
                console.log('Parameterised scenario breadcrumb 5');
                await breadcrumbs('Parameterised scenario 5');
            });
        });
    });

    test.describe('Rule 6', () => {
        test.beforeAll(async () => {
            console.log('Rule setup breadcrumb');
            await breadcrumbs('Rule setup');
        });

        test.afterAll(async () => {
            console.log('Rule teardown breadcrumb');
            await breadcrumbs('Rule teardown');
        });

        test.beforeEach(async () => {
            console.log('Scenario setup breadcrumb');
            await breadcrumbs('Scenario setup');
        });

        test.afterEach(async () => {
            console.log('Scenario teardown breadcrumb');
            await breadcrumbs('Scenario teardown');
        });

        test('Passing scenario', async () => {
            console.log('Passing scenario breadcrumb');
            await breadcrumbs('Passing scenario');
        });

        test('Skipped scenario', async ({}, testInfo) => {
            console.log('Skipped scenario breadcrumb');
            await breadcrumbs('Skipped scenario');
            testInfo.skip();
        });

        test('Blocked scenario', async () => {
            console.log('Blocked scenario breadcrumb');
            await breadcrumbs('Blocked scenario');
            throw new Error('Deliberate setup failure');
        });

        test('Failing scenario', async () => {
            console.log('Failing scenario breadcrumb');
            await breadcrumbs('Failing scenario');
            throw new Error('Deliberate failure');
        });

        test.fixme('Unimplemented scenario', () => undefined);

        test.describe('Parameterised scenario', () => {
            test('example 1', async () => {
                console.log('Parameterised scenario breadcrumb 1');
                await breadcrumbs('Parameterised scenario 1');
            });
            test('example 2', async () => {
                console.log('Parameterised scenario breadcrumb 2');
                await breadcrumbs('Parameterised scenario 2');
            });
            test('example 3', async () => {
                console.log('Parameterised scenario breadcrumb 3');
                await breadcrumbs('Parameterised scenario 3');
            });
            test('example 4', async () => {
                console.log('Parameterised scenario breadcrumb 4');
                await breadcrumbs('Parameterised scenario 4');
            });
            test('example 5', async () => {
                console.log('Parameterised scenario breadcrumb 5');
                await breadcrumbs('Parameterised scenario 5');
            });
        });
    });

    test.describe('Rule 7', () => {
        test.beforeAll(async () => {
            console.log('Rule setup breadcrumb');
            await breadcrumbs('Rule setup');
        });

        test.afterAll(async () => {
            console.log('Rule teardown breadcrumb');
            await breadcrumbs('Rule teardown');
        });

        test.beforeEach(async () => {
            console.log('Scenario setup breadcrumb');
            await breadcrumbs('Scenario setup');
        });

        test.afterEach(async () => {
            console.log('Scenario teardown breadcrumb');
            await breadcrumbs('Scenario teardown');
        });

        test('Passing scenario', async () => {
            console.log('Passing scenario breadcrumb');
            await breadcrumbs('Passing scenario');
        });

        test('Skipped scenario', async ({}, testInfo) => {
            console.log('Skipped scenario breadcrumb');
            await breadcrumbs('Skipped scenario');
            testInfo.skip();
        });

        test('Blocked scenario', async () => {
            console.log('Blocked scenario breadcrumb');
            await breadcrumbs('Blocked scenario');
            throw new Error('Deliberate setup failure');
        });

        test('Failing scenario', async () => {
            console.log('Failing scenario breadcrumb');
            await breadcrumbs('Failing scenario');
            throw new Error('Deliberate failure');
        });

        test.fixme('Unimplemented scenario', () => undefined);

        test.describe('Parameterised scenario', () => {
            test('example 1', async () => {
                console.log('Parameterised scenario breadcrumb 1');
                await breadcrumbs('Parameterised scenario 1');
            });
            test('example 2', async () => {
                console.log('Parameterised scenario breadcrumb 2');
                await breadcrumbs('Parameterised scenario 2');
            });
            test('example 3', async () => {
                console.log('Parameterised scenario breadcrumb 3');
                await breadcrumbs('Parameterised scenario 3');
            });
            test('example 4', async () => {
                console.log('Parameterised scenario breadcrumb 4');
                await breadcrumbs('Parameterised scenario 4');
            });
            test('example 5', async () => {
                console.log('Parameterised scenario breadcrumb 5');
                await breadcrumbs('Parameterised scenario 5');
            });
        });
    });

    test.describe('Rule 8', () => {
        test.beforeAll(async () => {
            console.log('Rule setup breadcrumb');
            await breadcrumbs('Rule setup');
        });

        test.afterAll(async () => {
            console.log('Rule teardown breadcrumb');
            await breadcrumbs('Rule teardown');
        });

        test.beforeEach(async () => {
            console.log('Scenario setup breadcrumb');
            await breadcrumbs('Scenario setup');
        });

        test.afterEach(async () => {
            console.log('Scenario teardown breadcrumb');
            await breadcrumbs('Scenario teardown');
        });

        test('Passing scenario', async () => {
            console.log('Passing scenario breadcrumb');
            await breadcrumbs('Passing scenario');
        });

        test('Skipped scenario', async ({}, testInfo) => {
            console.log('Skipped scenario breadcrumb');
            await breadcrumbs('Skipped scenario');
            testInfo.skip();
        });

        test('Blocked scenario', async () => {
            console.log('Blocked scenario breadcrumb');
            await breadcrumbs('Blocked scenario');
            throw new Error('Deliberate setup failure');
        });

        test('Failing scenario', async () => {
            console.log('Failing scenario breadcrumb');
            await breadcrumbs('Failing scenario');
            throw new Error('Deliberate failure');
        });

        test.fixme('Unimplemented scenario', () => undefined);

        test.describe('Parameterised scenario', () => {
            test('example 1', async () => {
                console.log('Parameterised scenario breadcrumb 1');
                await breadcrumbs('Parameterised scenario 1');
            });
            test('example 2', async () => {
                console.log('Parameterised scenario breadcrumb 2');
                await breadcrumbs('Parameterised scenario 2');
            });
            test('example 3', async () => {
                console.log('Parameterised scenario breadcrumb 3');
                await breadcrumbs('Parameterised scenario 3');
            });
            test('example 4', async () => {
                console.log('Parameterised scenario breadcrumb 4');
                await breadcrumbs('Parameterised scenario 4');
            });
            test('example 5', async () => {
                console.log('Parameterised scenario breadcrumb 5');
                await breadcrumbs('Parameterised scenario 5');
            });
        });
    });

    test.describe('Rule 9', () => {
        test.beforeEach(async () => {
            console.log('Scenario setup breadcrumb');
            await breadcrumbs('Scenario setup');
            throw new Error('Deliberate hook failure');
        });

        test('Passing scenario', async () => {
            console.log('Passing scenario breadcrumb');
            await breadcrumbs('Passing scenario');
        });

        test('Skipped scenario', async ({}, testInfo) => {
            console.log('Skipped scenario breadcrumb');
            await breadcrumbs('Skipped scenario');
            testInfo.skip();
        });

        test('Blocked scenario', async () => {
            console.log('Blocked scenario breadcrumb');
            await breadcrumbs('Blocked scenario');
            throw new Error('Deliberate setup failure');
        });

        test('Failing scenario', async () => {
            console.log('Failing scenario breadcrumb');
            await breadcrumbs('Failing scenario');
            throw new Error('Deliberate failure');
        });

        test.fixme('Unimplemented scenario', () => undefined);

        test.describe('Parameterised scenario', () => {
            test('example 1', async () => {
                console.log('Parameterised scenario breadcrumb 1');
                await breadcrumbs('Parameterised scenario 1');
            });
            test('example 2', async () => {
                console.log('Parameterised scenario breadcrumb 2');
                await breadcrumbs('Parameterised scenario 2');
            });
            test('example 3', async () => {
                console.log('Parameterised scenario breadcrumb 3');
                await breadcrumbs('Parameterised scenario 3');
            });
            test('example 4', async () => {
                console.log('Parameterised scenario breadcrumb 4');
                await breadcrumbs('Parameterised scenario 4');
            });
            test('example 5', async () => {
                console.log('Parameterised scenario breadcrumb 5');
                await breadcrumbs('Parameterised scenario 5');
            });
        });
    });
});
