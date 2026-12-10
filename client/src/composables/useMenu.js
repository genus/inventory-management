import { ref, nextTick, onUnmounted } from 'vue'

/**
 * Keyboard- and mouse-accessible dropdown menu behavior (WAI-ARIA menu button).
 *
 * Bind in the template:
 *   root element:    ref="rootRef" @focusout="onFocusOut"
 *   trigger button:  ref="triggerRef" @click="onTriggerClick" @keydown="onTriggerKeydown"
 *   role="menu" el:  ref="menuRef" @keydown="onMenuKeydown"
 *   each item:       role="menuitem" tabindex="-1" @mousedown.prevent @click="..."
 *
 * Items keep @mousedown.prevent so a mouse press doesn't move focus off the
 * trigger (which would close the menu before the click lands); the action
 * itself runs on @click, so Enter/Space on a focused item works too.
 */
export function useMenu() {
  const isOpen = ref(false)
  const rootRef = ref(null)
  const triggerRef = ref(null)
  const menuRef = ref(null)

  const items = () =>
    menuRef.value ? Array.from(menuRef.value.querySelectorAll('[role^="menuitem"]')) : []

  const focusItem = (index) => {
    const list = items()
    if (!list.length) return
    // Wrap around both ends
    list[(index + list.length) % list.length].focus()
  }

  // Mouse clicks outside: Safari doesn't focus buttons on click, so focusout
  // alone can't be relied on to close a menu opened with the mouse.
  const onDocumentPointerDown = (e) => {
    if (rootRef.value && !rootRef.value.contains(e.target)) close()
  }

  const open = async (focus = null) => {
    isOpen.value = true
    document.addEventListener('pointerdown', onDocumentPointerDown)
    if (focus === null) return
    await nextTick()
    focusItem(focus === 'last' ? -1 : 0)
  }

  const close = ({ returnFocus = false } = {}) => {
    if (!isOpen.value) return
    isOpen.value = false
    document.removeEventListener('pointerdown', onDocumentPointerDown)
    if (returnFocus) triggerRef.value?.focus()
  }

  const onTriggerClick = (e) => {
    if (isOpen.value) return close()
    // detail === 0 means the click came from Enter/Space, not a pointer:
    // move focus into the menu so keyboard users can pick an item.
    open(e.detail === 0 ? 'first' : null)
  }

  const onTriggerKeydown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      open(e.key === 'ArrowDown' ? 'first' : 'last')
    } else if (e.key === 'Escape' && isOpen.value) {
      e.preventDefault()
      close()
    }
  }

  const onMenuKeydown = (e) => {
    const list = items()
    const current = list.indexOf(document.activeElement)
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        focusItem(current + 1)
        break
      case 'ArrowUp':
        e.preventDefault()
        focusItem(current - 1)
        break
      case 'Home':
        e.preventDefault()
        focusItem(0)
        break
      case 'End':
        e.preventDefault()
        focusItem(-1)
        break
      case 'Escape':
        e.preventDefault()
        close({ returnFocus: true })
        break
      case 'Tab':
        // Let focus move on naturally; just drop the menu
        close()
        break
    }
  }

  // Close when focus leaves the whole widget (trigger + menu), not when it
  // merely moves from the trigger into the menu.
  const onFocusOut = (e) => {
    if (e.relatedTarget && rootRef.value?.contains(e.relatedTarget)) return
    // relatedTarget is null for clicks on non-focusable areas; the pointerdown
    // handler covers outside clicks, so only close here for real focus moves.
    if (e.relatedTarget) close()
  }

  onUnmounted(() => document.removeEventListener('pointerdown', onDocumentPointerDown))

  return {
    isOpen,
    rootRef,
    triggerRef,
    menuRef,
    open,
    close,
    onTriggerClick,
    onTriggerKeydown,
    onMenuKeydown,
    onFocusOut
  }
}
