// Times in seconds from the start of each trimmed take.
// Keep captions readable across short word-level changes to the illustration.
export const cues = [
  {
    title: 'Maya’s reading time', duration: 7.42,
    lines: [
      [0, 'Maya started reading at three.'],
      [2.32, 'It’s five now, and she’s still reading.'],
      [5.3, 'How long has she been reading?']
    ],
    scenes: [[0, 'maya-start'], [2.55, 'maya-now'], [5.3, 'maya-ask']]
  },
  {
    title: 'Have or has?', duration: 39.30,
    lines: [
      [0, 'Two hours!'],
      [1.39, 'Maya has been reading for two hours.'],
      [4.04, 'We know how long she’s been reading.'],
      [6.36, 'We don’t know how many pages she’s read.'],
      [9.9, 'Here, the present perfect continuous'],
      [12.59, 'describes an activity that started in the past'],
      [15.24, 'and is still happening now.'],
      [17.42, 'Listen for three parts.'],
      [19.23, 'Maya has … been … reading.'],
      [22.34, 'The last part is a verb ending in -ing.'],
      [26.17, 'Use has with he, she or it.'],
      [29.18, 'Use have with I, you, we or they.'],
      [32.22, 'Imagine Maya and I both started reading at three.'],
      [36.7, 'Which word goes after we?']
    ],
    scenes: [
      [0,'maya-span'], [6.36,'pages'], [9.9,'pattern'], [12.59,'maya-span'],
      [17.42,'pattern'], [19.71,'has'], [20.68,'been'], [21.53,'reading'],
      [23.96,'ing'], [26.17,'has-group'], [29.18,'have-group'], [32.22,'maya-span'], [36.7,'we-blank']
    ]
  },
  {
    title: 'For or since?', duration: 20.53,
    lines: [
      [0, 'We have been reading.'],
      [1.48, 'We can say for two hours or since three o’clock.'],
      [4.73, 'For tells us how long.'],
      [6.93, 'Since tells us when we started.'],
      [10.77, 'Sam started building a robot at noon.'],
      [13.96, 'It’s two o’clock, and he’s still working.'],
      [17.09, 'Which sentence describes Sam’s afternoon?']
    ],
    scenes: [
      [0,'we-have'], [2.02,'for'], [3.1,'since'], [4.73,'for'], [6.93,'since'],
      [10.77,'sam-start'], [14.38,'sam-now'], [17.09,'sam-ask']
    ]
  },
  {
    title: 'Sam’s robot', duration: 9.75,
    lines: [
      [0, 'Sam has been building a robot since noon.'],
      [3.64, 'We could also say for two hours.'],
      [6.44, 'Now you’re ready to spot the mistakes!']
    ],
    scenes: [[0,'sam-since'], [4.86,'sam-for'], [6.44,'finish']]
  }
]
