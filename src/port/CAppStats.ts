// Per-player history for the statistics graphs: player names, player pointers and three int32[20][31]
// sample tables (cash, unit count, net income). Embedded in CApp as `stats`.
// Original: size 0x1f18, no vtable.
// <imports>
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { idiv32 } from "../runtime/mem.ts";
import { cString } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { LIST_OP, UNIT_TYPE, WORLD_LIST } from "./ids.ts";
import { TEXT_GROUP } from "./textGroups.ts";
// </imports>
import type { CLocalPlayer, CPlayer, CWorld } from "./classes.ts";

/** The two header counters of getCounter that callers read. */
export const STATS_COUNTER = {
    /** The number of tracked players. */
    PLAYER_COUNT: 0,
    /** The current sample column: the number of samples recorded per player. */
    SAMPLE_COLUMN: 1,
};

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
          // Original bug: an index outside 0..4 reads into the preceding table or past the end of the struct in
          // the original; here it throws. No caller passes one.
          throw new Error('CAppStats.getCounter: index ' + index + ' outside the five counters (playerCount .. lastSampleTick)');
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
    initStats(): this {
      this.resetStats();
      return this;
    }

    // Original: sub_460b36 at 0x460b36
    // Returns the tick count it stored.
    /** Clears all sample tables, players and names, resets counters and the sample timer. */
    resetStats() {
      // The original steps byte offsets (0x7c per row, 4 per column) through the three int32[20][31] tables, with
      // separate indices for players and the char[0x15] names; all of them advance one row per pass.
      for (let row = 0; row < 20; row++) {
        for (let col = 0; col < 31; col++) {
          this.cashHistory[row][col] = 0;
          this.unitCountHistory[row][col] = 0;
          this.incomeHistory[row][col] = 0;
        }
        // sentinel -1 in a pointer slot (not NULL)
        this.players[row] = -1;
        const emptyName = G.stringTable.getString(TEXT_GROUP.APP_STATS, 0);   // "Unknown"
        this.playerNames[row] = cString(emptyName);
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
    recordSamples(world: CWorld | 0) {
      if (world === 0) {
        return; // the original returns a stale value here
      }
      if (world.getLocalPlayer() === 0) {
        return;
      }
      const playerList = world.getCategoryList(WORLD_LIST.PLAYERS);
      let playerObj: CPlayer | 0;
      if (this.playerCount === 0) {
        const phase = world.getSyncPhase();
        if (((phase << 24) >> 24) < 2) {
          return;
        }
        this.playerCount = 1;
        this.players[0] = world.getLocalPlayer();
        const localPlayer = world.getLocalPlayer() as CLocalPlayer;
        const name0 = localPlayer.getName();
        this.playerNames[0] = cString(name0);
        playerObj = playerList.seek(LIST_OP.FIRST, 0);
        if (playerObj !== 0) {
          do {
            if (this.players[0] !== playerObj) {
              this.players[this.playerCount] = playerObj;
              const name = playerObj.getName();
              this.playerNames[this.playerCount] = cString(name);
              this.playerCount = (this.playerCount + 1) | 0;
            }
            playerObj = playerList.seek(LIST_OP.NEXT, 0);
          } while (playerObj !== 0);
        }
      }
      // GetTickCount is unsigned, but the original compares as signed 32-bit
      if (!((readTickCount() | 0) > ((this.lastSampleTick + 0x7530) | 0))) {
        return;
      }
      this.lastSampleTick = readTickCount() | 0;
      if (this.sampleColumn > 0x1e) {
        // All 31 columns are used: average each pair of columns into the first 15, move column 30 to 15 and clear
        // the rest. (The original steps byte offsets; the row loop tests playerCount * 0x7c > row * 0x7c.)
        if (this.playerCount > 0) {
          let row = 0;
          do {
            for (let dst = 0; dst < 15; dst++) {
              const src = dst * 2;
              let value = (this.cashHistory[row][src] + this.cashHistory[row][src + 1]) | 0;
              value = ((value - (value >> 31)) | 0) >> 1;   // / 2, toward zero
              this.cashHistory[row][dst] = value;
              value = (this.unitCountHistory[row][src] + this.unitCountHistory[row][src + 1]) | 0;
              value = ((value - (value >> 31)) | 0) >> 1;
              this.unitCountHistory[row][dst] = value;
              value = (this.incomeHistory[row][src] + this.incomeHistory[row][src + 1]) | 0;
              value = ((value - (value >> 31)) | 0) >> 1;
              this.incomeHistory[row][dst] = value;
            }
            this.cashHistory[row][15] = this.cashHistory[row][30];
            this.unitCountHistory[row][15] = this.unitCountHistory[row][30];
            this.incomeHistory[row][15] = this.incomeHistory[row][30];
            for (let col = 16; col < 31; col++) {
              this.cashHistory[row][col] = 0;
              this.unitCountHistory[row][col] = 0;
              this.incomeHistory[row][col] = 0;
            }
            row = (row + 1) | 0;
          } while (this.playerCount > row);
        }
        this.columnSamples = this.samplesPerColumn;
        this.samplesPerColumn = this.samplesPerColumn << 1;
        this.sampleColumn = 0xf;
      }
      // Sample each tracked player (row = index into players; the original steps a row byte offset and the index
      // together).
      if (this.playerCount > 0) {
        let row = 0;
        do {
          playerObj = playerList.seek(LIST_OP.FIRST, 0);
          if (playerObj !== 0 && this.players[row] !== playerObj) {
            for (;;) {
              playerObj = playerList.seek(LIST_OP.NEXT, 0);
              if (playerObj === 0) break;
              if (this.players[row] === playerObj) break;
            }
          }
          let unitCount = 0;
          const unitList = world.getCategoryList(WORLD_LIST.CHARACTERS);
          let unit = unitList.seek(LIST_OP.FIRST, 0);
          while (unit !== 0) {
            if (unit.getOwner() === playerObj) {
              if (unit.getUnitType() !== UNIT_TYPE.COLLECTOR) {
                unitCount = (unitCount + 1) | 0;
              }
            }
            unit = unitList.seek(LIST_OP.NEXT, 0);
          }
          // Original bug: if the player search above ended with playerObj = 0, the original calls through a NULL
          // object below; ported literally (the JS access throws).
          const player = playerObj as CPlayer;
          if (this.columnSamples === 0) {
            let value = player.getCash();
            this.cashHistory[row][this.sampleColumn] = value | 0;
            value = player.getNetIncome();
            this.incomeHistory[row][this.sampleColumn] = value | 0;
            this.unitCountHistory[row][this.sampleColumn] = unitCount;
          } else {
            // running average: (sample + samples * stored) / (samples + 1)
            let value = player.getCash();
            let samples = this.columnSamples;
            let col = this.sampleColumn;
            value = (value + Math.imul(samples, this.cashHistory[row][col])) | 0;
            this.cashHistory[row][col] = idiv32(value, (samples + 1) | 0, 0x460f66);
            value = player.getNetIncome();
            samples = this.columnSamples;
            col = this.sampleColumn;
            value = (value + Math.imul(samples, this.incomeHistory[row][col])) | 0;
            this.incomeHistory[row][col] = idiv32(value, (samples + 1) | 0, 0x460f8c);
            const prevSamples = this.columnSamples;
            col = this.sampleColumn;
            value = (Math.imul(prevSamples, this.unitCountHistory[row][col]) + unitCount) | 0;
            this.unitCountHistory[row][col] = idiv32(value, (prevSamples + 1) | 0, 0x460fab);
          }
          row = (row + 1) | 0;
        } while (this.playerCount > row);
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

