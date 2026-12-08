# Logger

The contract of the shared logger: how a call becomes a log event on the [execution record](./execution-record.md), how console mirroring is controlled, and how events attach to the execution that caused them.

The logger's own behaviour is specified in [utils/logger/requirements/](../../utils/logger/requirements/). Attribution in a run, inside spans included, is specified in [execution-record/every-fact-in-its-scope.feature](../../core/requirements/execution-record/every-fact-in-its-scope.feature).

## The API

The logger is a drop-in for `console`. It has the five level methods and satisfies a `ConsoleLike` interface, so helpers written against `ConsoleLike` accept either the real `console` or the logger.

Each method takes a message and optional structured detail: `logger.info(message, detail?)`. The second argument is data recorded beside the message, not values to substitute into it. printf-style calls that fold several arguments into one string are not supported.

```typescript
import { logger } from 'exempla';
```

| Method | Contract |
|---|---|
| `logger.debug(message, detail?)`, `logger.info(message, detail?)`, `logger.warn(message, detail?)`, `logger.error(message, detail?)` | Append a log event at that level: the message, formatted at the call, with any detail recorded beside it as a serialised copy |
| `logger.log(message, detail?)` | Alias for `logger.info(...)` |
| `logger.setConsoleLevel(level)` | Sets the console level: `'debug' \| 'info' \| 'warn' \| 'error' \| 'silent'` |
| `logger.getConsoleLevel()` | Returns the current console level |

These methods are the whole API. Exempla decides internally where events are written and which execution they belong to, so nothing the logger exposes can disturb the execution record.

A helper declares its dependency as `ConsoleLike` and accepts either the real `console` or the logger. Passing the logger sends the helper's diagnostics to the execution record:

```typescript
import { logger, type ConsoleLike } from 'exempla';

class RegistrationClient {
    constructor(private log: ConsoleLike = console) {}
    async submit(email: string) { this.log.info('submitting registration', { email }); }
}

new RegistrationClient(logger);   // on the record, and mirrored by level
new RegistrationClient();         // falls back to console
```

## Recording and mirroring

Every call is written to the execution record as a [log event](./execution-record.md#the-events) at the moment it is made, whatever its level. The **console level** only controls which calls also print to the console.

- The default console level is `'error'`. Error events print, and everything else is recorded silently.
- `'info'` prints your own diagnostics too, and `'silent'` turns mirroring off entirely.
- The console level never affects the execution record, which carries every event.
- Detail is copied at the call, so changing the value afterwards does not change the event. A value that cannot serialise is recorded as its formatted string instead. A log call never throws, whatever the detail carries.
- A mirrored event prints its recorded detail beside the message, through the same console method.
- Without `executionRecordFile`, calls mirror by level and record nothing.

The console level is per-process state. Set it in a setup file the test runner loads in every process, as each runner's guide shows. The [configuration file](./configuration.md#one-run-per-process) is the wrong place, because it evaluates once, in the launching process.

### Errors in detail

An `Error` passed as detail, or nested anywhere inside it, is recorded as an object of its fields, so the caught error keeps its reason on the record:

```typescript
try {
    await startRegistrationService();
} catch (error) {
    logger.error('Registration service failed to start', error);
    throw error;
}
```

- The object holds the error's `name`, `message` and `stack`, its `cause` when it has one, and each of its own enumerable properties, such as a `code` or an HTTP status. A cause that is itself an `Error` is recorded the same way.
- Each field is copied at the call, as detail is. A field that cannot serialise is recorded as its formatted string on its own, so `name`, `message` and `stack` are recorded whatever the other fields hold.
- An error class's own `toJSON` is ignored.
- Of the error's non-enumerable fields beyond `name`, `message` and `stack`, only `cause` and an `AggregateError`'s `errors` are read. Each `Error` among the errors is recorded the same way, in order.
- Only an `Error` takes this shape. A plain object with a `message` or `stack` property is detail like any other.
- The console receives the recorded object, so a mirrored error prints as its recorded fields rather than as Node renders an `Error`.

A thrown `Error` takes the same shape on the execution record, as its [thrown detail](./execution-record.md#shapes). So does an `Error` in the [configuration's metadata](./configuration.md#metadata). Claims: [errors.feature](../../utils/serialiser/requirements/errors.feature).

## Attribution

A log event belongs to the code that caused it, not to whatever ran at the same time. It carries the coordinates, `executionId` and `spanId` of the call graph that made the call, however deep the call sits and across asynchronous boundaries. So each scenario's logs read correctly however the runner interleaved the run.

- A call inside a test function belongs to that execution. Per-test setup belongs inside the test, above `given.met()`. There its diagnostics stay on their scenario, and its failure blocks the test rather than failing it.
- A call while a [span](./test-api.md#spans) is open belongs to that span. It carries the span's `spanId`, with the coordinates and `executionId` of wherever the span attaches. A call in a nested span carries the innermost span. In the [acceptance report](./acceptance-report.md#the-shape), the entry lands on the span alone.
- A call with no span or execution belongs to the run, with every coordinate, the `executionId` and the `spanId` `null`. That covers a hook's work outside any span, and any call made outside a test file's execution.
- Attribution follows the call graph. A callback subscribed outside the execution, such as a process-wide event listener, belongs to the run, even if it fires while a test is running. Subscribe inside the test to keep its diagnostics on the scenario.

```typescript
rule('Account owners recover locked accounts by email', ({ scenario, span }) => {
    before(() => span('Start the mail catcher', async () => {
        logger.info('Starting the mail catcher');      // → the rule's span
        mailCatcher = await startMailCatcher();
    }));

    after(async () => {
        await mailCatcher.stop();
        logger.info('Stopped the mail catcher');       // → the run: no execution or span
    });

    scenario('Requesting a reset link', async ({ given, span }) => {
        // ... lock the account, then given.met()

        await account.service.requestResetLink({ email: account.user.email });
        const mail = await inbox.nextMail();
        logger.info('Reset email received');           // → this execution
        // ...
    });
});
```

## Runner-written events

Exempla logs through the same logger, so the reason a scenario did not run can reach the console:

| Level | Written when | Content |
|---|---|---|
| `debug` | `given.met()` is called | Confirmation that the precondition was met |
| `error` | The Given phase throws, [blocking](./test-api.md#preconditions-and-givenmet) the test | `Test blocked before the test precondition was met:` and the thrown value |
| `warn` | A test declares its precondition unmet | `Test skipped because the test precondition was declared unmet:` and the stated reason |

These log events serve the console. The structured form of each fact is on the execution's own events beside them. Only the error event prints at the default console level. A declared skip's reason is always on the record, but reaches the console only at a console level of `'warn'` or lower.
