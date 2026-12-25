import { ref, watchEffect } from 'vue'
import { defineStore } from 'pinia'

export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'loanlylab.theme'

function savedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null
  }
}

function systemTheme(): Theme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/**
 * Light / dark mode. Starts from the user's last choice, or the system setting if
 * they never chose. The colours themselves live in main.css under [data-theme='dark'].
 */
export const useThemeStore = defineStore('theme', () => {
  const theme = ref<Theme>(savedTheme() ?? systemTheme())

  // Keep <html data-theme="..."> in sync so the CSS variables switch.
  watchEffect(() => {
    document.documentElement.dataset.theme = theme.value
  })

  // Follow the system setting until the user picks a theme themselves.
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (savedTheme() === null) theme.value = e.matches ? 'dark' : 'light'
  })

  function toggle(): void {
    theme.value = theme.value === 'dark' ? 'light' : 'dark'
    try {
      localStorage.setItem(STORAGE_KEY, theme.value)
    } catch {
      // Private mode: the choice lasts for this tab only.
    }
  }

  return { theme, toggle }
})
