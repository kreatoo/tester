const EXAM_FILES = ['bca.json', 'bca2.json', 'capa.json', 'otca.json', 'kca.json', 'kca2.json']
const EXAM_DIR = 'jsons/'
let customExams = {}

function validateExamJson(data) {
  if (!data || typeof data !== 'object') throw new Error('Root must be a JSON object.')
  if (!data.title || typeof data.title !== 'string') throw new Error('Missing or invalid "title" (must be a string).')
  if (!Array.isArray(data.questions) || data.questions.length === 0) throw new Error('Missing or empty "questions" array.')
  data.questions.forEach((q, i) => {
    const n = i + 1
    if (!q.section || typeof q.section !== 'string') throw new Error(`Question #${n}: missing or invalid "section".`)
    if (!q.q || typeof q.q !== 'string') throw new Error(`Question #${n}: missing or invalid "q" (question text).`)
    if (!Array.isArray(q.o) || q.o.length < 2 || q.o.length > 8) throw new Error(`Question #${n}: "o" must be an array of 2-8 options.`)
    q.o.forEach((opt, j) => {
      if (typeof opt !== 'string') throw new Error(`Question #${n}: option ${j + 1} must be a string.`)
    })
    const max = q.o.length - 1
    const validIndex = v => Number.isInteger(v) && v >= 0 && v <= max
    if (Array.isArray(q.a)) {
      if (q.a.length === 0 || !q.a.every(validIndex) || new Set(q.a).size !== q.a.length) {
        throw new Error(`Question #${n}: "a" must be a non-empty array of unique integers 0-${max}.`)
      }
    } else if (!validIndex(q.a)) {
      throw new Error(`Question #${n}: "a" must be an integer 0-${max} (or an array of them for a checkbox question).`)
    }
  })
}

const CUSTOM_STORAGE_KEY = 'examSimulator.customExams'
let editingCustomKey = null
let customUpdatedAt = {}

// Saved custom exams: [{ id, data, updatedAt }] in localStorage. Falls back to
// memory only if localStorage is unavailable (e.g. blocked by privacy settings).
function readStoredExams() {
  try {
    const list = JSON.parse(localStorage.getItem(CUSTOM_STORAGE_KEY) || '[]')
    if (!Array.isArray(list)) return []
    return list.filter(e => {
      try { validateExamJson(e.data); return typeof e.id === 'string' } catch { return false }
    })
  } catch {
    return []
  }
}

function persistCustomExams() {
  const list = Object.entries(customExams).map(([key, data]) => ({
    id: key.slice('__custom_'.length),
    data,
    updatedAt: customUpdatedAt[key] || Date.now()
  }))
  try {
    localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(list))
    return null
  } catch (e) {
    return e && e.name === 'QuotaExceededError'
      ? 'Browser storage is full; this exam will only last until you close the page.'
      : 'Browser storage is unavailable; this exam will only last until you close the page.'
  }
}

function loadStoredExams() {
  readStoredExams().forEach(e => {
    const key = `__custom_${e.id}`
    customExams[key] = e.data
    customUpdatedAt[key] = e.updatedAt
  })
}

function newCustomKey() {
  return `__custom_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

function rebuildCustomOptions() {
  const sel = document.getElementById('exam-select')
  const current = sel.value
  sel.querySelectorAll('option').forEach(o => {
    if (o.value.startsWith('__custom_')) o.remove()
  })
  Object.entries(customExams).forEach(([k, v]) => {
    const o = document.createElement('option')
    o.value = k
    o.textContent = `Custom: ${v.title}`
    sel.appendChild(o)
  })
  if ([...sel.options].some(o => o.value === current)) sel.value = current
}

function renderSavedExams() {
  const wrap = document.getElementById('saved-exams')
  const entries = Object.entries(customExams)
  if (entries.length === 0) {
    wrap.innerHTML = ''
    wrap.style.display = 'none'
    return
  }
  wrap.style.display = 'block'
  wrap.innerHTML = '<div class="saved-exams-heading">Saved custom exams</div>'
  entries.forEach(([key, data]) => {
    const row = document.createElement('div')
    row.className = 'saved-exam' + (key === editingCustomKey ? ' editing' : '')
    row.innerHTML = `<div class="saved-exam-info"><div class="saved-exam-title">${esc(data.title)}</div>` +
      `<div class="saved-exam-meta">${data.questions.length} questions</div></div>`
    const actions = document.createElement('div')
    actions.className = 'saved-exam-actions'
    const mk = (label, cls, fn) => {
      const b = document.createElement('button')
      b.textContent = label
      b.className = cls
      b.onclick = fn
      actions.appendChild(b)
    }
    mk('Use', 'saved-use', () => selectExam(key))
    mk(key === editingCustomKey ? 'Editing…' : 'Edit', 'saved-edit', () => editCustomExam(key))
    mk('Delete', 'saved-delete', () => deleteCustomExam(key))
    row.appendChild(actions)
    wrap.appendChild(row)
  })
}

function selectExam(key) {
  document.getElementById('exam-select').value = key
  loadConfig(key)
}

function setEditMode(key) {
  editingCustomKey = key
  document.getElementById('custom-load-btn').textContent = key ? 'Save Changes' : 'Save Custom Exam'
  document.getElementById('custom-cancel-btn').style.display = key ? 'inline-block' : 'none'
  document.getElementById('custom-exam-divider').textContent = key
    ? `Editing: ${customExams[key].title}`
    : 'or load your own exam'
  renderSavedExams()
}

function editCustomExam(key) {
  if (!customExams[key]) return
  const textarea = document.getElementById('custom-json-textarea')
  textarea.value = JSON.stringify(customExams[key], null, 2)
  textarea.rows = 16
  document.getElementById('custom-error').textContent = ''
  setEditMode(key)
  textarea.focus()
  textarea.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

function cancelCustomEdit() {
  const textarea = document.getElementById('custom-json-textarea')
  textarea.value = ''
  textarea.rows = 6
  document.getElementById('custom-error').textContent = ''
  setEditMode(null)
}

function deleteCustomExam(key) {
  const data = customExams[key]
  if (!data) return
  if (!confirm(`Delete custom exam "${data.title}"? This can't be undone.`)) return
  delete customExams[key]
  delete customUpdatedAt[key]
  const err = persistCustomExams()
  document.getElementById('custom-error').textContent = err || ''
  if (editingCustomKey === key) cancelCustomEdit()
  rebuildCustomOptions()
  renderSavedExams()
  if (currentFile === key) selectExam(EXAM_FILES[0])
}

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

  const key = editingCustomKey && customExams[editingCustomKey] ? editingCustomKey : newCustomKey()
  customExams[key] = data
  customUpdatedAt[key] = Date.now()
  errorEl.textContent = persistCustomExams() || ''

  textarea.value = ''
  textarea.rows = 6
  document.getElementById('custom-file-input').value = ''
  setEditMode(null)
  rebuildCustomOptions()
  selectExam(key)
}

function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

// Checkbox (multi-answer) questions have an array in "a"; single-answer ones a number.
function isMulti(q) {
  return Array.isArray(q.a)
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']
function optionLabel(q, i) {
  return isMulti(q) ? ROMAN[i] : 'ABCDEFGH'[i]
}

function isChosen(q, ans, i) {
  return isMulti(q) ? Array.isArray(ans) && ans.includes(i) : ans === i
}

function isAnswerCorrect(q, ans) {
  if (!isMulti(q)) return ans === q.a
  return Array.isArray(ans) && ans.length === q.a.length && q.a.every(i => ans.includes(i))
}

function correctAnswerText(q) {
  if (!isMulti(q)) return `The correct answer is ${optionLabel(q, q.a)}.`
  const labels = [...q.a].sort((x, y) => x - y).map(i => optionLabel(q, i))
  const list = labels.length === 1 ? labels[0] : `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]}`
  return `The correct answer${labels.length === 1 ? ' is' : 's are'} ${list}.`
}

// Renders exam text: ```fenced``` blocks become code blocks, `inline` spans become
// inline code, everything else is prose with newlines preserved.
function renderRich(text) {
  const codeBlock = code => `<pre class="code-block"><code>${esc(code)}</code></pre>`
  const prose = t => t ? `<span class="prose">${esc(t).replace(/`([^`\n]+)`/g, '<code class="inline-code">$1</code>')}</span>` : ''
  if (!text.includes('```')) {
    return prose(text)
  }
  let html = ''
  let last = 0
  const fence = /```[^\n]*\n?([\s\S]*?)\n?```/g
  let m
  while ((m = fence.exec(text))) {
    html += prose(text.slice(last, m.index).replace(/^\n+|\n+$/g, ''))
    html += codeBlock(m[1])
    last = fence.lastIndex
  }
  html += prose(text.slice(last).replace(/^\n+|\n+$/g, ''))
  return html
}

let config = null
let questions = []
let currentIndex = 0
let answers = {}
let flagged = {}
let currentFilter = 'all'
let timer = null
let timeLeft = 0
let totalTime = 0
let examActive = false
let mode = 'exam'
let paused = false
let checked = {}
let currentFile = ''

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

function populateExamSelector() {
  const sel = document.getElementById('exam-select')
  EXAM_FILES.forEach(f => {
    const opt = document.createElement('option')
    opt.value = f
    const label = f.replace(/\.json$/, '').replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
    opt.textContent = label
    sel.appendChild(opt)
  })
  loadStoredExams()
  rebuildCustomOptions()
  renderSavedExams()
  document.getElementById('start-screen').style.display = 'none'
  if (EXAM_FILES.length > 0) loadConfig(EXAM_FILES[0])
}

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

function initUI() {
  document.getElementById('header-title').textContent = config.shortTitle || config.title
  document.getElementById('exam-title').textContent = config.title
  document.getElementById('exam-desc').textContent = config.description || `${config.questions.length} questions.`
  document.getElementById('time-limit').value = clampMinutes(config.defaultTimeLimit || 60)
  updateModeUI()

  const countSelect = document.getElementById('question-count')
  countSelect.innerHTML = ''
  const opts = config.countOptions || [config.questions.length]
  opts.forEach(c => {
    const opt = document.createElement('option')
    opt.value = c
    const label = c >= config.questions.length ? `${config.questions.length} (all)` : c
    opt.textContent = label
    if (c === (config.defaultCount || config.questions.length)) opt.selected = true
    countSelect.appendChild(opt)
  })
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function clampMinutes(value) {
  const n = parseInt(value)
  if (!Number.isFinite(n)) return 60
  return Math.max(1, n)
}

function clampTimeLimit() {
  const input = document.getElementById('time-limit')
  input.value = clampMinutes(input.value)
}

function updateModeUI() {
  const isTest = document.getElementById('mode-select').value === 'test'
  document.getElementById('start-btn').textContent = isTest ? 'Start Test' : 'Start Exam'
}

function setPaused(value) {
  paused = value
  document.getElementById('exam-view').classList.toggle('paused', paused)
  const btn = document.getElementById('pause-btn')
  btn.textContent = paused ? '▶ Resume' : '⏸ Pause'
  btn.classList.toggle('active', paused)
  document.getElementById('timer').classList.toggle('paused', paused)
}

function togglePause() {
  if (mode !== 'test' || !examActive) return
  setPaused(!paused)
}

function startExam() {
  const count = parseInt(document.getElementById('question-count').value)
  clampTimeLimit()
  const minutes = clampMinutes(document.getElementById('time-limit').value)
  mode = document.getElementById('mode-select').value === 'test' ? 'test' : 'exam'
  setPaused(false)
  document.getElementById('pause-btn').style.display = mode === 'test' ? 'inline-flex' : 'none'
  document.getElementById('submit-btn').textContent = mode === 'test' ? 'Submit Test' : 'Submit Exam'
  document.getElementById('check-row').style.display = mode === 'test' ? 'flex' : 'none'
  totalTime = minutes * 60
  timeLeft = totalTime

  const shuffled = shuffleArray([...config.questions])
  questions = shuffled.slice(0, count)

  currentIndex = 0
  answers = {}
  flagged = {}
  checked = {}
  currentFilter = 'all'

  document.getElementById('start-screen').style.display = 'none'
  document.getElementById('exam-view').style.display = 'block'
  document.getElementById('results-view').style.display = 'none'
  document.getElementById('total-q').textContent = questions.length

  updateTimer()
  if (timer) clearInterval(timer)
  timer = setInterval(tick, 1000)

  examActive = true
  renderQuestionGrid()
  showQuestion(0)
}

function tick() {
  if (paused) return
  timeLeft--
  updateTimer()
  if (timeLeft <= 0) {
    clearInterval(timer)
    submitExam()
  }
}

function updateTimer() {
  const m = Math.floor(timeLeft / 60)
  const s = timeLeft % 60
  const el = document.getElementById('timer')
  el.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  el.className = timeLeft < 60 ? 'warning' : ''
}

function showQuestion(index) {
  currentIndex = index
  const q = questions[index]
  document.getElementById('current-q').textContent = index + 1
  document.getElementById('section-label').textContent = q.section
  document.getElementById('progress-fill').style.width = `${((index + 1) / questions.length) * 100}%`
  const selectHint = isMulti(q) ? `<div class="select-hint">Select ${q.a.length} answer${q.a.length === 1 ? '' : 's'}.</div>` : ''
  document.getElementById('question-text').innerHTML = `<span class="q-number">${index + 1}.</span><div class="rich-text">${renderRich(q.q)}${selectHint}</div>`

  const flagBtn = document.getElementById('flag-btn')
  if (flagged[index]) {
    flagBtn.classList.add('flagged')
    flagBtn.innerHTML = '⚑ Flagged'
  } else {
    flagBtn.classList.remove('flagged')
    flagBtn.innerHTML = '⚑ Flag'
  }

  const opts = document.getElementById('options')
  opts.innerHTML = ''
  const isChecked = mode === 'test' && checked[index]
  const multi = isMulti(q)
  opts.classList.toggle('multi', multi)
  q.o.forEach((opt, i) => {
    const div = document.createElement('div')
    const chosen = isChosen(q, answers[index], i)
    let cls = 'option' + (chosen ? ' selected' : '')
    if (isChecked) {
      if (isChosen(q, q.a, i)) cls += ' correct'
      else if (chosen) cls += ' wrong'
    }
    div.className = cls
    const box = multi ? `<span class="checkbox-box">${chosen ? '✓' : ''}</span>` : ''
    div.innerHTML = `${box}<span class="option-letter">${optionLabel(q, i)}.</span><div class="option-text rich-text">${renderRich(opt)}</div>`
    div.onclick = () => selectOption(index, i)
    opts.appendChild(div)
  })

  updateCheckUI()
  document.getElementById('prev-btn').disabled = index === 0
  document.getElementById('next-btn').disabled = index === questions.length - 1

  updateQuestionGrid()
  updateFlaggedCount()
}

function selectOption(qIdx, optIdx) {
  const q = questions[qIdx]
  if (isMulti(q)) {
    const current = Array.isArray(answers[qIdx]) ? answers[qIdx] : []
    const next = current.includes(optIdx) ? current.filter(i => i !== optIdx) : [...current, optIdx].sort((x, y) => x - y)
    if (next.length) answers[qIdx] = next
    else delete answers[qIdx]
    delete checked[qIdx]
  } else {
    if (answers[qIdx] !== optIdx) delete checked[qIdx]
    answers[qIdx] = optIdx
  }
  if (currentFilter !== 'all') renderQuestionGrid()
  showQuestion(currentIndex)
}

function toggleFlag() {
  if (flagged[currentIndex]) {
    delete flagged[currentIndex]
  } else {
    flagged[currentIndex] = true
  }
  if (currentFilter !== 'all') renderQuestionGrid()
  showQuestion(currentIndex)
}

function nextQuestion() {
  const next = findNext(currentIndex, 1)
  if (next !== null) showQuestion(next)
}

function prevQuestion() {
  const prev = findNext(currentIndex, -1)
  if (prev !== null) showQuestion(prev)
}

function findNext(from, dir) {
  if (currentFilter === 'all') {
    const next = from + dir
    return next >= 0 && next < questions.length ? next : null
  }
  let i = from + dir
  while (i >= 0 && i < questions.length) {
    if (currentFilter === 'unanswered' && answers[i] === undefined) return i
    if (currentFilter === 'flagged' && flagged[i]) return i
    i += dir
  }
  return null
}

function setFilter(filter) {
  currentFilter = filter
  document.querySelectorAll('.filter-bar button').forEach(b => b.classList.remove('active'))
  document.getElementById(`filter-${filter}`).classList.add('active')
  renderQuestionGrid()
  if (filter === 'unanswered' && answers[currentIndex] !== undefined) {
    const first = findFirstInFilter()
    showQuestion(first !== null ? first : currentIndex)
  } else if (filter === 'flagged' && !flagged[currentIndex]) {
    const first = findFirstInFilter()
    showQuestion(first !== null ? first : currentIndex)
  } else {
    showQuestion(currentIndex)
  }
}

function findFirstInFilter() {
  if (currentFilter === 'all') return 0
  for (let i = 0; i < questions.length; i++) {
    if (currentFilter === 'unanswered' && answers[i] === undefined) return i
    if (currentFilter === 'flagged' && flagged[i]) return i
  }
  return null
}

function renderQuestionGrid() {
  const grid = document.getElementById('question-grid')
  grid.innerHTML = ''
  const filtered = getFilteredIndices()
  if (filtered.length === 0) {
    const msg = document.createElement('div')
    msg.textContent = currentFilter === 'flagged' ? 'No flagged questions.' : 'No unanswered questions.'
    msg.style.cssText = 'color:#999;font-size:14px;padding:20px;text-align:center;width:100%'
    grid.appendChild(msg)
    return
  }
  filtered.forEach(i => {
    const dot = document.createElement('div')
    dot.className = dotClass(i)
    dot.textContent = i + 1
    dot.onclick = () => showQuestion(i)
    grid.appendChild(dot)
  })
}

function checkAnswer() {
  if (mode !== 'test' || !examActive || checked[currentIndex]) return
  if (answers[currentIndex] === undefined) {
    const fb = document.getElementById('check-feedback')
    fb.textContent = 'Select an answer first.'
    fb.className = 'check-feedback hint'
    return
  }
  checked[currentIndex] = true
  showQuestion(currentIndex)
}

function updateCheckUI() {
  const btn = document.getElementById('check-btn')
  const fb = document.getElementById('check-feedback')
  const q = questions[currentIndex]
  if (mode === 'test' && checked[currentIndex]) {
    const ok = isAnswerCorrect(q, answers[currentIndex])
    btn.disabled = true
    fb.textContent = ok ? 'Correct!' : `Incorrect. ${correctAnswerText(q)}`
    fb.className = 'check-feedback ' + (ok ? 'ok' : 'bad')
  } else {
    btn.disabled = false
    fb.textContent = ''
    fb.className = 'check-feedback'
  }
}

function dotClass(i) {
  let cls = 'q-dot' + (answers[i] !== undefined ? ' answered' : '') + (i === currentIndex ? ' current' : '') + (flagged[i] ? ' flagged' : '')
  if (mode === 'test' && checked[i]) cls += isAnswerCorrect(questions[i], answers[i]) ? ' checked-correct' : ' checked-wrong'
  return cls
}

function updateQuestionGrid() {
  const dots = document.querySelectorAll('.q-dot')
  const filtered = getFilteredIndices()
  dots.forEach((dot, idx) => {
    const i = filtered[idx]
    dot.className = dotClass(i)
  })
}

function getFilteredIndices() {
  if (currentFilter === 'all') return questions.map((_, i) => i)
  if (currentFilter === 'unanswered') return questions.map((_, i) => i).filter(i => answers[i] === undefined)
  if (currentFilter === 'flagged') return questions.map((_, i) => i).filter(i => flagged[i])
  return questions.map((_, i) => i)
}

function updateFlaggedCount() {
  const count = Object.keys(flagged).length
  document.getElementById('flagged-count').textContent = count > 0 ? `${count} flagged` : ''
}

function submitExam() {
  examActive = false
  clearInterval(timer)
  setPaused(false)
  document.getElementById('pause-btn').style.display = 'none'
  document.getElementById('results-title').textContent = mode === 'test' ? 'Test Results' : 'Exam Results'
  document.getElementById('exam-view').style.display = 'none'
  document.getElementById('results-view').style.display = 'block'

  let correct = 0
  const sectionStats = {}

  questions.forEach((q, i) => {
    if (!sectionStats[q.section]) sectionStats[q.section] = { correct: 0, total: 0 }
    sectionStats[q.section].total++
    if (isAnswerCorrect(q, answers[i])) {
      correct++
      sectionStats[q.section].correct++
    }
  })

  const pct = Math.round((correct / questions.length) * 100)
  document.getElementById('score-pct').textContent = `${pct}%`
  document.getElementById('score-detail').textContent = `${correct} / ${questions.length} correct`

  const bar = document.getElementById('score-bar-fill')
  bar.style.width = `${pct}%`
  bar.className = 'score-fill' + (pct >= 70 ? ' good' : pct >= 50 ? ' ok' : ' bad')

  const bd = document.getElementById('section-breakdown')
  bd.innerHTML = '<h3 style="margin-bottom:8px">Section Breakdown</h3>'
  Object.entries(sectionStats).forEach(([section, stats]) => {
    const spct = Math.round((stats.correct / stats.total) * 100)
    bd.innerHTML += `<div class="section-row"><span class="label">${section}</span><span class="score">${stats.correct}/${stats.total} (${spct}%)</span></div>`
  })

  const rl = document.getElementById('review-list')
  rl.innerHTML = ''
  questions.forEach((q, i) => {
    const chosen = answers[i]
    const isCorrect = isAnswerCorrect(q, chosen)
    const div = document.createElement('div')
    div.className = 'review-item'
    let html = `<div class="q"><div class="q-head"><span class="q-number">${i + 1}.</span><div class="rich-text">${renderRich(q.q)}</div></div><span style="font-size:12px;color:#888">— ${esc(q.section)}</span>`
    if (flagged[i]) html += `<span class="flag-badge">⚑ Flagged</span>`
    html += '</div>'
    if (isMulti(q)) html += `<div class="select-hint">Select ${q.a.length}.</div>`
    q.o.forEach((opt, j) => {
      const isRight = isChosen(q, q.a, j)
      const isPicked = isChosen(q, chosen, j)
      const cls = isRight ? 'correct-answer-text' : (isPicked ? 'wrong-answer-text' : '')
      const marker = isRight ? ' ✓' : ''
      const chosenMarker = isPicked ? ' (Your answer)' : ''
      html += `<div class="a ${cls}"><span class="label">${optionLabel(q, j)}.</span><div class="opt-text rich-text">${renderRich(opt)}</div><span class="markers">${marker}${chosenMarker}</span></div>`
    })
    html += `<div style="margin-top:8px;font-weight:600;color:${isCorrect ? '#2e7d32' : '#c62828'}">${isCorrect ? 'Correct' : 'Incorrect'}</div>`
    div.innerHTML = html
    rl.appendChild(div)
  })
}

function restartExam() {
  document.getElementById('start-screen').style.display = 'block'
  document.getElementById('exam-view').style.display = 'none'
  document.getElementById('results-view').style.display = 'none'
  clearInterval(timer)
  examActive = false
  setPaused(false)
  document.getElementById('pause-btn').style.display = 'none'
}
