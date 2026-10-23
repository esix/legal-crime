// CMapSetupControl — vtable 0x475e3c, base CControl (0x475ec4), size 0x7878 (ControlsCommands.md §2.1).
// Map / city-layout control: parses the map text file, builds the city blocks and start points.
// Helper (not an original function): a pointer to a 4-byte slot inside a stack-local byte area,
// used as an fscanf "%d" out-param (_conventions.md §4 ref semantics). The original passes
// &word locals [ebp-0x36]/[ebp-0x34]/[ebp-0x32] that sit 2 bytes apart, and "%d" stores a full
// dword, so each store overwrites the following word. A raw byte view of the frame (rd32/wr32, §12b)
// reproduces that overlap.
// <imports>
import { G } from "../runtime/globals.js";
import { elemPtr, int16, localRef, pack16, rd16s, rd32, ref, uint16, wr16, wr32 } from "../runtime/mem.js";
import { CCityBlock, CControl, CMapBlockChunkControl, CMapStartPointChunkControl, initCityBlock, setClass } from "./classes.ts";
import { clock, crtOperatorDelete, fclose, feof, fopen, fscanf, memmove, srand, strcmp } from "./crt.js";
import { getBlockTypeCount, getBlockTypeHeight, getBlockTypeWidth, stampBlockTypeGrid } from "./free_41bf1c.js";
// </imports>
import type { CWorld } from "./classes.ts";

function stackDwordRef(frame: Uint8Array, off: number) {
  return {
    get: () => rd32(frame, off),
    set: (v: any) => { wr32(frame, off, v | 0); },
  };
}

// vtable 0x475e3c
export class CMapSetupControl extends CControl {
    // Original: sub_403450 at 0x403450
    // vtable slot +0x50 (type id). No register/stack inputs; plain ret (0x403456). ecx param per §7a Q1 (vtable slot; unused).
    getFactoryId() {
      return 1;                       // al-only return (upper eax bits are the caller's)
    }

    // Original: sub_403457 at 0x403457
    // vtable slot +0x2c (Execute); thiscall (this, s0), ret 4 (0x40347b). s0 is never read.
    onTimerEvent(eventCode: number) {
      srand(this.randomSeed);
      G.data_4a0cbc = this;           // mov dword [0x4a0cbc], this
      return 0;
    }

    // Original: sub_403480 at 0x403480
    // thiscall (this) only; plain ret (0x403554). Splits the block records (+0x1e) into CMapBlockChunkControl
    // chunks of <= 0x14 and the start points (+0x754e) into CMapStartPointChunkControl chunks of <= 0x1e, and hands
    // each chunk to the world (sub_43b297).
    onAfterIssue() {
      let start = 0;                     // upper half of ebx stays 0; only bx changes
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
        return;                       // 0x40354e..0x403554 — eax not set here: original returns stale eax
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
      return;                         // 0x40354e..0x403554 — eax not set here: original returns stale eax (last call's result)
    }

    // Original: sub_403607 at 0x403607
    // vtable slot +0x74 (append block records); thiscall (this, s0 = src records, s1 = count read as word), ret 8 (0x40363b).
    /** Appends 6-byte block records to the block array and advances the cursor. */
    appendBlockRecords(records: any, count: number) {
      // eax *= 6
      // push movsx(word [this+0x18])*6 + this + 0x1e (dst)
      // dst = pointer to element [this+0x18] of the +0x1e record array (stride 6 @0x40361e..0x403621) → ElemPtr.
      // UNVERIFIED: original can overflow blockRecords (+0x1e) here (no bound check against 5000 elements; X8).
      memmove(elemPtr(this.blockRecords, this.blockRecordCursor, 6), records, int16(count) * 6);
      this.blockRecordCursor = ((this.blockRecordCursor + int16(count)) << 16) >> 16;
      // a pointer value that
      // has no JS equivalent; not returned. UNVERIFIED: not representable. The known caller sub_403f00 (@0x403f1c, via
      // the global 0x4a0cbc) discards it (0x403f1f: mov eax, 0x1).
      return;
    }

    // Original: sub_403640 at 0x403640
    // vtable slot +0x78 (append start points); thiscall (this, s0 = src points, s1 = count read as word), ret 8 (0x40368c).
    /** Appends start points; when all received, builds city and queues itself for deletion. */
    appendStartPoints(points: any, count: number) {
      // push this + 4*movsx(word [this+0x1c]) + 0x754e (dst)
      // dst = pointer to element [this+0x1c] of the +0x754e start-point array (stride 4 @0x403655) → ElemPtr.
      // UNVERIFIED: original can overflow startPoints (+0x754e) here (no bound check against 200 elements; X8).
      memmove(elemPtr(this.startPoints, this.startPointCursor, 4), points, int16(count) << 2);
      this.startPointCursor = ((this.startPointCursor + int16(count)) << 16) >> 16;
      if (this.startPointCursor === this.startPointCount) {
        this.buildCity();
        this.world.addToCategoryList(this, 0xf);
      }
      // eax not set by this function: original returns stale eax
      return;
    }

    // Original: sub_403690 at 0x403690
    // vtable slot +0x6c (build the city from the records); thiscall (this) only; plain ret (0x403707).
    /** Allocates the map grid, places start points and creates all city blocks. */
    buildCity() {
      // (argument-widening pushes of int16 fields; sub_43a873 reads words [ebp+0x8] @0x43a882 and [ebp+0xc] @0x43a87e — X1 narrow)
      this.world.initMapGrid(this.mapWidth, this.mapHeight);
      // (sub_43bd80 reads the count as movsx word [ebp+0xc] — X1 narrow). &this->+0x754e = pointer to element 0 of
      // the embedded 4-byte record array: elemPtr.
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
      // eax not set by this function (holds sub_43b210's eax): original returns stale eax
      return;
    }

    // Original: sub_4037b6 at 0x4037b6
    // vtable slot +0x70 (parse the map text file); thiscall (this, s0 = file name), ret 4 (0x403a54 / 0x403c1a).
    // Returns 1 on success, 0 on any failure (failure paths leave the file open and the grid unfreed, as the original).
    /** Parses the map text file (XDIM/YDIM, blocks, start points); returns 1 on success. */
    loadMapFile(fileName: any) {
      const keyword = new Int8Array(0x18); // char [ebp-0x64] (24 bytes, up to [ebp-0x4c])
      const keyword2 = new Int8Array(0x16); // char [ebp-0x4c] (22 bytes, up to [ebp-0x36])
      // Stack bytes [ebp-0x36]..[ebp-0x2f]: words [ebp-0x36] (off 0), [ebp-0x34] (off 2), [ebp-0x32] (off 4),
      // and the low half of dword local [ebp-0x30] (off 6), which "%d" into [ebp-0x32] overwrites.
      // UNVERIFIED: initial stack contents are unknown (taken as 0); they matter only if a "%d" conversion fails.
      const frame = new Uint8Array(8);  // stack bytes [ebp-0x36]..[ebp-0x2f]; words read with rd16s
      const xRef = stackDwordRef(frame, 0);
      const yRef = stackDwordRef(frame, 2);
      const typeRef = stackDwordRef(frame, 4);

      const file = fopen(fileName, 0x475df0);
      this.blockRecordCount = 0;
      if (!file) {
        return 0;
      }
      fscanf(file, 0x475e05);   // fscanf(fp, "%*[^\n]\n")
      // fscanf(fp, "%20s %d\n", [ebp-0x64], &[ebp-0x36])
      fscanf(file, 0x475dfc, keyword, xRef);
      // fscanf(fp, "%20s %d\n", [ebp-0x4c], &[ebp-0x34])
      fscanf(file, 0x475dfc, keyword2, yRef);
      // strcmp([ebp-0x64], "XDIM" @0x475df7)
      if (strcmp(keyword, 0x475df7) !== 0) {
        return 0;
      }
      // strcmp([ebp-0x4c], "YDIM" @0x475df2)
      if (strcmp(keyword2, 0x475df2) !== 0) {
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
      // fscanf(fp, "%20s\n", [ebp-0x64])
      fscanf(file, 0x475e14, keyword);
      // strcmp([ebp-0x64], "BLOCKS" @0x475e0d)
      if (strcmp(keyword, 0x475e0d) !== 0) {
        return 0;
      }
      // mul edi, low 32 bits
      // operator new(n) @0x4038e7: raw buffer. The original has no NULL check after it (0x4038ec: mov esi, eax).
      const cells = new Uint8Array(Math.imul(this.mapHeight, this.mapWidth) >>> 0);
      let i = 0;
      if (Math.imul(this.mapWidth, this.mapHeight) > i) {
        let pos = 0;                  // index into the buffer
        do {
          cells[pos] = 0;
          pos++;
          i++;
          // imul movsx [+0x12], movsx [+0x10]
        } while (Math.imul(this.mapWidth, this.mapHeight) > i);
      }
      wr16(frame, 0, 0);

      // ---- BLOCKS loop (0x40394b) ----
      for (;;) {
        if (rd16s(frame, 0) === -1) {
          break;
        }
        if (feof(file) !== 0) {
          break;                      // falls through to 0x403969
        }
        // fscanf(fp, "%d %d %d\n", &[ebp-0x36], &[ebp-0x34], &[ebp-0x32])
        fscanf(file, 0x475e26, xRef, yRef, typeRef);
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
        // saved by push/pop around the call
        // call sub_4207e0 (reads word [ebp+8] @0x4207e3 — X1 narrow); cwde; edx += eax
        let value = cellX + int16(getBlockTypeWidth(rd16s(frame, 4)));
        if (value > this.mapWidth) {
          return 0;
        }
        // call sub_4207f3 (reads word [ebp+8] @0x4207f6 — X1 narrow); cwde; ecx += eax
        const ecx2 = rd16s(frame, 2) + int16(getBlockTypeHeight(rd16s(frame, 4)));
        if (ecx2 > this.mapHeight) {
          return 0;
        }
        // cdecl, 6 slots, add esp,0x18
        // sub_420806 reads s0/s2/s4/s5 as words (0x42083d, 0x42082f, 0x420836, 0x42082b) and never reads s3 — X1 narrow.
        if (uint16(stampBlockTypeGrid(rd16s(frame, 4), cells, this.mapWidth, this.mapHeight, rd16s(frame, 0), rd16s(frame, 2))) === 0) {
          return 0;
        }
        // idx = movsx word [this+0x16]
        this.blockRecords[this.blockRecordCount].field_0x0 = rd16s(frame, 0);
        this.blockRecords[this.blockRecordCount].field_0x2 = rd16s(frame, 2);
        this.blockRecords[this.blockRecordCount].field_0x4 = rd16s(frame, 4);
        this.blockRecordCount = ((this.blockRecordCount + 1) << 16) >> 16;
        if (this.blockRecordCount < 0x1388) {
          continue;
        }
        return 0;
      }

      // ---- 0x403969: every grid cell must be covered ----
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
      // fscanf(fp, "%20s\n", [ebp-0x64])
      fscanf(file, 0x475e14, keyword);
      // strcmp([ebp-0x64], "STARTPOINTS" @0x475e1a)
      if (strcmp(keyword, 0x475e1a) !== 0) {
        return 0;
      }
      wr16(frame, 0, 0);

      // ---- STARTPOINTS loop (0x403a0c) ----
      for (;;) {
        if (rd16s(frame, 0) === -1) {
          break;
        }
        if (feof(file) !== 0) {
          break;                      // falls through to 0x403a2a
        }
        // fscanf(fp, "%d %d\n", &[ebp-0x36], &[ebp-0x34])
        fscanf(file, 0x475e30, xRef, yRef);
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
        return 0;                     // falls into 0x403c12
      }

      // ---- 0x403a2a: success check ----
      if (this.startPointCount < 1) {
        return 0;
      }
      crtOperatorDelete(cells);
      fclose(file);
      return 1;
    }

    // Original: sub_403c20 at 0x403c20
    // vtable slot +0x4c (Write); thiscall (this, s0 = stream), ret 4 (0x403c79).
    // Stream slot +0x0c writes an int16, slot +0x10 an int32 (ControlsCommands.md §2.1 +0x7870/+0x7874).
    writeToStream(stream: any) {
      // Argument-widening pushes of int16 fields (layout tags i32-arg) — X1 narrow values.
      stream.writeInt16(this.randomSeed);
      stream.writeInt16(this.mapWidth);
      stream.writeInt16(this.mapHeight);
      stream.writeInt16(this.blockRecordCount);
      stream.writeInt16(this.startPointCount);
      stream.writeInt16(this.alliedVictoryMode);
      stream.writeInt32(this.startingMoney);
      // eax not set by this function (holds the last stream call's eax): original returns stale eax
      return;
    }

    // Original: sub_403c80 at 0x403c80
    // vtable slot +0x48 (Read); thiscall (this, s0 = stream), ret 4 (0x403cea).
    // Stream slot +0x10 reads an int16 into *ptr, slot +0x14 an int32 (ControlsCommands.md §2.1).
    readFromStream(stream: any) {
      stream.readInt16(ref(this, 'field_0x14'));
      stream.readInt16(ref(this, 'field_0x12'));
      stream.readInt16(ref(this, 'field_0x10'));
      stream.readInt16(ref(this, 'field_0x16'));
      stream.readInt16(ref(this, 'field_0x1a'));
      // [ebp-0x4]: dword stack slot reserved by `push eax` at 0x403c83 (initially the caller's eax).
      // UNVERIFIED: initial content unknown (taken as 0); only its low word is read back after the int16 read.
      const modeRef = localRef(0);
      stream.readInt16(modeRef);
      this.alliedVictoryMode = (modeRef.get() << 16) >> 16;
      stream.readInt32(ref(this, 'field_0x7874'));
      // eax not set by this function (holds the last stream call's eax): original returns stale eax
      return;
    }

    // Original: sub_404af0 at 0x404af0
    // vtable slot +0x7c; thiscall (this) only; plain ret (0x404b01).
    /** Returns the map YDIM (+0x10). */
    getMapHeight() {
      return this.mapHeight;         // ax-only return (upper eax = this's upper half)
    }

    // Original: sub_404b10 at 0x404b10
    // vtable slot +0x80; thiscall (this) only; plain ret (0x404b21).
    /** Returns the map XDIM (+0x12). */
    getMapWidth() {
      return this.mapWidth;         // ax-only return
    }

    // Original: sub_404b30 at 0x404b30
    // vtable slot +0x84; thiscall (this) only; plain ret (0x404b41).
    /** Returns the number of start points (+0x1a). */
    getStartPointCount() {
      return this.startPointCount;         // ax-only return
    }

    // Original: sub_403cf0 at 0x403cf0
    // default ctor (factory); thiscall (this) only; plain ret (0x403d45).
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
    // ctor; thiscall (this, s0 = world, s1 = -> +0x7874, s2 = -> +0x7870), ret 0xc (0x403d9e).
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

