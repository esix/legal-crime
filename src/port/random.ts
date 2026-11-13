// Pseudo-random generators (game, AI), the random countdown, and the static constructor that sets up the string
// table and seeds the countdown.
// The game's draws come from the C library rand() (crt.ts), the AI's from its own LCG (aiRand). Every random draw
// advances the generator, so adding or removing one rand() call shifts all later draws: the game diverges and the
// replays fail.
// The clock is a game input too. clock() seeds rand() (CMapSetupControl.randomSeed, passed to srand when the control
// runs) and, in CAIPlayer.initAIPlayer, the AI LCG and businessPreference; the clock also picks the timed-effects week
// jitter (CPlayer.onAddedToWorld), the FBI reports' rival and kind (player/fbiReports.ts), the countdown below, some
// sounds (business/capture.ts, character/combat.ts and animation.ts, CPoliceArrestCommand.ts), the music track
// (CCDAudio.pickNextTrack) and the main-menu and game-end animations (CMainMenuScreen, CGameEndScreen). Replays are
// deterministic only because test/env.mjs's clock is virtual (see there for what moves it).
// <imports>
import { G } from "../runtime/globals.ts";
import { highUint16, int16, irem32 } from "../runtime/mem.ts";
import { rand } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
// </imports>

// Original: sub_408bb2 at 0x408bb2
/** Decrements the global countdown; on expiry reloads it from tick count % 100 and returns 1. */
export function tickRandomCountdown(): 0 | 1 {
    G.randomCountdown = (G.randomCountdown - 1) | 0;
    if (G.randomCountdown < 1) {
        const ticks = readTickCount() | 0;
        G.randomCountdown = (ticks % 100) | 0;
        return 1;
    }
    return 0;
}

// Original: sub_408d50 at 0x408d50
/**
 * Initializes the string table and seeds the global countdown from the tick count.
 *
 * A static constructor of the original (run at boot by host/winmain.ts).
 */
export function initStringTableAndCountdown(): void {
    G.stringTable.initStringTable(2);
    const ticks = readTickCount() | 0;
    G.randomCountdown = (ticks % 100) | 0;
}

// Original: sub_461660 at 0x461660
/**
 * Advances the AI linear congruential generator and returns a 15-bit random value.
 *
 * AI LCG: s = s*0x41c64e6d + 0x3039; returns hi16(s) & 0x7fff.
 */
export function aiRand(): number {
    G.aiRandomState = (Math.imul(G.aiRandomState, 0x41c64e6d) + 0x3039) | 0;
    // high word of the state
    return highUint16(G.aiRandomState) & 0x7fff;
}

// Original: sub_43ad83 at 0x43ad83
/** Returns rand() / 0x3fff, used as a random tie-break (mostly 0 or 1). */
export function randomCoinFlip() {
    const r = rand();
    // signed, truncating
    return (r / 0x3fff) | 0;
}

// Original: sub_43b187 at 0x43b187
/**
 * Returns rand() modulo the int16 limit.
 *
 * In the original this is a CWorld method: its callers pass a world in ECX (CCityBlock.pickRandomBusinessType's call at
 * 0x4202ce passes its world, CWorld.pickFreeStartPosition's call at 0x43beab its this), and it never reads it. The port
 * makes it a free function without that argument.
 */
export function randomBelow(limit: number) {
    const r = rand();
    const n = int16(limit);
    return irem32(r, n, 0x43b194);
}
