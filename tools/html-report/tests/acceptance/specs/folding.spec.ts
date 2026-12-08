import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { acceptanceReport } from '#exempla';
import type { AcceptanceReport } from '#exempla';
import { htmlReport } from '../../../src/index.ts';
import { launchSituation } from '../support/launch.ts';
import { useEngines } from '../support/engines.ts';
import type { FoldingControl } from '../support/ui-model/elements.ts';
import type { HtmlReportPage } from '../support/ui-model/html-report-page.ts';

describe('HTML Report - Folding', () => {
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

    const FIRST = 'HTML Report Folding First';
    const SECOND = 'HTML Report Folding Second';
    const FAILING = 'Failing claim outside any rule';

    // The first feature holds a failing scenario and two rules, and its hook logs outside any span. The second holds a scenario and a rule.
    const launchFolding = async (): Promise<AcceptanceReport> => {
        await launchSituation('folding', recordFile);

        return acceptanceReport(recordFile);
    };

    // Every earlier state is reached by hand, so no control's test leans on another control.
    const unfoldFirstFeatureThroughout = async (page: HtmlReportPage): Promise<void> => {
        const feature = page.feature(FIRST);
        await feature.unfold();
        await feature.rule('First rule').unfold();
        await feature.rule('Second rule').unfold();
    };

    const foldFirstFeatureToScenarioTitles = async (page: HtmlReportPage): Promise<void> => {
        const feature = page.feature(FIRST);
        await unfoldFirstFeatureThroughout(page);
        await feature.scenario(FAILING).fold.fold();
        await feature.rule('First rule').scenario('Passing claim in the first rule').fold.fold();
        await feature.rule('Second rule').scenario('Passing claim in the second rule').fold.fold();
    };

    // No folding control leaves a feature this way, so a feature's control that reaches another feature shows.
    const unfoldFirstFeaturePartly = async (page: HtmlReportPage): Promise<void> => {
        const feature = page.feature(FIRST);
        await feature.unfold();
        await feature.rule('First rule').unfold();
        await feature.rule('First rule').scenario('Passing claim in the first rule').fold.fold();
    };

    type Arrangement = { name: string; arrange: (page: HtmlReportPage) => Promise<void> };

    const pageStates: Arrangement[] = [
        { name: 'as it opened', arrange: async () => undefined },
        {
            name: 'at its scenario titles',
            arrange: async (page) => {
                await foldFirstFeatureToScenarioTitles(page);

                const secondFeature = page.feature(SECOND);
                await secondFeature.unfold();
                await secondFeature.rule('A rule').unfold();
                await secondFeature.scenario('Passing claim outside any rule').fold.fold();
                await secondFeature.rule('A rule').scenario('Passing claim in a rule').fold.fold();
            },
        },
        {
            name: 'unfolded throughout',
            arrange: async (page) => {
                await unfoldFirstFeatureThroughout(page);

                const secondFeature = page.feature(SECOND);
                await secondFeature.unfold();
                await secondFeature.rule('A rule').unfold();
            },
        },
        // The second feature stays folded.
        { name: 'partly unfolded by hand', arrange: unfoldFirstFeaturePartly },
    ];

    const featureStates: Arrangement[] = [
        { name: 'folded', arrange: async () => undefined },
        { name: 'unfolded, its rules still folded', arrange: (page) => page.feature(FIRST).unfold() },
        { name: 'at its scenario titles', arrange: foldFirstFeatureToScenarioTitles },
        { name: 'unfolded throughout', arrange: unfoldFirstFeatureThroughout },
        { name: 'partly unfolded by hand', arrange: unfoldFirstFeaturePartly },
    ];

    type Control = { name: string; control: (page: HtmlReportPage) => FoldingControl };

    describe('Features show their folding controls whether folded or unfolded', () => {
        it('Folded feature', async () => {
            const html = htmlReport(await launchFolding());

            await onEveryEngine(html, async (page) => {
                for (const feature of [page.feature(FIRST), page.feature(SECOND)]) {
                    await feature.fold.shouldBeFolded();
                    await feature.scenarioTitles.shouldBeShown();
                    await feature.unfoldAll.shouldBeShown();
                }
            });
        });

        it('Unfolded feature', async () => {
            const html = htmlReport(await launchFolding());

            await onEveryEngine(html, async (page) => {
                const feature = page.feature(FIRST);
                await feature.unfold();

                await feature.scenarioTitles.shouldBeShown();
                await feature.unfoldAll.shouldBeShown();
            });
        });
    });

    describe('Fold all returns features, rules and scenarios to how the page opened', () => {
        describe('Fold all from an earlier state', () => {
            pageStates.forEach(({ name, arrange }) => {
                it(name, async () => {
                    const html = htmlReport(await launchFolding());

                    await onEveryEngine(html, async (page) => {
                        await arrange(page);

                        await page.foldAll.select();

                        await page.shouldBeAsOpened();
                    });
                });
            });
        });
    });

    describe('Scenario titles shows every scenario folded to its line', () => {
        describe('Scenario titles from an earlier state', () => {
            pageStates.forEach(({ name, arrange }) => {
                it(name, async () => {
                    const html = htmlReport(await launchFolding());

                    await onEveryEngine(html, async (page) => {
                        const firstFeature = page.feature(FIRST);
                        const secondFeature = page.feature(SECOND);
                        await arrange(page);

                        await page.scenarioTitles.select();

                        await firstFeature.shouldShowScenarioTitlesOnly([FAILING]);
                        await firstFeature.rule('First rule').shouldShowScenarioTitlesOnly(['Passing claim in the first rule']);
                        await firstFeature.rule('Second rule').shouldShowScenarioTitlesOnly(['Passing claim in the second rule']);
                        await secondFeature.shouldShowScenarioTitlesOnly(['Passing claim outside any rule']);
                        await secondFeature.rule('A rule').shouldShowScenarioTitlesOnly(['Passing claim in a rule']);
                    });
                });
            });
        });
    });

    describe('Unfold all unfolds every feature, rule and scenario', () => {
        describe('Unfold all from an earlier state', () => {
            pageStates.forEach(({ name, arrange }) => {
                it(name, async () => {
                    const html = htmlReport(await launchFolding());

                    await onEveryEngine(html, async (page) => {
                        const firstFeature = page.feature(FIRST);
                        const secondFeature = page.feature(SECOND);
                        await arrange(page);

                        await page.unfoldAll.select();

                        await firstFeature.shouldShowScenarioSteps([FAILING]);
                        await firstFeature.rule('First rule').shouldShowScenarioSteps(['Passing claim in the first rule']);
                        await firstFeature.rule('Second rule').shouldShowScenarioSteps(['Passing claim in the second rule']);
                        await secondFeature.shouldShowScenarioSteps(['Passing claim outside any rule']);
                        await secondFeature.rule('A rule').shouldShowScenarioSteps(['Passing claim in a rule']);

                        const { stopped } = firstFeature.scenario(FAILING);
                        await stopped.errorName.shouldBeShown();
                        await stopped.message.shouldBeShown();
                    });
                });
            });
        });
    });

    describe('A feature\'s folding controls act on that feature alone', () => {
        describe('Feature\'s Scenario titles from an earlier state', () => {
            featureStates.forEach(({ name, arrange }) => {
                it(name, async () => {
                    const html = htmlReport(await launchFolding());

                    await onEveryEngine(html, async (page) => {
                        const firstFeature = page.feature(FIRST);
                        const secondFeature = page.feature(SECOND);
                        await arrange(page);
                        await secondFeature.unfold();
                        await secondFeature.rule('A rule').unfold();
                        await secondFeature.rule('A rule').scenario('Passing claim in a rule').fold.fold();

                        await firstFeature.scenarioTitles.select();

                        await firstFeature.shouldShowScenarioTitlesOnly([FAILING]);
                        await firstFeature.rule('First rule').shouldShowScenarioTitlesOnly(['Passing claim in the first rule']);
                        await firstFeature.rule('Second rule').shouldShowScenarioTitlesOnly(['Passing claim in the second rule']);

                        await secondFeature.fold.shouldBeUnfolded();
                        await secondFeature.scenario('Passing claim outside any rule').fold.shouldBeUnfolded();
                        await secondFeature.rule('A rule').fold.shouldBeUnfolded();
                        await secondFeature.rule('A rule').scenario('Passing claim in a rule').fold.shouldBeFolded();
                    });
                });
            });
        });

        describe('Feature\'s Unfold all from an earlier state', () => {
            featureStates.forEach(({ name, arrange }) => {
                it(name, async () => {
                    const html = htmlReport(await launchFolding());

                    await onEveryEngine(html, async (page) => {
                        const firstFeature = page.feature(FIRST);
                        const secondFeature = page.feature(SECOND);
                        await arrange(page);
                        await secondFeature.unfold();
                        await secondFeature.rule('A rule').unfold();
                        await secondFeature.rule('A rule').scenario('Passing claim in a rule').fold.fold();

                        await firstFeature.unfoldAll.select();

                        await firstFeature.shouldShowScenarioSteps([FAILING]);
                        await firstFeature.rule('First rule').shouldShowScenarioSteps(['Passing claim in the first rule']);
                        await firstFeature.rule('Second rule').shouldShowScenarioSteps(['Passing claim in the second rule']);

                        await secondFeature.fold.shouldBeUnfolded();
                        await secondFeature.scenario('Passing claim outside any rule').fold.shouldBeUnfolded();
                        await secondFeature.rule('A rule').fold.shouldBeUnfolded();
                        await secondFeature.rule('A rule').scenario('Passing claim in a rule').fold.shouldBeFolded();
                    });
                });
            });
        });
    });

    describe('Folding controls leave details, stacks and the run\'s logs as they are', () => {
        const unfoldAllControls: Control[] = [
            { name: 'the page\'s Unfold all control', control: (page) => page.unfoldAll },
            { name: 'the scenario\'s feature\'s Unfold all control', control: (page) => page.feature(FIRST).unfoldAll },
        ];

        const scenarioTitlesControls: Control[] = [
            { name: 'the page\'s Scenario titles control', control: (page) => page.scenarioTitles },
            { name: 'the scenario\'s feature\'s Scenario titles control', control: (page) => page.feature(FIRST).scenarioTitles },
        ];

        it('Details, stack and logs unfolded before Fold all', async () => {
            const html = htmlReport(await launchFolding());

            await onEveryEngine(html, async (page) => {
                const feature = page.feature(FIRST);
                const { stopped } = feature.scenario(FAILING);
                await feature.unfold();
                await feature.details.unfold();
                await stopped.stack.unfold();
                await page.runLogs.unfold();

                await page.foldAll.select();

                await feature.shouldBeShown();
                await feature.status.shouldBeShown();
                await feature.details.shouldHideItsContent();
                await stopped.stackTrace.shouldBeHidden();
                await page.runLogs.shouldBeUnfolded();
                await page.runLogs.shouldShowItsContent();

                await feature.unfold();

                await feature.details.shouldBeUnfolded();
                await feature.details.shouldShowItsContent();
                await stopped.stack.shouldBeUnfolded();
                await stopped.stackTrace.shouldBeShown();
            });
        });

        describe('Folded details, stack and logs', () => {
            unfoldAllControls.forEach(({ name, control }) => {
                it(name, async () => {
                    const html = htmlReport(await launchFolding());

                    await onEveryEngine(html, async (page) => {
                        const scenario = page.feature(FIRST).scenario(FAILING);
                        await page.runLogs.shouldBeFolded();

                        await control(page).select();

                        await scenario.details.shouldBeFolded();
                        await scenario.details.shouldHideItsContent();
                        await scenario.stopped.errorName.shouldBeShown();
                        await scenario.stopped.message.shouldBeShown();
                        await scenario.stopped.stack.shouldBeFolded();
                        await scenario.stopped.stackTrace.shouldBeHidden();
                        await page.runLogs.shouldBeFolded();
                    });
                });
            });
        });

        describe('Unfolded details, stack and logs', () => {
            unfoldAllControls.forEach(({ name, control }) => {
                it(name, async () => {
                    const html = htmlReport(await launchFolding());

                    await onEveryEngine(html, async (page) => {
                        const scenario = page.feature(FIRST).scenario(FAILING);
                        await page.feature(FIRST).unfold();
                        await scenario.details.unfold();
                        await scenario.stopped.stack.unfold();
                        await page.runLogs.unfold();

                        await control(page).select();

                        await scenario.details.shouldBeUnfolded();
                        await scenario.details.shouldShowItsContent();
                        await scenario.stopped.stack.shouldBeUnfolded();
                        await scenario.stopped.stackTrace.shouldBeShown();
                        await page.runLogs.shouldBeUnfolded();
                        await page.runLogs.shouldShowItsContent();
                    });
                });
            });
        });

        describe('Stack and logs unfolded before Scenario titles', () => {
            scenarioTitlesControls.forEach(({ name, control }) => {
                it(name, async () => {
                    const html = htmlReport(await launchFolding());

                    await onEveryEngine(html, async (page) => {
                        const scenario = page.feature(FIRST).scenario(FAILING);
                        await page.feature(FIRST).unfold();
                        await scenario.stopped.stack.unfold();
                        await page.runLogs.unfold();

                        await control(page).select();

                        await scenario.stopped.stackTrace.shouldBeHidden();
                        await page.runLogs.shouldBeUnfolded();
                        await page.runLogs.shouldShowItsContent();

                        await scenario.fold.unfold();

                        await scenario.stopped.stack.shouldBeUnfolded();
                        await scenario.stopped.stackTrace.shouldBeShown();
                    });
                });
            });
        });
    });

    describe('Entries fold and unfold by hand after a folding control', () => {
        it('Unfolding a feature after Fold all', async () => {
            const html = htmlReport(await launchFolding());

            await onEveryEngine(html, async (page) => {
                await page.foldAll.select();

                await page.feature(FIRST).fold.unfold();

                await page.feature(FIRST).fold.shouldBeUnfolded();
                await page.feature(FIRST).fold.shouldShowItsContent();
                await page.feature(SECOND).fold.shouldBeFolded();
            });
        });

        it('Unfolding a scenario after Scenario titles', async () => {
            const html = htmlReport(await launchFolding());

            await onEveryEngine(html, async (page) => {
                const firstFeature = page.feature(FIRST);
                const secondFeature = page.feature(SECOND);
                await page.scenarioTitles.select();

                await firstFeature.scenario(FAILING).fold.unfold();

                await firstFeature.scenario(FAILING).steps.shouldAllBeShown();
                await firstFeature.rule('First rule').scenario('Passing claim in the first rule').fold.shouldBeFolded();
                await firstFeature.rule('Second rule').scenario('Passing claim in the second rule').fold.shouldBeFolded();
                await secondFeature.scenario('Passing claim outside any rule').fold.shouldBeFolded();
                await secondFeature.rule('A rule').scenario('Passing claim in a rule').fold.shouldBeFolded();
            });
        });

        it('Folding a scenario after Unfold all', async () => {
            const html = htmlReport(await launchFolding());

            await onEveryEngine(html, async (page) => {
                const firstFeature = page.feature(FIRST);
                const secondFeature = page.feature(SECOND);
                await page.unfoldAll.select();

                await firstFeature.scenario(FAILING).fold.fold();

                await firstFeature.scenario(FAILING).shouldBeShown();
                await firstFeature.scenario(FAILING).status.shouldBeShown();
                await firstFeature.scenario(FAILING).steps.shouldBeHidden();
                await firstFeature.rule('First rule').scenario('Passing claim in the first rule').fold.shouldBeUnfolded();
                await firstFeature.rule('Second rule').scenario('Passing claim in the second rule').fold.shouldBeUnfolded();
                await secondFeature.scenario('Passing claim outside any rule').fold.shouldBeUnfolded();
                await secondFeature.rule('A rule').scenario('Passing claim in a rule').fold.shouldBeUnfolded();
            });
        });
    });

    describe('The page\'s bar holds the page\'s folding controls', () => {
        it('Page as opened', async () => {
            const html = htmlReport(await launchFolding());

            await onEveryEngine(html, async (page) => {
                await page.bar.shouldHold(page.foldAll);
                await page.bar.shouldHold(page.scenarioTitles);
                await page.bar.shouldHold(page.unfoldAll);
            });
        });
    });

    describe('Every folding control says what it does', () => {
        describe('Folding control hovered over', () => {
            const rows: (Control & { shows: string })[] = [
                { name: 'the page\'s Fold all control', control: (page) => page.foldAll, shows: 'Fold all' },
                { name: 'the page\'s Scenario titles control', control: (page) => page.scenarioTitles, shows: 'Scenario titles' },
                { name: 'the page\'s Unfold all control', control: (page) => page.unfoldAll, shows: 'Unfold all' },
                { name: 'a feature\'s Scenario titles control', control: (page) => page.feature(FIRST).scenarioTitles, shows: 'Scenario titles' },
                { name: 'a feature\'s Unfold all control', control: (page) => page.feature(FIRST).unfoldAll, shows: 'Unfold all' },
            ];

            rows.forEach(({ name, control, shows }) => {
                it(name, async () => {
                    const html = htmlReport(await launchFolding());

                    await onEveryEngine(html, async (page) => {
                        await control(page).shouldBeNamed(shows);
                    });
                });
            });
        });
    });
});
