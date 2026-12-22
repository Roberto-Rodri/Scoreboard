import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deckVersion, target, paperCards, onlineCards, evaluate, bestTimes, formatTime } from '../docs/game.mjs'
import { lesson } from '../docs/lesson.mjs'

test('each lesson question has one way forward and feedback for every choice', () => {
  const correctAnswers = ['Two hours', 'have', 'Sam has been building a robot since noon.']
  assert.equal(lesson.length, correctAnswers.length)
  lesson.forEach(({ answers }, step) => {
    const correct = answers.filter(([, , accepted]) => accepted)
    assert.deepEqual(correct.map(([choice]) => choice), [correctAnswers[step]])
    assert.ok(answers.length >= 2)
    for (const [choice, feedback] of answers) {
      assert.ok(choice.trim())
      assert.ok(feedback.trim())
    }
  })
})

test('the numbered deck matches the approved printout and teacher key', () => {
  assert.equal(deckVersion, 'present-perfect-continuous-v1')
  assert.equal(target, 3)
  // The optional third field is the teacher's correction for a deliberate mistake.
  const approved = [
    [1, 'I have been training for two weeks.'],
    [2, 'Mia have been reading for an hour.', 'Mia has been reading for an hour.'],
    [3, 'She has been painting all morning.'],
    [4, 'We have waiting since noon.', 'We have been waiting since noon.'],
    [5, 'They have been working for three hours.'],
    [6, 'He has been fixing the radio all day.'],
    [7, 'We have been hiking for three hours.'],
    [8, 'It has been raining since midnight.'],
    [9, 'Leo has been play football all afternoon.', 'Leo has been playing football all afternoon.']
  ]
  assert.equal(paperCards.length, approved.length)
  approved.forEach(([id, text, correction], i) => {
    const card = paperCards[i]
    assert.equal(card.id, id)
    assert.equal(card.text, text)
    assert.equal(card.incorrect, correction !== undefined)
    assert.equal(card.right, correction ?? text)
    assert.ok(card.reason.trim())
  })
  const mistakes = paperCards.filter(card => card.incorrect)
  assert.equal(new Set(mistakes.map(card => card.reason)).size, 3)
})

// Keep the random source predictable only during the synchronous shuffle.
function deal(sample) {
  const random = Math.random
  try {
    Math.random = () => sample
    return onlineCards()
  } finally {
    Math.random = random
  }
}

test('each online shuffle changes only positions and leaves the printed deck intact', () => {
  const printed = structuredClone(paperCards)
  const orders = new Set()
  let previous
  for (let i = 0; i < 100; i++) {
    const cards = deal(i / 100)
    assert.notEqual(cards, paperCards)
    assert.notEqual(cards, previous)
    orders.add(cards.map(card => card.id).join(','))
    assert.deepEqual([...cards].sort((a, b) => a.id - b.id), printed)
    assert.deepEqual(paperCards, printed)
    previous = cards
  }
  assert.ok(orders.size > 1)
})

test('both modes score every selection identically and only 2, 4 and 9 qualify', () => {
  const online = deal(0)
  let triples = 0
  let nearMisses = 0
  let winners = 0
  // Enumerate the 512 subsets, including incomplete picks and extra cards.
  for (let mask = 0; mask < 2 ** 9; mask++) {
    const picks = new Set()
    for (let id = 1; id <= 9; id++) {
      if (mask & (1 << (id - 1))) picks.add(id)
    }
    const found = [2, 4, 9].filter(id => picks.has(id)).length
    const perfect = picks.size === 3 && found === 3
    const expected = { found, perfect }
    assert.deepEqual(evaluate(paperCards, picks), expected)
    assert.deepEqual(evaluate(online, picks), expected)
    if (picks.size === 3) triples++
    if (picks.size === 3 && found === 2) nearMisses++
    if (perfect) winners++
  }
  assert.equal(triples, 84)
  assert.equal(nearMisses, 18)
  assert.equal(winners, 1)
})

test('rank the ten fastest distinct nicknames, retaining ties in arrival order', () => {
  const attempts = Array.from({length: 12}, (_, i) => ({name: 'Alex' + i, ms: i * 1000 + 10}))
  const fast = { name: 'alex11', ms: 10 }
  const ranked = bestTimes([...attempts, fast, null, { name: ' ', ms: 1 }, { name: 'Bad', ms: -1 }])
  assert.deepEqual(ranked, [attempts[0], fast, ...attempts.slice(1, 9)])
  assert.equal(attempts[11].ms, 11010)
})

test('the clock displays hundredths and does not reset at one hour', () => {
  assert.equal(formatTime(0), '00:00.00')
  assert.equal(formatTime(999), '00:00.99')
  assert.equal(formatTime(60000), '01:00.00')
  assert.equal(formatTime(3600123), '60:00.12')
})
