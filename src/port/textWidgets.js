// Helpers for arrays of text widgets.
// <imports>
import { crtVecDtor } from "./crt.js";
// </imports>

// Original: sub_45d060 at 0x45d060
// __fastcall, plain `ret`: the `eh vector destructor` helper for CLicenceScreen +0x30 (CTextWidget[7], stride 0x48;
// UIObjectsSmall.md, UIObjectsBig.md CLicenceScreen). ecx is that array (§7b: a JS Array of 7 CTextWidget objects).
// Only caller: sub_45c8b1 @0x45c910.
/** Destroys CLicenceScreen's array of 7 embedded CTextWidgets. */
export function destroyLicenceTextWidgets(widgets) {
  // element dtor sub_45d080
  crtVecDtor(widgets, 0x48, 7, 0x45d080);
  return; // eax not set: original returns caller's stale eax
}
