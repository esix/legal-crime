// The only sanctioned wall-clock source: GetTickCount and Sleep (host/kernel32.ts), the CRT clock() (port/crt.ts),
// MSG.time and the timers (host/msgqueue.ts) and the sound positions (host/audio.ts).
const T0 = performance.now();

// Milliseconds since startup, as an unsigned 32-bit tick count (wraps like GetTickCount).
export function hostTickMs(): number {
    return Math.floor(performance.now() - T0) >>> 0;
}
