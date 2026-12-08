import * as fs from 'node:fs';
import { feature } from '#exempla';

// Leaves the run's variables behind, as a shell that captured them would hold them.
const captureFile = process.env.RUN_VARIABLES_CAPTURE_FILE;

if (captureFile) {
    const runVariables = Object.entries(process.env).filter(([name]) => name.startsWith('EXEMPLA_'));
    fs.writeFileSync(captureFile, JSON.stringify(Object.fromEntries(runVariables)));
}

feature('finished-run', ({ scenario }) => {
    scenario('Scenario the finished run selected', async ({ given }) => {
        given.met();
    });

    scenario('Scenario the finished run filtered out', async ({ given }) => {
        given.met();
    });
});
