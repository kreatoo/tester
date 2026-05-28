# Exam Simulator

A browser-based exam simulator for practice tests. Loads multiple-choice questions from JSON files and provides a timed exam experience with scoring and review.

## Features

- Timed exams with configurable duration
- Multiple question count options (e.g., 15, 30, or all 60)
- Question flagging for later review
- Filter by all / unanswered / flagged questions
- Section-level score breakdown
- Full review with correct/incorrect answers highlighted

## Project Structure

```
├── index.html          Main HTML page
├── css/style.css       Stylesheet
├── js/app.js           Application logic
├── jsons/              Exam data (JSON format)
│   ├── bca.json
│   ├── bca2.json
│   └── capa.json
├── .gitignore
└── README.md
```

## Usage

1. Serve the project via a local HTTP server:
   ```bash
   python3 -m http.server
   # or
   npx serve
   ```
2. Open the server URL in your browser (e.g. http://localhost:8000)
3. Select an exam, configure time/number of questions, and click **Start Exam**

> **Note:** The app requires an HTTP server because it loads JSON files via `fetch()`. Opening `index.html` directly from the file system will not work.

## Adding Exams

Add new JSON files to the `jsons/` directory and register them in the `EXAM_FILES` array at the top of `js/app.js`.

### JSON Format

```json
{
  "title": "Exam Title",
  "shortTitle": "Short Title",
  "description": "Description shown on the start screen.",
  "defaultTimeLimit": 90,
  "countOptions": [60, 30, 15],
  "questions": [
    {
      "section": "Topic Name",
      "q": "Question text?",
      "o": ["Option A", "Option B", "Option C", "Option D"],
      "a": 0
    }
  ]
}
```

## License

Unlicense
