// A business building on a city block (extends CStaticObject): its business type (an index into BUSINESS_TYPES,
// gameData.ts), owner, name, income, hit points and current command.
// Handles income timers, capture attempts, the info-panel buttons and drawing.
// The building sprites are drawn in business/drawing.ts, the capture rules are in business/capture.ts and the info
// panel buttons in business/infoPanel.ts. The income formula is written out above recomputeEconomy in
// player/economy.ts.
// Original: vtable 0x4803cc, size 0xd8.
// <imports>
import { G } from "../runtime/globals.ts";
import { cbyte, int16, uge, uint16 } from "../runtime/mem.ts";
import { div, fromDouble, fromInt32, mul, sub, toFloat32, x87Lt } from "../runtime/x87.ts";
import { playGameSound, postGameMessage } from "./app.ts";
import { attemptBusinessCapture } from "./business/capture.ts";
import { drawBusiness } from "./business/drawing.ts";
import { drawBusinessInfoPanel } from "./business/infoPanel.ts";
import {
    CGameTimeValue, CObjectActionCommand, CPoliceRaidCommand, CRepairCommand, CStaticObject, CUpgradeBusinessCommand,
    NAME_KIND, isRecruitCommand, setClass
} from "./classes.ts";
import { crtFtoUint16Of, crtFtol, crtLoadDouble, crtUint32ToDouble, format } from "./crt.ts";
import { DEMOLISH_FAVOURS, findFavourLadderStep } from "./favours.ts";
import { BUSINESS_TYPES, UNIT_TYPES } from "./gameData.ts";
import { addGameTime, getMinutesPerHour, getMinutesPerWeek } from "./gameTime.ts";
import { BLOCK_COMMAND, BUILDING_COMMAND, BUILDING_PORTRAIT, BUSINESS_PORTRAIT } from "./hudIds.ts";
import {
    BUSINESS_CATEGORY, BUSINESS_TIER, CONVERSION_NOTICE, DISTRICT_CLASS, ILLEGAL_KIND, KIND, MESSAGE_KIND, NOTIFY,
    RELATION, STRUCTURE_KIND, UNIT_TYPE, WORLD_LIST
} from "./ids.ts";
import { randomBelow } from "./random.ts";
import { scheduleAfter } from "./schedule.ts";
import { SOUND } from "./soundIds.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { packPos, posX, posY } from "./world/pos.ts";
import type { PackedPos } from "./world/pos.ts";
import { BUILDING_VISION_RADIUS } from "./world/vision.ts";
// </imports>
import type {
    CCharacter, CCityBlock, CCommand, CMapObject, CMobileObject, CPlayer, CTileSet, CWorld
} from "./classes.ts";

/** Timer event codes of CBusinessBuilding. */
const BUSINESS_EVENT = {
    /** Income slot (business types with a nonzero income): see onIncomeSlotEvent. */
    INCOME_SLOT: 1,
    /** Weekly reset of the income percentage (always 100 already); an unowned business also drops its income. */
    WEEKLY_RESET: 2,
    /** Periodic collector flag refresh, scan and repair. */
    SCAN: 4,
} as const;

// Original quirk: not the number of slots in a week. A slot is a week / 441, truncated to 22 game minutes
// (incomeSlotLength), so a week holds about 458 slots, and each still adds or costs income / 441 (onIncomeSlotEvent).
// A business really earns (or costs) about 3.9% more than computeIncome() (which equals its table income only at full
// condition with every factor at 1), and more than netIncome and grossIncome show.
const INCOME_WEEK_DIVISOR = 441;

// Full income percent (float32 100).
const FULL_INCOME_PERCENT = 100;
// Income factor of legal businesses by district class (float32; a slum uses 1).
const MIDDLE_CLASS_INCOME_FACTOR = 1.25;
const CENTER_INCOME_FACTOR = 1.875;
// A business sells for this fraction of its price (double).
const SALE_PRICE_FACTOR = 0.5;
// Condition income factor: 0 at or below CONDITION_ZERO_FRACTION of max HP, rising over CONDITION_RAMP_FRACTION
// of max HP (doubles).
const CONDITION_ZERO_FRACTION = 0.75;
const CONDITION_RAMP_FRACTION = 0.25;
// Repair cost per HP is (price / max HP) * REPAIR_COST_FACTOR (float32).
const REPAIR_COST_FACTOR = 0.5;
// Hit points a business below its maximum regains at each hourly BUSINESS_EVENT.SCAN, unless it is owned and illegal.
// A repair (CRepairCommand, REPAIR_STEP_HP) adds the same amount per hour on its own schedule.
const SCAN_HEAL_HP = 5;
// Mouse hit-test heights of a seen business (getPickHeight): how far above its cell's screen position, in pixels, a
// click still picks it (the pick walk in gameScreen/mapView.ts). A business with no owner is lower than an owned one.
const NO_OWNER_PICK_HEIGHT = 28;
const OWNED_PICK_HEIGHT = 44;

export class CBusinessBuilding extends CStaticObject {
    businessName = "";                  // +0x44 int8[100]
    accumulatedIncome = 0;              // +0xa8
    unusedAc = 0;                       // +0xac int8, only zeroed by the constructor
    unusedB0 = 0;                       // +0xb0 only zeroed by the constructor
    businessType = 0;                   // +0xb4 index into BUSINESS_TYPES
    unusedTimeB8 = new CGameTimeValue(); // +0xb8 CGameTimeValue
    // Always 100 (the constructor and WEEKLY_RESET), so the income factor is 1.0
    incomePercent = 0;                  // +0xbc int16
    incomePercentF = 0;                 // +0xc0 float, copy of incomePercent; never read
    currentCommand: CCommand | 0 = 0;   // +0xc4 a running repair, upgrade or recruitment
    buildingAnimFrame = 0;              // +0xc8
    collectorActive = 0;                // +0xcc
    lastDamageTime = new CGameTimeValue(); // +0xd0 CGameTimeValue
    displayedBusinessType = 0;          // +0xd4

    // ---- Construction and timer events ----

    // Original: sub_420c90 at 0x420c90
    /** Constructor (CBusinessBuilding). */
    initBusinessBuilding(world: CWorld, packedPos: PackedPos, owner: CPlayer | 0, businessIdx: number): this {
        this.initStaticObject(world, packedPos);
        this.unusedTimeB8.clearValue();
        this.lastDamageTime.clearValue();
        setClass(this, CBusinessBuilding);
        this.owner = owner;
        this.businessType = businessIdx | 0;
        const randomName = this.world.pickUniqueRandomName(NAME_KIND.BUSINESS, owner) as string;   // a business name is always found
        CBusinessBuilding.prototype.setBusinessName.call(this, randomName);
        this.accumulatedIncome = 0;
        this.unusedAc = 0;
        this.unusedB0 = 0;
        this.incomePercent = FULL_INCOME_PERCENT;
        // float32 100.0
        this.incomePercentF = FULL_INCOME_PERCENT;
        this.hitPoints = CBusinessBuilding.prototype.getMaxHitPoints.call(this) & 0xffff;
        this.currentCommand = 0;
        this.unusedTimeB8.setValue(0);
        this.buildingAnimFrame = 0;
        this.collectorActive = 1;
        // Original quirk: the game clock starts at 0, so isInCombat() is 1 until game minute 50 and every
        // business the local player has seen blinks on the minimap (shouldFlashOnMinimap) until then.
        const damageTime = (-10) >>> 0;
        this.lastDamageTime.setValue(damageTime);
        this.displayedBusinessType = businessIdx | 0;
        return this;
    }

    // Original: sub_420d80 at 0x420d80
    /** Schedules the timer events BUSINESS_EVENT.INCOME_SLOT, BUSINESS_EVENT.WEEKLY_RESET and BUSINESS_EVENT.SCAN. */
    onAddedToWorld() {
        super.onAddedToWorld();
        const now = this.world.getGameTimeValue();
        this.world.scheduleEvent(this, BUSINESS_EVENT.INCOME_SLOT, now);
        scheduleAfter(this.world, this, BUSINESS_EVENT.WEEKLY_RESET, getMinutesPerWeek());
        this.world.scheduleEvent(this, BUSINESS_EVENT.SCAN, this.world.getGameTimeValue());   // the time read again
        this.world.addToCategoryList(this, WORLD_LIST.BUILDINGS);
        if (this.owner === 0) {
            return;
        }
        const localPlayer = this.world.getLocalPlayer();
        if (localPlayer !== this.owner) {
            return;
        }
        this.world.addToCategoryList(this, WORLD_LIST.LOCAL_BUILDINGS);
        this.updateRelation();
    }

    // Original: sub_420ed5 at 0x420ed5
    /**
     * Handles the building's timer events.
     *
     * BUSINESS_EVENT.SCAN: refreshes the collector flag, scans around, heals SCAN_HEAL_HP hit points (unless owned and
     * illegal) and reschedules.
     *
     * BUSINESS_EVENT.INCOME_SLOT: income tick (onIncomeSlotEvent). BUSINESS_EVENT.WEEKLY_RESET: weekly reset of the
     * income percentage. Returns 1.
     */
    onTimerEvent(eventCode: number) {
        const code = int16(eventCode);
        if (code === BUSINESS_EVENT.SCAN) {
            const blk = this.parentBlock as CCityBlock;
            this.collectorActive = blk.getCollectorStatusFor(this) | 0;
            this.scanSurroundings();
            let skip = false;
            if (this.owner !== 0 && this.getIllegalKind() !== ILLEGAL_KIND.LEGAL) {
                skip = true;
            }
            if (!skip) {
                const maxHp = this.getMaxHitPoints();
                if (maxHp > uint16(this.hitPoints)) {
                    this.adjustHitPoints(SCAN_HEAL_HP, 0);
                }
            }
            scheduleAfter(this.world, this, BUSINESS_EVENT.SCAN, getMinutesPerHour());
            return 1;
        }
        // INCOME_SLOT and WEEKLY_RESET reschedule themselves only for a nonzero income. No shipped business type has
        // income 0, so they always continue; a row with income 0 would stop both for good, even after a conversion.
        if (code === BUSINESS_EVENT.INCOME_SLOT && BUSINESS_TYPES[this.businessType].income !== 0) {
            return this.onIncomeSlotEvent();
        }
        if (code === BUSINESS_EVENT.WEEKLY_RESET && BUSINESS_TYPES[this.businessType].income !== 0) {
            this.incomePercent = FULL_INCOME_PERCENT;
            // float32 100.0
            this.incomePercentF = FULL_INCOME_PERCENT;
            if (this.owner === 0) {
                this.collectIncome();
            }
            scheduleAfter(this.world, this, BUSINESS_EVENT.WEEKLY_RESET, getMinutesPerWeek());
        }
        return 1;
    }

    // ---- Type and name ----

    // Original: sub_421c53 at 0x421c53
    getKind() {
        return KIND.BUSINESS;
    }

    // Original: sub_423a00 at 0x423a00
    getStructureKind() {
        return STRUCTURE_KIND.BUSINESS;
    }

    // Original: sub_423a40 at 0x423a40
    /** Returns the business type index. */
    getBusinessType() {
        return this.businessType;
    }

    // Original: sub_423861 at 0x423861
    /** BUSINESS_CATEGORY of the business type (BUSINESS_TYPES category). */
    getBusinessCategory() {
        return BUSINESS_TYPES[this.businessType].category;
    }

    // Original: sub_422c60 at 0x422c60
    /** Illegal-activity kind of the business type (BUSINESS_TYPES illegalKind; 0 = legal). */
    getIllegalKind() {
        return BUSINESS_TYPES[this.businessType].illegalKind;
    }

    // Original: sub_423840 at 0x423840
    /** Returns 1 if the business type's illegal kind is nonzero. */
    isIllegal(): 0 | 1 {
        return BUSINESS_TYPES[this.businessType].illegalKind >= 1 ? 1 : 0;
    }

    // Original: sub_421cc0 at 0x421cc0
    /** Returns the type name (a string-table string or a constant); unknown businesses get a generic name. */
    getTypeName() {
        if (this.localRelation !== RELATION.UNSEEN) {
            return BUSINESS_TYPES[this.displayedBusinessType].name;
        }
        return G.stringTable.getString(TEXT_GROUP.BUSINESS, 0x13);   // "Building"
    }

    // Original: sub_423930 at 0x423930
    /**
     * Sets the business name (up to 100 chars).
     *
     * Also called directly by the constructor.
     */
    setBusinessName(name: string) {
        this.businessName = name.slice(0, 100);     // strncpy into char[0x64]
        return this.businessName;
    }

    // Original: sub_423960 at 0x423960
    getDisplayName() {
        return this.businessName;
    }

    // Original: sub_422070 at 0x422070
    /** Converts to a new business type, adjusts HP and notifies. */
    setBusinessType(businessType: number) {
        let wasFull = false;
        const oldMaxHp = this.getMaxHitPoints();
        const oldHp = uint16(this.hitPoints);
        if (oldMaxHp === oldHp) {
            wasFull = true;
        }
        this.businessType = businessType | 0;
        const newMaxHp = this.getMaxHitPoints();
        const hp = uint16(this.hitPoints);
        if (newMaxHp < hp || wasFull) {
            this.hitPoints = this.getMaxHitPoints() & 0xffff;
        }
        const localPlayer = this.world.getLocalPlayer();
        const owner = this.owner;
        if (localPlayer === owner) {
            this.updateRelation();
        } else {
            if (BUSINESS_TYPES[this.businessType].announcedOnConversion === CONVERSION_NOTICE.ANNOUNCED &&
                owner !== 0) {
                this.updateRelation();
                const name = this.getTypeName();
                const ownerPlayer = this.owner as CPlayer;
                const ownerName = ownerPlayer.getName();
                const fmt = G.stringTable.getString(TEXT_GROUP.BUSINESS, 0x16);   // "%s founds a %s."
                // Original bug: the unbounded sprintf can overflow the 0x100-byte buffer here; the port formats into a
                // JS string, so nothing is overwritten.
                const message = format(fmt, ownerName, name);
                const pos = this.getPosition();
                postGameMessage(MESSAGE_KIND.WARNING, pos, message);
            }
        }
    }

    // Original: sub_422d82 at 0x422d82
    /** Picks a new random business type from the block, resets income and owner. */
    rerollBusinessType() {
        if (!this.isOwnedByLocalPlayer()) {
            this.localRelation = RELATION.UNSEEN;
        }
        this.rerollAndRelease();
    }

    /**
     * Rerolls the business type for the block's district and the current tier, drops the accumulated income and
     * releases the business to no owner.
     *
     * Split from: CBusinessBuilding.rerollBusinessType (sub_422d82) and onObjectAction's SELL (sub_421e40), which each
     * have a copy of this tail.
     */
    private rerollAndRelease() {
        const tier = BUSINESS_TYPES[this.businessType].tier;
        const blk = this.parentBlock as CCityBlock;
        const districtClass = blk.getDistrictClass();
        const newType = (this.parentBlock as CCityBlock).pickRandomBusinessType(districtClass, tier);
        this.setBusinessType(newType);
        this.collectIncome();
        this.setOwner(0);
    }

    // ---- Ownership ----

    // Original: sub_4211f0 at 0x4211f0
    /**
     * Updates WORLD_LIST.LOCAL_BUILDINGS and posts the loss message for the local player, then registers the owner's
     * money collector with the block.
     *
     * The accrued income (accumulatedIncome) is cleared here only when an unowned business gets an owner. A business
     * that changes hands keeps it for the new owner; one released to no owner keeps it until the weekly reset of an
     * unowned business throws it away (rerollAndRelease collects it before releasing).
     */
    setOwner(owner: CPlayer | 0) {
        const oldOwner = this.owner;
        if (oldOwner !== owner) {
            let changed = false;
            if (oldOwner !== 0) {
                const localPlayer = this.world.getLocalPlayer();
                const own = this.owner as CPlayer;
                if (localPlayer === own && own.isAlive()) {
                    this.world.removeFromCategoryList(this, WORLD_LIST.LOCAL_BUILDINGS);
                    const typeName = this.getTypeName();
                    const fmt = G.stringTable.getString(TEXT_GROUP.BUSINESS, 0);   // "'%s' is lost."
                    // Original bug: the unbounded sprintf can overflow the 0x100-byte buffer here; the port formats
                    // into a JS string, so nothing is overwritten.
                    const message = format(fmt, typeName);
                    postGameMessage(MESSAGE_KIND.WARNING, this.cellPos, message);
                    changed = true;
                }
            }
            if (this.world.getLocalPlayer() === owner) {
                this.world.addToCategoryList(this, WORLD_LIST.LOCAL_BUILDINGS);
                changed = true;
            }
            if (this.owner === 0) {
                this.accumulatedIncome = 0;
            }
            this.owner = owner;
            if (changed) {
                this.updateRelation();
            }
        }
        const blk = this.parentBlock as CCityBlock;
        blk.ensureCollectorFor(this);
    }

    // Original: sub_420e50 at 0x420e50
    /** Updates the local relation (CMapObject.updateRelation), then makes the displayed business type the real one. */
    updateRelation() {
        super.updateRelation();
        const type = this.businessType;
        this.displayedBusinessType = type;
    }

    /** A capture attempt by attacker: 1 if not capturable or captured, else 0 (business/capture.ts). */
    attemptCapture(attacker: CCharacter, attemptCount: number): 0 | 1 { return attemptBusinessCapture(this, attacker, attemptCount); }

    // ---- HUD and info panel ----

    /** Sets up this building's HUD buttons and draws its portrait in the info panel (business/infoPanel.ts). */
    drawInfoPanel(surface: CTileSet, shiftHeld: number) { drawBusinessInfoPanel(this, surface, shiftHeld); }

    // Original: sub_422158 at 0x422158
    /** The info panel portrait, chosen from the block's district class, localRelation and the business tier. */
    getSpriteId() {
        if (this.parentBlock === 0) {
            return BUSINESS_PORTRAIT.NO_DISTRICT;
        }
        const blk = this.parentBlock;
        const districtClass = blk.getDistrictClass();
        if (districtClass === DISTRICT_CLASS.SLUM) {
            return BUILDING_PORTRAIT.SLUM;
        }
        // a seen business in a middle-class or center block shows a portrait for its tier
        if (districtClass === DISTRICT_CLASS.MIDDLE_CLASS) {
            if (this.localRelation !== RELATION.UNSEEN) {
                const tier = BUSINESS_TYPES[this.businessType].tier;
                if (tier === BUSINESS_TIER.LARGE) return BUSINESS_PORTRAIT.MIDDLE_TIER3;
                if (tier === BUSINESS_TIER.MEDIUM) return BUSINESS_PORTRAIT.MIDDLE_TIER2;
                if (tier === BUSINESS_TIER.SMALL) return BUSINESS_PORTRAIT.MIDDLE_TIER1;
                return BUILDING_PORTRAIT.MIDDLE_CLASS;
            }
            return BUILDING_PORTRAIT.MIDDLE_CLASS;
        }
        if (districtClass === DISTRICT_CLASS.CENTER) {
            if (this.localRelation !== RELATION.UNSEEN) {
                const tier = BUSINESS_TYPES[this.businessType].tier;
                // (no building has this tier)
                if (tier === BUSINESS_TIER.EXTRA_LARGE) return BUILDING_PORTRAIT.CENTER;
                if (tier === BUSINESS_TIER.LARGE) return BUSINESS_PORTRAIT.CENTER_TIER3;
                if (tier === BUSINESS_TIER.MEDIUM) return BUSINESS_PORTRAIT.CENTER_TIER2;
                return BUSINESS_PORTRAIT.MIDDLE_TIER2;   // the same portrait
            }
            return BUILDING_PORTRAIT.CENTER;
        }
        return BUSINESS_PORTRAIT.NO_DISTRICT;
    }

    // Original: sub_422c80 at 0x422c80
    /** Plays the selection sound for the business category. */
    setSelected(selected: number) {
        this.selected = selected | 0;
        if (this.localRelation !== RELATION.UNSEEN && selected === 1) {
            if (BUSINESS_TYPES[this.displayedBusinessType].illegalKind === ILLEGAL_KIND.LEGAL) {
                playGameSound(SOUND.BUSINESS, 0);
            } else {
                const category = BUSINESS_TYPES[this.displayedBusinessType].category;
                if (category === BUSINESS_CATEGORY.TRAINING_CENTER) {
                    playGameSound(SOUND.TRAINING_CENTER, 0);
                } else if (category === BUSINESS_CATEGORY.COLLECTION_CENTER) {
                    playGameSound(SOUND.COLLECTION_CENTER, 0);
                } else {
                    switch (BUSINESS_TYPES[this.displayedBusinessType].illegalKind) {
                        case ILLEGAL_KIND.BOOTLEGGING: playGameSound(SOUND.BOOTLEGGING, 0); break;
                        case ILLEGAL_KIND.ENTERTAINMENT: playGameSound(SOUND.ENTERTAINMENT, 0); break;
                        case ILLEGAL_KIND.GAMBLING: playGameSound(SOUND.GAMBLING, 0); break;
                        case ILLEGAL_KIND.TROUBLESHOOTING: playGameSound(SOUND.TROUBLE_SHOOTING, 0); break;
                        default: playGameSound(SOUND.BUSINESS, 0); break;
                    }
                }
            }
        } else if (selected === 1) {
            playGameSound(SOUND.SELECT, 0);
        }
        this.selectionMarkerFrame = 0;
        if (selected === 0 && this === G.businessMenuBuilding) {
            G.businessMenuBuilding = 0;
        }
        return;
    }

    // ---- Prices ----

    // Original: sub_421c80 at 0x421c80
    /** Price (BUSINESS_TYPES price) of the current business type. */
    getBusinessPrice() {
        return BUSINESS_TYPES[this.businessType].price;
    }

    // Original: sub_421ca0 at 0x421ca0
    /**
     * Price (BUSINESS_TYPES price) of the current business type; used for asset totals.
     *
     * Same code as getBusinessPrice.
     */
    getPropertyValue() {
        return BUSINESS_TYPES[this.businessType].price;
    }

    // Original: sub_422056 at 0x422056
    /** Price (BUSINESS_TYPES price) of an arbitrary business type. */
    getPriceOfType(businessType: number) {
        return BUSINESS_TYPES[businessType].price;
    }

    /**
     * Returns the money the owner gets for selling the business: price * SALE_PRICE_FACTOR (float64 0.5), truncated to
     * int32.
     *
     * Split from: CBusinessBuilding.onObjectAction (sub_421e40) and drawBusinessInfoPanel (sub_421370), which each
     * compute the sale price, for the SELL action and the sell button.
     */
    getSalePrice() {
        const price = fromInt32(BUSINESS_TYPES[this.businessType].price);
        return crtFtol(mul(price, fromDouble(SALE_PRICE_FACTOR)));
    }

    // Original: sub_422f13 at 0x422f13
    /** Repair cost per HP: trunc((property value / max HP, unsigned) * 0.5). */
    getRepairCost() {
        const propertyValue = this.getPropertyValue();
        const maxHp = this.getMaxHitPoints();
        // an unsigned divide in the original; price (0..7500000) and max HP (500..1500) fit in 31 bits for every
        // business type, so the signed quotient is the same
        const q = (propertyValue / maxHp) | 0;
        const d = crtUint32ToDouble(q);
        const quotient = crtLoadDouble(d);
        return crtFtol(mul(quotient, fromDouble(REPAIR_COST_FACTOR)));
    }

    // ---- Income ----

    // Original: sub_420e70 at 0x420e70
    /**
     * Returns the district income factor (1.0, 1.25, 1.875).
     *
     * The original stores the factor through a float* argument and returns that pointer; the port returns the value.
     */
    getDistrictIncomeFactor(): number {
        const blk = this.parentBlock as CCityBlock;
        const districtClass = blk.getDistrictClass();
        if (districtClass === DISTRICT_CLASS.SLUM) {
            return 1;
        }
        if (districtClass === DISTRICT_CLASS.MIDDLE_CLASS) {
            return MIDDLE_CLASS_INCOME_FACTOR;
        }
        return CENTER_INCOME_FACTOR;
    }

    // Original: sub_422e60 at 0x422e60
    /**
     * Returns the HP-ratio income factor.
     *
     * 1.0 at full HP, 0.0 at or below 75% of max HP, else (hp - 0.75 * maxHp) / (0.25 * maxHp).
     *
     * The original stores the factor (a float32) through a float* argument and returns that pointer; the port returns
     * the value.
     */
    getConditionIncomeFactor(): number {
        let maxHp = this.getMaxHitPoints();
        let hp = uint16(this.hitPoints);
        if (maxHp === hp) {
            return 1;
        }
        maxHp = this.getMaxHitPoints();
        const zeroLevel = mul(fromInt32(maxHp | 0), fromDouble(CONDITION_ZERO_FRACTION));
        hp = uint16(this.hitPoints);
        // 0.75 * maxHp >= hp, or unordered
        if (!x87Lt(zeroLevel, fromInt32(hp))) {
            return 0;
        }
        const hpX87 = fromInt32(hp);
        maxHp = this.getMaxHitPoints();
        const aboveZeroLevel = sub(hpX87, mul(fromInt32(maxHp | 0), fromDouble(CONDITION_ZERO_FRACTION)));
        maxHp = this.getMaxHitPoints();
        const rampWidth = mul(fromInt32(maxHp | 0), fromDouble(CONDITION_RAMP_FRACTION));
        return toFloat32(div(aboveZeroLevel, rampWidth));
    }

    // Original: sub_423a20 at 0x423a20
    /** Income of the current business type, through computeIncomeForType (the factors and the owner's kind multiplier). */
    computeIncome() {
        return this.computeIncomeForType(this.businessType);
    }

    // Original: sub_422af4 at 0x422af4
    /**
     * Income of businessType (the formula is in the player/economy.ts header), with the owner's kind multiplier of the
     * current type's illegal kind (getKindMultiplier).
     */
    computeIncomeForType(businessType: number) {
        const baseIncome = BUSINESS_TYPES[businessType].income;
        if (baseIncome < 0) {
            return baseIncome;
        }
        let income = this.scaleTableIncome(businessType);
        if (this.owner !== 0) {
            const acc = fromInt32(income);
            const illegalKind = this.getIllegalKind();
            const owner = this.owner;
            const kindMultiplier = owner.getKindMultiplier(illegalKind);
            const product = mul(fromDouble(kindMultiplier), acc);
            income = crtFtol(product);
        }
        return income;
    }

    /**
     * Scales businessType's table income by incomePercent, the condition factor and, for a legal type, the district
     * factor: the income formula of the player/economy.ts header up to the owner's kind multiplier.
     *
     * Split from: CBusinessBuilding.computeIncomeForType (sub_422af4) and computeIncomeWithoutKindMultiplier
     * (sub_422bc5), which share this part after their negative-income test.
     */
    private scaleTableIncome(businessType: number) {
        const percentShare = div(fromInt32(int16(this.incomePercent)), fromDouble(FULL_INCOME_PERCENT));
        const percentIncome = mul(percentShare, fromInt32(BUSINESS_TYPES[businessType].income));
        const conditionFactor = this.getConditionIncomeFactor();
        const income = crtFtol(mul(fromDouble(conditionFactor), percentIncome));
        if (BUSINESS_TYPES[businessType].illegalKind !== ILLEGAL_KIND.LEGAL) {
            return income;
        }
        const districtFactor = this.getDistrictIncomeFactor();
        return crtFtol(mul(fromDouble(districtFactor), fromInt32(income)));
    }

    // Original: sub_422bc5 at 0x422bc5
    /** computeIncome without the owner's kind multiplier: the scaled table income (a negative one as it is). */
    computeIncomeWithoutKindMultiplier() {
        const baseIncome = BUSINESS_TYPES[this.businessType].income;
        if (baseIncome < 0) {
            return baseIncome;
        }
        return this.scaleTableIncome(this.businessType);
    }

    /**
     * Handles BUSINESS_EVENT.INCOME_SLOT (business types with a nonzero income).
     *
     * Each slot adds income / INCOME_WEEK_DIVISOR of a positive weekly income (while no brownout runs in the block, no
     * command runs and collectorActive is set); the same share of a negative income is paid by the owner. Reschedules
     * for the next slot with a random jitter. Returns 1.
     *
     * Split from: CBusinessBuilding.onTimerEvent (sub_420ed5), from 0x42101f, split out only for readability.
     */
    private onIncomeSlotEvent() {
        const nowValue = this.world.getGameTimeValue() >>> 0;
        const minutesPerWeek = getMinutesPerWeek();
        const minuteOfWeek = nowValue % minutesPerWeek;
        const slot = (minuteOfWeek / incomeSlotLength()) | 0;
        if (BUSINESS_TYPES[this.businessType].income > 0) {
            const blk = this.parentBlock as CCityBlock;
            if (blk.isBrownoutOver() && this.getCurrentCommand() === 0 && this.collectorActive !== 0) {
                const income = this.computeIncome();
                this.accumulatedIncome = (this.accumulatedIncome + (((income >>> 0) / INCOME_WEEK_DIVISOR) >>> 0)) | 0;
            }
            this.scheduleNextIncomeSlot(nowValue, slot);
            return 1;
        }
        const netIncome = this.computeIncome();
        // signed, truncates toward 0
        const upkeep = (((-netIncome) | 0) / INCOME_WEEK_DIVISOR) | 0;
        const owner = this.owner;
        if (owner) {
            owner.spendMoney(upkeep);
        }
        this.scheduleNextIncomeSlot(nowValue, slot);
        return 1;
    }

    /**
     * Schedules the next BUSINESS_EVENT.INCOME_SLOT at the start of slot + 1 of the current week plus a random jitter
     * below one slot.
     *
     * Split from: CBusinessBuilding.onTimerEvent (sub_420ed5), by way of onIncomeSlotEvent, which repeats this
     * rescheduling code on both paths.
     */
    private scheduleNextIncomeSlot(nowValue: number, slot: number) {
        const weekLen = getMinutesPerWeek();
        const weeks = (nowValue / getMinutesPerWeek()) >>> 0;   // the week length read again
        // low 32 bits kept
        const weekStart = Math.imul(weekLen, weeks) >>> 0;
        const slotLen = incomeSlotLength();
        const nextSlot = (slot + 1) | 0;
        const slotOffset = Math.imul(slotLen, nextSlot) >>> 0;
        const nextSlotTime = (weekStart + slotOffset) | 0;
        const jitter = randomBelow(incomeSlotLength());
        const wakeTime = (nextSlotTime + int16(jitter)) | 0;
        this.world.scheduleEvent(this, BUSINESS_EVENT.INCOME_SLOT, wakeTime >>> 0);
    }

    // Original: sub_422224 at 0x422224
    /** Returns the accumulated income and resets it to 0. */
    collectIncome() {
        const income = this.accumulatedIncome;
        this.accumulatedIncome = 0;
        return income;
    }

    // Original: sub_423a80 at 0x423a80
    /** Returns the accumulated, not yet collected income. */
    getAccumulatedIncome() {
        return this.accumulatedIncome;
    }

    // Original: sub_423a60 at 0x423a60
    /** Returns the cached collector-active flag taken from the block. */
    getCollectorStatus() {
        return this.collectorActive;
    }

    // ---- Combat ----

    // Original: sub_4234a3 at 0x4234a3
    /** BUSINESS_TYPES maxHitPoints. */
    getMaxHitPoints() {
        return BUSINESS_TYPES[this.businessType].maxHitPoints;
    }

    // Original: sub_423800 at 0x423800
    /** Adjusts the hit points (CMapObject.adjustHitPoints), then records the time of the damage. */
    adjustHitPoints(delta: number, source: CMapObject | 0) {
        super.adjustHitPoints(delta, source);
        this.lastDamageTime.setValue(this.world.getGameTimeValue());
    }

    // Original: sub_4237b0 at 0x4237b0
    /** Returns 1 if lastDamageTime + one game hour >= now (unsigned). */
    isInCombat(): 0 | 1 {
        const interval = getMinutesPerHour();
        const expiry = addGameTime(this.lastDamageTime.value, interval);
        const now = this.world.getGameTimeValue();
        return uge(expiry, now) ? 1 : 0;
    }

    // Original: sub_4234c0 at 0x4234c0
    getVisionRadius() {
        return BUILDING_VISION_RADIUS;
    }

    // Original: sub_423500 at 0x423500
    /**
     * Fortifications (BUSINESS_CATEGORY.FORTIFICATION, which can shoot) scan the visibility grid
     * G.businessVisionGrid for a visible hostile or unowned character and attack the last one found; they also
     * reveal the area for their local owner.
     *
     * Other buildings of the local player use the base scan.
     */
    scanSurroundings(): void {
        const localPlayer = this.world.getLocalPlayer();
        if (localPlayer === this.owner) {
            const ownCategory = this.getBusinessCategory();
            if (ownCategory !== BUSINESS_CATEGORY.FORTIFICATION) {
                super.scanSurroundings();
                return;
            }
        }
        const category = this.getBusinessCategory();
        if (category !== BUSINESS_CATEGORY.FORTIFICATION) {
            return;
        }
        const target = this.findFortificationTarget();
        if (target === 0) {
            return;
        }
        this.attack(target);
        if (!this.isVisible() && !target.isVisible()) {
            if (target.getKind() !== KIND.CHARACTER) {
                return;
            }
            const host = target.getHostObject();
            if (!host.isVisible()) {
                return;
            }
        }
        playGameSound(SOUND.GUN, 0);
    }

    /**
     * Fills G.businessVisionGrid and walks its square: reveals each visible cell and its occupant to a local owner, and
     * returns the last occupant that isFortificationTarget accepts, or 0.
     *
     * Split from: CBusinessBuilding.scanSurroundings (sub_423500).
     */
    private findFortificationTarget(): CCharacter | 0 {
        let target: CCharacter | 0 = 0;
        const visionRadius = this.getVisionRadius();
        const radius = int16(visionRadius);
        this.world.computeVisibilityArea(G.businessVisionGrid, this.cellPos, visionRadius);
        const centerX = posX(this.cellPos);
        const centerY = posY(this.cellPos);
        for (let x = int16(centerX - radius); (centerX + radius) >= x; x = int16(x + 1)) {
            for (let y = int16(centerY - radius); (centerY + radius) >= y; y = int16(y + 1)) {
                if (!this.world.isCellInMapBounds(packPos(x, y))) {
                    continue;
                }
                const gridX = int16(x - centerX + radius);
                const gridY = int16(y - centerY + radius);
                // The original does no bounds check on this index; cbyte throws if it falls outside
                // the 964-byte buffer.
                const idx = ((2 * radius + 1) * gridY) + gridX;
                if (cbyte(G.businessVisionGrid, idx) === 0) {
                    continue;
                }
                const cellObj = this.world.getStaticObjectAt(packPos(x, y));
                const occupant = cellObj.getFirstOccupant();
                if (this.isOwnedByLocalPlayer()) {
                    cellObj.markSeen();
                    cellObj.updateRelation();
                    if (occupant !== 0) {
                        occupant.markSeen();
                        occupant.updateRelation();
                    }
                }
                if (occupant !== 0 && this.isFortificationTarget(occupant)) {
                    target = occupant as CCharacter;
                }
            }
        }
        return target;
    }

    /**
     * Returns true for a living, revealed character that is this owner's ENEMY or has no owner.
     *
     * Split from: CBusinessBuilding.scanSurroundings (sub_423500).
     */
    private isFortificationTarget(occupant: CMobileObject) {
        if (occupant.getKind() !== KIND.CHARACTER || !occupant.isAlive() || !(occupant as CCharacter).isRevealed()) {
            return false;
        }
        if (this.owner !== 0 && this.owner.getRelation(occupant.getOwner()) === RELATION.ENEMY) {
            return true;
        }
        return occupant.getOwner() === 0;
    }

    // Original: sub_423880 at 0x423880
    /** A fortification fires the shots of a UNIT_TYPE.PISTOL_MAN (its fireRate, truncated); other businesses 0. */
    getShotsPerAttack() {
        if (this.getBusinessCategory() !== BUSINESS_CATEGORY.FORTIFICATION) {
            return 0;
        }
        // truncated to uint16
        return crtFtoUint16Of(UNIT_TYPES[UNIT_TYPE.PISTOL_MAN].fireRate);
    }

    // Original: sub_4238b0 at 0x4238b0
    /** A fortification's minimum damage is the pistol man's against a person; other businesses 0. */
    getMinDamage(target: CMapObject) {
        const category = this.getBusinessCategory();
        let result = 0;
        if (category === BUSINESS_CATEGORY.FORTIFICATION) {
            result = UNIT_TYPES[UNIT_TYPE.PISTOL_MAN].minDamageVsPerson;
        }
        return result;
    }

    // Original: sub_4238d8 at 0x4238d8
    /** A fortification's maximum damage is the pistol man's against a person; other businesses 0. */
    getMaxDamage(target: CMapObject) {
        const category = this.getBusinessCategory();
        let result = 0;
        if (category === BUSINESS_CATEGORY.FORTIFICATION) {
            result = UNIT_TYPES[UNIT_TYPE.PISTOL_MAN].maxDamageVsPerson;
        }
        return result;
    }

    // Original: sub_423900 at 0x423900
    /** A fortification's hit chance is the pistol man's; other businesses return -1. */
    getHitChance(distance: number) {
        const category = this.getBusinessCategory();
        let result = -1;
        if (category === BUSINESS_CATEGORY.FORTIFICATION) {
            // (The original replaces only the low 16 bits of the -1; the only caller, CMapObject.attack,
            // reads only those.)
            result = UNIT_TYPES[UNIT_TYPE.PISTOL_MAN].hitChance;
        }
        return result;
    }

    // Original: sub_422e50 at 0x422e50
    /**
     * Returns 1 if a cop that sees this owned racket reports it to its station (never).
     *
     * Always 0. CCop.scanSurroundings asks it about each owned illegal business in range before reporting the business
     * (COP_REPORT.SAW_RACKET), so cops never report a racket. (No cop is ever created anyway: see CPoliceStation.)
     */
    isReportableToCops(): 0 | 1 {
        return 0;
    }

    /**
     * Runs getDistrictIncomeFactor's district lookup, then throws where the original's store through the result pointer
     * faults.
     *
     * This is the vtable slot +0x1a0 (arrestSlot) that CCharacter fills with arrest; CCop.arrestTarget calls it through
     * it.
     *
     * Here the slot holds getDistrictIncomeFactor (sub_420e70), which stores its result through a float* argument.
     * CCop.arrestTarget is its only caller and passes 0x1b (the sound id left on the stack), so the original writes to
     * address 0x1b: an access violation. The port throws at the same point, as the reference port did. No cop is
     * ever created (see CPoliceStation), so this never runs.
     */
    arrestSlot(outFactor: number): never {
        this.getDistrictIncomeFactor();   // the district class lookup runs before the store, as in the original
        throw new Error("CBusinessBuilding.arrestSlot: getDistrictIncomeFactor stores through its float* argument 0x" + outFactor.toString(16) +
            " (an access violation in the original)");
    }

    // Original: sub_422de0 at 0x422de0
    /** Plays SOUND.CRASH, sends NOTIFY.BUILDING_DESTROYED and replaces the building with empty lots. */
    onDestroyed(killer: CMapObject | 0) {
        playGameSound(SOUND.CRASH, 0);
        this.notifyChange(NOTIFY.BUILDING_DESTROYED);
        this.world.replaceBuildingWithEmptyLots(this);
    }

    // ---- Map queries ----

    // Original: sub_423980 at 0x423980
    getFootprintSize() {
        return 1;
    }

    // Original: sub_423990 at 0x423990
    isInRangeOfCell(cellPos: PackedPos): 0 | 1 {
        return 1;
    }

    // Original: sub_423a10 at 0x423a10
    isSeeThrough(): 0 | 1 {
        return 0;
    }

    // Original: sub_422e57 at 0x422e57
    canBeEnteredBy(mobile: CMobileObject): 0 | 1 {
        return 0;
    }

    // Original: sub_4234d0 at 0x4234d0
    /**
     * The mouse hit-test height: 0 while unseen, NO_OWNER_PICK_HEIGHT for a business with no owner, else
     * OWNED_PICK_HEIGHT.
     */
    getPickHeight() {
        if (this.localRelation === RELATION.UNSEEN) {
            return 0;
        }
        let height = NO_OWNER_PICK_HEIGHT;
        if (this.localRelation !== RELATION.NO_OWNER) {
            height = OWNED_PICK_HEIGHT;
        }
        return height;
    }

    // ---- Drawing ----

    /** Draws the ground sprite, then the building sprite for its relation and category (business/drawing.ts). */
    draw(tileDrawer: CTileSet, x: number, y: number, cellPos: PackedPos, animate: number) { drawBusiness(this, tileDrawer, x, y, cellPos, animate); }

    // Original: sub_422244 at 0x422244
    /** Draws the building's sprite at (x, y) when it is visible. */
    drawSprite(tileDrawer: CTileSet, x: number, y: number) {
        if (this.isVisible()) {
            const spriteId = this.getSpriteId();
            tileDrawer.drawSprite(int16(spriteId), x, y, -1);
        }
    }

    // Original: sub_4239e0 at 0x4239e0
    /** Returns 1 if the building flashes on the minimap: while in combat (isInCombat). */
    shouldFlashOnMinimap(): 0 | 1 {
        return this.isInCombat();
    }

    // ---- Commands ----

    // Original: sub_421cf5 at 0x421cf5
    /**
     * Handles a HUD command (16-bit BUILDING_COMMAND id): REPAIR, POLICE_RAID, MENU_BOOTLEGGING..MENU_SUPPORT open the
     * business type menu of illegal kind 1..5 (id - 2), MENU_BACK closes it, BROWNOUT goes to the city block, SELL /
     * SET_TRAINING_CENTER / DEMOLISH become object actions (CObjectActionCommand, which runs in step in network games
     * and calls onObjectAction with the same id), UPGRADE_FIRST + n converts to business type n.
     *
     * (The original switches through a jump table on id - 1 for ids 1..14; the other ids, CANCEL_RECRUIT and 0xa go to
     * the default.)
     */
    issueHudCommand(commandId: number) {
        const cmd = int16(commandId);
        switch (cmd) {
            case BUILDING_COMMAND.REPAIR: {
                const command = new CRepairCommand().initRepairCommand(this.world, this);
                this.world.issueCommand(command);
                return;
            }
            case BUILDING_COMMAND.POLICE_RAID: {
                const command = new CPoliceRaidCommand().initPoliceRaidCommand(this.world, this, 1);
                this.world.issueCommand(command);
                return;
            }
            case BUILDING_COMMAND.MENU_BOOTLEGGING: case BUILDING_COMMAND.MENU_ENTERTAINMENT: case BUILDING_COMMAND.MENU_GAMBLING:
            case BUILDING_COMMAND.MENU_TROUBLESHOOTING: case BUILDING_COMMAND.MENU_SUPPORT: {
                G.businessMenuBuilding = this;
                G.businessMenuKind = int16(cmd - 2);
                return;
            }
            case BUILDING_COMMAND.MENU_BACK: {
                G.businessMenuBuilding = this;
                G.businessMenuKind = 0;
                return;
            }
            case BUILDING_COMMAND.BROWNOUT: {
                let command = new CObjectActionCommand();
                const block = this.getParentBlock() as CCityBlock;
                command = command.initObjectActionCommand(this.world, block, BLOCK_COMMAND.BROWNOUT);
                this.world.issueCommand(command);
                return;
            }
            case BUILDING_COMMAND.SELL: case BUILDING_COMMAND.SET_TRAINING_CENTER: case BUILDING_COMMAND.DEMOLISH: {
                const command = new CObjectActionCommand().initObjectActionCommand(this.world, this, cmd);
                this.world.issueCommand(command);
                return;
            }
            default: {
                // any other id
                if (cmd < BUILDING_COMMAND.UPGRADE_FIRST) {
                    return;
                }
                const command = new CUpgradeBusinessCommand().initUpgradeBusinessCommand(this.world, this,
                    cmd - BUILDING_COMMAND.UPGRADE_FIRST);
                this.world.issueCommand(command);
                G.businessMenuKind = 0;
                return;
            }
        }
    }

    // Original: sub_421e40 at 0x421e40
    /**
     * The object actions (CObjectActionCommand), BUILDING_COMMAND ids 0xb..0xe (16-bit): SELL, SET_TRAINING_CENTER and
     * DEMOLISH come from issueHudCommand, CANCEL_RECRUIT from the recruit panel (gameScreen/mouse.ts).
     *
     * SELL the business (owner gets half the price, the type is re-rolled), SET_TRAINING_CENTER makes a training centre
     * the owner's recruit base, CANCEL_RECRUIT cancels a running recruit command, DEMOLISH destroys it (paid with the
     * sender's favours). (The original switches through a jump table on id - 0xb; other ids return at once.)
     */
    onObjectAction(commandId: number, sender: CPlayer | 0) {
        switch (int16(commandId)) {
            case BUILDING_COMMAND.SELL: {
                const ownerPlayer = this.owner;
                if (ownerPlayer === 0) {
                    return;
                }
                const salePrice = this.getSalePrice();
                ownerPlayer.addIncome(salePrice);
                this.rerollAndRelease();
                return;
            }
            case BUILDING_COMMAND.SET_TRAINING_CENTER: {
                if (this.owner === 0) {
                    return;
                }
                if (this.getBusinessCategory() !== BUSINESS_CATEGORY.TRAINING_CENTER) {
                    return;
                }
                const own = this.owner;
                own.setRecruitBase(this);
                return;
            }
            case BUILDING_COMMAND.CANCEL_RECRUIT: {
                const command = this.currentCommand;
                if (command === 0) {
                    return;
                }
                if (!isRecruitCommand(command)) {
                    return;
                }
                (this.currentCommand as CCommand).cancelCommand();
                this.currentCommand = 0;
                return;
            }
            case BUILDING_COMMAND.DEMOLISH: {
                if (sender === 0) {
                    return;
                }
                if (!this.isAlive()) {
                    return;
                }
                const payer = sender;
                if (findFavourLadderStep(DEMOLISH_FAVOURS, () => this.getDistrictClass(), this.businessType, (favour) => payer.spendFavoursFor(favour)) === null) {
                    return;
                }
                if (this.world.getLocalPlayer() === sender) {
                    // "Building has been demolished ..."
                    const msg = G.stringTable.getString(TEXT_GROUP.BUSINESS, 0x14);
                    postGameMessage(MESSAGE_KIND.INFO, this.cellPos, msg);
                } else {
                    if (this.isOwnedByLocalPlayer()) {
                        // "Building has been demolished ..."
                        const msg = G.stringTable.getString(TEXT_GROUP.BUSINESS, 0x15);
                        postGameMessage(MESSAGE_KIND.WARNING, this.cellPos, msg);
                    }
                }
                this.hitPoints = 0;
                this.onDestroyed(0);
                return;
            }
            default:
                return;
        }
    }

    // Original: sub_4239a0 at 0x4239a0
    setCurrentCommand(command: CCommand | 0) {
        this.currentCommand = command;
    }

    // Original: sub_4239c0 at 0x4239c0
    getCurrentCommand() {
        return this.currentCommand;
    }
}

/**
 * Returns the length of an income slot in game minutes (a week / INCOME_WEEK_DIVISOR, unsigned and truncated: 22).
 *
 * Split from: CBusinessBuilding.onTimerEvent (sub_420ed5), by way of onIncomeSlotEvent and scheduleNextIncomeSlot; the
 * original computes it inline each time, reading the week length anew.
 */
function incomeSlotLength() {
    return (getMinutesPerWeek() / INCOME_WEEK_DIVISOR) >>> 0;
}
