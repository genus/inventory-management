<template>
  <div ref="rootRef" class="language-switcher" @focusout="onFocusOut">
    <button
      ref="triggerRef"
      type="button"
      class="language-button"
      @click="onTriggerClick"
      @keydown="onTriggerKeydown"
      :title="collapsed ? localeName : undefined"
      :aria-label="localeName"
      aria-haspopup="menu"
      :aria-expanded="isDropdownOpen"
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 20 20"
        fill="none"
        class="globe-icon"
      >
        <circle cx="10" cy="10" r="7.5" stroke="currentColor" stroke-width="1.5"/>
        <path d="M3 10H17" stroke="currentColor" stroke-width="1.5"/>
        <path d="M10 3C10 3 7.5 5.5 7.5 10C7.5 14.5 10 17 10 17" stroke="currentColor" stroke-width="1.5"/>
        <path d="M10 3C10 3 12.5 5.5 12.5 10C12.5 14.5 10 17 10 17" stroke="currentColor" stroke-width="1.5"/>
      </svg>
      <span v-show="!collapsed" class="language-label">{{ localeName }}</span>
      <svg
        v-show="!collapsed"
        class="chevron"
        :class="{ 'chevron-open': isDropdownOpen }"
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
      >
        <path d="M4 6L8 10L12 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      </svg>
    </button>

    <div
      v-if="isDropdownOpen"
      ref="menuRef"
      class="dropdown-menu"
      role="menu"
      :aria-label="localeName"
      @keydown="onMenuKeydown"
    >
      <button
        v-for="locale in availableLocales"
        :key="locale"
        type="button"
        class="dropdown-item"
        :class="{ active: currentLocale === locale }"
        role="menuitemradio"
        :aria-checked="currentLocale === locale"
        tabindex="-1"
        @mousedown.prevent
        @click="selectLanguage(locale)"
      >
        <span class="language-name">{{ getLanguageName(locale) }}</span>
        <svg
          v-if="currentLocale === locale"
          width="18"
          height="18"
          viewBox="0 0 18 18"
          fill="none"
          class="check-icon"
        >
          <path d="M4 9L7.5 12.5L14 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from '../composables/useI18n'
import { useSidebar } from '../composables/useSidebar'
import { useMenu } from '../composables/useMenu'

const { currentLocale, setLocale, availableLocales, localeName } = useI18n()

// Shared with the sidebar: in the 72px rail only the globe icon shows
const { collapsed } = useSidebar()

// Open/close, focus management and arrow-key navigation live in useMenu
const {
  isOpen: isDropdownOpen,
  rootRef,
  triggerRef,
  menuRef,
  close,
  onTriggerClick,
  onTriggerKeydown,
  onMenuKeydown,
  onFocusOut
} = useMenu()

const languageNames = {
  en: 'English',
  ja: '日本語'
}

const getLanguageName = (locale) => {
  return languageNames[locale] || locale
}

const selectLanguage = (locale) => {
  setLocale(locale)
  close({ returnFocus: true })
}
</script>

<style scoped>
.language-switcher {
  position: relative;
}

.language-button {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  height: 40px;
  padding: 0 0.75rem;
  background: transparent;
  border: none;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
  font-family: inherit;
  font-size: var(--text-base);
  font-weight: 500;
  color: var(--slate-400);
}

.language-button:hover {
  background: var(--slate-800);
  color: #ffffff;
}

.language-button:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--indigo-500);
}

.globe-icon {
  flex-shrink: 0;
}

.language-label {
  flex: 1;
  text-align: left;
  white-space: nowrap;
}

.chevron {
  transition: transform 0.2s ease;
  flex-shrink: 0;
}

/* The menu opens upward, so the closed chevron points up */
.chevron {
  transform: rotate(180deg);
}

.chevron-open {
  transform: rotate(0deg);
}

/* Opens upward from the sidebar footer, anchored to the left edge */
.dropdown-menu {
  position: absolute;
  bottom: calc(100% + 0.5rem);
  left: 0;
  min-width: 180px;
  background: var(--slate-800);
  border: 1px solid var(--slate-700);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-lg);
  z-index: var(--z-dropdown);
  overflow: hidden;
  padding: 0.25rem;
}

.dropdown-item {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.5rem 0.75rem;
  background: none;
  border: none;
  border-radius: var(--radius-sm);
  text-align: left;
  cursor: pointer;
  transition: background-color 0.15s ease;
  font-family: inherit;
  font-size: var(--text-base);
  font-weight: 500;
  color: var(--slate-300);
}

.dropdown-item:focus-visible {
  outline: none;
}

.dropdown-item:hover,
.dropdown-item:focus-visible {
  background: var(--slate-700);
  color: #ffffff;
}

.dropdown-item.active {
  background: rgba(79, 70, 229, 0.25);
  color: #ffffff;
}

.language-name {
  flex: 1;
}

.check-icon {
  color: var(--indigo-500);
  flex-shrink: 0;
}
</style>
