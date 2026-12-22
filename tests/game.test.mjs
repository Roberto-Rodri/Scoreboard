import { test } from 'node:test'
import assert from 'node:assert/strict'
import { paperCards, onlineCards, evaluate, bestTimes, formatTime } from '../docs/game.mjs'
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

test('paper deck IDs match the teacher check', () => {
  assert.deepEqual(paperCards.filter(c => c.incorrect).map(c => c.id), [2, 4, 9])
  assert.deepEqual(evaluate(paperCards, new Set([9, 2, 4])), { perfect: true, found: 3 })
  assert.deepEqual(evaluate(paperCards, new Set([1, 2, 4])), { perfect: false, found: 2 })
  assert.equal(evaluate(paperCards, new Set([9, 2, 4, 3])).perfect, false)
})

test('each round has nine distinct prompts, three mistakes and a reason for each correction', () => {
  const paper = JSON.stringify(paperCards)
  for (const cards of [paperCards, ...Array.from({ length: 100 }, onlineCards)]) {
    assert.equal(cards.length, 9)
    assert.deepEqual(cards.map(c => c.id), [1, 2, 3, 4, 5, 6, 7, 8, 9])
    assert.equal(new Set(cards.map(c => c.right)).size, 9)
    const errors = cards.filter(c => c.incorrect)
    assert.equal(errors.length, 3)
    assert.equal(new Set(errors.map(c => c.reason)).size, 3)
    for (const card of cards) {
      assert.equal(card.text !== card.right, card.incorrect)
      assert.ok(card.reason.length > 0)
    }
  }
  assert.equal(JSON.stringify(paperCards), paper)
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
