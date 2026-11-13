// The game rank screen (Pics\GameRank.bmp): five bars ranking the local player against all players by cash,
// net income, units, legal businesses and illegal businesses, plus a close box with hover highlight.
// Original: size 0x1c, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { coverBlit } from "../host/overlay.ts";
import { G } from "../runtime/globals.ts";
import { uint16 } from "../runtime/mem.ts";
import { div, fromDouble, fromInt32, mul, sub } from "../runtime/x87.ts";
import { crtFtol } from "./crt.ts";
import { KIND, LIST_OP, UNIT_TYPE, WORLD_LIST } from "./ids.ts";
import { SOUND } from "./soundIds.ts";
import { appendErrorLog } from "./textLog.ts";
import { Rect } from "./classes.ts";
import type { Surface } from "../host/display.ts";
// </imports>
import type { CBusinessBuilding, CLocalPlayer, CPlayer, CWorld } from "./classes.ts";

// Close box rectangle (exclusive bounds; RECT at 0x48e4dc); its hovered picture is drawn at its left, top.
const CLOSE_BOX = { left: 350, top: 468, right: 450, bottom: 493 };

// The five ranked stats, in bar order: the index of RANK_BARS and rankBarLengths; stat i has its minimum over the
// players in mm[2i] and its maximum in mm[2i + 1] (initGameRank).
const RANK_STAT = { CASH: 0, NET_INCOME: 1, UNITS: 2, LEGAL_BUSINESSES: 3, ILLEGAL_BUSINESSES: 4 };
const RANK_STAT_COUNT = 5;
// The slots of initGameRank's mm array (the minimum and maximum of each stat over the players).
const RANK_MM = {
    CASH_MIN: 0, CASH_MAX: 1, NET_INCOME_MIN: 2, NET_INCOME_MAX: 3, UNITS_MIN: 4, UNITS_MAX: 5,
    LEGAL_MIN: 6, LEGAL_MAX: 7, ILLEGAL_MIN: 8, ILLEGAL_MAX: 9,
};

// The five rank bars (cash, net income, units, legal, illegal businesses): {left, top, right, bottom}.
// Table at 0x48e4ec, 5 entries of 0x10 bytes.
const RANK_BARS = [
    { left: 140, top: 135, right: 190, bottom: 375 },
    { left: 258, top: 135, right: 308, bottom: 375 },
    { left: 376, top: 135, right: 426, bottom: 375 },
    { left: 496, top: 135, right: 546, bottom: 375 },
    { left: 602, top: 135, right: 652, bottom: 375 },
];

export class CRankWindow {
    surface: Surface | 0 = 0;             // +0x00
    hoveredButton = 0;                    // +0x04 -1 none, else the button index
    rankBarLengths = new Int32Array(5);   // +0x08 int32[5]

    // Original: sub_45fd50 at 0x45fd50
    /**
     * Constructor (CRankWindow): computes the local player's rank bar lengths relative to all players' min/max stats.
     *
     * The world is only used here (not stored).
     * Phase 1 scans every live player (WORLD_LIST.PLAYERS) and records the min and max over players of: cash, net
     * income, the count of their units (CHARACTERS) that are not collectors, and the counts of their legal and
     * illegal businesses (BUILDINGS of KIND.BUSINESS). Phase 2 places the local player on each range as a bar length.
     */
    initGameRank(world: CWorld): this {
        this.surface = 0;
        this.hoveredButton = -1;
        // Stat i (RANK_STAT): (min mm[2i], max mm[2i+1]). Int32Array stores truncate to int32.
        const mm = new Int32Array(2 * RANK_STAT_COUNT);
        for (let stat = 0; stat < RANK_STAT_COUNT; stat++) {
            this.rankBarLengths[stat] = 120;
            mm[2 * stat] = 0x7fffffff;
            mm[2 * stat + 1] = 0x80000000 | 0;
        }
        scanStatRanges(this, world, mm);
        setBarLengths(this, world, mm);
        return this;
    }

    // Original: sub_4601c5 at 0x4601c5
    /** Destructor (CRankWindow): clears the GameRank.bmp surface field; called before operator delete. */
    destroyWindow() {
        this.surface = 0;
    }

    // Original: sub_4601e0 at 0x4601e0
    /** Loads the rank bitmap; returns 1 on success, 0 on failure. */
    openWindow(): 0 | 1 {
        const loaded = this.loadSurface();
        return loaded !== 0 ? 1 : 0;   // (the loader returns 0 or 1)
    }

    // Original: sub_460206 at 0x460206
    /**
     * Loads GameRank.bmp; returns 1 or 0.
     *
     * The file is Pics\GameRank.bmp and goes into surface.
     */
    loadSurface(): 0 | 1 {
        const surf = loadPictureSurface("Pics\\GameRank.bmp");
        this.surface = surf;
        if (surf === 0) {
            appendErrorLog("Couldn't load surface", 0);
            return 0;
        }
        return 1;
    }

    // Original: sub_460290 at 0x460290
    /** Blits the rank panel and the five rank bars. */
    drawWindow() {
        const backBuffer = G.app.getBackBuffer();
        // Win32 RECT {left, top, right, bottom}, passed by reference to drawSurface.
        const srcRect = new Rect();
        srcRect.left = 0;
        srcRect.top = 0;
        srcRect.right = 600;
        srcRect.bottom = 400;
        if (backBuffer === 0) {
            return;
        }
        if (this.surface === 0) {
            return;
        }
        backBuffer.drawSurface(this.surface, srcRect, 100, 100);
        coverBlit(srcRect, 100, 100);   // the window hides HTML text drawn before it
        if (this.hoveredButton === 0) {
            srcRect.left = 0;
            srcRect.top = 400;
            srcRect.right = 100;
            srcRect.bottom = 425;
            backBuffer.drawSurface(this.surface, srcRect, CLOSE_BOX.left, CLOSE_BOX.top);
        }
        srcRect.left = 100;
        srcRect.top = 400;
        srcRect.right = 150;
        srcRect.bottom = 460;
        let barIdx = 0;                                      // index into RANK_BARS and rankBarLengths
        do {
            const bar = RANK_BARS[barIdx];
            backBuffer.drawSurface(this.surface, srcRect, bar.left, (bar.top + this.rankBarLengths[barIdx]) | 0);
            barIdx = barIdx + 1;
        } while (barIdx < RANK_BARS.length);
    }

    // Original: sub_4603a2 at 0x4603a2
    /**
     * If the point is inside the close box, plays a click and returns 1, else 0.
     *
     * Only the low 16 bits of x and y are used; the window object itself is not read. If the point lies strictly
     * inside CLOSE_BOX, plays Click.wav and returns 1; else returns 0.
     */
    handleMouseDown(x: number, y: number): number {
        let coord = y & 0xffff;
        if (coord <= CLOSE_BOX.top) return 0;
        if (coord >= CLOSE_BOX.bottom) return 0;
        coord = x & 0xffff;
        if (coord <= CLOSE_BOX.left) return 0;
        if (coord >= CLOSE_BOX.right) return 0;
        G.app.playSound(SOUND.CLICK, 0);
        return 1;
    }

    // Original: sub_4603f0 at 0x4603f0
    /**
     * Updates the hover state over the close box, playing a sound when entering it.
     *
     * x and y are read as unsigned 16-bit values.
     */
    handleMouseMove(x: number, y: number) {
        const oldHover = this.hoveredButton;
        this.hoveredButton = -1;
        let coord = uint16(y);
        if (coord > CLOSE_BOX.top && coord < CLOSE_BOX.bottom) {
            coord = uint16(x);
            if (coord > CLOSE_BOX.left && coord < CLOSE_BOX.right) {
                this.hoveredButton = 0;
            }
        }
        const hover = this.hoveredButton;
        if ((hover | 0) > -1 && hover !== oldHover) {
            G.app.playSound(SOUND.SELECT, 0);
        }
    }

}

/** The player's units, not counting collectors. */
function countUnits(world: CWorld, player: CPlayer | 0) {
    let count = 0;
    const units = world.getCategoryList(WORLD_LIST.CHARACTERS);
    for (let unit = units.seek(LIST_OP.FIRST, 0); unit !== 0; unit = units.seek(LIST_OP.NEXT, 0)) {
        if (unit.getOwner() === player && (unit.getUnitType() | 0) !== UNIT_TYPE.COLLECTOR) {
            count = (count + 1) | 0;
        }
    }
    return count;
}

/** The player's businesses, illegal and legal. */
function countBusinesses(world: CWorld, player: CPlayer | 0) {
    let illegalCount = 0;
    let legalCount = 0;
    const buildings = world.getCategoryList(WORLD_LIST.BUILDINGS);
    for (let building = buildings.seek(LIST_OP.FIRST, 0); building !== 0; building = buildings.seek(LIST_OP.NEXT, 0)) {
        if (building.getOwner() === player && building.getKind() === KIND.BUSINESS) {
            if ((building as CBusinessBuilding).isIllegal()) {
                illegalCount = (illegalCount + 1) | 0;
            } else {
                legalCount = (legalCount + 1) | 0;
            }
        }
    }
    return { illegalCount, legalCount };
}

/**
 * Finds the minimum and maximum of each stat over the live players, into mm (RANK_MM).
 *
 * Split from: CRankWindow.initGameRank (sub_45fd50).
 */
function scanStatRanges(rank: CRankWindow, world: CWorld, mm: Int32Array) {
    const playerList = world.getCategoryList(WORLD_LIST.PLAYERS);
    for (let player = playerList.seek(LIST_OP.FIRST, 0); player !== 0; player = playerList.seek(LIST_OP.NEXT, 0)) {
        if (player.isAlive()) {
            if ((player.getNetIncome() | 0) > mm[RANK_MM.NET_INCOME_MAX]) {
                mm[RANK_MM.NET_INCOME_MAX] = player.getNetIncome();
            }
            if ((player.getNetIncome() | 0) < mm[RANK_MM.NET_INCOME_MIN]) {
                mm[RANK_MM.NET_INCOME_MIN] = player.getNetIncome();
            }
            if ((player.getCash() | 0) > mm[RANK_MM.CASH_MAX]) {
                mm[RANK_MM.CASH_MAX] = player.getCash();
            }
            if ((player.getCash() | 0) < mm[RANK_MM.CASH_MIN]) {
                mm[RANK_MM.CASH_MIN] = player.getCash();
            }
            const unitCount = countUnits(world, player);
            if (unitCount > mm[RANK_MM.UNITS_MAX]) {
                mm[RANK_MM.UNITS_MAX] = unitCount;
            }
            if (unitCount < mm[RANK_MM.UNITS_MIN]) {
                mm[RANK_MM.UNITS_MIN] = unitCount;
            }
            const { illegalCount, legalCount } = countBusinesses(world, player);
            if (illegalCount > mm[RANK_MM.ILLEGAL_MAX]) {
                mm[RANK_MM.ILLEGAL_MAX] = illegalCount;
            }
            if (illegalCount < mm[RANK_MM.ILLEGAL_MIN]) {
                mm[RANK_MM.ILLEGAL_MIN] = illegalCount;
            }
            if (legalCount > mm[RANK_MM.LEGAL_MAX]) {
                mm[RANK_MM.LEGAL_MAX] = legalCount;
            }
            if (legalCount < mm[RANK_MM.LEGAL_MIN]) {
                mm[RANK_MM.LEGAL_MIN] = legalCount;
            }
        }
    }
}

/**
 * Sets each bar's length from the local player's stat within the players' range (a range of 0 keeps the default
 * length), clamped to the bar.
 *
 * Split from: CRankWindow.initGameRank (sub_45fd50).
 */
function setBarLengths(rank: CRankWindow, world: CWorld, mm: Int32Array) {
    const localPlayer = world.getLocalPlayer();
    // Full bar length: the height of the first bar.
    const barMax = (RANK_BARS[0].bottom - RANK_BARS[0].top) | 0;
    // (The original keeps three parallel counters here: the stat, the bar and the mm pair, and tests the stat
    // against 4 again before the switch.)
    for (let stat = 0; stat < RANK_STAT_COUNT; stat++) {
        const range = (mm[2 * stat + 1] - mm[2 * stat]) | 0;
        if (range > 0) {
            switch (stat) {
                case RANK_STAT.CASH: {
                    const cash = (localPlayer as CLocalPlayer).getCash() | 0;
                    // float result truncated to int32
                    const offset = crtFtol(div(mul(sub(fromInt32(cash), fromInt32(mm[RANK_MM.CASH_MIN])), fromDouble(barMax)), fromInt32(range)));
                    rank.rankBarLengths[RANK_STAT.CASH] = (barMax - offset) | 0;
                    break;
                }
                case RANK_STAT.NET_INCOME: {
                    const netIncome = (localPlayer as CLocalPlayer).getNetIncome() | 0;
                    // float result truncated to int32
                    const offset = crtFtol(div(mul(sub(fromInt32(netIncome), fromInt32(mm[RANK_MM.NET_INCOME_MIN])), fromDouble(barMax)), fromInt32(range)));
                    rank.rankBarLengths[RANK_STAT.NET_INCOME] = (barMax - offset) | 0;
                    break;
                }
                case RANK_STAT.UNITS: {
                    const tally = countUnits(world, localPlayer);
                    // signed, truncating; range > 0 here
                    const offset = (Math.imul((tally - mm[RANK_MM.UNITS_MIN]) | 0, barMax) / range) | 0;
                    rank.rankBarLengths[RANK_STAT.UNITS] = (barMax - offset) | 0;
                    break;
                }
                case RANK_STAT.LEGAL_BUSINESSES: {
                    const tally = countBusinesses(world, localPlayer).legalCount;
                    const offset = (Math.imul((tally - mm[RANK_MM.LEGAL_MIN]) | 0, barMax) / range) | 0;
                    rank.rankBarLengths[RANK_STAT.LEGAL_BUSINESSES] = (barMax - offset) | 0;
                    break;
                }
                case RANK_STAT.ILLEGAL_BUSINESSES: {
                    const tally = countBusinesses(world, localPlayer).illegalCount;
                    const offset = (Math.imul((tally - mm[RANK_MM.ILLEGAL_MIN]) | 0, barMax) / range) | 0;
                    rank.rankBarLengths[RANK_STAT.ILLEGAL_BUSINESSES] = (barMax - offset) | 0;
                    break;
                }
            }
        }
        // clamp to [0, barMax]
        if ((rank.rankBarLengths[stat] | 0) < 0) {
            rank.rankBarLengths[stat] = 0;
        }
        if ((rank.rankBarLengths[stat] | 0) > barMax) {
            rank.rankBarLengths[stat] = barMax;
        }
    }
}

