import { bestTimes, evaluate, formatTime, onlineCards, paperCards, target } from './game.mjs'
import { lesson } from './lesson.mjs'
import { voiceLesson } from './voice.mjs'
import { createSounds } from './sounds.mjs'
import { testBuzzer } from './buzzer-test.mjs'

const $ = selector => document.querySelector(selector)
const screen = $('#screen')
const dialog = $('dialog')
const modes = { online: 'Online', physical: 'Physical' }
let mode = 'online'
let boardMode
let scene = 'home'
let player = ''
let step = 0
const answers = []
let cards
let started
let elapsed
let frame
let narration
const picks = new Set()

// Only scores and the sound setting persist. A lesson or a race can run without storage.
// Retain the original storage keys so returning players keep their scores.
const memory = new Map()
const temporary = new Set()
function read(key, fallback) {
  if (temporary.has(key)) return memory.get(key) ?? fallback
  let raw
  try {
    raw = localStorage.getItem('tense-trek.' + key)
  } catch {
    // Never overwrite a board we couldn't read. Keep the last known scores.
    temporary.add(key)
    return memory.get(key) ?? fallback
  }
  try {
    const value = raw === null ? fallback : JSON.parse(raw)
    memory.set(key, value)
    return value
  } catch {
    // A damaged value can be replaced on the next save to this key alone.
    return memory.get(key) ?? fallback
  }
}

function write(key, value) {
  memory.set(key, value)
  if (temporary.has(key)) return
  try {
    localStorage.setItem('tense-trek.' + key, JSON.stringify(value))
  } catch { temporary.add(key) }
}

function standings(category) {
  const rows = read(category, [])
  return Array.isArray(rows) ? bestTimes(rows) : []
}

let sound = read('sound', true) !== false
const sounds = createSounds(sound)

function icon(id) {
  return `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`
}

function soundButton() {
  $('#audio').innerHTML = icon(sound ? 'sound' : 'muted')
  $('#audio').ariaLabel = sound ? 'Mute sound' : 'Enable sound'
  $('#audio').title = $('#audio').ariaLabel
}

function escapeText(text) {
  const span = document.createElement('span')
  span.textContent = text
  return span.innerHTML
}

function button(action, label, style = 'primary') {
  return `<button type="button" class="${style}" data-action="${action}">${label}</button>`
}

function render(next, html) {
  narration?.destroy()
  narration = undefined
  scene = next
  const home = scene === 'home'
  const locked = ['running', 'verify', 'ready'].includes(scene)
  $('.brand').hidden = home
  $('#scores').hidden = locked
  $('#nav').dataset.action = home ? 'help' : locked ? 'quit' : 'home'
  $('#nav').innerHTML = home ? icon('help') + 'How to play' : icon('home') + (locked ? 'Exit' : 'Home')
  screen.className = next
  delete screen.dataset.result
  screen.innerHTML = html
  window.scrollTo(0, 0)
  screen.focus({ preventScroll: true })
}

function modal(title, body, focusTarget) {
  narration?.pause()
  dialog.innerHTML = `<button class="tool square dismiss" aria-label="Close" data-action="close">${icon('close')}</button>
    <h2 id="dialog-title">${title}</h2>${body}`
  if (!dialog.open) dialog.showModal()
  // Replacing an open dialog's contents removes the focused control.
  if (focusTarget) dialog.querySelector(focusTarget)?.focus()
  if (!dialog.contains(document.activeElement)) dialog.querySelector('.dismiss').focus()
}

function home() {
  cancelAnimationFrame(frame)
  player = ''
  render('home', `
    <h1 class="logo" aria-label="Between Tenses"><span>Between</span> <span>Tenses</span></h1>
    <p class="tagline">Spot the mistakes in the <strong>present perfect continuous</strong>.</p>
    <div class="choose">Choose your mode</div>
    <div class="modes">
      <button class="mode online" data-action="online">
        <span class="sprite" aria-hidden="true"></span>
        <strong>Online</strong><span>Learn and play on screen</span>
      </button>
      <button class="mode physical" data-action="physical">
        <span class="sprite" aria-hidden="true"></span>
        <strong>Physical</strong><span>Play with cards and a buzzer</span>
      </button>
    </div>`)
}

function help() {
  modal('How to play', `
    <p>Both modes use the same nine cards. Find the <strong>three sentences with mistakes</strong> to qualify for the leaderboard.</p>
    <p>After the lesson, enter a nickname and choose <strong>Get ready</strong>. Press the red button or <kbd>Enter</kbd> to start.</p>
    <h3>Online</h3><p>Learn with the guide. Select three cards on screen and press <strong>Finish</strong> to stop the clock.</p>
    <h3>Physical</h3><p>Learn with your teacher. Collect three printed cards and press the buzzer again to stop the clock. Your teacher checks the numbers.</p>
    ${button('close', 'Got it')}`)
}

function teach() {
  const page = lesson[step]
  const last = step === lesson.length - 1
  const check = `<div class="practice">${page.answers.map(([text], i) =>
    `<button data-action="answer" data-id="${i}" aria-pressed="false">${text}</button>`).join('')}</div>
    <div role="status" class="feedback"></div>`
  render('lesson', `<div class="guide" aria-hidden="true"></div><section class="panel reading">
    <div class="eyebrow">Online lesson · ${step + 1} of ${lesson.length}</div>
    <h2>${page.title}</h2>${page.body}${check}
    <div class="actions">
      ${button('previous', 'Back', 'secondary')}
      <button class="primary" data-action="${last ? 'setup' : 'next'}" hidden>${last ? 'Continue to game' : 'Next'}</button>
    </div></section>`)
  screen.dataset.result = 'idle'
  if (answers[step] !== undefined) showFeedback()
}

function showFeedback() {
  const answer = answers[step]
  const [, explanation, correct] = lesson[step].answers[answer]
  document.querySelectorAll('.practice button').forEach((option, i) => {
    option.setAttribute('aria-pressed', i === answer)
  })
  $('.feedback').textContent = explanation
  screen.dataset.result = correct ? 'correct' : 'wrong'
  $('.lesson .actions .primary').hidden = !correct
}

function setup() {
  const physical = mode === 'physical'
  render('setup', `<form class="panel" id="join">
    <div class="eyebrow">${modes[mode]} mode</div>
    <h2>${physical ? 'Set up the cards' : 'Ready to play?'}</h2>
    ${physical ? `<p>Teach the tense, then shuffle the nine cards and cover them until the first press. Use a button that sends <kbd>Enter</kbd> or the keyboard.</p>
      <div class="actions">
        ${button('print', icon('print') + 'Print 9 cards', 'secondary')}
        ${button('testBuzzer', 'Test the buzzer', 'secondary')}
      </div>
      <p>Press <strong>Start</strong>, collect the three cards with mistakes and press <strong>Stop</strong>. Hand the cards to your teacher.</p>`
    : `<p>Press <strong>Start</strong> to reveal nine shuffled cards. Select the <strong>three sentences with mistakes</strong>, then press <strong>Finish</strong> to stop the clock.</p>`}
    <label for="nickname">Player nickname</label>
    <input id="nickname" name="nickname" autocomplete="off" placeholder="Enter a nickname" required maxlength="20">
    <p class="aside">Choose a nickname to keep your name private. Scores stay in this browser.</p>
    <button type="submit" class="primary">Get ready</button>
    ${physical ? '' : button('review', 'Review lesson', 'text-button')}
  </form>`)
  $('#nickname').value = player
  $('#nickname').oninvalid = () => sounds.play('limit')
  if (matchMedia('(pointer: fine)').matches) {
    $('#nickname').focus({preventScroll: true})
    $('#nickname').select()
  }
  $('#join').onsubmit = event => {
    event.preventDefault()
    player = $('#nickname').value.trim()
    if (!player) {
      $('#nickname').value = ''
      $('#nickname').reportValidity()
      return
    }
    picks.clear()
    cards = physical ? paperCards : onlineCards()
    sounds.play('forward')
    buzzer(false)
  }
}

function buzzer(running) {
  const action = running ? 'Stop' : 'Start'
  render(running ? 'running' : 'ready', `
    <div class="eyebrow">${modes[mode]} · ${escapeText(player)}</div>
    <h2>${running ? 'Find the 3 mistakes' : 'Ready for the buzzer?'}</h2>
    <div class="clock">00:00.00</div>
    <button class="buzzer" data-action="buzz"><span>${action}</span></button>
    <p>Press the red button or <kbd>Enter</kbd> to ${action.toLowerCase()}.</p>`)
  screen.classList.add('buzzer-screen')
}

function start() {
  started = performance.now()
  if (mode === 'physical') {
    buzzer(true)
    const cap = $('.buzzer')
    cap.classList.add('is-pressed')
    setTimeout(() => cap.classList.remove('is-pressed'), 140)
  } else selection(false)
  tick()
  sounds.play('start')
}

function tick() {
  $('.clock').textContent = formatTime(performance.now() - started)
  frame = requestAnimationFrame(tick)
}

function selection(verify) {
  render(verify ? 'verify' : 'running', `
    <div class="game-heading">
      <div><div class="eyebrow">${verify ? 'Teacher check' : 'Online'} · ${escapeText(player)}</div>
      <h2>${verify ? 'Which cards did they collect?' : 'Find the 3 mistakes'}</h2></div>
      <div class="clock">${verify ? formatTime(elapsed) : '00:00.00'}</div>
    </div>
    <p>${verify ? 'Time is frozen. Keep this check off the projector and select the three card numbers.' : 'Select three sentences that use the present perfect continuous incorrectly.'}</p>
    <div class="grid ${verify ? 'numbers' : ''}">
      ${cards.map(card => `<button data-action="pick" data-id="${card.id}" aria-pressed="false">
        <span class="number">${card.id}</span>${verify ? '' : card.text}${icon('check')}</button>`).join('')}
    </div>
    <div class="controls"><span aria-live="polite" id="count">0 of 3 selected</span>
      <button class="primary" data-action="finish" disabled>${verify ? 'Check cards' : 'Finish'}</button>
    </div>`)
}

function pick(node, id) {
  if (picks.has(id)) picks.delete(id)
  else if (picks.size < target) picks.add(id)
  else {
    sounds.play('limit')
    $('#count').textContent = 'Deselect a card to swap it.'
    return
  }
  // Keep the competition fair. The sound only reflects the selection state.
  sounds.play(picks.has(id) ? 'select' : 'deselect')
  node.setAttribute('aria-pressed', picks.has(id))
  $('#count').textContent = picks.size + ' of 3 selected'
  $('[data-action="finish"]').disabled = picks.size !== target
}

function stop() {
  elapsed = Math.floor((performance.now() - started) / 10) * 10
  cancelAnimationFrame(frame)
  if (mode === 'online') return results()
  // Freeze on the press. Leave the depressed cap visible briefly before
  // teacher verification without adding the animation time to the result.
  $('.clock').textContent = formatTime(elapsed)
  sounds.play('stop')
  scene = 'stopped'
  $('#nav').disabled = true
  $('.buzzer').disabled = true
  $('.buzzer').classList.add('is-pressed')
  setTimeout(() => {
    $('#nav').disabled = false
    selection(true)
  }, 140)
}

// Give both players the same review in printed number order, regardless of
// where the cards appeared. Only open the teacher's copy on request.
function answerReview() {
  const reviews = paperCards.filter(card => card.incorrect || picks.has(card.id)).map(card => {
    const hit = card.incorrect && picks.has(card.id)
    const label = hit ? 'Found' : card.incorrect ? 'Missed' : 'Already correct'
    return `<article><div class="${hit ? 'good' : 'warn'}">Card ${card.id} · ${label}</div>
      ${card.incorrect ? '<del>' + card.text + '</del>' : ''}
      <strong>${card.right}</strong><p>${card.reason}</p></article>`
  }).join('')
  return `<p>Say one correction aloud. What changed and why?</p>${reviews}
    <div class="practice-example">
      <h3>Try a new example</h3>
      <p>It’s 10 am. Two friends started practicing at 9 am and they’re still practicing. Can you describe it using <strong>since</strong> and then <strong>for</strong>?</p>
      <details><summary>Show both sentences</summary>
        <p>They have been practicing <strong>since 9 am</strong>.</p>
        <p>They have been practicing <strong>for an hour</strong>.</p>
      </details>
    </div>`
}

function results() {
  const { perfect, found } = evaluate(cards, picks)
  let message = 'Find all three to qualify for the leaderboard.'
  if (perfect) {
    const entry = { name: player, ms: elapsed }
    const rows = bestTimes([...standings(mode), entry])
    write(mode, rows)
    const rank = rows.indexOf(entry)
    message = rank === -1 ? 'Great work! The top 10 times stayed the same.' :
      'You placed #' + (rank + 1) + ' on this browser’s ' + modes[mode] + ' leaderboard!'
  }
  sounds.play(perfect ? 'win' : 'retry')

  render('results', `<section class="panel">
    <div aria-hidden="true" class="result-guide ${perfect ? 'celebrating' : ''}"></div>
    <div class="eyebrow">${modes[mode]} · ${escapeText(player)} · ${formatTime(elapsed)}</div>
    <h2>${perfect ? 'All 3 found!' : found + ' of 3 found'}</h2>
    <p>${message}</p>
    ${temporary.has(mode) ? '<p class="aside">Storage unavailable. Score changes last for this visit only.</p>' : ''}
    <div class="actions">
      ${button('scores', icon('trophy') + 'Leaderboard', 'secondary')}
      ${button('retry', mode === 'physical' ? 'Next player' : 'Play again')}
    </div>
    ${mode === 'online' ? '<h3>Review your answers</h3>' + answerReview() + button('review', 'Review lesson', 'text-button')
    : `<p>Ask the player to explain one correction. Shuffle and cover all nine cards for the next round.</p>
       <p class="aside">Only open the teacher review away from the projector.</p>
       ${button('teacherReview', 'Show teacher review', 'text-button')}`}
  </section>`)
}

function scores(focusTarget) {
  const rows = standings(boardMode)
  const table = rows.length ? `<ol>${rows.map((entry, i) =>
    `<li><span>${i + 1}</span><strong>${escapeText(entry.name)}</strong><time>${formatTime(entry.ms)}</time></li>`).join('')}</ol>`
    : '<p class="empty">No scores yet. Find all three mistakes to earn a spot!</p>'
  modal('Leaderboard', `
    <div class="tabs">${Object.entries(modes).map(([id, label]) =>
      `<button data-action="board" data-mode="${id}" aria-pressed="${id === boardMode}">${label}</button>`).join('')}</div>
    ${table}
    <p class="aside">Top 10 · Best time per nickname · ${temporary.has(boardMode) ? 'Temporary scores for this visit only. Saved scores may return on reload.' : 'Saved in this browser only'}</p>
    ${rows.length ? button('confirmClear', 'Clear ' + modes[boardMode] + ' scores', 'text-button') : ''}`, focusTarget)
}

const actions = {
  home, help, setup,
  close() { dialog.close() },
  online() {
    mode = 'online'
    actions.review()
  },
  physical() {
    mode = 'physical'
    setup()
  },
  review() {
    step = 0
    answers.length = 0
    render('guided', '')
    narration = voiceLesson(screen, {
      sound, sounds, setup, modal,
      read(index) { step = Math.min(index, lesson.length-1); teach() },
      answer(index, id) { answers[index] = id }
    })
  },
  next() { step++; teach() },
  previous() { if (step > 0) { step--; teach() } else home() },
  answer(node, id) {
    answers[step] = id
    sounds.play(lesson[step].answers[id][2] ? 'correct' : 'wrong')
    showFeedback()
    $('.actions').scrollIntoView({ block: 'nearest' })
  },
  audio() {
    sound = !sound
    sounds.setEnabled(sound)
    narration?.mute(!sound)
    write('sound', sound)
    soundButton()
    if (sound) sounds.play('tap')
  },
  print: () => window.print(),
  testBuzzer() {
    modal('Test the buzzer', '<div class="buzzer-test"></div>')
    testBuzzer(dialog, sounds.play)
  },
  buzz() {
    if (scene === 'ready') start()
    else if (scene === 'running' && mode === 'physical') stop()
  },
  pick,
  finish: () => scene === 'verify' ? results() : stop(),
  teacherReview() {
    modal('Teacher review', answerReview() + button('close', 'Hide answers'))
  },
  retry() {
    if (mode === 'physical') player = ''
    setup()
  },
  quit() {
    // Escape restores focus before the browser dispatches the close event.
    // The next Enter must reach the buzzer, even immediately after Escape.
    focusBuzzer()
    modal('Exit this round?', `<p>This attempt won’t be saved. ${scene === 'running' ? 'The clock is still running.' : ''}</p>
      <div class="actions">${button('leave', 'Exit', 'secondary')}${button('close', 'Keep playing')}</div>`)
  },
  leave() { dialog.close(); home() },
  scores() { boardMode = mode; scores() },
  board(node) {
    boardMode = node.dataset.mode
    scores('[aria-pressed="true"]')
  },
  confirmClear() {
    modal('Clear scores?', `<p>This removes all ${modes[boardMode]} scores from this browser.</p>
      <div class="actions">${button('cancelClear', 'Cancel', 'secondary')}${button('clear', 'Clear scores')}</div>`, '[data-action="cancelClear"]')
  },
  cancelClear() { scores('[data-action="confirmClear"]') },
  clear() { write(boardMode, []); scores('[aria-pressed="true"]') }
}

// These actions handle their own sounds once the outcome is known.
const contextual = new Set(['audio', 'answer', 'pick', 'finish', 'buzz'])
const navigation = {
  online: 'forward', physical: 'forward', review: 'forward', next: 'forward',
  setup: 'forward', retry: 'forward', previous: 'back', home: 'back',
  close: 'back', leave: 'back', cancelClear: 'back'
}
document.addEventListener('click', event => {
  if (event.target.closest('summary')) sounds.play('tap')
  const node = event.target.closest('button[data-action]')
  if (!node || node.disabled) return
  const action = node.dataset.action
  if (!contextual.has(action)) sounds.play(navigation[action] ?? 'tap')
  actions[action](node, Number(node.dataset.id))
})
dialog.addEventListener('cancel', () => sounds.play('back'))

// Listen for deliberate movement, ignoring touch taps, layout changes and
// focus placed by the game itself when opening screens or showing feedback.
const interactive = 'button:enabled, summary, input:enabled'
let hovered
document.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch' || event.buttons) return
  const next = event.target.closest(interactive)
  if (next && next !== hovered) sounds.play('move')
  hovered = next
})
let tabbing = false
document.addEventListener('keydown', event => { tabbing = event.key === 'Tab' })
document.addEventListener('keyup', () => { tabbing = false })
document.addEventListener('pointerdown', () => { tabbing = false })
document.addEventListener('focusin', event => {
  if (tabbing && event.target.matches(interactive)) sounds.play('move')
})

// Enter starts either mode. During online play it selects the focused card.
function buzzerActive() {
  return scene === 'ready' || (mode === 'physical' && scene === 'running')
}

function focusBuzzer() {
  if (buzzerActive()) screen.focus({ preventScroll: true })
}
dialog.addEventListener('close', () => {
  if (!dialog.open) dialog.replaceChildren()
})
$('#audio').addEventListener('click', focusBuzzer)

// A USB buzzer behaves like Enter. Intercept it only on the buzzer screens.
// Holding the button must never start and stop the same attempt.
document.addEventListener('keydown', event => {
  if (event.key !== 'Enter' || event.isComposing) return
  if (event.repeat) { event.preventDefault(); return }
  if (dialog.open || !buzzerActive()) return
  if (event.target.closest('header button')) return
  event.preventDefault()
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  actions.buzz()
})

$('#print-sheet').innerHTML = paperCards.map(card =>
  `<div><b>Between Tenses <span>${card.id}</span></b><p>${card.text}</p>
    <span class="print-guide"><img src="assets/guide.svg" alt=""></span></div>`).join('')
soundButton()
home()

if (location.hash === '#listen') actions.online()
