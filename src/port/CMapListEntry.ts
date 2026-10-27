// An entry in the map list of the multiplayer setup screen (extends CRefItem, tag 1): map name, display text
// (name, size and player count), selected flag and player count.
// Original: vtable 0x48dda8, size 0x210.
// <imports>
import { G } from "../runtime/globals.ts";
import { int16 } from "../runtime/mem.ts";
import { CMapSetupControl, CRefItem, setClass } from "./classes.ts";
import { cString, crtOperatorDelete, format } from "./crt.ts";
import { TEXT_GROUP } from "./textGroups.ts";
// </imports>

export class CMapListEntry extends CRefItem {
    declare mapName: string;
    declare displayText: string;
    declare selected: number;
    declare playerCount: number;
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
    /** Returns the map entry's display text. */
    getDisplayText() {
      return this.displayText;
    }

    // Original: sub_426950 at 0x426950
    /** Returns the map entry's name. */
    getMapName() {
        return this.mapName;
    }

    // Original: sub_426a30 at 0x426a30
    /** Sets the map entry's selected flag; returns the value. */
    setSelected(selected: number) {
      this.selected = selected | 0;
      return selected;
    }

    // Original: sub_448250 at 0x448250
    // Loads "Maps\<name>.map" into a temporary CMapSetupControl. If it loads and has at least 2 start points,
    // formats the string-table text (group 0x24, index 0) into displayText and stores the player count. The path
    // is built in displayText, so it stays there when the map does not load. Returns 1 on success, else 0.
    /** Loads Maps\<name>.map, formats size/player text and player count; 1 if valid 2+ player map. */
    loadMapInfo() {
      const mapCtl = new CMapSetupControl().initMapSetupControlDefault();
      if ((mapCtl as CMapSetupControl | 0) === 0) {
        return 0;
      }
      this.displayText = format("Maps\\%s.map", this.mapName);
      if (mapCtl.loadMapFile(this.displayText) === 0) {
        crtOperatorDelete(mapCtl);
        return 0;
      }
      if (int16(mapCtl.getStartPointCount()) < 2) {
        crtOperatorDelete(mapCtl);
        return 0;
      }
      const startPoints = int16(mapCtl.getStartPointCount());
      const height = int16(mapCtl.getMapHeight());
      const width = int16(mapCtl.getMapWidth());
      const fmt = G.stringTable.getString(TEXT_GROUP.MAP_LIST_ENTRY, 0);   // "%s (%d, %d) Max %d gamers"
      this.displayText = format(fmt, this.mapName, width, height, startPoints);
      this.playerCount = int16(mapCtl.getStartPointCount());
      crtOperatorDelete(mapCtl);
      return 1;
    }

    // Original: sub_448200 at 0x448200
    // Copies name into both mapName and displayText.
    /** Constructor (CMapListEntry). */
    initMapListEntry(name: string): this {
      this.initRefItem(1);
      setClass(this, CMapListEntry);
      this.mapName = cString(name);
      this.displayText = this.mapName;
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
