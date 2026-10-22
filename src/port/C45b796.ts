// C45b796 "CAllyWin" — no vtable, size 0x20 (UIObjectsSmall.md §7; _layouts.json "C45b796").
// Fields: +0x0 ptr surface (Pics\AllyWin.bmp), +0x4 int32 hovered button (-1/0/1), +0x8 CWorld*,
// +0xc ptr dragged list item (CRefItem_48e228), +0x10 embedded CList of CRefItem_48e228 items (new(0x18) + sub_45b700).
// DirectDraw COM objects are host objects called through `obj.vtable[off](obj, ...)`.
// IDirectDrawSurface slots used: +0x8 Release, +0x1c BltFast, +0x44 GetDC, +0x68 ReleaseDC, +0x6c Restore.
// Read-only image data used here (_globals.json "mutable": false): four {x, y} start-position tables of 13 entries
// at 0x48e010 / 0x48e078 / 0x48e0e0 / 0x48e148 (stride 8; _globals.md l.1433-1440), the drop-zone bounds
// 0x48e1e8..0x48e224 (_globals.md Groups 3..14), strings 0x48e1b0 / 0x48e1c1 (_globals.md l.1993-1994).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32, ro_u16 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { lo16u, localRef, ult } from "../runtime/mem.js";
import { CCommand_Id37, CDib, CRefItem_48e228 } from "./classes.ts";
import { ddLoadBitmap, ddSetColorKey, getSurfacePixel } from "./free_402000.js";
import { drawShadowedTextAligned, restoreAppSurfaces } from "./free_4167a0.js";
import { appendErrorLog } from "./free_433b20.js";
// </imports>

// C45b796 has no vtable; its member functions are methods of this class (create one with new C45b796()).
export class C45b796 {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_45b796 at 0x45b796
    // ctor. __thiscall: ecx = this (spilled [ebp-0x1c] @0x45b79f), one stack slot s0 = CWorld* (ret 4 @0x45b874).
    // Builds one list item per CWorld list-2 entry that is not the local player (sub_43c184) and whose slot +0x54 is
    // nonzero; each item gets a start position from one of four 13-entry tables chosen by the two mutual slot +0xe0
    // tests (local counters [ebp-0x14], [ebp-0x10], [ebp-0xc], [ebp-0x8], each advanced mod 13). Returns this.
    /** Constructor: builds a draggable icon per other living player, placed by mutual alliance zone. */
    initAllyWin(world: any): any {
      this.playerItems.initList();                      // 0x45b7a2..0x45b7a8: ecx = this + 0x10; call sub_41f2b0 (CList ctor)
      this.surface = 0;                               // 0x45b7ad..0x45b7b2: xor ecx, ecx; mov [edx], ecx
      this.hoveredButton = -1;                              // 0x45b7b4: mov dword [edx+0x4], 0xffffffff
      this.world = world;                              // 0x45b7bb..0x45b7be: eax = [ebp+0x8]; mov [edx+0x8], eax
      this.draggedItem = 0;                               // 0x45b7c1: mov [edx+0xc], ecx(0)
      const localPlayer = this.world.getLocalPlayer();           // 0x45b7c4..0x45b7cc: ecx = [edx+0x8]; call sub_43c184; mov edi, eax
      // 0x45b7ce..0x45b7df: lea ebx, [ebp-0x14]; loop: mov dword [ebx], 0; add ebx, 4; cmp ebx, &[ebp-0x4]; jb
      // → zeroes the four int32 counters [ebp-0x14] (idx 0), [ebp-0x10] (idx 1), [ebp-0xc] (idx 2), [ebp-0x8] (idx 3)
      const zoneCounters = new Int32Array(4);
      let i: any = 0;
      do {
        zoneCounters[i] = 0;
        i = i + 1;
      } while (i < 4);
      // 0x45b7e1..0x45b7ed: push 0; push 4; push 2; ecx = [this+0x8]; call sub_43aef0 (ret 4: pops only the 2).
      // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing,
      // _abi.md §8 row sub_45b796 0x45b7f9).
      const playerList = this.world.getCategoryList(2);     // 0x45b7f2..0x45b7f4: mov ecx, eax; mov [ebp-0x18], ecx
      let player: any = playerList.seek(4, 0);         // 0x45b7f7..0x45b7fb: edx = [ecx]; call [edx]; mov esi, eax
      if (player === 0) {                                    // 0x45b7fd..0x45b7ff: test esi, esi; je 0x45b86b
        return this;                                    // 0x45b86b: mov eax, [ebp-0x1c]; ret 4
      }
      const items = this.playerItems;                    // 0x45b801..0x45b807: ecx = this + 0x10; mov [ebp-0x4], ecx
      do {
        // 0x45b80a
        if (player !== localPlayer) {                                // 0x45b80a..0x45b80c: cmp esi, edi; je 0x45b85a
          // 0x45b80e..0x45b817: ecx = esi; call [[esi]+0x54]; test eax, eax; je 0x45b85a
          if (player.isAlive() !== 0) {
            // 0x45b819..0x45b823: push 0x18; call sub_46a378 (operator new); add esp, 4; mov ebx, eax
            let item: any = new CRefItem_48e228().initRefItem48e228(player, this.world);
            if (item !== 0) {                              // 0x45b839..0x45b83b: test ebx, ebx; je 0x45b85a
              // 0x45b83d..0x45b84c: push ebx; push 0x8; ecx = [ebp-0x4]; call sub_41f3e0; cmp ax, 0x1; je 0x45b877
              if (lo16u(items.insertItem(8, item)) === 1) {
                // 0x45b877..0x45b889: push edi; ecx = esi; call [[esi]+0xe0]; cmp eax, 1; jne 0x45b8fa
                if (player.getRelation(localPlayer) === 1) {
                  // 0x45b88b..0x45b89d: push esi; ecx = edi; call [[edi]+0xe0]; cmp eax, 1; jne 0x45b8cb
                  if (localPlayer.getRelation(player) === 1) {
                    // 0x45b89f..0x45b8b3: edx = [ebp-0x14] << 3; push [edx+0x48e014]; push [edx+0x48e010]; ecx = ebx;
                    //                     call sub_45c240
                    item.setIconPosition(ro_i32(0x48e010 + Math.imul(zoneCounters[0], 8)), ro_i32(0x48e014 + Math.imul(zoneCounters[0], 8)));
                    // 0x45b8b8..0x45b8c6: inc dword [ebp-0x14]; eax = [ebp-0x14]; cdq; idiv 0xd; mov [ebp-0x14], edx
                    zoneCounters[0] = ((zoneCounters[0] + 1) | 0) % 0xd;
                  } else {
                    // 0x45b8cb..0x45b8df: ecx = [ebp-0x10] << 3; push [ecx+0x48e07c]; push [ecx+0x48e078]; ecx = ebx;
                    //                     call sub_45c240
                    item.setIconPosition(ro_i32(0x48e078 + Math.imul(zoneCounters[1], 8)), ro_i32(0x48e07c + Math.imul(zoneCounters[1], 8)));
                    // 0x45b8e4..0x45b8f2: inc dword [ebp-0x10]; cdq; idiv 0xd; mov [ebp-0x10], edx
                    zoneCounters[1] = ((zoneCounters[1] + 1) | 0) % 0xd;
                  }
                } else {
                  // 0x45b8fa..0x45b90c: push esi; ecx = edi; call [[edi]+0xe0]; cmp eax, 1; jne 0x45b93d
                  if (localPlayer.getRelation(player) === 1) {
                    // 0x45b90e..0x45b922: edx = [ebp-0xc] << 3; push [edx+0x48e0e4]; push [edx+0x48e0e0]; ecx = ebx;
                    //                     call sub_45c240
                    item.setIconPosition(ro_i32(0x48e0e0 + Math.imul(zoneCounters[2], 8)), ro_i32(0x48e0e4 + Math.imul(zoneCounters[2], 8)));
                    // 0x45b927..0x45b935: inc dword [ebp-0xc]; cdq; idiv 0xd; mov [ebp-0xc], edx
                    zoneCounters[2] = ((zoneCounters[2] + 1) | 0) % 0xd;
                  } else {
                    // 0x45b93d..0x45b951: ecx = [ebp-0x8] << 3; push [ecx+0x48e14c]; push [ecx+0x48e148]; ecx = ebx;
                    //                     call sub_45c240
                    item.setIconPosition(ro_i32(0x48e148 + Math.imul(zoneCounters[3], 8)), ro_i32(0x48e14c + Math.imul(zoneCounters[3], 8)));
                    // 0x45b956..0x45b964: inc dword [ebp-0x8]; cdq; idiv 0xd; mov [ebp-0x8], edx
                    zoneCounters[3] = ((zoneCounters[3] + 1) | 0) % 0xd;
                  }
                }
                // 0x45b8c9 / 0x45b8f5 / 0x45b938 / 0x45b967: jmp 0x45b85a
              } else {
                if (item !== 0) {                          // 0x45b84e..0x45b850: test ebx, ebx; je 0x45b85a
                  item.destroy(1);                // 0x45b852..0x45b858: push 0x1; ecx = ebx; call [[ebx]] (deleting dtor)
                }
              }
            }
          }
        }
        // 0x45b85a..0x45b865: push 0; push 5; ecx = [ebp-0x18]; call [[ecx]]; mov esi, eax
        player = playerList.seek(5, 0);
      } while (player !== 0);                                // 0x45b867..0x45b869: test esi, esi; jne 0x45b80a
      return this;                                      // 0x45b86b..0x45b874: mov eax, [ebp-0x1c]; ret 4
    }

    // Original: sub_45b970 at 0x45b970
    // Cleanup. __thiscall: ecx = this (@0x45b977), plain `ret` (0x45b9ac). Removes and deletes every list item,
    // releases the surface, then calls sub_41f2c7 on the list. The `push eax` @0x45b973 only reserves [ebp-0x4].
    /** Deletes all player icon items, releases the surface and destroys the item list. */
    destroyAllyWin(): any {
      // 0x45b979..0x45b986: push 0x4; lea ecx, [edi+0x10]; mov [ebp-0x4], ecx; call sub_41f3c2; mov ebx, eax
      const items = this.playerItems;
      let item: any = items.navigate(4);
      if (item !== 0) {                                    // 0x45b988..0x45b98a: test ebx, ebx; jne 0x45b9ad
        do {
          items.removeCurrent();                                // 0x45b9b0..0x45b9b2: ecx = esi; call sub_41f670
          if (item !== 0) {                                // 0x45b9b7..0x45b9b9: test ebx, ebx; je 0x45b9c3
            item.destroy(1);                      // 0x45b9bb..0x45b9c1: push 0x1; ecx = ebx; call [[ebx]] (deleting dtor)
          }
          item = items.navigate(4);                       // 0x45b9c3..0x45b9cc: push 0x4; ecx = esi; call sub_41f3c2; mov ebx, eax
        } while (item !== 0);                              // 0x45b9ce..0x45b9d0: test ebx, ebx; jne 0x45b9b0
        // 0x45b9d2: jmp 0x45b98c
      }
      const surf = this.surface;                          // 0x45b98c: mov eax, [edi]
      if (surf !== 0) {                                    // 0x45b98e..0x45b990: test eax, eax; je 0x45b99e
        surf.release();                             // 0x45b992..0x45b995: push eax; mov eax, [eax]; call [eax+0x8] (IUnknown::Release)
        this.surface = 0;                                // 0x45b998: mov dword [edi], 0x0
      }
      this.playerItems.destroyList();                         // 0x45b99e..0x45b9a1: lea ecx, [edi+0x10]; call sub_41f2c7
      // eax not set: original returns caller's stale eax (_abi.json returns "none"; sub_41f2c7 returns "none")
      return;                                             // 0x45b9a6..0x45b9ac
    }

    // Original: sub_45b9d4 at 0x45b9d4
    // __thiscall: ecx = this (spilled @0x45b9d8), one stack slot s0 (ret 4 @0x45b9f7), never read.
    // The `push eax` @0x45b9d7 only reserves the local [ebp-0x4]; eax is not a param.
    /** Prepares the window by loading its bitmap; returns 1 on success, 0 on failure. */
    openWindow(unused1: any): any {
      G.data_477994.getPrimarySurface();                          // 0x45b9db..0x45b9e1: ecx = [0x477994]; call sub_407800 (result unused)
      const loaded = this.loadSurface();                      // 0x45b9e6..0x45b9e9: ecx = [ebp-0x4]; call sub_45ba00
      // 0x45b9ee..0x45b9f3: cmp eax, 0x1; sbb eax, eax; inc eax → 0 if eax == 0, else 1
      return ult(loaded, 1) ? 0 : 1;
    }

    // Original: sub_45ba00 at 0x45ba00
    // __thiscall: ecx = this (@0x45ba07), plain `ret` (0x45ba51/0x45ba82). Loads Pics\AllyWin.bmp into +0x0 and
    // sets its colour key from pixel (0x15d, 0x18d). Returns 1, or 0 if the surface could not be loaded.
    /** Loads Pics\AllyWin.bmp and sets its colour key; returns 1, or 0 on failure. */
    loadSurface(): any {
      const dib = new CDib();                 // [ebp-0x8] stack CDib (decision X2 for stack-local structs)
      dib.initDib();                                  // 0x45ba09..0x45ba0c: lea ecx, [ebp-0x8]; call sub_407d50 (CDib ctor)
      // 0x45ba11..0x45ba2b: push 0; push 0; push 0x48e1b0 ("Pics\AllyWin.bmp", _globals.md l.1993); ecx = [0x477994];
      //                     call sub_407820; push eax; call sub_407830; add esp, 0x10.
      // The caller pushes 4 slots (_abi.json params s0..s3; _abi.md §8 row sub_45ba00 0x45ba26). All passed.
      const surf = ddLoadBitmap(G.data_477994.getDirectDraw(), 0x48e1b0, 0, 0);
      this.surface = surf;                                // 0x45ba2e: mov [ebx], eax
      if (surf === 0) {                                    // 0x45ba30..0x45ba32: test eax, eax; jne 0x45ba52
        // 0x45ba34..0x45ba3b: push 0; push 0x48e1c1 ("Couldn't load bitmap Pics\AllyWin.bmp", _globals.md l.1994);
        //                     call sub_437280
        appendErrorLog(0x48e1c1, 0);
        dib.destructDib();                                // 0x45ba40..0x45ba43: lea ecx, [ebp-0x8]; call sub_407d73 (CDib dtor)
        // 0x45ba48: add esp, 0x8
        return 0;                                         // 0x45ba4b: xor eax, eax
      }
      // 0x45ba52..0x45ba63: push 0x18d; push 0x15d; push dword [ebx]; call sub_407d14; add esp, 0xc
      const colorKey = getSurfacePixel(this.surface, 0x15d, 0x18d);
      ddSetColorKey(this.surface, colorKey);                   // 0x45ba66..0x45ba69: push eax; push dword [ebx]; call sub_407ce7
      dib.destructDib();                                  // 0x45ba6e..0x45ba71: lea ecx, [ebp-0x8]; call sub_407d73 (CDib dtor)
      // 0x45ba76: add esp, 0x8
      return 1;                                           // 0x45ba79: mov eax, 0x1
    }

    // Original: sub_45ba83 at 0x45ba83
    // Draw. __thiscall: ecx = this (@0x45ba8c), plain `ret` (0x45bbe8). Blits the AllyWin background, the hovered
    // button (+0x4), removes and deletes every item whose sub_45b736 is 0, blits each item's icon (the dragged item
    // +0xc with a different source rect), then draws each item's text through sub_41a648 on the back buffer's DC.
    // Returns the final eax (see return sites).
    /** Draws the background, hovered button, player icons and their names; drops dead players. */
    drawWindow(): any {
      let obj: any = this;                                     // 0x45ba8c: mov edi, ecx
      // 0x45ba8e..0x45ba99: ecx = [0x477994]; call sub_41ab62; mov esi, eax (back-buffer surface)
      const backBuffer = G.data_477994.getBackBuffer();
      // [ebp-0x30] RECT: +0x0 left [ebp-0x30], +0x4 top [ebp-0x2c], +0x8 right [ebp-0x28], +0xc bottom [ebp-0x24]
      const srcRect = zeroInit({}, 'W32_RECT');            // stack-local SDK struct
      srcRect.field_0x0 = 0;                               // 0x45ba9b..0x45ba9d: xor ecx, ecx; mov [ebp-0x30], ecx
      srcRect.field_0x4 = 0;                               // 0x45baa0: mov [ebp-0x2c], ecx
      srcRect.field_0x8 = 0x190;                           // 0x45baa3: mov dword [ebp-0x28], 0x190
      srcRect.field_0xc = 0x17c;                           // 0x45baaa: mov dword [ebp-0x24], 0x17c
      if (backBuffer === 0) {                                    // 0x45bab1..0x45bab3: test esi, esi; je 0x45bbe2
        return backBuffer;                                       // 0x45bbe2: eax = sub_41ab62 result (0)
      }
      if (obj.surface === 0) {                          // 0x45bab9..0x45babb: cmp dword [edi], ecx(0); je 0x45bbe2
        return backBuffer;                                       // 0x45bbe2: eax still = sub_41ab62 result (esi)
      }
      let value: any;
      for (;;) {
        // 0x45bac1..0x45bad6: push 0; push &rect; push dword [edi]; push 0x96; push 0xc8; push esi;
        //                     call [[esi]+0x1c] (BltFast)
        value = backBuffer.bltFast(0xc8, 0x96, obj.surface, srcRect, 0);   // 0x45bad9: mov ebx, eax
        if (value === 0) break;                             // 0x45badb..0x45badd: test ebx, ebx; je 0x45bafa
        // 0x45badf..0x45bae5: cmp ebx, 0x887601c2 (DDERR_SURFACELOST); jne 0x45bbe9
        if ((value | 0) === (0x887601c2 | 0)) {
          value = restoreAppSurfaces();                             // 0x45baeb..0x45baf0: call sub_419290; mov ebx, eax
          if (value !== 0) break;                           // 0x45baf2..0x45baf4: test ebx, ebx; je 0x45bbe9 (else fall to 0x45bafa)
        }
        // 0x45bbe9..0x45bbf5: cmp ebx, 0x8876021c (DDERR_WASSTILLDRAWING); je 0x45bac1; jmp 0x45bafa
        if ((value | 0) !== (0x8876021c | 0)) break;
      }
      // 0x45bafa..0x45bb06: ecx = [edi+0x4]; test ecx, ecx; je 0x45bb08; cmp ecx, 0x1; je 0x45bb3e; jmp 0x45bb72
      const hovered = obj.hoveredButton;
      if (hovered === 0) {
        srcRect.field_0x0 = 0;                             // 0x45bb08: mov dword [ebp-0x30], 0x0
        srcRect.field_0x4 = 0x17c;                         // 0x45bb0f: mov dword [ebp-0x2c], 0x17c
        srcRect.field_0x8 = 0x64;                          // 0x45bb16: mov dword [ebp-0x28], 0x64
        srcRect.field_0xc = 0x195;                         // 0x45bb1d: mov dword [ebp-0x24], 0x195
        // 0x45bb24..0x45bb39: push 0x10; push &rect; push dword [edi]; push 0x1f2; push 0xfa; push esi;
        //                     call [[esi]+0x1c] (BltFast; result unused)
        backBuffer.bltFast(0xfa, 0x1f2, obj.field_0x0, srcRect, 0x10);
      } else if (hovered === 1) {
        srcRect.field_0x0 = 0x64;                          // 0x45bb3e: mov dword [ebp-0x30], 0x64
        srcRect.field_0x4 = 0x17c;                         // 0x45bb45: mov dword [ebp-0x2c], 0x17c
        srcRect.field_0x8 = 0xc8;                          // 0x45bb4c: mov dword [ebp-0x28], 0xc8
        srcRect.field_0xc = 0x195;                         // 0x45bb53: mov dword [ebp-0x24], 0x195
        // 0x45bb5a..0x45bb6f: push 0x10; push &rect; push dword [edi]; push 0x1f2; push 0x1c2; push esi;
        //                     call [[esi]+0x1c] (BltFast; result unused)
        backBuffer.bltFast(0x1c2, 0x1f2, obj.field_0x0, srcRect, 0x10);
      }
      // 0x45bb72..0x45bb7f: push 0x4; lea ecx, [edi+0x10]; mov [ebp-0xc], ecx; call sub_41f3c2; mov ebx, eax
      const pruneList = obj.playerItems;
      value = pruneList.navigate(4);
      if (value !== 0) {                                    // 0x45bb81..0x45bb83: test ebx, ebx; jne 0x45bbfa
        do {
          // 0x45bc00..0x45bc09: ecx = ebx; call sub_45b736; test eax, eax; je 0x45bcc2
          if (value.getPlayerNameIfPresent() === 0) {
            pruneList.removeCurrent();                           // 0x45bcc2..0x45bcc5: ecx = [ebp-0x1c]; call sub_41f670
            if (value !== 0) {                              // 0x45bcca..0x45bccc: test ebx, ebx; je 0x45bcd6
              value.destroy(1);                    // 0x45bcce..0x45bcd4: push 0x1; ecx = ebx; call [[ebx]] (deleting dtor)
            }
            value = pruneList.navigate(4);                  // 0x45bcd6..0x45bce0: push 0x4; ecx = [ebp-0x1c]; call sub_41f3c2; mov ebx, eax
          } else {
            value = pruneList.navigate(5);                  // 0x45bc0f..0x45bc19: push 0x5; ecx = [ebp-0x1c]; call sub_41f3c2; mov ebx, eax
            // 0x45bc1b: jmp 0x45bce2
          }
        } while (value !== 0);                              // 0x45bce2..0x45bce4: test ebx, ebx; jne 0x45bc00
        // 0x45bcea: jmp 0x45bb85
      }
      // 0x45bb85
      srcRect.field_0x0 = 0xd2;                            // 0x45bb85: mov dword [ebp-0x30], 0xd2
      srcRect.field_0x4 = 0x17c;                           // 0x45bb8c: mov dword [ebp-0x2c], 0x17c
      srcRect.field_0x8 = 0xf0;                            // 0x45bb93: mov dword [ebp-0x28], 0xf0
      srcRect.field_0xc = 0x19a;                           // 0x45bb9a: mov dword [ebp-0x24], 0x19a
      // 0x45bba1..0x45bbae: push 0x4; lea ecx, [edi+0x10]; mov [ebp-0x8], ecx; call sub_41f3c2; mov ebx, eax
      const iconList = obj.playerItems;
      value = iconList.navigate(4);
      if (value !== 0) {                                    // 0x45bbb0..0x45bbb2: test ebx, ebx; jne 0x45bc20
        // 0x45bc20..0x45bc29: lea ecx, [edi+0xc]; mov [ebp-0x18], ecx (&this->draggedItem (+0xc), re-read per pass);
        //                     ecx = [ebp-0x8]; mov [ebp-0x14], ecx
        const self = obj;
        do {
          // 0x45bc2c..0x45bc33: ecx = [ebp-0x18]; ecx = [ecx]; cmp ecx, ebx; je 0x45bcef
          if (self.draggedItem === value) {
            srcRect.field_0x0 = 0xf0;                      // 0x45bcef..0x45bcf4: mov ecx, 0xf0; mov [ebp-0x30], ecx
            srcRect.field_0x8 = 0x10e;                     // 0x45bcf7: mov dword [ebp-0x28], 0x10e
            // 0x45bcfe..0x45bd19: push 0x11; push &rect; push dword [edi]; ecx = ebx; call sub_45c260; push eax;
            //                     ecx = ebx; call sub_45c280; push eax; push esi; call [[esi]+0x1c] (BltFast; result unused)
            // sub_45c260/sub_45c280 take no stack slots (_abi.md §8 row sub_45ba83 0x45bd19).
            const y_1 = value.getIconY();
            const x_1 = value.getIconX();
            backBuffer.bltFast(x_1, y_1, obj.field_0x0, srcRect, 0x11);
            srcRect.field_0x0 = 0xd2;                      // 0x45bd1c: mov dword [ebp-0x30], 0xd2
            srcRect.field_0x8 = 0xf0;                      // 0x45bd23: mov dword [ebp-0x28], 0xf0
            // 0x45bd2a: jmp 0x45bc57
          } else {
            // 0x45bc39..0x45bc54: push 0x11; push &rect; push dword [edi]; ecx = ebx; call sub_45c260; push eax;
            //                     ecx = ebx; call sub_45c280; push eax; push esi; call [[esi]+0x1c] (BltFast; result unused)
            // sub_45c260/sub_45c280 take no stack slots (_abi.md §8 row sub_45ba83 0x45bc54).
            const y_2 = value.getIconY();
            const x_2 = value.getIconX();
            backBuffer.bltFast(x_2, y_2, obj.surface, srcRect, 0x11);
          }
          value = iconList.navigate(5);                    // 0x45bc57..0x45bc61: push 0x5; ecx = [ebp-0x14]; call sub_41f3c2; mov ebx, eax
        } while (value !== 0);                              // 0x45bc63..0x45bc65: test ebx, ebx; jne 0x45bc2c
        // 0x45bc67: jmp 0x45bbb4
      }
      // 0x45bbb4
      const hdcRef = localRef(0);                         // [ebp-0x20] HDC; UNVERIFIED: stack-uninitialised in original until GetDC writes it
      // 0x45bbb4..0x45bbbb: lea ecx, [ebp-0x20]; push ecx; push esi; call [[esi]+0x44] (GetDC)
      const hr = backBuffer.getDC(hdcRef);
      if (hr !== 0) {                                    // 0x45bbbe..0x45bbc0: test eax, eax; jne 0x45bbe2
        return hr;                                       // 0x45bbe2: eax = GetDC result
      }
      // 0x45bbc2..0x45bbcf: push 0x4; lea ecx, [edi+0x10]; mov [ebp-0x4], ecx; call sub_41f3c2; mov ebx, eax
      const nameList = obj.playerItems;
      value = nameList.navigate(4);
      if (value !== 0) {                                    // 0x45bbd1..0x45bbd3: test ebx, ebx; jne 0x45bc6c
        do {
          // 0x45bc72..0x45bc7d: ecx = ebx; call sub_45b736; mov edi, eax; test edi, edi; je 0x45bcad
          // (edi no longer holds `this` from here on; it is not used as `this` afterwards)
          obj = value.getPlayerNameIfPresent();
          if (obj !== 0) {
            // 0x45bc7f..0x45bca8: push 0; push 0x65; push 0x96; ecx = ebx; call sub_45c260; add eax, 0x1e; push eax;
            //                     ecx = ebx; call sub_45c280; add eax, 0xf; push eax; push edi; push [ebp-0x20];
            //                     ecx = [0x477994]; call sub_41a648 (7 slots, callee cleanup; ecx not read per _abi.json)
            const y_3 = (value.getIconY() + 0x1e) | 0;
            const x_3 = (value.getIconX() + 0xf) | 0;
            drawShadowedTextAligned(hdcRef.get(), obj, x_3, y_3, 0x96, 0x65, 0);
          }
          value = nameList.navigate(5);                    // 0x45bcad..0x45bcb7: push 0x5; ecx = [ebp-0x10]; call sub_41f3c2; mov ebx, eax
        } while (value !== 0);                              // 0x45bcb9..0x45bcbb: test ebx, ebx; jne 0x45bc72
        // 0x45bcbd: jmp 0x45bbd9
      }
      // 0x45bbd9..0x45bbdf: push [ebp-0x20]; push esi; call [[esi]+0x68] (ReleaseDC)
      return backBuffer.releaseDC(hdcRef.get());         // 0x45bbe2: eax = ReleaseDC result
    }

    // Original: sub_45bd30 at 0x45bd30
    // Mouse down. __thiscall: ecx = this (spilled [ebp-0x20] @0x45bd39), two stack slots s0 = x, s1 = y (each read
    // as a word: `mov di, word [ebp+0x8]`, `mov si, word [ebp+0xc]`; ret 8). Button 1 (x in (0xfa,0x15e)) plays sound 0
    // and issues a CCommand_Id37 per item (arg 1 if the item's x < split, else 2) to CWorld; returns 1. Button 2 plays
    // sound 0 and returns 2. Otherwise starts dragging the item under the cursor (+0xc) and returns 0.
    /** OK sends alliance commands (1), Cancel returns 2, else starts dragging the clicked icon (0). */
    handleMouseDown(x: any, y: any): any {
      const clickX = lo16u(x);                               // 0x45bd3c: mov di, word [ebp+0x8]
      const clickY = lo16u(y);                               // 0x45bd40: mov si, word [ebp+0xc]
      // 0x45bd44..0x45bd60: eax = [0x48e1f0] + 0x1e - [0x48e218]; cdq; sub eax, edx; sar eax (signed /2, truncating);
      //                     eax += [0x48e1f0] + 0x1e; mov [ebp-0x1c], eax
      const t = (ro_i32(0x48e1f0) + 0x1e - ro_i32(0x48e218)) | 0;
      const splitX = (((t / 2) | 0) + ro_i32(0x48e1f0) + 0x1e) | 0;
      // 0x45bd63..0x45bd6f: cmp si, 0x1f2; jbe 0x45bdaa; cmp si, 0x20b; jae 0x45bdaa (unsigned 16-bit)
      if (clickY > 0x1f2 && clickY < 0x20b) {
        // 0x45bd71..0x45bd7d: cmp di, 0xfa; jbe 0x45bd7f; cmp di, 0x15e; jb 0x45bdcb (unsigned 16-bit)
        if (clickX > 0xfa && clickX < 0x15e) {
          // 0x45bdcb..0x45bdd5: push 0; push 0; ecx = [0x477994]; call sub_41d670
          G.data_477994.playSound(0, 0);
          // 0x45bdda..0x45bdea: push 0x4; ecx = this + 0x10; mov [ebp-0x8], ecx; call sub_41f3c2; mov ebx, eax
          const okList = this.playerItems;
          let item: any = okList.navigate(4);
          if (item === 0) {                                // 0x45bdec..0x45bdee: test ebx, ebx; jne 0x45be56
            return 1;                                     // 0x45bdf0: mov eax, 0x1; ret 8
          }
          // 0x45be56..0x45be62: [ebp-0x18] = this + 0x8 (re-read per pass); [ebp-0x14] = [ebp-0x8]
          do {
            let cmd: any;
            // 0x45be65..0x45be6f: ecx = ebx; call sub_45c280; cmp eax, [ebp-0x1c]; jge 0x45bea2 (signed)
            if ((item.getIconX() | 0) < splitX) {
              // 0x45be71..0x45be7b: push 0x28; call sub_46a378 (operator new); add esp, 4; mov esi, eax
              let newCmd: any = new CCommand_Id37();
              const iconPlayer = item.getAllianceIconPlayer();
              newCmd = newCmd.initCommandId37(this.world, iconPlayer, 1);
              cmd = newCmd;                                  // 0x45be9a: mov edi, esi
              // 0x45be9c..0x45bea0: test esi, esi; je 0x45bedc; jmp 0x45bed1
            } else {
              // 0x45bea2..0x45beac: push 0x28; call sub_46a378 (operator new); add esp, 4; mov esi, eax
              let newCmd: any = new CCommand_Id37();
              const iconPlayer2 = item.getAllianceIconPlayer();
              newCmd = newCmd.initCommandId37(this.world, iconPlayer2, 2);
              cmd = newCmd;                                  // 0x45becb: mov edi, esi
              // 0x45becd..0x45becf: test esi, esi; je 0x45bedc
            }
            if (cmd !== 0) {
              // 0x45bed1..0x45bed7: push edi; eax = [ebp-0x18]; ecx = [eax] (this->world (+0x8)); call sub_43b297
              this.world.issueCommand(cmd);
            }
            item = okList.navigate(5);                  // 0x45bedc..0x45bee6: push 0x5; ecx = [ebp-0x14]; call sub_41f3c2; mov ebx, eax
          } while (item !== 0);                            // 0x45bee8..0x45beea: test ebx, ebx; jne 0x45be65
          return 1;                                       // 0x45bef0 → 0x45bdf0: mov eax, 0x1; ret 8
        }
        // 0x45bd7f..0x45bd8b: cmp di, 0x1c2; jbe 0x45bdaa; cmp di, 0x226; jae 0x45bdaa (unsigned 16-bit)
        if (clickX > 0x1c2 && clickX < 0x226) {
          // 0x45bd8d..0x45bd97: push 0; push 0; ecx = [0x477994]; call sub_41d670
          G.data_477994.playSound(0, 0);
          return 2;                                       // 0x45bd9c: mov eax, 0x2; ret 8
        }
      }
      // 0x45bdaa..0x45bdba: push 0x4; ecx = this + 0x10; mov [ebp-0x4], ecx; call sub_41f3c2; mov ebx, eax
      const hitList = this.playerItems;
      let item: any = hitList.navigate(4);
      if (item === 0) {                                    // 0x45bdbc..0x45bdbe: test ebx, ebx; jne 0x45bdfe
        return 0;                                         // 0x45bdc0: xor eax, eax; ret 8
      }
      do {
        // 0x45be0a..0x45be14: ecx = ebx; call sub_45c280; cmp eax, [ebp-0x10]; jge 0x45be41 (signed)
        // ecx stays = ebx across the getters (sub_45c260/sub_45c280 do not modify ecx).
        if ((item.getIconX() | 0) < clickX) {
          // 0x45be16..0x45be23: call sub_45c280; add eax, 0x1e; movzx edx, di; cmp eax, edx; jle 0x45be41 (signed)
          if (((item.getIconX() + 0x1e) | 0) > clickX) {
            // 0x45be25..0x45be2f: call sub_45c260; movzx edx, si; cmp eax, edx; jge 0x45be41 (signed)
            if ((item.getIconY() | 0) < clickY) {
              // 0x45be31..0x45be3b: call sub_45c260; add eax, 0x1e; cmp eax, edx; jg 0x45bef5 (signed)
              if (((item.getIconY() + 0x1e) | 0) > clickY) {
                this.draggedItem = item;                   // 0x45bef5..0x45bef8: eax = [ebp-0x20]; mov [eax+0xc], ebx
                return 0;                                 // 0x45befb: xor eax, eax; ret 8
              }
            }
          }
        }
        item = hitList.navigate(5);                       // 0x45be41..0x45be4b: push 0x5; ecx = [ebp-0xc]; call sub_41f3c2; mov ebx, eax
      } while (item !== 0);                                // 0x45be4d..0x45be4f: test ebx, ebx; jne 0x45be0a
      return 0;                                           // 0x45be51 → 0x45bdc0: xor eax, eax; ret 8
    }

    // Original: sub_45bf06 at 0x45bf06
    // Mouse up. __thiscall: ecx = this (@0x45bf0f), two stack slots s0 = x, s1 = y (each read as a word:
    // `mov bx, word [ebp+0x8]`, `mov si, word [ebp+0xc]`; ret 8). Drops the dragged item (+0xc) at (x-15, y-15) clamped
    // into one of four zones (chosen by the item's current position against the zone split lines), then clears +0xc.
    // Clamp compares are `movzx ecx, reg16; cmp ecx, dword [G]` (signed jge/jle); clamp loads are `mov reg16, word [G]`.
    /** Drops the dragged icon clamped into its alliance zone and clears the drag. */
    handleMouseUp(x: any, y: any): any {
      let dropX: any = lo16u(x);                                 // 0x45bf11: mov bx, word [ebp+0x8]
      let dropY: any = lo16u(y);                                 // 0x45bf15: mov si, word [ebp+0xc]
      // 0x45bf19..0x45bf35: eax = [0x48e1f4] + 0x1e - [0x48e21c]; cdq; sub eax, edx; sar eax; eax += [0x48e1f4] + 0x1e;
      //                     mov [ebp-0x8], eax
      const t_8 = (ro_i32(0x48e1f4) + 0x1e - ro_i32(0x48e21c)) | 0;
      const splitY = (((t_8 / 2) | 0) + ro_i32(0x48e1f4) + 0x1e) | 0;
      // 0x45bf38..0x45bf54: eax = [0x48e1f0] + 0x1e - [0x48e218]; cdq; sub eax, edx; sar eax; eax += [0x48e1f0] + 0x1e;
      //                     mov [ebp-0x4], eax
      const t_4 = (ro_i32(0x48e1f0) + 0x1e - ro_i32(0x48e218)) | 0;
      const splitX = (((t_4 / 2) | 0) + ro_i32(0x48e1f0) + 0x1e) | 0;
      const dragged = this.draggedItem;                          // 0x45bf57: mov ecx, [edi+0xc]
      if (dragged === 0) {                                    // 0x45bf5a..0x45bf5c: test ecx, ecx; je 0x45c095
        return splitX;                                     // 0x45c095..0x45c09b: eax = [ebp-0x4] value (last set @0x45bf51); ret 8
      }
      // 0x45bf62..0x45bf6a: mov edx, 0xf; sub si, dx; sub bx, dx (16-bit wrap)
      dropY = (dropY - 0xf) & 0xffff;
      dropX = (dropX - 0xf) & 0xffff;
      // 0x45bf6d..0x45bf75: call sub_45c260 (ecx = [edi+0xc]); cmp eax, [ebp-0x8]; jle 0x45c003 (signed)
      if ((dragged.getIconY() | 0) > splitY) {
        // 0x45bf7b..0x45bf86: movzx ecx, si; cmp ecx, [0x48e21c]; jge; mov si, word [0x48e21c]
        if (dropY < ro_i32(0x48e21c)) {
          dropY = ro_u16(0x48e21c);
        }
        // 0x45bf8d..0x45bf98: movzx ecx, si; cmp ecx, [0x48e224]; jle; mov si, word [0x48e224]
        if (dropY > ro_i32(0x48e224)) {
          dropY = ro_u16(0x48e224);
        }
        // 0x45bf9f..0x45bfaa: ecx = [edi+0xc]; call sub_45c280; cmp eax, [ebp-0x4]; jle 0x45bfd9 (signed)
        if ((this.draggedItem.getIconX() | 0) > splitX) {
          // 0x45bfac..0x45bfb7: movzx ecx, bx; cmp ecx, [0x48e218]; jge; mov bx, word [0x48e218]
          if (dropX < ro_i32(0x48e218)) {
            dropX = ro_u16(0x48e218);
          }
          // 0x45bfbe..0x45bfcd: movzx ecx, bx; cmp ecx, [0x48e220]; jle 0x45c07e; mov bx, word [0x48e220]
          if (dropX > ro_i32(0x48e220)) {
            dropX = ro_u16(0x48e220);
          }
          // 0x45bfd4: jmp 0x45c07e
        } else {
          // 0x45bfd9..0x45bfe4: movzx ecx, bx; cmp ecx, [0x48e208]; jge; mov bx, word [0x48e208]
          if (dropX < ro_i32(0x48e208)) {
            dropX = ro_u16(0x48e208);
          }
          // 0x45bfeb..0x45bffa: movzx ecx, bx; cmp ecx, [0x48e210]; jle 0x45c07e; mov bx, word [0x48e210]
          if (dropX > ro_i32(0x48e210)) {
            dropX = ro_u16(0x48e210);
          }
          // 0x45c001: jmp 0x45c07e
        }
      } else {
        // 0x45c003..0x45c00e: movzx ecx, si; cmp ecx, [0x48e1ec]; jge; mov si, word [0x48e1ec]
        if (dropY < ro_i32(0x48e1ec)) {
          dropY = ro_u16(0x48e1ec);
        }
        // 0x45c015..0x45c020: movzx ecx, si; cmp ecx, [0x48e1f4]; jle; mov si, word [0x48e1f4]
        if (dropY > ro_i32(0x48e1f4)) {
          dropY = ro_u16(0x48e1f4);
        }
        // 0x45c027..0x45c032: ecx = [edi+0xc]; call sub_45c280; cmp eax, [ebp-0x4]; jle 0x45c05a (signed)
        if ((this.draggedItem.getIconX() | 0) > splitX) {
          // 0x45c034..0x45c03f: movzx ecx, bx; cmp ecx, [0x48e1f8]; jge; mov bx, word [0x48e1f8]
          if (dropX < ro_i32(0x48e1f8)) {
            dropX = ro_u16(0x48e1f8);
          }
          // 0x45c046..0x45c051: movzx ecx, bx; cmp ecx, [0x48e200]; jle 0x45c07e; mov bx, word [0x48e200]
          if (dropX > ro_i32(0x48e200)) {
            dropX = ro_u16(0x48e200);
          }
          // 0x45c058: jmp 0x45c07e
        } else {
          // 0x45c05a..0x45c065: movzx ecx, bx; cmp ecx, [0x48e1e8]; jge; mov bx, word [0x48e1e8]
          if (dropX < ro_i32(0x48e1e8)) {
            dropX = ro_u16(0x48e1e8);
          }
          // 0x45c06c..0x45c077: movzx ecx, bx; cmp ecx, [0x48e1f0]; jle 0x45c07e; mov bx, word [0x48e1f0]
          if (dropX > ro_i32(0x48e1f0)) {
            dropX = ro_u16(0x48e1f0);
          }
        }
      }
      // 0x45c07e..0x45c089: movzx ecx, si; push ecx; movzx ecx, bx; push ecx; ecx = [edi+0xc]; call sub_45c240
      const retVal = this.draggedItem.setIconPosition(dropX, dropY);
      this.draggedItem = 0;                                  // 0x45c08e: mov dword [edi+0xc], 0x0
      return retVal;                                         // 0x45c095..0x45c09b: eax = sub_45c240 result; ret 8
    }

    // Original: sub_45c0a0 at 0x45c0a0
    // Mouse move. __thiscall: ecx = this (@0x45c0a9), two stack slots s0 = x, s1 = y (each read as a word:
    // `mov si, word [ebp+0x8]`, `mov bx, word [ebp+0xc]`; ret 8). Resets the hovered button (+0x4) to -1. While dragging
    // (+0xc), moves the item to (x-15, y-15) clamped to the window; otherwise sets +0x4 to the button under the cursor
    // and plays sound 9 when it changed to a button.
    /** Moves the dragged icon within the window, or updates the hovered button with a sound. */
    handleMouseMove(x: any, y: any): any {
      let moveX: any = lo16u(x);                                 // 0x45c0ab: mov si, word [ebp+0x8]
      let moveY: any = lo16u(y);                                 // 0x45c0af: mov bx, word [ebp+0xc]
      const oldHover = this.hoveredButton;                        // 0x45c0b3..0x45c0b6: ecx = [edi+0x4]; mov [ebp-0x8], ecx
      // 0x45c0b9..0x45c0d5: eax = [0x48e1f4] + 0x1e - [0x48e21c]; cdq; sub eax, edx; sar eax; eax += [0x48e1f4] + 0x1e;
      //                     mov [ebp-0x4], eax
      const t = (ro_i32(0x48e1f4) + 0x1e - ro_i32(0x48e21c)) | 0;
      const splitY = (((t / 2) | 0) + ro_i32(0x48e1f4) + 0x1e) | 0;
      this.hoveredButton = -1;                                 // 0x45c0d8: mov dword [edi+0x4], 0xffffffff
      const dragged = this.draggedItem;                          // 0x45c0df: mov ecx, [edi+0xc]
      if (dragged !== 0) {                                    // 0x45c0e2..0x45c0e4: test ecx, ecx; je 0x45c186
        // 0x45c0ea..0x45c0f2: mov edx, 0xf; sub si, dx; sub bx, dx (16-bit wrap)
        moveX = (moveX - 0xf) & 0xffff;
        moveY = (moveY - 0xf) & 0xffff;
        // 0x45c0f5..0x45c0fd: call sub_45c260 (ecx = [edi+0xc]); cmp eax, [ebp-0x4]; jle 0x45c125 (signed)
        if ((dragged.getIconY() | 0) > splitY) {
          // 0x45c0ff..0x45c10a: movzx ecx, bx; cmp ecx, [0x48e21c]; jge; mov bx, word [0x48e21c]
          if (moveY < ro_i32(0x48e21c)) {
            moveY = ro_u16(0x48e21c);
          }
          // 0x45c111..0x45c11c: movzx ecx, bx; cmp ecx, [0x48e224]; jle 0x45c149; mov bx, word [0x48e224]
          if (moveY > ro_i32(0x48e224)) {
            moveY = ro_u16(0x48e224);
          }
          // 0x45c123: jmp 0x45c149
        } else {
          // 0x45c125..0x45c130: movzx ecx, bx; cmp ecx, [0x48e1ec]; jge; mov bx, word [0x48e1ec]
          if (moveY < ro_i32(0x48e1ec)) {
            moveY = ro_u16(0x48e1ec);
          }
          // 0x45c137..0x45c142: movzx ecx, bx; cmp ecx, [0x48e1f4]; jle 0x45c149; mov bx, word [0x48e1f4]
          if (moveY > ro_i32(0x48e1f4)) {
            moveY = ro_u16(0x48e1f4);
          }
        }
        // 0x45c149..0x45c154: movzx ecx, si; cmp ecx, [0x48e220]; jle; mov si, word [0x48e220]
        if (moveX > ro_i32(0x48e220)) {
          moveX = ro_u16(0x48e220);
        }
        // 0x45c15b..0x45c166: movzx ecx, si; cmp ecx, [0x48e1e8]; jge; mov si, word [0x48e1e8]
        if (moveX < ro_i32(0x48e1e8)) {
          moveX = ro_u16(0x48e1e8);
        }
        // 0x45c16d..0x45c178: movzx ecx, bx; push ecx; movzx ecx, si; push ecx; ecx = [edi+0xc]; call sub_45c240
        return this.draggedItem.setIconPosition(moveX, moveY);         // 0x45c17d..0x45c183: eax = sub_45c240 result; ret 8
      }
      // 0x45c186..0x45c192: cmp bx, 0x1f2; jbe 0x45c1be; cmp bx, 0x20b; jae 0x45c1be (unsigned 16-bit)
      if (moveY > 0x1f2 && moveY < 0x20b) {
        // 0x45c194..0x45c1a0: cmp si, 0xfa; jbe 0x45c1a9; cmp si, 0x15e; jae 0x45c1a9 (unsigned 16-bit)
        if (moveX > 0xfa && moveX < 0x15e) {
          this.hoveredButton = 0;                              // 0x45c1a2: mov dword [edi+0x4], 0x0
        }
        // 0x45c1a9..0x45c1b5: cmp si, 0x1c2; jbe 0x45c1be; cmp si, 0x226; jae 0x45c1be (unsigned 16-bit)
        if (moveX > 0x1c2 && moveX < 0x226) {
          this.hoveredButton = 1;                              // 0x45c1b7: mov dword [edi+0x4], 0x1
        }
      }
      let retVal: any = this.hoveredButton;                            // 0x45c1be: mov eax, [edi+0x4]
      // 0x45c1c1..0x45c1c9: cmp eax, -0x1; jle 0x45c1da (signed); cmp eax, [ebp-0x8]; je 0x45c1da
      if ((retVal | 0) > -1 && retVal !== oldHover) {
        // 0x45c1cb..0x45c1d5: push 0; push 9; ecx = [0x477994]; call sub_41d670
        retVal = G.data_477994.playSound(9, 0);
      }
      return retVal;                                         // 0x45c1da..0x45c1e0: ret 8
    }

    // Original: sub_45c1e3 at 0x45c1e3
    // __thiscall: ecx = this (@0x45c1e8), plain `ret` (0x45c204). Restores the surface; if Restore succeeded (0),
    // reloads the bitmap via sub_45ba00. Returns the Restore result.
    /** Restores the window surface and reloads its bitmap on success. */
    restoreSurface(): any {
      const surf = this.surface;                          // 0x45c1ea: mov ecx, [ebx]
      // 0x45c1ec..0x45c1ef: push ecx; mov ecx, [ecx]; call [ecx+0x6c] (IDirectDrawSurface::Restore)
      const hr = surf.restore();                  // 0x45c1f2: mov esi, eax
      if (hr === 0) {                                    // 0x45c1f4..0x45c1f6: test esi, esi; jne 0x45c1ff
        this.loadSurface();                                  // 0x45c1f8..0x45c1fa: ecx = ebx; call sub_45ba00
      }
      return hr;                                         // 0x45c1ff: mov eax, esi
    }
}

