// Game classes, one per original vtable, each in its own file. Import classes (and anything else defined in a
// class file) from here, never from the class file directly: the exports below are listed base-first, and ES
// module evaluation follows this order, so a base class is always defined before a class that extends it.
// An object's class is set by its constructor with setClass, as C++ constructors and destructors set the vtable.
// (src/port_main.ts gives the overall architecture and the frame / tick flow.)
//
// ---- Class map (indentation = extends) ----
// CGameObject: anything the world tracks: onTimerEvent for scheduled events, and an id in CWorld's object table once
//   registered (registerObject; map objects and players are, commands, controls and CTurnSyncTimer never are).
//   CMapObject: on the map: owner, hit points, selection, attack.
//     CStaticObject: fixed to a cell: CRoad (CRoad_S), CEmptyLot (_G, _I, Sprite), CBusinessBuilding, CHotelHQ (a
//       player's HQ), CPoliceStation, CResidentialBuilding (2), CFootprintObject (dead code), CBlockBase →
//       CCityBlock (a city block of cells).
//     CMobileObject: moves between cells: CCharacter (gangster units; CCadillac, the car), CCop (never
//       spawned: dead code), CPoliceCar.
//   CPlayer: cash, economy, bribes and favours, relations; CLocalPlayer (the human here), CAIPlayer.
//   CFactoryObject: objects that CWorld.issueCommand runs or schedules and that travel in network / file streams,
//     created from their factory id by objectFactory.ts.
//     CCommand: player orders (C*Command), e.g. CMovementCommand → CUnitOrderCommand → CExtortCommand, ... How a
//       command is issued, run and deleted: the CCommand.ts header; finishCommand is also the arrival hook of the
//       CMovementCommand family (its header, with the cancelCommand quirk).
//     CControl: game setup and turn sync (C*Control): map setup and chunks, add / join player, start game, turns.
//   CTurnSyncTimer: the world's turn timer: turn sync, relaying received commands, victory checks, the delete queue.
// CWorld (root class): the game world: map grid, object table, category lists, scheduler, players, episodes.
// CVictoryCondition: episode goals (C*Condition), checked by CWorld.checkVictoryConditionsAndEndEpisode.
// Screens (each a CApp field, 0 = not open): CMainMenuScreen, CCreditsScreen, CPreferencesScreen, CLicenceScreen,
//   CScenarioScreen, CNewGameScreen, CJoinGameScreen, CStartNetScreen, CGameEndScreen, CVideoPlayer and the
//   in-game CGameScreen (its parts are functions in gameScreen/). Windows: CInfoWindow (message box, also used by
//   the menu and network screens); in-game CAllyWindow, CMessageSendWindow, CRankWindow, CMoneyWindow. (The
//   in-game help window is not ported.)
//   Widgets: CTextWidgetBase → CTextWidget, CScrollBar; CHudButton; CMsgLog.
// App and resources: CApp (the application object, G.app; its message handlers, sound slots and session code are
//   functions in application/), CAppConfig, CAppStats, CTileSet / CTile (sprites of Chicago.tile), CStringTable
//   (game text), CSoundSlot, CCDAudio.
// Infrastructure:
//   lists      CRefItem: base of list records (most small records extend it); CList: doubly linked list of
//              CListNode with a cursor; CObList: list of object pointers (CObjectRef); list wrappers such as
//              CGameList, CServerList, CMapList, CGameSetupPlayerList; CGameTimeValue: a 32-bit game time member.
//   scheduler  CScheduler (one bucket per game minute) → CCoarseScheduler (10-minute buckets, never built: see
//              CWorld.initTablesAndTimer; it keeps using its base's cursor fields), their CSchedulerBucket
//              / CCoarseSchedulerBucket lists of CScheduledEvent (target, time, code).
//   streams    CGameInput (_Packet; _File and _Text are dead code), CGameOutput (_Text): commands as text.
//   packets    CPacket → CPacketAck; CDatagram, CNetAddress, CGameSessionInfo, ... (CRefItem records).
//   comm       network play: the list servers (CCListCommunication), the lobby chat
//              (CStartNetScreen, NET_PORT.LOBBY) and game traffic (CCUDPGameCommunication, CCUDPGameServerComm,
//              NET_PORT.GAME). The network map and the turn model are in the CGameCommunication.ts header. The code
//              is ported; the OS calls under it (sockets, mutexes, threads) are not, so none of it runs in the browser
//              and the replays check none of this code: compare a change here with the original.
//              The relay server (CRelayGame, CRelayPlayer, CTcpClientConnection, relayServer.ts) is dead code: only
//              its two pools are built at boot (host/winmain.ts); nothing calls the rest.
// Structs (structs.ts): Rect, Point, WinMsg, WndClass, SockAddrIn. Files: TextFile, BinaryFile (gameFiles.ts).
//
// ---- Conventions for modifying the code ----
// Faithfulness: the game logic must stay identical to the original; the replays below check it.
// Construction: `new X()` only creates the object with every field of X set to its zero value, base class first. The
//   ported C++ constructor is a method, `initX(...)`, so objects are made with `new X().initX(...)`. Like the
//   original, it typically calls the base class's constructor first (CRoad.initRoad calls initStaticObject), then
//   setClass(this, X), then sets fields, and returns this. Why not real constructors: embedded objects and array
//   elements already exist and are constructed in place (`this.config.initAppConfig()`, crtVecCtor); each level sets
//   the class itself, so during a base constructor the object is of the base class, as in C++; and some classes have
//   several constructors (CWorld.initHostWorld / initJoiningWorld / initSinglePlayerWorld). crtOperatorDelete stays
//   where the original deletes; it frees nothing. `new` cannot fail here, so the original's NULL tests of a new object
//   are not ported. Every constructor method returns this, so its JSDoc does not say so; the summary reads
//   `Constructor (X).` or `Constructor (X): what it sets up.` (`Default constructor (X)` for the argument-less one the
//   factories use, `Element constructor (X)` for one a vector constructor runs on each array element). A destructor
//   reads `Destructor (X): ...` when it does not free the object. One that takes a flags argument and frees the object
//   when bit 0 is set reads `Deleting destructor (X)`, `Scalar deleting destructor (X)` or, when a vector destructor
//   runs it on each array element, `Element destructor (X)`; it returns this, which its JSDoc does not repeat.
// Fields: a class lists its own fields with their zero values (`foo = 0;`, `items = new CList();`). A field's comment
//   starts with its byte offset in the original's object, then its C type unless that is a 32-bit int or a pointer:
//   `palette = 0;   // +0x08 int16, only zeroed by the constructor`. Field order is state: it is the objects' property
//   order, which the replay digest walks, so never reorder, add or remove a field; only the replays check this.
//   Renaming a field is safe if every use changes with it: the digest hashes the values in key order, not the names
//   (only a key named "vtable" is skipped). A field holding a plain object ({ ... }) is not walked: the digest hashes
//   it as a host object, so its contents are never compared (runtime/globals.ts header).
//   A subclass may re-`declare` a base field to narrow its type (CPlayer's `world: CWorld`, CHotelHQ's
//   `owner: CPlayer`); it must stay `declare`, because a plain field would overwrite the base's value.
// NULL is 0: a pointer that can be NULL is typed `X | 0`; the target style tests it with `!== 0`, but truthiness
//   tests (`if (screen)`) also occur, where the port follows the decompiler output it was made from (the binary does
//   not tell `if (p)` from `p != 0`). A field set by every constructor and never cleared has a non-zero type and the
//   initial value NULL (runtime/mem.ts). Where the original uses a pointer without a NULL test, the port casts at the
//   point of use: `(this.foo as Foo).bar()`.
// null is not a game value. Where the original returns 1 or 0 and stores its result through a pointer argument,
//   the port returns the result, or null for "none" (CWorld.findDetourWaypoint, CWorld.pickFreeStartPosition, the
//   CDatagram read* methods).
// Flags: a predicate (isX, hasX, canX, ...) or a success result returns the original's int 1 or 0, typed `0 | 1`
//   (CMapObject.isAlive, CWorld.isCellInMapBounds, the screens' openScreen). Test it as a truth value:
//   `if (unit.isAlive())`, `if (!world.isCellInMapBounds(pos))`. `=== 0` / `!== 0` remain for counts, ids, pointers
//   and other numbers, and where the comparison is itself the value (`loaded !== 0 ? 1 : 0`,
//   `fire = isUnsignedLess(due, now) !== 0`). A field that such a predicate returns is typed `0 | 1` too when every
//   write to it is 0 or 1 (CWorld.gameRunning, CWorld.isGameRunning); other 0/1 fields are still typed number. A
//   predicate that returns a field or a table value typed number stays `number` (CMapObject.isSelected, whose setter
//   stores `selected | 0`; CCharacter.canFireFromCar); a few helpers of the port return a boolean
//   (CMapObject.isOwnedByLocalPlayer).
// Virtual and direct calls: `this.m(...)` is a virtual call (through the vtable in the original).
//   `X.prototype.m.call(this, ...)` ports a direct call of X's method, which a subclass override must not replace:
//   in a constructor or destructor, where C++ calls the class's own methods (CCharacter.initCharacter,
//   CBusinessBuilding.initBusinessBuilding, the stop calls of the CCUDP* destructors), and where the original
//   calls a base method directly, skipping the classes in between (CCharacter and CCop call
//   CGameObject.onRemovedFromWorld, not CMapObject's; CResidentialBuilding2 calls CMapObject.onAddedToWorld). Do
//   not turn these into `this.m()` or `super.m()`. Some direct calls target a method that nothing overrides
//   (CCommand.allocArgLists, CPlayer.setBribeShare); they behave as `this.m()` would.
// "Original: sub_xxxxxx at 0xADDR" before a function or method names the function of Capone.exe it ports; a class
//   header gives the original vtable and size. Keep these lines. Code without one is a piece split from an original
//   function (winMainBegin / winMainPump / winMainEnd are WinMain split up for the host) or a helper of the port.
//   Where its JSDoc says which, the summary says what the code does and the last paragraph gives the provenance in
//   one fixed form: `Split from: X (sub_xxxxxx).` for a piece of the original function X (`Split from: X (sub_a) and
//   Y (sub_b), which each have a copy.` for code the original repeats), with any detail (a block address, a part
//   number, the piece it comes by way of) in the same paragraph; `Helper (not an original function).` for code of
//   the port's own, optionally followed by one sentence. A split piece or helper method that only its own class calls
//   is `private`, or `protected` when subclasses call it (CCommand's argument list access,
//   CAddPlayerControl.createPlayerObject); the others are public.
// Doc comments: a function or method has one descriptive comment, right after its "Original:" line (which stays a
//   `//` line, first). The target form is a JSDoc: the summary sentence, then, after a blank ` *` line, the details,
//   port notes and cross-references, if any. IDE hovers show only the JSDoc, so never put a `//` paragraph next to
//   one: what a caller must know (it never returns, it returns the last match) belongs in the JSDoc. Functions
//   nested in a body have at most a `//` comment, and many functions and methods, mostly small ones (a getter or
//   setter, a constant result, a member of a group with a note), have none. A `//` note on a group of methods
//   (CCommand's argument list access, CGameObject's save chain) stands above the group, followed by a blank line.
//   `//` comments inside a body explain the code next to them. File headers and class headers are `//` comments,
//   except for a few small struct-like classes whose header is a JSDoc (structs.ts, ScenarioText, X87,
//   CMapSetupControl's records, ...).
// Port notes: a comment starting with one of these four tags marks a place where a reader may trip. Keep them when
//   changing the code; grep for the tag to find them all. The first three mark places where the port is not simply
//   the original; the fourth, where it is exactly the original although that looks wrong.
//   `Original bug:` the original misbehaves here: a buffer overflow, a read or write outside an array or object, a
//     read of an uninitialised or freed value, a call through NULL. The note says what the port does instead (it
//     usually stops at the buffer end, uses 0 or throws) and whether the difference can be observed; mostly no
//     shipped data or caller reaches it.
//   `Divergence:` the port deliberately behaves differently because the original's value has no JS equivalent (a
//     heap address, the stale upper bits of a register) or the host works differently. The note says when, if ever,
//     the difference shows.
//   `Assumption:` a value or behaviour chosen without evidence from Capone.EXE: host details (font metrics, the
//     exact result of a Windows call) or a case the game never exercises.
//   `Original quirk:` the port does what the original does, and that looks like a slip: a call that has no effect
//     (CGameList and CServerList re-sorting), a field that is never read (the player of CNetIncomeCondition), a
//     command that never finishes (CSetAllianceCommand). The note says what happens and what it affects, so that
//     nobody "fixes" it; unlike an `Original bug:` there is no undefined behaviour for the port to replace.
// Unread results: where the original leaves a value in EAX that no caller reads (a stale register, the last
//   callee's result), the port returns nothing (`void`, a bare `return;`) and says nothing about it; such returns
//   carry no comment and no Divergence note.
// Integer semantics: values are int32 (`| 0`). runtime/mem.ts has the C-width helpers: int16 / uint16 / int8 /
//   uint8 truncate as a store and reload does, highInt16 / setLo16 / pack16 read and write the 16-bit halves of a
//   dword, ult / ugt / ... compare unsigned, idiv32 / irem32 divide (and fault) like x86. Do not drop a truncation
//   unless a typed-array store repeats it. A packed x | y << 16 map point is read and written through world/pos.ts,
//   the same helpers named for x and y (posX, posY, packPos, withPosX, ...).
// Floats: an arithmetic step of the original's x87 code goes through runtime/x87.ts (fromInt32, add, mul, sqrt,
//   toFloat32, ...), which models each x87 step at 64-bit-significand precision; JS doubles give different results.
//   Compares and conversions of values already in memory are plain JS, which gives the same result: `a < b`,
//   crtFtolOf(x), and Math.fround(x), the one rounding of an x87 store. A NaN needs care, since `!(a < b)` is not
//   `a >= b`: a test either gets the result the original gets on a NaN, or its operands cannot be NaN. A table read
//   past its end is undefined, which plain JS and fromDouble treat differently: undefined is not a NaN.
// Named constants: ids.ts (KIND, UNIT_TYPE, FACTORY_ID, WORLD_LIST, ...), soundIds.ts (SOUND in the game,
//   MENU_SOUND in the menus) and textGroups.ts (TEXT_GROUP for CStringTable.getString). A timer event code is
//   named in the file of the class that handles it, in an object `X_EVENT = { NAME: N, ... }`: module-local
//   (BUSINESS_EVENT, HQ_EVENT, ...), or exported (FACTORY_EVENT, CHARACTER_EVENT, ...) when other files schedule
//   it. A constant only names the original number.
// Divisions: the last argument of idiv32 / irem32 is the address of the original's div instruction; it is used
//   only in the DivideError message (runtime/mem.ts).
// Imports: in port/ and dev/ files, the imports sit between `// <imports>` and `// </imports>` lines (the markers come
//   from the tool that once rewrote these blocks; keep them and add new imports inside, roughly in path order, which
//   nothing enforces). `import type` lines may sit inside the block or follow the closing marker. Most files
//   without imports, and most host/ and runtime/ files, have no markers; a few have an empty pair or (host/winmain.ts)
//   markers of their own.
// Helper folders: the subfolders of port/ (character/, business/, world/, gameScreen/, ...) hold functions that a
//   class file imports, and most of them import values from classes.ts back. Inside that cycle a module-level use of
//   a classes.ts value (say, a table built from a constant of a class file) would read it before it is initialised;
//   use such values only inside function bodies.
//   A class file with a method that calls a function of the same name in another module imports that module as a
//   namespace, so that inside the class a bare name never refers to the module function: `import * as combat
//   from "./character/combat.ts"`, then `combat.adjustHitPoints(this, delta, source)`. Every value the file imports
//   from that module goes through the namespace (its `import type` lines stay); other modules stay named imports.
//   The namespace is the module's file name (combat, mapView, sound for application/sound.ts, audio for
//   host/audio.ts), except selectionOps for gameScreen/selection.ts in CGameScreen.ts, which has a local named
//   selection. Functions of class files still come through classes.ts by name: CPoliceArrestCommand and
//   CPoliceRaidCommand each have a findNearestPoliceStation method that calls the function of that name.
// Safety net: test/replay.mjs plays the scenarios in test/scenarios headless and compares frames, audio and
//   game-state checkpoints with test/golden. The replays must match the behaviour of the reference implementation,
//   the earlier address-named port (sub_XXXXXX functions, data_XXXXXX globals) this code was converted from, which
//   is not in this repo (some goldens were re-recorded from the port after equivalence was checked; frame pictures
//   may differ, and --logic skips the frame hashes, picture and HTML layer), so a FAIL means the game now behaves
//   differently. A deliberate gameplay change fails every scenario that reaches it, often at a state checkpoint long
//   before anything is drawn: check that the failures are the expected ones, then re-record only those scenarios by
//   name (`node test/replay.mjs crime --record`, see the replay.mjs header) and run all of them again. The network
//   code is not covered (see comm above). Before committing run
//   `npx tsc -p .`, `node test/replay.mjs`, and `npm run build && node test/replay.mjs --dist`.
export function setClass(obj: object, cls: abstract new (...args: unknown[]) => unknown): void { Object.setPrototypeOf(obj, cls.prototype); }

export * from "./structs.ts";
export * from "./CGameObject.ts";
export * from "./CMapObject.ts";
export * from "./CStaticObject.ts";
export * from "./CResidentialBuilding.ts";
export * from "./CObList.ts";
export * from "./CFactoryObject.ts";
export * from "./CControl.ts";
export * from "./CMapStartPointChunkControl.ts";
export * from "./CTurnAckControl.ts";
export * from "./CTurnBeginControl.ts";
export * from "./CGameInput.ts";
export * from "./CGameInput_Packet.ts";
export * from "./CGameOutput.ts";
export * from "./CGameOutput_Text.ts";
export * from "./CTextWidgetBase.ts";
export * from "./CTextWidget.ts";
export * from "./CScrollBar.ts";
export * from "./CHotelHQ.ts";
export * from "./CRefItem.ts";
export * from "./CScheduler.ts";
export * from "./CSchedulerBucket.ts";
export * from "./CCoarseScheduler.ts";
export * from "./CCoarseSchedulerBucket.ts";
export * from "./CMobileObject.ts";
export * from "./CCop.ts";
export * from "./CCommand.ts";
export * from "./CUpgradeBusinessCommand.ts";
export * from "./CCharacter.ts";
export * from "./CMovementCommand.ts";
export * from "./CUnitOrderCommand.ts";
export * from "./CBoardCarCommand.ts";
export * from "./CAssignPlayerNumberControl.ts";
export * from "./CJoinConfirmedControl.ts";
export * from "./CPlayer.ts";
export * from "./CMoneyRecipient.ts";
export * from "./CVictoryCondition.ts";
export * from "./CAnyMarketShareCondition.ts";
export * from "./CRecruitUnitTypeCondition.ts";
export * from "./CPlayerEliminatedCondition.ts";
export * from "./CUnitTypeBelowCountCondition.ts";
export * from "./CLocalPlayerDeadCondition.ts";
export * from "./CKickedGameEntry.ts";
export * from "./CCUDPGameServerComm.ts";
export * from "./CResidentialBuilding2.ts";
export * from "./CFootprintObject.ts";
export * from "./CMapSetupControl.ts";
export * from "./CMapBlockChunkControl.ts";
export * from "./CAddPlayerControl.ts";
export * from "./CAddEpisodePlayerControl.ts";
export * from "./CStartGameControl.ts";
export * from "./CJoinRequestControl.ts";
export * from "./CNoOpControl.ts";
export * from "./CGameInput_File.ts";
export * from "./CGameInput_Text.ts";
export * from "./CListNode.ts";
export * from "./CStringKeyListNode.ts";
export * from "./CObjectRef.ts";
export * from "./CScheduledEvent.ts";
export * from "./CCollectorList.ts";
export * from "./CBlockBase.ts";
export * from "./CPoliceStation.ts";
export * from "./CEmptyLot.ts";
export * from "./CCollectorRecord.ts";
export * from "./CCityBlock.ts";
export * from "./CRoad.ts";
export * from "./CRoad_S.ts";
export * from "./CEmptyLot_G.ts";
export * from "./CEmptyLot_I.ts";
export * from "./CBusinessBuilding.ts";
export * from "./CCopMoveCommand.ts";
export * from "./CBuyBusinessCommand.ts";
export * from "./CRecruitCommand.ts";
export * from "./CObjectActionCommand.ts";
export * from "./CBribeAllocationCommand.ts";
export * from "./CBuildHQCommand.ts";
export * from "./CRepairCommand.ts";
export * from "./CExtortCommand.ts";
export * from "./CCollectorCommand.ts";
export * from "./CPatrolCommand.ts";
export * from "./CGiveMoneyCommand.ts";
export * from "./CDemoTimeoutCommand.ts";
export * from "./CStealCommand.ts";
export * from "./CCadillac.ts";
export * from "./CPoliceRaidCommand.ts";
export * from "./CVoiceMessageCommand.ts";
export * from "./CSetAllianceCommand.ts";
export * from "./CTurnSyncTimer.ts";
export * from "./CLocalPlayer.ts";
export * from "./CWorld.ts";
export * from "./CEmptyLotSprite.ts";
export * from "./CMessageLogEntry.ts";
export * from "./CGameSessionInfo.ts";
export * from "./CNetAddress.ts";
export * from "./CDatagram.ts";
export * from "./CPacket.ts";
export * from "./CGameCommunication.ts";
export * from "./CGameSetupPlayer.ts";
export * from "./CTcpClientConnection.ts";
export * from "./CPoliceCar.ts";
export * from "./CPoliceArrestCommand.ts";
export * from "./CMapListEntry.ts";
export * from "./CCUDPGameCommunication.ts";
export * from "./CPacketAck.ts";
export * from "./CNetPlayerSlot.ts";
export * from "./CAllyWindowIcon.ts";
export * from "./CTickerText.ts";
export * from "./CMessageSendIcon.ts";
export * from "./CGameServerEntry.ts";
export * from "./CPendingLobbyMessage.ts";
export * from "./CLobbyChatLine.ts";
export * from "./CLobbyPlayer.ts";
export * from "./CCDAudio.ts";
export * from "./CPendingServerPacket.ts";
export * from "./CAIPlayer.ts";
export * from "./CNetIncomeCondition.ts";
export * from "./COwnInDistrictCondition.ts";
export * from "./CCaptureInDistrictCondition.ts";
export * from "./CMarketShareCondition.ts";
export * from "./CBusinessCountCondition.ts";
export * from "./CUnitTypeEliminatedCondition.ts";
export * from "./CReachLocationCondition.ts";
export * from "./CBusinessesInAreaCondition.ts";
export * from "./CExactUnitReachLocationCondition.ts";
export * from "./CLastPlayerStandingCondition.ts";
export * from "./CCreditsScreen.ts";
export * from "./CMainMenuScreen.ts";
export * from "./CTileSet.ts";
export * from "./CGameEndScreen.ts";
export * from "./CAllyWindow.ts";
export * from "./CMessageSendWindow.ts";
export * from "./CRankWindow.ts";
export * from "./CMoneyWindow.ts";
export * from "./CScenarioScreen.ts";
export * from "./CVideoPlayer.ts";
export * from "./CAppConfig.ts";
export * from "./CAppStats.ts";
export * from "./CListServerLink.ts";
export * from "./CServerList.ts";
export * from "./CKickedGameList.ts";
export * from "./CGameList.ts";
export * from "./CApp.ts";
export * from "./CGameScreen.ts";
export * from "./CHudButton.ts";
export * from "./CInfoWindow.ts";
export * from "./CLicenceScreen.ts";
export * from "./CList.ts";
export * from "./CMapList.ts";
export * from "./CMsgLog.ts";
export * from "./CGameSetupPlayerList.ts";
export * from "./CPreferencesScreen.ts";
export * from "./CGameTimeValue.ts";
export * from "./CSoundSlot.ts";
export * from "./CStringTable.ts";
export * from "./CTile.ts";
export * from "./CRelayPlayer.ts";
export * from "./CRelayGame.ts";
export * from "./CCListCommunication.ts";
export * from "./CJoinGameScreen.ts";
export * from "./CTickerTextList.ts";
export * from "./CNewGameScreen.ts";
export * from "./CStartNetScreen.ts";
export { ScenarioText } from "../runtime/globals.ts";
