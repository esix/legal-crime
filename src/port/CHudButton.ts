// CHudButton.js — embedded HUD command button (0x78 bytes; ctor sub_402010).
// Layout: docs/specs/structs/_layouts.json "CHudButton"; spec UIObjectsBig.md:228-262.
// Elements live at CGameScreen+0x20+0x78*i (i = 0..17).
//
// CHudButton ctor. PseudoC merged it into sub_402000 (decoding the zero padding 0x402000..0x40200f), so it was
// missing from _abi.json / _port_plan.json; the disassembly docs/disasm/capone_text.dis is the evidence.
// Called through __vec_ctor (sub_46b8e8) with ctorVA 0x402010 (CGameScreen sub_4094b0: 18 buttons, stride 0x78).
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { localRef, ugt } from "../runtime/mem.js";
import { GetTextExtentPoint32A, SelectObject, SetBkMode, SetTextAlign, SetTextColor, TextOutA } from "../runtime/win32.js";
import { crtOperatorDelete, strlen, strncpy, tolower, toupper } from "./crt.js";
import { destructHudButtonBase } from "./free_402000.js";
// </imports>

// CHudButton has no vtable; its member functions are methods of this class (create one with new CHudButton()).
export class CHudButton {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Port of sub_402010 — PseudoC-result/sub_402000.c (merged); ghidra fcn.00402010.c (absent); disasm 0x402010
    // thiscall (this), plain ret (0x402046), returns this.
    /** Ctor: zeroes id/command, sets 30x30 rect, sprite -1, empty text and hotkeys; returns this. */
    initHudButton(): any {
      const eax = 0;                   // 0x402015: xor eax, eax
      this.buttonId = eax;             // 0x402017: mov dword [edx], eax
      this.commandCode = eax;             // 0x402019: mov word [edx+0x4], ax
      this.x = eax;            // 0x40201d: mov dword [edx+0x68], eax
      this.y = eax;            // 0x402020: mov dword [edx+0x6c], eax
      const ecx = 0x1e;                // 0x402023: mov ecx, 0x1e
      this.width = ecx;            // 0x402028: mov dword [edx+0x70], ecx
      this.height = ecx;            // 0x40202b: mov dword [edx+0x74], ecx
      this.spriteIndex = -1;              // 0x40202e: mov dword [edx+0x8], 0xffffffff
      this.isPressed = eax;             // 0x402035: mov dword [edx+0xc], eax
      this.tooltipText[0] = eax;         // 0x402038: mov byte [edx+0x10], al
      this.hotkeyLower = eax;            // 0x40203b: mov word [edx+0x62], ax
      this.hotkeyUpper = eax;            // 0x40203f: mov word [edx+0x64], ax
      return this;                      // 0x402043: mov eax, edx; ret
    }

    // Port of sub_402050 — PseudoC-result/sub_402050.c; ghidra fcn.00402050.c; disasm 0x402050
    // ABI: ecx = this (thiscall, plain `ret`, no stack params).
    /** Clears the button: sprite -1, empty tooltip text, no hotkeys; returns 0. */
    clearCommand(): any {
      this.spriteIndex = -1;             // 0x402055: mov dword [edx+0x8], 0xffffffff
      this.tooltipText[0] = 0;          // 0x40205c: mov byte [edx+0x10], 0
      const eax = 0;                   // 0x402060: xor eax, eax
      this.hotkeyLower = eax;           // 0x402062: mov word [edx+0x62], ax
      this.hotkeyUpper = eax;           // 0x402066: mov word [edx+0x64], ax
      return eax;                      // 0x40206b: ret (eax = 0)
    }

    // Port of sub_402070 — PseudoC-result/sub_402070.c; ghidra fcn.00402070.c; disasm 0x402070
    // ABI: ecx = this, s0 = sprite drawer object (passed as ecx to sub_437780); ret 0x4.
    /** Draws the command sprite (next frame if pressed) bottom-centered in the button rect. */
    drawIcon(spriteDrawer: any): any {
      let esi: any = this.spriteIndex;        // 0x402078: mov esi, [ebx+0x8]
      const var_4 = esi;               // 0x40207b: mov [ebp-0x4], esi
      if (var_4 < 0) {                 // 0x402081: test ecx, ecx; js 0x4020aa
        return;                        // eax not set: original returns caller's stale eax
      }
      if (this.isPressed !== 0) {      // 0x402085: cmp dword [ebx+0xc], 0; je 0x40208c
        esi = (esi + 1) | 0;           // 0x40208b: inc esi
      }
      // 0x40208c: push -1
      const ecx = (this.y + this.height) | 0;            // 0x40208e..0x402091: y + h
      // 0x402095..0x40209b: mov eax,[ebx+0x70]; cdq; sub eax,edx; sar eax  (signed w/2, truncating)
      let eax: any = (this.width - (this.width >> 31)) >> 1;
      eax = (eax + this.x) | 0;                              // 0x40209d: add eax, [ebx+0x68]
      // 0x4020a0: push eax; 0x4020a1: push esi; 0x4020a2: mov ecx, [ebp+0x8]
      return spriteDrawer.drawSprite(esi, eax, ecx, -1);                     // 0x4020a5: call 0x437780 (ret 0x10)
    }

    // Port of sub_4020b2 — PseudoC-result/sub_4020b2.c; ghidra fcn.004020b2.c; disasm 0x4020b2
    // ABI: ecx = this; plain `ret`, no stack params.
    // Draws the word-wrapped tooltip text (+0x10) into the HUD with GDI.
    /** Word-wraps the tooltip text into up to two lines and draws it shadowed on the HUD via GDI. */
    drawTooltipText(): any {
      let var_14: any = 0;                  // 0x4020be: mov dword [ebp-0x14], 0
      let esi: any = 1;                     // 0x4020c5: mov esi, 1
      const hdcRef = localRef(0);      // [ebp-0x28] HDC out-param; 0x4020ca: lea eax,[ebp-0x28]; push eax
      // 0x4020ce: mov ecx, [0x477994]; 0x4020d4: call 0x41ab62 (plain ret: the pushed &hdc stays on the stack)
      const var_2c = G.data_477994.getBackBuffer();                       // 0x4020d9: mov [ebp-0x2c], eax
      // 0x4020dc: push eax; 0x4020dd: mov eax,[eax]; 0x4020df: call [eax+0x44]
      // (stack-sharing, §7a: the &hdc pushed at 0x4020cd is the second argument of this call)
      let eax: any = var_2c.getDC(hdcRef);
      if (eax !== 0) {                 // 0x4020e2: test eax, eax; jne 0x402293
        return eax;                    // 0x402293..0x402299
      }
      const var_24 = SetTextColor(hdcRef.get(), 0x2101010);           // 0x4020ea..0x4020f8
      const var_20 = SetTextAlign(hdcRef.get(), 0);                   // 0x4020fb..0x402106
      const var_1c = SetBkMode(hdcRef.get(), esi);                    // 0x402109..0x402113 (esi = 1)
      // 0x402116: push esi; mov ecx,[0x477994]; call 0x41ab73 (ret 0x4)
      eax = G.data_477994.getFont(esi);
      const var_18 = SelectObject(hdcRef.get(), eax);                 // 0x402122..0x40212c
      // [ebp-0x10],[ebp-0xc]: Win32 SIZE local for GetTextExtentPoint32A (cx at +0x0, cy at +0x4) (§12d)
      const psizl = zeroInit({}, 'W32_SIZE');
      const var_8 = this.tooltipText;                                // 0x40212f..0x402136: this+0x10 -> [ebp-0x8]
      let ebx: any = strlen(var_8);                                    // 0x402139..0x40213e: strlen(this+0x10)
      let ecx: any = 0x122;                                                // 0x402140: mov ecx, 0x122
      psizl.field_0x0 = ecx;                                          // 0x402145: mov [ebp-0x10], ecx
      let edi: any;
      // 0x40214b: cmp ecx,0xf8; jle 0x40215c; 0x402153: cmp ebx,0xf; jg 0x40229a
      if (ecx > 0xf8 && ebx > 0xf) {
        edi = var_8;                                                  // 0x40229a: mov edi, [ebp-0x8]
        do {
          if (esi === 0) {                                            // 0x40229d: test esi,esi; jne 0x4022b1
            let p: any = ebx;                                              // 0x4022a1..0x4022a3: ecx = edi + ebx
            do {
              p = (p - 1) | 0;                                        // 0x4022a5: dec ecx
              ebx = (ebx - 1) | 0;                                    // 0x4022a6: dec ebx
              if (ebx <= 0xf) break;                                  // 0x4022a7: cmp ebx,0xf; jle 0x4022b1
            } while (edi[p] !== 0x20);                                // 0x4022ac: cmp byte [ecx],0x20; jne 0x4022a5
          }
          // 0x4022b1..0x4022ba: GetTextExtentPoint32A(hdc, edi, ebx, &size)
          GetTextExtentPoint32A(hdcRef.get(), edi, ebx, psizl);
          esi = 0;                                                    // 0x4022c0: xor esi, esi
          if (psizl.field_0x0 <= 0xf8) break;                         // 0x4022c2: cmp [ebp-0x10],0xf8; jle 0x40215c
        } while (ebx > 0xf);                                          // 0x4022cf: cmp ebx,0xf; jg 0x40229d; jmp 0x40215c
      }
      // 0x40215c
      const var_4 = this.tooltipText;                                // 0x40215c..0x402163: this+0x10 -> [ebp-0x4]
      eax = strlen(var_4);                                        // 0x402166: strlen(this+0x10)
      if (ugt(eax, ebx)) {                                            // 0x40216e: cmp eax,ebx; jbe 0x4021c9
        // 0x402172..0x40217b: strlen(this + ebx + 0x11) — second line starts after the break char
        var_14 = strlen(this.tooltipText.subarray(ebx + 1));     // 0x402180: mov [ebp-0x14], eax
        ecx = 0x122;                                                  // 0x402183: mov ecx, 0x122
        psizl.field_0x0 = ecx;                                        // 0x402188: mov [ebp-0x10], ecx
        esi = 1;                                                      // 0x40218b: mov esi, 1
        // 0x402193: cmp ecx,0xf8; jle 0x4021c9; 0x40219b: cmp ebx,0xf; jle 0x4021c9
        if (ecx > 0xf8 && ebx > 0xf) {
          edi = var_4;                                                // 0x4021a0: mov edi, [ebp-0x4]
          do {
            if (esi === 0) {                                          // 0x4021a3: test esi,esi; jne 0x4021aa
              var_14 = (var_14 - 1) | 0;                              // 0x4021a7: dec dword [ebp-0x14]
            }
            // 0x4021aa..0x4021b3: GetTextExtentPoint32A(hdc, edi, ebx, &size) — original measures the
            // first line (edi = this+0x10, length ebx) here, not the second line; ported literally.
            GetTextExtentPoint32A(hdcRef.get(), edi, ebx, psizl);
            esi = 0;                                                  // 0x4021b9: xor esi, esi
            if (psizl.field_0x0 <= 0xf8) break;                       // 0x4021bb: cmp [ebp-0x10],0xf8; jle 0x4021c9
          } while (ebx > 0xf);                                        // 0x4021c4: cmp ebx,0xf; jg 0x4021a3
        }
      }
      // 0x4021c9..0x4021de: TextOutA(hdc, 0xea, 0x22d, this+0x10, ebx) — shadow, line 1
      TextOutA(hdcRef.get(), 0xea, 0x22d, this.tooltipText, ebx);
      eax = var_14;                                                   // 0x4021e4: mov eax, [ebp-0x14]
      if (eax > 0) {                                                  // 0x4021e7: test eax,eax; jle 0x402208
        // 0x4021eb..0x402202: TextOutA(hdc, 0xea, 0x23c, this+ebx+0x11, var_14) — shadow, line 2
        TextOutA(hdcRef.get(), 0xea, 0x23c, this.tooltipText.subarray(ebx + 1), eax);
      }
      SetTextColor(hdcRef.get(), 0x200ffff);                          // 0x402208..0x402210
      // 0x402216..0x40222b: TextOutA(hdc, 0xe8, 0x22b, this+0x10, ebx) — line 1
      TextOutA(hdcRef.get(), 0xe8, 0x22b, this.tooltipText, ebx);
      eax = var_14;                                                   // 0x402231: mov eax, [ebp-0x14]
      if (eax > 0) {                                                  // 0x402234: test eax,eax; jle 0x402255
        // 0x402238..0x40224f: TextOutA(hdc, 0xe8, 0x23a, this+ebx+0x11, var_14) — line 2
        TextOutA(hdcRef.get(), 0xe8, 0x23a, this.tooltipText.subarray(ebx + 1), eax);
      }
      SetTextColor(hdcRef.get(), var_24);                             // 0x402255..0x40225b
      SetTextAlign(hdcRef.get(), var_20);                             // 0x402261..0x402267
      SetBkMode(hdcRef.get(), var_1c);                                // 0x40226d..0x402273
      SelectObject(hdcRef.get(), var_18);                             // 0x402279..0x40227f
      // 0x402285..0x402290: surface->vtable[0x68](surface, hdc)
      return var_2c.releaseDC(hdcRef.get());
    }

    // Port of sub_4022e0 — PseudoC-result/sub_4022e0.c; ghidra fcn.004022e0.c; disasm 0x4022e0
    // ABI: ecx = this, s0..s4 = id, x, y, w, h; ret 0x14.
    /** Sets the button id and its screen rectangle; returns height. */
    setIdAndRect(id: any, x: any, y: any, width: any, height: any): any {
      this.buttonId = id | 0;       // 0x4022e5..0x4022e8: [edx] = [ebp+0x8]
      this.x = x | 0;      // 0x4022ea..0x4022ed: [edx+0x68] = [ebp+0xc]
      this.y = y | 0;      // 0x4022f0..0x4022f3: [edx+0x6c] = [ebp+0x10]
      this.width = width | 0;      // 0x4022f6..0x4022f9: [edx+0x70] = [ebp+0x14]
      this.height = height | 0;      // 0x4022fc..0x4022ff: [edx+0x74] = [ebp+0x18]
      return height;                     // 0x402303: ret 0x14 (eax = [ebp+0x18])
    }

    // Port of sub_402306 — PseudoC-result/sub_402306.c; ghidra fcn.00402306.c; disasm 0x402306
    // ABI: ecx = this, s0 (unread), s1 = x, s2 = y, s3 = force flag; ret 0x10.
    /** Returns 1 if (x,y) is inside the rect and the button has a command (or ignoreEmpty set). */
    containsPoint(unused1: any, x: any, y: any, ignoreEmpty: any): any {
      // arg2 ([ebp+0x8]) is never read (ret 0x10 = 4 stack slots).
      if (ignoreEmpty === 0) {                                // 0x40230b: cmp dword [ebp+0x14],0; jne 0x402317
        if (this.spriteIndex < 0) {                      // 0x402311: cmp dword [edx+0x8],0; js 0x402340
          return 0;                                    // 0x402340: xor eax,eax; ret 0x10
        }
      }
      let eax: any = this.x;                       // 0x402317: mov eax, [edx+0x68]
      if (eax > x) return 0;                        // 0x40231a: cmp eax,[ebp+0xc]; jg 0x402340
      eax = (eax + this.width) | 0;               // 0x40231f: add eax, [edx+0x70]
      if (eax <= x) return 0;                       // 0x402322: cmp eax,[ebp+0xc]; jle 0x402340
      eax = this.y;                           // 0x402327: mov eax, [edx+0x6c]
      if (eax > y) return 0;                        // 0x40232a: cmp eax,[ebp+0x10]; jg 0x402340
      eax = (eax + this.height) | 0;               // 0x40232f: add eax, [edx+0x74]
      if (eax <= y) return 0;                       // 0x402332: cmp eax,[ebp+0x10]; jle 0x402340
      return 1;                                        // 0x402337: mov eax,1; ret 0x10
    }

    // Port of sub_402374 — PseudoC-result/sub_402374.c; ghidra fcn.00402374.c; disasm 0x402374
    // ABI: ecx = this, s0 = command code (low word used), s1 = sprite index, s2 = text ptr (or 0),
    // s3 = hotkey (low word used, movzx); ret 0x10.
    /** Assigns command code, sprite, tooltip text and lower/upper-case hotkey. */
    setCommand(commandCode: any, spriteIndex: any, text: any, hotkey: any): any {
      this.spriteIndex = spriteIndex | 0;                       // 0x40237b..0x40237e: [ebx+0x8] = [ebp+0xc]
      this.commandCode = (commandCode << 16) >> 16;             // 0x402381..0x402385: mov ax,[ebp+0x8]; mov [ebx+0x4],ax
      if (text !== 0) {                                // 0x402389: cmp dword [ebp+0x10],0; je 0x4023a2
        // 0x40238f..0x402398: strncpy(this+0x10, text, 0x50)
        strncpy(this.tooltipText, text, 0x50);
      } else {
        this.tooltipText[0] = 0;                        // 0x4023a2: mov byte [ebx+0x10], 0
      }
      const var_4 = hotkey & 0xffff;                     // 0x4023a6: movzx eax, word [ebp+0x14]; 0x4023ab: [ebp-0x4]=eax
      let eax: any = tolower(var_4);                     // 0x4023ae: call 0x469150 (tolower)
      this.hotkeyLower = (eax << 16) >> 16;             // 0x4023b3: mov word [ebx+0x62], ax
      eax = toupper(var_4);                         // 0x4023b7..0x4023bb: call 0x469138 (toupper)
      this.hotkeyUpper = (eax << 16) >> 16;             // 0x4023c0: mov word [ebx+0x64], ax
      return eax;                                      // 0x4023cb: ret 0x10 (eax = toupper result)
    }

    // Port of sub_414c70 — PseudoC-result/sub_414c70.c; ghidra fcn.00414c70.c; disasm 0x414c70
    // ABI: ecx = this, s0 = delete flags (byte test & 1); ret 0x4. Element dtor used by
    // __vec_dtor sub_46b7c4 (sub_414c00 / sub_414c20).
    /** Element dtor: runs cleanup and frees the button when flag bit 0 is set; returns this. */
    destroyHudButton(deleteFlags: any): any {
      // 0x414c7a..0x414c7c: mov ecx, ebx; call 0x402047. sub_402047 never reads ecx (0x402047..0x40204b),
      // so _abi.json gives it no params; the ecx value is not passed.
      destructHudButtonBase();
      if ((deleteFlags & 0x1) !== 0) {                      // 0x414c81: test byte [ebp+0x8],1; je 0x414c90
        crtOperatorDelete(this);                             // 0x414c87..0x414c88: operator delete(ebx)
      }
      return this;                                      // 0x414c90: mov eax, ebx
    }

    // Port of sub_414d40 — PseudoC-result/sub_414d40.c; ghidra fcn.00414d40.c; disasm 0x414d40
    // ABI: ecx = this; plain `ret`.
    /** Returns 1 if a command sprite is assigned (sprite index >= 0), else 0. */
    hasCommand(): any {
      const eax = this.spriteIndex;                      // 0x414d4a: mov eax, [eax+0x8]
      const cf = eax >>> 31;                           // 0x414d4d: add eax,eax -> CF = bit 31
      return ((0 - cf) + 1) | 0;                       // 0x414d4f: sbb eax,eax; 0x414d51: inc eax  (1 if +0x8 >= 0, else 0)
    }

    // Port of sub_414d60 — PseudoC-result/sub_414d60.c; ghidra fcn.00414d60.c; disasm 0x414d60
    // ABI: ecx = this, s0 = pressed state; ret 0x4.
    /** Sets the pressed-state flag; returns it. */
    setPressed(pressed: any): any {
      this.isPressed = pressed | 0;                        // 0x414d6d: mov [ecx+0xc], eax
      return pressed;                                      // 0x414d73: ret 0x4 (eax = arg)
    }

    // Port of sub_414dc0 — PseudoC-result/sub_414dc0.c; ghidra fcn.00414dc0.c; disasm 0x414dc0
    // ABI: ecx = this; plain `ret`; returns ax only.
    /** Returns the 16-bit command code assigned to the button. */
    getCommandCode(): any {
      // 0x414dc7: mov eax,[ebp-0x4] (this); 0x414dca: mov ax, word [eax+0x4]
      // ax-only return: the upper 16 bits of eax are the upper half of `this` (stale).
      return this.commandCode;
    }

    // Port of sub_414e90 — PseudoC-result/sub_414e90.c; ghidra fcn.00414e90.c; disasm 0x414e90
    // ABI: ecx = this; plain `ret`.
    /** Returns the button's icon sprite index (+0x8). */
    getSpriteIndex(): any {
      return this.spriteIndex;                           // 0x414e9a: mov eax, [eax+0x8]
    }
}

