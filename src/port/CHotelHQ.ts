// A player's hotel headquarters (base CStaticObject). Its info panel offers the favour-paid actions against
// rivals (FBI raid, investigation, rumour, ...) and category upgrades; losing it eliminates the owner.
// Original: vtable 0x477644, size 0x50; no class derives from it.
// <imports>
import { G } from "../runtime/globals.ts";
import { int16, uint16, ult } from "../runtime/mem.ts";
import { fromDouble, x87Lt } from "../runtime/x87.ts";
import { clearGameHudButton, NO_MESSAGE_POS, playGameSound, postGameMessage, setGameHudButton } from "./app.ts";
import { BUILDING_Y_OFFSET } from "./business/drawing.ts";
import { CObjectActionCommand, CRepairCommand, CStaticObject, INFORMANT_EXPOSED_TIME, setClass } from "./classes.ts";
import { format } from "./crt.ts";
import { favourButtonText } from "./favours.ts";
import { getMinutesPerHour } from "./gameTime.ts";
import { BUILDING_COMMAND, BUILDING_PORTRAIT, HUD_PORTRAIT, HUD_SPRITE, MAP_SPRITE } from "./hudIds.ts";
import { DISTRICT_CLASS, FACTORY_ID, FAVOUR, ILLEGAL_KIND, KIND, LIST_OP, MESSAGE_KIND, RELATION, STRUCTURE_KIND, UNIT_TYPE, WORLD_LIST } from "./ids.ts";
import { randomBelow } from "./random.ts";
import { scheduleAfter } from "./schedule.ts";
import { SOUND } from "./soundIds.ts";
import { TEXT_GROUP } from "./textGroups.ts";
// </imports>
import type { CCharacter, CCityBlock, CCommand, CLocalPlayer, CMapObject, CPlayer, CRecruitCommand, CTileSet, CWorld } from "./classes.ts";

// The 16 hotel names (char* table at 0x4775d0), indexed by hotelNameIndex 0..15.
const HOTEL_NAMES = [
    "Лексингтон Инн", "Хоуторн Инн", "Никита Клаб", "Метрополь", "Карнеги Холл", "Лайон Инн", "Отель Моррис", "Каунти Инн", "Три Туза", "Клуб Двадцати", "Сабмарин Клаб", "Кафе Монмари",
    "Кафе Корлеоне", "Бар Колосимо", "Адонис Бар", "Коттон Бар",
];
// Maximum distance for an action at a cell (double 2.1).
const ACTION_RANGE = 2.1;
// An HQ's hit points (getMaxHitPoints); not from a table.
const HQ_MAX_HIT_POINTS = 1300;
/** Timer event codes of CHotelHQ (onTimerEvent does not read the code). */
const HQ_EVENT = {
    /** The periodic scan. */
    PERIODIC_SCAN: 1,
} as const;

// The legalize favours by the category's current level: the next level costs LEGALIZE_FAVOURS[level].
const LEGALIZE_FAVOURS = [FAVOUR.LEGALIZE_LEVEL1, FAVOUR.LEGALIZE_LEVEL2, FAVOUR.LEGALIZE_LEVEL3];

/** An illegal category the mayor can legalize: its HUD button and its HQ message ids per level 0..2. */
interface LegalizeCategory {
    kind: number;                    // ILLEGAL_KIND
    command: number;                 // BUILDING_COMMAND of the button
    slot: number;                    // HUD button slot
    sprite: number;                  // HUD button sprite
    buttonTexts: number[][];         // [plural, singular] button text per level (favourButtonText)
    announcements: number[];         // the message posted when the level is legalized
}

// The legalizable categories, in the order of the original's code (drawInfoPanel and handleNotification).
const LEGALIZE_CATEGORIES: LegalizeCategory[] = [
    {
        kind: ILLEGAL_KIND.BOOTLEGGING, command: BUILDING_COMMAND.LEGALIZE_BOOTLEGGING, slot: 1, sprite: HUD_SPRITE.BOOTLEGGING,
        buttonTexts: [[5, 6], [7, 8], [9, 0xa]],             // "Ask Mayor to legalize beer" / "... wines" / "... spirits"
        announcements: [0x27, 0x28, 0x29],                   // "Beer has been legalized." / "Wine ..." / "Spirits have ..."
    },
    {
        kind: ILLEGAL_KIND.ENTERTAINMENT, command: BUILDING_COMMAND.LEGALIZE_ENTERTAINMENT, slot: 2, sprite: HUD_SPRITE.ENTERTAINMENT,
        buttonTexts: [[0xb, 0xc], [0xd, 0xe], [0xf, 0x10]],  // "... dirty magazines" / "... peep shows" / "... bordellos"
        announcements: [0x2a, 0x2b, 0x2c],                   // "Porn magazines have been legalized." / "Peep shows ..." / "Bordellos ..."
    },
    {
        kind: ILLEGAL_KIND.GAMBLING, command: BUILDING_COMMAND.LEGALIZE_GAMBLING, slot: 3, sprite: HUD_SPRITE.GAMBLING,
        buttonTexts: [[0x11, 0x12], [0x13, 0x14], [0x15, 0x16]],   // "... lottery" / "... bookmaking" / "... gambling"
        announcements: [0x2d, 0x2e, 0x2f],                   // "Lottery has been legalized." / "Bookmaking ..." / "Gambling ..."
    },
];

// vtable 0x477644
export class CHotelHQ extends CStaticObject {
    // Set by the constructor and never changed: setOwner eliminates the owner instead of replacing it. (The original
    // still NULL-tests it in issueCommand and handleNotification's SET_TRAINING_CENTER.)
    declare owner: CPlayer;
    declare isNameRevealed: number;
    declare currentCommand: CCommand | 0;   // a running recruit or repair
    declare hotelNameIndex: number;

    // Original: sub_4150d2 at 0x4150d2
    // Starts at full HP, schedules the periodic event and joins WORLD_LIST.BUILDINGS (and LOCAL_BUILDINGS when the
    // local player owns it).
    onAddedToWorld() {
      super.onAddedToWorld();
      this.hitPoints = this.getMaxHitPoints() & 0xffff;
      const now = this.world.getGameTimeValue();
      this.world.scheduleEvent(this, HQ_EVENT.PERIODIC_SCAN, now);
      this.currentCommand = 0;
      this.world.addToCategoryList(this, WORLD_LIST.BUILDINGS);
      const localPlayer = this.world.getLocalPlayer();
      if (localPlayer !== this.owner) {
        return;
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
      scheduleAfter(this.world, this, HQ_EVENT.PERIODIC_SCAN, getMinutesPerHour() >>> 0);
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
        // Original bug: the unbounded sprintf can overflow the 0x100-byte stack buffer here; the port formats into a
        // JS string, so nothing is overwritten.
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
        return BUILDING_PORTRAIT.HQ;
      }
      if (this.parentBlock !== 0) {
        const districtClass = this.parentBlock.getDistrictClass();
        if (districtClass === DISTRICT_CLASS.SLUM) {
          return BUILDING_PORTRAIT.SLUM;
        }
        if (districtClass === DISTRICT_CLASS.MIDDLE_CLASS) {
          return BUILDING_PORTRAIT.MIDDLE_CLASS;
        }
        if (districtClass === DISTRICT_CLASS.CENTER) {
          return BUILDING_PORTRAIT.CENTER;
        }
      }
      return BUILDING_PORTRAIT.DEFAULT;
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
      // Original bug: the unbounded sprintf calls below can overflow the 0x100-byte stack buffers; an overflow of the
      // button text buffer would run into the repair text buffer. The port formats into JS strings, so nothing is
      // overwritten.
      for (let i = 0; ult(i, 6); i = (i + 1) | 0) {
        clearGameHudButton(i);
      }
      if (this.currentCommand === 0 && this.world.getLocalPlayer() === this.owner) {
        // ---- the local player owns this HQ and no command is pending ----
        if ((this.world.getLocalPlayer() as CLocalPlayer).hasFavoursFor(FAVOUR.BRIBING_INVESTIGATION)) {
          const line = favourButtonText(FAVOUR.BRIBING_INVESTIGATION, TEXT_GROUP.HQ, 3, 4);   // "Ask Mayor to start bribing investigations"
          setGameHudButton(BUILDING_COMMAND.BRIBING_INVESTIGATION, 0, HUD_SPRITE.MAYOR, line, 0x72);   // 'r'
        }
        // The legalize buttons: a category shows the one for its next level. Later buttons of a category reuse its
        // slot, but at most one level matches.
        for (const category of LEGALIZE_CATEGORIES) {
          for (let level = 0; level < 3; level++) {
            const favour = LEGALIZE_FAVOURS[level];
            if ((this.world.getLocalPlayer() as CLocalPlayer).hasFavoursFor(favour)) {
              if (uint16(this.world.getLegalizationLevel(category.kind)) === level) {
                const [pluralMsg, singularMsg] = category.buttonTexts[level];
                const line = favourButtonText(favour, TEXT_GROUP.HQ, pluralMsg, singularMsg);
                setGameHudButton(category.command, category.slot, category.sprite, line, 0x72);   // 'r'
              }
            }
          }
        }
        if (this.world.getLocalPlayer() === this.owner) {
          const hp = this.getHitPoints();
          const maxHp = this.getMaxHitPoints();
          if (ult(hp, maxHp)) {
            const repairText = format(G.stringTable.getString(TEXT_GROUP.HQ, 0x17));   // "Repair"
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
          // ---- a rival's HQ that the local player has seen ----
          if ((this.world.getLocalPlayer() as CLocalPlayer).hasFavoursFor(FAVOUR.FBI_TALK_TO_BOSS)) {
            if (!this.owner.isFbiRaidActive()) {
              const line = favourButtonText(FAVOUR.FBI_TALK_TO_BOSS, TEXT_GROUP.HQ, 0x19, 0x1a);   // "Ask FBI to "talk" to boss"
              setGameHudButton(BUILDING_COMMAND.FBI_TALK_TO_BOSS, 0, HUD_SPRITE.FBI, line, 0x72);   // 'r'
            }
          }
          if ((this.world.getLocalPlayer() as CLocalPlayer).hasFavoursFor(FAVOUR.INVESTIGATION)) {
            if (!this.owner.isInvestigationActive()) {
              const line = favourButtonText(FAVOUR.INVESTIGATION, TEXT_GROUP.HQ, 0x1b, 0x1c);   // "Ask Mayor to start investigations"
              setGameHudButton(BUILDING_COMMAND.INVESTIGATION, 1, HUD_SPRITE.MAYOR, line, 0x72);   // 'r'
            }
          }
          if ((this.world.getLocalPlayer() as CLocalPlayer).hasFavoursFor(FAVOUR.EVIL_RUMOUR)) {
            if (!this.owner.isRumourActive()) {
              const line = favourButtonText(FAVOUR.EVIL_RUMOUR, TEXT_GROUP.HQ, 0x1d, 0x1e);   // "Ask Mayor to start an evil rumour"
              setGameHudButton(BUILDING_COMMAND.EVIL_RUMOUR, 2, HUD_SPRITE.MAYOR, line, 0x72);   // 'r'
            }
          }
          if ((this.world.getLocalPlayer() as CLocalPlayer).hasFavoursFor(FAVOUR.SNITCH_RUMOUR)) {
            const line = favourButtonText(FAVOUR.SNITCH_RUMOUR, TEXT_GROUP.HQ, 0x1f, 0x20);   // "Ask Mayor to start a snitch rumour"
            setGameHudButton(BUILDING_COMMAND.SNITCH_RUMOUR, 3, HUD_SPRITE.MAYOR, line, 0x72);   // 'r'
          }
          if ((this.world.getLocalPlayer() as CLocalPlayer).hasFavoursFor(FAVOUR.ANNOUNCE_DEATH)) {
            const line = favourButtonText(FAVOUR.ANNOUNCE_DEATH, TEXT_GROUP.HQ, 0x21, 0x22);   // "Ask Mayor to announce player death"
            setGameHudButton(BUILDING_COMMAND.ANNOUNCE_DEATH, 4, HUD_SPRITE.MAYOR, line, 0x72);   // 'r'
          }
          if ((this.world.getLocalPlayer() as CLocalPlayer).hasFavoursFor(FAVOUR.FBI_SNITCH)) {
            const line = favourButtonText(FAVOUR.FBI_SNITCH, TEXT_GROUP.HQ, 0x23, 0x24);   // "Ask FBI for snitch"
            setGameHudButton(BUILDING_COMMAND.FBI_SNITCH, 5, HUD_SPRITE.FBI, line, 0x72);   // 'r'
          }
        }
      }
      const spriteId = this.getSpriteId();
      return surface.drawSprite(int16(spriteId), HUD_PORTRAIT.X, HUD_PORTRAIT.Y, -1);
    }

    // Original: sub_415d24 at 0x415d24
    // A clicked HUD button (BUILDING_COMMAND id, read as int16). REPAIR starts a repair command; the panel's other
    // commands are wrapped in a CObjectActionCommand, so that they run in step in network games, and come back
    // unchanged as handleNotification(commandId, issuing player).
    issueCommand(commandId: number) {
      const owner = this.owner as CPlayer | 0;
      if (!owner) {
        return;
      }
      const alive = owner.isAlive();
      if (!alive) {
        return;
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
    }

    // Original: sub_415de0 at 0x415de0
    drawSprite(tileDrawer: CTileSet, x: number, y: number) {
      const spriteId = this.getSpriteId();
      return tileDrawer.drawSprite(int16(spriteId), x, y, -1);
    }

    // Original: sub_415e07 at 0x415e07
    // Draws the ground sprite, then the HQ overlay for relations 0..2 (MAP_SPRITE.HQ_BROWNOUT while the block's
    // brownout runs). animate is not read.
    draw(tileDrawer: CTileSet, x: number, y: number, blockSpriteArg: number, animate: number) {
      const parent = this.parentBlock as CCityBlock;
      const cellSprite = parent.getCellSpriteIndex(blockSpriteArg);
      const result = tileDrawer.drawSprite(int16(cellSprite), x, y, -1);
      if (this.localRelation === RELATION.SELF) {
        if ((this.parentBlock as CCityBlock).isBrownoutOver()) {
          return tileDrawer.drawSprite(MAP_SPRITE.HQ_OWN, x, (y + BUILDING_Y_OFFSET) | 0, -1);
        }
      } else {
        const relation = this.localRelation;
        if (relation === RELATION.ENEMY) {
          if ((this.parentBlock as CCityBlock).isBrownoutOver()) {
            return tileDrawer.drawSprite(MAP_SPRITE.HQ_ENEMY, x, (y + BUILDING_Y_OFFSET) | 0, -1);
          }
        } else {
          if (relation !== RELATION.ALLY) {
            return result;
          }
          if ((this.parentBlock as CCityBlock).isBrownoutOver()) {
            return tileDrawer.drawSprite(MAP_SPRITE.HQ_ALLY, x, (y + BUILDING_Y_OFFSET) | 0, -1);
          }
        }
      }
      return tileDrawer.drawSprite(MAP_SPRITE.HQ_BROWNOUT, x, (y + BUILDING_Y_OFFSET) | 0, -1);
    }

    // Original: sub_415ed7 at 0x415ed7
    // Returns 1 when the object at the cell is closer than 2.1, else 0 (also for NaN).
    isInRangeOfCell(cellPos: number) {
      const objectId = this.world.getCellObjectId(cellPos);
      const target = this.world.getObjectById(objectId) as CStaticObject;
      const distance = this.getDistanceTo(target);
      // the float32 distance is loaded exactly
      return x87Lt(fromDouble(distance), fromDouble(ACTION_RANGE)) ? 1 : 0;
    }

    // Original: sub_415f20 at 0x415f20
    // killer is not read.
    onDestroyed(killer: CMapObject | 0): number {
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
        // Original bug: the unbounded sprintf can overflow the 0x100-byte stack buffer here; the port formats into a
        // JS string, so nothing is overwritten.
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
    // Runs a HUD command that issueCommand sent through a CObjectActionCommand. eventCode (the BUILDING_COMMAND id) is
    // read as a 16-bit value; sender is the acting player. The original returns whatever its last call returned; the
    // only caller (CObjectActionCommand) ignores it, so nothing is returned here.
    handleNotification(eventCode: number, sender: CPlayer | 0) {
      const code = eventCode & 0xffff;
      // The original uses the sender without a NULL test.
      const player = sender as CPlayer;
      if (code === BUILDING_COMMAND.CANCEL_RECRUIT) {
        const command = this.currentCommand;
        if (command !== 0 && (command.getFactoryId() & 0xff) === FACTORY_ID.RECRUIT) {
          (this.currentCommand as CCommand).cancelCommand();
          this.currentCommand = 0;
          return;
        }
        // not a running recruit command: falls through the remaining tests (none matches)
      }
      if (code === BUILDING_COMMAND.SET_TRAINING_CENTER) {
        if ((this.owner as CPlayer | 0) !== 0) {   // never 0 (tested anyway)
          this.owner.setRecruitBase(this);
        }
        return;
      }
      if (code === BUILDING_COMMAND.FBI_TALK_TO_BOSS) {
        if (this.owner.isFbiRaidActive() === 0 && player.spendFavoursFor(FAVOUR.FBI_TALK_TO_BOSS) !== 0) {
          this.owner.startFbiRaid();
        }
        return;
      }
      if (code === BUILDING_COMMAND.INVESTIGATION) {
        if (this.owner.isInvestigationActive() === 0 && player.spendFavoursFor(FAVOUR.INVESTIGATION) !== 0) {
          this.owner.startInvestigation();
        }
        return;
      }
      if (code === BUILDING_COMMAND.EVIL_RUMOUR) {
        if (this.owner.isRumourActive() === 0 && player.spendFavoursFor(FAVOUR.EVIL_RUMOUR) !== 0) {
          this.owner.startBlackmailRumour();
        }
        return;
      }
      if (code === BUILDING_COMMAND.SNITCH_RUMOUR) {
        if (player.spendFavoursFor(FAVOUR.SNITCH_RUMOUR) !== 0) {
          this.owner.exposeAsSnitch();
        }
        return;
      }
      if (code === BUILDING_COMMAND.ANNOUNCE_DEATH) {
        if (player.spendFavoursFor(FAVOUR.ANNOUNCE_DEATH) !== 0) {
          this.owner.announceDeath();
        }
        return;
      }
      if (code === BUILDING_COMMAND.LEGALIZE_BOOTLEGGING) {
        this.legalizeNextLevel(player, LEGALIZE_CATEGORIES[0]);
        return;
      }
      if (code === BUILDING_COMMAND.LEGALIZE_ENTERTAINMENT) {
        this.legalizeNextLevel(player, LEGALIZE_CATEGORIES[1]);
        return;
      }
      if (code === BUILDING_COMMAND.LEGALIZE_GAMBLING) {
        this.legalizeNextLevel(player, LEGALIZE_CATEGORIES[2]);
        return;
      }
      if (code === BUILDING_COMMAND.BRIBING_INVESTIGATION) {
        if (player.spendFavoursFor(FAVOUR.BRIBING_INVESTIGATION) === 0) {
          return;
        }
        const message = G.stringTable.getString(TEXT_GROUP.HQ, 0x30);   // "Mayor declares that FBI will start bribing investigations..."
        postGameMessage(MESSAGE_KIND.WARNING, NO_MESSAGE_POS, message);
        const players = this.world.getCategoryList(WORLD_LIST.PLAYERS);
        let rival: CPlayer | 0 = players.seek(LIST_OP.FIRST, 0);
        while (rival !== 0) {
          if (rival.isAlive() !== 0) {
            rival.cutBribeTotals();
          }
          rival = players.seek(LIST_OP.NEXT, 0);
        }
        return;
      }
      if (code !== BUILDING_COMMAND.FBI_SNITCH) {
        return;
      }
      // FBI_SNITCH: exposes the first unexposed living gangster (not a money collector) of this HQ's owner, but only
      // when the local player bought it.
      if (player.spendFavoursFor(FAVOUR.FBI_SNITCH) === 0) {
        return;
      }
      if (this.world.getLocalPlayer() !== player) {
        return;
      }
      const units = this.world.getCategoryList(WORLD_LIST.CHARACTERS);
      let unit: CCharacter | 0 = units.seek(LIST_OP.FIRST, 0);
      while (unit !== 0) {
        if (unit.isAlive() !== 0 && unit.getUnitType() !== UNIT_TYPE.COLLECTOR && unit.getOwner() === this.owner &&
            unit.isExposed() === 0) {
          playGameSound(SOUND.FBI_INFORMS, 0);
          unit.setExposedTime(INFORMANT_EXPOSED_TIME);
          const message = G.stringTable.getString(TEXT_GROUP.HQ, 0x31);   // "Snitch at ..."
          postGameMessage(MESSAGE_KIND.INFO, unit.getPosition(), message);
          return;
        }
        unit = units.seek(LIST_OP.NEXT, 0);
      }
    }

    // Helper (not an original function): a LEGALIZE_* command of handleNotification, the same code for each of
    // the three categories. Legalizes the category's next level (0 → 1 → 2 → 3) if the sender can pay its
    // LEGALIZE_FAVOURS entry, and announces it. The original tests the levels in order, reading the level again
    // before each test.
    legalizeNextLevel(player: CPlayer, category: LegalizeCategory) {
      for (let level = 0; level < 3; level++) {
        if ((this.world.getLegalizationLevel(category.kind) & 0xffff) === level &&
            player.spendFavoursFor(LEGALIZE_FAVOURS[level]) !== 0) {
          this.world.setLegalizationLevel(category.kind, level + 1);
          const message = G.stringTable.getString(TEXT_GROUP.HQ, category.announcements[level]);
          postGameMessage(MESSAGE_KIND.INFO, NO_MESSAGE_POS, message);
          return;
        }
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
      return HQ_MAX_HIT_POINTS;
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
      this.initStaticObject(world, packedPos);
      setClass(this, CHotelHQ);
      this.auxFlag = 1;                       // written, never read (getAuxFlag has no caller)
      this.owner = ownerPlayer;
      this.isNameRevealed = 0;
      const nameIndex = randomBelow(0x10);
      this.hotelNameIndex = int16(nameIndex);
      return this;
    }
}
