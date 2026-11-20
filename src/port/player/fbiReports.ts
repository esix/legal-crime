// CPlayer's timed FBI reports for the local player: every day each favour-unlocked report whose interval has
// passed may fire (a rival business, gangster or HQ revealed; rival funds, incomes, gang sizes, market shares).
// <imports>
import { G } from "../../runtime/globals.ts";
import { int16 } from "../../runtime/mem.ts";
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
import type { CBusinessBuilding, CObList, CPlayer } from "../classes.ts";

// A timedEffectTimes value meaning "never fired" (CPlayer.initPlayer sets every slot to it).
export const NEVER_FIRED = 0xffffffff;

// Game hours an FBI report keeps a revealed gangster exposed (FAVOUR.REVEAL_GANGSTER).
const GANGSTER_REVEAL_HOURS = 30;

// Timed favour effects, slots 0..7: the favour action (= event code) each slot fires and its interval in days.
const TIMED_EFFECT_ACTIONS = [            // action 12 has no effect
    FAVOUR.REVEAL_BUSINESS, FAVOUR.REPORT_FUNDS, FAVOUR.REPORT_INCOME, FAVOUR.REPORT_GANG_SIZE,
    FAVOUR.REPORT_MARKET_SHARE, 12, FAVOUR.REVEAL_GANGSTER, FAVOUR.REVEAL_HQ
];
const TIMED_EFFECT_DAYS = [28, 7, 7, 7, 7, 7, 7, 7];

// Original: sub_431542 at 0x431542
/**
 * Fires the periodic favour-unlocked effects (intel reports, conversions) whose intervals have elapsed.
 *
 * Slot i fires event code TIMED_EFFECT_ACTIONS[i] every TIMED_EFFECT_DAYS[i] days, if the player has the favours
 * for it. The original dispatches the action through a jump table (indexed by action - REVEAL_BUSINESS) to the
 * case bodies, ported as the report methods below. Every action except REVEAL_HQ without a rival HQ to reveal ends
 * the run, so at most one effect fires per call.
 */
export function runTimedFavourEffects(player: CPlayer) {
    for (let slot = 7; slot >= 0; slot--) {
        const slotIdx = slot;
        if (player.hasFavoursFor(TIMED_EFFECT_ACTIONS[slotIdx])) {
            let fire;
            const lastTime = player.timedEffectTimes[slotIdx];
            if (isGameTimeEqual(lastTime.value, NEVER_FIRED)) {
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
                switch (action) {
                    case FAVOUR.REVEAL_BUSINESS:
                        revealRivalBusiness(player);
                        return;
                    case FAVOUR.REPORT_FUNDS:
                        reportRivalAmounts(player, (rival) => rival.getCash(), 0xa);        // "%s's funds are %s"
                        return;
                    case FAVOUR.REPORT_INCOME:
                        reportRivalAmounts(player, (rival) => rival.getNetIncome(), 0xb);   // "%s's income is %s"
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
    }
    return;
}

/**
 * Picks a random other player of the list (or 0) for the FBI reports.
 *
 * Walks the player list from its start, skipping this player, until it has passed 20..39 (clock()) other players; the
 * list cursor wraps to 0 after the last player and the walk then restarts at the first.
 *
 * Split from: runTimedFavourEffects (sub_431542), which has a copy in the REVEAL_BUSINESS and REVEAL_GANGSTER cases.
 */
function pickRandomRival(player: CPlayer, players: CObList<CPlayer>): CPlayer | 0 {
    let count = 0;
    let rival: CPlayer | 0 = 0;
    const rnd = ((clock() | 0) % 20 + 20) | 0;
    const skipCount = int16(rnd);
    if (skipCount > 0) {
        do {
            if (rival === 0) {
                rival = players.seek(LIST_OP.FIRST, 0);
            } else {
                rival = players.seek(LIST_OP.NEXT, 0);
            }
            if (rival !== 0 && rival !== player) {
                count++;
            }
        } while (count < skipCount);
    }
    return rival;
}

/**
 * Reveals an illegal business of a random hostile rival (updates its relation) and reports it.
 *
 * Split from: runTimedFavourEffects (sub_431542), its FAVOUR.REVEAL_BUSINESS case.
 */
function revealRivalBusiness(player: CPlayer) {
    const players = player.world.getCategoryList(WORLD_LIST.PLAYERS);
    if (players.items.getCount() === 1) {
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
            if (o.isAlive() && item.getLocalRelation() !== RELATION.ENEMY &&
                player.getRelation(item.getOwner()) === RELATION.ENEMY) {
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
        item = buildings.seek(LIST_OP.NEXT, 0);
        if (item === 0) {
            return;
        }
    }
}

/**
 * Reports an amount of every living rival, formatted into message textId of TEXT_GROUP.PLAYER.
 *
 * The two cases are the same code apart from the amount and the message: reportRivalAmounts(player, (rival) =>
 * rival.getCash(), 0xa) reports every living rival's cash ("%s's funds are %s"), and with getNetIncome and 0xb its net
 * income ("%s's income is %s").
 *
 * Split from: runTimedFavourEffects (sub_431542), its FAVOUR.REPORT_FUNDS and FAVOUR.REPORT_INCOME cases.
 */
function reportRivalAmounts(player: CPlayer, amountOf: (rival: CPlayer) => number, textId: number) {
    const players = player.world.getCategoryList(WORLD_LIST.PLAYERS);
    let item = players.seek(LIST_OP.FIRST, 0);
    playGameSound(SOUND.FBI_INFORMS, 0);
    if (item === 0) {
        return;
    }
    for (;;) {
        if (item !== player && item.isAlive()) {
            const numStr = formatNumberWithSpaces(amountOf(item));
            const name = item.getName();
            const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, textId);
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

/**
 * Reports every living rival's number of living gangsters (money collectors not counted).
 *
 * Split from: runTimedFavourEffects (sub_431542), its FAVOUR.REPORT_GANG_SIZE case.
 */
function reportRivalGangSizes(player: CPlayer) {
    const playerList = player.world.getCategoryList(WORLD_LIST.PLAYERS);
    let rival = playerList.seek(LIST_OP.FIRST, 0);
    playGameSound(SOUND.FBI_INFORMS, 0);
    if (rival === 0) {
        return;
    }
    for (;;) {
        const rivalPlayer = rival;
        if (rivalPlayer !== player && rivalPlayer.isAlive()) {
            let gangSize = 0;
            const units = player.world.getCategoryList(WORLD_LIST.CHARACTERS);
            for (let item = units.seek(LIST_OP.FIRST, 0); item !== 0; item = units.seek(LIST_OP.NEXT, 0)) {
                if (item.isAlive() && item.getUnitType() !== UNIT_TYPE.COLLECTOR &&
                    item.getOwner() === rival) {
                    gangSize = int16(gangSize + 1);
                }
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

/**
 * Reports every living rival's market share in a random illegal kind (1..4, from clock()).
 *
 * Split from: runTimedFavourEffects (sub_431542), its FAVOUR.REPORT_MARKET_SHARE case.
 */
function reportRivalMarketShares(player: CPlayer) {
    const players = player.world.getCategoryList(WORLD_LIST.PLAYERS);
    let item = players.seek(LIST_OP.FIRST, 0);
    playGameSound(SOUND.FBI_INFORMS, 0);
    const kind = ((clock() | 0) % 4 + 1) | 0;
    if (item === 0) {
        return;
    }
    const kindNameIdx = int16(kind);
    for (;;) {
        if (item !== player && item.isAlive()) {
            const p = item.getMarketShare(kind);
            const dbl = toDouble(mul(fromDouble(p), fromDouble(PERCENT)));
            const name = item.getName();
            const str = G.illegalKindNames[kindNameIdx];
            // "%s: %s имеет долю в %3.0f %%" (<kind>: <name> has a share of <percent> %)
            const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0xd);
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

/**
 * Exposes a gangster of a random hostile rival for GANGSTER_REVEAL_HOURS and reports it.
 *
 * Split from: runTimedFavourEffects (sub_431542), its FAVOUR.REVEAL_GANGSTER case.
 */
function revealRivalGangster(player: CPlayer) {
    const players = player.world.getCategoryList(WORLD_LIST.PLAYERS);
    if (players.items.getCount() === 1) {
        return;
    }
    const rival = pickRandomRival(player, players);
    const units = player.world.getCategoryList(WORLD_LIST.CHARACTERS);
    let item = units.seek(LIST_OP.FIRST, 0);
    if (item === 0) {
        return;
    }
    for (;;) {
        if (item.getKind() === KIND.CHARACTER && item.getUnitType() !== UNIT_TYPE.COLLECTOR && item.isAlive() &&
            item.getOwner() === rival) {
            const o = item.getOwner() as CPlayer;     // the rival, never 0 here
            if (o.isAlive() && item.getLocalRelation() !== RELATION.ENEMY &&
                player.getRelation(item.getOwner()) === RELATION.ENEMY) {
                playGameSound(SOUND.FBI_INFORMS, 0);
                const delayMin = Math.imul(getMinutesPerHour(), GANGSTER_REVEAL_HOURS);
                const now = player.world.getGameTimeValue();
                const exposeUntil = addGameTime(now, delayMin);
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
        item = units.seek(LIST_OP.NEXT, 0);
        if (item === 0) {
            return;
        }
    }
}

/**
 * Reveals the first hostile HQ not yet revealed (updates its relation) and reports it; false if there is none.
 *
 * Split from: runTimedFavourEffects (sub_431542), its FAVOUR.REVEAL_HQ case.
 */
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
