// The facilitator gives the lesson in person. Only the online route uses these pages.
export const lesson = [
  {
    title: 'When did it start?',
    body: `
      <p>It’s 5 o’clock. Maya started reading at 3 and she’s still reading. How can we say how long she’s been reading?</p>
      <div class="timeline" role="img" aria-label="Reading from 3 pm to now, 5 pm, a total of two hours">
        <span>3 pm</span><strong>2 hours</strong><span>5 pm</span>
        <div></div>
        <span>Started</span><span>Now</span>
      </div>
      <p class="example">Maya <b>has been reading</b> for two hours.</p>
      <p>How many pages has Maya read? We don’t know. The <strong>present perfect continuous</strong> focuses on the activity, which started in the past and continues now.</p>
      <p class="aside">The activity can also have just stopped. Imagine seeing muddy shoes and asking, “Have you been hiking?”</p>`
  },
  {
    title: 'Build the sentence',
    body: `
      <div class="formula"><b>have / has</b> + <em>been</em> + <strong>verb-ing</strong></div>
      <p>Use <b>have</b> with <strong>I, you, we, they</strong> and plural nouns.</p>
      <p class="example">They <b>have</b> <em>been</em> <strong>practicing</strong> for an hour.</p>
      <p>Use <b>has</b> with <strong>he, she, it</strong> and singular nouns.</p>
      <p class="example">Maya <b>has</b> <em>been</em> <strong>reading</strong> since 3 pm.</p>
      <p><strong>For</strong> tells us how long (two hours). <strong>Since</strong> tells us when the activity started (3 pm).</p>`
  },
  {
    title: 'Try it first',
    body: `
      <p>Sam started building a robot at noon. It’s 2 pm and he’s still working. Which sentence describes his afternoon?</p>`,
    answers: [
      ['Sam has building a robot for two hours.', 'A word is missing. Put “been” after “has” before the action ending in -ing.'],
      ['Sam has been building a robot since noon.', 'Exactly! Sam is one person, so use “has been building”. Noon is the starting point. You could also say “for two hours”.', true],
      ['Sam has been building a robot since two hours.', '“Two hours” is a length of time. Use “for” with a length of time or “since” with a starting point.']
    ]
  }
]
