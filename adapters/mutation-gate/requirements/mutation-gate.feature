Feature: Mutation Gate
    User Story: As a contributor, I want the mutation gate to reach the result of one run over the whole variant matrix as quickly as what it already knows allows, so that a push waits only as long as the code's change demands and the gate is never worth skipping

    Notes:
      - The gate is a module's mutation run, made in rounds. It tests the module's mutants on the module's variant matrix: the runner variants its mutation command names, in the variant matrix's order (runner-variants/requirements/runner-variant-interface.feature)
      - The run's tests are every test on that matrix, whichever rounds run them
      - In a reported line, a bracketed count reads with its noun, singular for one: "1 mutant", "3 mutants"
      - A module's break threshold and report path are set in its Stryker configuration. Its test list is mutation-tests.txt, beside that configuration

    Not claimed:
      - Tests that detect a mutant only on some runs, by chance

    Out of scope:
      - A mutation run over fewer variants than the module's variant matrix, which is Stryker's own
      - How the commands and hooks run the gate

    Rule: Mutants are killed if a test on any variant detects them

        Scenario: Mutant only the last variant detects
            Given a mutant that only a test on the variant matrix's last variant detects
            When the gate runs
            Then the report shows the mutant as killed by that test

        Scenario: Mutant no test detects
            Given <a mutant no test on any variant detects>
            When the gate runs
            Then the report shows the mutant as undetected

            Examples:
                | a mutant no test on any variant detects    |
                | a mutant some tests cover but none detects |
                | a mutant no test covers                    |

    Rule: Listed killers and new tests run first

        Scenario: New tests
            Given a test list lacking some tests
            And mutants that only those tests detect, some of them only on the variant matrix's last variant
            When the gate runs
            Then the run reports: "round 1  test list: [killers] on [runner variants], [new tests] on [runner variants], [mutants]   [compile errors]   [detected]   0 remain"
            And no further round runs

        Scenario: Test list holding a test both as a killer and not
            Given a test list holding one test twice, once as a killer and once not
            When the gate runs
            Then the first round runs that test as a listed killer

    Rule: Later rounds run only the mutants still undetected

        Scenario: Mutants each round leaves to the next variant
            Given a test list whose killers leave mutants undetected
            And each variant in the variant matrix detects some of the mutants the variants before it leave
            When the gate runs
            Then the run reports a round for the listed killers, then one for each variant in the variant matrix's order:
                """
                round 1  test list: [killers] on [runner variants], [mutants]   [compile errors]   [detected]   [remaining]
                round 2  [variant]: [tests], [mutants]                                     [detected]   [remaining]
                …
                round [n]  [variant]: [tests], [mutants]                                   [detected]   0 remain
                """
            And the columns of the round lines align
            And each round tests only the mutants the round before it left

        Scenario: Round leaving no mutant
            Given the tests of <a round> detect every mutant left to it
            When the gate runs
            Then no further round runs

            Examples:
                | a round                             |
                | the first round                     |
                | a variant's round before the last's |

    Rule: Without a usable test list, the run starts on the first variant

        Scenario: Unusable test list
            Given <an unusable test list>
            When the gate runs
            Then the run reports: "round 1  [first variant]: [tests], [mutants]   [compile errors]   [detected]   [remaining]"
            And every mutant has its status on the whole variant matrix

            Examples:
                | an unusable test list                        |
                | no test list                                 |
                | a test list naming no test that exists       |
                | a test list holding every test and no killer |

    Rule: One report covers every mutant

        Scenario: Run over several rounds
            Given mutants detected in different rounds
            When the gate runs
            Then the run reports: "report: [path]"
            And the report shows every mutant once, with its final status and the test that detected it
            And the report shows as a mutant's covering tests those of the rounds that tested it
            And the run's output holds no round's own report
            And the run passes

    Rule: Scores below the module's break threshold fail the run

        Scenario: Score below the break threshold
            Given a mutant no test detects
            And the score falls below the module's break threshold
            When the gate runs
            Then the run fails
            And the run reports: "mutation score [score]% ([detected] of [valid] detected)"
            And the run reports: "undetected: [file]:[line]:[column] [mutator]"

        Scenario: Undetected mutant with the score at the break threshold
            Given a mutant no test detects
            And the score is at the module's break threshold
            When the gate runs
            Then the run passes
            And the run reports: "undetected: [file]:[line]:[column] [mutator]"

    Rule: A completed run updates the test list to match its result

        Scenario: Test list differing from the run
            Given <a test list differing from the run>
            When the gate runs
            Then the test list holds exactly the run's tests, sorted by title
            And each test is marked as a killer when the report shows it as a mutant's killer, and not otherwise
            And the run reports: "test list changed: [tests added] added, [tests removed] removed, [killers added] added, [killers removed] removed"

            Examples:
                | a test list differing from the run               |
                | no test list                                     |
                | a test list lacking a test the run finds         |
                | a test list lacking a killer the run finds       |
                | a test list holding a test the run does not find |

        Scenario: Listed killer that no longer kills
            Given a test list marking as a killer a test that no longer detects any mutant
            When the gate runs
            Then the report shows no mutant as killed by that test
            And the test list marks that test as not a killer

        Scenario: Test list matching the run
            Given a test list holding exactly the run's tests and killers
            When the gate runs
            Then the test list is unchanged
            And the run reports: "test list unchanged"

        Scenario: Run with an undetected mutant
            Given a test list lacking a test the run finds
            And a mutant no test detects
            When the gate runs
            Then the run fails
            And the test list holds exactly the run's tests and killers

    Rule: Two branches' test lists merge without conflict

        Scenario: Test lists rewritten on two branches
            Given two branches that each rewrote the test list of <a module>
            When one branch is merged into the other
            Then the merge completes without conflict
            And the test list holds every line of both branches' lists

            Examples:
                | a module            |
                | core                |
                | the adapters module |

    Rule: A failed round leaves the report and test list unchanged

        Scenario: Round failing on a later variant
            Given mutants that only tests on the variant matrix's last variant detect
            And a test on that variant that fails with no mutant active
            And a test list lacking a test the run finds
            And a report from an earlier run
            When the gate runs
            Then the run fails, reporting: "round [round] ([variants]) failed: [cause]"
            And the earlier run's report is unchanged
            And the test list is unchanged
