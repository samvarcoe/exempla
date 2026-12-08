import { afterAll, afterEach, beforeAll, beforeEach, describe, it } from 'vitest';

// A console write for each log in the Exempla template's spanned work, awaited as each span is.
const breadcrumbs = async (label: string): Promise<void> => {
    console.log(`${label} span breadcrumb`);
    console.log(`${label} detail breadcrumb`);
};

describe('Performance Template', () => {
    beforeAll(async () => {
        console.log('Feature setup breadcrumb');
        await breadcrumbs('Feature setup');
    });

    afterAll(async () => {
        console.log('Feature teardown breadcrumb');
        await breadcrumbs('Feature teardown');
    });

    beforeEach(async () => {
        console.log('Scenario setup breadcrumb');
        await breadcrumbs('Scenario setup');
    });

    afterEach(async () => {
        console.log('Scenario teardown breadcrumb');
        await breadcrumbs('Scenario teardown');
    });

    it('Passing scenario', async () => {
        console.log('Passing scenario breadcrumb');
        await breadcrumbs('Passing scenario');
    });

    it('Skipped scenario', async (context) => {
        console.log('Skipped scenario breadcrumb');
        await breadcrumbs('Skipped scenario');
        context.skip();
    });

    it('Blocked scenario', async () => {
        console.log('Blocked scenario breadcrumb');
        await breadcrumbs('Blocked scenario');
        throw new Error('Deliberate setup failure');
    });

    it('Failing scenario', async () => {
        console.log('Failing scenario breadcrumb');
        await breadcrumbs('Failing scenario');
        throw new Error('Deliberate failure');
    });

    it.todo('Unimplemented scenario');

    describe('Parameterised scenario', () => {
        it('example 1', async () => {
            console.log('Parameterised scenario breadcrumb 1');
            await breadcrumbs('Parameterised scenario 1');
        });
        it('example 2', async () => {
            console.log('Parameterised scenario breadcrumb 2');
            await breadcrumbs('Parameterised scenario 2');
        });
        it('example 3', async () => {
            console.log('Parameterised scenario breadcrumb 3');
            await breadcrumbs('Parameterised scenario 3');
        });
        it('example 4', async () => {
            console.log('Parameterised scenario breadcrumb 4');
            await breadcrumbs('Parameterised scenario 4');
        });
        it('example 5', async () => {
            console.log('Parameterised scenario breadcrumb 5');
            await breadcrumbs('Parameterised scenario 5');
        });
    });

    describe('Rule 1', () => {
        beforeAll(async () => {
            console.log('Rule setup breadcrumb');
            await breadcrumbs('Rule setup');
        });

        afterAll(async () => {
            console.log('Rule teardown breadcrumb');
            await breadcrumbs('Rule teardown');
        });

        beforeEach(async () => {
            console.log('Scenario setup breadcrumb');
            await breadcrumbs('Scenario setup');
        });

        afterEach(async () => {
            console.log('Scenario teardown breadcrumb');
            await breadcrumbs('Scenario teardown');
        });

        it('Passing scenario', async () => {
            console.log('Passing scenario breadcrumb');
            await breadcrumbs('Passing scenario');
        });

        it('Skipped scenario', async (context) => {
            console.log('Skipped scenario breadcrumb');
            await breadcrumbs('Skipped scenario');
            context.skip();
        });

        it('Blocked scenario', async () => {
            console.log('Blocked scenario breadcrumb');
            await breadcrumbs('Blocked scenario');
            throw new Error('Deliberate setup failure');
        });

        it('Failing scenario', async () => {
            console.log('Failing scenario breadcrumb');
            await breadcrumbs('Failing scenario');
            throw new Error('Deliberate failure');
        });

        it.todo('Unimplemented scenario');

        describe('Parameterised scenario', () => {
            it('example 1', async () => {
                console.log('Parameterised scenario breadcrumb 1');
                await breadcrumbs('Parameterised scenario 1');
            });
            it('example 2', async () => {
                console.log('Parameterised scenario breadcrumb 2');
                await breadcrumbs('Parameterised scenario 2');
            });
            it('example 3', async () => {
                console.log('Parameterised scenario breadcrumb 3');
                await breadcrumbs('Parameterised scenario 3');
            });
            it('example 4', async () => {
                console.log('Parameterised scenario breadcrumb 4');
                await breadcrumbs('Parameterised scenario 4');
            });
            it('example 5', async () => {
                console.log('Parameterised scenario breadcrumb 5');
                await breadcrumbs('Parameterised scenario 5');
            });
        });
    });

    describe('Rule 2', () => {
        beforeAll(async () => {
            console.log('Rule setup breadcrumb');
            await breadcrumbs('Rule setup');
        });

        afterAll(async () => {
            console.log('Rule teardown breadcrumb');
            await breadcrumbs('Rule teardown');
        });

        beforeEach(async () => {
            console.log('Scenario setup breadcrumb');
            await breadcrumbs('Scenario setup');
        });

        afterEach(async () => {
            console.log('Scenario teardown breadcrumb');
            await breadcrumbs('Scenario teardown');
        });

        it('Passing scenario', async () => {
            console.log('Passing scenario breadcrumb');
            await breadcrumbs('Passing scenario');
        });

        it('Skipped scenario', async (context) => {
            console.log('Skipped scenario breadcrumb');
            await breadcrumbs('Skipped scenario');
            context.skip();
        });

        it('Blocked scenario', async () => {
            console.log('Blocked scenario breadcrumb');
            await breadcrumbs('Blocked scenario');
            throw new Error('Deliberate setup failure');
        });

        it('Failing scenario', async () => {
            console.log('Failing scenario breadcrumb');
            await breadcrumbs('Failing scenario');
            throw new Error('Deliberate failure');
        });

        it.todo('Unimplemented scenario');

        describe('Parameterised scenario', () => {
            it('example 1', async () => {
                console.log('Parameterised scenario breadcrumb 1');
                await breadcrumbs('Parameterised scenario 1');
            });
            it('example 2', async () => {
                console.log('Parameterised scenario breadcrumb 2');
                await breadcrumbs('Parameterised scenario 2');
            });
            it('example 3', async () => {
                console.log('Parameterised scenario breadcrumb 3');
                await breadcrumbs('Parameterised scenario 3');
            });
            it('example 4', async () => {
                console.log('Parameterised scenario breadcrumb 4');
                await breadcrumbs('Parameterised scenario 4');
            });
            it('example 5', async () => {
                console.log('Parameterised scenario breadcrumb 5');
                await breadcrumbs('Parameterised scenario 5');
            });
        });
    });

    describe('Rule 3', () => {
        beforeAll(async () => {
            console.log('Rule setup breadcrumb');
            await breadcrumbs('Rule setup');
        });

        afterAll(async () => {
            console.log('Rule teardown breadcrumb');
            await breadcrumbs('Rule teardown');
        });

        beforeEach(async () => {
            console.log('Scenario setup breadcrumb');
            await breadcrumbs('Scenario setup');
        });

        afterEach(async () => {
            console.log('Scenario teardown breadcrumb');
            await breadcrumbs('Scenario teardown');
        });

        it('Passing scenario', async () => {
            console.log('Passing scenario breadcrumb');
            await breadcrumbs('Passing scenario');
        });

        it('Skipped scenario', async (context) => {
            console.log('Skipped scenario breadcrumb');
            await breadcrumbs('Skipped scenario');
            context.skip();
        });

        it('Blocked scenario', async () => {
            console.log('Blocked scenario breadcrumb');
            await breadcrumbs('Blocked scenario');
            throw new Error('Deliberate setup failure');
        });

        it('Failing scenario', async () => {
            console.log('Failing scenario breadcrumb');
            await breadcrumbs('Failing scenario');
            throw new Error('Deliberate failure');
        });

        it.todo('Unimplemented scenario');

        describe('Parameterised scenario', () => {
            it('example 1', async () => {
                console.log('Parameterised scenario breadcrumb 1');
                await breadcrumbs('Parameterised scenario 1');
            });
            it('example 2', async () => {
                console.log('Parameterised scenario breadcrumb 2');
                await breadcrumbs('Parameterised scenario 2');
            });
            it('example 3', async () => {
                console.log('Parameterised scenario breadcrumb 3');
                await breadcrumbs('Parameterised scenario 3');
            });
            it('example 4', async () => {
                console.log('Parameterised scenario breadcrumb 4');
                await breadcrumbs('Parameterised scenario 4');
            });
            it('example 5', async () => {
                console.log('Parameterised scenario breadcrumb 5');
                await breadcrumbs('Parameterised scenario 5');
            });
        });
    });

    describe('Rule 4', () => {
        beforeAll(async () => {
            console.log('Rule setup breadcrumb');
            await breadcrumbs('Rule setup');
        });

        afterAll(async () => {
            console.log('Rule teardown breadcrumb');
            await breadcrumbs('Rule teardown');
        });

        beforeEach(async () => {
            console.log('Scenario setup breadcrumb');
            await breadcrumbs('Scenario setup');
        });

        afterEach(async () => {
            console.log('Scenario teardown breadcrumb');
            await breadcrumbs('Scenario teardown');
        });

        it('Passing scenario', async () => {
            console.log('Passing scenario breadcrumb');
            await breadcrumbs('Passing scenario');
        });

        it('Skipped scenario', async (context) => {
            console.log('Skipped scenario breadcrumb');
            await breadcrumbs('Skipped scenario');
            context.skip();
        });

        it('Blocked scenario', async () => {
            console.log('Blocked scenario breadcrumb');
            await breadcrumbs('Blocked scenario');
            throw new Error('Deliberate setup failure');
        });

        it('Failing scenario', async () => {
            console.log('Failing scenario breadcrumb');
            await breadcrumbs('Failing scenario');
            throw new Error('Deliberate failure');
        });

        it.todo('Unimplemented scenario');

        describe('Parameterised scenario', () => {
            it('example 1', async () => {
                console.log('Parameterised scenario breadcrumb 1');
                await breadcrumbs('Parameterised scenario 1');
            });
            it('example 2', async () => {
                console.log('Parameterised scenario breadcrumb 2');
                await breadcrumbs('Parameterised scenario 2');
            });
            it('example 3', async () => {
                console.log('Parameterised scenario breadcrumb 3');
                await breadcrumbs('Parameterised scenario 3');
            });
            it('example 4', async () => {
                console.log('Parameterised scenario breadcrumb 4');
                await breadcrumbs('Parameterised scenario 4');
            });
            it('example 5', async () => {
                console.log('Parameterised scenario breadcrumb 5');
                await breadcrumbs('Parameterised scenario 5');
            });
        });
    });

    describe('Rule 5', () => {
        beforeAll(async () => {
            console.log('Rule setup breadcrumb');
            await breadcrumbs('Rule setup');
        });

        afterAll(async () => {
            console.log('Rule teardown breadcrumb');
            await breadcrumbs('Rule teardown');
        });

        beforeEach(async () => {
            console.log('Scenario setup breadcrumb');
            await breadcrumbs('Scenario setup');
        });

        afterEach(async () => {
            console.log('Scenario teardown breadcrumb');
            await breadcrumbs('Scenario teardown');
        });

        it('Passing scenario', async () => {
            console.log('Passing scenario breadcrumb');
            await breadcrumbs('Passing scenario');
        });

        it('Skipped scenario', async (context) => {
            console.log('Skipped scenario breadcrumb');
            await breadcrumbs('Skipped scenario');
            context.skip();
        });

        it('Blocked scenario', async () => {
            console.log('Blocked scenario breadcrumb');
            await breadcrumbs('Blocked scenario');
            throw new Error('Deliberate setup failure');
        });

        it('Failing scenario', async () => {
            console.log('Failing scenario breadcrumb');
            await breadcrumbs('Failing scenario');
            throw new Error('Deliberate failure');
        });

        it.todo('Unimplemented scenario');

        describe('Parameterised scenario', () => {
            it('example 1', async () => {
                console.log('Parameterised scenario breadcrumb 1');
                await breadcrumbs('Parameterised scenario 1');
            });
            it('example 2', async () => {
                console.log('Parameterised scenario breadcrumb 2');
                await breadcrumbs('Parameterised scenario 2');
            });
            it('example 3', async () => {
                console.log('Parameterised scenario breadcrumb 3');
                await breadcrumbs('Parameterised scenario 3');
            });
            it('example 4', async () => {
                console.log('Parameterised scenario breadcrumb 4');
                await breadcrumbs('Parameterised scenario 4');
            });
            it('example 5', async () => {
                console.log('Parameterised scenario breadcrumb 5');
                await breadcrumbs('Parameterised scenario 5');
            });
        });
    });

    describe('Rule 6', () => {
        beforeAll(async () => {
            console.log('Rule setup breadcrumb');
            await breadcrumbs('Rule setup');
        });

        afterAll(async () => {
            console.log('Rule teardown breadcrumb');
            await breadcrumbs('Rule teardown');
        });

        beforeEach(async () => {
            console.log('Scenario setup breadcrumb');
            await breadcrumbs('Scenario setup');
        });

        afterEach(async () => {
            console.log('Scenario teardown breadcrumb');
            await breadcrumbs('Scenario teardown');
        });

        it('Passing scenario', async () => {
            console.log('Passing scenario breadcrumb');
            await breadcrumbs('Passing scenario');
        });

        it('Skipped scenario', async (context) => {
            console.log('Skipped scenario breadcrumb');
            await breadcrumbs('Skipped scenario');
            context.skip();
        });

        it('Blocked scenario', async () => {
            console.log('Blocked scenario breadcrumb');
            await breadcrumbs('Blocked scenario');
            throw new Error('Deliberate setup failure');
        });

        it('Failing scenario', async () => {
            console.log('Failing scenario breadcrumb');
            await breadcrumbs('Failing scenario');
            throw new Error('Deliberate failure');
        });

        it.todo('Unimplemented scenario');

        describe('Parameterised scenario', () => {
            it('example 1', async () => {
                console.log('Parameterised scenario breadcrumb 1');
                await breadcrumbs('Parameterised scenario 1');
            });
            it('example 2', async () => {
                console.log('Parameterised scenario breadcrumb 2');
                await breadcrumbs('Parameterised scenario 2');
            });
            it('example 3', async () => {
                console.log('Parameterised scenario breadcrumb 3');
                await breadcrumbs('Parameterised scenario 3');
            });
            it('example 4', async () => {
                console.log('Parameterised scenario breadcrumb 4');
                await breadcrumbs('Parameterised scenario 4');
            });
            it('example 5', async () => {
                console.log('Parameterised scenario breadcrumb 5');
                await breadcrumbs('Parameterised scenario 5');
            });
        });
    });

    describe('Rule 7', () => {
        beforeAll(async () => {
            console.log('Rule setup breadcrumb');
            await breadcrumbs('Rule setup');
        });

        afterAll(async () => {
            console.log('Rule teardown breadcrumb');
            await breadcrumbs('Rule teardown');
        });

        beforeEach(async () => {
            console.log('Scenario setup breadcrumb');
            await breadcrumbs('Scenario setup');
        });

        afterEach(async () => {
            console.log('Scenario teardown breadcrumb');
            await breadcrumbs('Scenario teardown');
        });

        it('Passing scenario', async () => {
            console.log('Passing scenario breadcrumb');
            await breadcrumbs('Passing scenario');
        });

        it('Skipped scenario', async (context) => {
            console.log('Skipped scenario breadcrumb');
            await breadcrumbs('Skipped scenario');
            context.skip();
        });

        it('Blocked scenario', async () => {
            console.log('Blocked scenario breadcrumb');
            await breadcrumbs('Blocked scenario');
            throw new Error('Deliberate setup failure');
        });

        it('Failing scenario', async () => {
            console.log('Failing scenario breadcrumb');
            await breadcrumbs('Failing scenario');
            throw new Error('Deliberate failure');
        });

        it.todo('Unimplemented scenario');

        describe('Parameterised scenario', () => {
            it('example 1', async () => {
                console.log('Parameterised scenario breadcrumb 1');
                await breadcrumbs('Parameterised scenario 1');
            });
            it('example 2', async () => {
                console.log('Parameterised scenario breadcrumb 2');
                await breadcrumbs('Parameterised scenario 2');
            });
            it('example 3', async () => {
                console.log('Parameterised scenario breadcrumb 3');
                await breadcrumbs('Parameterised scenario 3');
            });
            it('example 4', async () => {
                console.log('Parameterised scenario breadcrumb 4');
                await breadcrumbs('Parameterised scenario 4');
            });
            it('example 5', async () => {
                console.log('Parameterised scenario breadcrumb 5');
                await breadcrumbs('Parameterised scenario 5');
            });
        });
    });

    describe('Rule 8', () => {
        beforeAll(async () => {
            console.log('Rule setup breadcrumb');
            await breadcrumbs('Rule setup');
        });

        afterAll(async () => {
            console.log('Rule teardown breadcrumb');
            await breadcrumbs('Rule teardown');
        });

        beforeEach(async () => {
            console.log('Scenario setup breadcrumb');
            await breadcrumbs('Scenario setup');
        });

        afterEach(async () => {
            console.log('Scenario teardown breadcrumb');
            await breadcrumbs('Scenario teardown');
        });

        it('Passing scenario', async () => {
            console.log('Passing scenario breadcrumb');
            await breadcrumbs('Passing scenario');
        });

        it('Skipped scenario', async (context) => {
            console.log('Skipped scenario breadcrumb');
            await breadcrumbs('Skipped scenario');
            context.skip();
        });

        it('Blocked scenario', async () => {
            console.log('Blocked scenario breadcrumb');
            await breadcrumbs('Blocked scenario');
            throw new Error('Deliberate setup failure');
        });

        it('Failing scenario', async () => {
            console.log('Failing scenario breadcrumb');
            await breadcrumbs('Failing scenario');
            throw new Error('Deliberate failure');
        });

        it.todo('Unimplemented scenario');

        describe('Parameterised scenario', () => {
            it('example 1', async () => {
                console.log('Parameterised scenario breadcrumb 1');
                await breadcrumbs('Parameterised scenario 1');
            });
            it('example 2', async () => {
                console.log('Parameterised scenario breadcrumb 2');
                await breadcrumbs('Parameterised scenario 2');
            });
            it('example 3', async () => {
                console.log('Parameterised scenario breadcrumb 3');
                await breadcrumbs('Parameterised scenario 3');
            });
            it('example 4', async () => {
                console.log('Parameterised scenario breadcrumb 4');
                await breadcrumbs('Parameterised scenario 4');
            });
            it('example 5', async () => {
                console.log('Parameterised scenario breadcrumb 5');
                await breadcrumbs('Parameterised scenario 5');
            });
        });
    });

    describe('Rule 9', () => {
        beforeEach(async () => {
            console.log('Scenario setup breadcrumb');
            await breadcrumbs('Scenario setup');
            throw new Error('Deliberate hook failure');
        });

        it('Passing scenario', async () => {
            console.log('Passing scenario breadcrumb');
            await breadcrumbs('Passing scenario');
        });

        it('Skipped scenario', async (context) => {
            console.log('Skipped scenario breadcrumb');
            await breadcrumbs('Skipped scenario');
            context.skip();
        });

        it('Blocked scenario', async () => {
            console.log('Blocked scenario breadcrumb');
            await breadcrumbs('Blocked scenario');
            throw new Error('Deliberate setup failure');
        });

        it('Failing scenario', async () => {
            console.log('Failing scenario breadcrumb');
            await breadcrumbs('Failing scenario');
            throw new Error('Deliberate failure');
        });

        it.todo('Unimplemented scenario');

        describe('Parameterised scenario', () => {
            it('example 1', async () => {
                console.log('Parameterised scenario breadcrumb 1');
                await breadcrumbs('Parameterised scenario 1');
            });
            it('example 2', async () => {
                console.log('Parameterised scenario breadcrumb 2');
                await breadcrumbs('Parameterised scenario 2');
            });
            it('example 3', async () => {
                console.log('Parameterised scenario breadcrumb 3');
                await breadcrumbs('Parameterised scenario 3');
            });
            it('example 4', async () => {
                console.log('Parameterised scenario breadcrumb 4');
                await breadcrumbs('Parameterised scenario 4');
            });
            it('example 5', async () => {
                console.log('Parameterised scenario breadcrumb 5');
                await breadcrumbs('Parameterised scenario 5');
            });
        });
    });
});
