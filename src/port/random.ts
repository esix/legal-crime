// Pseudo-random generators (game, AI) and the random countdown.
// <imports>
import { G } from "../runtime/globals.ts";
import { highUint16 } from "../runtime/mem.ts";
import { readTickCount } from "./gameTime.ts";
// </imports>

// Original: sub_408bb2 at 0x408bb2
/** Decrements the global countdown; on expiry reloads it from tick count % 100 and returns 1. */
export function tickRandomCountdown(): number {
    G.randomCountdown = (G.randomCountdown - 1) | 0;
    if (G.randomCountdown < 1) {
        const ticks = readTickCount() | 0;
        G.randomCountdown = (ticks % 0x64) | 0;
        return 1;
    }
    return 0;
}

// Original: sub_408d50 at 0x408d50
// No direct call site. Returns the tick count divided by 100.
/** Initializes the string table and seeds the global countdown from the tick count. */
export function initStringTableAndCountdown(): number {
    G.stringTable.initStringTable(2);
    const ticks = readTickCount() | 0;
    G.randomCountdown = (ticks % 0x64) | 0;
    return (ticks / 0x64) | 0;
}

// Original: sub_461660 at 0x461660
// AI LCG: s = s*0x41c64e6d + 0x3039; returns hi16(s) & 0x7fff.
/** Advances the AI linear congruential generator and returns a 15-bit random value. */
export function aiRand(): number {
    const state = Math.imul(G.aiRandomState, 0x41c64e6d);
    G.aiRandomState = state;
    G.aiRandomState = (G.aiRandomState + 0x3039) | 0;
    // high word of the state
    return highUint16(G.aiRandomState) & 0x7fff;
}
