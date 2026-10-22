// CAppStats — embedded struct at CApp+0xe8b8, size 0x1f18, no vtable (CApp.md §5).
// Per-player history graphs: player names, player pointers and three int32[20][31] sample tables.
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout } from "../runtime/layouts.js";
import { idiv32 } from "../runtime/mem.js";
import { strcpy } from "./crt.js";
import { readTickCount } from "./free_407e51.js";
// </imports>

// CAppStats has no vtable; its member functions are methods of this class (create one with new CAppStats()).
export class CAppStats {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_43ddf0 at 0x43ddf0
    // __thiscall (ecx = this), 1 stack slot (ret 4). Returns dword [this + 4*k + 0x1f04] (no bound check).
    // The dword sequence at +0x1f04 is playerCount (+0x1f04), sampleColumn (+0x1f08), samplesPerColumn (+0x1f0c), columnSamples (+0x1f10), lastSampleTick (+0x1f14)
    // (CApp.md §5.1). All callers (sub_43ccd0 @0x43d2c6, 0x43d4ff, 0x43d5fb, 0x43d6c5, 0x43d6d7, 0x43d98c,
    // 0x43db3c) push k = 0 or 1.
    /** Returns header counter k (0 = tracked player count, 1 = current sample column, ...). */
    getCounter(index: any): any {
      switch (index) {
        case 0: return this.playerCount;   // +0x1f04
        case 1: return this.sampleColumn;   // +0x1f08
        case 2: return this.samplesPerColumn;   // +0x1f0c
        case 3: return this.columnSamples;   // +0x1f10
        case 4: return this.lastSampleTick;   // +0x1f14
        default:
          // UNVERIFIED: k outside 0..4 reads before +0x1f04 (into the +0x1554 table) or past the end of
          // CAppStats (0x1f18); no caller passes such k (all push 0 or 1).
          throw new Error('UNVERIFIED sub_43ddf0: index ' + index + ' outside the +0x1f04..+0x1f14 dwords');
      }
    }

    // Original: sub_43de10 at 0x43de10
    // __thiscall (ecx = this), 2 stack slots (ret 8): s0 = row i, s1 = column j. Returns +0xba4[i][j].
    /** Returns the recorded net-income sample for a player at a history column. */
    getIncomeSample(playerIndex: any, sampleIndex: any): any {
      return this.incomeHistory[playerIndex][sampleIndex];
    }

    // Original: sub_43de40 at 0x43de40
    // __thiscall (ecx = this), 2 stack slots (ret 8): s0 = row i, s1 = column j. Returns +0x1f4[i][j].
    /** Returns the recorded cash sample for a player at a history column. */
    getCashSample(playerIndex: any, sampleIndex: any): any {
      return this.cashHistory[playerIndex][sampleIndex];
    }

    // Original: sub_43de70 at 0x43de70
    // __thiscall (ecx = this), 2 stack slots (ret 8): s0 = row i, s1 = column j. Returns +0x1554[i][j].
    /** Returns the recorded unit-count sample for a player at a history column. */
    getUnitCountSample(playerIndex: any, sampleIndex: any): any {
      return this.unitCountHistory[playerIndex][sampleIndex];
    }

    // Original: sub_43dea0 at 0x43dea0
    // __thiscall (ecx = this), 1 stack slot (ret 4). Returns this + 0x15*i = &name[i] (char[0x15] row).
    /** Returns the stored name buffer of a tracked player. */
    getPlayerName(playerIndex: any): any {
      return this.playerNames[playerIndex];
    }

    // Original: sub_460b20 at 0x460b20
    // Ctor. __fastcall (ecx = this), plain ret. Returns this.
    /** Constructor: resets all history tables; returns this. */
    initStats(): any {
      this.resetStats();
      return this;
    }

    // Original: sub_460b36 at 0x460b36
    // Reset. __fastcall (ecx = this), plain ret. eax at return = the GetTickCount value (0x460b76).
    /** Clears all sample tables, players and names, resets counters and the sample timer. */
    resetStats(): any {
      let nameIdx: any = 0;                          // row index of the char[0x15] name table
      let playerIdx: any = 0;
      let rowOff: any = 0;                          // row byte offset, step 0x7c
      for (;;) {
        // inner loop, edx = 0..0x78 step 4 (unsigned jb 0x7c), ecx = 0
        const r = (rowOff / 0x7c) | 0;         // row of the int32[20][31] tables (ebx = r*0x7c)
        let colOff: any = 0;
        do {
          this.cashHistory[r][colOff >>> 2] = 0;
          this.unitCountHistory[r][colOff >>> 2] = 0;
          this.incomeHistory[r][colOff >>> 2] = 0;
          colOff = (colOff + 4) | 0;
        } while ((colOff >>> 0) < 0x7c);
        // sentinel -1 in a pointer slot (not NULL)
        this.players[playerIdx] = -1;
        const emptyName = G.data_4a0cc0.getString(0xf, 0);
        strcpy(this.playerNames[nameIdx], emptyName);
        nameIdx = (nameIdx + 1) | 0;
        playerIdx = (playerIdx + 1) | 0;
        rowOff = (rowOff + 0x7c) | 0;
        if ((rowOff >>> 0) >= 0x9b0) break;
      }
      this.playerCount = 0;
      this.sampleColumn = 0;
      this.samplesPerColumn = 1;
      this.columnSamples = 0;
      const tick = readTickCount();
      this.lastSampleTick = tick | 0;
      return tick;
    }

    // Original: sub_460be4 at 0x460be4
    // Update. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = world (CWorld). _abi.json returns "none".
    /** Registers players once, then every 30 s samples cash, income and units, compacting when full. */
    recordSamples(world: any): any {
      if (world === 0) {
        return; // eax not set: original returns caller's stale eax
      }
      if (world.getLocalPlayer() === 0) {
        return; // eax not set by this function on this path (eax = sub_43c184 result 0)
      }
      const playerList = world.getCategoryList(0x2);
      let playerObj: any;
      if (this.playerCount === 0) {
        const phase = world.getSyncPhase();
        if (((phase << 24) >> 24) < 0x2) {
          return; // eax not set by this function on this path (eax = sub_414ba0 result)
        }
        this.playerCount = 1;
        this.players[0] = world.getLocalPlayer();
        const ebx = world.getLocalPlayer();
        const name0 = ebx.getName();
        strcpy(this.playerNames[0], name0);
        playerObj = playerList.seek(0x4, 0x0);
        if (playerObj !== 0) {
          do {
            if (this.players[0] !== playerObj) {
              this.players[this.playerCount] = playerObj;
              const name = playerObj.getName();
              strcpy(this.playerNames[this.playerCount], name);
              this.playerCount = (this.playerCount + 1) | 0;
            }
            playerObj = playerList.seek(0x5, 0x0);
          } while (playerObj !== 0);
        }
      }
      // GetTickCount is unsigned; cmp/jle is a signed 32-bit compare, so the result is read as int32
      if (!((readTickCount() | 0) > ((this.lastSampleTick + 0x7530) | 0))) {
        return; // eax not set by this function on this path (eax = sub_408b87 result)
      }
      this.lastSampleTick = readTickCount() | 0;
      if (this.sampleColumn > 0x1e) {
        if (this.playerCount > 0) {
          let ebx: any = 0;                      // row byte offset, step 0x7c
          do {
            const r = (ebx / 0x7c) | 0;     // row (ebx = r*0x7c)
            let esi: any = 0;                    // source column byte offset, step 8
            let dstOff: any = 0;                    // destination column byte offset, step 4
            do {
              let value: any = (this.cashHistory[r][esi >>> 2] + this.cashHistory[r][(esi >>> 2) + 1]) | 0;
              value = ((value - (value >> 31)) | 0) >> 1;
              this.cashHistory[r][dstOff >>> 2] = value;
              value = (this.unitCountHistory[r][esi >>> 2] + this.unitCountHistory[r][(esi >>> 2) + 1]) | 0;
              value = ((value - (value >> 31)) | 0) >> 1;
              this.unitCountHistory[r][dstOff >>> 2] = value;
              value = (this.incomeHistory[r][esi >>> 2] + this.incomeHistory[r][(esi >>> 2) + 1]) | 0;
              value = ((value - (value >> 31)) | 0) >> 1;
              this.incomeHistory[r][dstOff >>> 2] = value;
              esi = (esi + 8) | 0;
              dstOff = (dstOff + 4) | 0;
            } while ((dstOff >>> 0) < 0x3c);
            this.cashHistory[r][15] = this.cashHistory[r][30];
            this.unitCountHistory[r][15] = this.unitCountHistory[r][30];
            this.incomeHistory[r][15] = this.incomeHistory[r][30];
            let edx: any = 0x40;
            do {
              this.cashHistory[r][edx >>> 2] = 0;
              this.unitCountHistory[r][edx >>> 2] = 0;
              this.incomeHistory[r][edx >>> 2] = 0;
              edx = (edx + 4) | 0;
            } while ((edx >>> 0) < 0x7c);
            ebx = (ebx + 0x7c) | 0;
          } while (Math.imul(this.playerCount, 0x7c) > ebx);
        }
        this.columnSamples = this.samplesPerColumn;
        this.samplesPerColumn = this.samplesPerColumn << 1;
        this.sampleColumn = 0xf;
      }
      if (this.playerCount > 0) {
        let rowOff: any = 0;                     // row byte offset, step 0x7c
        let playerIdx: any = 0;                     // index into players (+0x1a4) (pointer [ebp-0x18], step 4)
        do {
          const r = (rowOff / 0x7c) | 0;    // row (var_1c = r*0x7c)
          playerObj = playerList.seek(0x4, 0x0);
          if (playerObj !== 0 && this.players[playerIdx] !== playerObj) {
            for (;;) {
              playerObj = playerList.seek(0x5, 0x0);
              if (playerObj === 0) break;
              if (this.players[playerIdx] === playerObj) break;
            }
          }
          let unitCount: any = 0;
          const esi = world.getCategoryList(0x1);
          // stack-sharing: its args are the 4 and 0
          // pushed at 0x460ed9 / 0x460ed7 before the sub_43aef0 call
          let ebx: any = esi.seek(0x4, 0x0);
          while (ebx !== 0) {
            if (ebx.getOwner() === playerObj) {
              if (ebx.getUnitType() !== 0x7) {
                unitCount = (unitCount + 1) | 0;
              }
            }
            ebx = esi.seek(0x5, 0x0);
          }
          // UNVERIFIED: if the player search above ended with var_50 = 0, the original calls through a NULL
          // object below (0x460f04 / 0x460f43); ported literally (the JS access throws).
          if (this.columnSamples === 0) {
            let value: any = playerObj.getCash();
            this.cashHistory[r][this.sampleColumn] = value | 0;
            value = playerObj.getNetIncome();
            this.incomeHistory[r][this.sampleColumn] = value | 0;
            this.unitCountHistory[r][this.sampleColumn] = unitCount;
          } else {
            let value: any = playerObj.getCash();
            let edx: any = this.columnSamples;
            let col: any = this.sampleColumn;
            value = (value + Math.imul(edx, this.cashHistory[r][col])) | 0;
            this.cashHistory[r][col] = idiv32(value, (edx + 1) | 0, 0x460f66);
            value = playerObj.getNetIncome();
            edx = this.columnSamples;
            col = this.sampleColumn;
            value = (value + Math.imul(edx, this.incomeHistory[r][col])) | 0;
            this.incomeHistory[r][col] = idiv32(value, (edx + 1) | 0, 0x460f8c);
            const prevSamples = this.columnSamples;
            col = this.sampleColumn;
            value = (Math.imul(prevSamples, this.unitCountHistory[r][col]) + unitCount) | 0;
            this.unitCountHistory[r][col] = idiv32(value, (prevSamples + 1) | 0, 0x460fab);
          }
          rowOff = (rowOff + 0x7c) | 0;
          playerIdx = (playerIdx + 1) | 0;
        } while (Math.imul(this.playerCount, 0x7c) > rowOff);
      }
      this.columnSamples = (this.columnSamples + 1) | 0;
      if (this.columnSamples >= this.samplesPerColumn) {
        this.sampleColumn = (this.sampleColumn + 1) | 0;
        this.columnSamples = 0;
      }
      return; // eax not set: original returns caller's stale eax (0x460d5e..0x460d64: ret 4)
    }

    // Original: sub_43dec0 at 0x43dec0
    // __thiscall (ecx = this), 1 stack slot (ret 4). Returns the player pointer +0x1a4[i].
    /** Returns the player pointer at slot index of the +0x1a4 array. */
    getPlayer(index: any): any {
      return this.players[index];
    }
}

