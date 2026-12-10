<template>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    :width="size"
    :height="size"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <template v-if="name === 'overview'">
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </template>
    <template v-else-if="name === 'inventory'">
      <path d="M21 8l-9-5-9 5 9 5 9-5z" />
      <path d="M3 8v8l9 5 9-5V8" />
      <path d="M12 13v8" />
    </template>
    <template v-else-if="name === 'orders'">
      <path d="M9 4h6a1 1 0 011 1v1H8V5a1 1 0 011-1z" />
      <path d="M8 6H6a2 2 0 00-2 2v11a2 2 0 002 2h12a2 2 0 002-2V8a2 2 0 00-2-2h-2" />
      <path d="M8 12h8M8 16h5" />
    </template>
    <template v-else-if="name === 'finance'">
      <rect x="2.5" y="6" width="19" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M6 9.5v.01M18 14.5v.01" />
    </template>
    <template v-else-if="name === 'demand'">
      <path d="M3 3v18h18" />
      <path d="M7 15l4-4 3 3 6-6" />
      <path d="M15 8h5v5" />
    </template>
    <template v-else-if="name === 'restocking'">
      <path d="M20 12a8 8 0 01-14 5.3" />
      <path d="M4 12a8 8 0 0114-5.3" />
      <path d="M18 3v4h-4" />
      <path d="M6 21v-4h4" />
    </template>
    <template v-else-if="name === 'reports'">
      <path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5z" />
      <path d="M14 3v5h5" />
      <path d="M9 13h6M9 17h4" />
    </template>
    <template v-else-if="name === 'collapse'">
      <path d="M11 17l-5-5 5-5" />
      <path d="M18 17l-5-5 5-5" />
    </template>
    <template v-else-if="name === 'expand'">
      <path d="M13 17l5-5-5-5" />
      <path d="M6 17l5-5-5-5" />
    </template>
    <template v-else-if="name === 'menu'">
      <path d="M4 6h16M4 12h16M4 18h16" />
    </template>
    <template v-else-if="name === 'trend-up'">
      <path d="M7 17L17 7" />
      <path d="M8 7h9v9" />
    </template>
    <template v-else-if="name === 'trend-flat'">
      <path d="M5 12h14" />
      <path d="M14 7l5 5-5 5" />
    </template>
    <template v-else-if="name === 'trend-down'">
      <path d="M7 7l10 10" />
      <path d="M17 8v9H8" />
    </template>
  </svg>
</template>

<script setup>
defineProps({
  name: {
    type: String,
    required: true,
    validator: v => [
      'overview', 'inventory', 'orders', 'finance', 'demand', 'restocking',
      'reports', 'collapse', 'expand', 'menu', 'trend-up', 'trend-flat', 'trend-down'
    ].includes(v)
  },
  size: { type: [Number, String], default: 20 }
})
</script>
