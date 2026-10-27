// The list of maps found in Maps\*.map, sorted by name; the items are CMapListEntry objects held in a CList.
// CList navigate modes: 4 = first, 5 = next. insertItem modes: 4 = insert before the head (it becomes head and
// current), 6 = insert before the current item (it becomes current), 8 = append after the tail.
// Original: size 0x10, no vtable.
// <imports>
import { listFiles } from "../host/files.ts";
import { initLayout } from "../runtime/layouts.ts";
import { int16, uint16 } from "../runtime/mem.ts";
import { CMapListEntry } from "./classes.ts";
import { strcmp } from "./crt.ts";
import { LIST_INSERT } from "./ids.ts";
// </imports>
import type { CList } from "./classes.ts";

export class CMapList {
    declare maps: CList<CMapListEntry>;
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
    initMapList(): this {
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
          if ((mapItem as CMapListEntry | 0) !== 0) {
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
    // Builds one item per file, named after the file without its last 4 characters (".map"), drops the maps that
    // fail to load, keeps the list sorted by the items' display text (strcmp) and finally selects the first item.
    /** Enumerates Maps\*.map into a name-sorted item list; returns 1 if any were found. */
    scanMapFiles() {
      const fileNames = listFiles("Maps", "*.map");
      if (fileNames.length === 0) {
        return 0;
      }
      for (const fileName of fileNames) {
        const mapName = fileName.slice(0, -4).slice(0, 0xff);
        if (mapName === "") {
          return 0;
        }
        const item = new CMapListEntry().initMapListEntry(mapName);
        if (item.loadMapInfo() === 0) {
          item.destroy(1);
          continue;
        }
        // Insert before the first item whose text sorts after the new one, else append.
        let inserted = false;
        let first = true;
        for (let cursor = this.maps.moveFirst(); cursor !== 0 && !inserted; cursor = this.maps.moveNext()) {
          if (strcmp(cursor.getDisplayText(), item.getDisplayText()) > 0) {
            inserted = true;
            if (uint16(this.maps.insertItem(first ? LIST_INSERT.FRONT : LIST_INSERT.BEFORE, item)) !== 1) {
              item.destroy(1);
              return 0;
            }
          }
          first = false;
        }
        if (!inserted && uint16(this.maps.insertItem(LIST_INSERT.BACK, item)) !== 1) {
          item.destroy(1);
          return 0;
        }
      }
      if (int16(this.maps.getCount()) < 1) {
        return 0;
      }
      (this.maps.moveFirst() as CMapListEntry).setSelected(1);
      return 1;
    }
}

