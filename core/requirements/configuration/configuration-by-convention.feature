Feature: Configuration by Convention
    User Story: As a tester, I want Exempla to find my configuration by convention, so that wiring Exempla into a project is one file and one line, with no wrong place to load it

    Notes:
      - The conventional names, in order, are exempla.config.ts, exempla.config.js and exempla.config.mjs
      - The runner settings Exempla refuses a run without are specified in supported-runners/

    Out of scope:
      - Per-process setup in the configuration file

    Rule: The configuration file is found by convention

        Scenario: Configuration file in the working directory
            Given the working directory holds a configuration file named <a conventional name>
            When the test suite is executed
            Then the run executes under that file's configuration

            Examples:
                | a conventional name |
                | exempla.config.ts   |
                | exempla.config.js   |
                | exempla.config.mjs  |

        Scenario: Several conventional files in the working directory
            Given the working directory holds <several conventionally named configuration files>
            When the test suite is executed
            Then the run executes under the configuration of the first name in the conventional order

            Examples:
                | several conventionally named configuration files            |
                | exempla.config.ts, exempla.config.js and exempla.config.mjs |
                | exempla.config.js and exempla.config.mjs                    |

        Scenario: Configuration file named by EXEMPLA_CONFIG
            Given the working directory holds a conventionally named configuration file
            And EXEMPLA_CONFIG names another configuration file by <a path form>
            When the test suite is executed
            Then the run executes under the named file's configuration

            Examples:
                | a path form      |
                | a relative path  |
                | an absolute path |

        Scenario: No configuration file
            Given the working directory holds no conventionally named configuration file
            When the test suite is executed
            Then an error is thrown: "No configuration file found: looked for exempla.config.ts, exempla.config.js and exempla.config.mjs in [working directory]"
            And no tests are executed

        Scenario: EXEMPLA_CONFIG naming no file
            Given the working directory holds a conventionally named configuration file
            And EXEMPLA_CONFIG holds <a value naming no file>
            When the test suite is executed
            Then an error is thrown: "EXEMPLA_CONFIG names no file: \"[value]\" resolved to [path]"
            And no tests are executed

            Examples:
                | a value naming no file    |
                | a path with no file at it |
                | an empty value            |

    Rule: The configuration is the file's default export

        Scenario: Configuration computed as the file evaluates
            Given the configuration file computes its configuration from the environment
            When the test suite is executed
            Then the run executes under the computed configuration

        Scenario: Configuration file holding on a top-level await
            Given the configuration file's evaluation holds on a top-level await
            When the test suite is executed
            Then the run executes under the awaited configuration

        Scenario: Default export that is not an object
            Given the configuration file has <a default export that is not an object>
            When the test suite is executed
            Then an error is thrown: "Configuration file must export a configuration object as its default export [[configuration file]]"
            And no tests are executed

            Examples:
                | a default export that is not an object |
                | no default export                      |
                | a null default export                  |
                | a string default export                |
                | a function default export              |

        Scenario: Configuration file that throws while evaluating
            Given the configuration file throws as it evaluates
            When the test suite is executed
            Then an error is thrown
            And the error reports the file's error
            And no tests are executed
