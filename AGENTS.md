# AGENTS.md — Exam Simulator

## JSON Format for Exam Data

Exam files live in `jsons/` and must match this structure:

```json
{
  "title": "BCA Practice Exam",
  "shortTitle": "BCA Practice Exam",
  "description": "60 multiple-choice questions covering four topics.",
  "defaultTimeLimit": 90,
  "defaultCount": 60,
  "countOptions": [60, 30, 15],
  "questions": [
    {
      "section": "Topic Name",
      "q": "Question text here?",
      "o": [
        "Option A",
        "Option B",
        "Option C",
        "Option D"
      ],
      "a": 0
    }
  ]
}
```

### Required Fields

| Field | Type | Description |
|-------|------|-------------|
| `title` | string | Full exam name |
| `questions` | array | Array of question objects |

### Optional Fields

| Field | Type | Default |
|-------|------|---------|
| `shortTitle` | string | falls back to `title` |
| `description` | string | `"{N} questions."` |
| `defaultTimeLimit` | number (minutes) | 60 |
| `defaultCount` | number | `questions.length` |
| `countOptions` | array of numbers | `[questions.length]` |

### Each Question

| Field | Type | Description |
|-------|------|-------------|
| `section` | string | Topic/category name |
| `q` | string | Question text |
| `o` | array[2–8] | Answer options (strings); usually four |
| `a` | integer or array of integers | Index of the correct answer, or an array of indices for a checkbox question |

#### Checkbox (multi-answer) questions

Make `a` an array to turn a question into a checkbox question. Options are then labelled with Roman numerals (I, II, III, …) and shown as checkboxes, the question shows "Select N answers.", and it only counts as correct if the selected set matches `a` exactly (no partial credit):

```json
{
  "section": "Storage",
  "q": "Which TWO are Amazon S3 storage classes?",
  "o": ["S3 Standard", "EC2 Spot", "S3 Glacier", "Lambda", "VPC"],
  "a": [0, 2]
}
```

### Tips

- Keep `section` values consistent across related questions so section breakdown works
- Text in `q` and `o` renders as normal prose; newlines (`\n`) are preserved as line breaks
- Wrap multiline code in a fenced block (```` ``` ````, optionally with a language like ```` ```yaml ````) — it renders as a monospace code block, with the surrounding text staying as prose:
  ```json
  "q": "Given:\n```yaml\nkind: ClusterPolicy\nmetadata:\n  name: require-labels\n```\nWhat does this policy do?"
  ```
- Wrap short code inside a sentence in single backticks (`` `kyverno apply` ``) to render it as inline code
- Newlines alone never trigger code formatting — unfenced multiline text (in questions or options) always renders as prose
- The `a` field is **0-indexed**: 0 = first option, 3 = fourth option (also for each index in a checkbox question's array)
- Questions are randomized each attempt, so order doesn't matter for fairness

### Registering New Exams

1. Add the JSON file to `jsons/`
2. Register the filename in `js/app.js` in the `EXAM_FILES` array

### Custom Exams at Runtime

Users can also upload or paste their own JSON via the "or load your own exam" section on the start screen. The same format applies.

Custom exams are saved in the browser's `localStorage` under the key `examSimulator.customExams` (an array of `{ id, data, updatedAt }`). The start screen lists them with **Use**, **Edit** (opens the JSON in the textarea; saving validates and overwrites it) and **Delete** actions. Stored entries that fail validation are skipped on load.
