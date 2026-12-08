import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { expect } from 'chai';
import { acceptanceReport } from '#exempla';
import type { AcceptanceReport } from '#exempla';
import { htmlReport } from '../../../src/index.ts';
import { RUN_START, launchSituation } from '../support/launch.ts';
import { useEngines } from '../support/engines.ts';
import type { Count, Fold } from '../support/ui-model/elements.ts';
import type { HtmlReportPage } from '../support/ui-model/html-report-page.ts';

describe('HTML Report - Requirements, Annotated', () => {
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

    const STATUSES = ['failed', 'inconclusive', 'unstable', 'blocked', 'passed', 'skipped', 'unbound', 'unimplemented'];

    // The run's counts as the page lists them: each status a scenario carries, most severe first.
    const counting = (carried: Record<string, number>): Count[] => STATUSES.filter((status) => status in carried).map((status) => ({ status, count: carried[status] }));

    const launchEveryStatus = async (): Promise<AcceptanceReport> => {
        const project = 'tools/html-report/tests/acceptance/fixtures/every-status';
        await launchSituation('every-status', recordFile, { project, tests: ['tests/every-status/statuses.spec.ts'] });
        const report = acceptanceReport(recordFile);

        const scenarios = report.features.flatMap((feature) => [...feature.scenarios, ...feature.rules.flatMap((rule) => rule.scenarios)]);
        expect(new Set(scenarios.map((scenario) => scenario.status)), 'The run\'s scenarios should between them carry every status').to.have.keys(...STATUSES);

        return report;
    };

    describe('The page opens on the run', () => {
        it('Run of a specification', async () => {
            await launchSituation('run-of-a-specification', recordFile, { clock: true, env: { TAG_EXPRESSION: 'not @wip', EXEMPLA_CONFIG: 'configurations/with-metadata.ts' } });
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                await page.run.shouldBeInView();
                await page.run.start.shouldReadInstant(RUN_START);
                await page.run.tagExpression.shouldRead('not @wip');
                await page.run.metadata.shouldHoldJson({ environment: 'staging', build: { number: 412, branch: 'main' } });
                await page.run.status.shouldRead('passed');
                await page.run.counts.shouldCount(counting({ passed: 2, unimplemented: 1 }));
                await page.shouldBeTitled('Acceptance Report · passed · 2026-04-13 10:00 UTC');
            });
        });

        it('Run with no tag expression or metadata', async () => {
            await launchSituation('bare-run', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                await page.run.tagExpression.shouldShowNone();
                await page.run.metadata.shouldShowNone();
            });
        });
    });

    describe('The page\'s bar stays in view as the page scrolls', () => {
        it('Page scrolled to its end', async () => {
            await launchSituation('folds', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                await page.unfoldEveryFeatureAndRule();
                await page.shouldBeLongerThanTheWindow();

                await page.scrollToEnd();

                await page.bar.shouldBeInView();
            }, { context: { viewport: { width: 1280, height: 400 } } });
        });
    });

    describe('Every entry shows its status by name', () => {
        it('Entries of every status', async () => {
            const report = await launchEveryStatus();
            const html = htmlReport(report);

            await onEveryEngine(html, async (page) => {
                await page.unfoldEveryFeatureAndRule();

                for (const feature of report.features) {
                    const featureOnPage = page.feature(feature.name);
                    await featureOnPage.status.shouldRead(feature.status);

                    for (const holder of [feature, ...feature.rules]) {
                        const holderOnPage = holder === feature ? featureOnPage : featureOnPage.rule(holder.name);
                        await holderOnPage.status.shouldRead(holder.status);

                        for (const scenario of holder.scenarios) {
                            const scenarioOnPage = holderOnPage.scenario(scenario.name);
                            await scenarioOnPage.status.shouldRead(scenario.status);

                            for (const example of 'examples' in scenario ? scenario.examples.flatMap((section) => section.examples) : []) {
                                await scenarioOnPage.example(example.name).status.shouldRead(example.status);
                            }
                        }
                    }
                }
            });
        });
    });

    describe('Every status says what it means', () => {
        it('Status hovered over', async () => {
            // The run's counts list only the statuses its scenarios carry, so the run carries every one.
            const html = htmlReport(await launchEveryStatus());
            // The acceptance report's reference, word for word (docs/reference/acceptance-report.md).
            const meanings: Record<string, string> = {
                failed: 'The claim was shown broken',
                inconclusive: 'The claim has no answer: a test began and did not conclude, never ran, or its file\'s binding failed',
                unstable: 'The claim held in some executions and not others',
                blocked: 'The claim could not be exercised: setup threw before the precondition was met',
                passed: 'The claim was demonstrated',
                skipped: 'The claim was declined by the test: a declared unmet precondition',
                unbound: 'The claim has a test file the run bound nothing from',
                unimplemented: 'The claim has no test',
            };

            await onEveryEngine(html, async (page) => {
                for (const status of STATUSES) {
                    await page.run.countedStatus(status).shouldExplain(meanings[status]);
                }

                await page.run.status.shouldExplain(meanings.failed);
                await page.feature('HTML Report Unbound').status.shouldExplain(meanings.unbound);
            });
        });
    });

    describe('The run counts its scenarios by status', () => {
        it('Scenarios of several statuses', async () => {
            await launchSituation('several-statuses', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                await page.run.counts.shouldCount(counting({ failed: 1, passed: 2, skipped: 1 }));
            });
        });

        it('Feature with scenarios inside and outside rules', async () => {
            await launchSituation('inside-and-outside-rules', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                await page.run.counts.shouldCount(counting({ failed: 1, passed: 3, skipped: 1 }));
            });
        });

        it('Run across several features', async () => {
            await launchSituation('several-features', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                await page.run.counts.shouldCount(counting({ failed: 1, passed: 3 }));
            });
        });

        it('Parameterised scenario', async () => {
            await launchSituation('parameterised-under-a-rule', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                // The run holds a passing plain scenario beside the parameterised one, whose examples roll up to failed.
                await page.run.counts.shouldCount(counting({ failed: 1, passed: 1 }));
            });
        });
    });

    describe('Elements follow the specification\'s order', () => {
        it('Several features', async () => {
            await launchSituation('several-features', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                await page.featureNames.shouldList(['HTML Report First Feature', 'HTML Report Second Feature']);
            });
        });

        it('Feature of scenarios', async () => {
            await launchSituation('steps', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Steps');
                await feature.unfold();

                await feature.scenarioNames.shouldList(['Customer pays with a saved card', 'Basket keeps its items']);
                await feature.scenario('Customer pays with a saved card').steps.shouldRead([
                    { keyword: 'Given', text: 'a customer with a saved card' },
                    { keyword: 'And', text: 'an order awaiting payment' },
                    { keyword: 'When', text: 'the customer pays for the order' },
                    { keyword: 'But', text: 'the card issuer is slow to respond' },
                    { keyword: 'Then', text: 'the order is paid' },
                    { keyword: 'And', text: 'the customer is sent a receipt' },
                ]);
                await feature.scenario('Basket keeps its items').steps.shouldRead([
                    { keyword: 'Given', text: 'a customer has items in the basket' },
                    { keyword: 'When', text: 'the customer signs out' },
                    { keyword: 'And', text: 'the customer signs back in' },
                    { keyword: 'Then', text: 'the basket holds the same items' },
                    { keyword: 'But', text: 'the items\' prices are refreshed' },
                ]);
            });
        });

        it('Feature with a Background', async () => {
            await launchSituation('feature-background', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Feature Background');
                await feature.unfold();

                await feature.shouldReadPartsInOrder(['background', 'scenario', 'scenario']);
            });
        });

        it('Feature with rules', async () => {
            await launchSituation('rules', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Rules');
                await feature.unfold();
                const saved = feature.rule('Saved cards are offered first');
                const shipping = feature.rule('Orders ship once paid');
                await saved.unfold();
                await shipping.unfold();

                await feature.shouldReadPartsInOrder(['scenario', 'scenario', 'rule', 'rule']);
                await feature.scenarioNames.shouldList(['Visitor browses the catalogue', 'Customer views the basket']);
                await feature.ruleNames.shouldList(['Saved cards are offered first', 'Orders ship once paid']);
                await saved.scenarioNames.shouldList(['Customer pays with a saved card', 'Customer adds a card']);
                await shipping.scenarioNames.shouldList(['Paid order ships', 'Order awaits payment']);
            });
        });

        it('Rule with a Background', async () => {
            await launchSituation('rule-background', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Rule Background');
                await feature.unfold();
                const rule = feature.rule('Saved cards are offered first');
                await rule.unfold();

                await rule.shouldReadPartsInOrder(['background', 'scenario', 'scenario']);
            });
        });

        it('Parameterised scenario with several Examples sections', async () => {
            await launchSituation('examples-sections', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Examples Sections');
                await feature.unfold();
                const scenario = feature.scenario('Order is charged in its currency');

                await scenario.sectionNames.shouldList(['Eurozone', 'Elsewhere']);
                await scenario.section(0).exampleNames.shouldList(['euro', 'cent']);
                await scenario.section(1).exampleNames.shouldList(['sterling', 'penny']);
            });
        });
    });

    describe('Gherkin content reads as written', () => {
        it('Feature of scenarios', async () => {
            await launchSituation('steps', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Steps');
                await feature.unfold();
                const paying = feature.scenario('Customer pays with a saved card');
                const basket = feature.scenario('Basket keeps its items');

                await feature.keyword.shouldRead('Feature');
                await paying.keyword.shouldRead('Scenario');
                await basket.keyword.shouldRead('Scenario');
                await paying.steps.shouldRead([
                    { keyword: 'Given', text: 'a customer with a saved card' },
                    { keyword: 'And', text: 'an order awaiting payment' },
                    { keyword: 'When', text: 'the customer pays for the order' },
                    { keyword: 'But', text: 'the card issuer is slow to respond' },
                    { keyword: 'Then', text: 'the order is paid' },
                    { keyword: 'And', text: 'the customer is sent a receipt' },
                ]);
                await basket.steps.shouldRead([
                    { keyword: 'Given', text: 'a customer has items in the basket' },
                    { keyword: 'When', text: 'the customer signs out' },
                    { keyword: 'And', text: 'the customer signs back in' },
                    { keyword: 'Then', text: 'the basket holds the same items' },
                    { keyword: 'But', text: 'the items\' prices are refreshed' },
                ]);
            });
        });

        it('Feature with a Background', async () => {
            await launchSituation('feature-background', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Feature Background');
                await feature.unfold();

                await feature.background.keyword.shouldRead('Background');
                await feature.background.backgroundName.shouldRead('A signed-in customer');
                await feature.background.description.shouldRead('Every scenario starts signed in.');
                await feature.background.steps.shouldRead([
                    { keyword: 'Given', text: 'a customer is signed in' },
                    { keyword: 'And', text: 'the customer\'s basket is empty' },
                ]);
            });
        });

        it('Feature with rules', async () => {
            await launchSituation('rules', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Rules');
                await feature.unfold();
                const saved = feature.rule('Saved cards are offered first');
                const shipping = feature.rule('Orders ship once paid');
                await saved.unfold();
                await shipping.unfold();

                await saved.keyword.shouldRead('Rule');
                await shipping.keyword.shouldRead('Rule');
            });
        });

        it('Rule with a Background', async () => {
            await launchSituation('rule-background', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Rule Background');
                await feature.unfold();
                const rule = feature.rule('Saved cards are offered first');
                await rule.unfold();

                await rule.background.keyword.shouldRead('Background');
                await rule.background.backgroundName.shouldRead('A saved card');
                await rule.background.description.shouldRead('The customer has paid before.');
                await rule.background.steps.shouldRead([
                    { keyword: 'Given', text: 'the customer has a saved card' },
                    { keyword: 'And', text: 'the card has not expired' },
                ]);
            });
        });

        it('Parameterised scenario', async () => {
            await launchSituation('examples-sections', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Examples Sections');
                await feature.unfold();
                const scenario = feature.scenario('Order is charged in its currency');
                const section = scenario.section(0);

                await scenario.steps.shouldRead([
                    { keyword: 'Given', text: 'an order of <an amount> in <a currency>' },
                    { keyword: 'Then', text: 'the customer is charged <the charge>' },
                ]);
                await section.keyword.shouldRead('Examples');
                await section.sectionName.shouldRead('Eurozone');
                await section.header.shouldList(['a currency', 'an amount', 'the charge']);
                await section.example('euro').cells.shouldList(['euro', '10', '€10.00']);
                await section.example('cent').cells.shouldList(['cent', '0.5', '€0.50']);
            });
        });

        it('Step with a data table', async () => {
            await launchSituation('step-arguments', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Step Arguments');
                await feature.unfold();
                const { dataTable } = feature.scenario('Accounts sign in').steps.step(0);

                await dataTable.shouldHaveRows([
                    ['email', 'role'],
                    ['ada@example.com', 'admin'],
                    ['bob@example.com', 'viewer'],
                ]);
                await dataTable.shouldSetNoRowApartAsAHeader();
            });
        });

        it('Step with a doc string', async () => {
            await launchSituation('step-arguments', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Step Arguments');
                await feature.unfold();
                const step = feature.scenario('Accounts sign in').steps.step(2);

                await step.docString.shouldReadExactly('Welcome back\n  to your account');
                await step.docStringMediaType.shouldRead('text/plain');
            });
        });

        it('Doc string without a media type', async () => {
            await launchSituation('step-arguments', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Step Arguments');
                await feature.unfold();
                const step = feature.scenario('User is greeted').steps.step(0);

                await step.docString.shouldReadExactly('Welcome back');
                await step.docStringMediaType.shouldBeAbsent();
            });
        });

        it('Tagged and described elements', async () => {
            await launchSituation('described-elements', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Described Elements');
                await feature.unfold();
                const rule = feature.rule('Saved cards are offered first');
                await rule.unfold();
                const plain = rule.scenario('Customer pays with a saved card');
                const parameterised = rule.scenario('Customer pays in a currency');
                const section = parameterised.section(0);

                await feature.tags.shouldList(['@billing', '@smoke']);
                await feature.description.shouldReadExactly('Customers pay for their orders by card.\n  Saved cards are offered first.');
                await rule.tags.shouldList(['@cards']);
                await rule.description.shouldRead('A customer with no saved card enters one.');
                await plain.tags.shouldList(['@checkout']);
                await plain.description.shouldRead('The card on file is charged.');
                await parameterised.tags.shouldList(['@regional']);
                await parameterised.description.shouldRead('The order is charged in its currency.');
                await section.tags.shouldList(['@eurozone']);
                await section.description.shouldRead('Currencies of the eurozone members.');
            });
        });

        it('Feature written with alternative keywords', async () => {
            await launchSituation('element-keywords', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Element Keywords');
                await feature.unfold();
                const rule = feature.rule('A rule');
                await rule.unfold();

                await feature.keyword.shouldRead('Business Need');
                await feature.background.keyword.shouldRead('Background');
                await feature.scenario('An example').keyword.shouldRead('Example');
                await feature.scenario('A scenario template').keyword.shouldRead('Scenario Template');
                await feature.scenario('A scenario template').section(0).keyword.shouldRead('Scenarios');
                await rule.keyword.shouldRead('Rule');
                await rule.background.keyword.shouldRead('Background');
                await rule.scenario('A scenario outline').keyword.shouldRead('Scenario Outline');
                await rule.scenario('A scenario outline').section(0).keyword.shouldRead('Examples');
            });
        });
    });

    describe('Features and rules start folded', () => {
        it('Page as opened', async () => {
            const report = await launchEveryStatus();
            const html = htmlReport(report);

            await onEveryEngine(html, async (page) => {
                for (const feature of report.features) {
                    const onPage = page.feature(feature.name);

                    await onPage.shouldBeShown();
                    await onPage.fold.shouldBeFolded();
                    await onPage.status.shouldRead(feature.status);
                    await onPage.shouldShowNoGherkin();
                }
            });
        });

        it('Unfolded feature\'s rules', async () => {
            await launchSituation('inside-and-outside-rules', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Inside And Outside Rules');
                await feature.unfold();

                for (const [name, status] of [['First rule', 'passed'], ['Second rule', 'failed']]) {
                    const rule = feature.rule(name);

                    await rule.shouldBeShown();
                    await rule.fold.shouldBeFolded();
                    await rule.status.shouldRead(status);
                    await rule.shouldShowNoGherkin();
                }
            });
        });

        it('Unfolded feature', async () => {
            await launchSituation('folds', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Folds First');
                await feature.unfold();
                const rule = feature.rule('A rule');
                await rule.unfold();

                await rule.shouldBeShown();
                await feature.scenario('Failing claim outside any rule').shouldBeShown();
                await feature.scenario('Failing claim outside any rule').steps.shouldAllBeShown();
                await feature.scenario('Claim with no test').shouldBeShown();
                await rule.scenario('Passing claim in a rule').shouldBeShown();
                await rule.scenario('Parameterised claim in a rule').shouldBeShown();
            });
        });
    });

    describe('Unfolded entries fold from their own line', () => {
        it('Scenario as its feature unfolds', async () => {
            await launchSituation('folds', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Folds First');
                await feature.unfold();
                const scenario = feature.scenario('Failing claim outside any rule');

                await scenario.fold.shouldBeUnfolded();
                await scenario.steps.shouldAllBeShown();
            });
        });

        describe('Unfolded entry\'s line', () => {
            it('a feature', async () => {
                await launchSituation('folds', recordFile);
                const html = htmlReport(acceptanceReport(recordFile));

                await onEveryEngine(html, async (page) => {
                    const feature = page.feature('HTML Report Folds First');
                    await feature.unfold();
                    await feature.fold.fold();

                    await feature.status.shouldBeShown();
                    await feature.status.shouldRead('failed');
                    await feature.shouldShowNoGherkin();
                });
            });

            it('a rule', async () => {
                await launchSituation('folds', recordFile);
                const html = htmlReport(acceptanceReport(recordFile));

                await onEveryEngine(html, async (page) => {
                    const feature = page.feature('HTML Report Folds First');
                    await feature.unfold();
                    const rule = feature.rule('A rule');
                    await rule.unfold();
                    await rule.fold.fold();

                    await rule.status.shouldBeShown();
                    await rule.status.shouldRead('passed');
                    await rule.shouldShowNoGherkin();
                });
            });

            it('a scenario', async () => {
                await launchSituation('folds', recordFile);
                const html = htmlReport(acceptanceReport(recordFile));

                await onEveryEngine(html, async (page) => {
                    const feature = page.feature('HTML Report Folds First');
                    await feature.unfold();
                    const scenario = feature.scenario('Failing claim outside any rule');
                    await scenario.fold.fold();

                    await scenario.status.shouldBeShown();
                    await scenario.status.shouldRead('failed');
                    await scenario.steps.shouldBeHidden();
                });
            });
        });
    });

    describe('Details start folded beneath their entry', () => {
        it('Plain scenario', async () => {
            await launchSituation('folds', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Folds First');
                await feature.unfold();
                await feature.rule('A rule').unfold();
                const { details } = feature.rule('A rule').scenario('Passing claim in a rule');

                await details.shouldBeFolded();
                await details.shouldHideItsContent();
            });
        });

        it('Parameterised scenario', async () => {
            await launchSituation('folds', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Folds First');
                await feature.unfold();
                await feature.rule('A rule').unfold();
                const scenario = feature.rule('A rule').scenario('Parameterised claim in a rule');

                await scenario.example('euro').details.shouldBeFolded();
                await scenario.example('sterling').details.shouldBeFolded();
            });
        });

        it('Scenario with no execution', async () => {
            await launchSituation('folds', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Folds First');
                await feature.unfold();
                const scenario = feature.scenario('Claim with no test');

                await scenario.details.shouldBeAbsent();
                await scenario.noDetails.shouldBeMarked();
            });
        });
    });

    describe('A folded entry\'s information icon unfolds the entry along with its details', () => {
        type Entry = 'feature' | 'rule' | 'scenario';

        // Features and rules start folded, a rule within its unfolded feature; the scenario is folded by the reader first.
        const entryOf = async (page: HtmlReportPage, entry: Entry) => {
            const first = page.feature('HTML Report Folds First');

            if (entry === 'feature') {
                return first;
            }

            await first.unfold();

            if (entry === 'rule') {
                return first.rule('A rule');
            }

            await first.rule('A rule').unfold();
            const scenario = first.rule('A rule').scenario('Passing claim in a rule');
            await scenario.fold.fold();

            return scenario;
        };

        const rows: { name: string; entry: Entry }[] = [
            { name: 'a feature', entry: 'feature' },
            { name: 'a rule', entry: 'rule' },
            { name: 'a scenario', entry: 'scenario' },
        ];

        describe('Folded entry\'s line', () => {
            rows.forEach(({ name, entry }) => {
                it(name, async () => {
                    await launchSituation('folds', recordFile);
                    const html = htmlReport(acceptanceReport(recordFile));

                    await onEveryEngine(html, async (page) => {
                        const onPage = await entryOf(page, entry);
                        await onPage.fold.unfold();

                        await onPage.fold.shouldBeUnfolded();
                        await onPage.details.shouldBeFolded();
                    });
                });
            });
        });

        describe('Folded entry\'s information icon', () => {
            rows.forEach(({ name, entry }) => {
                it(name, async () => {
                    await launchSituation('folds', recordFile);
                    const html = htmlReport(acceptanceReport(recordFile));

                    await onEveryEngine(html, async (page) => {
                        const onPage = await entryOf(page, entry);
                        await onPage.detailsIcon.select();

                        await onPage.fold.shouldBeUnfolded();
                        await onPage.details.shouldBeUnfolded();
                        await onPage.details.shouldShowItsContent();
                        await page.shouldNotHaveMoved();
                    });
                });
            });
        });
    });

    describe('Headings follow the specification\'s structure', () => {
        it('Folded features', async () => {
            await launchSituation('folds', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                await page.run.shouldHeadThePage();
                await page.shouldHaveFeatureHeadingLevel('HTML Report Folds First', 2);
                await page.shouldHaveFeatureHeadingLevel('HTML Report Folds Second', 2);
            });
        });

        it('Unfolded feature\'s headings', async () => {
            await launchSituation('folds', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Folds First');
                await feature.unfold();
                const rule = feature.rule('A rule');
                await rule.unfold();

                await rule.shouldHaveHeadingLevel(3);
                await rule.scenario('Passing claim in a rule').shouldHaveHeadingLevel(4);
                await rule.scenario('Parameterised claim in a rule').shouldHaveHeadingLevel(4);
                await feature.scenario('Failing claim outside any rule').shouldHaveHeadingLevel(3);
            });
        });
    });

    describe('Every fold opens from the keyboard alone', () => {
        type FoldName = 'feature' | 'rule' | 'scenario' | 'scenario details' | 'example details' | 'run logs' | 'feature details' | 'rule details' | 'stack';

        const foldsOf = (page: HtmlReportPage): Record<FoldName, Fold> => {
            const feature = page.feature('HTML Report Folds First');
            const rule = feature.rule('A rule');
            const failing = feature.scenario('Failing claim outside any rule');

            return {
                feature: feature.fold,
                rule: rule.fold,
                scenario: failing.fold,
                'scenario details': failing.details,
                'example details': rule.scenario('Parameterised claim in a rule').example('euro').details,
                'run logs': page.runLogs,
                'feature details': feature.details,
                'rule details': rule.details,
                stack: failing.stopped.stack,
            };
        };

        // Each row opens its fold's ancestors first, by keyboard too, since a folded parent hides its folds. A scenario starts open, so the
        // reader folds it before unfolding it again.
        const rows: { name: string; opens: FoldName[]; folded?: FoldName }[] = [
            { name: 'a feature', opens: ['feature'] },
            { name: 'a rule', opens: ['feature', 'rule'] },
            { name: 'a folded scenario', opens: ['feature', 'scenario'], folded: 'scenario' },
            { name: 'a scenario\'s details', opens: ['feature', 'scenario details'] },
            { name: 'an example\'s details', opens: ['feature', 'rule', 'example details'] },
            { name: 'the run\'s logs', opens: ['run logs'] },
            { name: 'a feature\'s details', opens: ['feature', 'feature details'] },
            { name: 'a rule\'s details', opens: ['feature', 'rule', 'rule details'] },
            { name: 'an error\'s stack', opens: ['feature', 'stack'] },
        ];

        describe('Fold', () => {
            rows.forEach(({ name, opens, folded }) => {
                it(name, async () => {
                    await launchSituation('folds', recordFile);
                    const html = htmlReport(acceptanceReport(recordFile));

                    await onEveryEngine(html, async (page) => {
                        const folds = foldsOf(page);

                        for (const fold of opens) {
                            if (fold === folded) {
                                await folds[fold].fold();
                            }

                            await folds[fold].unfoldWithKeyboard();
                        }

                        await folds[opens[opens.length - 1]].shouldShowItsContent();
                    });
                });
            });
        });
    });
});
