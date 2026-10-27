// Small functions of the original that do nothing or return a constant; game code still calls them.
// <imports>
// </imports>

// Original: sub_402047 at 0x402047
/** Empty destructor body called by the HUD button dtor; does nothing. */
export function emptyHudButtonBaseDtor(): void {
    return; // the original returns no value
}

// Original: sub_405766 at 0x405766
/** Empty destructor body for the CApp config sub-object; does nothing. */
export function emptyAppConfigDtor(): void {
    return; // the original returns no value
}

// Original: sub_466288 at 0x466288
/** Empty function with no effect. */
export function doNothing(): void {
  return;                                             // the original returns no value
}

// Original: sub_468210 at 0x468210
/** Empty function; does nothing. */
export function emptyProcedure(): void {
    return; // the original returns no value
}
