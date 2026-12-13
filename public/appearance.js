// Apply the saved setting before styles load, including when opened from disk.
const appearance = (() => {
  const key = 'career-wallet-theme'
  const system = matchMedia('(prefers-color-scheme: dark)')
  const root = document.documentElement
  const meta = document.querySelector('meta[name="color-scheme"]')
  const theme = value => value === 'dark' || value === 'light' ? value : null
  let preference = null
  try { preference = theme(localStorage.getItem(key)) } catch {}

  function apply() {
    const current = preference || (system.matches ? 'dark' : 'light')
    root.dataset.theme = current
    meta.content = preference || 'light dark'
    const reader = document.getElementById('reader')
    if (reader) {
      reader.setAttribute('aria-checked', String(current === 'dark'))
      reader.title = current === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
    }
  }

  apply()
  system.addEventListener('change', apply)
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return
    preference = theme(event.newValue)
    apply()
  })
  return {
    apply,
    set(value) {
      preference = value
      apply()
      try { localStorage.setItem(key, value) } catch {}
    }
  }
})()
