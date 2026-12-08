Feature: Table Cells
  Scenario: Padded and escaped cells
    Given the following values:
      |   padded   | a \| pipe | a \\ backslash | a \n newline |

    Examples:
      |   padded   | a \| pipe | a \\ backslash | a \n newline |
      |   padded   | a \| pipe | a \\ backslash | a \n newline |
