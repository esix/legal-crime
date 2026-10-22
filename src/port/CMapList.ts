// CMapList.js — 16-byte list of maps (`Maps\*.map`), embedded at C4644a1+0x14 and C424360+0x49c.
// Layout: docs/specs/structs/_layouts.json "CMapList" (CList at +0x0); spec UIObjectsSmall.md §19.2;
// decision X5 (CList held as maps (+0x0)). The CList sits at offset 0, so every `ecx = this` handed
// to a CList routine (sub_41f2b0, sub_41f2c7, sub_41f3c2, sub_41f3e0, sub_41f670, sub_414d80)
// is arg1.maps (+0x0).
// Items are CRefItem_48dda8 (new(0x210) + ctor sub_448200; Network.md:1519).
// CList modes for sub_41f3c2: 4 = first, 5 = next. sub_41f3e0 dispatches modes 4..8 through jump table
// 0x478f5c (_globals.md: 41f446 41f49b 41f4f9 41f55b 41f46f). From the disasm: mode 4 (0x41f446) links the
// new node before the head ([esi]) and makes it head and current ([esi+8]); mode 6 (0x41f4f9) links it before
// the current node (updating the head if current was the head) and makes it current; mode 8 (0x41f46f) links
// it after the tail ([esi+4]). Node accessors (disasm): sub_41f830 stores [node+0x8] and sub_41f850 reads it (next:
// mode 7's sorted walk advances from the head with sub_41f850, 0x41f580); sub_41f810 stores [node+0xc] and
// sub_41f890 reads it (prev: mode 4 sets new->next = head @0x41f452 and head->prev = new @0x41f45e).
// <imports>
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { lo16s, lo16u } from "../runtime/mem.js";
import { FindClose, FindFirstFileA, FindNextFileA, GetLastError } from "../runtime/win32.js";
import { CRefItem_48dda8 } from "./classes.ts";
import { strcmp, strlen } from "./crt.js";
// </imports>

// CMapList has no vtable; its member functions are methods of this class (create one with new CMapList()).
export class CMapList {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_4269b0 at 0x4269b0
    // ABI: ecx = this; plain `ret`. Returns the CList count sign-extended (cwde @0x4269bf).
    /** Returns the number of maps in the list. */
    getMapCount(): any {
      // CList count, ax
      return lo16s(this.maps.getCount());
    }

    // Original: sub_448336 at 0x448336
    // ABI: ecx = this; plain `ret`; returns this (0x448345: mov eax, [ebp-4]).
    /** Constructs the embedded empty list; returns this. */
    initMapList(): any {
      this.maps.initList();      // CList ctor
      return this;
    }

    // Original: sub_448350 at 0x448350
    // ABI: ecx = this; plain `ret`. Removes and deletes every item, then clears the list.
    /** Removes and deletes every map item, then resets the list. */
    clearMaps(): any {
      let mapItem: any = this.maps.navigate(4);
      if (mapItem !== 0) {
        do {
          this.maps.removeCurrent();
          if (mapItem !== 0) {
            mapItem.destroy(1);
          }
          mapItem = this.maps.navigate(4);
        } while (mapItem !== 0);
      }
      return this.maps.destroyList();
    }

    // Original: sub_448393 at 0x448393
    // ABI: ecx = this; s0 = first flag ([ebp+8]); ret 0x4. Returns first/next item, or 0 when empty.
    /** Returns the first (fromFirst != 0) or next map item, or 0 when the list is empty. */
    iterateMaps(fromFirst: any): any {
      if (lo16u(this.maps.getCount()) === 0) {
        return 0;
      }
      let mapItem: any;
      if (fromFirst !== 0) {
        mapItem = this.maps.navigate(4);
      } else {
        mapItem = this.maps.navigate(5);
      }
      return mapItem;
    }

    // Original: sub_4483d4 at 0x4483d4
    // ABI: ecx = this; plain `ret`. Enumerates "Maps\*.map" (string @0x48dd9c), builds one item per
    // file (name without directory and without the last 4 chars), keeps the list sorted by the
    // item's +0x108 name (strcmp), and finally calls sub_426a30(first, 1). Returns 1 if the list
    // is non-empty, else 0.
    /** Enumerates Maps\*.map into a name-sorted item list; returns 1 if any were found. */
    scanMapFiles(): any {
      // WIN32_FIND_DATAA at [ebp-0x250] (0x140 bytes, up to [ebp-0x110]) → W32_WIN32_FIND_DATAA,
      // filled by the FindFirstFileA/FindNextFileA shims. Only cFileName (+0x2c, char[260]) is read here.
      const findData = zeroInit({}, 'W32_WIN32_FIND_DATAA');
      const cFileName = findData.field_0x2c; // lea ecx, [ebp-0x224] @0x448407
      const mapName = new Int8Array(0x104); // char [ebp-0x10c..ebp-0x9] map name buffer (stack, uninitialised)
      const findHandle = FindFirstFileA(0x48dd9c, findData);
      if (findHandle === -1) {             // handle is a host object or -1; no | 0, §4
        return 0;
      }
      let nameLen: any = 0;
      let newItem: any = 0;
      let fileNameLen: any = 0;                    // [ebp-0x8] strlen(cFileName)
      let atFirst: any = 0;                    // [ebp-0x4] "first comparison" flag
      let cursorItem: any = 0;                  // [ebp-0x110] list cursor item
      let eax: any = 0;
      let scanEnd: any = 0;
      let r: any = 0;
      let state: any = 0x448403;
      for (;;) {
        switch (state) {
          case 0x448403:
            nameLen = 0;
            newItem = 0;
            eax = strlen(cFileName);
            fileNameLen = eax;
            eax = (eax + -4) | 0;
            if (eax > newItem) {
              state = 0x4484ed; continue;
            }
            state = 0x448424; continue;
          case 0x448424:
            if (nameLen === 0) {
              state = 0x448564; continue;
            }
            if (nameLen > 0xff) {
              nameLen = 0xff;
            }
            mapName[nameLen] = 0;
            newItem = new CRefItem_48dda8().initRefItem48dda8(mapName);
            if (!newItem) {
              state = 0x448564; continue;
            }
            if (newItem.loadMapInfo() !== 0) {
              state = 0x44850b; continue;
            }
            if (newItem !== 0) {
              newItem.destroy(1);
            }
            state = 0x448485; continue;
          case 0x448485:
            if (FindNextFileA(findHandle, findData) !== 0) {
              state = 0x448403; continue;
            }
            if ((GetLastError() | 0) !== 0x12) {
              state = 0x448564; continue;
            }
            FindClose(findHandle);
            if (!(lo16s(this.maps.getCount()) >= 1)) {
              return 0;
            }
            // left on the stack for sub_426a30 (stack-sharing call, §7a)
            // ecx is still edi (sub_414d80 keeps ecx)
            eax = this.maps.navigate(4);
            eax.setSelected(1);         // s0 = the 1 pushed @0x4484d1
            return 1;
          case 0x4484ed:
            scanEnd = (fileNameLen + -4) | 0;
            eax = 0;                    // index into cFileName
            do {
              if (cFileName[eax] !== 0x5c) {
                mapName[nameLen] = cFileName[eax];
                nameLen = (nameLen + 1) | 0;
              } else {
                nameLen = 0;
              }
              eax = (eax + 1) | 0;
              newItem = (newItem + 1) | 0;
            } while (scanEnd > newItem);
            state = 0x448424; continue;
          case 0x44850b:
            nameLen = 0;
            atFirst = 1;
            eax = this.maps.navigate(4);
            cursorItem = eax;
            if (eax !== 0) {
              state = 0x448588; continue;
            }
            state = 0x448527; continue;
          case 0x448527:
            if (nameLen !== 0) {
              state = 0x448485; continue;
            }
            r = this.maps.insertItem(8, newItem);
            if (lo16u(r) === 1) {
              state = 0x448485; continue;
            }
            state = 0x448543; continue;
          case 0x448543:
            if (newItem !== 0) {
              newItem.destroy(1);
            }
            FindClose(findHandle);
            return 0;
          case 0x448564:
            FindClose(findHandle);
            return 0;
          case 0x448588: {
            const newName = newItem.getDisplayText();     // new item's +0x108 name
            const cursorName = cursorItem.getDisplayText();
            if (strcmp(cursorName, newName) > 0) {
              nameLen = 1;
              if (atFirst !== 0) {
                r = this.maps.insertItem(4, newItem);
                if (lo16u(r) === lo16u(nameLen)) {
                  state = 0x4485da; continue;
                }
                state = 0x448543; continue;
              }
              r = this.maps.insertItem(6, newItem);
              if (lo16u(r) !== lo16u(nameLen)) {
                state = 0x448543; continue;
              }
            }
            state = 0x4485da; continue;
          }
          case 0x4485da:
            atFirst = 0;
            eax = this.maps.navigate(5);
            cursorItem = eax;
            if (eax === 0) {
              state = 0x448527; continue;
            }
            if (nameLen === 0) {
              state = 0x448588; continue;
            }
            state = 0x448527; continue;
        }
      }
    }
}

