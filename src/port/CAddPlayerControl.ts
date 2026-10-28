// Control that adds a player to the game: creates the player object, its hotel HQ and its first two
// characters (base CControl, factory id 2). The player kind is a PLAYER_KIND; the name is a NUL-terminated
// char[0x65].
// Original: vtable 0x4760d0, size 0x78.
// <imports>
import { int16, int8 } from "../runtime/mem.ts";
import { isNetPlayerDemo } from "./app.ts";
import { CAIPlayer, CCharacter, CControl, CHotelHQ, CLocalPlayer, CPlayer, NAME_KIND, setClass } from "./classes.ts";
import { cString } from "./crt.ts";
import { FACTORY_ID, UNIT_TYPE } from "./ids.ts";
// </imports>
import type { CGameInput, CGameOutput, CWorld } from "./classes.ts";

/** createdPlayerKind: what the player of this machine becomes (players of other machines are plain CPlayers). */
export const PLAYER_KIND = {
    /** The human at this machine: a CLocalPlayer. */
    LOCAL_HUMAN: 0,
    /** A computer player: a CAIPlayer. */
    AI: 1,
} as const;

export class CAddPlayerControl extends CControl {
    // The world is set before any method that reads it runs: by CWorld.issueCommand, or by the packet reader
    // (CGameInput_Packet.readCommand) right after the factory's default constructor.
    declare world: CWorld;
    declare createdPlayerId: number;
    declare createdPlayerKind: number;          // PLAYER_KIND
    declare createdPlayerName: string;

    // Original: sub_404091 at 0x404091
    getFactoryId() {
      return FACTORY_ID.ADD_PLAYER;
    }

    // Original: sub_404098 at 0x404098
    // Execute. eventCode is never read. Players other than the local machine's own become plain CPlayer
    // objects.
    onTimerEvent(eventCode: number) {
      const startPos = this.world.pickFreeStartPosition();
      if (startPos === null) {
        return 1;
      }
      const localNum = this.world.getLocalPlayerNumber();
      const isLocal = (localNum & 0xffff) === (this.createdPlayerId & 0xffff);
      // Original bug: for the local player with a kind other than 0 or 1, the original uses an uninitialised
      // player pointer below; the port uses 0.
      const player = this.createPlayerObject(isLocal);
      const newPlayer = player as CPlayer;   // 0 only in the original-bug case above
      const netStatus = isNetPlayerDemo(this.createdPlayerId);
      if ((netStatus & 0xffff) !== 0) {
        this.world.schedulePlayerTimeoutCommand(newPlayer);
      }
      if (this.createdPlayerKind === PLAYER_KIND.LOCAL_HUMAN) {
        newPlayer.setName(this.createdPlayerName);
      } else {
        const randomName = this.world.pickUniqueRandomName(NAME_KIND.BOSS, 0) as string;   // a boss name is always found
        newPlayer.setName(randomName);
      }
      this.createStartingHqAndUnits(startPos, newPlayer);
      if (isLocal) {
        this.world.markEpisodeLoaded();
      }
      return 1;
    }

    // Part of onTimerEvent here and in CAddEpisodePlayerControl (the original has a copy in each). A player of
    // another machine becomes a plain CPlayer; this machine's player a CLocalPlayer (PLAYER_KIND.LOCAL_HUMAN) or a
    // CAIPlayer (PLAYER_KIND.AI), and a CLocalPlayer becomes the world's local player if there is none yet.
    /** Creates and registers the player object for createdPlayerId and createdPlayerKind; 0 for another kind. */
    createPlayerObject(isLocal: boolean): CPlayer | 0 {
      let player: CPlayer | 0 = 0;
      if (!isLocal) {
        const obj = new CPlayer();
        const playerId = this.createdPlayerId;
        const gameWorld = this.world;
        const money = gameWorld.getStartingMoney();
        player = obj.initPlayer(money, gameWorld, playerId);
        this.world.registerObject(player);
      } else {
        if (this.createdPlayerKind === PLAYER_KIND.LOCAL_HUMAN) {
          const obj = new CLocalPlayer();
          const playerId = this.createdPlayerId;
          const gameWorld = this.world;
          const money = gameWorld.getStartingMoney();
          player = obj.initLocalPlayer(money, gameWorld, playerId);
          this.world.registerObject(player);
        } else if (this.createdPlayerKind === PLAYER_KIND.AI) {
          const obj = new CAIPlayer();
          const playerId = this.createdPlayerId;
          const gameWorld = this.world;
          const money = gameWorld.getStartingMoney();
          player = obj.initAIPlayer(money, gameWorld, playerId);
          this.world.registerObject(player);
        }
        if (!this.world.getLocalPlayer()) {
          if (this.createdPlayerKind === PLAYER_KIND.LOCAL_HUMAN) {
            this.world.setLocalPlayer(player as CLocalPlayer);   // LOCAL_HUMAN made a CLocalPlayer above
          }
        }
      }
      return player;
    }

    // Part of onTimerEvent here and in CAddEpisodePlayerControl (the original has a copy in each).
    /** Creates the player's hotel HQ at the start position, and a thug and a pistol man on roads near it. */
    createStartingHqAndUnits(startPos: number, newPlayer: CPlayer) {
      const hq = new CHotelHQ().initHotelHQ(this.world, startPos, newPlayer);
      this.world.registerObject(hq);
      let firstUnit = new CCharacter();
      const firstCell = this.world.findFreeRoadCellNearObject(hq);
      firstUnit = firstUnit.initCharacter(this.world, firstCell, UNIT_TYPE.THUG, newPlayer);
      this.world.registerObject(firstUnit);
      let secondUnit = new CCharacter();
      const secondCell = this.world.findFreeRoadCellNearObject(hq);
      secondUnit = secondUnit.initCharacter(this.world, secondCell, UNIT_TYPE.PISTOL_MAN, newPlayer);
      this.world.registerObject(secondUnit);
    }

    // Original: sub_4042c6 at 0x4042c6
    // Serializes the control: player id (int16), kind (int8), name.
    writeToStream(stream: CGameOutput) {
      stream.writeInt16(this.createdPlayerId);
      stream.writeInt8(this.createdPlayerKind);
      return stream.writeString(this.createdPlayerName);
    }

    // Original: sub_4042f5 at 0x4042f5
    // Deserializes the control (see writeToStream).
    readFromStream(stream: CGameInput) {
      this.createdPlayerId = stream.readInt16();
      this.createdPlayerKind = stream.readInt8();
      this.createdPlayerName = stream.readString();
    }

    // Original: sub_404326 at 0x404326
    /** Default constructor (CAddPlayerControl). */
    initAddPlayerControlDefault(): this {
      this.initFactoryObject();
      setClass(this, CControl);                // the CControl constructor, inlined
      setClass(this, CAddPlayerControl);
      this.createdPlayerId = 0;
      this.createdPlayerKind = 0;
      this.createdPlayerName = "";
      return this;
    }

    // Original: sub_404352 at 0x404352
    /** Constructor (CAddPlayerControl). */
    initAddPlayerControl(id: number, kind: number, name: string): this {
      this.initFactoryObject();
      setClass(this, CControl);                // the CControl constructor, inlined
      setClass(this, CAddPlayerControl);
      this.createdPlayerId = int16(id);
      this.createdPlayerKind = int8(kind);
      this.createdPlayerName = cString(name);
      return this;
    }
}

