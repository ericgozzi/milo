// Keeps the session in this browser, so that the story goes on after a reload. Nothing of it is ever sent anywhere.
import { reactive } from 'vue'

const KEY = 'milo:session'
const OFF = 'milo:keep'
const VERSION = 1

const read = (key) => { try { return localStorage.getItem(key) } catch { return null } }
const write = (key, value) => {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch { /* storage is full or not allowed: the session lasts for this visit only */ }
}

export const keeping = reactive({ on: read(OFF) !== 'off' })

export function setKeeping(on) {
  keeping.on = on
  write(OFF, on ? null : 'off')
  if (!on) forget()
}
export const forget = () => write(KEY, null)
export function keep(data) {
  if (keeping.on) write(KEY, JSON.stringify({ version: VERSION, ...data }))
}
export function kept() {
  try {
    const data = JSON.parse(read(KEY))
    return data?.version === VERSION ? data : null
  } catch { return null }
}
