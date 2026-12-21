// Each group teaches one rule. The first three groups supply the fixed paper errors.
const groups = [
  {
    reason: 'Use has with a single person or thing. Use have with I, you, we, they and plural nouns.',
    pairs: [
      ['Mia have been reading for an hour.', 'Mia has been reading for an hour.'],
      ['The pilots has been flying since dawn.', 'The pilots have been flying since dawn.'],
      ['He have been fixing the radio all day.', 'He has been fixing the radio all day.'],
      ['We has been tracking the storm for hours.', 'We have been tracking the storm for hours.']
    ]
  },
  {
    reason: 'Put been between have or has and the verb ending in -ing.',
    pairs: [
      ['We have waiting since noon.', 'We have been waiting since noon.'],
      ['She has be painting all morning.', 'She has been painting all morning.'],
      ['I have being cooking for an hour.', 'I have been cooking for an hour.'],
      ['The stars have shining all night.', 'The stars have been shining all night.']
    ]
  },
  {
    reason: 'After have been or has been, use the -ing form of the action verb.',
    pairs: [
      ['Leo has been play football all afternoon.', 'Leo has been playing football all afternoon.'],
      ['I have been study since breakfast.', 'I have been studying since breakfast.'],
      ['They have been work for three hours.', 'They have been working for three hours.'],
      ['It has been rain since midnight.', 'It has been raining since midnight.']
    ]
  },
  {
    reason: 'Use “since” for a starting point and “for” for a length of time.',
    pairs: [
      ['I have been training since two weeks.', 'I have been training for two weeks.'],
      ['She has been drawing for noon.', 'She has been drawing since noon.'],
      ['We have been hiking since three hours.', 'We have been hiking for three hours.'],
      ['He has been running for 8 a.m.', 'He has been running since 8 a.m.']
    ]
  }
]

function sentence(group, index, incorrect) {
  const [wrong, right] = group.pairs[index]
  return { text: incorrect ? wrong : right, right, reason: group.reason, incorrect }
}

function numberCards(cards) {
  return cards.map((card, i) => ({ ...card, id: i + 1 }))
}

// Never shuffle these IDs. A set printed today must work again tomorrow.
export const paperCards = numberCards([
  sentence(groups[3], 0, false), sentence(groups[0], 0, true), sentence(groups[1], 1, false),
  sentence(groups[1], 0, true), sentence(groups[2], 2, false), sentence(groups[0], 2, false),
  sentence(groups[3], 2, false), sentence(groups[2], 3, false), sentence(groups[2], 0, true)
])

function shuffle(items) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

export const target = 3

export function onlineCards() {
  const errors = []
  const correct = []
  for (const group of shuffle(groups)) {
    const indices = shuffle(group.pairs.map((_, i) => i))
    if (errors.length < target) errors.push(sentence(group, indices.pop(), true))
    for (const index of indices) correct.push(sentence(group, index, false))
  }
  return numberCards(shuffle([...errors, ...shuffle(correct).slice(0, paperCards.length - target)]))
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
