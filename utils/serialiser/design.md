# Serialiser

## Motivation

Values reach the [execution record](../../core/design/execution-record.md) from three places: the detail of a log call, a value a test or span throws, and the metadata a configuration declares. Each needs a JSON-safe copy taken at the moment, so that what the record holds is what the value was then, whatever is later done to it.

A plain JSON round trip loses an `Error` whole. Its name, message, stack and cause are all non-enumerable, so the copy is `{}`:

```typescript
JSON.stringify({ error: new Error('Registration service failed to start') });
// '{"error":{}}'
```

The error is the value a failing run most needs, and it can sit anywhere: as a log call's detail, nested inside it, thrown, or declared in metadata. If each caller takes its own copy, the same error reads differently depending on where it landed, and each copy drifts on its own. With one sub-module doing the copying, a value reads the same wherever it lands. Its callers need the value copied, and need not know how.

## Story: Values

As a contributor, I want one call that takes a JSON-safe copy of any value bound for the record, so that a value reads the same wherever it lands and later changes to it never reach the record

### Acceptance Criteria

- AC1: A value is copied as JSON writes it, at the moment of the call; a later mutation of the value never reaches the copy
- AC2: The strict form accepts only what JSON writes without loss: `null`, booleans, strings, finite numbers, and arrays and plain objects of them, a value with its own JSON form, and an `Error`. It rejects anything else with an error naming the key and what was found, or JSON's reason for a cycle
- AC5: The strict form omits a property whose value is `undefined`, as JSON does
- AC3: The lenient form never throws: a value JSON cannot write is copied as its formatted string
- AC4: An `Error` anywhere in a value is copied in the error shape, in either form

### Specifications

| Requirement | Test |
|---|---|
| [`values.feature`](requirements/values.feature) | [`values.spec.ts`](tests/acceptance/specs/values.spec.ts) |

## Story: Errors

As a tester, I want an error recorded with its reason and its fields wherever it lands on the record, so that a failure can be investigated from the record alone

### Acceptance Criteria

- AC1: An error is recorded with its name, message and stack, its cause when it has one, and its own enumerable properties, each copied at the call
- AC2: A cause that is itself an `Error` is recorded in the same shape
- AC3: An error's own `toJSON` is ignored
- AC4: A property that cannot serialise degrades to its formatted string on its own, so the name, message and stack are recorded whatever the other properties hold
- AC5: An `AggregateError` is recorded with its errors, in order, each `Error` among them in the same shape

### Specifications

| Requirement | Test |
|---|---|
| [`errors.feature`](requirements/errors.feature) | [`errors.spec.ts`](tests/acceptance/specs/errors.spec.ts) |

## Story: Thrown Values

As an integrator, I want any thrown value recorded with a name and a message, so that every failure on the record reads the same way whatever was thrown

### Acceptance Criteria

- AC1: A thrown `Error` is recorded in the error shape
- AC2: Any other thrown value is named by its type, keeps its `message` property when that is a string and its string form otherwise, and carries no stack

### Specifications

| Requirement | Test |
|---|---|
| [`thrown-values.feature`](requirements/thrown-values.feature) | [`thrown-values.spec.ts`](tests/acceptance/specs/thrown-values.spec.ts) |

## Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| A sub-module of its own | One utils sub-module serialises log detail, thrown values and metadata | One value reads the same wherever it lands, and each caller can change without the others. Rejected: the logger owning it, which has core import a logging module to serialise. Rejected: core owning it, which the logger cannot import, since core depends on the logger |
| Copied through JSON | A copy is a JSON round trip of the value | The copy is exactly what lands on the line. Rejected: `structuredClone`, which throws on functions and still differs from the line written |
| A strict and a lenient form | `serialise` throws on a value that cannot serialise; `serialiseOrFormat` falls back to its formatted string | A bad metadata value is a configuration mistake to report before the run, while a log call must never crash the test that made it. Rejected: one lenient function with metadata validated first, which makes two passes over the value that can disagree |
| The strict form accepts a closed set | The strict form names what it accepts, and rejects everything else (Values AC2) | The values JSON copies with loss are open-ended: every built-in or class whose state JSON cannot see records as `{}`. A plain object is a test anyone can apply. Rejected: refusing each lossy kind by name, which misses the next one. Cost: a class instance, even one with only public fields, is spread into a plain object first |
| A value's own JSON form is accepted | The strict form takes a value's `toJSON` result and checks it by the same rule (Values AC2) | A `toJSON` method is the value's own declaration of its JSON form, and a `Date` is natural metadata. Rejected: plain data only, which makes every caller convert a `Date` itself |
| An `undefined` property is omitted | The strict form drops a property whose value is `undefined` rather than rejecting it (Values AC5) | Metadata is commonly read from environment variables, and an unset one reads `undefined`: `{ branch: process.env.BRANCH }`. JSON omits the property, so the record holds no false value. Rejected: refusing it, which fails the run in any environment that lacks one variable. Cost: a misspelt variable name leaves no trace on the record |
| An error is structured | An `Error` anywhere in a value records as an object of its fields (Errors AC1) | It stays queryable data and reads like any other value. Rejected: the error's formatted string, which keeps everything but turns it into prose |
| An error carries its cause and own fields | Beside name, message and stack, the copy keeps `cause` and every own enumerable property | A wrapped error's reason is in its `cause`, and a field like `code` or an HTTP status is often the most useful fact. Rejected: name, message and stack only, which drops the fields a plain JSON copy keeps. Cost: the shape is open, so a reader cannot rely on any field beyond the three |
| An error's own `toJSON` is ignored | The error shape ignores whatever `toJSON` an error class defines (Errors AC3) | Name, message and stack are then guaranteed on every error, logged, thrown or declared. Rejected: honouring `toJSON`, which lets a library drop the stack and leaves thrown detail with no fixed shape |
| An aggregate's errors are recorded | Beside the cause, an `AggregateError`'s `errors` is the one non-enumerable field read (Errors AC5) | The errors are the aggregate's whole content: without them it records a message and nothing it gathered. Rejected: every own property, enumerable or not, which records whatever a library hides from logging, often large or circular |
| An error degrades per property, in both forms | A property of an error that cannot serialise records as its formatted string, even in the strict form (Errors AC4) | Thrown detail is typed, and a string in its place breaks every reader. Rejected: the whole value degrading, which loses the shape for one bad field. Rejected: the strict form throwing for a bad error property, which gives one error two shapes depending on where it lands |

## Out of Scope

- **Objects with no enumerable state, in the lenient form.** A `Map`, a `Set`, a `WeakMap` and the like copy as `{}`, as JSON writes them.
- **Error-like objects.** Only an `Error` takes the error shape; a plain object with a `message` or `stack` property is a value like any other.
- **Non-enumerable error fields other than the cause and an `AggregateError`'s errors.**
- **An error whose `toJSON` throws, inside a value.** It fails the copy as any value that cannot serialise does: the strict form throws, the lenient form records the formatted string. A thrown error is unaffected.
- **The requirements snapshot.** Core builds it from the parsed features, by the record's own rules for the snapshot. It is not the copy of an arbitrary value.
