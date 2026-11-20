// String table groups: the first argument of CStringTable.getString(group, index).

/**
 * Groups of the string table (GAME_TEXT), passed as getString's first argument.
 *
 * Source of truth: GAME_TEXT (gameText.ts), 37 groups. The original keeps one group per source file, so most groups
 * hold the texts of one class; a group is named after that class, or after its content when it has no single reader.
 * "No reader" means no getString call in the port reads the group. Individual messages stay numbers: write
 * getString(TEXT_GROUP.X, 3) with the English text in a trailing comment where it helps. Where the English text takes
 * its arguments in another order than the Russian text the game shows (and the call passes), quote the Russian text,
 * with an English gloss.
 */
export const TEXT_GROUP = {
    /** Lobby ticker lines ("Welcome to Byte Enchanters gamers heaven!"): CTickerTextList. */
    TICKER: 0x00,
    /** Tutorial lesson briefings: title, story and goal of each lesson. No reader. */
    LESSONS: 0x01,
    /** "Error": CLobbyPlayer. */
    LOBBY_PLAYER: 0x02,
    /** Credits role titles ("Music", "Voices", ...): CCreditsScreen. */
    CREDITS: 0x03,
    /** "This version is expired!", "This is a beta version!". No reader. */
    VERSION_NOTICE: 0x04,
    /**
     * Game screen HUD: unit names (1..11, 0x57), illegal kind names (18..23), info panel lines, attack and extort
     * hints, bribe summaries, message prompts, exit dialog: CGameScreen.
     */
    GAME_SCREEN: 0x05,
    /** "Message:": CGameEndScreen. */
    GAME_END: 0x06,
    /** Button labels "OK", "OK", "Cancel": CInfoWindow. */
    INFO_WINDOW: 0x07,
    /** Join game dialogs (kicked, game full, connection errors): CJoinGameScreen. */
    JOIN_GAME: 0x08,
    /** Application status and error messages (network, licence, startup, command line): CApp and winmain. */
    APP: 0x09,
    /** Licence purchase notice: CLicenceScreen. */
    LICENCE: 0x0a,
    /** "Welcome to Legal Crime!": CDatagram. */
    DATAGRAM: 0x0b,
    /** New game screen texts and errors: CNewGameScreen. */
    NEW_GAME: 0x0c,
    /** "(locked)": CPreferencesScreen. */
    PREFERENCES: 0x0d,
    /** Skill levels ("Newbie", ...) and list server status lines: CStartNetScreen. */
    START_NET: 0x0e,
    /** "Unknown": CAppStats. */
    APP_STATS: 0x0f,
    /** Tutorial tips ("The first thing you must do is to generate sufficient income ..."). No reader. */
    TUTORIAL_TIPS: 0x10,
    /** HQ menu (favour actions, repair, training centre) and HQ and legalization news: CHotelHQ. */
    HQ: 0x11,
    /** "Road". No reader. */
    ROAD_NAME_ALT: 0x12,
    /** Game over, victory, welcome, quit and drop messages: CWorld. */
    WORLD: 0x13,
    /** Out of funds, interest, illegal kind names (3..8), FBI reports, recruit menu and rumours: CPlayer. */
    PLAYER: 0x14,
    /** "Building": CResidentialBuilding's type name. */
    RESIDENTIAL_NAME: 0x15,
    /** "Headquarters". No reader. */
    HQ_NAME: 0x16,
    /** "Road": CRoad's type name. */
    ROAD_NAME: 0x17,
    /** "%s is dead.". No reader. */
    UNIT_DEAD: 0x18,
    /**
     * Upgrade, give money and demo timeout messages: CUpgradeBusinessCommand, CGiveMoneyCommand, CDemoTimeoutCommand.
     */
    COMMANDS: 0x19,
    /** "Police": CPoliceStation's type name. */
    POLICE_NAME: 0x1a,
    /** "Road", "Road". No reader. */
    ROAD_NAME_PAIR: 0x1b,
    /** "Cops raid your business !", "Cops release the gangster.": CPoliceRaidCommand, CPoliceArrestCommand. */
    POLICE_COMMANDS: 0x1c,
    /** Unit command names ("Go To", "Attack", ...), salary, theft and collector messages: CCharacter, CStealCommand. */
    CHARACTER: 0x1d,
    /** Business menu (upgrades, repair, sell, raid, demolish, brownout) and business messages: CBusinessBuilding. */
    BUSINESS: 0x1e,
    /** "Your practise opponent is %s.". No reader. */
    PRACTISE_OPPONENT: 0x1f,
    /** "Cop": CCop's type name. */
    COP_NAME: 0x20,
    /** "Police Station". No reader. */
    POLICE_STATION_NAME: 0x21,
    /** "Cop": CPoliceCar's type name. */
    POLICE_CAR_NAME: 0x22,
    /** "Cadillac": CCadillac's type name. */
    CADILLAC_NAME: 0x23,
    /** "%s (%d, %d) Max %d gamers": CMapListEntry. */
    MAP_LIST_ENTRY: 0x24,
} as const;
