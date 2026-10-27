// Control that adds a player to the game: creates the player object, its hotel HQ and its first two
// characters (base CControl, factory id 2). Player kind 0 = local human, 1 = AI; the name is a
// NUL-terminated char[0x65].
// Original: vtable 0x4760d0, size 0x78.
// <imports>
import { isNetPlayerStatusNegative } from "./app.ts";
import { CAIPlayer, CCharacter, CControl, CHotelHQ, CLocalPlayer, CPlayer, setClass } from "./classes.ts";
import { cString } from "./crt.ts";
// </imports>
import type { CGameInput, CGameOutput, CWorld } from "./classes.ts";

export class CAddPlayerControl extends CControl {
    // The world is set before any method that reads it runs: by CWorld.issueCommand, or by the packet reader
    // (CGameInput_Packet.readCommand) right after the factory's default constructor.
    declare world: CWorld;
    declare createdPlayerId: number;
    declare createdPlayerKind: number;          // 0 local human, 1 AI
    declare createdPlayerName: string;

    // Original: sub_404091 at 0x404091
    // Factory type id.
    getFactoryId() {
      return 2;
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
      const zf = (localNum & 0xffff) === (this.createdPlayerId & 0xffff);
      const isLocal = zf ? 1 : 0;
      // UNVERIFIED: for the local player with a kind other than 0 or 1, the original uses an uninitialized
      // player pointer below. Ported as 0.
      let player: any = 0;
      if (!zf) {
        let obj: any = new CPlayer();
        const playerId = this.createdPlayerId;
        const gameWorld = this.world;
        const money = gameWorld.getStartingMoney();
        obj = obj.initPlayer(money, gameWorld, playerId);
        player = obj;
        this.world.registerObject(player);
      } else {
        if (this.createdPlayerKind === 0) {
          let obj: any = new CLocalPlayer();
          const playerId = this.createdPlayerId;
          const gameWorld = this.world;
          const money = gameWorld.getStartingMoney();
          obj = obj.initLocalPlayer(money, gameWorld, playerId);
          player = obj;
          this.world.registerObject(player);
        } else if (this.createdPlayerKind === 1) {
          let obj: any = new CAIPlayer();
          const playerId = this.createdPlayerId;
          const gameWorld = this.world;
          const money = gameWorld.getStartingMoney();
          obj = obj.initAIPlayer(money, gameWorld, playerId);
          player = obj;
          this.world.registerObject(player);
        }
        if (!this.world.getLocalPlayer()) {
          if (this.createdPlayerKind === 0) {
            this.world.setLocalPlayer(player);
          }
        }
      }
      const netStatus = isNetPlayerStatusNegative(this.createdPlayerId);
      if ((netStatus & 0xffff) !== 0) {
        this.world.schedulePlayerTimeoutCommand(player);
      }
      if (this.createdPlayerKind === 0) {
        player.setName(this.createdPlayerName);
      } else {
        const randomName = this.world.pickUniqueRandomName(6, 0);
        player.setName(randomName);
      }
      let obj = new CHotelHQ().initHotelHQ(this.world, startPos, player);
      this.world.registerObject(obj);
      let firstUnit = new CCharacter();
      const firstCell = this.world.findFreeRoadCellNearObject(obj);
      firstUnit = firstUnit.initCharacter(this.world, firstCell, 0, player);
      this.world.registerObject(firstUnit);
      let secondUnit = new CCharacter();
      const secondCell = this.world.findFreeRoadCellNearObject(obj);
      secondUnit = secondUnit.initCharacter(this.world, secondCell, 1, player);
      this.world.registerObject(secondUnit);
      if (isLocal !== 0) {
        this.world.markEpisodeLoaded();
      }
      return 1;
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
      this.initFactoryObject();                       // CFactoryObject ctor
      setClass(this, CControl);                // CControl, inlined
      setClass(this, CAddPlayerControl);
      this.createdPlayerId = 0;
      const zero = 0;
      this.createdPlayerKind = zero;
      this.createdPlayerName = "";
      return this;
    }

    // Original: sub_404352 at 0x404352
    /** Constructor (CAddPlayerControl). */
    initAddPlayerControl(id: number, kind: number, name: string): this {
      this.initFactoryObject();                       // CFactoryObject ctor
      setClass(this, CControl);                // CControl, inlined
      setClass(this, CAddPlayerControl);
      this.createdPlayerId = (id << 16) >> 16;
      this.createdPlayerKind = (kind << 24) >> 24;
      this.createdPlayerName = cString(name);
      return this;
    }
}

