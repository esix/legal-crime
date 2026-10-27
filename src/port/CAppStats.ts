// Per-player history for the statistics graphs: player names, player pointers and three int32[20][31]
// sample tables (cash, unit count, net income). Embedded in CApp as `stats`.
// Original: size 0x1f18, no vtable.
// <imports>
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { idiv32 } from "../runtime/mem.ts";
import { cString } from "./crt.js";
import { readTickCount } from "./gameTime.js";
// </imports>
import type { CPlayer } from "./classes.ts";

export class CAppStats {
    declare playerNames: string[];
    declare players: (CPlayer | 0 | -1)[];   // -1 marks a cleared slot
    declare cashHistory: Int32Array[];
    declare incomeHistory: Int32Array[];
    declare unitCountHistory: Int32Array[];
    declare playerCount: number;
    declare sampleColumn: number;
    declare samplesPerColumn: number;
    declare columnSamples: number;
    declare lastSampleTick: number;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_43ddf0 at 0x43ddf0
    // The original indexes the five consecutive counter dwords without a bound check. All callers pass 0 or 1.
    /** Returns header counter k (0 = tracked player count, 1 = current sample column, ...). */
    getCounter(index: number) {
      switch (index) {
        case 0: return this.playerCount;   // +0x1f04
        case 1: return this.sampleColumn;   // +0x1f08
        case 2: return this.samplesPerColumn;   // +0x1f0c
        case 3: return this.columnSamples;   // +0x1f10
        case 4: return this.lastSampleTick;   // +0x1f14
        default:
          // UNVERIFIED: an index outside 0..4 reads into the preceding table or past the end of the struct in
          // the original; no caller passes one.
          throw new Error('UNVERIFIED sub_43ddf0: index ' + index + ' outside the +0x1f04..+0x1f14 dwords');
      }
    }

    // Original: sub_43de10 at 0x43de10
    /** Returns the recorded net-income sample for a player at a history column. */
    getIncomeSample(playerIndex: number, sampleIndex: number) {
      return this.incomeHistory[playerIndex][sampleIndex];
    }

    // Original: sub_43de40 at 0x43de40
    /** Returns the recorded cash sample for a player at a history column. */
    getCashSample(playerIndex: number, sampleIndex: number) {
      return this.cashHistory[playerIndex][sampleIndex];
    }

    // Original: sub_43de70 at 0x43de70
    /** Returns the recorded unit-count sample for a player at a history column. */
    getUnitCountSample(playerIndex: number, sampleIndex: number) {
      return this.unitCountHistory[playerIndex][sampleIndex];
    }

    // Original: sub_43dea0 at 0x43dea0
    /** Returns the stored name of a tracked player. */
    getPlayerName(playerIndex: number) {
      return this.playerNames[playerIndex];
    }

    // Original: sub_460b20 at 0x460b20
    /** Constructor: resets all history tables; returns this. */
    initStats(): any {
      this.resetStats();
      return this;
    }

    // Original: sub_460b36 at 0x460b36
    // Returns the tick count it stored.
    /** Clears all sample tables, players and names, resets counters and the sample timer. */
    resetStats() {
      let nameIdx = 0;                          // row index of the char[0x15] name table
      let playerIdx = 0;
      let rowOff = 0;                          // row byte offset, step 0x7c
      for (;;) {
        const r = (rowOff / 0x7c) | 0;         // row of the int32[20][31] tables
        let colOff = 0;
        do {
          this.cashHistory[r][colOff >>> 2] = 0;
          this.unitCountHistory[r][colOff >>> 2] = 0;
          this.incomeHistory[r][colOff >>> 2] = 0;
          colOff = (colOff + 4) | 0;
        } while ((colOff >>> 0) < 0x7c);
        // sentinel -1 in a pointer slot (not NULL)
        this.players[playerIdx] = -1;
        const emptyName = G.stringTable.getString(0xf, 0);
        this.playerNames[nameIdx] = cString(emptyName);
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
    /** Registers players once, then every 30 s samples cash, income and units, compacting when full. */
    recordSamples(world: any) {
      if (world === 0) {
        return; // the original returns a stale value here
      }
      if (world.getLocalPlayer() === 0) {
        return;
      }
      const playerList = world.getCategoryList(2);
      let playerObj;
      if (this.playerCount === 0) {
        const phase = world.getSyncPhase();
        if (((phase << 24) >> 24) < 2) {
          return;
        }
        this.playerCount = 1;
        this.players[0] = world.getLocalPlayer();
        const localPlayer = world.getLocalPlayer();
        const name0 = localPlayer.getName();
        this.playerNames[0] = cString(name0);
        playerObj = playerList.seek(4, 0);
        if (playerObj !== 0) {
          do {
            if (this.players[0] !== playerObj) {
              this.players[this.playerCount] = playerObj;
              const name = playerObj.getName();
              this.playerNames[this.playerCount] = cString(name);
              this.playerCount = (this.playerCount + 1) | 0;
            }
            playerObj = playerList.seek(5, 0);
          } while (playerObj !== 0);
        }
      }
      // GetTickCount is unsigned, but the original compares as signed 32-bit
      if (!((readTickCount() | 0) > ((this.lastSampleTick + 0x7530) | 0))) {
        return;
      }
      this.lastSampleTick = readTickCount() | 0;
      if (this.sampleColumn > 0x1e) {
        if (this.playerCount > 0) {
          let rowOff = 0;                   // row byte offset, step 0x7c
          do {
            const r = (rowOff / 0x7c) | 0;  // row
            let srcOff = 0;                 // source column byte offset, step 8
            let dstOff = 0;                    // destination column byte offset, step 4
            do {
              let value = (this.cashHistory[r][srcOff >>> 2] + this.cashHistory[r][(srcOff >>> 2) + 1]) | 0;
              value = ((value - (value >> 31)) | 0) >> 1;
              this.cashHistory[r][dstOff >>> 2] = value;
              value = (this.unitCountHistory[r][srcOff >>> 2] + this.unitCountHistory[r][(srcOff >>> 2) + 1]) | 0;
              value = ((value - (value >> 31)) | 0) >> 1;
              this.unitCountHistory[r][dstOff >>> 2] = value;
              value = (this.incomeHistory[r][srcOff >>> 2] + this.incomeHistory[r][(srcOff >>> 2) + 1]) | 0;
              value = ((value - (value >> 31)) | 0) >> 1;
              this.incomeHistory[r][dstOff >>> 2] = value;
              srcOff = (srcOff + 8) | 0;
              dstOff = (dstOff + 4) | 0;
            } while ((dstOff >>> 0) < 0x3c);
            this.cashHistory[r][15] = this.cashHistory[r][30];
            this.unitCountHistory[r][15] = this.unitCountHistory[r][30];
            this.incomeHistory[r][15] = this.incomeHistory[r][30];
            let colOff = 0x40;
            do {
              this.cashHistory[r][colOff >>> 2] = 0;
              this.unitCountHistory[r][colOff >>> 2] = 0;
              this.incomeHistory[r][colOff >>> 2] = 0;
              colOff = (colOff + 4) | 0;
            } while ((colOff >>> 0) < 0x7c);
            rowOff = (rowOff + 0x7c) | 0;
          } while (Math.imul(this.playerCount, 0x7c) > rowOff);
        }
        this.columnSamples = this.samplesPerColumn;
        this.samplesPerColumn = this.samplesPerColumn << 1;
        this.sampleColumn = 0xf;
      }
      if (this.playerCount > 0) {
        let rowOff = 0;                     // row byte offset, step 0x7c
        let playerIdx = 0;                     // index into players
        do {
          const r = (rowOff / 0x7c) | 0;    // row
          playerObj = playerList.seek(4, 0);
          if (playerObj !== 0 && this.players[playerIdx] !== playerObj) {
            for (;;) {
              playerObj = playerList.seek(5, 0);
              if (playerObj === 0) break;
              if (this.players[playerIdx] === playerObj) break;
            }
          }
          let unitCount = 0;
          const unitList = world.getCategoryList(1);
          let unit = unitList.seek(4, 0);
          while (unit !== 0) {
            if (unit.getOwner() === playerObj) {
              if (unit.getUnitType() !== 7) {
                unitCount = (unitCount + 1) | 0;
              }
            }
            unit = unitList.seek(5, 0);
          }
          // UNVERIFIED: if the player search above ended with playerObj = 0, the original calls through a NULL
          // object below; ported literally (the JS access throws).
          if (this.columnSamples === 0) {
            let value = playerObj.getCash();
            this.cashHistory[r][this.sampleColumn] = value | 0;
            value = playerObj.getNetIncome();
            this.incomeHistory[r][this.sampleColumn] = value | 0;
            this.unitCountHistory[r][this.sampleColumn] = unitCount;
          } else {
            let value = playerObj.getCash();
            let samples = this.columnSamples;
            let col = this.sampleColumn;
            value = (value + Math.imul(samples, this.cashHistory[r][col])) | 0;
            this.cashHistory[r][col] = idiv32(value, (samples + 1) | 0, 0x460f66);
            value = playerObj.getNetIncome();
            samples = this.columnSamples;
            col = this.sampleColumn;
            value = (value + Math.imul(samples, this.incomeHistory[r][col])) | 0;
            this.incomeHistory[r][col] = idiv32(value, (samples + 1) | 0, 0x460f8c);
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
      return; // the original returns a stale value here
    }

    // Original: sub_43dec0 at 0x43dec0
    /** Returns the player pointer at slot index of the players array. */
    getPlayer(index: number) {
      return this.players[index];
    }
}

