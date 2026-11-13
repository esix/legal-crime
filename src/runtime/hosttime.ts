// The only sanctioned wall-clock source: GetTickCount and Sleep (host/kernel32.ts), the CRT clock() (port/crt.ts),
// MSG.time and the timers (host/msgqueue.ts) and the sound positions (host/audio.ts).
// A host millisecond is a real millisecond: winmain.armTimer hands timer delays to setTimeout, and audio.ts measures a
// sound's position against WebAudio, which plays in real time. So this clock is not the game's speed setting: that
// is CWorld.syncIntervalMs, the real milliseconds after which CTurnSyncTimer ends a single-player game hour (the game
// clock, CWorld.ts header).
const T0 = performance.now();

/** Milliseconds since startup, as an unsigned 32-bit tick count (wraps like GetTickCount). */
export function hostTickMs(): number {
    return Math.floor(performance.now() - T0) >>> 0;
}
