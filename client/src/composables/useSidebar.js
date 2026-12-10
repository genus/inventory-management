import { ref, computed } from 'vue'

// Shared sidebar state (module-level, so every importer sees the same refs).
const STORAGE_KEY = 'sidebar-collapsed'

// Breakpoints: below 1024px the sidebar defaults to the 72px rail;
// below 768px it becomes an off-canvas drawer (always full width when open).
const RAIL_QUERY = '(max-width: 1023px)'
const MOBILE_QUERY = '(max-width: 767px)'

const readStored = () => {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    return v === '1' ? true : v === '0' ? false : null
  } catch (e) {
    // localStorage can throw (privacy mode, disabled storage); fall back to default
    return null
  }
}

// Saved wide-screen preference; null means "never chosen" (expanded).
const stored = ref(readStored())
// Narrow screens (768-1023px) always start as the icon rail. Expanding there
// lasts only until reload or until the viewport leaves the narrow range,
// and is never written to storage.
const narrowExpanded = ref(false)
const narrow = ref(false)
const isMobile = ref(false)
const mobileOpen = ref(false)
let initialized = false

const init = () => {
  if (initialized || typeof window === 'undefined' || !window.matchMedia) return
  initialized = true
  const rail = window.matchMedia(RAIL_QUERY)
  const mobile = window.matchMedia(MOBILE_QUERY)
  narrow.value = rail.matches
  isMobile.value = mobile.matches
  rail.addEventListener('change', e => {
    narrow.value = e.matches
    // Re-entering the narrow range starts collapsed again
    narrowExpanded.value = false
  })
  mobile.addEventListener('change', e => {
    isMobile.value = e.matches
    // Leaving mobile layout: drop the drawer so it doesn't reopen later
    if (!e.matches) mobileOpen.value = false
  })
}

export function useSidebar() {
  init()

  // Narrow screens ignore the saved choice so they always open as icons;
  // wide screens use the saved choice and default to expanded.
  const preferCollapsed = computed(() =>
    narrow.value ? !narrowExpanded.value : stored.value === true
  )

  // What children render: the off-canvas drawer is always expanded, so the
  // rail layout only applies on non-mobile viewports.
  const collapsed = computed(() => preferCollapsed.value && !isMobile.value)

  const toggleCollapsed = () => {
    if (narrow.value) {
      narrowExpanded.value = !narrowExpanded.value
      return
    }
    stored.value = !preferCollapsed.value
    try {
      localStorage.setItem(STORAGE_KEY, stored.value ? '1' : '0')
    } catch (e) {
      // Persistence is best-effort
    }
  }

  const toggleMobile = () => { mobileOpen.value = !mobileOpen.value }
  const closeMobile = () => { mobileOpen.value = false }

  return { collapsed, isMobile, mobileOpen, toggleCollapsed, toggleMobile, closeMobile }
}
