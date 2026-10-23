// Empty functions and constant-returning stubs. The address registry still references them.
// <imports>
// </imports>

// Original: sub_402047 at 0x402047
/** Empty destructor body called by the HUD button dtor; does nothing. */
export function emptyHudButtonBaseDtor() {
    return; // the original returns no value
}

// Original: sub_404920 at 0x404920
// Nothing in the binary calls it.
/** Unreferenced stub that returns 0x12 in al. */
export function returnConst18() {
    return 0x12; // the original sets only the low byte of the return value
}

// Original: sub_4051a0 at 0x4051a0
// Nothing in the binary calls it.
/** Unreferenced stub that returns 0. */
export function returnConstZero() {
    return 0;
}

// Original: sub_405766 at 0x405766
/** Empty destructor body for the CApp config sub-object; does nothing. */
export function emptyAppConfigDtor() {
    return; // the original returns no value
}

// Original: sub_45f1e3 at 0x45f1e3
/** Empty function that does nothing. */
export function emptyStub45f1e3() {
  return; // the original returns no value
}

// Original: sub_466288 at 0x466288
/** Empty function with no effect. */
export function doNothing() {
  return;                                             // the original returns no value
}

// Original: sub_468210 at 0x468210
/** Empty function; does nothing. */
export function emptyProcedure() {
    return; // the original returns no value
}
