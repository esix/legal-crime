// Pseudo-random generators (game, AI) and the random countdown.
// <imports>
import { G } from "../runtime/globals.js";
import { highUint16 } from "../runtime/mem.js";
import { readTickCount } from "./gameTime.js";
// </imports>

// Original: sub_408bb2 at 0x408bb2
/** Decrements the global countdown; on expiry reloads it from tick count % 100 and returns 1. */
export function tickRandomCountdown() {
    G.data_4a0e4c = (G.data_4a0e4c - 1) | 0;
    if (G.data_4a0e4c < 1) {
        const ticks = readTickCount() | 0;
        G.data_4a0e4c = (ticks % 0x64) | 0;
        return 1;
    }
    return 0;
}

// Original: sub_408d50 at 0x408d50
// No direct call site. Returns the tick count divided by 100.
/** Initializes the string table and seeds the global countdown from the tick count. */
export function initStringTableAndCountdown() {
    G.data_4a0cc0.initStringTable(2);
    const ticks = readTickCount() | 0;
    G.data_4a0e4c = (ticks % 0x64) | 0;
    return (ticks / 0x64) | 0;
}

// Original: sub_420766 at 0x420766
// Private LCG: s = s*0x41c64e6d + 0x3039; returns hi16(s) & 0x7fff.
/** Advances a private LCG and returns a 15-bit pseudo-random value. */
export function nextLcgRandom15() {
    const state = Math.imul(G.data_47ca94, 0x41c64e6d);
    G.data_47ca94 = state;
    G.data_47ca94 = (G.data_47ca94 + 0x3039) | 0;
    // high word of the state
    return highUint16(G.data_47ca94) & 0x7fff;
}

// Original: sub_461660 at 0x461660
// AI LCG: s = s*0x41c64e6d + 0x3039; returns hi16(s) & 0x7fff.
/** Advances the AI linear congruential generator and returns a 15-bit random value. */
export function aiRand() {
    const state = Math.imul(G.data_491178, 0x41c64e6d);
    G.data_491178 = state;
    G.data_491178 = (G.data_491178 + 0x3039) | 0;
    // high word of the state
    return highUint16(G.data_491178) & 0x7fff;
}

// Original: sub_465130 at 0x465130
// LCG on G.data_491738: seed = seed * 0x41c64e6d + 0x3039; returns the seed's high word & 0x7fff.
/** Advances the LCG seed at 0x491738 and returns a 15-bit random value. */
export function nextLcgRandom() {
  G.data_491738 = Math.imul(G.data_491738, 0x41c64e6d);
  G.data_491738 = (G.data_491738 + 0x3039) | 0;
  return highUint16(G.data_491738) & 0x7fff;
}
