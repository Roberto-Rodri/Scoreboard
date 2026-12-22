// Card numbers are part of the printed deck. Keep them stable when shuffling.
export const deckVersion = 'present-perfect-continuous-v1'
export const target = 3

function card(id, text, reason, right = text) {
  return Object.freeze({ id, text, right, reason, incorrect: text !== right })
}

export const paperCards = Object.freeze([
  card(1, 'I have been training for two weeks.',
    '“Two weeks” tells us how long the training has lasted, so we use “for”.'),
  card(2, 'Mia have been reading for an hour.',
    'Use “has” with he, she, it or a singular noun like Mia. Use “have” with I, you, we, they or a plural noun.',
    'Mia has been reading for an hour.'),
  card(3, 'She has been painting all morning.',
    '“She” takes “has”, so “she has been painting” is correct.'),
  card(4, 'We have waiting since noon.',
    'Put “been” between “have” and “waiting”.',
    'We have been waiting since noon.'),
  card(5, 'They have been working for three hours.',
    'Use “have” with “they” and “for” with a duration like three hours.'),
  card(6, 'He has been fixing the radio all day.',
    '“He” takes “has”, and “fixing” is the -ing form of “fix”.'),
  card(7, 'We have been hiking for three hours.',
    '“For three hours” tells us how long we’ve been hiking.'),
  card(8, 'It has been raining since midnight.',
    'Use “since” because midnight is when the rain started.'),
  card(9, 'Leo has been play football all afternoon.',
    'After “has been”, add -ing to “play” to make “playing”.',
    'Leo has been playing football all afternoon.')
])

export function onlineCards() {
  const result = [...paperCards]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

export function evaluate(cards, picks) {
  const found = cards.filter(card => card.incorrect && picks.has(card.id)).length
  return { found, perfect: found === target && picks.size === target }
}

export function formatTime(ms) {
  const two = n => String(n).padStart(2, '0')
  return two(Math.floor(ms / 60000)) + ':' + two(Math.floor(ms / 1000) % 60) +
    '.' + two(Math.floor(ms / 10) % 100)
}

// Rank the best result per nickname at the same precision the clock displays.
export function bestTimes(attempts) {
  const best = new Map()
  for (const entry of attempts) {
    if (typeof entry?.name !== 'string' || !entry.name.trim() || entry.name.length > 20 ||
        !Number.isSafeInteger(entry.ms) || entry.ms < 0) continue
    const key = entry.name.toLowerCase()
    if (!best.has(key) || best.get(key).ms > entry.ms) best.set(key, entry)
  }
  return [...best.values()].sort((a, b) => a.ms - b.ms).slice(0, 10)
}
