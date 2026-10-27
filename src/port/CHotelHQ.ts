// A player's hotel headquarters (base CStaticObject). Its info panel offers the favour-paid actions against
// rivals (FBI raid, investigation, rumour, ...) and category upgrades; losing it eliminates the owner.
// Original: vtable 0x477644, size 0x50; no class derives from it.
// <imports>
import { G } from "../runtime/globals.ts";
import { int16, uint16, ult } from "../runtime/mem.ts";
import { fromDouble, x87Lt } from "../runtime/x87.ts";
import { clearGameHudButton, playGameSound, postGameMessage, setGameHudButton } from "./app.ts";
import { CObjectActionCommand, CRepairCommand, CStaticObject, randomBelow, setClass } from "./classes.ts";
import { crtFtol, format } from "./crt.ts";
import { FAVOUR_ACTIONS } from "./gameData.ts";
import { addGameTime, getBaseTimeInterval } from "./gameTime.ts";
// </imports>
import type { CCharacter, CCityBlock, CCommand, CLocalPlayer, CPlayer, CRecruitCommand, CTileSet, CWorld } from "./classes.ts";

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
    // Set by the constructor and never changed: setOwner eliminates the owner instead of replacing it.
    declare owner: CPlayer;
    declare isNameRevealed: number;
    declare currentCommand: CCommand | 0;   // a running recruit or repair
    declare hotelNameIndex: number;

    // Original: sub_4150d2 at 0x4150d2
    // Starts at full HP, schedules the periodic event and joins world list 0 (and list 4 when the local player owns
    // it).
    onAddedToWorld() {
      super.onAddedToWorld();
      // HP, stored as u16
      this.hitPoints = this.getMaxHitPoints() & 0xffff;
      const now = this.world.getGameTimeValue();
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
    // Periodic event: the local player's HQ scans its surroundings, then the event is rescheduled after the base
    // interval. The event code is not read.
    onTimerEvent(eventCode: number) {
      if (this.world.getLocalPlayer() === this.owner) {
        this.scanSurroundings();
      }
      const interval = getBaseTimeInterval();
      const intervalVal = interval >>> 0;
      const nowVal = this.world.getGameTimeValue();
      const sum = addGameTime(nowVal, intervalVal);
      const nextTime = sum >>> 0;
      this.world.scheduleEvent(this, 1, nextTime);
      return 1;
    }

    // Original: sub_4151c5 at 0x4151c5
    // A change of owner (the HQ was taken) posts a message and eliminates the current owner; the owner field is not
    // changed.
    setOwner(owner: CPlayer | 0) {
      const oldOwner = this.owner;
      if (oldOwner === owner) {
        return oldOwner;
      }
      if (this.world.getLocalPlayer() === this.owner) {
        const msg = G.stringTable.getString(0x11, 0);
        postGameMessage(1, this.cellPos, msg);
      } else {
        const ownerName = this.owner.getName();
        const fmt = G.stringTable.getString(0x11, 1);
        // UNVERIFIED: the original can overflow its 0x100-byte stack buffer here (unbounded sprintf).
        const message = format(fmt, ownerName);
        postGameMessage(0, this.cellPos, message);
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
    // Returns the type name.
    getTypeName() {
      if (this.isNameRevealed !== 0) {
        return HOTEL_NAMES[int16(this.hotelNameIndex)];
      }
      return G.stringTable.getString(0x11, 2);
    }

    // Original: sub_4152f0 at 0x4152f0
    // shiftHeld is not read.
    drawInfoPanel(surface: CTileSet, shiftHeld: number) {
      // UNVERIFIED: the original can overflow these 0x100-byte stack buffers in the sprintf calls below
      // (unbounded sprintf); an overflow of lineBuf would run into repairBuf.
      let line = "";
      let repairText = "";
      for (let i = 0; ult(i, 6); i = (i + 1) | 0) {
        clearGameHudButton(i);
      }
      if (this.currentCommand === 0 && this.world.getLocalPlayer() === this.owner) {
        // ---- the local player owns this HQ and no command is pending ----
        const plrFav17 = this.world.getLocalPlayer() as CLocalPlayer;
        if (plrFav17.hasFavoursFor(0x17)) {
          // favour cost, truncated to int32
          const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[0x17].points));
          if (favourCost > 1) {
            line = format(G.stringTable.getString(0x11, 3), favourCost);
          } else {
            line = format(G.stringTable.getString(0x11, 4));
          }
          setGameHudButton(0x19, 0, 0xdb7, line, 0x72);
        }
        const plrCat1Lv0 = this.world.getLocalPlayer() as CLocalPlayer;
        if (plrCat1Lv0.hasFavoursFor(0x1b)) {
          if (uint16(this.world.getCategoryLevel(1)) === 0) {
            // favour cost, truncated to int32
            const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[0x1b].points));
            if (favourCost > 1) {
              line = format(G.stringTable.getString(0x11, 5), favourCost);
            } else {
              line = format(G.stringTable.getString(0x11, 6));
            }
            setGameHudButton(0x1a, 1, 0xadc, line, 0x72);
          }
        }
        const plrCat1Lv1 = this.world.getLocalPlayer() as CLocalPlayer;
        if (plrCat1Lv1.hasFavoursFor(0x1e)) {
          if (uint16(this.world.getCategoryLevel(1)) === 1) {
            // favour cost, truncated to int32
            const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[0x1e].points));
            if (favourCost > 1) {
              line = format(G.stringTable.getString(0x11, 7), favourCost);
            } else {
              line = format(G.stringTable.getString(0x11, 8));
            }
            setGameHudButton(0x1a, 1, 0xadc, line, 0x72);
          }
        }
        const plrCat1Lv2 = this.world.getLocalPlayer() as CLocalPlayer;
        if (plrCat1Lv2.hasFavoursFor(0x21)) {
          if (uint16(this.world.getCategoryLevel(1)) === 2) {
            // favour cost, truncated to int32
            const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[0x21].points));
            if (favourCost > 1) {
              line = format(G.stringTable.getString(0x11, 9), favourCost);
            } else {
              line = format(G.stringTable.getString(0x11, 0xa));
            }
            setGameHudButton(0x1a, 1, 0xadc, line, 0x72);
          }
        }
        const plrCat2Lv0 = this.world.getLocalPlayer() as CLocalPlayer;
        if (plrCat2Lv0.hasFavoursFor(0x1b)) {
          if (uint16(this.world.getCategoryLevel(2)) === 0) {
            // favour cost, truncated to int32
            const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[0x1b].points));
            if (favourCost > 1) {
              line = format(G.stringTable.getString(0x11, 0xb), favourCost);
            } else {
              line = format(G.stringTable.getString(0x11, 0xc));
            }
            setGameHudButton(0x1b, 2, 0xae2, line, 0x72);
          }
        }
        const plrCat2Lv1 = this.world.getLocalPlayer() as CLocalPlayer;
        if (plrCat2Lv1.hasFavoursFor(0x1e)) {
          if (uint16(this.world.getCategoryLevel(2)) === 1) {
            // favour cost, truncated to int32
            const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[0x1e].points));
            if (favourCost > 1) {
              line = format(G.stringTable.getString(0x11, 0xd), favourCost);
            } else {
              line = format(G.stringTable.getString(0x11, 0xe));
            }
            setGameHudButton(0x1b, 2, 0xae2, line, 0x72);
          }
        }
        const plrCat2Lv2 = this.world.getLocalPlayer() as CLocalPlayer;
        if (plrCat2Lv2.hasFavoursFor(0x21)) {
          if (uint16(this.world.getCategoryLevel(2)) === 2) {
            // favour cost, truncated to int32
            const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[0x21].points));
            if (favourCost > 1) {
              line = format(G.stringTable.getString(0x11, 0xf), favourCost);
            } else {
              line = format(G.stringTable.getString(0x11, 0x10));
            }
            setGameHudButton(0x1b, 2, 0xae2, line, 0x72);
          }
        }
        const plrCat3Lv0 = this.world.getLocalPlayer() as CLocalPlayer;
        if (plrCat3Lv0.hasFavoursFor(0x1b)) {
          if (uint16(this.world.getCategoryLevel(3)) === 0) {
            // favour cost, truncated to int32
            const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[0x1b].points));
            if (favourCost > 1) {
              line = format(G.stringTable.getString(0x11, 0x11), favourCost);
            } else {
              line = format(G.stringTable.getString(0x11, 0x12));
            }
            setGameHudButton(0x1c, 3, 0xae0, line, 0x72);
          }
        }
        const plrCat3Lv1 = this.world.getLocalPlayer() as CLocalPlayer;
        if (plrCat3Lv1.hasFavoursFor(0x1e)) {
          if (uint16(this.world.getCategoryLevel(3)) === 1) {
            // favour cost, truncated to int32
            const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[0x1e].points));
            if (favourCost > 1) {
              line = format(G.stringTable.getString(0x11, 0x13), favourCost);
            } else {
              line = format(G.stringTable.getString(0x11, 0x14));
            }
            setGameHudButton(0x1c, 3, 0xae0, line, 0x72);
          }
        }
        const plrCat3Lv2 = this.world.getLocalPlayer() as CLocalPlayer;
        if (plrCat3Lv2.hasFavoursFor(0x21)) {
          if (uint16(this.world.getCategoryLevel(3)) === 2) {
            // favour cost, truncated to int32
            const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[0x21].points));
            if (favourCost > 1) {
              line = format(G.stringTable.getString(0x11, 0x15), favourCost);
            } else {
              line = format(G.stringTable.getString(0x11, 0x16));
            }
            setGameHudButton(0x1c, 3, 0xae0, line, 0x72);
          }
        }
        if (this.world.getLocalPlayer() === this.owner) {
          const hp = this.getHitPoints();
          const maxHp = this.getMaxHitPoints();
          if (ult(hp, maxHp)) {
            repairText = format(G.stringTable.getString(0x11, 0x17));
            setGameHudButton(1, 5, 0xad6, repairText, 0x72);
          }
        }
        if (this.owner.findHeadquarters() !== this) {
          let showMsg = false;
          if (!this.getCurrentCommand()) {
            showMsg = true;
          } else {
            const cmd = this.getCurrentCommand() as CCommand;
            if ((cmd.getFactoryId() & 0xff) === 0x16) {
              showMsg = true;
            }
          }
          if (showMsg) {
            const label = G.stringTable.getString(0x11, 0x18);
            setGameHudButton(0xc, 4, 0xd45, label, 0x70);
          }
        }
      } else {
        if (this.world.getLocalPlayer() !== this.owner && this.localRelation !== 5) {
          const plrFbiRaid = this.world.getLocalPlayer() as CLocalPlayer;
          if (plrFbiRaid.hasFavoursFor(0x11)) {
            if (!this.owner.isFbiRaidActive()) {
              // favour cost, truncated to int32
              const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[0x11].points));
              if (favourCost > 1) {
                line = format(G.stringTable.getString(0x11, 0x19), favourCost);
              } else {
                line = format(G.stringTable.getString(0x11, 0x1a));
              }
              setGameHudButton(0x14, 0, 0xdb5, line, 0x72);
            }
          }
          const plrInvestig = this.world.getLocalPlayer() as CLocalPlayer;
          if (plrInvestig.hasFavoursFor(0x16)) {
            if (!this.owner.isInvestigationActive()) {
              // favour cost, truncated to int32
              const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[0x16].points));
              if (favourCost > 1) {
                line = format(G.stringTable.getString(0x11, 0x1b), favourCost);
              } else {
                line = format(G.stringTable.getString(0x11, 0x1c));
              }
              setGameHudButton(0x15, 1, 0xdb7, line, 0x72);
            }
          }
          const plrRumour = this.world.getLocalPlayer() as CLocalPlayer;
          if (plrRumour.hasFavoursFor(0x1a)) {
            if (!this.owner.isRumourActive()) {
              // favour cost, truncated to int32
              const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[0x1a].points));
              if (favourCost > 1) {
                line = format(G.stringTable.getString(0x11, 0x1d), favourCost);
              } else {
                line = format(G.stringTable.getString(0x11, 0x1e));
              }
              setGameHudButton(0x16, 2, 0xdb7, line, 0x72);
            }
          }
          const plrFav20 = this.world.getLocalPlayer() as CLocalPlayer;
          if (plrFav20.hasFavoursFor(0x20)) {
            // favour cost, truncated to int32
            const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[0x20].points));
            if (favourCost > 1) {
              line = format(G.stringTable.getString(0x11, 0x1f), favourCost);
            } else {
              line = format(G.stringTable.getString(0x11, 0x20));
            }
            setGameHudButton(0x17, 3, 0xdb7, line, 0x72);
          }
          const plrFav22 = this.world.getLocalPlayer() as CLocalPlayer;
          if (plrFav22.hasFavoursFor(0x22)) {
            // favour cost, truncated to int32
            const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[0x22].points));
            if (favourCost > 1) {
              line = format(G.stringTable.getString(0x11, 0x21), favourCost);
            } else {
              line = format(G.stringTable.getString(0x11, 0x22));
            }
            setGameHudButton(0x18, 4, 0xdb7, line, 0x72);
          }
          const plrFavE = this.world.getLocalPlayer() as CLocalPlayer;
          if (plrFavE.hasFavoursFor(0xe)) {
            // favour cost, truncated to int32
            const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[0xe].points));
            if (favourCost > 1) {
              line = format(G.stringTable.getString(0x11, 0x23), favourCost);
            } else {
              line = format(G.stringTable.getString(0x11, 0x24));
            }
            setGameHudButton(0x1d, 5, 0xdb5, line, 0x72);
          }
        }
      }
      const spriteId = this.getSpriteId();
      return surface.drawSprite(int16(spriteId), 0x113, 0x1e8, -1);
    }

    // Original: sub_415d24 at 0x415d24
    // Command request; commandId is read as int16.
    issueCommand(commandId: number) {
      const owner = this.owner as CPlayer | 0;
      if (!owner) {
        return owner;
      }
      const alive = owner.isAlive();
      if (!alive) {
        return alive;
      }
      const commandCode = int16(commandId);
      if (commandCode === 1) {
        const command = new CRepairCommand().initRepairCommand(this.world, this);
        return this.world.issueCommand(command);
      }
      if (commandCode === 0xc || commandCode === 0x14 || commandCode === 0x15 || commandCode === 0x16 ||
          commandCode === 0x17 || commandCode === 0x18 || commandCode === 0x1a || commandCode === 0x1b ||
          commandCode === 0x1c || commandCode === 0x19 || commandCode === 0x1d) {
        const command = new CObjectActionCommand().initObjectActionCommand(this.world, this, commandId);
        return this.world.issueCommand(command);
      }
      return commandCode;
    }

    // Original: sub_415de0 at 0x415de0
    drawSprite(tileDrawer: CTileSet, x: number, y: number) {
      const spriteId = this.getSpriteId();
      return tileDrawer.drawSprite(int16(spriteId), x, y, -1);
    }

    // Original: sub_415e07 at 0x415e07
    // Draws the ground sprite, then the HQ overlay for relations 0..2 (sprite 0xdcc while the block's favour cooldown
    // runs). animate is not read.
    draw(tileDrawer: CTileSet, x: number, y: number, blockSpriteArg: number, animate: number) {
      const p = this.parentBlock as CCityBlock;
      const cellSprite = p.getCellSpriteIndex(blockSpriteArg);
      const result = tileDrawer.drawSprite(int16(cellSprite), x, y, -1);
      if (this.localRelation === 0) {
        if ((this.parentBlock as CCityBlock).isBlockTimerExpired()) {
          return tileDrawer.drawSprite(0xdc9, x, (y + -0x1e) | 0, -1);
        }
      } else {
        const relation = this.localRelation;
        if (relation === 1) {
          if ((this.parentBlock as CCityBlock).isBlockTimerExpired()) {
            return tileDrawer.drawSprite(0xdca, x, (y + -0x1e) | 0, -1);
          }
        } else {
          if (relation !== 2) {
            return result;
          }
          if ((this.parentBlock as CCityBlock).isBlockTimerExpired()) {
            return tileDrawer.drawSprite(0xdcb, x, (y + -0x1e) | 0, -1);
          }
        }
      }
      return tileDrawer.drawSprite(0xdcc, x, (y + -0x1e) | 0, -1);
    }

    // Original: sub_415ed7 at 0x415ed7
    // Returns 1 when the object at the cell is closer than 2.1, else 0 (also for NaN).
    isInRangeOfCell(cellPos: number) {
      // map cell object id
      const objectId = this.world.getCellObjectId(cellPos);
      const target = this.world.getObjectById(objectId);
      const distance = this.getDistanceTo(target);
      // the float32 distance is loaded exactly
      return x87Lt(fromDouble(distance), fromDouble(ACTION_RANGE)) ? 1 : 0;
    }

    // Original: sub_415f20 at 0x415f20
    // killer is not read.
    onDestroyed(killer: CCharacter | 0): any {
      playGameSound(1, 0);
      const localPlayer = this.world.getLocalPlayer();
      const hqOwner = this.getOwner();
      if (localPlayer === hqOwner) {
        const msg = G.stringTable.getString(0x11, 0x25);
        postGameMessage(1, this.cellPos, msg);
      } else {
        const owner = this.getOwner() as CPlayer;
        const ownerName = owner.getName();
        const fmt = G.stringTable.getString(0x11, 0x26);
        // UNVERIFIED: the original can overflow its 0x100-byte stack buffer here (unbounded sprintf).
        const message = format(fmt, ownerName);
        postGameMessage(0, this.cellPos, message);
      }
      this.world.eliminatePlayerWithMessage(this.getOwner() as CPlayer);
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
    handleNotification(eventCode: number, sender: CPlayer | 0) {
      const code = eventCode & 0xffff;
      // The original uses the sender without a NULL test.
      const player = sender as CPlayer;
      // UNVERIFIED: on the default path with no prior call (code is not 0xd or there is no current command) the
      // original returns a stale value; here retVal is still unassigned. No caller that can reach a CHotelHQ
      // reads the result.
      let retVal: any;
      let message;
      let messagePos;
      if (code === 0xd) {
        const command = this.currentCommand;
        if (command !== 0) {
          retVal = command.getFactoryId();
          if ((retVal & 0xff) === 0x16) {
            retVal = (this.currentCommand as CCommand).cancelCommand();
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
        retVal = player.spendFavoursFor(0x11);
        if (retVal === 0) return retVal;
        retVal = this.owner.startFbiRaid();
        return retVal;
      }
      if (code === 0x15) {
        retVal = this.owner.isInvestigationActive();
        if (retVal !== 0) return retVal;
        retVal = player.spendFavoursFor(0x16);
        if (retVal === 0) return retVal;
        retVal = this.owner.startInvestigation();
        return retVal;
      }
      if (code === 0x16) {
        retVal = this.owner.isRumourActive();
        if (retVal !== 0) return retVal;
        retVal = player.spendFavoursFor(0x1a);
        if (retVal === 0) return retVal;
        retVal = this.owner.startBlackmailRumour();
        return retVal;
      }
      if (code === 0x17) {
        retVal = player.spendFavoursFor(0x20);
        if (retVal === 0) return retVal;
        retVal = this.owner.exposeAsSnitch();
        return retVal;
      }
      if (code === 0x18) {
        retVal = player.spendFavoursFor(0x22);
        if (retVal === 0) return retVal;
        retVal = this.owner.announceDeath();
        return retVal;
      }
      if (code === 0x1a) {
        retVal = this.world.getCategoryLevel(1);
        if ((retVal & 0xffff) === 0) {
          retVal = player.spendFavoursFor(0x1b);
          if (retVal !== 0) {
            messagePos = NO_MESSAGE_POS;
            this.world.setCategoryLevel(1, 1);
            message = G.stringTable.getString(0x11, 0x27);
            postGameMessage(0, messagePos, message);
            return;                                            // the original returns a stale value here
          }
        }
        retVal = this.world.getCategoryLevel(1);
        if ((retVal & 0xffff) === 1) {
          retVal = player.spendFavoursFor(0x1e);
          if (retVal !== 0) {
            messagePos = NO_MESSAGE_POS;
            this.world.setCategoryLevel(1, 2);
            message = G.stringTable.getString(0x11, 0x28);
            postGameMessage(0, messagePos, message);
            return;                                            // the original returns a stale value here
          }
        }
        retVal = this.world.getCategoryLevel(1);
        if ((retVal & 0xffff) !== 2) return retVal;
        retVal = player.spendFavoursFor(0x21);
        if (retVal === 0) return retVal;
        messagePos = NO_MESSAGE_POS;
        this.world.setCategoryLevel(1, 3);
        message = G.stringTable.getString(0x11, 0x29);
        postGameMessage(0, messagePos, message);
        return;                                                // the original returns a stale value here
      }
      if (code === 0x1b) {
        retVal = this.world.getCategoryLevel(2);
        if ((retVal & 0xffff) === 0) {
          retVal = player.spendFavoursFor(0x1b);
          if (retVal !== 0) {
            messagePos = NO_MESSAGE_POS;
            this.world.setCategoryLevel(2, 1);
            message = G.stringTable.getString(0x11, 0x2a);
            postGameMessage(0, messagePos, message);
            return;                                            // the original returns a stale value here
          }
        }
        retVal = this.world.getCategoryLevel(2);
        if ((retVal & 0xffff) === 1) {
          retVal = player.spendFavoursFor(0x1e);
          if (retVal !== 0) {
            messagePos = NO_MESSAGE_POS;
            this.world.setCategoryLevel(2, 2);
            message = G.stringTable.getString(0x11, 0x2b);
            postGameMessage(0, messagePos, message);
            return;                                            // the original returns a stale value here
          }
        }
        retVal = this.world.getCategoryLevel(2);
        if ((retVal & 0xffff) !== 2) return retVal;
        retVal = player.spendFavoursFor(0x21);
        if (retVal === 0) return retVal;
        messagePos = NO_MESSAGE_POS;
        this.world.setCategoryLevel(2, 3);
        message = G.stringTable.getString(0x11, 0x2c);
        postGameMessage(0, messagePos, message);
        return;                                                // the original returns a stale value here
      }
      if (code === 0x1c) {
        retVal = this.world.getCategoryLevel(3);
        if ((retVal & 0xffff) === 0) {
          retVal = player.spendFavoursFor(0x1b);
          if (retVal !== 0) {
            messagePos = NO_MESSAGE_POS;
            this.world.setCategoryLevel(3, 1);
            message = G.stringTable.getString(0x11, 0x2d);
            postGameMessage(0, messagePos, message);
            return;                                            // the original returns a stale value here
          }
        }
        retVal = this.world.getCategoryLevel(3);
        if ((retVal & 0xffff) === 1) {
          retVal = player.spendFavoursFor(0x1e);
          if (retVal !== 0) {
            messagePos = NO_MESSAGE_POS;
            this.world.setCategoryLevel(3, 2);
            message = G.stringTable.getString(0x11, 0x2e);
            postGameMessage(0, messagePos, message);
            return;                                            // the original returns a stale value here
          }
        }
        retVal = this.world.getCategoryLevel(3);
        if ((retVal & 0xffff) !== 2) return retVal;
        retVal = player.spendFavoursFor(0x21);
        if (retVal === 0) return retVal;
        messagePos = NO_MESSAGE_POS;
        this.world.setCategoryLevel(3, 3);
        message = G.stringTable.getString(0x11, 0x2f);
        postGameMessage(0, messagePos, message);
        return;                                                // the original returns a stale value here
      }
      if (code === 0x19) {
        retVal = player.spendFavoursFor(0x17);
        if (retVal === 0) return retVal;
        messagePos = NO_MESSAGE_POS;
        message = G.stringTable.getString(0x11, 0x30);
        postGameMessage(1, messagePos, message);
        const players = this.world.getCategoryList(2);
        let rival: CPlayer | 0 = players.seek(4, 0);
        retVal = rival;
        if (rival === 0) return retVal;
        for (;;) {
          retVal = rival.isAlive();
          if (retVal !== 0) {
            retVal = rival.cutBribeTotals();
          }
          rival = players.seek(5, 0);
          retVal = rival;
          if (rival === 0) return retVal;
        }
      }
      if (code !== 0x1d) return retVal;
      retVal = player.spendFavoursFor(0xe);
      if (retVal === 0) return retVal;
      retVal = this.world.getLocalPlayer();
      if (retVal !== player) return retVal;
      const units = this.world.getCategoryList(1);
      let unit: CCharacter | 0 = units.seek(4, 0);
      retVal = unit;
      if (unit === 0) return retVal;
      for (;;) {
        retVal = unit.isAlive();
        if (retVal !== 0) {
          retVal = unit.getUnitType();
          if (retVal !== 7) {
            retVal = unit.getOwner();
            if (retVal === this.owner) {
              retVal = unit.isExposed();
              if (retVal === 0) {
                playGameSound(0x15, 0);
                unit.setExposedTime(0x1e8480);
                message = G.stringTable.getString(0x11, 0x31);
                retVal = unit.getPosition();
                postGameMessage(0, retVal, message);
                return;                                        // the original returns a stale value here
              }
            }
          }
        }
        unit = units.seek(5, 0);
        retVal = unit;
        if (unit === 0) return retVal;
      }
    }

    // Original: sub_416660 at 0x416660
    setSelected(selected: number) {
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

    // Original: sub_4166e0 at 0x4166e0
    getFootprintSize() {
      return 1;
    }

    // Original: sub_4166f0 at 0x4166f0
    setCurrentCommand(command: CCommand | 0) {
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

    // Original: sub_415090 at 0x415090
    /** Constructor (CHotelHQ). */
    initHotelHQ(world: CWorld, packedPos: number, ownerPlayer: CPlayer): this {
      // CStaticObject ctor
      this.initStaticObject(world, packedPos);
      setClass(this, CHotelHQ);
      this.auxFlag = 1;
      this.owner = ownerPlayer;
      this.isNameRevealed = 0;
      const nameIndex = randomBelow(0x10);
      this.hotelNameIndex = int16(nameIndex);
      return this;
    }
}
