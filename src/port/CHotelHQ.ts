// A player's hotel headquarters (base CStaticObject). Its info panel offers the favour-paid actions against
// rivals (FBI raid, investigation, rumour, ...) and category upgrades; losing it eliminates the owner.
// Original: vtable 0x477644, size 0x50; no class derives from it.
// <imports>
import { G } from "../runtime/globals.js";
import { localRef, uint16, ult } from "../runtime/mem.js";
import { fcomSW, fromDouble } from "../runtime/x87.js";
import { clearGameHudButton, playGameSound, postGameMessage, setGameHudButton } from "./app.js";
import { CObjectActionCommand, CPtr, CRepairCommand, CStaticObject, randomBelow, setClass } from "./classes.ts";
import { crtFtol, sprintf } from "./crt.js";
import { FAVOUR_ACTIONS } from "./gameData.js";
import { addGameTime, getBaseTimeInterval } from "./gameTime.js";
// </imports>
import type { CTileSet, CRecruitCommand, CPlayer, CWorld } from "./classes.ts";

// The 16 hotel names (char* table at 0x4775d0), indexed by hotelNameIndex 0..15.
const HOTEL_NAMES = [
    "Лексингтон Инн", "Хоуторн Инн", "Никита Клаб", "Метрополь", "Карнеги Холл", "Лайон Инн", "Отель Моррис", "Каунти Инн", "Три Туза", "Клуб Двадцати", "Сабмарин Клаб", "Кафе Монмари",
    "Кафе Корлеоне", "Бар Колосимо", "Адонис Бар", "Коттон Бар",
];
// Maximum distance for an action at a cell (double 2.1).
const ACTION_RANGE = 2.1;
// Message position "none".
const NO_MESSAGE_POS = -1;

// vtable 0x477644
export class CHotelHQ extends CStaticObject {
    // Original: sub_4150d2 at 0x4150d2
    onAddedToWorld() {
      const timeBuf = new CPtr();   // stack CPtr temporary
      super.onAddedToWorld();
      // HP, stored as u16
      this.hitPoints = this.getMaxHitPoints() & 0xffff;
      const now = this.world.copyGameTimeTo(timeBuf).value;
      this.world.scheduleEvent(this, 1, now);
      this.currentCommand = 0;
      this.world.addToCategoryList(this, 0);
      const localPlayer = this.world.getLocalPlayer();
      if (localPlayer !== this.owner) {
        return localPlayer;
      }
      this.world.addToCategoryList(this, 4);
      return this.updateRelation();
    }

    // Original: sub_415150 at 0x415150
    getVisionRadius() {
      return 4;
    }

    // Original: sub_415160 at 0x415160
    // Execute. The event code is not read.
    onTimerEvent(eventCode: number) {
      const nextPtr = new CPtr();   // stack CPtr temporary
      const intervalPtr = new CPtr();   // stack CPtr temporary
      const nowPtr = new CPtr();   // stack CPtr temporary
      if (this.world.getLocalPlayer() === this.owner) {
        this.scanSurroundings();
      }
      const interval = getBaseTimeInterval();
      const intervalVal = intervalPtr.setValue(interval).value;
      const nowVal = this.world.copyGameTimeTo(nowPtr).value;
      const sum = addGameTime(nowVal, intervalVal);
      const nextTime = nextPtr.setValue(sum).value;
      this.world.scheduleEvent(this, 1, nextTime);
      return 1;
    }

    // Original: sub_4151c5 at 0x4151c5
    setOwner(owner: any) {
      const oldOwner = this.owner;
      if (oldOwner === owner) {
        return oldOwner;
      }
      if (this.world.getLocalPlayer() === this.owner) {
        const msg = G.data_4a0cc0.getString(0x11, 0);
        postGameMessage(1, this.cellPos, msg);
      } else {
        const ownerName = this.owner.getName();
        const fmt = G.data_4a0cc0.getString(0x11, 1);
        // UNVERIFIED: the original can overflow its 0x100-byte stack buffer here (unbounded sprintf).
        const msgBuffer = new Int8Array(0x100);   // stack char[0x100]
        sprintf(msgBuffer, fmt, ownerName);
        postGameMessage(0, this.cellPos, msgBuffer);
        this.updateRelation();
      }
      return this.world.eliminatePlayerWithMessage(this.owner);
    }

    // Original: sub_415258 at 0x415258
    getSpriteId() {
      const relation = this.localRelation;
      if (relation === 0 || relation === 1 || relation === 2) {
        return 0xd8d;
      }
      if (this.parentBlock !== 0) {
        const districtClass = this.parentBlock.getDistrictClass();
        if (districtClass === 0) {
          return 0xc1e;
        }
        if (districtClass === 1) {
          return 0xc1d;
        }
        if (districtClass === 2) {
          return 0xc1b;
        }
      }
      return 0xc19;
    }

    // Original: sub_4152b8 at 0x4152b8
    // Returns a char* (image address).
    getTypeName() {
      if (this.isNameRevealed !== 0) {
        return HOTEL_NAMES[(this.hotelNameIndex << 16) >> 16];
      }
      return G.data_4a0cc0.getString(0x11, 2);
    }

    // Original: sub_4152f0 at 0x4152f0
    // shiftHeld is not read.
    drawInfoPanel(surface: CTileSet, shiftHeld: number) {
      // UNVERIFIED: the original can overflow these 0x100-byte stack buffers in the sprintf calls below
      // (unbounded sprintf); an overflow of lineBuf would run into repairBuf.
      const lineBuf = new Int8Array(0x100); // stack char[0x100]
      const repairBuf = new Int8Array(0x100); // stack char[0x100], directly after lineBuf
      for (let i = 0; ult(i, 6); i = (i + 1) | 0) {
        clearGameHudButton(i);
      }
      if (this.currentCommand === 0 && this.world.getLocalPlayer() === this.owner) {
        // ---- the local player owns this HQ and no command is pending ----
        const plrFav17 = this.world.getLocalPlayer();
        if (plrFav17.hasFavoursFor(0x17)) {
          // favour cost, truncated to int32
          const n_4156ad = crtFtol(fromDouble(FAVOUR_ACTIONS[0x17].points));
          if (n_4156ad > 1) {
            sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 3), n_4156ad);
          } else {
            sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 4));
          }
          setGameHudButton(0x19, 0, 0xdb7, lineBuf, 0x72);
        }
        const plrCat1Lv0 = this.world.getLocalPlayer();
        if (plrCat1Lv0.hasFavoursFor(0x1b)) {
          if (uint16(this.world.getCategoryLevel(1)) === 0) {
            // favour cost, truncated to int32
            const n_415731 = crtFtol(fromDouble(FAVOUR_ACTIONS[0x1b].points));
            if (n_415731 > 1) {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 5), n_415731);
            } else {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 6));
            }
            setGameHudButton(0x1a, 1, 0xadc, lineBuf, 0x72);
          }
        }
        const plrCat1Lv1 = this.world.getLocalPlayer();
        if (plrCat1Lv1.hasFavoursFor(0x1e)) {
          if (uint16(this.world.getCategoryLevel(1)) === 1) {
            // favour cost, truncated to int32
            const n_4157c4 = crtFtol(fromDouble(FAVOUR_ACTIONS[0x1e].points));
            if (n_4157c4 > 1) {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 7), n_4157c4);
            } else {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 8));
            }
            setGameHudButton(0x1a, 1, 0xadc, lineBuf, 0x72);
          }
        }
        const plrCat1Lv2 = this.world.getLocalPlayer();
        if (plrCat1Lv2.hasFavoursFor(0x21)) {
          if (uint16(this.world.getCategoryLevel(1)) === 2) {
            // favour cost, truncated to int32
            const n_415858 = crtFtol(fromDouble(FAVOUR_ACTIONS[0x21].points));
            if (n_415858 > 1) {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 9), n_415858);
            } else {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0xa));
            }
            setGameHudButton(0x1a, 1, 0xadc, lineBuf, 0x72);
          }
        }
        const plrCat2Lv0 = this.world.getLocalPlayer();
        if (plrCat2Lv0.hasFavoursFor(0x1b)) {
          if (uint16(this.world.getCategoryLevel(2)) === 0) {
            // favour cost, truncated to int32
            const n_4158ec = crtFtol(fromDouble(FAVOUR_ACTIONS[0x1b].points));
            if (n_4158ec > 1) {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0xb), n_4158ec);
            } else {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0xc));
            }
            setGameHudButton(0x1b, 2, 0xae2, lineBuf, 0x72);
          }
        }
        const plrCat2Lv1 = this.world.getLocalPlayer();
        if (plrCat2Lv1.hasFavoursFor(0x1e)) {
          if (uint16(this.world.getCategoryLevel(2)) === 1) {
            // favour cost, truncated to int32
            const n_41597f = crtFtol(fromDouble(FAVOUR_ACTIONS[0x1e].points));
            if (n_41597f > 1) {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0xd), n_41597f);
            } else {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0xe));
            }
            setGameHudButton(0x1b, 2, 0xae2, lineBuf, 0x72);
          }
        }
        const plrCat2Lv2 = this.world.getLocalPlayer();
        if (plrCat2Lv2.hasFavoursFor(0x21)) {
          if (uint16(this.world.getCategoryLevel(2)) === 2) {
            // favour cost, truncated to int32
            const n_415a13 = crtFtol(fromDouble(FAVOUR_ACTIONS[0x21].points));
            if (n_415a13 > 1) {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0xf), n_415a13);
            } else {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x10));
            }
            setGameHudButton(0x1b, 2, 0xae2, lineBuf, 0x72);
          }
        }
        const plrCat3Lv0 = this.world.getLocalPlayer();
        if (plrCat3Lv0.hasFavoursFor(0x1b)) {
          if (uint16(this.world.getCategoryLevel(3)) === 0) {
            // favour cost, truncated to int32
            const n_415aa7 = crtFtol(fromDouble(FAVOUR_ACTIONS[0x1b].points));
            if (n_415aa7 > 1) {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x11), n_415aa7);
            } else {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x12));
            }
            setGameHudButton(0x1c, 3, 0xae0, lineBuf, 0x72);
          }
        }
        const plrCat3Lv1 = this.world.getLocalPlayer();
        if (plrCat3Lv1.hasFavoursFor(0x1e)) {
          if (uint16(this.world.getCategoryLevel(3)) === 1) {
            // favour cost, truncated to int32
            const n_415b3a = crtFtol(fromDouble(FAVOUR_ACTIONS[0x1e].points));
            if (n_415b3a > 1) {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x13), n_415b3a);
            } else {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x14));
            }
            setGameHudButton(0x1c, 3, 0xae0, lineBuf, 0x72);
          }
        }
        const plrCat3Lv2 = this.world.getLocalPlayer();
        if (plrCat3Lv2.hasFavoursFor(0x21)) {
          if (uint16(this.world.getCategoryLevel(3)) === 2) {
            // favour cost, truncated to int32
            const n_415bce = crtFtol(fromDouble(FAVOUR_ACTIONS[0x21].points));
            if (n_415bce > 1) {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x15), n_415bce);
            } else {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x16));
            }
            setGameHudButton(0x1c, 3, 0xae0, lineBuf, 0x72);
          }
        }
        if (this.world.getLocalPlayer() === this.owner) {
          const hp = this.getHitPoints();
          const maxHp = this.getMaxHitPoints();
          if (ult(hp, maxHp)) {
            sprintf(repairBuf, G.data_4a0cc0.getString(0x11, 0x17));
            setGameHudButton(1, 5, 0xad6, repairBuf, 0x72);
          }
        }
        if (this.owner.findHeadquarters() !== this) {
          let showMsg = false;
          if (!this.getCurrentCommand()) {
            showMsg = true;
          } else {
            const cmd = this.getCurrentCommand();
            if ((cmd.getFactoryId() & 0xff) === 0x16) {
              showMsg = true;
            }
          }
          if (showMsg) {
            const label = G.data_4a0cc0.getString(0x11, 0x18);
            setGameHudButton(0xc, 4, 0xd45, label, 0x70);
          }
        }
      } else {
        if (this.world.getLocalPlayer() !== this.owner && this.localRelation !== 5) {
          const plrFbiRaid = this.world.getLocalPlayer();
          if (plrFbiRaid.hasFavoursFor(0x11)) {
            if (!this.owner.isFbiRaidActive()) {
              // favour cost, truncated to int32
              const n_415343 = crtFtol(fromDouble(FAVOUR_ACTIONS[0x11].points));
              if (n_415343 > 1) {
                sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x19), n_415343);
              } else {
                sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x1a));
              }
              setGameHudButton(0x14, 0, 0xdb5, lineBuf, 0x72);
            }
          }
          const plrInvestig = this.world.getLocalPlayer();
          if (plrInvestig.hasFavoursFor(0x16)) {
            if (!this.owner.isInvestigationActive()) {
              // favour cost, truncated to int32
              const n_4153d6 = crtFtol(fromDouble(FAVOUR_ACTIONS[0x16].points));
              if (n_4153d6 > 1) {
                sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x1b), n_4153d6);
              } else {
                sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x1c));
              }
              setGameHudButton(0x15, 1, 0xdb7, lineBuf, 0x72);
            }
          }
          const plrRumour = this.world.getLocalPlayer();
          if (plrRumour.hasFavoursFor(0x1a)) {
            if (!this.owner.isRumourActive()) {
              // favour cost, truncated to int32
              const n_415469 = crtFtol(fromDouble(FAVOUR_ACTIONS[0x1a].points));
              if (n_415469 > 1) {
                sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x1d), n_415469);
              } else {
                sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x1e));
              }
              setGameHudButton(0x16, 2, 0xdb7, lineBuf, 0x72);
            }
          }
          const plrFav20 = this.world.getLocalPlayer();
          if (plrFav20.hasFavoursFor(0x20)) {
            // favour cost, truncated to int32
            const n_4154fc = crtFtol(fromDouble(FAVOUR_ACTIONS[0x20].points));
            if (n_4154fc > 1) {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x1f), n_4154fc);
            } else {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x20));
            }
            setGameHudButton(0x17, 3, 0xdb7, lineBuf, 0x72);
          }
          const plrFav22 = this.world.getLocalPlayer();
          if (plrFav22.hasFavoursFor(0x22)) {
            // favour cost, truncated to int32
            const n_415580 = crtFtol(fromDouble(FAVOUR_ACTIONS[0x22].points));
            if (n_415580 > 1) {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x21), n_415580);
            } else {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x22));
            }
            setGameHudButton(0x18, 4, 0xdb7, lineBuf, 0x72);
          }
          const plrFavE = this.world.getLocalPlayer();
          if (plrFavE.hasFavoursFor(0xe)) {
            // favour cost, truncated to int32
            const n_415604 = crtFtol(fromDouble(FAVOUR_ACTIONS[0xe].points));
            if (n_415604 > 1) {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x23), n_415604);
            } else {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x24));
            }
            setGameHudButton(0x1d, 5, 0xdb5, lineBuf, 0x72);
          }
        }
      }
      const spriteId = this.getSpriteId();
      return surface.drawSprite((spriteId << 16) >> 16, 0x113, 0x1e8, -1);
    }

    // Original: sub_415d24 at 0x415d24
    // Command request; commandId is read as int16.
    issueCommand(commandId: any) {
      let value = this.owner;
      if (!value) {
        return value;
      }
      value = value.isAlive();
      if (!value) {
        return value;
      }
      value = (commandId << 16) >> 16;
      if (value === 1) {
        let command = new CRepairCommand().initRepairCommand(this.world, this);
        return this.world.issueCommand(command);
      }
      if (value === 0xc || value === 0x14 || value === 0x15 || value === 0x16 || value === 0x17 || value === 0x18 ||
          value === 0x1a || value === 0x1b || value === 0x1c || value === 0x19 || value === 0x1d) {
        let command = new CObjectActionCommand().initObjectActionCommand(this.world, this, commandId);
        return this.world.issueCommand(command);
      }
      return value;
    }

    // Original: sub_415de0 at 0x415de0
    drawSprite(tileDrawer: any, x: any, y: any) {
      const spriteId = this.getSpriteId();
      return tileDrawer.drawSprite((spriteId << 16) >> 16, x, y, -1);
    }

    // Original: sub_415e07 at 0x415e07
    // animate is not read.
    draw(tileDrawer: CTileSet, x: number, y: number, blockSpriteArg: number, animate: number) {
      const p = this.parentBlock;
      const cellSprite = p.getCellSpriteIndex(blockSpriteArg);
      const result = tileDrawer.drawSprite((cellSprite << 16) >> 16, x, y, -1);
      if (this.localRelation === 0) {
        if (this.parentBlock.isBlockTimerExpired()) {
          return tileDrawer.drawSprite(0xdc9, x, (y + -0x1e) | 0, -1);
        }
      } else {
        const relation = this.localRelation;
        if (relation === 1) {
          if (this.parentBlock.isBlockTimerExpired()) {
            return tileDrawer.drawSprite(0xdca, x, (y + -0x1e) | 0, -1);
          }
        } else {
          if (relation !== 2) {
            return result;
          }
          if (this.parentBlock.isBlockTimerExpired()) {
            return tileDrawer.drawSprite(0xdcb, x, (y + -0x1e) | 0, -1);
          }
        }
      }
      return tileDrawer.drawSprite(0xdcc, x, (y + -0x1e) | 0, -1);
    }

    // Original: sub_415ed7 at 0x415ed7
    // Returns 1 when the object at the cell is closer than 2.1, else 0 (also for NaN).
    isInRangeOfCell(cellPos: any) {
      // float out-parameter; getDistanceTo writes it before it is read
      const distOut = localRef(0);   // UNVERIFIED: holds a stale value in the original; never read before the callee writes it
      // map cell object id
      const objectId = this.world.getCellObjectId(cellPos);
      const target = this.world.getObjectById(objectId);
      const distPtr = this.getDistanceTo(distOut, target);
      const st0 = fromDouble(distPtr.get());  // float32 value, exact
      const sw = fcomSW(st0, fromDouble(ACTION_RANGE));
      let inRange = 1;
      if ((sw & 0x400) !== 0) {             // C2: unordered
        inRange = 0;
      } else if ((sw & 0x100) === 0) {      // C0 clear: value >= 2.1
        inRange = 0;
      }
      return inRange;
    }

    // Original: sub_415f20 at 0x415f20
    // killer is not read.
    onDestroyed(killer: any) {
      playGameSound(1, 0);
      const localPlayer = this.world.getLocalPlayer();
      const hqOwner = this.getOwner();
      if (localPlayer === hqOwner) {
        const msg = G.data_4a0cc0.getString(0x11, 0x25);
        postGameMessage(1, this.cellPos, msg);
      } else {
        const owner = this.getOwner();
        const ownerName = owner.getName();
        const fmt = G.data_4a0cc0.getString(0x11, 0x26);
        // UNVERIFIED: the original can overflow its 0x100-byte stack buffer here (unbounded sprintf).
        const msgBuffer = new Int8Array(0x100);   // stack char[0x100]
        sprintf(msgBuffer, fmt, ownerName);
        postGameMessage(0, this.cellPos, msgBuffer);
      }
      this.world.eliminatePlayerWithMessage(this.getOwner());
      return this.world.replaceBuildingWithEmptyLots(this);
    }

    // Original: sub_415fd0 at 0x415fd0
    getPickHeight() {
      let height = 0;
      if (this.localRelation !== 5) {
        height = 0x37;
      }
      return height;
    }

    // Original: sub_415ff0 at 0x415ff0
    // eventCode is read as a 16-bit value; sender is the acting player. Most paths of the original return
    // whatever the last call returned; retVal mirrors that.
    handleNotification(eventCode: any, sender: any) {
      const code = eventCode & 0xffff;
      let obj = sender;
      // UNVERIFIED: on the default path with no prior call (code is not 0xd or there is no current command) the
      // original returns a stale value; here retVal is still unassigned. No caller that can reach a CHotelHQ
      // reads the result.
      let retVal;
      let objList;
      let str;
      let var_data;
      if (code === 0xd) {
        const command = this.currentCommand;
        if (command !== 0) {
          retVal = command.getFactoryId();
          if ((retVal & 0xff) === 0x16) {
            retVal = this.currentCommand.cancelCommand();
            this.currentCommand = 0;
            return retVal;
          }
        }
      }
      if (code === 0xc) {
        retVal = this.owner;
        if (retVal !== 0) {
          retVal = retVal.setHeadquarters(this);
        }
        return retVal;
      }
      if (code === 0x14) {
        retVal = this.owner.isFbiRaidActive();
        if (retVal !== 0) return retVal;
        retVal = obj.spendFavoursFor(0x11);
        if (retVal === 0) return retVal;
        retVal = this.owner.startFbiRaid();
        return retVal;
      }
      if (code === 0x15) {
        retVal = this.owner.isInvestigationActive();
        if (retVal !== 0) return retVal;
        retVal = obj.spendFavoursFor(0x16);
        if (retVal === 0) return retVal;
        retVal = this.owner.startInvestigation();
        return retVal;
      }
      if (code === 0x16) {
        retVal = this.owner.isRumourActive();
        if (retVal !== 0) return retVal;
        retVal = obj.spendFavoursFor(0x1a);
        if (retVal === 0) return retVal;
        retVal = this.owner.startBlackmailRumour();
        return retVal;
      }
      if (code === 0x17) {
        retVal = obj.spendFavoursFor(0x20);
        if (retVal === 0) return retVal;
        retVal = this.owner.exposeAsSnitch();
        return retVal;
      }
      if (code === 0x18) {
        retVal = obj.spendFavoursFor(0x22);
        if (retVal === 0) return retVal;
        retVal = this.owner.announceDeath();
        return retVal;
      }
      if (code === 0x1a) {
        retVal = this.world.getCategoryLevel(1);
        if ((retVal & 0xffff) === 0) {
          retVal = obj.spendFavoursFor(0x1b);
          if (retVal !== 0) {
            var_data = NO_MESSAGE_POS;
            this.world.setCategoryLevel(1, 1);
            str = G.data_4a0cc0.getString(0x11, 0x27);
            postGameMessage(0, var_data, str);
            return;                                            // the original returns a stale value here
          }
        }
        retVal = this.world.getCategoryLevel(1);
        if ((retVal & 0xffff) === 1) {
          retVal = obj.spendFavoursFor(0x1e);
          if (retVal !== 0) {
            var_data = NO_MESSAGE_POS;
            this.world.setCategoryLevel(1, 2);
            str = G.data_4a0cc0.getString(0x11, 0x28);
            postGameMessage(0, var_data, str);
            return;                                            // the original returns a stale value here
          }
        }
        retVal = this.world.getCategoryLevel(1);
        if ((retVal & 0xffff) !== 2) return retVal;
        retVal = obj.spendFavoursFor(0x21);
        if (retVal === 0) return retVal;
        var_data = NO_MESSAGE_POS;
        this.world.setCategoryLevel(1, 3);
        str = G.data_4a0cc0.getString(0x11, 0x29);
        postGameMessage(0, var_data, str);
        return;                                                // the original returns a stale value here
      }
      if (code === 0x1b) {
        retVal = this.world.getCategoryLevel(2);
        if ((retVal & 0xffff) === 0) {
          retVal = obj.spendFavoursFor(0x1b);
          if (retVal !== 0) {
            var_data = NO_MESSAGE_POS;
            this.world.setCategoryLevel(2, 1);
            str = G.data_4a0cc0.getString(0x11, 0x2a);
            postGameMessage(0, var_data, str);
            return;                                            // the original returns a stale value here
          }
        }
        retVal = this.world.getCategoryLevel(2);
        if ((retVal & 0xffff) === 1) {
          retVal = obj.spendFavoursFor(0x1e);
          if (retVal !== 0) {
            var_data = NO_MESSAGE_POS;
            this.world.setCategoryLevel(2, 2);
            str = G.data_4a0cc0.getString(0x11, 0x2b);
            postGameMessage(0, var_data, str);
            return;                                            // the original returns a stale value here
          }
        }
        retVal = this.world.getCategoryLevel(2);
        if ((retVal & 0xffff) !== 2) return retVal;
        retVal = obj.spendFavoursFor(0x21);
        if (retVal === 0) return retVal;
        var_data = NO_MESSAGE_POS;
        this.world.setCategoryLevel(2, 3);
        str = G.data_4a0cc0.getString(0x11, 0x2c);
        postGameMessage(0, var_data, str);
        return;                                                // the original returns a stale value here
      }
      if (code === 0x1c) {
        retVal = this.world.getCategoryLevel(3);
        if ((retVal & 0xffff) === 0) {
          retVal = obj.spendFavoursFor(0x1b);
          if (retVal !== 0) {
            var_data = NO_MESSAGE_POS;
            this.world.setCategoryLevel(3, 1);
            str = G.data_4a0cc0.getString(0x11, 0x2d);
            postGameMessage(0, var_data, str);
            return;                                            // the original returns a stale value here
          }
        }
        retVal = this.world.getCategoryLevel(3);
        if ((retVal & 0xffff) === 1) {
          retVal = obj.spendFavoursFor(0x1e);
          if (retVal !== 0) {
            var_data = NO_MESSAGE_POS;
            this.world.setCategoryLevel(3, 2);
            str = G.data_4a0cc0.getString(0x11, 0x2e);
            postGameMessage(0, var_data, str);
            return;                                            // the original returns a stale value here
          }
        }
        retVal = this.world.getCategoryLevel(3);
        if ((retVal & 0xffff) !== 2) return retVal;
        retVal = obj.spendFavoursFor(0x21);
        if (retVal === 0) return retVal;
        var_data = NO_MESSAGE_POS;
        this.world.setCategoryLevel(3, 3);
        str = G.data_4a0cc0.getString(0x11, 0x2f);
        postGameMessage(0, var_data, str);
        return;                                                // the original returns a stale value here
      }
      if (code === 0x19) {
        retVal = obj.spendFavoursFor(0x17);
        if (retVal === 0) return retVal;
        var_data = NO_MESSAGE_POS;
        str = G.data_4a0cc0.getString(0x11, 0x30);
        postGameMessage(1, var_data, str);
        objList = this.world.getCategoryList(2);
        obj = objList.seek(4, 0);
        retVal = obj;
        if (obj === 0) return retVal;
        for (;;) {
          retVal = obj.isAlive();
          if (retVal !== 0) {
            retVal = obj.cutBribeTotals();
          }
          obj = objList.seek(5, 0);
          retVal = obj;
          if (obj === 0) return retVal;
        }
      }
      if (code !== 0x1d) return retVal;
      retVal = obj.spendFavoursFor(0xe);
      if (retVal === 0) return retVal;
      retVal = this.world.getLocalPlayer();
      if (retVal !== obj) return retVal;
      objList = this.world.getCategoryList(1);
      obj = objList.seek(4, 0);
      retVal = obj;
      if (obj === 0) return retVal;
      for (;;) {
        retVal = obj.isAlive();
        if (retVal !== 0) {
          retVal = obj.getUnitType();
          if (retVal !== 7) {
            retVal = obj.getOwner();
            if (retVal === this.owner) {
              retVal = obj.isExposed();
              if (retVal === 0) {
                playGameSound(0x15, 0);
                obj.setExposedTime(0x1e8480);
                str = G.data_4a0cc0.getString(0x11, 0x31);
                retVal = obj.getPosition();
                postGameMessage(0, retVal, str);
                return;                                        // the original returns a stale value here
              }
            }
          }
        }
        obj = objList.seek(5, 0);
        retVal = obj;
        if (obj === 0) return retVal;
      }
    }

    // Original: sub_416660 at 0x416660
    setSelected(selected: any) {
      this.selected = selected | 0;
      if (this.localRelation !== 5 && selected === 1) {
        playGameSound(0x43, 0);
      } else if (selected === 1) {
        playGameSound(9, 0);
      }
      this.selectionMarkerFrame = 0;
      return;                                                  // the original returns a stale value here
    }

    // Original: sub_4166b0 at 0x4166b0
    getKind() {
      return 9;
    }

    // Original: sub_4166c0 at 0x4166c0
    getDescription() {
      return G.data_4a0cc0.getString(0x11, 0);
    }

    // Original: sub_4166e0 at 0x4166e0
    getFootprintSize() {
      return 1;
    }

    // Original: sub_4166f0 at 0x4166f0
    setCurrentCommand(command: CRecruitCommand | 0) {
      this.currentCommand = command;
      return command;
    }

    // Original: sub_416710 at 0x416710
    getCurrentCommand() {
      return this.currentCommand;
    }

    // Original: sub_416730 at 0x416730
    updateRelation() {
      this.isNameRevealed = 1;
      return super.updateRelation();
    }

    // Original: sub_416750 at 0x416750
    getMaxHitPoints() {
      return 0x514;
    }

    // Original: sub_416770 at 0x416770
    getStructureKind() {
      return 3;
    }

    // Original: sub_416780 at 0x416780
    isSeeThrough() {
      return 0;
    }

    // Original: sub_416760 at 0x416760
    getStructureClass() {
      return 2;
    }

    // Original: sub_415090 at 0x415090
    /** Constructor (CHotelHQ). */
    initHotelHQ(world: CWorld, packedPos: number, ownerPlayer: CPlayer): any {
      // CStaticObject ctor
      this.initStaticObject(world, packedPos);
      setClass(this, CHotelHQ);
      this.auxFlag = 1;
      this.owner = ownerPlayer;
      this.isNameRevealed = 0;
      const nameIndex = randomBelow(0x10);
      this.hotelNameIndex = (nameIndex << 16) >> 16;
      return this;
    }
}
