# Design Philosophy

Exempla binds Gherkin feature files to test code to form executable specifications. This document records the reasoning behind that purpose: what an executable specification is, why it is worth having, and why the project takes the shape it does.

---

## What an executable specification is

A requirement is a claim about behaviour: in a given situation, the system must act in a given way. A specification is a collection of such claims, and together they describe what the system is for.

A claim of this kind is not a record of something that happened once. It describes a situation, and it binds every occasion that fits the description. "When a customer submits a valid order, a confirmation is sent" says nothing about a particular customer on a particular day. It says what must hold whenever the situation arises. A claim like that can be agreed, consulted, and reasoned about entirely on its own. What it cannot do is tell you whether it is true.

A specification is *executable* when each of its claims is bound to an automated check that answers one question: does the claim hold? Run the checks and the document is no longer a description you must take on trust. It is a set of claims the system has answered.

The shape of the binding follows from the question. One claim gets one answer, so claims and checks naturally correspond one to one. How the check produces its answer is entirely open: executability dictates no mechanism.

## The value of executable specifications

Writing a specification has benefits this document takes as given. Writing behaviour down settles the design, builds consensus and establishes accountability. This project is concerned with what *execution* adds, which is two things:

**Acceptance testing.** The checks become the system's acceptance tests. At any moment the team can put every claim to the system and get an answer. That lowers the risk and cost of change, because a regression shows up as soon as a claim stops holding. Validation should not be an event that happens once before release. It should be available on demand, across the whole specification, for the life of the system.

**Living documentation.** Ordinary documentation decays. It describes the system as it stood when someone last wrote it down, and nothing signals when the two drift apart. A reader cannot tell a faithful page from a stale one, which quietly poisons trust in all of it. An executable specification stays a reliable account of behaviour because it cannot drift silently. The artefact the reader consults is the same one that is continuously validated against the running system. A green run says that the system behaves as expected, and that the document still describes it accurately.

## Why keep requirements and tests separate?

If claims and checks correspond one to one, why not fold them into a single artefact and let well-named tests be the specification?

Because, apart from validation, the requirement doesn't need the test. Every other use of a requirement is served by the claim alone: reading it, agreeing it, or reasoning about how a new behaviour fits with it. And the claim serves best when it is stated abstractly.

The validation of a requirement can be a distraction. A good test can limit itself to describing the interaction with the system, but most tests are full of incidental detail that supports the check and obscures the intent. Writing tests is also, by definition, a technical exercise, which doesn't lend itself to collaborative sessions with the wider team. Testing decisions will naturally dominate the discussion.

Just as a good test is concerned only with *what* a system does, not *how* the system works, a good requirement describes *what* must be validated, not *how* it should be checked. **The test is the implementation of the requirement.** The interface can change, the tooling can change, and the whole checking mechanism can be rewritten, while the claim survives untouched. It survives for the same reason a well-tested implementation can be refactored without breaking its tests.

Separation gives the two artefacts appropriate lifecycles. A requirement changes when the team decides the behaviour should change. A test changes when the validation mechanism changes. Merge them, and every test update churns the requirement record. Separate them, and each artefact changes only for its own reasons.

## Why mirror the requirements and the tests?

Claims and checks correspond one to one at every level: a scenario and its test, a rule and its group of tests, a feature file and its test file. Exempla carries that correspondence through to the layout. The tests form a tree that mirrors the requirements, so each feature file's test file sits at the same path below the test root as the feature file sits below the requirements root.

Adopting Exempla is therefore a commitment to organise a test suite around its executable specification. In return, the layout becomes something the run checks:

- **Either file is found from the other by position.** No search, and no string to follow.
- **Every test file answers for exactly one feature file.** A test file with no feature file at its path fails the run, and one naming any other feature file is refused.
- **Drift is loud.** A feature file moved without its test file breaks the pairing on the next run.

The mirror asks nothing of the requirements. A test that changes because its requirement changed is upkeep of the specification, and moving a test file with its feature file is the same work at the file level. What the separation of requirements and tests guards against is requirements shaped to serve the test infrastructure. The mirror never asks for that: requirements lead, and tests follow.

## Why Gherkin?

If requirements are to lead, their format matters. A claim must be specific enough to validate, structured enough to bind to a check programmatically, and readable enough to serve as the shared point of reference for everyone with a stake in the behaviour, technical or not.

Gherkin is a structured, human-readable format with a grammar simple enough for machines to parse. Given, When and Then name the three parts of a behavioural claim: the situation, the action, and the required outcome. The vocabulary in between is the domain's own. So a feature file is a requirements document first, written in the team's language, that a tool can also navigate. Features, rules and scenarios give claims an addressable structure without asking the author to write a line of code.

The format is surprisingly effective for something so simple. Writing behaviour down in concrete, structured language forces the author to confront what they actually know. Understanding often turns out to be incomplete the moment someone tries to state it precisely. That is the format doing its job before any check has run.

## Why not Cucumber?

Gherkin originated as the specification language for Cucumber, and Cucumber deserves credit for popularising the idea that human-readable specifications could serve as executable tests. It demonstrated to many teams the benefit of a shared artefact that is simultaneously a requirements document and a test contract. The trouble is, Cucumber's machinery gets in the way of its primary purpose: answering whether a given claim holds.

The problematic design choice is the translation layer. Cucumber puts pattern-matched glue code between the specification and the test implementation. Each line of Gherkin maps to a step definition. Step definitions are meant to be shared across scenarios, composed into higher-level workflows, and maintained as a codebase of their own beside the tests. Given Cucumber's original ambition, this seemed a reasonable trade-off: a shared library of step definitions would let scenarios be written in natural domain language and executed with no further translation.

In practice, the causality reverses. The step library constrains how scenarios can be expressed. Authors must phrase requirements in ways that match existing step definitions or accept the overhead of writing new ones. The specification language, which should be shaped by the domain, ends up shaped by the implementation. This compromises the core value of Gherkin: that requirements are articulated in terms meaningful to the team, not in terms convenient for the test infrastructure.

## Why a plugin, not a test runner?

The project's value lives in a narrow scope: the binding between requirements and tests. The goal is to realise that value as effectively as possible, avoiding the pitfalls of Cucumber and preserving the full expressive power of Gherkin. The project leans on existing tooling for everything else, building and owning no more than the binding requires.

Mocha, Vitest, Playwright and WebdriverIO are popular, stable and under active maintenance, and a team has usually chosen one already. Each pairs a test framework, the API tests are written against, with a test runner, the tool that launches and reports them. Mocha, Vitest and Playwright are each both, and the WebdriverIO testrunner runs Mocha. The framework's nested suite-and-test model is the shape a specification already has: features, rules and scenarios map onto it naturally. The runner brings a large range of helpful features for functional testing and good integrations with other testing and development tools.

So Exempla is a plugin for the test framework a team already uses, not a test runner that replaces it. It has no opinion about how tests execute, only that every test it registers answers for a claim in a feature file. The aim is that consumers keep their runner's entire ecosystem, from its modes and reporters to IDE integration. The project keeps a small maintenance surface, with no need to chase that ecosystem to stay current.

Exempla retains the virtues of BDD: structured specifications, requirement-test traceability and collaborative design. It does so whilst discarding the machinery that made Cucumber painful to work with. Tests are plain functions. Each test maps directly to a scenario. There is no glue code, no shared state, and no indirection. The specification layer remains; the translation layer is gone.