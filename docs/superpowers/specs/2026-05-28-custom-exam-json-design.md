# Custom Exam JSON — Design

## Overview

Allow users to load their own exam data via file upload or pasting JSON, supplementing the built-in exams from `jsons/`.

## UX

A "Custom Exam" section is added to the start screen below the existing exam selector:

```
[Exam: dropdown ▼]
[Time limit: ___]  [Question count: dropdown ▼]
─────────────────────────────
Custom Exam
[Choose File] or paste JSON below:
[textarea rows="8"]
[Load Custom Exam]
```

- **File upload:** `<input type="file" accept=".json">` — reads the file and populates the textarea + validates
- **Paste:** User pastes JSON directly into the textarea, clicks "Load"
- On success: the exam is added to the dropdown selector (e.g. `Custom: My Exam`) and auto-selected, the textarea/button hide
- On error: red error text shown below the textarea

## Validation

- Must parse as valid JSON
- Must have `title` (string) and `questions` (non-empty array)
- Each question must have: `section` (string), `q` (string), `o` (array of 4 strings), `a` (integer 0-3)
- First invalid question is reported with its index

## Data Flow

```
User uploads/pastes JSON
  ↓
parseAndValidateCustomExam(json)
  ↓ valid
  ↓
add to EXAM_FILES-derived list as pseudo-entry
auto-select it in dropdown
loadConfig(custom) with in-memory data
  ↓
user starts exam (unchanged flow)
```

## Error Handling

- Invalid JSON → "Invalid JSON: [parse error]"
- Missing/invalid fields → "Question #[N]: missing field 'o'"
- Valid JSON but wrong structure → descriptive message with what's expected

## Files Changed

- `index.html` — add custom exam section to start screen
- `css/style.css` — styles for new elements
- `js/app.js` — validation logic, custom exam loading, integration with existing flow
