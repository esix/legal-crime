// Game data tables: read-only data of the original executable (unit types, business types, city block types,
// command button sprites, favour actions, heat curves, episode files). Values are exact copies of the image data.
// The original links several identical copies of the unit and business tables (one per translation unit); they
// are byte-identical except for the business name pointers, so one table serves every reader.

// Unit types 0..12 (table at 0x484030, 0x34 bytes per type; copies at 0x480e1c, 0x490ed4, 0x4884f0 and 0x47fd5c).
// (bytes +0x10, +0x1a and +0x32 are never read.)
// Unit strength is also set outside this table: the AI rates armies with its own UNIT_STRENGTH table (CAIPlayer.ts),
// cops and HQs have fixed hit points (CCop.getMaxHitPoints, CHotelHQ.getMaxHitPoints), and a fortification shoots
// with row 1, PISTOL_MAN (CBusinessBuilding.getShotsPerAttack and the damage and hit chance getters).
// Changing this table: a row holds only the numbers of the UnitType fields below; everything else about a unit type is
// keyed by its index (UNIT_TYPE in ids.ts) in other places, so adding or moving a row means changing each of them:
//   - tables indexed by unit type: COMMAND_BUTTON_SPRITES below ([commandId][unitType]); UNIT_NAME_TEXT
//     (gameScreen/selectionInfo.ts, also used by dev/cheat.ts); RESIGN_SOUNDS and PORTRAIT_SPRITES (CCharacter.ts);
//     DEATH_SOUNDS and UNIT_SHOT_SOUNDS (character/combat.ts); OWN_SELECT_SOUNDS, OTHER_SELECT_SOUNDS,
//     QUICK_ORDER_SOUNDS and ORDER_SOUNDS (character/commands.ts); DEATH_SPRITES, IDLE_SPRITES, WALK_SPRITES and
//     ATTACK_SPRITES (character/sprites.ts); IDLE_VOICE_SOUNDS and drawMobile's attack frame switch, ATTACK_FRAMES_*
//     (character/animation.ts); RECRUIT_FAVOURS and RECRUIT_SOUNDS (CRecruitCommand.ts); UNIT_STRENGTH (CAIPlayer.ts).
//     They cover different ranges (0..9, 0..11, 0..12) and do different things past their end: see each table.
//   - recruiting: RECRUIT_SLOT (hudIds.ts), RECRUIT_SLOT_UNIT_TYPES and RECRUIT_MENU_BUTTONS (CPlayer.ts) and the
//     thug's own button (fillRecruitMenu, priced from UNIT_TYPES[THUG]), the recruit keys of KEY_ACTIONS
//     (gameScreen/keyboard.ts); the AI recruits only the types CAIPlayer.chooseRecruitType returns.
//   - tests of single types (grep UNIT_TYPE.):
//     the capture alarm and capture weight (getAttemptsBeforeAlarm and getUnitCaptureInfluence, business/capture.ts);
//     the arrest favours (canAskCopsToArrest and ASK_COPS_TO_ARREST, character/commands.ts);
//     the hit man's fixed damage against units on foot (getMinDamage / getMaxDamage, character/combat.ts) and its
//     visibility (CCharacter.isRevealed);
//     the TERRORIST: its self-destruction and its attack on its host when killed (character/combat.ts), its order mode
//     (getDefaultOrderMode), its HUD orders ATTACK_TARGET / MOVE instead of ATTACK / MOVE_ENGAGE
//     (character/commands.ts), its attack on a nearby car on its own initiative (actOnOwnInitiative,
//     character/perception.ts), and a car it destroys dealing 1000 to every passenger (CCadillac.onDestroyed);
//     the sniper's targeting and the shotgun man's reload, and their muzzle flashes (character/combat.ts,
//     animation.ts, perception.ts);
//     the CADILLAC, which is the car (CCadillac, CBoardCarCommand, CRoad_S; also tested in CRecruitCommand,
//     CAIPlayer, character/commands.ts, combat.ts and perception.ts, world/episodeFile.ts and dev/cheat.ts);
//     the THIEF (character/commands.ts, selectionInfo.ts);
//     the COLLECTOR, spawned by CBlockBase and left out of the unit counts, the selection and the AI's targets, among
//     others;
//     the starting units (CAddPlayerControl), the AI's THUG tests and its default AI_PARAM.UNORDERED_UNIT_TYPE,
//     GODFATHER (CAIPlayer.ts), and the four THOMPSON_MAN passengers of a car in an episode file (episodeFile.ts).
//   - episode files name unit types by number (the VCOND unit type conditions and the units, world/episodeFile.ts).
export interface UnitType {
    /** Shots per attack tick (float32); below 1 the unit fires every 1/fireRate ticks. */
    fireRate: number;
    /** Lower end of the damage range against people on foot. */
    minDamageVsPerson: number;
    /**
     * Upper end of the damage range against people on foot, exclusive: CMapObject.attack deals min + randomBelow(max -
     * min).
     */
    maxDamageVsPerson: number;
    /** Lower end of the damage range against anything else. */
    minDamage: number;
    /** Upper end of the damage range against anything else, exclusive (see maxDamageVsPerson). */
    maxDamage: number;
    /** Hit chance in percent. */
    hitChance: number;
    /** Hit points are a 16-bit field (CMapObject.adjustHitPoints): keep this at most 32767. */
    maxHitPoints: number;
    /** Attack range in cells (float32). */
    range: number;
    /** Game time per movement step. */
    stepDuration: number;
    /** Recruit price. */
    cost: number;
    /** Weekly salary; CCharacter.paySalaryAndHeal pays salary / DAYS_PER_WEEK (gameTime.ts) a day. */
    salary: number;
    /** Recruit duration. */
    recruitTime: number;
    /**
     * Area of a shot: each shot of CMapObject.attack hits the square of cells within attackRadius - 1 of the target's
     * cell.
     */
    attackRadius: number;
    /**
     * Percent chance that the shot at a cell is re-aimed at a random cell of the 3 x 3 square around it (randomBelow(3)
     * - 1 on both axes, so possibly the same cell), never the attacker's own cell (CMapObject.attack).
     */
    scatterChance: number;
    /**
     * Vision radius while standing / fighting (what the radius drives and its limits: the world/vision.ts header).
     */
    visionRadius: number;
    /** Vision radius while walking. */
    walkVisionRadius: number;
    /** Game-time delay between shots. */
    reloadTime: number;
    /** 1 if the unit can shoot from a car. */
    canFireFromCar: number;
}
export const UNIT_TYPES: UnitType[] = [
    // 0 THUG
    { fireRate: 1,                 minDamageVsPerson: 5,   maxDamageVsPerson: 10,  minDamage: 10,  maxDamage: 20,
      hitChance: 99,  maxHitPoints: 40,  range: 1.5, stepDuration: 60,
      cost: 20000,  salary: 20000,  recruitTime: 600,
      attackRadius: 1, scatterChance: 0,  visionRadius: 8, walkVisionRadius: 8, reloadTime: 0,   canFireFromCar: 0 },
    // 1 PISTOL_MAN
    { fireRate: 1,                 minDamageVsPerson: 10,  maxDamageVsPerson: 15,  minDamage: 5,   maxDamage: 10,
      hitChance: 90,  maxHitPoints: 120, range: 5,   stepDuration: 60,
      cost: 60000,  salary: 60000,  recruitTime: 1050,
      attackRadius: 1, scatterChance: 0,  visionRadius: 8, walkVisionRadius: 8, reloadTime: 0,   canFireFromCar: 0 },
    // 2 THOMPSON_MAN
    { fireRate: 6,                 minDamageVsPerson: 25,  maxDamageVsPerson: 35,  minDamage: 8,   maxDamage: 16,
      hitChance: 80,  maxHitPoints: 120, range: 4,   stepDuration: 60,
      cost: 130000, salary: 130000, recruitTime: 1200,
      attackRadius: 1, scatterChance: 50, visionRadius: 8, walkVisionRadius: 8, reloadTime: 0,   canFireFromCar: 1 },
    // 3 TERRORIST
    { fireRate: 1,                 minDamageVsPerson: 400, maxDamageVsPerson: 800, minDamage: 400, maxDamage: 800,
      hitChance: 100, maxHitPoints: 200, range: 1.5, stepDuration: 60,
      cost: 90000,  salary: 90000,  recruitTime: 1200,
      attackRadius: 2, scatterChance: 0,  visionRadius: 8, walkVisionRadius: 8, reloadTime: 0,   canFireFromCar: 0 },
    // 4 SNIPER
    { fireRate: Math.fround(0.24), minDamageVsPerson: 200, maxDamageVsPerson: 250, minDamage: 1,   maxDamage: 2,
      hitChance: 95,  maxHitPoints: 11,  range: 9,   stepDuration: 60,
      cost: 110000, salary: 110000, recruitTime: 1200,
      attackRadius: 1, scatterChance: 0,  visionRadius: 9, walkVisionRadius: 8, reloadTime: 0,   canFireFromCar: 0 },
    // 5 CADILLAC
    { fireRate: 0,                 minDamageVsPerson: 0,   maxDamageVsPerson: 0,   minDamage: 0,   maxDamage: 0,
      hitChance: 0,   maxHitPoints: 400, range: 0,   stepDuration: 30,
      cost: 240000, salary: 240000, recruitTime: 1200,
      attackRadius: 1, scatterChance: 0,  visionRadius: 6, walkVisionRadius: 6, reloadTime: 0,   canFireFromCar: 0 },
    // 6 (no name: "Unknown")
    { fireRate: 4,                 minDamageVsPerson: 10,  maxDamageVsPerson: 20,  minDamage: 8,   maxDamage: 16,
      hitChance: 65,  maxHitPoints: 600, range: 4,   stepDuration: 20,
      cost: 400000, salary: 375000, recruitTime: 1200,
      attackRadius: 1, scatterChance: 0,  visionRadius: 6, walkVisionRadius: 6, reloadTime: 0,   canFireFromCar: 0 },
    // 7 COLLECTOR
    { fireRate: 1,                 minDamageVsPerson: 3,   maxDamageVsPerson: 6,   minDamage: 3,   maxDamage: 6,
      hitChance: 99,  maxHitPoints: 50,  range: 1.5, stepDuration: 60,
      cost: 15000,  salary: 5000,   recruitTime: 1200,
      attackRadius: 1, scatterChance: 0,  visionRadius: 3, walkVisionRadius: 3, reloadTime: 0,   canFireFromCar: 0 },
    // 8 SHOTGUN_MAN
    { fireRate: 1,                 minDamageVsPerson: 60,  maxDamageVsPerson: 120, minDamage: 2,   maxDamage: 5,
      hitChance: 99,  maxHitPoints: 160, range: 2,   stepDuration: 60,
      cost: 90000,  salary: 90000,  recruitTime: 1200,
      attackRadius: 2, scatterChance: 0,  visionRadius: 8, walkVisionRadius: 8, reloadTime: 300, canFireFromCar: 0 },
    // 9 HITMAN: minDamageVsPerson..maxDamageVsPerson (always 161) only for a shot fired at least RECENT_SHOT_HOURS
    // (CCharacter.ts) after its last one; within that window it deals 20..29 (getMinDamage / getMaxDamage, combat.ts).
    { fireRate: 1,                 minDamageVsPerson: 161, maxDamageVsPerson: 162, minDamage: 1,   maxDamage: 2,
      hitChance: 95,  maxHitPoints: 120, range: 1,   stepDuration: 60,
      cost: 100000, salary: 100000, recruitTime: 1200,
      attackRadius: 1, scatterChance: 0,  visionRadius: 8, walkVisionRadius: 8, reloadTime: 0,   canFireFromCar: 0 },
    // 10 (no name: "Unknown")
    { fireRate: 1,                 minDamageVsPerson: 0,   maxDamageVsPerson: 0,   minDamage: 0,   maxDamage: 0,
      hitChance: 0,   maxHitPoints: 50,  range: 1,   stepDuration: 60,
      cost: 150000, salary: 150000, recruitTime: 1200,
      attackRadius: 1, scatterChance: 0,  visionRadius: 8, walkVisionRadius: 7, reloadTime: 0,   canFireFromCar: 0 },
    // 11 THIEF
    { fireRate: 1,                 minDamageVsPerson: 0,   maxDamageVsPerson: 0,   minDamage: 0,   maxDamage: 0,
      hitChance: 0,   maxHitPoints: 50,  range: 1,   stepDuration: 60,
      cost: 150000, salary: 150000, recruitTime: 1200,
      attackRadius: 1, scatterChance: 0,  visionRadius: 8, walkVisionRadius: 7, reloadTime: 0,   canFireFromCar: 0 },
    // 12 GODFATHER
    { fireRate: 1,                 minDamageVsPerson: 0,   maxDamageVsPerson: 0,   minDamage: 0,   maxDamage: 0,
      hitChance: 0,   maxHitPoints: 50,  range: 1,   stepDuration: 60,
      cost: 150000, salary: 150000, recruitTime: 1200,
      attackRadius: 1, scatterChance: 0,  visionRadius: 8, walkVisionRadius: 7, reloadTime: 0,   canFireFromCar: 0 },
];

// Command button hotkey characters, indexed by HUD command id (bytes at 0x4842d4): 'G' 'A' 'E' 'S' 'F' 'T' 'C' 0 'P'
// 'U' 'N' 'N' 'N'
// Stored by CHudButton.setCommand and never read; the keys are KEY_ACTIONS (gameScreen/keyboard.ts), where S and P
// recruit and O is patrol.
export const COMMAND_HOTKEYS: number[] = [71, 65, 69, 83, 70, 84, 67, 0, 80, 85, 78, 78, 78];

// Command button sprites: COMMAND_BUTTON_SPRITES[commandId][unitType] for command ids 0..10 and unit types 0..12
// (table at 0x4842e4: 11 rows of 13 dwords).
export const COMMAND_BUTTON_SPRITES: number[][] = [
    [2653, 2655, 2659, 2651, 2657, 2793,   56,   56, 2752, 2758,   56, 3473, 3516],   // 0
    [2663, 2665, 2669, 2661, 2667, 2807,   56,   56, 2756, 2762,   56,   56,   56],   // 1
    [2768, 2768, 2768, 2768, 2768, 2768, 2768, 2768, 2768, 2768, 2768, 2768, 2768],   // 2
    [  56,   56,   56,   56,   56,   56,   56,   56,   56,   56,   56,   56,   56],   // 3
    [  56,   56,   56,   56,   56,   56,   56,   56,   56,   56,   56,   56,   56],   // 4
    [2680, 2682, 2684, 2688, 2686, 2793,   56,   56, 2754, 2760,   56, 3473,   56],   // 5
    [2663, 2665, 2669, 2661, 2667,   56,   56,   56, 2756, 2762,   56,   56,   56],   // 6
    [  56,   56,   56,   56,   56,   56,   56,   56,   56,   56,   56,   56,   56],   // 7
    [3427, 3427, 3427, 3427, 3427, 3427, 3427, 3427, 3427, 3427, 3427, 3427, 3427],   // 8
    [2807, 2807, 2807, 2807, 2807, 2807, 2807, 2807, 2807, 2807, 2807, 2807, 2807],   // 9
    [3461, 3461, 3461, 3461, 3461, 3461, 3461, 3461, 3461, 3461, 3461, 3461, 3461],   // 10
];

// Business types 0..160 (table at 0x47ddc0, 0x30 bytes per type; copies at 0x4862b8, 0x48ef38, 0x4817ec, 0x4737c0
// and 0x4796b4).
// How a row enters the game (a row has no sprite, portrait or sound of its own: they come from category and
// illegalKind, see business/drawing.ts and setSelected, and from tier and district, see getSpriteId):
//   - Legal rows (42, all price 0, ANY, category 0): only through CCityBlock.pickRandomBusinessType, at map creation
//     and when a sale or police raid re-rolls a building (rerollAndRelease). Nothing converts to one.
//   - Illegal rows, kinds 1..4: only by converting an owned legal building of the same tier (the menu buttons exist
//     only on a legal building, fillOwnBuildingButtons; the AI filters the same way, openBusinessNearBase). An illegal
//     business cannot convert again.
//   - Support rows (kind 5): the same road, with a negative income and category 3, 4 or 7.
// Changing this table:
//   - The number, order and legality of the rows feed the random draws of map generation
//     (CCityBlock.pickRandomBusinessType draws randomBelow(BUSINESS_TYPE_COUNT) until a legal type fits), so adding
//     or moving a row changes every generated map and fails every replay golden. That loop has no other exit: a legal
//     row must exist for every (district, tier 1..3) asked, or the page hangs.
//   - The upgrade menu shows only the first 5 types that fit (business/infoPanel.ts). Rows 42.. are sorted by price, so
//     those are the 5 cheapest, and an appended row stays hidden once 5 earlier rows fit (6 rows fit kind 1 / slum /
//     tier 2).
//   - The AI has no weight to tune: it takes the most expensive type whose illegalKind is its fixed businessPreference,
//     1..3, and most AIs never get the favours for a permit, so most would never open a new row that needs one (the
//     table in CAIPlayer.chooseBusinessType's comment).
//   - For a legal row the income also sets the capture chance (CAPTURE_CHANCE_CURVE in business/capture.ts); an illegal
//     business falls only below 15% hit points. Collectors skip types with income 0 (CCollectorCommand).
//   - A row of kind 5 must have a negative income: 0 or a positive one reaches getKindMultiplier(5), past the 5-element
//     array (the next field in the original; undefined here, which fromDouble turns into an infinite factor, no error;
//     times a positive income it is Infinity, times 0 a NaN, and crtFtol makes either 0x80000000).
//   - Income 0 stops a building's INCOME_SLOT and WEEKLY_RESET timers for good, even after it converts to a paying type
//     (CBusinessBuilding.onTimerEvent).
export interface BusinessType {
    /** Business name. */
    name: string;
    /**
     * Purchase price; it also picks the value tier, and so the permit, raid and demolish favours
     * (getBusinessValueTier in favours.ts).
     */
    price: number;
    /**
     * Base income per week; a negative income is an upkeep the owner pays. A business really accrues about 3.9% more
     * (INCOME_WEEK_DIVISOR in CBusinessBuilding.ts); how the income is scaled: the player/economy.ts header.
     */
    income: number;
    /**
     * Size tier, a BUSINESS_TIER (ids.ts). A building keeps its tier: block cells ask for SMALL, MEDIUM or LARGE
     * (CCityBlock), a conversion needs an equal tier and a re-roll asks for the same one, so the EXTRA_LARGE rows (157,
     * 159, 160) are never reached. ANY (0) matches any size only in pickRandomBusinessType; the menu and the AI test
     * equality.
     */
    tier: number;
    /** ILLEGAL_KIND: 0 LEGAL, 1 BOOTLEGGING, 2 ENTERTAINMENT, 3 GAMBLING, 4 TROUBLESHOOTING, 5 SUPPORT. */
    illegalKind: number;
    /** 16-bit, and not 0 (getRepairCost divides by it). */
    maxHitPoints: number;
    /** Never read. */
    baseRisk: number;
    /** Game time an upgrade to this type takes. */
    upgradeTime: number;
    /**
     * CONVERSION_NOTICE (ids.ts). ANNOUNCED: when another player converts to this type, the local player gets "%s
     * founds a %s" and sees the new type at once; otherwise the old type stays displayed until the building is next
     * seen (setBusinessType, displayedBusinessType).
     */
    announcedOnConversion: number;
    /**
     * DISTRICT_CLASS: 0 SLUM, 1 MIDDLE_CLASS, 2 CENTER, 3 ANY. ANY fits every district but has no permit rung
     * (PERMIT_FAVOURS), so it suits only legal and SUPPORT rows: a row of kind 1..4 with ANY fails canOpenBusiness for
     * everyone and is never offered.
     */
    districtClass: number;
    /**
     * BUSINESS_CATEGORY: 0 LEGAL, 2 RACKET, 3 COLLECTION_CENTER, 4 TRAINING_CENTER, 7 FORTIFICATION (no type uses 1, 5
     * or 6; a fortification shoots like UNIT_TYPE.PISTOL_MAN).
     */
    category: number;
    /**
     * Nonzero: finishing an upgrade to this type costs FAVOUR.PERMIT_CENTER_TIER2 (word), on top of the permit at its
     * start. If that second payment fails the building locks up for good (an original bug, see
     * CUpgradeBusinessCommand's DONE); it affects the reachable rows 151, 156 and 158.
     */
    needsFavour: number;
}
export const BUSINESS_TYPES: BusinessType[] = [
    /*   0 */ { name: "Бридж-клуб",          price: 0,       income: 50400,   tier: 3, illegalKind: 0, maxHitPoints: 1500,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*   1 */ { name: "Ресторан",            price: 0,       income: 50400,   tier: 3, illegalKind: 0, maxHitPoints: 1500,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*   2 */ { name: "Биржа",               price: 0,       income: 50400,   tier: 3, illegalKind: 0, maxHitPoints: 1500,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*   3 */ { name: "Арт-галерея",         price: 0,       income: 50400,   tier: 3, illegalKind: 0, maxHitPoints: 1500,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*   4 */ { name: "Банк",                price: 0,       income: 50400,   tier: 3, illegalKind: 0, maxHitPoints: 1500,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*   5 */ { name: "Кинотеатр",           price: 0,       income: 50400,   tier: 3, illegalKind: 0, maxHitPoints: 1500,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*   6 */ { name: "Театр",               price: 0,       income: 50400,   tier: 3, illegalKind: 0, maxHitPoints: 1500,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*   7 */ { name: "Бильярдная",          price: 0,       income: 37800,   tier: 2, illegalKind: 0, maxHitPoints: 800,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*   8 */ { name: "Гостиница",           price: 0,       income: 37800,   tier: 2, illegalKind: 0, maxHitPoints: 800,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*   9 */ { name: "Ресторан",            price: 0,       income: 37800,   tier: 2, illegalKind: 0, maxHitPoints: 800,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  10 */ { name: "Кафе",                price: 0,       income: 37800,   tier: 2, illegalKind: 0, maxHitPoints: 800,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  11 */ { name: "Закусочная",          price: 0,       income: 37800,   tier: 2, illegalKind: 0, maxHitPoints: 800,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  12 */ { name: "Ломбард",             price: 0,       income: 37800,   tier: 2, illegalKind: 0, maxHitPoints: 800,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  13 */ { name: "Турагентство",        price: 0,       income: 37800,   tier: 2, illegalKind: 0, maxHitPoints: 800,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  14 */ { name: "Чайная",              price: 0,       income: 37800,   tier: 2, illegalKind: 0, maxHitPoints: 800,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  15 */ { name: "Клиника",             price: 0,       income: 37800,   tier: 2, illegalKind: 0, maxHitPoints: 800,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  16 */ { name: "Сыскное бюро",        price: 0,       income: 37800,   tier: 2, illegalKind: 0, maxHitPoints: 800,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  17 */ { name: "Торговый склад",      price: 0,       income: 37800,   tier: 2, illegalKind: 0, maxHitPoints: 800,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  18 */ { name: "Автосервис",          price: 0,       income: 37800,   tier: 2, illegalKind: 0, maxHitPoints: 800,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  19 */ { name: "Магазин",             price: 0,       income: 37800,   tier: 2, illegalKind: 0, maxHitPoints: 800,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  20 */ { name: "Банк",                price: 0,       income: 37800,   tier: 2, illegalKind: 0, maxHitPoints: 800,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  21 */ { name: "Галерея",             price: 0,       income: 37800,   tier: 2, illegalKind: 0, maxHitPoints: 800,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  22 */ { name: "Пиццерия",            price: 0,       income: 37800,   tier: 2, illegalKind: 0, maxHitPoints: 800,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  23 */ { name: "Мотель",              price: 0,       income: 37800,   tier: 2, illegalKind: 0, maxHitPoints: 800,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  24 */ { name: "Почта",               price: 0,       income: 37800,   tier: 2, illegalKind: 0, maxHitPoints: 800,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  25 */ { name: "Галерея",             price: 0,       income: 37800,   tier: 2, illegalKind: 0, maxHitPoints: 800,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  26 */ { name: "Печатный салон",      price: 0,       income: 37800,   tier: 2, illegalKind: 0, maxHitPoints: 800,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  27 */ { name: "Спортклуб",           price: 0,       income: 37800,   tier: 2, illegalKind: 0, maxHitPoints: 800,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  28 */ { name: "Магазин",             price: 0,       income: 37800,   tier: 2, illegalKind: 0, maxHitPoints: 800,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  29 */ { name: "Пиццерия",            price: 0,       income: 37800,   tier: 2, illegalKind: 0, maxHitPoints: 800,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  30 */ { name: "Траттория",           price: 0,       income: 37800,   tier: 2, illegalKind: 0, maxHitPoints: 800,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  31 */ { name: "Пиццерия",            price: 0,       income: 25200,   tier: 1, illegalKind: 0, maxHitPoints: 500,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  32 */ { name: "Кофейная лавка",      price: 0,       income: 25200,   tier: 1, illegalKind: 0, maxHitPoints: 500,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  33 */ { name: "Мастерская",          price: 0,       income: 25200,   tier: 1, illegalKind: 0, maxHitPoints: 500,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  34 */ { name: "Прачечная",           price: 0,       income: 25200,   tier: 1, illegalKind: 0, maxHitPoints: 500,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  35 */ { name: "Газетный киоск",      price: 0,       income: 25200,   tier: 1, illegalKind: 0, maxHitPoints: 500,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  36 */ { name: "Книжная лавка",       price: 0,       income: 25200,   tier: 1, illegalKind: 0, maxHitPoints: 500,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  37 */ { name: "Аптека",              price: 0,       income: 25200,   tier: 1, illegalKind: 0, maxHitPoints: 500,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  38 */ { name: "Заправка",            price: 0,       income: 25200,   tier: 1, illegalKind: 0, maxHitPoints: 500,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  39 */ { name: "Закусочная",          price: 0,       income: 25200,   tier: 1, illegalKind: 0, maxHitPoints: 500,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  40 */ { name: "Чайная",              price: 0,       income: 25200,   tier: 1, illegalKind: 0, maxHitPoints: 500,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  41 */ { name: "Ателье",              price: 0,       income: 25200,   tier: 1, illegalKind: 0, maxHitPoints: 500,
                baseRisk: 0,   upgradeTime: 0,     announcedOnConversion: 1, districtClass: 3, category: 0, needsFavour: 0 },
    /*  42 */ { name: "Притон",              price: 72500,   income: 90000,   tier: 1, illegalKind: 4, maxHitPoints: 500,
                baseRisk: 4,   upgradeTime: 290,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  43 */ { name: "Пивной бар",          price: 75000,   income: 92000,   tier: 1, illegalKind: 1, maxHitPoints: 800,
                baseRisk: 4,   upgradeTime: 300,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  44 */ { name: "Интим-салон",         price: 80000,   income: 95000,   tier: 1, illegalKind: 2, maxHitPoints: 500,
                baseRisk: 4,   upgradeTime: 320,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  45 */ { name: "Собачьи бега",        price: 80000,   income: 95000,   tier: 1, illegalKind: 3, maxHitPoints: 800,
                baseRisk: 4,   upgradeTime: 320,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  46 */ { name: "Интим-салон",         price: 100000,  income: 144000,  tier: 2, illegalKind: 2, maxHitPoints: 800,
                baseRisk: 4,   upgradeTime: 400,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  47 */ { name: "Собачьи бега",        price: 100000,  income: 144000,  tier: 2, illegalKind: 3, maxHitPoints: 800,
                baseRisk: 4,   upgradeTime: 400,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  48 */ { name: "Укрепление",          price: 100000,  income: -100000, tier: 1, illegalKind: 5, maxHitPoints: 500,
                baseRisk: 0,   upgradeTime: 666,   announcedOnConversion: 1, districtClass: 3, category: 7, needsFavour: 0 },
    /*  49 */ { name: "Укрепление",          price: 100000,  income: -100000, tier: 2, illegalKind: 5, maxHitPoints: 500,
                baseRisk: 0,   upgradeTime: 666,   announcedOnConversion: 1, districtClass: 3, category: 7, needsFavour: 0 },
    /*  50 */ { name: "Пивной бар",          price: 110000,  income: 154000,  tier: 2, illegalKind: 1, maxHitPoints: 800,
                baseRisk: 4,   upgradeTime: 440,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  51 */ { name: "Варьете",             price: 112500,  income: 157000,  tier: 2, illegalKind: 2, maxHitPoints: 800,
                baseRisk: 4,   upgradeTime: 450,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  52 */ { name: "Притон",              price: 115000,  income: 160000,  tier: 2, illegalKind: 4, maxHitPoints: 800,
                baseRisk: 4,   upgradeTime: 460,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  53 */ { name: "Сауна",               price: 120000,  income: 123000,  tier: 1, illegalKind: 2, maxHitPoints: 500,
                baseRisk: 4,   upgradeTime: 480,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  54 */ { name: "Рюмочная",            price: 125000,  income: 127000,  tier: 1, illegalKind: 1, maxHitPoints: 500,
                baseRisk: 4,   upgradeTime: 500,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  55 */ { name: "Cалон",               price: 125000,  income: 170000,  tier: 2, illegalKind: 2, maxHitPoints: 800,
                baseRisk: 4,   upgradeTime: 500,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  56 */ { name: "Лотерея",             price: 125000,  income: 127000,  tier: 1, illegalKind: 3, maxHitPoints: 500,
                baseRisk: 4,   upgradeTime: 500,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  57 */ { name: "Подделка чеков",      price: 125000,  income: 170000,  tier: 2, illegalKind: 4, maxHitPoints: 800,
                baseRisk: 4,   upgradeTime: 500,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  58 */ { name: "Подделка чеков",      price: 125000,  income: 127000,  tier: 1, illegalKind: 4, maxHitPoints: 500,
                baseRisk: 4,   upgradeTime: 500,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  59 */ { name: "Обналичивание денег", price: 150000,  income: -150000, tier: 2, illegalKind: 5, maxHitPoints: 800,
                baseRisk: 4,   upgradeTime: 1000,  announcedOnConversion: 1, districtClass: 3, category: 3, needsFavour: 0 },
    /*  60 */ { name: "Винная лавка",        price: 150000,  income: 144000,  tier: 1, illegalKind: 1, maxHitPoints: 500,
                baseRisk: 4,   upgradeTime: 600,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  61 */ { name: "Эскорт-услуги",       price: 150000,  income: 248000,  tier: 3, illegalKind: 2, maxHitPoints: 1500,
                baseRisk: 4,   upgradeTime: 600,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  62 */ { name: "Закрытый клуб",       price: 150000,  income: 196000,  tier: 2, illegalKind: 2, maxHitPoints: 800,
                baseRisk: 4,   upgradeTime: 600,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  63 */ { name: "Притон убийц",        price: 150000,  income: 144000,  tier: 1, illegalKind: 4, maxHitPoints: 500,
                baseRisk: 4,   upgradeTime: 600,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  64 */ { name: "Обналичивание денег", price: 150000,  income: -150000, tier: 1, illegalKind: 5, maxHitPoints: 500,
                baseRisk: 4,   upgradeTime: 1000,  announcedOnConversion: 1, districtClass: 3, category: 3, needsFavour: 0 },
    /*  65 */ { name: "Бар-салун",           price: 170000,  income: 217000,  tier: 2, illegalKind: 1, maxHitPoints: 800,
                baseRisk: 4,   upgradeTime: 680,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  66 */ { name: "Питейная",            price: 175000,  income: 222000,  tier: 2, illegalKind: 1, maxHitPoints: 800,
                baseRisk: 4,   upgradeTime: 700,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  67 */ { name: "Эскорт-услуги",       price: 175000,  income: 161000,  tier: 1, illegalKind: 2, maxHitPoints: 800,
                baseRisk: 4,   upgradeTime: 700,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  68 */ { name: "Притон убийц",        price: 175000,  income: 222000,  tier: 2, illegalKind: 4, maxHitPoints: 800,
                baseRisk: 4,   upgradeTime: 700,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  69 */ { name: "Питейная",            price: 180000,  income: 227000,  tier: 2, illegalKind: 1, maxHitPoints: 800,
                baseRisk: 4,   upgradeTime: 720,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  70 */ { name: "Лотерея",             price: 190000,  income: 238000,  tier: 2, illegalKind: 3, maxHitPoints: 800,
                baseRisk: 4,   upgradeTime: 760,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  71 */ { name: "Пивоварня",           price: 200000,  income: 248000,  tier: 2, illegalKind: 1, maxHitPoints: 800,
                baseRisk: 4,   upgradeTime: 800,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  72 */ { name: "Спорт-бар",           price: 200000,  income: 179000,  tier: 1, illegalKind: 1, maxHitPoints: 500,
                baseRisk: 4,   upgradeTime: 800,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  73 */ { name: "Стриптиз-клуб",       price: 200000,  income: 318000,  tier: 3, illegalKind: 2, maxHitPoints: 1500,
                baseRisk: 4,   upgradeTime: 800,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  74 */ { name: "Собачьи бои",         price: 200000,  income: 248000,  tier: 2, illegalKind: 3, maxHitPoints: 800,
                baseRisk: 4,   upgradeTime: 800,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  75 */ { name: "Собачьи бои",         price: 225000,  income: 196000,  tier: 1, illegalKind: 3, maxHitPoints: 500,
                baseRisk: 4,   upgradeTime: 900,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  76 */ { name: "Подделка виз",        price: 225000,  income: 196000,  tier: 1, illegalKind: 4, maxHitPoints: 500,
                baseRisk: 4,   upgradeTime: 900,   announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  77 */ { name: "VIP-бар",             price: 250000,  income: 301000,  tier: 2, illegalKind: 1, maxHitPoints: 800,
                baseRisk: 4,   upgradeTime: 1000,  announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  78 */ { name: "VIP-бар",             price: 250000,  income: 214000,  tier: 1, illegalKind: 1, maxHitPoints: 800,
                baseRisk: 4,   upgradeTime: 1000,  announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  79 */ { name: "Стриптиз-клуб",       price: 250000,  income: 388000,  tier: 3, illegalKind: 2, maxHitPoints: 1500,
                baseRisk: 4,   upgradeTime: 1000,  announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  80 */ { name: "Бокс-клуб",           price: 275000,  income: 422000,  tier: 3, illegalKind: 3, maxHitPoints: 1500,
                baseRisk: 4,   upgradeTime: 1100,  announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  81 */ { name: "Пивоварня",           price: 300000,  income: 457000,  tier: 3, illegalKind: 1, maxHitPoints: 1500,
                baseRisk: 4,   upgradeTime: 1200,  announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  82 */ { name: "Тараканьи бега",      price: 450000,  income: 382000,  tier: 1, illegalKind: 3, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 2250,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /*  83 */ { name: "Тренировочный центр", price: 500000,  income: -500000, tier: 2, illegalKind: 5, maxHitPoints: 800,
                baseRisk: 4,   upgradeTime: 3333,  announcedOnConversion: 1, districtClass: 3, category: 4, needsFavour: 0 },
    /*  84 */ { name: "Тренировочный центр", price: 500000,  income: -500000, tier: 1, illegalKind: 5, maxHitPoints: 500,
                baseRisk: 4,   upgradeTime: 3333,  announcedOnConversion: 1, districtClass: 3, category: 4, needsFavour: 0 },
    /*  85 */ { name: "Закрытый клуб",       price: 500000,  income: 610000,  tier: 1, illegalKind: 2, maxHitPoints: 800,
                baseRisk: 400, upgradeTime: 3333,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /*  86 */ { name: "Подделка денег",      price: 500000,  income: 420000,  tier: 1, illegalKind: 4, maxHitPoints: 500,
                baseRisk: 200, upgradeTime: 2500,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /*  87 */ { name: "Винная лавка",        price: 550000,  income: 458000,  tier: 1, illegalKind: 1, maxHitPoints: 500,
                baseRisk: 200, upgradeTime: 2750,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /*  88 */ { name: "Стриптиз-клуб",       price: 550000,  income: 458000,  tier: 1, illegalKind: 2, maxHitPoints: 500,
                baseRisk: 200, upgradeTime: 2750,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /*  89 */ { name: "Букмекер",            price: 550000,  income: 458000,  tier: 1, illegalKind: 3, maxHitPoints: 500,
                baseRisk: 200, upgradeTime: 2750,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /*  90 */ { name: "Импорт вин",          price: 550000,  income: 805000,  tier: 3, illegalKind: 1, maxHitPoints: 1500,
                baseRisk: 4,   upgradeTime: 2200,  announcedOnConversion: 1, districtClass: 0, category: 2, needsFavour: 0 },
    /*  91 */ { name: "Импорт вин",          price: 600000,  income: 724000,  tier: 1, illegalKind: 1, maxHitPoints: 500,
                baseRisk: 400, upgradeTime: 4000,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /*  92 */ { name: "Закрытый клуб",       price: 600000,  income: 724000,  tier: 1, illegalKind: 2, maxHitPoints: 500,
                baseRisk: 400, upgradeTime: 4000,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /*  93 */ { name: "Рулетка",             price: 600000,  income: 724000,  tier: 1, illegalKind: 3, maxHitPoints: 800,
                baseRisk: 400, upgradeTime: 4000,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /*  94 */ { name: "Покер-клуб",          price: 600000,  income: 496000,  tier: 1, illegalKind: 3, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 3000,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /*  95 */ { name: "Ночной клуб",         price: 650000,  income: 781000,  tier: 1, illegalKind: 2, maxHitPoints: 500,
                baseRisk: 400, upgradeTime: 4333,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /*  96 */ { name: "Шпионаж",             price: 650000,  income: 781000,  tier: 1, illegalKind: 4, maxHitPoints: 800,
                baseRisk: 400, upgradeTime: 4333,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /*  97 */ { name: "Элитный салун",       price: 650000,  income: 534000,  tier: 1, illegalKind: 1, maxHitPoints: 500,
                baseRisk: 200, upgradeTime: 3250,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /*  98 */ { name: "Ночной клуб",         price: 650000,  income: 534000,  tier: 1, illegalKind: 2, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 3250,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /*  99 */ { name: "Возврат долгов",      price: 650000,  income: 781000,  tier: 2, illegalKind: 4, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 3250,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 100 */ { name: "Возврат долгов",      price: 650000,  income: 534000,  tier: 1, illegalKind: 4, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 3250,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 101 */ { name: "Винная лавка",        price: 700000,  income: 838000,  tier: 2, illegalKind: 1, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 3500,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 102 */ { name: "Бар-салун",           price: 700000,  income: 572000,  tier: 1, illegalKind: 1, maxHitPoints: 500,
                baseRisk: 200, upgradeTime: 3500,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 103 */ { name: "Стриптиз-клуб",       price: 700000,  income: 838000,  tier: 2, illegalKind: 2, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 3500,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 104 */ { name: "Казино",              price: 750000,  income: 895000,  tier: 1, illegalKind: 3, maxHitPoints: 500,
                baseRisk: 400, upgradeTime: 5000,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 105 */ { name: "Шантаж",              price: 750000,  income: 895000,  tier: 1, illegalKind: 4, maxHitPoints: 800,
                baseRisk: 400, upgradeTime: 5000,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 106 */ { name: "Эскорт-услуги",       price: 750000,  income: 610000,  tier: 1, illegalKind: 2, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 3750,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 107 */ { name: "Возврат долгов",      price: 750000,  income: 895000,  tier: 2, illegalKind: 4, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 3750,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 108 */ { name: "Винный завод",        price: 800000,  income: 1408000, tier: 2, illegalKind: 1, maxHitPoints: 800,
                baseRisk: 400, upgradeTime: 5333,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 109 */ { name: "Разливочная",         price: 800000,  income: 952000,  tier: 1, illegalKind: 1, maxHitPoints: 500,
                baseRisk: 400, upgradeTime: 5333,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 110 */ { name: "Игорный зал",         price: 800000,  income: 952000,  tier: 2, illegalKind: 3, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 4000,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 111 */ { name: "Шпионаж",             price: 800000,  income: 952000,  tier: 2, illegalKind: 4, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 4000,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 112 */ { name: "Центр киллеров",      price: 800000,  income: 648000,  tier: 1, illegalKind: 4, maxHitPoints: 500,
                baseRisk: 200, upgradeTime: 4000,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 113 */ { name: "Подделка денег",      price: 850000,  income: 1009000, tier: 1, illegalKind: 4, maxHitPoints: 800,
                baseRisk: 400, upgradeTime: 5666,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 114 */ { name: "Ночной клуб",         price: 850000,  income: 1009000, tier: 2, illegalKind: 2, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 4250,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 115 */ { name: "Тотализатор",         price: 900000,  income: 1066000, tier: 1, illegalKind: 3, maxHitPoints: 800,
                baseRisk: 400, upgradeTime: 6000,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 116 */ { name: "Разливочная",         price: 900000,  income: 1066000, tier: 2, illegalKind: 1, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 4500,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 117 */ { name: "Ночной клуб",         price: 900000,  income: 1408000, tier: 3, illegalKind: 2, maxHitPoints: 1500,
                baseRisk: 200, upgradeTime: 4500,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 118 */ { name: "Букмекерская",        price: 900000,  income: 1066000, tier: 2, illegalKind: 3, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 4500,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 119 */ { name: "Стриптиз-клуб",       price: 950000,  income: 1665000, tier: 2, illegalKind: 2, maxHitPoints: 800,
                baseRisk: 400, upgradeTime: 6333,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 120 */ { name: "Ночной клуб",         price: 950000,  income: 1123000, tier: 2, illegalKind: 2, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 4750,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 121 */ { name: "Шантаж",              price: 950000,  income: 1123000, tier: 2, illegalKind: 4, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 4750,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 122 */ { name: "Импорт вин",          price: 1000000, income: 1751000, tier: 2, illegalKind: 1, maxHitPoints: 800,
                baseRisk: 400, upgradeTime: 6666,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 123 */ { name: "Импорт вин",          price: 1000000, income: 1180000, tier: 1, illegalKind: 1, maxHitPoints: 500,
                baseRisk: 400, upgradeTime: 6666,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 124 */ { name: "Тотализатор",         price: 1000000, income: 1751000, tier: 2, illegalKind: 3, maxHitPoints: 800,
                baseRisk: 400, upgradeTime: 6666,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 125 */ { name: "Воровская база",      price: 1000000, income: 1751000, tier: 2, illegalKind: 4, maxHitPoints: 800,
                baseRisk: 400, upgradeTime: 6666,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 126 */ { name: "Элитный бар",         price: 1000000, income: 1180000, tier: 2, illegalKind: 1, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 5000,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 127 */ { name: "VIP-салон",           price: 1000000, income: 1180000, tier: 2, illegalKind: 2, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 5000,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 128 */ { name: "Покер-клуб",          price: 1000000, income: 1180000, tier: 2, illegalKind: 3, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 5000,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 129 */ { name: "Стриптиз-клуб",       price: 1100000, income: 1922000, tier: 2, illegalKind: 2, maxHitPoints: 800,
                baseRisk: 400, upgradeTime: 7333,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 130 */ { name: "Эскорт-услуги",       price: 1100000, income: 1922000, tier: 2, illegalKind: 2, maxHitPoints: 800,
                baseRisk: 400, upgradeTime: 7333,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 131 */ { name: "Стриптиз-клуб",       price: 1100000, income: 1713000, tier: 3, illegalKind: 2, maxHitPoints: 1500,
                baseRisk: 200, upgradeTime: 5500,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 132 */ { name: "Подделка денег",      price: 1100000, income: 1713000, tier: 3, illegalKind: 4, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 5500,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 133 */ { name: "Подделка виз",        price: 1100000, income: 1294000, tier: 2, illegalKind: 4, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 5500,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 134 */ { name: "Закрытый клуб",       price: 1200000, income: 2777000, tier: 3, illegalKind: 2, maxHitPoints: 1500,
                baseRisk: 400, upgradeTime: 8000,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 135 */ { name: "Тотализатор",         price: 1200000, income: 2093000, tier: 2, illegalKind: 3, maxHitPoints: 800,
                baseRisk: 400, upgradeTime: 8000,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 136 */ { name: "Винная лавка",        price: 1200000, income: 1865000, tier: 3, illegalKind: 1, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 6000,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 137 */ { name: "Винная лавка",        price: 1250000, income: 2178000, tier: 2, illegalKind: 1, maxHitPoints: 800,
                baseRisk: 400, upgradeTime: 8333,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 138 */ { name: "Подделка денег",      price: 1250000, income: 2178000, tier: 2, illegalKind: 4, maxHitPoints: 800,
                baseRisk: 400, upgradeTime: 8333,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 139 */ { name: "Спорт-бар",           price: 1250000, income: 1465000, tier: 2, illegalKind: 3, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 6250,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 140 */ { name: "Закрытый клуб",       price: 1300000, income: 2264000, tier: 2, illegalKind: 2, maxHitPoints: 800,
                baseRisk: 400, upgradeTime: 8666,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 141 */ { name: "Стриптиз-клуб",       price: 1300000, income: 2017000, tier: 3, illegalKind: 2, maxHitPoints: 1500,
                baseRisk: 200, upgradeTime: 6500,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 142 */ { name: "Сокрытие улик",       price: 1300000, income: 2017000, tier: 3, illegalKind: 4, maxHitPoints: 500,
                baseRisk: 200, upgradeTime: 6500,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 143 */ { name: "База киллеров",       price: 1400000, income: 2435000, tier: 2, illegalKind: 4, maxHitPoints: 800,
                baseRisk: 400, upgradeTime: 9333,  announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 144 */ { name: "База киллеров",       price: 1400000, income: 1637000, tier: 2, illegalKind: 4, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 7000,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 145 */ { name: "Шантаж",              price: 1500000, income: 3462000, tier: 3, illegalKind: 4, maxHitPoints: 800,
                baseRisk: 400, upgradeTime: 10000, announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 146 */ { name: "Покер-клуб",          price: 1500000, income: 2321000, tier: 3, illegalKind: 3, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 7500,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 147 */ { name: "База киллеров",       price: 1650000, income: 2549000, tier: 3, illegalKind: 4, maxHitPoints: 800,
                baseRisk: 200, upgradeTime: 8250,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 148 */ { name: "Подделка денег",      price: 1750000, income: 4032000, tier: 3, illegalKind: 4, maxHitPoints: 800,
                baseRisk: 400, upgradeTime: 11666, announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 149 */ { name: "Пивной завод",        price: 1750000, income: 2701000, tier: 3, illegalKind: 1, maxHitPoints: 1500,
                baseRisk: 200, upgradeTime: 8750,  announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 150 */ { name: "Букмекер",            price: 1850000, income: 3205000, tier: 2, illegalKind: 3, maxHitPoints: 800,
                baseRisk: 400, upgradeTime: 12333, announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 151 */ { name: "Ночной клуб",         price: 2000000, income: 4603000, tier: 3, illegalKind: 2, maxHitPoints: 1500,
                baseRisk: 400, upgradeTime: 13333, announcedOnConversion: 2, districtClass: 2, category: 2, needsFavour: 1 },
    /* 152 */ { name: "Петушиные бои",       price: 2000000, income: 4603000, tier: 3, illegalKind: 3, maxHitPoints: 1500,
                baseRisk: 400, upgradeTime: 13333, announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 153 */ { name: "Тотализатор",         price: 2000000, income: 3082000, tier: 3, illegalKind: 3, maxHitPoints: 1500,
                baseRisk: 200, upgradeTime: 10000, announcedOnConversion: 1, districtClass: 1, category: 2, needsFavour: 0 },
    /* 154 */ { name: "База киллеров",       price: 2300000, income: 5287000, tier: 3, illegalKind: 4, maxHitPoints: 800,
                baseRisk: 400, upgradeTime: 15333, announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 155 */ { name: "Казино",              price: 2500000, income: 5743000, tier: 3, illegalKind: 3, maxHitPoints: 1500,
                baseRisk: 400, upgradeTime: 16666, announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 0 },
    /* 156 */ { name: "Винный завод",        price: 3000000, income: 6884000, tier: 3, illegalKind: 1, maxHitPoints: 1500,
                baseRisk: 400, upgradeTime: 20000, announcedOnConversion: 2, districtClass: 2, category: 2, needsFavour: 1 },
    /* 157 */ { name: "VIP-клуб",            price: 3000000, income: 3462000, tier: 4, illegalKind: 2, maxHitPoints: 1500,
                baseRisk: 400, upgradeTime: 20000, announcedOnConversion: 2, districtClass: 2, category: 2, needsFavour: 1 },
    /* 158 */ { name: "VIP-казино",          price: 3500000, income: 8025000, tier: 3, illegalKind: 3, maxHitPoints: 1500,
                baseRisk: 400, upgradeTime: 23333, announcedOnConversion: 2, districtClass: 2, category: 2, needsFavour: 1 },
    /* 159 */ { name: "Пивной завод",        price: 5000000, income: 5743000, tier: 4, illegalKind: 1, maxHitPoints: 1500,
                baseRisk: 400, upgradeTime: 33333, announcedOnConversion: 2, districtClass: 2, category: 2, needsFavour: 1 },
    /* 160 */ { name: "Объект Х",            price: 7500000, income: 8595000, tier: 4, illegalKind: 4, maxHitPoints: 800,
                baseRisk: 400, upgradeTime: 50000, announcedOnConversion: 1, districtClass: 2, category: 2, needsFavour: 1 },
];

/** Number of business types: the length of BUSINESS_TYPES (161, the original's constant 0xa1). */
export const BUSINESS_TYPE_COUNT = BUSINESS_TYPES.length;

// Number of city block types (word at 0x47ca90).
export const BLOCK_TYPE_COUNT = 38;

// City block types 0..37 (table at 0x47c830, 0x10 bytes per type).
export interface BlockType {
    /** Width in cells. */
    width: number;
    /** Height in cells. */
    height: number;
    /** First sprite index. */
    spriteBase: number;
    /** District class. */
    districtClass: number;
    /**
     * The character grid (rows[y][x]): R/S road, F empty lot, B/C business (or residential), M/H business, P police
     * station, D residential, G/I special empty lots.
     */
    rows: string[];
}
export const BLOCK_TYPES: BlockType[] = [
    // 0
    { width: 12, height: 12, spriteBase: 74, districtClass: 1, rows: [
        "RRRRRRRRRRRR", "RSSSSSSSSSSR", "RSGGGGGGGCSR", "RSGGGGGGGCSR", "RSGGGGGGGCSR", "RSGGGGGGGGSR",
        "RSGGGGGGGBSR", "RSGGGGGGGGSR", "RSGGGGGGGGSR", "RSPGGGGGGMSR", "RSSSSSSSSSSR", "RRRRRRRRRRRR",
    ] },
    // 1
    { width: 12, height: 12, spriteBase: 218, districtClass: 1, rows: [
        "RRRRRRRRRRRR", "RSSSSSSSSSSR", "RSFFFFSFFFSR", "RSFFFFSFFFSR", "RSFFSSSSFBSR", "RSFFSFFSSSSR",
        "RSSSSFFSFFSR", "RSFFSSSSFFSR", "RSFFFSFFFFSR", "RSFFBSFFFBSR", "RSSSSSSSSSSR", "RRRRRRRRRRRR",
    ] },
    // 2
    { width: 12, height: 12, spriteBase: 362, districtClass: 1, rows: [
        "RRRRRRRRRRRR", "RSSSSSSSSSSR", "RSGGGGGGGGSR", "RSGGGGGGGGSR", "RSGGGGGGGPSR", "RSGGGGGGGGSR",
        "RSGGGGGGGBSR", "RSGGGGGGGGSR", "RSGGGGGGGGSR", "RSCCCGGGGMSR", "RSSSSSSSSSSR", "RRRRRRRRRRRR",
    ] },
    // 3
    { width: 12, height: 12, spriteBase: 506, districtClass: 2, rows: [
        "RRRRRRRRRRRR", "RSSSSSSSSSSR", "RSGGGGGGGGSR", "RSGGGGGGGGSR", "RSGGGGGGGGSR", "RSGGGGGGGGSR",
        "RSGGGGGGGGSR", "RSGGGGGGGGSR", "RSGGGGGGGGSR", "RSCCCCGGGGSR", "RSSSSSSSSSSR", "RRRRRRRRRRRR",
    ] },
    // 4
    { width: 12, height: 12, spriteBase: 650, districtClass: 1, rows: [
        "RRRRRRRRRRRR", "RSSSSSSSSSSR", "RSFFFFSFFFSR", "RSFSSSSFFFSR", "RSSSSSSFFFSR", "RSFSSSSFFFSR",
        "RSFFFSSFFFSR", "RSFFFSSFFFSR", "RSFFFSSFFFSR", "RSFFFSFFFBSR", "RSSSSSSSSSSR", "RRRRRRRRRRRR",
    ] },
    // 5
    { width: 12, height: 12, spriteBase: 794, districtClass: 2, rows: [
        "RRRRRRRRRRRR", "RSSSSSSSSRRR", "RSGGGGGGSRRR", "RSGGGGGGSRRR", "RSGGGGGPSRRR", "RSGGGGGGSSSR",
        "RSGGGGGGGGSR", "RSGGGGGGGGSR", "RSGGGGGGGGSR", "RSCCCCGGGHSR", "RSSSSSSSSSSR", "RRRRRRRRRRRR",
    ] },
    // 6
    { width: 12, height: 12, spriteBase: 938, districtClass: 2, rows: [
        "RRRRRRRRRRRR", "RRRSSSSSSSSR", "RRRSGGGGGGSR", "RRRSGGGGGGSR", "RRRSGGGGGGSR", "RSSSGGGGGGSR",
        "RSGGGGGGGGSR", "RSGGGGGGGGSR", "RSGGGGGGGGSR", "RSCCGGGGGGSR", "RSSSSSSSSSSR", "RRRRRRRRRRRR",
    ] },
    // 7
    { width: 12, height: 12, spriteBase: 1082, districtClass: 2, rows: [
        "RRRRRRRRRRRR", "RSSSSSSSSSSR", "RSGGGGGGGGSR", "RSGGGGGGGBSR", "RSGGGGGGGGSR", "RSGGGGGGGGSR",
        "RSGGGGGGSSSR", "RSGGGGGGSRRR", "RSGGGGGGSRRR", "RSCCGGGGSRRR", "RSSSSSSSSRRR", "RRRRRRRRRRRR",
    ] },
    // 8
    { width: 12, height: 12, spriteBase: 1226, districtClass: 2, rows: [
        "RRRRRRRRRRRR", "RSSSSSSSSSSR", "RSGGGGGGGCSR", "RSGGGGGGGCSR", "RSGGGGGGGCSR", "RSGGGGGGGCSR",
        "RSSSGGGGGGSR", "RRRSGGGGGGSR", "RRRSGGGGGGSR", "RRRSGCGGGHSR", "RRRSSSSSSSSR", "RRRRRRRRRRRR",
    ] },
    // 9
    { width: 12, height: 12, spriteBase: 1370, districtClass: 1, rows: [
        "RFFFFFFFFFFR", "RFFFFFFFFFFR", "RFFFFFFFFFFR", "RFFFFFFFFFFR", "RFFFFFFFFFFR", "RFFFFFFFFFFR",
        "RFFFFFFFFFFR", "RFFFFFFFFFFR", "RFFFFFFFFFFR", "RFFFFFFFFFFR", "RFFFFFFFFFFR", "RFFFFFFFFFFR",
    ] },
    // 10
    { width: 12, height: 12, spriteBase: 1514, districtClass: 1, rows: [
        "RFFFFFFFFFFR", "RFFFFFFFFFFR", "RFFFFFFFFFFR", "RFFFFFFFFFFR", "RFFFFFFFFFFR", "RFFFFFFFFFFR",
        "RFFFFFFFFFFR", "RFFFFFFFFFFR", "RFFFFFFFFFFR", "RFFFFFFFFFFR", "RRRRRRRRRRRR", "RRRRRRRRRRRR",
    ] },
    // 11
    { width: 12, height: 12, spriteBase: 1658, districtClass: 1, rows: [
        "RRRRRRRRRRRR", "RRRRRRRRRRRR", "RFFFFFFFFFFR", "RFFFFFFFFFFR", "RFFFFFFFFFFR", "RFFFFFFFFFFR",
        "RFFFFFFFFFFR", "RFFFFFFFFFFR", "RFFFFFFFFFFR", "RFFFFFFFFFFR", "RFFFFFFFFFFR", "RFFFFFFFFFFR",
    ] },
    // 12
    { width: 12, height: 8, spriteBase: 1810, districtClass: 0, rows: [
        "RRRRRRRRRRRR", "RSSSSSSSSSSR", "RSDDDDDDDDSR", "RSDFFFFFFDSR", "RSDFFFFFFDSR", "RSDDDBDDBDSR",
        "RSSSSSSSSSSR", "RRRRRRRRRRRR",
    ] },
    // 13
    { width: 12, height: 8, spriteBase: 1906, districtClass: 0, rows: [
        "RRRRRRRRRRRR", "RSSSSSSSSSSR", "RSDDDDDDDDSR", "RSDFFFFFFDSR", "RSDFFFFFFDSR", "RSDDDBDDBDSR",
        "RSSSSSSSSSSR", "RRRRRRRRRRRR",
    ] },
    // 14
    { width: 8, height: 12, spriteBase: 2002, districtClass: 0, rows: [
        "RRRRRRRR", "RSSSSSSR", "RSDDDDSR", "RSDFFDSR", "RSDFFDSR", "RSDFFBSR",
        "RSDFFDSR", "RSDFFDSR", "RSDFFBSR", "RSDDDDSR", "RSSSSSSR", "RRRRRRRR",
    ] },
    // 15
    { width: 8, height: 12, spriteBase: 2098, districtClass: 0, rows: [
        "RRRRRRRR", "RSSSSSSR", "RSDDDDSR", "RSDFFDSR", "RSDFFDSR", "RSDFFDSR",
        "RSDFFDSR", "RSDFFBSR", "RSDFFDSR", "RSDBDDSR", "RSSSSSSR", "RRRRRRRR",
    ] },
    // 16
    { width: 12, height: 12, spriteBase: 2194, districtClass: 1, rows: [
        "RRRRRRRRRRRR", "RSSSSSSSSSSR", "RSFFFFFFFFSR", "RSFFFFFFFFSR", "RSFFFFFFFFSR", "RSFFFFFFFFSR",
        "RSFFFFFFFFSR", "RSFFFFFFFFSR", "RSFFFFFFFFSR", "RSFFFFFFFFSR", "RSSSSSSSSSSR", "RRRRRRRRRRRR",
    ] },
    // 17
    { width: 12, height: 12, spriteBase: 2338, districtClass: 1, rows: [
        "RRRRRRRRRRRR", "RSSSSSSSSSSR", "RSFFFFSFFFSR", "RSFFFFSFFFSR", "RSFFSSSSFBSR", "RSFFSFFSSSSR",
        "RSSSSFFSFFSR", "RSFFSSSSFFSR", "RSFFFSFFFFSR", "RSFFBSFFFBSR", "RSSSSSSSSSSR", "RRRRRRRRRRRR",
    ] },
    // 18
    { width: 4, height: 4, spriteBase: 3107, districtClass: 0, rows: [
        "GGGR", "FFFR", "FFBR", "RRRR",
    ] },
    // 19
    { width: 4, height: 4, spriteBase: 3123, districtClass: 0, rows: [
        "GFFR", "GFBR", "GFFR", "RRRR",
    ] },
    // 20
    { width: 8, height: 8, spriteBase: 3139, districtClass: 1, rows: [
        "FFFIRGGR", "FFFIRFFR", "FFCIRFBR", "FFFFRFFR", "RRRRRRRR", "FFRGFFFR",
        "FBRGFFBR", "RRRRRRRR",
    ] },
    // 21
    { width: 8, height: 8, spriteBase: 3203, districtClass: 1, rows: [
        "FFRGGFFR", "FBRGGFBR", "RRRRRRRR", "GGRFFFFR", "GGRFFFFR", "FFRFFCFR",
        "FBRIIIFR", "RRRRRRRR",
    ] },
    // 22
    { width: 8, height: 8, spriteBase: 3267, districtClass: 1, rows: [
        "FFRFFFIR", "FBRFFFIR", "FFRFFCIR", "RRRFFFFR", "GGRRRRRR", "FFRGFFFR",
        "FBRGFFBR", "RRRRRRRR",
    ] },
    // 23
    { width: 8, height: 8, spriteBase: 3331, districtClass: 1, rows: [
        "FFRGGFFR", "FBRGGFBR", "RRRRRRRR", "FFFIRGGR", "FFFIRGGR", "FFCIRFFR",
        "FFFFRFBR", "RRRRRRRR",
    ] },
    // 24
    { width: 5, height: 5, spriteBase: 2809, districtClass: 1, rows: [
        "FFFIR", "FFFIR", "FFCIR", "FFFFR", "RRRRR",
    ] },
    // 25
    { width: 5, height: 5, spriteBase: 2834, districtClass: 1, rows: [
        "FFFIR", "FFFIR", "FFCIR", "FFFFR", "RRRRR",
    ] },
    // 26
    { width: 3, height: 4, spriteBase: 2859, districtClass: 1, rows: [
        "FFR", "FBR", "FFR", "RRR",
    ] },
    // 27
    { width: 3, height: 3, spriteBase: 2871, districtClass: 0, rows: [
        "FFR", "FBR", "RRR",
    ] },
    // 28
    { width: 3, height: 3, spriteBase: 2880, districtClass: 0, rows: [
        "FFR", "FBR", "RRR",
    ] },
    // 29
    { width: 4, height: 3, spriteBase: 2889, districtClass: 1, rows: [
        "FFFR", "FFBR", "RRRR",
    ] },
    // 30
    { width: 3, height: 3, spriteBase: 2901, districtClass: 0, rows: [
        "FFR", "FBR", "RRR",
    ] },
    // 31
    { width: 4, height: 3, spriteBase: 2910, districtClass: 1, rows: [
        "FFFR", "FFBR", "RRRR",
    ] },
    // 32
    { width: 5, height: 5, spriteBase: 2922, districtClass: 1, rows: [
        "FFFFR", "FFFFR", "FFCFR", "IIIFR", "RRRRR",
    ] },
    // 33
    { width: 12, height: 12, spriteBase: 2947, districtClass: 1, rows: [
        "RRRRRRRRRRRR", "RSSSSSSSSSSR", "RSFFFFFFFFSR", "RSFGFFDDDFSR", "RSFFFFDDDMSR", "RSFGFFFFFFSR",
        "RSFFFFFFFFSR", "RSFGFFFFFFSR", "RSFFFFFFFFSR", "RSFFFFFFFFSR", "RSSSSSSSSSSR", "RRRRRRRRRRRR",
    ] },
    // 34
    { width: 1, height: 1, spriteBase: 74, districtClass: 1, rows: [
        "R",
    ] },
    // 35
    { width: 4, height: 4, spriteBase: 3411, districtClass: 0, rows: [
        "GGGR", "GGGR", "GGGR", "RRRR",
    ] },
    // 36
    { width: 4, height: 4, spriteBase: 3429, districtClass: 0, rows: [
        "GGGG", "GGGG", "GGGG", "RRRR",
    ] },
    // 37
    { width: 4, height: 4, spriteBase: 3445, districtClass: 0, rows: [
        "GGGR", "GGGR", "GGGR", "GGGR",
    ] },
];

// The map object tag strings "BUIL", "ROAD" and "FRPL" (char* at 0x475764, 0x488990, 0x476ae0).
export const MAP_OBJECT_TAG_BUILDING = "BUIL";
export const MAP_OBJECT_TAG_ROAD = "ROAD";
export const MAP_OBJECT_TAG_FREE_LOT = "FRPL";

// Bribe money per favour point, per BRIBE_BODY (table at 0x488254).
export const FAVOUR_POINT_PRICE: number[] = [1, 5000, 5000, 5000, 5000];

// Favour actions 0..0x35 (table at 0x488268, 0xc bytes per entry), indexed by FAVOUR.
export interface FavourAction {
    /** The bribed body (BRIBE_BODY.ARMY .. POLICE). */
    body: number;
    /** The minimum bribe total for that body. */
    minTotal: number;
    /** The favour points the action costs. */
    points: number;
}
export const FAVOUR_ACTIONS: FavourAction[] = [
    { body: 1, minTotal: 10000,   points: 1 },      // 0x0 RECRUIT_PISTOL_MAN
    { body: 1, minTotal: 70000,   points: 6 },      // 0x1 RECRUIT_SNIPER
    { body: 1, minTotal: 200000,  points: 20 },     // 0x2 RECRUIT_SHOTGUN_MAN
    { body: 1, minTotal: 500000,  points: 30 },     // 0x3 RECRUIT_HITMAN
    { body: 1, minTotal: 1100000, points: 30 },     // 0x4 RECRUIT_TERRORIST
    { body: 1, minTotal: 2000000, points: 40 },     // 0x5 RECRUIT_CADILLAC
    { body: 1, minTotal: 4000000, points: 40 },     // 0x6 RECRUIT_THOMPSON_MAN
    { body: 2, minTotal: 300000,  points: 0 },      // 0x7 REVEAL_BUSINESS
    { body: 2, minTotal: 70000,   points: 0 },      // 0x8 REPORT_FUNDS
    { body: 2, minTotal: 100000,  points: 0 },      // 0x9 REPORT_INCOME
    { body: 2, minTotal: 200000,  points: 0 },      // 0xa REPORT_GANG_SIZE
    { body: 2, minTotal: 10000,   points: 0 },      // 0xb REPORT_MARKET_SHARE
    { body: 2, minTotal: 400000,  points: 0 },      // 0xc (no effect)
    { body: 2, minTotal: 500000,  points: 0 },      // 0xd REVEAL_GANGSTER
    { body: 2, minTotal: 500000,  points: 100 },    // 0xe FBI_SNITCH
    { body: 2, minTotal: 1000000, points: 0 },      // 0xf REVEAL_HQ
    { body: 2, minTotal: 1100000, points: 20 },     // 0x10 (no effect)
    { body: 2, minTotal: 2000000, points: 100 },    // 0x11 FBI_TALK_TO_BOSS
    { body: 2, minTotal: 1500000, points: 100 },    // 0x12 DISGUISE
    { body: 3, minTotal: 10000,   points: 1 },      // 0x13 RECRUIT_THIEF
    { body: 3, minTotal: 140000,  points: 36 },     // 0x14 DEMOLISH_SLUM_TIER0
    { body: 3, minTotal: 300000,  points: 60 },     // 0x15 BROWNOUT_HALF_WEEK
    { body: 3, minTotal: 500000,  points: 20 },     // 0x16 INVESTIGATION
    { body: 3, minTotal: 700000,  points: 20 },     // 0x17 BRIBING_INVESTIGATION
    { body: 3, minTotal: 1000000, points: 60 },     // 0x18 DEMOLISH_SLUM_TIER1
    { body: 3, minTotal: 1100000, points: 60 },     // 0x19 BROWNOUT_ONE_WEEK
    { body: 3, minTotal: 1500000, points: 60 },     // 0x1a EVIL_RUMOUR
    { body: 3, minTotal: 2000000, points: 200 },    // 0x1b LEGALIZE_LEVEL1
    { body: 3, minTotal: 2500000, points: 60 },     // 0x1c BROWNOUT_TWO_WEEKS
    { body: 3, minTotal: 3000000, points: 80 },     // 0x1d DEMOLISH_SLUM_TIER2
    { body: 3, minTotal: 4500000, points: 400 },    // 0x1e LEGALIZE_LEVEL2
    { body: 3, minTotal: 5000000, points: 100 },    // 0x1f PERMIT_CENTER_TIER2
    { body: 3, minTotal: 5000000, points: 1000 },   // 0x20 SNITCH_RUMOUR
    { body: 3, minTotal: 6000000, points: 600 },    // 0x21 LEGALIZE_LEVEL3
    { body: 3, minTotal: 8000000, points: 1600 },   // 0x22 ANNOUNCE_DEATH
    { body: 4, minTotal: 10000,   points: 1 },      // 0x23 PERMIT_SLUM_TIER1
    { body: 4, minTotal: 10000,   points: 1 },      // 0x24 ARREST_RELEASE_LOW
    { body: 4, minTotal: 70000,   points: 6 },      // 0x25 PERMIT_MIDDLE_TIER0
    { body: 4, minTotal: 70000,   points: 18 },     // 0x26 RAID_SLUM_TIER0
    { body: 4, minTotal: 75000,   points: 1 },      // 0x27 ARREST_RELEASE_MID
    { body: 4, minTotal: 200000,  points: 20 },     // 0x28 PERMIT_SLUM_TIER2
    { body: 4, minTotal: 200000,  points: 1 },      // 0x29 ARREST_RELEASE_HIGH
    { body: 4, minTotal: 500000,  points: 30 },     // 0x2a PERMIT_MIDDLE_TIER1
    { body: 4, minTotal: 500000,  points: 30 },     // 0x2b RAID_SLUM_TIER1
    { body: 4, minTotal: 500000,  points: 30 },     // 0x2c ARREST_LOW
    { body: 4, minTotal: 500000,  points: 100 },    // 0x2d (no effect)
    { body: 4, minTotal: 1100000, points: 30 },     // 0x2e PERMIT_CENTER_TIER0
    { body: 4, minTotal: 1100000, points: 40 },     // 0x2f RAID_SLUM_TIER2
    { body: 4, minTotal: 2000000, points: 40 },     // 0x30 PERMIT_MIDDLE_TIER2
    { body: 4, minTotal: 2000000, points: 40 },     // 0x31 ARREST_MID
    { body: 4, minTotal: 3000000, points: 100 },    // 0x32 RAID_MIDDLE_TIER0
    { body: 4, minTotal: 4000000, points: 100 },    // 0x33 PERMIT_CENTER_TIER1
    { body: 4, minTotal: 4000000, points: 60 },     // 0x34 ARREST_HIGH
    { body: 4, minTotal: 5000000, points: 160 },    // 0x35 RAID_MIDDLE_TIER1
];

// Piecewise-linear curve of {int32 key, float32 value} points: police relief from the police bribe total (table at
// 0x48817c; the last key is INT32_MAX). Its only reader in the original, sub_430fc6, is never called; only
// src/dev/cheat.ts reads it.
export interface CurvePoint {
    key: number;
    value: number;
}
export const POLICE_RELIEF_CURVE: CurvePoint[] = [
    { key: 0, value: 0 },
    { key: 1000000, value: -10 },
    { key: 6500000, value: -20 },
    { key: 19500000, value: -30 },
    { key: 2147483647, value: -30 },
];

// The episode file names "episode\ep1.epi" .. "episode\ep25.epi" (char* table at 0x48d1f4).
export const EPISODE_FILE_NAMES: string[] = [
    "episode\\ep1.epi", "episode\\ep2.epi", "episode\\ep3.epi", "episode\\ep4.epi", "episode\\ep5.epi",
    "episode\\ep6.epi", "episode\\ep7.epi", "episode\\ep8.epi", "episode\\ep9.epi", "episode\\ep10.epi",
    "episode\\ep11.epi", "episode\\ep12.epi", "episode\\ep13.epi", "episode\\ep14.epi", "episode\\ep15.epi",
    "episode\\ep16.epi", "episode\\ep17.epi", "episode\\ep18.epi", "episode\\ep19.epi", "episode\\ep20.epi",
    "episode\\ep21.epi", "episode\\ep22.epi", "episode\\ep23.epi", "episode\\ep24.epi", "episode\\ep25.epi",
];
