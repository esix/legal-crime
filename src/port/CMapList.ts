// The list of maps found in Maps\*.map, sorted by name; the items are CMapListEntry objects held in a CList.
// CList navigate modes: 4 = first, 5 = next. insertItem modes: 4 = insert before the head (it becomes head and
// current), 6 = insert before the current item (it becomes current), 8 = append after the tail.
// Original: size 0x10, no vtable.
// <imports>
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { int16, uint16 } from "../runtime/mem.js";
import { FindClose, FindFirstFileA, FindNextFileA, GetLastError } from "../runtime/win32.js";
import { CMapListEntry } from "./classes.ts";
import { strcmp, strlen } from "./crt.js";
// </imports>

export class CMapList {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_4269b0 at 0x4269b0
    // The CList count is sign-extended from 16 bits.
    /** Returns the number of maps in the list. */
    getMapCount() {
      return int16(this.maps.getCount());
    }

    // Original: sub_448336 at 0x448336
    /** Constructs the embedded empty list; returns this. */
    initMapList(): any {
      this.maps.initList();
      return this;
    }

    // Original: sub_448350 at 0x448350
    /** Removes and deletes every map item, then resets the list. */
    clearMaps() {
      let mapItem = this.maps.moveFirst();
      if (mapItem !== 0) {
        do {
          this.maps.removeCurrent();
          if (mapItem !== 0) {
            mapItem.destroy(1);
          }
          mapItem = this.maps.moveFirst();
        } while (mapItem !== 0);
      }
      return this.maps.destroyList();
    }

    // Original: sub_448393 at 0x448393
    /** Returns the first (fromFirst != 0) or next map item, or 0 when the list is empty. */
    iterateMaps(fromFirst: number) {
      if (uint16(this.maps.getCount()) === 0) {
        return 0;
      }
      let mapItem;
      if (fromFirst !== 0) {
        mapItem = this.maps.moveFirst();
      } else {
        mapItem = this.maps.moveNext();
      }
      return mapItem;
    }

    // Original: sub_4483d4 at 0x4483d4
    // Builds one item per file (name without directory and without the last 4 chars), keeps the list sorted by
    // the item's name (strcmp), and finally selects the first item. The state labels are the original code
    // addresses.
    /** Enumerates Maps\*.map into a name-sorted item list; returns 1 if any were found. */
    scanMapFiles() {
      // Only cFileName (+0x2c, char[260]) is read here.
      const findData = zeroInit({}, 'W32_WIN32_FIND_DATAA');
      const cFileName = findData.field_0x2c;
      const mapName = new Int8Array(0x104); // uninitialised in the original
      const findHandle = FindFirstFileA("Maps\\*.map", findData);
      if (findHandle === -1) {             // handle is a host object or -1
        return 0;
      }
      let nameLen = 0;
      let newItem: any = 0;
      let fileNameLen = 0;                    // strlen(cFileName)
      let atFirst = 0;                    // "first comparison" flag
      let cursorItem: any = 0;                  // list cursor item
      let eax: any = 0;
      let scanEnd = 0;
      let r = 0;
      let state = 0x448403;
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
            newItem = new CMapListEntry().initMapListEntry(mapName);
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
            if (!(int16(this.maps.getCount()) >= 1)) {
              return 0;
            }
            eax = this.maps.moveFirst();
            eax.setSelected(1);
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
            eax = this.maps.moveFirst();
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
            if (uint16(r) === 1) {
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
            const newName = newItem.getDisplayText();
            const cursorName = cursorItem.getDisplayText();
            if (strcmp(cursorName, newName) > 0) {
              nameLen = 1;
              if (atFirst !== 0) {
                r = this.maps.insertItem(4, newItem);
                if (uint16(r) === uint16(nameLen)) {
                  state = 0x4485da; continue;
                }
                state = 0x448543; continue;
              }
              r = this.maps.insertItem(6, newItem);
              if (uint16(r) !== uint16(nameLen)) {
                state = 0x448543; continue;
              }
            }
            state = 0x4485da; continue;
          }
          case 0x4485da:
            atFirst = 0;
            eax = this.maps.moveNext();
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

