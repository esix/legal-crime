// A computer-controlled player: periodically recomputes a plan (recruit, open businesses, attack the local player or
// a foreign unit near its recruit base) and gives orders to its idle units. Base CPlayer.
// "Base" here is the player's recruit base (CPlayer.findRecruitBase): its HQ, or else a training centre.
// aiParams holds 13 int32 tuning parameters (AI_PARAM), overwritten per difficulty by applyDifficulty. The difficulty
// is the second field of the episode's PLAYER line (world/episodeFile.ts, CAddEpisodePlayerControl).
// The think events run every three game hours, but the first ORDER_UNITS and EXECUTE_PLAN (hours 1 and 2) come
// before the first UPDATE_PLAN (hour 3): they act on the plan flags the constructor zeroed, so the units get no
// attack orders and the plan does nothing.
// Original: vtable 0x4911bc, size 0x244.
// <imports>
import { G } from "../runtime/globals.ts";
import { int16, ugt, uint16 } from "../runtime/mem.ts";
import { div, fromDouble, fromInt32, mul, x87Lt } from "../runtime/x87.ts";
import {
    CBribeAllocationCommand, CExtortCommand, CPlayer, CRecruitCommand, CUnitOrderCommand, CUpgradeBusinessCommand,
    ORDER_ACTION, setClass
} from "./classes.ts";
import { clock } from "./crt.ts";
import { BUSINESS_TYPES, BUSINESS_TYPE_COUNT, UNIT_TYPES } from "./gameData.ts";
import { getMinutesPerHour } from "./gameTime.ts";
import {
    BRIBE_BODY, BRIBE_BODY_COUNT, DISTRICT_CLASS, FAVOUR, ILLEGAL_KIND, KIND, LIST_OP, PERCENT, RELATION, UNIT_TYPE,
    WORLD_LIST
} from "./ids.ts";
import { aiRand } from "./random.ts";
import { scheduleFrom } from "./schedule.ts";
import { packPos, posX, posY } from "./world/pos.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type { CBusinessBuilding, CCharacter, CCommand, CLocalPlayer, CWorld } from "./classes.ts";

/**
 * Indices of aiParams.
 *
 * Source of truth: the reads in updatePlan, assignUnitOrder, orderIdleUnits and applyBribeAllocation; the defaults are
 * set in initAIPlayer and overwritten per difficulty by applyDifficulty.
 */
const AI_PARAM = {
    /** Nonzero: open businesses while the cash is above CASH_RESERVE. */
    OPEN_BUSINESSES: 0,
    /** Recruit thugs while the AI has fewer than this many. */
    THUG_TARGET: 1,
    /** Nonzero: recruit the best available unit while outgunned by the local player. */
    RECRUIT_WHEN_OUTGUNNED: 2,
    /** Recruit while the salaries stay below this percentage of the gross income. */
    SALARY_PERCENT: 3,
    /** Units other than cadillacs hunt for businesses while the net income is below this. */
    BUSINESS_HUNT_INCOME: 4,
    /** Budget shares in percent (applyBribeAllocation): savings, then the bribes of army, FBI, politician, police. */
    SAVINGS_SHARE: 5,
    ARMY_SHARE: 6,
    FBI_SHARE: 7,
    POLITICIAN_SHARE: 8,
    POLICE_SHARE: 9,
    /**
     * Nonzero: always recruit the best available unit, and attack the local player's recruit base when strong enough.
     */
    ATTACK_LOCAL_PLAYER: 10,
    /** Cash the AI keeps: it recruits and opens businesses only above it. */
    CASH_RESERVE: 11,
    /** A unit type the AI never gives orders to (the godfather). */
    UNORDERED_UNIT_TYPE: 12,
} as const;

// An idle unit at least this far from the recruit base is sent back to it (float32).
const BASE_RETURN_DISTANCE = 10;
// Initial "nearest so far" distance of openBusinessNearBase (float32).
const BUSINESS_SEARCH_START_DISTANCE = 10000000;
// Search radius of findForeignUnitNearBase around the recruit base (float32).
const FOREIGN_UNIT_DISTANCE = 30;
// chooseBusinessType affords a business type whose price is below the cash plus this.
const BUSINESS_BUDGET_SLACK = 100000;
// Start value of updatePlan's smallest income gap: 10000000000 truncated to 32 bits.
const INCOME_GAP_START = 0x540be400;
// With a foreign unit near the recruit base, the AI recruits while its cash is above -RECRUIT_DEBT_LIMIT.
const RECRUIT_DEBT_LIMIT = 60000;
// Net income above which the AI recruits to close the income gap to the local player.
const RICH_NET_INCOME = 2000000;
// Army strength value per unit type 0..12 (int16 table at 0x491188).
const UNIT_STRENGTH = [1, 4, 16, 6, 5, 14, 0, 0, 8, 10, 0, 0, 0];
// updatePlan: the AI is outgunned when the local player's strength + OUTGUNNED_MARGIN exceeds its own; otherwise it
// targets the local player (weakerLocalPlayer) when half its strength, rounded down, exceeds the local player's: a
// strength of at least twice the local player's plus 2 (11 against 5 does not, 12 does). Against a local strength
// under 3 the outgunned test decides first (4 against 0 is outgunned).
const OUTGUNNED_MARGIN = 5;
// updatePlan with AI_PARAM.ATTACK_LOCAL_PLAYER: the attack on the local player starts when the strength without the
// thugs reaches ATTACK_START_STRENGTH and stops when it falls below ATTACK_STOP_STRENGTH.
const ATTACK_START_STRENGTH = 12;
const ATTACK_STOP_STRENGTH = 7;
// Game hours between two runs of each think event (ORDER_UNITS, EXECUTE_PLAN, UPDATE_PLAN).
const AI_THINK_HOURS = 3;
// searchBusinessTargetNear gives up after this many rings.
const BUSINESS_SEARCH_RINGS = 500;
// Number of aiParams entries (AI_PARAM).
const AI_PARAM_COUNT = 13;

/**
 * Timer event codes of CAIPlayer (all but APPLY_BRIBES repeat every three game hours); the handler indexes them from
 * ORDER_UNITS.
 */
const AI_EVENT = {
    /** Give orders to the idle units. */
    ORDER_UNITS: 0x44d,
    /** Carry out the plan. */
    EXECUTE_PLAN: 0x44e,
    /** Recompute the plan. */
    UPDATE_PLAN: 0x44f,
    /** Post the bribe allocation (once). */
    APPLY_BRIBES: 0x450,
} as const;

// The AI parameters that each difficulty level sets (applyDifficulty), as [AI_PARAM, value] in the order the original
// sets them. The level is the second field of the episode's PLAYER line (0 there is a human player); levels 1..3 grow
// more active (bribes, businesses, thugs, salaries), 5 only lets the AI spend into debt, 6 is level 3 plus attacking
// the local player and the debt. Level 4 and other values change nothing. The shipped episodes use levels 2, 3, 4 and
// 6 (6, 6, 9 and 20 players); 1 and 5 are never used.
const LEVEL_3_PRESET: [number, number][] = [
    [AI_PARAM.SAVINGS_SHARE, 70], [AI_PARAM.ARMY_SHARE, 30], [AI_PARAM.FBI_SHARE, 0],
    [AI_PARAM.POLITICIAN_SHARE, 0], [AI_PARAM.POLICE_SHARE, 0], [AI_PARAM.OPEN_BUSINESSES, 1],
    [AI_PARAM.THUG_TARGET, 5], [AI_PARAM.RECRUIT_WHEN_OUTGUNNED, 1], [AI_PARAM.SALARY_PERCENT, 25],
];
const DIFFICULTY_PRESETS: ([number, number][] | undefined)[] = [
    undefined,
    [   // 1
        [AI_PARAM.SAVINGS_SHARE, 100], [AI_PARAM.ARMY_SHARE, 0], [AI_PARAM.FBI_SHARE, 0],
        [AI_PARAM.POLITICIAN_SHARE, 0], [AI_PARAM.POLICE_SHARE, 0], [AI_PARAM.OPEN_BUSINESSES, 0],
        [AI_PARAM.THUG_TARGET, 2], [AI_PARAM.RECRUIT_WHEN_OUTGUNNED, 0], [AI_PARAM.SALARY_PERCENT, 10],
    ],
    [   // 2
        [AI_PARAM.SAVINGS_SHARE, 70], [AI_PARAM.ARMY_SHARE, 30], [AI_PARAM.FBI_SHARE, 0],
        [AI_PARAM.POLITICIAN_SHARE, 0], [AI_PARAM.POLICE_SHARE, 0], [AI_PARAM.OPEN_BUSINESSES, 0],
        [AI_PARAM.THUG_TARGET, 2], [AI_PARAM.RECRUIT_WHEN_OUTGUNNED, 0], [AI_PARAM.SALARY_PERCENT, 20],
    ],
    LEVEL_3_PRESET,
    undefined,
    [[AI_PARAM.CASH_RESERVE, -20000]],   // 5
    [...LEVEL_3_PRESET, [AI_PARAM.ATTACK_LOCAL_PLAYER, 1], [AI_PARAM.CASH_RESERVE, -20000]],   // 6
];
// The parameters every AI starts with (initAIPlayer), as [AI_PARAM, value] in the order the original stores them;
// level 4 keeps them all.
const DEFAULT_AI_PARAMS: [number, number][] = [
    [AI_PARAM.OPEN_BUSINESSES, 1], [AI_PARAM.THUG_TARGET, 5], [AI_PARAM.RECRUIT_WHEN_OUTGUNNED, 1],
    [AI_PARAM.SALARY_PERCENT, 25], [AI_PARAM.BUSINESS_HUNT_INCOME, 400000], [AI_PARAM.ATTACK_LOCAL_PLAYER, 0],
    [AI_PARAM.CASH_RESERVE, 0], [AI_PARAM.UNORDERED_UNIT_TYPE, UNIT_TYPE.GODFATHER], [AI_PARAM.SAVINGS_SHARE, 60],
    [AI_PARAM.ARMY_SHARE, 30], [AI_PARAM.FBI_SHARE, 0], [AI_PARAM.POLITICIAN_SHARE, 0], [AI_PARAM.POLICE_SHARE, 10],
];

// vtable 0x4911bc
export class CAIPlayer extends CPlayer {
    // The plan flags recomputed by updatePlan (0/1). Two flags send the units against the local player's recruit
    // base, and differ by what turns them on:
    // - isAttackingWeakerLocalPlayer: weakerLocalPlayer is set (the strength comparison against the local player,
    //   OUTGUNNED_MARGIN) and foreignUnitTarget is not. Recomputed from 0 by every updatePlan.
    // - isInLocalPlayerAttackPhase: only with AI_PARAM.ATTACK_LOCAL_PLAYER (level 6), a hysteresis on the AI's own
    //   strength without thugs (on at ATTACK_START_STRENGTH, off below ATTACK_STOP_STRENGTH); kept between plans.
    // weakerLocalPlayer can only ever hold the local player, or 0 (updatePlan skips every other player).
    wantsRecruitBest = 0;                 // +0x1d4
    wantsRecruitThug = 0;                 // +0x1d8
    wantsOpenBusiness = 0;                // +0x1dc
    isOutgunned = 0;                      // +0x1e0
    isAttackingForeignUnit = 0;           // +0x1e4
    isAttackingWeakerLocalPlayer = 0;     // +0x1e8
    isInLocalPlayerAttackPhase = 0;    // +0x1ec
    weakerLocalPlayer: CPlayer | 0 = 0;   // +0x1f0
    foreignUnitTarget: CCharacter | 0 = 0; // +0x1f4 set by findForeignUnitNearBase
    businessPreference = 0;               // +0x1f8 1..3: ILLEGAL_KIND.BOOTLEGGING .. GAMBLING
    aiParams = new Int32Array(13);        // +0x210 int32[13]
    // Original: sub_461510 at 0x461510
    /**
     * Constructor (CAIPlayer).
     *
     * The arguments are forwarded to the CPlayer constructor.
     */
    initAIPlayer(cash: number, world: CWorld, playerId: number): this {
        this.initPlayer(cash, world, playerId);
        setClass(this, CAIPlayer);
        this.wantsRecruitThug = 0;
        this.wantsRecruitBest = 0;
        this.isOutgunned = 0;
        this.wantsOpenBusiness = 0;
        // CRT clock(), not rand()
        const ticks = clock();
        this.businessPreference = (((ticks | 0) % 3) + 1) | 0;
        // AI LCG seed (see aiRand), from clock() read again
        G.aiRandomState = ((clock() | 0) % 9999) | 0;
        this.foreignUnitTarget = 0;
        this.weakerLocalPlayer = 0;
        this.isAttackingForeignUnit = 0;
        this.isAttackingWeakerLocalPlayer = 0;
        this.isInLocalPlayerAttackPhase = 0;
        // Original quirk: these starting shares are fractions, while bribe shares are percents everywhere else
        // (initPlayer sets the kept share to 100; applyBribeAllocation later passes
        // AI_PARAM.SAVINGS_SHARE..POLICE_SHARE, 60/30/0/0/10 by default). So until the first AI_EVENT.APPLY_BRIBES,
        // three game hours in, an AI bribes the army and the police 0.2% of its bribe pool each (CPlayer.addIncome).
        CPlayer.prototype.setBribeShare.call(this, BRIBE_BODY.KEPT, Math.fround(0.6));        // float32 bits 0x3f19999a = 0.6f
        CPlayer.prototype.setBribeShare.call(this, BRIBE_BODY.ARMY, Math.fround(0.2));        // float32 bits 0x3e4ccccd = 0.2f
        CPlayer.prototype.setBribeShare.call(this, BRIBE_BODY.FBI, 0);
        CPlayer.prototype.setBribeShare.call(this, BRIBE_BODY.POLITICIAN, 0);
        CPlayer.prototype.setBribeShare.call(this, BRIBE_BODY.POLICE, Math.fround(0.2));      // float32 bits 0x3e4ccccd = 0.2f
        for (let i = 0; i < AI_PARAM_COUNT; i++) {
            this.aiParams[i] = 0;
        }
        // (The original writes out each store.)
        for (const [param, value] of DEFAULT_AI_PARAMS) {
            this.aiParams[param] = value;
        }
        return this;
    }

    // Original: sub_461690 at 0x461690
    /**
     * If the cell at pos holds an unowned or non-allied business, 50% chance to send unit against it.
     *
     * pos is packed (x | y<<16). If the cell at pos holds a business (KIND.BUSINESS) that is unowned or owned by
     * another player who is not an ally (RELATION.ALLY), a 50% AI roll passes and the building's district class is not
     * CENTER: posts a CExtortCommand and returns 1. Extorting unowned businesses is how an AI gets its legal buildings.
     */
    tryTargetBusinessAt(pos: PackedPos, unit: CCharacter): 0 | 1 {
        if (!this.world.isCellInMapBounds(pos)) {
            return 0;
        }
        const building = this.world.getStaticObjectAt(pos);
        if (building.getKind() !== KIND.BUSINESS) {
            return 0;
        }
        if (building.getOwner() === this) {
            return 0;
        }
        const owner = building.getOwner();
        if (this.getRelation(owner) === RELATION.ALLY) {
            return 0;
        }
        // The original tests rnd % 2 (signed), which is non-zero exactly when rnd is odd.
        const rnd = aiRand();               // AI LCG
        if ((rnd & 1) !== 0) {
            return 0;
        }
        if (building.getDistrictClass() === DISTRICT_CLASS.CENTER) {
            return 0;
        }
        const cmd = new CExtortCommand().initExtortCommand(this.world, building as CBusinessBuilding, unit);   // KIND.BUSINESS
        this.issueAsSelf(cmd);
        return 1;
    }

    // Original: sub_461781 at 0x461781
    /**
     * Scans growing square rings around the unit for an unowned or non-allied business to target.
     *
     * Calls tryTargetBusinessAt on each cell of a ring's border until one returns nonzero, for at most
     * BUSINESS_SEARCH_RINGS rings.
     */
    searchBusinessTargetNear(unit: CCharacter) {
        const pos = unit.getPosition();
        const unitX = posX(pos);               // low half; only 16-bit sums are used
        const unitY = posY(pos);               // high half; only 16-bit sums are used
        let ringMax = 1;
        let ringCount = 0;
        let ringMin = -1;
        let lastResult;
        let coord;
        for (;;) {
            if (ringMin <= ringMax) {
                // rows y = unitY + ringMin and y = unitY + ringMax, x from unitX + ringMin to unitX + ringMax
                coord = int16(ringMin + unitX);
                const xEnd = int16(ringMax + unitX);
                const yTop = int16(ringMin + unitY);
                const yBottom = int16(ringMax + unitY);
                do {
                    lastResult = this.tryTargetBusinessAt(packPos(coord, yTop), unit);
                    if (lastResult) {
                        return;
                    }
                    lastResult = this.tryTargetBusinessAt(packPos(coord, yBottom), unit);
                    if (lastResult) {
                        return;
                    }
                    coord = int16(coord + 1);
                } while (xEnd >= coord);
            }
            if (ringMin <= ringMax) {
                // columns x = unitX + ringMin and x = unitX + ringMax, y from unitY + ringMin to unitY + ringMax
                coord = int16(ringMin + unitY);
                const yEnd = int16(ringMax + unitY);
                const xLeft = int16(ringMin + unitX);
                const xRight = int16(ringMax + unitX);
                do {
                    lastResult = this.tryTargetBusinessAt(packPos(xLeft, coord), unit);
                    if (lastResult) {
                        return;
                    }
                    lastResult = this.tryTargetBusinessAt(packPos(xRight, coord), unit);
                    if (lastResult) {
                        return;
                    }
                    coord = int16(coord + 1);
                } while (yEnd >= coord);
            }
            ringCount++;
            if (ringCount > BUSINESS_SEARCH_RINGS) {
                return;
            }
            ringMin--;
            ringMax++;
        }
    }

    // Original: sub_4618d0 at 0x4618d0
    /**
     * Orders a unit to attack targets, hunt businesses, or return to the recruit base.
     *
     * Gives an idle AI unit an order: attack foreignUnitTarget, attack the local player's recruit base (by
     * isInLocalPlayerAttackPhase, then by isAttackingWeakerLocalPlayer; both skip an allied local player; all
     * ORDER_ACTION.ATTACK), or else, by net income vs AI_PARAM.BUSINESS_HUNT_INCOME,
     * either a business search (searchBusinessTargetNear) or an ORDER_ACTION.MOVE_ENGAGE order to its own recruit base
     * when the distance >= 10.0f. A thug always goes to the business search, so the AI only ever orders a thug to
     * extort a business (the search's CExtortCommand), never to attack.
     */
    assignUnitOrder(unit: CCharacter) {
        const disabled = unit.isAiControlDisabled();
        if (disabled !== 0) {
            return;
        }
        let unitType = unit.getUnitType();
        let toBusinessSearch = false;
        if (unitType === UNIT_TYPE.THUG) {
            toBusinessSearch = true;
        } else {
            if (this.isAttackingForeignUnit !== 0) {
                const cmd = new CUnitOrderCommand().initUnitOrderCommand(this.world, this.foreignUnitTarget as CCharacter, unit, ORDER_ACTION.ATTACK);
                this.issueAsSelf(cmd);
                return;
            }
            if (this.isInLocalPlayerAttackPhase !== 0) {
                const localPlayer = this.world.getLocalPlayer();
                if (this.getRelation(localPlayer) !== RELATION.ALLY) {
                    // (The original reads the world's local player again here.)
                    const localBase = (localPlayer as CLocalPlayer).findRecruitBase();
                    if (localBase === 0) {
                        return;
                    }
                    const cmd = new CUnitOrderCommand().initUnitOrderCommand(this.world, localBase, unit,
                        ORDER_ACTION.ATTACK);
                    this.issueAsSelf(cmd);
                    return;
                }
            }
            if (this.isAttackingWeakerLocalPlayer !== 0 && this.getRelation(this.weakerLocalPlayer) !== RELATION.ALLY) {
                // weakerLocalPlayer is set whenever this flag is
                const weakerPlayerBase = (this.weakerLocalPlayer as CPlayer).findRecruitBase();
                if (weakerPlayerBase === 0) {
                    return;
                }
                const cmd = new CUnitOrderCommand().initUnitOrderCommand(this.world, weakerPlayerBase, unit,
                    ORDER_ACTION.ATTACK);
                this.issueAsSelf(cmd);
                return;
            }
            if (this.getNetIncome() < this.aiParams[AI_PARAM.BUSINESS_HUNT_INCOME] &&
                unit.getUnitType() !== UNIT_TYPE.CADILLAC) {
                toBusinessSearch = true;
            }
        }
        if (toBusinessSearch) {
            this.searchBusinessTargetNear(unit);
            return;
        }
        unitType = unit.getUnitType();
        if (unitType === UNIT_TYPE.CADILLAC) {
            return;
        }
        const base = this.findRecruitBase();
        if (base === 0) {
            return;
        }
        const distance = base.getDistanceTo(unit);
        // already near the base
        if (distance < BASE_RETURN_DISTANCE) {
            return;
        }
        const cmd = new CUnitOrderCommand().initUnitOrderCommand(this.world, base, unit, ORDER_ACTION.MOVE_ENGAGE);
        this.issueAsSelf(cmd);
    }

    // Original: sub_461b80 at 0x461b80
    /** Posts a recruit command for a thug at the recruit base. */
    recruitThug() {
        const base = this.findRecruitBase();
        if (base === 0) {
            return;
        }
        const cmd = new CRecruitCommand().initRecruitCommand(this.world, base, UNIT_TYPE.THUG);
        this.issueAsSelf(cmd);
    }

    // Original: sub_461bd7 at 0x461bd7
    /**
     * Chooses the best recruitable unit type available from current favours.
     *
     * Thompson man, hit man, shotgun man or pistol man, the first whose recruit favour the player has; else thug.
     */
    chooseRecruitType() {
        if (this.hasFavoursFor(FAVOUR.RECRUIT_THOMPSON_MAN)) {
            return UNIT_TYPE.THOMPSON_MAN;
        }
        if (this.hasFavoursFor(FAVOUR.RECRUIT_HITMAN)) {
            return UNIT_TYPE.HITMAN;
        }
        if (this.hasFavoursFor(FAVOUR.RECRUIT_SHOTGUN_MAN)) {
            return UNIT_TYPE.SHOTGUN_MAN;
        }
        const favours = this.hasFavoursFor(FAVOUR.RECRUIT_PISTOL_MAN);
        return !favours ? UNIT_TYPE.THUG : UNIT_TYPE.PISTOL_MAN;
    }

    // Original: sub_461c40 at 0x461c40
    /** Posts a recruit command at the recruit base for the type chosen by chooseRecruitType. */
    recruitBestUnit() {
        const base = this.findRecruitBase();
        if (base === 0) {
            return;
        }
        const unitType = this.chooseRecruitType();
        const cmd = new CRecruitCommand().initRecruitCommand(this.world, base, unitType);
        this.issueAsSelf(cmd);
    }

    // Original: sub_461ca8 at 0x461ca8
    /**
     * Gives orders to every idle owned unit via assignUnitOrder.
     *
     * Skips money collectors, units of type AI_PARAM.UNORDERED_UNIT_TYPE, busy units and units under attack.
     */
    orderIdleUnits() {
        const objList = this.world.getCategoryList(WORLD_LIST.CHARACTERS);
        for (let unit = objList.seek(LIST_OP.FIRST, 0); unit !== 0; unit = objList.seek(LIST_OP.NEXT, 0)) {
            if (unit.isAlive() && unit.getUnitType() !== UNIT_TYPE.COLLECTOR &&
                unit.getUnitType() !== this.aiParams[AI_PARAM.UNORDERED_UNIT_TYPE] && unit.getOwner() === this &&
                unit.getCurrentCommand() === 0 && !unit.isInCombat()) {
                this.assignUnitOrder(unit);
            }
        }
    }

    // Original: sub_461d40 at 0x461d40
    /**
     * Picks the most expensive affordable business type fitting building and AI personality.
     *
     * Scans the 161 BUSINESS_TYPES and returns the index of the most expensive type (price) that matches the
     * building (districtClass == ANY or == the building's district class; tier equal to the building's current
     * type's tier), this AI's businessPreference (illegalKind), passes canOpenBusiness and is affordable
     * (cash + BUSINESS_BUDGET_SLACK > price, unsigned); else 0.
     * There is no weight to tune: businessPreference is fixed at creation and price decides. Permits narrow it further:
     * canOpenBusiness needs police favours (a politician's for PERMIT_CENTER_TIER2), bribe totals grow only in
     * CPlayer.addIncome or from a BRIBEADVANCE line (no shipped episode gives an AI one), and the 0.2% share of the
     * first hours (initAIPlayer) would need a 5000000 pool to reach the 10000 minTotal. So, by level and shipped AI
     * count:
     *   2 (6 AIs): OPEN_BUSINESSES 0, opens nothing;
     *   3 and 6 (26): POLICE_SHARE 0, so only slum rows priced below 100000, which need no permit: rows 43, 44 and 45,
     *     on a slum tier 1 building;
     *   4 (9): also rows with a police permit, once the favours are there. POLITICIAN_SHARE is 0 at every level, so no
     *     AI opens a center row priced 2000000 or more; tryTargetBusinessAt, how an AI gets a building, also refuses
     *     CENTER.
     * So a new row, unless it is a slum row priced below 100000, can only be opened by the 9 level 4 AIs.
     */
    chooseBusinessType(building: CBusinessBuilding) {
        const curType = building.getBusinessType();
        let bestCost = 0;
        let bestType = 0;
        // (A 16-bit do-while counter in the original; 0..160 fit, and the first test passes.)
        for (let bizType = 0; bizType < BUSINESS_TYPE_COUNT; bizType++) {
            const bizEntry = BUSINESS_TYPES[bizType];
            const districtClass = bizEntry.districtClass;
            let match = true;
            if (districtClass !== DISTRICT_CLASS.ANY && building.getDistrictClass() !== districtClass) {
                match = false;
            }
            if (match && bizEntry.tier === BUSINESS_TYPES[curType].tier &&
                bizEntry.illegalKind === this.businessPreference && this.canOpenBusiness(bizType)) {
                const budget = (this.getCash() + BUSINESS_BUDGET_SLACK) | 0;
                const cost = bizEntry.price;
                if (ugt(budget, cost) && cost > bestCost) {
                    bestType = bizType;
                    bestCost = bizEntry.price;
                }
            }
        }
        return bestType;
    }

    // Original: sub_461e10 at 0x461e10
    /**
     * Opens the best affordable business in the idle owned legal business nearest the recruit base.
     *
     * The candidates are this player's idle legal businesses (WORLD_LIST.BUILDINGS, KIND.BUSINESS) for which
     * chooseBusinessType returns nonzero; the nearest to the recruit base (start distance 10000000.0f) gets a
     * CUpgradeBusinessCommand with that type.
     */
    openBusinessNearBase() {
        let bestBuilding: CBusinessBuilding | 0 = 0;
        let bestDist = BUSINESS_SEARCH_START_DISTANCE;
        let bestType = 0;
        const base = this.findRecruitBase();
        if (base === 0) {
            return;
        }
        const objList = this.world.getCategoryList(WORLD_LIST.BUILDINGS);
        let building = objList.seek(LIST_OP.FIRST, 0);
        while (building !== 0) {
            if (building.getOwner() === this && building.getKind() === KIND.BUSINESS && (building as CBusinessBuilding).getIllegalKind() === ILLEGAL_KIND.LEGAL &&
                building.getCurrentCommand() === 0) {
                const distance = building.getDistanceTo(base);
                if (distance < bestDist) {
                    const bizType = this.chooseBusinessType(building as CBusinessBuilding);
                    if (bizType !== 0) {
                        bestType = bizType;
                        bestDist = distance;
                        bestBuilding = building as CBusinessBuilding;
                    }
                }
            }
            building = objList.seek(LIST_OP.NEXT, 0);
        }
        if (bestBuilding === 0) {
            return;
        }
        const cmd = new CUpgradeBusinessCommand().initUpgradeBusinessCommand(this.world, bestBuilding, bestType);
        this.issueAsSelf(cmd);
    }

    // Original: sub_461f24 at 0x461f24
    /**
     * Carries out plan flags: recruits best/thug if the recruit base is idle, then opens a business.
     *
     * Executes the plan flags set by updatePlan.
     */
    executePlan() {
        const base = this.findRecruitBase();
        if (base !== 0 && base.getCurrentCommand() === 0) {
            if (this.wantsRecruitBest !== 0) {
                this.recruitBestUnit();
            } else if (this.wantsRecruitThug !== 0) {
                this.recruitThug();
            }
        }
        if (this.wantsOpenBusiness !== 0) {
            this.openBusinessNearBase();
        }
    }

    // Original: sub_461f88 at 0x461f88
    /**
     * Measures a player's army: unit strength total, thug count and salary total.
     *
     * Over the player's alive units: the sum of the int16 strength table 0x491188[unit type], the sum of the
     * salaries and the number of thugs (int16). (The original returns the strength and stores the other
     * two through pointers.)
     */
    measureArmyStrength(player: CPlayer): { strength: number; thugCount: number; salaryTotal: number } {
        let strength = 0;
        let thugCount = 0;
        let salaryTotal = 0;
        const objList = this.world.getCategoryList(WORLD_LIST.CHARACTERS);
        let unit = objList.seek(LIST_OP.FIRST, 0);
        while (unit !== 0) {
            if (unit.isAlive() && unit.getOwner() === player) {
                const unitType = unit.getUnitType();
                strength = (strength + UNIT_STRENGTH[unitType]) | 0;
                const salary = unit.getSalary();
                salaryTotal = (salaryTotal + salary) | 0;
                if (unit.getUnitType() === UNIT_TYPE.THUG) {
                    thugCount = int16(thugCount + 1);
                }
            }
            unit = objList.seek(LIST_OP.NEXT, 0);
        }
        return { strength, thugCount, salaryTotal };
    }

    // Original: sub_462028 at 0x462028
    /**
     * Returns a unit not owned by this AI, not a money collector, within 30 cells of the recruit base, or 0.
     *
     * Returns the last matching unit in the list. "Foreign" is any owner but this AI: the test has no relation check,
     * so allied units and ownerless units (owner 0) count too.
     */
    findForeignUnitNearBase(): CCharacter | 0 {
        const objList = this.world.getCategoryList(WORLD_LIST.CHARACTERS);
        let unit = objList.seek(LIST_OP.FIRST, 0);
        const base = this.findRecruitBase();
        if (base === 0) {
            return 0;
        }
        let foreignUnit: CCharacter | 0 = 0;
        while (unit !== 0) {
            if (unit.isAlive() && unit.getOwner() !== this && unit.getUnitType() !== UNIT_TYPE.COLLECTOR) {
                const distance = base.getDistanceTo(unit);
                if (distance < FOREIGN_UNIT_DISTANCE) {
                    foreignUnit = unit;
                }
            }
            unit = objList.seek(LIST_OP.NEXT, 0);
        }
        return foreignUnit;
    }

    // Original: sub_4620d7 at 0x4620d7
    /**
     * Recomputes AI plan flags and target unit/player from strength, cash and income.
     *
     * The flags are wantsRecruitBest .. isInLocalPlayerAttackPhase. The strength and income comparisons skip every
     * player but the local (human) one, so weakerLocalPlayer is never another AI. Other AIs can still be hit:
     * tryTargetBusinessAt extorts any non-allied business and foreignUnitTarget is any unit not this AI's.
     */
    updatePlan() {
        // isInLocalPlayerAttackPhase is not cleared here
        this.wantsRecruitBest = 0;
        this.wantsRecruitThug = 0;
        this.wantsOpenBusiness = 0;
        this.isOutgunned = 0;
        this.isAttackingForeignUnit = 0;
        this.isAttackingWeakerLocalPlayer = 0;
        this.foreignUnitTarget = 0;
        this.weakerLocalPlayer = 0;
        const { strength, thugCount, salaryTotal } = this.measureArmyStrength(this);
        let incomeGap = INCOME_GAP_START;
        const objList = this.world.getCategoryList(WORLD_LIST.PLAYERS);
        let player = objList.seek(LIST_OP.FIRST, 0);
        if (player !== 0) {
            const halfStrength = (strength / 2) | 0;
            do {
                if (player !== this && player.isAlive() && this.world.getLocalPlayer() === player) {
                    const localStrength = this.measureArmyStrength(player).strength;
                    if (((localStrength + OUTGUNNED_MARGIN) | 0) > strength) {
                        this.isOutgunned = 1;
                    } else if (halfStrength > localStrength) {
                        this.weakerLocalPlayer = player;
                    }
                    const myIncome = this.getNetIncome();
                    if (((myIncome - player.getNetIncome()) | 0) < incomeGap) {
                        incomeGap = this.getNetIncome();
                        incomeGap = (incomeGap - player.getNetIncome()) | 0;
                    }
                }
                player = objList.seek(LIST_OP.NEXT, 0);
            } while (player !== 0);
        }
        this.foreignUnitTarget = this.findForeignUnitNearBase();
        // cash left after the planned recruits
        let budget = this.getCash();
        if (this.chooseRecruitType() !== UNIT_TYPE.THUG &&
            ((this.isOutgunned !== 0 && this.aiParams[AI_PARAM.RECRUIT_WHEN_OUTGUNNED] !== 0) ||
             this.aiParams[AI_PARAM.ATTACK_LOCAL_PLAYER] !== 0)) {
            const minCash = this.aiParams[AI_PARAM.CASH_RESERVE];
            if (minCash < budget || (budget > -RECRUIT_DEBT_LIMIT && this.foreignUnitTarget !== 0)) {
                this.wantsRecruitBest = 1;
                budget = (budget - UNIT_TYPES[this.chooseRecruitType()].cost) | 0;
            }
        }
        if (thugCount < this.aiParams[AI_PARAM.THUG_TARGET] && this.aiParams[AI_PARAM.CASH_RESERVE] < budget &&
            this.wantsRecruitBest === 0) {
            this.wantsRecruitThug = 1;
            budget = (budget - UNIT_TYPES[UNIT_TYPE.THUG].cost) | 0;
        }
        if (this.wantsRecruitBest === 0 && this.wantsRecruitThug === 0 &&
            this.aiParams[AI_PARAM.CASH_RESERVE] < budget) {
            // Recruit while the salaries stay below AI_PARAM.SALARY_PERCENT percent of the gross income.
            const fraction = div(fromInt32(this.aiParams[AI_PARAM.SALARY_PERCENT]), fromDouble(PERCENT));
            const salaryBudget = mul(fraction, fromInt32(this.grossIncome));
            if (x87Lt(fromInt32(salaryTotal), salaryBudget)) {
                this.wantsRecruitBest = 1;
                budget = (budget - UNIT_TYPES[this.chooseRecruitType()].cost) | 0;
            }
        }
        if (this.wantsRecruitBest === 0 && this.wantsRecruitThug === 0 && this.getNetIncome() > RICH_NET_INCOME &&
            this.aiParams[AI_PARAM.CASH_RESERVE] < budget && ((incomeGap / 2) | 0) > salaryTotal) {
            this.wantsRecruitBest = 1;
            budget = (budget - UNIT_TYPES[this.chooseRecruitType()].cost) | 0;
        }
        if (this.aiParams[AI_PARAM.CASH_RESERVE] < budget && this.aiParams[AI_PARAM.OPEN_BUSINESSES] !== 0) {
            this.wantsOpenBusiness = 1;
        }
        if (this.foreignUnitTarget !== 0) {
            this.isAttackingForeignUnit = 1;
        } else if (this.weakerLocalPlayer !== 0) {
            this.isAttackingWeakerLocalPlayer = 1;
        }
        if (this.aiParams[AI_PARAM.ATTACK_LOCAL_PLAYER] !== 0) {
            const strengthWithoutThugs = (strength - thugCount) | 0;
            if (strengthWithoutThugs >= ATTACK_START_STRENGTH) {
                this.isInLocalPlayerAttackPhase = 1;
            } else if (strengthWithoutThugs < ATTACK_STOP_STRENGTH) {
                this.isInLocalPlayerAttackPhase = 0;
            }
        }
    }

    // Original: sub_4623e4 at 0x4623e4
    /**
     * Posts a command setting the budget shares from AI_PARAM.SAVINGS_SHARE..POLICE_SHARE.
     *
     * The command is a CBribeAllocationCommand with the shares as float[5].
     */
    applyBribeAllocation() {
        const shares = new Float32Array(BRIBE_BODY_COUNT);  // float[5] stack local
        shares[BRIBE_BODY.KEPT] = this.aiParams[AI_PARAM.SAVINGS_SHARE];
        shares[BRIBE_BODY.ARMY] = this.aiParams[AI_PARAM.ARMY_SHARE];
        shares[BRIBE_BODY.FBI] = this.aiParams[AI_PARAM.FBI_SHARE];
        shares[BRIBE_BODY.POLITICIAN] = this.aiParams[AI_PARAM.POLITICIAN_SHARE];
        shares[BRIBE_BODY.POLICE] = this.aiParams[AI_PARAM.POLICE_SHARE];
        const cmd = new CBribeAllocationCommand().initBribeAllocationCommand(this.world, shares);
        this.issueAsSelf(cmd);
    }

    // Original: sub_462460 at 0x462460
    /** Sets an AI tuning parameter (aiParams[index], index an AI_PARAM). */
    setAiParam(index: number, value: number) {
        // Original bug: no bounds check; an index outside 0..12 writes past aiParams. All callers use 0..11.
        this.aiParams[index] = value | 0;
    }

    // Original: sub_462480 at 0x462480
    /**
     * Calls the CPlayer base, then schedules AI_EVENT.ORDER_UNITS .. APPLY_BRIBES 1, 2, 3 and 3 game hours from now.
     */
    onAddedToWorld() {
        super.onAddedToWorld();
        this.scheduleAfterHours(AI_EVENT.ORDER_UNITS, 1);
        this.scheduleAfterHours(AI_EVENT.EXECUTE_PLAN, 2);
        this.scheduleAfterHours(AI_EVENT.UPDATE_PLAN, AI_THINK_HOURS);
        this.scheduleAfterHours(AI_EVENT.APPLY_BRIBES, AI_THINK_HOURS);
    }

    /**
     * Schedules eventCode for this player the given number of game hours from now.
     *
     * Split from: CAIPlayer.onAddedToWorld (sub_462480) and onTimerEvent (sub_462590), the rescheduling code the
     * original repeats at each place.
     */
    private scheduleAfterHours(eventCode: number, hours: number) {
        const time = this.world.getGameTimeValue();
        const interval = getMinutesPerHour();
        scheduleFrom(this.world, this, eventCode, time, Math.imul(hours, interval));
    }

    /**
     * Issues the command on behalf of this player.
     *
     * Helper (not an original function). The original repeats this command issuing code of the AI at each place.
     */
    private issueAsSelf(cmd: CCommand) {
        const issuerId = this.getObjectId();
        cmd.setIssuingPlayerId(issuerId);
        this.world.issueCommand(cmd);
    }

    // Original: sub_462590 at 0x462590
    /**
     * Events AI_EVENT.ORDER_UNITS .. APPLY_BRIBES run orderIdleUnits / executePlan / updatePlan /
     * applyBribeAllocation (the first three reschedule themselves); other codes go to the CPlayer base handler.
     *
     * (The original switches through a jump table on code - ORDER_UNITS.)
     */
    onTimerEvent(eventCode: number) {
        switch (int16(eventCode)) {
            case AI_EVENT.ORDER_UNITS:
                this.orderIdleUnits();
                this.scheduleAfterHours(AI_EVENT.ORDER_UNITS, AI_THINK_HOURS);
                break;
            case AI_EVENT.EXECUTE_PLAN:
                this.executePlan();
                this.scheduleAfterHours(AI_EVENT.EXECUTE_PLAN, AI_THINK_HOURS);
                break;
            case AI_EVENT.UPDATE_PLAN:
                this.updatePlan();
                this.scheduleAfterHours(AI_EVENT.UPDATE_PLAN, AI_THINK_HOURS);
                break;
            case AI_EVENT.APPLY_BRIBES:
                this.applyBribeAllocation();
                break;
            default:
                return super.onTimerEvent(eventCode);
        }
        return 1;
    }

    // Original: sub_4626b5 at 0x4626b5
    /**
     * Overwrites AI tuning parameters according to the difficulty level.
     *
     * Only the low word of level is read. Sets the AI parameters of DIFFICULTY_PRESETS[level] through setAiParam, in
     * order; other levels change nothing.
     */
    applyDifficulty(level: number) {
        const preset = DIFFICULTY_PRESETS[uint16(level)];
        if (preset === undefined) {
            return;
        }
        // (The original writes out the setAiParam calls of each level.)
        for (const [param, value] of preset) {
            this.setAiParam(param, value);
        }
    }

    // Original: sub_462940 at 0x462940
    /** Returns player index + 1. */
    getPlayerNumber() {
        // Divergence: the original computes only a 16-bit value and leaves the upper half of the return register
        // stale; the port returns the 16-bit value. Each caller extends it itself, so nothing differs.
        return int16(this.playerIndex + 1);
    }

}
