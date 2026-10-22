// CRefItem_48dda8 — vtable 0x48dda8, size 0x210, campaign/map-list item (docs/specs/structs/Network.md §CRefItem_48dda8).
// Base CRefItem (0x477800, WorldScheduler.md §K), tag 1. +0x8 = char[0x100] map name, +0x108 = char[0x100]
// display text, +0x208 = int32 (written by sub_426a30), +0x20c = int32 player count.
// <imports>
import { G } from "../runtime/globals.js";
import { zeroInit } from "../runtime/layouts.js";
import { lo16s } from "../runtime/mem.js";
import { CRefItem, setClass } from "./classes.ts";
import { strcpy, sprintf, crtOperatorNew, crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x48dda8
export class CRefItem_48dda8 extends CRefItem {
    // Port of sub_448610 — PseudoC-result/sub_448610.c; ghidra (absent); disasm 0x448610
    // Deleting dtor (vtable 0x48dda8 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    destroy(flags: any): any {
        setClass(this, CRefItem_48dda8);                           // 0x44861a: mov dword [ebx], 0x48dda8
        this.destructRefItem();                                  // 0x448620..0x448622: mov ecx, ebx; call sub_417710
        if ((flags & 0x1) !== 0) {                           // 0x448627..0x44862b: test byte [ebp+0x8], 1; je 0x448636
          crtOperatorDelete(this);                                // 0x44862d..0x448633: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      return this;                                         // 0x448636: mov eax, ebx
    }

    // Port of sub_426910 — PseudoC-result/sub_426910.c; ghidra fcn.00426910.c; disasm 0x426910
    // __thiscall (ecx = map-list item CRefItem_48dda8, iterated via sub_448393 in sub_4249e7), plain ret.
    // Returns the dword at +0x208.
    /** Returns the map entry's selected flag (+0x208). */
    isSelected(): any {
        return this.field_0x208;                           // 0x426917..0x42691a: mov eax,[ebp-0x4]; mov eax,[eax+0x208]
    }

    // Port of sub_426930 — PseudoC-result/sub_426930.c; ghidra fcn.00426930.c; disasm 0x426930
    // __thiscall (ecx = this), plain ret. Returns &this->+0x108 (the char[0x100] block; a pointer to the start of an
    // embedded array is the array itself, §12b).
    /** Returns the map entry's display text buffer (+0x108). */
    getDisplayText(): any {
      return this.field_0x108;                           // 0x426937..0x42693a: mov eax, [ebp-0x4]; add eax, 0x108
    }

    // Port of sub_426950 — PseudoC-result/sub_426950.c; ghidra fcn.00426950.c; disasm 0x426950
    // __thiscall (ecx = map-list item CRefItem_48dda8, callers 0x424a5b / 0x464989), plain ret.
    // Returns &this+0x8 (the embedded char[0x100] name buffer).
    /** Returns the map entry's name buffer (+0x8). */
    getMapName(): any {
        return this.field_0x8;                             // 0x426957..0x42695a: mov eax,[ebp-0x4]; add eax, 0x8
    }

    // Port of sub_426a30 — PseudoC-result/sub_426a30.c; ghidra fcn.00426a30.c; disasm 0x426a30
    // __thiscall (ecx = this), 1 stack slot (ret 4): +0x208 = s0. eax = s0 on return.
    /** Sets the map entry's selected flag (+0x208); returns the value. */
    setSelected(selected: any): any {
      this.field_0x208 = selected | 0;                        // 0x426a3a..0x426a3d: mov ecx, [ebp-0x4]; mov [ecx+0x208], eax
      return selected;                                         // 0x426a46: ret 4 (eax = s0)
    }

    // Port of sub_448250 — PseudoC-result/sub_448250.c; ghidra fcn.00448250.c; disasm 0x448250
    // __thiscall (ecx = this), plain ret. Loads "Maps\<name>.map" into a temporary CControl_Id01 (0x7878 bytes).
    // If it loads and has at least 2 players (vtable +0x84), formats the string-table text (group 0x24, index 0)
    // into +0x108 and stores the player count in +0x20c. Returns 1 on success, else 0.
    /** Loads Maps\<name>.map, formats size/player text and player count; 1 if valid 2+ player map. */
    loadMapInfo(): any {
      let ebx: any = crtOperatorNew(0x7878);                       // 0x44825a..0x448267: push 0x7878; call operator new; mov ebx, eax
      if (ebx !== 0) {                                    // 0x448269..0x44826b: test ebx, ebx; je 0x448276
        zeroInit(ebx, 'CControl_Id01');                   // decision X2: new memory is zero-filled
        ebx = ebx.initControlId01Default();                            // 0x44826d..0x448274: mov ecx, ebx; call sub_403cf0; mov ebx, eax
      }
      if (ebx === 0) {                                    // 0x448276..0x448278: test ebx, ebx; je 0x44831d
        return 0;                                         // 0x44831d: xor eax, eax
      }
      const var_8 = this.field_0x8;                        // 0x44827e / 0x44828e: lea ecx, [esi+0x8]; mov [ebp-0x8], ecx
      const var_4 = this.field_0x108;                      // 0x448287 / 0x448291: lea edx, [esi+0x108]; mov [ebp-0x4], edx
      // 0x448281..0x448299: push ecx; push 0x48dd90 ("Maps\%s.map"); push edx; call sprintf; add esp, 0xc
      sprintf(var_4, 0x48dd90, var_8);
      // 0x44829c..0x4482a4: mov ecx, [ebp-0x4]; push ecx; mov ecx, ebx; mov edx, [ebx]; call [edx+0x70]
      if (ebx.loadMapFile(var_4) === 0) {           // 0x4482a7..0x4482a9: test eax, eax; je 0x448325
        crtOperatorDelete(ebx);                                  // 0x448325..0x44832b: push ebx; call sub_46af0c (operator delete); add esp, 4
        return 0;                                         // 0x44832e: xor eax, eax
      }
      // 0x4482ab..0x4482af: mov ecx, ebx; mov edx, [ebx]; call [edx+0x84]
      if (lo16s(ebx.getStartPointCount()) < 0x2) {           // 0x4482b5..0x4482b9: cmp ax, 2; jl 0x448325 (signed)
        crtOperatorDelete(ebx);                                  // 0x448325..0x44832b: push ebx; call sub_46af0c (operator delete); add esp, 4
        return 0;                                         // 0x44832e: xor eax, eax
      }
      const a3 = lo16s(ebx.getStartPointCount());            // 0x4482bb..0x4482c6: call [edx+0x84]; cwde; push eax
      const a2 = lo16s(ebx.getMapHeight());            // 0x4482c7..0x4482cf: call [edx+0x7c]; cwde; push eax
      const a1 = lo16s(ebx.getMapWidth());            // 0x4482d0..0x4482db: call [edx+0x80]; cwde; push eax
      // 0x4482dc..0x4482df: mov ecx, [ebp-0x8]; push ecx
      // 0x4482e0..0x4482e9: push 0; push 0x24; mov ecx, 0x4a0cc0; call sub_467000 (string table, group 0x24, index 0)
      const fmt = G.data_4a0cc0.getString(0x24, 0x0);
      // 0x4482ee..0x4482f3: push eax; mov ecx, [ebp-0x4]; push ecx; call sprintf
      sprintf(var_4, fmt, var_8, a1, a2, a3);
      // 0x4482f8..0x448303: mov ecx, ebx; call [edx+0x84]; cwde; mov [esi+0x20c], eax
      this.field_0x20c = lo16s(ebx.getStartPointCount());
      crtOperatorDelete(ebx);                                    // 0x448309..0x44830f: push ebx; call sub_46af0c (operator delete); add esp, 0x1c
      return 0x1;                                         // 0x448312: mov eax, 1
    }

    // Port of sub_448200 — PseudoC-result/sub_448200.c; ghidra fcn.00448200.c; disasm 0x448200
    // Ctor. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = name (char*). Copies it into +0x8 and +0x108.
    /** Constructor (CRefItem_48dda8). */
    initRefItem48dda8(s0: any): any {
      this.initRefItem(0x1);                               // 0x448206..0x44820a: push 1; mov ecx, ebx; call sub_4176c0
      setClass(this, CRefItem_48dda8);                             // 0x44820f: mov dword [ebx], 0x48dda8
      // UNVERIFIED: original can overflow field_0x8 here (unbounded strcpy, X8)
      strcpy(this.field_0x8, s0);                      // 0x448215..0x44821c: push [ebp+0x8]; lea eax, [ebx+0x8]; push eax; call strcpy
      // UNVERIFIED: original can overflow field_0x108 here (unbounded strcpy, X8)
      strcpy(this.field_0x108, s0);                    // 0x448221..0x44822b: push [ebp+0x8]; lea eax, [ebx+0x108]; push eax; call strcpy
      this.field_0x208 = 0x0;                              // 0x448230: mov dword [ebx+0x208], 0
      this.field_0x20c = 0x2;                              // 0x44823a: mov dword [ebx+0x20c], 2
      return this;                                         // 0x448244..0x448247: add esp, 0x10; mov eax, ebx
    }

    // Port of sub_4269d0 — PseudoC-result/sub_4269d0.c; ghidra fcn.004269d0.c; disasm 0x4269d0
    // __thiscall (ecx = map-list item CRefItem_48dda8, callers 0x424e54 / 0x425f7e), plain ret.
    // Returns the dword at +0x20c (player count of the map).
    /** Returns the map's player count stored at +0x20c. */
    getMapPlayerCount(): any {
        return this.field_0x20c;                           // 0x4269d7..0x4269da: mov eax,[ebp-0x4]; mov eax,[eax+0x20c]
    }
}
