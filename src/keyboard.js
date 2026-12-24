// Safari may resize only the visual viewport. Android adjustResize already
// changes the layout viewport, so only account for the remaining overlap.
const viewport = window.visualViewport
function syncForm() {
  const root = document.documentElement
  const field = document.activeElement
  if (!viewport || Math.abs(viewport.scale - 1) > 0.01 ||
      !field?.matches('dialog input:not([type=checkbox]),dialog textarea')) {
    root.style.removeProperty('--keyboard-inset')
    root.style.removeProperty('--form-space')
    return
  }
  const inset = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
  root.style.setProperty('--keyboard-inset', inset + 'px')
  root.style.setProperty('--form-space', Math.max(0, viewport.height - 8) + 'px')
  const body = field.closest('.body')
  if (!body) return
  const box = body.getBoundingClientRect()
  const input = field.getBoundingClientRect()
  if (input.bottom > box.bottom - 12) body.scrollTop += input.bottom - box.bottom + 12
  else if (input.top < box.top + 12) body.scrollTop += input.top - box.top - 12
}
function schedule() { requestAnimationFrame(syncForm) }
viewport?.addEventListener('resize', schedule)
viewport?.addEventListener('scroll', schedule)
document.addEventListener('focusin', schedule)
document.addEventListener('focusout', schedule)
