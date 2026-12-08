import { commonTokens, declareFactoryPlugin, PluginKind, tokens } from '@stryker-mutator/api/plugin';
import type { Reporter } from '@stryker-mutator/api/report';
import type { schema, StrykerOptions } from '@stryker-mutator/api/core';

// Stryker loads this plugin by path in the gate's process, so the two share one instance. Every
// process a round spawns loads it too, so it must do nothing as it loads.

export const ROUND_REPORTER = 'mutation-gate-round';

export interface RoundReport {
    report: schema.MutationTestResult;
    options: StrykerOptions;
}

let handedOver: RoundReport | undefined;

const roundReporter = (options: StrykerOptions): Reporter => ({
    onMutationTestReportReady: (report) => {
        handedOver = { report, options };
    },
});
roundReporter.inject = tokens(commonTokens.options);

export const strykerPlugins = [declareFactoryPlugin(PluginKind.Reporter, ROUND_REPORTER, roundReporter)];

export const takeRoundReport = (): RoundReport | undefined => {
    const taken = handedOver;
    handedOver = undefined;

    return taken;
};
