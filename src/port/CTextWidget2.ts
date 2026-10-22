// CTextWidget2 — vtable 0x476658, base CTextWidgetBase, size 0xa0 (embedded only).
// Scroll bar / slider widget (UIObjectsSmall.md §14; _layouts.json "CTextWidget2").
// Fields: +0x14 min, +0x18 max, +0x1c value, +0x20 step, +0x24 orientation, +0x28 track origin,
// +0x2c track length, +0x30..+0x3c bar rect, +0x40/+0x50/+0x60/+0x70/+0x80 embedded RECTs
// (nested objects, members field_0x0..field_0xc), +0x90 source surface, +0x94 tick, +0x98 pressed part,
// +0x9c step mode.
// Faithful port; see docs/specs/structs/_conventions.md.
// Helper (not in the original): one iteration body of the ctor zeroing loop 0x406a15..0x406a26.
// `off` is the byte offset (relative to this) of the 16-byte group written by
// `mov [edx+0x30],0; mov [edx+0x34],0; mov [edx+0x38],0; mov [ebx],0` with edx = this + (ebx - edi).
// Group 0x30 is the four bar-rect scalars +0x30..+0x3c; groups 0x40..0x80 are the embedded RECTs.
// <imports>
import { G } from "../runtime/globals.js";
import { idiv32, ugt } from "../runtime/mem.js";
import { CTextWidgetBase, setClass } from "./classes.ts";
import { readTickCount } from "./free_407e51.js";
// </imports>

function ctorZeroGroup16(obj: any, off: any) {
  if (off === 0x30) {
    obj.field_0x30 = 0;                   // 0x406a1d: mov [edx+0x30], ecx
    obj.field_0x34 = 0;                   // 0x406a20: mov [edx+0x34], ecx
    obj.field_0x38 = 0;                   // 0x406a23: mov [edx+0x38], ecx
    obj.field_0x3c = 0;                   // 0x406a26: mov [ebx], ecx
    return;
  }
  const r = obj['field_0x' + off.toString(16)];   // embedded RECT at this+off (UIObjectsSmall.md §14)
  r.field_0x0 = 0;                        // 0x406a1d: mov [edx+0x30], ecx
  r.field_0x4 = 0;                        // 0x406a20: mov [edx+0x34], ecx
  r.field_0x8 = 0;                        // 0x406a23: mov [edx+0x38], ecx
  r.field_0xc = 0;                        // 0x406a26: mov [ebx], ecx
}

// vtable 0x476658
export class CTextWidget2 extends CTextWidgetBase {
    // Port of sub_406a95 — PseudoC-result/sub_406a95.c; ghidra fcn.00406a95.c; disasm 0x406a95
    // vtable 0x476658 slot +0x0 (draw). __thiscall: ecx = this (mov edi, ecx @0x406a9b), plain `ret` (0x406bf8).
    // Blits the buttons, thumb and pressed-button rects from surface +0x90 onto the back surface
    // (APP+8, sub_41ab62) through the COM method vt+0x1c (BltFast(this, x, y, src, rect*, 0x10)).
    // Returns eax: the sub_41ab62 result on the early exits, otherwise the last BltFast result.
    draw(): any {
      // 0x406a9d..0x406aa3: mov ecx, [0x477994]; call 0x41ab62 (plain ret)
      let eax: any = G.data_477994.getBackBuffer();
      const esi = eax;                        // 0x406aa8: mov esi, eax
      let ecx: any = (this.maxValue - this.minValue) | 0;               // 0x406aaa..0x406aad: mov ecx,[edi+0x18]; sub ecx,[edi+0x14]
      if (ecx === 0) {                        // 0x406ab0: je 0x406bf4
        return eax;
      }
      ecx = this.sourceSurface;                   // 0x406ab6: mov ecx, [edi+0x90]
      if (!ecx) {                             // 0x406abc..0x406abe: test ecx, ecx; je 0x406bf4
        return eax;
      }
      let edx: any = this.decButtonSrcRect.field_0x0;     // 0x406ac4: mov edx, [edi+0x40]
      // 0x406ac7..0x406aca: cmp edx, [edi+0x48]; je 0x406aea
      // 0x406acc..0x406ad3: cmp dword [edi+0x98], 0x2; je 0x406aea
      if (edx !== this.decButtonSrcRect.field_0x8 && this.pressedPart !== 2) {
        // 0x406ad5..0x406ae5: push 0x10; lea edx,[edi+0x40]; push edx; push ecx; push [edi+0x34]; push [edi+0x30];
        //                     push esi; mov ecx,[esi]; call [ecx+0x1c]
        eax = esi.bltFast(this.barLeft, this.barTop, ecx, this.decButtonSrcRect, 0x10);
        // 0x406ae8: jmp 0x406b13
      } else {
        ecx = this.decButtonPressedSrcRect.field_0x0;       // 0x406aea: mov ecx, [edi+0x70]
        // 0x406aed..0x406af0: cmp ecx, [edi+0x78]; je 0x406b13
        // 0x406af2..0x406af9: cmp dword [edi+0x98], 0x2; jne 0x406b13
        if (ecx !== this.decButtonPressedSrcRect.field_0x8 && this.pressedPart === 2) {
          // 0x406afb..0x406b10: push 0x10; lea ecx,[edi+0x70]; push ecx; push [edi+0x90]; push [edi+0x34];
          //                     push [edi+0x30]; push esi; mov ecx,[esi]; call [ecx+0x1c]
          eax = esi.bltFast(this.barLeft, this.barTop, this.sourceSurface, this.decButtonPressedSrcRect, 0x10);
        }
      }
      // 0x406b13
      let ebx: any;
      if (this.isVertical !== 0) {             // 0x406b13..0x406b17: cmp dword [edi+0x24], 0x0; je 0x406b48
        // 0x406b25..0x406b39: eax = ([edi+0x1c] - [edi+0x14]) * [edi+0x2c] / ([edi+0x18] - [edi+0x14]) + [edi+0x28]
        eax = this.currentValue;                 // 0x406b25: mov eax, [edi+0x1c]
        ecx = this.minValue;                 // 0x406b28: mov ecx, [edi+0x14]
        eax = (eax - ecx) | 0;                // 0x406b2b: sub eax, ecx
        eax = Math.imul(eax, this.trackLength); // 0x406b2d: imul eax, [edi+0x2c]
        ebx = this.maxValue;                 // 0x406b31: mov ebx, [edi+0x18]
        ebx = (ebx - ecx) | 0;                // 0x406b34: sub ebx, ecx
        eax = idiv32(eax, ebx, 0x406b37);                // 0x406b36..0x406b37: cdq; idiv ebx
        eax = (eax + this.trackOrigin) | 0;     // 0x406b39: add eax, [edi+0x28]
        // 0x406b19..0x406b43: push 0x10; push &[edi+0x60]; push [edi+0x90]; push eax (y); push [edi+0x30] (x);
        //                     push esi; mov ecx,[esi]; call [ecx+0x1c]
        eax = esi.bltFast(this.barLeft, eax, this.sourceSurface, this.thumbSrcRect, 0x10);
        // 0x406b46: jmp 0x406b75
      } else {
        // 0x406b57..0x406b6b: same thumb position formula
        eax = this.currentValue;                 // 0x406b57: mov eax, [edi+0x1c]
        ecx = this.minValue;                 // 0x406b5a: mov ecx, [edi+0x14]
        eax = (eax - ecx) | 0;                // 0x406b5d: sub eax, ecx
        eax = Math.imul(eax, this.trackLength); // 0x406b5f: imul eax, [edi+0x2c]
        ebx = this.maxValue;                 // 0x406b63: mov ebx, [edi+0x18]
        ebx = (ebx - ecx) | 0;                // 0x406b66: sub ebx, ecx
        eax = idiv32(eax, ebx, 0x406b69);                // 0x406b68..0x406b69: cdq; idiv ebx
        eax = (eax + this.trackOrigin) | 0;     // 0x406b6b: add eax, [edi+0x28]
        // 0x406b48..0x406b72: push 0x10; push &[edi+0x60]; push [edi+0x90]; push [edi+0x34] (y); push eax (x);
        //                     push esi; mov ecx,[esi]; call [ecx+0x1c]
        eax = esi.bltFast(eax, this.barTop, this.sourceSurface, this.thumbSrcRect, 0x10);
      }
      // 0x406b75
      ecx = this.incButtonSrcRect.field_0x0;         // 0x406b75: mov ecx, [edi+0x50]
      edx = this.incButtonSrcRect.field_0x8;         // 0x406b78: mov edx, [edi+0x58]
      // 0x406b7b..0x406b7d: cmp ecx, edx; je 0x406bb0
      // 0x406b7f..0x406b86: cmp dword [edi+0x98], 0x3; je 0x406bb0
      if (ecx !== edx && this.pressedPart !== 3) {
        eax = this.barBottom;                 // 0x406b94: mov eax, [edi+0x3c]
        ebx = this.incButtonSrcRect.field_0xc;       // 0x406b97: mov ebx, [edi+0x5c]
        ebx = (ebx - this.incButtonSrcRect.field_0x4) | 0;                   // 0x406b9a: sub ebx, [edi+0x54]
        eax = (eax - ebx) | 0;                // 0x406b9d: sub eax, ebx
        const y = eax;                        // 0x406b9f: push eax
        eax = this.barRight;                 // 0x406ba0: mov eax, [edi+0x38]
        edx = (edx - ecx) | 0;                // 0x406ba3: sub edx, ecx
        eax = (eax - edx) | 0;                // 0x406ba5: sub eax, edx
        // 0x406b88..0x406bab: push 0x10; push &[edi+0x50]; push [edi+0x90]; push y; push eax (x);
        //                     push esi; mov ecx,[esi]; call [ecx+0x1c]
        eax = esi.bltFast(eax, y, this.sourceSurface, this.incButtonSrcRect, 0x10);
        return eax;                           // 0x406bae: jmp 0x406bf4
      }
      // 0x406bb0
      ecx = this.incButtonPressedSrcRect.field_0x0;         // 0x406bb0: mov ecx, [edi+0x80]
      // 0x406bb6..0x406bbc: cmp ecx, [edi+0x88]; je 0x406bf4
      if (ecx === this.incButtonPressedSrcRect.field_0x8) {
        return eax;
      }
      if (this.pressedPart !== 3) {             // 0x406bbe..0x406bc5: cmp dword [edi+0x98], 0x3; jne 0x406bf4
        return eax;
      }
      ecx = this.barBottom;                   // 0x406bd6: mov ecx, [edi+0x3c]
      edx = this.incButtonSrcRect.field_0xc;         // 0x406bd9: mov edx, [edi+0x5c]
      edx = (edx - this.incButtonSrcRect.field_0x4) | 0;                     // 0x406bdc: sub edx, [edi+0x54]
      ecx = (ecx - edx) | 0;                  // 0x406bdf: sub ecx, edx
      const y_1 = ecx;                        // 0x406be1: push ecx
      ecx = this.barRight;                   // 0x406be2: mov ecx, [edi+0x38]
      edx = this.incButtonSrcRect.field_0x8;         // 0x406be5: mov edx, [edi+0x58]
      edx = (edx - this.incButtonSrcRect.field_0x0) | 0;                     // 0x406be8: sub edx, [edi+0x50]
      ecx = (ecx - edx) | 0;                  // 0x406beb: sub ecx, edx
      // 0x406bc7..0x406bf1: push 0x10; push &[edi+0x80]; push [edi+0x90]; push y_1; push ecx (x);
      //                     push esi; mov ecx,[esi]; call [ecx+0x1c]
      eax = esi.bltFast(ecx, y_1, this.sourceSurface, this.incButtonPressedSrcRect, 0x10);
      return eax;                             // 0x406bf4..0x406bf8
    }

    // Port of sub_406a34 — PseudoC-result/sub_406a34.c; ghidra fcn.00406a34.c; disasm 0x406a34
    // Non-virtual dtor body. __thiscall: ecx = this (spilled @0x406a38), plain `ret` (0x406a47). Returns this (eax).
    // The `push eax` @0x406a37 only reserves the local [ebp-0x4]; eax is not a param.
    /** Non-virtual dtor body: restores the slider vtable and returns this. */
    destructSlider(): any {
      setClass(this, CTextWidget2);                 // 0x406a3e: mov dword [eax], 0x476658
      return this;                             // eax = this at 0x406a47
    }

    // Port of sub_406a48 — PseudoC-result/sub_406a48.c; ghidra fcn.00406a48.c; disasm 0x406a48
    // Auto-repeat step up (pressed part 3). __thiscall: ecx = this (mov ebx, ecx @0x406a4d), plain `ret` (0x406a94).
    // Returns eax = the GetTickCount value (eax is not changed after the call @0x406a4f).
    /** Every 250 ms increments value by 1 or step, clamped to the maximum. */
    repeatStepUp(): any {
      const eax = readTickCount();               // 0x406a4f: call 0x408b87 (GetTickCount)
      const esi = eax;                        // 0x406a54: mov esi, eax
      let ecx: any = this.lastRepeatTick;               // 0x406a56: mov ecx, [ebx+0x94]
      ecx = (ecx + 0xfa) | 0;                 // 0x406a5c: add ecx, 0xfa
      if (ecx >= (esi | 0)) {                 // 0x406a62..0x406a64: cmp ecx, esi; jge 0x406a91 (signed)
        return eax;                           // 0x406a91..0x406a94
      }
      ecx = this.stepMode;                   // 0x406a66: mov ecx, [ebx+0x9c]
      if (ecx === 1) {                        // 0x406a6c..0x406a6f: cmp ecx, 0x1; je 0x406a73
        this.currentValue = (this.currentValue + 1) | 0;                    // 0x406a73: inc dword [ebx+0x1c]
      } else {
        ecx = this.stepSize;                 // 0x406a78: mov ecx, [ebx+0x20]
        this.currentValue = (this.currentValue + ecx) | 0;                  // 0x406a7b: add [ebx+0x1c], ecx
      }
      ecx = this.currentValue;                   // 0x406a7e: mov ecx, [ebx+0x1c]
      const edx = this.maxValue;             // 0x406a81: mov edx, [ebx+0x18]
      if (ecx > edx) {                        // 0x406a84..0x406a86: cmp ecx, edx; jle 0x406a8b (signed)
        this.currentValue = edx;                 // 0x406a88: mov [ebx+0x1c], edx
      }
      this.lastRepeatTick = esi >>> 0;             // 0x406a8b: mov [ebx+0x94], esi
      return eax;                             // 0x406a91..0x406a94
    }

    // Port of sub_406c00 — PseudoC-result/sub_406c00.c; ghidra fcn.00406c00.c; disasm 0x406c00
    // Mouse move/drag on the thumb. __thiscall: ecx = this (mov esi, ecx @0x406c09), three stack slots
    // s0 = x ([ebp+0x8]), s1 = y ([ebp+0xc]), s2 = release flag ([ebp+0x10]); `ret 0xc` (0x406d0f).
    // Returns eax: 0 when +0x98 == 0, the old +0x98 when it is > 1, otherwise +0x1c as read @0x406cf9.
    /** Drags the grabbed thumb to the mouse position, clamps value; clears pressed state on release. */
    dragThumb(mouseX: any, mouseY: any, released: any): any {
      let eax: any = this.pressedPart;               // 0x406c0b: mov eax, [esi+0x98]
      if (eax === 0) {                        // 0x406c11..0x406c13: test eax, eax; je 0x406d09
        return eax;
      }
      if (eax > 1) {                          // 0x406c19..0x406c1c: cmp eax, 0x1; jg 0x406d12 (signed)
        if (released === 0) {                       // 0x406d12..0x406d16: cmp dword [ebp+0x10], 0x0; je 0x406d09
          return eax;
        }
        this.pressedPart = 0;                   // 0x406d18: mov dword [esi+0x98], 0x0
        return eax;                           // 0x406d22: jmp 0x406d09
      }
      if (released !== 0) {                         // 0x406c22..0x406c26: cmp dword [ebp+0x10], 0x0; je 0x406c32
        this.pressedPart = 0;                   // 0x406c28: mov dword [esi+0x98], 0x0
      }
      let edi: any, ecx: any, edx: any, ebx: any;
      if (this.isVertical !== 0) {             // 0x406c32..0x406c36: cmp dword [esi+0x24], 0x0; je 0x406c93
        edi = (mouseY - this.trackOrigin) | 0;      // 0x406c38..0x406c3b: mov edi, [ebp+0xc]; sub edi, [esi+0x28]
        ecx = this.stepMode;                 // 0x406c3e: mov ecx, [esi+0x9c]
        if (ecx === 1) {                      // 0x406c44..0x406c47: cmp ecx, 0x1; je 0x406c4b
          eax = this.maxValue;               // 0x406c4b: mov eax, [esi+0x18]
          ecx = this.minValue;               // 0x406c4e: mov ecx, [esi+0x14]
          eax = (eax - ecx) | 0;              // 0x406c51: sub eax, ecx
          eax = Math.imul(eax, edi);          // 0x406c53: imul eax, edi
          eax = idiv32(eax, this.trackLength, 0x406c57);   // 0x406c56..0x406c57: cdq; idiv dword [esi+0x2c]
          eax = (eax + ecx) | 0;              // 0x406c5a: add eax, ecx
          this.currentValue = eax;               // 0x406c5c: mov [esi+0x1c], eax
          // 0x406c5f: jmp 0x406ce9
        } else {
          eax = this.maxValue;               // 0x406c64: mov eax, [esi+0x18]
          ecx = this.minValue;               // 0x406c67: mov ecx, [esi+0x14]
          eax = (eax - ecx) | 0;              // 0x406c6a: sub eax, ecx
          eax = Math.imul(eax, edi);          // 0x406c6c: imul eax, edi
          eax = idiv32(eax, this.trackLength, 0x406c70);   // 0x406c6f..0x406c70: cdq; idiv dword [esi+0x2c]
          const pushed = eax;                 // 0x406c73: push eax
          eax = this.stepSize;               // 0x406c74: mov eax, [esi+0x20]
          const var_10 = eax;                 // 0x406c77: mov [ebp-0x10], eax
          eax = (eax - (eax >> 31)) >> 1;     // 0x406c7a..0x406c7d: cdq; sub eax, edx; sar eax
          edx = eax;                          // 0x406c7f: mov edx, eax
          eax = pushed;                       // 0x406c81: pop eax
          eax = (eax + edx) | 0;              // 0x406c82: add eax, edx
          ebx = var_10;                       // 0x406c84: mov ebx, [ebp-0x10]
          eax = idiv32(eax, ebx, 0x406c88);              // 0x406c87..0x406c88: cdq; idiv ebx
          eax = Math.imul(eax, ebx);          // 0x406c8a: imul ebx (low 32 bits in eax)
          eax = (eax + ecx) | 0;              // 0x406c8c: add eax, ecx
          this.currentValue = eax;               // 0x406c8e: mov [esi+0x1c], eax
          // 0x406c91: jmp 0x406ce9
        }
      } else {
        edi = (mouseX - this.trackOrigin) | 0;      // 0x406c93..0x406c96: mov edi, [ebp+0x8]; sub edi, [esi+0x28]
        ecx = this.stepMode;                 // 0x406c99: mov ecx, [esi+0x9c]
        if (ecx === 1) {                      // 0x406c9f..0x406ca2: cmp ecx, 0x1; je 0x406ca6
          eax = this.maxValue;               // 0x406ca6: mov eax, [esi+0x18]
          ecx = this.minValue;               // 0x406ca9: mov ecx, [esi+0x14]
          eax = (eax - ecx) | 0;              // 0x406cac: sub eax, ecx
          eax = Math.imul(eax, edi);          // 0x406cae: imul eax, edi
          eax = idiv32(eax, this.trackLength, 0x406cb2);   // 0x406cb1..0x406cb2: cdq; idiv dword [esi+0x2c]
          eax = (eax + ecx) | 0;              // 0x406cb5: add eax, ecx
          this.currentValue = eax;               // 0x406cb7: mov [esi+0x1c], eax
          // 0x406cba: jmp 0x406ce9
        } else {
          eax = this.maxValue;               // 0x406cbc: mov eax, [esi+0x18]
          ecx = this.minValue;               // 0x406cbf: mov ecx, [esi+0x14]
          eax = (eax - ecx) | 0;              // 0x406cc2: sub eax, ecx
          eax = Math.imul(eax, edi);          // 0x406cc4: imul eax, edi
          eax = idiv32(eax, this.trackLength, 0x406cc8);   // 0x406cc7..0x406cc8: cdq; idiv dword [esi+0x2c]
          const pushed = eax;                 // 0x406ccb: push eax
          eax = this.stepSize;               // 0x406ccc: mov eax, [esi+0x20]
          const var_c = eax;                  // 0x406ccf: mov [ebp-0xc], eax
          eax = (eax - (eax >> 31)) >> 1;     // 0x406cd2..0x406cd5: cdq; sub eax, edx; sar eax
          edx = eax;                          // 0x406cd7: mov edx, eax
          eax = pushed;                       // 0x406cd9: pop eax
          eax = (eax + edx) | 0;              // 0x406cda: add eax, edx
          ebx = var_c;                        // 0x406cdc: mov ebx, [ebp-0xc]
          eax = idiv32(eax, ebx, 0x406ce0);              // 0x406cdf..0x406ce0: cdq; idiv ebx
          eax = Math.imul(eax, ebx);          // 0x406ce2: imul ebx (low 32 bits in eax)
          eax = (eax + ecx) | 0;              // 0x406ce4: add eax, ecx
          this.currentValue = eax;               // 0x406ce6: mov [esi+0x1c], eax
        }
      }
      // 0x406ce9
      eax = this.currentValue;                   // 0x406ce9: mov eax, [esi+0x1c]
      ecx = this.minValue;                   // 0x406cec: mov ecx, [esi+0x14]
      // 0x406cf1: mov [ebp-0x8], ecx (dead store)
      if (eax < ecx) {                        // 0x406cef..0x406cf4: cmp eax, ecx; jge 0x406cf9 (signed)
        this.currentValue = ecx;                 // 0x406cf6: mov [esi+0x1c], ecx
      }
      eax = this.currentValue;                   // 0x406cf9: mov eax, [esi+0x1c]
      ecx = this.maxValue;                   // 0x406cfc: mov ecx, [esi+0x18]
      // 0x406d01: mov [ebp-0x4], ecx (dead store)
      if (eax > ecx) {                        // 0x406cff..0x406d04: cmp eax, ecx; jle 0x406d09 (signed)
        this.currentValue = ecx;                 // 0x406d06: mov [esi+0x1c], ecx
      }
      return eax;                             // 0x406d09..0x406d0f
    }

    // Port of sub_406d24 — PseudoC-result/sub_406d24.c; ghidra fcn.00406d24.c; disasm 0x406d24
    // Set bar rect + step mode. __thiscall: ecx = this (mov edx, ecx @0x406d27), five stack slots
    // s0..s3 = bar rect left/top/right/bottom, s4 = step mode; `ret 0x14` (0x406dac).
    // Returns eax: the last rect-60 extent computed (0x406d6c / 0x406d97).
    /** Sets the bar rect and step mode, then recomputes track origin and length. */
    setBarRect(left: any, top: any, right: any, bottom: any, stepMode: any): any {
      this.stepMode = stepMode;                    // 0x406d29..0x406d2c: mov eax,[ebp+0x18]; mov [edx+0x9c], eax
      this.barLeft = left;                    // 0x406d32..0x406d35: mov eax,[ebp+0x8]; mov [edx+0x30], eax
      this.barTop = top;                    // 0x406d38..0x406d3b: mov eax,[ebp+0xc]; mov [edx+0x34], eax
      this.barRight = right;                    // 0x406d3e..0x406d41: mov eax,[ebp+0x10]; mov [edx+0x38], eax
      this.barBottom = bottom;                    // 0x406d44..0x406d47: mov eax,[ebp+0x14]; mov [edx+0x3c], eax
      let eax: any, ecx: any;
      if (this.isVertical !== 0) {             // 0x406d4a..0x406d4e: cmp dword [edx+0x24], 0x0; je 0x406d7b
        eax = (this.decButtonSrcRect.field_0xc - this.decButtonSrcRect.field_0x4) | 0;   // 0x406d50..0x406d53: mov eax,[edx+0x4c]; sub eax,[edx+0x44]
        eax = (eax + this.barTop) | 0;     // 0x406d56: add eax, [edx+0x34]
        this.trackOrigin = eax;                 // 0x406d59: mov [edx+0x28], eax
        ecx = (this.barBottom - eax) | 0;     // 0x406d5c..0x406d5f: mov ecx,[edx+0x3c]; sub ecx, eax
        eax = (this.incButtonSrcRect.field_0xc - this.incButtonSrcRect.field_0x4) | 0;   // 0x406d61..0x406d64: mov eax,[edx+0x5c]; sub eax,[edx+0x54]
        ecx = (ecx - eax) | 0;                // 0x406d67: sub ecx, eax
        eax = (this.thumbSrcRect.field_0xc - this.thumbSrcRect.field_0x4) | 0;   // 0x406d69..0x406d6c: mov eax,[edx+0x6c]; sub eax,[edx+0x64]
        ecx = (ecx - eax) | 0;                // 0x406d6f: sub ecx, eax
        this.trackLength = ecx;                 // 0x406d71: mov [edx+0x2c], ecx
        // 0x406d74..0x406d79: cmp ecx, 0x1; jge 0x406dab; jmp 0x406da4
      } else {
        eax = (this.decButtonSrcRect.field_0x8 - this.decButtonSrcRect.field_0x0) | 0;   // 0x406d7b..0x406d7e: mov eax,[edx+0x48]; sub eax,[edx+0x40]
        eax = (eax + this.barLeft) | 0;     // 0x406d81: add eax, [edx+0x30]
        this.trackOrigin = eax;                 // 0x406d84: mov [edx+0x28], eax
        ecx = (this.barRight - eax) | 0;     // 0x406d87..0x406d8a: mov ecx,[edx+0x38]; sub ecx, eax
        eax = (this.incButtonSrcRect.field_0x8 - this.incButtonSrcRect.field_0x0) | 0;   // 0x406d8c..0x406d8f: mov eax,[edx+0x58]; sub eax,[edx+0x50]
        ecx = (ecx - eax) | 0;                // 0x406d92: sub ecx, eax
        eax = (this.thumbSrcRect.field_0x8 - this.thumbSrcRect.field_0x0) | 0;   // 0x406d94..0x406d97: mov eax,[edx+0x68]; sub eax,[edx+0x60]
        ecx = (ecx - eax) | 0;                // 0x406d9a: sub ecx, eax
        this.trackLength = ecx;                 // 0x406d9c: mov [edx+0x2c], ecx
        // 0x406d9f..0x406da2: cmp ecx, 0x1; jge 0x406dab
      }
      if (ecx < 1) {                          // jge 0x406dab (signed)
        this.trackLength = 1;                   // 0x406da4: mov dword [edx+0x2c], 0x1
      }
      return eax;                             // 0x406dab..0x406dac
    }

    // Port of sub_406db0 — PseudoC-result/sub_406db0.c; ghidra fcn.00406db0.c; disasm 0x406db0
    // Set thumb source rect (+0x60). __thiscall: ecx = this (mov edx, ecx @0x406db3), four stack slots
    // s0..s3 = left/top/right/bottom; `ret 0x10` (0x406e2f). Returns eax: the last rect-60 extent computed.
    /** Sets the thumb source rect (+0x60) and recomputes track origin and length. */
    setThumbSrcRect(left: any, top: any, right: any, bottom: any): any {
      this.thumbSrcRect.field_0x0 = left;          // 0x406db5..0x406db8: mov eax,[ebp+0x8]; mov [edx+0x60], eax
      this.thumbSrcRect.field_0x4 = top;          // 0x406dbb..0x406dbe: mov eax,[ebp+0xc]; mov [edx+0x64], eax
      this.thumbSrcRect.field_0x8 = right;          // 0x406dc1..0x406dc4: mov eax,[ebp+0x10]; mov [edx+0x68], eax
      this.thumbSrcRect.field_0xc = bottom;          // 0x406dc7..0x406dca: mov eax,[ebp+0x14]; mov [edx+0x6c], eax
      let eax: any, ecx: any;
      if (this.isVertical !== 0) {             // 0x406dcd..0x406dd1: cmp dword [edx+0x24], 0x0; je 0x406dfe
        eax = (this.decButtonSrcRect.field_0xc - this.decButtonSrcRect.field_0x4) | 0;   // 0x406dd3..0x406dd6: mov eax,[edx+0x4c]; sub eax,[edx+0x44]
        eax = (eax + this.barTop) | 0;     // 0x406dd9: add eax, [edx+0x34]
        this.trackOrigin = eax;                 // 0x406ddc: mov [edx+0x28], eax
        ecx = (this.barBottom - eax) | 0;     // 0x406ddf..0x406de2: mov ecx,[edx+0x3c]; sub ecx, eax
        eax = (this.incButtonSrcRect.field_0xc - this.incButtonSrcRect.field_0x4) | 0;   // 0x406de4..0x406de7: mov eax,[edx+0x5c]; sub eax,[edx+0x54]
        ecx = (ecx - eax) | 0;                // 0x406dea: sub ecx, eax
        eax = (this.thumbSrcRect.field_0xc - this.thumbSrcRect.field_0x4) | 0;   // 0x406dec..0x406def: mov eax,[edx+0x6c]; sub eax,[edx+0x64]
        ecx = (ecx - eax) | 0;                // 0x406df2: sub ecx, eax
        this.trackLength = ecx;                 // 0x406df4: mov [edx+0x2c], ecx
        // 0x406df7..0x406dfc: cmp ecx, 0x1; jge 0x406e2e; jmp 0x406e27
      } else {
        eax = (this.decButtonSrcRect.field_0x8 - this.decButtonSrcRect.field_0x0) | 0;   // 0x406dfe..0x406e01: mov eax,[edx+0x48]; sub eax,[edx+0x40]
        eax = (eax + this.barLeft) | 0;     // 0x406e04: add eax, [edx+0x30]
        this.trackOrigin = eax;                 // 0x406e07: mov [edx+0x28], eax
        ecx = (this.barRight - eax) | 0;     // 0x406e0a..0x406e0d: mov ecx,[edx+0x38]; sub ecx, eax
        eax = (this.incButtonSrcRect.field_0x8 - this.incButtonSrcRect.field_0x0) | 0;   // 0x406e0f..0x406e12: mov eax,[edx+0x58]; sub eax,[edx+0x50]
        ecx = (ecx - eax) | 0;                // 0x406e15: sub ecx, eax
        eax = (this.thumbSrcRect.field_0x8 - this.thumbSrcRect.field_0x0) | 0;   // 0x406e17..0x406e1a: mov eax,[edx+0x68]; sub eax,[edx+0x60]
        ecx = (ecx - eax) | 0;                // 0x406e1d: sub ecx, eax
        this.trackLength = ecx;                 // 0x406e1f: mov [edx+0x2c], ecx
        // 0x406e22..0x406e25: cmp ecx, 0x1; jge 0x406e2e
      }
      if (ecx < 1) {                          // jge 0x406e2e (signed)
        this.trackLength = 1;                   // 0x406e27: mov dword [edx+0x2c], 0x1
      }
      return eax;                             // 0x406e2e..0x406e2f
    }

    // Port of sub_406e32 — PseudoC-result/sub_406e32.c; ghidra fcn.00406e32.c; disasm 0x406e32
    // Set button-1 source rects (+0x40 normal, +0x70 pressed = +0x40 shifted right by s4). __thiscall: ecx = this
    // (mov edi, ecx @0x406e37), five stack slots s0..s3 = left/top/right/bottom, s4 = pressed x shift;
    // `ret 0x14` (0x406ec7). Returns eax: the last rect-60 extent computed.
    /** Sets button-1 normal/pressed source rects and recomputes track origin and length. */
    setDecButtonSrcRects(left: any, top: any, right: any, bottom: any, pressedShiftX: any): any {
      let eax: any = left;                           // 0x406e39: mov eax, [ebp+0x8]
      this.decButtonSrcRect.field_0x0 = eax;         // 0x406e3c: mov [edi+0x40], eax
      let ecx: any = top;                           // 0x406e3f: mov ecx, [ebp+0xc]
      this.decButtonSrcRect.field_0x4 = ecx;         // 0x406e42: mov [edi+0x44], ecx
      let edx: any = right;                           // 0x406e45: mov edx, [ebp+0x10]
      this.decButtonSrcRect.field_0x8 = edx;         // 0x406e48: mov [edi+0x48], edx
      this.decButtonSrcRect.field_0xc = bottom;         // 0x406e4e: mov [edi+0x4c], ebx
      eax = (eax + pressedShiftX) | 0;                   // 0x406e51: add eax, [ebp+0x18]
      this.decButtonPressedSrcRect.field_0x0 = eax;         // 0x406e54: mov [edi+0x70], eax
      this.decButtonPressedSrcRect.field_0x4 = ecx;         // 0x406e57: mov [edi+0x74], ecx
      edx = (edx + pressedShiftX) | 0;                   // 0x406e5a: add edx, [ebp+0x18]
      this.decButtonPressedSrcRect.field_0x8 = edx;         // 0x406e5d: mov [edi+0x78], edx
      this.decButtonPressedSrcRect.field_0xc = bottom;         // 0x406e60: mov [edi+0x7c], ebx
      if (this.isVertical !== 0) {             // 0x406e63..0x406e67: cmp dword [edi+0x24], 0x0; je 0x406e94
        eax = (this.decButtonSrcRect.field_0xc - this.decButtonSrcRect.field_0x4) | 0;   // 0x406e69..0x406e6c: mov eax,[edi+0x4c]; sub eax,[edi+0x44]
        eax = (eax + this.barTop) | 0;     // 0x406e6f: add eax, [edi+0x34]
        this.trackOrigin = eax;                 // 0x406e72: mov [edi+0x28], eax
        ecx = (this.barBottom - eax) | 0;     // 0x406e75..0x406e78: mov ecx,[edi+0x3c]; sub ecx, eax
        eax = (this.incButtonSrcRect.field_0xc - this.incButtonSrcRect.field_0x4) | 0;   // 0x406e7a..0x406e7d: mov eax,[edi+0x5c]; sub eax,[edi+0x54]
        ecx = (ecx - eax) | 0;                // 0x406e80: sub ecx, eax
        eax = (this.thumbSrcRect.field_0xc - this.thumbSrcRect.field_0x4) | 0;   // 0x406e82..0x406e85: mov eax,[edi+0x6c]; sub eax,[edi+0x64]
        ecx = (ecx - eax) | 0;                // 0x406e88: sub ecx, eax
        this.trackLength = ecx;                 // 0x406e8a: mov [edi+0x2c], ecx
        // 0x406e8d..0x406e92: cmp ecx, 0x1; jge 0x406ec4; jmp 0x406ebd
      } else {
        eax = (this.decButtonSrcRect.field_0x8 - this.decButtonSrcRect.field_0x0) | 0;   // 0x406e94..0x406e97: mov eax,[edi+0x48]; sub eax,[edi+0x40]
        eax = (eax + this.barLeft) | 0;     // 0x406e9a: add eax, [edi+0x30]
        this.trackOrigin = eax;                 // 0x406e9d: mov [edi+0x28], eax
        ecx = (this.barRight - eax) | 0;     // 0x406ea0..0x406ea3: mov ecx,[edi+0x38]; sub ecx, eax
        eax = (this.incButtonSrcRect.field_0x8 - this.incButtonSrcRect.field_0x0) | 0;   // 0x406ea5..0x406ea8: mov eax,[edi+0x58]; sub eax,[edi+0x50]
        ecx = (ecx - eax) | 0;                // 0x406eab: sub ecx, eax
        eax = (this.thumbSrcRect.field_0x8 - this.thumbSrcRect.field_0x0) | 0;   // 0x406ead..0x406eb0: mov eax,[edi+0x68]; sub eax,[edi+0x60]
        ecx = (ecx - eax) | 0;                // 0x406eb3: sub ecx, eax
        this.trackLength = ecx;                 // 0x406eb5: mov [edi+0x2c], ecx
        // 0x406eb8..0x406ebb: cmp ecx, 0x1; jge 0x406ec4
      }
      if (ecx < 1) {                          // jge 0x406ec4 (signed)
        this.trackLength = 1;                   // 0x406ebd: mov dword [edi+0x2c], 0x1
      }
      return eax;                             // 0x406ec4..0x406ec7
    }

    // Port of sub_406ed0 — PseudoC-result/sub_406ed0.c; ghidra fcn.00406ed0.c; disasm 0x406ed0
    // Set button-2 source rects (+0x50 normal, +0x80 pressed = +0x50 shifted right by s4). __thiscall: ecx = this
    // (mov edi, ecx @0x406ed5), five stack slots s0..s3 = left/top/right/bottom, s4 = pressed x shift;
    // `ret 0x14` (0x406f71). Returns eax: the last rect-60 extent computed.
    /** Sets button-2 normal/pressed source rects and recomputes track origin and length. */
    setIncButtonSrcRects(left: any, top: any, right: any, bottom: any, pressedShiftX: any): any {
      let eax: any = left;                           // 0x406ed7: mov eax, [ebp+0x8]
      this.incButtonSrcRect.field_0x0 = eax;         // 0x406eda: mov [edi+0x50], eax
      let ecx: any = top;                           // 0x406edd: mov ecx, [ebp+0xc]
      this.incButtonSrcRect.field_0x4 = ecx;         // 0x406ee0: mov [edi+0x54], ecx
      let edx: any = right;                           // 0x406ee3: mov edx, [ebp+0x10]
      this.incButtonSrcRect.field_0x8 = edx;         // 0x406ee6: mov [edi+0x58], edx
      this.incButtonSrcRect.field_0xc = bottom;         // 0x406eec: mov [edi+0x5c], ebx
      eax = (eax + pressedShiftX) | 0;                   // 0x406eef: add eax, [ebp+0x18]
      this.incButtonPressedSrcRect.field_0x0 = eax;         // 0x406ef2: mov [edi+0x80], eax
      this.incButtonPressedSrcRect.field_0x4 = ecx;         // 0x406ef8: mov [edi+0x84], ecx
      edx = (edx + pressedShiftX) | 0;                   // 0x406efe: add edx, [ebp+0x18]
      this.incButtonPressedSrcRect.field_0x8 = edx;         // 0x406f01: mov [edi+0x88], edx
      this.incButtonPressedSrcRect.field_0xc = bottom;         // 0x406f07: mov [edi+0x8c], ebx
      if (this.isVertical !== 0) {             // 0x406f0d..0x406f11: cmp dword [edi+0x24], 0x0; je 0x406f3e
        eax = (this.decButtonSrcRect.field_0xc - this.decButtonSrcRect.field_0x4) | 0;   // 0x406f13..0x406f16: mov eax,[edi+0x4c]; sub eax,[edi+0x44]
        eax = (eax + this.barTop) | 0;     // 0x406f19: add eax, [edi+0x34]
        this.trackOrigin = eax;                 // 0x406f1c: mov [edi+0x28], eax
        ecx = (this.barBottom - eax) | 0;     // 0x406f1f..0x406f22: mov ecx,[edi+0x3c]; sub ecx, eax
        eax = (this.incButtonSrcRect.field_0xc - this.incButtonSrcRect.field_0x4) | 0;   // 0x406f24..0x406f27: mov eax,[edi+0x5c]; sub eax,[edi+0x54]
        ecx = (ecx - eax) | 0;                // 0x406f2a: sub ecx, eax
        eax = (this.thumbSrcRect.field_0xc - this.thumbSrcRect.field_0x4) | 0;   // 0x406f2c..0x406f2f: mov eax,[edi+0x6c]; sub eax,[edi+0x64]
        ecx = (ecx - eax) | 0;                // 0x406f32: sub ecx, eax
        this.trackLength = ecx;                 // 0x406f34: mov [edi+0x2c], ecx
        // 0x406f37..0x406f3c: cmp ecx, 0x1; jge 0x406f6e; jmp 0x406f67
      } else {
        eax = (this.decButtonSrcRect.field_0x8 - this.decButtonSrcRect.field_0x0) | 0;   // 0x406f3e..0x406f41: mov eax,[edi+0x48]; sub eax,[edi+0x40]
        eax = (eax + this.barLeft) | 0;     // 0x406f44: add eax, [edi+0x30]
        this.trackOrigin = eax;                 // 0x406f47: mov [edi+0x28], eax
        ecx = (this.barRight - eax) | 0;     // 0x406f4a..0x406f4d: mov ecx,[edi+0x38]; sub ecx, eax
        eax = (this.incButtonSrcRect.field_0x8 - this.incButtonSrcRect.field_0x0) | 0;   // 0x406f4f..0x406f52: mov eax,[edi+0x58]; sub eax,[edi+0x50]
        ecx = (ecx - eax) | 0;                // 0x406f55: sub ecx, eax
        eax = (this.thumbSrcRect.field_0x8 - this.thumbSrcRect.field_0x0) | 0;   // 0x406f57..0x406f5a: mov eax,[edi+0x68]; sub eax,[edi+0x60]
        ecx = (ecx - eax) | 0;                // 0x406f5d: sub ecx, eax
        this.trackLength = ecx;                 // 0x406f5f: mov [edi+0x2c], ecx
        // 0x406f62..0x406f65: cmp ecx, 0x1; jge 0x406f6e
      }
      if (ecx < 1) {                          // jge 0x406f6e (signed)
        this.trackLength = 1;                   // 0x406f67: mov dword [edi+0x2c], 0x1
      }
      return eax;                             // 0x406f6e..0x406f71
    }

    // Port of sub_406f74 — PseudoC-result/sub_406f74.c; ghidra fcn.00406f74.c; disasm 0x406f74
    // Set source surface. __thiscall: ecx = this (spilled @0x406f78), one stack slot s0 = surface; `ret 4` (0x406f8a).
    // Returns eax = s0 (0x406f7b). The `push eax` @0x406f77 only reserves the local [ebp-0x4].
    /** Sets the surface the slider parts are blitted from (+0x90). */
    setSourceSurface(surface: any): any {
      this.sourceSurface = surface;                   // 0x406f81: mov [ecx+0x90], eax
      return surface;
    }

    // Port of sub_406f90 — PseudoC-result/sub_406f90.c; ghidra fcn.00406f90.c; disasm 0x406f90
    // Mouse button down. __thiscall: ecx = this (mov esi, ecx @0x406f99), two stack slots s0 = x ([ebp+0x8]),
    // s1 = y ([ebp+0xc]); `ret 8` (0x406fcc / 0x4070ff / 0x407138 / 0x407174).
    // Returns 0 when the point is outside the bar (or min == max), 2 = button 1, 3 = button 2,
    // otherwise +0x98 (1 = thumb grabbed, 0 = track click that paged the value).
    /** Mouse press: steps via buttons, grabs thumb or pages on track; returns pressed part. */
    handleMouseDown(mouseX: any, mouseY: any): any {
      let ecx: any = this.minValue;               // 0x406f9e: mov ecx, [esi+0x14]
      // 0x406fa1..0x406fa4: cmp ecx, [esi+0x18]; je 0x406fc4
      // 0x406fa6..0x406fab: mov ecx, [esi+0x30]; cmp ecx, edi; jge 0x406fc4 (signed)
      // 0x406fad..0x406fb2: mov ecx, [esi+0x38]; cmp ecx, edi; jle 0x406fc4 (signed)
      // 0x406fb4..0x406fba: mov ecx, [esi+0x34]; cmp ecx, [ebp+0xc]; jge 0x406fc4 (signed)
      // 0x406fbc..0x406fc2: mov ecx, [esi+0x3c]; cmp ecx, [ebp+0xc]; jg 0x406fcf (signed)
      if (ecx === this.maxValue || this.barLeft >= mouseX || this.barRight <= mouseX ||
          this.barTop >= mouseY || !(this.barBottom > mouseY)) {
        return 0;                             // 0x406fc4: xor eax, eax; ret 8
      }
      // 0x406fcf
      this.lastRepeatTick = readTickCount() >>> 0;    // 0x406fcf..0x406fd4: call 0x408b87 (GetTickCount); mov [esi+0x94], eax
      ecx = (this.decButtonSrcRect.field_0x8 - this.decButtonSrcRect.field_0x0) | 0;    // 0x406fda..0x406fdd: mov ecx,[esi+0x48]; sub ecx,[esi+0x40]
      let ebx: any = (this.decButtonSrcRect.field_0xc - this.decButtonSrcRect.field_0x4) | 0; // 0x406fe0..0x406fe3: mov ebx,[esi+0x4c]; sub ebx,[esi+0x44]
      let edx: any = this.barLeft;               // 0x406fe6: mov edx, [esi+0x30]
      // 0x406fe9..0x406feb: cmp edx, edi; jge 0x407006
      // 0x406fed..0x406ff1: add edx, ecx; cmp edx, edi; jle 0x407006
      // 0x406ff3..0x406ff9: mov ecx, [esi+0x34]; cmp ecx, [ebp+0xc]; jge 0x407006
      // 0x406ffb..0x407000: add ecx, ebx; cmp ecx, [ebp+0xc]; jg 0x407102
      if (edx < mouseX && ((edx + ecx) | 0) > mouseX && this.barTop < mouseY && ((this.barTop + ebx) | 0) > mouseY) {
        // 0x407102: button 1 (up/left)
        if (this.stepMode === 1) {           // 0x407102..0x40710b: mov eax, [esi+0x9c]; cmp eax, 0x1; je 0x40710f
          this.currentValue = (this.currentValue - 1) | 0;                   // 0x40710f: dec dword [esi+0x1c]
        } else {
          this.currentValue = (this.currentValue - this.stepSize) | 0;      // 0x407114..0x407117: mov eax,[esi+0x20]; sub [esi+0x1c], eax
        }
        // 0x40711a..0x407122: mov eax, [esi+0x1c]; mov ecx, [esi+0x14]; cmp eax, ecx; jge 0x407127 (signed)
        if (this.currentValue < this.minValue) {
          this.currentValue = this.minValue;    // 0x407124: mov [esi+0x1c], ecx
        }
        this.pressedPart = 2;                   // 0x407127..0x40712c: mov eax, 0x2; mov [esi+0x98], eax
        return 2;                             // 0x407132..0x407138
      }
      // 0x407006
      ebx = (this.incButtonSrcRect.field_0xc - this.incButtonSrcRect.field_0x4) | 0;    // 0x407006..0x407009: mov ebx,[esi+0x5c]; sub ebx,[esi+0x54]
      ecx = this.barRight;                   // 0x40700c: mov ecx, [esi+0x38]
      edx = (this.incButtonSrcRect.field_0x8 - this.incButtonSrcRect.field_0x0) | 0;    // 0x40700f..0x407012: mov edx,[esi+0x58]; sub edx,[esi+0x50]
      const var_20 = ecx;                     // 0x407015: mov [ebp-0x20], ecx
      // 0x407018..0x40701c: sub ecx, edx; cmp ecx, edi; jge 0x40703e
      // 0x40701e..0x407023: mov ecx, [ebp-0x20]; cmp ecx, edi; jle 0x40703e
      if (((ecx - edx) | 0) < mouseX && var_20 > mouseX) {
        ecx = this.barBottom;                 // 0x407025: mov ecx, [esi+0x3c]
        const var_1c = ecx;                   // 0x407028: mov [ebp-0x1c], ecx
        // 0x40702b..0x407030: sub ecx, ebx; cmp ecx, [ebp+0xc]; jge 0x40703e
        // 0x407032..0x407038: mov ecx, [ebp-0x1c]; cmp ecx, [ebp+0xc]; jg 0x40713b
        if (((ecx - ebx) | 0) < mouseY && var_1c > mouseY) {
          // 0x40713b: button 2 (down/right)
          if (this.stepMode === 1) {         // 0x40713b..0x407144: mov eax, [esi+0x9c]; cmp eax, 0x1; je 0x407148
            this.currentValue = (this.currentValue + 1) | 0;                 // 0x407148: inc dword [esi+0x1c]
          } else {
            this.currentValue = (this.currentValue + this.stepSize) | 0;    // 0x40714d..0x407150: mov eax,[esi+0x20]; add [esi+0x1c], eax
          }
          // 0x407153..0x40715e: mov eax, [esi+0x1c]; mov ecx, [esi+0x18]; cmp eax, ecx;
          //                     mov [ebp-0x4], ecx (dead store); jle 0x407163 (signed)
          if (this.currentValue > this.maxValue) {
            this.currentValue = this.maxValue;  // 0x407160: mov [esi+0x1c], ecx
          }
          this.pressedPart = 3;                 // 0x407163..0x407168: mov eax, 0x3; mov [esi+0x98], eax
          return 3;                           // 0x40716e..0x407174
        }
      }
      // 0x40703e
      this.pressedPart = 0;                     // 0x40703e: mov dword [esi+0x98], 0x0
      let eax: any;
      // Shared tails of the original, selected by `target` (jump address):
      //   0x4070e9 thumb grabbed, 0x407092 page up-value, 0x407209 page down-value,
      //   0x4071ae clamp-low then 0x4071b4 clamp-high (drag-to-click formula paths).
      let target: any;
      if (this.isVertical !== 0) {             // 0x407048..0x40704c: cmp dword [esi+0x24], 0x0; je 0x4071ca
        eax = this.stepMode;                 // 0x407052: mov eax, [esi+0x9c]
        if (eax === 1) {                      // 0x407058..0x40705b: cmp eax, 0x1; je 0x407062
          eax = this.currentValue;               // 0x407062: mov eax, [esi+0x1c]
          eax = Math.imul(eax, this.trackLength);                        // 0x407065: imul eax, [esi+0x2c]
          ecx = (this.maxValue - this.minValue) | 0;                 // 0x407069..0x40706c: mov ecx,[esi+0x18]; sub ecx,[esi+0x14]
          eax = idiv32(eax, ecx, 0x407070);              // 0x40706f..0x407070: cdq; idiv ecx
          ebx = eax;                          // 0x407072: mov ebx, eax
          ebx = (ebx + this.trackOrigin) | 0;   // 0x407074: add ebx, [esi+0x28]
          // 0x407077..0x40707a: cmp ebx, [ebp+0xc]; jge 0x407089
          // 0x40707c..0x407087: mov ecx,[esi+0x6c]; sub ecx,[esi+0x64]; add ecx, ebx; cmp ecx,[ebp+0xc]; jg 0x4070e9
          if (ebx < mouseY && ((((this.thumbSrcRect.field_0xc - this.thumbSrcRect.field_0x4) | 0) + ebx) | 0) > mouseY) {
            target = 0x4070e9;
          } else if (mouseY < ebx) {              // 0x407089..0x40708c: cmp [ebp+0xc], ebx; jl 0x407209
            target = 0x407209;
          } else {
            target = 0x407092;
          }
        } else {
          // 0x407177
          eax = this.maxValue;               // 0x407177: mov eax, [esi+0x18]
          ecx = this.minValue;               // 0x40717a: mov ecx, [esi+0x14]
          eax = (eax - ecx) | 0;              // 0x40717d: sub eax, ecx
          ebx = mouseY;                           // 0x40717f: mov ebx, [ebp+0xc]
          ebx = (ebx - this.trackOrigin) | 0;   // 0x407182: sub ebx, [esi+0x28]
          eax = Math.imul(eax, ebx);          // 0x407185: imul ebx (low 32 bits; cdq follows)
          eax = idiv32(eax, this.trackLength, 0x407188);   // 0x407187..0x407188: cdq; idiv dword [esi+0x2c]
          const pushed = eax;                 // 0x40718b: push eax
          eax = this.stepSize;               // 0x40718c: mov eax, [esi+0x20]
          const var_18 = eax;                 // 0x40718f: mov [ebp-0x18], eax
          eax = (eax - (eax >> 31)) >> 1;     // 0x407192..0x407195: cdq; sub eax, edx; sar eax
          edx = eax;                          // 0x407197: mov edx, eax
          eax = pushed;                       // 0x407199: pop eax
          eax = (eax + edx) | 0;              // 0x40719a: add eax, edx
          ebx = var_18;                       // 0x40719c: mov ebx, [ebp-0x18]
          eax = idiv32(eax, ebx, 0x4071a0);              // 0x40719f..0x4071a0: cdq; idiv ebx
          eax = Math.imul(eax, ebx);          // 0x4071a2: imul ebx (low 32 bits in eax)
          eax = (eax + ecx) | 0;              // 0x4071a4: add eax, ecx
          this.currentValue = eax;               // 0x4071a6: mov [esi+0x1c], eax
          // 0x4071a9..0x4071ac: cmp eax, [esi+0x14]; jge 0x4071b4 (signed)
          target = (eax >= this.minValue) ? 0x4071b4 : 0x4071ae;
        }
      } else {
        // 0x4071ca
        ecx = this.stepMode;                 // 0x4071ca: mov ecx, [esi+0x9c]
        if (ecx === 1) {                      // 0x4071d0..0x4071d3: cmp ecx, 0x1; je 0x4071da
          eax = this.currentValue;               // 0x4071da: mov eax, [esi+0x1c]
          eax = Math.imul(eax, this.trackLength);                        // 0x4071dd: imul eax, [esi+0x2c]
          ecx = (this.maxValue - this.minValue) | 0;                 // 0x4071e1..0x4071e4: mov ecx,[esi+0x18]; sub ecx,[esi+0x14]
          eax = idiv32(eax, ecx, 0x4071e8);              // 0x4071e7..0x4071e8: cdq; idiv ecx
          eax = (eax + this.trackOrigin) | 0;   // 0x4071ea: add eax, [esi+0x28]
          // 0x4071ed..0x4071ef: cmp eax, edi; jge 0x407201
          // 0x4071f1..0x4071fb: mov ecx,[esi+0x68]; sub ecx,[esi+0x60]; add ecx, eax; cmp ecx, edi; jg 0x4070e9
          if (eax < mouseX && ((((this.thumbSrcRect.field_0x8 - this.thumbSrcRect.field_0x0) | 0) + eax) | 0) > mouseX) {
            target = 0x4070e9;
          } else if (mouseX >= eax) {            // 0x407201..0x407203: cmp edi, eax; jge 0x407092
            target = 0x407092;
          } else {
            target = 0x407209;
          }
        } else {
          // 0x4070a7 (0x4071d5: jmp 0x4070a7)
          eax = this.maxValue;               // 0x4070a7: mov eax, [esi+0x18]
          ecx = this.minValue;               // 0x4070aa: mov ecx, [esi+0x14]
          eax = (eax - ecx) | 0;              // 0x4070ad: sub eax, ecx
          ebx = mouseX;                          // 0x4070af: mov ebx, edi
          ebx = (ebx - this.trackOrigin) | 0;   // 0x4070b1: sub ebx, [esi+0x28]
          eax = Math.imul(eax, ebx);          // 0x4070b4: imul ebx (low 32 bits; cdq follows)
          eax = idiv32(eax, this.trackLength, 0x4070b7);   // 0x4070b6..0x4070b7: cdq; idiv dword [esi+0x2c]
          const pushed = eax;                 // 0x4070ba: push eax
          eax = this.stepSize;               // 0x4070bb: mov eax, [esi+0x20]
          const var_c = eax;                  // 0x4070be: mov [ebp-0xc], eax
          eax = (eax - (eax >> 31)) >> 1;     // 0x4070c1..0x4070c4: cdq; sub eax, edx; sar eax
          edx = eax;                          // 0x4070c6: mov edx, eax
          eax = pushed;                       // 0x4070c8: pop eax
          eax = (eax + edx) | 0;              // 0x4070c9: add eax, edx
          ebx = var_c;                        // 0x4070cb: mov ebx, [ebp-0xc]
          eax = idiv32(eax, ebx, 0x4070cf);              // 0x4070ce..0x4070cf: cdq; idiv ebx
          eax = Math.imul(eax, ebx);          // 0x4070d1: imul ebx (low 32 bits in eax)
          eax = (eax + ecx) | 0;              // 0x4070d3: add eax, ecx
          this.currentValue = eax;               // 0x4070d5: mov [esi+0x1c], eax
          // 0x4070d8..0x4070e1: cmp eax, [esi+0x14]; jge 0x4071b4; jmp 0x4071ae (signed)
          target = (eax >= this.minValue) ? 0x4071b4 : 0x4071ae;
        }
      }
      if (target === 0x407092) {
        // 0x407092
        this.currentValue = (this.currentValue + this.stepSize) | 0;        // 0x407092..0x407095: mov eax,[esi+0x20]; add [esi+0x1c], eax
        // 0x407098..0x4070a0: mov eax, [esi+0x1c]; mov ecx, [esi+0x18]; cmp eax, ecx; jle 0x4070f3 (signed)
        if (this.currentValue > this.maxValue) {
          this.currentValue = this.maxValue;    // 0x4070a2: mov [esi+0x1c], ecx
        }
        return this.pressedPart;                // 0x4070a5: jmp 0x4070f3; 0x4070f3: mov eax, [esi+0x98]
      }
      if (target === 0x407209) {
        // 0x407209
        this.currentValue = (this.currentValue - this.stepSize) | 0;        // 0x407209..0x40720c: mov eax,[esi+0x20]; sub [esi+0x1c], eax
        // 0x40720f..0x40721a: mov eax, [esi+0x1c]; mov ecx, [esi+0x14]; cmp eax, ecx;
        //                     mov [ebp-0x14], ecx (dead store); jge 0x4070f3 (signed)
        if (this.currentValue < this.minValue) {
          this.currentValue = this.minValue;    // 0x407220: mov [esi+0x1c], ecx
        }
        return this.pressedPart;                // 0x407223: jmp 0x4070f3; 0x4070f3: mov eax, [esi+0x98]
      }
      if (target === 0x4071ae) {
        this.currentValue = this.minValue;      // 0x4071ae..0x4071b1: mov eax, [esi+0x14]; mov [esi+0x1c], eax
        target = 0x4071b4;
      }
      if (target === 0x4071b4) {
        // 0x4071b4..0x4071bf: mov eax, [esi+0x1c]; mov ecx, [esi+0x18]; cmp eax, ecx;
        //                     mov [ebp-0x8], ecx (dead store); jle 0x4070e9 (signed)
        eax = this.currentValue;
        ecx = this.maxValue;
        if (eax > ecx) {                      // 0x4071c5: jmp 0x4070e6
          this.currentValue = ecx;               // 0x4070e6: mov [esi+0x1c], ecx
        }
      }
      // 0x4070e9
      this.pressedPart = 1;                     // 0x4070e9: mov dword [esi+0x98], 0x1
      return this.pressedPart;                  // 0x4070f3: mov eax, [esi+0x98]; ret 8
    }

    // Port of sub_407228 — PseudoC-result/sub_407228.c; ghidra fcn.00407228.c; disasm 0x407228
    // Auto-repeat dispatcher. __thiscall: ecx = this (mov ebx, ecx @0x40722c), plain `ret` (0x407252).
    // Returns eax: the callee's result when +0x98 is 2 or 3, otherwise +0x98.
    /** While a button is held (part 2 or 3), runs its auto-repeat step. */
    autoRepeatPressedButton(): any {
      let eax: any = this.pressedPart;               // 0x40722e: mov eax, [ebx+0x98]
      if (eax === 2) {                        // 0x407234..0x407237: cmp eax, 0x2; je 0x407240
        eax = this.repeatStepDown();                // 0x407240..0x407242: mov ecx, ebx; call 0x407253
      } else if (eax === 3) {                 // 0x407239..0x40723c: cmp eax, 0x3; je 0x407249
        eax = this.repeatStepUp();                // 0x407249..0x40724b: mov ecx, ebx; call 0x406a48
      }
      return eax;                             // 0x407250..0x407252
    }

    // Port of sub_407253 — PseudoC-result/sub_407253.c; ghidra fcn.00407253.c; disasm 0x407253
    // Auto-repeat step down (pressed part 2). __thiscall: ecx = this (mov ebx, ecx @0x407258), plain `ret` (0x40729f).
    // Returns eax = the GetTickCount value (eax is not changed after the call @0x40725a).
    /** Every 250 ms decrements value by 1 or step, clamped to the minimum. */
    repeatStepDown(): any {
      const eax = readTickCount();               // 0x40725a: call 0x408b87 (GetTickCount)
      const esi = eax;                        // 0x40725f: mov esi, eax
      let ecx: any = this.lastRepeatTick;               // 0x407261: mov ecx, [ebx+0x94]
      ecx = (ecx + 0xfa) | 0;                 // 0x407267: add ecx, 0xfa
      if (ecx >= (esi | 0)) {                 // 0x40726d..0x40726f: cmp ecx, esi; jge 0x40729c (signed)
        return eax;                           // 0x40729c..0x40729f
      }
      ecx = this.stepMode;                   // 0x407271: mov ecx, [ebx+0x9c]
      if (ecx === 1) {                        // 0x407277..0x40727a: cmp ecx, 0x1; je 0x40727e
        this.currentValue = (this.currentValue - 1) | 0;                    // 0x40727e: dec dword [ebx+0x1c]
      } else {
        ecx = this.stepSize;                 // 0x407283: mov ecx, [ebx+0x20]
        this.currentValue = (this.currentValue - ecx) | 0;                  // 0x407286: sub [ebx+0x1c], ecx
      }
      ecx = this.currentValue;                   // 0x407289: mov ecx, [ebx+0x1c]
      const edx = this.minValue;             // 0x40728c: mov edx, [ebx+0x14]
      if (ecx < edx) {                        // 0x40728f..0x407291: cmp ecx, edx; jge 0x407296 (signed)
        this.currentValue = edx;                 // 0x407293: mov [ebx+0x1c], edx
      }
      this.lastRepeatTick = esi >>> 0;             // 0x407296: mov [ebx+0x94], esi
      return eax;                             // 0x40729c..0x40729f
    }

    // Port of sub_418f40 — PseudoC-result/sub_418f40.c; ghidra fcn.00418f40.c; disasm 0x418f40
    // Set maximum (+0x18). __thiscall: ecx = this (spilled @0x418f44), one stack slot s0; `ret 4` (0x418f53).
    // Returns eax = s0 (0x418f47). The `push eax` @0x418f43 only reserves the local [ebp-0x4].
    /** Sets the slider maximum (+0x18). */
    setMaxValue(maxValue: any): any {
      this.maxValue = maxValue;                   // 0x418f4d: mov [ecx+0x18], eax
      return maxValue;
    }

    // Port of sub_418f60 — PseudoC-result/sub_418f60.c; ghidra fcn.00418f60.c; disasm 0x418f60
    // Set current value (+0x1c). __thiscall: ecx = this (spilled @0x418f64), one stack slot s0; `ret 4` (0x418f73).
    // Returns eax = s0 (0x418f67).
    /** Sets the current slider value (+0x1c). */
    setValue(value: any): any {
      this.currentValue = value;                   // 0x418f6d: mov [ecx+0x1c], eax
      return value;
    }

    // Port of sub_418f80 — PseudoC-result/sub_418f80.c; ghidra fcn.00418f80.c; disasm 0x418f80
    // Set step (+0x20). __thiscall: ecx = this (spilled @0x418f84), one stack slot s0; `ret 4` (0x418f93).
    // Returns eax = s0 (0x418f87).
    /** Sets the slider step size (+0x20). */
    setStep(step: any): any {
      this.stepSize = step;                   // 0x418f8d: mov [ecx+0x20], eax
      return step;
    }

    // Port of sub_418fa0 — PseudoC-result/sub_418fa0.c; ghidra fcn.00418fa0.c; disasm 0x418fa0
    // Set orientation (+0x24). __thiscall: ecx = this (spilled @0x418fa4), one stack slot s0; `ret 4` (0x418fb3).
    // Returns eax = s0 (0x418fa7).
    /** Sets the orientation flag (+0x24; nonzero = vertical). */
    setVertical(vertical: any): any {
      this.isVertical = vertical;                   // 0x418fad: mov [ecx+0x24], eax
      return vertical;
    }

    // Port of sub_419060 — PseudoC-result/sub_419060.c; ghidra fcn.00419060.c; disasm 0x419060
    // Get current value (+0x1c). __thiscall: ecx = this (spilled @0x419064), plain `ret` (0x419070).
    /** Returns the current slider value (+0x1c). */
    getValue(): any {
      return this.currentValue;                  // 0x41906a: mov eax, [eax+0x1c]
    }

    // Port of sub_406996 — PseudoC-result/sub_406996.c; ghidra fcn.00406996.c; disasm 0x406996
    // ctor. __thiscall: ecx = this (mov esi, ecx @0x40699f), plain `ret` (0x406a14), no stack params. Returns this.
    /** Constructor (CTextWidget2). */
    initTextWidget2(): any {
      this.initTextWidgetBase(1);                     // 0x4069a1..0x4069a5: push 1; mov ecx, esi; call 0x406080 (ret 4)
      setClass(this, CTextWidget2);                 // 0x4069aa: mov dword [esi], 0x476658
      const edx = 0;                          // 0x4069b0: xor edx, edx
      this.minValue = edx;                   // 0x4069b2: mov [esi+0x14], edx
      this.maxValue = 0xa;                   // 0x4069b5: mov dword [esi+0x18], 0xa
      this.currentValue = edx;                   // 0x4069bc: mov [esi+0x1c], edx
      this.stepSize = 1;                     // 0x4069bf: mov dword [esi+0x20], 0x1
      this.isVertical = edx;                   // 0x4069c6: mov [esi+0x24], edx
      this.sourceSurface = edx;                   // 0x4069c9: mov [esi+0x90], edx (NULL surface)
      this.trackLength = 1;                     // 0x4069cf: mov dword [esi+0x2c], 0x1
      this.trackOrigin = edx;                   // 0x4069d6: mov [esi+0x28], edx
      // Pointers below are byte offsets relative to esi.
      let ebx: any = 0x3c;                         // 0x4069d9: lea ebx, [esi+0x3c]
      const var_4 = ebx;                      // 0x4069dc: mov [ebp-0x4], ebx
      const edi = var_4;                      // 0x4069df: mov edi, [ebp-0x4]
      const var_8 = 0x9c;                     // 0x4069e2..0x4069e8: lea ecx, [esi+0x9c]; mov [ebp-0x8], ecx
      // 0x4069eb: jmp 0x406a15 (loop body runs first)
      do {
        const edx_1 = (ebx - edi) | 0;        // 0x406a17..0x406a1b: mov edx, ebx; sub edx, edi; add edx, esi
        ctorZeroGroup16(this, 0x30 + edx_1);   // 0x406a15..0x406a26 (ecx = 0)
        ebx = (ebx + 0x10) | 0;               // 0x406a28: add ebx, 0x10
      } while (ugt(var_8, ebx));              // 0x406a2b..0x406a30: mov edx, [ebp-0x8]; cmp edx, ebx; ja 0x406a15
      // 0x406a32: jmp 0x4069ed
      this.lastRepeatTick = readTickCount() >>> 0;    // 0x4069ed..0x4069f2: call 0x408b87 (GetTickCount); mov [esi+0x94], eax
      this.pressedPart = 0;                     // 0x4069f8: mov dword [esi+0x98], 0x0
      this.stepMode = 0;                     // 0x406a02: mov dword [esi+0x9c], 0x0
      return this;                             // 0x406a0c: mov eax, esi
    }

    // Port of sub_4268f0 — PseudoC-result/sub_4268f0.c; ghidra fcn.004268f0.c; disasm 0x4268f0
    // Set minimum (+0x14). __thiscall: ecx = this (spilled @0x4268f4), one stack slot s0; `ret 4` (0x426903).
    // Returns eax = s0 (0x4268f7).
    /** Sets the slider minimum value (+0x14). */
    setMinValue(minValue: any): any {
      this.minValue = minValue;                   // 0x4268fd: mov [ecx+0x14], eax
      return minValue;
    }

    // Port of sub_426970 — PseudoC-result/sub_426970.c; ghidra fcn.00426970.c; disasm 0x426970
    // Get minimum (+0x14). __thiscall: ecx = this (spilled @0x426974), plain `ret` (0x426980).
    /** Returns the slider minimum value (+0x14). */
    getMinValue(): any {
      return this.minValue;                  // 0x42697a: mov eax, [eax+0x14]
    }

    // Port of sub_4269f0 — PseudoC-result/sub_4269f0.c; ghidra fcn.004269f0.c; disasm 0x4269f0
    // Get maximum (+0x18). __thiscall: ecx = this (spilled @0x4269f4), plain `ret` (0x426a00).
    /** Returns the slider maximum value (+0x18). */
    getMaxValue(): any {
      return this.maxValue;                  // 0x4269fa: mov eax, [eax+0x18]
    }
}

