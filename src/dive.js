// The flight into somebody's head. The room zooms in on one point, and from there the inside opens like an eye.
import { doc } from './doc.js'

export const IN_MS = 1150
export const OUT_MS = 650
export const eye = { x: 0.5, y: 0.5 } // that point, as a fraction of the window; TheMachine.vue keeps it up to date
// The rings that open before the inside does. Only Mi-Lo and you have colours.
export const RINGS = {
  milo: ['#e30613', '#0047ab', '#ffd400', '#00804a'],
  you: ['#ffd400', '#e30613', '#0047ab', '#00804a'],
  cat: ['#000', '#fff', '#000', '#fff'],
  clock: ['#000', '#fff', '#ffd400', '#000'],
  blot: ['#000', '#fff', '#000', '#fff'],
  book: ['#fff', '#000', '#fff', '#000'],
}
// No flight for those who do not want motion, and none after a crisis.
export const calm = () => doc.quiet || matchMedia('(prefers-reduced-motion: reduce)').matches
