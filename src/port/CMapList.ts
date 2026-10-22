// CMapList.js — 16-byte list of maps (`Maps\*.map`), embedded at C4644a1+0x14 and C424360+0x49c.
// Layout: docs/specs/structs/_layouts.json "CMapList" (CList at +0x0); spec UIObjectsSmall.md §19.2;
// decision X5 (CList held as field_0x0). The CList sits at offset 0, so every `ecx = this` handed
// to a CList routine (sub_41f2b0, sub_41f2c7, sub_41f3c2, sub_41f3e0, sub_41f670, sub_414d80)
// is arg1.field_0x0.
// Items are CRefItem_48dda8 (new(0x210) + ctor sub_448200; Network.md:1519).
// CList modes for sub_41f3c2: 4 = first, 5 = next. sub_41f3e0 dispatches modes 4..8 through jump table
// 0x478f5c (_globals.md: 41f446 41f49b 41f4f9 41f55b 41f46f). From the disasm: mode 4 (0x41f446) links the
// new node before the head ([esi]) and makes it head and current ([esi+8]); mode 6 (0x41f4f9) links it before
// the current node (updating the head if current was the head) and makes it current; mode 8 (0x41f46f) links
// it after the tail ([esi+4]). Node accessors (disasm): sub_41f830 stores [node+0x8] and sub_41f850 reads it (next:
// mode 7's sorted walk advances from the head with sub_41f850, 0x41f580); sub_41f810 stores [node+0xc] and
// sub_41f890 reads it (prev: mode 4 sets new->next = head @0x41f452 and head->prev = new @0x41f45e).
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { lo16s, lo16u } from "../runtime/mem.js";
import { FindClose, FindFirstFileA, FindNextFileA, GetLastError } from "../runtime/win32.js";
import { sub_4691c0, sub_469274, sub_46a378 } from "./crt.js";
// </imports>

// CMapList has no vtable; its member functions are methods of this class. zeroInit(obj, 'CMapList') gives an object its prototype.
export class CMapList {
    [key: string]: any;   // fields are not declared yet

    // Port of sub_4269b0 — PseudoC-result/sub_4269b0.c; ghidra fcn.004269b0.c; disasm 0x4269b0
    // ABI: ecx = this; plain `ret`. Returns the CList count sign-extended (cwde @0x4269bf).
    /** Returns the number of maps in the list. */
    getMapCount(): any {
      // 0x4269b7..0x4269ba: mov ecx, [ebp-4]; call 0x414d80 (CList count, ax); 0x4269bf: cwde
      return lo16s(this.field_0x0.getCount());
    }

    // Port of sub_448336 — PseudoC-result/sub_448336.c; ghidra fcn.00448336.c; disasm 0x448336
    // ABI: ecx = this; plain `ret`; returns this (0x448345: mov eax, [ebp-4]).
    /** Constructs the embedded empty list; returns this. */
    initMapList(): any {
      this.field_0x0.initList();      // 0x44833d..0x448340: mov ecx, [ebp-4]; call 0x41f2b0 (CList ctor)
      return this;                     // 0x448345: mov eax, [ebp-4]
    }

    // Port of sub_448350 — PseudoC-result/sub_448350.c; ghidra fcn.00448350.c; disasm 0x448350
    // ABI: ecx = this; plain `ret`. Removes and deletes every item, then clears the list.
    /** Removes and deletes every map item, then resets the list. */
    clearMaps(): any {
      let ebx: any = this.field_0x0.navigate(4); // 0x448357..0x44835b: push 4; mov ecx, esi; call 0x41f3c2
      if (ebx !== 0) {                  // 0x448362: test ebx, ebx; je 0x448388
        do {
          this.field_0x0.removeCurrent();    // 0x448366..0x448368: mov ecx, esi; call 0x41f670
          if (ebx !== 0) {              // 0x44836d: test ebx, ebx; je 0x448379
            ebx.destroy(1);    // 0x448371..0x448377: push 1; mov ecx, ebx; call [[ebx]]
          }
          ebx = this.field_0x0.navigate(4); // 0x448379..0x44837d: push 4; mov ecx, esi; call 0x41f3c2
        } while (ebx !== 0);            // 0x448384: test ebx, ebx; jne 0x448366
      }
      return this.field_0x0.destroyList(); // 0x448388..0x44838a: mov ecx, esi; call 0x41f2c7 (eax = its result)
    }

    // Port of sub_448393 — PseudoC-result/sub_448393.c; ghidra fcn.00448393.c; disasm 0x448393
    // ABI: ecx = this; s0 = first flag ([ebp+8]); ret 0x4. Returns first/next item, or 0 when empty.
    /** Returns the first (fromFirst != 0) or next map item, or 0 when the list is empty. */
    iterateMaps(fromFirst: any): any {
      // 0x44839a..0x44839c: mov ecx, ebx; call 0x414d80; 0x4483a1: test ax, ax; jne 0x4483ae
      if (lo16u(this.field_0x0.getCount()) === 0) {
        return 0;                       // 0x4483a6: xor eax, eax; 0x4483ab: ret 0x4
      }
      let esi: any;
      if (fromFirst !== 0) {                 // 0x4483ae: cmp dword [ebp+8], 0; je 0x4483c1
        esi = this.field_0x0.navigate(4); // 0x4483b4..0x4483bd: push 4; mov ecx, ebx; call 0x41f3c2; mov esi, eax
      } else {
        esi = this.field_0x0.navigate(5); // 0x4483c1..0x4483ca: push 5; mov ecx, ebx; call 0x41f3c2; mov esi, eax
      }
      return esi;                       // 0x4483cc: mov eax, esi; 0x4483d1: ret 0x4
    }

    // Port of sub_4483d4 — PseudoC-result/sub_4483d4.c; ghidra fcn.004483d4.c; disasm 0x4483d4
    // ABI: ecx = this; plain `ret`. Enumerates "Maps\*.map" (string @0x48dd9c), builds one item per
    // file (name without directory and without the last 4 chars), keeps the list sorted by the
    // item's +0x108 name (strcmp), and finally calls sub_426a30(first, 1). Returns 1 if the list
    // is non-empty, else 0.
    /** Enumerates Maps\*.map into a name-sorted item list; returns 1 if any were found. */
    scanMapFiles(): any {
      // WIN32_FIND_DATAA at [ebp-0x250] (0x140 bytes, up to [ebp-0x110]) → W32_WIN32_FIND_DATAA (§12d),
      // filled by the FindFirstFileA/FindNextFileA shims. Only cFileName (+0x2c, char[260]) is read here.
      const var_250 = zeroInit({}, 'W32_WIN32_FIND_DATAA');
      const cFileName = var_250.field_0x2c; // [ebp-0x224] = [ebp-0x250] + 0x2c (lea ecx, [ebp-0x224] @0x448407)
      const var_10c = new Int8Array(0x104); // char [ebp-0x10c..ebp-0x9] map name buffer (stack, uninitialised)
      // 0x4483e2..0x4483ee: push &[ebp-0x250]; push 0x48dd9c; call [0x401ea8] FindFirstFileA
      const var_254 = FindFirstFileA(0x48dd9c, var_250); // 0x4483f4: mov [ebp-0x254], eax
      if (var_254 === -1) {             // 0x4483fa: cmp eax, -1; je 0x4484c8 (handle is a host object or -1; no | 0, §4)
        return 0;                       // 0x4484c8: xor eax, eax
      }
      let esi: any = 0;
      let ebx: any = 0;
      let var_8: any = 0;                    // [ebp-0x8] strlen(cFileName)
      let var_4: any = 0;                    // [ebp-0x4] "first comparison" flag
      let var_110: any = 0;                  // [ebp-0x110] list cursor item
      let eax: any = 0;
      let edx: any = 0;
      let r: any = 0;
      let state: any = 0x448403;
      for (;;) {
        switch (state) {
          case 0x448403:
            esi = 0;                    // 0x448403: xor esi, esi
            ebx = 0;                    // 0x448405: xor ebx, ebx
            // 0x448407..0x448413: lea ecx, [ebp-0x224]; push ecx; call 0x469274 (strlen)
            eax = sub_469274(cFileName);
            var_8 = eax;                // 0x448416: mov [ebp-8], eax
            eax = (eax + -4) | 0;       // 0x448419: add eax, -4
            if (eax > ebx) {            // 0x44841c: cmp eax, ebx; jg 0x4484ed (signed)
              state = 0x4484ed; continue;
            }
            state = 0x448424; continue;
          case 0x448424:
            if (esi === 0) {            // 0x448424: test esi, esi; je 0x448564
              state = 0x448564; continue;
            }
            // 0x44842c: mov ecx, 0xff
            if (esi > 0xff) {           // 0x448431: cmp esi, ecx; jle 0x448437 (signed)
              esi = 0xff;               // 0x448435: mov esi, ecx
            }
            var_10c[esi] = 0;           // 0x448437: mov byte [ebp+esi-0x10c], 0
            ebx = sub_46a378(0x210);    // 0x44843f..0x44844c: push 0x210; call 0x46a378 (operator new); mov ebx, eax
            if (ebx) {                  // 0x44844e: test ebx, ebx; je 0x448462
              zeroInit(ebx, 'CRefItem_48dda8'); // decision X2: new memory is zero-filled
              ebx = ebx.initRefItem48dda8(var_10c); // 0x448452..0x448460: push &[ebp-0x10c]; mov ecx, ebx; call 0x448200; mov ebx, eax
            }
            if (!ebx) {                 // 0x448462: test ebx, ebx; je 0x448564
              state = 0x448564; continue;
            }
            if (ebx.loadMapInfo() !== 0) { // 0x44846a..0x448471: mov ecx, ebx; call 0x448250; test eax, eax; jne 0x44850b
              state = 0x44850b; continue;
            }
            if (ebx !== 0) {            // 0x448479: test ebx, ebx; je 0x448485
              ebx.destroy(1);  // 0x44847d..0x448483: push 1; mov ecx, ebx; call [[ebx]]
            }
            state = 0x448485; continue;
          case 0x448485:
            // 0x448485..0x448492: push &[ebp-0x250]; push [ebp-0x254]; call [0x401eac] FindNextFileA
            if (FindNextFileA(var_254, var_250) !== 0) { // 0x448498: test eax, eax; jne 0x448403
              state = 0x448403; continue;
            }
            if ((GetLastError() | 0) !== 0x12) { // 0x4484a0..0x4484a6: call [0x401ed8] GetLastError; cmp eax, 0x12 (ERROR_NO_MORE_FILES); jne 0x448564
              state = 0x448564; continue;
            }
            FindClose(var_254);         // 0x4484af..0x4484b5: push [ebp-0x254]; call [0x401eb0] FindClose
            // 0x4484bb..0x4484bd: mov ecx, edi; call 0x414d80; 0x4484c2: cmp ax, 1; jge 0x4484d1 (signed 16-bit)
            if (!(lo16s(this.field_0x0.getCount()) >= 1)) {
              return 0;                 // 0x4484c8: xor eax, eax
            }
            // 0x4484d1: push 1 — left on the stack for sub_426a30 (stack-sharing call, §7a)
            // 0x4484d3..0x4484d5: push 4; call 0x41f3c2 (ret 4) — ecx is still edi (sub_414d80 keeps ecx)
            eax = this.field_0x0.navigate(4);
            eax.setSelected(1);         // 0x4484da..0x4484dc: mov ecx, eax; call 0x426a30 (s0 = the 1 pushed @0x4484d1)
            return 1;                   // 0x4484e1: mov eax, 1
          case 0x4484ed:
            edx = (var_8 + -4) | 0;     // 0x4484ed..0x4484f0: mov edx, [ebp-8]; add edx, -4
            eax = 0;                    // 0x4484f3: lea eax, [ebp-0x224] (index into cFileName)
            do {
              if (cFileName[eax] !== 0x5c) { // 0x4484f9: cmp byte [eax], 0x5c ('\\'); jne 0x448579
                var_10c[esi] = cFileName[eax]; // 0x448579..0x44857b: mov cl, [eax]; mov [ebp+esi-0x10c], cl
                esi = (esi + 1) | 0;    // 0x448582: inc esi; 0x448583: jmp 0x448500
              } else {
                esi = 0;                // 0x4484fe: xor esi, esi
              }
              eax = (eax + 1) | 0;      // 0x448500: inc eax
              ebx = (ebx + 1) | 0;      // 0x448501: inc ebx
            } while (edx > ebx);        // 0x448502: cmp edx, ebx; jg 0x4484f9 (signed)
            state = 0x448424; continue; // 0x448506: jmp 0x448424
          case 0x44850b:
            esi = 0;                    // 0x44850b: xor esi, esi
            var_4 = 1;                  // 0x44850d: mov dword [ebp-4], 1
            eax = this.field_0x0.navigate(4); // 0x448514..0x448518: push 4; mov ecx, edi; call 0x41f3c2
            var_110 = eax;              // 0x44851f: mov [ebp-0x110], eax
            if (eax !== 0) {            // 0x44851d: test eax, eax; 0x448525: jne 0x448588
              state = 0x448588; continue;
            }
            state = 0x448527; continue;
          case 0x448527:
            if (esi !== 0) {            // 0x448527: test esi, esi; jne 0x448485
              state = 0x448485; continue;
            }
            // 0x44852f..0x448534: push ebx; push 8; mov ecx, edi; call 0x41f3e0 (append)
            r = this.field_0x0.insertItem(8, ebx);
            if (lo16u(r) === 1) {       // 0x448539: cmp ax, 1; je 0x448485
              state = 0x448485; continue;
            }
            state = 0x448543; continue;
          case 0x448543:
            if (ebx !== 0) {            // 0x448543: test ebx, ebx; je 0x44854f
              ebx.vt0(1);  // 0x448547..0x44854d: push 1; mov ecx, ebx; call [[ebx]]
            }
            FindClose(var_254);         // 0x44854f..0x448555: push [ebp-0x254]; call [0x401eb0] FindClose
            return 0;                   // 0x44855b: xor eax, eax
          case 0x448564:
            FindClose(var_254);         // 0x448564..0x44856a: push [ebp-0x254]; call [0x401eb0] FindClose
            return 0;                   // 0x448570: xor eax, eax
          case 0x448588: {
            const eax_a = ebx.getDisplayText();     // 0x448588..0x44858a: mov ecx, ebx; call 0x426930 (new item's +0x108 name)
            const eax_b = var_110.getDisplayText(); // 0x448590..0x448596: mov ecx, [ebp-0x110]; call 0x426930
            // 0x44858f: push eax_a; 0x44859b: push eax_b; call 0x4691c0 (strcmp(eax_b, eax_a))
            if (sub_4691c0(eax_b, eax_a) > 0) { // 0x4485a4: test eax, eax; jle 0x4485da (signed)
              esi = 1;                  // 0x4485a8: mov esi, 1
              if (var_4 !== 0) {        // 0x4485ad: cmp dword [ebp-4], 0; je 0x4485c7
                // 0x4485b3..0x4485b8: push ebx; push 4; mov ecx, edi; call 0x41f3e0
                r = this.field_0x0.insertItem(4, ebx);
                if (lo16u(r) === lo16u(esi)) { // 0x4485bd: cmp ax, si; je 0x4485da
                  state = 0x4485da; continue;
                }
                state = 0x448543; continue; // 0x4485c2: jmp 0x448543
              }
              // 0x4485c7..0x4485cc: push ebx; push 6; mov ecx, edi; call 0x41f3e0
              r = this.field_0x0.insertItem(6, ebx);
              if (lo16u(r) !== lo16u(esi)) { // 0x4485d1: cmp ax, si; jne 0x448543
                state = 0x448543; continue;
              }
            }
            state = 0x4485da; continue;
          }
          case 0x4485da:
            var_4 = 0;                  // 0x4485da: mov dword [ebp-4], 0
            eax = this.field_0x0.navigate(5); // 0x4485e1..0x4485e5: push 5; mov ecx, edi; call 0x41f3c2
            var_110 = eax;              // 0x4485ec: mov [ebp-0x110], eax
            if (eax === 0) {            // 0x4485ea: test eax, eax; 0x4485f2: je 0x448527
              state = 0x448527; continue;
            }
            if (esi === 0) {            // 0x4485f8: test esi, esi; je 0x448588
              state = 0x448588; continue;
            }
            state = 0x448527; continue; // 0x4485fc: jmp 0x448527
        }
      }
    }
}

