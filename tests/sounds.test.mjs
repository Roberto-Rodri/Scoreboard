import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createSounds } from '../docs/sounds.mjs'

function browser(t, AudioContext) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window')
  globalThis.window = { AudioContext }
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'window', original)
    else delete globalThis.window
  })
}

// Record scheduled notes and the output level without using a speaker or real time.
function fakeAudio(t) {
  const context = {
    currentTime: 0,
    state: 'running',
    destination: {},
    notes: [],
    createGain() {
      const gain = {
        setValueAtTime() {},
        linearRampToValueAtTime() {},
        exponentialRampToValueAtTime() {},
        setTargetAtTime(value) { this.value = value }
      }
      return {
        gain,
        connect(target) {
          if (target === context.destination) context.output = gain
          return target
        }
      }
    },
    createOscillator() {
      return {
        frequency: {},
        connect(target) { return target },
        start() { context.notes.push(this) },
        stop(at = context.currentTime) { this.end = at },
        disconnect() { this.disconnected = true }
      }
    }
  }
  browser(t, function AudioContext() { return context })
  return context
}

test('the game can request sound without Web Audio or permission to start it', async t => {
  browser(t)
  await createSounds().play('tap')
  window.AudioContext = class {
    constructor() { throw new Error('Blocked') }
  }
  await createSounds().play('start')
})

test('blocked playback stays silent and muting cancels a pending cue even after unmuting', async t => {
  const audio = fakeAudio(t)
  const sounds = createSounds()
  audio.state = 'suspended'
  audio.resume = async () => { throw new Error('Blocked') }
  await sounds.play('correct')
  audio.resume = async () => { audio.state = 'running' }
  const pending = sounds.play('wrong')
  sounds.setEnabled(false)
  sounds.setEnabled(true)
  await pending
  assert.equal(audio.notes.length, 0)
  await sounds.play('tap')
  assert.ok(audio.notes.length)
})

test('mute stops the current sequence and prevents new notes until enabled', async t => {
  const audio = fakeAudio(t)
  const sounds = createSounds(false)
  await sounds.play('start')
  assert.equal(audio.notes.length, 0)
  sounds.setEnabled(true)
  await sounds.play('win')
  const count = audio.notes.length
  assert.ok(count > 1)
  sounds.setEnabled(false)
  assert.ok(audio.notes.every(note => note.disconnected || note.end <= audio.currentTime))
  await sounds.play('tap')
  assert.equal(audio.notes.length, count)
})

test('movement waits for interaction, skips rapid repeats and stays quiet during speech', async t => {
  const audio = fakeAudio(t)
  const sounds = createSounds()
  await sounds.play('move')
  assert.equal(audio.output, undefined)
  await sounds.play('tap')
  const initial = audio.notes.length
  const level = audio.output.value
  audio.currentTime++
  await sounds.play('move')
  const count = audio.notes.length
  assert.ok(count > initial)
  await sounds.play('move')
  assert.equal(audio.notes.length, count)
  audio.currentTime++
  sounds.setSpeaking(true)
  assert.ok(audio.output.value < level)
  await sounds.play('move')
  assert.equal(audio.notes.length, count)
  sounds.setSpeaking(false)
  assert.equal(audio.output.value, level)
  await sounds.play('move')
  assert.ok(audio.notes.length > count)
})

test('lesson, navigation and round controls have distinct pitch patterns', async t => {
  const audio = fakeAudio(t)
  const sounds = createSounds()
  const cues = [
    'correct', 'wrong', 'play', 'pause', 'ready', 'tap', 'forward', 'back',
    'select', 'deselect', 'limit', 'start', 'stop', 'win', 'retry'
  ]
  const patterns = new Set()
  for (const cue of cues) {
    const first = audio.notes.length
    await sounds.play(cue)
    const pitches = audio.notes.slice(first).map(note => note.frequency.value)
    assert.ok(pitches.length && pitches.every(hz => hz > 0), cue)
    assert.ok(!patterns.has(pitches.join()), cue)
    patterns.add(pitches.join())
  }
})
