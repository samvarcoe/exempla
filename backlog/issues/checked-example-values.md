# Consider: check example values against their Examples columns

*Raised 2026-10-30, while settling that [cells are content, not data](../../core/design/test-api.md#design-decisions).*

## Idea

Teams arriving from Cucumber often write concrete values in Examples tables. Exempla reads only the first column, so a test's `examples` array can hold one value while the table states another, and nothing notices.

Where a test's example entry has a field whose name matches a column header, binding could compare the field's value with the row's cell, and fail on a mismatch. Values stay typed and declared in the test, so nothing flows from the requirements into the test, and no conversion layer returns. The table and the test can then never disagree wherever both state a value.

## Why it waits

The stance that columns are content holds for 0.9, and the README's *Differences from Cucumber* states it. The preview's testers show whether the drift bites.

## Questions for the design phase

- **Comparison rules.** Cells are strings and fields are typed. Lean: primitives only, compared as strings, with any other value refused when its field matches a header.
- **Opt-in by naming.** Whether a matching field name is enough, or a field that matches by accident needs a way out.
- **Data tables and doc strings.** Whether anything comparable applies, given no field names them.

## Done when

It is designed, specified and built as a feature, or is rejected with a reason recorded in the [test API design](../../core/design/test-api.md).
