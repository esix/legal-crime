// A business building on a city block (extends CStaticObject): its business type (an index into BUSINESS_TYPES,
// gameData.ts), owner, name, income, hit points and current command.
// Handles income timers, capture attempts, the info-panel buttons and drawing.
// Original: vtable 0x4803cc, size 0xd8.
// <imports>
import { G } from "../runtime/globals.ts";
import { cbyte, fieldPtr, highInt16, idiv32, int16, irem32, pack16, setLo16, udiv32, uge, ugt, uint16, ule, ult, urem32 } from "../runtime/mem.ts";
import { div, fromDouble, fromInt32, mul, sub, toFloat32, x87Lt } from "../runtime/x87.ts";
import { clearGameHudButton, playGameSound, postGameMessage, setGameHudButton } from "./app.ts";
import { getBusinessValueTier } from "./cityMap.ts";
import { CObjectActionCommand, CPoliceArrestCommand, CPoliceRaidCommand, CRepairCommand, CStaticObject, CUpgradeBusinessCommand, FACTORY_EVENT, randomBelow, setClass } from "./classes.ts";
import { crtFtoUint16, crtFtol, crtLoadDouble, crtUint32ToDouble, format } from "./crt.ts";
import { BUSINESS_TYPES, FAVOUR_ACTIONS, UNIT_TYPES } from "./gameData.ts";
import { addGameTime, getBaseTimeInterval, getMinutesPerWeek, readTickCount } from "./gameTime.ts";
import { BLOCK_COMMAND, BUILDING_COMMAND, HUD_PORTRAIT, HUD_SPRITE } from "./hudIds.ts";
import { BUSINESS_CATEGORY, DISTRICT_CLASS, FACTORY_ID, FAVOUR, ILLEGAL_KIND, KIND, MESSAGE_KIND, NOTIFY, RELATION, STRUCTURE_KIND, UNIT_TYPE, WORLD_LIST } from "./ids.ts";
import { SOUND } from "./soundIds.ts";
import { formatNumberWithSpaces } from "./text.ts";
import { TEXT_GROUP } from "./textGroups.ts";
// </imports>
import type { CCharacter, CCityBlock, CCommand, CLocalPlayer, CMapObject, CMobileObject, CPlayer, CPtr, CTileSet, CWorld } from "./classes.ts";

/** Timer event codes of CBusinessBuilding. */
const BUSINESS_EVENT = {
    /** Income slot (business types with a nonzero income): see onIncomeSlotEvent. */
    INCOME_SLOT: 1,
    /** Weekly reset of the income percentage. */
    WEEKLY_RESET: 2,
    /** Periodic collector flag refresh, scan and repair. */
    SCAN: 4,
} as const;

// The week is split into this many income slots (onIncomeSlotEvent).
const INCOME_SLOTS_PER_WEEK = 0x1b9;

// Full income percent (float32 100).
const FULL_INCOME_PERCENT = 100;
// Income multiplier of legal businesses by district class 1 / 2 (float32; class 0 uses 1).
const DISTRICT1_INCOME_FACTOR = 1.25;
const DISTRICT2_INCOME_FACTOR = 1.875;
// A business sells for this fraction of its price (double).
const SALE_PRICE_FACTOR = 0.5;
// Condition income factor: 0 at or below CONDITION_ZERO_FRACTION of max HP, rising over CONDITION_RAMP_FRACTION
// of max HP (doubles).
const CONDITION_ZERO_FRACTION = 0.75;
const CONDITION_RAMP_FRACTION = 0.25;
// Repair cost per HP is (price / max HP) * REPAIR_COST_FACTOR (float32).
const REPAIR_COST_FACTOR = 0.5;
// A failed capture still succeeds below this hit-point ratio (double).
const CAPTURE_HP_RATIO = 0.15;
// Base capture chance by business income: piecewise linear over {income, chance} points (table at 0x47fcac).
const CAPTURE_CHANCE_CURVE = [{ income: 0, chance: 100 }, { income: 25000, chance: 90 }, { income: 100000, chance: 15 }, { income: 1000000, chance: 0 }, { income: 2147483647, chance: 0 }];

export class CBusinessBuilding extends CStaticObject {
    declare businessName: string;
    declare accumulatedIncome: number;
    declare unusedAc: number;          // only zeroed by the constructor
    declare unusedB0: number;          // only zeroed by the constructor
    declare businessType: number;       // index into BUSINESS_TYPES
    declare unusedTimeB8: CPtr;
    declare incomePercent: number;
    declare incomePercentF: number;
    declare currentCommand: CCommand | 0;   // a running repair or upgrade
    declare buildingAnimFrame: number;
    declare collectorActive: number;
    declare lastDamageTime: CPtr;
    declare displayedBusinessType: number;

    // Original: sub_420d80 at 0x420d80
    // Schedules the timer events BUSINESS_EVENT.INCOME_SLOT, BUSINESS_EVENT.WEEKLY_RESET and BUSINESS_EVENT.SCAN.
    onAddedToWorld() {
      super.onAddedToWorld();
      const now = this.world.getGameTimeValue();
      this.world.scheduleEvent(this, BUSINESS_EVENT.INCOME_SLOT, now);
      const minutesPerWeek = getMinutesPerWeek();
      const week = minutesPerWeek >>> 0;
      const now2 = this.world.getGameTimeValue();
      const dueTime = addGameTime(now2, week);
      const due = dueTime >>> 0;
      this.world.scheduleEvent(this, BUSINESS_EVENT.WEEKLY_RESET, due);
      const now3 = this.world.getGameTimeValue();
      this.world.scheduleEvent(this, BUSINESS_EVENT.SCAN, now3);
      const added = this.world.addToCategoryList(this, WORLD_LIST.BUILDINGS);
      if (this.owner === 0) {
        return added;
      }
      const localPlayer = this.world.getLocalPlayer();
      if (localPlayer !== this.owner) {
        return localPlayer;
      }
      this.world.addToCategoryList(this, WORLD_LIST.LOCAL_BUILDINGS);
      return this.updateRelation();
    }

    // Original: sub_420e50 at 0x420e50
    // Also makes the displayed business type the real one.
    updateRelation() {
      super.updateRelation();
      const type = this.businessType;
      this.displayedBusinessType = type;
      return type;
    }

    // Original: sub_420e70 at 0x420e70
    /** Returns the district multiplier (1.0, 1.25, 1.875). */
    getDistrictIncomeFactor(): number {
      const blk = this.parentBlock as CCityBlock;
      const districtClass = blk.getDistrictClass();
      if (districtClass === DISTRICT_CLASS.SLUM) {
        return toFloat32(fromInt32(1));
      }
      if (districtClass === DISTRICT_CLASS.MIDDLE_CLASS) {
        // float32 1.25
        return toFloat32(fromDouble(DISTRICT1_INCOME_FACTOR));
      }
      // float32 1.875
      return toFloat32(fromDouble(DISTRICT2_INCOME_FACTOR));
    }

    // Original: sub_420ed5 at 0x420ed5
    // BUSINESS_EVENT.SCAN: refresh the collector flag, scan around, heal 5 HP (unless owned and illegal) and reschedule.
    // BUSINESS_EVENT.INCOME_SLOT: income tick (onIncomeSlotEvent). BUSINESS_EVENT.WEEKLY_RESET: weekly reset of the income percentage.
    // Returns 1.
    onTimerEvent(eventCode: number) {
      const code = int16(eventCode);
      if (code === BUSINESS_EVENT.SCAN) {
        const blk = this.parentBlock as CCityBlock;
        this.collectorActive = blk.getCollectorStatusFor(this) | 0;
        this.scanSurroundings();
        let skip = false;
        if (this.owner !== 0) {
          if (this.getIllegalKind() !== ILLEGAL_KIND.LEGAL) {
            skip = true;
          }
        }
        if (!skip) {
          const maxHp = this.getMaxHitPoints();
          if (ugt(maxHp, uint16(this.hitPoints))) {
            this.adjustHitPoints(5, 0);
          }
        }
        const interval = getBaseTimeInterval();
        const intervalVal = interval >>> 0;
        const now = this.world.getGameTimeValue();
        const dueTime = addGameTime(now, intervalVal);
        const due = dueTime >>> 0;
        this.world.scheduleEvent(this, BUSINESS_EVENT.SCAN, due);
        return 1;
      }
      if (code === BUSINESS_EVENT.INCOME_SLOT) {
        if (BUSINESS_TYPES[this.businessType].income !== 0) {
          return onIncomeSlotEvent(this);
        }
      }
      if (code === BUSINESS_EVENT.WEEKLY_RESET) {
        if (BUSINESS_TYPES[this.businessType].income !== 0) {
          this.incomePercent = 0x64;
          // float32 100.0
          this.incomePercentF = toFloat32(fromDouble(FULL_INCOME_PERCENT));
          if (this.owner === 0) {
            this.collectIncome();
          }
          const minutesPerWeek = getMinutesPerWeek();
          const week = minutesPerWeek >>> 0;
          const now2 = this.world.getGameTimeValue();
          const dueTime2 = addGameTime(now2, week);
          const due2 = dueTime2 >>> 0;
          this.world.scheduleEvent(this, BUSINESS_EVENT.WEEKLY_RESET, due2);
        }
      }
      return 1;
    }

    // Original: sub_4211f0 at 0x4211f0
    // Updates WORLD_LIST.LOCAL_BUILDINGS and posts the loss message for the local player, then registers the owner's money
    // collector with the block.
    setOwner(owner: CPlayer | 0) {
      const oldOwner = this.owner;
      if (oldOwner !== owner) {
        let changed = 0;
        if (oldOwner !== 0) {
          const localPlayer = this.world.getLocalPlayer();
          const own = this.owner as CPlayer;
          if (localPlayer === own) {
            if (own.isAlive() !== 0) {
              this.world.removeFromCategoryList(this, WORLD_LIST.LOCAL_BUILDINGS);
              const typeName = this.getTypeName();
              const fmt = G.stringTable.getString(TEXT_GROUP.BUSINESS, changed);
              // UNVERIFIED: the original can overflow the 0x100-byte buffer here (unbounded sprintf).
              const message = format(fmt, typeName);
              postGameMessage(MESSAGE_KIND.WARNING, this.cellPos, message);
              changed = 1;
            }
          }
        }
        if (this.world.getLocalPlayer() === owner) {
          this.world.addToCategoryList(this, WORLD_LIST.LOCAL_BUILDINGS);
          changed = 1;
        }
        if (this.owner === 0) {
          this.accumulatedIncome = 0;
        }
        this.owner = owner;
        if (changed !== 0) {
          this.updateRelation();
        }
      }
      const blk = this.parentBlock as CCityBlock;
      return blk.ensureCollectorFor(this);
    }

    // Original: sub_421370 at 0x421370
    // Sets up the HUD buttons for this building (business-type choices, repair, sell, favours) and draws its
    // sprite in the panel. shiftHeld is not read.
    drawInfoPanel(surface: CTileSet, shiftHeld: number) {
      // UNVERIFIED: the original can overflow the 0x100-byte buffer in the sprintf calls below (unbounded sprintf);
      // an overflow would run into other locals.
      let message = "";
      for (let i = 0; ult(i, 6); i = (i + 1) | 0) {
        clearGameHudButton(i);
      }
      tail: {
        if (this.world.getLocalPlayer() === this.owner && this.currentCommand === 0) {
          if (G.businessMenuBuilding !== 0 && int16(G.businessMenuKind) !== 0) {
            if (G.businessMenuBuilding !== this) {
              break tail;
            }
            if (int16(G.businessMenuKind) === 0) {
              break tail;
            }
            let row = 0;                 // 16-bit counter
            let bizType = 0;                    // 16-bit counter
            do {
              const bizEntry = BUSINESS_TYPES[int16(bizType)];
              const districtClass = bizEntry.districtClass;
              next: {
                if (districtClass !== DISTRICT_CLASS.ANY) {
                  const blk = this.parentBlock as CCityBlock;
                  if (blk.getDistrictClass() !== districtClass) {
                    break next;
                  }
                }
                if (bizEntry.tier !== BUSINESS_TYPES[this.businessType].tier) {
                  break next;
                }
                if (bizEntry.illegalKind !== int16(G.businessMenuKind)) {
                  break next;
                }
                const own = this.owner as CPlayer;
                if (own.canOpenBusiness(int16(bizType)) === 0) {
                  break next;
                }
                if (row < 5) {
                  const own2 = this.owner as CPlayer;
                  const policePoints = own2.getPermitFavourCost(int16(bizType));
                  if (policePoints < 1) {
                    const numStr = formatNumberWithSpaces(bizEntry.price);
                    const fmt = G.stringTable.getString(TEXT_GROUP.BUSINESS, 9);   // "Upgrade to %s ($%s)"
                    message = format(fmt, bizEntry.name, numStr);
                  } else if (policePoints === 1) {
                    const bizEntry2 = BUSINESS_TYPES[int16(bizType)];
                    const numStr = formatNumberWithSpaces(bizEntry2.price);
                    const fmt = G.stringTable.getString(TEXT_GROUP.BUSINESS, 0xa);   // "Upgrade to %s ($%s and 1 Police favour point)"
                    message = format(fmt, bizEntry2.name, numStr);
                  } else {
                    const bizEntry3 = BUSINESS_TYPES[int16(bizType)];
                    const numStr = formatNumberWithSpaces(bizEntry3.price);
                    const fmt = G.stringTable.getString(TEXT_GROUP.BUSINESS, 0xb);   // "Upgrade to %s ($%s and %ld Police favour points)"
                    message = format(fmt, bizEntry3.name, numStr, policePoints);
                  }
                  setGameHudButton((bizType + BUILDING_COMMAND.UPGRADE_FIRST) & 0xffff, int16(row), HUD_SPRITE.UPGRADE, message, 0x75);   // 'u'
                }
                row = (row + 1) & 0xffff;
              }
              bizType = (bizType + 1) & 0xffff;
            } while (bizType < 0xa1);
            const label = G.stringTable.getString(TEXT_GROUP.BUSINESS, 0xc);   // "Back"
            setGameHudButton(BUILDING_COMMAND.MENU_BACK, 5, HUD_SPRITE.BACK, label, 0x72);   // 'r'
            break tail;
          }
          if (this.getIllegalKind() === ILLEGAL_KIND.LEGAL) {
            setGameHudButton(BUILDING_COMMAND.MENU_BOOTLEGGING, 0, HUD_SPRITE.BOOTLEGGING, G.stringTable.getString(TEXT_GROUP.BUSINESS, 1), 0x72);   // 'r': "Upgrade to Bootlegging biz"
            setGameHudButton(BUILDING_COMMAND.MENU_ENTERTAINMENT, 1, HUD_SPRITE.ENTERTAINMENT, G.stringTable.getString(TEXT_GROUP.BUSINESS, 2), 0x72);   // 'r': "Upgrade to Entertainment biz"
            setGameHudButton(BUILDING_COMMAND.MENU_GAMBLING, 2, HUD_SPRITE.GAMBLING, G.stringTable.getString(TEXT_GROUP.BUSINESS, 3), 0x72);   // 'r': "Upgrade to Gambling biz"
            setGameHudButton(BUILDING_COMMAND.MENU_TROUBLESHOOTING, 3, HUD_SPRITE.TROUBLESHOOTING, G.stringTable.getString(TEXT_GROUP.BUSINESS, 4), 0x72);   // 'r': "Upgrade to Troubleshooting biz"
            setGameHudButton(BUILDING_COMMAND.MENU_SUPPORT, 4, HUD_SPRITE.SUPPORT, G.stringTable.getString(TEXT_GROUP.BUSINESS, 5), 0x72);   // 'r': "Upgrade to Supporting biz"
          }
          const hp = this.getHitPoints();
          const maxHp = this.getMaxHitPoints();
          if (ult(hp, maxHp)) {
            if (this.getIllegalKind() !== ILLEGAL_KIND.LEGAL) {
              const repairCostPerHp = this.getRepairCost();
              const maxHp3 = this.getMaxHitPoints();
              const hp3 = this.getHitPoints();
              const missingHp = (maxHp3 - hp3) | 0;
              const repairTotal = Math.imul(repairCostPerHp, missingHp);  // low 32 bits used
              const fmt = G.stringTable.getString(TEXT_GROUP.BUSINESS, 6);   // "Repair ($%ld)"
              message = format(fmt, repairTotal);
              setGameHudButton(BUILDING_COMMAND.REPAIR, 5, HUD_SPRITE.REPAIR, message, 0x72);   // 'r'
            }
          }
          const hp2 = this.getHitPoints();
          const maxHp2 = this.getMaxHitPoints();
          if (hp2 === maxHp2) {
            if (this.getIllegalKind() !== ILLEGAL_KIND.LEGAL) {
              const st0 = fromInt32(BUSINESS_TYPES[this.businessType].price);
              // float64 0.5; truncated to int32
              const salePrice = crtFtol(mul(st0, fromDouble(SALE_PRICE_FACTOR)));
              const fmt = G.stringTable.getString(TEXT_GROUP.BUSINESS, 7);   // "Sell for $%ld"
              message = format(fmt, salePrice);
              setGameHudButton(BUILDING_COMMAND.SELL, 5, HUD_SPRITE.SELL, message, 0x73);   // 's'
            }
          }
          if (this.getBusinessCategory() !== BUSINESS_CATEGORY.TRAINING_CENTER) {
            break tail;
          }
          const own3 = this.owner as CPlayer;
          if (own3.findRecruitBase() === this) {
            break tail;
          }
          if (this.getCurrentCommand() !== 0) {
            const command = this.getCurrentCommand() as CCommand;
            if ((command.getFactoryId() & 0xff) !== FACTORY_ID.RECRUIT) {
              break tail;
            }
          }
          const label = G.stringTable.getString(TEXT_GROUP.BUSINESS, 8);   // "Set as primary training center"
          setGameHudButton(BUILDING_COMMAND.SET_TRAINING_CENTER, 4, HUD_SPRITE.TRAINING_CENTER, label, 0x70);   // 'p'
          break tail;
        }
        if (this.world.getLocalPlayer() === this.owner) {
          break tail;
        }
        if (this.localRelation === RELATION.UNSEEN) {
          break tail;
        }
        if (this.displayedBusinessType !== this.businessType) {
          break tail;
        }
        L42176e: {
          if (this.getIllegalKind() === ILLEGAL_KIND.LEGAL) {
            break L42176e;
          }
          L42160e: {
            L421532: {
              // DISTRICT_CLASS.SLUM, value tier 0: FAVOUR.RAID_SLUM_TIER0
              if (this.getDistrictClass() === DISTRICT_CLASS.SLUM) {
                if (getBusinessValueTier(this.businessType) === 0) {
                  const localPlayer = this.world.getLocalPlayer() as CLocalPlayer;
                  if (localPlayer.hasFavoursFor(FAVOUR.RAID_SLUM_TIER0) !== 0) {
                    break L421532;
                  }
                }
              }
              // DISTRICT_CLASS.SLUM, value tier 1: FAVOUR.RAID_SLUM_TIER1
              if (this.getDistrictClass() === DISTRICT_CLASS.SLUM) {
                if (getBusinessValueTier(this.businessType) === 1) {
                  const localPlayer2 = this.world.getLocalPlayer() as CLocalPlayer;
                  if (localPlayer2.hasFavoursFor(FAVOUR.RAID_SLUM_TIER1) !== 0) {
                    break L421532;
                  }
                }
              }
              // DISTRICT_CLASS.SLUM, value tier 2: FAVOUR.RAID_SLUM_TIER2
              if (this.getDistrictClass() === DISTRICT_CLASS.SLUM) {
                if (getBusinessValueTier(this.businessType) === 2) {
                  if ((this.world.getLocalPlayer() as CLocalPlayer).hasFavoursFor(FAVOUR.RAID_SLUM_TIER2) !== 0) {
                    break L421532;
                  }
                }
              }
              // DISTRICT_CLASS.MIDDLE_CLASS, value tier 0: FAVOUR.RAID_MIDDLE_TIER0
              if (this.getDistrictClass() === DISTRICT_CLASS.MIDDLE_CLASS) {
                if (getBusinessValueTier(this.businessType) === 0) {
                  if ((this.world.getLocalPlayer() as CLocalPlayer).hasFavoursFor(FAVOUR.RAID_MIDDLE_TIER0) !== 0) {
                    break L421532;
                  }
                }
              }
              // DISTRICT_CLASS.MIDDLE_CLASS, value tier 1: FAVOUR.RAID_MIDDLE_TIER1
              if (this.getDistrictClass() !== DISTRICT_CLASS.MIDDLE_CLASS) {
                break L42160e;
              }
              if (getBusinessValueTier(this.businessType) !== 1) {
                break L42160e;
              }
              if ((this.world.getLocalPlayer() as CLocalPlayer).hasFavoursFor(FAVOUR.RAID_MIDDLE_TIER1) === 0) {
                break L42160e;
              }
            }
            let favourPrice;
            const valueTier = getBusinessValueTier(this.businessType);
            if (valueTier === 0) {
              if (this.getDistrictClass() === DISTRICT_CLASS.SLUM) {
                // float32 18.0
                favourPrice = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.RAID_SLUM_TIER0].points));
              } else {
                // float32 100.0
                favourPrice = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.RAID_MIDDLE_TIER0].points));
              }
            } else if (valueTier === 1) {
              if (this.getDistrictClass() === DISTRICT_CLASS.SLUM) {
                // float32 30.0
                favourPrice = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.RAID_SLUM_TIER1].points));
              } else {
                // float32 160.0
                favourPrice = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.RAID_MIDDLE_TIER1].points));
              }
            } else {
              favourPrice = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.RAID_SLUM_TIER2].points));
            }
            if (favourPrice > 1) {
              const fmt = G.stringTable.getString(TEXT_GROUP.BUSINESS, 0xd);   // "Ask Cops to raid the business"
              message = format(fmt, favourPrice);
            } else {
              const fmt = G.stringTable.getString(TEXT_GROUP.BUSINESS, 0xe);
              message = format(fmt);
            }
            setGameHudButton(BUILDING_COMMAND.POLICE_RAID, 5, HUD_SPRITE.POLICE, message, 0x75);   // 'u'
          }
          L4216cc: {
            // DISTRICT_CLASS.SLUM, value tier 0: FAVOUR.DEMOLISH_SLUM_TIER0
            if (this.getDistrictClass() === DISTRICT_CLASS.SLUM) {
              if (getBusinessValueTier(this.businessType) === 0) {
                const localPlayer = this.world.getLocalPlayer() as CLocalPlayer;
                if (localPlayer.hasFavoursFor(FAVOUR.DEMOLISH_SLUM_TIER0) !== 0) {
                  break L4216cc;
                }
              }
            }
            // DISTRICT_CLASS.SLUM, value tier 1: FAVOUR.DEMOLISH_SLUM_TIER1
            if (this.getDistrictClass() === DISTRICT_CLASS.SLUM) {
              if (getBusinessValueTier(this.businessType) === 1) {
                const localPlayer2 = this.world.getLocalPlayer() as CLocalPlayer;
                if (localPlayer2.hasFavoursFor(FAVOUR.DEMOLISH_SLUM_TIER1) !== 0) {
                  break L4216cc;
                }
              }
            }
            // DISTRICT_CLASS.SLUM, value tier 2: FAVOUR.DEMOLISH_SLUM_TIER2
            if (this.getDistrictClass() !== DISTRICT_CLASS.SLUM) {
              break L42176e;
            }
            if (getBusinessValueTier(this.businessType) !== 2) {
              break L42176e;
            }
            if ((this.world.getLocalPlayer() as CLocalPlayer).hasFavoursFor(FAVOUR.DEMOLISH_SLUM_TIER2) === 0) {
              break L42176e;
            }
          }
          let favourPrice2;
          const tier = getBusinessValueTier(this.businessType);
          if (tier === 0) {
            // float32 36.0
            favourPrice2 = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.DEMOLISH_SLUM_TIER0].points));
          } else if (tier === 1) {
            // float32 60.0
            favourPrice2 = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.DEMOLISH_SLUM_TIER1].points));
          } else {
            favourPrice2 = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.DEMOLISH_SLUM_TIER2].points));
          }
          if (favourPrice2 > 1) {
            const fmt = G.stringTable.getString(TEXT_GROUP.BUSINESS, 0xf);   // "Ask Mayor to demolish the building"
            message = format(fmt, favourPrice2);
          } else {
            const fmt = G.stringTable.getString(TEXT_GROUP.BUSINESS, 0x10);
            message = format(fmt);
          }
          setGameHudButton(BUILDING_COMMAND.DEMOLISH, 4, HUD_SPRITE.DEMOLISH, message, 0x75);   // 'u'
        }
        const localPlayer3 = this.world.getLocalPlayer() as CLocalPlayer;
        if (localPlayer3.hasFavoursFor(FAVOUR.BROWNOUT_HALF_WEEK) === 0) {
          break tail;
        }
        const blk2 = this.parentBlock as CCityBlock;
        if (blk2.isBlockTimerExpired() === 0) {
          break tail;
        }
        // float32 60.0
        const favourPrice3 = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.BROWNOUT_HALF_WEEK].points));
        if (favourPrice3 > 1) {
          const fmt = G.stringTable.getString(TEXT_GROUP.BUSINESS, 0x11);   // "Ask Mayor to arrange brownout"
          message = format(fmt, favourPrice3);
        } else {
          const fmt = G.stringTable.getString(TEXT_GROUP.BUSINESS, 0x12);
          message = format(fmt);
        }
        setGameHudButton(BUILDING_COMMAND.BROWNOUT, 3, HUD_SPRITE.BROWNOUT, message, 0x75);   // 'u'
      }
      const spriteId = this.getSpriteId();
      return surface.drawSprite(int16(spriteId), HUD_PORTRAIT.X, HUD_PORTRAIT.Y, -1);
    }

    // Original: sub_421c53 at 0x421c53
    getKind() {
      return KIND.BUSINESS;
    }

    // Original: sub_421c80 at 0x421c80
    /** Price (BUSINESS_TYPES price) of the current business type. */
    getBusinessPrice() {
      return BUSINESS_TYPES[this.businessType].price;
    }

    // Original: sub_421ca0 at 0x421ca0
    // Same code as getBusinessPrice.
    /** Price (BUSINESS_TYPES price) of the current business type; used for asset totals. */
    getPropertyValue() {
      return BUSINESS_TYPES[this.businessType].price;
    }

    // Original: sub_421cc0 at 0x421cc0
    // Returns the type name (a string-table string or a constant); unknown businesses get a generic name.
    getTypeName() {
      if (this.localRelation !== RELATION.UNSEEN) {
        return BUSINESS_TYPES[this.displayedBusinessType].name;
      }
      return G.stringTable.getString(TEXT_GROUP.BUSINESS, 0x13);   // "Building"
    }

    // Original: sub_421cf5
    // Handles a HUD command (16-bit BUILDING_COMMAND id): REPAIR, POLICE_RAID, MENU_BOOTLEGGING..MENU_SUPPORT open the
    // business type menu of illegal kind 1..5 (id - 2), MENU_BACK closes it, BROWNOUT goes to the city block, SELL /
    // SET_TRAINING_CENTER / DEMOLISH become object actions, UPGRADE_FIRST + n converts to business type n. The switch
    // is on id - 1.
    issueCommand(commandId: number) {
      const cmd = int16(commandId);
      const tableIdx = cmd - 1;
      let caseIdx = -1;                     // -1: default
      if (ule(tableIdx, 0xd)) {
        caseIdx = tableIdx;
      }
      switch (caseIdx) {
        case 0: {                           // REPAIR
          const command = new CRepairCommand().initRepairCommand(this.world, this);
          return this.world.issueCommand(command);
        }
        case 1: {                           // POLICE_RAID
          const command = new CPoliceRaidCommand().initPoliceRaidCommand(this.world, this, 1);
          return this.world.issueCommand(command);
        }
        case 2: case 3: case 4: case 5: case 6: {   // MENU_BOOTLEGGING .. MENU_SUPPORT
          G.businessMenuBuilding = this;
          G.businessMenuKind = ((cmd + -2) << 16) >> 16;
          return; // the original returns a stale value here
        }
        case 7: {                           // MENU_BACK
          G.businessMenuBuilding = this;
          G.businessMenuKind = 0;
          return; // the original returns a stale value here
        }
        case 8: {                           // BROWNOUT
          let command = new CObjectActionCommand();
          const block = this.getParentBlock() as CCityBlock;
          command = command.initObjectActionCommand(this.world, block, BLOCK_COMMAND.BROWNOUT);
          return this.world.issueCommand(command);
        }
        case 10: case 11: case 13: {        // SELL, SET_TRAINING_CENTER, DEMOLISH
          const command = new CObjectActionCommand().initObjectActionCommand(this.world, this, cmd);
          return this.world.issueCommand(command);
        }
        default: {
          // any other id
          if (cmd < BUILDING_COMMAND.UPGRADE_FIRST) {
            return; // the original returns a stale value here
          }
          const command = new CUpgradeBusinessCommand().initUpgradeBusinessCommand(this.world, this,
            cmd + -BUILDING_COMMAND.UPGRADE_FIRST);
          const result = this.world.issueCommand(command);
          G.businessMenuKind = 0;
          return result;
        }
      }
    }


    // Original: sub_421e40 at 0x421e40
    // BUILDING_COMMAND ids 0xb..0xe (16-bit): SELL the business (owner gets half the price, the type is re-rolled),
    // SET_TRAINING_CENTER makes it the headquarters, CANCEL_RECRUIT cancels a running recruit command, DEMOLISH
    // destroys it (paid with the sender's favours). The switch is on id - 0xb.
    handleNotification(eventCode: number, sender: CPlayer | 0) {
      const eventIndex = int16(eventCode) - 0xb;
      if (ugt(eventIndex, 3)) {
        return; // the original returns a stale value here
      }
      switch (eventIndex) {
        case 0: {                           // SELL
          const ownerPlayer = this.owner;
          if (ownerPlayer === 0) {
            return;
          }
          const st0 = fromInt32(BUSINESS_TYPES[this.businessType].price);
          // float64 0.5; truncated to int32
          const salePrice = crtFtol(mul(st0, fromDouble(SALE_PRICE_FACTOR)));
          ownerPlayer.addIncome(salePrice);
          const bizClass = BUSINESS_TYPES[this.businessType].tier;
          const blk = this.parentBlock as CCityBlock;
          const districtClass = blk.getDistrictClass();
          const newType = (this.parentBlock as CCityBlock).pickRandomBusinessType(districtClass, bizClass);
          this.setBusinessType(newType);
          this.collectIncome();
          this.setOwner(0);
          return;
        }
        case 1: {                           // SET_TRAINING_CENTER
          if (this.owner === 0) {
            return; // the original returns a stale value here
          }
          if (this.getBusinessCategory() !== BUSINESS_CATEGORY.TRAINING_CENTER) {
            return;
          }
          const own = this.owner;
          own.setRecruitBase(this);
          return;
        }
        case 2: {                           // CANCEL_RECRUIT
          const command = this.currentCommand;
          if (command === 0) {
            return;
          }
          if ((command.getFactoryId() & 0xff) !== FACTORY_ID.RECRUIT) {
            return;
          }
          const command2 = this.currentCommand as CCommand;
          command2.cancelCommand();
          this.currentCommand = 0;
          return;
        }
        case 3: {                           // DEMOLISH
          if (sender === 0) {
            return; // the original returns a stale value here
          }
          if (this.isAlive() === 0) {
            return;
          }
          L421fbb: {
            // DISTRICT_CLASS.SLUM, value tier 0: FAVOUR.DEMOLISH_SLUM_TIER0
            if (this.getDistrictClass() === DISTRICT_CLASS.SLUM) {
              if (getBusinessValueTier(this.businessType) === 0) {
                if (sender.spendFavoursFor(FAVOUR.DEMOLISH_SLUM_TIER0) !== 0) {
                  break L421fbb;
                }
              }
            }
            // DISTRICT_CLASS.SLUM, value tier 1: FAVOUR.DEMOLISH_SLUM_TIER1
            if (this.getDistrictClass() === DISTRICT_CLASS.SLUM) {
              if (getBusinessValueTier(this.businessType) === 1) {
                if (sender.spendFavoursFor(FAVOUR.DEMOLISH_SLUM_TIER1) !== 0) {
                  break L421fbb;
                }
              }
            }
            // DISTRICT_CLASS.SLUM, value tier 2: FAVOUR.DEMOLISH_SLUM_TIER2
            if (this.getDistrictClass() !== DISTRICT_CLASS.SLUM) {
              return;
            }
            if (getBusinessValueTier(this.businessType) !== 2) {
              return;
            }
            if (sender.spendFavoursFor(FAVOUR.DEMOLISH_SLUM_TIER2) === 0) {
              return;
            }
          }
          if (this.world.getLocalPlayer() === sender) {
            const msg = G.stringTable.getString(TEXT_GROUP.BUSINESS, 0x14);   // "Building has been demolished ..."
            postGameMessage(MESSAGE_KIND.INFO, this.cellPos, msg);
          } else {
            if (this.world.getLocalPlayer() === this.owner) {
              const msg = G.stringTable.getString(TEXT_GROUP.BUSINESS, 0x15);   // "Building has been demolished ..."
              postGameMessage(MESSAGE_KIND.WARNING, this.cellPos, msg);
            }
          }
          this.hitPoints = 0;
          this.onDestroyed(0);
          return;
        }
      }
    }

    // Original: sub_422056 at 0x422056
    /** Price (BUSINESS_TYPES price) of an arbitrary business type. */
    getPriceOfType(businessType: number) {
      return BUSINESS_TYPES[businessType].price;
    }

    // Original: sub_422070 at 0x422070
    /** Converts to a new business type, adjusts HP and notifies; returns its price. */
    setBusinessType(businessType: number) {
      let wasFull = 0;
      const oldMaxHp = this.getMaxHitPoints();
      const oldHp = uint16(this.hitPoints);
      if (oldMaxHp === oldHp) {
        wasFull = 1;
      }
      this.businessType = businessType | 0;
      const newMaxHp = this.getMaxHitPoints();
      const hp = uint16(this.hitPoints);
      if (ult(newMaxHp, hp) || wasFull !== 0) {
        this.hitPoints = this.getMaxHitPoints() & 0xffff;
      }
      const localPlayer = this.world.getLocalPlayer();
      const owner = this.owner;
      if (localPlayer === owner) {
        this.updateRelation();
      } else {
        if (BUSINESS_TYPES[this.businessType].visibility === 2 && owner !== 0) {
          this.updateRelation();
          const name = this.getTypeName();
          const ownerPlayer = this.owner as CPlayer;
          const ownerName = ownerPlayer.getName();
          const fmt = G.stringTable.getString(TEXT_GROUP.BUSINESS, 0x16);   // "%s founds a %s."
          // UNVERIFIED: the original can overflow the 0x100-byte buffer here (unbounded sprintf).
          const message = format(fmt, ownerName, name);
          const pos = this.getPosition();
          // The original passes sprintf's leftover arguments along as extra arguments.
          postGameMessage(MESSAGE_KIND.WARNING, pos, message, message, fmt, ownerName, name);
        }
      }
      return BUSINESS_TYPES[businessType].price;
    }

    // Original: sub_422158 at 0x422158
    // Sprite chosen from the block's district class, localRelation and the business tier.
    getSpriteId() {
      if (this.parentBlock === 0) {
        return 0xc14;
      }
      const blk = this.parentBlock;
      const districtClass = blk.getDistrictClass();
      if (districtClass === DISTRICT_CLASS.SLUM) {
        return 0xc1e;
      }
      if (districtClass === DISTRICT_CLASS.MIDDLE_CLASS) {
        if (this.localRelation !== RELATION.UNSEEN) {
          const t = BUSINESS_TYPES[this.businessType].tier;
          if (t === 3) return 0xc13;
          if (t === 2) return 0xc16;
          if (t === 1) return 0xc1c;
          return 0xc1d;
        }
        return 0xc1d;
      }
      if (districtClass === DISTRICT_CLASS.CENTER) {
        if (this.localRelation !== RELATION.UNSEEN) {
          const t = BUSINESS_TYPES[this.businessType].tier;
          if (t === 4) return 0xc1b;
          if (t === 3) return 0xc17;
          if (t === 2) return 0xc15;
          return 0xc16;
        }
        return 0xc1b;
      }
      return 0xc14;
    }

    // Original: sub_422224 at 0x422224
    /** Returns the accumulated income and resets it to 0. */
    collectIncome() {
      const income = this.accumulatedIncome;
      this.accumulatedIncome = 0;
      return income;
    }

    // Original: sub_422244 at 0x422244
    drawSprite(tileDrawer: CTileSet, x: number, y: number) {
      let value = this.isVisible();
      if (value !== 0) {
        value = this.getSpriteId();
        value = tileDrawer.drawSprite(int16(value), x, y, -1);
      }
      return value;
    }

    // Original: sub_422276 at 0x422276
    // Draws the ground sprite, then the building sprite for its relation / category, advancing the animation frame
    // when animate is set. Returns the result of the last drawSprite call.
    draw(tileDrawer: CTileSet, x: number, y: number, blockSpriteArg: number, animate: number) {
      const blk0 = this.parentBlock as CCityBlock;
      let baseResult = blk0.getCellSpriteIndex(blockSpriteArg);
      baseResult = tileDrawer.drawSprite(int16(baseResult), x, y, -1);

      if (this.localRelation === RELATION.NO_OWNER) {
        if (animate !== 0) {
          const n = (this.buildingAnimFrame + 1) | 0;
          this.buildingAnimFrame = irem32(n, tileDrawer.getTileFrameCount(0x70a), 0x4222c5);
        }
        const blk = this.parentBlock as CCityBlock;
        blk.isBlockTimerExpired();
        return tileDrawer.drawSprite(0xdc8, x, (y + -0xf) | 0, this.buildingAnimFrame);
      }

      if (BUSINESS_TYPES[this.displayedBusinessType].illegalKind === ILLEGAL_KIND.LEGAL) {
        const relation = this.localRelation;
        if (relation === RELATION.SELF) {
          if (animate !== 0) {
            const n = (this.buildingAnimFrame + 1) | 0;
            this.buildingAnimFrame = irem32(n, tileDrawer.getTileFrameCount(0x70e), 0x42245f);
          }
          const blk = this.parentBlock as CCityBlock;
          if (blk.isBlockTimerExpired() === 0) {
            return tileDrawer.drawSprite(0xd87, x, (y + -0x1e) | 0, -1);
          }
          if (this.collectorActive !== 0) {
            return tileDrawer.drawSprite(0x70e, x, (y + -0x1e) | 0, this.buildingAnimFrame);
          }
          return tileDrawer.drawSprite(0x70e, x, (y + -0x1e) | 0, 0);
        }
        if (relation === RELATION.ENEMY) {
          if (animate !== 0) {
            const n = (this.buildingAnimFrame + 1) | 0;
            this.buildingAnimFrame = irem32(n, tileDrawer.getTileFrameCount(0x70f), 0x4224da);
          }
          const blk = this.parentBlock as CCityBlock;
          if (blk.isBlockTimerExpired() === 0) {
            return tileDrawer.drawSprite(0xd87, x, (y + -0x1e) | 0, -1);
          }
          return tileDrawer.drawSprite(0x70f, x, (y + -0x1e) | 0, this.buildingAnimFrame);
        }
        if (relation !== RELATION.ALLY) {
          return baseResult;
        }
        if (animate !== 0) {
          const n = (this.buildingAnimFrame + 1) | 0;
          this.buildingAnimFrame = irem32(n, tileDrawer.getTileFrameCount(0x70d), 0x42234c);
        }
        const blk = this.parentBlock as CCityBlock;
        if (blk.isBlockTimerExpired() !== 0) {
          return tileDrawer.drawSprite(0x70d, x, (y + -0x1e) | 0, this.buildingAnimFrame);
        }
        return tileDrawer.drawSprite(0xd87, x, (y + -0x1e) | 0, -1);
      }

      const relation = this.localRelation;
      if (relation === RELATION.SELF) {
        if (animate !== 0) {
          const n = (this.buildingAnimFrame + 1) | 0;
          this.buildingAnimFrame = irem32(n, tileDrawer.getTileFrameCount(0x710), 0x422532);
        }
        const blk = this.parentBlock as CCityBlock;
        if (blk.isBlockTimerExpired() === 0) {
          return drawDuringBlockCooldown(this, tileDrawer, x, y);
        }
        if (this.collectorActive !== 0) {
          const t = BUSINESS_TYPES[this.displayedBusinessType].category;
          if (t === BUSINESS_CATEGORY.TRAINING_CENTER) {
            return tileDrawer.drawSprite(0xd95, x, (y + -0x1e) | 0, this.buildingAnimFrame);
          }
          if (t === BUSINESS_CATEGORY.COLLECTION_CENTER) {
            return tileDrawer.drawSprite(0xd99, x, (y + -0x1e) | 0, this.buildingAnimFrame);
          }
          if (t === BUSINESS_CATEGORY.FORTIFICATION) {
            return tileDrawer.drawSprite(0xda9, x, (y + -0x1e) | 0, this.buildingAnimFrame);
          }
          const idx = (BUSINESS_TYPES[this.displayedBusinessType].illegalKind - 1) | 0;
          if (ugt(idx, 3)) {
            return tileDrawer.drawSprite(0x710, x, (y + -0x1e) | 0, this.buildingAnimFrame);
          }
          switch (idx) {
            case 0: return tileDrawer.drawSprite(0xda5, x, (y + -0x1e) | 0, this.buildingAnimFrame);
            case 1: return tileDrawer.drawSprite(0xda1, x, (y + -0x1e) | 0, this.buildingAnimFrame);
            case 2: return tileDrawer.drawSprite(0xd9d, x, (y + -0x1e) | 0, this.buildingAnimFrame);
            default: return tileDrawer.drawSprite(0xda9, x, (y + -0x1e) | 0, this.buildingAnimFrame);
          }
        }
        const t = BUSINESS_TYPES[this.displayedBusinessType].category;
        if (t === BUSINESS_CATEGORY.TRAINING_CENTER) {
          return tileDrawer.drawSprite(0xd95, x, (y + -0x1e) | 0, 0);
        }
        if (t === BUSINESS_CATEGORY.COLLECTION_CENTER) {
          return tileDrawer.drawSprite(0xd99, x, (y + -0x1e) | 0, 0);
        }
        if (t === BUSINESS_CATEGORY.FORTIFICATION) {
          return tileDrawer.drawSprite(0xda9, x, (y + -0x1e) | 0, 0);
        }
        const idx = (BUSINESS_TYPES[this.displayedBusinessType].illegalKind - 1) | 0;
        if (ugt(idx, 3)) {
          return tileDrawer.drawSprite(0x710, x, (y + -0x1e) | 0, 0);
        }
        switch (idx) {
          case 0: return tileDrawer.drawSprite(0xda5, x, (y + -0x1e) | 0, 0);
          case 1: return tileDrawer.drawSprite(0xda1, x, (y + -0x1e) | 0, 0);
          case 2: return tileDrawer.drawSprite(0xd9d, x, (y + -0x1e) | 0, 0);
          default: return tileDrawer.drawSprite(0xda9, x, (y + -0x1e) | 0, 0);
        }
      }
      if (relation === RELATION.ENEMY) {
        if (animate !== 0) {
          const n = (this.buildingAnimFrame + 1) | 0;
          this.buildingAnimFrame = irem32(n, tileDrawer.getTileFrameCount(0x711), 0x422808);
        }
        const blk = this.parentBlock as CCityBlock;
        if (blk.isBlockTimerExpired() === 0) {
          return drawDuringBlockCooldown(this, tileDrawer, x, y);
        }
        const t = BUSINESS_TYPES[this.displayedBusinessType].category;
        if (t === BUSINESS_CATEGORY.TRAINING_CENTER) {
          return tileDrawer.drawSprite(0xd96, x, (y + -0x1e) | 0, this.buildingAnimFrame);
        }
        if (t === BUSINESS_CATEGORY.COLLECTION_CENTER) {
          return tileDrawer.drawSprite(0xd9a, x, (y + -0x1e) | 0, this.buildingAnimFrame);
        }
        if (t === BUSINESS_CATEGORY.FORTIFICATION) {
          return tileDrawer.drawSprite(0xdaa, x, (y + -0x1e) | 0, this.buildingAnimFrame);
        }
        const idx = (BUSINESS_TYPES[this.displayedBusinessType].illegalKind - 1) | 0;
        if (ugt(idx, 3)) {
          return tileDrawer.drawSprite(0x711, x, (y + -0x1e) | 0, this.buildingAnimFrame);
        }
        switch (idx) {
          case 0: return tileDrawer.drawSprite(0xda6, x, (y + -0x1e) | 0, this.buildingAnimFrame);
          case 1: return tileDrawer.drawSprite(0xda2, x, (y + -0x1e) | 0, this.buildingAnimFrame);
          case 2: return tileDrawer.drawSprite(0xd9e, x, (y + -0x1e) | 0, this.buildingAnimFrame);
          default: return tileDrawer.drawSprite(0xdaa, x, (y + -0x1e) | 0, this.buildingAnimFrame);
        }
      }
      if (relation !== RELATION.ALLY) {
        return baseResult;
      }
      if (animate !== 0) {
        const n = (this.buildingAnimFrame + 1) | 0;
        this.buildingAnimFrame = irem32(n, tileDrawer.getTileFrameCount(0x9d3), 0x4223da);
      }
      const blk = this.parentBlock as CCityBlock;
      if (blk.isBlockTimerExpired() === 0) {
        return drawDuringBlockCooldown(this, tileDrawer, x, y);
      }
      const t = BUSINESS_TYPES[this.displayedBusinessType].category;
      if (t === BUSINESS_CATEGORY.TRAINING_CENTER) {
        return tileDrawer.drawSprite(0xd97, x, (y + -0x1e) | 0, this.buildingAnimFrame);
      }
      if (t === BUSINESS_CATEGORY.COLLECTION_CENTER) {
        return tileDrawer.drawSprite(0xd9b, x, (y + -0x1e) | 0, this.buildingAnimFrame);
      }
      if (t === BUSINESS_CATEGORY.FORTIFICATION) {
        return tileDrawer.drawSprite(0xdab, x, (y + -0x1e) | 0, this.buildingAnimFrame);
      }
      const idx = (BUSINESS_TYPES[this.displayedBusinessType].illegalKind - 1) | 0;
      if (ugt(idx, 3)) {
        return tileDrawer.drawSprite(0x9d3, x, (y + -0x1e) | 0, this.buildingAnimFrame);
      }
      switch (idx) {
        case 0: return tileDrawer.drawSprite(0xda7, x, (y + -0x1e) | 0, this.buildingAnimFrame);
        case 1: return tileDrawer.drawSprite(0xda3, x, (y + -0x1e) | 0, this.buildingAnimFrame);
        case 2: return tileDrawer.drawSprite(0xd9f, x, (y + -0x1e) | 0, this.buildingAnimFrame);
        default: return tileDrawer.drawSprite(0xdab, x, (y + -0x1e) | 0, this.buildingAnimFrame);
      }
    }

    // Original: sub_422af4 at 0x422af4
    // Income of businessType scaled by incomePercent / 100, the condition factor, the district factor (legal
    // businesses only) and the owner's category multiplier.
    computeIncomeForType(businessType: number) {
      const baseIncome = BUSINESS_TYPES[businessType].income;
      if (baseIncome < 0) {
        return baseIncome;
      }
      let product = div(fromInt32(int16(this.incomePercent)), fromDouble(FULL_INCOME_PERCENT));
      product = mul(product, fromInt32(BUSINESS_TYPES[businessType].income));
      let acc = product;
      let factor = this.getConditionIncomeFactor();
      product = mul(fromDouble(factor), acc);
      let income = crtFtol(product);
      if (BUSINESS_TYPES[businessType].illegalKind === ILLEGAL_KIND.LEGAL) {
        acc = fromInt32(income);
        factor = this.getDistrictIncomeFactor();
        product = mul(fromDouble(factor), acc);
        income = crtFtol(product);
      }
      if (this.owner !== 0) {
        acc = fromInt32(income);
        const illegalKind = this.getIllegalKind();
        const owner = this.owner;
        factor = owner.getCategoryMultiplier(illegalKind);
        product = mul(fromDouble(factor), acc);
        income = crtFtol(product);
      }
      return income;
    }

    // Original: sub_422bc5 at 0x422bc5
    /** Current income scaled by condition and district but without owner multiplier. */
    computeIncomeWithoutOwnerBonus() {
      const baseIncome = BUSINESS_TYPES[this.businessType].income;
      if (baseIncome < 0) {
        return baseIncome;
      }
      let product = div(fromInt32(int16(this.incomePercent)), fromDouble(FULL_INCOME_PERCENT));
      product = mul(product, fromInt32(BUSINESS_TYPES[this.businessType].income));
      let acc = product;
      let factor = this.getConditionIncomeFactor();
      product = mul(fromDouble(factor), acc);
      let income = crtFtol(product);
      if (BUSINESS_TYPES[this.businessType].illegalKind === ILLEGAL_KIND.LEGAL) {
        acc = fromInt32(income);
        factor = this.getDistrictIncomeFactor();
        product = mul(fromDouble(factor), acc);
        income = crtFtol(product);
      }
      return income;
    }

    // Original: sub_422c60 at 0x422c60
    /** Illegal-activity kind of the business type (BUSINESS_TYPES illegalKind; 0 = legal). */
    getIllegalKind() {
      return BUSINESS_TYPES[this.businessType].illegalKind;
    }

    // Original: sub_422c80 at 0x422c80
    // Plays the selection sound for the business category.
    setSelected(selected: number) {
      this.selected = selected | 0;
      if (this.localRelation !== RELATION.UNSEEN && selected === 1) {
        if (BUSINESS_TYPES[this.displayedBusinessType].illegalKind === ILLEGAL_KIND.LEGAL) {
          playGameSound(SOUND.BUSINESS, 0);
        } else {
          const t = BUSINESS_TYPES[this.displayedBusinessType].category;
          if (t === BUSINESS_CATEGORY.TRAINING_CENTER) {
            playGameSound(SOUND.TRAINING_CENTER, 0);
          } else if (t === BUSINESS_CATEGORY.COLLECTION_CENTER) {
            playGameSound(SOUND.COLLECTION_CENTER, 0);
          } else {
            const idx = (BUSINESS_TYPES[this.displayedBusinessType].illegalKind - 1) | 0;
            if (ugt(idx, 3)) {
              playGameSound(SOUND.BUSINESS, 0);
            } else {
              switch (idx) {
                case 0: playGameSound(SOUND.BOOTLEGGING, 0); break;
                case 1: playGameSound(SOUND.ENTERTAINMENT, 0); break;
                case 2: playGameSound(SOUND.GAMBLING, 0); break;
                default: playGameSound(SOUND.TROUBLE_SHOOTING, 0); break;
              }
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
      return; // the original returns a stale value here
    }

    // Original: sub_422d82 at 0x422d82
    /** Picks a new random business type from the block, resets income and owner. */
    rerollBusinessType() {
      if (this.world.getLocalPlayer() !== this.owner) {
        this.localRelation = RELATION.UNSEEN;
      }
      const t = BUSINESS_TYPES[this.businessType].tier;
      const blk = this.parentBlock as CCityBlock;
      const r = blk.getDistrictClass();
      const newType = (this.parentBlock as CCityBlock).pickRandomBusinessType(r, t);
      this.setBusinessType(newType);
      this.collectIncome();
      return this.setOwner(0);
    }

    // Original: sub_422de0 at 0x422de0
    onDestroyed(killer: CCharacter | 0): any {
      playGameSound(SOUND.CRASH, 0);
      this.notifyChange(NOTIFY.BUILDING_DESTROYED);
      return this.world.replaceBuildingWithEmptyLots(this);
    }

    // Original: sub_422e50 at 0x422e50
    // Always 0. CCop.scanSurroundings asks it about each owned illegal business in range before reporting the business
    // (COP_REPORT.SAW_RACKET), so cops never report a racket.
    /** Whether a cop that sees this owned racket reports it to its station (never). */
    isReportableToCops() {
      return 0;
    }

    // Original: sub_422e57 at 0x422e57
    canBeEnteredBy(mobile: CMobileObject) {
      return 0;
    }

    // Original: sub_422e60 at 0x422e60
    // 1.0 at full HP, 0.0 at or below 75% of max HP, else (hp - 0.75 * maxHp) / (0.25 * maxHp).
    /** Returns the HP-ratio income multiplier. */
    getConditionIncomeFactor(): number {
      let maxHp = this.getMaxHitPoints();
      let hp = uint16(this.hitPoints);
      if (maxHp === hp) {
        return toFloat32(fromInt32(1));
      }
      maxHp = this.getMaxHitPoints();
      const zeroLevel = mul(fromInt32(maxHp | 0), fromDouble(CONDITION_ZERO_FRACTION));
      hp = uint16(this.hitPoints);
      // 0.75 * maxHp >= hp, or unordered
      if (!x87Lt(zeroLevel, fromInt32(hp))) {
        return toFloat32(fromInt32(0));
      }
      const hpX87 = fromInt32(hp);
      maxHp = this.getMaxHitPoints();
      const zeroLevel2 = mul(fromInt32(maxHp | 0), fromDouble(CONDITION_ZERO_FRACTION));
      const aboveZeroLevel = sub(hpX87, zeroLevel2);
      maxHp = this.getMaxHitPoints();
      const rampWidth = mul(fromInt32(maxHp | 0), fromDouble(CONDITION_RAMP_FRACTION));
      return toFloat32(div(aboveZeroLevel, rampWidth));
    }

    // Original: sub_422f13 at 0x422f13
    // Repair cost per HP: trunc((property value / max HP, unsigned) * 0.5).
    getRepairCost() {
      const propertyValue = this.getPropertyValue();
      const maxHp = this.getMaxHitPoints();
      // unsigned 32-bit quotient; max HP is nonzero for every valid business type
      const q = udiv32(propertyValue, maxHp, 0x422f33);
      const d = crtUint32ToDouble(q);
      const quotient = crtLoadDouble(d);
      return crtFtol(mul(quotient, fromDouble(REPAIR_COST_FACTOR)));
    }

    // Original: sub_422f50 at 0x422f50
    // Base by district class (slum → 10, middle class → 5, else 0) plus a bonus by unit type; negative (as int16) → 0.
    /** Attempt count (by district and unit type) at which a capture raises an alarm. */
    getAttemptsBeforeAlarm(unitType: number) {
      const blk = this.parentBlock as CCityBlock;
      const districtClass = blk.getDistrictClass();
      let attempts;
      if (districtClass === DISTRICT_CLASS.SLUM) {
        attempts = 0xa;
      } else if (districtClass === DISTRICT_CLASS.MIDDLE_CLASS) {
        attempts = 5;
      } else {
        attempts = 0;
      }
      if (!ugt(unitType, 9)) {
        switch (unitType) {
          case UNIT_TYPE.PISTOL_MAN: case UNIT_TYPE.SHOTGUN_MAN: attempts = setLo16(attempts, attempts + 1); break;
          case UNIT_TYPE.THOMPSON_MAN: attempts = setLo16(attempts, attempts + 3); break;
          case UNIT_TYPE.TERRORIST: case UNIT_TYPE.HITMAN: attempts = setLo16(attempts, attempts + 5); break;
          case UNIT_TYPE.SNIPER: attempts = setLo16(attempts, attempts + -2); break;
          default: break;                                        // unit types 0, 5, 6, 7
        }
      }
      let result = 0;
      if (int16(attempts) >= 0) {
        result = attempts;
      }
      return result;
    }

    // Original: sub_422fb4 at 0x422fb4
    // attemptCount is read as 16 bits. Unowned businesses call the police after a number of attempts.
    // Returns 1 (not capturable, or captured by the attacker) or 0.
    attemptCapture(attacker: CCharacter, attemptCount: number) {
      let attempts = int16(attemptCount);
      if (attacker.getKind() !== KIND.CHARACTER) {
        return 1;
      }
      if (attacker.getOwner() === this.owner) {
        return 1;
      }
      let value = this.computeCaptureChance(attacker);
      let flag = (attempts > 0) ? 1 : 0;
      value = (value - (flag * 0x2d)) | 0;
      flag = (this.owner !== 0) ? 1 : 0;
      value = (value - (flag * (-0xf))) | 0;
      let chance = int16(value);
      const hp = this.getHitPoints();
      const hpX87 = fromInt32(hp);
      const maxHp = this.getMaxHitPoints();
      const hpRatio = toFloat32(div(hpX87, fromInt32(maxHp)));

      if (this.owner === 0) {
        const alarmAttempts = this.getAttemptsBeforeAlarm(attacker.getUnitType());
        if (int16(alarmAttempts) === attempts) {
          const alarmCmd = new CPoliceArrestCommand().initPoliceArrestCommand(this.world, attacker, 0);
          const tick = this.world.getGameTimeValue();
          this.world.scheduleEvent(alarmCmd, FACTORY_EVENT.EXECUTE, tick);
          chance = int16(chance + -0x64);
          const attackerOwner = attacker.getOwner();
          if (attackerOwner === this.world.getLocalPlayer()) {
            const name = this.getTypeName();
            const fmt = G.stringTable.getString(TEXT_GROUP.BUSINESS, 0x17);   // "%s owner calls the cops !"
            // UNVERIFIED: the original can overflow the 0x100-byte buffer here (unbounded sprintf).
            const message = format(fmt, name);
            const pos = this.getPosition();
            // The original passes sprintf's leftover arguments along as extra arguments.
            postGameMessage(MESSAGE_KIND.WARNING, pos, message, message, fmt, name);
          }
        } else {
          const alarmAttempts2 = this.getAttemptsBeforeAlarm(attacker.getUnitType());   // asked again
          if (int16(alarmAttempts2) < attempts) {
            chance = int16(chance + -0x64);
          }
        }
      }

      let goSuccess;
      if (this.getIllegalKind() === ILLEGAL_KIND.LEGAL &&
          int16(randomBelow(0x64)) <= chance) {
        goSuccess = true;
      } else {
        // captured when hpRatio < 0.15 (and not unordered)
        goSuccess = x87Lt(fromDouble(hpRatio), fromDouble(CAPTURE_HP_RATIO));
      }

      if (goSuccess) {
        const attackerOwner = attacker.getOwner();
        if (attackerOwner === this.world.getLocalPlayer()) {
          const soundIndex = (readTickCount() % 6) | 0;
          if (ugt(soundIndex, 4)) {
            playGameSound(SOUND.BUSINESS_PAY6, 0);
          } else {
            switch (soundIndex) {
              case 0: playGameSound(SOUND.BUSINESS_PAY1, 0); break;
              case 1: playGameSound(SOUND.BUSINESS_PAY2, 0); break;
              case 2: playGameSound(SOUND.BUSINESS_PAY3, 0); break;
              case 3: playGameSound(SOUND.BUSINESS_PAY4, 0); break;
              default: playGameSound(SOUND.BUSINESS_PAY5, 0); break;
            }
          }
        }
        this.setOwner(attacker.getOwner());
        return 1;
      }

      if (attempts === 0) {
        const attackerOwner = attacker.getOwner();
        if (attackerOwner === this.world.getLocalPlayer()) {
          const soundIndex = (readTickCount() % 5) | 0;
          if (ugt(soundIndex, 3)) {
            playGameSound(SOUND.BUSINESS_REFUSE5, 0);
          } else {
            switch (soundIndex) {
              case 0: playGameSound(SOUND.BUSINESS_REFUSE1, 0); break;
              case 1: playGameSound(SOUND.BUSINESS_REFUSE2, 0); break;
              case 2: playGameSound(SOUND.BUSINESS_REFUSE3, 0); break;
              default: playGameSound(SOUND.BUSINESS_REFUSE4, 0); break;
            }
          }
        }
      }
      return 0;
    }

    // Original: sub_4232c1 at 0x4232c1
    /** Capture-chance weight of a character by its unit type (0 if not a character). */
    getUnitCaptureInfluence(unit: CCharacter) {
      if (unit.getKind() !== KIND.CHARACTER) {
        return 0;
      }
      const unitType = unit.getUnitType();
      if (unitType === UNIT_TYPE.THUG) {
        return 5;
      }
      if (unitType === UNIT_TYPE.PISTOL_MAN || unitType === UNIT_TYPE.SHOTGUN_MAN) {
        return 6;
      }
      if (unitType === UNIT_TYPE.THOMPSON_MAN) {
        return 0xa;
      }
      if (unitType === UNIT_TYPE.TERRORIST || unitType === UNIT_TYPE.HITMAN) {
        return 0x14;
      }
      return 0;
    }

    // Original: sub_423330 at 0x423330
    // Base chance interpolated by income from CAPTURE_CHANCE_CURVE, then adjusted by getUnitCaptureInfluence of the units
    // in the 9x9 cells around the building: added for the attacker's units, subtracted for others. The chance is
    // the low 16 bits of the result; the original leaves the last loop value in the upper half, reproduced here.
    /** Capture percentage from income bracket, adjusted by nearby friendly/enemy units. */
    computeCaptureChance(attacker: CCharacter) {
      const income = this.computeIncome();
      let tier = 0;
      if (CAPTURE_CHANCE_CURVE[1].income < income) {
        let threshold;
        do {
          tier = int16(tier + 1);
          threshold = CAPTURE_CHANCE_CURVE[tier + 1].income;
        } while (threshold < income);
      }
      let value = CAPTURE_CHANCE_CURVE[tier].chance;
      value = (value - CAPTURE_CHANCE_CURVE[tier + 1].chance) | 0;
      let tmp = CAPTURE_CHANCE_CURVE[tier + 1].income;
      const upperThreshold = tmp;
      tmp = (tmp - income) | 0;
      value = Math.imul(value, tmp);                          // low 32 bits
      tmp = (upperThreshold - CAPTURE_CHANCE_CURVE[tier].income) | 0;
      // tmp is never 0: the thresholds 0, 25000, 100000, 1000000, 0x7fffffff strictly increase and the scan above
      // stops at the last one.
      value = idiv32(value, tmp, 0x4233a4);
      value = (value + CAPTURE_CHANCE_CURVE[tier + 1].chance) | 0;   // the original reads the int16 value as a dword here
      let chance = int16(value);
      const attackerOwner = attacker.getOwner();
      value = int16(this.cellPos) + 4;
      let cellX = int16(int16(this.cellPos) + -4);
      if (value >= cellX) {
        do {
          value = highInt16(this.cellPos) + 4;
          let cellY = int16(highInt16(this.cellPos) + -4);
          if (value >= cellY) {
            let yLimit;
            do {
              if (this.world.isCellInMapBounds(pack16(cellX, cellY)) !== 0) {
                const objectId = this.world.getCellObjectId(pack16(cellX, cellY));
                const cell = this.world.getObjectById(objectId) as CStaticObject;
                const occupant = cell.getFirstOccupant();
                if (occupant !== 0) {
                  if (occupant.getOwner() !== attackerOwner) {
                    chance = int16(chance - this.getUnitCaptureInfluence(occupant));
                  } else {
                    chance = int16(chance + this.getUnitCaptureInfluence(occupant));
                  }
                }
              }
              cellY = int16(cellY + 1);
              yLimit = highInt16(this.cellPos) + 4;
            } while (yLimit >= cellY);
          }
          cellX = int16(cellX + 1);
          value = int16(this.cellPos) + 4;
        } while (value >= cellX);
      }
      return setLo16(value, chance) | 0;
    }

    // Original: sub_4234a3 at 0x4234a3
    // BUSINESS_TYPES maxHitPoints.
    getMaxHitPoints() {
      return BUSINESS_TYPES[this.businessType].maxHitPoints;
    }

    // Original: sub_4234c0 at 0x4234c0
    getVisionRadius() {
      return 4;
    }

    // Original: sub_4234d0 at 0x4234d0
    getPickHeight() {
      if (this.localRelation === RELATION.UNSEEN) {
        return 0;
      }
      let height = 0x1c;
      if (this.localRelation !== RELATION.NO_OWNER) {
        height = (height & 0xffffff00) | 0x2c;
      }
      return height;
    }

    // Original: sub_423500 at 0x423500
    // Fortifications (BUSINESS_CATEGORY.FORTIFICATION, which can shoot) scan the visibility grid
    // G.businessVisionGrid for a visible hostile or unowned character and attack the last one found; they also
    // reveal the area for their local owner. Other buildings of the local player use the base scan.
    scanSurroundings() {
      const localPlayer = this.world.getLocalPlayer();
      if (localPlayer === this.owner) {
        const ownCategory = this.getBusinessCategory();
        if (ownCategory !== BUSINESS_CATEGORY.FORTIFICATION) {
          return super.scanSurroundings();
        }
      }
      const category = this.getBusinessCategory();
      if (category !== BUSINESS_CATEGORY.FORTIFICATION) {
        return category;
      }
      let result: any;                    // the original's return value: the loop bound, cellPos's address, or a call result
      let target: CCharacter | 0 = 0;
      const visionRadius = this.getVisionRadius();
      const radius = int16(visionRadius);
      this.world.computeVisibilityArea(G.businessVisionGrid, this.cellPos, visionRadius);
      const cellX = int16(this.cellPos);
      // only the low 16 bits
      let x = int16(cellX - radius);
      if ((cellX + radius) >= x) {
        do {
          const cellY = highInt16(this.cellPos);
          // low 16 bits only
          let y = int16(cellY - radius);
          if ((cellY + radius) >= y) {
            do {
              // truncated to 16 bits
              const gridX = int16(x - this.cellPos + radius);
              const gridY = int16(y - highInt16(this.cellPos) + radius);
              if (this.world.isCellInMapBounds(pack16(x, y)) !== 0) {
                // The original does no bounds check on this index; cbyte throws if it falls outside the 964-byte buffer.
                const idx = ((2 * radius + 1) * gridY) + gridX;
                if (cbyte(G.businessVisionGrid, idx) !== 0) {
                  const objectId = this.world.getCellObjectId(pack16(x, y));
                  const obj = this.world.getObjectById(objectId) as CStaticObject;
                  const occupant = obj.getFirstOccupant();
                  if (this.world.getLocalPlayer() === this.owner) {
                    obj.markSeen();
                    obj.updateRelation();
                    if (occupant !== 0) {
                      occupant.markSeen();
                      occupant.updateRelation();
                    }
                  }
                  if (occupant !== 0) {
                    if (occupant.getKind() === KIND.CHARACTER) {
                      if (occupant.isAlive() !== 0) {
                        if (occupant.isVisibleTo(0) !== 0) {
                          let take = false;
                          if (this.owner !== 0) {
                            const occupantOwner = occupant.getOwner();
                            const owner = this.owner;
                            if (owner.getRelation(occupantOwner) === RELATION.ENEMY) {
                              take = true;
                            }
                          }
                          if (!take && occupant.getOwner() === 0) {
                            take = true;
                          }
                          if (take) {
                            target = occupant;
                          }
                        }
                      }
                    }
                  }
                }
              }
              y = int16(y + 1);
            } while ((highInt16(this.cellPos) + radius) >= y);
          }
          x = int16(x + 1);
        } while ((int16(this.cellPos) + radius) >= x);
        result = int16(this.cellPos) + radius;
      } else {
        // the original returns a pointer to cellPos here
        result = fieldPtr(this, 0x28);
      }
      if (target === 0) {
        return result;
      }
      this.attack(target);
      if (this.isVisible() === 0) {
        if (target.isVisible() === 0) {
          result = target.getKind();
          if (result !== KIND.CHARACTER) {
            return result;
          }
          const host = target.getHostObject();
          result = host.isVisible();
          if (result === 0) {
            return result;
          }
        }
      }
      playGameSound(SOUND.GUN, 0);
      // UNVERIFIED: the original returns whatever playGameSound leaves behind; no caller uses the result for a
      // business building.
      return; // the original returns a stale value here
    }

    // Original: sub_4237b0 at 0x4237b0
    // Returns 1 iff lastDamageTime + the base time interval >= now (unsigned).
    isUnderAttack() {
      const interval = getBaseTimeInterval();
      const intervalRef = interval >>> 0;
      const expiry = addGameTime(this.lastDamageTime.value, intervalRef);
      const now = this.world.getGameTimeValue();
      return uge(expiry, now) ? 1 : 0;
    }

    // Original: sub_423800 at 0x423800
    // Also records the time of the damage.
    adjustHitPoints(delta: number, source: CCharacter | 0) {
      super.adjustHitPoints(delta, source);
      this.lastDamageTime.setValue(this.world.getGameTimeValue());   // (the original returns a pointer to a temporary copy of the time; no caller reads it)
    }

    // Original: sub_423840 at 0x423840
    /** True when the business type's illegal kind is nonzero. */
    isIllegal() {
      return uge(BUSINESS_TYPES[this.businessType].illegalKind, 1) ? 1 : 0;
    }

    // Original: sub_423861 at 0x423861
    /** Category code (BUSINESS_TYPES category: 0 legal, 2 illegal, 3/4/7 special). */
    getBusinessCategory() {
      return BUSINESS_TYPES[this.businessType].category;
    }

    // Original: sub_423880 at 0x423880
    getShotsPerAttack() {
      if (this.getBusinessCategory() !== BUSINESS_CATEGORY.FORTIFICATION) {
        return 0;
      }
      // truncated to uint16
      return crtFtoUint16(fromDouble(UNIT_TYPES[UNIT_TYPE.PISTOL_MAN].fireRate));
    }

    // Original: sub_4238b0 at 0x4238b0
    getMinDamage(target: CMapObject) {
      const category = this.getBusinessCategory();
      let result = 0;
      if (category === BUSINESS_CATEGORY.FORTIFICATION) {
        result = UNIT_TYPES[UNIT_TYPE.PISTOL_MAN].minDamageVsPerson;
      }
      return result;
    }

    // Original: sub_4238d8 at 0x4238d8
    getMaxDamage(target: CMapObject) {
      const category = this.getBusinessCategory();
      let result = 0;
      if (category === BUSINESS_CATEGORY.FORTIFICATION) {
        result = UNIT_TYPES[UNIT_TYPE.PISTOL_MAN].maxDamageVsPerson;
      }
      return result;
    }

    // Original: sub_423900 at 0x423900
    getHitChance(distance: number) {
      const category = this.getBusinessCategory();
      let result = -1;
      if (category === BUSINESS_CATEGORY.FORTIFICATION) {
        // only the low 16 bits are replaced; the upper half stays 0xffff
        result = 0xffff0000 | UNIT_TYPES[UNIT_TYPE.PISTOL_MAN].hitChance;
      }
      return result;
    }

    // Original: sub_423930 at 0x423930
    // Also called directly by the constructor.
    /** Sets the business name (up to 100 chars). */
    setBusinessName(name: string) {
      this.businessName = name.slice(0, 0x64);     // strncpy into char[0x64]
      return this.businessName;
    }

    // Original: sub_423960 at 0x423960
    getDisplayName() {
      return this.businessName;
    }

    // Original: sub_423980 at 0x423980
    getFootprintSize() {
      return 1;
    }

    // Original: sub_423990 at 0x423990
    isInRangeOfCell(cellPos: number) {
      return 1;
    }

    // Original: sub_4239a0 at 0x4239a0
    setCurrentCommand(command: CCommand | 0) {
      this.currentCommand = command;
      return command;
    }

    // Original: sub_4239c0 at 0x4239c0
    getCurrentCommand() {
      return this.currentCommand;
    }

    // Original: sub_4239e0 at 0x4239e0
    shouldFlashOnMinimap() {
      return this.isUnderAttack();
    }

    // Original: sub_423a00 at 0x423a00
    getStructureKind() {
      return STRUCTURE_KIND.BUSINESS;
    }

    // Original: sub_423a10 at 0x423a10
    isSeeThrough() {
      return 0;
    }

    // Original: sub_423a20 at 0x423a20
    /** Income of the current business type including all bonuses. */
    computeIncome() {
      return this.computeIncomeForType(this.businessType);
    }

    // Original: sub_423a40 at 0x423a40
    /** Returns the business type index. */
    getBusinessType() {
      return this.businessType;
    }

    // Original: sub_423a60 at 0x423a60
    /** Returns the cached collector-active flag taken from the block. */
    getCollectorStatus() {
      return this.collectorActive;
    }

    // Original: sub_423a80 at 0x423a80
    /** Returns the accumulated, not yet collected income. */
    getAccumulatedIncome() {
      return this.accumulatedIncome;
    }

    // Original: sub_420c90 at 0x420c90
    /** Constructor (CBusinessBuilding). */
    initBusinessBuilding(world: CWorld, packedPos: number, owner: CPlayer | 0, businessIdx: number): this {
      this.initStaticObject(world, packedPos);
      this.unusedTimeB8.clearValue();
      this.lastDamageTime.clearValue();
      setClass(this, CBusinessBuilding);
      this.owner = owner;
      this.businessType = businessIdx | 0;
      const randomName = this.world.pickUniqueRandomName(2, owner) as string;   // kind 2 always picks a name
      CBusinessBuilding.prototype.setBusinessName.call(this, randomName);
      this.accumulatedIncome = 0;
      this.unusedAc = 0;
      this.unusedB0 = 0;
      this.incomePercent = 0x64;
      // float32 100.0
      this.incomePercentF = toFloat32(fromDouble(FULL_INCOME_PERCENT));
      this.hitPoints = CBusinessBuilding.prototype.getMaxHitPoints.call(this) & 0xffff;
      this.currentCommand = 0;
      const zeroTime = 0;
      this.unusedTimeB8.setValue(zeroTime);
      this.buildingAnimFrame = 0;
      this.collectorActive = 1;
      const damageTime = (-0xa) >>> 0;
      this.lastDamageTime.setValue(damageTime);
      this.displayedBusinessType = businessIdx | 0;
      return this;
    }

    // The vtable slot (+0x1a0) that CCharacter fills with arrest; CCop.arrestTarget calls it through that slot.
    // Here the slot holds getDistrictIncomeFactor (sub_420e70), which stores its result through a float* argument.
    // CCop.arrestTarget is its only caller and passes 0x1b (the sound id left on the stack), so the original writes to
    // address 0x1b: an access violation. The port throws at the same point, as the reference port did.
    vt1a0(outFactor: number): never {
      this.getDistrictIncomeFactor();   // the district class lookup runs before the store, as in the original
      throw new Error('sub_420e70: store through the float* argument 0x' + outFactor.toString(16) +
        ' (an access violation in the original)');
    }

}

// BUSINESS_EVENT.INCOME_SLOT of onTimerEvent (business types with a nonzero income), split out only for readability (from 0x42101f).
// The week is split into INCOME_SLOTS_PER_WEEK slots: positive income accrues 1/INCOME_SLOTS_PER_WEEK per slot (while the block timer has expired,
// no command runs and a collector is active); negative income is paid by the owner. Reschedules for the next slot
// with a random jitter. Returns 1.
function onIncomeSlotEvent(building: CBusinessBuilding) {
  const nowValue = building.world.getGameTimeValue() >>> 0;
  const minutesPerWeek = getMinutesPerWeek();
  const minuteOfWeek = urem32(nowValue, minutesPerWeek, 0x42105c);
  const slotLen = ((getMinutesPerWeek() >>> 0) / INCOME_SLOTS_PER_WEEK) >>> 0;
  const slot = udiv32(minuteOfWeek, slotLen, 0x421074);
  if (BUSINESS_TYPES[building.businessType].income > 0) {
    const blk = building.parentBlock as CCityBlock;
    if (blk.isBlockTimerExpired() !== 0) {
      if (building.getCurrentCommand() === 0) {
        if (building.collectorActive !== 0) {
          const income = building.computeIncome();
          building.accumulatedIncome = (building.accumulatedIncome + (((income >>> 0) / INCOME_SLOTS_PER_WEEK) >>> 0)) | 0;
        }
      }
    }

    const weekLen = getMinutesPerWeek();
    const curTime = nowValue;
    const weekLen2 = getMinutesPerWeek();
    const weeks = udiv32(curTime, weekLen2, 0x4210e6);
    // low 32 bits kept
    const weekStart = Math.imul(weekLen, weeks) >>> 0;
    const slotLen2 = ((getMinutesPerWeek() >>> 0) / INCOME_SLOTS_PER_WEEK) >>> 0;
    const nextSlot = (slot + 1) | 0;
    const slotOffset = Math.imul(slotLen2, nextSlot) >>> 0;
    const nextSlotTime = (weekStart + slotOffset) | 0;
    const jitterRange = ((getMinutesPerWeek() >>> 0) / INCOME_SLOTS_PER_WEEK) >>> 0;
    const jitter = randomBelow(jitterRange);
    const wakeTime = (nextSlotTime + int16(jitter)) | 0;
    const wakeValue = wakeTime >>> 0;
    building.world.scheduleEvent(building, BUSINESS_EVENT.INCOME_SLOT, wakeValue);
    return 1;
  }
  const netIncome = building.computeIncome();
  // signed, truncates toward 0
  const upkeep = (((-netIncome) | 0) / INCOME_SLOTS_PER_WEEK) | 0;
  const owner = building.owner;
  if (owner) {
    owner.spendMoney(upkeep);
  }
  // same rescheduling as above
  const weekLenN = getMinutesPerWeek();
  const curTimeN = nowValue;
  const weekLen2N = getMinutesPerWeek();
  const weeksN = udiv32(curTimeN, weekLen2N, 0x421187);
  // low 32 bits kept
  const weekStartN = Math.imul(weekLenN, weeksN) >>> 0;
  const slotLenN = ((getMinutesPerWeek() >>> 0) / INCOME_SLOTS_PER_WEEK) >>> 0;
  const nextSlotN = (slot + 1) | 0;
  const slotOffsetN = Math.imul(slotLenN, nextSlotN) >>> 0;
  const nextSlotTimeN = (weekStartN + slotOffsetN) | 0;
  const jitterRangeN = ((getMinutesPerWeek() >>> 0) / INCOME_SLOTS_PER_WEEK) >>> 0;
  const jitterN = randomBelow(jitterRangeN);
  const wakeTimeN = (nextSlotTimeN + int16(jitterN)) | 0;
  const wakeValueN = wakeTimeN >>> 0;
  building.world.scheduleEvent(building, BUSINESS_EVENT.INCOME_SLOT, wakeValueN);
  return 1;
}

// Helper (not an original function): the shared tail of draw() at 0x422aac, used for illegal businesses while the
// block's favour cooldown runs (isBlockTimerExpired returns 0). Draws with frame -1 and returns the drawSprite result.
function drawDuringBlockCooldown(building: CBusinessBuilding, surface: CTileSet, x: number, y: number) {
  const t = BUSINESS_TYPES[building.displayedBusinessType].category;
  if (t === BUSINESS_CATEGORY.TRAINING_CENTER) {
    return surface.drawSprite(0xd98, x, (y + -0x1e) | 0, -1);
  }
  if (t === BUSINESS_CATEGORY.COLLECTION_CENTER) {
    return surface.drawSprite(0xd9c, x, (y + -0x1e) | 0, -1);
  }
  if (t === BUSINESS_CATEGORY.FORTIFICATION) {
    return surface.drawSprite(0xdac, x, (y + -0x1e) | 0, -1);
  }
  const idx = (BUSINESS_TYPES[building.displayedBusinessType].illegalKind - 1) | 0;
  if (ugt(idx, 3)) {
    return surface.drawSprite(0xd88, x, (y + -0x1e) | 0, -1);
  }
  switch (idx) {
    case 0: return surface.drawSprite(0xda8, x, (y + -0x1e) | 0, -1);
    case 1: return surface.drawSprite(0xda4, x, (y + -0x1e) | 0, -1);
    case 2: return surface.drawSprite(0xda0, x, (y + -0x1e) | 0, -1);
    default: return surface.drawSprite(0xdac, x, (y + -0x1e) | 0, -1);
  }
}
