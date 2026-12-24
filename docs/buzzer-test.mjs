// Run inside the open setup dialog. A keyboard and a USB buzzer both send Enter.
export function testBuzzer(dialog, play) {
  const panel = dialog.querySelector('.buzzer-test')
  panel.innerHTML = `
    <div class="test-steps" tabindex="0" role="group" aria-label="Buzzer input" aria-describedby="test-prompt">
      <strong><span>1</span>Start</strong>
      <strong><span>2</span>Stop</strong>
    </div>
    <p id="test-prompt" role="status"></p>
    <p class="aside">This checks for <kbd>Enter</kbd> from a buzzer or keyboard. No scores are saved.</p>
    <div class="actions">
      <button type="button" class="secondary">Test again</button>
      <button type="button" data-action="close">Done</button>
    </div>`

  const steps = panel.querySelector('.test-steps')
  const prompt = panel.querySelector('[role="status"]')
  const retry = panel.querySelector('.secondary')
  let count = 0
  let held = false

  function update() {
    Array.from(steps.children).forEach((step, index) => {
      step.classList.toggle('received', index < count)
      step.firstElementChild.textContent = index < count ? '✓' : index + 1
    })
    retry.hidden = count === 0
    if (count === 0) prompt.textContent = 'Press your buzzer once to test Start.'
    else if (count === 2) prompt.textContent = 'Start and Stop received. Two separate Enter presses detected.'
    else prompt.textContent = held ? 'Start received. Release the buzzer.' : 'Start received. Press again to test Stop.'
  }

  function reset() {
    count = 0
    held = false
    update()
    steps.focus()
  }

  retry.addEventListener('click', () => {
    reset()
    play('tap')
  })
  reset()

  // Listen only for this dialog's lifetime. Leave focused buttons and Escape native.
  const controller = new AbortController()
  const { signal } = controller
  dialog.addEventListener('keydown', event => {
    if (!dialog.open || !panel.isConnected || event.key !== 'Enter' || event.isComposing ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.target.closest('button')) return
    event.preventDefault()
    if (event.repeat || held || count === 2) return
    held = true
    count++
    update()
    play(count === 1 ? 'start' : 'stop')
  }, { signal })
  dialog.addEventListener('keyup', event => {
    if (event.key !== 'Enter' || !held) return
    held = false
    if (count === 1) update()
  }, { signal })
  dialog.addEventListener('close', () => {
    // A previous close event can arrive after a new dialog has already opened.
    if (!dialog.open || !panel.isConnected) controller.abort()
  }, { signal })
}
