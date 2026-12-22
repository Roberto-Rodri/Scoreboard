// Original cues for the guide. Pitches are in Hz, spacing and decay in seconds.
// Selection sounds describe the action only. They never reveal a card's answer.
const soundCues = {
  move:     { notes: [880],                               decay: 0.055, peak: 0.014 },
  tap:      { notes: [659],                               decay: 0.085, peak: 0.036, wave: 'triangle' },
  forward:  { notes: [523, 784],              gap: 0.055, decay: 0.110, peak: 0.040 },
  back:     { notes: [659, 440],              gap: 0.055, decay: 0.110, peak: 0.040 },
  select:   { notes: [659, 880],              gap: 0.035, decay: 0.105, peak: 0.045, wave: 'triangle' },
  deselect: { notes: [587, 392],              gap: 0.035, decay: 0.105, peak: 0.045, wave: 'triangle' },
  limit:    { notes: [330, 330],              gap: 0.085, decay: 0.095, peak: 0.050 },
  correct:  { notes: [659, 784, 1047],        gap: 0.075, decay: 0.210, peak: 0.060 },
  wrong:    { notes: [440, 330],              gap: 0.110, decay: 0.210, peak: 0.055 },
  start:    { notes: [523, 1047],             gap: 0.095, decay: 0.180, peak: 0.075, wave: 'triangle' },
  stop:     { notes: [392, 262],              gap: 0.095, decay: 0.180, peak: 0.075, wave: 'triangle' },
  win:      { notes: [523, 659, 784, 1047],   gap: 0.090, decay: 0.295, peak: 0.070, wave: 'triangle' },
  retry:    { notes: [392, 330, 392],         gap: 0.110, decay: 0.235, peak: 0.060 },
  ready:    { notes: [784, 988],              gap: 0.080, decay: 0.180, peak: 0.035 },
  play:     { notes: [587, 659],              gap: 0.040, decay: 0.085, peak: 0.025 },
  pause:    { notes: [523, 523],              gap: 0.050, decay: 0.080, peak: 0.030 }
}

const moveInterval = 0.14
const maxVoices = 8
const speakingGain = 0.2

export function createSounds(enabled = true) {
  let context, output
  let speaking = false
  let lastCue = -Infinity
  let request = 0
  const voices = new Set()

  function silence(voice) {
    voice.disconnect()
    voice.stop()
    voices.delete(voice)
  }

  function note(hz, at, { wave = 'sine', peak, decay }) {
    if (voices.size >= maxVoices) silence(voices.values().next().value)
    const voice = context.createOscillator()
    const envelope = context.createGain()
    voice.type = wave
    voice.frequency.value = hz
    envelope.gain.setValueAtTime(0, at)
    envelope.gain.linearRampToValueAtTime(peak, at + 0.005)
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + decay)
    voice.connect(envelope).connect(output)
    voice.onended = () => voices.delete(voice)
    voice.start(at)
    voice.stop(at + decay)
    voices.add(voice)
  }

  async function play(name) {
    if (!enabled || !Object.hasOwn(soundCues, name)) return
    // Hover and focus must never try to unlock audio or interrupt speech.
    if (name === 'move' && (speaking || context?.state !== 'running' ||
      context.currentTime - lastCue < moveInterval)) return

    try {
      if (!context) {
        const AudioContext = window.AudioContext || window.webkitAudioContext
        if (!AudioContext) return
        context = new AudioContext()
        output = context.createGain()
        output.gain.value = speaking ? speakingGain : 1
        output.connect(context.destination)
      }
      const id = ++request
      if (context.state !== 'running') {
        await context.resume()
        // A mute or newer action can supersede the cue while permission is pending.
        if (id !== request || context.state !== 'running') return
      }
      lastCue = context.currentTime
      const cue = soundCues[name]
      cue.notes.forEach((hz, i) => note(hz, lastCue + i * (cue.gap ?? 0), cue))
    } catch {
      // Audio is optional. A blocked context must never stop the game.
    }
  }

  function setEnabled(value) {
    enabled = value
    if (!enabled) {
      request++
      voices.forEach(silence)
    }
  }

  function setSpeaking(value) {
    speaking = value
    if (output) output.gain.setTargetAtTime(speaking ? speakingGain : 1, context.currentTime, 0.01)
  }

  return { play, setEnabled, setSpeaking }
}
