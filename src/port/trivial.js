// Empty functions and constant-returning stubs. The address registry still references them.
// <imports>
// </imports>

// Original: sub_402047 at 0x402047
// Empty body (push ebp / mov ebp,esp / pop ebp / ret). Caller 0x414c7c sets ecx, but ecx is never read → no params.
/** Empty destructor body called by the HUD button dtor; does nothing. */
export function emptyHudButtonBaseDtor() {
    return; // eax not set: original returns caller's stale eax
}

// Original: sub_404920 at 0x404920
// No params; returns al only (`mov al, 0x12`). No reference to 0x404920 exists in the binary.
/** Unreferenced stub that returns 0x12 in al. */
export function returnConst18() {
    return 0x12; // al-only; upper eax bits are the caller's stale eax
}

// Original: sub_4051a0 at 0x4051a0
// No params; returns 0. No reference to 0x4051a0 exists in the binary.
/** Unreferenced stub that returns 0. */
export function returnConstZero() {
    return 0;
}

// Original: sub_405766 at 0x405766
// Empty body. Caller 0x419883 sets ecx = CApp+0xd450, but ecx is never read → no params.
/** Empty destructor body for the CApp config sub-object; does nothing. */
export function emptyAppConfigDtor() {
    return; // eax not set: original returns caller's stale eax
}

// Original: sub_45f1e3 at 0x45f1e3
// Empty function (push ebp; mov ebp, esp; pop ebp; ret).
/** Empty function that does nothing. */
export function emptyStub45f1e3() {
  return; // eax not set: original returns caller's stale eax
}

// Original: sub_466288 at 0x466288
// Empty body (push ebp; mov ebp, esp; pop ebp; ret).
/** Empty function with no effect. */
export function doNothing() {
  return;                                             // eax not set: original returns caller's stale eax
}

// Original: sub_468210 at 0x468210
// Empty body (push ebp / mov ebp,esp / pop ebp / ret); no inputs read.
/** Empty function; does nothing. */
export function emptyProcedure() {
    return; // eax not set: original returns caller's stale eax
}
