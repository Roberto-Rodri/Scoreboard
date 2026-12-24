// Only the online game plays this lesson. The facilitator teaches it in person.
export const lesson = [
  {
    title: 'How long has Maya been reading?',
    body: `
      <p>Maya started reading at three. It’s five now, and she’s still reading.</p>
      <div class="timeline">
        <div><strong>3 pm</strong>Started</div>
        <div class="track" aria-hidden="true"><span class="prompt">?</span><span class="solution">2 hours</span></div>
        <div><strong>5 pm</strong>Now</div>
      </div>
      <details><summary>What if the activity just stopped?</summary>
        We can still use this tense when we can see a result. “Your shoes are muddy! Have you been hiking?”
      </details>`,
    answers: [
      ['Two hours', 'Maya has been reading for two hours. She started in the past and is still reading now. We don’t know how many pages she’s read.', true],
      ['Five hours', 'Five o’clock is the time now. Count from three to four, then from four to five. How many hours is that?']
    ]
  },
  {
    title: 'Which word goes after “we”?',
    body: `
      <p>Imagine Maya and I both started reading at three. The <strong>present perfect continuous</strong> has three parts. The last is a verb ending in <strong>-ing</strong>.</p>
      <div class="model">Maya <b>has</b> <b>been</b> <b>reading</b>.</div>
      <p class="rule">Use <strong>has</strong> with he, she, it or a singular noun. Use <strong>have</strong> with I, you, <span>we</span>, they or a plural noun.</p>
      <p class="blank">We <span class="prompt" aria-label="blank">___</span><strong class="solution">have</strong> been reading.</p>`,
    answers: [
      ['have', 'We have been reading for two hours. We can also say “since three o’clock.”', true],
      ['has', 'Maya and I are reading together. Which group includes “we”?']
    ]
  },
  {
    title: 'Which sentence describes Sam’s afternoon?',
    body: `
      <p>Sam started building a robot at noon. It’s two o’clock, and he’s still working.</p>
      <div class="duration">
        <span><strong>For</strong> two hours<small>How long</small></span>
        <span><strong>Since</strong> noon<small>Starting point</small></span>
      </div>`,
    answers: [
      ['Sam has building a robot for two hours.', 'What comes between “has” and “building”?'],
      ['Sam has been building a robot since noon.', 'Yes! Noon is the starting point. You could also say “Sam has been building a robot for two hours.”', true],
      ['Sam has been building a robot since two hours.', 'Two hours is a length of time. Try “for” with a duration or “since” with a starting point.']
    ]
  }
]
