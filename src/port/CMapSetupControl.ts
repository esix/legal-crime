// Map setup control (base CControl): parses the map text file, then builds the city blocks and start points.
// The block records and start points are sent to the world in chunks (CMapBlockChunkControl /
// CMapStartPointChunkControl) and collected back here before the city is built.
// Original: vtable 0x475e3c, size 0x7878, factory id 1.
// <imports>
import { G } from "../runtime/globals.js";
import { elemPtr, int16, localRef, pack16, rd16s, rd32, ref, uint16, wr16, wr32 } from "../runtime/mem.js";
import { getBlockTypeCount, getBlockTypeHeight, getBlockTypeWidth, stampBlockTypeGrid } from "./cityMap.js";
import { CCityBlock, CControl, CMapBlockChunkControl, CMapStartPointChunkControl, initCityBlock, setClass } from "./classes.ts";
import { clock, crtOperatorDelete, fclose, feof, fopen, fscanf, memmove, srand, strcmp } from "./crt.js";
// </imports>
import type { CWorld } from "./classes.ts";

// A pointer to a 4-byte slot inside a stack-local byte area, used as an fscanf "%d" out-param. The original
// passes word locals that sit 2 bytes apart, and "%d" stores a full dword, so each store overwrites the
// following word. A raw byte view of the frame reproduces that overlap.
function stackDwordRef(frame: Uint8Array, off: number) {
  return {
    get: () => rd32(frame, off),
    set: (v: any) => { wr32(frame, off, v | 0); },
  };
}

// vtable 0x475e3c
export class CMapSetupControl extends CControl {
    // Original: sub_403450 at 0x403450
    getFactoryId() {
      return 1;
    }

    // Original: sub_403457 at 0x403457
    // Execute. The event code is never read.
    onTimerEvent(eventCode: number) {
      srand(this.randomSeed);
      G.data_4a0cbc = this;           // global current map setup control
      return 0;
    }

    // Original: sub_403480 at 0x403480
    // Splits the block records into CMapBlockChunkControl chunks of <= 0x14 and the start points into
    // CMapStartPointChunkControl chunks of <= 0x1e, and issues each chunk to the world.
    onAfterIssue() {
      let start = 0;
      if (this.blockRecordCount > start) {
        do {
          const remaining = this.blockRecordCount - start;
          const blockIdx = start;
          if (remaining > 0x14) {
            let cmd = new CMapBlockChunkControl().initMapBlockChunkControl(elemPtr(this.blockRecords, blockIdx, 6), 0x14);
            this.world.issueCommand(cmd);
            start = (((start + 0x14) << 16) >> 16);
          } else {
            let cmd = new CMapBlockChunkControl().initMapBlockChunkControl(elemPtr(this.blockRecords, start, 6), ((this.blockRecordCount - start) << 16) >> 16);
            this.world.issueCommand(cmd);
            start = this.blockRecordCount;
          }
        } while (this.blockRecordCount > start);
      }
      start = 0;
      if (this.startPointCount <= start) {
        return;                       // the original returns a stale value here
      }
      do {
        const remaining = this.startPointCount - start;
        const pointIdx = start;
        if (remaining > 0x1e) {
          let cmd = new CMapStartPointChunkControl().initMapStartPointChunkControl(elemPtr(this.startPoints, pointIdx, 4), 0x1e);
          this.world.issueCommand(cmd);
          start = (((start + 0x1e) << 16) >> 16);
        } else {
          let cmd = new CMapStartPointChunkControl().initMapStartPointChunkControl(elemPtr(this.startPoints, start, 4), ((this.startPointCount - start) << 16) >> 16);
          this.world.issueCommand(cmd);
          start = this.startPointCount;
        }
      } while (this.startPointCount > start);
      return;                         // the original returns a stale value here (last call's result)
    }

    // Original: sub_403607 at 0x403607
    // count is read as int16.
    /** Appends 6-byte block records to the block array and advances the cursor. */
    appendBlockRecords(records: any, count: number) {
      // UNVERIFIED: the original can overflow blockRecords here (no bound check against 5000 elements).
      memmove(elemPtr(this.blockRecords, this.blockRecordCursor, 6), records, int16(count) * 6);
      this.blockRecordCursor = ((this.blockRecordCursor + int16(count)) << 16) >> 16;
      // UNVERIFIED: the original returns a pointer that has no JS equivalent; not returned. The known caller
      // (via G.data_4a0cbc) discards it.
      return;
    }

    // Original: sub_403640 at 0x403640
    // count is read as int16.
    /** Appends start points; when all received, builds city and queues itself for deletion. */
    appendStartPoints(points: any, count: number) {
      // UNVERIFIED: the original can overflow startPoints here (no bound check against 200 elements).
      memmove(elemPtr(this.startPoints, this.startPointCursor, 4), points, int16(count) << 2);
      this.startPointCursor = ((this.startPointCursor + int16(count)) << 16) >> 16;
      if (this.startPointCursor === this.startPointCount) {
        this.buildCity();
        this.world.addToCategoryList(this, 0xf);
      }
      // the original returns a stale value here
      return;
    }

    // Original: sub_403690 at 0x403690
    /** Allocates the map grid, places start points and creates all city blocks. */
    buildCity() {
      this.world.initMapGrid(this.mapWidth, this.mapHeight);
      this.world.setStartPositions(elemPtr(this.startPoints, 0, 4), this.startPointCount);
      let i = 0;
      if (this.blockRecordCount > i) {
        do {
          if ((i & 0xffff) <= 0x7f) {
            const rec = this.blockRecords[i];
            const packedPos = pack16(rec.field_0x0, rec.field_0x2);
            let block = new CCityBlock();
            block = initCityBlock(block, this.world, packedPos, rec.field_0x4);
            this.world.registerObject(block);
          } else {
            const rec = this.blockRecords[i];
            const packedPos = pack16(rec.field_0x0, rec.field_0x2);
            let cityBlock = new CCityBlock();
            cityBlock = initCityBlock(cityBlock, this.world, packedPos, rec.field_0x4);
            this.world.registerObject(cityBlock);
          }
          i = ((i + 1) << 16) >> 16;
        } while (this.blockRecordCount > i);
      }
      this.world.setAlliedVictoryMode(this.alliedVictoryMode);
      this.world.setStartingMoney(this.startingMoney);
      this.world.startWorldTimers();
      this.world.markMapLoaded();
      // the original returns a stale value here
      return;
    }

    // Original: sub_4037b6 at 0x4037b6
    // Returns 1 on success, 0 on any failure (failure paths leave the file open and the grid unfreed, as the original).
    /** Parses the map text file (XDIM/YDIM, blocks, start points); returns 1 on success. */
    loadMapFile(fileName: any) {
      const keyword = new Int8Array(0x18); // char[24]
      const keyword2 = new Int8Array(0x16); // char[22]
      // Words x (off 0), y (off 2), type (off 4), and the low half of the next dword local (off 6), which
      // "%d" into type overwrites.
      // UNVERIFIED: initial stack contents are unknown (taken as 0); they matter only if a "%d" conversion fails.
      const frame = new Uint8Array(8);  // stack bytes; words read with rd16s
      const xRef = stackDwordRef(frame, 0);
      const yRef = stackDwordRef(frame, 2);
      const typeRef = stackDwordRef(frame, 4);

      const file = fopen(fileName, "r");
      this.blockRecordCount = 0;
      if (!file) {
        return 0;
      }
      fscanf(file, "%*[^\n]\n");   // fscanf(fp, "%*[^\n]\n")
      // fscanf(fp, "%20s %d\n", keyword, &x)
      fscanf(file, "%20s %d\n", keyword, xRef);
      // fscanf(fp, "%20s %d\n", keyword2, &y)
      fscanf(file, "%20s %d\n", keyword2, yRef);
      // "XDIM"
      if (strcmp(keyword, "XDIM") !== 0) {
        return 0;
      }
      // "YDIM"
      if (strcmp(keyword2, "YDIM") !== 0) {
        return 0;
      }
      const yDim = rd16s(frame, 2);
      if (rd16s(frame, 0) !== yDim) {
        return 0;
      }
      if (rd16s(frame, 0) < 0x20) {
        return 0;
      }
      if (yDim < 0x20) {
        return 0;
      }
      if (rd16s(frame, 0) > 0xc8) {
        return 0;
      }
      if (yDim > 0xc8) {
        return 0;
      }
      this.mapWidth = rd16s(frame, 0);
      this.mapHeight = rd16s(frame, 2);
      // fscanf(fp, "%20s\n", keyword)
      fscanf(file, "%20s\n", keyword);
      // "BLOCKS"
      if (strcmp(keyword, "BLOCKS") !== 0) {
        return 0;
      }
      // The original has no NULL check after allocating this buffer.
      const cells = new Uint8Array(Math.imul(this.mapHeight, this.mapWidth) >>> 0);
      let i = 0;
      if (Math.imul(this.mapWidth, this.mapHeight) > i) {
        let pos = 0;                  // index into the buffer
        do {
          cells[pos] = 0;
          pos++;
          i++;
        } while (Math.imul(this.mapWidth, this.mapHeight) > i);
      }
      wr16(frame, 0, 0);

      // ---- BLOCKS loop ----
      for (;;) {
        if (rd16s(frame, 0) === -1) {
          break;
        }
        if (feof(file) !== 0) {
          break;
        }
        // fscanf(fp, "%d %d %d\n", &x, &y, &type)
        fscanf(file, "%d %d %d\n", xRef, yRef, typeRef);
        if (rd16s(frame, 0) === -1) {
          break;
        }
        if (int16(getBlockTypeCount()) <= rd16s(frame, 4)) {
          return 0;
        }
        const cellX = rd16s(frame, 0);
        if (cellX < 0) {
          return 0;
        }
        if (rd16s(frame, 2) < 0) {
          return 0;
        }
        let value = cellX + int16(getBlockTypeWidth(rd16s(frame, 4)));
        if (value > this.mapWidth) {
          return 0;
        }
        const ecx2 = rd16s(frame, 2) + int16(getBlockTypeHeight(rd16s(frame, 4)));
        if (ecx2 > this.mapHeight) {
          return 0;
        }
        if (uint16(stampBlockTypeGrid(rd16s(frame, 4), cells, this.mapWidth, this.mapHeight, rd16s(frame, 0), rd16s(frame, 2))) === 0) {
          return 0;
        }
        this.blockRecords[this.blockRecordCount].field_0x0 = rd16s(frame, 0);
        this.blockRecords[this.blockRecordCount].field_0x2 = rd16s(frame, 2);
        this.blockRecords[this.blockRecordCount].field_0x4 = rd16s(frame, 4);
        this.blockRecordCount = ((this.blockRecordCount + 1) << 16) >> 16;
        if (this.blockRecordCount < 0x1388) {
          continue;
        }
        return 0;
      }

      // ---- every grid cell must be covered ----
      i = 0;
      if (this.mapWidth > i) {
        do {
          let value = 0;
          if (this.mapHeight > value) {
            do {
              if (cells[(Math.imul(this.mapWidth, value) + i) | 0] === 0) {
                return 0;
              }
              value++;
            } while (this.mapHeight > value);
          }
          i++;
        } while (this.mapWidth > i);
      }
      // fscanf(fp, "%20s\n", keyword)
      fscanf(file, "%20s\n", keyword);
      // "STARTPOINTS"
      if (strcmp(keyword, "STARTPOINTS") !== 0) {
        return 0;
      }
      wr16(frame, 0, 0);

      // ---- STARTPOINTS loop ----
      for (;;) {
        if (rd16s(frame, 0) === -1) {
          break;
        }
        if (feof(file) !== 0) {
          break;
        }
        // fscanf(fp, "%d %d\n", &x, &y)
        fscanf(file, "%d %d\n", xRef, yRef);
        const cellX = rd16s(frame, 0);
        if (cellX === -1) {
          break;
        }
        if (cellX < 0) {
          return 0;
        }
        const ax2 = rd16s(frame, 2);
        if (ax2 < 0) {
          return 0;
        }
        if (this.mapWidth <= cellX) {
          return 0;
        }
        if (this.mapHeight <= ax2) {
          return 0;
        }
        const cellY = rd16s(frame, 2);
        if (cells[(Math.imul(cellY, this.mapWidth) + cellX) | 0] === 0x52) {
          return 0;
        }
        const cellCode = cells[(Math.imul(cellY, this.mapWidth) + cellX) | 0];
        if (cellCode === 0x46) {
          return 0;
        }
        if (cellCode === 0x53) {
          return 0;
        }
        if (cellCode === 0x47) {
          return 0;
        }
        this.startPoints[this.startPointCount].field_0x0 = cellX;
        this.startPoints[this.startPointCount].field_0x2 = rd16s(frame, 2);
        this.startPointCount = ((this.startPointCount + 1) << 16) >> 16;
        if (this.startPointCount < 0xc8) {
          continue;
        }
        return 0;
      }

      // ---- success check ----
      if (this.startPointCount < 1) {
        return 0;
      }
      crtOperatorDelete(cells);
      fclose(file);
      return 1;
    }

    // Original: sub_403c20 at 0x403c20
    // Write.
    writeToStream(stream: any) {
      stream.writeInt16(this.randomSeed);
      stream.writeInt16(this.mapWidth);
      stream.writeInt16(this.mapHeight);
      stream.writeInt16(this.blockRecordCount);
      stream.writeInt16(this.startPointCount);
      stream.writeInt16(this.alliedVictoryMode);
      stream.writeInt32(this.startingMoney);
      // the original returns a stale value here (last call's result)
      return;
    }

    // Original: sub_403c80 at 0x403c80
    // Read.
    readFromStream(stream: any) {
      stream.readInt16(ref(this, 'field_0x14'));
      stream.readInt16(ref(this, 'field_0x12'));
      stream.readInt16(ref(this, 'field_0x10'));
      stream.readInt16(ref(this, 'field_0x16'));
      stream.readInt16(ref(this, 'field_0x1a'));
      // UNVERIFIED: this stack slot starts with an unknown value in the original (taken as 0); only its low word
      // is read back after the int16 read.
      const modeRef = localRef(0);
      stream.readInt16(modeRef);
      this.alliedVictoryMode = (modeRef.get() << 16) >> 16;
      stream.readInt32(ref(this, 'field_0x7874'));
      // the original returns a stale value here (last call's result)
      return;
    }

    // Original: sub_404af0 at 0x404af0
    /** Returns the map YDIM. */
    getMapHeight() {
      return this.mapHeight;         // the original returns only 16 defined bits
    }

    // Original: sub_404b10 at 0x404b10
    /** Returns the map XDIM. */
    getMapWidth() {
      return this.mapWidth;
    }

    // Original: sub_404b30 at 0x404b30
    /** Returns the number of start points. */
    getStartPointCount() {
      return this.startPointCount;
    }

    // Original: sub_403cf0 at 0x403cf0
    // Default constructor, used by the object factory.
    /** Default constructor (CMapSetupControl). */
    initMapSetupControlDefault(): any {
      this.initFactoryObject();                // CFactoryObject ctor
      setClass(this, CControl);
      setClass(this, CMapSetupControl);
      this.world = 0;
      this.blockRecordCount = 0;
      this.blockRecordCursor = 0;
      this.startPointCount = 0;
      this.startPointCursor = 0;
      this.randomSeed = (((clock() | 0) % 0x8000) << 16) >> 16;
      this.alliedVictoryMode = 0;
      this.startingMoney = 0;
      return this;
    }

    // Original: sub_403d46 at 0x403d46
    // x7874 = starting money, x7870 = allied victory mode.
    /** Constructor (CMapSetupControl). */
    initMapSetupControl(world: CWorld, x7874: number, x7870: number): any {
      this.initFactoryObject();                // CFactoryObject ctor
      setClass(this, CControl);
      setClass(this, CMapSetupControl);
      this.world = world;
      this.blockRecordCount = 0;
      this.blockRecordCursor = 0;
      this.startPointCount = 0;
      this.startPointCursor = 0;
      this.randomSeed = (((clock() | 0) % 0x8000) << 16) >> 16;
      this.alliedVictoryMode = x7870 | 0;
      this.startingMoney = x7874 | 0;
      return this;
    }

}

