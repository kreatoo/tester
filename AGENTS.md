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
| `o` | array[4] | Four answer options (strings) |
| `a` | integer | Index of correct answer (0–3) |

### Tips

- Keep `section` values consistent across related questions so section breakdown works
- Options can contain newlines (`\n`) — they'll render in monospace font
- The `a` field is **0-indexed**: 0 = first option, 3 = fourth option
- Questions are randomized each attempt, so order doesn't matter for fairness

### Registering New Exams

1. Add the JSON file to `jsons/`
2. Register the filename in `js/app.js` in the `EXAM_FILES` array

### Custom Exams at Runtime

Users can also upload or paste their own JSON via the "or load your own exam" section on the start screen. The same format applies.
