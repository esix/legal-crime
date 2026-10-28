// CPlayer's timed FBI reports for the local player: every day each favour-unlocked report whose interval has
// passed may fire (a rival business, gangster or HQ revealed; rival funds, incomes, gang sizes, market shares).
// <imports>
import { G } from "../../runtime/globals.ts";
import { int16, ugt, uint16 } from "../../runtime/mem.ts";
import { fromDouble, mul, toDouble } from "../../runtime/x87.ts";
import { NO_MESSAGE_POS, playGameSound, postGameMessage } from "../app.ts";
import { clock, format } from "../crt.ts";
import { addGameTime, getMinutesPerHour, getMinutesPerDay, isGameTimeEqual } from "../gameTime.ts";
import { FAVOUR, ILLEGAL_KIND, KIND, LIST_OP, MESSAGE_KIND, PERCENT, RELATION, UNIT_TYPE, WORLD_LIST } from "../ids.ts";
import { isUnsignedLess } from "../math.ts";
import { SOUND } from "../soundIds.ts";
import { formatNumberWithSpaces } from "../text.ts";
import { TEXT_GROUP } from "../textGroups.ts";
// </imports>
import type { CBusinessBuilding, CMapObject, CObList, CPlayer } from "../classes.ts";

// A timedEffectTimes value meaning "never fired" (CPlayer.initPlayer sets every slot to it).
export const NEVER_FIRED = 0xffffffff;

// Game hours an FBI report keeps a revealed gangster exposed (FAVOUR.REVEAL_GANGSTER).
const GANGSTER_REVEAL_HOURS = 0x1e;

// Timed favour effects, slots 0..7: the favour action (= event code) each slot fires and its interval in days.
const TIMED_EFFECT_ACTIONS = [            // action 12 has no effect
    FAVOUR.REVEAL_BUSINESS, FAVOUR.REPORT_FUNDS, FAVOUR.REPORT_INCOME, FAVOUR.REPORT_GANG_SIZE,
    FAVOUR.REPORT_MARKET_SHARE, 12, FAVOUR.REVEAL_GANGSTER, FAVOUR.REVEAL_HQ
];
const TIMED_EFFECT_DAYS = [28, 7, 7, 7, 7, 7, 7, 7];

// Original: sub_431542 at 0x431542
// Slot i fires event code TIMED_EFFECT_ACTIONS[i] every TIMED_EFFECT_DAYS[i] days, if the player has the favours
// for it. The original dispatches the action through a jump table (indexed by action - REVEAL_BUSINESS) to the
// case bodies, ported as the report methods below. Every action except REVEAL_HQ without a rival HQ to reveal ends
// the run, so at most one effect fires per call.
/** Fire periodic favour-unlocked effects (intel reports, conversions) whose intervals have elapsed. */
export function runTimedFavourEffects(player: CPlayer) {
  // int16 loop counter
  let slot = 7;
  do {
    const slotIdx = slot;
    if (player.hasFavoursFor(TIMED_EFFECT_ACTIONS[slotIdx]) !== 0) {
      let fire;
      const lastTime = player.timedEffectTimes[slotIdx];
      if (isGameTimeEqual(lastTime.value, NEVER_FIRED) !== 0) {
        fire = true;
      } else {
        const now = player.world.getGameTimeValue();
        const delay = Math.imul(getMinutesPerDay(), TIMED_EFFECT_DAYS[slotIdx]) >>> 0;  // low dword of the unsigned product
        const due = addGameTime(lastTime.value, delay) >>> 0;
        fire = isUnsignedLess(due, now) !== 0;
      }
      if (fire) {
        const nowVal = player.world.getGameTimeValue();
        player.timedEffectTimes[slotIdx].setValue(nowVal);
        const action = TIMED_EFFECT_ACTIONS[slotIdx];
        const caseIdx = (action - FAVOUR.REVEAL_BUSINESS) | 0;
        if (ugt(caseIdx, 8)) {
          return;                       // the original returns a stale value here
        }
        // The original returns a stale value after each effect.
        switch (action) {
          case FAVOUR.REVEAL_BUSINESS:
            revealRivalBusiness(player);
            return;
          case FAVOUR.REPORT_FUNDS:
            reportRivalFunds(player);
            return;
          case FAVOUR.REPORT_INCOME:
            reportRivalIncomes(player);
            return;
          case FAVOUR.REPORT_GANG_SIZE:
            reportRivalGangSizes(player);
            return;
          case FAVOUR.REPORT_MARKET_SHARE:
            reportRivalMarketShares(player);
            return;
          case FAVOUR.REVEAL_GANGSTER:
            revealRivalGangster(player);
            return;
          case FAVOUR.REVEAL_HQ:
            if (revealRivalHq(player)) {
              return;
            }
            break;                      // next slot
          default:
            // action 12 (TIMED_EFFECT_ACTIONS slot 5): nothing
            return;
        }
      }
    }
    slot = int16(slot - 1);
  } while (slot >= 0);
  return;                               // the original returns a stale value here
}

// Part of runTimedFavourEffects (sub_431542; the original has a copy in the REVEAL_BUSINESS and REVEAL_GANGSTER
// cases). Walks the player list from its start, skipping this player, until it has passed 20..39 (clock()) other
// players; the list cursor wraps to 0 after the last player and the walk then restarts at the first.
/** Picks a random other player of the list (or 0) for the FBI reports. */
function pickRandomRival(player: CPlayer, players: CObList<CPlayer>): CPlayer | 0 {
  let count = 0;
  let rival: CPlayer | 0 = 0;
  const rnd = ((clock() | 0) % 0x14 + 0x14) | 0;
  const skipCount = int16(rnd);
  if (skipCount > 0) {
    do {
      if (rival === 0) {
        rival = players.seek(LIST_OP.FIRST, 0);
      } else {
        rival = players.seek(LIST_OP.NEXT, 0);
      }
      if (rival !== 0 && rival !== player) {
        count = int16(count + 1);
      }
    } while (count < skipCount);
  }
  return rival;
}

// FAVOUR.REVEAL_BUSINESS case of runTimedFavourEffects (sub_431542).
/** Reveals an illegal business of a random hostile rival (updates its relation) and reports it. */
function revealRivalBusiness(player: CPlayer) {
  const players = player.world.getCategoryList(WORLD_LIST.PLAYERS);
  if (uint16(players.items.getCount()) === 1) {
    return;
  }
  const rival = pickRandomRival(player, players);
  const buildings = player.world.getCategoryList(WORLD_LIST.BUILDINGS);
  let item = buildings.seek(LIST_OP.FIRST, 0);
  if (item === 0) {
    return;
  }
  for (;;) {
    if (item.getKind() === KIND.BUSINESS && (item as CBusinessBuilding).getIllegalKind() !== ILLEGAL_KIND.LEGAL && item.getOwner() === rival) {
      const o = item.getOwner() as CPlayer;     // the rival, never 0 here
      if (o.isAlive() !== 0 && item.getLocalRelation() !== RELATION.ENEMY) {
        if (player.getRelation(item.getOwner()) === RELATION.ENEMY) {
          playGameSound(SOUND.FBI_INFORMS, 0);
          item.updateRelation();
          const owner = item.getOwner() as CPlayer;
          const name = owner.getName();
          const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 9);   // "%s has a business at ..."
          // Original bug: the unbounded sprintf with player names can overflow the 0x100-byte message buffer; the
          // port formats into a JS string, so nothing is overwritten.
          const message = format(fmt, name);
          const pos = item.getPosition();
          postGameMessage(MESSAGE_KIND.INFO, pos, message);
          return;
        }
      }
    }
    item = buildings.seek(LIST_OP.NEXT, 0);
    if (item === 0) {
      return;
    }
  }
}

// FAVOUR.REPORT_FUNDS case of runTimedFavourEffects (sub_431542).
/** Reports every living rival's cash. */
function reportRivalFunds(player: CPlayer) {
  const players = player.world.getCategoryList(WORLD_LIST.PLAYERS);
  let item = players.seek(LIST_OP.FIRST, 0);
  playGameSound(SOUND.FBI_INFORMS, 0);
  if (item === 0) {
    return;
  }
  for (;;) {
    if (item !== player && item.isAlive() !== 0) {
      const numStr = formatNumberWithSpaces(item.getCash());
      const name = item.getName();
      const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0xa);   // "%s's funds are %s"
      // Original bug: the unbounded sprintf with player names can overflow the 0x100-byte message buffer; the
      // port formats into a JS string, so nothing is overwritten.
      const message = format(fmt, name, numStr);
      postGameMessage(MESSAGE_KIND.INFO, NO_MESSAGE_POS, message);
    }
    item = players.seek(LIST_OP.NEXT, 0);
    if (item === 0) {
      return;
    }
  }
}

// FAVOUR.REPORT_INCOME case of runTimedFavourEffects (sub_431542).
/** Reports every living rival's net income. */
function reportRivalIncomes(player: CPlayer) {
  const players = player.world.getCategoryList(WORLD_LIST.PLAYERS);
  let item = players.seek(LIST_OP.FIRST, 0);
  playGameSound(SOUND.FBI_INFORMS, 0);
  if (item === 0) {
    return;
  }
  for (;;) {
    if (item !== player && item.isAlive() !== 0) {
      const numStr = formatNumberWithSpaces(item.getNetIncome());
      const name = item.getName();
      const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0xb);   // "%s's income is %s"
      // Original bug: the unbounded sprintf with player names can overflow the 0x100-byte message buffer; the
      // port formats into a JS string, so nothing is overwritten.
      const message = format(fmt, name, numStr);
      postGameMessage(MESSAGE_KIND.INFO, NO_MESSAGE_POS, message);
    }
    item = players.seek(LIST_OP.NEXT, 0);
    if (item === 0) {
      return;
    }
  }
}

// FAVOUR.REPORT_GANG_SIZE case of runTimedFavourEffects (sub_431542).
/** Reports every living rival's number of living gangsters (money collectors not counted). */
function reportRivalGangSizes(player: CPlayer) {
  const playerList = player.world.getCategoryList(WORLD_LIST.PLAYERS);
  let rival = playerList.seek(LIST_OP.FIRST, 0);
  playGameSound(SOUND.FBI_INFORMS, 0);
  if (rival === 0) {
    return;
  }
  for (;;) {
    const rivalPlayer = rival;
    if (rivalPlayer !== player && rivalPlayer.isAlive() !== 0) {
      let gangSize = 0;
      const units = player.world.getCategoryList(WORLD_LIST.CHARACTERS);
      let item = units.seek(LIST_OP.FIRST, 0);
      if (item !== 0) {
        do {
          if (item.isAlive() !== 0 && item.getUnitType() !== UNIT_TYPE.COLLECTOR &&
              item.getOwner() === rival) {
            gangSize = int16(gangSize + 1);
          }
          item = units.seek(LIST_OP.NEXT, 0);
        } while (item !== 0);
      }
      const name = rival.getName();
      const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0xc);   // "%s has %d gangsters."
      // Original bug: the unbounded sprintf with player names can overflow the 0x100-byte message buffer; the
      // port formats into a JS string, so nothing is overwritten.
      const message = format(fmt, name, gangSize);
      postGameMessage(MESSAGE_KIND.INFO, NO_MESSAGE_POS, message);
    }
    rival = playerList.seek(LIST_OP.NEXT, 0);
    if (rival === 0) {
      return;
    }
  }
}

// FAVOUR.REPORT_MARKET_SHARE case of runTimedFavourEffects (sub_431542).
/** Reports every living rival's market share in a random illegal category (1..4, from clock()). */
function reportRivalMarketShares(player: CPlayer) {
  const players = player.world.getCategoryList(WORLD_LIST.PLAYERS);
  let item = players.seek(LIST_OP.FIRST, 0);
  playGameSound(SOUND.FBI_INFORMS, 0);
  const category = ((clock() | 0) % 4 + 1) | 0;
  if (item === 0) {
    return;
  }
  const catNameIdx = int16(category);
  for (;;) {
    if (item !== player && item.isAlive() !== 0) {
      const p = item.getMarketShare(category);
      const dbl = toDouble(mul(fromDouble(p), fromDouble(PERCENT)));
      const name = item.getName();
      const str = G.businessCategoryNames[catNameIdx];
      const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0xd);   // "%s's market share in %s is ..."
      // Original bug: the unbounded sprintf with player names can overflow the 0x100-byte message buffer; the
      // port formats into a JS string, so nothing is overwritten.
      const message = format(fmt, str, name, dbl);
      postGameMessage(MESSAGE_KIND.INFO, NO_MESSAGE_POS, message);
    }
    item = players.seek(LIST_OP.NEXT, 0);
    if (item === 0) {
      return;
    }
  }
}

// FAVOUR.REVEAL_GANGSTER case of runTimedFavourEffects (sub_431542).
/** Exposes a gangster of a random hostile rival for GANGSTER_REVEAL_HOURS and reports it. */
function revealRivalGangster(player: CPlayer) {
  const players = player.world.getCategoryList(WORLD_LIST.PLAYERS);
  if (uint16(players.items.getCount()) === 1) {
    return;
  }
  const rival = pickRandomRival(player, players);
  const units = player.world.getCategoryList(WORLD_LIST.CHARACTERS);
  let item = units.seek(LIST_OP.FIRST, 0);
  if (item === 0) {
    return;
  }
  for (;;) {
    if (item.getKind() === KIND.CHARACTER && item.getUnitType() !== UNIT_TYPE.COLLECTOR && item.isAlive() !== 0 &&
        (item.getHostObject() as CMapObject | 0) !== 0 && item.getOwner() === rival) {
      const o = item.getOwner() as CPlayer;     // the rival, never 0 here
      if (o.isAlive() !== 0 && item.getLocalRelation() !== RELATION.ENEMY) {
        if (player.getRelation(item.getOwner()) === RELATION.ENEMY) {
          playGameSound(SOUND.FBI_INFORMS, 0);
          const delayMin = Math.imul(getMinutesPerHour(), GANGSTER_REVEAL_HOURS);
          const delayVal = delayMin >>> 0;
          const now = player.world.getGameTimeValue();
          const exposeUntil = addGameTime(now, delayVal);
          item.setExposedTime(exposeUntil);
          const unitOwner = item.getOwner() as CPlayer;
          const name = unitOwner.getName();
          const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0xe);   // "%s has a gangster at ..."
          // Original bug: the unbounded sprintf with player names can overflow the 0x100-byte message buffer; the
          // port formats into a JS string, so nothing is overwritten.
          const message = format(fmt, name);
          const pos = item.getPosition();
          postGameMessage(MESSAGE_KIND.INFO, pos, message);
          return;
        }
      }
    }
    item = units.seek(LIST_OP.NEXT, 0);
    if (item === 0) {
      return;
    }
  }
}

// FAVOUR.REVEAL_HQ case of runTimedFavourEffects (sub_431542).
/** Reveals the first hostile HQ not yet revealed (updates its relation) and reports it; false if there is none. */
function revealRivalHq(player: CPlayer): boolean {
  const buildings = player.world.getCategoryList(WORLD_LIST.BUILDINGS);
  let item = buildings.seek(LIST_OP.FIRST, 0);
  while (item !== 0) {
    if (item.getKind() === KIND.HQ && item.getLocalRelation() !== RELATION.ENEMY &&
        player.getRelation(item.getOwner()) === RELATION.ENEMY) {
      playGameSound(SOUND.FBI_INFORMS, 0);
      item.updateRelation();
      const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0x10);   // "Enemy Hq location ..."
      const pos = item.getPosition();
      postGameMessage(MESSAGE_KIND.INFO, pos, fmt);
      return true;
    }
    item = buildings.seek(LIST_OP.NEXT, 0);
  }
  return false;
}
