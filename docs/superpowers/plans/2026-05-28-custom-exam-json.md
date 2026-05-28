# Custom Exam JSON — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Allow users to upload or paste their own exam JSON files alongside the built-in exams.

**Architecture:** Add a "Custom Exam" section to the existing start screen. On load, validate the JSON structure, then feed it into the existing exam pipeline (dropdown selector + config loading). The custom exam is stored in-memory (not persisted).

**Tech Stack:** Vanilla JS (FileReader API for upload), HTML, CSS

---

### Task 1: HTML — Add custom exam section to start screen

**Files:**
- Modify: `index.html:119` (inside start-screen, after settings div)

- [ ] **Add custom exam HTML**

Edit `index.html` to add a custom exam section after the settings div (line ~119), inside the start-screen div:

Old:
```html
<div class="settings">
  <label>Exam: <select id="exam-select" onchange="loadConfig(this.value)"></select></label>
  <label>Time limit: <input type="number" id="time-limit" value="90" min="1" max="180"> minutes</label>
  <label>Question count: <select id="question-count"></select></label>
</div>
```

New:
```html
<div class="settings">
  <label>Exam: <select id="exam-select" onchange="loadConfig(this.value)"></select></label>
  <label>Time limit: <input type="number" id="time-limit" value="90" min="1" max="180"> minutes</label>
  <label>Question count: <select id="question-count"></select></label>
</div>
<div class="custom-exam-section">
  <div class="custom-exam-divider">or load your own exam</div>
  <div class="custom-exam-controls">
    <input type="file" id="custom-file-input" accept=".json">
    <textarea id="custom-json-textarea" placeholder="Paste exam JSON here..." rows="6"></textarea>
    <button id="custom-load-btn" class="primary" onclick="loadCustomExam()">Load Custom Exam</button>
    <div id="custom-error" class="custom-error"></div>
  </div>
</div>
```

- [ ] **Verify HTML structure**

Read `index.html` around line 115-135 to confirm the new section renders inside `#start-screen`.

---

### Task 2: CSS — Style custom exam section

**Files:**
- Modify: `css/style.css`

- [ ] **Add custom exam styles**

Append to `css/style.css`:

```css
.custom-exam-section{border-top:1px solid #e0e0e0;margin-top:24px;padding-top:24px;text-align:left;max-width:480px;margin-left:auto;margin-right:auto}
.custom-exam-divider{font-size:12px;text-transform:uppercase;color:#aaa;letter-spacing:1px;margin-bottom:16px;text-align:center}
.custom-exam-controls{display:flex;flex-direction:column;gap:12px}
#custom-file-input{font-size:14px;padding:8px 0}
#custom-json-textarea{width:100%;padding:12px;border:1px solid #ccc;border-radius:6px;font-size:13px;font-family:'Courier New',Consolas,monospace;resize:vertical;box-sizing:border-box}
#custom-load-btn{align-self:flex-start;padding:10px 24px;font-size:14px;background:#1a1a2e;color:#fff;border:none;border-radius:6px;cursor:pointer}
#custom-load-btn:hover{background:#2d2d5e}
.custom-error{color:#c62828;font-size:13px;min-height:20px}
```

---

### Task 3: JS — Validation and custom exam loading

**Files:**
- Modify: `js/app.js`

- [ ] **Add `EXAM_FILES` sentinel and custom exam memory**

At the top of `js/app.js`, after `const EXAM_DIR = 'jsons/'`:

```js
let customExams = {} // key -> parsed config
let nextCustomId = 0
```

- [ ] **Add `validateExamJson` function**

After `esc()` function:

```js
function validateExamJson(data) {
  if (!data || typeof data !== 'object') throw new Error('Root must be a JSON object.')
  if (!data.title || typeof data.title !== 'string') throw new Error('Missing or invalid "title" (must be a string).')
  if (!Array.isArray(data.questions) || data.questions.length === 0) throw new Error('Missing or empty "questions" array.')
  data.questions.forEach((q, i) => {
    const n = i + 1
    if (!q.section || typeof q.section !== 'string') throw new Error(`Question #${n}: missing or invalid "section".`)
    if (!q.q || typeof q.q !== 'string') throw new Error(`Question #${n}: missing or invalid "q" (question text).`)
    if (!Array.isArray(q.o) || q.o.length !== 4) throw new Error(`Question #${n}: "o" must be an array of exactly 4 options.`)
    q.o.forEach((opt, j) => {
      if (typeof opt !== 'string') throw new Error(`Question #${n}: option ${j + 1} must be a string.`)
    })
    if (typeof q.a !== 'number' || q.a < 0 || q.a > 3 || !Number.isInteger(q.a)) throw new Error(`Question #${n}: "a" must be an integer 0-3.`)
  })
}
```

- [ ] **Add `loadCustomExam` function**

After `validateExamJson`:

```js
function loadCustomExam() {
  const textarea = document.getElementById('custom-json-textarea')
  const errorEl = document.getElementById('custom-error')
  let jsonStr = textarea.value.trim()

  if (!jsonStr) {
    errorEl.textContent = 'Paste exam JSON or choose a file first.'
    return
  }

  let data
  try {
    data = JSON.parse(jsonStr)
    validateExamJson(data)
  } catch (e) {
    errorEl.textContent = e.message
    return
  }

  errorEl.textContent = ''
  const key = `__custom_${nextCustomId++}`
  customExams[key] = data

  const sel = document.getElementById('exam-select')
  const opt = document.createElement('option')
  opt.value = key
  opt.textContent = `Custom: ${data.title}`
  sel.appendChild(opt)
  sel.value = key

  const sorted = [...EXAM_FILES, ...Object.keys(customExams)]
  // remove any old custom entries and re-add sorted
  sel.querySelectorAll('option').forEach(o => {
    if (o.value.startsWith('__custom_')) o.remove()
  })
  Object.entries(customExams).forEach(([k, v]) => {
    const o = document.createElement('option')
    o.value = k
    o.textContent = `Custom: ${v.title}`
    sel.appendChild(o)
  })
  sel.value = key

  loadConfig(key)
}
```

- [ ] **Update `loadConfig` to handle custom exams**

Replace `loadConfig` function (line 35-57) to check for custom exam keys:

Old `loadConfig`:
```js
function loadConfig(file) {
  currentFile = file
  document.getElementById('loading-screen').style.display = 'block'
  document.getElementById('start-screen').style.display = 'none'

  fetch(EXAM_DIR + file)
    .then(r => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return r.json()
    })
    .then(data => {
      config = data
      document.getElementById('loading-screen').style.display = 'none'
      document.getElementById('start-screen').style.display = 'block'
      initUI()
    })
    .catch(err => {
      document.getElementById('loading-screen').style.display = 'none'
      document.getElementById('error-screen').style.display = 'block'
      document.getElementById('error-message').textContent =
        `Failed to load "${EXAM_DIR + file}": ${err.message}. Make sure the file exists in the jsons/ folder and serve via a local HTTP server.`
    })
}
```

New `loadConfig`:
```js
function loadConfig(file) {
  currentFile = file
  document.getElementById('loading-screen').style.display = 'block'
  document.getElementById('start-screen').style.display = 'none'

  if (file.startsWith('__custom_') && customExams[file]) {
    config = customExams[file]
    document.getElementById('loading-screen').style.display = 'none'
    document.getElementById('start-screen').style.display = 'block'
    initUI()
    return
  }

  fetch(EXAM_DIR + file)
    .then(r => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return r.json()
    })
    .then(data => {
      config = data
      document.getElementById('loading-screen').style.display = 'none'
      document.getElementById('start-screen').style.display = 'block'
      initUI()
    })
    .catch(err => {
      document.getElementById('loading-screen').style.display = 'none'
      document.getElementById('error-screen').style.display = 'block'
      document.getElementById('error-message').textContent =
        `Failed to load "${EXAM_DIR + file}": ${err.message}. Make sure the file exists in the jsons/ folder and serve via a local HTTP server.`
    })
}
```

- [ ] **Wire file input to populate textarea**

After `loadCustomExam`, add:

```js
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('custom-file-input').addEventListener('change', function () {
    const file = this.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      document.getElementById('custom-json-textarea').value = reader.result
      document.getElementById('custom-error').textContent = ''
    }
    reader.onerror = () => {
      document.getElementById('custom-error').textContent = 'Failed to read file.'
    }
    reader.readAsText(file)
  })
})
```

Also update the existing `DOMContentLoaded` handler — it currently only calls `populateExamSelector()`. Since we now have two listeners, we can merge them:

Old `document.addEventListener('DOMContentLoaded', () => populateExamSelector())`

Replace with the merged handler (file-input change handler above + populateExamSelector):

```js
document.addEventListener('DOMContentLoaded', () => {
  populateExamSelector()
  document.getElementById('custom-file-input').addEventListener('change', function () {
    const file = this.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      document.getElementById('custom-json-textarea').value = reader.result
      document.getElementById('custom-error').textContent = ''
    }
    reader.onerror = () => {
      document.getElementById('custom-error').textContent = 'Failed to read file.'
    }
    reader.readAsText(file)
  })
})
```
