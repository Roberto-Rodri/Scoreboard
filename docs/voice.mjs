import { character } from './character.mjs'
import { cues } from './cues.mjs'
import { levels } from './audio/levels.mjs'
import { sceneHTML } from './scenes.mjs'
import { lesson } from './lesson.mjs'

export function voiceLesson(root, api) {
  const $ = selector => root.querySelector(selector)
  const player = new Audio()
  player.muted = !api.sound
  player.preload = 'metadata'
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const time = seconds => '0:' + String(Math.floor(seconds)).padStart(2, '0')
  let index = 0
  let frame, shownArt, shownLine
  let active = true
  let failed = false
  const current = () => cues[index]
  root.innerHTML = `<div class="voice-guide" data-pose="idle" data-speaking="false" aria-hidden="true">${character}</div>
    <section class="panel recording">
      <div class="voice-meta"><span class="eyebrow"></span><span class="parts" aria-hidden="true"></span></div>
      <h2 tabindex="-1"></h2>
      <div class="story-art" aria-hidden="true"></div>
      <p class="spoken"></p>
      <div class="track-controls">
        <div class="transport">
          <button class="primary" data-voice="play"></button>
          <button class="secondary" data-voice="replay" aria-label="Replay this clip" title="Replay this clip">↻</button>
          <input type="range" min="0" step=".01" value="0" aria-label="Position in this clip">
          <time></time>
        </div>
        <p class="warning" role="status"></p>
      </div>
      <div class="respond" hidden></div>
      <div class="listen-links">
        <button class="text-button" data-voice="transcript">Transcript</button>
        <button class="text-button" data-voice="read">Read instead</button>
      </div>
    </section>`
  const guide = $('.voice-guide')
  const play = $('[data-voice="play"]')
  const track = $('.track-controls input')
  const response = $('.respond')
  const caption = $('.spoken')
  const art = $('.story-art')
  const status = $('.warning')
  const controls = $('.track-controls')

  function picture(cue) {
    if (cue === shownArt) return
    shownArt = cue
    art.dataset.cue = cue
    art.innerHTML = sceneHTML(cue)
  }

  function sync() {
    if (!active || !response.hidden) return
    const t = player.currentTime
    const atTime = ([start]) => start <= t
    const clip = current()
    const line = clip.lines.filter(atTime).at(-1)[1]
    if (line !== shownLine) {
      shownLine = line
      caption.textContent = line
    }
    picture(clip.scenes.filter(atTime).at(-1)[1])
    track.value = t
    track.setAttribute('aria-valuetext', `${time(t)} of ${time(clip.duration)}`)
    $('time').textContent = time(t) + ' / ' + time(clip.duration)
    const energy = levels[index][Math.floor(t * 25)] || 0
    guide.style.setProperty('--mouth', motion.matches || player.paused ? 0 : energy / 9)
  }
  function update() {
    sync()
    if (active && !player.paused && !player.ended) frame = requestAnimationFrame(update)
  }
  function playback(speaking) {
    cancelAnimationFrame(frame)
    api.sounds.setSpeaking(speaking)
    guide.dataset.speaking = speaking
    // During buffering the guide rests, but the player can still be paused.
    play.toggleAttribute('data-playing', !player.paused)
    play.textContent = !player.paused ? 'Pause' : player.currentTime > 0 ? 'Resume' : 'Play'
    if (speaking) update()
    else guide.style.setProperty('--mouth',0)
  }
  function unavailable() {
    if (!active) return
    playback(false)
    failed = true
    const moveFocus = controls.contains(document.activeElement)
    controls.hidden = false
    $('.transport').hidden = true
    status.textContent = 'Audio is unavailable. Read the transcript or continue with the text lesson.'
    if (moveFocus) $('[data-voice=transcript]').focus()
  }
  function start() {
    if (failed) return
    status.textContent = ''
    controls.scrollIntoView({block:'nearest'})
    const n = index
    player.play().catch(error => {
      if (!active || n !== index || error.name === 'AbortError') return
      if (error.name === 'NotAllowedError') {
        status.textContent = 'Playback was blocked. Press Play to retry or choose Read instead.'
        status.scrollIntoView({block:'nearest'})
        return
      }
      unavailable()
    })
  }
  player.onplaying = () => {
    if (active) playback(true)
  }
  player.onpause = player.onwaiting = () => playback(false)
  player.onerror = unavailable
  player.onseeked = sync
  player.ontimeupdate = sync
  track.oninput = () => {
    player.currentTime = Number(track.value)
    sync()
  }
  track.onchange = () => api.sounds.play('tap')
  // Keep precise dragging, but make each arrow change the announced second.
  track.onkeydown = event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    track.valueAsNumber += step
    track.oninput()
    track.onchange()
  }

  function part(i, begin) {
    player.pause()
    playback(false)
    index = i
    failed = false
    guide.dataset.pose = 'idle'
    response.hidden = true
    response.replaceChildren()
    delete response.dataset.result
    caption.hidden = false
    controls.hidden = false
    $('.transport').hidden = false
    status.textContent = ''
    $('.eyebrow').textContent = `Online lesson · ${index+1} of ${cues.length}`
    $('.parts').innerHTML = cues.map((_,j)=>`<i class="${j<=index?'lit':''}"></i>`).join('')
    $('h2').textContent = current().title
    track.max = current().duration
    player.src = `audio/clip-${i+1}.mp3`
    play.textContent = 'Play'
    sync()
    if (begin) {
      play.focus({preventScroll:true})
      window.scrollTo(0,0)
      start()
    }
  }

  player.onended = () => {
    if (!active) return
    playback(false)
    controls.hidden = true
    const page = lesson[index]
    api.sounds.play(page ? 'ready' : 'correct')
    response.hidden = false
    caption.hidden = true
    guide.dataset.pose = page ? 'idle' : 'happy'
    $('h2').textContent = page ? page.title : 'Your turn!'
    response.innerHTML = (page ? `<div class="options">${page.answers.map(([text], i) =>
      `<button class="secondary" aria-pressed="false" data-choice="${i}">${text}</button>`).join('')}</div>
      <p class="hint" role="status"></p>` : `<p>Find the three cards with mistakes. The clock starts when you press the red button.</p>`) +
      `<div class="actions">
        <button data-voice="replay" class="secondary">↻ Replay</button>
        <button data-voice="next" class="primary" ${page ? 'hidden' : ''}>${page ? (index===2 ? 'Hear the answer' : 'Next') : 'Continue to game'}</button>
      </div>`
    $('h2').focus({preventScroll:true})
    $('h2').scrollIntoView({block:'nearest'})
  }

  function answer(button) {
    const id = Number(button.dataset.choice)
    const [, hint, correct] = lesson[index].answers[id]
    api.sounds.play(correct ? 'correct' : 'wrong')
    api.answer(index,id)
    response.querySelectorAll('[data-choice]').forEach(b => b.setAttribute('aria-pressed', b===button))
    guide.dataset.pose = correct ? 'happy' : 'thinking'
    response.dataset.result = correct ? 'correct' : 'wrong'
    $('.hint').textContent = (correct ? '✓ ' : 'Try again. ') + hint
    $('[data-voice=next]').hidden = !correct
    if (index === 0) picture(correct ? 'maya-span' : 'maya-ask')
    if (index === 1) picture(correct ? 'we-have' : 'have-group')
    if (index === 2) picture(correct ? 'sam-since' : 'sam-ask')
    $('.actions').scrollIntoView({block:'nearest'})
  }

  function interact(event) {
    const b = event.target.closest('button')
    if (!b) return
    if (b.dataset.choice != null) return answer(b)
    switch (b.dataset.voice) {
      case 'play':
        api.sounds.play(player.paused ? 'play' : 'pause')
        return player.paused ? start() : player.pause()
      case 'read':
        api.sounds.play('forward')
        return api.read(index)
      case 'next':
        api.sounds.play('forward')
        return index===cues.length-1 ? api.setup() : part(index+1,true)
      case 'replay':
        api.sounds.play('play')
        return part(index,true)
      case 'transcript': {
        api.sounds.play('tap')
        player.pause()
        const lines = current().lines.map(([,text])=>text).join(' ')
        api.modal('Transcript',`<h3>${current().title}</h3><p class="voice-copy">${lines}</p>
          <button class="primary" data-action="close">Close transcript</button>`)
      }
    }
  }
  root.addEventListener('click',interact)
  part(0,false)
  return {
    mute(value) { player.muted = value },
    pause() { player.pause() },
    destroy() {
      active = false
      api.sounds.setSpeaking(false)
      root.removeEventListener('click',interact)
      cancelAnimationFrame(frame)
      player.onpause = player.onended = player.onplaying = player.onwaiting = player.onerror = null
      player.pause()
      player.removeAttribute('src')
      player.load()
    }
  }
}
