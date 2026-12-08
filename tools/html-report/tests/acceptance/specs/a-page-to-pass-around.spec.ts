import * as fs from 'node:fs';
import * as http from 'node:http';
import * as os from 'node:os';
import * as path from 'node:path';
import { expect } from 'chai';
import { acceptanceReport } from '#exempla';
import { htmlReport } from '../../../src/index.ts';
import { RUN_START, launchSituation } from '../support/launch.ts';
import { useEngines } from '../support/engines.ts';
import { anchorFor } from '../support/ui-model/html-report-page.ts';
import type { Coordinates } from '../support/ui-model/html-report-page.ts';

describe('HTML Report - A Page to Pass Around', () => {
    const { onEveryEngine } = useEngines();

    let outputDir: string;
    let recordFile: string;

    beforeEach(() => {
        outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-'));
        recordFile = path.join(outputDir, 'record.jsonl');
    });

    afterEach(() => {
        fs.rmSync(outputDir, { recursive: true, force: true });
    });

    describe('One call returns the whole page', () => {
        it('Rendering a run\'s report', async () => {
            await launchSituation('bare-run', recordFile);
            const report = acceptanceReport(recordFile);
            const workingDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-cwd-'));
            const suiteDirectory = process.cwd();

            let html: string;

            try {
                process.chdir(workingDirectory);
                html = htmlReport(report);
            }
            finally {
                process.chdir(suiteDirectory);
            }

            try {
                expect(html, 'The call should return the page as a string').to.be.a('string');
                expect(fs.readdirSync(workingDirectory), 'No file should be written to the working directory').to.deep.equal([]);
                expect(fs.readdirSync(outputDir), 'No file should be written beside the record').to.deep.equal(['record.jsonl']);
            }
            finally {
                fs.rmSync(workingDirectory, { recursive: true, force: true });
            }

            await onEveryEngine(html, async (page) => {
                await page.shouldBeACompleteDocument();
                await page.feature('HTML Report Bare Run').status.shouldRead('passed');
            });
        });
    });

    describe('The page needs nothing beyond its own file', () => {
        it('Page opened from disk', async () => {
            await launchSituation('folds', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));
            const server = http.createServer((_request, response) => response.writeHead(200, { 'content-type': 'text/html' }).end(html));
            await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
            const { port } = server.address() as { port: number };

            try {
                await onEveryEngine(html, async (fromDisk, engine) => {
                    await fromDisk.shouldRequestNothingBeyondItsFile();
                    await fromDisk.shouldReadAs(await engine.open(`http://127.0.0.1:${port}/`));
                });
            }
            finally {
                await new Promise((resolve) => server.close(resolve));
            }
        });
    });

    describe('The report\'s text reads as written, never as markup', () => {
        it('Markup in the report\'s text', async () => {
            await launchSituation('markup', recordFile, { env: { EXEMPLA_CONFIG: 'configurations/markup.ts' } });
            const html = htmlReport(acceptanceReport(recordFile));
            const markup = (site: string): string => `"'><img src=x onerror="window.injected='${site}'"><b>${site}</b>`;
            // A sample of the texts the report carries, each written by the fixture with its own site in its markup.
            const sites = ['feature name', 'feature description', 'rule name', 'scenario name', 'step text', 'data table cell', 'doc string', 'examples cell', 'log message', 'error message', 'span label', 'skip reason'];
            // These show as JSON, whose strings escape the markup's quotes.
            const jsonSites = ['log detail', 'metadata'];

            await onEveryEngine(html, async (page) => {
                await page.unfoldEverything();

                for (const site of sites) {
                    await page.shouldReadAsWritten(markup(site));
                    await page.shouldRenderNoMarkupHolding(site);
                }

                for (const site of jsonSites) {
                    await page.shouldReadAsWritten(JSON.stringify(markup(site)));
                    await page.shouldRenderNoMarkupHolding(site);
                }
                await page.shouldReadAsWritten('@<b>tag</b>');
                await page.shouldRenderNoMarkupHolding('tag');
                await page.shouldRunNoInjectedScript();
            });
        });
    });

    describe('Entries have anchors built from their coordinates', () => {
        const feature = 'HTML Report Anchors';

        describe('Link to an entry', () => {
            const rows: { name: string; coordinates: Coordinates }[] = [
                { name: 'a feature', coordinates: { feature } },
                { name: 'a rule', coordinates: { feature, rule: 'A rule' } },
                { name: 'a scenario outside any rule', coordinates: { feature, scenario: 'A scenario outside any rule' } },
                { name: 'a scenario under a rule', coordinates: { feature, rule: 'A rule', scenario: 'A scenario under a rule' } },
                { name: 'an example', coordinates: { feature, rule: 'A rule', scenario: 'A parameterised scenario', example: 'only example' } },
            ];

            rows.forEach(({ name, coordinates }) => {
                it(name, async () => {
                    await launchSituation('anchors', recordFile);
                    const html = htmlReport(acceptanceReport(recordFile));

                    await onEveryEngine(html, async (page) => {
                        const entry = page.entryAt(coordinates);

                        await entry.shouldBeTheLinkTarget();
                        await entry.shouldBeShown();
                        await entry.shouldBeInView();
                    }, { fragment: anchorFor(coordinates) });
                });
            });
        });

        it('Linked scenario\'s steps', async () => {
            const coordinates = { feature, rule: 'A rule', scenario: 'Filler claim 13' };
            await launchSituation('anchors', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const scenario = page.feature(feature).rule('A rule').scenario('Filler claim 13');

                await scenario.fold.shouldBeUnfolded();
                await scenario.steps.shouldAllBeShown();
            }, { fragment: anchorFor(coordinates) });
        });

        it('Coordinates a URL fragment escapes', async () => {
            const coordinates = { feature: 'HTML Report Escaped Coordinates', scenario: 'Café «crème» #1: 50% off & more / now?' };
            await launchSituation('escaped-coordinates', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const entry = page.entryAt(coordinates);

                await entry.shouldBeTheLinkTarget();
                await entry.shouldBeInView();
            }, { fragment: anchorFor(coordinates) });
        });

        describe('Rule and scenario sharing a name', () => {
            const sharing = 'HTML Report Shared Name';
            const rows: { name: string; coordinates: Coordinates }[] = [
                { name: 'the rule', coordinates: { feature: sharing, rule: 'Shared name' } },
                { name: 'the scenario', coordinates: { feature: sharing, scenario: 'Shared name' } },
            ];

            rows.forEach(({ name, coordinates }) => {
                it(name, async () => {
                    await launchSituation('shared-name', recordFile);
                    const html = htmlReport(acceptanceReport(recordFile));

                    await onEveryEngine(html, async (page) => {
                        const entry = page.entryAt(coordinates);

                        await entry.shouldBeTheLinkTarget();
                        await entry.shouldBeInView();
                    }, { fragment: anchorFor(coordinates) });
                });
            });
        });
    });

    describe('Entries link to themselves', () => {
        type Linked = 'feature' | 'rule' | 'scenario';
        const feature = 'HTML Report Anchors';
        const rows: { name: string; entry: Linked; coordinates: Coordinates }[] = [
            { name: 'a feature', entry: 'feature', coordinates: { feature } },
            { name: 'a rule', entry: 'rule', coordinates: { feature, rule: 'A rule' } },
            { name: 'a scenario', entry: 'scenario', coordinates: { feature, rule: 'A rule', scenario: 'A scenario under a rule' } },
        ];

        describe('Link beside an entry\'s name', () => {
            rows.forEach(({ name, entry, coordinates }) => {
                it(name, async () => {
                    await launchSituation('anchors', recordFile);
                    const html = htmlReport(acceptanceReport(recordFile));

                    await onEveryEngine(html, async (page) => {
                        const onPage = page.feature(feature);
                        await onPage.unfold();
                        await onPage.rule('A rule').unfold();
                        const linked = { feature: onPage, rule: onPage.rule('A rule'), scenario: onPage.rule('A rule').scenario('A scenario under a rule') }[entry];
                        await linked.link.follow();

                        await page.shouldBeAt(anchorFor(coordinates));
                        await page.entryAt(coordinates).shouldBeScrolledTo();
                    });
                });
            });
        });
    });

    describe('Instants read in UTC wherever the page is rendered or opened', () => {
        it('Page rendered and opened away from UTC', async () => {
            await launchSituation('bare-run', recordFile, { clock: true });
            const report = acceptanceReport(recordFile);
            const zone = process.env.TZ;

            let html: string;

            try {
                process.env.TZ = 'Pacific/Chatham';
                html = htmlReport(report);
            }
            finally {
                if (zone === undefined) {
                    delete process.env.TZ;
                }
                else {
                    process.env.TZ = zone;
                }
            }

            await onEveryEngine(html, async (page) => {
                await page.unfoldEverything();

                await page.run.start.shouldReadInstant(RUN_START);
                await page.shouldReadEveryInstantInUtc();
            }, { context: { timezoneId: 'America/Los_Angeles' } });
        });
    });
});
