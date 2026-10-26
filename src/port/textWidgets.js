// Helpers for arrays of text widgets.
// <imports>
import { crtVecDtor } from "./crt.js";
// </imports>

// Original: sub_45d060 at 0x45d060
// The vector-destructor helper for CLicenceScreen's array of 7 CTextWidgets (a JS Array). Only caller: sub_45c8b1.
/** Destroys CLicenceScreen's array of 7 embedded CTextWidgets. */
export function destroyLicenceTextWidgets(widgets) {
  // element destructor: sub_45d080
  crtVecDtor(widgets, 0x48, 7, (widget, flags) => widget.destroyArrayElement(flags));
  return; // the original returns a stale, unset value
}
