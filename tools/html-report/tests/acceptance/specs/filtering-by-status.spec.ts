import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { expect } from 'chai';
import { acceptanceReport } from '#exempla';
import { htmlReport } from '../../../src/index.ts';
import { launchSituation } from '../support/launch.ts';
import { useEngines } from '../support/engines.ts';
import type { OpenOptions } from '../support/engines.ts';
import type { Count, FoldingControl, StatusSelector } from '../support/ui-model/elements.ts';
import type { Scenario } from '../support/ui-model/entries.ts';
import { anchorFor } from '../support/ui-model/html-report-page.ts';
import type { Coordinates, HtmlReportPage } from '../support/ui-model/html-report-page.ts';

describe('HTML Report - Filtering by Status', () => {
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

    const FIRST = 'HTML Report Filtering First';
    const SECOND = 'HTML Report Filtering Second';
    const FAILING = 'Failing claim outside any rule';
    const IN_FIRST_RULE = 'Passing claim in the first rule';
    const PARAMETERISED = 'Parameterised claim in the first rule';

    type Claim = Coordinates & { scenario: string; status: string };

    // Every scenario the run holds, with the status the run gives it. Most statuses lie in the first feature, and the second's passing
    // fillers make the page longer than a short window whenever `passed` is selected.
    const CLAIMS: Claim[] = [
        { feature: FIRST, scenario: FAILING, status: 'failed' },
        { feature: FIRST, scenario: 'Passing claim outside any rule', status: 'passed' },
        { feature: FIRST, scenario: 'Skipped claim outside any rule', status: 'skipped' },
        { feature: FIRST, rule: 'First rule', scenario: IN_FIRST_RULE, status: 'passed' },
        { feature: FIRST, rule: 'First rule', scenario: PARAMETERISED, status: 'failed' },
        { feature: FIRST, rule: 'Second rule', scenario: 'Blocked claim in the second rule', status: 'blocked' },
        { feature: SECOND, scenario: 'Claim with no test', status: 'unimplemented' },
        ...[1, 2, 3, 4, 5, 6].map((filler) => ({ feature: SECOND, scenario: `Passing filler claim ${filler}`, status: 'passed' })),
    ];

    const COUNTS: Count[] = [
        { status: 'failed', count: 2 },
        { status: 'blocked', count: 1 },
        { status: 'passed', count: 8 },
        { status: 'skipped', count: 1 },
        { status: 'unimplemented', count: 1 },
    ];

    const CARRIED = COUNTS.map(({ status }) => status);

    // A window short enough that the page scrolls to reach an entry.
    const SHORT_WINDOW: OpenOptions = { context: { viewport: { width: 1280, height: 400 } } };

    const launchFiltering = async (): Promise<string> => {
        await launchSituation('filtering', recordFile);
        const report = acceptanceReport(recordFile);

        const claims = report.features.flatMap((feature) => [
            ...feature.scenarios.map((scenario) => ({ feature: feature.name, scenario: scenario.name, status: scenario.status })),
            ...feature.rules.flatMap((rule) => rule.scenarios.map((scenario) => ({ feature: feature.name, rule: rule.name, scenario: scenario.name, status: scenario.status }))),
        ]);
        expect(claims, 'The run should give its scenarios the statuses the spec relies on').to.have.deep.members(CLAIMS);

        return htmlReport(report);
    };

    const scenarioOn = (page: HtmlReportPage, { feature, rule, scenario }: Claim): Scenario => {
        const onPage = page.feature(feature);

        return (rule ? onPage.rule(rule) : onPage).scenario(scenario);
    };

    const shouldShowOnlyScenariosWith = async (page: HtmlReportPage, statuses: string[]): Promise<void> => {
        for (const claim of CLAIMS) {
            if (statuses.includes(claim.status)) {
                await scenarioOn(page, claim).shouldBeShown();
            }
            else {
                await scenarioOn(page, claim).shouldShowNowhere();
            }
        }
    };

    const shouldUnfoldEveryScenarioWith = async (page: HtmlReportPage, statuses: string[]): Promise<void> => {
        for (const claim of CLAIMS.filter(({ status }) => statuses.includes(status))) {
            const feature = page.feature(claim.feature);
            await feature.fold.shouldBeUnfolded();

            if (claim.rule) {
                await feature.rule(claim.rule).fold.shouldBeUnfolded();
            }

            await scenarioOn(page, claim).fold.shouldBeUnfolded();
            await scenarioOn(page, claim).steps.shouldAllBeShown();
        }
    };

    const shouldShowAsSelected = async (page: HtmlReportPage, selected: string[]): Promise<void> => {
        for (const status of CARRIED) {
            for (const place of [page.run.countLine(status), page.statusMenu.option(status)]) {
                await (selected.includes(status) ? place.shouldBeSelected() : place.shouldNotBeSelected());
            }
        }
    };

    const shouldShowNoStatusSelected = async (page: HtmlReportPage): Promise<void> => {
        await page.run.shouldShowNoStatusSelected();
        await page.statusMenu.shouldShowNoStatusSelected();
    };

    type Place = { name: string; status: (page: HtmlReportPage, status: string) => StatusSelector };

    const PLACES: Place[] = [
        { name: 'the run\'s counts', status: (page, status) => page.run.countLine(status) },
        { name: 'the Status menu', status: (page, status) => page.statusMenu.option(status) },
    ];

    type Change = { name: string; change: (page: HtmlReportPage) => Promise<void> };

    describe('Only scenarios with a selected status are shown', () => {
        it('One status selected', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                await page.run.countLine('failed').select();

                await shouldShowOnlyScenariosWith(page, ['failed']);
            });
        });

        it('Several statuses selected', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                await page.run.countLine('failed').select();
                await page.run.countLine('skipped').select();

                await shouldShowOnlyScenariosWith(page, ['failed', 'skipped']);
            });
        });

        it('Parameterised scenario with a selected status', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                const scenario = page.feature(FIRST).rule('First rule').scenario(PARAMETERISED);

                await page.run.countLine('failed').select();

                await scenario.shouldBeShown();
                await scenario.example('passing example').shouldBeShown();
                await scenario.example('failing example').shouldBeShown();
            });
        });

        it('Parameterised scenario with an example of a selected status', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                await page.run.countLine('passed').select();

                await page.feature(FIRST).rule('First rule').scenario(PARAMETERISED).shouldShowNowhere();
            });
        });
    });

    describe('Features and rules are shown when one of their scenarios is', () => {
        it('Feature with matching and other scenarios', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                const feature = page.feature(FIRST);

                await page.run.countLine('failed').select();

                await feature.shouldBeShown();
                await feature.shouldReadOnlyScenarios([FAILING]);
                await feature.rule('First rule').shouldReadOnlyScenarios([PARAMETERISED]);
                await feature.rule('Second rule').shouldShowNowhere();
            });
        });

        it('Feature with no matching scenario', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                await page.run.countLine('failed').select();

                await page.feature(SECOND).shouldShowNowhere();
            });
        });

        it('Rule with no matching scenario', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                const feature = page.feature(FIRST);

                await page.run.countLine('skipped').select();

                await feature.shouldBeShown();
                await feature.rule('First rule').shouldShowNowhere();
                await feature.rule('Second rule').shouldShowNowhere();
            });
        });

        it('Feature with matching scenarios only under a rule', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                const feature = page.feature(FIRST);

                await page.run.countLine('blocked').select();

                await feature.shouldBeShown();
                await feature.rule('Second rule').shouldBeShown();
                await feature.scenario(FAILING).shouldShowNowhere();
                await feature.scenario('Passing claim outside any rule').shouldShowNowhere();
                await feature.scenario('Skipped claim outside any rule').shouldShowNowhere();
            });
        });
    });

    describe('Filtering leaves every status and count as the report gives it', () => {
        it('Statuses and counts on a filtered page', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                const feature = page.feature(FIRST);

                await page.run.countLine('passed').select();

                await page.run.status.shouldRead('failed');
                await feature.status.shouldRead('failed');
                await feature.rule('First rule').status.shouldRead('failed');
                await page.run.counts.shouldCount(COUNTS);
            });
        });
    });

    describe('The run\'s counts and the Status menu each switch statuses on and off', () => {
        describe('Selecting a status', () => {
            PLACES.forEach(({ name, status }) => {
                it(name, async () => {
                    const html = await launchFiltering();

                    await onEveryEngine(html, async (page) => {
                        await status(page, 'skipped').select();

                        await shouldShowOnlyScenariosWith(page, ['skipped']);
                    });
                });
            });
        });

        describe('Deselecting one of several statuses', () => {
            PLACES.forEach(({ name, status }) => {
                it(name, async () => {
                    const html = await launchFiltering();

                    await onEveryEngine(html, async (page) => {
                        await page.run.countLine('failed').select();
                        await page.run.countLine('skipped').select();

                        await status(page, 'skipped').deselect();

                        await shouldShowOnlyScenariosWith(page, ['failed']);
                    });
                });
            });
        });
    });

    describe('The Status menu lists the statuses of the run\'s counts', () => {
        it('Run with some statuses and not others', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                await page.statusMenu.shouldList(COUNTS);
                await page.statusMenu.shouldOfferClear();
            });
        });
    });

    describe('The run\'s counts and the Status menu show the same selection', () => {
        it('No status selected', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                await shouldShowNoStatusSelected(page);
                await page.statusMenu.shouldNotBeHighlighted();
            });
        });

        describe('Status selected in one place', () => {
            PLACES.forEach(({ name, status }) => {
                it(name, async () => {
                    const html = await launchFiltering();

                    await onEveryEngine(html, async (page) => {
                        await status(page, 'failed').select();

                        await shouldShowAsSelected(page, ['failed']);
                        await page.statusMenu.shouldBeHighlighted();
                    });
                });
            });
        });

        describe('Status deselected in one place', () => {
            PLACES.forEach(({ name, status }) => {
                it(name, async () => {
                    const html = await launchFiltering();

                    await onEveryEngine(html, async (page) => {
                        await page.run.countLine('failed').select();
                        await page.run.countLine('skipped').select();

                        await status(page, 'skipped').deselect();

                        await shouldShowAsSelected(page, ['failed']);
                    });
                });
            });
        });
    });

    describe('The page\'s bar holds the Status menu', () => {
        it('Page as opened', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                await page.bar.shouldHold(page.statusMenu);
            });
        });
    });

    describe('Shown features, rules and scenarios unfold whenever the selection changes', () => {
        it('First status selected', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                const { stopped } = page.feature(FIRST).scenario(FAILING);

                await page.run.countLine('failed').select();

                await shouldUnfoldEveryScenarioWith(page, ['failed']);
                await stopped.errorName.shouldRead('Error');
                await stopped.message.shouldRead('the order is not paid');
            });
        });

        describe('Selection changed after folding by hand', () => {
            const changes: (Change & { leaves: string[] })[] = [
                { name: 'selects a further status', change: (page) => page.run.countLine('skipped').select(), leaves: ['failed', 'blocked', 'skipped'] },
                { name: 'deselects one of the selected statuses', change: (page) => page.run.countLine('blocked').deselect(), leaves: ['failed'] },
            ];

            changes.forEach(({ name, change, leaves }) => {
                it(name, async () => {
                    const html = await launchFiltering();

                    await onEveryEngine(html, async (page) => {
                        const feature = page.feature(FIRST);
                        const rule = feature.rule('First rule');
                        await page.run.countLine('failed').select();
                        await page.run.countLine('blocked').select();
                        await rule.scenario(PARAMETERISED).fold.fold();
                        await rule.fold.fold();
                        await feature.fold.fold();

                        await change(page);

                        await shouldUnfoldEveryScenarioWith(page, leaves);
                    });
                });
            });
        });
    });

    describe('Emptying the selection returns features, rules and scenarios to how the page opened', () => {
        describe('Only selected status deselected', () => {
            const changes: Change[] = [
                { name: 'deselects the status in the run\'s counts', change: (page) => page.run.countLine('failed').deselect() },
                { name: 'deselects the status in the Status menu', change: (page) => page.statusMenu.option('failed').deselect() },
                { name: 'selects Clear in the Status menu', change: (page) => page.statusMenu.clear() },
            ];

            changes.forEach(({ name, change }) => {
                it(name, async () => {
                    const html = await launchFiltering();

                    await onEveryEngine(html, async (page) => {
                        await page.run.countLine('failed').select();

                        await change(page);

                        await page.shouldBeAsOpened();
                        await shouldShowNoStatusSelected(page);
                    });
                });
            });
        });

        it('Clear with several statuses selected', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                await page.run.countLine('failed').select();
                await page.run.countLine('skipped').select();

                await page.statusMenu.clear();

                await page.shouldBeAsOpened();
                await shouldShowNoStatusSelected(page);
            });
        });
    });

    describe('Changes to the selection leave details, stacks and the run\'s logs as the reader left them', () => {
        describe('Selection changed after unfolding details, a stack and the run\'s logs', () => {
            const changes: Change[] = [
                { name: 'selects a further status', change: (page) => page.run.countLine('skipped').select() },
                { name: 'selects Clear in the Status menu', change: (page) => page.statusMenu.clear() },
            ];

            changes.forEach(({ name, change }) => {
                it(name, async () => {
                    const html = await launchFiltering();

                    await onEveryEngine(html, async (page) => {
                        const scenario = page.feature(FIRST).scenario(FAILING);
                        await page.run.countLine('failed').select();
                        await scenario.details.unfold();
                        await scenario.stopped.stack.unfold();
                        await page.runLogs.unfold();

                        await change(page);

                        await scenario.details.shouldBeUnfolded();
                        await scenario.stopped.stack.shouldBeUnfolded();
                        await page.runLogs.shouldBeUnfolded();
                        await page.runLogs.shouldShowItsContent();

                        // A parameterised scenario's details are its examples', and a scenario with no test has none.
                        for (const claim of CLAIMS.filter(({ scenario: name, status }) => name !== FAILING && name !== PARAMETERISED && status !== 'unimplemented')) {
                            await scenarioOn(page, claim).details.shouldBeFolded();
                        }

                        await page.feature(FIRST).unfold();

                        await scenario.details.shouldShowItsContent();
                        await scenario.stopped.stackTrace.shouldBeShown();
                    });
                });
            });
        });
    });

    describe('The page\'s address follows the selection', () => {
        it('Statuses selected out of severity order', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                await page.run.countLine('skipped').select();
                await page.run.countLine('failed').select();

                await page.address.shouldNameStatuses(['failed', 'skipped']);
            });
        });

        it('Last status deselected', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                await page.run.countLine('failed').select();

                await page.run.countLine('failed').deselect();

                await page.address.shouldNameNoStatus();
            });
        });

        it('Page opened at an entry\'s anchor', async () => {
            const anchor = anchorFor({ feature: FIRST, rule: 'First rule', scenario: IN_FIRST_RULE });
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                await page.run.countLine('passed').select();

                await page.address.shouldCarryAnchor(anchor);
                await page.address.shouldNameStatuses(['passed']);
            }, { fragment: anchor });
        });
    });

    // The scenario under a rule is a passing one, so the fillers beneath it give the page room to scroll to it.
    type Linked = 'feature' | 'rule' | 'scenario';

    const shownEntries: { name: string; entry: Linked; coordinates: Coordinates }[] = [
        { name: 'the scenario\'s feature', entry: 'feature', coordinates: { feature: FIRST } },
        { name: 'the scenario\'s rule', entry: 'rule', coordinates: { feature: FIRST, rule: 'First rule' } },
        { name: 'the scenario', entry: 'scenario', coordinates: { feature: FIRST, rule: 'First rule', scenario: IN_FIRST_RULE } },
    ];

    describe('Links beside names carry the selection', () => {
        describe('Link beside a shown entry\'s name', () => {
            shownEntries.forEach(({ name, entry: kind, coordinates }) => {
                it(name, async () => {
                    const html = await launchFiltering();

                    await onEveryEngine(html, async (page) => {
                        const feature = page.feature(FIRST);
                        const entry = { feature, rule: feature.rule('First rule'), scenario: feature.rule('First rule').scenario(IN_FIRST_RULE) }[kind];
                        await page.run.countLine('passed').select();

                        await entry.link.follow();

                        await page.address.shouldCarryAnchor(anchorFor(coordinates));
                        await page.address.shouldNameStatuses(['passed']);
                        await entry.shouldBeScrolledTo();
                        await page.run.countLine('passed').shouldBeSelected();
                    }, SHORT_WINDOW);
                });
            });
        });
    });

    describe('Statuses named in an address are selected as the page opens', () => {
        it('Address naming statuses', async () => {
            const fragment = '#?status=skipped,failed';
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                await shouldShowAsSelected(page, ['failed', 'skipped']);
                await shouldShowOnlyScenariosWith(page, ['failed', 'skipped']);
                await shouldUnfoldEveryScenarioWith(page, ['failed', 'skipped']);
                await page.shouldBeAt(fragment);
            }, { fragment });
        });

        describe('Address anchored at a shown entry', () => {
            shownEntries.forEach(({ name, coordinates }) => {
                it(name, async () => {
                    const html = await launchFiltering();

                    await onEveryEngine(html, async (page) => {
                        const scenario = page.feature(FIRST).rule('First rule').scenario(IN_FIRST_RULE);

                        await page.entryAt(coordinates).shouldBeScrolledTo();
                        await shouldShowOnlyScenariosWith(page, ['passed']);
                        await scenario.fold.shouldBeUnfolded();
                        await scenario.steps.shouldAllBeShown();
                    }, { fragment: `${anchorFor(coordinates)}?status=passed`, ...SHORT_WINDOW });
                });
            });
        });

        it('Address anchored at a hidden entry', async () => {
            const hidden = { feature: SECOND, scenario: 'Passing filler claim 6' };
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                await shouldShowOnlyScenariosWith(page, ['failed']);
                await page.shouldBeLongerThanTheWindow();
                await page.shouldBeAtItsTop();
            }, { fragment: `${anchorFor(hidden)}?status=failed`, ...SHORT_WINDOW });
        });
    });

    describe('Unrecognised parts of an address\'s filter are ignored', () => {
        describe('Unrecognised part beside a status', () => {
            const parts: { name: string; fragment: string }[] = [
                { name: 'a status name the report does not define', fragment: '#?status=failed,nonsense' },
                { name: 'a parameter the page does not recognise', fragment: '#?status=failed&depth=2' },
                { name: 'an empty status name', fragment: '#?status=,failed' },
            ];

            parts.forEach(({ name, fragment }) => {
                it(name, async () => {
                    const html = await launchFiltering();

                    await onEveryEngine(html, async (page) => {
                        await shouldShowAsSelected(page, ['failed']);
                        await shouldShowOnlyScenariosWith(page, ['failed']);
                        await page.shouldBeAt(fragment);
                    }, { fragment });
                });
            });
        });

        it('Status parameter with no value', async () => {
            const fragment = '#?status=';
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                await shouldShowNoStatusSelected(page);
                await page.shouldBeAsOpened();
                await page.shouldBeAt(fragment);
            }, { fragment });
        });
    });

    describe('Selections that match no scenario are reported', () => {
        it('Address naming only a status no scenario carries', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                await page.noMatch.message.shouldRead('No scenario matches a selected status');
                await page.noMatch.clear.shouldBeShown();
                await page.feature(FIRST).shouldShowNowhere();
                await page.feature(SECOND).shouldShowNowhere();
                await page.run.start.shouldBeShown();
                await page.run.status.shouldRead('failed');
                await page.run.counts.shouldCount(COUNTS);
                await page.statusMenu.shouldBeHighlighted();
            }, { fragment: '#?status=inconclusive' });
        });

        it('Clearing from the page\'s offer', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                await page.noMatch.clear.select();

                await page.shouldBeAsOpened();
                await page.noMatch.message.shouldBeHidden();
                await shouldShowNoStatusSelected(page);
            }, { fragment: '#?status=inconclusive' });
        });
    });

    describe('Selected statuses that no scenario carries stay selected until the selection is cleared', () => {
        // `inconclusive` is a status no scenario in the run carries.
        const fragment = '#?status=inconclusive,skipped';

        it('Address naming a carried status beside an uncarried one', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                await shouldShowOnlyScenariosWith(page, ['skipped']);
                await shouldShowAsSelected(page, ['skipped']);
                await page.run.counts.shouldCount(COUNTS);
                await page.statusMenu.shouldList(COUNTS);
            }, { fragment });
        });

        it('Selection changed with an uncarried status selected', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                await page.run.countLine('failed').select();

                await page.address.shouldNameStatuses(['failed', 'inconclusive', 'skipped']);
            }, { fragment });
        });

        it('Only carried status deselected with an uncarried status selected', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                await page.run.countLine('skipped').deselect();

                await page.noMatch.message.shouldRead('No scenario matches a selected status');
                await page.statusMenu.shouldBeHighlighted();
            }, { fragment });
        });

        it('Clear with an uncarried status selected', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                await page.statusMenu.clear();

                await page.address.shouldNameNoStatus();
                await page.statusMenu.shouldNotBeHighlighted();
            }, { fragment });
        });
    });

    describe('Folding controls act on a filtered page\'s shown entries alone', () => {
        it('Fold all on a filtered page', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                const feature = page.feature(FIRST);
                await page.run.countLine('failed').select();

                await page.foldAll.select();

                await feature.fold.shouldBeFolded();
                await feature.status.shouldBeShown();
                await feature.shouldShowNoGherkin();
                await page.feature(SECOND).shouldShowNowhere();
                await page.run.countLine('failed').shouldBeSelected();

                await feature.unfold();
                await feature.rule('First rule').unfold();

                await feature.shouldReadOnlyScenarios([FAILING]);
                await feature.rule('First rule').shouldReadOnlyScenarios([PARAMETERISED]);
                await feature.rule('Second rule').shouldShowNowhere();
            });
        });

        it('Scenario titles on a filtered page', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                const feature = page.feature(FIRST);
                await page.run.countLine('failed').select();

                await page.scenarioTitles.select();

                await feature.shouldShowScenarioTitlesOnly([FAILING]);
                await feature.rule('First rule').shouldShowScenarioTitlesOnly([PARAMETERISED]);
                await shouldShowOnlyScenariosWith(page, ['failed']);
                await page.run.countLine('failed').shouldBeSelected();
            });
        });

        it('Unfold all on a filtered page', async () => {
            const html = await launchFiltering();

            await onEveryEngine(html, async (page) => {
                const feature = page.feature(FIRST);
                await page.run.countLine('failed').select();
                await feature.fold.fold();

                await page.unfoldAll.select();

                await feature.shouldShowScenarioSteps([FAILING]);
                await feature.rule('First rule').shouldShowScenarioSteps([PARAMETERISED]);
                await shouldShowOnlyScenariosWith(page, ['failed']);
                await page.run.countLine('failed').shouldBeSelected();
            });
        });

        describe('Feature\'s folding control on a filtered page', () => {
            // Each control leaves the matching scenarios as its own scenario in folding.feature claims.
            const controls: { name: string; control: (page: HtmlReportPage) => FoldingControl; leaves: 'shouldShowScenarioTitlesOnly' | 'shouldShowScenarioSteps' }[] = [
                { name: 'Scenario titles', control: (page) => page.feature(FIRST).scenarioTitles, leaves: 'shouldShowScenarioTitlesOnly' },
                { name: 'Unfold all', control: (page) => page.feature(FIRST).unfoldAll, leaves: 'shouldShowScenarioSteps' },
            ];

            controls.forEach(({ name, control, leaves }) => {
                it(name, async () => {
                    const html = await launchFiltering();

                    await onEveryEngine(html, async (page) => {
                        const feature = page.feature(FIRST);
                        await page.run.countLine('failed').select();

                        await control(page).select();

                        await feature[leaves]([FAILING]);
                        await feature.rule('First rule')[leaves]([PARAMETERISED]);
                        await feature.scenario('Passing claim outside any rule').shouldShowNowhere();
                        await feature.scenario('Skipped claim outside any rule').shouldShowNowhere();
                        await feature.rule('First rule').scenario(IN_FIRST_RULE).shouldShowNowhere();
                        await feature.rule('Second rule').shouldShowNowhere();
                        await page.run.countLine('failed').shouldBeSelected();
                    });
                });
            });
        });
    });
});
