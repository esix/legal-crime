// Object layouts of the original game's structures: which fields each class or struct has, in which order, and
// where each one sits in the original's memory. Most of this file is a generated table; edit it with care.
//
// The tables, all keyed by layout name (a class name, a Win32 / CRT struct name such as "W32_MSG" or "CRT_tm", or a
// synthetic "<Owner>@0xNN" (an inline struct member) / "<Owner>@0xNN[]" (an element of an inline struct array)):
//   INIT           base layout + an initializer that sets the layout's own fields to their zero values. The order
//                  of the assignments is the objects' property order, which the replay digest walks, so never
//                  reorder, add or remove them. Renaming a field is safe: the digest (test/replay.mjs stateDigest)
//                  hashes the values in key order, not the names (only a key named "vtable" is skipped). A rename
//                  must change the INIT assignment, the layout's FIELD_NAMES entry if it has one, the class's
//                  `declare` and every use together.
//   LAYOUT_SIZE    sizeof in bytes.
//   LAYOUT_FIELDS  every field of the layout and its bases by byte offset, with width and type: the byte map that
//                  the CRT block functions (memmove / memset / char* into a struct, port/crt.ts) work from.
//   FIELD_NAMES    for layouts whose fields have been named: layout key (field_0xNN) -> the property name INIT uses.
//
// The functions:
//   zeroInit(obj, cls)     gives a plain object the fields of cls (base first), its class prototype and __cls.
//   initLayout(obj, C)     the same for `new C()` of a registered class (called from the root class constructors).
//   registerClasses(ns)    called once by port/classes.ts: maps layout names to classes, installs field_0xNN
//                          accessors for the named fields and checks every INIT against LAYOUT_FIELDS +
//                          FIELD_NAMES (checkFieldNames; it throws at load on a rename that missed one of them).
//   slotKey(obj, key)      the property that holds layout field `key` of obj.
// Every laid-out object records its layout name in the non-enumerable property __cls.
/* eslint-disable */

// Layout name -> [base layout name or null, initializer that sets the layout's own fields].
const INIT: Record<string, [string | null, (o: any) => void]> = {
    // CCreditsScreen — vtable None, size 0x18, base None
    "CCreditsScreen": [null, (o) => {
        o.backgroundSurface = 0;
        o.buttonSurface = 0;
        o.palette = 0;
        o.hoveredButton = 0;
        o.unknown10 = 0;
        o.unknown14 = 0;
    }],
    // CMainMenuScreen — vtable None, size 0x40, base None
    "CMainMenuScreen": [null, (o) => {
        o.backgroundSurface = 0;
        o.buttonSurface = 0;
        o.palette = 0;
        o.hoveredButton = 0;
        o.lastAnimTick = 0;
        o.slotAnimFrames = new Int32Array(5);
        o.slotAnimIds = new Int32Array(5);
        o.unknown3c = 0;
    }],
    // CTileSet — vtable None, size 0x2c, base None
    "CTileSet": [null, (o) => {
        o.imageSurfaces = 0;
        o.imageCount = 0;
        o.tiles = 0;
        o.tileCount = 0;
        o.globalFrame = 0;
        o.maxFrameCount = 0;
        o.clipLeft = 0;
        o.clipTop = 0;
        o.clipRight = 0;
        o.clipBottom = 0;
        o.colorKey = 0;
    }],
    // CGameEndScreen — vtable None, size 0x80, base None
    "CGameEndScreen": [null, (o) => {
        o.backgroundSurface = 0;
        o.buttonSurface = 0;
        o.animSurface = 0;
        o.palette = 0;
        o.hoveredButton = 0;
        o.animFrame = 0;
        o.animId = 0;
        o.lastAnimTick = 0;
        o.chatInput = zeroInit({}, "CTextWidget");
        o.chatLog = zeroInit({}, "CMsgLog");
        o.graphMode = 0;
        o.graphMaxValue = 0;
    }],
    // CAllyWindow — vtable None, size 0x20, base None
    "CAllyWindow": [null, (o) => {
        o.surface = 0;
        o.hoveredButton = 0;
        o.world = 0;
        o.draggedItem = 0;
        o.playerItems = zeroInit({}, "CList");
    }],
    // CMessageSendWindow — vtable None, size 0x20, base None
    "CMessageSendWindow": [null, (o) => {
        o.surface = 0;
        o.hoveredButton = 0;
        o.world = 0;
        o.draggedItem = 0;
        o.playerItems = zeroInit({}, "CList");
    }],
    // CRankWindow — vtable None, size 0x1c, base None
    "CRankWindow": [null, (o) => {
        o.surface = 0;
        o.hoveredButton = 0;
        o.rankBarLengths = new Int32Array(5);
    }],
    // CMoneyWindow — vtable None, size 0xbc, base None
    "CMoneyWindow": [null, (o) => {
        o.surface = 0;
        o.hoveredButton = 0;
        o.world = 0;
        o.amountSlider = zeroInit({}, "CScrollBar");
        o.recipientItems = zeroInit({}, "CList");
    }],
    // CScenarioScreen — vtable None, size 0xc8, base None
    "CScenarioScreen": [null, (o) => {
        o.backgroundSurface = 0;
        o.buttonSurface = 0;
        o.palette = 0;
        o.hoveredButton = 0;
        o.selectedScenario = 0;
        o.mapList = zeroInit({}, "CMapList");
        o.unknown24 = 0;
        o.scrollBar = zeroInit({}, "CScrollBar");
    }],
    // CVideoPlayer — vtable None, size 0x8, base None
    "CVideoPlayer": [null, (o) => {
        o.hwnd = 0;
        o.fileName = 0;
    }],
    // CAIPlayer — vtable 0x4911bc, size 0x244, base CPlayer
    "CAIPlayer": ["CPlayer", (o) => {
        o.wantsRecruitBest = 0;
        o.wantsRecruitThug = 0;
        o.wantsOpenBusiness = 0;
        o.isOutgunned = 0;
        o.isAttackingIntruder = 0;
        o.isAttackingRival = 0;
        o.isAttackingLocalPlayer = 0;
        o.rivalTarget = 0;
        o.intruderTarget = 0;
        o.businessPreference = 0;
        o.aiParams = new Int32Array(13);
    }],
    // CApp — vtable None, size 0x10844, base None
    "CApp": [null, (o) => {
        o.display = 0;
        o.primarySurface = 0;
        o.backBuffer = 0;
        o.isActive = 0;
        o.arrowCursor = 0;
        o.gotoCursor = 0;
        o.attackCursor = 0;
        o.protectCursor = 0;
        o.cursorIndex = 0;
        o.mainMenu = 0;
        o.creditsScreen = 0;
        o.preferencesScreen = 0;
        o.newGameScreen = 0;
        o.joinGameScreen = 0;
        o.startNetScreen = 0;
        o.gameEndScreen = 0;
        o.scenarioScreen = 0;
        o.videoPlayer = 0;
        o.isInGame = 0;
        o.gameScreen = 0;
        o.font14 = 0;
        o.font16 = 0;
        o.font24Bold = 0;
        o.font16Bold = 0;
        o.font28Bold = 0;
        o.listCommunication = 0;
        o.gameList = zeroInit({}, "CGameList");
        o.lastHousekeepingTick = 0;
        o.hostAddress = "";
        o.hostPort = 0;
        o.isJoinPending = 0;
        o.joinViaServer = 0;
        o.joinRetryCount = 0;
        o.gameComm = 0;
        o.audio = 0;
        o.soundSlots = Array.from({ length: 205 }, () => zeroInit({}, "CSoundSlot"));
        o.config = zeroInit({}, "CAppConfig");
        o.focusedWidget = 0;
        o.world = 0;
        o.isHost = 0;
        o.hasGameStarted = 0;
        o.infoWindow = 0;
        o.infoWindowMode = 0;
        o.gameEndMessage = "";
        o.hasWon = 0;
        o.schedulerStepMs = 0;
        o.avgFrameMs = 0;
        o.timerPeriodMs = 0;
        o.schedulerTimeSum = 0;
        o.frameTimeSum = 0;
        o.lastSyncPhase = 0;
        o.syncPhaseSamples = 0;
        o.frameSamples = 0;
        o.licenceScreen = 0;
        o.stats = zeroInit({}, "CAppStats");
        o.soundVolume = 0;
        o.musicVolume = 0;
        o.packetQueue = zeroInit({}, "CListServerLink");
        o.lastAnnounceTick = 0;
        o.isCharTranslationOn = 0;
        o.serverList = zeroInit({}, "CServerList");
        o.playerList = zeroInit({}, "CLobbyPlayerList");
        o.kickedGames = zeroInit({}, "CKickedGameList");
    }],
    // CAppConfig — vtable None, size 0x424, base None
    "CAppConfig": [null, (o) => {
        o.playerName = "";
        o.newGameOption = 0;
        o.viewInset = 0;
        o.serverAddresses = new Array(10).fill("");
        o.serverAddressCount = 0;
        o.locationName = "";
        o.soundVolume = 0;
        o.musicVolume = 0;
        o.commSettings = new Int32Array(5);
        o.localAddress = "";
        o.currentEpisode = 0;
        o.highestEpisode = 0;
        o.hostAddress = "";
        o.serverPort = 0;
        o.usageCounters = new Int16Array(4);
        o.usageFlags = new Int16Array(4);
    }],
    // CAppStats — vtable None, size 0x1f18, base None
    "CAppStats": [null, (o) => {
        o.playerNames = new Array(20).fill("");
        o.players = new Array(20).fill(0);
        o.cashHistory = Array.from({ length: 20 }, () => new Int32Array(31));
        o.incomeHistory = Array.from({ length: 20 }, () => new Int32Array(31));
        o.unitCountHistory = Array.from({ length: 20 }, () => new Int32Array(31));
        o.playerCount = 0;
        o.sampleColumn = 0;
        o.samplesPerColumn = 0;
        o.columnSamples = 0;
        o.lastSampleTick = 0;
    }],
    // CListServerLink — vtable None, size 0x30, base None
    "CListServerLink": [null, (o) => {
        o.pendingPackets = zeroInit({}, "CList");
        o.sequenceNumber = 0;
        o.lastKeepaliveTick = 0;
        o.hasServerReply = 0;
        o.replyTick = 0;
        o.serverAddressBlock = new Uint8Array(16);
    }],
    // CServerList — vtable None, size 0x14, base None
    "CServerList": [null, (o) => {
        o.records = zeroInit({}, "CList");
        o.sortMode = 0;
    }],
    // CKickedGameList — vtable None, size 0x10, base None
    "CKickedGameList": [null, (o) => {
        o.entries = zeroInit({}, "CList");
    }],
    // CGameList — vtable None, size 0x14, base None
    "CGameList": [null, (o) => {
        o.gameRecords = zeroInit({}, "CList");
        o.sortMode = 0;
    }],
    // CBlockBase — vtable 0x47caa8, size 0x64, base CStaticObject (inferred: derived CCityBlock is 0x68 and owns +0x64)
    "CBlockBase": ["CStaticObject", (o) => {
        o.cellRangeX = 0;
        o.cellRangeY = 0;
        o.collectorRecords = zeroInit({}, "CCollectorList");
        o.favourCooldownUntil = zeroInit({}, "CPtr");
    }],
    // CDatagram — vtable 0x48d6b8, size 0x11c, base CRefItem
    "CDatagram": ["CRefItem", (o) => {
        o.payload = new Uint8Array(256);
        o.payloadLength = 0;
        o.peerAddress = new Int8Array(16);
    }],
    // CBusinessBuilding — vtable 0x4803cc, size 0xd8, base CStaticObject
    "CBusinessBuilding": ["CStaticObject", (o) => {
        o.businessName = "";
        o.accumulatedIncome = 0;
        o.unusedAc = 0;
        o.unusedB0 = 0;
        o.businessType = 0;
        o.unusedTimeB8 = zeroInit({}, "CPtr");
        o.incomePercent = 0;
        o.incomePercentF = 0;
        o.currentCommand = 0;
        o.buildingAnimFrame = 0;
        o.collectorActive = 0;
        o.lastDamageTime = zeroInit({}, "CPtr");
        o.displayedBusinessType = 0;
    }],
    // CCDAudio — vtable 0x48e7c8, size 0x20, base None (inferred; static instance)
    "CCDAudio": [null, (o) => {
        o.musicMode = 0;
        o.musicLevel = 0;
        o.deviceId = 0;
        o.isDeviceOpen = 0;
        o.currentTrack = 0;
        o.trackCount = 0;
    }],
    // CCListCommunication — vtable None, size 0x194, base None
    "CCListCommunication": [null, (o) => {
        o.socket = 0;
        o.serverHostName = "";
        o.serverPort = 0;
        o.serverAddress = zeroInit({}, "SOCKADDR_IN");
        o.queueMutex = 0;
        o.outgoingQueue = zeroInit({}, "CList");
        o.incomingQueue = zeroInit({}, "CList");
        o.isRunning = 0;
        o.peerList = zeroInit({}, "CList");
        o.serverAddressList = zeroInit({}, "CList");
        o.receiveThread = 0;
        o.clientId = 0;
        o.sessionId = 0;
        o.licenceId = 0;
        o.licenceServerAddress = zeroInit({}, "SOCKADDR_IN");
        o.secondaryServerAddress = zeroInit({}, "SOCKADDR_IN");
        o.challengeWord = 0;
    }],
    // CCUDPGameCommunication — vtable 0x48dee4, size 0x2c8, base CGameCommunication
    "CCUDPGameCommunication": ["CGameCommunication", (o) => {
        o.socket = 0;
        o.hostName = "";
        o.port = 0;
        o.mutex = 0;
        o.threadHandle = 0;
        o.keepAliveInterval = 0;
        o.retryTimeouts = new Int32Array(3);
        o.sendWindow = 0;
        o.statsStartTick = 0;
        o.bytesReceived = 0;
        o.bytesSent = 0;
        o.packetsSent = 0;
        o.packetsReceived = 0;
        o.resendCount = 0;
        o.turnCount = 0;
        o.maxTurnElapsed = 0;
        o.creationTick = 0;
        o.unusedStat14c = 0;
        o.statsState = 0;
        o.keepAlivesSent = 0;
        o.unusedPacketList = zeroInit({}, "CList");
        o.gamePacketQueue = zeroInit({}, "CList");
        o.messagePacketQueue = zeroInit({}, "CList");
        o.playerSlots = zeroInit({}, "CList");
        o.nextPlayerId = 0;
        o.playerTableParam = 0;
        o.isThreadRunning = 0;
        o.localPlayerId = 0;
        o.turnSequence = 0;
        o.localAddress = zeroInit({}, "SOCKADDR_IN");
        o.maxPlayers = 0;
        o.isPingEnabled = 0;
        o.lastPingTick = 0;
    }],
    // CCUDPGameServerComm — vtable 0x491780, size 0x208, base None
    "CCUDPGameServerComm": [null, (o) => {
        o.socket = 0;
        o.serverPort = 0;
        o.mutex = 0;
        o.threadHandle = 0;
        o.localAddress = zeroInit({}, "SOCKADDR_IN");
        o.serverAddress = zeroInit({}, "SOCKADDR_IN");
        o.serverHostName = "";
        o.nextSendSequence = 0;
        o.receiveSequence = 0;
        o.queuedGamePacketCount = 0;
        o.keepAliveInterval = 0;
        o.retryTimeouts = new Int32Array(3);
        o.sendWindow = 0;
        o.receiveQueue = zeroInit({}, "CList");
        o.sendQueue = zeroInit({}, "CList");
        o.gamePacketInbox = zeroInit({}, "CList");
        o.messagePacketInbox = zeroInit({}, "CList");
        o.awaitingAckList = zeroInit({}, "CList");
        o.localPlayerId = 0;
        o.maxPlayers = 0;
        o.isThreadRunning = 0;
        o.isPingEnabled = 0;
        o.lastPingTick = 0;
        o.roundTripSamples = new Int32Array(10);
        o.pingSentTicks = new Int32Array(10);
        o.pingRingIndex = 0;
    }],
    // CCadillac — vtable 0x48563c, size 0x10c, base CCharacter
    "CCadillac": ["CCharacter", (o) => {
        o.passengers = new Array(4).fill(0);
    }],
    // CCharacter — vtable 0x485320, size 0xfc, base CMobileObject
    "CCharacter": ["CMobileObject", (o) => {
        o.unitName = "";
        o.salary = 0;
        o.carriedMoney = 0;
        o.currentCommand = 0;
        o.monthsServed = 0;
        o.unitType = 0;
        o.unusedB4 = 0;
        o.orderTarget = 0;
        o.actionState = 0;
        o.orderMode = 0;
        o.isAutoTargeting = 0;
        o.attackTickCount = 0;
        o.fireAnimCounter = 0;
        o.lastHitTime = zeroInit({}, "CPtr");
        o.lastShotTime = zeroInit({}, "CPtr");
        o.disguiseStartTime = 0;
        o.exposedTime = 0;
        o.idleFidgetCount = 0;
        o.lastVoiceTick = 0;
        o.visionMask = 0;
        o.visionCenterX = 0;
        o.visionCenterY = 0;
        o.visionMaskRadius = 0;
        o.isActive = 0;
        o.shotEffectFrame = 0;
        o.aiControlDisabled = 0;
    }],
    // CCityBlock — vtable 0x47cf28, size 0x68, base CBlockBase
    "CCityBlock": ["CBlockBase", (o) => {
        o.blockType = 0;
        o.reserved66 = 0;
    }],
    // CCommand — vtable 0x483830, size 0x28, base CFactoryObject (inferred: fields end at +0x27; direct leaves are 0x28)
    "CCommand": ["CFactoryObject", (o) => {
        o.issuingPlayerId = 0;
        o.actorIds = 0;
        o.targetIds = 0;
        o.params = 0;
        o.actorCount = 0;
        o.targetCount = 0;
        o.paramCount = 0;
    }],
    // CMovementCommand — vtable 0x480bac, size 0x5c, base CCommand (inferred: fields end at +0x5b; CCopMoveCommand is 0x5c)
    "CMovementCommand": ["CCommand", (o) => {
        o.actor = 0;
        o.destination = 0;
        o.actorStartPos = 0;
        o.isDetouring = 0;
        o.detourWaypoint = 0;
        o.positionHistory = Array.from({ length: 6 }, () => zeroInit({}, "CMovementCommand@0x3c[]"));
        o.moveStartTime = zeroInit({}, "CPtr");
        o.resumeStepPending = 0;
    }],
    // CMovementCommand@0x3c[] — vtable None, size 0x4, base None (inline struct of CMovementCommand)
    "CMovementCommand@0x3c[]": [null, (o) => {
        o.x = 0;
        o.y = 0;
    }],
    // CCopMoveCommand — vtable 0x480b1c, size 0x5c, base CMovementCommand
    "CCopMoveCommand": ["CMovementCommand", (o) => {
    }],
    // CPoliceArrestCommand — vtable 0x48da88, size 0x78, base CMovementCommand
    "CPoliceArrestCommand": ["CMovementCommand", (o) => {
        o.suspect = 0;
        o.policeCar = 0;
        o.policeStation = 0;
        o.bypassFavours = 0;
        o.hasSuspectAboard = 0;
        o.arrestPhase = 0;
        o.phaseStartTime = 0;
    }],
    // CCollectorCommand — vtable 0x483dc0, size 0x70, base CUnitOrderCommand
    "CCollectorCommand": ["CUnitOrderCommand", (o) => {
        o.collectionBlock = 0;
        o.blockScanIndex = 0;
        o.collectionRoundTime = zeroInit({}, "CPtr");
        o.isCollectorStarted = 0;
    }],
    // CBuyBusinessCommand — vtable 0x4838bc, size 0x28, base CCommand
    "CBuyBusinessCommand": ["CCommand", (o) => {
    }],
    // CUpgradeBusinessCommand — vtable 0x483948, size 0x38, base CCommand
    "CUpgradeBusinessCommand": ["CCommand", (o) => {
        o.targetBuilding = 0;
        o.newBusinessType = 0;
        o.startTime = zeroInit({}, "CPtr");
        o.endTime = zeroInit({}, "CPtr");
    }],
    // CRecruitCommand — vtable 0x4839d4, size 0x38, base CCommand
    "CRecruitCommand": ["CCommand", (o) => {
        o.recruitSite = 0;
        o.recruitUnitType = 0;
        o.startTime = zeroInit({}, "CPtr");
        o.endTime = zeroInit({}, "CPtr");
    }],
    // CUnitOrderCommand — vtable 0x483a60, size 0x60, base CMovementCommand
    "CUnitOrderCommand": ["CMovementCommand", (o) => {
        o.actionMode = 0;
    }],
    // CObjectActionCommand — vtable 0x483af4, size 0x28, base CCommand
    "CObjectActionCommand": ["CCommand", (o) => {
    }],
    // CBribeAllocationCommand — vtable 0x483b80, size 0x28, base CCommand
    "CBribeAllocationCommand": ["CCommand", (o) => {
    }],
    // CBuildHQCommand — vtable 0x483c0c, size 0x28, base CCommand
    "CBuildHQCommand": ["CCommand", (o) => {
    }],
    // CRepairCommand — vtable 0x483c98, size 0x30, base CCommand
    "CRepairCommand": ["CCommand", (o) => {
        o.repairStartTime = zeroInit({}, "CPtr");
        o.repairEndTime = zeroInit({}, "CPtr");
    }],
    // CPoliceRaidCommand — vtable 0x4859d0, size 0x6c, base CMovementCommand
    "CPoliceRaidCommand": ["CMovementCommand", (o) => {
        o.policeCar = 0;
        o.policeStation = 0;
        o.raidTarget = 0;
        o.raidPhase = 0;
    }],
    // CExtortCommand — vtable 0x483d24, size 0x64, base CUnitOrderCommand
    "CExtortCommand": ["CUnitOrderCommand", (o) => {
        o.attemptCount = 0;
    }],
    // CVoiceMessageCommand — vtable 0x485a64, size 0x28, base CCommand
    "CVoiceMessageCommand": ["CCommand", (o) => {
    }],
    // CSetAllianceCommand — vtable 0x485af0, size 0x28, base CCommand
    "CSetAllianceCommand": ["CCommand", (o) => {
    }],
    // CBoardCarCommand — vtable 0x485514, size 0x60, base CUnitOrderCommand
    "CBoardCarCommand": ["CUnitOrderCommand", (o) => {
    }],
    // CPatrolCommand — vtable 0x483e54, size 0x68, base CUnitOrderCommand
    "CPatrolCommand": ["CUnitOrderCommand", (o) => {
        o.waypointA = 0;
        o.waypointB = 0;
    }],
    // CStealCommand — vtable 0x4855a8, size 0x60, base CUnitOrderCommand
    "CStealCommand": ["CUnitOrderCommand", (o) => {
    }],
    // CGiveMoneyCommand — vtable 0x483ee8, size 0x28, base CCommand
    "CGiveMoneyCommand": ["CCommand", (o) => {
    }],
    // CDemoTimeoutCommand — vtable 0x483f74, size 0x28, base CCommand
    "CDemoTimeoutCommand": ["CCommand", (o) => {
    }],
    // CControl — vtable 0x475ec4, size 0x10, base CFactoryObject (inferred: smallest descendants are 0x10)
    "CControl": ["CFactoryObject", (o) => {
    }],
    // CMapSetupControl — vtable 0x475e3c, size 0x7878, base CControl
    "CMapSetupControl": ["CControl", (o) => {
        o.mapHeight = 0;
        o.mapWidth = 0;
        o.randomSeed = 0;
        o.blockRecordCount = 0;
        o.blockRecordCursor = 0;
        o.startPointCount = 0;
        o.startPointCursor = 0;
        o.blockRecords = Array.from({ length: 5000 }, () => zeroInit({}, "CMapSetupControl@0x1e[]"));
        o.startPoints = Array.from({ length: 200 }, () => zeroInit({}, "CMapSetupControl@0x754e[]"));
        o.alliedVictoryMode = 0;
        o.startingMoney = 0;
    }],
    // CMapSetupControl@0x1e[] — vtable None, size 0x6, base None (inline struct of CMapSetupControl)
    "CMapSetupControl@0x1e[]": [null, (o) => {
        o.x = 0;
        o.y = 0;
        o.blockType = 0;
    }],
    // CMapSetupControl@0x754e[] — vtable None, size 0x4, base None (inline struct of CMapSetupControl)
    "CMapSetupControl@0x754e[]": [null, (o) => {
        o.x = 0;
        o.y = 0;
    }],
    // CAddPlayerControl — vtable 0x4760d0, size 0x78, base CControl
    "CAddPlayerControl": ["CControl", (o) => {
        o.createdPlayerId = 0;
        o.createdPlayerKind = 0;
        o.createdPlayerName = "";
    }],
    // CAddEpisodePlayerControl — vtable 0x47613c, size 0x80, base CAddPlayerControl
    "CAddEpisodePlayerControl": ["CAddPlayerControl", (o) => {
        o.spawnsStartingHq = 0;
        o.aiDifficulty = 0;
        o.episodeFileId = 0;
    }],
    // CStartGameControl — vtable 0x4761ac, size 0x10, base CControl
    "CStartGameControl": ["CControl", (o) => {
    }],
    // CTurnAckControl — vtable 0x476218, size 0x14, base CControl
    "CTurnAckControl": ["CControl", (o) => {
        o.senderPlayerNumber = 0;
        o.syncPhase = 0;
    }],
    // CTurnBeginControl — vtable 0x476284, size 0x14, base CControl
    "CTurnBeginControl": ["CControl", (o) => {
        o.lockstepTurn = 0;
    }],
    // CJoinRequestControl — vtable 0x4762f0, size 0x18, base CControl
    "CJoinRequestControl": ["CControl", (o) => {
        o.unused10 = 0;
        o.sessionId = 0;
    }],
    // CAssignPlayerNumberControl — vtable 0x47635c, size 0x18, base CControl
    "CAssignPlayerNumberControl": ["CControl", (o) => {
        o.sessionId = 0;
        o.playerNumber = 0;
    }],
    // CJoinConfirmedControl — vtable 0x485964, size 0x18, base CAssignPlayerNumberControl
    "CJoinConfirmedControl": ["CAssignPlayerNumberControl", (o) => {
    }],
    // CMapBlockChunkControl — vtable 0x475ff8, size 0x8c, base CControl
    "CMapBlockChunkControl": ["CControl", (o) => {
        o.blockRecords = Array.from({ length: 20 }, () => zeroInit({}, "CMapBlockChunkControl@0x10[]"));
        o.blockRecordCount = 0;
    }],
    // CMapBlockChunkControl@0x10[] — vtable None, size 0x6, base None (inline struct of CMapBlockChunkControl)
    "CMapBlockChunkControl@0x10[]": [null, (o) => {
        o.x = 0;
        o.y = 0;
        o.blockType = 0;
    }],
    // CMapStartPointChunkControl — vtable 0x476064, size 0x8c, base CControl
    "CMapStartPointChunkControl": ["CControl", (o) => {
        o.startPoints = Array.from({ length: 30 }, () => zeroInit({}, "CMapStartPointChunkControl@0x10[]"));
        o.startPointCount = 0;
    }],
    // CMapStartPointChunkControl@0x10[] — vtable None, size 0x4, base None (inline struct of CMapStartPointChunkControl)
    "CMapStartPointChunkControl@0x10[]": [null, (o) => {
        o.x = 0;
        o.y = 0;
    }],
    // CNoOpControl — vtable 0x4763c8, size 0x10, base CControl
    "CNoOpControl": ["CControl", (o) => {
    }],
    // CCop — vtable 0x480858, size 0x48, base CMobileObject
    "CCop": ["CMobileObject", (o) => {
        o.assignedCommand = 0;
        o.policeStation = 0;
        o.pursuitState = 0;
    }],
    // CPoliceCar — vtable 0x48d928, size 0x44, base CMobileObject
    "CPoliceCar": ["CMobileObject", (o) => {
        o.isMinimapFlashing = 0;
        o.facing = 0;
    }],
    // CDSoundStream — vtable 0x49f26c, size 0x68, base None (minimum; dead code)
    "CDSoundStream": [null, (o) => {
        o.waveFormat = 0;
        o.mmioHandle = 0;
        o.dataChunk = zeroInit({}, "MMCKINFO");
        o.riffChunk = zeroInit({}, "MMCKINFO");
        o.timerBuffer = 0;
        o.bufferSize = 0;
        o.writeCursor = 0;
        o.bytesPlayed = 0;
        o.bytesAfterEof = 0;
        o.isStopping = 0;
        o.isLooping = 0;
        o.isEof = 0;
        o.isPlaying = 0;
        o.playArg = 0;
        o.soundBuffer = 0;
        o.timerId = 0;
        o.isTimerActive = 0;
    }],
    // CEmptyLot — vtable 0x47cdb0, size 0x44, base CStaticObject
    "CEmptyLot": ["CStaticObject", (o) => {
    }],
    // CEmptyLotSprite — vtable 0x48d30c, size 0x48, base CEmptyLot
    "CEmptyLotSprite": ["CEmptyLot", (o) => {
        o.unknown44 = 0;
    }],
    // CEmptyLot_G — vtable 0x47d3a4, size 0x44, base CEmptyLot
    "CEmptyLot_G": ["CEmptyLot", (o) => {
    }],
    // CEmptyLot_I — vtable 0x47d514, size 0x44, base CEmptyLot
    "CEmptyLot_I": ["CEmptyLot", (o) => {
    }],
    // CFactoryObject — vtable 0x475f30, size 0x10, base CGameObject (inferred upper bound)
    "CFactoryObject": ["CGameObject", (o) => {
    }],
    // CFootprintObject — vtable 0x475c48, size 0x78, base CStaticObject (minimum from highest access; dead code)
    "CFootprintObject": ["CStaticObject", (o) => {
        o.footprintList = zeroInit({}, "CObList");
        o.unknown58 = 0;
        o.unknown70 = 0;
        o.unknown74 = 0;
    }],
    // CGameCommunication — vtable 0x48d86c, size 0x4, base None (abstract; vtable only)
    "CGameCommunication": [null, (o) => {
    }],
    // CGameInput — vtable 0x4764a0, size 0x8, base None (abstract; fields end at +0x7)
    "CGameInput": [null, (o) => {
        o.world = 0;
    }],
    // CGameInput_File — vtable 0x4764c4, size None, base CGameInput (unknown (never instantiated); >= 0x30)
    "CGameInput_File": ["CGameInput", (o) => {
        o.filePos = 0;
        o.file = 0;
        o.fileName = "";
    }],
    // CGameInput_Packet — vtable 0x476514, size 0x114, base CGameInput
    "CGameInput_Packet": ["CGameInput", (o) => {
        o.comm = 0;
        o.packetData = new Int8Array(260);
        o.readCursor = 0;
    }],
    // CGameInput_Text — vtable 0x4764ec, size None, base CGameInput_File (unknown (never instantiated); >= 0x36)
    "CGameInput_Text": ["CGameInput_File", (o) => {
        o.maxStringLen = 0;
    }],
    // CGameObject — vtable 0x475f9c, size 0x10, base None (inferred)
    "CGameObject": [null, (o) => {
        o.objectId = 0;
        o.world = 0;
        o.auxFlag = 0;
    }],
    // CTurnSyncTimer — vtable 0x488cbc, size 0x20, base CGameObject
    "CTurnSyncTimer": ["CGameObject", (o) => {
        o.syncStartTick = 0;
        o.isSyncTimedOut = 0;
        o.hasLocalNotice = 0;
        o.lastSyncPhase = 0;
    }],
    // CGameOutput — vtable 0x47654c, size 0x4, base None (abstract)
    "CGameOutput": [null, (o) => {
    }],
    // CGameOutput_Text — vtable 0x476564, size 0x110, base CGameOutput
    "CGameOutput_Text": ["CGameOutput", (o) => {
        o.comm = 0;
        o.packetText = new Int8Array(260);
        o.writeCursor = 0;
    }],
    // CGameScreen — vtable None, size 0xaf4, base None
    "CGameScreen": [null, (o) => {
        o.backSurface = 0;
        o.buttonSurface = 0;
        o.minimapSurface = 0;
        o.palette = 0;
        o.syncSurface = 0;
        o.bloodSurface = 0;
        o.menuSurface = 0;
        o.sprites = 0;
        o.hudButtons = Array.from({ length: 18 }, () => zeroInit({}, "CHudButton"));
        o.tooltipButtonIndex = 0;
        o.sliderValues = new Int32Array(5);
        o.activeSlider = 0;
        o.scrollX = 0;
        o.scrollY = 0;
        o.world = 0;
        o.selectionList = zeroInit({}, "CObList");
        o.rubberBandState = 0;
        o.rubberBandStartX = 0;
        o.rubberBandStartY = 0;
        o.rubberBandEndX = 0;
        o.rubberBandEndY = 0;
        o.armedCommand = 0;
        o.lastAnimTick = 0;
        o.colorTable = new Uint16Array(10);
        o.isMinimapTerrainReady = 0;
        o.mapViewLeft = 0;
        o.mapViewTop = 0;
        o.mapViewWidth = 0;
        o.mapViewHeight = 0;
        o.notifyFlag910 = 0;
        o.messageLog = zeroInit({}, "CMsgLog");
        o.edgeScrollDirX = 0;
        o.edgeScrollDirY = 0;
        o.isAnimFrameDue = 0;
        o.recruitButtonSlot = 0;
        o.recruitIconSprite = 0;
        o.isRecruitInProgress = 0;
        o.textEntryWidget = 0;
        o.hoveredMenuButton = 0;
        o.allyWindow = 0;
        o.unitGroups = Array.from({ length: 10 }, () => zeroInit({}, "CObList"));
        o.selectedGroupNumber = 0;
        o.messageSendWindow = 0;
        o.textEntryMode = 0;
        o.createTick = 0;
        o.rankWindow = 0;
        o.markerAnimFrame = 0;
        o.markedObject = 0;
        o.recruitOrderTick = 0;
        o.bloodAnimFrame = 0;
        o.syncPhaseSnapshot = 0;
        o.syncWaitStartTick = 0;
        o.isSyncWindowShown = 0;
        o.isBannerShown = 0;
        o.bannerText = "";
        o.syncWindowText = "";
        o.moneyWindow = 0;
        o.lastEdgeScrollTick = 0;
        o.edgeScrollSpeed = 0;
        o.infoWindow = 0;
    }],
    // CHotelHQ — vtable 0x477644, size 0x50, base CStaticObject
    "CHotelHQ": ["CStaticObject", (o) => {
        o.isNameRevealed = 0;
        o.currentCommand = 0;
        o.hotelNameIndex = 0;
    }],
    // CHudButton — vtable None, size 0x78, base None
    "CHudButton": [null, (o) => {
        o.buttonId = 0;
        o.commandCode = 0;
        o.spriteIndex = 0;
        o.isPressed = 0;
        o.tooltipText = "";
        o.hotkeyLower = 0;
        o.hotkeyUpper = 0;
        o.x = 0;
        o.y = 0;
        o.width = 0;
        o.height = 0;
    }],
    // CInfoWindow — vtable None, size 0x6c4, base None
    "CInfoWindow": [null, (o) => {
        o.surface = 0;
        o.buttonMode = 0;
        o.title = "";
        o.bodyLines = new Array(10).fill("");
        o.hoveredButton = 0;
        o.tipIndex = 0;
    }],
    // CJoinGameScreen — vtable None, size 0x29c, base None
    "CJoinGameScreen": [null, (o) => {
        o.backgroundSurface = 0;
        o.buttonSurface = 0;
        o.palette = 0;
        o.hoveredButton = 0;
        o.playerListScrollBar = zeroInit({}, "CScrollBar");
        o.nameInput = zeroInit({}, "CTextWidget");
        o.playerSlotId = 0;
        o.playerList = zeroInit({}, "CLobbyPlayerList");
        o.pruneCounter = 0;
        o.mapName = "";
        o.gameDescription = "";
        o.maxPlayers = 0;
        o.gameMode = 0;
        o.isReady = 0;
        o.lastPollTick = 0;
        o.pollAttempts = 0;
        o.blinkState = 0;
        o.blinkTick = 0;
        o.startingCash = 0;
        o.hostOptionFlag = 0;
        o.joinRequestSent = 0;
    }],
    // CLicenceScreen — vtable None, size 0x228, base None
    "CLicenceScreen": [null, (o) => {
        o.backgroundSurface = 0;
        o.buttonSurface = 0;
        o.palette = 0;
        o.hoveredButton = 0;
        o.isLicenceValid = 0;
        o.licenceNumbers = new Int32Array(7);
        o.numberInputs = Array.from({ length: 7 }, () => zeroInit({}, "CTextWidget"));
    }],
    // CList — vtable None, size 0x10, base None
    "CList": [null, (o) => {
        o.head = 0;
        o.tail = 0;
        o.cursor = 0;
        o.itemCount = 0;
    }],
    // CListNode — vtable 0x478f70, size 0x18, base CRefItem
    "CListNode": ["CRefItem", (o) => {
        o.next = 0;
        o.prev = 0;
        o.item = 0;
        o.sortKey = 0;
    }],
    // CStringKeyListNode — vtable 0x4777e4, size 0x1c, base CListNode
    "CStringKeyListNode": ["CListNode", (o) => {
        o.unknown18 = 0;
    }],
    // CLocalPlayer — vtable 0x488f5c, size 0x1d4, base CPlayer
    "CLocalPlayer": ["CPlayer", (o) => {
    }],
    // CMapList — vtable None, size 0x10, base None
    "CMapList": [null, (o) => {
        o.maps = zeroInit({}, "CList");
    }],
    // CMapObject — vtable 0x48b768, size 0x28, base CGameObject (inferred)
    "CMapObject": ["CGameObject", (o) => {
        o.selected = 0;
        o.owner = 0;
        o.localRelation = 0;
        o.lastSeenTime = 0;
        o.hitPoints = 0;
        o.selectionMarkerFrame = 0;
    }],
    // CMidiMusic — vtable 0x48e7b8, size 0x38, base CMidiStream (minimum; dead code)
    "CMidiMusic": ["CMidiStream", (o) => {
        o.songState = 0;
        o.volumeLevel = 0;
        o.savedVolume = 0;
    }],
    // CMidiStream — vtable 0x48db1c, size 0x2c, base None (minimum; dead code)
    "CMidiStream": [null, (o) => {
        o.streamHandle = 0;
        o.deviceId = 0;
        o.timeFormat = 0;
        o.maxBufferSize = 0;
        o.formatFlags = 0;
        o.bufferCount = 0;
        o.bufferBlock = 0;
        o.doneBufferCount = 0;
        o.isPlaying = 0;
        o.isLooping = 0;
    }],
    // CMmChunk — vtable None, size 0x14, base None (MMCKINFO)
    "CMmChunk": [null, (o) => {
        o.ckid = 0;
        o.chunkSize = 0;
        o.fccType = 0;
    }],
    // CMmio — vtable None, size 0x4, base None
    "CMmio": [null, (o) => {
        o.hmmio = 0;
    }],
    // CMmioInfo — vtable None, size 0x48, base None (MMIOINFO)
    "CMmioInfo": [null, (o) => {
        o.flags = 0;
        o.fccIOProc = 0;
        o.ioProc = 0;
        o.bufferSize = 0;
        o.buffer = 0;
        o.bufferNext = 0;
        o.bufferEndRead = 0;
        o.bufferEndWrite = 0;
        o.userInfo = 0;
    }],
    // CMobileObject — vtable 0x4809c0, size 0x3c, base CMapObject (inferred)
    "CMobileObject": ["CMapObject", (o) => {
        o.hostObject = 0;
        o.mobileCellPos = 0;
        o.auxValue = 0;
        o.stepCountdown = 0;
        o.animFrame = 0;
    }],
    // CMsgLog — vtable None, size 0x10, base None
    "CMsgLog": [null, (o) => {
        o.messages = zeroInit({}, "CList");
    }],
    // CTickerTextList — vtable None, size 0x14, base None
    "CTickerTextList": [null, (o) => {
        o.names = zeroInit({}, "CList");
        o.selectedIndex = 0;
    }],
    // CVictoryCondition — vtable 0x491370, size 0x4, base None (abstract; vtable only)
    "CVictoryCondition": [null, (o) => {
    }],
    // CNetIncomeCondition — vtable 0x49137c, size 0xc, base CVictoryCondition
    "CNetIncomeCondition": ["CVictoryCondition", (o) => {
        o.player = 0;
        o.netIncomeThreshold = 0;
    }],
    // CAnyMarketShareCondition — vtable 0x491388, size None, base CVictoryCondition (never constructed)
    "CAnyMarketShareCondition": ["CVictoryCondition", (o) => {
        o.player = 0;
        o.marketShareThreshold = 0;
    }],
    // CRecruitUnitTypeCondition — vtable 0x491394, size 0xc, base CVictoryCondition
    "CRecruitUnitTypeCondition": ["CVictoryCondition", (o) => {
        o.player = 0;
        o.unitType = 0;
    }],
    // COwnInDistrictCondition — vtable 0x4913a0, size None, base CVictoryCondition (never constructed)
    "COwnInDistrictCondition": ["CVictoryCondition", (o) => {
        o.player = 0;
        o.districtClass = 0;
    }],
    // CCaptureInDistrictCondition — vtable 0x4913ac, size 0xc, base CVictoryCondition
    "CCaptureInDistrictCondition": ["CVictoryCondition", (o) => {
        o.player = 0;
        o.districtClass = 0;
    }],
    // CMarketShareCondition — vtable 0x4913b8, size 0x10, base CVictoryCondition
    "CMarketShareCondition": ["CVictoryCondition", (o) => {
        o.player = 0;
        o.marketShareThreshold = 0;
        o.marketIndex = 0;
    }],
    // CBusinessCountCondition — vtable 0x4913c4, size 0x10, base CVictoryCondition
    "CBusinessCountCondition": ["CVictoryCondition", (o) => {
        o.player = 0;
        o.requiredCount = 0;
        o.illegalKind = 0;
    }],
    // CUnitTypeEliminatedCondition — vtable 0x4913d0, size 0xc, base CVictoryCondition
    "CUnitTypeEliminatedCondition": ["CVictoryCondition", (o) => {
        o.player = 0;
        o.unitType = 0;
    }],
    // CReachLocationCondition — vtable 0x4913dc, size 0x14, base CVictoryCondition
    "CReachLocationCondition": ["CVictoryCondition", (o) => {
        o.player = 0;
        o.targetPosition = 0;
        o.maxDistance = 0;
        o.unitType = 0;
    }],
    // CBusinessesInAreaCondition — vtable 0x4913e8, size 0x18, base CVictoryCondition
    "CBusinessesInAreaCondition": ["CVictoryCondition", (o) => {
        o.player = 0;
        o.boxMin = 0;
        o.boxMax = 0;
        o.illegalKind = 0;
        o.requiredCount = 0;
    }],
    // CExactUnitReachLocationCondition — vtable 0x4913f4, size None, base CVictoryCondition (never constructed)
    "CExactUnitReachLocationCondition": ["CVictoryCondition", (o) => {
        o.player = 0;
        o.targetPosition = 0;
        o.maxDistance = 0;
        o.unitType = 0;
    }],
    // CPlayerEliminatedCondition — vtable 0x491400, size 0x8, base CVictoryCondition
    "CPlayerEliminatedCondition": ["CVictoryCondition", (o) => {
        o.player = 0;
    }],
    // CLastPlayerStandingCondition — vtable 0x49140c, size 0x4, base CVictoryCondition
    "CLastPlayerStandingCondition": ["CVictoryCondition", (o) => {
    }],
    // CUnitTypeBelowCountCondition — vtable 0x491418, size 0x10, base CVictoryCondition
    "CUnitTypeBelowCountCondition": ["CVictoryCondition", (o) => {
        o.player = 0;
        o.unitType = 0;
        o.countLimit = 0;
    }],
    // CLocalPlayerDeadCondition — vtable 0x491424, size 0x4, base CVictoryCondition
    "CLocalPlayerDeadCondition": ["CVictoryCondition", (o) => {
    }],
    // CNetPlayerSlot — vtable 0x48df50, size 0xe0, base CRefItem
    "CNetPlayerSlot": ["CRefItem", (o) => {
        o.outgoingQueue = zeroInit({}, "CList");
        o.unackedList = zeroInit({}, "CList");
        o.receivedList = zeroInit({}, "CList");
        o.turnPacketList = zeroInit({}, "CList");
        o.archivedTurnList = zeroInit({}, "CList");
        o.nextSendSeq = 0;
        o.lastInOrderSeq = 0;
        o.lastReceiveTick = 0;
        o.lastSendTick = 0;
        o.turnEndCount = 0;
        o.inGameFlag = 0;
        o.connectedFlag = 0;
        o.dropNoticeCount = 0;
        o.dropTurn = 0;
        o.recoveryPeerId = 0;
        o.dropReason = 0;
        o.listedMark = 0;
        o.peerAddress = zeroInit({}, "SOCKADDR_IN");
        o.playerId = 0;
        o.localPlayerId = 0;
        o.roundTripSamples = new Int32Array(10);
        o.pingSendTimes = new Int32Array(10);
        o.pingRingIndex = 0;
    }],
    // CNewGameScreen — vtable None, size 0x510, base None
    "CNewGameScreen": [null, (o) => {
        o.backgroundSurface = 0;
        o.buttonSurface = 0;
        o.palette = 0;
        o.hoveredButton = 0;
        o.maxPlayersSpinner = zeroInit({}, "CScrollBar");
        o.newGameOptionSpinner = zeroInit({}, "CScrollBar");
        o.playerListScrollBar = zeroInit({}, "CScrollBar");
        o.mapListScrollBar = zeroInit({}, "CScrollBar");
        o.playerInfoTextInput = zeroInit({}, "CTextWidget");
        o.startingMoneySpinner = zeroInit({}, "CScrollBar");
        o.tickBoxState = 0;
        o.titleText = "";
        o.localPlayerId = 0;
        o.playerEntries = zeroInit({}, "CLobbyPlayerList");
        o.pruneCounter = 0;
        o.registeredPeerId = 0;
        o.registeredGameKey = 0;
        o.mapList = zeroInit({}, "CMapList");
        o.isAnnounceDirty = 0;
        o.canStartGame = 0;
        o.hasSelectedPlayer = 0;
        o.lastAnnounceTick = 0;
        o.lastStatusTick = 0;
        o.gameDescriptionInput = zeroInit({}, "CTextWidget");
        o.lastDescriptionLength = 0;
        o.isJoinRequestSent = 0;
    }],
    // CObList — vtable 0x475910, size 0x14, base None
    "CObList": [null, (o) => {
        o.items = zeroInit({}, "CList");
    }],
    // CCollectorList — vtable 0x47ca98, size 0x14, base None
    "CCollectorList": [null, (o) => {
        o.items = zeroInit({}, "CList");
    }],
    // CSchedulerBucket — vtable 0x477828, size 0x14, base None (embedded only)
    "CSchedulerBucket": [null, (o) => {
        o.items = zeroInit({}, "CList");
    }],
    // CCoarseSchedulerBucket — vtable 0x477864, size 0x14, base None (embedded only)
    "CCoarseSchedulerBucket": [null, (o) => {
        o.items = zeroInit({}, "CList");
    }],
    // CLobbyPlayerList — vtable None, size 0x10, base None
    "CLobbyPlayerList": [null, (o) => {
        o.items = zeroInit({}, "CList");
    }],
    // CPacket — vtable 0x48d81c, size 0x10c, base CRefItem
    "CPacket": ["CRefItem", (o) => {
        o.payload = new Uint8Array(256);
        o.payloadLength = 0;
    }],
    // CPacketAck — vtable 0x48df48, size 0x134, base CPacket
    "CPacketAck": ["CPacket", (o) => {
        o.sequence = 0;
        o.playerId = 0;
        o.ackNumber = 0;
        o.resendCount = 0;
        o.peerAddress = zeroInit({}, "SOCKADDR_IN");
        o.lastSendTick = 0;
        o.firstSendTick = 0;
    }],
    // CPlayer — vtable 0x488858, size 0x1d4, base CGameObject
    "CPlayer": ["CGameObject", (o) => {
        o.cash = 0;
        o.netIncome = 0;
        o.grossIncome = 0;
        o.salaryExpenses = 0;
        o.playerName = "";
        o.alive = 0;
        o.totalPropertyValue = 0;
        o.bribeShares = new Float32Array(5);
        o.bribeTotals = new Int32Array(5);
        o.favourPoints = new Float32Array(5);
        o.playerIndex = 0;
        o.recruitBaseId = 0;
        o.categoryIncome = new Int32Array(5);
        o.categoryBuildingCount = new Int32Array(5);
        o.categoryMarketShare = new Float32Array(5);
        o.categoryIncomeMultiplier = new Float32Array(5);
        o.fbiRaidStartTime = 0;
        o.investigationStartTime = 0;
        o.rumourStartTime = 0;
        o.episodePlayerId = 0;
        o.relationTable = Array.from({ length: 16 }, () => zeroInit({}, "CPlayer@0x130[]"));
        o.timedEffectTimes = Array.from({ length: 8 }, () => zeroInit({}, "CPtr"));
        o.messageGroup = 0;
        o.bribePanelEnabled = 0;
    }],
    // CPlayer@0x130[] — vtable None, size 0x8, base None (inline struct of CPlayer)
    "CPlayer@0x130[]": [null, (o) => {
        o.playerId = 0;
        o.relation = 0;
    }],
    // CPoliceStation — vtable 0x47cc3c, size 0x48, base CStaticObject
    "CPoliceStation": ["CStaticObject", (o) => {
        o.isCancellingOrder = 0;
    }],
    // CPreferencesScreen — vtable None, size 0x288, base None
    "CPreferencesScreen": [null, (o) => {
        o.backgroundSurface = 0;
        o.buttonSurface = 0;
        o.palette = 0;
        o.hoveredButton = 0;
        o.playerNameInput = zeroInit({}, "CTextWidget");
        o.locationNameInput = zeroInit({}, "CTextWidget");
        o.viewInsetSlider = zeroInit({}, "CScrollBar");
        o.soundVolumeSlider = zeroInit({}, "CScrollBar");
        o.musicVolumeSlider = zeroInit({}, "CScrollBar");
        o.lastSoundVolume = 0;
        o.lastMusicVolume = 0;
    }],
    // CPtr — vtable None, size 0x4, base None
    "CPtr": [null, (o) => {
        o.value = 0;
    }],
    // CRT_tm — vtable None, size 0x24, base None (C runtime struct tm, 9 ints, returned by the gmtime/localtime shim; field order per the C standard)
    "CRT_tm": [null, (o) => {
        o.tm_sec = 0;
        o.tm_min = 0;
        o.tm_hour = 0;
        o.tm_mday = 0;
        o.tm_mon = 0;
        o.tm_year = 0;
        o.tm_wday = 0;
        o.tm_yday = 0;
        o.tm_isdst = 0;
    }],
    // CRefItem — vtable 0x477800, size 0x8, base None (root; fields end at +0x7)
    "CRefItem": [null, (o) => {
        o.tag = 0;
        o.refCount = 0;
    }],
    // CScheduledEvent — vtable 0x4777f0, size 0x14, base CObjectRef
    "CScheduledEvent": ["CObjectRef", (o) => {
        o.scheduledTime = zeroInit({}, "CPtr");
        o.eventCode = 0;
    }],
    // CObjectRef — vtable 0x4777f8, size 0xc, base CRefItem
    "CObjectRef": ["CRefItem", (o) => {
        o.target = 0;
    }],
    // CCollectorRecord — vtable 0x47cf20, size 0x18, base CRefItem
    "CCollectorRecord": ["CRefItem", (o) => {
        o.ownerId = 0;
        o.collectorId = 0;
        o.collectorActive = 0;
        o.timeStamp = zeroInit({}, "CPtr");
        o.unknown14 = 0;
    }],
    // CMessageLogEntry — vtable 0x48d48c, size 0x114, base CRefItem
    "CMessageLogEntry": ["CRefItem", (o) => {
        o.text = "";
        o.creationTick = 0;
        o.location = 0;
        o.messageKind = 0;
    }],
    // CGameSessionInfo — vtable 0x48d620, size 0x11c, base CRefItem
    "CGameSessionInfo": ["CRefItem", (o) => {
        o.sessionId = 0;
        o.versionCode = 0;
        o.hostPlayerName = "";
        o.playerCount = 0;
        o.maxPlayers = 0;
        o.gameTitle = "";
        o.versionText = "";
        o.hostLocation = "";
        o.gameOption = 0;
        o.comment = "";
        o.description = "";
        o.chosenFlag = 0;
        o.isValid = 0;
        o.address = zeroInit({}, "SOCKADDR_IN");
        o.hostName = "";
        o.port = 0;
    }],
    // CNetAddress — vtable 0x48d6b0, size 0x1c, base CRefItem
    "CNetAddress": ["CRefItem", (o) => {
        o.sinFamily = 0;
        o.sinPort = 0;
        o.sinAddr = 0;
        o.isActive = 0;
    }],
    // CGameSetupPlayer — vtable 0x48d8c4, size 0x64, base CRefItem
    "CGameSetupPlayer": ["CRefItem", (o) => {
        o.playerId = 0;
        o.readyFlag = 0;
        o.playerName = "";
        o.infoValue20 = 0;
        o.infoText = "";
        o.presentFlag = 0;
        o.selectedFlag = 0;
        o.infoValue60 = 0;
    }],
    // CTcpClientConnection — vtable 0x48d8d0, size 0x1c, base CRefItem
    "CTcpClientConnection": ["CRefItem", (o) => {
        o.errorCode = 0;
        o.socket = 0;
        o.playerNode = 0;
        o.server = 0;
        o.state = 0;
    }],
    // CMapListEntry — vtable 0x48dda8, size 0x210, base CRefItem
    "CMapListEntry": ["CRefItem", (o) => {
        o.mapName = "";
        o.displayText = "";
        o.selected = 0;
        o.playerCount = 0;
    }],
    // CAllyWindowIcon — vtable 0x48e228, size 0x18, base CRefItem
    "CAllyWindowIcon": ["CRefItem", (o) => {
        o.player = 0;
        o.world = 0;
        o.iconX = 0;
        o.iconY = 0;
    }],
    // CTickerText — vtable 0x48e234, size 0x108, base CRefItem
    "CTickerText": ["CRefItem", (o) => {
        o.nameText = "";
    }],
    // CMessageSendIcon — vtable 0x48e390, size 0x18, base CRefItem
    "CMessageSendIcon": ["CRefItem", (o) => {
        o.player = 0;
        o.world = 0;
        o.iconX = 0;
        o.iconY = 0;
    }],
    // CGameServerEntry — vtable 0x48e48c, size 0xcc, base CRefItem
    "CGameServerEntry": ["CRefItem", (o) => {
        o.nameText = "";
        o.commentText = "";
        o.entryNumber = 0;
        o.flagB0 = 0;
        o.selectedFlag = 0;
        o.isValid = 0;
        o.address = zeroInit({}, "SOCKADDR_IN");
    }],
    // CPendingLobbyMessage — vtable 0x48e4a4, size 0x14, base CRefItem
    "CPendingLobbyMessage": ["CRefItem", (o) => {
        o.lastSendTick = 0;
        o.packet = 0;
        o.ackId = 0;
    }],
    // CLobbyChatLine — vtable 0x48e4bc, size 0x138, base CRefItem
    "CLobbyChatLine": ["CRefItem", (o) => {
        o.text = "";
        o.lineOffsets = new Int32Array(10);
        o.lineCount = 0;
        o.messageId = 0;
        o.lines = [];
    }],
    // CLobbyPlayer — vtable 0x48e4c4, size 0x88, base CRefItem
    "CLobbyPlayer": ["CRefItem", (o) => {
        o.nameText = "";
        o.infoText = "";
        o.infoValue = 0;
        o.playerId = 0;
        o.presentMark = 0;
        o.isValid = 0;
    }],
    // CPendingServerPacket — vtable 0x48e7f4, size 0x14, base CRefItem
    "CPendingServerPacket": ["CRefItem", (o) => {
        o.lastSendTick = 0;
        o.packet = 0;
        o.sendCount = 0;
    }],
    // CMoneyRecipient — vtable 0x491358, size 0x10, base CRefItem
    "CMoneyRecipient": ["CRefItem", (o) => {
        o.player = 0;
        o.checked = 0;
    }],
    // CKickedGameEntry — vtable 0x491440, size 0x24, base CRefItem
    "CKickedGameEntry": ["CRefItem", (o) => {
        o.sessionId = 0;
        o.hostName = "";
        o.port = 0;
        o.timestamp = 0;
    }],
    // CResidentialBuilding — vtable 0x475790, size 0x48, base CStaticObject
    "CResidentialBuilding": ["CStaticObject", (o) => {
        o.inhabitants = 0;
    }],
    // CResidentialBuilding2 — vtable 0x475a90, size 0x48, base CResidentialBuilding
    "CResidentialBuilding2": ["CResidentialBuilding", (o) => {
    }],
    // CRoad — vtable 0x47d0bc, size 0x44, base CStaticObject
    "CRoad": ["CStaticObject", (o) => {
    }],
    // CRoad_S — vtable 0x47d230, size 0x44, base CRoad
    "CRoad_S": ["CRoad", (o) => {
    }],
    // CScheduler — vtable 0x477808, size 0x28, base None
    "CScheduler": [null, (o) => {
        o.pages = 0;
        o.yearOverflowCount = 0;
        o.currentDay = 0;
        o.currentHour = 0;
        o.currentMinute = 0;
        o.cursorPage = 0;
        o.cursorDay = 0;
        o.cursorHour = 0;
        o.cursorMinute = 0;
    }],
    // CCoarseScheduler — vtable 0x477844, size 0x30, base CScheduler
    "CCoarseScheduler": ["CScheduler", (o) => {
        o.slotPages = 0;
        o.currentSlot = 0;
    }],
    // CSoundSlot — vtable None, size 0x108, base None
    "CSoundSlot": [null, (o) => {
        o.wavePath = "";
        o.waveFormat = 0;
        o.soundBuffer = 0;
    }],
    // CStartNetScreen — vtable None, size 0x2dc, base None
    "CStartNetScreen": [null, (o) => {
        o.backgroundSurface = 0;
        o.buttonsSurface = 0;
        o.palette = 0;
        o.hoveredButton = 0;
        o.hasChosenSession = 0;
        o.hasServerReply = 0;
        o.silentTickCount = 0;
        o.isUnreachableWindowShown = 0;
        o.peerScrollBar = zeroInit({}, "CScrollBar");
        o.tickerX = 0;
        o.tickerCharIndex = 0;
        o.tickerNames = zeroInit({}, "CTickerTextList");
        o.animFrame = 0;
        o.lastAnimTick = 0;
        o.serverList = 0;
        o.serverScrollBar = zeroInit({}, "CScrollBar");
        o.isServerListOpen = 0;
        o.onlinePlayerCount = 0;
        o.serverStatus = 0;
        o.lobbyScrollBar = zeroInit({}, "CScrollBar");
        o.chatInput = zeroInit({}, "CTextWidget");
        o.joinedSlot = 0;
        o.keepaliveCounter = 0;
        o.pruneCounter = 0;
        o.chatLines = zeroInit({}, "CList");
        o.hostSockAddr = zeroInit({}, "SOCKADDR_IN");
        o.lobbyPlayers = zeroInit({}, "CList");
        o.messageSequence = 0;
        o.pendingMessages = zeroInit({}, "CList");
        o.lastKeepaliveTick = 0;
        o.leaveState = 0;
        o.chosenButton = 0;
        o.serverSelectTick = 0;
    }],
    // CStaticObject — vtable 0x475920, size 0x44, base CMapObject (inferred)
    "CStaticObject": ["CMapObject", (o) => {
        o.cellPos = 0;
        o.occupants = zeroInit({}, "CObList");
        o.parentBlock = 0;
    }],
    // CStringTable — vtable None, size 0x12c, base None (static instance)
    "CStringTable": [null, (o) => {
        o.language = 0;
    }],
    // CTextWidget — vtable 0x476650, size 0x48, base CTextWidgetBase
    "CTextWidget": ["CTextWidgetBase", (o) => {
        o.text = 0;
        o.capacity = 0;
        o.x = 0;
        o.y = 0;
        o.width = 0;
        o.height = 0;
        o.fontIndex = 0;
        o.caretPos = 0;
        o.scrollOffset = 0;
        o.isAltColor = 0;
        o.isScrollWhenFull = 0;
        o.lastBlinkTick = 0;
        o.isCaretVisible = 0;
    }],
    // CScrollBar — vtable 0x476658, size 0xa0, base CTextWidgetBase (embedded size)
    "CScrollBar": ["CTextWidgetBase", (o) => {
        o.minValue = 0;
        o.maxValue = 0;
        o.currentValue = 0;
        o.stepSize = 0;
        o.isVertical = 0;
        o.trackOrigin = 0;
        o.trackLength = 0;
        o.barLeft = 0;
        o.barTop = 0;
        o.barRight = 0;
        o.barBottom = 0;
        o.decButtonSrcRect = zeroInit({}, "RECT");
        o.incButtonSrcRect = zeroInit({}, "RECT");
        o.thumbSrcRect = zeroInit({}, "RECT");
        o.decButtonPressedSrcRect = zeroInit({}, "RECT");
        o.incButtonPressedSrcRect = zeroInit({}, "RECT");
        o.sourceSurface = 0;
        o.lastRepeatTick = 0;
        o.pressedPart = 0;
        o.stepMode = 0;
    }],
    // CTextWidgetBase — vtable 0x476648, size 0x14, base None (minimum; abstract)
    "CTextWidgetBase": [null, (o) => {
        o.widgetKind = 0;
        o.nextWidget = 0;
        o.prevWidget = 0;
        o.isFocused = 0;
    }],
    // CTile — vtable None, size 0x18, base None
    "CTile": [null, (o) => {
        o.width = 0;
        o.height = 0;
        o.frameCount = 0;
        o.imageIndex = 0;
        o.frameX = 0;
        o.frameY = 0;
    }],
    // CWorld — vtable 0x48d2f0, size 0x50c, base None
    "CWorld": [null, (o) => {
        o.mapWidth = 0;
        o.mapHeight = 0;
        o.halfMapWidth = 0;
        o.halfMapHeight = 0;
        o.cellGridRows = 0;
        o.objectTable = 0;
        o.objectCount = 0;
        o.categoryLists = Array.from({ length: 16 }, () => zeroInit({}, "CObList"));
        o.scheduler = 0;
        o.unused15e = 0;
        o.localPlayer = 0;
        o.gameTime = zeroInit({}, "CPtr");
        o.syncIntervalMs = 0;
        o.gameRunning = 0;
        o.timerObject = 0;
        o.notifyCallback = 0;
        o.notifyContext = 0;
        o.isHost = 0;
        o.isRelayMode = 0;
        o.localPlayerNumber = 0;
        o.playerCount = 0;
        o.phaseAckCount = 0;
        o.isLocalTurnDone = 0;
        o.localSessionId = 0;
        o.isEpisodeLoaded = 0;
        o.isLocalPlayerJoined = 0;
        o.isMapLoaded = 0;
        o.syncPhase = 0;
        o.startPositions = new Uint32Array(200);
        o.startPositionCount = 0;
        o.isRandomStart = 0;
        o.commandOutput = 0;
        o.commandInput = 0;
        o.categoryFactorTable = new Float32Array(5);
        o.isAlliedVictory = 0;
        o.initError = 0;
        o.categoryLevels = new Int16Array(6);
        o.startingMoney = 0;
        o.lastAppliedSyncPhase = 0;
        o.eventsPerTickBudget = 0;
        o.episodeIndex = 0;
    }],
    // DSBUFFERDESC — vtable None, size 0x14, base None
    "DSBUFFERDESC": [null, (o) => {
        o.field_0x0 = 0;
        o.field_0x4 = 0;
        o.field_0x8 = 0;
        o.field_0xc = 0;
        o.field_0x10 = 0;
    }],
    // MIDIHDR_block — vtable None, size 0x40, base None (header; data follows at +0x40, record stride field_0x10+0x40)
    "MIDIHDR_block": [null, (o) => {
        o.field_0x0 = 0;
        o.field_0x4 = 0;
        o.field_0x8 = 0;
        o.field_0xc = 0;
        o.field_0x10 = 0;
        o.field_0x14 = 0;
    }],
    // MMCKINFO — vtable None, size 0x14, base None
    "MMCKINFO": [null, (o) => {
        o.field_0x0 = 0;
        o.field_0x4 = 0;
        o.field_0x8 = 0;
        o.field_0xc = 0;
        o.field_0x10 = 0;
    }],
    // CRelayPlayer — vtable None, size 0x80, base None
    "CRelayPlayer": [null, (o) => {
        o.session = 0;
        o.sentOffset = 0;
        o.prevNode = 0;
        o.nextNode = 0;
        o.nodeState = 0;
        o.ackedTurn = 0;
        o.playerId = 0;
        o.startOffset = 0;
    }],
    // CRelayGame — vtable None, size 0x8c, base None
    "CRelayGame": [null, (o) => {
        o.logFile = 0;
        o.firstPlayer = 0;
        o.lastPlayer = 0;
        o.playerNodeCount = 0;
        o.connectedPlayerCount = 0;
        o.turnDoneCount = 0;
        o.currentTurn = 0;
        o.lastPlayerId = 0;
        o.logLength = 0;
        o.unknown80 = 0;
        o.unknown84 = 0;
        o.useState = 0;
    }],
    // RECT — vtable None, size 0x10, base None
    "RECT": [null, (o) => {
        o.left = 0;
        o.top = 0;
        o.right = 0;
        o.bottom = 0;
    }],
    // SOCKADDR_IN — vtable None, size 0x10, base None
    "SOCKADDR_IN": [null, (o) => {
        o.sinFamily = 0;
        o.sinPort = 0;
        o.sinAddr = 0;
        o.sinZero = new Uint8Array(8);
    }],
    // ScenarioText — vtable None, size 0x4c, base None
    "ScenarioText": [null, (o) => {
        o.name = 0;
        o.storyLines = new Array(14).fill(0);
        o.objectiveLines = new Array(3).fill(0);
        o.mapName = 0;
    }],
    // W32_BITMAP — vtable None, size 0x18, base None (Win32 SDK BITMAP)
    "W32_BITMAP": [null, (o) => {
        o.field_0x0 = 0;
        o.field_0x4 = 0;
        o.field_0x8 = 0;
        o.field_0xc = 0;
        o.field_0x10 = 0;
        o.field_0x12 = 0;
        o.field_0x14 = 0;
    }],
    // W32_BITMAPINFOHEADER — vtable None, size 0x28, base None (Win32 SDK BITMAPINFOHEADER)
    "W32_BITMAPINFOHEADER": [null, (o) => {
        o.field_0x0 = 0;
        o.field_0x4 = 0;
        o.field_0x8 = 0;
        o.field_0xc = 0;
        o.field_0xe = 0;
        o.field_0x10 = 0;
        o.field_0x14 = 0;
        o.field_0x18 = 0;
        o.field_0x1c = 0;
        o.field_0x20 = 0;
        o.field_0x24 = 0;
    }],
    // W32_DDBLTFX — vtable None, size 0x64, base None (DirectX SDK DDBLTFX)
    "W32_DDBLTFX": [null, (o) => {
        o.field_0x0 = 0;
        o.field_0x4 = 0;
        o.field_0x8 = 0;
        o.field_0xc = 0;
        o.field_0x10 = 0;
        o.field_0x14 = 0;
        o.field_0x18 = 0;
        o.field_0x1c = 0;
        o.field_0x20 = 0;
        o.field_0x24 = 0;
        o.field_0x28 = 0;
        o.field_0x2c = 0;
        o.field_0x30 = 0;
        o.field_0x34 = 0;
        o.field_0x38 = 0;
        o.field_0x3c = 0;
        o.field_0x40 = 0;
        o.field_0x44 = 0;
        o.field_0x48 = 0;
        o.field_0x4c = 0;
        o.field_0x50 = 0;
        o.field_0x54 = zeroInit({}, "W32_DDCOLORKEY");
        o.field_0x5c = zeroInit({}, "W32_DDCOLORKEY");
    }],
    // W32_DDCOLORKEY — vtable None, size 0x8, base None (DirectX SDK DDCOLORKEY)
    "W32_DDCOLORKEY": [null, (o) => {
        o.field_0x0 = 0;
        o.field_0x4 = 0;
    }],
    // W32_DDPIXELFORMAT — vtable None, size 0x20, base None (DirectX SDK DDPIXELFORMAT)
    "W32_DDPIXELFORMAT": [null, (o) => {
        o.field_0x0 = 0;
        o.field_0x4 = 0;
        o.field_0x8 = 0;
        o.field_0xc = 0;
        o.field_0x10 = 0;
        o.field_0x14 = 0;
        o.field_0x18 = 0;
        o.field_0x1c = 0;
    }],
    // W32_DDSCAPS — vtable None, size 0x4, base None (DirectX SDK DDSCAPS)
    "W32_DDSCAPS": [null, (o) => {
        o.field_0x0 = 0;
    }],
    // W32_DDSURFACEDESC — vtable None, size 0x6c, base None (DirectX 3/5 SDK DDSURFACEDESC)
    "W32_DDSURFACEDESC": [null, (o) => {
        o.field_0x0 = 0;
        o.field_0x4 = 0;
        o.field_0x8 = 0;
        o.field_0xc = 0;
        o.field_0x10 = 0;
        o.field_0x14 = 0;
        o.field_0x18 = 0;
        o.field_0x1c = 0;
        o.field_0x20 = 0;
        o.field_0x24 = 0;
        o.field_0x28 = zeroInit({}, "W32_DDCOLORKEY");
        o.field_0x30 = zeroInit({}, "W32_DDCOLORKEY");
        o.field_0x38 = zeroInit({}, "W32_DDCOLORKEY");
        o.field_0x40 = zeroInit({}, "W32_DDCOLORKEY");
        o.field_0x48 = zeroInit({}, "W32_DDPIXELFORMAT");
        o.field_0x68 = 0;
    }],
    // W32_DSBUFFERDESC — vtable None, size 0x14, base None (dsound.h (DirectX 5 SDK) DSBUFFERDESC; same shape as DSBUFFERDESC above)
    "W32_DSBUFFERDESC": [null, (o) => {
        o.field_0x0 = 0;
        o.field_0x4 = 0;
        o.field_0x8 = 0;
        o.field_0xc = 0;
        o.field_0x10 = 0;
    }],
    // W32_HOSTENT — vtable None, size 0x10, base None (winsock.h HOSTENT; returned by gethostbyname, host-owned)
    "W32_HOSTENT": [null, (o) => {
        o.field_0x0 = 0;
        o.field_0x4 = 0;
        o.field_0x8 = 0;
        o.field_0xa = 0;
        o.field_0xc = 0;
    }],
    // W32_LOGPALETTE — vtable None, size 0x404, base None (Win32 SDK LOGPALETTE with 256 entries = 0x404 bytes; the game allocates 0x408, and the 4 bytes past palPalEntry[255] have no field)
    "W32_LOGPALETTE": [null, (o) => {
        o.field_0x0 = 0;
        o.field_0x2 = 0;
        o.field_0x4 = Array.from({ length: 256 }, () => zeroInit({}, "W32_PALETTEENTRY"));
    }],
    // W32_MSG — vtable None, size 0x1c, base None (Win32 SDK MSG)
    "W32_MSG": [null, (o) => {
        o.hwnd = 0;
        o.message = 0;
        o.wParam = 0;
        o.lParam = 0;
        o.time = 0;
        o.pt = zeroInit({}, "W32_POINT");
    }],
    // W32_PALETTEENTRY — vtable None, size 0x4, base None (Win32 SDK PALETTEENTRY)
    "W32_PALETTEENTRY": [null, (o) => {
        o.field_0x0 = 0;
        o.field_0x1 = 0;
        o.field_0x2 = 0;
        o.field_0x3 = 0;
    }],
    // W32_POINT — vtable None, size 0x8, base None (Win32 SDK POINT)
    "W32_POINT": [null, (o) => {
        o.x = 0;
        o.y = 0;
    }],
    // W32_RECT — vtable None, size 0x10, base None (Win32 SDK RECT)
    "W32_RECT": [null, (o) => {
        o.left = 0;
        o.top = 0;
        o.right = 0;
        o.bottom = 0;
    }],
    // W32_RGBQUAD — vtable None, size 0x4, base None (Win32 SDK RGBQUAD)
    "W32_RGBQUAD": [null, (o) => {
        o.field_0x0 = 0;
        o.field_0x1 = 0;
        o.field_0x2 = 0;
        o.field_0x3 = 0;
    }],
    // W32_SIZE — vtable None, size 0x8, base None (Win32 SDK SIZE)
    "W32_SIZE": [null, (o) => {
        o.cx = 0;
        o.cy = 0;
    }],
    // W32_WNDCLASSA — vtable None, size 0x28, base None (Win32 SDK WNDCLASSA)
    "W32_WNDCLASSA": [null, (o) => {
        o.style = 0;
        o.lpfnWndProc = 0;
        o.cbClsExtra = 0;
        o.cbWndExtra = 0;
        o.hInstance = 0;
        o.hIcon = 0;
        o.hCursor = 0;
        o.hbrBackground = 0;
        o.lpszMenuName = 0;
        o.lpszClassName = 0;
    }],
    // W32_WSADATA — vtable None, size 0x190, base None (WinSock 1.1 SDK WSADATA; WSADESCRIPTION_LEN 256, WSASYS_STATUS_LEN 128, 2 bytes padding at +0x18a)
    "W32_WSADATA": [null, (o) => {
        o.field_0x0 = 0;
        o.field_0x2 = 0;
        o.field_0x4 = new Uint8Array(257);
        o.field_0x105 = new Uint8Array(129);
        o.field_0x186 = 0;
        o.field_0x188 = 0;
        o.field_0x18c = 0;
    }],
    // WAVEFORMATEX — vtable None, size 0x12, base None (cbExtra follows)
    "WAVEFORMATEX": [null, (o) => {
        o.field_0x0 = 0;
        o.field_0x2 = 0;
        o.field_0x4 = 0;
        o.field_0x8 = 0;
        o.field_0xc = 0;
        o.field_0xe = 0;
        o.field_0x10 = 0;
    }],
};

// cls -> sizeof(cls) in bytes, used by the CRT block functions to bound a struct range and to tell an embedded
// struct element of an ElemPtr from a pointer element. 0 = size not known.
export const LAYOUT_SIZE: Record<string, number> = {
    "CCreditsScreen": 0x18,
    "CMainMenuScreen": 0x40,
    "CTileSet": 0x2c,
    "CGameEndScreen": 0x80,
    "CAllyWindow": 0x20,
    "CMessageSendWindow": 0x20,
    "CRankWindow": 0x1c,
    "CMoneyWindow": 0xbc,
    "CScenarioScreen": 0xc8,
    "CVideoPlayer": 0x8,
    "CAIPlayer": 0x244,
    "CApp": 0x10844,
    "CAppConfig": 0x424,
    "CAppStats": 0x1f18,
    "CListServerLink": 0x30,
    "CServerList": 0x14,
    "CKickedGameList": 0x10,
    "CGameList": 0x14,
    "CBlockBase": 0x64,
    "CDatagram": 0x11c,
    "CBusinessBuilding": 0xd8,
    "CCDAudio": 0x20,
    "CCListCommunication": 0x194,
    "CCUDPGameCommunication": 0x2c8,
    "CCUDPGameServerComm": 0x208,
    "CCadillac": 0x10c,
    "CCharacter": 0xfc,
    "CCityBlock": 0x68,
    "CCommand": 0x28,
    "CMovementCommand": 0x5c,
    "CMovementCommand@0x3c[]": 0x4,
    "CCopMoveCommand": 0x5c,
    "CPoliceArrestCommand": 0x78,
    "CCollectorCommand": 0x70,
    "CBuyBusinessCommand": 0x28,
    "CUpgradeBusinessCommand": 0x38,
    "CRecruitCommand": 0x38,
    "CUnitOrderCommand": 0x60,
    "CObjectActionCommand": 0x28,
    "CBribeAllocationCommand": 0x28,
    "CBuildHQCommand": 0x28,
    "CRepairCommand": 0x30,
    "CPoliceRaidCommand": 0x6c,
    "CExtortCommand": 0x64,
    "CVoiceMessageCommand": 0x28,
    "CSetAllianceCommand": 0x28,
    "CBoardCarCommand": 0x60,
    "CPatrolCommand": 0x68,
    "CStealCommand": 0x60,
    "CGiveMoneyCommand": 0x28,
    "CDemoTimeoutCommand": 0x28,
    "CControl": 0x10,
    "CMapSetupControl": 0x7878,
    "CMapSetupControl@0x1e[]": 0x6,
    "CMapSetupControl@0x754e[]": 0x4,
    "CAddPlayerControl": 0x78,
    "CAddEpisodePlayerControl": 0x80,
    "CStartGameControl": 0x10,
    "CTurnAckControl": 0x14,
    "CTurnBeginControl": 0x14,
    "CJoinRequestControl": 0x18,
    "CAssignPlayerNumberControl": 0x18,
    "CJoinConfirmedControl": 0x18,
    "CMapBlockChunkControl": 0x8c,
    "CMapBlockChunkControl@0x10[]": 0x6,
    "CMapStartPointChunkControl": 0x8c,
    "CMapStartPointChunkControl@0x10[]": 0x4,
    "CNoOpControl": 0x10,
    "CCop": 0x48,
    "CPoliceCar": 0x44,
    "CDSoundStream": 0x68,
    "CEmptyLot": 0x44,
    "CEmptyLotSprite": 0x48,
    "CEmptyLot_G": 0x44,
    "CEmptyLot_I": 0x44,
    "CFactoryObject": 0x10,
    "CFootprintObject": 0x78,
    "CGameCommunication": 0x4,
    "CGameInput": 0x8,
    "CGameInput_File": 0,
    "CGameInput_Packet": 0x114,
    "CGameInput_Text": 0,
    "CGameObject": 0x10,
    "CTurnSyncTimer": 0x20,
    "CGameOutput": 0x4,
    "CGameOutput_Text": 0x110,
    "CGameScreen": 0xaf4,
    "CHotelHQ": 0x50,
    "CHudButton": 0x78,
    "CInfoWindow": 0x6c4,
    "CJoinGameScreen": 0x29c,
    "CLicenceScreen": 0x228,
    "CList": 0x10,
    "CListNode": 0x18,
    "CStringKeyListNode": 0x1c,
    "CLocalPlayer": 0x1d4,
    "CMapList": 0x10,
    "CMapObject": 0x28,
    "CMidiMusic": 0x38,
    "CMidiStream": 0x2c,
    "CMmChunk": 0x14,
    "CMmio": 0x4,
    "CMmioInfo": 0x48,
    "CMobileObject": 0x3c,
    "CMsgLog": 0x10,
    "CTickerTextList": 0x14,
    "CVictoryCondition": 0x4,
    "CNetIncomeCondition": 0xc,
    "CAnyMarketShareCondition": 0,
    "CRecruitUnitTypeCondition": 0xc,
    "COwnInDistrictCondition": 0,
    "CCaptureInDistrictCondition": 0xc,
    "CMarketShareCondition": 0x10,
    "CBusinessCountCondition": 0x10,
    "CUnitTypeEliminatedCondition": 0xc,
    "CReachLocationCondition": 0x14,
    "CBusinessesInAreaCondition": 0x18,
    "CExactUnitReachLocationCondition": 0,
    "CPlayerEliminatedCondition": 0x8,
    "CLastPlayerStandingCondition": 0x4,
    "CUnitTypeBelowCountCondition": 0x10,
    "CLocalPlayerDeadCondition": 0x4,
    "CNetPlayerSlot": 0xe0,
    "CNewGameScreen": 0x510,
    "CObList": 0x14,
    "CCollectorList": 0x14,
    "CSchedulerBucket": 0x14,
    "CCoarseSchedulerBucket": 0x14,
    "CLobbyPlayerList": 0x10,
    "CPacket": 0x10c,
    "CPacketAck": 0x134,
    "CPlayer": 0x1d4,
    "CPlayer@0x130[]": 0x8,
    "CPoliceStation": 0x48,
    "CPreferencesScreen": 0x288,
    "CPtr": 0x4,
    "CRT_tm": 0x24,
    "CRefItem": 0x8,
    "CScheduledEvent": 0x14,
    "CObjectRef": 0xc,
    "CCollectorRecord": 0x18,
    "CMessageLogEntry": 0x114,
    "CGameSessionInfo": 0x11c,
    "CNetAddress": 0x1c,
    "CGameSetupPlayer": 0x64,
    "CTcpClientConnection": 0x1c,
    "CMapListEntry": 0x210,
    "CAllyWindowIcon": 0x18,
    "CTickerText": 0x108,
    "CMessageSendIcon": 0x18,
    "CGameServerEntry": 0xcc,
    "CPendingLobbyMessage": 0x14,
    "CLobbyChatLine": 0x138,
    "CLobbyPlayer": 0x88,
    "CPendingServerPacket": 0x14,
    "CMoneyRecipient": 0x10,
    "CKickedGameEntry": 0x24,
    "CResidentialBuilding": 0x48,
    "CResidentialBuilding2": 0x48,
    "CRoad": 0x44,
    "CRoad_S": 0x44,
    "CScheduler": 0x28,
    "CCoarseScheduler": 0x30,
    "CSoundSlot": 0x108,
    "CStartNetScreen": 0x2dc,
    "CStaticObject": 0x44,
    "CStringTable": 0x12c,
    "CTextWidget": 0x48,
    "CScrollBar": 0xa0,
    "CTextWidgetBase": 0x14,
    "CTile": 0x18,
    "CWorld": 0x50c,
    "DSBUFFERDESC": 0x14,
    "MIDIHDR_block": 0x40,
    "MMCKINFO": 0x14,
    "CRelayPlayer": 0x80,
    "CRelayGame": 0x8c,
    "RECT": 0x10,
    "SOCKADDR_IN": 0x10,
    "ScenarioText": 0x4c,
    "W32_BITMAP": 0x18,
    "W32_BITMAPINFOHEADER": 0x28,
    "W32_DDBLTFX": 0x64,
    "W32_DDCOLORKEY": 0x8,
    "W32_DDPIXELFORMAT": 0x20,
    "W32_DDSCAPS": 0x4,
    "W32_DDSURFACEDESC": 0x6c,
    "W32_DSBUFFERDESC": 0x14,
    "W32_HOSTENT": 0x10,
    "W32_LOGPALETTE": 0x404,
    "W32_MSG": 0x1c,
    "W32_PALETTEENTRY": 0x4,
    "W32_POINT": 0x8,
    "W32_RECT": 0x10,
    "W32_RGBQUAD": 0x4,
    "W32_SIZE": 0x8,
    "W32_WNDCLASSA": 0x28,
    "W32_WSADATA": 0x190,
    "WAVEFORMATEX": 0x12,
};

/**
 * The storage type of a layout field: a C integer type, a float, a pointer (any reference, or 0 for NULL), an array
 * (count elements described by elem) or an embedded struct (the layout named by nested). 'f64' is understood by the
 * CRT struct serializer although no layout has a double field.
 */
export type LayoutType = 'i8' | 'u8' | 'i16' | 'u16' | 'i32' | 'u32' | 'f32' | 'f64' | 'ptr' | 'array' | 'struct';
/** The shape of a field or array element: byte width and type, plus the element of an array / the layout of a struct. */
export interface LayoutElem {
    width: number;
    type: LayoutType;
    nested?: string;
    count?: number;
    elem?: LayoutElem;
}
/** A field at byte offset off; key is its layout name field_0xNN (slotKey gives the property that stores it). */
export interface LayoutField extends LayoutElem {
    off: number;
    key: string;
}
// cls -> the fields of cls and its base chain, sorted by byte offset.
export const LAYOUT_FIELDS: Record<string, readonly LayoutField[]> = {
    "CCreditsScreen": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "i32" },
    ]),
    "CMainMenuScreen": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "u32" },
        { off: 0x14, key: "field_0x14", width: 20, type: "array", count: 5, elem: { width: 4, type: "i32" } },
        { off: 0x28, key: "field_0x28", width: 20, type: "array", count: 5, elem: { width: 4, type: "i32" } },
        { off: 0x3c, key: "field_0x3c", width: 4, type: "i32" },
    ]),
    "CTileSet": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "i32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "i32" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 4, type: "i32" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 1, type: "u8" },
    ]),
    "CGameEndScreen": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "ptr" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "i32" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "u32" },
        { off: 0x20, key: "field_0x20", width: 72, type: "struct", nested: "CTextWidget" },
        { off: 0x68, key: "field_0x68", width: 16, type: "struct", nested: "CMsgLog" },
        { off: 0x78, key: "field_0x78", width: 4, type: "i32" },
        { off: 0x7c, key: "field_0x7c", width: 4, type: "i32" },
    ]),
    "CAllyWindow": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "i32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "ptr" },
        { off: 0x10, key: "field_0x10", width: 16, type: "struct", nested: "CList" },
    ]),
    "CMessageSendWindow": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "i32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "ptr" },
        { off: 0x10, key: "field_0x10", width: 16, type: "struct", nested: "CList" },
    ]),
    "CRankWindow": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "i32" },
        { off: 0x8, key: "field_0x8", width: 20, type: "array", count: 5, elem: { width: 4, type: "i32" } },
    ]),
    "CMoneyWindow": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "i32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 160, type: "struct", nested: "CScrollBar" },
        { off: 0xac, key: "field_0xac", width: 16, type: "struct", nested: "CList" },
    ]),
    "CScenarioScreen": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 16, type: "struct", nested: "CMapList" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 160, type: "struct", nested: "CScrollBar" },
    ]),
    "CVideoPlayer": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
    ]),
    "CAIPlayer": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "i32" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 100, type: "array", count: 100, elem: { width: 1, type: "i8" } },
        { off: 0x88, key: "field_0x88", width: 4, type: "i32" },
        { off: 0x8c, key: "field_0x8c", width: 4, type: "i32" },
        { off: 0x90, key: "field_0x90", width: 20, type: "array", count: 5, elem: { width: 4, type: "f32" } },
        { off: 0xa4, key: "field_0xa4", width: 20, type: "array", count: 5, elem: { width: 4, type: "i32" } },
        { off: 0xb8, key: "field_0xb8", width: 20, type: "array", count: 5, elem: { width: 4, type: "f32" } },
        { off: 0xcc, key: "field_0xcc", width: 2, type: "i16" },
        { off: 0xce, key: "field_0xce", width: 2, type: "u16" },
        { off: 0xd0, key: "field_0xd0", width: 20, type: "array", count: 5, elem: { width: 4, type: "i32" } },
        { off: 0xe4, key: "field_0xe4", width: 20, type: "array", count: 5, elem: { width: 4, type: "i32" } },
        { off: 0xf8, key: "field_0xf8", width: 20, type: "array", count: 5, elem: { width: 4, type: "f32" } },
        { off: 0x10c, key: "field_0x10c", width: 20, type: "array", count: 5, elem: { width: 4, type: "f32" } },
        { off: 0x120, key: "field_0x120", width: 4, type: "i32" },
        { off: 0x124, key: "field_0x124", width: 4, type: "i32" },
        { off: 0x128, key: "field_0x128", width: 4, type: "i32" },
        { off: 0x12c, key: "field_0x12c", width: 2, type: "i16" },
        { off: 0x130, key: "field_0x130", width: 128, type: "array", count: 16, elem: { width: 8, type: "struct", nested: "CPlayer@0x130[]" } },
        { off: 0x1b0, key: "field_0x1b0", width: 32, type: "array", count: 8, elem: { width: 4, type: "struct", nested: "CPtr" } },
        { off: 0x1d0, key: "field_0x1d0", width: 2, type: "i16" },
        { off: 0x1d2, key: "field_0x1d2", width: 2, type: "i16" },
        { off: 0x1d4, key: "field_0x1d4", width: 4, type: "i32" },
        { off: 0x1d8, key: "field_0x1d8", width: 4, type: "i32" },
        { off: 0x1dc, key: "field_0x1dc", width: 4, type: "i32" },
        { off: 0x1e0, key: "field_0x1e0", width: 4, type: "i32" },
        { off: 0x1e4, key: "field_0x1e4", width: 4, type: "i32" },
        { off: 0x1e8, key: "field_0x1e8", width: 4, type: "i32" },
        { off: 0x1ec, key: "field_0x1ec", width: 4, type: "i32" },
        { off: 0x1f0, key: "field_0x1f0", width: 4, type: "ptr" },
        { off: 0x1f4, key: "field_0x1f4", width: 4, type: "ptr" },
        { off: 0x1f8, key: "field_0x1f8", width: 4, type: "i32" },
        { off: 0x210, key: "field_0x210", width: 52, type: "array", count: 13, elem: { width: 4, type: "i32" } },
    ]),
    "CApp": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "ptr" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 4, type: "i32" },
        { off: 0x24, key: "field_0x24", width: 4, type: "ptr" },
        { off: 0x28, key: "field_0x28", width: 4, type: "ptr" },
        { off: 0x2c, key: "field_0x2c", width: 4, type: "ptr" },
        { off: 0x30, key: "field_0x30", width: 4, type: "ptr" },
        { off: 0x34, key: "field_0x34", width: 4, type: "ptr" },
        { off: 0x38, key: "field_0x38", width: 4, type: "ptr" },
        { off: 0x3c, key: "field_0x3c", width: 4, type: "ptr" },
        { off: 0x40, key: "field_0x40", width: 4, type: "ptr" },
        { off: 0x44, key: "field_0x44", width: 4, type: "ptr" },
        { off: 0x48, key: "field_0x48", width: 4, type: "i32" },
        { off: 0x4c, key: "field_0x4c", width: 4, type: "ptr" },
        { off: 0x50, key: "field_0x50", width: 4, type: "ptr" },
        { off: 0x54, key: "field_0x54", width: 4, type: "ptr" },
        { off: 0x58, key: "field_0x58", width: 4, type: "ptr" },
        { off: 0x5c, key: "field_0x5c", width: 4, type: "ptr" },
        { off: 0x60, key: "field_0x60", width: 4, type: "ptr" },
        { off: 0x64, key: "field_0x64", width: 4, type: "ptr" },
        { off: 0x68, key: "field_0x68", width: 20, type: "struct", nested: "CGameList" },
        { off: 0x7c, key: "field_0x7c", width: 4, type: "i32" },
        { off: 0x80, key: "field_0x80", width: 80, type: "array", count: 80, elem: { width: 1, type: "i8" } },
        { off: 0xd0, key: "field_0xd0", width: 2, type: "i16" },
        { off: 0xd4, key: "field_0xd4", width: 4, type: "i32" },
        { off: 0xd8, key: "field_0xd8", width: 4, type: "i32" },
        { off: 0xdc, key: "field_0xdc", width: 4, type: "i32" },
        { off: 0xe0, key: "field_0xe0", width: 4, type: "ptr" },
        { off: 0xe4, key: "field_0xe4", width: 4, type: "ptr" },
        { off: 0xe8, key: "field_0xe8", width: 54120, type: "array", count: 205, elem: { width: 264, type: "struct", nested: "CSoundSlot" } },
        { off: 0xd450, key: "field_0xd450", width: 1060, type: "struct", nested: "CAppConfig" },
        { off: 0xd874, key: "field_0xd874", width: 4, type: "ptr" },
        { off: 0xd878, key: "field_0xd878", width: 4, type: "ptr" },
        { off: 0xd87c, key: "field_0xd87c", width: 4, type: "i32" },
        { off: 0xd880, key: "field_0xd880", width: 4, type: "i32" },
        { off: 0xd884, key: "field_0xd884", width: 4, type: "ptr" },
        { off: 0xd888, key: "field_0xd888", width: 4, type: "i32" },
        { off: 0xd88c, key: "field_0xd88c", width: 4100, type: "array", count: 4100, elem: { width: 1, type: "i8" } },
        { off: 0xe890, key: "field_0xe890", width: 4, type: "i32" },
        { off: 0xe894, key: "field_0xe894", width: 4, type: "i32" },
        { off: 0xe898, key: "field_0xe898", width: 4, type: "i32" },
        { off: 0xe89c, key: "field_0xe89c", width: 4, type: "i32" },
        { off: 0xe8a0, key: "field_0xe8a0", width: 4, type: "i32" },
        { off: 0xe8a4, key: "field_0xe8a4", width: 4, type: "i32" },
        { off: 0xe8a8, key: "field_0xe8a8", width: 4, type: "i32" },
        { off: 0xe8ac, key: "field_0xe8ac", width: 4, type: "i32" },
        { off: 0xe8b0, key: "field_0xe8b0", width: 4, type: "i32" },
        { off: 0xe8b4, key: "field_0xe8b4", width: 4, type: "ptr" },
        { off: 0xe8b8, key: "field_0xe8b8", width: 7960, type: "struct", nested: "CAppStats" },
        { off: 0x107d0, key: "field_0x107d0", width: 4, type: "i32" },
        { off: 0x107d4, key: "field_0x107d4", width: 4, type: "i32" },
        { off: 0x107d8, key: "field_0x107d8", width: 48, type: "struct", nested: "CListServerLink" },
        { off: 0x10808, key: "field_0x10808", width: 4, type: "i32" },
        { off: 0x1080c, key: "field_0x1080c", width: 4, type: "i32" },
        { off: 0x10810, key: "field_0x10810", width: 20, type: "struct", nested: "CServerList" },
        { off: 0x10824, key: "field_0x10824", width: 16, type: "struct", nested: "CLobbyPlayerList" },
        { off: 0x10834, key: "field_0x10834", width: 16, type: "struct", nested: "CKickedGameList" },
    ]),
    "CAppConfig": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 20, type: "array", count: 20, elem: { width: 1, type: "i8" } },
        { off: 0x14, key: "field_0x14", width: 4, type: "i32" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 800, type: "array", count: 10, elem: { width: 80, type: "array", count: 80, elem: { width: 1, type: "i8" } } },
        { off: 0x33c, key: "field_0x33c", width: 4, type: "i32" },
        { off: 0x340, key: "field_0x340", width: 12, type: "array", count: 12, elem: { width: 1, type: "i8" } },
        { off: 0x34c, key: "field_0x34c", width: 4, type: "i32" },
        { off: 0x350, key: "field_0x350", width: 4, type: "i32" },
        { off: 0x354, key: "field_0x354", width: 20, type: "array", count: 5, elem: { width: 4, type: "i32" } },
        { off: 0x368, key: "field_0x368", width: 80, type: "array", count: 80, elem: { width: 1, type: "i8" } },
        { off: 0x3b8, key: "field_0x3b8", width: 4, type: "i32" },
        { off: 0x3bc, key: "field_0x3bc", width: 4, type: "i32" },
        { off: 0x3c0, key: "field_0x3c0", width: 80, type: "array", count: 80, elem: { width: 1, type: "i8" } },
        { off: 0x410, key: "field_0x410", width: 2, type: "i16" },
        { off: 0x412, key: "field_0x412", width: 8, type: "array", count: 4, elem: { width: 2, type: "i16" } },
        { off: 0x41a, key: "field_0x41a", width: 8, type: "array", count: 4, elem: { width: 2, type: "i16" } },
    ]),
    "CAppStats": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 420, type: "array", count: 20, elem: { width: 21, type: "array", count: 21, elem: { width: 1, type: "i8" } } },
        { off: 0x1a4, key: "field_0x1a4", width: 80, type: "array", count: 20, elem: { width: 4, type: "ptr" } },
        { off: 0x1f4, key: "field_0x1f4", width: 2480, type: "array", count: 20, elem: { width: 124, type: "array", count: 31, elem: { width: 4, type: "i32" } } },
        { off: 0xba4, key: "field_0xba4", width: 2480, type: "array", count: 20, elem: { width: 124, type: "array", count: 31, elem: { width: 4, type: "i32" } } },
        { off: 0x1554, key: "field_0x1554", width: 2480, type: "array", count: 20, elem: { width: 124, type: "array", count: 31, elem: { width: 4, type: "i32" } } },
        { off: 0x1f04, key: "field_0x1f04", width: 4, type: "i32" },
        { off: 0x1f08, key: "field_0x1f08", width: 4, type: "i32" },
        { off: 0x1f0c, key: "field_0x1f0c", width: 4, type: "i32" },
        { off: 0x1f10, key: "field_0x1f10", width: 4, type: "i32" },
        { off: 0x1f14, key: "field_0x1f14", width: 4, type: "i32" },
    ]),
    "CListServerLink": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 16, type: "struct", nested: "CList" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "i32" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 16, type: "array", count: 16, elem: { width: 1, type: "u8" } },
    ]),
    "CServerList": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 16, type: "struct", nested: "CList" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
    ]),
    "CKickedGameList": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 16, type: "struct", nested: "CList" },
    ]),
    "CGameList": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 16, type: "struct", nested: "CList" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
    ]),
    "CBlockBase": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 2, type: "u16" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "i32" },
        { off: 0x2c, key: "field_0x2c", width: 20, type: "struct", nested: "CObList" },
        { off: 0x40, key: "field_0x40", width: 4, type: "ptr" },
        { off: 0x44, key: "field_0x44", width: 4, type: "i32" },
        { off: 0x48, key: "field_0x48", width: 4, type: "i32" },
        { off: 0x4c, key: "field_0x4c", width: 20, type: "struct", nested: "CCollectorList" },
        { off: 0x60, key: "field_0x60", width: 4, type: "struct", nested: "CPtr" },
    ]),
    "CDatagram": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 256, type: "array", count: 256, elem: { width: 1, type: "u8" } },
        { off: 0x108, key: "field_0x108", width: 4, type: "i32" },
        { off: 0x10c, key: "field_0x10c", width: 16, type: "array", count: 16, elem: { width: 1, type: "i8" } },
    ]),
    "CBusinessBuilding": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 2, type: "u16" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "i32" },
        { off: 0x2c, key: "field_0x2c", width: 20, type: "struct", nested: "CObList" },
        { off: 0x40, key: "field_0x40", width: 4, type: "ptr" },
        { off: 0x44, key: "field_0x44", width: 100, type: "array", count: 100, elem: { width: 1, type: "i8" } },
        { off: 0xa8, key: "field_0xa8", width: 4, type: "i32" },
        { off: 0xac, key: "field_0xac", width: 1, type: "i8" },
        { off: 0xb0, key: "field_0xb0", width: 4, type: "i32" },
        { off: 0xb4, key: "field_0xb4", width: 4, type: "i32" },
        { off: 0xb8, key: "field_0xb8", width: 4, type: "struct", nested: "CPtr" },
        { off: 0xbc, key: "field_0xbc", width: 2, type: "i16" },
        { off: 0xc0, key: "field_0xc0", width: 4, type: "f32" },
        { off: 0xc4, key: "field_0xc4", width: 4, type: "ptr" },
        { off: 0xc8, key: "field_0xc8", width: 4, type: "i32" },
        { off: 0xcc, key: "field_0xcc", width: 4, type: "i32" },
        { off: 0xd0, key: "field_0xd0", width: 4, type: "struct", nested: "CPtr" },
        { off: 0xd4, key: "field_0xd4", width: 4, type: "i32" },
    ]),
    "CCDAudio": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "i32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "u32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "i32" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
    ]),
    "CCListCommunication": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "i32" },
        { off: 0x4, key: "field_0x4", width: 256, type: "array", count: 256, elem: { width: 1, type: "i8" } },
        { off: 0x104, key: "field_0x104", width: 4, type: "i32" },
        { off: 0x108, key: "field_0x108", width: 16, type: "struct", nested: "SOCKADDR_IN" },
        { off: 0x118, key: "field_0x118", width: 4, type: "ptr" },
        { off: 0x11c, key: "field_0x11c", width: 16, type: "struct", nested: "CList" },
        { off: 0x12c, key: "field_0x12c", width: 16, type: "struct", nested: "CList" },
        { off: 0x13c, key: "field_0x13c", width: 4, type: "i32" },
        { off: 0x140, key: "field_0x140", width: 16, type: "struct", nested: "CList" },
        { off: 0x150, key: "field_0x150", width: 16, type: "struct", nested: "CList" },
        { off: 0x160, key: "field_0x160", width: 4, type: "ptr" },
        { off: 0x164, key: "field_0x164", width: 4, type: "i32" },
        { off: 0x168, key: "field_0x168", width: 4, type: "i32" },
        { off: 0x16c, key: "field_0x16c", width: 4, type: "i32" },
        { off: 0x170, key: "field_0x170", width: 16, type: "struct", nested: "SOCKADDR_IN" },
        { off: 0x180, key: "field_0x180", width: 16, type: "struct", nested: "SOCKADDR_IN" },
        { off: 0x190, key: "field_0x190", width: 2, type: "i16" },
    ]),
    "CCUDPGameCommunication": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "i32" },
        { off: 0x8, key: "field_0x8", width: 256, type: "array", count: 256, elem: { width: 1, type: "i8" } },
        { off: 0x108, key: "field_0x108", width: 4, type: "i32" },
        { off: 0x10c, key: "field_0x10c", width: 4, type: "ptr" },
        { off: 0x110, key: "field_0x110", width: 4, type: "ptr" },
        { off: 0x114, key: "field_0x114", width: 4, type: "i32" },
        { off: 0x118, key: "field_0x118", width: 12, type: "array", count: 3, elem: { width: 4, type: "i32" } },
        { off: 0x124, key: "field_0x124", width: 4, type: "i32" },
        { off: 0x128, key: "field_0x128", width: 4, type: "i32" },
        { off: 0x12c, key: "field_0x12c", width: 4, type: "i32" },
        { off: 0x130, key: "field_0x130", width: 4, type: "i32" },
        { off: 0x134, key: "field_0x134", width: 4, type: "i32" },
        { off: 0x138, key: "field_0x138", width: 4, type: "i32" },
        { off: 0x13c, key: "field_0x13c", width: 4, type: "i32" },
        { off: 0x140, key: "field_0x140", width: 4, type: "i32" },
        { off: 0x144, key: "field_0x144", width: 4, type: "i32" },
        { off: 0x148, key: "field_0x148", width: 4, type: "i32" },
        { off: 0x14c, key: "field_0x14c", width: 4, type: "i32" },
        { off: 0x150, key: "field_0x150", width: 4, type: "i32" },
        { off: 0x154, key: "field_0x154", width: 4, type: "i32" },
        { off: 0x158, key: "field_0x158", width: 16, type: "struct", nested: "CList" },
        { off: 0x168, key: "field_0x168", width: 16, type: "struct", nested: "CList" },
        { off: 0x178, key: "field_0x178", width: 16, type: "struct", nested: "CList" },
        { off: 0x188, key: "field_0x188", width: 16, type: "struct", nested: "CList" },
        { off: 0x198, key: "field_0x198", width: 4, type: "i32" },
        { off: 0x19c, key: "field_0x19c", width: 4, type: "i32" },
        { off: 0x1a0, key: "field_0x1a0", width: 4, type: "i32" },
        { off: 0x2a8, key: "field_0x2a8", width: 1, type: "i8" },
        { off: 0x2a9, key: "field_0x2a9", width: 1, type: "i8" },
        { off: 0x2ac, key: "field_0x2ac", width: 16, type: "struct", nested: "SOCKADDR_IN" },
        { off: 0x2bc, key: "field_0x2bc", width: 2, type: "i16" },
        { off: 0x2c0, key: "field_0x2c0", width: 4, type: "i32" },
        { off: 0x2c4, key: "field_0x2c4", width: 4, type: "i32" },
    ]),
    "CCUDPGameServerComm": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "i32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 16, type: "struct", nested: "SOCKADDR_IN" },
        { off: 0x24, key: "field_0x24", width: 16, type: "struct", nested: "SOCKADDR_IN" },
        { off: 0x34, key: "field_0x34", width: 256, type: "array", count: 256, elem: { width: 1, type: "i8" } },
        { off: 0x134, key: "field_0x134", width: 4, type: "i32" },
        { off: 0x138, key: "field_0x138", width: 4, type: "i32" },
        { off: 0x13c, key: "field_0x13c", width: 4, type: "i32" },
        { off: 0x140, key: "field_0x140", width: 4, type: "i32" },
        { off: 0x144, key: "field_0x144", width: 12, type: "array", count: 3, elem: { width: 4, type: "i32" } },
        { off: 0x150, key: "field_0x150", width: 4, type: "i32" },
        { off: 0x154, key: "field_0x154", width: 16, type: "struct", nested: "CList" },
        { off: 0x164, key: "field_0x164", width: 16, type: "struct", nested: "CList" },
        { off: 0x174, key: "field_0x174", width: 16, type: "struct", nested: "CList" },
        { off: 0x184, key: "field_0x184", width: 16, type: "struct", nested: "CList" },
        { off: 0x194, key: "field_0x194", width: 16, type: "struct", nested: "CList" },
        { off: 0x1a4, key: "field_0x1a4", width: 1, type: "i8" },
        { off: 0x1a6, key: "field_0x1a6", width: 2, type: "i16" },
        { off: 0x1a8, key: "field_0x1a8", width: 4, type: "i32" },
        { off: 0x1ac, key: "field_0x1ac", width: 4, type: "i32" },
        { off: 0x1b0, key: "field_0x1b0", width: 4, type: "i32" },
        { off: 0x1b4, key: "field_0x1b4", width: 40, type: "array", count: 10, elem: { width: 4, type: "i32" } },
        { off: 0x1dc, key: "field_0x1dc", width: 40, type: "array", count: 10, elem: { width: 4, type: "i32" } },
        { off: 0x204, key: "field_0x204", width: 4, type: "i32" },
    ]),
    "CCadillac": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 2, type: "u16" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "ptr" },
        { off: 0x2c, key: "field_0x2c", width: 4, type: "i32" },
        { off: 0x30, key: "field_0x30", width: 4, type: "i32" },
        { off: 0x34, key: "field_0x34", width: 2, type: "i16" },
        { off: 0x38, key: "field_0x38", width: 4, type: "i32" },
        { off: 0x3c, key: "field_0x3c", width: 100, type: "array", count: 100, elem: { width: 1, type: "i8" } },
        { off: 0xa0, key: "field_0xa0", width: 4, type: "i32" },
        { off: 0xa4, key: "field_0xa4", width: 4, type: "i32" },
        { off: 0xa8, key: "field_0xa8", width: 4, type: "ptr" },
        { off: 0xac, key: "field_0xac", width: 2, type: "i16" },
        { off: 0xb0, key: "field_0xb0", width: 4, type: "i32" },
        { off: 0xb4, key: "field_0xb4", width: 4, type: "i32" },
        { off: 0xb8, key: "field_0xb8", width: 4, type: "ptr" },
        { off: 0xbc, key: "field_0xbc", width: 4, type: "i32" },
        { off: 0xc0, key: "field_0xc0", width: 4, type: "i32" },
        { off: 0xc4, key: "field_0xc4", width: 4, type: "i32" },
        { off: 0xc8, key: "field_0xc8", width: 2, type: "i16" },
        { off: 0xca, key: "field_0xca", width: 2, type: "i16" },
        { off: 0xcc, key: "field_0xcc", width: 4, type: "struct", nested: "CPtr" },
        { off: 0xd0, key: "field_0xd0", width: 4, type: "struct", nested: "CPtr" },
        { off: 0xd4, key: "field_0xd4", width: 4, type: "i32" },
        { off: 0xd8, key: "field_0xd8", width: 4, type: "i32" },
        { off: 0xdc, key: "field_0xdc", width: 2, type: "i16" },
        { off: 0xe0, key: "field_0xe0", width: 4, type: "i32" },
        { off: 0xe4, key: "field_0xe4", width: 4, type: "ptr" },
        { off: 0xe8, key: "field_0xe8", width: 2, type: "i16" },
        { off: 0xea, key: "field_0xea", width: 2, type: "i16" },
        { off: 0xec, key: "field_0xec", width: 2, type: "i16" },
        { off: 0xf0, key: "field_0xf0", width: 4, type: "i32" },
        { off: 0xf4, key: "field_0xf4", width: 4, type: "i32" },
        { off: 0xf8, key: "field_0xf8", width: 2, type: "i16" },
        { off: 0xfc, key: "field_0xfc", width: 16, type: "array", count: 4, elem: { width: 4, type: "ptr" } },
    ]),
    "CCharacter": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 2, type: "u16" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "ptr" },
        { off: 0x2c, key: "field_0x2c", width: 4, type: "i32" },
        { off: 0x30, key: "field_0x30", width: 4, type: "i32" },
        { off: 0x34, key: "field_0x34", width: 2, type: "i16" },
        { off: 0x38, key: "field_0x38", width: 4, type: "i32" },
        { off: 0x3c, key: "field_0x3c", width: 100, type: "array", count: 100, elem: { width: 1, type: "i8" } },
        { off: 0xa0, key: "field_0xa0", width: 4, type: "i32" },
        { off: 0xa4, key: "field_0xa4", width: 4, type: "i32" },
        { off: 0xa8, key: "field_0xa8", width: 4, type: "ptr" },
        { off: 0xac, key: "field_0xac", width: 2, type: "i16" },
        { off: 0xb0, key: "field_0xb0", width: 4, type: "i32" },
        { off: 0xb4, key: "field_0xb4", width: 4, type: "i32" },
        { off: 0xb8, key: "field_0xb8", width: 4, type: "ptr" },
        { off: 0xbc, key: "field_0xbc", width: 4, type: "i32" },
        { off: 0xc0, key: "field_0xc0", width: 4, type: "i32" },
        { off: 0xc4, key: "field_0xc4", width: 4, type: "i32" },
        { off: 0xc8, key: "field_0xc8", width: 2, type: "i16" },
        { off: 0xca, key: "field_0xca", width: 2, type: "i16" },
        { off: 0xcc, key: "field_0xcc", width: 4, type: "struct", nested: "CPtr" },
        { off: 0xd0, key: "field_0xd0", width: 4, type: "struct", nested: "CPtr" },
        { off: 0xd4, key: "field_0xd4", width: 4, type: "i32" },
        { off: 0xd8, key: "field_0xd8", width: 4, type: "i32" },
        { off: 0xdc, key: "field_0xdc", width: 2, type: "i16" },
        { off: 0xe0, key: "field_0xe0", width: 4, type: "i32" },
        { off: 0xe4, key: "field_0xe4", width: 4, type: "ptr" },
        { off: 0xe8, key: "field_0xe8", width: 2, type: "i16" },
        { off: 0xea, key: "field_0xea", width: 2, type: "i16" },
        { off: 0xec, key: "field_0xec", width: 2, type: "i16" },
        { off: 0xf0, key: "field_0xf0", width: 4, type: "i32" },
        { off: 0xf4, key: "field_0xf4", width: 4, type: "i32" },
        { off: 0xf8, key: "field_0xf8", width: 2, type: "i16" },
    ]),
    "CCityBlock": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 2, type: "u16" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "i32" },
        { off: 0x2c, key: "field_0x2c", width: 20, type: "struct", nested: "CObList" },
        { off: 0x40, key: "field_0x40", width: 4, type: "ptr" },
        { off: 0x44, key: "field_0x44", width: 4, type: "i32" },
        { off: 0x48, key: "field_0x48", width: 4, type: "i32" },
        { off: 0x4c, key: "field_0x4c", width: 20, type: "struct", nested: "CCollectorList" },
        { off: 0x60, key: "field_0x60", width: 4, type: "struct", nested: "CPtr" },
        { off: 0x64, key: "field_0x64", width: 2, type: "i16" },
        { off: 0x66, key: "field_0x66", width: 2, type: "i16" },
    ]),
    "CCommand": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "u16" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 2, type: "i16" },
        { off: 0x22, key: "field_0x22", width: 2, type: "i16" },
        { off: 0x24, key: "field_0x24", width: 2, type: "i16" },
    ]),
    "CMovementCommand": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "u16" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 2, type: "i16" },
        { off: 0x22, key: "field_0x22", width: 2, type: "i16" },
        { off: 0x24, key: "field_0x24", width: 2, type: "i16" },
        { off: 0x28, key: "field_0x28", width: 4, type: "ptr" },
        { off: 0x2c, key: "field_0x2c", width: 4, type: "ptr" },
        { off: 0x30, key: "field_0x30", width: 4, type: "i32" },
        { off: 0x34, key: "field_0x34", width: 4, type: "i32" },
        { off: 0x38, key: "field_0x38", width: 4, type: "i32" },
        { off: 0x3c, key: "field_0x3c", width: 24, type: "array", count: 6, elem: { width: 4, type: "struct", nested: "CMovementCommand@0x3c[]" } },
        { off: 0x54, key: "field_0x54", width: 4, type: "struct", nested: "CPtr" },
        { off: 0x58, key: "field_0x58", width: 4, type: "i32" },
    ]),
    "CMovementCommand@0x3c[]": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 2, type: "i16" },
        { off: 0x2, key: "field_0x2", width: 2, type: "i16" },
    ]),
    "CCopMoveCommand": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "u16" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 2, type: "i16" },
        { off: 0x22, key: "field_0x22", width: 2, type: "i16" },
        { off: 0x24, key: "field_0x24", width: 2, type: "i16" },
        { off: 0x28, key: "field_0x28", width: 4, type: "ptr" },
        { off: 0x2c, key: "field_0x2c", width: 4, type: "ptr" },
        { off: 0x30, key: "field_0x30", width: 4, type: "i32" },
        { off: 0x34, key: "field_0x34", width: 4, type: "i32" },
        { off: 0x38, key: "field_0x38", width: 4, type: "i32" },
        { off: 0x3c, key: "field_0x3c", width: 24, type: "array", count: 6, elem: { width: 4, type: "struct", nested: "CMovementCommand@0x3c[]" } },
        { off: 0x54, key: "field_0x54", width: 4, type: "struct", nested: "CPtr" },
        { off: 0x58, key: "field_0x58", width: 4, type: "i32" },
    ]),
    "CPoliceArrestCommand": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "u16" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 2, type: "i16" },
        { off: 0x22, key: "field_0x22", width: 2, type: "i16" },
        { off: 0x24, key: "field_0x24", width: 2, type: "i16" },
        { off: 0x28, key: "field_0x28", width: 4, type: "ptr" },
        { off: 0x2c, key: "field_0x2c", width: 4, type: "ptr" },
        { off: 0x30, key: "field_0x30", width: 4, type: "i32" },
        { off: 0x34, key: "field_0x34", width: 4, type: "i32" },
        { off: 0x38, key: "field_0x38", width: 4, type: "i32" },
        { off: 0x3c, key: "field_0x3c", width: 24, type: "array", count: 6, elem: { width: 4, type: "struct", nested: "CMovementCommand@0x3c[]" } },
        { off: 0x54, key: "field_0x54", width: 4, type: "struct", nested: "CPtr" },
        { off: 0x58, key: "field_0x58", width: 4, type: "i32" },
        { off: 0x5c, key: "field_0x5c", width: 4, type: "ptr" },
        { off: 0x60, key: "field_0x60", width: 4, type: "ptr" },
        { off: 0x64, key: "field_0x64", width: 4, type: "ptr" },
        { off: 0x68, key: "field_0x68", width: 4, type: "i32" },
        { off: 0x6c, key: "field_0x6c", width: 4, type: "i32" },
        { off: 0x70, key: "field_0x70", width: 2, type: "i16" },
        { off: 0x74, key: "field_0x74", width: 4, type: "i32" },
    ]),
    "CCollectorCommand": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "u16" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 2, type: "i16" },
        { off: 0x22, key: "field_0x22", width: 2, type: "i16" },
        { off: 0x24, key: "field_0x24", width: 2, type: "i16" },
        { off: 0x28, key: "field_0x28", width: 4, type: "ptr" },
        { off: 0x2c, key: "field_0x2c", width: 4, type: "ptr" },
        { off: 0x30, key: "field_0x30", width: 4, type: "i32" },
        { off: 0x34, key: "field_0x34", width: 4, type: "i32" },
        { off: 0x38, key: "field_0x38", width: 4, type: "i32" },
        { off: 0x3c, key: "field_0x3c", width: 24, type: "array", count: 6, elem: { width: 4, type: "struct", nested: "CMovementCommand@0x3c[]" } },
        { off: 0x54, key: "field_0x54", width: 4, type: "struct", nested: "CPtr" },
        { off: 0x58, key: "field_0x58", width: 4, type: "i32" },
        { off: 0x5c, key: "field_0x5c", width: 4, type: "i32" },
        { off: 0x60, key: "field_0x60", width: 4, type: "ptr" },
        { off: 0x64, key: "field_0x64", width: 2, type: "i16" },
        { off: 0x68, key: "field_0x68", width: 4, type: "struct", nested: "CPtr" },
        { off: 0x6c, key: "field_0x6c", width: 2, type: "i16" },
    ]),
    "CBuyBusinessCommand": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "u16" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 2, type: "i16" },
        { off: 0x22, key: "field_0x22", width: 2, type: "i16" },
        { off: 0x24, key: "field_0x24", width: 2, type: "i16" },
    ]),
    "CUpgradeBusinessCommand": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "u16" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 2, type: "i16" },
        { off: 0x22, key: "field_0x22", width: 2, type: "i16" },
        { off: 0x24, key: "field_0x24", width: 2, type: "i16" },
        { off: 0x28, key: "field_0x28", width: 4, type: "ptr" },
        { off: 0x2c, key: "field_0x2c", width: 4, type: "i32" },
        { off: 0x30, key: "field_0x30", width: 4, type: "struct", nested: "CPtr" },
        { off: 0x34, key: "field_0x34", width: 4, type: "struct", nested: "CPtr" },
    ]),
    "CRecruitCommand": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "u16" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 2, type: "i16" },
        { off: 0x22, key: "field_0x22", width: 2, type: "i16" },
        { off: 0x24, key: "field_0x24", width: 2, type: "i16" },
        { off: 0x28, key: "field_0x28", width: 4, type: "ptr" },
        { off: 0x2c, key: "field_0x2c", width: 4, type: "i32" },
        { off: 0x30, key: "field_0x30", width: 4, type: "struct", nested: "CPtr" },
        { off: 0x34, key: "field_0x34", width: 4, type: "struct", nested: "CPtr" },
    ]),
    "CUnitOrderCommand": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "u16" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 2, type: "i16" },
        { off: 0x22, key: "field_0x22", width: 2, type: "i16" },
        { off: 0x24, key: "field_0x24", width: 2, type: "i16" },
        { off: 0x28, key: "field_0x28", width: 4, type: "ptr" },
        { off: 0x2c, key: "field_0x2c", width: 4, type: "ptr" },
        { off: 0x30, key: "field_0x30", width: 4, type: "i32" },
        { off: 0x34, key: "field_0x34", width: 4, type: "i32" },
        { off: 0x38, key: "field_0x38", width: 4, type: "i32" },
        { off: 0x3c, key: "field_0x3c", width: 24, type: "array", count: 6, elem: { width: 4, type: "struct", nested: "CMovementCommand@0x3c[]" } },
        { off: 0x54, key: "field_0x54", width: 4, type: "struct", nested: "CPtr" },
        { off: 0x58, key: "field_0x58", width: 4, type: "i32" },
        { off: 0x5c, key: "field_0x5c", width: 4, type: "i32" },
    ]),
    "CObjectActionCommand": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "u16" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 2, type: "i16" },
        { off: 0x22, key: "field_0x22", width: 2, type: "i16" },
        { off: 0x24, key: "field_0x24", width: 2, type: "i16" },
    ]),
    "CBribeAllocationCommand": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "u16" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 2, type: "i16" },
        { off: 0x22, key: "field_0x22", width: 2, type: "i16" },
        { off: 0x24, key: "field_0x24", width: 2, type: "i16" },
    ]),
    "CBuildHQCommand": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "u16" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 2, type: "i16" },
        { off: 0x22, key: "field_0x22", width: 2, type: "i16" },
        { off: 0x24, key: "field_0x24", width: 2, type: "i16" },
    ]),
    "CRepairCommand": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "u16" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 2, type: "i16" },
        { off: 0x22, key: "field_0x22", width: 2, type: "i16" },
        { off: 0x24, key: "field_0x24", width: 2, type: "i16" },
        { off: 0x28, key: "field_0x28", width: 4, type: "struct", nested: "CPtr" },
        { off: 0x2c, key: "field_0x2c", width: 4, type: "struct", nested: "CPtr" },
    ]),
    "CPoliceRaidCommand": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "u16" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 2, type: "i16" },
        { off: 0x22, key: "field_0x22", width: 2, type: "i16" },
        { off: 0x24, key: "field_0x24", width: 2, type: "i16" },
        { off: 0x28, key: "field_0x28", width: 4, type: "ptr" },
        { off: 0x2c, key: "field_0x2c", width: 4, type: "ptr" },
        { off: 0x30, key: "field_0x30", width: 4, type: "i32" },
        { off: 0x34, key: "field_0x34", width: 4, type: "i32" },
        { off: 0x38, key: "field_0x38", width: 4, type: "i32" },
        { off: 0x3c, key: "field_0x3c", width: 24, type: "array", count: 6, elem: { width: 4, type: "struct", nested: "CMovementCommand@0x3c[]" } },
        { off: 0x54, key: "field_0x54", width: 4, type: "struct", nested: "CPtr" },
        { off: 0x58, key: "field_0x58", width: 4, type: "i32" },
        { off: 0x5c, key: "field_0x5c", width: 4, type: "ptr" },
        { off: 0x60, key: "field_0x60", width: 4, type: "ptr" },
        { off: 0x64, key: "field_0x64", width: 4, type: "ptr" },
        { off: 0x68, key: "field_0x68", width: 2, type: "i16" },
    ]),
    "CExtortCommand": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "u16" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 2, type: "i16" },
        { off: 0x22, key: "field_0x22", width: 2, type: "i16" },
        { off: 0x24, key: "field_0x24", width: 2, type: "i16" },
        { off: 0x28, key: "field_0x28", width: 4, type: "ptr" },
        { off: 0x2c, key: "field_0x2c", width: 4, type: "ptr" },
        { off: 0x30, key: "field_0x30", width: 4, type: "i32" },
        { off: 0x34, key: "field_0x34", width: 4, type: "i32" },
        { off: 0x38, key: "field_0x38", width: 4, type: "i32" },
        { off: 0x3c, key: "field_0x3c", width: 24, type: "array", count: 6, elem: { width: 4, type: "struct", nested: "CMovementCommand@0x3c[]" } },
        { off: 0x54, key: "field_0x54", width: 4, type: "struct", nested: "CPtr" },
        { off: 0x58, key: "field_0x58", width: 4, type: "i32" },
        { off: 0x5c, key: "field_0x5c", width: 4, type: "i32" },
        { off: 0x60, key: "field_0x60", width: 2, type: "i16" },
    ]),
    "CVoiceMessageCommand": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "u16" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 2, type: "i16" },
        { off: 0x22, key: "field_0x22", width: 2, type: "i16" },
        { off: 0x24, key: "field_0x24", width: 2, type: "i16" },
    ]),
    "CSetAllianceCommand": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "u16" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 2, type: "i16" },
        { off: 0x22, key: "field_0x22", width: 2, type: "i16" },
        { off: 0x24, key: "field_0x24", width: 2, type: "i16" },
    ]),
    "CBoardCarCommand": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "u16" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 2, type: "i16" },
        { off: 0x22, key: "field_0x22", width: 2, type: "i16" },
        { off: 0x24, key: "field_0x24", width: 2, type: "i16" },
        { off: 0x28, key: "field_0x28", width: 4, type: "ptr" },
        { off: 0x2c, key: "field_0x2c", width: 4, type: "ptr" },
        { off: 0x30, key: "field_0x30", width: 4, type: "i32" },
        { off: 0x34, key: "field_0x34", width: 4, type: "i32" },
        { off: 0x38, key: "field_0x38", width: 4, type: "i32" },
        { off: 0x3c, key: "field_0x3c", width: 24, type: "array", count: 6, elem: { width: 4, type: "struct", nested: "CMovementCommand@0x3c[]" } },
        { off: 0x54, key: "field_0x54", width: 4, type: "struct", nested: "CPtr" },
        { off: 0x58, key: "field_0x58", width: 4, type: "i32" },
        { off: 0x5c, key: "field_0x5c", width: 4, type: "i32" },
    ]),
    "CPatrolCommand": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "u16" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 2, type: "i16" },
        { off: 0x22, key: "field_0x22", width: 2, type: "i16" },
        { off: 0x24, key: "field_0x24", width: 2, type: "i16" },
        { off: 0x28, key: "field_0x28", width: 4, type: "ptr" },
        { off: 0x2c, key: "field_0x2c", width: 4, type: "ptr" },
        { off: 0x30, key: "field_0x30", width: 4, type: "i32" },
        { off: 0x34, key: "field_0x34", width: 4, type: "i32" },
        { off: 0x38, key: "field_0x38", width: 4, type: "i32" },
        { off: 0x3c, key: "field_0x3c", width: 24, type: "array", count: 6, elem: { width: 4, type: "struct", nested: "CMovementCommand@0x3c[]" } },
        { off: 0x54, key: "field_0x54", width: 4, type: "struct", nested: "CPtr" },
        { off: 0x58, key: "field_0x58", width: 4, type: "i32" },
        { off: 0x5c, key: "field_0x5c", width: 4, type: "i32" },
        { off: 0x60, key: "field_0x60", width: 4, type: "ptr" },
        { off: 0x64, key: "field_0x64", width: 4, type: "ptr" },
    ]),
    "CStealCommand": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "u16" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 2, type: "i16" },
        { off: 0x22, key: "field_0x22", width: 2, type: "i16" },
        { off: 0x24, key: "field_0x24", width: 2, type: "i16" },
        { off: 0x28, key: "field_0x28", width: 4, type: "ptr" },
        { off: 0x2c, key: "field_0x2c", width: 4, type: "ptr" },
        { off: 0x30, key: "field_0x30", width: 4, type: "i32" },
        { off: 0x34, key: "field_0x34", width: 4, type: "i32" },
        { off: 0x38, key: "field_0x38", width: 4, type: "i32" },
        { off: 0x3c, key: "field_0x3c", width: 24, type: "array", count: 6, elem: { width: 4, type: "struct", nested: "CMovementCommand@0x3c[]" } },
        { off: 0x54, key: "field_0x54", width: 4, type: "struct", nested: "CPtr" },
        { off: 0x58, key: "field_0x58", width: 4, type: "i32" },
        { off: 0x5c, key: "field_0x5c", width: 4, type: "i32" },
    ]),
    "CGiveMoneyCommand": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "u16" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 2, type: "i16" },
        { off: 0x22, key: "field_0x22", width: 2, type: "i16" },
        { off: 0x24, key: "field_0x24", width: 2, type: "i16" },
    ]),
    "CDemoTimeoutCommand": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "u16" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 2, type: "i16" },
        { off: 0x22, key: "field_0x22", width: 2, type: "i16" },
        { off: 0x24, key: "field_0x24", width: 2, type: "i16" },
    ]),
    "CControl": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
    ]),
    "CMapSetupControl": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "i16" },
        { off: 0x12, key: "field_0x12", width: 2, type: "i16" },
        { off: 0x14, key: "field_0x14", width: 2, type: "i16" },
        { off: 0x16, key: "field_0x16", width: 2, type: "i16" },
        { off: 0x18, key: "field_0x18", width: 2, type: "i16" },
        { off: 0x1a, key: "field_0x1a", width: 2, type: "i16" },
        { off: 0x1c, key: "field_0x1c", width: 2, type: "i16" },
        { off: 0x1e, key: "field_0x1e", width: 30000, type: "array", count: 5000, elem: { width: 6, type: "struct", nested: "CMapSetupControl@0x1e[]" } },
        { off: 0x754e, key: "field_0x754e", width: 800, type: "array", count: 200, elem: { width: 4, type: "struct", nested: "CMapSetupControl@0x754e[]" } },
        { off: 0x7870, key: "field_0x7870", width: 4, type: "i32" },
        { off: 0x7874, key: "field_0x7874", width: 4, type: "i32" },
    ]),
    "CMapSetupControl@0x1e[]": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 2, type: "i16" },
        { off: 0x2, key: "field_0x2", width: 2, type: "i16" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
    ]),
    "CMapSetupControl@0x754e[]": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 2, type: "i16" },
        { off: 0x2, key: "field_0x2", width: 2, type: "i16" },
    ]),
    "CAddPlayerControl": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "i16" },
        { off: 0x12, key: "field_0x12", width: 1, type: "i8" },
        { off: 0x13, key: "field_0x13", width: 101, type: "array", count: 101, elem: { width: 1, type: "i8" } },
    ]),
    "CAddEpisodePlayerControl": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "i16" },
        { off: 0x12, key: "field_0x12", width: 1, type: "i8" },
        { off: 0x13, key: "field_0x13", width: 101, type: "array", count: 101, elem: { width: 1, type: "i8" } },
        { off: 0x78, key: "field_0x78", width: 4, type: "i32" },
        { off: 0x7c, key: "field_0x7c", width: 2, type: "i16" },
        { off: 0x7e, key: "field_0x7e", width: 2, type: "i16" },
    ]),
    "CStartGameControl": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
    ]),
    "CTurnAckControl": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "i16" },
        { off: 0x12, key: "field_0x12", width: 1, type: "i8" },
    ]),
    "CTurnBeginControl": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 1, type: "i8" },
    ]),
    "CJoinRequestControl": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "i16" },
        { off: 0x14, key: "field_0x14", width: 4, type: "i32" },
    ]),
    "CAssignPlayerNumberControl": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 2, type: "i16" },
    ]),
    "CJoinConfirmedControl": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 2, type: "i16" },
    ]),
    "CMapBlockChunkControl": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 120, type: "array", count: 20, elem: { width: 6, type: "struct", nested: "CMapBlockChunkControl@0x10[]" } },
        { off: 0x88, key: "field_0x88", width: 2, type: "i16" },
    ]),
    "CMapBlockChunkControl@0x10[]": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 2, type: "i16" },
        { off: 0x2, key: "field_0x2", width: 2, type: "i16" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
    ]),
    "CMapStartPointChunkControl": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 120, type: "array", count: 30, elem: { width: 4, type: "struct", nested: "CMapStartPointChunkControl@0x10[]" } },
        { off: 0x88, key: "field_0x88", width: 2, type: "i16" },
    ]),
    "CMapStartPointChunkControl@0x10[]": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 2, type: "i16" },
        { off: 0x2, key: "field_0x2", width: 2, type: "i16" },
    ]),
    "CNoOpControl": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
    ]),
    "CCop": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 2, type: "u16" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "ptr" },
        { off: 0x2c, key: "field_0x2c", width: 4, type: "i32" },
        { off: 0x30, key: "field_0x30", width: 4, type: "i32" },
        { off: 0x34, key: "field_0x34", width: 2, type: "i16" },
        { off: 0x38, key: "field_0x38", width: 4, type: "i32" },
        { off: 0x3c, key: "field_0x3c", width: 4, type: "ptr" },
        { off: 0x40, key: "field_0x40", width: 4, type: "ptr" },
        { off: 0x44, key: "field_0x44", width: 4, type: "i32" },
    ]),
    "CPoliceCar": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 2, type: "u16" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "ptr" },
        { off: 0x2c, key: "field_0x2c", width: 4, type: "i32" },
        { off: 0x30, key: "field_0x30", width: 4, type: "i32" },
        { off: 0x34, key: "field_0x34", width: 2, type: "i16" },
        { off: 0x38, key: "field_0x38", width: 4, type: "i32" },
        { off: 0x3c, key: "field_0x3c", width: 4, type: "i32" },
        { off: 0x40, key: "field_0x40", width: 4, type: "i32" },
    ]),
    "CDSoundStream": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 20, type: "struct", nested: "MMCKINFO" },
        { off: 0x20, key: "field_0x20", width: 20, type: "struct", nested: "MMCKINFO" },
        { off: 0x34, key: "field_0x34", width: 4, type: "ptr" },
        { off: 0x38, key: "field_0x38", width: 4, type: "u32" },
        { off: 0x3c, key: "field_0x3c", width: 4, type: "u32" },
        { off: 0x40, key: "field_0x40", width: 4, type: "u32" },
        { off: 0x44, key: "field_0x44", width: 4, type: "u32" },
        { off: 0x48, key: "field_0x48", width: 4, type: "i32" },
        { off: 0x4c, key: "field_0x4c", width: 4, type: "i32" },
        { off: 0x50, key: "field_0x50", width: 4, type: "i32" },
        { off: 0x54, key: "field_0x54", width: 4, type: "i32" },
        { off: 0x58, key: "field_0x58", width: 4, type: "i32" },
        { off: 0x5c, key: "field_0x5c", width: 4, type: "ptr" },
        { off: 0x60, key: "field_0x60", width: 4, type: "u32" },
        { off: 0x64, key: "field_0x64", width: 4, type: "i32" },
    ]),
    "CEmptyLot": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 2, type: "u16" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "i32" },
        { off: 0x2c, key: "field_0x2c", width: 20, type: "struct", nested: "CObList" },
        { off: 0x40, key: "field_0x40", width: 4, type: "ptr" },
    ]),
    "CEmptyLotSprite": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 2, type: "u16" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "i32" },
        { off: 0x2c, key: "field_0x2c", width: 20, type: "struct", nested: "CObList" },
        { off: 0x40, key: "field_0x40", width: 4, type: "ptr" },
        { off: 0x44, key: "field_0x44", width: 2, type: "i16" },
    ]),
    "CEmptyLot_G": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 2, type: "u16" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "i32" },
        { off: 0x2c, key: "field_0x2c", width: 20, type: "struct", nested: "CObList" },
        { off: 0x40, key: "field_0x40", width: 4, type: "ptr" },
    ]),
    "CEmptyLot_I": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 2, type: "u16" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "i32" },
        { off: 0x2c, key: "field_0x2c", width: 20, type: "struct", nested: "CObList" },
        { off: 0x40, key: "field_0x40", width: 4, type: "ptr" },
    ]),
    "CFactoryObject": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
    ]),
    "CFootprintObject": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 2, type: "u16" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "i32" },
        { off: 0x2c, key: "field_0x2c", width: 20, type: "struct", nested: "CObList" },
        { off: 0x40, key: "field_0x40", width: 4, type: "ptr" },
        { off: 0x44, key: "field_0x44", width: 20, type: "struct", nested: "CObList" },
        { off: 0x58, key: "field_0x58", width: 4, type: "i32" },
        { off: 0x70, key: "field_0x70", width: 4, type: "i32" },
        { off: 0x74, key: "field_0x74", width: 4, type: "i32" },
    ]),
    "CGameCommunication": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
    ]),
    "CGameInput": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
    ]),
    "CGameInput_File": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "ptr" },
        { off: 0x10, key: "field_0x10", width: 32, type: "array", count: 32, elem: { width: 1, type: "i8" } },
    ]),
    "CGameInput_Packet": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 260, type: "array", count: 260, elem: { width: 1, type: "i8" } },
        { off: 0x110, key: "field_0x110", width: 4, type: "i32" },
    ]),
    "CGameInput_Text": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "ptr" },
        { off: 0x10, key: "field_0x10", width: 32, type: "array", count: 32, elem: { width: 1, type: "i8" } },
        { off: 0x34, key: "field_0x34", width: 2, type: "i16" },
    ]),
    "CGameObject": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
    ]),
    "CTurnSyncTimer": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "i32" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 1, type: "i8" },
    ]),
    "CGameOutput": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
    ]),
    "CGameOutput_Text": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 260, type: "array", count: 260, elem: { width: 1, type: "i8" } },
        { off: 0x10c, key: "field_0x10c", width: 4, type: "i32" },
    ]),
    "CGameScreen": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "ptr" },
        { off: 0x10, key: "field_0x10", width: 4, type: "ptr" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 2160, type: "array", count: 18, elem: { width: 120, type: "struct", nested: "CHudButton" } },
        { off: 0x890, key: "field_0x890", width: 4, type: "i32" },
        { off: 0x894, key: "field_0x894", width: 20, type: "array", count: 5, elem: { width: 4, type: "i32" } },
        { off: 0x8a8, key: "field_0x8a8", width: 4, type: "i32" },
        { off: 0x8ac, key: "field_0x8ac", width: 4, type: "i32" },
        { off: 0x8b0, key: "field_0x8b0", width: 4, type: "i32" },
        { off: 0x8b4, key: "field_0x8b4", width: 4, type: "ptr" },
        { off: 0x8b8, key: "field_0x8b8", width: 20, type: "struct", nested: "CObList" },
        { off: 0x8cc, key: "field_0x8cc", width: 4, type: "i32" },
        { off: 0x8d0, key: "field_0x8d0", width: 4, type: "i32" },
        { off: 0x8d4, key: "field_0x8d4", width: 4, type: "i32" },
        { off: 0x8d8, key: "field_0x8d8", width: 4, type: "i32" },
        { off: 0x8dc, key: "field_0x8dc", width: 4, type: "i32" },
        { off: 0x8e0, key: "field_0x8e0", width: 2, type: "i16" },
        { off: 0x8e4, key: "field_0x8e4", width: 4, type: "u32" },
        { off: 0x8e8, key: "field_0x8e8", width: 20, type: "array", count: 10, elem: { width: 2, type: "u16" } },
        { off: 0x8fc, key: "field_0x8fc", width: 4, type: "i32" },
        { off: 0x900, key: "field_0x900", width: 4, type: "i32" },
        { off: 0x904, key: "field_0x904", width: 4, type: "i32" },
        { off: 0x908, key: "field_0x908", width: 4, type: "i32" },
        { off: 0x90c, key: "field_0x90c", width: 4, type: "i32" },
        { off: 0x910, key: "field_0x910", width: 4, type: "i32" },
        { off: 0x914, key: "field_0x914", width: 16, type: "struct", nested: "CMsgLog" },
        { off: 0x924, key: "field_0x924", width: 4, type: "i32" },
        { off: 0x928, key: "field_0x928", width: 4, type: "i32" },
        { off: 0x92c, key: "field_0x92c", width: 4, type: "i32" },
        { off: 0x930, key: "field_0x930", width: 4, type: "i32" },
        { off: 0x934, key: "field_0x934", width: 4, type: "i32" },
        { off: 0x938, key: "field_0x938", width: 4, type: "i32" },
        { off: 0x93c, key: "field_0x93c", width: 4, type: "ptr" },
        { off: 0x940, key: "field_0x940", width: 4, type: "i32" },
        { off: 0x944, key: "field_0x944", width: 4, type: "ptr" },
        { off: 0x948, key: "field_0x948", width: 200, type: "array", count: 10, elem: { width: 20, type: "struct", nested: "CObList" } },
        { off: 0xa10, key: "field_0xa10", width: 4, type: "i32" },
        { off: 0xa14, key: "field_0xa14", width: 4, type: "ptr" },
        { off: 0xa18, key: "field_0xa18", width: 2, type: "i16" },
        { off: 0xa1c, key: "field_0xa1c", width: 4, type: "u32" },
        { off: 0xa20, key: "field_0xa20", width: 4, type: "ptr" },
        { off: 0xa24, key: "field_0xa24", width: 4, type: "i32" },
        { off: 0xa28, key: "field_0xa28", width: 4, type: "ptr" },
        { off: 0xa2c, key: "field_0xa2c", width: 4, type: "u32" },
        { off: 0xa30, key: "field_0xa30", width: 4, type: "i32" },
        { off: 0xa34, key: "field_0xa34", width: 1, type: "u8" },
        { off: 0xa38, key: "field_0xa38", width: 4, type: "u32" },
        { off: 0xa3c, key: "field_0xa3c", width: 4, type: "i32" },
        { off: 0xa40, key: "field_0xa40", width: 4, type: "i32" },
        { off: 0xa44, key: "field_0xa44", width: 80, type: "array", count: 80, elem: { width: 1, type: "i8" } },
        { off: 0xa94, key: "field_0xa94", width: 80, type: "array", count: 80, elem: { width: 1, type: "i8" } },
        { off: 0xae4, key: "field_0xae4", width: 4, type: "ptr" },
        { off: 0xae8, key: "field_0xae8", width: 4, type: "i32" },
        { off: 0xaec, key: "field_0xaec", width: 4, type: "i32" },
        { off: 0xaf0, key: "field_0xaf0", width: 4, type: "ptr" },
    ]),
    "CHotelHQ": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 2, type: "u16" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "i32" },
        { off: 0x2c, key: "field_0x2c", width: 20, type: "struct", nested: "CObList" },
        { off: 0x40, key: "field_0x40", width: 4, type: "ptr" },
        { off: 0x44, key: "field_0x44", width: 4, type: "i32" },
        { off: 0x48, key: "field_0x48", width: 4, type: "ptr" },
        { off: 0x4c, key: "field_0x4c", width: 2, type: "i16" },
    ]),
    "CHudButton": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "i32" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 80, type: "array", count: 80, elem: { width: 1, type: "i8" } },
        { off: 0x62, key: "field_0x62", width: 2, type: "i16" },
        { off: 0x64, key: "field_0x64", width: 2, type: "i16" },
        { off: 0x68, key: "field_0x68", width: 4, type: "i32" },
        { off: 0x6c, key: "field_0x6c", width: 4, type: "i32" },
        { off: 0x70, key: "field_0x70", width: 4, type: "i32" },
        { off: 0x74, key: "field_0x74", width: 4, type: "i32" },
    ]),
    "CInfoWindow": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "i32" },
        { off: 0x8, key: "field_0x8", width: 256, type: "array", count: 256, elem: { width: 1, type: "i8" } },
        { off: 0x108, key: "field_0x108", width: 810, type: "array", count: 10, elem: { width: 81, type: "array", count: 81, elem: { width: 1, type: "i8" } } },
        { off: 0x6bc, key: "field_0x6bc", width: 4, type: "i32" },
        { off: 0x6c0, key: "field_0x6c0", width: 4, type: "i32" },
    ]),
    "CJoinGameScreen": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 160, type: "struct", nested: "CScrollBar" },
        { off: 0xb0, key: "field_0xb0", width: 72, type: "struct", nested: "CTextWidget" },
        { off: 0xf8, key: "field_0xf8", width: 2, type: "i16" },
        { off: 0xfc, key: "field_0xfc", width: 16, type: "struct", nested: "CLobbyPlayerList" },
        { off: 0x10c, key: "field_0x10c", width: 4, type: "i32" },
        { off: 0x110, key: "field_0x110", width: 50, type: "array", count: 50, elem: { width: 1, type: "i8" } },
        { off: 0x174, key: "field_0x174", width: 256, type: "array", count: 256, elem: { width: 1, type: "i8" } },
        { off: 0x274, key: "field_0x274", width: 4, type: "i32" },
        { off: 0x278, key: "field_0x278", width: 4, type: "i32" },
        { off: 0x27c, key: "field_0x27c", width: 2, type: "i16" },
        { off: 0x280, key: "field_0x280", width: 4, type: "u32" },
        { off: 0x284, key: "field_0x284", width: 4, type: "i32" },
        { off: 0x288, key: "field_0x288", width: 4, type: "i32" },
        { off: 0x28c, key: "field_0x28c", width: 4, type: "u32" },
        { off: 0x290, key: "field_0x290", width: 4, type: "i32" },
        { off: 0x294, key: "field_0x294", width: 4, type: "i32" },
        { off: 0x298, key: "field_0x298", width: 4, type: "i32" },
    ]),
    "CLicenceScreen": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 28, type: "array", count: 7, elem: { width: 4, type: "i32" } },
        { off: 0x30, key: "field_0x30", width: 504, type: "array", count: 7, elem: { width: 72, type: "struct", nested: "CTextWidget" } },
    ]),
    "CList": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 2, type: "i16" },
    ]),
    "CListNode": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "ptr" },
        { off: 0x10, key: "field_0x10", width: 4, type: "ptr" },
        { off: 0x14, key: "field_0x14", width: 4, type: "i32" },
    ]),
    "CStringKeyListNode": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "ptr" },
        { off: 0x10, key: "field_0x10", width: 4, type: "ptr" },
        { off: 0x14, key: "field_0x14", width: 4, type: "i32" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
    ]),
    "CLocalPlayer": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "i32" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 100, type: "array", count: 100, elem: { width: 1, type: "i8" } },
        { off: 0x88, key: "field_0x88", width: 4, type: "i32" },
        { off: 0x8c, key: "field_0x8c", width: 4, type: "i32" },
        { off: 0x90, key: "field_0x90", width: 20, type: "array", count: 5, elem: { width: 4, type: "f32" } },
        { off: 0xa4, key: "field_0xa4", width: 20, type: "array", count: 5, elem: { width: 4, type: "i32" } },
        { off: 0xb8, key: "field_0xb8", width: 20, type: "array", count: 5, elem: { width: 4, type: "f32" } },
        { off: 0xcc, key: "field_0xcc", width: 2, type: "i16" },
        { off: 0xce, key: "field_0xce", width: 2, type: "u16" },
        { off: 0xd0, key: "field_0xd0", width: 20, type: "array", count: 5, elem: { width: 4, type: "i32" } },
        { off: 0xe4, key: "field_0xe4", width: 20, type: "array", count: 5, elem: { width: 4, type: "i32" } },
        { off: 0xf8, key: "field_0xf8", width: 20, type: "array", count: 5, elem: { width: 4, type: "f32" } },
        { off: 0x10c, key: "field_0x10c", width: 20, type: "array", count: 5, elem: { width: 4, type: "f32" } },
        { off: 0x120, key: "field_0x120", width: 4, type: "i32" },
        { off: 0x124, key: "field_0x124", width: 4, type: "i32" },
        { off: 0x128, key: "field_0x128", width: 4, type: "i32" },
        { off: 0x12c, key: "field_0x12c", width: 2, type: "i16" },
        { off: 0x130, key: "field_0x130", width: 128, type: "array", count: 16, elem: { width: 8, type: "struct", nested: "CPlayer@0x130[]" } },
        { off: 0x1b0, key: "field_0x1b0", width: 32, type: "array", count: 8, elem: { width: 4, type: "struct", nested: "CPtr" } },
        { off: 0x1d0, key: "field_0x1d0", width: 2, type: "i16" },
        { off: 0x1d2, key: "field_0x1d2", width: 2, type: "i16" },
    ]),
    "CMapList": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 16, type: "struct", nested: "CList" },
    ]),
    "CMapObject": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 2, type: "u16" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
    ]),
    "CMidiMusic": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "u32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "u32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "u32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "u32" },
        { off: 0x18, key: "field_0x18", width: 4, type: "u32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 4, type: "u32" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "i32" },
        { off: 0x2c, key: "field_0x2c", width: 4, type: "u32" },
        { off: 0x30, key: "field_0x30", width: 4, type: "i32" },
        { off: 0x34, key: "field_0x34", width: 4, type: "u32" },
    ]),
    "CMidiStream": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "u32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "u32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "u32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "u32" },
        { off: 0x18, key: "field_0x18", width: 4, type: "u32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 4, type: "u32" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "i32" },
    ]),
    "CMmChunk": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "u32" },
        { off: 0x4, key: "field_0x4", width: 4, type: "u32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "u32" },
    ]),
    "CMmio": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "ptr" },
    ]),
    "CMmioInfo": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "u32" },
        { off: 0x4, key: "field_0x4", width: 4, type: "u32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "u32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "i32" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 4, type: "ptr" },
        { off: 0x24, key: "field_0x24", width: 4, type: "ptr" },
        { off: 0x30, key: "field_0x30", width: 4, type: "u32" },
    ]),
    "CMobileObject": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 2, type: "u16" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "ptr" },
        { off: 0x2c, key: "field_0x2c", width: 4, type: "i32" },
        { off: 0x30, key: "field_0x30", width: 4, type: "i32" },
        { off: 0x34, key: "field_0x34", width: 2, type: "i16" },
        { off: 0x38, key: "field_0x38", width: 4, type: "i32" },
    ]),
    "CMsgLog": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 16, type: "struct", nested: "CList" },
    ]),
    "CTickerTextList": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 16, type: "struct", nested: "CList" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
    ]),
    "CVictoryCondition": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
    ]),
    "CNetIncomeCondition": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
    ]),
    "CAnyMarketShareCondition": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "i32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "f32" },
    ]),
    "CRecruitUnitTypeCondition": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
    ]),
    "COwnInDistrictCondition": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "i32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
    ]),
    "CCaptureInDistrictCondition": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
    ]),
    "CMarketShareCondition": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "f32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
    ]),
    "CBusinessCountCondition": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 2, type: "i16" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
    ]),
    "CUnitTypeEliminatedCondition": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
    ]),
    "CReachLocationCondition": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "f32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
    ]),
    "CBusinessesInAreaCondition": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 2, type: "i16" },
    ]),
    "CExactUnitReachLocationCondition": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "i32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "f32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
    ]),
    "CPlayerEliminatedCondition": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "i32" },
    ]),
    "CLastPlayerStandingCondition": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
    ]),
    "CUnitTypeBelowCountCondition": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
        { off: 0xc, key: "field_0xc", width: 2, type: "i16" },
    ]),
    "CLocalPlayerDeadCondition": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
    ]),
    "CNetPlayerSlot": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 16, type: "struct", nested: "CList" },
        { off: 0x18, key: "field_0x18", width: 16, type: "struct", nested: "CList" },
        { off: 0x28, key: "field_0x28", width: 16, type: "struct", nested: "CList" },
        { off: 0x38, key: "field_0x38", width: 16, type: "struct", nested: "CList" },
        { off: 0x48, key: "field_0x48", width: 16, type: "struct", nested: "CList" },
        { off: 0x58, key: "field_0x58", width: 4, type: "i32" },
        { off: 0x5c, key: "field_0x5c", width: 4, type: "i32" },
        { off: 0x60, key: "field_0x60", width: 4, type: "i32" },
        { off: 0x64, key: "field_0x64", width: 4, type: "i32" },
        { off: 0x68, key: "field_0x68", width: 2, type: "i16" },
        { off: 0x6a, key: "field_0x6a", width: 2, type: "i16" },
        { off: 0x6c, key: "field_0x6c", width: 2, type: "i16" },
        { off: 0x6e, key: "field_0x6e", width: 2, type: "i16" },
        { off: 0x70, key: "field_0x70", width: 1, type: "i8" },
        { off: 0x71, key: "field_0x71", width: 1, type: "i8" },
        { off: 0x72, key: "field_0x72", width: 2, type: "i16" },
        { off: 0x74, key: "field_0x74", width: 2, type: "i16" },
        { off: 0x78, key: "field_0x78", width: 16, type: "struct", nested: "SOCKADDR_IN" },
        { off: 0x88, key: "field_0x88", width: 1, type: "i8" },
        { off: 0x89, key: "field_0x89", width: 1, type: "i8" },
        { off: 0x8c, key: "field_0x8c", width: 40, type: "array", count: 10, elem: { width: 4, type: "i32" } },
        { off: 0xb4, key: "field_0xb4", width: 40, type: "array", count: 10, elem: { width: 4, type: "i32" } },
        { off: 0xdc, key: "field_0xdc", width: 4, type: "i32" },
    ]),
    "CNewGameScreen": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 160, type: "struct", nested: "CScrollBar" },
        { off: 0xb0, key: "field_0xb0", width: 160, type: "struct", nested: "CScrollBar" },
        { off: 0x150, key: "field_0x150", width: 160, type: "struct", nested: "CScrollBar" },
        { off: 0x1f0, key: "field_0x1f0", width: 160, type: "struct", nested: "CScrollBar" },
        { off: 0x290, key: "field_0x290", width: 72, type: "struct", nested: "CTextWidget" },
        { off: 0x2d8, key: "field_0x2d8", width: 160, type: "struct", nested: "CScrollBar" },
        { off: 0x378, key: "field_0x378", width: 4, type: "i32" },
        { off: 0x37c, key: "field_0x37c", width: 256, type: "array", count: 256, elem: { width: 1, type: "i8" } },
        { off: 0x47c, key: "field_0x47c", width: 2, type: "i16" },
        { off: 0x480, key: "field_0x480", width: 16, type: "struct", nested: "CLobbyPlayerList" },
        { off: 0x490, key: "field_0x490", width: 4, type: "i32" },
        { off: 0x494, key: "field_0x494", width: 4, type: "i32" },
        { off: 0x498, key: "field_0x498", width: 4, type: "i32" },
        { off: 0x49c, key: "field_0x49c", width: 16, type: "struct", nested: "CMapList" },
        { off: 0x4ac, key: "field_0x4ac", width: 4, type: "i32" },
        { off: 0x4b0, key: "field_0x4b0", width: 4, type: "i32" },
        { off: 0x4b4, key: "field_0x4b4", width: 4, type: "i32" },
        { off: 0x4b8, key: "field_0x4b8", width: 4, type: "i32" },
        { off: 0x4bc, key: "field_0x4bc", width: 4, type: "i32" },
        { off: 0x4c0, key: "field_0x4c0", width: 72, type: "struct", nested: "CTextWidget" },
        { off: 0x508, key: "field_0x508", width: 4, type: "i32" },
        { off: 0x50c, key: "field_0x50c", width: 4, type: "i32" },
    ]),
    "CObList": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 16, type: "struct", nested: "CList" },
    ]),
    "CCollectorList": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 16, type: "struct", nested: "CList" },
    ]),
    "CSchedulerBucket": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 16, type: "struct", nested: "CList" },
    ]),
    "CCoarseSchedulerBucket": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 16, type: "struct", nested: "CList" },
    ]),
    "CLobbyPlayerList": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 16, type: "struct", nested: "CList" },
    ]),
    "CPacket": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 256, type: "array", count: 256, elem: { width: 1, type: "u8" } },
        { off: 0x108, key: "field_0x108", width: 4, type: "i32" },
    ]),
    "CPacketAck": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 256, type: "array", count: 256, elem: { width: 1, type: "u8" } },
        { off: 0x108, key: "field_0x108", width: 4, type: "i32" },
        { off: 0x10c, key: "field_0x10c", width: 4, type: "i32" },
        { off: 0x110, key: "field_0x110", width: 1, type: "i8" },
        { off: 0x114, key: "field_0x114", width: 4, type: "i32" },
        { off: 0x118, key: "field_0x118", width: 1, type: "i8" },
        { off: 0x11c, key: "field_0x11c", width: 16, type: "struct", nested: "SOCKADDR_IN" },
        { off: 0x12c, key: "field_0x12c", width: 4, type: "i32" },
        { off: 0x130, key: "field_0x130", width: 4, type: "i32" },
    ]),
    "CPlayer": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "i32" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 100, type: "array", count: 100, elem: { width: 1, type: "i8" } },
        { off: 0x88, key: "field_0x88", width: 4, type: "i32" },
        { off: 0x8c, key: "field_0x8c", width: 4, type: "i32" },
        { off: 0x90, key: "field_0x90", width: 20, type: "array", count: 5, elem: { width: 4, type: "f32" } },
        { off: 0xa4, key: "field_0xa4", width: 20, type: "array", count: 5, elem: { width: 4, type: "i32" } },
        { off: 0xb8, key: "field_0xb8", width: 20, type: "array", count: 5, elem: { width: 4, type: "f32" } },
        { off: 0xcc, key: "field_0xcc", width: 2, type: "i16" },
        { off: 0xce, key: "field_0xce", width: 2, type: "u16" },
        { off: 0xd0, key: "field_0xd0", width: 20, type: "array", count: 5, elem: { width: 4, type: "i32" } },
        { off: 0xe4, key: "field_0xe4", width: 20, type: "array", count: 5, elem: { width: 4, type: "i32" } },
        { off: 0xf8, key: "field_0xf8", width: 20, type: "array", count: 5, elem: { width: 4, type: "f32" } },
        { off: 0x10c, key: "field_0x10c", width: 20, type: "array", count: 5, elem: { width: 4, type: "f32" } },
        { off: 0x120, key: "field_0x120", width: 4, type: "i32" },
        { off: 0x124, key: "field_0x124", width: 4, type: "i32" },
        { off: 0x128, key: "field_0x128", width: 4, type: "i32" },
        { off: 0x12c, key: "field_0x12c", width: 2, type: "i16" },
        { off: 0x130, key: "field_0x130", width: 128, type: "array", count: 16, elem: { width: 8, type: "struct", nested: "CPlayer@0x130[]" } },
        { off: 0x1b0, key: "field_0x1b0", width: 32, type: "array", count: 8, elem: { width: 4, type: "struct", nested: "CPtr" } },
        { off: 0x1d0, key: "field_0x1d0", width: 2, type: "i16" },
        { off: 0x1d2, key: "field_0x1d2", width: 2, type: "i16" },
    ]),
    "CPlayer@0x130[]": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 2, type: "i16" },
        { off: 0x4, key: "field_0x4", width: 4, type: "i32" },
    ]),
    "CPoliceStation": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 2, type: "u16" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "i32" },
        { off: 0x2c, key: "field_0x2c", width: 20, type: "struct", nested: "CObList" },
        { off: 0x40, key: "field_0x40", width: 4, type: "ptr" },
        { off: 0x44, key: "field_0x44", width: 2, type: "i16" },
    ]),
    "CPreferencesScreen": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 72, type: "struct", nested: "CTextWidget" },
        { off: 0x58, key: "field_0x58", width: 72, type: "struct", nested: "CTextWidget" },
        { off: 0xa0, key: "field_0xa0", width: 160, type: "struct", nested: "CScrollBar" },
        { off: 0x140, key: "field_0x140", width: 160, type: "struct", nested: "CScrollBar" },
        { off: 0x1e0, key: "field_0x1e0", width: 160, type: "struct", nested: "CScrollBar" },
        { off: 0x280, key: "field_0x280", width: 4, type: "i32" },
        { off: 0x284, key: "field_0x284", width: 4, type: "i32" },
    ]),
    "CPtr": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "u32" },
    ]),
    "CRT_tm": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "i32" },
        { off: 0x4, key: "field_0x4", width: 4, type: "i32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "i32" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 4, type: "i32" },
    ]),
    "CRefItem": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
    ]),
    "CScheduledEvent": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "struct", nested: "CPtr" },
        { off: 0x10, key: "field_0x10", width: 2, type: "i16" },
    ]),
    "CObjectRef": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
    ]),
    "CCollectorRecord": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 2, type: "i16" },
        { off: 0xa, key: "field_0xa", width: 2, type: "i16" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "struct", nested: "CPtr" },
        { off: 0x14, key: "field_0x14", width: 2, type: "i16" },
    ]),
    "CMessageLogEntry": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 256, type: "array", count: 256, elem: { width: 1, type: "i8" } },
        { off: 0x108, key: "field_0x108", width: 4, type: "i32" },
        { off: 0x10c, key: "field_0x10c", width: 4, type: "i32" },
        { off: 0x110, key: "field_0x110", width: 4, type: "i32" },
    ]),
    "CGameSessionInfo": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
        { off: 0xc, key: "field_0xc", width: 2, type: "i16" },
        { off: 0xe, key: "field_0xe", width: 20, type: "array", count: 20, elem: { width: 1, type: "i8" } },
        { off: 0x22, key: "field_0x22", width: 2, type: "i16" },
        { off: 0x24, key: "field_0x24", width: 2, type: "i16" },
        { off: 0x26, key: "field_0x26", width: 40, type: "array", count: 40, elem: { width: 1, type: "i8" } },
        { off: 0x4e, key: "field_0x4e", width: 10, type: "array", count: 10, elem: { width: 1, type: "i8" } },
        { off: 0x58, key: "field_0x58", width: 10, type: "array", count: 10, elem: { width: 1, type: "i8" } },
        { off: 0x62, key: "field_0x62", width: 2, type: "i16" },
        { off: 0x64, key: "field_0x64", width: 40, type: "array", count: 40, elem: { width: 1, type: "i8" } },
        { off: 0x8c, key: "field_0x8c", width: 54, type: "array", count: 54, elem: { width: 1, type: "i8" } },
        { off: 0xf0, key: "field_0xf0", width: 4, type: "i32" },
        { off: 0xf4, key: "field_0xf4", width: 4, type: "i32" },
        { off: 0xf8, key: "field_0xf8", width: 16, type: "struct", nested: "SOCKADDR_IN" },
        { off: 0x108, key: "field_0x108", width: 16, type: "array", count: 16, elem: { width: 1, type: "i8" } },
        { off: 0x118, key: "field_0x118", width: 2, type: "i16" },
    ]),
    "CNetAddress": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 2, type: "i16" },
        { off: 0xa, key: "field_0xa", width: 2, type: "i16" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
    ]),
    "CGameSetupPlayer": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 2, type: "i16" },
        { off: 0xa, key: "field_0xa", width: 2, type: "i16" },
        { off: 0xc, key: "field_0xc", width: 20, type: "array", count: 20, elem: { width: 1, type: "i8" } },
        { off: 0x20, key: "field_0x20", width: 4, type: "i32" },
        { off: 0x24, key: "field_0x24", width: 52, type: "array", count: 52, elem: { width: 1, type: "i8" } },
        { off: 0x58, key: "field_0x58", width: 4, type: "i32" },
        { off: 0x5c, key: "field_0x5c", width: 4, type: "i32" },
        { off: 0x60, key: "field_0x60", width: 4, type: "i32" },
    ]),
    "CTcpClientConnection": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "ptr" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
    ]),
    "CMapListEntry": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 256, type: "array", count: 256, elem: { width: 1, type: "i8" } },
        { off: 0x108, key: "field_0x108", width: 256, type: "array", count: 256, elem: { width: 1, type: "i8" } },
        { off: 0x208, key: "field_0x208", width: 4, type: "i32" },
        { off: 0x20c, key: "field_0x20c", width: 4, type: "i32" },
    ]),
    "CAllyWindowIcon": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "ptr" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "i32" },
    ]),
    "CTickerText": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 256, type: "array", count: 256, elem: { width: 1, type: "i8" } },
    ]),
    "CMessageSendIcon": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "ptr" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "i32" },
    ]),
    "CGameServerEntry": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 38, type: "array", count: 38, elem: { width: 1, type: "i8" } },
        { off: 0x59, key: "field_0x59", width: 80, type: "array", count: 80, elem: { width: 1, type: "i8" } },
        { off: 0xac, key: "field_0xac", width: 4, type: "i32" },
        { off: 0xb0, key: "field_0xb0", width: 4, type: "i32" },
        { off: 0xb4, key: "field_0xb4", width: 4, type: "i32" },
        { off: 0xb8, key: "field_0xb8", width: 4, type: "i32" },
        { off: 0xbc, key: "field_0xbc", width: 16, type: "struct", nested: "SOCKADDR_IN" },
    ]),
    "CPendingLobbyMessage": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
    ]),
    "CLobbyChatLine": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 256, type: "array", count: 256, elem: { width: 1, type: "i8" } },
        { off: 0x108, key: "field_0x108", width: 40, type: "array", count: 10, elem: { width: 4, type: "i32" } },
        { off: 0x130, key: "field_0x130", width: 4, type: "i32" },
        { off: 0x134, key: "field_0x134", width: 4, type: "i32" },
    ]),
    "CLobbyPlayer": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 20, type: "array", count: 20, elem: { width: 1, type: "i8" } },
        { off: 0x59, key: "field_0x59", width: 15, type: "array", count: 15, elem: { width: 1, type: "i8" } },
        { off: 0x68, key: "field_0x68", width: 4, type: "i32" },
        { off: 0x6c, key: "field_0x6c", width: 4, type: "i32" },
        { off: 0x70, key: "field_0x70", width: 4, type: "i32" },
        { off: 0x74, key: "field_0x74", width: 4, type: "i32" },
    ]),
    "CPendingServerPacket": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "ptr" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
    ]),
    "CMoneyRecipient": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
    ]),
    "CKickedGameEntry": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
        { off: 0xc, key: "field_0xc", width: 16, type: "array", count: 16, elem: { width: 1, type: "i8" } },
        { off: 0x1c, key: "field_0x1c", width: 2, type: "i16" },
        { off: 0x20, key: "field_0x20", width: 4, type: "i32" },
    ]),
    "CResidentialBuilding": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 2, type: "u16" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "i32" },
        { off: 0x2c, key: "field_0x2c", width: 20, type: "struct", nested: "CObList" },
        { off: 0x40, key: "field_0x40", width: 4, type: "ptr" },
        { off: 0x44, key: "field_0x44", width: 4, type: "u32" },
    ]),
    "CResidentialBuilding2": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 2, type: "u16" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "i32" },
        { off: 0x2c, key: "field_0x2c", width: 20, type: "struct", nested: "CObList" },
        { off: 0x40, key: "field_0x40", width: 4, type: "ptr" },
        { off: 0x44, key: "field_0x44", width: 4, type: "u32" },
    ]),
    "CRoad": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 2, type: "u16" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "i32" },
        { off: 0x2c, key: "field_0x2c", width: 20, type: "struct", nested: "CObList" },
        { off: 0x40, key: "field_0x40", width: 4, type: "ptr" },
    ]),
    "CRoad_S": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 2, type: "u16" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "i32" },
        { off: 0x2c, key: "field_0x2c", width: 20, type: "struct", nested: "CObList" },
        { off: 0x40, key: "field_0x40", width: 4, type: "ptr" },
    ]),
    "CScheduler": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "u32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "u32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "u32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "u32" },
        { off: 0x18, key: "field_0x18", width: 4, type: "u32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "u32" },
        { off: 0x20, key: "field_0x20", width: 4, type: "u32" },
        { off: 0x24, key: "field_0x24", width: 4, type: "u32" },
    ]),
    "CCoarseScheduler": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "u32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "u32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "u32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "u32" },
        { off: 0x18, key: "field_0x18", width: 4, type: "u32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "u32" },
        { off: 0x20, key: "field_0x20", width: 4, type: "u32" },
        { off: 0x24, key: "field_0x24", width: 4, type: "u32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "ptr" },
        { off: 0x2c, key: "field_0x2c", width: 4, type: "u32" },
    ]),
    "CSoundSlot": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 256, type: "array", count: 256, elem: { width: 1, type: "i8" } },
        { off: 0x100, key: "field_0x100", width: 4, type: "ptr" },
        { off: 0x104, key: "field_0x104", width: 4, type: "ptr" },
    ]),
    "CStartNetScreen": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "i32" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 160, type: "struct", nested: "CScrollBar" },
        { off: 0xc0, key: "field_0xc0", width: 4, type: "i32" },
        { off: 0xc4, key: "field_0xc4", width: 4, type: "u32" },
        { off: 0xc8, key: "field_0xc8", width: 20, type: "struct", nested: "CTickerTextList" },
        { off: 0xdc, key: "field_0xdc", width: 4, type: "i32" },
        { off: 0xe0, key: "field_0xe0", width: 4, type: "i32" },
        { off: 0xe4, key: "field_0xe4", width: 4, type: "ptr" },
        { off: 0xe8, key: "field_0xe8", width: 160, type: "struct", nested: "CScrollBar" },
        { off: 0x188, key: "field_0x188", width: 4, type: "i32" },
        { off: 0x18c, key: "field_0x18c", width: 4, type: "i32" },
        { off: 0x190, key: "field_0x190", width: 2, type: "i16" },
        { off: 0x194, key: "field_0x194", width: 160, type: "struct", nested: "CScrollBar" },
        { off: 0x234, key: "field_0x234", width: 72, type: "struct", nested: "CTextWidget" },
        { off: 0x27c, key: "field_0x27c", width: 2, type: "i16" },
        { off: 0x280, key: "field_0x280", width: 4, type: "i32" },
        { off: 0x284, key: "field_0x284", width: 4, type: "i32" },
        { off: 0x288, key: "field_0x288", width: 16, type: "struct", nested: "CList" },
        { off: 0x298, key: "field_0x298", width: 16, type: "struct", nested: "SOCKADDR_IN" },
        { off: 0x2a8, key: "field_0x2a8", width: 16, type: "struct", nested: "CList" },
        { off: 0x2b8, key: "field_0x2b8", width: 4, type: "i32" },
        { off: 0x2bc, key: "field_0x2bc", width: 16, type: "struct", nested: "CList" },
        { off: 0x2cc, key: "field_0x2cc", width: 4, type: "i32" },
        { off: 0x2d0, key: "field_0x2d0", width: 4, type: "i32" },
        { off: 0x2d4, key: "field_0x2d4", width: 4, type: "i32" },
        { off: 0x2d8, key: "field_0x2d8", width: 4, type: "i32" },
    ]),
    "CStaticObject": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 4, type: "ptr" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 2, type: "u16" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "i32" },
        { off: 0x2c, key: "field_0x2c", width: 20, type: "struct", nested: "CObList" },
        { off: 0x40, key: "field_0x40", width: 4, type: "ptr" },
    ]),
    "CStringTable": Object.freeze([
        { off: 0x128, key: "field_0x128", width: 4, type: "i32" },
    ]),
    "CTextWidget": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x7, key: "field_0x7", width: 4, type: "i32" },
        { off: 0xb, key: "field_0xb", width: 4, type: "ptr" },
        { off: 0xf, key: "field_0xf", width: 4, type: "ptr" },
        { off: 0x13, key: "field_0x13", width: 1, type: "u8" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 4, type: "i32" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "i32" },
        { off: 0x2c, key: "field_0x2c", width: 4, type: "i32" },
        { off: 0x30, key: "field_0x30", width: 4, type: "i32" },
        { off: 0x34, key: "field_0x34", width: 4, type: "i32" },
        { off: 0x38, key: "field_0x38", width: 4, type: "i32" },
        { off: 0x3c, key: "field_0x3c", width: 4, type: "i32" },
        { off: 0x40, key: "field_0x40", width: 4, type: "u32" },
        { off: 0x44, key: "field_0x44", width: 4, type: "i32" },
    ]),
    "CScrollBar": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x7, key: "field_0x7", width: 4, type: "i32" },
        { off: 0xb, key: "field_0xb", width: 4, type: "ptr" },
        { off: 0xf, key: "field_0xf", width: 4, type: "ptr" },
        { off: 0x13, key: "field_0x13", width: 1, type: "u8" },
        { off: 0x14, key: "field_0x14", width: 4, type: "i32" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 4, type: "i32" },
        { off: 0x24, key: "field_0x24", width: 4, type: "i32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "i32" },
        { off: 0x2c, key: "field_0x2c", width: 4, type: "i32" },
        { off: 0x30, key: "field_0x30", width: 4, type: "i32" },
        { off: 0x34, key: "field_0x34", width: 4, type: "i32" },
        { off: 0x38, key: "field_0x38", width: 4, type: "i32" },
        { off: 0x3c, key: "field_0x3c", width: 4, type: "i32" },
        { off: 0x40, key: "field_0x40", width: 16, type: "struct", nested: "RECT" },
        { off: 0x50, key: "field_0x50", width: 16, type: "struct", nested: "RECT" },
        { off: 0x60, key: "field_0x60", width: 16, type: "struct", nested: "RECT" },
        { off: 0x70, key: "field_0x70", width: 16, type: "struct", nested: "RECT" },
        { off: 0x80, key: "field_0x80", width: 16, type: "struct", nested: "RECT" },
        { off: 0x90, key: "field_0x90", width: 4, type: "ptr" },
        { off: 0x94, key: "field_0x94", width: 4, type: "u32" },
        { off: 0x98, key: "field_0x98", width: 4, type: "i32" },
        { off: 0x9c, key: "field_0x9c", width: 4, type: "i32" },
    ]),
    "CTextWidgetBase": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x7, key: "field_0x7", width: 4, type: "i32" },
        { off: 0xb, key: "field_0xb", width: 4, type: "ptr" },
        { off: 0xf, key: "field_0xf", width: 4, type: "ptr" },
        { off: 0x13, key: "field_0x13", width: 1, type: "u8" },
    ]),
    "CTile": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "i32" },
        { off: 0x4, key: "field_0x4", width: 4, type: "i32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "ptr" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
    ]),
    "CWorld": Object.freeze([
        { off: 0x0, key: "vtable", width: 4, type: "ptr" },
        { off: 0x6, key: "field_0x6", width: 2, type: "i16" },
        { off: 0x8, key: "field_0x8", width: 2, type: "i16" },
        { off: 0xa, key: "field_0xa", width: 2, type: "i16" },
        { off: 0xc, key: "field_0xc", width: 2, type: "i16" },
        { off: 0xe, key: "field_0xe", width: 4, type: "ptr" },
        { off: 0x12, key: "field_0x12", width: 4, type: "ptr" },
        { off: 0x16, key: "field_0x16", width: 2, type: "u16" },
        { off: 0x1a, key: "field_0x1a", width: 320, type: "array", count: 16, elem: { width: 20, type: "struct", nested: "CObList" } },
        { off: 0x15a, key: "field_0x15a", width: 4, type: "ptr" },
        { off: 0x15e, key: "field_0x15e", width: 2, type: "i16" },
        { off: 0x162, key: "field_0x162", width: 4, type: "ptr" },
        { off: 0x166, key: "field_0x166", width: 4, type: "struct", nested: "CPtr" },
        { off: 0x16a, key: "field_0x16a", width: 4, type: "i32" },
        { off: 0x16e, key: "field_0x16e", width: 4, type: "i32" },
        { off: 0x172, key: "field_0x172", width: 4, type: "ptr" },
        { off: 0x17a, key: "field_0x17a", width: 4, type: "ptr" },
        { off: 0x17e, key: "field_0x17e", width: 4, type: "ptr" },
        { off: 0x182, key: "field_0x182", width: 4, type: "i32" },
        { off: 0x186, key: "field_0x186", width: 4, type: "i32" },
        { off: 0x18a, key: "field_0x18a", width: 2, type: "i16" },
        { off: 0x18c, key: "field_0x18c", width: 2, type: "i16" },
        { off: 0x18e, key: "field_0x18e", width: 2, type: "i16" },
        { off: 0x192, key: "field_0x192", width: 4, type: "i32" },
        { off: 0x196, key: "field_0x196", width: 4, type: "i32" },
        { off: 0x19a, key: "field_0x19a", width: 4, type: "i32" },
        { off: 0x19e, key: "field_0x19e", width: 4, type: "i32" },
        { off: 0x1a2, key: "field_0x1a2", width: 4, type: "i32" },
        { off: 0x1a6, key: "field_0x1a6", width: 1, type: "i8" },
        { off: 0x1a8, key: "field_0x1a8", width: 800, type: "array", count: 200, elem: { width: 4, type: "u32" } },
        { off: 0x4c8, key: "field_0x4c8", width: 2, type: "i16" },
        { off: 0x4ca, key: "field_0x4ca", width: 2, type: "i16" },
        { off: 0x4ce, key: "field_0x4ce", width: 4, type: "ptr" },
        { off: 0x4d2, key: "field_0x4d2", width: 4, type: "ptr" },
        { off: 0x4d6, key: "field_0x4d6", width: 20, type: "array", count: 5, elem: { width: 4, type: "f32" } },
        { off: 0x4ea, key: "field_0x4ea", width: 4, type: "i32" },
        { off: 0x4ee, key: "field_0x4ee", width: 4, type: "i32" },
        { off: 0x4f2, key: "field_0x4f2", width: 12, type: "array", count: 6, elem: { width: 2, type: "i16" } },
        { off: 0x4fe, key: "field_0x4fe", width: 4, type: "i32" },
        { off: 0x502, key: "field_0x502", width: 1, type: "i8" },
        { off: 0x506, key: "field_0x506", width: 4, type: "i32" },
        { off: 0x50a, key: "field_0x50a", width: 2, type: "i16" },
    ]),
    "DSBUFFERDESC": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "u32" },
        { off: 0x4, key: "field_0x4", width: 4, type: "u32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "u32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "u32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "ptr" },
    ]),
    "MIDIHDR_block": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "u32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "u32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "u32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "u32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
    ]),
    "MMCKINFO": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "u32" },
        { off: 0x4, key: "field_0x4", width: 4, type: "u32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "u32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "u32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "u32" },
    ]),
    "CRelayPlayer": Object.freeze([
        { off: 0x64, key: "field_0x64", width: 4, type: "ptr" },
        { off: 0x68, key: "field_0x68", width: 4, type: "i32" },
        { off: 0x6c, key: "field_0x6c", width: 4, type: "ptr" },
        { off: 0x70, key: "field_0x70", width: 4, type: "ptr" },
        { off: 0x74, key: "field_0x74", width: 4, type: "i32" },
        { off: 0x78, key: "field_0x78", width: 1, type: "i8" },
        { off: 0x7a, key: "field_0x7a", width: 2, type: "i16" },
        { off: 0x7c, key: "field_0x7c", width: 4, type: "i32" },
    ]),
    "CRelayGame": Object.freeze([
        { off: 0x64, key: "field_0x64", width: 4, type: "ptr" },
        { off: 0x68, key: "field_0x68", width: 4, type: "ptr" },
        { off: 0x6c, key: "field_0x6c", width: 4, type: "ptr" },
        { off: 0x70, key: "field_0x70", width: 2, type: "i16" },
        { off: 0x72, key: "field_0x72", width: 2, type: "i16" },
        { off: 0x74, key: "field_0x74", width: 2, type: "i16" },
        { off: 0x76, key: "field_0x76", width: 1, type: "i8" },
        { off: 0x78, key: "field_0x78", width: 2, type: "i16" },
        { off: 0x7c, key: "field_0x7c", width: 4, type: "i32" },
        { off: 0x80, key: "field_0x80", width: 4, type: "i32" },
        { off: 0x84, key: "field_0x84", width: 4, type: "i32" },
        { off: 0x88, key: "field_0x88", width: 4, type: "i32" },
    ]),
    "RECT": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "i32" },
        { off: 0x4, key: "field_0x4", width: 4, type: "i32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
    ]),
    "SOCKADDR_IN": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 2, type: "u16" },
        { off: 0x2, key: "field_0x2", width: 2, type: "u16" },
        { off: 0x4, key: "field_0x4", width: 4, type: "u32" },
        { off: 0x8, key: "field_0x8", width: 8, type: "array", count: 8, elem: { width: 1, type: "u8" } },
    ]),
    "ScenarioText": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 56, type: "array", count: 14, elem: { width: 4, type: "ptr" } },
        { off: 0x3c, key: "field_0x3c", width: 12, type: "array", count: 3, elem: { width: 4, type: "ptr" } },
        { off: 0x48, key: "field_0x48", width: 4, type: "ptr" },
    ]),
    "W32_BITMAP": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "i32" },
        { off: 0x4, key: "field_0x4", width: 4, type: "i32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 2, type: "u16" },
        { off: 0x12, key: "field_0x12", width: 2, type: "u16" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
    ]),
    "W32_BITMAPINFOHEADER": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "u32" },
        { off: 0x4, key: "field_0x4", width: 4, type: "i32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
        { off: 0xc, key: "field_0xc", width: 2, type: "u16" },
        { off: 0xe, key: "field_0xe", width: 2, type: "u16" },
        { off: 0x10, key: "field_0x10", width: 4, type: "u32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "u32" },
        { off: 0x18, key: "field_0x18", width: 4, type: "i32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "i32" },
        { off: 0x20, key: "field_0x20", width: 4, type: "u32" },
        { off: 0x24, key: "field_0x24", width: 4, type: "u32" },
    ]),
    "W32_DDBLTFX": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "u32" },
        { off: 0x4, key: "field_0x4", width: 4, type: "u32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "u32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "u32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "u32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "u32" },
        { off: 0x18, key: "field_0x18", width: 4, type: "u32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "u32" },
        { off: 0x20, key: "field_0x20", width: 4, type: "u32" },
        { off: 0x24, key: "field_0x24", width: 4, type: "u32" },
        { off: 0x28, key: "field_0x28", width: 4, type: "u32" },
        { off: 0x2c, key: "field_0x2c", width: 4, type: "u32" },
        { off: 0x30, key: "field_0x30", width: 4, type: "u32" },
        { off: 0x34, key: "field_0x34", width: 4, type: "u32" },
        { off: 0x38, key: "field_0x38", width: 4, type: "u32" },
        { off: 0x3c, key: "field_0x3c", width: 4, type: "u32" },
        { off: 0x40, key: "field_0x40", width: 4, type: "u32" },
        { off: 0x44, key: "field_0x44", width: 4, type: "u32" },
        { off: 0x48, key: "field_0x48", width: 4, type: "u32" },
        { off: 0x4c, key: "field_0x4c", width: 4, type: "u32" },
        { off: 0x50, key: "field_0x50", width: 4, type: "u32" },
        { off: 0x54, key: "field_0x54", width: 8, type: "struct", nested: "W32_DDCOLORKEY" },
        { off: 0x5c, key: "field_0x5c", width: 8, type: "struct", nested: "W32_DDCOLORKEY" },
    ]),
    "W32_DDCOLORKEY": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "u32" },
        { off: 0x4, key: "field_0x4", width: 4, type: "u32" },
    ]),
    "W32_DDPIXELFORMAT": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "u32" },
        { off: 0x4, key: "field_0x4", width: 4, type: "u32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "u32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "u32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "u32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "u32" },
        { off: 0x18, key: "field_0x18", width: 4, type: "u32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "u32" },
    ]),
    "W32_DDSCAPS": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "u32" },
    ]),
    "W32_DDSURFACEDESC": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "u32" },
        { off: 0x4, key: "field_0x4", width: 4, type: "u32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "u32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "u32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "i32" },
        { off: 0x14, key: "field_0x14", width: 4, type: "u32" },
        { off: 0x18, key: "field_0x18", width: 4, type: "u32" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "u32" },
        { off: 0x20, key: "field_0x20", width: 4, type: "u32" },
        { off: 0x24, key: "field_0x24", width: 4, type: "ptr" },
        { off: 0x28, key: "field_0x28", width: 8, type: "struct", nested: "W32_DDCOLORKEY" },
        { off: 0x30, key: "field_0x30", width: 8, type: "struct", nested: "W32_DDCOLORKEY" },
        { off: 0x38, key: "field_0x38", width: 8, type: "struct", nested: "W32_DDCOLORKEY" },
        { off: 0x40, key: "field_0x40", width: 8, type: "struct", nested: "W32_DDCOLORKEY" },
        { off: 0x48, key: "field_0x48", width: 32, type: "struct", nested: "W32_DDPIXELFORMAT" },
        { off: 0x68, key: "field_0x68", width: 4, type: "u32" },
    ]),
    "W32_DSBUFFERDESC": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "u32" },
        { off: 0x4, key: "field_0x4", width: 4, type: "u32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "u32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "u32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "ptr" },
    ]),
    "W32_HOSTENT": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "ptr" },
        { off: 0x8, key: "field_0x8", width: 2, type: "i16" },
        { off: 0xa, key: "field_0xa", width: 2, type: "i16" },
        { off: 0xc, key: "field_0xc", width: 4, type: "ptr" },
    ]),
    "W32_LOGPALETTE": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 2, type: "u16" },
        { off: 0x2, key: "field_0x2", width: 2, type: "u16" },
        { off: 0x4, key: "field_0x4", width: 1024, type: "array", count: 256, elem: { width: 4, type: "struct", nested: "W32_PALETTEENTRY" } },
    ]),
    "W32_MSG": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "ptr" },
        { off: 0x4, key: "field_0x4", width: 4, type: "u32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "u32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "u32" },
        { off: 0x14, key: "field_0x14", width: 8, type: "struct", nested: "W32_POINT" },
    ]),
    "W32_PALETTEENTRY": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 1, type: "u8" },
        { off: 0x1, key: "field_0x1", width: 1, type: "u8" },
        { off: 0x2, key: "field_0x2", width: 1, type: "u8" },
        { off: 0x3, key: "field_0x3", width: 1, type: "u8" },
    ]),
    "W32_POINT": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "i32" },
        { off: 0x4, key: "field_0x4", width: 4, type: "i32" },
    ]),
    "W32_RECT": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "i32" },
        { off: 0x4, key: "field_0x4", width: 4, type: "i32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
    ]),
    "W32_RGBQUAD": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 1, type: "u8" },
        { off: 0x1, key: "field_0x1", width: 1, type: "u8" },
        { off: 0x2, key: "field_0x2", width: 1, type: "u8" },
        { off: 0x3, key: "field_0x3", width: 1, type: "u8" },
    ]),
    "W32_SIZE": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "i32" },
        { off: 0x4, key: "field_0x4", width: 4, type: "i32" },
    ]),
    "W32_WNDCLASSA": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 4, type: "u32" },
        { off: 0x4, key: "field_0x4", width: 4, type: "u32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "i32" },
        { off: 0xc, key: "field_0xc", width: 4, type: "i32" },
        { off: 0x10, key: "field_0x10", width: 4, type: "ptr" },
        { off: 0x14, key: "field_0x14", width: 4, type: "ptr" },
        { off: 0x18, key: "field_0x18", width: 4, type: "ptr" },
        { off: 0x1c, key: "field_0x1c", width: 4, type: "ptr" },
        { off: 0x20, key: "field_0x20", width: 4, type: "ptr" },
        { off: 0x24, key: "field_0x24", width: 4, type: "ptr" },
    ]),
    "W32_WSADATA": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 2, type: "u16" },
        { off: 0x2, key: "field_0x2", width: 2, type: "u16" },
        { off: 0x4, key: "field_0x4", width: 257, type: "array", count: 257, elem: { width: 1, type: "u8" } },
        { off: 0x105, key: "field_0x105", width: 129, type: "array", count: 129, elem: { width: 1, type: "u8" } },
        { off: 0x186, key: "field_0x186", width: 2, type: "u16" },
        { off: 0x188, key: "field_0x188", width: 2, type: "u16" },
        { off: 0x18c, key: "field_0x18c", width: 4, type: "ptr" },
    ]),
    "WAVEFORMATEX": Object.freeze([
        { off: 0x0, key: "field_0x0", width: 2, type: "u16" },
        { off: 0x2, key: "field_0x2", width: 2, type: "u16" },
        { off: 0x4, key: "field_0x4", width: 4, type: "u32" },
        { off: 0x8, key: "field_0x8", width: 4, type: "u32" },
        { off: 0xc, key: "field_0xc", width: 2, type: "u16" },
        { off: 0xe, key: "field_0xe", width: 2, type: "u16" },
        { off: 0x10, key: "field_0x10", width: 2, type: "u16" },
    ]),
};

// Game classes by layout name, registered by port/classes.ts: zeroInit gives a new object its class prototype.
const CLASSES = new Map<string, Function>();
// Named fields: layout -> { field_0xNN: property name }. INIT writes the property names; the layout keys stay
// reachable through the accessors registerClasses installs and through slotKey.
const FIELD_NAMES: Record<string, Record<string, string>> = {
    "CMapStartPointChunkControl@0x10[]": { field_0x0: "x", field_0x2: "y" },
    "CMapBlockChunkControl@0x10[]": { field_0x0: "x", field_0x2: "y", field_0x4: "blockType" },
    "CMapSetupControl@0x754e[]": { field_0x0: "x", field_0x2: "y" },
    "CMapSetupControl@0x1e[]": { field_0x0: "x", field_0x2: "y", field_0x4: "blockType" },
    "CPlayer@0x130[]": { field_0x0: "playerId", field_0x4: "relation" },
    "CMovementCommand@0x3c[]": { field_0x0: "x", field_0x2: "y" },
    "CRT_tm": { field_0x0: "tm_sec", field_0x4: "tm_min", field_0x8: "tm_hour", field_0xc: "tm_mday", field_0x10: "tm_mon", field_0x14: "tm_year", field_0x18: "tm_wday", field_0x1c: "tm_yday", field_0x20: "tm_isdst" },
    "W32_WNDCLASSA": { field_0x0: "style", field_0x4: "lpfnWndProc", field_0x8: "cbClsExtra", field_0xc: "cbWndExtra", field_0x10: "hInstance", field_0x14: "hIcon", field_0x18: "hCursor", field_0x1c: "hbrBackground", field_0x20: "lpszMenuName", field_0x24: "lpszClassName" },
    "W32_MSG": { field_0x0: "hwnd", field_0x4: "message", field_0x8: "wParam", field_0xc: "lParam", field_0x10: "time", field_0x14: "pt" },
    "SOCKADDR_IN": { field_0x0: "sinFamily", field_0x2: "sinPort", field_0x4: "sinAddr", field_0x8: "sinZero" },
    "RECT": { field_0x0: "left", field_0x4: "top", field_0x8: "right", field_0xc: "bottom" },
    "W32_RECT": { field_0x0: "left", field_0x4: "top", field_0x8: "right", field_0xc: "bottom" },
    "W32_POINT": { field_0x0: "x", field_0x4: "y" },
    "W32_SIZE": { field_0x0: "cx", field_0x4: "cy" },
    "CCreditsScreen": { field_0x0: "backgroundSurface", field_0x4: "buttonSurface", field_0x8: "palette", field_0xc: "hoveredButton", field_0x10: "unknown10", field_0x14: "unknown14" },
    "CMainMenuScreen": { field_0x0: "backgroundSurface", field_0x4: "buttonSurface", field_0x8: "palette", field_0xc: "hoveredButton", field_0x10: "lastAnimTick", field_0x14: "slotAnimFrames", field_0x28: "slotAnimIds", field_0x3c: "unknown3c" },
    "CTileSet": { field_0x0: "imageSurfaces", field_0x4: "imageCount", field_0x8: "tiles", field_0xc: "tileCount", field_0x10: "globalFrame", field_0x14: "maxFrameCount", field_0x18: "clipLeft", field_0x1c: "clipTop", field_0x20: "clipRight", field_0x24: "clipBottom", field_0x28: "colorKey" },
    "CGameEndScreen": { field_0x0: "backgroundSurface", field_0x4: "buttonSurface", field_0x8: "animSurface", field_0xc: "palette", field_0x10: "hoveredButton", field_0x14: "animFrame", field_0x18: "animId", field_0x1c: "lastAnimTick", field_0x20: "chatInput", field_0x68: "chatLog", field_0x78: "graphMode", field_0x7c: "graphMaxValue" },
    "CAllyWindow": { field_0x0: "surface", field_0x4: "hoveredButton", field_0x8: "world", field_0xc: "draggedItem", field_0x10: "playerItems" },
    "CMessageSendWindow": { field_0x0: "surface", field_0x4: "hoveredButton", field_0x8: "world", field_0xc: "draggedItem", field_0x10: "playerItems" },
    "CRankWindow": { field_0x0: "surface", field_0x4: "hoveredButton", field_0x8: "rankBarLengths" },
    "CMoneyWindow": { field_0x0: "surface", field_0x4: "hoveredButton", field_0x8: "world", field_0xc: "amountSlider", field_0xac: "recipientItems" },
    "CScenarioScreen": { field_0x0: "backgroundSurface", field_0x4: "buttonSurface", field_0x8: "palette", field_0xc: "hoveredButton", field_0x10: "selectedScenario", field_0x14: "mapList", field_0x24: "unknown24", field_0x28: "scrollBar" },
    "CVideoPlayer": { field_0x0: "hwnd", field_0x4: "fileName" },
    "CAIPlayer": { field_0x1d4: "wantsRecruitBest", field_0x1d8: "wantsRecruitThug", field_0x1dc: "wantsOpenBusiness", field_0x1e0: "isOutgunned", field_0x1e4: "isAttackingIntruder", field_0x1e8: "isAttackingRival", field_0x1ec: "isAttackingLocalPlayer", field_0x1f0: "rivalTarget", field_0x1f4: "intruderTarget", field_0x1f8: "businessPreference", field_0x210: "aiParams" },
    "CApp": { field_0x0: "display", field_0x4: "primarySurface", field_0x8: "backBuffer", field_0xc: "isActive", field_0x10: "arrowCursor", field_0x14: "gotoCursor", field_0x18: "attackCursor", field_0x1c: "protectCursor", field_0x20: "cursorIndex", field_0x24: "mainMenu", field_0x28: "creditsScreen", field_0x2c: "preferencesScreen", field_0x30: "newGameScreen", field_0x34: "joinGameScreen", field_0x38: "startNetScreen", field_0x3c: "gameEndScreen", field_0x40: "scenarioScreen", field_0x44: "videoPlayer", field_0x48: "isInGame", field_0x4c: "gameScreen", field_0x50: "font14", field_0x54: "font16", field_0x58: "font24Bold", field_0x5c: "font16Bold", field_0x60: "font28Bold", field_0x64: "listCommunication", field_0x68: "gameList", field_0x7c: "lastHousekeepingTick", field_0x80: "hostAddress", field_0xd0: "hostPort", field_0xd4: "isJoinPending", field_0xd8: "joinViaServer", field_0xdc: "joinRetryCount", field_0xe0: "gameComm", field_0xe4: "audio", field_0xe8: "soundSlots", field_0xd450: "config", field_0xd874: "focusedWidget", field_0xd878: "world", field_0xd87c: "isHost", field_0xd880: "hasGameStarted", field_0xd884: "infoWindow", field_0xd888: "infoWindowMode", field_0xd88c: "gameEndMessage", field_0xe890: "hasWon", field_0xe894: "schedulerStepMs", field_0xe898: "avgFrameMs", field_0xe89c: "timerPeriodMs", field_0xe8a0: "schedulerTimeSum", field_0xe8a4: "frameTimeSum", field_0xe8a8: "lastSyncPhase", field_0xe8ac: "syncPhaseSamples", field_0xe8b0: "frameSamples", field_0xe8b4: "licenceScreen", field_0xe8b8: "stats", field_0x107d0: "soundVolume", field_0x107d4: "musicVolume", field_0x107d8: "packetQueue", field_0x10808: "lastAnnounceTick", field_0x1080c: "isCharTranslationOn", field_0x10810: "serverList", field_0x10824: "playerList", field_0x10834: "kickedGames" },
    "CAppConfig": { field_0x0: "playerName", field_0x14: "newGameOption", field_0x18: "viewInset", field_0x1c: "serverAddresses", field_0x33c: "serverAddressCount", field_0x340: "locationName", field_0x34c: "soundVolume", field_0x350: "musicVolume", field_0x354: "commSettings", field_0x368: "localAddress", field_0x3b8: "currentEpisode", field_0x3bc: "highestEpisode", field_0x3c0: "hostAddress", field_0x410: "serverPort", field_0x412: "usageCounters", field_0x41a: "usageFlags" },
    "CAppStats": { field_0x0: "playerNames", field_0x1a4: "players", field_0x1f4: "cashHistory", field_0xba4: "incomeHistory", field_0x1554: "unitCountHistory", field_0x1f04: "playerCount", field_0x1f08: "sampleColumn", field_0x1f0c: "samplesPerColumn", field_0x1f10: "columnSamples", field_0x1f14: "lastSampleTick" },
    "CListServerLink": { field_0x0: "pendingPackets", field_0x10: "sequenceNumber", field_0x14: "lastKeepaliveTick", field_0x18: "hasServerReply", field_0x1c: "replyTick", field_0x20: "serverAddressBlock" },
    "CServerList": { field_0x0: "records", field_0x10: "sortMode" },
    "CKickedGameList": { field_0x0: "entries" },
    "CGameList": { field_0x0: "gameRecords", field_0x10: "sortMode" },
    "CBlockBase": { field_0x44: "cellRangeX", field_0x48: "cellRangeY", field_0x4c: "collectorRecords", field_0x60: "favourCooldownUntil" },
    "CDatagram": { field_0x8: "payload", field_0x108: "payloadLength", field_0x10c: "peerAddress" },
    "CBusinessBuilding": { field_0x44: "businessName", field_0xa8: "accumulatedIncome", field_0xac: "unusedAc", field_0xb0: "unusedB0", field_0xb4: "businessType", field_0xb8: "unusedTimeB8", field_0xbc: "incomePercent", field_0xc0: "incomePercentF", field_0xc4: "currentCommand", field_0xc8: "buildingAnimFrame", field_0xcc: "collectorActive", field_0xd0: "lastDamageTime", field_0xd4: "displayedBusinessType" },
    "CCDAudio": { field_0x4: "musicMode", field_0x8: "musicLevel", field_0x10: "deviceId", field_0x14: "isDeviceOpen", field_0x18: "currentTrack", field_0x1c: "trackCount" },
    "CCListCommunication": { field_0x0: "socket", field_0x4: "serverHostName", field_0x104: "serverPort", field_0x108: "serverAddress", field_0x118: "queueMutex", field_0x11c: "outgoingQueue", field_0x12c: "incomingQueue", field_0x13c: "isRunning", field_0x140: "peerList", field_0x150: "serverAddressList", field_0x160: "receiveThread", field_0x164: "clientId", field_0x168: "sessionId", field_0x16c: "licenceId", field_0x170: "licenceServerAddress", field_0x180: "secondaryServerAddress", field_0x190: "challengeWord" },
    "CCUDPGameCommunication": { field_0x4: "socket", field_0x8: "hostName", field_0x108: "port", field_0x10c: "mutex", field_0x110: "threadHandle", field_0x114: "keepAliveInterval", field_0x118: "retryTimeouts", field_0x124: "sendWindow", field_0x128: "statsStartTick", field_0x12c: "bytesReceived", field_0x130: "bytesSent", field_0x134: "packetsSent", field_0x138: "packetsReceived", field_0x13c: "resendCount", field_0x140: "turnCount", field_0x144: "maxTurnElapsed", field_0x148: "creationTick", field_0x14c: "unusedStat14c", field_0x150: "statsState", field_0x154: "keepAlivesSent", field_0x158: "unusedPacketList", field_0x168: "gamePacketQueue", field_0x178: "messagePacketQueue", field_0x188: "playerSlots", field_0x198: "nextPlayerId", field_0x19c: "playerTableParam", field_0x1a0: "isThreadRunning", field_0x2a8: "localPlayerId", field_0x2a9: "turnSequence", field_0x2ac: "localAddress", field_0x2bc: "maxPlayers", field_0x2c0: "isPingEnabled", field_0x2c4: "lastPingTick" },
    "CCUDPGameServerComm": { field_0x4: "socket", field_0x8: "serverPort", field_0xc: "mutex", field_0x10: "threadHandle", field_0x14: "localAddress", field_0x24: "serverAddress", field_0x34: "serverHostName", field_0x134: "nextSendSequence", field_0x138: "receiveSequence", field_0x13c: "queuedGamePacketCount", field_0x140: "keepAliveInterval", field_0x144: "retryTimeouts", field_0x150: "sendWindow", field_0x154: "receiveQueue", field_0x164: "sendQueue", field_0x174: "gamePacketInbox", field_0x184: "messagePacketInbox", field_0x194: "awaitingAckList", field_0x1a4: "localPlayerId", field_0x1a6: "maxPlayers", field_0x1a8: "isThreadRunning", field_0x1ac: "isPingEnabled", field_0x1b0: "lastPingTick", field_0x1b4: "roundTripSamples", field_0x1dc: "pingSentTicks", field_0x204: "pingRingIndex" },
    "CCadillac": { field_0xfc: "passengers" },
    "CCharacter": { field_0x3c: "unitName", field_0xa0: "salary", field_0xa4: "carriedMoney", field_0xa8: "currentCommand", field_0xac: "monthsServed", field_0xb0: "unitType", field_0xb4: "unusedB4", field_0xb8: "orderTarget", field_0xbc: "actionState", field_0xc0: "orderMode", field_0xc4: "isAutoTargeting", field_0xc8: "attackTickCount", field_0xca: "fireAnimCounter", field_0xcc: "lastHitTime", field_0xd0: "lastShotTime", field_0xd4: "disguiseStartTime", field_0xd8: "exposedTime", field_0xdc: "idleFidgetCount", field_0xe0: "lastVoiceTick", field_0xe4: "visionMask", field_0xe8: "visionCenterX", field_0xea: "visionCenterY", field_0xec: "visionMaskRadius", field_0xf0: "isActive", field_0xf4: "shotEffectFrame", field_0xf8: "aiControlDisabled" },
    "CCityBlock": { field_0x64: "blockType", field_0x66: "reserved66" },
    "CCommand": { field_0x10: "issuingPlayerId", field_0x14: "actorIds", field_0x18: "targetIds", field_0x1c: "params", field_0x20: "actorCount", field_0x22: "targetCount", field_0x24: "paramCount" },
    "CMovementCommand": { field_0x28: "actor", field_0x2c: "destination", field_0x30: "actorStartPos", field_0x34: "isDetouring", field_0x38: "detourWaypoint", field_0x3c: "positionHistory", field_0x54: "moveStartTime", field_0x58: "resumeStepPending" },
    "CPoliceArrestCommand": { field_0x5c: "suspect", field_0x60: "policeCar", field_0x64: "policeStation", field_0x68: "bypassFavours", field_0x6c: "hasSuspectAboard", field_0x70: "arrestPhase", field_0x74: "phaseStartTime" },
    "CCollectorCommand": { field_0x60: "collectionBlock", field_0x64: "blockScanIndex", field_0x68: "collectionRoundTime", field_0x6c: "isCollectorStarted" },
    "CUpgradeBusinessCommand": { field_0x28: "targetBuilding", field_0x2c: "newBusinessType", field_0x30: "startTime", field_0x34: "endTime" },
    "CRecruitCommand": { field_0x28: "recruitSite", field_0x2c: "recruitUnitType", field_0x30: "startTime", field_0x34: "endTime" },
    "CUnitOrderCommand": { field_0x5c: "actionMode" },
    "CRepairCommand": { field_0x28: "repairStartTime", field_0x2c: "repairEndTime" },
    "CPoliceRaidCommand": { field_0x5c: "policeCar", field_0x60: "policeStation", field_0x64: "raidTarget", field_0x68: "raidPhase" },
    "CExtortCommand": { field_0x60: "attemptCount" },
    "CPatrolCommand": { field_0x60: "waypointA", field_0x64: "waypointB" },
    "CMapSetupControl": { field_0x10: "mapHeight", field_0x12: "mapWidth", field_0x14: "randomSeed", field_0x16: "blockRecordCount", field_0x18: "blockRecordCursor", field_0x1a: "startPointCount", field_0x1c: "startPointCursor", field_0x1e: "blockRecords", field_0x754e: "startPoints", field_0x7870: "alliedVictoryMode", field_0x7874: "startingMoney" },
    "CAddPlayerControl": { field_0x10: "createdPlayerId", field_0x12: "createdPlayerKind", field_0x13: "createdPlayerName" },
    "CAddEpisodePlayerControl": { field_0x78: "spawnsStartingHq", field_0x7c: "aiDifficulty", field_0x7e: "episodeFileId" },
    "CTurnAckControl": { field_0x10: "senderPlayerNumber", field_0x12: "syncPhase" },
    "CTurnBeginControl": { field_0x10: "lockstepTurn" },
    "CJoinRequestControl": { field_0x10: "unused10", field_0x14: "sessionId" },
    "CAssignPlayerNumberControl": { field_0x10: "sessionId", field_0x14: "playerNumber" },
    "CMapBlockChunkControl": { field_0x10: "blockRecords", field_0x88: "blockRecordCount" },
    "CMapStartPointChunkControl": { field_0x10: "startPoints", field_0x88: "startPointCount" },
    "CCop": { field_0x3c: "assignedCommand", field_0x40: "policeStation", field_0x44: "pursuitState" },
    "CPoliceCar": { field_0x3c: "isMinimapFlashing", field_0x40: "facing" },
    "CDSoundStream": { field_0x4: "waveFormat", field_0x8: "mmioHandle", field_0xc: "dataChunk", field_0x20: "riffChunk", field_0x34: "timerBuffer", field_0x38: "bufferSize", field_0x3c: "writeCursor", field_0x40: "bytesPlayed", field_0x44: "bytesAfterEof", field_0x48: "isStopping", field_0x4c: "isLooping", field_0x50: "isEof", field_0x54: "isPlaying", field_0x58: "playArg", field_0x5c: "soundBuffer", field_0x60: "timerId", field_0x64: "isTimerActive" },
    "CEmptyLotSprite": { field_0x44: "unknown44" },
    "CFootprintObject": { field_0x44: "footprintList", field_0x58: "unknown58", field_0x70: "unknown70", field_0x74: "unknown74" },
    "CGameInput": { field_0x4: "world" },
    "CGameInput_File": { field_0x8: "filePos", field_0xc: "file", field_0x10: "fileName" },
    "CGameInput_Packet": { field_0x8: "comm", field_0xc: "packetData", field_0x110: "readCursor" },
    "CGameInput_Text": { field_0x34: "maxStringLen" },
    "CGameObject": { field_0x4: "objectId", field_0x8: "world", field_0xc: "auxFlag" },
    "CTurnSyncTimer": { field_0x10: "syncStartTick", field_0x14: "isSyncTimedOut", field_0x18: "hasLocalNotice", field_0x1c: "lastSyncPhase" },
    "CGameOutput_Text": { field_0x4: "comm", field_0x8: "packetText", field_0x10c: "writeCursor" },
    "CGameScreen": { field_0x0: "backSurface", field_0x4: "buttonSurface", field_0x8: "minimapSurface", field_0xc: "palette", field_0x10: "syncSurface", field_0x14: "bloodSurface", field_0x18: "menuSurface", field_0x1c: "sprites", field_0x20: "hudButtons", field_0x890: "tooltipButtonIndex", field_0x894: "sliderValues", field_0x8a8: "activeSlider", field_0x8ac: "scrollX", field_0x8b0: "scrollY", field_0x8b4: "world", field_0x8b8: "selectionList", field_0x8cc: "rubberBandState", field_0x8d0: "rubberBandStartX", field_0x8d4: "rubberBandStartY", field_0x8d8: "rubberBandEndX", field_0x8dc: "rubberBandEndY", field_0x8e0: "armedCommand", field_0x8e4: "lastAnimTick", field_0x8e8: "colorTable", field_0x8fc: "isMinimapTerrainReady", field_0x900: "mapViewLeft", field_0x904: "mapViewTop", field_0x908: "mapViewWidth", field_0x90c: "mapViewHeight", field_0x910: "notifyFlag910", field_0x914: "messageLog", field_0x924: "edgeScrollDirX", field_0x928: "edgeScrollDirY", field_0x92c: "isAnimFrameDue", field_0x930: "recruitButtonSlot", field_0x934: "recruitIconSprite", field_0x938: "isRecruitInProgress", field_0x93c: "textEntryWidget", field_0x940: "hoveredMenuButton", field_0x944: "allyWindow", field_0x948: "unitGroups", field_0xa10: "selectedGroupNumber", field_0xa14: "messageSendWindow", field_0xa18: "textEntryMode", field_0xa1c: "createTick", field_0xa20: "rankWindow", field_0xa24: "markerAnimFrame", field_0xa28: "markedObject", field_0xa2c: "recruitOrderTick", field_0xa30: "bloodAnimFrame", field_0xa34: "syncPhaseSnapshot", field_0xa38: "syncWaitStartTick", field_0xa3c: "isSyncWindowShown", field_0xa40: "isBannerShown", field_0xa44: "bannerText", field_0xa94: "syncWindowText", field_0xae4: "moneyWindow", field_0xae8: "lastEdgeScrollTick", field_0xaec: "edgeScrollSpeed", field_0xaf0: "infoWindow" },
    "CHotelHQ": { field_0x44: "isNameRevealed", field_0x48: "currentCommand", field_0x4c: "hotelNameIndex" },
    "CHudButton": { field_0x0: "buttonId", field_0x4: "commandCode", field_0x8: "spriteIndex", field_0xc: "isPressed", field_0x10: "tooltipText", field_0x62: "hotkeyLower", field_0x64: "hotkeyUpper", field_0x68: "x", field_0x6c: "y", field_0x70: "width", field_0x74: "height" },
    "CInfoWindow": { field_0x0: "surface", field_0x4: "buttonMode", field_0x8: "title", field_0x108: "bodyLines", field_0x6bc: "hoveredButton", field_0x6c0: "tipIndex" },
    "CJoinGameScreen": { field_0x0: "backgroundSurface", field_0x4: "buttonSurface", field_0x8: "palette", field_0xc: "hoveredButton", field_0x10: "playerListScrollBar", field_0xb0: "nameInput", field_0xf8: "playerSlotId", field_0xfc: "playerList", field_0x10c: "pruneCounter", field_0x110: "mapName", field_0x174: "gameDescription", field_0x274: "maxPlayers", field_0x278: "gameMode", field_0x27c: "isReady", field_0x280: "lastPollTick", field_0x284: "pollAttempts", field_0x288: "blinkState", field_0x28c: "blinkTick", field_0x290: "startingCash", field_0x294: "hostOptionFlag", field_0x298: "joinRequestSent" },
    "CLicenceScreen": { field_0x0: "backgroundSurface", field_0x4: "buttonSurface", field_0x8: "palette", field_0xc: "hoveredButton", field_0x10: "isLicenceValid", field_0x14: "licenceNumbers", field_0x30: "numberInputs" },
    "CList": { field_0x0: "head", field_0x4: "tail", field_0x8: "cursor", field_0xc: "itemCount" },
    "CListNode": { field_0x8: "next", field_0xc: "prev", field_0x10: "item", field_0x14: "sortKey" },
    "CStringKeyListNode": { field_0x18: "unknown18" },
    "CMapList": { field_0x0: "maps" },
    "CMapObject": { field_0x10: "selected", field_0x14: "owner", field_0x18: "localRelation", field_0x1c: "lastSeenTime", field_0x20: "hitPoints", field_0x24: "selectionMarkerFrame" },
    "CMidiMusic": { field_0x2c: "songState", field_0x30: "volumeLevel", field_0x34: "savedVolume" },
    "CMidiStream": { field_0x4: "streamHandle", field_0x8: "deviceId", field_0xc: "timeFormat", field_0x10: "maxBufferSize", field_0x14: "formatFlags", field_0x18: "bufferCount", field_0x1c: "bufferBlock", field_0x20: "doneBufferCount", field_0x24: "isPlaying", field_0x28: "isLooping" },
    "CMmChunk": { field_0x0: "ckid", field_0x4: "chunkSize", field_0x8: "fccType" },
    "CMmio": { field_0x0: "hmmio" },
    "CMmioInfo": { field_0x0: "flags", field_0x4: "fccIOProc", field_0x8: "ioProc", field_0x14: "bufferSize", field_0x18: "buffer", field_0x1c: "bufferNext", field_0x20: "bufferEndRead", field_0x24: "bufferEndWrite", field_0x30: "userInfo" },
    "CMobileObject": { field_0x28: "hostObject", field_0x2c: "mobileCellPos", field_0x30: "auxValue", field_0x34: "stepCountdown", field_0x38: "animFrame" },
    "CMsgLog": { field_0x0: "messages" },
    "CTickerTextList": { field_0x0: "names", field_0x10: "selectedIndex" },
    "CNetIncomeCondition": { field_0x4: "player", field_0x8: "netIncomeThreshold" },
    "CAnyMarketShareCondition": { field_0x4: "player", field_0x8: "marketShareThreshold" },
    "CRecruitUnitTypeCondition": { field_0x4: "player", field_0x8: "unitType" },
    "COwnInDistrictCondition": { field_0x4: "player", field_0x8: "districtClass" },
    "CCaptureInDistrictCondition": { field_0x4: "player", field_0x8: "districtClass" },
    "CMarketShareCondition": { field_0x4: "player", field_0x8: "marketShareThreshold", field_0xc: "marketIndex" },
    "CBusinessCountCondition": { field_0x4: "player", field_0x8: "requiredCount", field_0xc: "illegalKind" },
    "CUnitTypeEliminatedCondition": { field_0x4: "player", field_0x8: "unitType" },
    "CReachLocationCondition": { field_0x4: "player", field_0x8: "targetPosition", field_0xc: "maxDistance", field_0x10: "unitType" },
    "CBusinessesInAreaCondition": { field_0x4: "player", field_0x8: "boxMin", field_0xc: "boxMax", field_0x10: "illegalKind", field_0x14: "requiredCount" },
    "CExactUnitReachLocationCondition": { field_0x4: "player", field_0x8: "targetPosition", field_0xc: "maxDistance", field_0x10: "unitType" },
    "CPlayerEliminatedCondition": { field_0x4: "player" },
    "CUnitTypeBelowCountCondition": { field_0x4: "player", field_0x8: "unitType", field_0xc: "countLimit" },
    "CNetPlayerSlot": { field_0x8: "outgoingQueue", field_0x18: "unackedList", field_0x28: "receivedList", field_0x38: "turnPacketList", field_0x48: "archivedTurnList", field_0x58: "nextSendSeq", field_0x5c: "lastInOrderSeq", field_0x60: "lastReceiveTick", field_0x64: "lastSendTick", field_0x68: "turnEndCount", field_0x6a: "inGameFlag", field_0x6c: "connectedFlag", field_0x6e: "dropNoticeCount", field_0x70: "dropTurn", field_0x71: "recoveryPeerId", field_0x72: "dropReason", field_0x74: "listedMark", field_0x78: "peerAddress", field_0x88: "playerId", field_0x89: "localPlayerId", field_0x8c: "roundTripSamples", field_0xb4: "pingSendTimes", field_0xdc: "pingRingIndex" },
    "CNewGameScreen": { field_0x0: "backgroundSurface", field_0x4: "buttonSurface", field_0x8: "palette", field_0xc: "hoveredButton", field_0x10: "maxPlayersSpinner", field_0xb0: "newGameOptionSpinner", field_0x150: "playerListScrollBar", field_0x1f0: "mapListScrollBar", field_0x290: "playerInfoTextInput", field_0x2d8: "startingMoneySpinner", field_0x378: "tickBoxState", field_0x37c: "titleText", field_0x47c: "localPlayerId", field_0x480: "playerEntries", field_0x490: "pruneCounter", field_0x494: "registeredPeerId", field_0x498: "registeredGameKey", field_0x49c: "mapList", field_0x4ac: "isAnnounceDirty", field_0x4b0: "canStartGame", field_0x4b4: "hasSelectedPlayer", field_0x4b8: "lastAnnounceTick", field_0x4bc: "lastStatusTick", field_0x4c0: "gameDescriptionInput", field_0x508: "lastDescriptionLength", field_0x50c: "isJoinRequestSent" },
    "CObList": { field_0x4: "items" },
    "CCollectorList": { field_0x4: "items" },
    "CSchedulerBucket": { field_0x4: "items" },
    "CCoarseSchedulerBucket": { field_0x4: "items" },
    "CLobbyPlayerList": { field_0x0: "items" },
    "CPacket": { field_0x8: "payload", field_0x108: "payloadLength" },
    "CPacketAck": { field_0x10c: "sequence", field_0x110: "playerId", field_0x114: "ackNumber", field_0x118: "resendCount", field_0x11c: "peerAddress", field_0x12c: "lastSendTick", field_0x130: "firstSendTick" },
    "CPlayer": { field_0x10: "cash", field_0x14: "netIncome", field_0x18: "grossIncome", field_0x1c: "salaryExpenses", field_0x20: "playerName", field_0x88: "alive", field_0x8c: "totalPropertyValue", field_0x90: "bribeShares", field_0xa4: "bribeTotals", field_0xb8: "favourPoints", field_0xcc: "playerIndex", field_0xce: "recruitBaseId", field_0xd0: "categoryIncome", field_0xe4: "categoryBuildingCount", field_0xf8: "categoryMarketShare", field_0x10c: "categoryIncomeMultiplier", field_0x120: "fbiRaidStartTime", field_0x124: "investigationStartTime", field_0x128: "rumourStartTime", field_0x12c: "episodePlayerId", field_0x130: "relationTable", field_0x1b0: "timedEffectTimes", field_0x1d0: "messageGroup", field_0x1d2: "bribePanelEnabled" },
    "CPoliceStation": { field_0x44: "isCancellingOrder" },
    "CPreferencesScreen": { field_0x0: "backgroundSurface", field_0x4: "buttonSurface", field_0x8: "palette", field_0xc: "hoveredButton", field_0x10: "playerNameInput", field_0x58: "locationNameInput", field_0xa0: "viewInsetSlider", field_0x140: "soundVolumeSlider", field_0x1e0: "musicVolumeSlider", field_0x280: "lastSoundVolume", field_0x284: "lastMusicVolume" },
    "CPtr": { field_0x0: "value" },
    "CRefItem": { field_0x4: "tag", field_0x6: "refCount" },
    "CScheduledEvent": { field_0xc: "scheduledTime", field_0x10: "eventCode" },
    "CObjectRef": { field_0x8: "target" },
    "CCollectorRecord": { field_0x8: "ownerId", field_0xa: "collectorId", field_0xc: "collectorActive", field_0x10: "timeStamp", field_0x14: "unknown14" },
    "CMessageLogEntry": { field_0x8: "text", field_0x108: "creationTick", field_0x10c: "location", field_0x110: "messageKind" },
    "CGameSessionInfo": { field_0x8: "sessionId", field_0xc: "versionCode", field_0xe: "hostPlayerName", field_0x22: "playerCount", field_0x24: "maxPlayers", field_0x26: "gameTitle", field_0x4e: "versionText", field_0x58: "hostLocation", field_0x62: "gameOption", field_0x64: "comment", field_0x8c: "description", field_0xf0: "chosenFlag", field_0xf4: "isValid", field_0xf8: "address", field_0x108: "hostName", field_0x118: "port" },
    "CNetAddress": { field_0x8: "sinFamily", field_0xa: "sinPort", field_0xc: "sinAddr", field_0x18: "isActive" },
    "CGameSetupPlayer": { field_0x8: "playerId", field_0xa: "readyFlag", field_0xc: "playerName", field_0x20: "infoValue20", field_0x24: "infoText", field_0x58: "presentFlag", field_0x5c: "selectedFlag", field_0x60: "infoValue60" },
    "CTcpClientConnection": { field_0x8: "errorCode", field_0xc: "socket", field_0x10: "playerNode", field_0x14: "server", field_0x18: "state" },
    "CMapListEntry": { field_0x8: "mapName", field_0x108: "displayText", field_0x208: "selected", field_0x20c: "playerCount" },
    "CAllyWindowIcon": { field_0x8: "player", field_0xc: "world", field_0x10: "iconX", field_0x14: "iconY" },
    "CTickerText": { field_0x8: "nameText" },
    "CMessageSendIcon": { field_0x8: "player", field_0xc: "world", field_0x10: "iconX", field_0x14: "iconY" },
    "CGameServerEntry": { field_0x8: "nameText", field_0x59: "commentText", field_0xac: "entryNumber", field_0xb0: "flagB0", field_0xb4: "selectedFlag", field_0xb8: "isValid", field_0xbc: "address" },
    "CPendingLobbyMessage": { field_0x8: "lastSendTick", field_0xc: "packet", field_0x10: "ackId" },
    "CLobbyChatLine": { field_0x8: "text", field_0x108: "lineOffsets", field_0x130: "lineCount", field_0x134: "messageId" },
    "CLobbyPlayer": { field_0x8: "nameText", field_0x59: "infoText", field_0x68: "infoValue", field_0x6c: "playerId", field_0x70: "presentMark", field_0x74: "isValid" },
    "CPendingServerPacket": { field_0x8: "lastSendTick", field_0xc: "packet", field_0x10: "sendCount" },
    "CMoneyRecipient": { field_0x8: "player", field_0xc: "checked" },
    "CKickedGameEntry": { field_0x8: "sessionId", field_0xc: "hostName", field_0x1c: "port", field_0x20: "timestamp" },
    "CResidentialBuilding": { field_0x44: "inhabitants" },
    "CScheduler": { field_0x4: "pages", field_0x8: "yearOverflowCount", field_0xc: "currentDay", field_0x10: "currentHour", field_0x14: "currentMinute", field_0x18: "cursorPage", field_0x1c: "cursorDay", field_0x20: "cursorHour", field_0x24: "cursorMinute" },
    "CCoarseScheduler": { field_0x28: "slotPages", field_0x2c: "currentSlot" },
    "CSoundSlot": { field_0x0: "wavePath", field_0x100: "waveFormat", field_0x104: "soundBuffer" },
    "CStartNetScreen": { field_0x0: "backgroundSurface", field_0x4: "buttonsSurface", field_0x8: "palette", field_0xc: "hoveredButton", field_0x10: "hasChosenSession", field_0x14: "hasServerReply", field_0x18: "silentTickCount", field_0x1c: "isUnreachableWindowShown", field_0x20: "peerScrollBar", field_0xc0: "tickerX", field_0xc4: "tickerCharIndex", field_0xc8: "tickerNames", field_0xdc: "animFrame", field_0xe0: "lastAnimTick", field_0xe4: "serverList", field_0xe8: "serverScrollBar", field_0x188: "isServerListOpen", field_0x18c: "onlinePlayerCount", field_0x190: "serverStatus", field_0x194: "lobbyScrollBar", field_0x234: "chatInput", field_0x27c: "joinedSlot", field_0x280: "keepaliveCounter", field_0x284: "pruneCounter", field_0x288: "chatLines", field_0x298: "hostSockAddr", field_0x2a8: "lobbyPlayers", field_0x2b8: "messageSequence", field_0x2bc: "pendingMessages", field_0x2cc: "lastKeepaliveTick", field_0x2d0: "leaveState", field_0x2d4: "chosenButton", field_0x2d8: "serverSelectTick" },
    "CStaticObject": { field_0x28: "cellPos", field_0x2c: "occupants", field_0x40: "parentBlock" },
    "CStringTable": { field_0x128: "language" },
    "ScenarioText": { field_0x0: "name", field_0x4: "storyLines", field_0x3c: "objectiveLines", field_0x48: "mapName" },
    "CTextWidget": { field_0x14: "text", field_0x18: "capacity", field_0x1c: "x", field_0x20: "y", field_0x24: "width", field_0x28: "height", field_0x2c: "fontIndex", field_0x30: "caretPos", field_0x34: "scrollOffset", field_0x38: "isAltColor", field_0x3c: "isScrollWhenFull", field_0x40: "lastBlinkTick", field_0x44: "isCaretVisible" },
    "CScrollBar": { field_0x14: "minValue", field_0x18: "maxValue", field_0x1c: "currentValue", field_0x20: "stepSize", field_0x24: "isVertical", field_0x28: "trackOrigin", field_0x2c: "trackLength", field_0x30: "barLeft", field_0x34: "barTop", field_0x38: "barRight", field_0x3c: "barBottom", field_0x40: "decButtonSrcRect", field_0x50: "incButtonSrcRect", field_0x60: "thumbSrcRect", field_0x70: "decButtonPressedSrcRect", field_0x80: "incButtonPressedSrcRect", field_0x90: "sourceSurface", field_0x94: "lastRepeatTick", field_0x98: "pressedPart", field_0x9c: "stepMode" },
    "CTextWidgetBase": { field_0x7: "widgetKind", field_0xb: "nextWidget", field_0xf: "prevWidget", field_0x13: "isFocused" },
    "CTile": { field_0x0: "width", field_0x4: "height", field_0x8: "frameCount", field_0xc: "imageIndex", field_0x10: "frameX", field_0x14: "frameY" },
    "CWorld": { field_0x6: "mapWidth", field_0x8: "mapHeight", field_0xa: "halfMapWidth", field_0xc: "halfMapHeight", field_0xe: "cellGridRows", field_0x12: "objectTable", field_0x16: "objectCount", field_0x1a: "categoryLists", field_0x15a: "scheduler", field_0x15e: "unused15e", field_0x162: "localPlayer", field_0x166: "gameTime", field_0x16a: "syncIntervalMs", field_0x16e: "gameRunning", field_0x172: "timerObject", field_0x17a: "notifyCallback", field_0x17e: "notifyContext", field_0x182: "isHost", field_0x186: "isRelayMode", field_0x18a: "localPlayerNumber", field_0x18c: "playerCount", field_0x18e: "phaseAckCount", field_0x192: "isLocalTurnDone", field_0x196: "localSessionId", field_0x19a: "isEpisodeLoaded", field_0x19e: "isLocalPlayerJoined", field_0x1a2: "isMapLoaded", field_0x1a6: "syncPhase", field_0x1a8: "startPositions", field_0x4c8: "startPositionCount", field_0x4ca: "isRandomStart", field_0x4ce: "commandOutput", field_0x4d2: "commandInput", field_0x4d6: "categoryFactorTable", field_0x4ea: "isAlliedVictory", field_0x4ee: "initError", field_0x4f2: "categoryLevels", field_0x4fe: "startingMoney", field_0x502: "lastAppliedSyncPhase", field_0x506: "eventsPerTickBudget", field_0x50a: "episodeIndex" },
    "CRelayPlayer": { field_0x64: "session", field_0x68: "sentOffset", field_0x6c: "prevNode", field_0x70: "nextNode", field_0x74: "nodeState", field_0x78: "ackedTurn", field_0x7a: "playerId", field_0x7c: "startOffset" },
    "CRelayGame": { field_0x64: "logFile", field_0x68: "firstPlayer", field_0x6c: "lastPlayer", field_0x70: "playerNodeCount", field_0x72: "connectedPlayerCount", field_0x74: "turnDoneCount", field_0x76: "currentTurn", field_0x78: "lastPlayerId", field_0x7c: "logLength", field_0x80: "unknown80", field_0x84: "unknown84", field_0x88: "useState" },
};
// Per layout: field_0xNN -> property name, for the layout and its bases (built on first use).
const STORAGE = new Map<string, Record<string, string>>();
function storageOf(cls: string): Record<string, string> {
    let m = STORAGE.get(cls);
    if (!m) {
        m = {};
        for (let c: string | null = cls; c; c = INIT[c] ? INIT[c][0] : null) Object.assign(m, FIELD_NAMES[c]);
        STORAGE.set(cls, m);
    }
    return m;
}
/**
 * The property of obj that stores layout field `key` (field_0xNN): its name in FIELD_NAMES, else the key itself.
 * Works from obj.__cls, so also for objects without a class prototype. A non-object holder (a JS Array of elements)
 * and a numeric key (an element index) give the key unchanged.
 */
export function slotKey(obj: any, key: string | number): string | number {
    const cls = obj && typeof obj === 'object' ? obj.__cls : undefined;
    return (cls && storageOf(cls)[key]) || key;
}

// Prototypes with the field_0xNN accessors for named layouts that are not classes (RECT, W32_RECT, ...).
const STRUCT_PROTOS = new Map<string, object>();

/**
 * Registers the game classes (port/classes.ts calls it once with its namespace): each class whose name is a layout
 * becomes that layout's prototype, and every named field gets a field_0xNN accessor on the class prototype (or on
 * a STRUCT_PROTOS prototype for a struct without a class), so code addressing fields by layout offset still works.
 */
export function registerClasses(namespace: Record<string, unknown>): void {
    for (const [name, value] of Object.entries(namespace)) if (typeof value === 'function' && INIT[name]) CLASSES.set(name, value);
    for (const [cls, map] of Object.entries(FIELD_NAMES)) {
        const C = CLASSES.get(cls);
        let proto: object | null = C ? C.prototype : null;
        if (!proto) { proto = {}; STRUCT_PROTOS.set(cls, proto); }
        for (const [key, name] of Object.entries(map)) {
            Object.defineProperty(proto, key, { get() { return this[name]; }, set(v) { this[name] = v; }, configurable: true });
        }
    }
    checkFieldNames();
}

/**
 * Load-time consistency check of FIELD_NAMES against INIT (run by registerClasses): for every layout, the
 * properties its INIT initializer writes must be its own LAYOUT_FIELDS keys, in offset order, each mapped through
 * FIELD_NAMES (a key without an entry keeps its field_0xNN name), followed by its PORT_ONLY_FIELDS; and every
 * FIELD_NAMES key must be one of those own fields. A field renamed in INIT but not in FIELD_NAMES (or the reverse) would otherwise make slotKey fall
 * back to the stale name, and a CRT block copy into the object would add a stray property. The initializers run
 * on scratch objects, so no game state is touched. Throws on the first mismatch.
 */
// Properties that INIT gives a layout beyond the original's fields (they have no offset): the port's own state.
const PORT_ONLY_FIELDS: Record<string, readonly string[]> = {
    "CLobbyChatLine": ["lines"],   // the wrapped lines as strings, next to the original's lineOffsets
};
function checkFieldNames(): void {
    for (const cls of Object.keys(FIELD_NAMES)) {
        if (!INIT[cls]) throw new Error(`layouts: FIELD_NAMES names unknown layout ${cls}`);
    }
    for (const [cls, [base, init]] of Object.entries(INIT)) {
        const fields = LAYOUT_FIELDS[cls];
        if (!fields) continue;
        const baseKeys = new Set((base && LAYOUT_FIELDS[base] || []).map((f) => f.key));
        const ownKeys = fields.filter((f) => f.key !== 'vtable' && !baseKeys.has(f.key)).map((f) => f.key);
        const names = FIELD_NAMES[cls] || {};
        for (const key of Object.keys(names)) {
            if (!ownKeys.includes(key)) throw new Error(`layouts: FIELD_NAMES["${cls}"].${key} is not an own field of the layout`);
        }
        const expected = ownKeys.map((key) => names[key] || key).concat(PORT_ONLY_FIELDS[cls] || []);
        const scratch: Record<string, unknown> = {};
        init(scratch);
        const actual = Object.keys(scratch);
        if (expected.join() !== actual.join()) {
            throw new Error(`layouts: INIT["${cls}"] writes [${actual.join(', ')}], but LAYOUT_FIELDS + FIELD_NAMES give [${expected.join(', ')}]`);
        }
    }
}

// Class -> layout name, filled from CLASSES on the first initLayout call.
const LAYOUT_OF = new Map<Function, string>();
/**
 * Layout initializer for `new C()` (called by the root class constructors with new.target): sets the fields of C's
 * layout chain, base first, and __cls, as zeroInit does. The prototype is already C's.
 */
export function initLayout(obj: object, cls: Function): void {
    if (!LAYOUT_OF.size) for (const [name, C] of CLASSES) LAYOUT_OF.set(C, name);
    const name = LAYOUT_OF.get(cls);
    if (!name) throw new Error('initLayout: class is not registered');
    const chain: string[] = [];
    for (let c: string | null = name; c; c = INIT[c] ? INIT[c][0] : null) chain.unshift(c);
    for (const c of chain) INIT[c][1](obj);
    Object.defineProperty(obj, '__cls', { value: name, writable: true, configurable: true, enumerable: false });
}

/**
 * Turns obj into a zero-initialized instance of layout cls (the port's operator new for structs, embedded objects
 * and globals): sets the fields of cls's layout chain, base first, gives obj the class prototype (or the struct
 * accessor prototype) when there is one, records __cls and returns obj.
 */
export function zeroInit(obj: any, cls: string): any {
    const chain: string[] = [];
    for (let c: string | null = cls; c; c = INIT[c] ? INIT[c][0] : null) {
        if (!INIT[c]) throw new Error('zeroInit: unknown class ' + c);
        chain.unshift(c);
    }
    for (const c of chain) INIT[c][1](obj);
    const C = CLASSES.get(cls);
    if (C) Object.setPrototypeOf(obj, C.prototype);
    else if (STRUCT_PROTOS.has(cls)) Object.setPrototypeOf(obj, STRUCT_PROTOS.get(cls) as object);
    Object.defineProperty(obj, '__cls', { value: cls, writable: true, configurable: true, enumerable: false });
    return obj;
}
