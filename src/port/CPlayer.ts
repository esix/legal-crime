// A player of the game (base CGameObject): cash, income and expenses, bribe shares and totals and favour
// points per bribed body (army/FBI/politician/police), scheduled economy events, relations to other players, the
// recruit menu and the favour-paid effects other players can trigger on it (FBI raid, investigation, rumour, ...).
// The hourly economy recompute is in player/economy.ts and the timed FBI reports in player/fbiReports.ts.
// Original: vtable 0x488858, size 0x1d4.
// <imports>
import { G } from "../runtime/globals.ts";
import { int16, uint16 } from "../runtime/mem.ts";
import { add, div, fromDouble, fromInt32, mul, sub, toDouble, toFloat32 } from "../runtime/x87.ts";
import {
    clearGameHudButton, hideBannerText, NO_MESSAGE_POS, NO_MESSAGE_POS_U32, playGameSound, postGameMessage,
    setGameHudButton, showBannerText
} from "./app.ts";
import { CGameObject, CGameTimeValue, CRecruitCommand, setClass } from "./classes.ts";
import { cString, crtFtol, crtFtolOf, crtLoadDouble, crtUint32ToDouble, crtVecCtor, format } from "./crt.ts";
import { PERMIT_FAVOURS, findFavourLadderStep, getBusinessValueTier } from "./favours.ts";
import { BUSINESS_TYPES, FAVOUR_ACTIONS, FAVOUR_POINT_PRICE, UNIT_TYPES } from "./gameData.ts";
import { getMinutesPerHour, getMinutesPerDay, getMinutesPerWeek, readTickCount } from "./gameTime.ts";
import { FIRST_SMALL_BUTTON } from "./gameScreen/layout.ts";
import { HUD_SPRITE, RECRUIT_SLOT } from "./hudIds.ts";
import {
    BRIBE_BODY, BRIBE_BODY_COUNT, BUSINESS_CATEGORY, DISTRICT_CLASS, FACTORY_ID, FAVOUR, ILLEGAL_KIND,
    INVESTIGATION_WEEKS, KIND, LIST_OP, MARKET_KIND_COUNT, MESSAGE_KIND, PERCENT, RELATION, RUMOUR_WEEKS, UNIT_TYPE,
    WORLD_LIST
} from "./ids.ts";
import { recomputeEconomy } from "./player/economy.ts";
import { NEVER_FIRED, runTimedFavourEffects } from "./player/fbiReports.ts";
import { randomBelow } from "./random.ts";
import { scheduleAfter, scheduleFrom } from "./schedule.ts";
import { SOUND } from "./soundIds.ts";
import { formatNumberWithSpaces } from "./text.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type { X87 } from "../runtime/x87.ts";
import type { CBusinessBuilding, CCommand, CHotelHQ, CObList, CTileSet, CWorld } from "./classes.ts";

// A negative cash balance is paid off at 1/DEBT_PAYMENT_DIVISOR per payment event (float32).
const DEBT_PAYMENT_DIVISOR = 10;
// Game hours an FBI "talk to boss" raid lasts (startFbiRaid). Not the police raid on a business (CPoliceRaidCommand).
const FBI_RAID_HOURS = 30;
// A player may spend money down to a balance of -CREDIT_LIMIT (canAfford).
const CREDIT_LIMIT = 200000;
// recruitBaseId until a recruit base is found: an id past the object table, for which getObjectById returns 0.
const NO_RECRUIT_BASE_ID = 60001;
// Recruit progress reported when no recruit command runs (float32).
const NO_RECRUIT_PROGRESS = -1;
// Bribe totals are cut to this fraction (double).
const BRIBE_CUT_FACTOR = 0.75;
// Message position of the bankruptcy message.
const BANKRUPTCY_MESSAGE_POS: PackedPos = 0;
// The unit type each recruit menu slot recruits, indexed by RECRUIT_SLOT (orderRecruit dispatches on the slot through
// a jump table, one case per unit type).
const RECRUIT_SLOT_UNIT_TYPES = [
    UNIT_TYPE.THUG, UNIT_TYPE.PISTOL_MAN, UNIT_TYPE.THOMPSON_MAN, UNIT_TYPE.TERRORIST, UNIT_TYPE.SNIPER,
    UNIT_TYPE.SHOTGUN_MAN, UNIT_TYPE.HITMAN, UNIT_TYPE.CADILLAC, UNIT_TYPE.THIEF,
];
// The recruit buttons after the thug's, in the order fillRecruitMenu adds them: the slot (shown on the small HUD button
// FIRST_SMALL_BUTTON + slot), the favour that unlocks it, the label (TEXT_GROUP.PLAYER message), the sprite and the
// hotkey argument (never read; the keys are KEY_ACTIONS in gameScreen/keyboard.ts).
const RECRUIT_MENU_BUTTONS = [
    { slot: RECRUIT_SLOT.PISTOL_MAN, favour: FAVOUR.RECRUIT_PISTOL_MAN, text: 0x12, sprite: HUD_SPRITE.RECRUIT_PISTOL_MAN, hotkey: 0x67 },          // "Recruit gun man ..."
    { slot: RECRUIT_SLOT.THOMPSON_MAN, favour: FAVOUR.RECRUIT_THOMPSON_MAN, text: 0x13, sprite: HUD_SPRITE.RECRUIT_THOMPSON_MAN, hotkey: 0x74 },  // "Recruit thompson man ..."
    { slot: RECRUIT_SLOT.TERRORIST, favour: FAVOUR.RECRUIT_TERRORIST, text: 0x14, sprite: HUD_SPRITE.RECRUIT_TERRORIST, hotkey: 0x72 },           // "Recruit terrorist ..."
    { slot: RECRUIT_SLOT.SNIPER, favour: FAVOUR.RECRUIT_SNIPER, text: 0x15, sprite: HUD_SPRITE.RECRUIT_SNIPER, hotkey: 0x73 },                  // "Recruit sniper ..."
    { slot: RECRUIT_SLOT.SHOTGUN_MAN, favour: FAVOUR.RECRUIT_SHOTGUN_MAN, text: 0x16, sprite: HUD_SPRITE.RECRUIT_SHOTGUN_MAN, hotkey: 0x6c },   // "Recruit shotgun man ..."
    { slot: RECRUIT_SLOT.HITMAN, favour: FAVOUR.RECRUIT_HITMAN, text: 0x17, sprite: HUD_SPRITE.RECRUIT_HITMAN, hotkey: 0x6b },                  // "Recruit hitman ..."
    { slot: RECRUIT_SLOT.CADILLAC, favour: FAVOUR.RECRUIT_CADILLAC, text: 0x18, sprite: HUD_SPRITE.RECRUIT_CADILLAC, hotkey: 0x63 },            // "Recruit cadillac ..."
    { slot: RECRUIT_SLOT.THIEF, favour: FAVOUR.RECRUIT_THIEF, text: 0x19, sprite: HUD_SPRITE.RECRUIT_THIEF, hotkey: 0x69 },                     // "Recruit thief ..."
];

// One past the last small recruit button (hudButtons FIRST_SMALL_BUTTON..17, gameScreen/layout.ts).
const SMALL_BUTTON_END = 18;
// Entries of relationTable.
const RELATION_TABLE_SIZE = 16;

/**
 * True if the command is a recruit command (CRecruitCommand: its factory id is FACTORY_ID.RECRUIT).
 *
 * Helper (not an original function). The original writes the test out at each place.
 */
export function isRecruitCommand(command: CCommand): boolean {
    return command.getFactoryId() === FACTORY_ID.RECRUIT;
}

/**
 * True if the building runs no command, or a recruit command: it can be (or stay) the recruit base.
 *
 * Asks for the building's current command, and if there is one, asks again and tests it with isRecruitCommand.
 *
 * Helper (not an original function). The original writes the test out at each place.
 */
export function isIdleOrRecruiting(building: CHotelHQ | CBusinessBuilding): boolean {
    if (building.getCurrentCommand() === 0) {
        return true;
    }
    return isRecruitCommand(building.getCurrentCommand() as CCommand);
}

/** One entry of a player's relation table: another player's id and the relation to them. No vtable, size 0x8. */
export class PlayerRelation {
    playerId = 0;   // +0x00 int16
    relation = 0;   // +0x04
}

/** Timer event codes of CPlayer. */
const PLAYER_EVENT = {
    /** Recompute the economy, every game hour. */
    ECONOMY: 0x64,
    /** Pay off a tenth of a negative balance, every tenth of a week. */
    DEBT_PAYMENT: 0x66,
    /** Run the timed favour effects (local player only), every day. */
    TIMED_EFFECTS: 0x67,
} as const;

// vtable 0x488858
export class CPlayer extends CGameObject {
    declare world: CWorld;               // set by the constructor, never cleared
    cash = 0;                                                                 // +0x10
    netIncome = 0;                                                            // +0x14
    grossIncome = 0;                                                          // +0x18
    salaryExpenses = 0;                                                       // +0x1c
    playerName = "";                                                          // +0x20 int8[100]
    alive: 0 | 1 = 0;                                                         // +0x88
    totalPropertyValue = 0;                                                   // +0x8c
    bribeShares = new Float32Array(5);                                        // +0x90 float[5], per body, percent
    bribeTotals = new Int32Array(5);                                          // +0xa4 int32[5]
    favourPoints = new Float32Array(5);                                       // +0xb8 float[5]
    playerIndex = 0;                                                          // +0xcc int16
    recruitBaseId = 0;                                                        // +0xce uint16
    kindIncome = new Int32Array(5);                                           // +0xd0 int32[5]
    kindBuildingCount = new Int32Array(5);                                    // +0xe4 int32[5]
    kindMarketShare = new Float32Array(5);                                    // +0xf8 float[5]
    kindIncomeMultiplier = new Float32Array(5);                               // +0x10c float[5]
    fbiRaidStartTime = 0;                                                     // +0x120
    investigationStartTime = 0;                                               // +0x124
    rumourStartTime = 0;                                                      // +0x128
    episodePlayerId = 0;                                                      // +0x12c int16
    relationTable = Array.from({ length: 16 }, () => new PlayerRelation());   // +0x130 PlayerRelation[16]
    timedEffectTimes = Array.from({ length: 8 }, () => new CGameTimeValue()); // +0x1b0 CGameTimeValue[8]
    messageGroup = 0;                                                         // +0x1d0 int16
    racketEconomyEnabled = 0;                                                 // +0x1d2 int16

    // ---- Construction and timer events ----

    // Original: sub_4305a0 at 0x4305a0
    /**
     * Constructor (CPlayer).
     *
     * index is read as int16.
     */
    initPlayer(cash: number, world: CWorld, index: number): this {
        this.initGameObjectDefault();                                    // CGameObject ctor
        this.cash = cash | 0;
        this.netIncome = 0;
        this.grossIncome = 0;
        this.salaryExpenses = 0;
        this.totalPropertyValue = 0;
        // construct the 8 CGameTimeValue timed-effect timestamps
        crtVecCtor(this.timedEffectTimes, 4, 8, (time: CGameTimeValue) => time.clearValue(), 0);
        setClass(this, CPlayer);
        // six string-table lookups (TEXT_GROUP.PLAYER, idx 3..8) into the char*[6] global 0x4a139c
        G.illegalKindNames[0] = G.stringTable.getString(TEXT_GROUP.PLAYER, 3);   // "Legal"
        G.illegalKindNames[1] = G.stringTable.getString(TEXT_GROUP.PLAYER, 4);   // "Bootlegging"
        G.illegalKindNames[2] = G.stringTable.getString(TEXT_GROUP.PLAYER, 5);   // "Entertainment"
        G.illegalKindNames[3] = G.stringTable.getString(TEXT_GROUP.PLAYER, 6);   // "Gambling"
        G.illegalKindNames[4] = G.stringTable.getString(TEXT_GROUP.PLAYER, 7);   // "Troubleshooting"
        G.illegalKindNames[5] = G.stringTable.getString(TEXT_GROUP.PLAYER, 8);   // "Support"
        this.playerName = "Unknown";
        this.world = world;
        this.auxFlag = 1;                     // written, never read (getAuxFlag has no caller)
        this.alive = 1;
        this.playerIndex = int16(index);
        for (let body = 0; body < BRIBE_BODY_COUNT; body++) {
            this.bribeShares[body] = 0;
            this.bribeTotals[body] = 0;
            this.favourPoints[body] = 0;
        }
        this.bribeShares[BRIBE_BODY.KEPT] = PERCENT;
        for (let i = 0; i < RELATION_TABLE_SIZE; i++) {
            this.relationTable[i].playerId = 0;
        }
        for (let slot = 0; slot < 8; slot++) {
            this.timedEffectTimes[slot].setValue(NEVER_FIRED);
        }
        const baseInterval = getMinutesPerHour();
        this.fbiRaidStartTime = ((-Math.imul(baseInterval, FBI_RAID_HOURS)) - 1) | 0;   // the raid period is over
        // two weeks and a minute in the past (INVESTIGATION_WEEKS / RUMOUR_WEEKS), so neither effect runs at the start;
        // the week length is read for each
        let weekMinutes = getMinutesPerWeek();
        this.investigationStartTime = ((-((weekMinutes + weekMinutes) | 0)) - 1) | 0;
        weekMinutes = getMinutesPerWeek();
        this.rumourStartTime = ((-((weekMinutes + weekMinutes) | 0)) - 1) | 0;
        this.messageGroup = 0;
        this.grossIncome = 0;                                 // second store (the original sets it twice)
        this.recruitBaseId = NO_RECRUIT_BASE_ID;
        for (let kind = 0; kind < MARKET_KIND_COUNT; kind++) {
            this.kindMarketShare[kind] = 0;
            this.kindBuildingCount[kind] = 0;
            this.kindIncome[kind] = 0;
            this.kindIncomeMultiplier[kind] = 0;
        }
        this.racketEconomyEnabled = 1;
        return this;
    }

    // Original: sub_430980 at 0x430980
    /** Schedules PLAYER_EVENT.ECONOMY, PLAYER_EVENT.DEBT_PAYMENT and PLAYER_EVENT.TIMED_EFFECTS. */
    onAddedToWorld() {
        this.world.addToCategoryList(this, WORLD_LIST.PLAYERS);
        // one minute from now each (the time is read for each)
        scheduleFrom(this.world, this, PLAYER_EVENT.ECONOMY, this.world.getGameTimeValue(), 1);
        scheduleFrom(this.world, this, PLAYER_EVENT.DEBT_PAYMENT, this.world.getGameTimeValue(), 1);
        // the timed effects start at a random minute of the coming week
        const now = this.world.getGameTimeValue();
        const jitter = readTickCount() % getMinutesPerWeek();
        scheduleFrom(this.world, this, PLAYER_EVENT.TIMED_EFFECTS, now, jitter);
    }

    // Original: sub_430a40 at 0x430a40
    /** Marks the player dead (alive = 0). */
    onRemovedFromWorld() {
        this.alive = 0;
    }

    // Original: sub_430a58 at 0x430a58
    /**
     * Scheduled-event handler (event code read as a 16-bit value).
     *
     * Returns 1.
     */
    onTimerEvent(eventCode: number) {
        const code = uint16(eventCode);
        if (code === PLAYER_EVENT.DEBT_PAYMENT) {
            let debt = this.cash;
            if (debt < 0) {
                debt = (-debt) | 0;
                const payment = crtFtol(div(fromInt32(debt), fromDouble(DEBT_PAYMENT_DIVISOR)));
                this.spendMoney(payment);
            }
            const tenthOfWeek = (getMinutesPerWeek() / 10) >>> 0;
            scheduleAfter(this.world, this, PLAYER_EVENT.DEBT_PAYMENT, tenthOfWeek);
            return 1;
        }
        if (code === PLAYER_EVENT.ECONOMY) {
            recomputeEconomy(this);
            if (this.isLocalPlayer()) {
                if (this.isFbiRaidActive()) {
                    showBannerText(G.stringTable.getString(TEXT_GROUP.PLAYER, 2));   // "FBI \"visits\" you ..."
                } else {
                    hideBannerText();
                }
            }
            scheduleAfter(this.world, this, PLAYER_EVENT.ECONOMY, getMinutesPerHour());
            return 1;
        }
        if (code === PLAYER_EVENT.TIMED_EFFECTS && this.isLocalPlayer()) {
            runTimedFavourEffects(this);
            scheduleAfter(this.world, this, PLAYER_EVENT.TIMED_EFFECTS, getMinutesPerDay());
        }
        return 1;
    }

    // ---- Identity ----

    // Original: sub_432b50 at 0x432b50
    getKind() {
        return KIND.PLAYER;
    }

    // Original: sub_432bf0 at 0x432bf0
    /** Always returns 1. */
    isPlayer(): 0 | 1 {
        return 1;
    }

    // Original: sub_432b60 at 0x432b60
    isAlive(): 0 | 1 {
        return this.alive;
    }

    /**
     * True if this is the world's local player.
     *
     * Helper (not an original function). The original compares the world's local player with this inline.
     */
    private isLocalPlayer(): boolean {
        return this.world.getLocalPlayer() === (this as CPlayer);
    }

    // Original: sub_432ba0 at 0x432ba0
    /** Returns the player's name. */
    getName() {
        return this.playerName;
    }

    // Original: sub_432bc0 at 0x432bc0
    /** Sets the player's name (up to 100 chars). */
    setName(name: string) {
        this.playerName = cString(name).slice(0, 100);       // strncpy into char[0x64]
    }

    // Original: sub_432c00 at 0x432c00
    /** Returns the player's setup index (AI returns index + 1). */
    getPlayerNumber() {
        // Divergence: the original returns only 16 defined bits (the upper half is garbage); the port returns the
        // 16-bit value. The original's callers extend it themselves, so nothing differs.
        return this.playerIndex;
    }

    // Original: sub_432c20 at 0x432c20
    /** Stores the episode-file player id used to look players up. */
    setEpisodeId(id: number) {
        const id16 = int16(id);
        this.episodePlayerId = id16;
    }

    // Original: sub_432c40 at 0x432c40
    /** Returns the episode-file player id. */
    getEpisodeId() {
        // Divergence: the original returns only 16 defined bits (the upper half is garbage); the port returns the
        // 16-bit value. The original's callers extend it themselves, so nothing differs.
        return this.episodePlayerId;
    }

    // Original: sub_432d80 at 0x432d80
    /** Returns the MessSend dialog drop-zone index (0..3) assigned to this player. */
    getMessageGroup() {
        // Divergence: the original returns only 16 defined bits (the upper half is garbage); the port returns the
        // 16-bit value. The original's callers extend it themselves, so nothing differs.
        return this.messageGroup;
    }

    // Original: sub_432da0 at 0x432da0
    /** Sets the MessSend dialog drop-zone index (0..3) for this player. */
    setMessageGroup(group: number) {
        const group16 = int16(group);
        this.messageGroup = group16;
    }

    // ---- Money and income ----

    // Original: sub_432b80 at 0x432b80
    /** Returns the player's cash. */
    getCash() {
        return this.cash;
    }

    // Original: sub_430951 at 0x430951
    /** Returns 1 if cash minus amount stays at or above -CREDIT_LIMIT. */
    canAfford(amount: number): 0 | 1 {
        let balance = (this.cash - amount) | 0;
        if (balance >= 0) {
            return 1;
        }
        balance = (balance + CREDIT_LIMIT) | 0;
        if (balance < 0) {
            return 0;
        }
        return 1;
    }

    // Original: sub_430860 at 0x430860
    /**
     * Deducts amount if canAfford allows it. Otherwise a live player is still charged, past CREDIT_LIMIT, if netIncome
     * >= 0 or it has gangsters, and else is eliminated and not charged; a dead player is not charged. So test canAfford
     * first (see CBuyBusinessCommand).
     *
     * addIncome is not the inverse: it takes the bribe shares.
     */
    spendMoney(amount: number) {
        let doSub;
        if (this.canAfford(amount)) {
            doSub = true;
        } else if (!this.isAlive()) {
            doSub = false;
        } else if (this.netIncome >= 0) {
            doSub = true;
        } else if (this.hasGangsters()) {
            doSub = true;
        } else {
            if (this.isLocalPlayer()) {
                playGameSound(SOUND.OUT_OF_FUNDS, 0);
                const msg = G.stringTable.getString(TEXT_GROUP.PLAYER, 0);   // "You're out of funds."
                postGameMessage(MESSAGE_KIND.WARNING, BANKRUPTCY_MESSAGE_POS, msg);
            }
            this.world.eliminatePlayerWithMessage(this);
            doSub = false;
        }
        if (doSub) {
            this.cash = (this.cash - amount) | 0;
        }
    }

    // Original: sub_4308f0 at 0x4308f0
    /** Returns 1 if the player owns any unit that is not a money collector. */
    hasGangsters(): 0 | 1 {
        const list = this.world.getCategoryList(WORLD_LIST.CHARACTERS);
        let unit = list.seek(LIST_OP.FIRST, 0);
        if (unit === 0) {
            return 0;
        }
        while (unit !== 0) {
            if (unit.getOwner() === this && unit.getUnitType() !== UNIT_TYPE.COLLECTOR) {
                return 1;
            }
            unit = list.seek(LIST_OP.NEXT, 0);
        }
        return 0;
    }

    // Original: sub_430790 at 0x430790
    /**
     * Adds income to cash after diverting the bribe shares into the per-body bribe totals and favour points.
     *
     * If netIncome > 0, the bribe pool is amount * netIncome / grossIncome. Each body ARMY..POLICE adds its share,
     * bribeShares[body] percent of the pool, to bribeTotals[body] and share / FAVOUR_POINT_PRICE[body] to
     * favourPoints[body]; the cash gets amount - pool + what is left of the pool after the four shares (truncated
     * after each subtraction). Otherwise the cash gets the whole amount.
     */
    addIncome(amount: number) {
        let adjusted = amount | 0;
        const net = this.netIncome;
        if (net > 0) {
            const bribePool = crtFtol(mul(div(fromInt32(net), fromInt32(this.grossIncome)), fromInt32(adjusted)));
            let remaining = bribePool;
            // the bribed bodies ARMY..POLICE (not KEPT); a 16-bit counter in the original, which 1..5 fit
            let body: number = BRIBE_BODY.ARMY;
            const poolF32 = Math.fround(bribePool);
            let leftover;
            do {
                this.bribeTotals[body] = crtFtol(add(this.bribeShareOfPool(body, poolF32),
                    fromInt32(this.bribeTotals[body])));
                this.favourPoints[body] = toFloat32(add(div(this.bribeShareOfPool(body, poolF32),
                    fromInt32(FAVOUR_POINT_PRICE[body])), fromDouble(this.favourPoints[body])));
                leftover = crtFtol(sub(fromInt32(remaining), this.bribeShareOfPool(body, poolF32)));
                remaining = leftover;
                body++;
            } while (body < BRIBE_BODY_COUNT);
            adjusted = (adjusted - bribePool) | 0;
            adjusted = (adjusted + leftover) | 0;
        }
        this.cash = (this.cash + adjusted) | 0;
    }

    /**
     * Returns the body's share of the bribe pool, bribeShares[body] * pool / PERCENT, kept at x87 precision.
     *
     * Split from: CPlayer.addIncome (sub_430790), an x87 expression it computes three times per body.
     */
    private bribeShareOfPool(body: number, poolF32: number): X87 {
        return div(mul(fromDouble(this.bribeShares[body]), fromDouble(poolF32)), fromDouble(PERCENT));
    }

    // Original: sub_430bd7 at 0x430bd7
    /** Returns net income computed by the last economy recompute. */
    getNetIncome() {
        return this.netIncome;
    }

    // Original: sub_432c60 at 0x432c60
    /** Sets the flag of isRacketEconomyEnabled; cleared when the episode gives the player no HQ. */
    setRacketEconomyEnabled(enabled: number) {
        const flag = int16(enabled);
        this.racketEconomyEnabled = flag;
    }

    // Original: sub_432c80 at 0x432c80
    /**
     * 0 only for an episode player with no starting HQ (CAddEpisodePlayerControl). It decides three things: whether the
     * local player's budget panel is drawn (CGameScreen.runFrame), whether a unit shows the Extort button
     * (hasCommandButton), and whether a GO_TO or a plain click on a rival's business is an extortion
     * (issueHudCommandAtCell, issueOrderOnTarget).
     */
    isRacketEconomyEnabled() {
        // Divergence: the original returns only 16 defined bits (the upper half is garbage); the port returns the
        // 16-bit value. The original's callers extend it themselves, so nothing differs.
        return this.racketEconomyEnabled;
    }

    // Original: sub_432ca0 at 0x432ca0
    /** Returns the player's market share for an illegal kind. */
    getMarketShare(kind: number): number {
        // Divergence: a kind outside the array gives Infinity (fromDouble and toFloat32 of undefined, so not
        // Math.fround); the original reads the memory after the array. No shipped episode names such a kind.
        const value = fromDouble(this.kindMarketShare[kind]);
        return toFloat32(value);
    }

    // Original: sub_432cc0 at 0x432cc0
    /** Returns the player's income for an illegal kind. */
    getKindIncome(kind: number) {
        return this.kindIncome[kind];
    }

    // Original: sub_432ce0 at 0x432ce0
    /**
     * Returns the kind multiplier: the income multiplier of an illegal kind (set by recomputeEconomy,
     * player/economy.ts).
     */
    getKindMultiplier(kind: number): number {
        // Divergence: a kind outside the array gives Infinity (fromDouble and toFloat32 of undefined, so not
        // Math.fround); the original reads the memory after the array. The only caller,
        // CBusinessBuilding.computeIncomeForType, passes the business's illegal kind and only for a type with income
        // >= 0; the shipped rows of kind 5 (ILLEGAL_KIND.SUPPORT, the one kind past the array) all have a negative
        // income, so none gets here.
        const value = fromDouble(this.kindIncomeMultiplier[kind]);
        return toFloat32(value);
    }

    // ---- Bribes and favours ----

    // Original: sub_432d00 at 0x432d00
    /** Sets the percentage of income allocated to a body (0 kept, then army/FBI/politician/police). */
    setBribeShare(body: number, percent: number) {
        const bodyIdx = int16(body);
        this.bribeShares[bodyIdx] = percent;
    }

    // Original: sub_432d60 at 0x432d60
    /** Sets the cumulative money bribed to a body. */
    setBribeTotal(body: number, amount: number) {
        this.bribeTotals[body] = amount | 0;
    }

    // Original: sub_432a61 at 0x432a61
    /**
     * Reduces the cumulative bribe totals by 25%, for every body except the politician.
     *
     * bribeTotals[i] = ftol(bribeTotals[i] * 0.75) for every body i except BRIBE_BODY.POLITICIAN.
     */
    cutBribeTotals() {
        let body = 0;                         // a 16-bit counter in the original, which 0..5 fit
        const totals = this.bribeTotals;
        let result;
        do {
            if (body !== BRIBE_BODY.POLITICIAN) {
                result = crtFtol(mul(fromInt32(totals[body]), fromDouble(BRIBE_CUT_FACTOR)));
                totals[body] = result;
            }
            body++;
        } while (body < BRIBE_BODY_COUNT);
    }

    // Original: sub_432d20 at 0x432d20
    /** Returns the favour points accumulated with a body. */
    getFavourPoints(body: number): number {
        return this.favourPoints[body];
    }

    // Original: sub_432d40 at 0x432d40
    /** Sets the favour points accumulated with a body. */
    setFavourPoints(body: number, points: number) {
        this.favourPoints[body] = points;
    }

    // Original: sub_4310a0 at 0x4310a0
    /** Returns 1 if bribe total and favour points for the action's body meet FAVOUR_ACTIONS[actionId]. */
    hasFavoursFor(actionId: number): 0 | 1 {
        const minTotal = FAVOUR_ACTIONS[actionId].minTotal;
        const body = FAVOUR_ACTIONS[actionId].body;     // the bribed body, 1..4
        // Original bug: no range check. Rows 0..0x35 of FAVOUR_ACTIONS all hold body 1..4, inside the 5-element arrays;
        // only an actionId > 0x35 (the bytes after the table are other data) would index past bribeTotals /
        // favourPoints.
        let result: 0 | 1;
        if (minTotal > this.bribeTotals[body]) {
            result = 0;
        } else if (this.favourPoints[body] >= FAVOUR_ACTIONS[actionId].points) {
            result = 1;
        } else {
            result = 0;
        }
        return result;
    }

    // Original: sub_4310f6 at 0x4310f6
    /** Returns 1 if the requirements are met, after subtracting the action's favour-point cost; else 0. */
    spendFavoursFor(actionId: number): 0 | 1 {
        if (this.hasFavoursFor(actionId)) {
            const cost = fromDouble(FAVOUR_ACTIONS[actionId].points);
            const body = FAVOUR_ACTIONS[actionId].body;   // the bribed body, 1..4
            // Original bug: no range check. Rows 0..0x35 of FAVOUR_ACTIONS all hold body 1..4 (inside the 5-element
            // favourPoints); only an actionId > 0x35 would index past it.
            this.favourPoints[body] = toFloat32(sub(fromDouble(this.favourPoints[body]), cost));
            return 1;
        }
        return 0;
    }

    // Original: sub_431244 at 0x431244
    /**
     * Returns 1 if the player's favours allow opening this business type at its wealth level.
     *
     * Slum value tier 0 and ILLEGAL_KIND.SUPPORT need no favour. Any other type needs its PERMIT_FAVOURS rung, and
     * DISTRICT_CLASS.ANY has none, so a type of kind 1..4 with ANY is always refused.
     */
    canOpenBusiness(businessType: number): 0 | 1 {
        const districtClass = BUSINESS_TYPES[businessType].districtClass;
        if (districtClass === DISTRICT_CLASS.SLUM && getBusinessValueTier(businessType) === 0) {
            return 1;                           // slum tier 0 needs no favour
        }
        if (findFavourLadderStep(PERMIT_FAVOURS, () => districtClass, businessType, (favour) => this.hasFavoursFor(favour)) !== null) {
            return 1;
        }
        if (BUSINESS_TYPES[businessType].illegalKind === ILLEGAL_KIND.SUPPORT) {
            return 1;
        }
        return 0;
    }

    // Original: sub_4313c6 at 0x4313c6
    /**
     * Returns the favour points that the permit for a business type costs (its district and value tier).
     *
     * 0 for a type without a PERMIT_FAVOURS rung: slum value tier 0 and every DISTRICT_CLASS.ANY type (the support rows
     * among them). The favours are the PERMIT_* actions: police favours, except PERMIT_CENTER_TIER2, a politician
     * favour.
     */
    getPermitFavourCost(businessType: number) {
        const step = findFavourLadderStep(PERMIT_FAVOURS, () => BUSINESS_TYPES[businessType].districtClass, businessType);
        if (step !== null) {
            return crtFtolOf(FAVOUR_ACTIONS[step.favour].points);
        }
        return 0;
    }

    // ---- Relations ----

    // Original: sub_431142 at 0x431142
    /**
     * Stores the relation value toward another player in the relation table.
     *
     * relationTable: RELATION_TABLE_SIZE entries {int16 id, int32 value}, keyed by the other player's object id.
     */
    setRelation(otherPlayer: CPlayer | 0, relation: number) {
        if (otherPlayer === 0) {
            return;
        }
        const otherId = otherPlayer.getObjectId();
        const slot = this.findRelationSlot(otherId);
        if (slot < RELATION_TABLE_SIZE) {
            const entry = this.relationTable[slot];
            if (entry.playerId === 0) {
                entry.playerId = int16(otherId);
            }
            entry.relation = relation | 0;
        }
    }

    // Original: sub_4311c3 at 0x4311c3
    /**
     * Returns relation toward another player: 3 for none, 0 for self, stored or 1.
     *
     * Returns 3 for NULL, 0 for self, the stored value if present, 1 if absent.
     */
    getRelation(otherPlayer: CPlayer | 0) {
        if (otherPlayer === 0) {
            return RELATION.NO_OWNER;
        }
        if (otherPlayer === this) {
            return RELATION.SELF;
        }
        const slot = this.findRelationSlot(otherPlayer.getObjectId());
        if (slot === RELATION_TABLE_SIZE || this.relationTable[slot].playerId === 0) {
            return RELATION.ENEMY;
        }
        return this.relationTable[slot].relation;
    }

    /**
     * Returns the index of otherId's entry, else of the first empty entry, else RELATION_TABLE_SIZE.
     *
     * Original bug: after a full table's last entry both copies read the word past it, the low word of
     * timedEffectTimes[0]. Either outcome of that compare ends the search the same way, so the port does not read it.
     *
     * Split from: CPlayer.setRelation (sub_431142) and getRelation (sub_4311c3), which each have a copy of the table
     * search.
     */
    private findRelationSlot(otherId: number) {
        for (let idx = 0; idx < RELATION_TABLE_SIZE; idx++) {
            const entryId = this.relationTable[idx].playerId;
            if (entryId === 0 || entryId === otherId) {
                return idx;
            }
        }
        return RELATION_TABLE_SIZE;
    }

    // ---- Recruiting ----

    // Original: sub_431df3 at 0x431df3
    /**
     * Returns the number of recruit slots: 1 plus the number of owned training centres.
     *
     * The count is incremented as a 16-bit value. CRecruitCommand divides the recruit time by it.
     */
    countRecruitSlots() {
        let count = 1;
        const list = this.world.getCategoryList(WORLD_LIST.BUILDINGS);
        let entry = list.seek(LIST_OP.FIRST, 0);
        while (entry !== 0) {
            if (entry.getKind() === KIND.BUSINESS && (entry as CBusinessBuilding).getBusinessCategory() === BUSINESS_CATEGORY.TRAINING_CENTER && entry.getOwner() === this) {
                count = count + 1;                      // a 16-bit add in the original; the count stays far below 0x10000
            }
            entry = list.seek(LIST_OP.NEXT, 0);
        }
        return count;
    }

    // Original: sub_431e63 at 0x431e63
    /**
     * Returns the player's recruit base (an HQ or a training centre), or 0.
     *
     * The recruit base is where the player recruits: the building of recruitBaseId (set by setRecruitBase, "Set as
     * primary training center") while it is alive, owned and idle or recruiting; else the first such HQ, else the
     * first such training centre, whose id is then cached. Returns 0 when there is none.
     */
    findRecruitBase(): CHotelHQ | CBusinessBuilding | 0 {
        // getObjectById reads only the low 16 bits of the id
        const world = this.world;
        // recruitBaseId names a building of this list (or a removed object, whose table slot is 0)
        const cached = world.getObjectById(this.recruitBaseId) as CHotelHQ | CBusinessBuilding | 0;
        if (cached !== 0 && cached.isAlive() && cached.getOwner() === this && isIdleOrRecruiting(cached)) {
            return cached;
        }
        const buildings = this.world.getCategoryList(WORLD_LIST.BUILDINGS);
        let base = this.findFirstBase(buildings,
            (candidate) => candidate.getOwner() === this && candidate.getKind() === KIND.HQ);
        if (base === 0) {
            base = this.findFirstBase(buildings,
                (candidate) => candidate.getOwner() === this && candidate.getKind() === KIND.BUSINESS &&
                    (candidate as CBusinessBuilding).getBusinessCategory() === BUSINESS_CATEGORY.TRAINING_CENTER);
            if (base === 0) {
                return 0;
            }
        }
        this.recruitBaseId = base.getObjectId() & 0xffff;
        return base;
    }

    /**
     * Walks the list from its head and returns the first building that passes isCandidate and isIdleOrRecruiting, or 0.
     *
     * Split from: CPlayer.findRecruitBase (sub_431e63), its two search loops.
     */
    private findFirstBase(buildings: CObList<CHotelHQ | CBusinessBuilding>,
        isCandidate: (candidate: CHotelHQ | CBusinessBuilding) => boolean): CHotelHQ | CBusinessBuilding | 0 {
        let candidate = buildings.seek(LIST_OP.FIRST, 0);
        while (candidate !== 0) {
            if (isCandidate(candidate) && isIdleOrRecruiting(candidate)) {
                return candidate;
            }
            candidate = buildings.seek(LIST_OP.NEXT, 0);
        }
        return 0;
    }

    // Original: sub_431fb4 at 0x431fb4
    /** Makes the given building (an HQ or a training centre) the player's recruit base. */
    setRecruitBase(building: CHotelHQ | CBusinessBuilding) {
        const baseId = building.getObjectId();
        this.recruitBaseId = baseId & 0xffff;
    }

    // Original: sub_431fd3 at 0x431fd3
    /**
     * Populates the recruit buttons with the unit types the player has the favours for, and their prices.
     *
     * menu and reserved are not read.
     */
    fillRecruitMenu(menu: CTileSet, reserved: number) {
        // Original bug: the unbounded sprintf can overflow the 0x98-byte message buffer; the port formats into JS
        // strings, so nothing is overwritten.
        let button = FIRST_SMALL_BUTTON;
        do {
            clearGameHudButton(button);
            button = (button + 1) | 0;
        } while (button < SMALL_BUTTON_END);
        if (this.findRecruitBase() === 0) {
            return;
        }
        // Only while no recruit command runs (progress -1).
        const p = this.getRecruitProgress();
        if (!(p < 0)) {
            return;
        }
        const thugPrice = formatNumberWithSpaces(UNIT_TYPES[UNIT_TYPE.THUG].cost);
        const thugFmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0x11);     // "Recruit thug ($%s)"
        const thugMessage = format(thugFmt, thugPrice);
        setGameHudButton(RECRUIT_SLOT.THUG, FIRST_SMALL_BUTTON + RECRUIT_SLOT.THUG, HUD_SPRITE.RECRUIT_THUG, thugMessage,
            0x62);
        // (The original has a copy of this code for each button.)
        for (const entry of RECRUIT_MENU_BUTTONS) {
            if (this.hasFavoursFor(entry.favour)) {
                const dbl = FAVOUR_ACTIONS[entry.favour].points;
                const priceText = formatNumberWithSpaces(UNIT_TYPES[RECRUIT_SLOT_UNIT_TYPES[entry.slot]].cost);
                const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, entry.text);
                const message = format(fmt, priceText, dbl);
                setGameHudButton(entry.slot, FIRST_SMALL_BUTTON + entry.slot, entry.sprite, message, entry.hotkey);
            }
        }
        return;
    }

    // Original: sub_432384 at 0x432384
    /** Returns the recruit base's current recruit command progress, or -1 if there is none. */
    getRecruitProgress(): number {
        const base = this.findRecruitBase();
        if (base !== 0) {
            const command = base.getCurrentCommand();
            if (command !== 0 && isRecruitCommand(command)) {
                return command.getProgress();
            }
        }
        return NO_RECRUIT_PROGRESS;
    }

    // Original: sub_4323f0 at 0x4323f0
    /**
     * Posts a recruit command at the recruit base for the unit type of a RECRUIT_SLOT (0..8).
     *
     * slot is read as int16.
     */
    orderRecruit(slot: number) {
        const alive = this.isAlive();
        if (!alive) {
            return;
        }
        const base = this.findRecruitBase();
        if (base === 0) {
            return;
        }
        const recruitBase = this.findRecruitBase() as CHotelHQ | CBusinessBuilding;   // found just above
        const slotIdx = int16(slot);
        if (slotIdx > RECRUIT_SLOT.THIEF) {             // past the last slot
            return;
        }
        const cmd = new CRecruitCommand().initRecruitCommand(this.world, recruitBase, RECRUIT_SLOT_UNIT_TYPES[slotIdx]);
        this.world.issueCommand(cmd);
    }

    // ---- Rumour, investigation, FBI raid, snitch and death ----

    // Original: sub_432723 at 0x432723
    /**
     * Announces blackmail rumour about this player and timestamps its start.
     *
     * Shows a message, then rumourStartTime = now.
     */
    startBlackmailRumour() {
        // Original bug: the unbounded sprintf can overflow the 0x100-byte stack buffer; the port formats into a JS
        // string, so nothing is overwritten.
        playGameSound(SOUND.FBI_INFORMS, 0);
        const name = this.getName();
        const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0x1a);   // "A rumour : %s blackmails ..."
        const message = format(fmt, name);
        postGameMessage(MESSAGE_KIND.INFO, NO_MESSAGE_POS, message);
        const now = this.world.getGameTimeValue();
        this.rumourStartTime = now | 0;
    }

    // Original: sub_4325c7 at 0x4325c7
    /**
     * Returns 1 while the blackmail rumour (income x0.7) is within its duration.
     *
     * now < rumourStartTime + RUMOUR_WEEKS weeks (signed).
     */
    isRumourActive(): 0 | 1 {
        const now = this.world.getGameTimeValue();
        const weekMinutes = getMinutesPerWeek();
        const endTime = (this.rumourStartTime + RUMOUR_WEEKS * weekMinutes) | 0;
        return ((now | 0) < endTime) ? 1 : 0;
    }

    // Original: sub_432793 at 0x432793
    /**
     * Announces mayor's investigation of this player and timestamps its start.
     *
     * Posts message TEXT_GROUP.PLAYER 0x1b, then investigationStartTime = now.
     */
    startInvestigation() {
        const name = this.getName();
        const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0x1b);   // "Mayor declares that %s's affairs ..."
        const message = format(fmt, name);
        postGameMessage(MESSAGE_KIND.INFO, NO_MESSAGE_POS_U32, message);
        const now = this.world.getGameTimeValue();
        this.investigationStartTime = now | 0;
    }

    // Original: sub_432608 at 0x432608
    /**
     * Returns 1 while the mayor's investigation (income x0.85) is within its duration.
     *
     * now < investigationStartTime + INVESTIGATION_WEEKS weeks (signed).
     */
    isInvestigationActive(): 0 | 1 {
        const now = this.world.getGameTimeValue();
        const weekMinutes = getMinutesPerWeek();
        const endTime = (this.investigationStartTime + INVESTIGATION_WEEKS * weekMinutes) | 0;
        return ((now | 0) < endTime) ? 1 : 0;
    }

    // Original: sub_432a35 at 0x432a35
    /**
     * Timestamps the start of an FBI raid on this player.
     *
     * The raid's only effect: while isFbiRaidActive, the hourly PLAYER_EVENT.ECONOMY of a local player shows the FBI
     * banner, and the banner (CGameScreen.isBannerShown) blocks that human's map and HUD input until an ECONOMY event
     * after the raid's end hides it; the game menu still works. An AI target is not affected.
     */
    startFbiRaid() {
        const now = this.world.getGameTimeValue();
        this.fbiRaidStartTime = now | 0;
    }

    // Original: sub_432650 at 0x432650
    /**
     * Returns 1 while the FBI raid period (FBI_RAID_HOURS, 1800 game minutes) has not expired.
     *
     * now < fbiRaidStartTime + FBI_RAID_HOURS (signed).
     */
    isFbiRaidActive(): 0 | 1 {
        const now = this.world.getGameTimeValue();
        let raidEnd = Math.imul(getMinutesPerHour(), FBI_RAID_HOURS);
        raidEnd = (raidEnd + this.fbiRaidStartTime) | 0;
        return ((now | 0) < raidEnd) ? 1 : 0;
    }

    // Original: sub_432691 at 0x432691
    /**
     * Returns the fraction (0..1) of the FBI raid period elapsed.
     *
     * Returns clamp((double)(uint32)(now - fbiRaidStartTime) / (double)(uint32)(getMinutesPerHour() * FBI_RAID_HOURS),
     * 0, 1).
     */
    getFbiRaidProgress(): number {
        const gameTime = this.world.getGameTimeValue();
        let elapsed = gameTime;
        elapsed = (elapsed - this.fbiRaidStartTime) | 0;
        // (double)(uint32)elapsed
        let ratio = crtUint32ToDouble(elapsed);
        if (ratio < 0) {        // never true: the value is unsigned
            return 0;
        }
        const raidDuration = Math.imul(getMinutesPerHour(), FBI_RAID_HOURS);
        const durationFp = crtLoadDouble(crtUint32ToDouble(raidDuration));
        const quotient = div(fromDouble(ratio), durationFp);
        ratio = toDouble(quotient);
        if (1 < ratio) {
            return 1;
        }
        return ratio;
    }

    // Original: sub_432800 at 0x432800
    /**
     * Announces player was a snitch; each owned gangster defects with 30% chance.
     *
     * Posts message TEXT_GROUP.PLAYER 0x1c, then every living unit except money collectors of this player loses its
     * owner with a 30% roll (silent sound 0x2c first if this is the local player).
     */
    exposeAsSnitch() {
        const name = this.getName();
        const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0x1c);   // "Former FBI agent reveals ..."
        const message = format(fmt, name);
        postGameMessage(MESSAGE_KIND.INFO, NO_MESSAGE_POS_U32, message);
        const list = this.world.getCategoryList(WORLD_LIST.CHARACTERS);
        for (let entry = list.seek(LIST_OP.FIRST, 0); entry !== 0; entry = list.seek(LIST_OP.NEXT, 0)) {
            if (entry.isAlive() && entry.getUnitType() !== UNIT_TYPE.COLLECTOR && entry.getOwner() === this &&
                int16(randomBelow(100)) < 30) {
                if (this.isLocalPlayer()) {
                    playGameSound(0x2c, 0);                // slot 0x2c has no wave file, so this is silent
                }
                entry.setOwner(0);
            }
        }
    }

    // Original: sub_4328e7 at 0x4328e7
    /**
     * Announces player's death; gangsters defect 50%, businesses lost 25% each.
     *
     * Posts message TEXT_GROUP.PLAYER 0x1d. Units: like exposeAsSnitch with a 50% roll and silent sound 0x2d.
     * Buildings: every business (KIND.BUSINESS) of this player loses its owner with a 25% roll.
     */
    announceDeath() {
        const name = this.getName();
        const fmt = G.stringTable.getString(TEXT_GROUP.PLAYER, 0x1d);   // "Mayor announces that ... died ..."
        const message = format(fmt, name);
        postGameMessage(MESSAGE_KIND.INFO, NO_MESSAGE_POS_U32, message);
        const characters = this.world.getCategoryList(WORLD_LIST.CHARACTERS);
        for (let character = characters.seek(LIST_OP.FIRST, 0); character !== 0;
            character = characters.seek(LIST_OP.NEXT, 0)) {
            if (character.isAlive() && character.getUnitType() !== UNIT_TYPE.COLLECTOR && character.getOwner() === this &&
                int16(randomBelow(100)) < 50) {
                if (this.isLocalPlayer()) {
                    playGameSound(0x2d, 0);                // slot 0x2d has no wave file, so this is silent
                }
                character.setOwner(0);
            }
        }
        const buildings = this.world.getCategoryList(WORLD_LIST.BUILDINGS);
        for (let building = buildings.seek(LIST_OP.FIRST, 0); building !== 0;
            building = buildings.seek(LIST_OP.NEXT, 0)) {
            if (building.getKind() === KIND.BUSINESS && building.getOwner() === this && int16(randomBelow(100)) < 25) {
                building.setOwner(0);
            }
        }
    }

}

