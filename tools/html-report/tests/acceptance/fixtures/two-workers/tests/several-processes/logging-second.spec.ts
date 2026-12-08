import * as fs from 'node:fs';
import * as path from 'node:path';
import { feature } from '#exempla';
import { logger } from '#utils/logger';
import { beforeAll } from '../../../../../../../../adapters/harness/src/hooks.ts';

const arrivals = process.env.ARRIVALS_DIRECTORY ?? '';

feature('logging-second', ({ scenario }) => {
    beforeAll(async () => {
        logger.info('second-file-first-breadcrumb');
        logger.info('second-file-second-breadcrumb');

        // Neither hook finishes until both files' hooks have logged, so the files cannot share a worker.
        // The project's timeout allows for a worker slow to start while this waits.
        fs.writeFileSync(path.join(arrivals, 'second'), '');

        while (fs.readdirSync(arrivals).length < 2) {
            await new Promise((resolve) => setTimeout(resolve, 10));
        }
    });

    scenario('A claim', async ({ given }) => {
        given.met();
    });
});
