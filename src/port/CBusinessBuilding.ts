// A business building on a city block (extends CStaticObject): its business type (an index into BUSINESS_TYPES,
// gameData.js), owner, name, income, hit points and current command.
// Handles income timers, capture attempts, the info-panel buttons and drawing.
// Original: vtable 0x4803cc, size 0xd8.
// <imports>
import { G } from "../runtime/globals.js";
import { cbyte, fieldPtr, highInt16, idiv32, int16, irem32, localRef, pack16, setLo16, udiv32, uge, ugt, uint16, ule, ult, urem32 } from "../runtime/mem.js";
import { div, fcomSW, fromDouble, fromInt32, mul, sub, toFloat32 } from "../runtime/x87.js";
import { clearGameHudButton, playGameSound, postGameMessage, setGameHudButton } from "./app.js";
import { getBusinessValueTier } from "./cityMap.js";
import { CObjectActionCommand, CPoliceArrestCommand, CPoliceRaidCommand, CPtr, CRepairCommand, CStaticObject, CUpgradeBusinessCommand, randomBelow, setClass } from "./classes.ts";
import { cString, crtFtoUint16, crtFtol, crtLoadDouble, crtUint32ToDouble, sprintf } from "./crt.js";
import { BUSINESS_TYPES, FAVOUR_ACTIONS, UNIT_TYPES } from "./gameData.js";
import { addGameTime, getBaseTimeInterval, getMinutesPerWeek, readTickCount } from "./gameTime.js";
import { formatNumberWithSpaces } from "./text.js";
// </imports>
import type { CTileSet, CCharacter, CWorld } from "./classes.ts";
import type { Ref } from "../runtime/types.ts";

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
    // Original: sub_420d80 at 0x420d80
    // Schedules the timer events 1 (income), 2 (weekly) and 4 (periodic scan and repair).
    onAddedToWorld() {
      const nowTmp = new CPtr();
      const nowTmp2 = new CPtr();
      const weekTmp = new CPtr();
      const dueTmp = new CPtr();
      const nowTmp3 = new CPtr();
      super.onAddedToWorld();
      const now = this.world.copyGameTimeTo(nowTmp).value;
      this.world.scheduleEvent(this, 1, now);
      const minutesPerWeek = getMinutesPerWeek();
      const week = weekTmp.setValue(minutesPerWeek).value;
      const now2 = this.world.copyGameTimeTo(nowTmp2).value;
      const dueTime = addGameTime(now2, week);
      const due = dueTmp.setValue(dueTime).value;
      this.world.scheduleEvent(this, 2, due);
      const now3 = this.world.copyGameTimeTo(nowTmp3).value;
      this.world.scheduleEvent(this, 4, now3);
      let result = this.world.addToCategoryList(this, 0);
      if (this.owner === 0) {
        return result;
      }
      result = this.world.getLocalPlayer();
      if (result !== this.owner) {
        return result;
      }
      this.world.addToCategoryList(this, 4);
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
    /** Writes the district multiplier (1.0, 1.25, ...) into outFactor and returns it. */
    getDistrictIncomeFactor(outFactor: Ref) {
      const blk = this.parentBlock;
      const districtClass = blk.getDistrictClass();
      if (districtClass === 0) {
        outFactor.set(toFloat32(fromInt32(1)));
        return outFactor;
      }
      if (districtClass === 1) {
        // float32 1.25
        outFactor.set(toFloat32(fromDouble(DISTRICT1_INCOME_FACTOR)));
        return outFactor;
      }
      // float32 1.875
      outFactor.set(toFloat32(fromDouble(DISTRICT2_INCOME_FACTOR)));
      return outFactor;
    }

    // Original: sub_420ec7 at 0x420ec7
    /** Writes constant 1.0 into outFactor; multiplier applied to the table's risk value (+0x18). */
    getRiskFactor(outFactor: any) {
      const st0 = fromInt32(1);
      outFactor.set(toFloat32(st0));
      return outFactor;
    }

    // Original: sub_420ed5 at 0x420ed5
    // Event 4: refresh the collector flag, scan around, heal 5 HP (unless owned and illegal) and reschedule.
    // Event 1: income tick (bizTimerEvent1_42101f). Event 2: weekly reset of the income percentage. Returns 1.
    onTimerEvent(eventCode: number) {
      const code = int16(eventCode);
      if (code === 4) {
        const nowTmp = new CPtr();
        const intervalTmp = new CPtr();
        const dueTmp = new CPtr();
        const blk = this.parentBlock;
        this.collectorActive = blk.getCollectorStatusFor(this) | 0;
        this.scanSurroundings();
        let skip = false;
        if (this.owner !== 0) {
          if (this.getIllegalKind() !== 0) {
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
        const intervalVal = intervalTmp.setValue(interval).value;
        const now = this.world.copyGameTimeTo(nowTmp).value;
        const dueTime = addGameTime(now, intervalVal);
        const due = dueTmp.setValue(dueTime).value;
        this.world.scheduleEvent(this, 4, due);
        return 1;
      }
      if (code === 1) {
        if (BUSINESS_TYPES[this.businessType].income !== 0) {
          return bizTimerEvent1_42101f(this);
        }
      }
      if (code === 2) {
        if (BUSINESS_TYPES[this.businessType].income !== 0) {
          const nowTmp2 = new CPtr();
          const weekTmp = new CPtr();
          const dueTmp2 = new CPtr();
          this.incomePercent = 0x64;
          // float32 100.0
          this.incomePercentF = toFloat32(fromDouble(FULL_INCOME_PERCENT));
          if (this.owner === 0) {
            this.collectIncome();
          }
          const minutesPerWeek = getMinutesPerWeek();
          const week = weekTmp.setValue(minutesPerWeek).field_0x0;
          const now2 = this.world.copyGameTimeTo(nowTmp2).field_0x0;
          const dueTime2 = addGameTime(now2, week);
          const due2 = dueTmp2.setValue(dueTime2).field_0x0;
          this.world.scheduleEvent(this, 2, due2);
        }
      }
      return 1;
    }

    // Original: sub_4211f0 at 0x4211f0
    setOwner(owner: any) {
      const oldOwner = this.owner;
      if (oldOwner !== owner) {
        let changed = 0;
        if (oldOwner !== 0) {
          const localPlayer = this.world.getLocalPlayer();
          const own = this.owner;
          if (localPlayer === own) {
            if (own.isAlive() !== 0) {
              this.world.removeFromCategoryList(this, 4);
              const typeName = this.getTypeName();
              const fmt = G.data_4a0cc0.getString(0x1e, changed);
              // UNVERIFIED: the original can overflow the 0x100-byte buffer here (unbounded sprintf).
              const msgBuffer = new Int8Array(0x100);
              sprintf(msgBuffer, fmt, typeName);
              postGameMessage(1, this.cellPos, msgBuffer);
              changed = 1;
            }
          }
        }
        if (this.world.getLocalPlayer() === owner) {
          this.world.addToCategoryList(this, 4);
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
      const blk = this.parentBlock;
      return blk.ensureCollectorFor(this);
    }

    // Original: sub_421370 at 0x421370
    // Sets up the HUD buttons for this building (business-type choices, repair, sell, favours) and draws its
    // sprite in the panel. shiftHeld is not read.
    drawInfoPanel(surface: CTileSet, shiftHeld: number) {
      // UNVERIFIED: the original can overflow the 0x100-byte buffer in the sprintf calls below (unbounded sprintf);
      // an overflow would run into other locals.
      const msgBuffer = new Int8Array(0x100);
      for (let i = 0; ult(i, 6); i = (i + 1) | 0) {
        clearGameHudButton(i);
      }
      tail: {
        if (this.world.getLocalPlayer() === this.owner && this.currentCommand === 0) {
          if (G.data_48029c !== 0 && int16(G.data_4802a0) !== 0) {
            if (G.data_48029c !== this) {
              break tail;
            }
            if (int16(G.data_4802a0) === 0) {
              break tail;
            }
            let row = 0;                 // 16-bit counter
            let bizType = 0;                    // 16-bit counter
            do {
              const bizEntry = BUSINESS_TYPES[int16(bizType)];
              const districtClass = bizEntry.districtClass;   // 3 = any
              next: {
                if (districtClass !== 3) {
                  const blk = this.parentBlock;
                  if (blk.getDistrictClass() !== districtClass) {
                    break next;
                  }
                }
                if (bizEntry.tier !== BUSINESS_TYPES[this.businessType].tier) {
                  break next;
                }
                if (bizEntry.illegalKind !== int16(G.data_4802a0)) {
                  break next;
                }
                const own = this.owner;
                if (own.canOpenBusiness(int16(bizType)) === 0) {
                  break next;
                }
                if ((row) < 5) {
                  const own2 = this.owner;
                  const policePoints = own2.getBusinessPolicePoints(int16(bizType));
                  if (policePoints < 1) {
                    const numStr = formatNumberWithSpaces(bizEntry.price);
                    const fmt = G.data_4a0cc0.getString(0x1e, 9);
                    sprintf(msgBuffer, fmt, bizEntry.name, numStr);
                  } else if (policePoints === 1) {
                    const bizEntry2 = BUSINESS_TYPES[int16(bizType)];
                    const numStr = formatNumberWithSpaces(bizEntry2.price);
                    const fmt = G.data_4a0cc0.getString(0x1e, 0xa);
                    sprintf(msgBuffer, fmt, bizEntry2.name, numStr);
                  } else {
                    const bizEntry3 = BUSINESS_TYPES[int16(bizType)];
                    const numStr = formatNumberWithSpaces(bizEntry3.price);
                    const fmt = G.data_4a0cc0.getString(0x1e, 0xb);
                    sprintf(msgBuffer, fmt, bizEntry3.name, numStr, policePoints);
                  }
                  setGameHudButton((bizType + 0x1e) & 0xffff, int16(row), 0xad4, msgBuffer, 0x75);
                }
                row = (row + 1) & 0xffff;
              }
              bizType = (bizType + 1) & 0xffff;
            } while ((bizType) < 0xa1);
            const eax_c = G.data_4a0cc0.getString(0x1e, 0xc);
            setGameHudButton(8, 5, 0xade, eax_c, 0x72);
            break tail;
          }
          if (this.getIllegalKind() === 0) {
            setGameHudButton(3, 0, 0xadc, G.data_4a0cc0.getString(0x1e, 1), 0x72);
            setGameHudButton(4, 1, 0xae2, G.data_4a0cc0.getString(0x1e, 2), 0x72);
            setGameHudButton(5, 2, 0xae0, G.data_4a0cc0.getString(0x1e, 3), 0x72);
            setGameHudButton(6, 3, 0xada, G.data_4a0cc0.getString(0x1e, 4), 0x72);
            setGameHudButton(7, 4, 0xae4, G.data_4a0cc0.getString(0x1e, 5), 0x72);
          }
          const hp = this.getHitPoints();
          const maxHp = this.getMaxHitPoints();
          if (ult(hp, maxHp)) {
            if (this.getIllegalKind() !== 0) {
              const repairCostPerHp = this.getRepairCost();
              const maxHp3 = this.getMaxHitPoints();
              const hp3 = this.getHitPoints();
              const missingHp = (maxHp3 - hp3) | 0;
              const repairTotal = Math.imul(repairCostPerHp, missingHp);  // low 32 bits used
              const fmt = G.data_4a0cc0.getString(0x1e, 6);
              sprintf(msgBuffer, fmt, repairTotal);
              setGameHudButton(1, 5, 0xad6, msgBuffer, 0x72);
            }
          }
          const hp2 = this.getHitPoints();
          const maxHp2 = this.getMaxHitPoints();
          if (hp2 === maxHp2) {
            if (this.getIllegalKind() !== 0) {
              const st0 = fromInt32(BUSINESS_TYPES[this.businessType].price);
              // float64 0.5; truncated to int32
              const salePrice = crtFtol(mul(st0, fromDouble(SALE_PRICE_FACTOR)));
              const fmt = G.data_4a0cc0.getString(0x1e, 7);
              sprintf(msgBuffer, fmt, salePrice);
              setGameHudButton(0xb, 5, 0xd47, msgBuffer, 0x73);
            }
          }
          if (this.getBusinessCategory() !== 4) {
            break tail;
          }
          const own3 = this.owner;
          if (own3.findHeadquarters() === this) {
            break tail;
          }
          if (this.getCurrentCommand() !== 0) {
            const command = this.getCurrentCommand();
            if ((command.getFactoryId() & 0xff) !== 0x16) {
              break tail;
            }
          }
          const label = G.data_4a0cc0.getString(0x1e, 8);
          setGameHudButton(0xc, 4, 0xd45, label, 0x70);
          break tail;
        }
        if (this.world.getLocalPlayer() === this.owner) {
          break tail;
        }
        if (this.localRelation === 5) {
          break tail;
        }
        if (this.displayedBusinessType !== this.businessType) {
          break tail;
        }
        L42176e: {
          if (this.getIllegalKind() === 0) {
            break L42176e;
          }
          L42160e: {
            L421532: {
              // district class 0, value tier 0, favours for 0x26
              if (this.getDistrictClass() === 0) {
                if (getBusinessValueTier(this.businessType) === 0) {
                  const localPlayer = this.world.getLocalPlayer();
                  if (localPlayer.hasFavoursFor(0x26) !== 0) {
                    break L421532;
                  }
                }
              }
              // district class 0, value tier 1, favours for 0x2b
              if (this.getDistrictClass() === 0) {
                if (getBusinessValueTier(this.businessType) === 1) {
                  const localPlayer2 = this.world.getLocalPlayer();
                  if (localPlayer2.hasFavoursFor(0x2b) !== 0) {
                    break L421532;
                  }
                }
              }
              // district class 0, value tier 2, favours for 0x2f
              if (this.getDistrictClass() === 0) {
                if (getBusinessValueTier(this.businessType) === 2) {
                  const p_2f = this.world.getLocalPlayer();
                  if (p_2f.hasFavoursFor(0x2f) !== 0) {
                    break L421532;
                  }
                }
              }
              // district class 1, value tier 0, favours for 0x32
              if (this.getDistrictClass() === 1) {
                if (getBusinessValueTier(this.businessType) === 0) {
                  const p_32 = this.world.getLocalPlayer();
                  if (p_32.hasFavoursFor(0x32) !== 0) {
                    break L421532;
                  }
                }
              }
              // district class 1, value tier 1, favours for 0x35
              if (this.getDistrictClass() !== 1) {
                break L42160e;
              }
              if (getBusinessValueTier(this.businessType) !== 1) {
                break L42160e;
              }
              const p_35 = this.world.getLocalPlayer();
              if (p_35.hasFavoursFor(0x35) === 0) {
                break L42160e;
              }
            }
            let favourPrice;
            const eax_c = getBusinessValueTier(this.businessType);
            if (eax_c === 0) {
              if (this.getDistrictClass() === 0) {
                // float32 18.0
                favourPrice = crtFtol(fromDouble(FAVOUR_ACTIONS[0x26].points));
              } else {
                // float32 100.0
                favourPrice = crtFtol(fromDouble(FAVOUR_ACTIONS[0x32].points));
              }
            } else if (eax_c === 1) {
              if (this.getDistrictClass() === 0) {
                // float32 30.0
                favourPrice = crtFtol(fromDouble(FAVOUR_ACTIONS[0x2b].points));
              } else {
                // float32 160.0
                favourPrice = crtFtol(fromDouble(FAVOUR_ACTIONS[0x35].points));
              }
            } else {
              favourPrice = crtFtol(fromDouble(FAVOUR_ACTIONS[0x2f].points));
            }
            if (favourPrice > 1) {
              const fmt = G.data_4a0cc0.getString(0x1e, 0xd);
              sprintf(msgBuffer, fmt, favourPrice);
            } else {
              const fmt = G.data_4a0cc0.getString(0x1e, 0xe);
              sprintf(msgBuffer, fmt);
            }
            setGameHudButton(2, 5, 0xad8, msgBuffer, 0x75);
          }
          L4216cc: {
            // district class 0, value tier 0, favours for 0x14
            if (this.getDistrictClass() === 0) {
              if (getBusinessValueTier(this.businessType) === 0) {
                const localPlayer = this.world.getLocalPlayer();
                if (localPlayer.hasFavoursFor(0x14) !== 0) {
                  break L4216cc;
                }
              }
            }
            // district class 0, value tier 1, favours for 0x18
            if (this.getDistrictClass() === 0) {
              if (getBusinessValueTier(this.businessType) === 1) {
                const localPlayer2 = this.world.getLocalPlayer();
                if (localPlayer2.hasFavoursFor(0x18) !== 0) {
                  break L4216cc;
                }
              }
            }
            // district class 0, value tier 2, favours for 0x1d
            if (this.getDistrictClass() !== 0) {
              break L42176e;
            }
            if (getBusinessValueTier(this.businessType) !== 2) {
              break L42176e;
            }
            const p_1d = this.world.getLocalPlayer();
            if (p_1d.hasFavoursFor(0x1d) === 0) {
              break L42176e;
            }
          }
          let favourPrice2;
          const tier = getBusinessValueTier(this.businessType);
          if (tier === 0) {
            // float32 36.0
            favourPrice2 = crtFtol(fromDouble(FAVOUR_ACTIONS[0x14].points));
          } else if (tier === 1) {
            // float32 60.0
            favourPrice2 = crtFtol(fromDouble(FAVOUR_ACTIONS[0x18].points));
          } else {
            favourPrice2 = crtFtol(fromDouble(FAVOUR_ACTIONS[0x1d].points));
          }
          if (favourPrice2 > 1) {
            const fmt = G.data_4a0cc0.getString(0x1e, 0xf);
            sprintf(msgBuffer, fmt, favourPrice2);
          } else {
            const fmt = G.data_4a0cc0.getString(0x1e, 0x10);
            sprintf(msgBuffer, fmt);
          }
          setGameHudButton(0xe, 4, 0xdb3, msgBuffer, 0x75);
        }
        const localPlayer3 = this.world.getLocalPlayer();
        if (localPlayer3.hasFavoursFor(0x15) === 0) {
          break tail;
        }
        const blk2 = this.parentBlock;
        if (blk2.isBlockTimerExpired() === 0) {
          break tail;
        }
        // float32 60.0
        const favourPrice3 = crtFtol(fromDouble(FAVOUR_ACTIONS[0x15].points));
        if (favourPrice3 > 1) {
          const fmt = G.data_4a0cc0.getString(0x1e, 0x11);
          sprintf(msgBuffer, fmt, favourPrice3);
        } else {
          const fmt = G.data_4a0cc0.getString(0x1e, 0x12);
          sprintf(msgBuffer, fmt);
        }
        setGameHudButton(9, 3, 0xd43, msgBuffer, 0x75);
      }
      const spriteId = this.getSpriteId();
      return surface.drawSprite(int16(spriteId), 0x113, 0x1e8, -1);
    }

    // Original: sub_421c53 at 0x421c53
    getKind() {
      return 0;
    }

    // Original: sub_421c60 at 0x421c60
    /** Tier/class value (BUSINESS_TYPES tier, 1..4) of the business type. */
    getBusinessTier() {
      return BUSINESS_TYPES[this.businessType].tier;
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
    // Returns a char* (image address or string-table string); unknown businesses get a generic name.
    getTypeName() {
      if (this.localRelation !== 5) {
        return BUSINESS_TYPES[this.displayedBusinessType].name;
      }
      return G.data_4a0cc0.getString(0x1e, 0x13);
    }

    // Original: sub_421cf5
    // Handles a HUD command (16-bit id): 1 repair, 2 police raid, 3..7 open business-type menu 1..5, 8 close it,
    // 9 block action, 11 / 12 / 14 object actions, 0x1e + n convert to business type n.
    issueCommand(commandId: any) {
      const cmd = int16(commandId);
      const tableIdx = cmd - 1;
      let caseIdx = -1;                     // -1: default
      if (ule(tableIdx, 0xd)) {
        caseIdx = tableIdx;
      }
      switch (caseIdx) {
        case 0: {
          let command = new CRepairCommand().initRepairCommand(this.world, this);
          return this.world.issueCommand(command);
        }
        case 1: {
          let command = new CPoliceRaidCommand().initPoliceRaidCommand(this.world, this, 1);
          return this.world.issueCommand(command);
        }
        case 2: case 3: case 4: case 5: case 6: {
          G.data_48029c = this;
          G.data_4802a0 = ((cmd + -2) << 16) >> 16;
          return; // the original returns a stale value here
        }
        case 7: {
          G.data_48029c = this;
          G.data_4802a0 = 0;
          return; // the original returns a stale value here
        }
        case 8: {
          let command = new CObjectActionCommand();
          const block = this.getParentBlock();
          command = command.initObjectActionCommand(this.world, block, 1);
          return this.world.issueCommand(command);
        }
        case 10: case 11: case 13: {
          let command = new CObjectActionCommand().initObjectActionCommand(this.world, this, cmd);
          return this.world.issueCommand(command);
        }
        default: {
          // any other id
          if (cmd < 0x1e) {
            return; // the original returns a stale value here
          }
          let command = new CUpgradeBusinessCommand().initUpgradeBusinessCommand(this.world, this, cmd + -0x1e);
          const result = this.world.issueCommand(command);
          G.data_4802a0 = 0;
          return result;
        }
      }
    }


    // Original: sub_421e40 at 0x421e40
    // Events 0xb..0xe (16-bit): 0xb sell the business (owner gets half the price, the type is re-rolled),
    // 0xc make it the headquarters, 0xd cancel a running command 0x16, 0xe destroy it (paid with the sender's
    // favours).
    handleNotification(eventCode: any, sender: any) {
      const eventIndex = int16(eventCode) - 0xb;
      if (ugt(eventIndex, 3)) {
        return; // the original returns a stale value here
      }
      switch (eventIndex) {
        case 0: {
          const ownerPlayer = this.owner;
          if (ownerPlayer === 0) {
            return;
          }
          const st0 = fromInt32(BUSINESS_TYPES[this.businessType].price);
          // float64 0.5; truncated to int32
          const salePrice = crtFtol(mul(st0, fromDouble(SALE_PRICE_FACTOR)));
          ownerPlayer.addIncome(salePrice);
          const bizClass = BUSINESS_TYPES[this.businessType].tier;
          const blk = this.parentBlock;
          const districtClass = blk.getDistrictClass();
          const newType = this.parentBlock.pickRandomBusinessType(districtClass, bizClass);
          this.setBusinessType(newType);
          this.collectIncome();
          this.setOwner(0);
          return;
        }
        case 1: {
          if (this.owner === 0) {
            return; // the original returns a stale value here
          }
          if (this.getBusinessCategory() !== 4) {
            return;
          }
          const own = this.owner;
          own.setHeadquarters(this);
          return;
        }
        case 2: {
          const command = this.currentCommand;
          if (command === 0) {
            return;
          }
          if ((command.getFactoryId() & 0xff) !== 0x16) {
            return;
          }
          const command2 = this.currentCommand;
          command2.cancelCommand();
          this.currentCommand = 0;
          return;
        }
        case 3: {
          if (sender === 0) {
            return; // the original returns a stale value here
          }
          if (this.isAlive() === 0) {
            return;
          }
          L421fbb: {
            // district class 0, value tier 0, favours for 0x14
            if (this.getDistrictClass() === 0) {
              if (getBusinessValueTier(this.businessType) === 0) {
                if (sender.spendFavoursFor(0x14) !== 0) {
                  break L421fbb;
                }
              }
            }
            // district class 0, value tier 1, favours for 0x18
            if (this.getDistrictClass() === 0) {
              if (getBusinessValueTier(this.businessType) === 1) {
                if (sender.spendFavoursFor(0x18) !== 0) {
                  break L421fbb;
                }
              }
            }
            // district class 0, value tier 2, favours for 0x1d
            if (this.getDistrictClass() !== 0) {
              return;
            }
            if (getBusinessValueTier(this.businessType) !== 2) {
              return;
            }
            if (sender.spendFavoursFor(0x1d) === 0) {
              return;
            }
          }
          if (this.world.getLocalPlayer() === sender) {
            const msg = G.data_4a0cc0.getString(0x1e, 0x14);
            postGameMessage(0, this.cellPos, msg);
          } else {
            if (this.world.getLocalPlayer() === this.owner) {
              const msg = G.data_4a0cc0.getString(0x1e, 0x15);
              postGameMessage(1, this.cellPos, msg);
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
    getPriceOfType(businessType: any) {
      return BUSINESS_TYPES[businessType].price;
    }

    // Original: sub_422070 at 0x422070
    /** Converts to a new business type, adjusts HP and notifies; returns its price. */
    setBusinessType(businessType: any) {
      let wasFull = 0;
      let lhs = this.getMaxHitPoints();
      let rhs = uint16(this.hitPoints);
      if (lhs === rhs) {
        wasFull = 1;
      }
      this.businessType = businessType | 0;
      lhs = this.getMaxHitPoints();
      rhs = uint16(this.hitPoints);
      if (ult(lhs, rhs) || wasFull !== 0) {
        this.hitPoints = this.getMaxHitPoints() & 0xffff;
      }
      lhs = this.world.getLocalPlayer();
      rhs = this.owner;
      if (lhs === rhs) {
        this.updateRelation();
      } else {
        if (BUSINESS_TYPES[this.businessType].visibility === 2 && rhs !== 0) {
          this.updateRelation();
          const name = this.getTypeName();
          const owner = this.owner;
          const ownerName = owner.getName();
          const fmt = G.data_4a0cc0.getString(0x1e, 0x16);
          // UNVERIFIED: the original can overflow the 0x100-byte buffer here (unbounded sprintf).
          const msgBuffer = new Int8Array(0x100);
          sprintf(msgBuffer, fmt, ownerName, name);
          const pos = this.getPosition();
          // The original passes sprintf's leftover arguments along as extra arguments.
          postGameMessage(1, pos, msgBuffer, msgBuffer, fmt, ownerName, name);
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
      if (districtClass === 0) {
        return 0xc1e;
      }
      if (districtClass === 1) {
        if (this.localRelation !== 5) {
          const t = BUSINESS_TYPES[this.businessType].tier;
          if (t === 3) return 0xc13;
          if (t === 2) return 0xc16;
          if (t === 1) return 0xc1c;
          return 0xc1d;
        }
        return 0xc1d;
      }
      if (districtClass === 2) {
        if (this.localRelation !== 5) {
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
    drawSprite(tileDrawer: any, x: any, y: any) {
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
      const blk0 = this.parentBlock;
      let baseResult = blk0.getCellSpriteIndex(blockSpriteArg);
      baseResult = tileDrawer.drawSprite(int16(baseResult), x, y, -1);

      if (this.localRelation === 3) {
        if (animate !== 0) {
          const n = (this.buildingAnimFrame + 1) | 0;
          this.buildingAnimFrame = irem32(n, tileDrawer.getTileFrameCount(0x70a), 0x4222c5);
        }
        const blk = this.parentBlock;
        blk.isBlockTimerExpired();
        return tileDrawer.drawSprite(0xdc8, x, (y + -0xf) | 0, this.buildingAnimFrame);
      }

      if (BUSINESS_TYPES[this.displayedBusinessType].illegalKind === 0) {
        const relation = this.localRelation;
        if (relation === 0) {
          if (animate !== 0) {
            const n = (this.buildingAnimFrame + 1) | 0;
            this.buildingAnimFrame = irem32(n, tileDrawer.getTileFrameCount(0x70e), 0x42245f);
          }
          const blk = this.parentBlock;
          if (blk.isBlockTimerExpired() === 0) {
            return tileDrawer.drawSprite(0xd87, x, (y + -0x1e) | 0, -1);
          }
          if (this.collectorActive !== 0) {
            return tileDrawer.drawSprite(0x70e, x, (y + -0x1e) | 0, this.buildingAnimFrame);
          }
          return tileDrawer.drawSprite(0x70e, x, (y + -0x1e) | 0, 0);
        }
        if (relation === 1) {
          if (animate !== 0) {
            const n = (this.buildingAnimFrame + 1) | 0;
            this.buildingAnimFrame = irem32(n, tileDrawer.getTileFrameCount(0x70f), 0x4224da);
          }
          const blk = this.parentBlock;
          if (blk.isBlockTimerExpired() === 0) {
            return tileDrawer.drawSprite(0xd87, x, (y + -0x1e) | 0, -1);
          }
          return tileDrawer.drawSprite(0x70f, x, (y + -0x1e) | 0, this.buildingAnimFrame);
        }
        if (relation !== 2) {
          return baseResult;
        }
        if (animate !== 0) {
          const n = (this.buildingAnimFrame + 1) | 0;
          this.buildingAnimFrame = irem32(n, tileDrawer.getTileFrameCount(0x70d), 0x42234c);
        }
        const blk = this.parentBlock;
        if (blk.isBlockTimerExpired() !== 0) {
          return tileDrawer.drawSprite(0x70d, x, (y + -0x1e) | 0, this.buildingAnimFrame);
        }
        return tileDrawer.drawSprite(0xd87, x, (y + -0x1e) | 0, -1);
      }

      const relation = this.localRelation;
      if (relation === 0) {
        if (animate !== 0) {
          const n = (this.buildingAnimFrame + 1) | 0;
          this.buildingAnimFrame = irem32(n, tileDrawer.getTileFrameCount(0x710), 0x422532);
        }
        const blk = this.parentBlock;
        if (blk.isBlockTimerExpired() === 0) {
          return drawDamaged_422aac(this, tileDrawer, x, y);
        }
        if (this.collectorActive !== 0) {
          const t = BUSINESS_TYPES[this.displayedBusinessType].category;
          if (t === 4) {
            return tileDrawer.drawSprite(0xd95, x, (y + -0x1e) | 0, this.buildingAnimFrame);
          }
          if (t === 3) {
            return tileDrawer.drawSprite(0xd99, x, (y + -0x1e) | 0, this.buildingAnimFrame);
          }
          if (t === 7) {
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
        if (t === 4) {
          return tileDrawer.drawSprite(0xd95, x, (y + -0x1e) | 0, 0);
        }
        if (t === 3) {
          return tileDrawer.drawSprite(0xd99, x, (y + -0x1e) | 0, 0);
        }
        if (t === 7) {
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
      if (relation === 1) {
        if (animate !== 0) {
          const n = (this.buildingAnimFrame + 1) | 0;
          this.buildingAnimFrame = irem32(n, tileDrawer.getTileFrameCount(0x711), 0x422808);
        }
        const blk = this.parentBlock;
        if (blk.isBlockTimerExpired() === 0) {
          return drawDamaged_422aac(this, tileDrawer, x, y);
        }
        const t = BUSINESS_TYPES[this.displayedBusinessType].category;
        if (t === 4) {
          return tileDrawer.drawSprite(0xd96, x, (y + -0x1e) | 0, this.buildingAnimFrame);
        }
        if (t === 3) {
          return tileDrawer.drawSprite(0xd9a, x, (y + -0x1e) | 0, this.buildingAnimFrame);
        }
        if (t === 7) {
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
      if (relation !== 2) {
        return baseResult;
      }
      if (animate !== 0) {
        const n = (this.buildingAnimFrame + 1) | 0;
        this.buildingAnimFrame = irem32(n, tileDrawer.getTileFrameCount(0x9d3), 0x4223da);
      }
      const blk = this.parentBlock;
      if (blk.isBlockTimerExpired() === 0) {
        return drawDamaged_422aac(this, tileDrawer, x, y);
      }
      const t = BUSINESS_TYPES[this.displayedBusinessType].category;
      if (t === 4) {
        return tileDrawer.drawSprite(0xd97, x, (y + -0x1e) | 0, this.buildingAnimFrame);
      }
      if (t === 3) {
        return tileDrawer.drawSprite(0xd9b, x, (y + -0x1e) | 0, this.buildingAnimFrame);
      }
      if (t === 7) {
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
      let st0 = div(fromInt32(int16(this.incomePercent)), fromDouble(FULL_INCOME_PERCENT));
      st0 = mul(st0, fromInt32(BUSINESS_TYPES[businessType].income));
      let acc = st0;
      const conditionFactor = localRef(0);                         // float out-param
      let p = this.getConditionIncomeFactor(conditionFactor);
      st0 = mul(fromDouble(p.get()), acc);
      let income = crtFtol(st0);
      if (BUSINESS_TYPES[businessType].illegalKind === 0) {
        acc = fromInt32(income);
        const districtFactor = localRef(0);                         // float out-param
        p = this.getDistrictIncomeFactor(districtFactor);
        st0 = mul(fromDouble(p.get()), acc);
        income = crtFtol(st0);
      }
      if (this.owner !== 0) {
        acc = fromInt32(income);
        const e = this.getIllegalKind();
        const categoryFactor = localRef(0);                         // float out-param
        const owner = this.owner;
        p = owner.getCategoryMultiplier(categoryFactor, e);
        st0 = mul(fromDouble(p.get()), acc);
        income = crtFtol(st0);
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
      let st0 = div(fromInt32(int16(this.incomePercent)), fromDouble(FULL_INCOME_PERCENT));
      st0 = mul(st0, fromInt32(BUSINESS_TYPES[this.businessType].income));
      let acc = st0;
      const conditionFactor = localRef(0);                         // float out-param
      let p = this.getConditionIncomeFactor(conditionFactor);
      st0 = mul(fromDouble(p.get()), acc);
      let income = crtFtol(st0);
      if (BUSINESS_TYPES[this.businessType].illegalKind === 0) {
        acc = fromInt32(income);
        const districtFactor = localRef(0);                         // float out-param
        p = this.getDistrictIncomeFactor(districtFactor);
        st0 = mul(fromDouble(p.get()), acc);
        income = crtFtol(st0);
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
    setSelected(selected: any) {
      this.selected = selected | 0;
      if (this.localRelation !== 5 && selected === 1) {
        if (BUSINESS_TYPES[this.displayedBusinessType].illegalKind === 0) {
          playGameSound(4, 0);
        } else {
          const t = BUSINESS_TYPES[this.displayedBusinessType].category;
          if (t === 4) {
            playGameSound(0x44, 0);
          } else if (t === 3) {
            playGameSound(0x3a, 0);
          } else {
            const idx = (BUSINESS_TYPES[this.displayedBusinessType].illegalKind - 1) | 0;
            if (ugt(idx, 3)) {
              playGameSound(4, 0);
            } else {
              switch (idx) {
                case 0: playGameSound(0x39, 0); break;
                case 1: playGameSound(0x3b, 0); break;
                case 2: playGameSound(0x3c, 0); break;
                default: playGameSound(0x3d, 0); break;
              }
            }
          }
        }
      } else if (selected === 1) {
        playGameSound(9, 0);
      }
      this.selectionMarkerFrame = 0;
      if (selected === 0 && this === G.data_48029c) {
        G.data_48029c = 0;
      }
      return; // the original returns a stale value here
    }

    // Original: sub_422d82 at 0x422d82
    /** Picks a new random business type from the block, resets income and owner. */
    rerollBusinessType() {
      if (this.world.getLocalPlayer() !== this.owner) {
        this.localRelation = 5;
      }
      const t = BUSINESS_TYPES[this.businessType].tier;
      const blk = this.parentBlock;
      const r = blk.getDistrictClass();
      const newType = this.parentBlock.pickRandomBusinessType(r, t);
      this.setBusinessType(newType);
      this.collectIncome();
      return this.setOwner(0);
    }

    // Original: sub_422de0 at 0x422de0
    onDestroyed(killer: any) {
      playGameSound(1, 0);
      this.notifyChange(0x40);
      return this.world.replaceBuildingWithEmptyLots(this);
    }

    // Original: sub_422e10 at 0x422e10
    /** Base risk of the business type times getRiskFactor, as uint16. */
    getRiskLevel() {
      const baseRisk = fromInt32(BUSINESS_TYPES[this.businessType].baseRisk);
      const riskFactor = localRef(0);                         // float out-param
      const p = this.getRiskFactor(riskFactor);
      const st0 = mul(fromDouble(p.get()), baseRisk);
      return crtFtoUint16(st0);
    }

    // Original: sub_422e50 at 0x422e50
    /** Stub returning 0; no known callers. */
    unusedQuery1b8() {
      return 0;
    }

    // Original: sub_422e57 at 0x422e57
    canBeEnteredBy(mobile: CCharacter) {
      return 0;
    }

    // Original: sub_422e60 at 0x422e60
    // 1.0 at full HP, 0.0 at or below 75% of max HP, else (hp - 0.75 * maxHp) / (0.25 * maxHp).
    /** Writes the HP-ratio income multiplier into outFactor and returns it. */
    getConditionIncomeFactor(outFactor: Ref) {
      let maxHp = this.getMaxHitPoints();
      let hp = uint16(this.hitPoints);
      if (maxHp === hp) {
        outFactor.set(toFloat32(fromInt32(1)));
        return outFactor;
      }
      maxHp = this.getMaxHitPoints();
      let intSlot = maxHp | 0;
      let st0 = mul(fromInt32(intSlot), fromDouble(CONDITION_ZERO_FRACTION));
      hp = uint16(this.hitPoints);
      intSlot = hp;
      const sw = fcomSW(st0, fromInt32(intSlot));
      // 0.75 * maxHp >= hp, or unordered
      if ((sw & 0x100) === 0 || (sw & 0x400) !== 0) {
        outFactor.set(toFloat32(fromInt32(0)));
        return outFactor;
      }
      intSlot = hp;
      let acc = fromInt32(intSlot);
      maxHp = this.getMaxHitPoints();
      intSlot = maxHp | 0;
      st0 = mul(fromInt32(intSlot), fromDouble(CONDITION_ZERO_FRACTION));
      st0 = sub(acc, st0);
      acc = st0;
      maxHp = this.getMaxHitPoints();
      intSlot = maxHp | 0;
      st0 = mul(fromInt32(intSlot), fromDouble(CONDITION_RAMP_FRACTION));
      st0 = div(acc, st0);
      outFactor.set(toFloat32(st0));
      return outFactor;
    }

    // Original: sub_422f13 at 0x422f13
    // Repair cost per HP: trunc((property value / max HP, unsigned) * 0.5).
    getRepairCost() {
      const propertyValue = this.getPropertyValue();
      const maxHp = this.getMaxHitPoints();
      // unsigned 32-bit quotient; max HP is nonzero for every valid business type
      const q = udiv32(propertyValue, maxHp, 0x422f33);
      const d = crtUint32ToDouble(q);
      let st0 = crtLoadDouble(d);
      st0 = mul(st0, fromDouble(REPAIR_COST_FACTOR));
      return crtFtol(st0);
    }

    // Original: sub_422f50 at 0x422f50
    // Base by district class (0 → 10, 1 → 5, else 0) plus a bonus by unit type; negative (as int16) → 0.
    /** Attempt count (by district and unit type) at which a capture raises an alarm. */
    getAttemptsBeforeAlarm(unitType: number) {
      const blk = this.parentBlock;
      const ebx0 = blk.getDistrictClass();
      let attempts;
      if (ebx0 === 0) {
        attempts = 0xa;
      } else if (ebx0 === 1) {
        attempts = 5;
      } else {
        attempts = 0;
      }
      if (!ugt(unitType, 9)) {
        switch (unitType) {
          case 1: case 8: attempts = setLo16(attempts, attempts + 1); break;
          case 2: attempts = setLo16(attempts, attempts + 3); break;
          case 3: case 9: attempts = setLo16(attempts, attempts + 5); break;
          case 4: attempts = setLo16(attempts, attempts + -2); break;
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
      if (attacker.getKind() !== 5) {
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
      let hpValue = this.getHitPoints();
      const hpFloat = fromInt32(hpValue);
      hpValue = this.getMaxHitPoints();
      const st0 = div(hpFloat, fromInt32(hpValue));
      const hpRatio = toFloat32(st0);

      if (this.owner === 0) {
        value = this.getAttemptsBeforeAlarm(attacker.getUnitType());
        if (int16(value) === attempts) {
          let alarmCmd = new CPoliceArrestCommand().initPoliceArrestCommand(this.world, attacker, 0);
          const timeBuf = new CPtr();
          const tick = this.world.copyGameTimeTo(timeBuf).field_0x0;
          this.world.scheduleEvent(alarmCmd, 1, tick);
          chance = int16(chance + -0x64);
          const a = attacker.getOwner();
          if (a === this.world.getLocalPlayer()) {
            const name = this.getTypeName();
            const fmt = G.data_4a0cc0.getString(0x1e, 0x17);
            // UNVERIFIED: the original can overflow the 0x100-byte buffer here (unbounded sprintf).
            const msgBuffer = new Int8Array(0x100);
            sprintf(msgBuffer, fmt, name);
            const pos = this.getPosition();
            // The original passes sprintf's leftover arguments along as extra arguments.
            postGameMessage(1, pos, msgBuffer, msgBuffer, fmt, name);
          }
        } else {
          value = this.getAttemptsBeforeAlarm(attacker.getUnitType());
          if (int16(value) < attempts) {
            chance = int16(chance + -0x64);
          }
        }
      }

      let goSuccess;
      if (this.getIllegalKind() === 0 &&
          int16(randomBelow(0x64)) <= chance) {
        goSuccess = true;
      } else {
        // captured when hpRatio < 0.15 (and not unordered)
        const sw = fcomSW(fromDouble(hpRatio), fromDouble(CAPTURE_HP_RATIO));
        goSuccess = !((sw & 0x100) === 0 || (sw & 0x400) !== 0);
      }

      if (goSuccess) {
        const a = attacker.getOwner();
        if (a === this.world.getLocalPlayer()) {
          const r = (readTickCount() % 6) | 0;
          if (ugt(r, 4)) {
            playGameSound(0x4a, 0);
          } else {
            switch (r) {
              case 0: playGameSound(0x45, 0); break;
              case 1: playGameSound(0x46, 0); break;
              case 2: playGameSound(0x47, 0); break;
              case 3: playGameSound(0x48, 0); break;
              default: playGameSound(0x49, 0); break;
            }
          }
        }
        this.setOwner(attacker.getOwner());
        return 1;
      }

      if (attempts === 0) {
        const a = attacker.getOwner();
        if (a === this.world.getLocalPlayer()) {
          const r = (readTickCount() % 5) | 0;
          if (ugt(r, 3)) {
            playGameSound(0x34, 0);
          } else {
            switch (r) {
              case 0: playGameSound(0x30, 0); break;
              case 1: playGameSound(0x31, 0); break;
              case 2: playGameSound(0x32, 0); break;
              default: playGameSound(0x33, 0); break;
            }
          }
        }
      }
      return 0;
    }

    // Original: sub_4232c1 at 0x4232c1
    /** Capture-chance weight of a character by its unit type (0 if not a character). */
    getUnitCaptureInfluence(unit: CCharacter) {
      if (unit.getKind() !== 5) {
        return 0;
      }
      const unitType = unit.getUnitType();
      if (unitType === 0) {
        return 5;
      }
      if (unitType === 1 || unitType === 8) {
        return 6;
      }
      if (unitType === 2) {
        return 0xa;
      }
      if (unitType === 3 || unitType === 9) {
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
        let value;
        do {
          tier = int16(tier + 1);
          value = CAPTURE_CHANCE_CURVE[tier + 1].income;
        } while (value < income);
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
                const idx = this.world.getCellObjectId(pack16(cellX, cellY));
                const w = this.world;
                const cell = w.getObjectById(idx);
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
      if (this.localRelation === 5) {
        return 0;
      }
      let height = 0x1c;
      if (this.localRelation !== 3) {
        height = (height & 0xffffff00) | 0x2c;
      }
      return height;
    }

    // Original: sub_423500 at 0x423500
    // Category 7 buildings (which can shoot) scan the visibility grid G.data_4a0fa4 for a visible hostile or
    // unowned character and attack the last one found; they also reveal the area for their local owner. Other
    // buildings of the local player use the base scan.
    scanSurroundings() {
      let result: any = this.world.getLocalPlayer();
      if (result === this.owner) {
        result = this.getBusinessCategory();
        if (result !== 7) {
          return super.scanSurroundings();
        }
      }
      result = this.getBusinessCategory();
      if (result !== 7) {
        return result;
      }
      let target: any = 0;
      const visionRadius = this.getVisionRadius();
      const radius = int16(visionRadius);
      this.world.computeVisibilityArea(G.data_4a0fa4, this.cellPos, visionRadius);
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
                if (cbyte(G.data_4a0fa4, idx) !== 0) {
                  const w = this.world;
                  const objectId = w.getCellObjectId(pack16(x, y));
                  const w2 = this.world;
                  const obj = w2.getObjectById(objectId);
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
                    if (occupant.getKind() === 5) {
                      if (occupant.isAlive() !== 0) {
                        if (occupant.isVisibleTo(0) !== 0) {
                          let take = false;
                          if (this.owner !== 0) {
                            const occupantOwner = occupant.getOwner();
                            const owner = this.owner;
                            if (owner.getRelation(occupantOwner) === 1) {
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
          if (result !== 5) {
            return result;
          }
          const host = target.getHostObject();
          result = host.isVisible();
          if (result === 0) {
            return result;
          }
        }
      }
      playGameSound(5, 0);
      // UNVERIFIED: the original returns whatever playGameSound leaves behind; no caller uses the result for a
      // business building.
      return; // the original returns a stale value here
    }

    // Original: sub_4237b0 at 0x4237b0
    // Returns 1 iff lastDamageTime + the base time interval >= now (unsigned).
    isUnderAttack() {
      const intervalTmp = new CPtr();
      const nowTmp = new CPtr();
      const interval = getBaseTimeInterval();
      const intervalRef = intervalTmp.setValue(interval);
      const expiry = addGameTime(this.lastDamageTime.value, intervalRef.value);
      const nowRef = this.world.copyGameTimeTo(nowTmp);
      const now = nowRef.getValue();
      return uge(expiry, now) ? 1 : 0;
    }

    // Original: sub_423800 at 0x423800
    // Also records the time of the damage.
    adjustHitPoints(delta: number, source: CCharacter | 0) {
      const nowBuf = new CPtr();
      const resultBuf = new CPtr();
      super.adjustHitPoints(delta, source);
      const now = this.world.copyGameTimeTo(nowBuf);
      return this.lastDamageTime.setValueAndCopyTo(resultBuf, now.value);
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
      if (this.getBusinessCategory() !== 7) {
        return 0;
      }
      // truncated to uint16
      return crtFtoUint16(fromDouble(UNIT_TYPES[1].fireRate));
    }

    // Original: sub_4238b0 at 0x4238b0
    getMinDamage(target: any) {
      const category = this.getBusinessCategory();
      let result = 0;
      if (category === 7) {
        result = UNIT_TYPES[1].minDamageVsPerson;
      }
      return result;
    }

    // Original: sub_4238d8 at 0x4238d8
    getMaxDamage(target: any) {
      const category = this.getBusinessCategory();
      let result = 0;
      if (category === 7) {
        result = UNIT_TYPES[1].maxDamageVsPerson;
      }
      return result;
    }

    // Original: sub_423900 at 0x423900
    getHitChance(distance: any) {
      const category = this.getBusinessCategory();
      let result = -1;
      if (category === 7) {
        // only the low 16 bits are replaced; the upper half stays 0xffff
        result = 0xffff0000 | UNIT_TYPES[1].hitChance;
      }
      return result;
    }

    // Original: sub_423930 at 0x423930
    // Also called directly by the constructor.
    /** Sets the business name (up to 100 chars). */
    setBusinessName(name: string) {
      this.businessName = cString(name).slice(0, 0x64);     // strncpy into char[0x64]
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
    isInRangeOfCell(cellPos: any) {
      return 1;
    }

    // Original: sub_4239a0 at 0x4239a0
    setCurrentCommand(command: any) {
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
      return 4;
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
    initBusinessBuilding(world: CWorld, packedPos: number, owner: number, businessIdx: number): any {
      const zeroTmp = new CPtr();
      const unusedCopy = new CPtr();
      const damageTmp = new CPtr();
      const damageCopy = new CPtr();
      this.initStaticObject(world, packedPos);
      this.unusedTimeB8.clearValue();
      this.lastDamageTime.clearValue();
      setClass(this, CBusinessBuilding);
      this.owner = owner;
      this.businessType = businessIdx | 0;
      const randomName = this.world.pickUniqueRandomName(2, owner);
      CBusinessBuilding.prototype.setBusinessName.call(this, randomName);
      this.accumulatedIncome = 0;
      this.unknownAc = 0;
      this.unknownB0 = 0;
      this.incomePercent = 0x64;
      // float32 100.0
      this.incomePercentF = toFloat32(fromDouble(FULL_INCOME_PERCENT));
      this.hitPoints = CBusinessBuilding.prototype.getMaxHitPoints.call(this) & 0xffff;
      this.currentCommand = 0;
      const zeroTime = zeroTmp.setValue(0).value;
      this.unusedTimeB8.setValueAndCopyTo(unusedCopy, zeroTime);
      this.buildingAnimFrame = 0;
      this.collectorActive = 1;
      const damageTime = damageTmp.setValue(-0xa).value;
      this.lastDamageTime.setValueAndCopyTo(damageCopy, damageTime);
      this.displayedBusinessType = businessIdx | 0;
      return this;
    }

    vt1a0(...args: any[]): any { return (this as any).getDistrictIncomeFactor(...args); }   // call sites not yet resolved

}

// Event 1 of onTimerEvent (business types with a nonzero income), split out only for readability.
// The week is split into 0x1b9 slots: positive income accrues 1/0x1b9 per slot (while the block timer has expired,
// no command runs and a collector is active); negative income is paid by the owner. Reschedules for the next slot
// with a random jitter. Returns 1.
function bizTimerEvent1_42101f(building: CBusinessBuilding) {
  const nowPtr = new CPtr();
  const wakePtr = new CPtr();
  const timeBuf = new CPtr();
  const nowCopy = new CPtr();
  const wakeBuf = new CPtr();
  const wakeCopy = new CPtr();
  const wakeBufN = new CPtr();
  const wakeCopyN = new CPtr();
  nowPtr.clearValue();
  wakePtr.clearValue();
  const gameTime = building.field_0x8.copyGameTimeTo(timeBuf).field_0x0;
  nowPtr.setValueAndCopyTo(nowCopy, gameTime);
  const nowValue = nowPtr.getValue();
  const minutesPerWeek = getMinutesPerWeek();
  const minuteOfWeek = urem32(nowValue, minutesPerWeek, 0x42105c);
  const slotLen = ((getMinutesPerWeek() >>> 0) / 0x1b9) >>> 0;
  const slot = udiv32(minuteOfWeek, slotLen, 0x421074);
  if (BUSINESS_TYPES[building.field_0xb4].income > 0) {
    const blk = building.field_0x40;
    if (blk.isBlockTimerExpired() !== 0) {
      if (building.getCurrentCommand() === 0) {
        if (building.field_0xcc !== 0) {
          const income = building.computeIncome();
          building.field_0xa8 = (building.field_0xa8 + (((income >>> 0) / 0x1b9) >>> 0)) | 0;
        }
      }
    }

    const weekLen = getMinutesPerWeek();
    const curTime = nowPtr.getValue();
    const weekLen2 = getMinutesPerWeek();
    const weeks = udiv32(curTime, weekLen2, 0x4210e6);
    // low 32 bits kept
    const weekStart = Math.imul(weekLen, weeks) >>> 0;
    const slotLen2 = ((getMinutesPerWeek() >>> 0) / 0x1b9) >>> 0;
    const nextSlot = (slot + 1) | 0;
    const slotOffset = Math.imul(slotLen2, nextSlot) >>> 0;
    const nextSlotTime = (weekStart + slotOffset) | 0;
    const jitterRange = ((getMinutesPerWeek() >>> 0) / 0x1b9) >>> 0;
    const jitter = randomBelow(jitterRange);
    const wakeTime = (nextSlotTime + int16(jitter)) | 0;
    const wakeValue = wakeBuf.setValue(wakeTime).value;
    wakePtr.setValueAndCopyTo(wakeCopy, wakeValue);
    building.field_0x8.scheduleEvent(building, 1, wakePtr.value);
    return 1;
  }
  const netIncome = building.computeIncome();
  // signed, truncates toward 0
  const upkeep = (((-netIncome) | 0) / 0x1b9) | 0;
  const owner = building.field_0x14;
  if (owner) {
    owner.spendMoney(upkeep);
  }
  // same rescheduling as above
  const weekLenN = getMinutesPerWeek();
  const curTimeN = nowPtr.getValue();
  const weekLen2N = getMinutesPerWeek();
  const weeksN = udiv32(curTimeN, weekLen2N, 0x421187);
  // low 32 bits kept
  const weekStartN = Math.imul(weekLenN, weeksN) >>> 0;
  const slotLenN = ((getMinutesPerWeek() >>> 0) / 0x1b9) >>> 0;
  const nextSlotN = (slot + 1) | 0;
  const slotOffsetN = Math.imul(slotLenN, nextSlotN) >>> 0;
  const nextSlotTimeN = (weekStartN + slotOffsetN) | 0;
  const jitterRangeN = ((getMinutesPerWeek() >>> 0) / 0x1b9) >>> 0;
  const jitterN = randomBelow(jitterRangeN);
  const wakeTimeN = (nextSlotTimeN + int16(jitterN)) | 0;
  const wakeValueN = wakeBufN.setValue(wakeTimeN).field_0x0;
  wakePtr.setValueAndCopyTo(wakeCopyN, wakeValueN);
  building.field_0x8.scheduleEvent(building, 1, wakePtr.field_0x0);
  return 1;
}

// Helper (not an original function): the shared tail of draw() used when the block's isBlockTimerExpired returns
// 0. Draws with frame -1 and returns the drawSprite result.
function drawDamaged_422aac(building: any, surface: any, x: any, y: any) {
  const t = BUSINESS_TYPES[building.field_0xd4].category;
  if (t === 4) {
    return surface.drawSprite(0xd98, x, (y + -0x1e) | 0, -1);
  }
  if (t === 3) {
    return surface.drawSprite(0xd9c, x, (y + -0x1e) | 0, -1);
  }
  if (t === 7) {
    return surface.drawSprite(0xdac, x, (y + -0x1e) | 0, -1);
  }
  const idx = (BUSINESS_TYPES[building.field_0xd4].illegalKind - 1) | 0;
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
