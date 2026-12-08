import { expect } from 'chai';

import { getFeatureDefinition, type FeatureDefinition, type ScenarioDefinition } from '../../../src/index.ts';

const fixtureDirectory = './utils/gherkin/tests/acceptance/fixtures';

const rowNames = (scenario: ScenarioDefinition): string[] =>
    scenario.examples.flatMap((section) => section.rows.map((row) => row.name));

describe('Gherkin Parsing', () => {
    describe('Feature definitions are extracted from files', () => {
        it('Feature file exists', () => {
            const definition = getFeatureDefinition(`${fixtureDirectory}/valid-feature.feature`);

            expect(definition, 'A valid feature file should yield a definition').to.not.equal(undefined);
            expect(definition.name, "The definition should carry the feature's name").to.equal('Valid Feature');
        });

        it('Feature file does not exist', () => {
            const filePath = `${fixtureDirectory}/nonexistent.feature`;

            expect(() => getFeatureDefinition(filePath)).to.throw(
                'Feature file not found',
            );
        });

        it('No feature defined in file', () => {
            const filePath = `${fixtureDirectory}/empty-feature.feature`;

            expect(() => getFeatureDefinition(filePath)).to.throw(
                'No feature found in file',
            );
        });

        it('Malformed syntax', () => {
            const filePath = `${fixtureDirectory}/malformed-feature.feature`;

            let error: Error | undefined;

            try {
                getFeatureDefinition(filePath);
            }
            catch (thrown) {
                error = thrown as Error;
            }

            expect(error?.message, 'A malformed file should be reported as a parse failure').to.equal(
                'Failed to parse feature file',
            );
            expect(String(error?.cause), 'The parse failure should carry the parser diagnostics as its cause').to.equal(
                "Error: Parser errors:\n(1:1): expected: #EOF, #Language, #TagLine, #FeatureLine, #Comment, #Empty, got 'This is not valid Gherkin syntax'",
            );
        });
    });

    describe("The definition carries the feature's structure", () => {
        it('Top-level scenarios', () => {
            const definition = getFeatureDefinition(`${fixtureDirectory}/top-level-scenarios.feature`);

            expect(definition.scenarios.map((x) => x.name)).to.deep.equal(['First', 'Second']);
            expect(definition.rules).to.deep.equal([]);
        });

        it('Scenarios nested within rules', () => {
            const definition = getFeatureDefinition(`${fixtureDirectory}/scenarios-with-rules.feature`);

            expect(definition.scenarios.map((x) => x.name), 'Top-level scenarios should be returned separately').to.deep.equal(['Top level']);
            expect(definition.rules.length).to.equal(1);
            expect(definition.rules[0].name, 'Each rule should be returned with its name').to.equal('A rule');
            expect(definition.rules[0].scenarios.map((x) => x.name), 'Each rule should be returned with its scenarios').to.deep.equal(['Nested in rule']);
        });

        it('Backgrounds at the feature level and within rules', () => {
            const definition = getFeatureDefinition(`${fixtureDirectory}/feature-and-rule-backgrounds.feature`);

            expect(definition.background, 'The feature should be returned with its Background').to.not.equal(undefined);
            expect(definition.background?.steps.map((step) => step.text), "The feature's Background should carry the steps declared at the feature level").to.deep.equal(['some setup']);

            expect(definition.rules[0].background, 'Each rule should be returned with its Background').to.not.equal(undefined);
            expect(definition.rules[0].background?.steps.map((step) => step.text), "The rule's Background should carry the steps declared within the rule").to.deep.equal(['some rule setup']);
        });
    });

    describe('Names are unique within their scope', () => {
        it('Duplicate rule names', () => {
            expect(() => getFeatureDefinition(`${fixtureDirectory}/duplicate-rule-names.feature`)).to.throw(
                'Feature: "Duplicate Rule Names" contains rules with duplicate names: "Duplicated rule 1", "Duplicated rule 2"',
            );
        });

        it('Duplicate scenario names at the top level', () => {
            expect(() => getFeatureDefinition(`${fixtureDirectory}/duplicate-scenario-names.feature`)).to.throw(
                'Feature: "Duplicate Scenario Names" contains scenarios with duplicate names: "Duplicate 1", "Duplicate 2"',
            );
        });

        it('Duplicate scenario names within a rule', () => {
            expect(() => getFeatureDefinition(`${fixtureDirectory}/duplicate-rule-scenario-names.feature`)).to.throw(
                'Rule: "A rule with duplicates" contains scenarios with duplicate names: "Duplicate 1", "Duplicate 2"',
            );
        });

        it('Shared scenario name across scopes', () => {
            const definition = getFeatureDefinition(`${fixtureDirectory}/shared-scenario-name.feature`);

            expect(definition.scenarios.map((x) => x.name), 'The top-level scope should carry its own "Shared name"').to.deep.equal(['Shared name']);
            expect(definition.rules[0].scenarios.map((x) => x.name), 'The rule scope should carry its own "Shared name"').to.deep.equal(['Shared name']);
        });
    });

    describe('Extracted elements carry their content as written in the file', () => {
        describe('Element keywords', () => {
            const elementsOf = (definition: FeatureDefinition): { keyword: string; name: string }[] => {
                const scenarios = [...definition.scenarios, ...definition.rules.flatMap((rule) => rule.scenarios)];
                const backgrounds = [definition.background, ...definition.rules.map((rule) => rule.background)].filter((x) => x !== undefined);

                return [definition, ...definition.rules, ...backgrounds, ...scenarios, ...scenarios.flatMap((scenario) => scenario.examples)];
            };

            const elementKeywords = [
                { keyword: 'Feature', file: 'element-keywords.feature' },
                { keyword: 'Business Need', file: 'element-keywords-business-need.feature' },
                { keyword: 'Ability', file: 'element-keywords-ability.feature' },
                { keyword: 'Rule', file: 'element-keywords.feature' },
                { keyword: 'Background', file: 'element-keywords.feature' },
                { keyword: 'Scenario', file: 'element-keywords.feature' },
                { keyword: 'Example', file: 'element-keywords.feature' },
                { keyword: 'Scenario Outline', file: 'element-keywords.feature' },
                { keyword: 'Scenario Template', file: 'element-keywords.feature' },
                { keyword: 'Examples', file: 'element-keywords.feature' },
                { keyword: 'Scenarios', file: 'element-keywords.feature' },
            ];

            elementKeywords.forEach(({ keyword, file }) => {
                it(keyword, () => {
                    const definition = getFeatureDefinition(`${fixtureDirectory}/${file}`);
                    const element = elementsOf(definition).find((x) => x.name === `${keyword} element`);

                    expect(element, `The element declared with "${keyword}" should be extracted`).to.not.equal(undefined);
                    expect(element?.keyword, `The element should carry its keyword "${keyword}" as written, without its colon`).to.equal(keyword);
                });
            });
        });

        it('Scenario steps', () => {
            const definition = getFeatureDefinition(`${fixtureDirectory}/scenario-steps.feature`);
            const [first, second] = definition.scenarios;

            expect(
                first.steps.map((step) => ({ keyword: step.keyword, text: step.text })),
                'Each step should carry its keyword and text as written, in order',
            ).to.deep.equal([
                { keyword: 'Given', text: 'a precondition holds' },
                { keyword: 'When', text: 'the user performs the action' },
                { keyword: 'Then', text: 'the primary outcome is observed' },
                { keyword: 'And', text: 'a secondary outcome is observed' },
                { keyword: 'But', text: 'an excluded outcome is not observed' },
            ]);

            for (const step of first.steps) {
                expect(step.keyword, `Step keyword for "${step.text}" should carry no trailing whitespace`).to.equal(step.keyword.trim());
            }

            for (const step of [...first.steps, ...second.steps]) {
                expect(step, `The step "${step.text}" should carry no doc string or data table`).to.not.have.any.keys('docString', 'dataTable');
            }

            expect(first.steps[3].keyword, 'The And keyword should not be normalised to its semantic keyword (Then)').to.equal('And');
            expect(first.steps[4].keyword, 'The But keyword should not be normalised to its semantic keyword (Then)').to.equal('But');

            expect(
                second.steps.map((step) => ({ keyword: step.keyword, text: step.text })),
                'Steps should be carried per scenario — the second scenario should hold only its own steps, in order',
            ).to.deep.equal([
                { keyword: 'Given', text: 'a different precondition holds' },
                { keyword: 'Then', text: 'a different outcome is observed' },
            ]);
        });

        it('Step with a data table', () => {
            const definition = getFeatureDefinition(`${fixtureDirectory}/step-data-table.feature`);

            expect(definition.scenarios[0].steps[0], 'The step should carry every row of its data table in order, each with its cells in order, the first row included as a row like any other').to.deep.equal({
                keyword: 'Given',
                text: 'the following accounts exist:',
                dataTable: [
                    ['email', 'role'],
                    ['ada@example.com', 'admin'],
                    ['grace@example.com', 'viewer'],
                ],
            });
        });

        describe('Step with a doc string', () => {
            const delimiters = [
                { name: 'triple double quotes', scenario: 'Triple double quotes' },
                { name: 'triple backticks', scenario: 'Triple backticks' },
            ];

            delimiters.forEach(({ name, scenario }) => {
                it(name, () => {
                    const definition = getFeatureDefinition(`${fixtureDirectory}/doc-string-delimiters.feature`);
                    const step = definition.scenarios.find((x) => x.name === scenario)?.steps[0];

                    expect(step?.docString?.content, 'The content should be carried as written, each line losing only the indentation of the opening delimiter, with no delimiter').to.equal(
                        'A first line\n  an indented line',
                    );
                    expect(step?.docString?.mediaType, 'The media type should be carried as written').to.equal('text/markdown');
                });
            });
        });

        it('Doc string without a media type', () => {
            const definition = getFeatureDefinition(`${fixtureDirectory}/doc-string-no-media-type.feature`);

            expect(definition.scenarios[0].steps[0].docString, 'A doc string declaring no media type should carry its content and a null media type').to.deep.equal({
                mediaType: null,
                content: 'This link can no longer be used',
            });
        });

        it('Elements with tags', () => {
            const definition = getFeatureDefinition(`${fixtureDirectory}/element-tags.feature`);

            expect(definition.tags, 'The feature should be returned with its tags as written').to.deep.equal(['@featureTag']);
            expect(definition.rules[0].tags, 'The rule should be returned with its tags as written').to.deep.equal(['@ruleTag']);
            expect(definition.scenarios[0].tags, 'The scenario should be returned with its tags as written').to.deep.equal(['@scenarioTag']);
            expect(definition.scenarios[0].examples[0].tags, 'The Examples section should be returned with its tags as written').to.deep.equal(['@examplesTag']);
        });

        it('Elements with descriptions', () => {
            const definition = getFeatureDefinition(`${fixtureDirectory}/element-descriptions.feature`);

            expect(definition.description, 'The feature description should be carried as written, with the common leading indentation removed and relative indentation preserved — blank and whitespace-only lines do not count towards the common indentation').to.equal(
                'User Story: As a developer, I want descriptions extracted\n\n\n  - so that consumers can render them without reading the file',
            );
            expect(definition.rules[0].description, 'The rule description should be carried as written, without its leading indentation').to.equal(
                'A rule description line.',
            );
            expect(definition.scenarios[0].description, 'The scenario description should be carried as written, without its leading indentation').to.equal(
                'A scenario description line.',
            );
            expect(definition.scenarios[0].examples[0].description, 'The Examples section description should be carried as written, without its leading indentation').to.equal(
                'An examples description line.',
            );
        });

        it('Elements without descriptions', () => {
            const definition = getFeatureDefinition(`${fixtureDirectory}/no-descriptions.feature`);

            expect(definition.description, 'A feature without description text should carry an empty description').to.equal('');
            expect(definition.rules[0].description, 'A rule without description text should carry an empty description').to.equal('');
            expect(definition.scenarios[0].description, 'A top-level scenario without description text should carry an empty description').to.equal('');
            expect(definition.rules[0].scenarios[0].description, 'A rule scenario without description text should carry an empty description').to.equal('');
            expect(definition.scenarios[0].examples[0].description, 'An Examples section without description text should carry an empty description').to.equal('');
        });

        it('Examples sections', () => {
            const definition = getFeatureDefinition(`${fixtureDirectory}/examples-sections.feature`);

            expect(
                definition.scenarios[0].examples.map(({ name, header, rows }) => ({ name, header, rows })),
                "Both sections should be returned in the file's order, each with its name as written (empty where it has none), its header, and its rows in order carrying every cell, the name's cell included",
            ).to.deep.equal([
                {
                    name: 'Links past their time',
                    header: ['a refused link', 'age'],
                    rows: [
                        { name: 'expired', cells: ['expired', '25 hours'] },
                        { name: 'stale', cells: ['stale', '30 days'] },
                    ],
                },
                {
                    name: '',
                    header: ['a refused link', 'uses'],
                    rows: [{ name: 'used once', cells: ['used once', '1'] }],
                },
            ]);
        });

        describe('Table cells', () => {
            const tables = [
                { name: 'an Examples table header', cellsOf: (scenario: ScenarioDefinition) => scenario.examples[0].header },
                { name: 'an Examples table row', cellsOf: (scenario: ScenarioDefinition) => scenario.examples[0].rows[0].cells },
                { name: "a step's data table", cellsOf: (scenario: ScenarioDefinition) => scenario.steps[0].dataTable?.[0] },
            ];

            tables.forEach(({ name, cellsOf }) => {
                it(name, () => {
                    const definition = getFeatureDefinition(`${fixtureDirectory}/table-cells.feature`);
                    const cells = cellsOf(definition.scenarios[0]);

                    expect(cells?.[0], 'A padded cell should be returned without its surrounding whitespace').to.equal('padded');
                    expect(cells?.slice(1), 'Each escape sequence should be returned as the character it stands for').to.deep.equal(['a | pipe', 'a \\ backslash', 'a \n newline']);
                });
            });
        });

        it('Placeholders in a parameterised scenario', () => {
            const definition = getFeatureDefinition(`${fixtureDirectory}/placeholders.feature`);
            const [given, then] = definition.scenarios[0].steps;

            expect(given.text, 'The step text should carry its placeholders unexpanded').to.equal('an account with <a role>');
            expect(given.dataTable, "The data table's cells should carry their placeholders unexpanded").to.deep.equal([
                ['email', 'role'],
                ['<email>', '<a role>'],
            ]);
            expect(then.docString?.content, "The doc string's content should carry its placeholders unexpanded").to.equal('Welcome, <a role>');
        });

        it('Background content', () => {
            const definition = getFeatureDefinition(`${fixtureDirectory}/background-content.feature`);

            expect(definition.background?.name, 'The Background should carry its name as written').to.equal('Environment prepared');
            expect(definition.background?.description, 'The Background description should be carried as written, with the common leading indentation removed and relative indentation preserved').to.equal(
                'A background description line\n  with extra relative indentation',
            );
            expect(
                definition.background?.steps.map((step) => ({ keyword: step.keyword, text: step.text })),
                'The Background should carry its steps in order, each with its keyword and text as written',
            ).to.deep.equal([
                { keyword: 'Given', text: 'the service is running' },
                { keyword: 'And', text: 'the database is empty' },
            ]);
        });

        it('Elements without Backgrounds', () => {
            const definition = getFeatureDefinition(`${fixtureDirectory}/scenarios-with-rules.feature`);

            expect(definition.background, 'A feature without a Background should be returned without one').to.equal(undefined);
            expect(definition.rules[0].background, 'A rule without a Background should be returned without one').to.equal(undefined);
        });
    });

    describe('Example names are extracted with their scenario', () => {
        it('Scenario with an Examples table', () => {
            const [scenario] = getFeatureDefinition(`${fixtureDirectory}/examples-table.feature`).scenarios;
            const [section] = scenario.examples;

            expect(rowNames(scenario), 'The scenario should carry one example name per row of the table body').to.deep.equal(['First row', 'Second row']);

            for (const row of section.rows) {
                expect(row.name, `The example name "${row.name}" should be its row's first-column cell`).to.equal(row.cells[0]);
            }
            expect(rowNames(scenario), 'The header row should not contribute an example name').to.not.include(section.header[0]);
        });

        it('Scenario with multiple Examples tables', () => {
            const [scenario] = getFeatureDefinition(`${fixtureDirectory}/multiple-examples-tables.feature`).scenarios;

            expect(rowNames(scenario), 'Example names from all tables should form a single set').to.deep.equal(['First row', 'Second row']);
        });

        it('Scenario without an Examples table', () => {
            const [scenario] = getFeatureDefinition(`${fixtureDirectory}/no-examples-table.feature`).scenarios;

            expect(scenario.examples, 'A scenario without a table should have no Examples sections').to.deep.equal([]);
            expect(rowNames(scenario), 'A scenario without a table should have no example names').to.deep.equal([]);
        });
    });

    describe('Every Examples table defines at least one row', () => {
        describe('Header-only Examples table', () => {
            it('as its only table', () => {
                expect(() => getFeatureDefinition(`${fixtureDirectory}/header-only-table.feature`)).to.throw(
                    'Scenario: "Header only" contains an Examples table without any rows',
                );
            });

            it('alongside a populated table', () => {
                expect(() => getFeatureDefinition(`${fixtureDirectory}/header-only-alongside.feature`)).to.throw(
                    'Scenario: "Header only alongside" contains an Examples table without any rows',
                );
            });
        });
    });

    describe("A scenario's Examples rows have unique, non-blank names", () => {
        describe('Duplicate row names', () => {
            it('in the same table', () => {
                expect(() => getFeatureDefinition(`${fixtureDirectory}/duplicate-row-names.feature`)).to.throw(
                    'Scenario: "Duplicates in one table" contains Examples rows with duplicate names: "Duplicate row 1", "Duplicate row 2"',
                );
            });

            it('across two tables', () => {
                expect(() => getFeatureDefinition(`${fixtureDirectory}/duplicate-rows-across-tables.feature`)).to.throw(
                    'Scenario: "Duplicates across tables" contains Examples rows with duplicate names: "Duplicate row"',
                );
            });
        });

        describe('Blank row name among valid rows', () => {
            it('an empty name', () => {
                expect(() => getFeatureDefinition(`${fixtureDirectory}/blank-row-empty.feature`)).to.throw(
                    'Scenario: "Empty row name" contains an Examples row without a name',
                );
            });

            it('a whitespace-only name', () => {
                expect(() => getFeatureDefinition(`${fixtureDirectory}/blank-row-whitespace.feature`)).to.throw(
                    'Scenario: "Whitespace row name" contains an Examples row without a name',
                );
            });
        });

        it('Blank row name in the only row', () => {
            expect(() => getFeatureDefinition(`${fixtureDirectory}/blank-row-only.feature`)).to.throw(
                'Scenario: "Only row blank" contains an Examples row without a name',
            );
        });
    });

    describe('Example names are extracted under every scenario keyword', () => {
        const keywords = ['Scenario', 'Example', 'Scenario Outline', 'Scenario Template'];

        const scenarioByName = (file: string, name: string) =>
            getFeatureDefinition(`${fixtureDirectory}/${file}`).scenarios.find((x) => x.name === name);

        describe('Plain scenario under each keyword', () => {
            keywords.forEach((keyword) => {
                it(keyword, () => {
                    const scenario = scenarioByName('keywords-plain.feature', `${keyword} keyword`);

                    expect(scenario, `The "${keyword}" scenario should be extracted`).to.not.equal(undefined);
                    expect(scenario && rowNames(scenario), `The "${keyword}" scenario should have no example names`).to.deep.equal([]);
                });
            });
        });

        describe('Parameterised scenario under each keyword', () => {
            keywords.forEach((keyword) => {
                it(keyword, () => {
                    const scenario = scenarioByName('keywords-parameterised.feature', `${keyword} keyword`);

                    expect(scenario, `The "${keyword}" scenario should be extracted`).to.not.equal(undefined);
                    expect(scenario && rowNames(scenario), `The "${keyword}" scenario should carry its example names`).to.deep.equal([`${keyword} row`]);
                });
            });
        });
    });

    describe('Scenarios are marked for execution by the tag expression', () => {
        const tagSelectionFile = `${fixtureDirectory}/tag-selection.feature`;

        it('Matching scenario tags', () => {
            const definition = getFeatureDefinition(tagSelectionFile, '@scenario');

            const scenario = definition.scenarios.find((x) => x.name === 'Tagged top level');
            expect(scenario?.execute, 'A scenario whose own tags match should be marked for execution').to.equal(true);
        });

        it('Non-matching scenario tags', () => {
            const definition = getFeatureDefinition(tagSelectionFile, '@wip');

            const scenario = definition.scenarios.find((x) => x.name === 'Tagged top level');
            expect(scenario, 'A non-matching scenario should still be returned').to.not.equal(undefined);
            expect(scenario?.execute, 'A scenario whose tags do not match should not be marked for execution').to.equal(false);
        });

        it('Tags inherited from the feature', () => {
            const definition = getFeatureDefinition(tagSelectionFile, '@feature');

            const scenario = definition.scenarios.find((x) => x.name === 'Untagged top level');
            expect(scenario?.execute, "An untagged scenario should inherit its feature's tags for selection").to.equal(true);
        });

        it('Tags inherited from a rule', () => {
            const definition = getFeatureDefinition(tagSelectionFile, '@rule');

            const scenario = definition.rules[0].scenarios.find((x) => x.name === 'Untagged in rule');
            expect(scenario?.execute, "An untagged rule scenario should inherit its rule's tags for selection").to.equal(true);
        });

        it('Tags combined across levels', () => {
            const definition = getFeatureDefinition(tagSelectionFile, '@feature and @rule and @ruleScenario');

            const scenario = definition.rules[0].scenarios.find((x) => x.name === 'Tagged in rule');
            expect(scenario?.execute, 'A scenario should be evaluated against the combined tags of feature, rule, and itself').to.equal(true);
        });

        it('Tags on an Examples section', () => {
            const definition = getFeatureDefinition(`${fixtureDirectory}/examples-tag-selection.feature`, '@examplesTag');

            const scenario = definition.scenarios.find((x) => x.name === 'Tagged Examples section');
            expect(scenario, 'A scenario whose Examples section alone matches should still be returned').to.not.equal(undefined);
            expect(scenario?.execute, "A scenario should not be selected by its Examples section's tags").to.equal(false);
        });

        it('No tag expression', () => {
            const definition = getFeatureDefinition(tagSelectionFile);

            const allScenarios = definition.scenarios.concat(definition.rules.flatMap((rule) => rule.scenarios));

            expect(allScenarios.length, 'The fixture should contribute every scenario for the check').to.equal(4);
            allScenarios.forEach((scenario) => {
                expect(scenario.execute, `"${scenario.name}" should be marked for execution when no tag expression is supplied`).to.equal(true);
            });
        });

        it('Invalid tag expression', () => {
            const expression = '@a @b';

            let error: Error | undefined;

            try {
                getFeatureDefinition(`${fixtureDirectory}/valid-feature.feature`, expression);
            }
            catch (thrown) {
                error = thrown as Error;
            }

            expect(error?.message, 'An invalid tag expression should be reported as a parse failure').to.equal(
                `Failed to parse tag expression: "${expression}"`,
            );
            expect(String(error?.cause), 'The parse failure should carry the parser diagnostics as its cause').to.equal(
                'Error: Tag expression "@a @b" could not be parsed because of syntax error: Expected operator.',
            );
        });
    });
});
