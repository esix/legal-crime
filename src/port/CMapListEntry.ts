// An entry in the map list of the multiplayer setup screen (extends CRefItem, tag 1): map name, display text
// (name, size and player count), selected flag and player count.
// Original: vtable 0x48dda8, size 0x210.
// <imports>
import { G } from "../runtime/globals.js";
import { int16 } from "../runtime/mem.js";
import { CMapSetupControl, CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete, sprintf, strcpy } from "./crt.js";
// </imports>

export class CMapListEntry extends CRefItem {
    // Original: sub_448610 at 0x448610
    // Deleting destructor.
    destroy(flags: number) {
        setClass(this, CMapListEntry);
        this.destructRefItem();
        if ((flags & 1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_426910 at 0x426910
    /** Returns the map entry's selected flag. */
    isSelected() {
        return this.selected;
    }

    // Original: sub_426930 at 0x426930
    /** Returns the map entry's display text buffer. */
    getDisplayText() {
      return this.displayText;
    }

    // Original: sub_426950 at 0x426950
    /** Returns the map entry's name buffer. */
    getMapName() {
        return this.mapName;
    }

    // Original: sub_426a30 at 0x426a30
    /** Sets the map entry's selected flag; returns the value. */
    setSelected(selected: any) {
      this.selected = selected | 0;
      return selected;
    }

    // Original: sub_448250 at 0x448250
    // Loads "Maps\<name>.map" into a temporary CMapSetupControl. If it loads and has at least 2 start points,
    // formats the string-table text (group 0x24, index 0) into displayText and stores the player count.
    // Returns 1 on success, else 0.
    /** Loads Maps\<name>.map, formats size/player text and player count; 1 if valid 2+ player map. */
    loadMapInfo() {
      let mapCtl = new CMapSetupControl().initMapSetupControlDefault();
      if (mapCtl === 0) {
        return 0;
      }
      const nameBuf = this.mapName;
      const textBuf = this.displayText;
      sprintf(textBuf, "Maps\\%s.map", nameBuf);
      if (mapCtl.loadMapFile(textBuf) === 0) {
        crtOperatorDelete(mapCtl);
        return 0;
      }
      if (int16(mapCtl.getStartPointCount()) < 2) {
        crtOperatorDelete(mapCtl);
        return 0;
      }
      const a3 = int16(mapCtl.getStartPointCount());
      const a2 = int16(mapCtl.getMapHeight());
      const a1 = int16(mapCtl.getMapWidth());
      // string table, group 0x24, index 0
      const fmt = G.data_4a0cc0.getString(0x24, 0);
      sprintf(textBuf, fmt, nameBuf, a1, a2, a3);
      this.playerCount = int16(mapCtl.getStartPointCount());
      crtOperatorDelete(mapCtl);
      return 1;
    }

    // Original: sub_448200 at 0x448200
    // Copies name into both mapName and displayText.
    /** Constructor (CMapListEntry). */
    initMapListEntry(name: Int8Array): any {
      this.initRefItem(1);
      setClass(this, CMapListEntry);
      // UNVERIFIED: the original can overflow mapName here (unbounded strcpy)
      strcpy(this.mapName, name);
      // UNVERIFIED: the original can overflow displayText here (unbounded strcpy)
      strcpy(this.displayText, name);
      this.selected = 0;
      this.playerCount = 2;
      return this;
    }

    // Original: sub_4269d0 at 0x4269d0
    /** Returns the map's player count. */
    getMapPlayerCount() {
        return this.playerCount;
    }
}
