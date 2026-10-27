// A player's hotel headquarters (base CStaticObject). Its info panel offers the favour-paid actions against
// rivals (FBI raid, investigation, rumour, ...) and category upgrades; losing it eliminates the owner.
// Original: vtable 0x477644, size 0x50; no class derives from it.
// <imports>
import { G } from "../runtime/globals.ts";
import { int16, uint16, ult } from "../runtime/mem.ts";
import { fromDouble, x87Lt } from "../runtime/x87.ts";
import { clearGameHudButton, playGameSound, postGameMessage, setGameHudButton } from "./app.ts";
import { CObjectActionCommand, CRepairCommand, CStaticObject, INFORMANT_EXPOSED_TIME, randomBelow, setClass } from "./classes.ts";
import { crtFtol, format } from "./crt.ts";
import { FAVOUR_ACTIONS } from "./gameData.ts";
import { addGameTime, getBaseTimeInterval } from "./gameTime.ts";
import { BUILDING_COMMAND, HUD_PORTRAIT, HUD_SPRITE } from "./hudIds.ts";
import { DISTRICT_CLASS, FACTORY_ID, FAVOUR, ILLEGAL_KIND, KIND, LIST_OP, MESSAGE_KIND, RELATION, STRUCTURE_KIND, UNIT_TYPE, WORLD_LIST } from "./ids.ts";
import { SOUND } from "./soundIds.ts";
import { TEXT_GROUP } from "./textGroups.ts";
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
/** Timer event codes of CHotelHQ (onTimerEvent does not read the code). */
const HQ_EVENT = {
    /** The periodic scan. */
    PERIODIC_SCAN: 1,
} as const;

// vtable 0x477644
export class CHotelHQ extends CStaticObject {
    // Set by the constructor and never changed: setOwner eliminates the owner instead of replacing it.
    declare owner: CPlayer;
    declare isNameRevealed: number;
    declare currentCommand: CCommand | 0;   // a running recruit or repair
    declare hotelNameIndex: number;

    // Original: sub_4150d2 at 0x4150d2
    // Starts at full HP, schedules the periodic event and joins WORLD_LIST.BUILDINGS (and LOCAL_BUILDINGS when the
    // local player owns it).
    onAddedToWorld() {
      super.onAddedToWorld();
      // HP, stored as u16
      this.hitPoints = this.getMaxHitPoints() & 0xffff;
      const now = this.world.getGameTimeValue();
      this.world.scheduleEvent(this, HQ_EVENT.PERIODIC_SCAN, now);
      this.currentCommand = 0;
      this.world.addToCategoryList(this, WORLD_LIST.BUILDINGS);
      const localPlayer = this.world.getLocalPlayer();
      if (localPlayer !== this.owner) {
        return localPlayer;
      }
      this.world.addToCategoryList(this, WORLD_LIST.LOCAL_BUILDINGS);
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
      this.world.scheduleEvent(this, HQ_EVENT.PERIODIC_SCAN, nextTime);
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
        const msg = G.stringTable.getString(TEXT_GROUP.HQ, 0);   // "You have just lost your headquarters."
        postGameMessage(MESSAGE_KIND.WARNING, this.cellPos, msg);
      } else {
        const ownerName = this.owner.getName();
        const fmt = G.stringTable.getString(TEXT_GROUP.HQ, 1);   // "You've just conquered %s's headquarters."
        // UNVERIFIED: the original can overflow its 0x100-byte stack buffer here (unbounded sprintf).
        const message = format(fmt, ownerName);
        postGameMessage(MESSAGE_KIND.INFO, this.cellPos, message);
        this.updateRelation();
      }
      return this.world.eliminatePlayerWithMessage(this.owner);
    }

    // Original: sub_415258 at 0x415258
    getSpriteId() {
      const relation = this.localRelation;
      if (relation === RELATION.SELF || relation === RELATION.ENEMY || relation === RELATION.ALLY) {
        return 0xd8d;
      }
      if (this.parentBlock !== 0) {
        const districtClass = this.parentBlock.getDistrictClass();
        if (districtClass === DISTRICT_CLASS.SLUM) {
          return 0xc1e;
        }
        if (districtClass === DISTRICT_CLASS.MIDDLE_CLASS) {
          return 0xc1d;
        }
        if (districtClass === DISTRICT_CLASS.CENTER) {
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
      return G.stringTable.getString(TEXT_GROUP.HQ, 2);   // "Building"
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
        if (plrFav17.hasFavoursFor(FAVOUR.BRIBING_INVESTIGATION)) {
          // favour cost, truncated to int32
          const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.BRIBING_INVESTIGATION].points));
          if (favourCost > 1) {
            line = format(G.stringTable.getString(TEXT_GROUP.HQ, 3), favourCost);   // "Ask Mayor to start bribing investigations"
          } else {
            line = format(G.stringTable.getString(TEXT_GROUP.HQ, 4));
          }
          setGameHudButton(BUILDING_COMMAND.BRIBING_INVESTIGATION, 0, HUD_SPRITE.MAYOR, line, 0x72);   // 'r'
        }
        const plrCat1Lv0 = this.world.getLocalPlayer() as CLocalPlayer;
        if (plrCat1Lv0.hasFavoursFor(FAVOUR.LEGALIZE_LEVEL1)) {
          if (uint16(this.world.getCategoryLevel(ILLEGAL_KIND.BOOTLEGGING)) === 0) {
            // favour cost, truncated to int32
            const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.LEGALIZE_LEVEL1].points));
            if (favourCost > 1) {
              line = format(G.stringTable.getString(TEXT_GROUP.HQ, 5), favourCost);   // "Ask Mayor to legalize beer"
            } else {
              line = format(G.stringTable.getString(TEXT_GROUP.HQ, 6));
            }
            setGameHudButton(BUILDING_COMMAND.LEGALIZE_BOOTLEGGING, 1, HUD_SPRITE.BOOTLEGGING, line, 0x72);   // 'r'
          }
        }
        const plrCat1Lv1 = this.world.getLocalPlayer() as CLocalPlayer;
        if (plrCat1Lv1.hasFavoursFor(FAVOUR.LEGALIZE_LEVEL2)) {
          if (uint16(this.world.getCategoryLevel(ILLEGAL_KIND.BOOTLEGGING)) === 1) {
            // favour cost, truncated to int32
            const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.LEGALIZE_LEVEL2].points));
            if (favourCost > 1) {
              line = format(G.stringTable.getString(TEXT_GROUP.HQ, 7), favourCost);   // "Ask Mayor to legalize wines"
            } else {
              line = format(G.stringTable.getString(TEXT_GROUP.HQ, 8));
            }
            setGameHudButton(BUILDING_COMMAND.LEGALIZE_BOOTLEGGING, 1, HUD_SPRITE.BOOTLEGGING, line, 0x72);   // 'r'
          }
        }
        const plrCat1Lv2 = this.world.getLocalPlayer() as CLocalPlayer;
        if (plrCat1Lv2.hasFavoursFor(FAVOUR.LEGALIZE_LEVEL3)) {
          if (uint16(this.world.getCategoryLevel(ILLEGAL_KIND.BOOTLEGGING)) === 2) {
            // favour cost, truncated to int32
            const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.LEGALIZE_LEVEL3].points));
            if (favourCost > 1) {
              line = format(G.stringTable.getString(TEXT_GROUP.HQ, 9), favourCost);   // "Ask Mayor to legalize spirits"
            } else {
              line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0xa));
            }
            setGameHudButton(BUILDING_COMMAND.LEGALIZE_BOOTLEGGING, 1, HUD_SPRITE.BOOTLEGGING, line, 0x72);   // 'r'
          }
        }
        const plrCat2Lv0 = this.world.getLocalPlayer() as CLocalPlayer;
        if (plrCat2Lv0.hasFavoursFor(FAVOUR.LEGALIZE_LEVEL1)) {
          if (uint16(this.world.getCategoryLevel(ILLEGAL_KIND.ENTERTAINMENT)) === 0) {
            // favour cost, truncated to int32
            const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.LEGALIZE_LEVEL1].points));
            if (favourCost > 1) {
              line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0xb), favourCost);   // "Ask Mayor to legalize dirty magazines"
            } else {
              line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0xc));
            }
            setGameHudButton(BUILDING_COMMAND.LEGALIZE_ENTERTAINMENT, 2, HUD_SPRITE.ENTERTAINMENT, line, 0x72);   // 'r'
          }
        }
        const plrCat2Lv1 = this.world.getLocalPlayer() as CLocalPlayer;
        if (plrCat2Lv1.hasFavoursFor(FAVOUR.LEGALIZE_LEVEL2)) {
          if (uint16(this.world.getCategoryLevel(ILLEGAL_KIND.ENTERTAINMENT)) === 1) {
            // favour cost, truncated to int32
            const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.LEGALIZE_LEVEL2].points));
            if (favourCost > 1) {
              line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0xd), favourCost);   // "Ask Mayor to legalize peep shows"
            } else {
              line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0xe));
            }
            setGameHudButton(BUILDING_COMMAND.LEGALIZE_ENTERTAINMENT, 2, HUD_SPRITE.ENTERTAINMENT, line, 0x72);   // 'r'
          }
        }
        const plrCat2Lv2 = this.world.getLocalPlayer() as CLocalPlayer;
        if (plrCat2Lv2.hasFavoursFor(FAVOUR.LEGALIZE_LEVEL3)) {
          if (uint16(this.world.getCategoryLevel(ILLEGAL_KIND.ENTERTAINMENT)) === 2) {
            // favour cost, truncated to int32
            const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.LEGALIZE_LEVEL3].points));
            if (favourCost > 1) {
              line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0xf), favourCost);   // "Ask Mayor to legalize bordellos"
            } else {
              line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0x10));
            }
            setGameHudButton(BUILDING_COMMAND.LEGALIZE_ENTERTAINMENT, 2, HUD_SPRITE.ENTERTAINMENT, line, 0x72);   // 'r'
          }
        }
        const plrCat3Lv0 = this.world.getLocalPlayer() as CLocalPlayer;
        if (plrCat3Lv0.hasFavoursFor(FAVOUR.LEGALIZE_LEVEL1)) {
          if (uint16(this.world.getCategoryLevel(ILLEGAL_KIND.GAMBLING)) === 0) {
            // favour cost, truncated to int32
            const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.LEGALIZE_LEVEL1].points));
            if (favourCost > 1) {
              line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0x11), favourCost);   // "Ask Mayor to legalize lottery"
            } else {
              line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0x12));
            }
            setGameHudButton(BUILDING_COMMAND.LEGALIZE_GAMBLING, 3, HUD_SPRITE.GAMBLING, line, 0x72);   // 'r'
          }
        }
        const plrCat3Lv1 = this.world.getLocalPlayer() as CLocalPlayer;
        if (plrCat3Lv1.hasFavoursFor(FAVOUR.LEGALIZE_LEVEL2)) {
          if (uint16(this.world.getCategoryLevel(ILLEGAL_KIND.GAMBLING)) === 1) {
            // favour cost, truncated to int32
            const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.LEGALIZE_LEVEL2].points));
            if (favourCost > 1) {
              line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0x13), favourCost);   // "Ask Mayor to legalize bookmaking"
            } else {
              line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0x14));
            }
            setGameHudButton(BUILDING_COMMAND.LEGALIZE_GAMBLING, 3, HUD_SPRITE.GAMBLING, line, 0x72);   // 'r'
          }
        }
        const plrCat3Lv2 = this.world.getLocalPlayer() as CLocalPlayer;
        if (plrCat3Lv2.hasFavoursFor(FAVOUR.LEGALIZE_LEVEL3)) {
          if (uint16(this.world.getCategoryLevel(ILLEGAL_KIND.GAMBLING)) === 2) {
            // favour cost, truncated to int32
            const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.LEGALIZE_LEVEL3].points));
            if (favourCost > 1) {
              line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0x15), favourCost);   // "Ask Mayor to legalize gambling"
            } else {
              line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0x16));
            }
            setGameHudButton(BUILDING_COMMAND.LEGALIZE_GAMBLING, 3, HUD_SPRITE.GAMBLING, line, 0x72);   // 'r'
          }
        }
        if (this.world.getLocalPlayer() === this.owner) {
          const hp = this.getHitPoints();
          const maxHp = this.getMaxHitPoints();
          if (ult(hp, maxHp)) {
            repairText = format(G.stringTable.getString(TEXT_GROUP.HQ, 0x17));   // "Repair"
            setGameHudButton(BUILDING_COMMAND.REPAIR, 5, HUD_SPRITE.REPAIR, repairText, 0x72);   // 'r'
          }
        }
        if (this.owner.findRecruitBase() !== this) {
          let showMsg = false;
          if (!this.getCurrentCommand()) {
            showMsg = true;
          } else {
            const cmd = this.getCurrentCommand() as CCommand;
            if ((cmd.getFactoryId() & 0xff) === FACTORY_ID.RECRUIT) {
              showMsg = true;
            }
          }
          if (showMsg) {
            const label = G.stringTable.getString(TEXT_GROUP.HQ, 0x18);   // "Set as primary training center"
            setGameHudButton(BUILDING_COMMAND.SET_TRAINING_CENTER, 4, HUD_SPRITE.TRAINING_CENTER, label, 0x70);   // 'p'
          }
        }
      } else {
        if (this.world.getLocalPlayer() !== this.owner && this.localRelation !== RELATION.UNSEEN) {
          const plrFbiRaid = this.world.getLocalPlayer() as CLocalPlayer;
          if (plrFbiRaid.hasFavoursFor(FAVOUR.FBI_TALK_TO_BOSS)) {
            if (!this.owner.isFbiRaidActive()) {
              // favour cost, truncated to int32
              const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.FBI_TALK_TO_BOSS].points));
              if (favourCost > 1) {
                line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0x19), favourCost);   // "Ask FBI to "talk" to boss"
              } else {
                line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0x1a));
              }
              setGameHudButton(BUILDING_COMMAND.FBI_TALK_TO_BOSS, 0, HUD_SPRITE.FBI, line, 0x72);   // 'r'
            }
          }
          const plrInvestig = this.world.getLocalPlayer() as CLocalPlayer;
          if (plrInvestig.hasFavoursFor(FAVOUR.INVESTIGATION)) {
            if (!this.owner.isInvestigationActive()) {
              // favour cost, truncated to int32
              const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.INVESTIGATION].points));
              if (favourCost > 1) {
                line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0x1b), favourCost);   // "Ask Mayor to start investigations"
              } else {
                line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0x1c));
              }
              setGameHudButton(BUILDING_COMMAND.INVESTIGATION, 1, HUD_SPRITE.MAYOR, line, 0x72);   // 'r'
            }
          }
          const plrRumour = this.world.getLocalPlayer() as CLocalPlayer;
          if (plrRumour.hasFavoursFor(FAVOUR.EVIL_RUMOUR)) {
            if (!this.owner.isRumourActive()) {
              // favour cost, truncated to int32
              const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.EVIL_RUMOUR].points));
              if (favourCost > 1) {
                line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0x1d), favourCost);   // "Ask Mayor to start an evil rumour"
              } else {
                line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0x1e));
              }
              setGameHudButton(BUILDING_COMMAND.EVIL_RUMOUR, 2, HUD_SPRITE.MAYOR, line, 0x72);   // 'r'
            }
          }
          const plrFav20 = this.world.getLocalPlayer() as CLocalPlayer;
          if (plrFav20.hasFavoursFor(FAVOUR.SNITCH_RUMOUR)) {
            // favour cost, truncated to int32
            const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.SNITCH_RUMOUR].points));
            if (favourCost > 1) {
              line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0x1f), favourCost);   // "Ask Mayor to start a snitch rumour"
            } else {
              line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0x20));
            }
            setGameHudButton(BUILDING_COMMAND.SNITCH_RUMOUR, 3, HUD_SPRITE.MAYOR, line, 0x72);   // 'r'
          }
          const plrFav22 = this.world.getLocalPlayer() as CLocalPlayer;
          if (plrFav22.hasFavoursFor(FAVOUR.ANNOUNCE_DEATH)) {
            // favour cost, truncated to int32
            const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.ANNOUNCE_DEATH].points));
            if (favourCost > 1) {
              line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0x21), favourCost);   // "Ask Mayor to announce player death"
            } else {
              line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0x22));
            }
            setGameHudButton(BUILDING_COMMAND.ANNOUNCE_DEATH, 4, HUD_SPRITE.MAYOR, line, 0x72);   // 'r'
          }
          const plrFavE = this.world.getLocalPlayer() as CLocalPlayer;
          if (plrFavE.hasFavoursFor(FAVOUR.FBI_SNITCH)) {
            // favour cost, truncated to int32
            const favourCost = crtFtol(fromDouble(FAVOUR_ACTIONS[FAVOUR.FBI_SNITCH].points));
            if (favourCost > 1) {
              line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0x23), favourCost);   // "Ask FBI for snitch"
            } else {
              line = format(G.stringTable.getString(TEXT_GROUP.HQ, 0x24));
            }
            setGameHudButton(BUILDING_COMMAND.FBI_SNITCH, 5, HUD_SPRITE.FBI, line, 0x72);   // 'r'
          }
        }
      }
      const spriteId = this.getSpriteId();
      return surface.drawSprite(int16(spriteId), HUD_PORTRAIT.X, HUD_PORTRAIT.Y, -1);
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
      if (commandCode === BUILDING_COMMAND.REPAIR) {
        const command = new CRepairCommand().initRepairCommand(this.world, this);
        return this.world.issueCommand(command);
      }
      if (commandCode === BUILDING_COMMAND.SET_TRAINING_CENTER || commandCode === BUILDING_COMMAND.FBI_TALK_TO_BOSS ||
          commandCode === BUILDING_COMMAND.INVESTIGATION || commandCode === BUILDING_COMMAND.EVIL_RUMOUR ||
          commandCode === BUILDING_COMMAND.SNITCH_RUMOUR || commandCode === BUILDING_COMMAND.ANNOUNCE_DEATH ||
          commandCode === BUILDING_COMMAND.LEGALIZE_BOOTLEGGING || commandCode === BUILDING_COMMAND.LEGALIZE_ENTERTAINMENT ||
          commandCode === BUILDING_COMMAND.LEGALIZE_GAMBLING || commandCode === BUILDING_COMMAND.BRIBING_INVESTIGATION ||
          commandCode === BUILDING_COMMAND.FBI_SNITCH) {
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
      if (this.localRelation === RELATION.SELF) {
        if ((this.parentBlock as CCityBlock).isBlockTimerExpired()) {
          return tileDrawer.drawSprite(0xdc9, x, (y + -0x1e) | 0, -1);
        }
      } else {
        const relation = this.localRelation;
        if (relation === RELATION.ENEMY) {
          if ((this.parentBlock as CCityBlock).isBlockTimerExpired()) {
            return tileDrawer.drawSprite(0xdca, x, (y + -0x1e) | 0, -1);
          }
        } else {
          if (relation !== RELATION.ALLY) {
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
      const target = this.world.getObjectById(objectId) as CStaticObject;
      const distance = this.getDistanceTo(target);
      // the float32 distance is loaded exactly
      return x87Lt(fromDouble(distance), fromDouble(ACTION_RANGE)) ? 1 : 0;
    }

    // Original: sub_415f20 at 0x415f20
    // killer is not read.
    onDestroyed(killer: CCharacter | 0): any {
      playGameSound(SOUND.CRASH, 0);
      const localPlayer = this.world.getLocalPlayer();
      const hqOwner = this.getOwner();
      if (localPlayer === hqOwner) {
        const msg = G.stringTable.getString(TEXT_GROUP.HQ, 0x25);   // "Your headquarter has been destroyed."
        postGameMessage(MESSAGE_KIND.WARNING, this.cellPos, msg);
      } else {
        const owner = this.getOwner() as CPlayer;
        const ownerName = owner.getName();
        const fmt = G.stringTable.getString(TEXT_GROUP.HQ, 0x26);   // "%s's headquater has been destroyed!"
        // UNVERIFIED: the original can overflow its 0x100-byte stack buffer here (unbounded sprintf).
        const message = format(fmt, ownerName);
        postGameMessage(MESSAGE_KIND.INFO, this.cellPos, message);
      }
      this.world.eliminatePlayerWithMessage(this.getOwner() as CPlayer);
      return this.world.replaceBuildingWithEmptyLots(this);
    }

    // Original: sub_415fd0 at 0x415fd0
    getPickHeight() {
      let height = 0;
      if (this.localRelation !== RELATION.UNSEEN) {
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
      // UNVERIFIED: on the default path with no prior call (code is not CANCEL_RECRUIT or there is no current
      // command) the original returns a stale value; here retVal is still unassigned. No caller that can reach a
      // CHotelHQ reads the result.
      let retVal: any;
      let message;
      let messagePos;
      if (code === BUILDING_COMMAND.CANCEL_RECRUIT) {
        const command = this.currentCommand;
        if (command !== 0) {
          retVal = command.getFactoryId();
          if ((retVal & 0xff) === FACTORY_ID.RECRUIT) {
            retVal = (this.currentCommand as CCommand).cancelCommand();
            this.currentCommand = 0;
            return retVal;
          }
        }
      }
      if (code === BUILDING_COMMAND.SET_TRAINING_CENTER) {
        retVal = this.owner;
        if (retVal !== 0) {
          retVal = retVal.setRecruitBase(this);
        }
        return retVal;
      }
      if (code === BUILDING_COMMAND.FBI_TALK_TO_BOSS) {
        retVal = this.owner.isFbiRaidActive();
        if (retVal !== 0) return retVal;
        retVal = player.spendFavoursFor(FAVOUR.FBI_TALK_TO_BOSS);
        if (retVal === 0) return retVal;
        retVal = this.owner.startFbiRaid();
        return retVal;
      }
      if (code === BUILDING_COMMAND.INVESTIGATION) {
        retVal = this.owner.isInvestigationActive();
        if (retVal !== 0) return retVal;
        retVal = player.spendFavoursFor(FAVOUR.INVESTIGATION);
        if (retVal === 0) return retVal;
        retVal = this.owner.startInvestigation();
        return retVal;
      }
      if (code === BUILDING_COMMAND.EVIL_RUMOUR) {
        retVal = this.owner.isRumourActive();
        if (retVal !== 0) return retVal;
        retVal = player.spendFavoursFor(FAVOUR.EVIL_RUMOUR);
        if (retVal === 0) return retVal;
        retVal = this.owner.startBlackmailRumour();
        return retVal;
      }
      if (code === BUILDING_COMMAND.SNITCH_RUMOUR) {
        retVal = player.spendFavoursFor(FAVOUR.SNITCH_RUMOUR);
        if (retVal === 0) return retVal;
        retVal = this.owner.exposeAsSnitch();
        return retVal;
      }
      if (code === BUILDING_COMMAND.ANNOUNCE_DEATH) {
        retVal = player.spendFavoursFor(FAVOUR.ANNOUNCE_DEATH);
        if (retVal === 0) return retVal;
        retVal = this.owner.announceDeath();
        return retVal;
      }
      if (code === BUILDING_COMMAND.LEGALIZE_BOOTLEGGING) {
        retVal = this.world.getCategoryLevel(ILLEGAL_KIND.BOOTLEGGING);
        if ((retVal & 0xffff) === 0) {
          retVal = player.spendFavoursFor(FAVOUR.LEGALIZE_LEVEL1);
          if (retVal !== 0) {
            messagePos = NO_MESSAGE_POS;
            this.world.setCategoryLevel(ILLEGAL_KIND.BOOTLEGGING, 1);
            message = G.stringTable.getString(TEXT_GROUP.HQ, 0x27);   // "Beer has been legalized."
            postGameMessage(MESSAGE_KIND.INFO, messagePos, message);
            return;                                            // the original returns a stale value here
          }
        }
        retVal = this.world.getCategoryLevel(ILLEGAL_KIND.BOOTLEGGING);
        if ((retVal & 0xffff) === 1) {
          retVal = player.spendFavoursFor(FAVOUR.LEGALIZE_LEVEL2);
          if (retVal !== 0) {
            messagePos = NO_MESSAGE_POS;
            this.world.setCategoryLevel(ILLEGAL_KIND.BOOTLEGGING, 2);
            message = G.stringTable.getString(TEXT_GROUP.HQ, 0x28);   // "Wine has been legalized."
            postGameMessage(MESSAGE_KIND.INFO, messagePos, message);
            return;                                            // the original returns a stale value here
          }
        }
        retVal = this.world.getCategoryLevel(ILLEGAL_KIND.BOOTLEGGING);
        if ((retVal & 0xffff) !== 2) return retVal;
        retVal = player.spendFavoursFor(FAVOUR.LEGALIZE_LEVEL3);
        if (retVal === 0) return retVal;
        messagePos = NO_MESSAGE_POS;
        this.world.setCategoryLevel(ILLEGAL_KIND.BOOTLEGGING, 3);
        message = G.stringTable.getString(TEXT_GROUP.HQ, 0x29);   // "Spirits have been legalized."
        postGameMessage(MESSAGE_KIND.INFO, messagePos, message);
        return;                                                // the original returns a stale value here
      }
      if (code === BUILDING_COMMAND.LEGALIZE_ENTERTAINMENT) {
        retVal = this.world.getCategoryLevel(ILLEGAL_KIND.ENTERTAINMENT);
        if ((retVal & 0xffff) === 0) {
          retVal = player.spendFavoursFor(FAVOUR.LEGALIZE_LEVEL1);
          if (retVal !== 0) {
            messagePos = NO_MESSAGE_POS;
            this.world.setCategoryLevel(ILLEGAL_KIND.ENTERTAINMENT, 1);
            message = G.stringTable.getString(TEXT_GROUP.HQ, 0x2a);   // "Porn magazines have been legalized."
            postGameMessage(MESSAGE_KIND.INFO, messagePos, message);
            return;                                            // the original returns a stale value here
          }
        }
        retVal = this.world.getCategoryLevel(ILLEGAL_KIND.ENTERTAINMENT);
        if ((retVal & 0xffff) === 1) {
          retVal = player.spendFavoursFor(FAVOUR.LEGALIZE_LEVEL2);
          if (retVal !== 0) {
            messagePos = NO_MESSAGE_POS;
            this.world.setCategoryLevel(ILLEGAL_KIND.ENTERTAINMENT, 2);
            message = G.stringTable.getString(TEXT_GROUP.HQ, 0x2b);   // "Peep shows have been legalized."
            postGameMessage(MESSAGE_KIND.INFO, messagePos, message);
            return;                                            // the original returns a stale value here
          }
        }
        retVal = this.world.getCategoryLevel(ILLEGAL_KIND.ENTERTAINMENT);
        if ((retVal & 0xffff) !== 2) return retVal;
        retVal = player.spendFavoursFor(FAVOUR.LEGALIZE_LEVEL3);
        if (retVal === 0) return retVal;
        messagePos = NO_MESSAGE_POS;
        this.world.setCategoryLevel(ILLEGAL_KIND.ENTERTAINMENT, 3);
        message = G.stringTable.getString(TEXT_GROUP.HQ, 0x2c);   // "Bordellos have been legalized."
        postGameMessage(MESSAGE_KIND.INFO, messagePos, message);
        return;                                                // the original returns a stale value here
      }
      if (code === BUILDING_COMMAND.LEGALIZE_GAMBLING) {
        retVal = this.world.getCategoryLevel(ILLEGAL_KIND.GAMBLING);
        if ((retVal & 0xffff) === 0) {
          retVal = player.spendFavoursFor(FAVOUR.LEGALIZE_LEVEL1);
          if (retVal !== 0) {
            messagePos = NO_MESSAGE_POS;
            this.world.setCategoryLevel(ILLEGAL_KIND.GAMBLING, 1);
            message = G.stringTable.getString(TEXT_GROUP.HQ, 0x2d);   // "Lottery has been legalized."
            postGameMessage(MESSAGE_KIND.INFO, messagePos, message);
            return;                                            // the original returns a stale value here
          }
        }
        retVal = this.world.getCategoryLevel(ILLEGAL_KIND.GAMBLING);
        if ((retVal & 0xffff) === 1) {
          retVal = player.spendFavoursFor(FAVOUR.LEGALIZE_LEVEL2);
          if (retVal !== 0) {
            messagePos = NO_MESSAGE_POS;
            this.world.setCategoryLevel(ILLEGAL_KIND.GAMBLING, 2);
            message = G.stringTable.getString(TEXT_GROUP.HQ, 0x2e);   // "Bookmaking has been legalized."
            postGameMessage(MESSAGE_KIND.INFO, messagePos, message);
            return;                                            // the original returns a stale value here
          }
        }
        retVal = this.world.getCategoryLevel(ILLEGAL_KIND.GAMBLING);
        if ((retVal & 0xffff) !== 2) return retVal;
        retVal = player.spendFavoursFor(FAVOUR.LEGALIZE_LEVEL3);
        if (retVal === 0) return retVal;
        messagePos = NO_MESSAGE_POS;
        this.world.setCategoryLevel(ILLEGAL_KIND.GAMBLING, 3);
        message = G.stringTable.getString(TEXT_GROUP.HQ, 0x2f);   // "Gambling has been legalized."
        postGameMessage(MESSAGE_KIND.INFO, messagePos, message);
        return;                                                // the original returns a stale value here
      }
      if (code === BUILDING_COMMAND.BRIBING_INVESTIGATION) {
        retVal = player.spendFavoursFor(FAVOUR.BRIBING_INVESTIGATION);
        if (retVal === 0) return retVal;
        messagePos = NO_MESSAGE_POS;
        message = G.stringTable.getString(TEXT_GROUP.HQ, 0x30);   // "Mayor declares that FBI will start bribing investigations..."
        postGameMessage(MESSAGE_KIND.WARNING, messagePos, message);
        const players = this.world.getCategoryList(WORLD_LIST.PLAYERS);
        let rival: CPlayer | 0 = players.seek(LIST_OP.FIRST, 0);
        retVal = rival;
        if (rival === 0) return retVal;
        for (;;) {
          retVal = rival.isAlive();
          if (retVal !== 0) {
            retVal = rival.cutBribeTotals();
          }
          rival = players.seek(LIST_OP.NEXT, 0);
          retVal = rival;
          if (rival === 0) return retVal;
        }
      }
      if (code !== BUILDING_COMMAND.FBI_SNITCH) return retVal;
      retVal = player.spendFavoursFor(FAVOUR.FBI_SNITCH);
      if (retVal === 0) return retVal;
      retVal = this.world.getLocalPlayer();
      if (retVal !== player) return retVal;
      const units = this.world.getCategoryList(WORLD_LIST.CHARACTERS);
      let unit: CCharacter | 0 = units.seek(LIST_OP.FIRST, 0);
      retVal = unit;
      if (unit === 0) return retVal;
      for (;;) {
        retVal = unit.isAlive();
        if (retVal !== 0) {
          retVal = unit.getUnitType();
          if (retVal !== UNIT_TYPE.COLLECTOR) {
            retVal = unit.getOwner();
            if (retVal === this.owner) {
              retVal = unit.isExposed();
              if (retVal === 0) {
                playGameSound(SOUND.FBI_INFORMS, 0);
                unit.setExposedTime(INFORMANT_EXPOSED_TIME);
                message = G.stringTable.getString(TEXT_GROUP.HQ, 0x31);   // "Snitch at ..."
                retVal = unit.getPosition();
                postGameMessage(MESSAGE_KIND.INFO, retVal, message);
                return;                                        // the original returns a stale value here
              }
            }
          }
        }
        unit = units.seek(LIST_OP.NEXT, 0);
        retVal = unit;
        if (unit === 0) return retVal;
      }
    }

    // Original: sub_416660 at 0x416660
    setSelected(selected: number) {
      this.selected = selected | 0;
      if (this.localRelation !== RELATION.UNSEEN && selected === 1) {
        playGameSound(SOUND.HQ, 0);
      } else if (selected === 1) {
        playGameSound(SOUND.SELECT, 0);
      }
      this.selectionMarkerFrame = 0;
      return;                                                  // the original returns a stale value here
    }

    // Original: sub_4166b0 at 0x4166b0
    getKind() {
      return KIND.HQ;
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
      return STRUCTURE_KIND.HQ;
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
