// Everything that can be carried. Each one is drawn around 0, 0, about 14 units wide, and keeps its colour.
import { BLUE, GREEN, INK, RED, WHITE, YELLOW } from './kit.js'

export const THINGS = {
  lamp(k) {
    k.circle(0, 0, 3.6, RED, 1.1)
    k.circle(-1.1, -1.2, 1, WHITE, 0)
  },
  gear(k) { k.gear(0, 0, 6, 7, 0, RED) },
  tube(k) {
    k.box(-3.5, -9, 7, 14, BLUE, [3.5, 3.5, 0, 0], 1.1)
    k.line([[-1.5, 5], [-1.5, 0], [0, -4], [1.5, 0], [1.5, 5]], 0.9, WHITE)
    k.box(-4, 5, 8, 4, BLUE, 1, 1)
  },
  antenna(k) {
    k.path('M-9 -3C-7 6 7 6 9 -3Z', GREEN)
    k.ellipse(0, -3, 9, 2, WHITE, 1)
    k.line([[0, -3], [0, -8]], 1.1)
    k.circle(0, -9, 1.6, GREEN, 1)
  },
  reel(k) {
    k.circle(0, 0, 7.4, YELLOW)
    for (let i = 0; i < 3; i++) k.at(0, 0, () => k.circle(0, -4.1, 1.9, WHITE, 0.8), i * k.TAU / 3)
    k.circle(0, 0, 1.2, INK, 0)
  },
  fish(k) {
    k.path('M-9 0C-5 -5 3 -5 7 0L11 -3.5V3.5L7 0C3 5 -5 5 -9 0Z', WHITE, 1.1)
    k.circle(-5, -0.8, 0.8, INK, 0)
    k.line([[-2.4, -2.6], [-1.6, 0], [-2.4, 2.6]], 0.7)
  },
  spark(k) { k.path('M2 -9L-5 1H-0.5L-2 9L5.5 -2H1Z', YELLOW) },
  grin(k) {
    k.path('M-10 -3C-6 8 6 8 10 -3C5 1 -5 1 -10 -3Z', WHITE, 1.2)
    for (const x of [-5.5, -2, 2, 5.5]) k.line([[x, -0.8], [x * 0.9, 3.6]], 0.7)
  },
  lever(k) {
    k.at(0, 0, () => {
      k.box(-1.6, -6, 3.2, 15, WHITE, 1)
      k.circle(0, -7, 3.6, WHITE)
      k.line([[-1.4, -8.4], [0, -9]], 0.8)
    }, 0.6)
  },
  cake(k) {
    k.path('M-9 3C-9 -7 9 -7 9 3C5 7 -5 7 -9 3Z', WHITE)
    for (const x of [-5, -1.7, 1.7, 5]) k.line([[x * 0.5, 5], [x, -3.6]], 0.8)
  },
}
