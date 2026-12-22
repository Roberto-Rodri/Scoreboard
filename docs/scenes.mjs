// The captions tell the story. These illustrations keep one visual reference
// in place while a learner hears the different ways to describe it.
function illustration(paths) {
  return `<svg viewBox="0 0 120 90" aria-hidden="true" stroke="currentColor" fill="none"
    stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
    <ellipse cx="60" cy="81" rx="39" ry="5" fill="#d1bef8" stroke="none"/>
    <path d="M10 17v12m-5-6h10M104 5v14m-7-7h14" stroke="#9662ed"/>
    ${paths}</svg>`
}

const book = illustration(`
  <path fill="#ff8c79" d="M9 29q24-12 51 2 28-15 51-2v44q-26-8-45 5H54Q32 66 9 73Z"/>
  <path fill="#ffdd94" d="M15 24q21-6 45 4 24-10 45-4v43q-24-7-45 7-21-14-45-7Z"/>
  <path fill="#fffdf5" d="M18 16q20-5 42 10 22-15 42-10v45q-21-5-42 11-21-16-42-11Z"/>
  <path d="M60 26v45"/>
  <path d="M28 27q11 0 21 6m-21 4q11 0 21 6m-21 4q6 0 12 2m31-16q8-5 21-6M71 43q8-5 21-6M71 53q7-4 14-5" stroke="#ad95d2"/>
  <path d="M74 18q6-3 13-4v23l-6-3-7 7Z" fill="#70f6d1" stroke-width="2.8"/>
`)

const robot = illustration(`
  <path d="M60 10v13M36 53q-14 0-17-11m65 11q15 3 17 10" stroke-width="7"/>
  <path d="M16 29q-8 10 2 14 10 1 10-10m70 41q-8-11 3-14 10 0 9 12" fill="#ffdf78"/>
  <circle cx="60" cy="8" r="6" fill="#ff8c79"/>
  <rect x="39" y="44" width="42" height="34" rx="9" fill="#8392ee"/>
  <rect x="24" y="19" width="72" height="39" rx="13" fill="#b7a0f7"/>
  <rect x="30" y="18" width="60" height="40" rx="11" fill="#fff8e7"/>
  <rect x="36" y="25" width="48" height="26" rx="8" fill="currentColor"/>
  <path d="M46 34v6m28-6v6m-19 0q5 7 10 0" stroke="#70f6d1" stroke-width="4"/>
  <path d="M49 68h10" stroke="#fff8e7"/>
  <circle cx="70" cy="68" r="3" fill="#ffdf78" stroke-width="2"/>
`)

const trophy = illustration(`
  <path d="M37 23H20q0 26 27 26m36-26h17q0 26-27 26" fill="#ffdf78"/>
  <path d="M53 49h14v21H53Z" fill="#ffad45"/>
  <path d="M34 13h52q0 45-26 45T34 13Z" fill="#ffdf78"/>
  <path d="M43 21q0 9 3 14" stroke="#fff8e7" stroke-width="6"/>
  <path d="m60 21 4 8 9 1-7 6 2 9-8-4-8 4 2-9-7-6 9-1Z" fill="#ff8c79" stroke-width="2.5"/>
  <rect x="35" y="66" width="50" height="13" rx="4" fill="#70f6d1"/>
`)

function timeline(cue) {
  const sam = cue.startsWith('sam-')
  const start = sam ? 'noon' : '3 pm'
  const now = sam ? '2 pm' : '5 pm'
  const first = cue.endsWith('-start')
  const since = cue === 'since' || cue === 'sam-since'
  const duration = cue === 'for' || cue === 'sam-for'
  const label = since ? 'since ' + start : duration ? 'for 2 hours' :
    cue === 'maya-span' ? '2 hours' : cue.endsWith('-ask') ? '?' : ''
  const highlight = since ? 'point' : duration || cue === 'maya-span' ? 'span' : ''
  return `<div class="art-frame art-timeline ${highlight}">
    <div class="art-stamp"><small>Started</small>${start}</div>
    ${sam ? robot : book}
    ${first ? '<div></div>' : `<div class="art-stamp"><small>Now</small>${now}</div>`}
    <div class="art-line ${first ? 'begin' : ''}">${label && `<b>${label}</b>`}</div>
  </div>`
}

function sentence(cue) {
  const we = cue === 'we-blank' || cue === 'we-have'
  const verb = cue === 'we-blank' ? '___' : we ? 'have' : 'has'
  const action = cue === 'ing' ? 'read<em>ing</em>' : 'reading'
  const focus = ['has', 'been', 'reading'].indexOf(cue)
  const words = [verb, 'been', action].map((word, i) =>
    `<b class="${i === focus || (i === 0 && we) ? 'active' : ''}"><small aria-hidden="true">${i+1}</small>${word}</b>`)
  return `<div class="art-frame art-words"><span>${we ? 'We' : 'Maya'}</span> ${words.join(' ')}.</div>`
}

export function sceneHTML(cue) {
  if (cue === 'finish') return `<div class="art-frame art-finish">${trophy}Ready to play!</div>`
  if (cue === 'pages') return `<div class="art-frame art-timeline">
    <div class="art-stamp"><small>Time spent</small>2 hours</div>${book}
    <div class="art-stamp"><small>Pages read</small>Unknown</div></div>`
  if (cue === 'has-group' || cue === 'have-group') {
    const has = cue === 'has-group'
    return `<div class="art-frame art-groups">
      <div class="${has ? 'active' : ''}">he, she, it <span>→</span> <b>has</b></div>
      <div class="${has ? '' : 'active'}">I, you, we, they <span>→</span> <b>have</b></div>
    </div>`
  }
  if (['has','been','reading','ing','pattern','we-blank','we-have'].includes(cue)) return sentence(cue)
  return timeline(cue || 'maya-start')
}
