// Per-player history for the statistics graphs: player names, player pointers and three int32[20][31]
// sample tables (cash, unit count, net income). Embedded in CApp as `stats`.
// Original: size 0x1f18, no vtable.
// <imports>
import { G } from "../runtime/globals.ts";
import { int8 } from "../runtime/mem.ts";
import { cString } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { LIST_OP, UNIT_TYPE, WORLD_LIST } from "./ids.ts";
import { TEXT_GROUP } from "./textGroups.ts";
// </imports>
import type { CLocalPlayer, CObList, CPlayer, CWorld } from "./classes.ts";

/** The two header counters of getCounter that callers read. */
export const STATS_COUNTER = {
    /** The number of tracked players. */
    PLAYER_COUNT: 0,
    /** The current sample column: the number of samples recorded per player. */
    SAMPLE_COLUMN: 1,
};

export class CAppStats {
    playerNames: string[] = new Array(20).fill("");                            // +0x00 int8[20][21]
    // -1 marks a cleared slot
    players: (CPlayer | 0 | -1)[] = new Array(20).fill(0);                     // +0x1a4 ptr[20]
    cashHistory = Array.from({ length: 20 }, () => new Int32Array(31));        // +0x1f4 int32[20][31]
    incomeHistory = Array.from({ length: 20 }, () => new Int32Array(31));      // +0xba4 int32[20][31]
    unitCountHistory = Array.from({ length: 20 }, () => new Int32Array(31));   // +0x1554 int32[20][31]
    playerCount = 0;                                                           // +0x1f04
    sampleColumn = 0;                                                          // +0x1f08
    samplesPerColumn = 0;                                                      // +0x1f0c
    columnSamples = 0;                                                         // +0x1f10
    lastSampleTick = 0;                                                        // +0x1f14

    // Original: sub_460b20 at 0x460b20
    /** Constructor (CAppStats): resets all history tables. */
    initStats(): this {
        this.resetStats();
        return this;
    }

    // Original: sub_43ddf0 at 0x43ddf0
    /**
     * Returns header counter k (0 = tracked player count, 1 = current sample column, ...).
     *
     * The original indexes the five consecutive counter dwords without a bound check. All callers pass 0 or 1.
     */
    getCounter(index: number) {
        switch (index) {
            case 0: return this.playerCount;
            case 1: return this.sampleColumn;
            case 2: return this.samplesPerColumn;
            case 3: return this.columnSamples;
            case 4: return this.lastSampleTick;
            default:
                // Original bug: an index outside 0..4 reads into the preceding table or past the end of the struct in
                // the original; here it throws. No caller passes one.
                throw new Error("CAppStats.getCounter: index " + index + " outside the five counters (playerCount .. lastSampleTick)");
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

    // Original: sub_460b36 at 0x460b36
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
    }

    // Original: sub_460be4 at 0x460be4
    /** Registers players once, then every 30 s samples cash, income and units, compacting when full. */
    recordSamples(world: CWorld | 0) {
        if (world === 0) {
            return;
        }
        if (world.getLocalPlayer() === 0) {
            return;
        }
        const playerList = world.getCategoryList(WORLD_LIST.PLAYERS);
        let playerObj: CPlayer | 0;
        if (this.playerCount === 0) {
            const phase = world.getSyncPhase();
            if (int8(phase) < 2) {
                return;
            }
            this.playerCount = 1;
            this.players[0] = world.getLocalPlayer();
            const localPlayer = world.getLocalPlayer() as CLocalPlayer;
            const name0 = localPlayer.getName();
            this.playerNames[0] = cString(name0);
            for (playerObj = playerList.seek(LIST_OP.FIRST, 0); playerObj !== 0;
                playerObj = playerList.seek(LIST_OP.NEXT, 0)) {
                if (this.players[0] !== playerObj) {
                    this.players[this.playerCount] = playerObj;
                    const name = playerObj.getName();
                    this.playerNames[this.playerCount] = cString(name);
                    this.playerCount = (this.playerCount + 1) | 0;
                }
            }
        }
        // GetTickCount is unsigned, but the original compares as signed 32-bit
        if ((readTickCount() | 0) <= ((this.lastSampleTick + 30000) | 0)) {
            return;
        }
        this.lastSampleTick = readTickCount() | 0;
        if (this.sampleColumn > 30) {
            compactHistoryColumns(this);
        }
        // Sample each tracked player (row = index into players; the original steps a row byte offset and the index
        // together).
        if (this.playerCount > 0) {
            sampleTrackedPlayers(this, world, playerList);
        }
        this.columnSamples = (this.columnSamples + 1) | 0;
        if (this.columnSamples >= this.samplesPerColumn) {
            this.sampleColumn = (this.sampleColumn + 1) | 0;
            this.columnSamples = 0;
        }
    }

    // Original: sub_43dec0 at 0x43dec0
    /** Returns the player pointer at slot index of the players array. */
    getPlayer(index: number) {
        return this.players[index];
    }
}

/**
 * Compacts the history to half resolution once all 31 columns are used: each pair of columns is averaged into the first
 * 15, column 30 moves to 15 and the rest is cleared.
 *
 * Split from: CAppStats.recordSamples (sub_460be4).
 */
function compactHistoryColumns(stats: CAppStats) {
    // All 31 columns are used: average each pair of columns into the first 15, move column 30 to 15 and clear
    // the rest. (The original steps byte offsets; the row loop tests playerCount * 0x7c > row * 0x7c.)
    if (stats.playerCount > 0) {
        let row = 0;
        do {
            for (let dst = 0; dst < 15; dst++) {
                const src = dst * 2;
                let value = (stats.cashHistory[row][src] + stats.cashHistory[row][src + 1]) | 0;
                value = (value / 2) | 0;
                stats.cashHistory[row][dst] = value;
                value = (stats.unitCountHistory[row][src] + stats.unitCountHistory[row][src + 1]) | 0;
                value = (value / 2) | 0;
                stats.unitCountHistory[row][dst] = value;
                value = (stats.incomeHistory[row][src] + stats.incomeHistory[row][src + 1]) | 0;
                value = (value / 2) | 0;
                stats.incomeHistory[row][dst] = value;
            }
            stats.cashHistory[row][15] = stats.cashHistory[row][30];
            stats.unitCountHistory[row][15] = stats.unitCountHistory[row][30];
            stats.incomeHistory[row][15] = stats.incomeHistory[row][30];
            for (let col = 16; col < 31; col++) {
                stats.cashHistory[row][col] = 0;
                stats.unitCountHistory[row][col] = 0;
                stats.incomeHistory[row][col] = 0;
            }
            row = (row + 1) | 0;
        } while (stats.playerCount > row);
    }
    stats.columnSamples = stats.samplesPerColumn;
    stats.samplesPerColumn = stats.samplesPerColumn << 1;
    stats.sampleColumn = 15;
}

/**
 * Records one sample of every tracked player into the current column (a running average over the column's samples).
 *
 * Split from: CAppStats.recordSamples (sub_460be4).
 */
function sampleTrackedPlayers(stats: CAppStats, world: CWorld, playerList: CObList<CPlayer>) {
    let playerObj: CPlayer | 0;
    let row = 0;
    do {
        playerObj = playerList.seek(LIST_OP.FIRST, 0);
        if (playerObj !== 0 && stats.players[row] !== playerObj) {
            for (;;) {
                playerObj = playerList.seek(LIST_OP.NEXT, 0);
                if (playerObj === 0) break;
                if (stats.players[row] === playerObj) break;
            }
        }
        let unitCount = 0;
        const unitList = world.getCategoryList(WORLD_LIST.CHARACTERS);
        let unit = unitList.seek(LIST_OP.FIRST, 0);
        while (unit !== 0) {
            if (unit.getOwner() === playerObj && unit.getUnitType() !== UNIT_TYPE.COLLECTOR) {
                unitCount = (unitCount + 1) | 0;
            }
            unit = unitList.seek(LIST_OP.NEXT, 0);
        }
        // Original bug: if the player search above ended with playerObj = 0, the original calls through a NULL
        // object below; ported literally (the JS access throws).
        const player = playerObj as CPlayer;
        if (stats.columnSamples === 0) {
            let value = player.getCash();
            stats.cashHistory[row][stats.sampleColumn] = value | 0;
            value = player.getNetIncome();
            stats.incomeHistory[row][stats.sampleColumn] = value | 0;
            stats.unitCountHistory[row][stats.sampleColumn] = unitCount;
        } else {
            // running average: (sample + samples * stored) / (samples + 1)
            let value = player.getCash();
            let samples = stats.columnSamples;
            let col = stats.sampleColumn;
            value = (value + Math.imul(samples, stats.cashHistory[row][col])) | 0;
            stats.cashHistory[row][col] = (value / ((samples + 1) | 0)) | 0;
            value = player.getNetIncome();
            samples = stats.columnSamples;
            col = stats.sampleColumn;
            value = (value + Math.imul(samples, stats.incomeHistory[row][col])) | 0;
            stats.incomeHistory[row][col] = (value / ((samples + 1) | 0)) | 0;
            const prevSamples = stats.columnSamples;
            col = stats.sampleColumn;
            value = (Math.imul(prevSamples, stats.unitCountHistory[row][col]) + unitCount) | 0;
            stats.unitCountHistory[row][col] = (value / ((prevSamples + 1) | 0)) | 0;
        }
        row = (row + 1) | 0;
    } while (stats.playerCount > row);
}

