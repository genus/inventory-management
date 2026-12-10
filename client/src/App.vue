<template>
  <div class="app">
    <aside
      id="app-sidebar"
      class="sidebar"
      :class="{ collapsed, 'mobile-open': mobileOpen }"
    >
      <div class="brand">
        <div class="brand-mark" aria-hidden="true">{{ t('nav.companyName').charAt(0) }}</div>
        <div v-show="!collapsed" class="brand-text">
          <div class="brand-name">{{ t('nav.companyName') }}</div>
          <div class="brand-sub">{{ t('nav.subtitle') }}</div>
        </div>
        <!-- Drawer-only close control: the menu button sits under the scrim -->
        <button
          v-if="isMobile"
          ref="drawerCloseBtn"
          type="button"
          class="drawer-close"
          :aria-label="t('nav.closeMenu')"
          :title="t('nav.closeMenu')"
          @click="closeMobile"
        >
          <NavIcon name="collapse" :size="20" />
        </button>
      </div>

      <nav class="nav-list" :aria-label="t('nav.mainNav')">
        <!-- aria-label keeps a reliable accessible name in the icon-only rail,
             where the visible label is display:none. Clicking a link also closes
             the mobile drawer, which the route watch misses for the current page. -->
        <router-link
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="nav-link"
          :class="{ active: route.path === item.to }"
          :aria-current="route.path === item.to ? 'page' : undefined"
          :aria-label="collapsed ? t(item.label) : undefined"
          :title="collapsed ? t(item.label) : undefined"
          @click="closeMobile"
        >
          <NavIcon :name="item.icon" :size="20" />
          <span v-show="!collapsed" class="nav-label">{{ t(item.label) }}</span>
        </router-link>
      </nav>

      <div class="sidebar-footer">
        <LanguageSwitcher />
        <ProfileMenu
          @show-profile-details="closeMobile(); showProfileDetails = true"
          @show-tasks="closeMobile(); showTasks = true"
        />
        <!-- The rail toggle is meaningless in the off-canvas layout -->
        <button
          v-if="!isMobile"
          type="button"
          class="collapse-toggle"
          :title="collapsed ? t('nav.expand') : t('nav.collapse')"
          :aria-label="collapsed ? t('nav.expand') : t('nav.collapse')"
          :aria-expanded="!collapsed"
          aria-controls="app-sidebar"
          @click="toggleCollapsed"
        >
          <NavIcon :name="collapsed ? 'expand' : 'collapse'" :size="20" />
          <span v-show="!collapsed" class="nav-label">{{ t('nav.collapse') }}</span>
        </button>
      </div>
    </aside>

    <div v-if="isMobile && mobileOpen" class="scrim" @click="closeMobile"></div>

    <!-- While the drawer is open the page behind it is inert, so Tab stays in the
         drawer. `|| undefined` removes the attribute; inert="false" would still apply. -->
    <div class="workspace" :inert="(isMobile && mobileOpen) || undefined">
      <FilterBar @toggle-nav="toggleMobile" />
      <main class="main-content">
        <router-view />
      </main>
    </div>

    <ProfileDetailsModal
      :is-open="showProfileDetails"
      @close="showProfileDetails = false"
    />

    <TasksModal
      :is-open="showTasks"
      :tasks="tasks"
      @close="showTasks = false"
      @add-task="addTask"
      @delete-task="deleteTask"
      @toggle-task="toggleTask"
    />
  </div>
</template>

<script>
import { ref, onMounted, onUnmounted, computed, watch, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { api } from './api'
import { useAuth } from './composables/useAuth'
import { useI18n } from './composables/useI18n'
import FilterBar from './components/FilterBar.vue'
import ProfileMenu from './components/ProfileMenu.vue'
import ProfileDetailsModal from './components/ProfileDetailsModal.vue'
import TasksModal from './components/TasksModal.vue'
import LanguageSwitcher from './components/LanguageSwitcher.vue'
import NavIcon from './components/NavIcon.vue'
import { useSidebar } from './composables/useSidebar'

export default {
  name: 'App',
  components: {
    FilterBar,
    ProfileMenu,
    ProfileDetailsModal,
    TasksModal,
    LanguageSwitcher,
    NavIcon
  },
  setup() {
    const { currentUser } = useAuth()
    const { t } = useI18n()
    const route = useRoute()
    const { collapsed, isMobile, mobileOpen, toggleCollapsed, toggleMobile, closeMobile } = useSidebar()

    // Same order and active-state rule (exact path match) as the old top nav
    const navItems = [
      { to: '/', icon: 'overview', label: 'nav.overview' },
      { to: '/inventory', icon: 'inventory', label: 'nav.inventory' },
      { to: '/orders', icon: 'orders', label: 'nav.orders' },
      { to: '/spending', icon: 'finance', label: 'nav.finance' },
      { to: '/demand', icon: 'demand', label: 'nav.demandForecast' },
      { to: '/restocking', icon: 'restocking', label: 'nav.restocking' },
      { to: '/reports', icon: 'reports', label: 'nav.reports' }
    ]

    // The off-canvas drawer (< 768px) closes whenever the route changes
    watch(() => route.path, closeMobile)

    // Move focus into the drawer when it opens so keyboard users land inside it
    const drawerCloseBtn = ref(null)
    watch(mobileOpen, async (open) => {
      if (!open) return
      await nextTick()
      drawerCloseBtn.value?.focus()
    })

    // Escape closes the drawer
    const onKeydown = (e) => {
      if (e.key === 'Escape' && mobileOpen.value) closeMobile()
    }
    onMounted(() => window.addEventListener('keydown', onKeydown))
    onUnmounted(() => window.removeEventListener('keydown', onKeydown))
    const showProfileDetails = ref(false)
    const showTasks = ref(false)
    const apiTasks = ref([])

    // Merge mock tasks from currentUser with API tasks
    const tasks = computed(() => {
      return [...currentUser.value.tasks, ...apiTasks.value]
    })

    const loadTasks = async () => {
      try {
        apiTasks.value = await api.getTasks()
      } catch (err) {
        console.error('Failed to load tasks:', err)
      }
    }

    const addTask = async (taskData) => {
      try {
        const newTask = await api.createTask(taskData)
        // Add new task to the beginning of the array
        apiTasks.value.unshift(newTask)
      } catch (err) {
        console.error('Failed to add task:', err)
      }
    }

    const deleteTask = async (taskId) => {
      try {
        // Check if it's a mock task (from currentUser)
        const isMockTask = currentUser.value.tasks.some(t => t.id === taskId)

        if (isMockTask) {
          // Remove from mock tasks
          const index = currentUser.value.tasks.findIndex(t => t.id === taskId)
          if (index !== -1) {
            currentUser.value.tasks.splice(index, 1)
          }
        } else {
          // Remove from API tasks
          await api.deleteTask(taskId)
          apiTasks.value = apiTasks.value.filter(t => t.id !== taskId)
        }
      } catch (err) {
        console.error('Failed to delete task:', err)
      }
    }

    const toggleTask = async (taskId) => {
      try {
        // Check if it's a mock task (from currentUser)
        const mockTask = currentUser.value.tasks.find(t => t.id === taskId)

        if (mockTask) {
          // Toggle mock task status
          mockTask.status = mockTask.status === 'pending' ? 'completed' : 'pending'
        } else {
          // Toggle API task
          const updatedTask = await api.toggleTask(taskId)
          const index = apiTasks.value.findIndex(t => t.id === taskId)
          if (index !== -1) {
            apiTasks.value[index] = updatedTask
          }
        }
      } catch (err) {
        console.error('Failed to toggle task:', err)
      }
    }

    onMounted(loadTasks)

    return {
      t,
      route,
      navItems,
      collapsed,
      isMobile,
      mobileOpen,
      toggleCollapsed,
      toggleMobile,
      closeMobile,
      drawerCloseBtn,
      showProfileDetails,
      showTasks,
      tasks,
      addTask,
      deleteTask,
      toggleTask
    }
  }
}
</script>

<style scoped>
.app {
  display: flex;
  min-height: 100vh;
}

/* ---------- Sidebar ---------- */
.sidebar {
  position: sticky;
  top: 0;
  align-self: flex-start;
  height: 100vh;
  width: var(--sidebar-w);
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  background: var(--sidebar-bg);
  color: var(--slate-300);
  border-right: 1px solid var(--slate-800);
  z-index: var(--z-sidebar);
  transition: width 0.2s ease;
}

.sidebar.collapsed {
  width: var(--sidebar-w-collapsed);
}

.drawer-close {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--slate-400);
  cursor: pointer;
}

.drawer-close:hover {
  background: var(--slate-800);
  color: var(--slate-100);
}

.drawer-close:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.brand {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  height: 64px;
  padding: 0 1.125rem;
  flex-shrink: 0;
}

.brand-mark {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-md);
  background: var(--accent);
  color: #ffffff;
  font-weight: 700;
  font-size: 1rem;
}

.brand-text {
  min-width: 0;
}

.brand-name {
  color: #ffffff;
  font-size: 0.9375rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.brand-sub {
  color: var(--slate-400);
  font-size: var(--text-xs);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.nav-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 0.5rem 0.75rem;
}

.nav-link,
.collapse-toggle {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  height: 40px;
  padding: 0 0.75rem;
  border-radius: var(--radius-sm);
  color: var(--slate-400);
  font-family: inherit;
  font-size: var(--text-base);
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
  background: transparent;
  border: none;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.nav-link svg,
.collapse-toggle svg {
  flex-shrink: 0;
}

.nav-label {
  overflow: hidden;
  text-overflow: ellipsis;
}

.nav-link:hover,
.collapse-toggle:hover {
  background: var(--slate-800);
  color: #ffffff;
}

.nav-link:focus-visible,
.collapse-toggle:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--indigo-500);
}

.nav-link.active {
  background: rgba(79, 70, 229, 0.18);
  color: #ffffff;
}

/* 3px indigo bar on the left edge of the active item */
.nav-link.active::before {
  content: '';
  position: absolute;
  left: -0.75rem;
  top: 8px;
  bottom: 8px;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--indigo-500);
}

.sidebar-footer {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.75rem;
  border-top: 1px solid var(--slate-800);
}

/* ---------- Workspace ---------- */
.workspace {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.main-content {
  flex: 1;
  width: 100%;
  max-width: 1440px;
  margin: 0 auto;
  padding: 2rem;
}

.scrim {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  z-index: calc(var(--z-sidebar) - 1);
}

/* ---------- Below 768px: off-canvas drawer ----------
   Matches MOBILE_QUERY in composables/useSidebar.js. The sidebar leaves the
   flex flow, slides in from the left, and is hidden (visibility) when closed
   so its links are not focusable. */
@media (max-width: 767px) {
  .sidebar,
  .sidebar.collapsed {
    position: fixed;
    top: 0;
    left: 0;
    bottom: 0;
    width: var(--sidebar-w);
    transform: translateX(-100%);
    visibility: hidden;
    transition: transform 0.2s ease, visibility 0.2s;
  }

  .sidebar.mobile-open {
    transform: translateX(0);
    visibility: visible;
  }

  .main-content {
    padding: 1.25rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sidebar {
    transition: none;
  }
}
</style>
