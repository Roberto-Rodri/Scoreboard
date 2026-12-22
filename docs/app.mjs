import { bestTimes, evaluate, formatTime, onlineCards, paperCards, target } from './game.mjs'
import { lesson } from './lesson.mjs'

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
const picks = new Set()

// Only scores and the sound setting persist. A lesson or a race can run without storage.
// Retain the original storage keys so returning players keep their scores.
const memory = new Map()
let temporary = false
function read(key, fallback) {
  try {
    const raw = temporary ? null : localStorage.getItem('tense-trek.' + key)
    if (raw !== null) return JSON.parse(raw)
  } catch { temporary = true }
  return memory.get(key) ?? fallback
}

function write(key, value) {
  memory.set(key, value)
  try {
    localStorage.setItem('tense-trek.' + key, JSON.stringify(value))
  } catch { temporary = true }
}

function standings(category) {
  const rows = read(category, [])
  return Array.isArray(rows) ? bestTimes(rows) : []
}

let sound = read('sound', true)
let context
function beep(notes = [520]) {
  if (!sound || !window.AudioContext) return
  context ??= new AudioContext()
  if (context.state === 'suspended') context.resume()
  notes.forEach((hz, i) => {
    const at = context.currentTime + 0.095 * i
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = 'triangle'
    oscillator.frequency.value = hz
    gain.gain.setValueAtTime(0.065, at)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.16)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(at)
    oscillator.stop(at + 0.17)
  })
}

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

function modal(title, body) {
  dialog.innerHTML = `<button class="tool square dismiss" aria-label="Close" data-action="close">${icon('close')}</button>
    <h2 id="dialog-title">${title}</h2>${body}`
  dialog.showModal()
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
    <p>Find the <strong>three sentences with mistakes</strong> out of nine. Only rounds with all three correct picks make the leaderboard.</p>
    <h3>Online</h3><p>Start with a short lesson. When you’re ready, start the timer, select three sentences and press <strong>Finish</strong>.</p>
    <h3>Physical</h3><p>Print the cards and spread them out. The teacher explains the tense. Press the red button to start, collect three cards, then press it again to stop. The teacher checks the card numbers.</p>
    <p class="aside">A keyboard’s Enter key also works as the buzzer.</p>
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
    ${physical ? `<p>Teach the present perfect continuous, then spread the nine printed cards face up. Connect a buzzer that sends <kbd>Enter</kbd> or use the keyboard.</p>
      ${button('print', icon('print') + 'Print 9 cards', 'secondary')}
      <p>Collect the three cards with mistakes between the two buzzer presses. Keep them for the teacher to check.</p>`
    : `<p>Select the <strong>three sentences with mistakes</strong>. Press Finish to stop the clock. Only a perfect round earns a place on the leaderboard.</p>`}
    <label for="nickname">Player nickname</label>
    <input id="nickname" name="nickname" autocomplete="off" placeholder="Enter a nickname" required maxlength="20">
    <p class="aside">Choose a nickname to keep your name private. Scores stay in this browser.</p>
    <button type="submit" class="primary">${physical ? 'Get ready' : 'Start round'}</button>
    ${physical ? '' : button('review', 'Review lesson', 'text-button')}
  </form>`)
  $('#nickname').value = player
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
    if (physical) buzzer(false)
    else start()
  }
}

function buzzer(running) {
  const action = running ? 'Stop' : 'Start'
  render(running ? 'running' : 'ready', `
    <div class="eyebrow">Physical · ${escapeText(player)}</div>
    <h2>${running ? 'Find the 3 mistakes' : 'Ready for the buzzer?'}</h2>
    <div class="clock">00:00.00</div>
    <button class="buzzer" data-action="buzz"><span>${action}</span></button>
    <p>Press the red button or <kbd>Enter</kbd> to ${action.toLowerCase()}.</p>`)
  screen.classList.add('buzzer-screen')
}

function start() {
  if (mode === 'physical') {
    cards = paperCards
    buzzer(true)
  } else {
    cards = onlineCards()
    selection(false)
  }
  started = performance.now()
  tick()
  beep([523, 784])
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
    <p>${verify ? 'Time is frozen. Select the three numbers on the cards the player handed in.' : 'Select three sentences that use the present perfect continuous incorrectly.'}</p>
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
    $('#count').textContent = 'Deselect a card to swap it.'
    return
  }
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
  beep([392, 262])
  scene = 'stopped'
  $('#nav').disabled = true
  $('.buzzer').disabled = true
  $('.buzzer').classList.add('is-pressed')
  setTimeout(() => {
    $('#nav').disabled = false
    selection(true)
  }, 140)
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
    beep([523, 659, 784, 1047])
  } else beep([392, 330])

  const reviews = cards.filter(c => c.incorrect || picks.has(c.id)).map(card => {
    const hit = card.incorrect && picks.has(card.id)
    const label = hit ? 'Found' : card.incorrect ? 'Missed' : 'Already correct'
    return `<article><div class="${hit ? 'good' : 'warn'}">Card ${card.id} · ${label}</div>
      ${card.incorrect ? '<del>' + card.text + '</del>' : ''}
      <strong>${card.right}</strong><p>${card.reason}</p></article>`
  }).join('')
  render('results', `<section class="panel">
    <div aria-hidden="true" class="result-guide ${perfect ? 'celebrating' : ''}"></div>
    <div class="eyebrow">${modes[mode]} · ${escapeText(player)} · ${formatTime(elapsed)}</div>
    <h2>${perfect ? 'All 3 found!' : found + ' of 3 found'}</h2>
    <p>${message}</p>
    ${temporary ? '<p class="aside">Storage unavailable. Scores last for this visit only.</p>' : ''}
    <div class="actions">
      ${button('scores', icon('trophy') + 'Leaderboard', 'secondary')}
      ${button('retry', mode === 'physical' ? 'Next player' : 'Play again')}
    </div>
    ${mode === 'online' ? '<h3>Review your answers</h3>' + reviews + button('review', 'Review lesson', 'text-button')
    : '<p class="aside">Return all nine cards and mix them up before the next round.</p>'}
  </section>`)
}

function scores() {
  const rows = standings(boardMode)
  const table = rows.length ? `<ol>${rows.map((entry, i) =>
    `<li><span>${i + 1}</span><strong>${escapeText(entry.name)}</strong><time>${formatTime(entry.ms)}</time></li>`).join('')}</ol>`
    : '<p class="empty">No scores yet. Find all three mistakes to earn a spot!</p>'
  modal('Leaderboard', `
    <div class="tabs">${Object.entries(modes).map(([id, label]) =>
      `<button data-action="board" data-mode="${id}" aria-pressed="${id === boardMode}">${label}</button>`).join('')}</div>
    ${table}
    <p class="aside">Top 10 · Best time per nickname · ${temporary ? 'Temporary scores for this visit only' : 'Saved in this browser only'}</p>
    ${rows.length ? button('confirmClear', 'Clear ' + modes[boardMode] + ' scores', 'text-button') : ''}`)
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
  review() { step = 0; answers.length = 0; teach() },
  next() { step++; teach() },
  previous() { if (step > 0) { step--; teach() } else home() },
  answer(node, id) {
    answers[step] = id
    showFeedback()
    $('.actions').scrollIntoView({ block: 'nearest' })
  },
  audio() {
    sound = !sound
    write('sound', sound)
    soundButton()
    if (sound) beep()
  },
  print: () => window.print(),
  buzz() {
    if (scene === 'running') return stop()
    if (scene !== 'ready') return
    start()
    const cap = $('.buzzer')
    cap.classList.add('is-pressed')
    setTimeout(() => cap.classList.remove('is-pressed'), 140)
  },
  pick,
  finish: () => scene === 'verify' ? results() : stop(),
  retry() {
    if (mode === 'physical') player = ''
    setup()
  },
  quit() {
    modal('Exit this round?', `<p>This attempt won’t be saved. ${scene === 'running' ? 'The clock is still running.' : ''}</p>
      <div class="actions">${button('leave', 'Exit', 'secondary')}${button('close', 'Keep playing')}</div>`)
  },
  leave() { dialog.close(); home() },
  scores() { boardMode = mode; scores() },
  board(node) {
    boardMode = node.dataset.mode
    scores()
    $('[data-mode="' + boardMode + '"]').focus()
  },
  confirmClear() {
    modal('Clear scores?', `<p>This removes all ${modes[boardMode]} scores from this browser.</p>
      <div class="actions">${button('cancelClear', 'Cancel', 'secondary')}${button('clear', 'Clear scores')}</div>`)
  },
  cancelClear: scores,
  clear() { write(boardMode, []); scores() }
}

document.addEventListener('click', event => {
  const node = event.target.closest('button[data-action]')
  if (!node || node.disabled) return
  if (!['audio', 'finish', 'buzz'].includes(node.dataset.action)) beep()
  actions[node.dataset.action](node, Number(node.dataset.id))
})

// Return focus to the race after a dialog or a sound toggle so the next
// Enter from the hardware always reaches the clock.
function focusBuzzer() {
  if (mode === 'physical' && ['ready', 'running'].includes(scene)) screen.focus({ preventScroll: true })
}
dialog.addEventListener('close', focusBuzzer)
$('#audio').addEventListener('click', focusBuzzer)

// A USB buzzer behaves like Enter. Intercept it only on the two race screens.
// Holding the button must never start and stop the same attempt.
document.addEventListener('keydown', event => {
  if (event.key !== 'Enter' || event.isComposing) return
  if (event.repeat) { event.preventDefault(); return }
  if (dialog.open || mode !== 'physical' || !['ready', 'running'].includes(scene)) return
  if (event.target.closest('header button')) return
  event.preventDefault()
  actions.buzz()
})

$('#print-sheet').innerHTML = paperCards.map(card =>
  `<div><b>Between Tenses <span>${card.id}</span></b><p>${card.text}</p>
    <span class="print-guide"><img src="assets/guide.svg" alt=""></span></div>`).join('')
soundButton()
home()
