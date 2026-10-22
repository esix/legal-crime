// hosttime.js — the only sanctioned wall-clock source.
// Used solely by host shims of time APIs (CRT clock(), Win32 GetTickCount/timeGetTime).
const T0 = performance.now();

// Milliseconds since startup, as an unsigned 32-bit tick count (wraps like GetTickCount).
export function hostTickMs() {
    return Math.floor(performance.now() - T0) >>> 0;
}
