<template>
  <div ref="rootRef" class="profile-menu" @focusout="onFocusOut">
    <button
      ref="triggerRef"
      type="button"
      class="profile-button"
      @click="onTriggerClick"
      @keydown="onTriggerKeydown"
      :title="collapsed ? currentUser.name : undefined"
      :aria-label="currentUser.name"
      aria-haspopup="menu"
      :aria-expanded="isDropdownOpen"
    >
      <div class="avatar">
        {{ getInitials(currentUser.name) }}
      </div>
      <span v-show="!collapsed" class="profile-name">{{ currentUser.name }}</span>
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

    <div v-if="isDropdownOpen" class="dropdown-menu">
      <div class="dropdown-header">
        <div class="avatar-large">
          {{ getInitials(currentUser.name) }}
        </div>
        <div class="user-info">
          <div class="user-name">{{ currentUser.name }}</div>
          <div class="user-email">{{ currentUser.email }}</div>
        </div>
      </div>

      <div class="dropdown-divider"></div>

      <!-- The header above stays outside role="menu", which may only hold items -->
      <div ref="menuRef" role="menu" :aria-label="currentUser.name" @keydown="onMenuKeydown">
      <button
        type="button"
        class="dropdown-item"
        role="menuitem"
        tabindex="-1"
        @mousedown.prevent
        @click="showProfileDetails"
      >
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <path d="M9 9C10.6569 9 12 7.65685 12 6C12 4.34315 10.6569 3 9 3C7.34315 3 6 4.34315 6 6C6 7.65685 7.34315 9 9 9Z" stroke="currentColor" stroke-width="1.5"/>
          <path d="M15 15C15 12.7909 12.3137 11 9 11C5.68629 11 3 12.7909 3 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        {{ t('profile.profileDetails') }}
      </button>

      <button
        type="button"
        class="dropdown-item"
        role="menuitem"
        tabindex="-1"
        @mousedown.prevent
        @click="showTasks"
      >
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <path d="M15 3H3C2.44772 3 2 3.44772 2 4V14C2 14.5523 2.44772 15 3 15H15C15.5523 15 16 14.5523 16 14V4C16 3.44772 15.5523 3 15 3Z" stroke="currentColor" stroke-width="1.5"/>
          <path d="M6 7L8 9L12 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        {{ t('profile.myTasks') }}
        <span v-if="pendingTaskCount > 0" class="task-badge">{{ pendingTaskCount }}</span>
      </button>

      <div class="dropdown-divider" role="separator"></div>

      <button
        type="button"
        class="dropdown-item logout"
        role="menuitem"
        tabindex="-1"
        @mousedown.prevent
        @click="handleLogout"
      >
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <path d="M7 15H4C3.44772 15 3 14.5523 3 14V4C3 3.44772 3.44772 3 4 3H7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M11 12L15 9M15 9L11 6M15 9H7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        {{ t('profile.logout') }}
      </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useAuth } from '../composables/useAuth'
import { useI18n } from '../composables/useI18n'
import { useSidebar } from '../composables/useSidebar'
import { useMenu } from '../composables/useMenu'

const { currentUser, logout, getInitials } = useAuth()
const { t } = useI18n()

// Shared with the sidebar: in the 72px rail only the avatar shows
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
const emit = defineEmits(['show-profile-details', 'show-tasks'])

const pendingTaskCount = computed(() => {
  return currentUser.value.tasks.filter(task => task.status === 'pending').length
})

// Return focus to the trigger: the item is removed with the menu, and the
// modals don't take focus themselves, so it would otherwise drop to <body>.
const showProfileDetails = () => {
  close({ returnFocus: true })
  emit('show-profile-details')
}

const showTasks = () => {
  close({ returnFocus: true })
  emit('show-tasks')
}

const handleLogout = () => {
  close({ returnFocus: true })
  logout()
}
</script>

<style scoped>
.profile-menu {
  position: relative;
}

.profile-button {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.625rem;
  height: 48px;
  padding: 0 0.5rem;
  background: transparent;
  border: none;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: background-color 0.15s ease;
  font-family: inherit;
}

.profile-button:hover {
  background: var(--slate-800);
}

.profile-button:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--indigo-500);
}

.avatar {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--indigo-500) 0%, var(--indigo-700) 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: var(--text-xs);
  letter-spacing: 0.025em;
}

.profile-name {
  flex: 1;
  min-width: 0;
  text-align: left;
  font-size: var(--text-base);
  font-weight: 500;
  color: var(--slate-300);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.chevron {
  flex-shrink: 0;
  color: var(--slate-400);
  transition: transform 0.2s ease;
  /* The menu opens upward, so the closed chevron points up */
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
  min-width: 260px;
  background: var(--slate-800);
  border: 1px solid var(--slate-700);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-lg);
  z-index: var(--z-dropdown);
  overflow: hidden;
}

.dropdown-header {
  padding: var(--space-4);
  display: flex;
  gap: 0.875rem;
  align-items: center;
  background: rgba(15, 23, 42, 0.5);
}

.avatar-large {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--indigo-500) 0%, var(--indigo-700) 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: var(--text-md);
  letter-spacing: 0.025em;
  flex-shrink: 0;
}

.user-info {
  flex: 1;
  min-width: 0;
}

.user-name {
  font-weight: 600;
  color: #ffffff;
  font-size: var(--text-base);
  margin-bottom: 0.125rem;
}

.user-email {
  font-size: var(--text-sm);
  color: var(--slate-400);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dropdown-divider {
  height: 1px;
  background: var(--slate-700);
  margin: 0.25rem 0;
}

.dropdown-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.625rem var(--space-4);
  background: none;
  border: none;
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

.dropdown-item svg {
  color: var(--slate-400);
  flex-shrink: 0;
}

.dropdown-item.logout,
.dropdown-item.logout svg {
  color: #fca5a5;
}

.dropdown-item.logout:hover,
.dropdown-item.logout:focus-visible {
  background: rgba(220, 38, 38, 0.2);
}

.task-badge {
  margin-left: auto;
  background: var(--accent);
  color: white;
  font-size: var(--text-xs);
  font-weight: 600;
  padding: 0.125rem 0.5rem;
  border-radius: var(--radius-full);
  min-width: 20px;
  text-align: center;
}
</style>
