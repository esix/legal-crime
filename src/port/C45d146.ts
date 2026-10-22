// C45d146 "CMessSend" — no vtable, size 0x20 (UIObjectsSmall.md §8; _layouts.json "C45d146").
// Fields: +0x0 ptr surface (Pics\MessSend.bmp), +0x4 int32 hovered button, +0x8 ptr CWorld, +0xc ptr dragged item
// (CRefItem_48e390, ctor sub_45d0b0), +0x10 embedded CList (nested object, §4).
// DirectDraw COM objects are host objects called through `obj.vtable[off](obj, ...)` (§5, §12d), as in C45fd50.js.
// Read-only image data used here (_globals.json "mutable": false): button boxes 0x48e2fc..0x48e314, the 16-byte-stride
// slot table 0x48e31c/0x48e320 (indexed by the player's slot +0xe4 value), the drop-zone bounds 0x48e324..0x48e354,
// strings 0x48e35c "Pics\MessSend.bmp" and 0x48e36e "Couldn't load Pics\MessSend.bmp" (_globals.md l.2004-2005).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32, ro_u16 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { lo16s, lo16u, localRef, ult } from "../runtime/mem.js";
import { CDib, CRefItem_48e390 } from "./classes.ts";
import { ddLoadBitmap, ddSetColorKey, getSurfacePixel } from "./free_402000.js";
import { drawShadowedTextAligned, restoreAppSurfaces } from "./free_4167a0.js";
import { appendErrorLog } from "./free_433b20.js";
// </imports>

// C45d146 has no vtable; its member functions are methods of this class (create one with new C45d146()).
export class C45d146 {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Port of sub_45d146 — PseudoC-result/sub_45d146.c; ghidra fcn.0045d146.c; disasm 0x45d146
    // ctor. __thiscall: ecx = this (spilled [ebp-0x1c] @0x45d14f), one stack slot s0 = CWorld* (ret 4 @0x45d224).
    // For every player of CWorld list 2 except the local one (sub_43c184) whose slot +0x54 is nonzero, creates a
    // CRefItem_48e390 (new 0x18 + sub_45d0b0), inserts it into the CList at +0x10 (sub_41f3e0 mode 8) and positions it
    // (sub_45dcd0) from the per-slot table 0x48e31c/0x48e320 and a per-slot running counter (local int32[4]).
    // Returns this.
    /** Constructor: builds a draggable icon per other living player, placed by its message zone. */
    initMessSend(world: any): any {
      this.playerItems.initList();                      // 0x45d152..0x45d158: ecx = this+0x10; call sub_41f2b0 (CList ctor)
      this.surface = 0;                               // 0x45d15d..0x45d162: xor eax, eax; mov [ecx], eax
      this.hoveredButton = -1;                              // 0x45d164: mov dword [ecx+0x4], 0xffffffff
      this.world = world;                              // 0x45d16b..0x45d16e: mov edx, [ebp+0x8]; mov [ecx+0x8], edx
      this.draggedItem = 0;                               // 0x45d171: mov [ecx+0xc], eax
      const var_18 = this.world.getLocalPlayer();        // 0x45d174..0x45d17c: ecx = [ecx+0x8]; call sub_43c184; mov [ebp-0x18], eax
      // Local int32 array at [ebp-0x14..ebp-0x5]: var_14[k] = dword [ebp-0x14 + 4*k], k = 0..3.
      // Int32Array stores truncate to int32 like the dword stores.
      const var_14 = new Int32Array(4);
      let k: any = 0;                                          // 0x45d17f: lea ebx, [ebp-0x14]
      do {
        var_14[k] = 0;                                    // 0x45d182: mov dword [ebx], 0x0
        k = k + 1;                                        // 0x45d188: add ebx, 0x4
      } while (k < 4);                                    // 0x45d18b..0x45d190: lea eax, [ebp-0x4]; cmp ebx, eax; jb 0x45d182
      // 0x45d192..0x45d19e: push 0; push 4; push 2; ecx = [this+0x8]; call sub_43aef0 (ret 4: pops only the 2).
      // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing,
      // _abi.md §8 proven: sub_45d146 0x45d1a9).
      const edi = this.world.getCategoryList(2);        // 0x45d1a3: mov edi, eax
      let ebx: any = edi.seek(4, 0);               // 0x45d1a5..0x45d1ab: mov ecx, edi; mov edx, [edi]; call [edx]; mov ebx, eax
      if (ebx !== 0) {                                    // 0x45d1ad..0x45d1af: test ebx, ebx; je 0x45d21b
        const var_4 = this.playerItems;                  // 0x45d1b1..0x45d1b7: ecx = this+0x10; mov [ebp-0x4], ecx
        do {
          // 0x45d1ba..0x45d1bd: cmp ebx, [ebp-0x18]; je 0x45d20b
          // 0x45d1bf..0x45d1c8: ecx = ebx; call [vt+0x54]; test eax, eax; je 0x45d20b
          if (ebx !== var_18 && ebx.isAlive() !== 0) {
            // 0x45d1ca..0x45d1d4: push 0x18; call sub_46a378 (operator new); add esp, 0x4; mov esi, eax
            let esi: any = new CRefItem_48e390();
            if (esi !== 0) {                              // 0x45d1d6..0x45d1d8: test esi, esi; je 0x45d1ea
              // 0x45d1da..0x45d1e8: push dword [this+0x8]; push ebx; ecx = esi; call sub_45d0b0; mov esi, eax
              esi = esi.initRefItem48e390(ebx, this.world);
            }
            if (esi !== 0) {                              // 0x45d1ea..0x45d1ec: test esi, esi; je 0x45d20b
              // 0x45d1ee..0x45d1f9: push esi; push 0x8; ecx = [ebp-0x4]; call sub_41f3e0; cmp ax, 0x1; je 0x45d227
              if (lo16u(var_4.insertItem(8, esi)) === 1) {
                // 0x45d227..0x45d22b: ecx = ebx; call [vt+0xe4]; 0x45d231: cwde
                let eax: any = lo16s(ebx.getMessageGroup());
                // The slot +0xe4 value is always 0..3: ebx comes from world list 2, filled only by sub_43ae61(.., 2) at
                // 0x430994 in sub_430980 (CPlayer slot +0x24, also called from the derived players at 0x43847f / 0x46248b,
                // `this` = the player), and players' slot +0xe4 is sub_432d80 = word +0x1d0, written only by the
                // ctor (0x43070e, 0) and the slot +0xe8 setter sub_432da0. The vt+0xe8 calls on players pass 2/3/0/1
                // (0x45d7ce/0x45d7e5/0x45d81f/0x45d836 in sub_45d686); the other vt+0xe8 sites (0x423559, 0x42ab51..0x42abc9,
                // 0x42b794, 0x4393d7) call it on `this` inside map-object methods.
                // 0x45d232: mov eax, [ebp + 4*eax - 0x14]
                let t: any = var_14[eax];
                // 0x45d236..0x45d239: cdq; sub eax, edx; sar eax → signed t / 2 (truncating)
                // 0x45d23b..0x45d241: mov ecx, 0x6; cdq; idiv ecx → edx = signed remainder
                // 0x45d243: imul ecx, edx, 0x32
                let ecx: any = Math.imul(((t - (t >> 31)) >> 1) % 6, 0x32);
                // 0x45d246: push ecx (register save; popped @0x45d255)
                eax = lo16s(ebx.getMessageGroup());       // 0x45d247..0x45d251: ecx = ebx; call [vt+0xe4]; cwde
                // 0x45d252..0x45d256: shl eax, 0x4; pop ecx; add ecx, [eax + 0x48e320]
                const var_y = (ecx + ro_i32(0x48e320 + (eax << 4))) | 0;
                // 0x45d25c: push ecx (s1 of sub_45dcd0 @0x45d295)
                eax = lo16s(ebx.getMessageGroup());       // 0x45d25d..0x45d267: ecx = ebx; call [vt+0xe4]; cwde
                t = var_14[eax];                          // 0x45d268: mov eax, [ebp + 4*eax - 0x14] (index 0..3, see above)
                // 0x45d26c..0x45d274: cdq; xor eax, edx; and eax, 0x1; add edx, eax
                const sgn = t >> 31;
                // 0x45d276: imul ecx, edx, 0x49
                ecx = Math.imul((sgn + ((t ^ sgn) & 1)) | 0, 0x49);
                // 0x45d279: push ecx (register save; popped @0x45d288)
                eax = lo16s(ebx.getMessageGroup());       // 0x45d27a..0x45d284: ecx = ebx; call [vt+0xe4]; cwde
                // 0x45d285..0x45d28f: shl eax, 0x4; pop ecx; add ecx, [eax + 0x48e31c]; add ecx, 0x16
                ecx = (((ecx + ro_i32(0x48e31c + (eax << 4))) | 0) + 0x16) | 0;
                // 0x45d292..0x45d295: push ecx (s0); ecx = esi; call sub_45dcd0 (ret 8)
                esi.setIconPosition(ecx, var_y);
                eax = lo16s(ebx.getMessageGroup());       // 0x45d29a..0x45d2a4: ecx = ebx; call [vt+0xe4]; cwde
                // 0x45d2a5..0x45d2b0: mov eax, [ebp + 4*eax - 0x14]; inc eax; mov ecx, 0xc; cdq; idiv ecx
                const edx = ((var_14[eax] + 1) | 0) % 12;
                // 0x45d2b2: push edx (register save; popped @0x45d2be)
                eax = lo16s(ebx.getMessageGroup());       // 0x45d2b3..0x45d2bd: ecx = ebx; call [vt+0xe4]; cwde
                var_14[eax] = edx;                        // 0x45d2be..0x45d2bf: pop edx; mov [ebp + 4*eax - 0x14], edx
                // 0x45d2c3: jmp 0x45d20b
              } else if (esi !== 0) {                     // 0x45d1ff..0x45d201: test esi, esi; je 0x45d20b
                esi.destroy(1);                  // 0x45d203..0x45d209: push 0x1; ecx = esi; call [[esi]] (deleting dtor)
              }
            }
          }
          // 0x45d20b..0x45d215: push 0; push 5; ecx = edi; call [[edi]]; mov ebx, eax
          ebx = edi.seek(5, 0);
        } while (ebx !== 0);                              // 0x45d217..0x45d219: test ebx, ebx; jne 0x45d1ba
      }
      return this;                                      // 0x45d21b: mov eax, [ebp-0x1c]; ret 0x4
    }

    // Port of sub_45d2c8 — PseudoC-result/sub_45d2c8.c; ghidra fcn.0045d2c8.c; disasm 0x45d2c8
    // Cleanup. __thiscall: ecx = this (@0x45d2cf), plain `ret` (0x45d304). Deletes every list item, releases the
    // surface, then destroys the CList (sub_41f2c7).
    /** Deletes all player icon items, releases the surface and destroys the item list. */
    destroyMessSend(): any {
      const var_4 = this.playerItems;                       // 0x45d2d3..0x45d2d6: lea ecx, [edi+0x10]; mov [ebp-0x4], ecx
      let ebx: any = var_4.navigate(4);                     // 0x45d2d1..0x45d2de: push 0x4; call sub_41f3c2; mov ebx, eax
      if (ebx !== 0) {                                    // 0x45d2e0..0x45d2e2: test ebx, ebx; jne 0x45d305
        const esi = var_4;                                // 0x45d305: mov esi, [ebp-0x4]
        do {
          esi.removeCurrent();                                // 0x45d308..0x45d30a: ecx = esi; call sub_41f670
          if (ebx !== 0) {                                // 0x45d30f..0x45d311: test ebx, ebx; je 0x45d31b
            ebx.destroy(1);                      // 0x45d313..0x45d319: push 0x1; ecx = ebx; call [[ebx]] (deleting dtor)
          }
          ebx = esi.navigate(4);                       // 0x45d31b..0x45d324: push 0x4; ecx = esi; call sub_41f3c2; mov ebx, eax
        } while (ebx !== 0);                              // 0x45d326..0x45d328: test ebx, ebx; jne 0x45d308
        // 0x45d32a: jmp 0x45d2e4
      }
      const eax = this.surface;                          // 0x45d2e4: mov eax, [edi]
      if (eax !== 0) {                                    // 0x45d2e6..0x45d2e8: test eax, eax; je 0x45d2f6
        // 0x45d2ea..0x45d2ed: push eax; mov eax, [eax]; call [eax+0x8] (IUnknown::Release)
        eax.release();
        this.surface = 0;                                // 0x45d2f0: mov dword [edi], 0x0
      }
      this.playerItems.destroyList();                         // 0x45d2f6..0x45d2f9: lea ecx, [edi+0x10]; call sub_41f2c7 (CList dtor)
      return;                                             // 0x45d304: ret
      // eax not set: original returns caller's stale eax (_abi.json sub_45d2c8 returns "none")
    }

    // Port of sub_45d330 — PseudoC-result/sub_45d330.c; ghidra fcn.0045d330.c; disasm 0x45d330
    // __thiscall: ecx = this (spilled @0x45d334), one stack slot s0 (ret 4 @0x45d353), never read.
    // The `push eax` @0x45d333 only reserves the local [ebp-0x4]; eax is not a param.
    /** Prepares the window by loading its bitmap; returns 1 on success, 0 on failure. */
    openWindow(unused1: any): any {
      G.data_477994.getPrimarySurface();                          // 0x45d337..0x45d33d: ecx = [0x477994]; call sub_407800 (result unused)
      const eax = this.loadSurface();                      // 0x45d342..0x45d345: ecx = [ebp-0x4]; call sub_45d356
      // 0x45d34a..0x45d34f: cmp eax, 0x1; sbb eax, eax; inc eax → 0 if eax == 0, else 1
      return ult(eax, 1) ? 0 : 1;
    }

    // Port of sub_45d356 — PseudoC-result/sub_45d356.c; ghidra fcn.0045d356.c; disasm 0x45d356
    // __thiscall: ecx = this (@0x45d35d), plain `ret` (0x45d3a7/0x45d3d8). Loads Pics\MessSend.bmp into +0x0 and
    // sets its colour key from pixel (0xea, 0x1a4). Returns 1, or 0 if the surface could not be loaded.
    /** Loads Pics\MessSend.bmp and sets its colour key; returns 1, or 0 on failure. */
    loadSurface(): any {
      const var_8 = new CDib();                 // [ebp-0x8] stack CDib (decision X2 for stack-local structs)
      var_8.initDib();                                  // 0x45d35f..0x45d362: lea ecx, [ebp-0x8]; call sub_407d50 (CDib ctor)
      // 0x45d367..0x45d381: push 0; push 0; push 0x48e35c ("Pics\MessSend.bmp", _globals.md l.2004); ecx = [0x477994];
      //                     call sub_407820; push eax; call sub_407830; add esp, 0x10.
      // The caller pushes 4 slots (_abi.json params s0..s3; _abi.md §8 proven: sub_45d356 0x45d37c). All pushed
      // values are passed literally (§7a).
      const eax = ddLoadBitmap(G.data_477994.getDirectDraw(), 0x48e35c, 0, 0);
      this.surface = eax;                                // 0x45d384: mov [ebx], eax
      if (eax === 0) {                                    // 0x45d386..0x45d388: test eax, eax; jne 0x45d3a8
        // 0x45d38a..0x45d391: push 0; push 0x48e36e ("Couldn't load Pics\MessSend.bmp", _globals.md l.2005); call sub_437280
        appendErrorLog(0x48e36e, 0);
        var_8.destructDib();                                // 0x45d396..0x45d399: lea ecx, [ebp-0x8]; call sub_407d73 (CDib dtor)
        // 0x45d39e: add esp, 0x8
        return 0;                                         // 0x45d3a1: xor eax, eax
      }
      // 0x45d3a8..0x45d3b9: push 0x1a4; push 0xea; push dword [ebx]; call sub_407d14; add esp, 0xc
      const eax_1 = getSurfacePixel(this.surface, 0xea, 0x1a4);
      // 0x45d3bc..0x45d3bf: push eax; push dword [ebx]; call sub_407ce7
      ddSetColorKey(this.surface, eax_1);
      var_8.destructDib();                                  // 0x45d3c4..0x45d3c7: lea ecx, [ebp-0x8]; call sub_407d73 (CDib dtor)
      // 0x45d3cc: add esp, 0x8
      return 1;                                           // 0x45d3cf: mov eax, 0x1
    }

    // Port of sub_45d3e0 — PseudoC-result/sub_45d3e0.c; ghidra fcn.0045d3e0.c; disasm 0x45d3e0
    // Draw. __thiscall: ecx = this (@0x45d3e9), plain `ret` (0x45d53f). Returns the final eax (see return sites).
    // Pass A drops list items whose sub_45d0e6 is 0; pass B blits each item's icon (the dragged one, +0xc, with the
    // alternate source rect); pass C draws each item's text (sub_41a648) inside GetDC/ReleaseDC.
    /** Draws the background, hovered button, player icons and their names; drops dead players. */
    drawWindow(): any {
      let edi: any = this;                                     // 0x45d3e9: mov edi, ecx
      // 0x45d3eb..0x45d3f6: ecx = [0x477994]; call sub_41ab62; mov esi, eax (back-buffer surface)
      const esi = G.data_477994.getBackBuffer();
      // [ebp-0x30] RECT: +0x0 left [ebp-0x30], +0x4 top [ebp-0x2c], +0x8 right [ebp-0x28], +0xc bottom [ebp-0x24]
      // Stack-local Win32 RECT (§12d), passed by reference to BltFast.
      const var_30 = zeroInit({}, 'W32_RECT');
      var_30.field_0x0 = 0;                               // 0x45d3f8..0x45d3fa: xor ecx, ecx; mov [ebp-0x30], ecx
      var_30.field_0x4 = 0;                               // 0x45d3fd: mov [ebp-0x2c], ecx
      var_30.field_0x8 = 0x258;                           // 0x45d400: mov dword [ebp-0x28], 0x258
      var_30.field_0xc = 0x190;                           // 0x45d407: mov dword [ebp-0x24], 0x190
      if (esi === 0) {                                    // 0x45d40e..0x45d410: test esi, esi; je 0x45d539
        return esi;                                       // 0x45d539: eax = sub_41ab62 result (0)
      }
      if (edi.surface === 0) {                          // 0x45d416..0x45d418: cmp dword [edi], ecx(0); je 0x45d539
        return esi;                                       // 0x45d539: eax still = sub_41ab62 result
      }
      let ebx: any;
      for (;;) {
        // 0x45d41e..0x45d42d: push 0; push &rect; push dword [edi]; push 0x64; push 0x64; push esi; call [[esi]+0x1c] (BltFast)
        ebx = esi.bltFast(0x64, 0x64, edi.surface, var_30, 0);   // 0x45d430: mov ebx, eax
        if (ebx === 0) break;                             // 0x45d432..0x45d434: test ebx, ebx; je 0x45d451
        // 0x45d436..0x45d43c: cmp ebx, 0x887601c2 (DDERR_SURFACELOST); jne 0x45d540
        if ((ebx | 0) === (0x887601c2 | 0)) {
          ebx = restoreAppSurfaces();                             // 0x45d442..0x45d447: call sub_419290; mov ebx, eax
          if (ebx !== 0) break;                           // 0x45d449..0x45d44b: test ebx, ebx; je 0x45d540 (else fall to 0x45d451)
        }
        // 0x45d540..0x45d54c: cmp ebx, 0x8876021c (DDERR_WASSTILLDRAWING); je 0x45d41e; jmp 0x45d451
        if ((ebx | 0) !== (0x8876021c | 0)) break;
      }
      // 0x45d451
      const ecx = edi.hoveredButton;                          // 0x45d451: mov ecx, [edi+0x4]
      if (ecx === 0) {                                    // 0x45d454..0x45d456: test ecx, ecx; je 0x45d45f
        var_30.field_0x0 = 0;                             // 0x45d45f: mov dword [ebp-0x30], 0x0
        var_30.field_0x4 = 0x190;                         // 0x45d466: mov dword [ebp-0x2c], 0x190
        var_30.field_0x8 = 0x64;                          // 0x45d46d: mov dword [ebp-0x28], 0x64
        var_30.field_0xc = 0x1a9;                         // 0x45d474: mov dword [ebp-0x24], 0x1a9
        // 0x45d47b..0x45d490: push 0x10; push &rect; push dword [edi]; push 0x1d4; push 0xfa; push esi; call [[esi]+0x1c]
        esi.bltFast(0xfa, 0x1d4, edi.field_0x0, var_30, 0x10);
        // 0x45d493: jmp 0x45d4c9
      } else if (ecx === 1) {                             // 0x45d458..0x45d45b: cmp ecx, 0x1; je 0x45d495
        var_30.field_0x0 = 0x64;                          // 0x45d495: mov dword [ebp-0x30], 0x64
        var_30.field_0x4 = 0x190;                         // 0x45d49c: mov dword [ebp-0x2c], 0x190
        var_30.field_0x8 = 0xc8;                          // 0x45d4a3: mov dword [ebp-0x28], 0xc8
        var_30.field_0xc = 0x1a9;                         // 0x45d4aa: mov dword [ebp-0x24], 0x1a9
        // 0x45d4b1..0x45d4c6: push 0x10; push &rect; push dword [edi]; push 0x1d4; push 0x1c2; push esi; call [[esi]+0x1c]
        esi.bltFast(0x1c2, 0x1d4, edi.field_0x0, var_30, 0x10);
      }
      // 0x45d45d: jmp 0x45d4c9 (other values)
      // 0x45d4c9
      const var_c = edi.playerItems;                       // 0x45d4cb..0x45d4ce: lea ecx, [edi+0x10]; mov [ebp-0xc], ecx
      ebx = var_c.navigate(4);                         // 0x45d4c9..0x45d4d6: push 0x4; call sub_41f3c2; mov ebx, eax
      if (ebx !== 0) {                                    // 0x45d4d8..0x45d4da: test ebx, ebx; jne 0x45d551
        const var_1c = var_c;                             // 0x45d551..0x45d554: mov ecx, [ebp-0xc]; mov [ebp-0x1c], ecx
        do {
          // 0x45d557..0x45d560: ecx = ebx; call sub_45d0e6; test eax, eax; je 0x45d619
          if (ebx.getPlayerNameIfPresent() !== 0) {
            ebx = var_1c.navigate(5);                  // 0x45d566..0x45d570: push 0x5; ecx = [ebp-0x1c]; call sub_41f3c2; mov ebx, eax
            // 0x45d572: jmp 0x45d639
          } else {
            var_1c.removeCurrent();                           // 0x45d619..0x45d61c: ecx = [ebp-0x1c]; call sub_41f670
            if (ebx !== 0) {                              // 0x45d621..0x45d623: test ebx, ebx; je 0x45d62d
              ebx.destroy(1);                    // 0x45d625..0x45d62b: push 0x1; ecx = ebx; call [[ebx]] (deleting dtor)
            }
            ebx = var_1c.navigate(4);                  // 0x45d62d..0x45d637: push 0x4; ecx = [ebp-0x1c]; call sub_41f3c2; mov ebx, eax
          }
        } while (ebx !== 0);                              // 0x45d639..0x45d63b: test ebx, ebx; jne 0x45d557
        // 0x45d641: jmp 0x45d4dc
      }
      // 0x45d4dc
      var_30.field_0x0 = 0xc8;                            // 0x45d4dc: mov dword [ebp-0x30], 0xc8
      var_30.field_0x4 = 0x190;                           // 0x45d4e3: mov dword [ebp-0x2c], 0x190
      var_30.field_0x8 = 0xe6;                            // 0x45d4ea: mov dword [ebp-0x28], 0xe6
      var_30.field_0xc = 0x1ae;                           // 0x45d4f1: mov dword [ebp-0x24], 0x1ae
      const var_8 = edi.playerItems;                       // 0x45d4fa..0x45d4fd: lea ecx, [edi+0x10]; mov [ebp-0x8], ecx
      ebx = var_8.navigate(4);                         // 0x45d4f8..0x45d505: push 0x4; call sub_41f3c2; mov ebx, eax
      if (ebx !== 0) {                                    // 0x45d507..0x45d509: test ebx, ebx; jne 0x45d577
        // 0x45d577..0x45d57a: lea ecx, [edi+0xc]; mov [ebp-0x18], ecx (re-read as [[ebp-0x18]] = edi.field_0xc each pass)
        const var_14 = var_8;                             // 0x45d57d..0x45d580: mov ecx, [ebp-0x8]; mov [ebp-0x14], ecx
        do {
          // 0x45d583..0x45d58a: ecx = [ebp-0x18]; ecx = [ecx]; cmp ecx, ebx; je 0x45d646
          if (edi.draggedItem === ebx) {
            // 0x45d646..0x45d64e: mov ecx, 0xe6; mov [ebp-0x30], ecx; mov dword [ebp-0x28], 0x104
            var_30.field_0x0 = 0xe6;
            var_30.field_0x8 = 0x104;
            // 0x45d655..0x45d65b: push 0x11; push &rect; push dword [edi]
            const y_1 = ebx.getIconY();                  // 0x45d65d..0x45d664: ecx = ebx; call sub_45dcf0; push eax
            const x_1 = ebx.getIconX();                  // 0x45d665..0x45d66c: ecx = ebx; call sub_45dd10; push eax
            // 0x45d66d..0x45d670: push esi; call [[esi]+0x1c] (BltFast; _abi.md §8 proven: sub_45d3e0 0x45d670)
            esi.bltFast(x_1, y_1, edi.field_0x0, var_30, 0x11);
            var_30.field_0x0 = 0xc8;                      // 0x45d673: mov dword [ebp-0x30], 0xc8
            var_30.field_0x8 = 0xe6;                      // 0x45d67a: mov dword [ebp-0x28], 0xe6
            // 0x45d681: jmp 0x45d5ae
          } else {
            // 0x45d590..0x45d596: push 0x11; push &rect; push dword [edi]
            const y_2 = ebx.getIconY();                  // 0x45d598..0x45d59f: ecx = ebx; call sub_45dcf0; push eax
            const x_2 = ebx.getIconX();                  // 0x45d5a0..0x45d5a7: ecx = ebx; call sub_45dd10; push eax
            // 0x45d5a8..0x45d5ab: push esi; call [[esi]+0x1c] (BltFast; _abi.md §8 proven: sub_45d3e0 0x45d5ab)
            esi.bltFast(x_2, y_2, edi.surface, var_30, 0x11);
          }
          // 0x45d5ae..0x45d5b8: push 0x5; ecx = [ebp-0x14]; call sub_41f3c2; mov ebx, eax
          ebx = var_14.navigate(5);
        } while (ebx !== 0);                              // 0x45d5ba..0x45d5bc: test ebx, ebx; jne 0x45d583
        // 0x45d5be: jmp 0x45d50b
      }
      // 0x45d50b
      const var_20 = localRef(0);                         // [ebp-0x20] HDC out-param (written by GetDC before any read)
      // 0x45d50b..0x45d512: lea ecx, [ebp-0x20]; push ecx; push esi; call [[esi]+0x44] (GetDC)
      const eax = esi.getDC(var_20);
      if (eax !== 0) {                                    // 0x45d515..0x45d517: test eax, eax; jne 0x45d539
        return eax;                                       // 0x45d539: eax = GetDC result
      }
      const var_4 = edi.playerItems;                       // 0x45d51b..0x45d51e: lea ecx, [edi+0x10]; mov [ebp-0x4], ecx
      ebx = var_4.navigate(4);                         // 0x45d519..0x45d526: push 0x4; call sub_41f3c2; mov ebx, eax
      if (ebx !== 0) {                                    // 0x45d528..0x45d52a: test ebx, ebx; jne 0x45d5c3
        const var_10 = var_4;                             // 0x45d5c3..0x45d5c6: mov ecx, [ebp-0x4]; mov [ebp-0x10], ecx
        do {
          edi = ebx.getPlayerNameIfPresent();                          // 0x45d5c9..0x45d5d0: ecx = ebx; call sub_45d0e6; mov edi, eax
          if (edi !== 0) {                                // 0x45d5d2..0x45d5d4: test edi, edi; je 0x45d604
            // 0x45d5d6..0x45d5da: push 0; push 0x65; push 0x96
            const eax_y = (ebx.getIconY() + 0x1e) | 0;   // 0x45d5df..0x45d5e9: ecx = ebx; call sub_45dcf0; add eax, 0x1e; push eax
            const eax_x = (ebx.getIconX() + 0xf) | 0;    // 0x45d5ea..0x45d5f4: ecx = ebx; call sub_45dd10; add eax, 0xf; push eax
            // 0x45d5f5..0x45d5ff: push edi; push [ebp-0x20]; ecx = [0x477994] (not a param per _abi.json); call sub_41a648
            // (ret 0x1c; _abi.md §8 proven: sub_45d3e0 0x45d5ff)
            drawShadowedTextAligned(var_20.get(), edi, eax_x, eax_y, 0x96, 0x65, 0);
          }
          ebx = var_10.navigate(5);                    // 0x45d604..0x45d60e: push 0x5; ecx = [ebp-0x10]; call sub_41f3c2; mov ebx, eax
        } while (ebx !== 0);                              // 0x45d610..0x45d612: test ebx, ebx; jne 0x45d5c9
        // 0x45d614: jmp 0x45d530
      }
      // 0x45d530..0x45d536: push [ebp-0x20]; push esi; call [[esi]+0x68] (ReleaseDC)
      return esi.releaseDC(var_20.get());         // 0x45d539: eax = ReleaseDC result
    }

    // Port of sub_45d686 — PseudoC-result/sub_45d686.c; ghidra fcn.0045d686.c; disasm 0x45d686
    // Mouse down. __thiscall: ecx = this (spilled [ebp-0x1c] @0x45d68f), two stack slots s0 = x, s1 = y (each read as a
    // word: di = [ebp+0x8], si = [ebp+0xc]; ret 8). Returns 2 (button 2 box), 1 (button 1 box: every list item's player
    // gets slot +0xe8 with its zone 0..3), or 0 (an item under the cursor becomes the dragged item +0xc, or none).
    /** OK stores each player's zone (1), Cancel returns 2, else starts dragging the clicked icon (0). */
    handleMouseDown(x: any, y: any): any {
      const di = lo16u(x);                               // 0x45d692: mov di, word [ebp+0x8]
      const si = lo16u(y);                               // 0x45d696: mov si, word [ebp+0xc]
      let ecx: any = si;                                       // 0x45d69a: movzx ecx, si
      let box1: any = false;
      // 0x45d69d..0x45d6ab: cmp ecx, [0x48e300]; jle 0x45d6ed; cmp ecx, [0x48e308]; jge 0x45d6ed (signed)
      if (ecx > ro_i32(0x48e300) && ecx < ro_i32(0x48e308)) {
        ecx = di;                                         // 0x45d6ad: movzx ecx, di
        // 0x45d6b0..0x45d6be: cmp ecx, [0x48e2fc]; jle 0x45d6c0; cmp ecx, [0x48e304]; jl 0x45d70e (signed)
        if (ecx > ro_i32(0x48e2fc) && ecx < ro_i32(0x48e304)) {
          box1 = true;                                    // → 0x45d70e
        } else if (ecx > ro_i32(0x48e30c) && ecx < ro_i32(0x48e314)) {
          // 0x45d6c0..0x45d6ce: cmp ecx, [0x48e30c]; jle 0x45d6ed; cmp ecx, [0x48e314]; jge 0x45d6ed (signed)
          // 0x45d6d0..0x45d6da: push 0; push 0; ecx = [0x477994]; call sub_41d670 (ret 8)
          G.data_477994.playSound(0, 0);
          return 2;                                       // 0x45d6df: mov eax, 0x2; ret 0x8
        }
      }
      if (box1) {
        // 0x45d70e
        // 0x45d70e..0x45d718: push 0; push 0; ecx = [0x477994]; call sub_41d670 (ret 8)
        G.data_477994.playSound(0, 0);
        const var_8 = this.playerItems;                  // 0x45d71f..0x45d725: ecx = this+0x10; mov [ebp-0x8], ecx
        let ebx: any = var_8.navigate(4);                   // 0x45d71d..0x45d72d: push 0x4; call sub_41f3c2; mov ebx, eax
        if (ebx !== 0) {                                  // 0x45d72f..0x45d731: test ebx, ebx; jne 0x45d795
          const edi = var_8;                              // 0x45d795: mov edi, [ebp-0x8]
          do {
            let esi: any;
            // 0x45d798..0x45d7a5: ecx = ebx; call sub_45dd10; cmp eax, [0x48e324]; jl 0x45d810 (signed)
            if ((ebx.getIconX() | 0) < ro_i32(0x48e324)) {
              // 0x45d810..0x45d814: push 0x0; ecx = ebx; call sub_45dd30 (pops nothing; the 0 stays for slot +0xe8)
              esi = ebx.getDraggedRecipientPlayer();                      // 0x45d819: mov esi, eax
              // 0x45d81b..0x45d81f: ecx = esi; call [[esi]+0xe8] (_abi.md §8 proven: sub_45d686 0x45d81f)
              esi.setMessageGroup(0);
              // 0x45d825: jmp 0x45d7eb
            } else if ((ebx.getIconX() | 0) < ro_i32(0x48e334)) {
              // 0x45d7a7..0x45d7b2: call sub_45dd10 (ecx still = ebx: sub_45dd10 preserves ecx); cmp eax, [0x48e334]; jl 0x45d827
              // 0x45d827..0x45d82b: push 0x1; ecx = ebx; call sub_45dd30 (the 1 stays for slot +0xe8)
              esi = ebx.getDraggedRecipientPlayer();                      // 0x45d830: mov esi, eax
              // 0x45d832..0x45d836: ecx = esi; call [[esi]+0xe8] (_abi.md §8 proven: sub_45d686 0x45d836)
              esi.setMessageGroup(1);
              // 0x45d83c: jmp 0x45d7eb
            } else if ((ebx.getIconX() | 0) < ro_i32(0x48e344)) {
              // 0x45d7b4..0x45d7bf: call sub_45dd10 (ecx = ebx); cmp eax, [0x48e344]; jge 0x45d7d6
              // 0x45d7c1..0x45d7c3: push 0x2; call sub_45dd30 (ecx still = ebx, preserved by sub_45dd10; the 2 stays)
              esi = ebx.getDraggedRecipientPlayer();                      // 0x45d7c8: mov esi, eax
              // 0x45d7ca..0x45d7ce: ecx = esi; call [[esi]+0xe8] (_abi.md §8 proven: sub_45d686 0x45d7ce)
              esi.setMessageGroup(2);
              // 0x45d7d4: jmp 0x45d7eb
            } else {
              // 0x45d7d6..0x45d7da: push 0x3; ecx = ebx; call sub_45dd30 (the 3 stays for slot +0xe8)
              esi = ebx.getDraggedRecipientPlayer();                      // 0x45d7df: mov esi, eax
              // 0x45d7e1..0x45d7e5: ecx = esi; call [[esi]+0xe8] (_abi.md §8 proven: sub_45d686 0x45d7e5)
              esi.setMessageGroup(3);
            }
            // 0x45d7eb..0x45d7f4: push 0x5; ecx = edi; call sub_41f3c2; mov ebx, eax
            ebx = edi.navigate(5);
          } while (ebx !== 0);                            // 0x45d7f6..0x45d7f8: test ebx, ebx; jne 0x45d798
          // 0x45d7fa: jmp 0x45d733
        }
        return 1;                                         // 0x45d733: mov eax, 0x1; ret 0x8
      }
      // 0x45d6ed
      const var_4 = this.playerItems;                    // 0x45d6ef..0x45d6f5: ecx = this+0x10; mov [ebp-0x4], ecx
      let ebx: any = var_4.navigate(4);                     // 0x45d6ed..0x45d6fd: push 0x4; call sub_41f3c2; mov ebx, eax
      if (ebx !== 0) {                                    // 0x45d6ff..0x45d701: test ebx, ebx; jne 0x45d741
        const var_18 = di;                                // 0x45d741..0x45d744: movzx ecx, di; mov [ebp-0x18], ecx
        const var_14 = var_4;                             // 0x45d747..0x45d74a: mov ecx, [ebp-0x4]; mov [ebp-0x14], ecx
        do {
          // 0x45d74d..0x45d757: ecx = ebx; call sub_45dd10; cmp eax, [ebp-0x18]; jge 0x45d780 (signed)
          // 0x45d759..0x45d766: call sub_45dd10 (ecx = ebx); add eax, 0x1e; movzx edx, di; cmp eax, edx; jle 0x45d780
          // 0x45d768..0x45d772: call sub_45dcf0 (ecx = ebx); movzx edx, si; cmp eax, edx; jge 0x45d780
          // 0x45d774..0x45d77e: call sub_45dcf0 (ecx = ebx); add eax, 0x1e; cmp eax, edx; jg 0x45d7ff
          if ((ebx.getIconX() | 0) < var_18
              && ((ebx.getIconX() + 0x1e) | 0) > di
              && (ebx.getIconY() | 0) < si
              && ((ebx.getIconY() + 0x1e) | 0) > si) {
            this.draggedItem = ebx;                       // 0x45d7ff..0x45d802: mov eax, [ebp-0x1c]; mov [eax+0xc], ebx
            return 0;                                     // 0x45d805: xor eax, eax; ret 0x8
          }
          ebx = var_14.navigate(5);                    // 0x45d780..0x45d78a: push 0x5; ecx = [ebp-0x14]; call sub_41f3c2; mov ebx, eax
        } while (ebx !== 0);                              // 0x45d78c..0x45d78e: test ebx, ebx; jne 0x45d74d
        // 0x45d790: jmp 0x45d703
      }
      return 0;                                           // 0x45d703: xor eax, eax; ret 0x8
    }

    // Port of sub_45d840 — PseudoC-result/sub_45d840.c; ghidra fcn.0045d840.c; disasm 0x45d840
    // Mouse up. __thiscall: ecx = this (@0x45d845), two stack slots s0 = x, s1 = y (each read as a word: dx = [ebp+0x8],
    // bx = [ebp+0xc]; ret 8). If an item is being dragged (+0xc), clamps (x-0xf, y-0xf) into the drop zone that x falls
    // in, moves the item there (sub_45dcd0) and clears +0xc.
    /** Drops the dragged icon clamped into the zone under x and clears the drag. */
    handleMouseUp(x: any, y: any): any {
      let dx: any = lo16u(x);                                 // 0x45d847: mov dx, word [ebp+0x8]
      let bx: any = lo16u(y);                                 // 0x45d84b: mov bx, word [ebp+0xc]
      if (this.draggedItem === 0) {                          // 0x45d84f..0x45d853: cmp dword [esi+0xc], 0x0; je 0x45d954
        return;                                           // 0x45d954..0x45d957: ret 0x8
        // eax not set: original returns caller's stale eax (_abi.json sub_45d840 returns "none")
      }
      // 0x45d859..0x45d861: mov ecx, 0xf; sub bx, cx; sub dx, cx (16-bit)
      bx = (bx - 0xf) & 0xffff;
      dx = (dx - 0xf) & 0xffff;
      const ecx = dx;                                     // 0x45d864: movzx ecx, dx
      if (ecx < ro_i32(0x48e324)) {                       // 0x45d867..0x45d86d: cmp ecx, [0x48e324]; jl 0x45d95a (signed)
        // 0x45d95a: zone 0
        if (bx < ro_i32(0x48e320)) {                      // 0x45d95a..0x45d963: movzx ecx, bx; cmp ecx, [0x48e320]; jge 0x45d96c
          bx = ro_u16(0x48e320);                          // 0x45d965: mov bx, word [0x48e320]
        }
        if (bx > ro_i32(0x48e328)) {                      // 0x45d96c..0x45d975: movzx ecx, bx; cmp ecx, [0x48e328]; jle 0x45d97e
          bx = ro_u16(0x48e328);                          // 0x45d977: mov bx, word [0x48e328]
        }
        // 0x45d97e..0x45d98c: mov ecx, [0x48e31c]; add ecx, 0x16; movzx eax, dx; cmp ecx, eax; jle 0x45d999 (signed)
        if (((ro_i32(0x48e31c) + 0x16) | 0) > dx) {
          dx = (ro_u16(0x48e31c) + 0x16) & 0xffff;        // 0x45d98e..0x45d995: mov dx, word [0x48e31c]; add dx, 0x16
        }
        // 0x45d999..0x45d9a7: mov ecx, [0x48e324]; add ecx, -0x34; movzx eax, dx; cmp ecx, eax; jge 0x45d93d (signed)
        if (((ro_i32(0x48e324) - 0x34) | 0) < dx) {
          dx = (ro_u16(0x48e324) - 0x34) & 0xffff;        // 0x45d9a9..0x45d9b0: mov dx, word [0x48e324]; add dx, -0x34
        }
        // 0x45d9b4: jmp 0x45d93d
      } else if (ecx < ro_i32(0x48e334)) {                // 0x45d873..0x45d879: cmp ecx, [0x48e334]; jl 0x45d9b6 (signed)
        // 0x45d9b6: zone 1
        if (bx < ro_i32(0x48e320)) {                      // 0x45d9b6..0x45d9bf: movzx ecx, bx; cmp ecx, [0x48e320]; jge 0x45d9c8
          bx = ro_u16(0x48e320);                          // 0x45d9c1: mov bx, word [0x48e320]
        }
        if (bx > ro_i32(0x48e328)) {                      // 0x45d9c8..0x45d9d1: movzx ecx, bx; cmp ecx, [0x48e328]; jle 0x45d9da
          bx = ro_u16(0x48e328);                          // 0x45d9d3: mov bx, word [0x48e328]
        }
        // 0x45d9da..0x45d9e8: mov ecx, [0x48e32c]; add ecx, 0x16; movzx eax, dx; cmp ecx, eax; jle 0x45d9f5 (signed)
        if (((ro_i32(0x48e32c) + 0x16) | 0) > dx) {
          dx = (ro_u16(0x48e32c) + 0x16) & 0xffff;        // 0x45d9ea..0x45d9f1: mov dx, word [0x48e32c]; add dx, 0x16
        }
        // 0x45d9f5..0x45da03: mov ecx, [0x48e334]; add ecx, -0x34; movzx eax, dx; cmp ecx, eax; jge 0x45d93d (signed)
        if (((ro_i32(0x48e334) - 0x34) | 0) < dx) {
          dx = (ro_u16(0x48e334) - 0x34) & 0xffff;        // 0x45da09..0x45da10: mov dx, word [0x48e334]; add dx, -0x34
        }
        // 0x45da14: jmp 0x45d93d
      } else if (ecx < ro_i32(0x48e344)) {                // 0x45d87f..0x45d885: cmp ecx, [0x48e344]; jge 0x45d8e3 (signed)
        // 0x45d887: zone 2
        if (bx < ro_i32(0x48e320)) {                      // 0x45d887..0x45d890: movzx ecx, bx; cmp ecx, [0x48e320]; jge 0x45d899
          bx = ro_u16(0x48e320);                          // 0x45d892: mov bx, word [0x48e320]
        }
        if (bx > ro_i32(0x48e328)) {                      // 0x45d899..0x45d8a2: movzx ecx, bx; cmp ecx, [0x48e328]; jle 0x45d8ab
          bx = ro_u16(0x48e328);                          // 0x45d8a4: mov bx, word [0x48e328]
        }
        // 0x45d8ab..0x45d8b9: mov ecx, [0x48e33c]; add ecx, 0x16; movzx eax, dx; cmp ecx, eax; jle 0x45d8c6 (signed)
        if (((ro_i32(0x48e33c) + 0x16) | 0) > dx) {
          dx = (ro_u16(0x48e33c) + 0x16) & 0xffff;        // 0x45d8bb..0x45d8c2: mov dx, word [0x48e33c]; add dx, 0x16
        }
        // 0x45d8c6..0x45d8d4: mov ecx, [0x48e344]; add ecx, -0x34; movzx eax, dx; cmp ecx, eax; jge 0x45d93d (signed)
        if (((ro_i32(0x48e344) - 0x34) | 0) < dx) {
          dx = (ro_u16(0x48e344) - 0x34) & 0xffff;        // 0x45d8d6..0x45d8dd: mov dx, word [0x48e344]; add dx, -0x34
        }
        // 0x45d8e1: jmp 0x45d93d
      } else {
        // 0x45d8e3: zone 3
        if (bx < ro_i32(0x48e320)) {                      // 0x45d8e3..0x45d8ec: movzx ecx, bx; cmp ecx, [0x48e320]; jge 0x45d8f5
          bx = ro_u16(0x48e320);                          // 0x45d8ee: mov bx, word [0x48e320]
        }
        if (bx > ro_i32(0x48e328)) {                      // 0x45d8f5..0x45d8fe: movzx ecx, bx; cmp ecx, [0x48e328]; jle 0x45d907
          bx = ro_u16(0x48e328);                          // 0x45d900: mov bx, word [0x48e328]
        }
        // 0x45d907..0x45d915: mov ecx, [0x48e34c]; add ecx, 0x16; movzx eax, dx; cmp ecx, eax; jle 0x45d922 (signed)
        if (((ro_i32(0x48e34c) + 0x16) | 0) > dx) {
          dx = (ro_u16(0x48e34c) + 0x16) & 0xffff;        // 0x45d917..0x45d91e: mov dx, word [0x48e34c]; add dx, 0x16
        }
        // 0x45d922..0x45d930: mov ecx, [0x48e354]; add ecx, -0x34; movzx eax, dx; cmp ecx, eax; jge 0x45d93d (signed)
        if (((ro_i32(0x48e354) - 0x34) | 0) < dx) {
          dx = (ro_u16(0x48e354) - 0x34) & 0xffff;        // 0x45d932..0x45d939: mov dx, word [0x48e354]; add dx, -0x34
        }
      }
      // 0x45d93d..0x45d948: movzx ecx, bx; push ecx; movzx ecx, dx; push ecx; ecx = [esi+0xc]; call sub_45dcd0 (ret 8)
      this.draggedItem.setIconPosition(dx, bx);
      this.draggedItem = 0;                                  // 0x45d94d: mov dword [esi+0xc], 0x0
      return;                                             // 0x45d954..0x45d957: ret 0x8
      // eax not set: original returns caller's stale eax (_abi.json sub_45d840 returns "none")
    }

    // Port of sub_45da20 — PseudoC-result/sub_45da20.c; ghidra fcn.0045da20.c; disasm 0x45da20
    // Mouse move. __thiscall: ecx = this (@0x45da26), two stack slots s0 = x, s1 = y (each read as a word: dx = [ebp+0x8],
    // bx = [ebp+0xc]; ret 8). Dragging (+0xc set): clamps (x-0xf, y-0xf) into the zone of x and moves the item
    // (sub_45dcd0). Otherwise updates the hovered button +0x4 and plays sound 9 when it changes to a button.
    /** Moves the dragged icon within its zone, or updates the hovered button with a sound. */
    handleMouseMove(x: any, y: any): any {
      let dx: any = lo16u(x);                                 // 0x45da28: mov dx, word [ebp+0x8]
      let bx: any = lo16u(y);                                 // 0x45da2c: mov bx, word [ebp+0xc]
      const var_4 = this.hoveredButton;                        // 0x45da30..0x45da33: mov ecx, [esi+0x4]; mov [ebp-0x4], ecx
      this.hoveredButton = -1;                                 // 0x45da36: mov dword [esi+0x4], 0xffffffff
      if (this.draggedItem !== 0) {                          // 0x45da3d..0x45da41: cmp dword [esi+0xc], 0x0; je 0x45db43
        // 0x45da47..0x45da4f: mov ecx, 0xf; sub dx, cx; sub bx, cx (16-bit)
        dx = (dx - 0xf) & 0xffff;
        bx = (bx - 0xf) & 0xffff;
        const ecx = dx;                                   // 0x45da52: movzx ecx, dx
        if (ecx < ro_i32(0x48e324)) {                     // 0x45da55..0x45da5b: cmp ecx, [0x48e324]; jl 0x45dbae (signed)
          // 0x45dbae: zone 0
          if (bx < ro_i32(0x48e320)) {                    // 0x45dbae..0x45dbb7: movzx ecx, bx; cmp ecx, [0x48e320]; jge 0x45dbc0
            bx = ro_u16(0x48e320);                        // 0x45dbb9: mov bx, word [0x48e320]
          }
          if (bx > ro_i32(0x48e328)) {                    // 0x45dbc0..0x45dbc9: movzx ecx, bx; cmp ecx, [0x48e328]; jle 0x45dbd2
            bx = ro_u16(0x48e328);                        // 0x45dbcb: mov bx, word [0x48e328]
          }
          // 0x45dbd2..0x45dbe0: mov ecx, [0x48e31c]; add ecx, 0x16; movzx eax, dx; cmp ecx, eax; jle 0x45dbed (signed)
          if (((ro_i32(0x48e31c) + 0x16) | 0) > dx) {
            dx = (ro_u16(0x48e31c) + 0x16) & 0xffff;      // 0x45dbe2..0x45dbe9: mov dx, word [0x48e31c]; add dx, 0x16
          }
          // 0x45dbed..0x45dbfb: mov ecx, [0x48e324]; add ecx, -0x34; movzx eax, dx; cmp ecx, eax; jge 0x45db2b (signed)
          if (((ro_i32(0x48e324) - 0x34) | 0) < dx) {
            dx = (ro_u16(0x48e324) - 0x34) & 0xffff;      // 0x45dc01..0x45dc08: mov dx, word [0x48e324]; add dx, -0x34
          }
          // 0x45dc0c: jmp 0x45db2b
        } else if (ecx < ro_i32(0x48e334)) {              // 0x45da61..0x45da67: cmp ecx, [0x48e334]; jl 0x45dc11 (signed)
          // 0x45dc11: zone 1
          if (bx < ro_i32(0x48e320)) {                    // 0x45dc11..0x45dc1a: movzx ecx, bx; cmp ecx, [0x48e320]; jge 0x45dc23
            bx = ro_u16(0x48e320);                        // 0x45dc1c: mov bx, word [0x48e320]
          }
          if (bx > ro_i32(0x48e328)) {                    // 0x45dc23..0x45dc2c: movzx ecx, bx; cmp ecx, [0x48e328]; jle 0x45dc35
            bx = ro_u16(0x48e328);                        // 0x45dc2e: mov bx, word [0x48e328]
          }
          // 0x45dc35..0x45dc43: mov ecx, [0x48e32c]; add ecx, 0x16; movzx eax, dx; cmp ecx, eax; jle 0x45dc50 (signed)
          if (((ro_i32(0x48e32c) + 0x16) | 0) > dx) {
            dx = (ro_u16(0x48e32c) + 0x16) & 0xffff;      // 0x45dc45..0x45dc4c: mov dx, word [0x48e32c]; add dx, 0x16
          }
          // 0x45dc50..0x45dc5e: mov ecx, [0x48e334]; add ecx, -0x34; movzx eax, dx; cmp ecx, eax; jge 0x45db2b (signed)
          if (((ro_i32(0x48e334) - 0x34) | 0) < dx) {
            dx = (ro_u16(0x48e334) - 0x34) & 0xffff;      // 0x45dc64..0x45dc6b: mov dx, word [0x48e334]; add dx, -0x34
          }
          // 0x45dc6f: jmp 0x45db2b
        } else if (ecx < ro_i32(0x48e344)) {              // 0x45da6d..0x45da73: cmp ecx, [0x48e344]; jge 0x45dad1 (signed)
          // 0x45da75: zone 2
          if (bx < ro_i32(0x48e320)) {                    // 0x45da75..0x45da7e: movzx ecx, bx; cmp ecx, [0x48e320]; jge 0x45da87
            bx = ro_u16(0x48e320);                        // 0x45da80: mov bx, word [0x48e320]
          }
          if (bx > ro_i32(0x48e328)) {                    // 0x45da87..0x45da90: movzx ecx, bx; cmp ecx, [0x48e328]; jle 0x45da99
            bx = ro_u16(0x48e328);                        // 0x45da92: mov bx, word [0x48e328]
          }
          // 0x45da99..0x45daa7: mov ecx, [0x48e33c]; add ecx, 0x16; movzx eax, dx; cmp ecx, eax; jle 0x45dab4 (signed)
          if (((ro_i32(0x48e33c) + 0x16) | 0) > dx) {
            dx = (ro_u16(0x48e33c) + 0x16) & 0xffff;      // 0x45daa9..0x45dab0: mov dx, word [0x48e33c]; add dx, 0x16
          }
          // 0x45dab4..0x45dac2: mov ecx, [0x48e344]; add ecx, -0x34; movzx eax, dx; cmp ecx, eax; jge 0x45db2b (signed)
          if (((ro_i32(0x48e344) - 0x34) | 0) < dx) {
            dx = (ro_u16(0x48e344) - 0x34) & 0xffff;      // 0x45dac4..0x45dacb: mov dx, word [0x48e344]; add dx, -0x34
          }
          // 0x45dacf: jmp 0x45db2b
        } else {
          // 0x45dad1: zone 3
          if (bx < ro_i32(0x48e320)) {                    // 0x45dad1..0x45dada: movzx ecx, bx; cmp ecx, [0x48e320]; jge 0x45dae3
            bx = ro_u16(0x48e320);                        // 0x45dadc: mov bx, word [0x48e320]
          }
          if (bx > ro_i32(0x48e328)) {                    // 0x45dae3..0x45daec: movzx ecx, bx; cmp ecx, [0x48e328]; jle 0x45daf5
            bx = ro_u16(0x48e328);                        // 0x45daee: mov bx, word [0x48e328]
          }
          // 0x45daf5..0x45db03: mov ecx, [0x48e34c]; add ecx, 0x16; movzx eax, dx; cmp ecx, eax; jle 0x45db10 (signed)
          if (((ro_i32(0x48e34c) + 0x16) | 0) > dx) {
            dx = (ro_u16(0x48e34c) + 0x16) & 0xffff;      // 0x45db05..0x45db0c: mov dx, word [0x48e34c]; add dx, 0x16
          }
          // 0x45db10..0x45db1e: mov ecx, [0x48e354]; add ecx, -0x34; movzx eax, dx; cmp ecx, eax; jge 0x45db2b (signed)
          if (((ro_i32(0x48e354) - 0x34) | 0) < dx) {
            dx = (ro_u16(0x48e354) - 0x34) & 0xffff;      // 0x45db20..0x45db27: mov dx, word [0x48e354]; add dx, -0x34
          }
        }
        // 0x45db2b..0x45db36: movzx ecx, bx; push ecx; movzx ecx, dx; push ecx; ecx = [esi+0xc]; call sub_45dcd0 (ret 8)
        return this.draggedItem.setIconPosition(dx, bx);         // 0x45db3b..0x45db40: eax = sub_45dcd0 result; ret 0x8
      }
      // 0x45db43
      let ecx_1: any = bx;                                     // 0x45db43: movzx ecx, bx
      // 0x45db46..0x45db54: cmp ecx, [0x48e300]; jle 0x45db8a; cmp ecx, [0x48e308]; jge 0x45db8a (signed)
      if (ecx_1 > ro_i32(0x48e300) && ecx_1 < ro_i32(0x48e308)) {
        let eax_1: any = dx;                                   // 0x45db56: movzx eax, dx
        // 0x45db59..0x45db67: cmp eax, [0x48e2fc]; jle 0x45db70; cmp eax, [0x48e304]; jge 0x45db70 (signed)
        if (eax_1 > ro_i32(0x48e2fc) && eax_1 < ro_i32(0x48e304)) {
          this.hoveredButton = 0;                              // 0x45db69: mov dword [esi+0x4], 0x0
        }
        eax_1 = dx;                                       // 0x45db70: movzx eax, dx
        // 0x45db73..0x45db81: cmp eax, [0x48e30c]; jle 0x45db8a; cmp eax, [0x48e314]; jge 0x45db8a (signed)
        if (eax_1 > ro_i32(0x48e30c) && eax_1 < ro_i32(0x48e314)) {
          this.hoveredButton = 1;                              // 0x45db83: mov dword [esi+0x4], 0x1
        }
      }
      const eax = this.hoveredButton;                          // 0x45db8a: mov eax, [esi+0x4]
      // 0x45db8d..0x45db95: cmp eax, -0x1; jle 0x45dba6 (signed); cmp eax, [ebp-0x4]; je 0x45dba6
      if ((eax | 0) > -1 && eax !== var_4) {
        // 0x45db97..0x45dba1: push 0; push 0x9; ecx = [0x477994]; call sub_41d670 (ret 8)
        return G.data_477994.playSound(9, 0);
      }
      return eax;                                         // 0x45dba6..0x45dbab: eax = [esi+0x4]; ret 0x8
    }

    // Port of sub_45dc74 — PseudoC-result/sub_45dc74.c; ghidra fcn.0045dc74.c; disasm 0x45dc74
    // Restore surfaces. __thiscall: ecx = this (@0x45dc79), plain `ret` (0x45dc95).
    /** Restores the window surface and reloads its bitmap on success. */
    restoreSurface(): any {
      const ecx = this.surface;                          // 0x45dc7b: mov ecx, [ebx]
      // 0x45dc7d..0x45dc80: push ecx; mov ecx, [ecx]; call [ecx+0x6c] (IDirectDrawSurface::Restore) — no NULL check
      const esi = ecx.restore();                  // 0x45dc83: mov esi, eax
      if (esi === 0) {                                    // 0x45dc85..0x45dc87: test esi, esi; jne 0x45dc90
        this.loadSurface();                                  // 0x45dc89..0x45dc8b: mov ecx, ebx; call sub_45d356
      }
      return esi;                                         // 0x45dc90: mov eax, esi
    }
}

