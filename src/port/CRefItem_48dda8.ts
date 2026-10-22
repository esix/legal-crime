// CRefItem_48dda8 — vtable 0x48dda8, size 0x210, campaign/map-list item (docs/specs/structs/Network.md §CRefItem_48dda8).
// Base CRefItem (0x477800, WorldScheduler.md §K), tag 1. +0x8 = char[0x100] map name, +0x108 = char[0x100]
// display text, +0x208 = int32 (written by sub_426a30), +0x20c = int32 player count.
// <imports>
import { G } from "../runtime/globals.js";
import { lo16s } from "../runtime/mem.js";
import { CControl_Id01, CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete, sprintf, strcpy } from "./crt.js";
// </imports>

// vtable 0x48dda8
export class CRefItem_48dda8 extends CRefItem {
    // Original: sub_448610 at 0x448610
    // Deleting dtor (vtable 0x48dda8 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    destroy(flags: any): any {
        setClass(this, CRefItem_48dda8);
        this.destructRefItem();
        if ((flags & 0x1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_426910 at 0x426910
    // __thiscall (ecx = map-list item CRefItem_48dda8, iterated via sub_448393 in sub_4249e7), plain ret.
    // Returns the dword at +0x208.
    /** Returns the map entry's selected flag (+0x208). */
    isSelected(): any {
        return this.selected;
    }

    // Original: sub_426930 at 0x426930
    // __thiscall (ecx = this), plain ret. Returns &this->+0x108 (the char[0x100] block; a pointer to the start of an
    // embedded array is the array itself, §12b).
    /** Returns the map entry's display text buffer (+0x108). */
    getDisplayText(): any {
      return this.displayText;
    }

    // Original: sub_426950 at 0x426950
    // __thiscall (ecx = map-list item CRefItem_48dda8, callers 0x424a5b / 0x464989), plain ret.
    // Returns &this+0x8 (the embedded char[0x100] name buffer).
    /** Returns the map entry's name buffer (+0x8). */
    getMapName(): any {
        return this.mapName;
    }

    // Original: sub_426a30 at 0x426a30
    // __thiscall (ecx = this), 1 stack slot (ret 4): +0x208 = s0. eax = s0 on return.
    /** Sets the map entry's selected flag (+0x208); returns the value. */
    setSelected(selected: any): any {
      this.selected = selected | 0;
      return selected;
    }

    // Original: sub_448250 at 0x448250
    // __thiscall (ecx = this), plain ret. Loads "Maps\<name>.map" into a temporary CControl_Id01 (0x7878 bytes).
    // If it loads and has at least 2 players (vtable +0x84), formats the string-table text (group 0x24, index 0)
    // into +0x108 and stores the player count in +0x20c. Returns 1 on success, else 0.
    /** Loads Maps\<name>.map, formats size/player text and player count; 1 if valid 2+ player map. */
    loadMapInfo(): any {
      let mapCtl: any = new CControl_Id01().initControlId01Default();
      if (mapCtl === 0) {
        return 0;
      }
      const nameBuf = this.mapName;
      const textBuf = this.displayText;
      sprintf(textBuf, 0x48dd90, nameBuf);
      if (mapCtl.loadMapFile(textBuf) === 0) {
        crtOperatorDelete(mapCtl);
        return 0;
      }
      if (lo16s(mapCtl.getStartPointCount()) < 0x2) {
        crtOperatorDelete(mapCtl);
        return 0;
      }
      const a3 = lo16s(mapCtl.getStartPointCount());
      const a2 = lo16s(mapCtl.getMapHeight());
      const a1 = lo16s(mapCtl.getMapWidth());
      // string table, group 0x24, index 0
      const fmt = G.data_4a0cc0.getString(0x24, 0x0);
      sprintf(textBuf, fmt, nameBuf, a1, a2, a3);
      this.playerCount = lo16s(mapCtl.getStartPointCount());
      crtOperatorDelete(mapCtl);
      return 0x1;
    }

    // Original: sub_448200 at 0x448200
    // Ctor. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = name (char*). Copies it into +0x8 and +0x108.
    /** Constructor (CRefItem_48dda8). */
    initRefItem48dda8(name: any): any {
      this.initRefItem(0x1);
      setClass(this, CRefItem_48dda8);
      // UNVERIFIED: original can overflow mapName (+0x8) here (unbounded strcpy, X8)
      strcpy(this.mapName, name);
      // UNVERIFIED: original can overflow displayText (+0x108) here (unbounded strcpy, X8)
      strcpy(this.displayText, name);
      this.selected = 0x0;
      this.playerCount = 0x2;
      return this;
    }

    // Original: sub_4269d0 at 0x4269d0
    // __thiscall (ecx = map-list item CRefItem_48dda8, callers 0x424e54 / 0x425f7e), plain ret.
    // Returns the dword at +0x20c (player count of the map).
    /** Returns the map's player count stored at +0x20c. */
    getMapPlayerCount(): any {
        return this.playerCount;
    }
}
