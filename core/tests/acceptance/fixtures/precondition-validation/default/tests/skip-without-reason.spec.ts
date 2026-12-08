import { feature } from '#exempla';
import { logger } from '#utils/logger';
import { getDriver } from '../../../../../../../adapters/driver/src/process-driver.ts';
import { nativeArguments } from '../../../support/test-context.ts';

feature('skip-without-reason', ({ scenario }) => {
    scenario('Framework skip without a reason', async function (this: unknown, { given }) {
        getDriver().skip(nativeArguments(this, arguments));
        given.met();
        logger.info('post-skip-breadcrumb');
    });
});
