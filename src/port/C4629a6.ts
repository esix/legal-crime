// C4629a6 "CMoneyWin" — no vtable, no base, size 0xbc (UIObjectsSmall.md §1).
// Money-transfer window: loads Pics\MoneyWin.bmp, holds a CTextWidget2 amount slider at +0xc and a CList of
// recipient entries (CRefItem_491358) at +0xac.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { zeroInit } from "../runtime/layouts.js";
import { lo16s, lo16u, localRef, uge, ult } from "../runtime/mem.js";
import { crtOperatorNew } from "./crt.js";
import { ddLoadBitmap, ddSetColorKey, getSurfacePixel } from "./free_402000.js";
import { formatNumberWithSpaces } from "./free_407e51.js";
import { restoreAppSurfaces, drawShadowedTextAligned } from "./free_4167a0.js";
import { appendErrorLog } from "./free_433b20.js";
// </imports>

// C4629a6 has no vtable; its member functions are methods of this class. zeroInit(obj, 'C4629a6') gives an object its prototype.
export class C4629a6 {
    [key: string]: any;   // fields are not declared yet

    // Port of sub_4629a6 — PseudoC-result/sub_4629a6.c; ghidra fcn.004629a6.c; disasm 0x4629a6
    // ctor. __thiscall (ecx = this, spilled [ebp-0x10] @0x4629af), one stack slot s0 = CWorld* (ret 4 @0x462b0f/0x462b2b).
    // Returns this.
    /** Constructor: sets up the amount slider and the recipient list from other players; returns this. */
    initMoneyWin(world: any): any {
      this.amountSlider.initTextWidget2();                       // 0x4629b2..0x4629b8: ecx = this+0xc; call sub_406996 (CTextWidget2 ctor)
      this.recipientItems.initList();                      // 0x4629bd..0x4629c6: ecx = this+0xac; call sub_41f2b0 (CList init)
      const var_c = world.getLocalPlayer();                       // 0x4629cb..0x4629d3: ecx = [ebp+0x8]; call sub_43c184; mov [ebp-0xc], eax
      this.surface = 0;                               // 0x4629d6..0x4629db: xor ecx, ecx; mov [edx], ecx
      this.hoveredButton = 0;                               // 0x4629dd: mov [edx+0x4], ecx
      this.world = world;                              // 0x4629e0..0x4629e3: mov eax, [ebp+0x8]; mov [edx+0x8], eax
      const var_4 = this.amountSlider;                     // 0x4629e8..0x4629ed: ecx = this+0xc; mov [ebp-0x4], ecx
      var_4.setMaxValue(0x13);                            // 0x4629e6, 0x4629f0: push 0x13; call sub_418f40
      // 0x4629f5..0x462a0b: ecx = [0x477994]; call sub_414b40; ecx = eax; call sub_41ef70; push eax; ecx = [ebp-0x4];
      //                     call sub_418f60
      var_4.setValue(G.data_477994.getConfig().getSoundVolume());
      // 0x462a10..0x462a29: push 0; push 0x196; push 0x1f0; push 0x182; push 0x130; ecx = [ebp-0x4]; call sub_406d24
      var_4.setBarRect(0x130, 0x182, 0x1f0, 0x196, 0);
      // 0x462a2e..0x462a45: push 0x140; push 0x104; push 0x12c; push 0xf0; ecx = [ebp-0x4]; call sub_406db0
      var_4.setThumbSrcRect(0xf0, 0x12c, 0x104, 0x140);
      // 0x462a4a..0x462a63: push 0x14; push 0x140; push 0xdc; push 0x12c; push 0xc8; ecx = [ebp-0x4]; call sub_406e32
      var_4.setDecButtonSrcRects(0xc8, 0x12c, 0xdc, 0x140, 0x14);
      // 0x462a68..0x462a81: push 0x14; push 0x140; push 0x118; push 0x12c; push 0x104; ecx = [ebp-0x4]; call sub_406ed0
      var_4.setIncButtonSrcRects(0x104, 0x12c, 0x118, 0x140, 0x14);
      var_4.setValue(0);                               // 0x462a86..0x462a8b: push 0; ecx = [ebp-0x4]; call sub_418f60
      // 0x462a90..0x462a9c: push 0; push 4; push 2; ecx = [[ebp-0x10]+0x8]; call sub_43aef0 (ret 4: pops only the 2).
      // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing,
      // pushed at 0x462a90/0x462a92).
      const edi = this.world.getCategoryList(2);        // 0x462aa1: mov edi, eax
      let esi: any = edi.seek(4, 0);               // 0x462aa3..0x462aa9: mov ecx, edi; mov edx, [edi]; call [edx]; mov esi, eax
      if (esi === 0) {                                    // 0x462aab..0x462aad: test esi, esi; je 0x462b22
        return this;                                    // 0x462b22: mov eax, [ebp-0x10]
      }
      const var_8 = this.recipientItems;                    // 0x462aaf..0x462ab8: ecx = this+0xac; mov [ebp-0x8], ecx
      do {
        // 0x462abb..0x462abe: cmp esi, [ebp-0xc]; je 0x462b12
        // 0x462ac0..0x462ac9: ecx = esi; call [[esi]+0x54]; test eax, eax; je 0x462b12
        if (esi !== var_c && esi.isAlive() !== 0) {
          // 0x462acb..0x462ad5: push 0x10; call sub_46a378 (operator new); add esp, 0x4; mov ebx, eax
          let ebx: any = crtOperatorNew(0x10);
          zeroInit(ebx, 'CRefItem_491358');               // decision X2: new memory is zero-filled (ctor sub_462960)
          if (ebx !== 0) {                                // 0x462ad7..0x462ad9: test ebx, ebx; je 0x462ae5
            ebx = ebx.initRefItem491358(esi);                   // 0x462adb..0x462ae3: push esi; ecx = ebx; call sub_462960; mov ebx, eax
          }
          if (ebx !== 0) {                                // 0x462ae5..0x462ae7: test ebx, ebx; je 0x462b12
            // 0x462ae9..0x462af8: push ebx; push 0x8; ecx = [ebp-0x8]; call sub_41f3e0; cmp ax, 0x1; je 0x462b12
            if (lo16u(var_8.insertItem(8, ebx)) !== 1) {
              if (ebx !== 0) {                            // 0x462afa..0x462afc: test ebx, ebx; je 0x462b06
                ebx.destroy(1);                  // 0x462afe..0x462b04: push 1; ecx = ebx; call [[ebx]] (deleting dtor)
              }
              return this;                              // 0x462b06: mov eax, [ebp-0x10]; ret 0x4
            }
          }
        }
        // 0x462b12..0x462b1c: push 0; push 5; ecx = edi; call [[edi]]; mov esi, eax
        esi = edi.seek(5, 0);
      } while (esi !== 0);                                // 0x462b1e..0x462b20: test esi, esi; jne 0x462abb
      return this;                                      // 0x462b22: mov eax, [ebp-0x10]
    }

    // Port of sub_462b30 — PseudoC-result/sub_462b30.c; ghidra fcn.00462b30.c; disasm 0x462b30
    // Cleanup (non-virtual dtor). __thiscall (ecx = this), plain ret (0x462b5d). Returns sub_406a34's eax.
    /** Releases the surface, destroys the recipient list and the amount slider. */
    destroyMoneyWin(): any {
      const eax = this.surface;                          // 0x462b36: mov eax, [ebx]
      if (eax !== 0) {                                    // 0x462b38..0x462b3a: test eax, eax; je 0x462b48
        eax.release();                             // 0x462b3c..0x462b3f: push eax; mov eax, [eax]; call [eax+0x8] (Release)
        this.surface = 0;                                // 0x462b42: mov dword [ebx], 0x0
      }
      this.recipientItems.destroyList();                         // 0x462b48..0x462b4e: lea ecx, [ebx+0xac]; call sub_41f2c7 (CList dtor)
      return this.amountSlider.destructSlider();                   // 0x462b53..0x462b56: lea ecx, [ebx+0xc]; call sub_406a34 (CTextWidget2 dtor)
    }

    // Port of sub_462b60 — PseudoC-result/sub_462b60.c; ghidra fcn.00462b60.c; disasm 0x462b60
    // __thiscall (ecx = this, spilled [ebp-0x4] @0x462b64), one stack slot s0 that is never read (ret 4 @0x462b83).
    // Returns 1 if sub_462b86 succeeded, else 0.
    /** Prepares the window by loading its bitmap; returns 1 on success, 0 on failure. */
    openWindow(unused1: any): any {
      G.data_477994.getPrimarySurface();                          // 0x462b67..0x462b6d: ecx = [0x477994]; call sub_407800 (result unused)
      const eax = this.loadSurface();                      // 0x462b72..0x462b75: ecx = [ebp-0x4]; call sub_462b86
      // 0x462b7a..0x462b7f: cmp eax, 0x1; sbb eax, eax; inc eax → (eax unsigned< 1) ? 0 : 1
      return ult(eax, 1) ? 0 : 1;
    }

    // Port of sub_462b86 — PseudoC-result/sub_462b86.c; ghidra fcn.00462b86.c; disasm 0x462b86
    // Load surface. __thiscall (ecx = this), plain ret (0x462bd7/0x462c12). Loads Pics\MoneyWin.bmp into +0x0, sets its
    // colour key from pixel (0x16f, 0x138) and hands it to the slider (sub_406f74). Returns 1, or 0 on failure.
    /** Loads Pics\MoneyWin.bmp, sets its colour key and gives it to the slider; returns 1 or 0. */
    loadSurface(): any {
      const var_8 = zeroInit({}, 'CDib');                 // [ebp-0x8] stack CDib (decision X2 for stack-local structs)
      var_8.initDib();                                  // 0x462b8f..0x462b92: lea ecx, [ebp-0x8]; call sub_407d50 (CDib ctor)
      // 0x462b97..0x462bb1: push 0; push 0; push 0x491330 ("Pics\MoneyWin.bmp", _globals.md); ecx = [0x477994];
      //                     call sub_407820; push eax; call sub_407830; add esp, 0x10.
      // 4 slots pushed (_abi.json sub_407830 params s0..s3, §7a).
      const eax = ddLoadBitmap(G.data_477994.getDirectDraw(), 0x491330, 0, 0);
      this.surface = eax;                                // 0x462bb4: mov [ebx], eax
      if (eax === 0) {                                    // 0x462bb6..0x462bb8: test eax, eax; jne 0x462bd8
        // 0x462bba..0x462bc1: push 0; push 0x491342 ("Couldn't load surface"); call sub_437280
        appendErrorLog(0x491342, 0);
        var_8.destructDib();                                // 0x462bc6..0x462bc9: lea ecx, [ebp-0x8]; call sub_407d73 (CDib dtor)
        // 0x462bce: add esp, 0x8 (pops the sub_437280 arguments)
        return 0;                                         // 0x462bd1: xor eax, eax
      }
      // 0x462bd8..0x462be9: push 0x138; push 0x16f; push dword [ebx]; call sub_407d14; add esp, 0xc
      const eax_3 = getSurfacePixel(this.surface, 0x16f, 0x138);
      ddSetColorKey(this.surface, eax_3);                   // 0x462bec..0x462bef: push eax; push dword [ebx]; call sub_407ce7
      this.amountSlider.setSourceSurface(this.surface);           // 0x462bf4..0x462bf9: push dword [ebx]; lea ecx, [ebx+0xc]; call sub_406f74
      var_8.destructDib();                                  // 0x462bfe..0x462c01: lea ecx, [ebp-0x8]; call sub_407d73 (CDib dtor)
      // 0x462c06: add esp, 0x8 (pops the sub_407ce7 arguments)
      return 1;                                           // 0x462c09: mov eax, 0x1
    }

    // Port of sub_462c13 — PseudoC-result/sub_462c13.c; ghidra fcn.00462c13.c; disasm 0x462c13
    // Draw. __thiscall (ecx = this, held in edi @0x462c1c), plain ret (0x462fba).
    // Blits the window, the hovered button, the slider and up to 3 columns of recipient check boxes, then draws the
    // recipient names and the formatted amount through the surface DC.
    /** Draws the window, hovered button, slider, recipient check boxes, names and amount. */
    drawWindow(): any {
      const esi = G.data_477994.getBackBuffer();              // 0x462c1e..0x462c29: ecx = [0x477994]; call sub_41ab62; mov esi, eax
      // [ebp-0x60] RECT: +0x0 [ebp-0x60], +0x4 [ebp-0x5c], +0x8 [ebp-0x58], +0xc [ebp-0x54]
      const var_60 = zeroInit({}, 'W32_RECT');            // stack-local SDK struct (§12d)
      var_60.field_0x0 = 0;                               // 0x462c2b..0x462c2d: xor ecx, ecx; mov [ebp-0x60], ecx
      var_60.field_0x4 = 0;                               // 0x462c30: mov [ebp-0x5c], ecx
      var_60.field_0x8 = 0x190;                           // 0x462c33: mov dword [ebp-0x58], 0x190
      var_60.field_0xc = 0x12c;                           // 0x462c3a: mov dword [ebp-0x54], 0x12c
      if (esi === 0) {                                    // 0x462c41..0x462c43: test esi, esi; je 0x462fb4
        return esi;                                       // 0x462fb4: eax = sub_41ab62 result (0)
      }
      if (this.surface === 0) {                          // 0x462c49..0x462c4b: cmp dword [edi], ecx(0); je 0x462fb4
        return esi;                                       // 0x462fb4: eax = sub_41ab62 result (still in eax)
      }
      let ebx: any;
      for (;;) {
        // 0x462c51..0x462c66: push 0; push &rect60; push dword [edi]; push 0x96; push 0xc8; push esi;
        //                     call [[esi]+0x1c] (BltFast)
        ebx = esi.bltFast(0xc8, 0x96, this.surface, var_60, 0);   // 0x462c69: mov ebx, eax
        if (ebx === 0) break;                             // 0x462c6b..0x462c6d: test ebx, ebx; je 0x462c8a
        // 0x462c6f..0x462c75: cmp ebx, 0x887601c2 (DDERR_SURFACELOST); jne 0x462fbb
        if ((ebx | 0) === (0x887601c2 | 0)) {
          ebx = restoreAppSurfaces();                             // 0x462c7b..0x462c80: call sub_419290; mov ebx, eax
          if (ebx !== 0) break;                           // 0x462c82..0x462c84: test ebx, ebx; je 0x462fbb (else fall to 0x462c8a)
        }
        // 0x462fbb..0x462fc7: cmp ebx, 0x8876021c (DDERR_WASSTILLDRAWING); je 0x462c51; jmp 0x462c8a
        if ((ebx | 0) !== (0x8876021c | 0)) break;
      }
      // 0x462c8a: mov ecx, [edi+0x4]
      const ecx_2 = this.hoveredButton;
      if (ecx_2 === 1) {                                  // 0x462c8d..0x462c90: cmp ecx, 0x1; je 0x462c99
        var_60.field_0x0 = 0;                             // 0x462c99: mov dword [ebp-0x60], 0x0
        var_60.field_0x4 = 0x12c;                         // 0x462ca0: mov dword [ebp-0x5c], 0x12c
        var_60.field_0x8 = 0x64;                          // 0x462ca7: mov dword [ebp-0x58], 0x64
        var_60.field_0xc = 0x145;                         // 0x462cae: mov dword [ebp-0x54], 0x145
        // 0x462cb5..0x462cca: push 0x10; push &rect60; push dword [edi]; push 0x1a2; push 0xfa; push esi;
        //                     call [[esi]+0x1c] (BltFast; result unused)
        esi.bltFast(0xfa, 0x1a2, this.surface, var_60, 0x10);
      } else if (ecx_2 === 2) {                           // 0x462c92..0x462c95: cmp ecx, 0x2; je 0x462ccf
        var_60.field_0x0 = 0x64;                          // 0x462ccf: mov dword [ebp-0x60], 0x64
        var_60.field_0x4 = 0x12c;                         // 0x462cd6: mov dword [ebp-0x5c], 0x12c
        var_60.field_0x8 = 0xc8;                          // 0x462cdd: mov dword [ebp-0x58], 0xc8
        var_60.field_0xc = 0x145;                         // 0x462ce4: mov dword [ebp-0x54], 0x145
        // 0x462ceb..0x462d00: push 0x10; push &rect60; push dword [edi]; push 0x1a2; push 0x1c2; push esi;
        //                     call [[esi]+0x1c] (BltFast; result unused)
        esi.bltFast(0x1c2, 0x1a2, this.surface, var_60, 0x10);
      }
      // 0x462d03..0x462d09: lea ecx, [edi+0xc]; mov edx, [edi+0xc]; call [edx] (slider draw, slot 0)
      this.amountSlider.draw();
      var_60.field_0x0 = 0x138;                           // 0x462d0b..0x462d10: mov ecx, 0x138; mov [ebp-0x60], ecx
      var_60.field_0x4 = 0x12c;                           // 0x462d13..0x462d18: mov edx, 0x12c; mov [ebp-0x5c], edx
      var_60.field_0x8 = 0x151;                           // 0x462d1b: mov dword [ebp-0x58], 0x151
      var_60.field_0xc = 0x145;                           // 0x462d22: mov dword [ebp-0x54], 0x145
      // [ebp-0x50] RECT: +0x0 [ebp-0x50], +0x4 [ebp-0x4c], +0x8 [ebp-0x48], +0xc [ebp-0x44]
      const var_50 = zeroInit({}, 'W32_RECT');            // stack-local SDK struct (§12d); fully written before use
      var_50.field_0x0 = 0x12c;                           // 0x462d29: mov [ebp-0x50], edx
      var_50.field_0x4 = 0x12c;                           // 0x462d2c: mov [ebp-0x4c], edx
      var_50.field_0x8 = 0x138;                           // 0x462d2f: mov [ebp-0x48], ecx
      var_50.field_0xc = 0x13e;                           // 0x462d32: mov dword [ebp-0x44], 0x13e
      let var_3c: any = 0;                                     // 0x462d39: mov dword [ebp-0x3c], 0x0
      const var_8 = this.recipientItems;                       // 0x462d42..0x462d48: lea ecx, [edi+0xac]; mov [ebp-0x8], ecx
      ebx = var_8.navigate(4);                         // 0x462d40, 0x462d4b..0x462d50: push 0x4; call sub_41f3c2; mov ebx, eax
      if (ebx !== 0) {                                    // 0x462d52..0x462d54: test ebx, ebx; je 0x462dcd
        const var_38 = var_8;                             // 0x462d56..0x462d59: mov [ebp-0x38], ecx
        let var_34: any = 0xbd;                                // 0x462d5c: mov dword [ebp-0x34], 0xbd
        do {
          // 0x462d63..0x462d7a: push 0x11; push &rect60; push dword [edi]; push var_34 - 3; push 0xda; push esi;
          //                     call [[esi]+0x1c] (BltFast; result unused)
          esi.bltFast(0xda, (var_34 + -0x3) | 0, this.surface, var_60, 0x11);
          if (ebx.isRecipientChecked() !== 0) {                    // 0x462d7d..0x462d86: ecx = ebx; call sub_463550; test eax, eax; je 0x462d9e
            // 0x462d88..0x462d9b: push 0x11; push &rect50; push dword [edi]; push var_34; push 0xe0; push esi;
            //                     call [[esi]+0x1c] (BltFast; result unused)
            esi.bltFast(0xe0, var_34, this.surface, var_50, 0x11);
          }
          ebx = var_38.navigate(5);                    // 0x462d9e..0x462da8: push 0x5; ecx = [ebp-0x38]; call sub_41f3c2; mov ebx, eax
          var_34 = (var_34 + 0x1e) | 0;                   // 0x462daa..0x462daf: mov ecx, 0x1e; add [ebp-0x34], ecx
          if (uge(var_34, 0x171)) break;                  // 0x462db2..0x462db9: cmp dword [ebp-0x34], 0x171; jae 0x462dbf (unsigned)
        } while (ebx !== 0);                              // 0x462dbb..0x462dbd: test ebx, ebx; jne 0x462d63
        // 0x462dbf..0x462dca: eax = var_34 + 0xffffff43 (-0xbd); cdq; idiv ecx (0x1e); mov [ebp-0x3c], eax
        var_3c = ((var_34 + -0xbd) / 0x1e) | 0;
      }
      // 0x462dcd: mov ecx, [ebp-0x3c]
      if (var_3c < 0xc && ebx !== 0) {                    // 0x462dd0..0x462dd7: cmp ecx, 0xc; jge 0x462e49 (signed); test ebx, ebx; je 0x462e49
        const var_30 = this.recipientItems;                    // 0x462dd9..0x462ddf: lea edx, [edi+0xac]; mov [ebp-0x30], edx
        let var_2c: any = (Math.imul(var_3c, 0x1e) + 0xbd) | 0; // 0x462de2..0x462deb: imul ecx, ecx, 0x1e; add ecx, 0xbd; mov [ebp-0x2c], ecx
        do {
          // 0x462dee..0x462e08: push 0x11; push &rect60; push dword [edi]; push var_2c + 0xffffff49 (-0xb7); push 0x152;
          //                     push esi; call [[esi]+0x1c] (BltFast; result unused)
          esi.bltFast(0x152, (var_2c + -0xb7) | 0, this.surface, var_60, 0x11);
          if (ebx.isRecipientChecked() !== 0) {                    // 0x462e0b..0x462e14: ecx = ebx; call sub_463550; test eax, eax; je 0x462e2c
            // 0x462e16..0x462e29: push 0x11; push &rect50; push dword [edi]; push var_2c; push 0x158; push esi;
            //                     call [[esi]+0x1c] (BltFast; result unused)
            esi.bltFast(0x158, var_2c, this.surface, var_50, 0x11);
          }
          ebx = var_30.navigate(5);                    // 0x462e2c..0x462e36: push 0x5; ecx = [ebp-0x30]; call sub_41f3c2; mov ebx, eax
          var_2c = (var_2c + 0x1e) | 0;                   // 0x462e38: add dword [ebp-0x2c], 0x1e
          var_3c = (var_3c + 1) | 0;                      // 0x462e3c: inc dword [ebp-0x3c]
          if (var_3c >= 0xc) break;                       // 0x462e3f..0x462e43: cmp dword [ebp-0x3c], 0xc; jge 0x462e49 (signed)
        } while (ebx !== 0);                              // 0x462e45..0x462e47: test ebx, ebx; jne 0x462dee
      }
      // 0x462e49: mov ecx, [ebp-0x3c]
      if (var_3c < 0x12 && ebx !== 0) {                   // 0x462e4c..0x462e53: cmp ecx, 0x12; jge 0x462e59 (signed); test ebx, ebx; jne 0x462fcc
        const var_28 = this.recipientItems;                    // 0x462fcc..0x462fd2: lea edx, [edi+0xac]; mov [ebp-0x28], edx
        let var_24: any = (Math.imul(var_3c, 0x1e) + 0xbd) | 0; // 0x462fd5..0x462fde: imul ecx, ecx, 0x1e; add ecx, 0xbd; mov [ebp-0x24], ecx
        do {
          // 0x462fe1..0x462ffb: push 0x11; push &rect60; push dword [edi]; push var_24 + 0xfffffe95 (-0x16b); push 0x1ca;
          //                     push esi; call [[esi]+0x1c] (BltFast; result unused)
          esi.bltFast(0x1ca, (var_24 + -0x16b) | 0, this.surface, var_60, 0x11);
          if (ebx.isRecipientChecked() !== 0) {                    // 0x462ffe..0x463007: ecx = ebx; call sub_463550; test eax, eax; je 0x46301f
            // 0x463009..0x46301c: push 0x11; push &rect50; push dword [edi]; push var_24; push 0x1d0; push esi;
            //                     call [[esi]+0x1c] (BltFast; result unused)
            esi.bltFast(0x1d0, var_24, this.surface, var_50, 0x11);
          }
          ebx = var_28.navigate(5);                    // 0x46301f..0x463029: push 0x5; ecx = [ebp-0x28]; call sub_41f3c2; mov ebx, eax
          var_24 = (var_24 + 0x1e) | 0;                   // 0x46302b: add dword [ebp-0x24], 0x1e
          var_3c = (var_3c + 1) | 0;                      // 0x46302f: inc dword [ebp-0x3c]
          if (var_3c >= 0x12) break;                      // 0x463032..0x463036: cmp dword [ebp-0x3c], 0x12; jge 0x462e59 (signed)
        } while (ebx !== 0);                              // 0x46303c..0x463040: test ebx, ebx; jne 0x462fe1; jmp 0x462e59
      }
      // 0x462e59
      const var_40 = localRef(0);                         // [ebp-0x40] HDC out-param; only read after GetDC returned 0 (DD_OK), which writes it
      // 0x462e59..0x462e60: lea ecx, [ebp-0x40]; push ecx; push esi; call [[esi]+0x44] (GetDC)
      const eax_dc = esi.getDC(var_40);
      if (eax_dc !== 0) {                                 // 0x462e63..0x462e65: test eax, eax; jne 0x462fb4
        return eax_dc;                                    // 0x462fb4: eax = GetDC result
      }
      var_3c = 0;                                         // 0x462e6b: mov dword [ebp-0x3c], 0x0
      const var_4 = this.recipientItems;                       // 0x462e74..0x462e7a: lea ecx, [edi+0xac]; mov [ebp-0x4], ecx
      ebx = var_4.navigate(4);                         // 0x462e72, 0x462e7d..0x462e82: push 0x4; call sub_41f3c2; mov ebx, eax
      if (ebx !== 0) {                                    // 0x462e84..0x462e86: test ebx, ebx; je 0x462eec
        const var_20 = var_4;                             // 0x462e88..0x462e8b: mov [ebp-0x20], ecx
        let var_1c: any = 0xc1;                                // 0x462e8e: mov dword [ebp-0x1c], 0xc1
        do {
          const eax = ebx.getPlayerName();                    // 0x462e95..0x462e97: ecx = ebx; call sub_462990
          if (eax !== 0) {                                // 0x462e9c..0x462e9e: test eax, eax; je 0x462ebd
            // 0x462ea0..0x462eb8: push 2; push 3; push 0x5a; push var_1c; push 0xf8; push eax; push [ebp-0x40];
            //                     ecx = [0x477994] (not read by the callee, _abi.json); call sub_41a648
            drawShadowedTextAligned(var_40.get(), eax, 0xf8, var_1c, 0x5a, 3, 2);
          }
          ebx = var_20.navigate(5);                    // 0x462ebd..0x462ec7: push 0x5; ecx = [ebp-0x20]; call sub_41f3c2; mov ebx, eax
          var_1c = (var_1c + 0x1e) | 0;                   // 0x462ec9..0x462ece: mov ecx, 0x1e; add [ebp-0x1c], ecx
          if (uge(var_1c, 0x175)) break;                  // 0x462ed1..0x462ed8: cmp dword [ebp-0x1c], 0x175; jae 0x462ede (unsigned)
        } while (ebx !== 0);                              // 0x462eda..0x462edc: test ebx, ebx; jne 0x462e95
        // 0x462ede..0x462ee9: eax = var_1c + 0xffffff3f (-0xc1); cdq; idiv ecx (0x1e); mov [ebp-0x3c], eax
        var_3c = ((var_1c + -0xc1) / 0x1e) | 0;
      }
      // 0x462eec: mov ecx, [ebp-0x3c]
      if (var_3c < 0xc && ebx !== 0) {                    // 0x462eef..0x462ef6: cmp ecx, 0xc; jge 0x462f5f (signed); test ebx, ebx; je 0x462f5f
        const var_18 = this.recipientItems;                    // 0x462ef8..0x462efe: lea edx, [edi+0xac]; mov [ebp-0x18], edx
        let var_14: any = (Math.imul(var_3c, 0x1e) + 0xd) | 0; // 0x462f01..0x462f07: imul ecx, ecx, 0x1e; add ecx, 0xd; mov [ebp-0x14], ecx
        do {
          const eax = ebx.getPlayerName();                    // 0x462f0a..0x462f0c: ecx = ebx; call sub_462990
          if (eax !== 0) {                                // 0x462f11..0x462f13: test eax, eax; je 0x462f32
            // 0x462f15..0x462f2d: push 2; push 3; push 0x5a; push var_14; push 0x170; push eax; push [ebp-0x40];
            //                     ecx = [0x477994]; call sub_41a648
            drawShadowedTextAligned(var_40.get(), eax, 0x170, var_14, 0x5a, 3, 2);
          }
          ebx = var_18.navigate(5);                    // 0x462f32..0x462f3c: push 0x5; ecx = [ebp-0x18]; call sub_41f3c2; mov ebx, eax
          var_14 = (var_14 + 0x1e) | 0;                   // 0x462f3e..0x462f43: mov ecx, 0x1e; add [ebp-0x14], ecx
          if (var_14 >= 0x175) break;                     // 0x462f46..0x462f4d: cmp dword [ebp-0x14], 0x175; jge 0x462f53 (signed)
        } while (ebx !== 0);                              // 0x462f4f..0x462f51: test ebx, ebx; jne 0x462f0a
        // 0x462f53..0x462f5c: eax = var_14 - 0xd; cdq; idiv ecx (0x1e); mov [ebp-0x3c], eax
        var_3c = ((var_14 + -0xd) / 0x1e) | 0;
      }
      // 0x462f5f: mov ecx, [ebp-0x3c]
      if (var_3c < 0x12 && ebx !== 0) {                   // 0x462f62..0x462f69: cmp ecx, 0x12; jge 0x462f6f (signed); test ebx, ebx; jne 0x463045
        const var_10 = this.recipientItems;                    // 0x463045..0x46304b: lea edx, [edi+0xac]; mov [ebp-0x10], edx
        // 0x46304e..0x463057: imul ecx, ecx, 0x1e; add ecx, 0xffffff59 (-0xa7); mov [ebp-0xc], ecx
        let var_c: any = (Math.imul(var_3c, 0x1e) + -0xa7) | 0;
        do {
          const eax = ebx.getPlayerName();                    // 0x46305a..0x46305c: ecx = ebx; call sub_462990
          if (eax !== 0) {                                // 0x463061..0x463063: test eax, eax; je 0x463082
            // 0x463065..0x46307d: push 2; push 3; push 0x5a; push var_c; push 0x1e8; push eax; push [ebp-0x40];
            //                     ecx = [0x477994]; call sub_41a648
            drawShadowedTextAligned(var_40.get(), eax, 0x1e8, var_c, 0x5a, 3, 2);
          }
          ebx = var_10.navigate(5);                    // 0x463082..0x46308c: push 0x5; ecx = [ebp-0x10]; call sub_41f3c2; mov ebx, eax
          var_c = (var_c + 0x1e) | 0;                     // 0x46308e: add dword [ebp-0xc], 0x1e
          if (var_c >= 0x175) break;                      // 0x463092..0x463099: cmp dword [ebp-0xc], 0x175; jge 0x462f6f (signed)
        } while (ebx !== 0);                              // 0x46309f..0x4630a3: test ebx, ebx; jne 0x46305a; jmp 0x462f6f
      }
      // 0x462f6f..0x462f7a: push 2; push 3; push 0x50; push 0x182; push 0x1f5 (arguments of the sub_41a648 call below)
      // 0x462f7f..0x462f82: lea ecx, [edi+0xc]; call sub_419060 (slider value)
      // 0x462f87..0x462f99: imul ecx, eax, 0xc350; add ecx, 0xc350; push ecx; call sub_408ad0; add esp, 0x4
      const eax_amt = formatNumberWithSpaces((Math.imul(this.amountSlider.getValue(), 0xc350) + 0xc350) | 0);
      // 0x462f9c..0x462fa6: push eax; push [ebp-0x40]; ecx = [0x477994]; call sub_41a648
      drawShadowedTextAligned(var_40.get(), eax_amt, 0x1f5, 0x182, 0x50, 3, 2);
      // 0x462fab..0x462fb1: push [ebp-0x40]; push esi; call [[esi]+0x68] (ReleaseDC)
      return esi.releaseDC(var_40.get());         // 0x462fb4: eax = ReleaseDC result
    }

    // Port of sub_4630a8 — PseudoC-result/sub_4630a8.c; ghidra fcn.004630a8.c; disasm 0x4630a8
    // Click. __thiscall (ecx = this, spilled [ebp-0x40] @0x4630b1), two stack slots s0 = x, s1 = y (each read as a word;
    // unsigned 16-bit compares; ret 8). Returns 1 (OK button: sends a transfer command per checked recipient),
    // 2 (Cancel button), else 0 (toggles a recipient check box when one was hit).
    /** OK sends transfers to checked recipients (1), Cancel returns 2, else toggles a check box (0). */
    handleMouseDown(x_: any, y: any): any {
      let bx: any = lo16u(y);                                 // 0x4630b4: mov bx, word [ebp+0xc]
      const eax_y = bx;                                   // 0x4630b8: movzx eax, bx
      // 0x4630bb..0x4630ca: push eax; push movzx word [ebp+0x8]; ecx = this+0xc; mov [ebp-0x14], eax; call sub_406f90
      const var_14 = eax_y;
      if (this.amountSlider.handleMouseDown(lo16u(x_), eax_y) !== 0) { // 0x4630cf..0x4630d1: test eax, eax; jne 0x4631af
        return 0;                                         // 0x4631af: xor eax, eax
      }
      const x = lo16u(x_);                                // word [ebp+0x8], compared unsigned (jbe/jae)
      // 0x4630d7..0x4630f3: x > 0xfa && x < 0x15e && bx > 0x1a2 && bx < 0x1bb → 0x4631ba
      if (x > 0xfa && x < 0x15e && bx > 0x1a2 && bx < 0x1bb) {
        // 0x4631ba..0x4631c8: push 0x4; ecx = this+0xac; mov [ebp-0x4], ecx; call sub_41f3c2
        const var_4 = this.recipientItems;
        let ebx: any = var_4.navigate(4);                   // 0x4631cd: mov ebx, eax
        if (ebx !== 0) {                                  // 0x4631cf..0x4631d1: test ebx, ebx; jne 0x463259
          // 0x463259..0x46325c: edi = this+0x8 (address of the world pointer field, dereferenced at 0x4632b0)
          const var_18 = var_4;                           // 0x46325f..0x463262: mov [ebp-0x18], ecx
          do {
            if (ebx.isRecipientChecked() !== 0) {                  // 0x463265..0x46326e: ecx = ebx; call sub_463550; test eax, eax; je 0x4632b7
              // 0x463270..0x46327a: push 0x28; call sub_46a378 (operator new); add esp, 0x4; mov esi, eax
              let esi: any = crtOperatorNew(0x28);
              zeroInit(esi, 'CCommand_Id41');             // decision X2: new memory is zero-filled (ctor sub_429470)
              if (esi !== 0) {                            // 0x46327c..0x46327e: test esi, esi; je 0x4632af
                // 0x463280..0x463291: ecx = this+0xc; call sub_419060; imul ecx, eax, 0xc350; add ecx, 0xc350
                const ecx_26 = (Math.imul(this.amountSlider.getValue(), 0xc350) + 0xc350) | 0;
                // 0x463297..0x46329a: push ecx; ecx = ebx; call sub_463570
                const eax_15 = ebx.getRecipientPlayer();
                // 0x46329f..0x4632ad: push eax; push dword [this+0x8]; ecx = esi; call sub_429470; mov esi, eax
                esi = esi.initCommandId41(this.world, eax_15, ecx_26);
              }
              this.world.issueCommand(esi);          // 0x4632af..0x4632b2: push esi; ecx = [edi] (this->+0x8); call sub_43b297
            }
            ebx = var_18.navigate(5);                  // 0x4632b7..0x4632c1: push 0x5; ecx = [ebp-0x18]; call sub_41f3c2; mov ebx, eax
          } while (ebx !== 0);                            // 0x4632c3..0x4632c7: test ebx, ebx; jne 0x463265; jmp 0x4631d7
        }
        G.data_477994.playSound(0, 0);                  // 0x4631d7..0x4631e1: push 0; push 0; ecx = [0x477994]; call sub_41d670
        return 1;                                         // 0x4631e6: mov eax, 0x1
      }
      // 0x4630f9..0x463115: x > 0x1c2 && x < 0x226 && bx > 0x1a2 && bx < 0x1bb → 0x4631f4
      if (x > 0x1c2 && x < 0x226 && bx > 0x1a2 && bx < 0x1bb) {
        G.data_477994.playSound(0, 0);                  // 0x4631f4..0x4631fe: push 0; push 0; ecx = [0x477994]; call sub_41d670
        return 2;                                         // 0x463203: mov eax, 0x2
      }
      let ebx: any;                                            // the item pointer (ebx); 0x4633ec..0x46340c common tail uses it
      let found: any = false;                                  // control-flow flag: a column hit reached the 0x4633ec / 0x463193 tail
      // 0x46311b..0x46312d: if (x <= 0xdc || x >= 0xf6) goto 0x4632d9
      if (x > 0xdc && x < 0xf6) {
        let esi: any = 0;                                      // 0x463133: xor esi, esi
        const var_38 = var_14;                            // 0x463135..0x463138: mov [ebp-0x38], ecx (movzx y)
        const var_34 = this.recipientItems;                 // 0x46313b..0x463144: ecx = this+0xac; mov [ebp-0x34], ecx
        let edi: any = 0xd5;                                   // 0x463147: mov edi, 0xd5
        do {
          // 0x46314c..0x463152: lea ecx, [edi-0x18]; cmp ecx, [ebp-0x38]; jge 0x4632cc (signed)
          // 0x463158..0x46315d: movzx ecx, bx; cmp ecx, edi; jge 0x4632cc (signed)
          // 0x463163..0x46316e: ecx = [ebp-0x34]; call sub_414d80; cwde; cmp eax, esi; jle 0x4632cc (signed)
          if ((edi - 0x18) < var_38 && bx < edi && lo16s(var_34.getCount()) > esi) {
            edi = 0;                                      // 0x463174: xor edi, edi
            // 0x463176..0x463184: push 0x4; ecx = this+0xac; mov [ebp-0x10], ecx; call sub_41f3c2
            const var_10 = this.recipientItems;
            ebx = var_10.navigate(4);                  // 0x463189: mov ebx, eax
            if (ebx !== 0 && esi !== 0) {                 // 0x46318b..0x463191: test ebx, ebx; je 0x463193; test esi, esi; jne 0x463211
              const var_3c = var_10;                      // 0x463211..0x463214: mov [ebp-0x3c], ecx
              do {
                edi = (edi + 1) | 0;                      // 0x463217: inc edi
                ebx = var_3c.navigate(5);              // 0x463218..0x463222: push 0x5; ecx = [ebp-0x3c]; call sub_41f3c2; mov ebx, eax
                if (ebx === 0) break;                     // 0x463224..0x463226: test ebx, ebx; je 0x463193
              } while (edi < esi);                        // 0x46322c..0x463230: cmp edi, esi; jl 0x463217 (signed); jmp 0x463193
            }
            // 0x463193..0x4631aa
            if (ebx === 0) {                              // 0x463193..0x463195: test ebx, ebx; je 0x4631af
              return 0;                                   // 0x4631af: xor eax, eax
            }
            if (ebx.isRecipientChecked() !== 0) {                  // 0x463197..0x4631a0: ecx = ebx; call sub_463550; test eax, eax; jne 0x463403
              ebx.setRecipientChecked(0);                         // 0x463403..0x463407: push 0x0; ecx = ebx; call sub_463590
              return 0;                                   // 0x46340c: jmp 0x4631af → xor eax, eax
            }
            ebx.setRecipientChecked(1);                           // 0x4631a6..0x4631aa: push 0x1; ecx = ebx; call sub_463590
            return 0;                                     // 0x4631af: xor eax, eax
          }
          edi = (edi + 0x1e) | 0;                         // 0x4632cc: add edi, 0x1e
          esi = (esi + 1) | 0;                            // 0x4632cf: inc esi
        } while (ult(esi, 6));                            // 0x4632d0..0x4632d3: cmp esi, 0x6; jb 0x46314c (unsigned)
      }
      // 0x4632d9..0x4632eb: ax = word [ebp+0x8]; if (ax <= 0x154 || ax >= 0x164) goto 0x46336b (unsigned)
      if (x > 0x154 && x < 0x164) {
        const edi_y = bx;                                 // 0x4632ed: movzx edi, bx
        const var_2c = this.recipientItems;                 // 0x4632f0..0x4632f9: ecx = this+0xac; mov [ebp-0x2c], ecx
        let var_28: any = 6;                                   // 0x4632fc: mov dword [ebp-0x28], 0x6
        let esi: any = 0xd5;                                   // 0x463303: mov esi, 0xd5
        do {
          // 0x463308..0x46330d: lea ecx, [esi-0x18]; cmp ecx, edi; jge 0x46335f (signed)
          // 0x46330f..0x463314: movzx ecx, bx; cmp ecx, esi; jge 0x46335f (signed)
          // 0x463316..0x463322: ecx = [ebp-0x2c]; call sub_414d80; cwde; cmp eax, [ebp-0x28]; jle 0x46335f (signed)
          if ((esi - 0x18) < edi_y && bx < esi && lo16s(var_2c.getCount()) > var_28) {
            esi = (var_28 + -0x6) | 0;                    // 0x463324..0x463327: mov esi, [ebp-0x28]; add esi, -0x6
            let edi: any = 0;                                  // 0x46332a: xor edi, edi
            // 0x46332c..0x46333a: push 0x4; ecx = this+0xac; mov [ebp-0xc], ecx; call sub_41f3c2
            const var_c = this.recipientItems;
            ebx = var_c.navigate(4);                   // 0x46333f: mov ebx, eax
            const var_30 = var_c;                         // 0x463341..0x463344: mov ecx, [ebp-0xc]; mov [ebp-0x30], ecx
            // 0x463347..0x46335a: while (ebx && esi + 6 > edi) { ebx = sub_41f3c2(var_30, 5); edi++ } (0x463235..0x463242)
            while (ebx !== 0 && ((esi + 0x6) | 0) > edi) { // 0x463347..0x463354: test ebx, ebx; je 0x4633ec; lea ecx, [esi+0x6]; cmp ecx, edi; jg 0x463235
              ebx = var_30.navigate(5);                // 0x463235..0x46323f: push 0x5; ecx = [ebp-0x30]; call sub_41f3c2; mov ebx, eax
              edi = (edi + 1) | 0;                        // 0x463241: inc edi; 0x463242: jmp 0x463347
            }
            found = true;                                 // 0x46335a: jmp 0x4633ec
            break;
          }
          var_28 = (var_28 + 1) | 0;                      // 0x46335f: inc dword [ebp-0x28]
          esi = (esi + 0x1e) | 0;                         // 0x463362: add esi, 0x1e
        } while (ult(var_28, 0xc));                       // 0x463365..0x463369: cmp dword [ebp-0x28], 0xc; jb 0x463308 (unsigned)
      }
      if (!found) {
        // 0x46336b..0x46337d: ax = word [ebp+0x8]; if (ax <= 0x1cc || ax >= 0x1dc) return 0 (unsigned)
        if (x <= 0x1cc) {
          return 0;                                       // 0x463373: jbe 0x4631af
        }
        if (x >= 0x1dc) {
          return 0;                                       // 0x46337d: jae 0x4631af
        }
        const edi_y = bx;                                 // 0x463383: movzx edi, bx
        const var_20 = this.recipientItems;                 // 0x463386..0x46338f: ecx = this+0xac; mov [ebp-0x20], ecx
        let var_1c: any = 0xc;                                 // 0x463392: mov dword [ebp-0x1c], 0xc
        let esi: any = 0xd5;                                   // 0x463399: mov esi, 0xd5
        for (;;) {
          // 0x46339e..0x4633a3: lea ecx, [esi-0x18]; cmp ecx, edi; jge 0x463411 (signed)
          // 0x4633a5..0x4633aa: movzx ecx, bx; cmp ecx, esi; jge 0x463411 (signed)
          // 0x4633ac..0x4633b8: ecx = [ebp-0x20]; call sub_414d80; cwde; cmp eax, [ebp-0x1c]; jle 0x463411 (signed)
          if ((esi - 0x18) < edi_y && bx < esi && lo16s(var_20.getCount()) > var_1c) {
            esi = (var_1c + -0xc) | 0;                    // 0x4633ba..0x4633bd: mov esi, [ebp-0x1c]; add esi, -0xc
            let edi: any = 0;                                  // 0x4633c0: xor edi, edi
            // 0x4633c2..0x4633d0: push 0x4; ecx = this+0xac; mov [ebp-0x8], ecx; call sub_41f3c2
            const var_8 = this.recipientItems;
            ebx = var_8.navigate(4);                   // 0x4633d5: mov ebx, eax
            const var_24 = var_8;                         // 0x4633d7..0x4633da: mov ecx, [ebp-0x8]; mov [ebp-0x24], ecx
            // 0x4633dd..0x4633e6: while (ebx && esi + 0xc > edi) { ebx = sub_41f3c2(var_24, 5); edi++ } (0x463247..0x463254)
            while (ebx !== 0 && ((esi + 0xc) | 0) > edi) { // 0x4633dd..0x4633e6: test ebx, ebx; je 0x4633ec; lea ecx, [esi+0xc]; cmp ecx, edi; jg 0x463247
              ebx = var_24.navigate(5);                // 0x463247..0x463251: push 0x5; ecx = [ebp-0x24]; call sub_41f3c2; mov ebx, eax
              edi = (edi + 1) | 0;                        // 0x463253: inc edi; 0x463254: jmp 0x4633dd
            }
            break;                                        // fall through to 0x4633ec
          }
          var_1c = (var_1c + 1) | 0;                      // 0x463411: inc dword [ebp-0x1c]
          esi = (esi + 0x1e) | 0;                         // 0x463414: add esi, 0x1e
          if (uge(var_1c, 0x12)) {                        // 0x463417..0x46341b: cmp dword [ebp-0x1c], 0x12; jae 0x4631af (unsigned)
            return 0;                                     // 0x4631af: xor eax, eax
          }
          // 0x463421: jmp 0x46339e
        }
      }
      // 0x4633ec
      if (ebx === 0) {                                    // 0x4633ec..0x4633ee: test ebx, ebx; je 0x4631af
        return 0;                                         // 0x4631af: xor eax, eax
      }
      if (ebx.isRecipientChecked() === 0) {                        // 0x4633f4..0x4633fd: ecx = ebx; call sub_463550; test eax, eax; je 0x4631a6
        ebx.setRecipientChecked(1);                               // 0x4631a6..0x4631aa: push 0x1; ecx = ebx; call sub_463590
        return 0;                                         // 0x4631af: xor eax, eax
      }
      ebx.setRecipientChecked(0);                                 // 0x463403..0x463407: push 0x0; ecx = ebx; call sub_463590
      return 0;                                           // 0x46340c: jmp 0x4631af → xor eax, eax
    }

    // Port of sub_463426 — PseudoC-result/sub_463426.c; ghidra fcn.00463426.c; disasm 0x463426
    // __thiscall (ecx = this, spilled [ebp-0x4] @0x46342a), two stack slots s0 = x, s1 = y (each read as movzx word;
    // ret 8 @0x463447). Forwards to the slider (sub_406c00 with flag 1); returns its eax.
    /** Forwards the release to the amount slider (drag with release flag); returns its result. */
    handleMouseUp(x: any, y: any): any {
      // 0x46342d..0x46343f: push 0x1; push movzx word [ebp+0xc]; push movzx word [ebp+0x8]; ecx = this+0xc; call sub_406c00
      return this.amountSlider.dragThumb(lo16u(x), lo16u(y), 1);
    }

    // Port of sub_463450 — PseudoC-result/sub_463450.c; ghidra fcn.00463450.c; disasm 0x463450
    // Mouse move. __thiscall (ecx = this, held in ebx @0x463459), two stack slots s0 = x, s1 = y (each read as a word;
    // unsigned 16-bit compares; ret 8 @0x4634f0). Updates the hovered button (+0x4: 0 none, 1, 2) and plays sound 9 when
    // a button becomes hovered. Returns eax: the new +0x4 value, or sub_41d670's eax when it was called.
    /** Drags the slider and updates the hovered button, playing a sound on a new hover. */
    handleMouseMove(x: any, y: any): any {
      const si = lo16u(x);                               // 0x46345b: mov si, word [ebp+0x8]
      const di = lo16u(y);                               // 0x46345f: mov di, word [ebp+0xc]
      // 0x463463..0x463468: lea ecx, [ebx+0x4]; mov edx, [ecx]; mov [ebp-0x8], edx
      const var_8 = this.hoveredButton;
      // 0x46346b..0x46347b: push 0x0; push movzx di; push movzx si; mov [ebp-0x4], ecx (&this->+0x4); lea ecx, [ebx+0xc];
      //                     call sub_406c00 (result unused)
      this.amountSlider.dragThumb(si, di, 0);
      this.hoveredButton = 0;                                  // 0x463480..0x463483: ecx = [ebp-0x4]; mov dword [ecx], 0x0
      // 0x463489..0x4634a3: si > 0xfa && si < 0x15e && di > 0x1a2 && di < 0x1bb (unsigned jbe/jae)
      if (si > 0xfa && si < 0x15e && di > 0x1a2 && di < 0x1bb) {
        this.hoveredButton = 1;                                // 0x4634a5: mov dword [ecx], 0x1
      }
      // 0x4634ab..0x4634c5: si > 0x1c2 && si < 0x226 && di > 0x1a2 && di < 0x1bb (unsigned jbe/jae)
      if (si > 0x1c2 && si < 0x226 && di > 0x1a2 && di < 0x1bb) {
        this.hoveredButton = 2;                                // 0x4634c7: mov dword [ebx+0x4], 0x2
      }
      let eax: any = this.hoveredButton;                            // 0x4634ce: mov eax, [ebx+0x4]
      // 0x4634d1..0x4634da: xor ecx, ecx; cmp eax, ecx; jle 0x4634ea (signed); cmp eax, [ebp-0x8]; je 0x4634ea
      if (eax > 0 && eax !== var_8) {
        eax = G.data_477994.playSound(9, 0);            // 0x4634dc..0x4634e5: push ecx(0); push 0x9; ecx = [0x477994]; call sub_41d670
      }
      return eax;                                         // 0x4634ea..0x4634f0
    }

    // Port of sub_4634f3 — PseudoC-result/sub_4634f3.c; ghidra fcn.004634f3.c; disasm 0x4634f3
    // Restore surfaces. __thiscall (ecx = this, held in ebx @0x4634f8), plain ret (0x463514). Calls Restore on the
    // surface; if it succeeds (0) reloads the bitmap (sub_462b86). Returns the Restore result.
    /** Restores the window surface and reloads its bitmap on success. */
    restoreSurface(): any {
      const ecx = this.surface;                          // 0x4634fa: mov ecx, [ebx]
      const esi = ecx.restore();                  // 0x4634fc..0x463502: push ecx; mov ecx, [ecx]; call [ecx+0x6c] (Restore); mov esi, eax
      if (esi === 0) {                                    // 0x463504..0x463506: test esi, esi; jne 0x46350f
        this.loadSurface();                                  // 0x463508..0x46350a: ecx = ebx; call sub_462b86
      }
      return esi;                                         // 0x46350f: mov eax, esi
    }
}

