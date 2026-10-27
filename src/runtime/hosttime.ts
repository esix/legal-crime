// The only sanctioned wall-clock source, used solely by the host shims of time APIs (CRT clock(),
// Win32 GetTickCount/timeGetTime).
const T0 = performance.now();

// Milliseconds since startup, as an unsigned 32-bit tick count (wraps like GetTickCount).
export function hostTickMs(): number {
    return Math.floor(performance.now() - T0) >>> 0;
}
