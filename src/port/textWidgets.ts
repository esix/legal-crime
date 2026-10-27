// Helpers for arrays of text widgets.
// <imports>
import { crtVecDtor } from "./crt.ts";
// </imports>
import type { CTextWidget } from "./classes.ts";

// Original: sub_45d060 at 0x45d060
// The vector-destructor helper for CLicenceScreen's array of 7 CTextWidgets (a JS Array). Only caller: sub_45c8b1.
/** Destroys CLicenceScreen's array of 7 embedded CTextWidgets. */
export function destroyLicenceTextWidgets(widgets: CTextWidget[]): void {
  // element destructor: sub_45d080
  crtVecDtor(widgets, 0x48, 7, (widget: CTextWidget, flags: number) => widget.destroyArrayElement(flags));
  return; // the original returns a stale, unset value
}
