// The game rank screen (Pics\GameRank.bmp): five bars ranking the local player against all players by cash,
// net income, units, legal businesses and illegal businesses, plus a close box with hover highlight.
// Original: size 0x1c, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { idiv32, uint16 } from "../runtime/mem.ts";
import { div, fromDouble, fromInt32, mul, sub, toDouble } from "../runtime/x87.ts";
import { crtFtol } from "./crt.ts";
import { KIND, LIST_OP, UNIT_TYPE, WORLD_LIST } from "./ids.ts";
import { SOUND } from "./soundIds.ts";
import { appendErrorLog } from "./textLog.ts";
import { Rect } from "./classes.ts";
import type { Surface } from "../host/display.ts";
// </imports>
import type { CBusinessBuilding, CLocalPlayer, CWorld } from "./classes.ts";

// Close box rectangle (exclusive bounds; RECT at 0x48e4dc).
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
    // Fields in layout order (runtime/layouts.ts "CRankWindow").
    declare surface: Surface | 0;
    declare hoveredButton: number;                 // -1 none, else the button index
    declare rankBarLengths: Int32Array;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_45fd50 at 0x45fd50
    // Constructor. The world is only used here (not stored). Returns this.
    // Phase 1 scans every live player (WORLD_LIST.PLAYERS) and records the min and max over players of: cash, net
    // income, the count of their units (CHARACTERS) that are not collectors, and the counts of their legal and
    // illegal businesses (BUILDINGS of KIND.BUSINESS). Phase 2 places the local player on each range as a bar length.
    /** Computes the local player's rank bar lengths relative to all players' min/max stats. */
    initGameRank(world: CWorld): this {
      this.surface = 0;
      this.hoveredButton = -1;
      // Stat i (RANK_STAT): (min mm[2i], max mm[2i+1]). Int32Array stores truncate to int32.
      const mm = new Int32Array(2 * RANK_STAT_COUNT);
      for (let stat = 0; stat < RANK_STAT_COUNT; stat++) {
        this.rankBarLengths[stat] = 0x78;
        mm[2 * stat] = 0x7fffffff;
        mm[2 * stat + 1] = 0x80000000 | 0;
      }
      const playerList = world.getCategoryList(WORLD_LIST.PLAYERS);
      let player = playerList.seek(LIST_OP.FIRST, 0);
      if (player !== 0) {
        do {
          if (player.isAlive() !== 0) {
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
            let unitCount = 0;
            const units = world.getCategoryList(WORLD_LIST.CHARACTERS);
            let unit = units.seek(LIST_OP.FIRST, 0);
            if (unit !== 0) {
              do {
                if (unit.getOwner() === player && (unit.getUnitType() | 0) !== UNIT_TYPE.COLLECTOR) {
                  unitCount = (unitCount + 1) | 0;
                }
                unit = units.seek(LIST_OP.NEXT, 0);
              } while (unit !== 0);
            }
            if (unitCount > mm[RANK_MM.UNITS_MAX]) {
              mm[RANK_MM.UNITS_MAX] = unitCount;
            }
            if (unitCount < mm[RANK_MM.UNITS_MIN]) {
              mm[RANK_MM.UNITS_MIN] = unitCount;
            }
            let illegalCount = 0;
            let legalCount = 0;
            const buildings = world.getCategoryList(WORLD_LIST.BUILDINGS);
            let building = buildings.seek(LIST_OP.FIRST, 0);
            if (building !== 0) {
              do {
                if (building.getOwner() === player && building.getKind() === KIND.BUSINESS) {
                  if ((building as CBusinessBuilding).isIllegal() !== 0) {
                    illegalCount = (illegalCount + 1) | 0;
                  } else {
                    legalCount = (legalCount + 1) | 0;
                  }
                }
                building = buildings.seek(LIST_OP.NEXT, 0);
              } while (building !== 0);
            }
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
          player = playerList.seek(LIST_OP.NEXT, 0);
        } while (player !== 0);
      }
      const localPlayer = world.getLocalPlayer();
      // Full bar length: the height of the first bar.
      const barMax = (RANK_BARS[0].bottom - RANK_BARS[0].top) | 0;
      const barMaxD = toDouble(fromInt32(barMax));
      // (The original keeps three parallel counters here: the stat, the bar and the mm pair, and tests the stat
      // against 4 again before the switch.)
      for (let stat = 0; stat < RANK_STAT_COUNT; stat++) {
        const range = (mm[2 * stat + 1] - mm[2 * stat]) | 0;
        if (range > 0) {
          switch (stat) {
            case RANK_STAT.CASH: {
              const cash = (localPlayer as CLocalPlayer).getCash() | 0;
              // float result truncated to int32
              const offset = crtFtol(div(mul(sub(fromInt32(cash), fromInt32(mm[RANK_MM.CASH_MIN])), fromDouble(barMaxD)), fromInt32(range)));
              this.rankBarLengths[RANK_STAT.CASH] = (barMax - offset) | 0;
              break;
            }
            case RANK_STAT.NET_INCOME: {
              const netIncome = (localPlayer as CLocalPlayer).getNetIncome() | 0;
              // float result truncated to int32
              const offset = crtFtol(div(mul(sub(fromInt32(netIncome), fromInt32(mm[RANK_MM.NET_INCOME_MIN])), fromDouble(barMaxD)), fromInt32(range)));
              this.rankBarLengths[RANK_STAT.NET_INCOME] = (barMax - offset) | 0;
              break;
            }
            case RANK_STAT.UNITS: {
              let tally = 0;
              const units = world.getCategoryList(WORLD_LIST.CHARACTERS);
              let unit = units.seek(LIST_OP.FIRST, 0);
              if (unit !== 0) {
                do {
                  if (unit.getOwner() === localPlayer && (unit.getUnitType() | 0) !== UNIT_TYPE.COLLECTOR) {
                    tally = (tally + 1) | 0;
                  }
                  unit = units.seek(LIST_OP.NEXT, 0);
                } while (unit !== 0);
              }
              // signed, truncating; range > 0 here
              const offset = idiv32(Math.imul((tally - mm[RANK_MM.UNITS_MIN]) | 0, barMax), range, 0x45feae);
              this.rankBarLengths[RANK_STAT.UNITS] = (barMax - offset) | 0;
              break;
            }
            case RANK_STAT.LEGAL_BUSINESSES: {
              let tally = 0;
              const buildings = world.getCategoryList(WORLD_LIST.BUILDINGS);
              let building = buildings.seek(LIST_OP.FIRST, 0);
              if (building !== 0) {
                do {
                  if (building.getOwner() === localPlayer && building.getKind() === KIND.BUSINESS && (building as CBusinessBuilding).isIllegal() === 0) {
                    tally = (tally + 1) | 0;
                  }
                  building = buildings.seek(LIST_OP.NEXT, 0);
                } while (building !== 0);
              }
              const offset = idiv32(Math.imul((tally - mm[RANK_MM.LEGAL_MIN]) | 0, barMax), range, 0x45feeb);
              this.rankBarLengths[RANK_STAT.LEGAL_BUSINESSES] = (barMax - offset) | 0;
              break;
            }
            case RANK_STAT.ILLEGAL_BUSINESSES: {
              let tally = 0;
              const buildings = world.getCategoryList(WORLD_LIST.BUILDINGS);
              let building = buildings.seek(LIST_OP.FIRST, 0);
              if (building !== 0) {
                do {
                  if (building.getOwner() === localPlayer && building.getKind() === KIND.BUSINESS && (building as CBusinessBuilding).isIllegal() !== 0) {
                    tally = (tally + 1) | 0;
                  }
                  building = buildings.seek(LIST_OP.NEXT, 0);
                } while (building !== 0);
              }
              const offset = idiv32(Math.imul((tally - mm[RANK_MM.ILLEGAL_MIN]) | 0, barMax), range, 0x45ff28);
              this.rankBarLengths[RANK_STAT.ILLEGAL_BUSINESSES] = (barMax - offset) | 0;
              break;
            }
          }
        }
        // clamp to [0, barMax]
        if ((this.rankBarLengths[stat] | 0) < 0) {
          this.rankBarLengths[stat] = 0;
        }
        if ((this.rankBarLengths[stat] | 0) > barMax) {
          this.rankBarLengths[stat] = barMax;
        }
      }
      return this;
    }

    // Original: sub_4601c5 at 0x4601c5
    /** Destructor (called before operator delete): clears the GameRank.bmp surface field. */
    destroyRankWindow() {
      this.surface = 0;
      return 0;
    }

    // Original: sub_4601e0 at 0x4601e0
    /** Loads the rank bitmap; returns 1 on success, 0 on failure. */
    openWindow() {
      const loaded = this.loadSurface();
      return loaded !== 0 ? 1 : 0;   // (the loader returns 0 or 1)
    }

    // Original: sub_460206 at 0x460206
    // Loads Pics\GameRank.bmp into surface. Returns 1, or 0 if
    // the surface could not be loaded.
    /** Loads GameRank.bmp; returns 1 or 0. */
    loadSurface() {
      const surf = loadPictureSurface("Pics\\GameRank.bmp");
      this.surface = surf;
      if (surf === 0) {
        appendErrorLog("Couldn't load surface", 0);
        return 0;
      }
      return 1;
    }

    // Original: sub_460290 at 0x460290
    // Returns the result of the last call made (see return sites).
    /** Blits the rank panel and the five rank bars. */
    drawWindow() {
      const backBuffer = G.app.getBackBuffer();
      // Win32 RECT {left, top, right, bottom}, passed by reference to drawSurface.
      const srcRect = new Rect();
      srcRect.left = 0;
      srcRect.top = 0;
      srcRect.right = 0x258;
      srcRect.bottom = 0x190;
      if (backBuffer === 0) {
        return backBuffer;
      }
      if (this.surface === 0) {
        return backBuffer;                                       // stale result: the back buffer
      }
      backBuffer.drawSurface(this.surface, srcRect, 0x64, 0x64);
      let retVal;
      if (this.hoveredButton === 0) {
        srcRect.left = 0;
        srcRect.top = 0x190;
        srcRect.right = 0x64;
        srcRect.bottom = 0x1a9;
        retVal = backBuffer.drawSurface(this.surface, srcRect, 0x15e, 0x1d4);
      }
      srcRect.left = 0x64;
      srcRect.top = 0x190;
      srcRect.right = 0x96;
      srcRect.bottom = 0x1cc;
      let barIdx = 0;                                      // index into RANK_BARS and rankBarLengths
      do {
        const bar = RANK_BARS[barIdx];
        retVal = backBuffer.drawSurface(this.surface, srcRect, bar.left, (bar.top + this.rankBarLengths[barIdx]) | 0);
        barIdx = barIdx + 1;
      } while (barIdx < RANK_BARS.length);
      return retVal;
    }

    // Original: sub_4603a2 at 0x4603a2
    // Only the low 16 bits of x and y are used; the window object itself is not read. If the point lies strictly
    // inside CLOSE_BOX, plays Click.wav and returns 1; else returns 0.
    /** If the point is inside the close box, plays a click and returns 1, else 0. */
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
    // x and y are read as unsigned 16-bit values.
    /** Updates the hover state over the close box, playing a sound when entering it. */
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
        return G.app.playSound(SOUND.SELECT, 0);
      }
      return hover;
    }

}

