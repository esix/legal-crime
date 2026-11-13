// Game settings saved in the text file "Capone.config": player name, server addresses, location, volumes,
// network tuning values, current/highest episode and usage counters. Embedded in CApp.
// serverAddresses has 10 rows (char[0x50] each in the original).
// Original: size 0x424, no vtable.
// <imports>
import { encodeCp1251 } from "../runtime/cp1251.ts";
import { int16 } from "../runtime/mem.ts";
import { MAX_VOLUME_LEVEL } from "./application/sound.ts";
import { atol, cString, format, scanText } from "./crt.ts";
import { TextFile, writeTextFile } from "./gameFiles.ts";
// </imports>

// The settings file, in the game directory.
export const CONFIG_FILE_PATH = "Capone.config";

// The largest view inset (the map view border; the preferences slider shows MAX_VIEW_INSET - inset).
export const MAX_VIEW_INSET = 200;

/** Indices of commSettings, the network tuning values (getCommSetting). */
export const COMM_SETTING = {
    /** Resend timeout 0, in milliseconds. */
    RETRY0_MS: 0,
    /** Resend timeout 1, in milliseconds. */
    RETRY1_MS: 1,
    /** Resend timeout 2, in milliseconds. */
    RETRY2_MS: 2,
    /** Keep-alive interval, in milliseconds. */
    KEEPALIVE_MS: 3,
    /** Send window (packets in flight). */
    SEND_WINDOW: 4,
} as const;

// CAppConfig has no vtable; its member functions are methods of this class (create one with new CAppConfig()).
export class CAppConfig {
    playerName = "";                                      // +0x00 int8[20]
    gameType = 0;                                         // +0x14
    viewInset = 0;                                        // +0x18
    serverAddresses: string[] = new Array(10).fill("");   // +0x1c int8[10][80]
    serverAddressCount = 0;                               // +0x33c of serverAddresses, the discovery servers
    locationName = "";                                    // +0x340 int8[12]
    soundVolume = 0;                                      // +0x34c
    musicVolume = 0;                                      // +0x350
    commSettings = new Int32Array(5);                     // +0x354 int32[5], network tuning values
    localAddress = "";                                    // +0x368 int8[80]
    currentEpisode = 0;                                   // +0x3b8
    highestEpisode = 0;                                   // +0x3bc
    // Only ever "" (see CApp.shouldUseServerComm)
    hostAddress = "";                                     // +0x3c0 int8[80]
    serverPort = 0;                                       // +0x410 int16
    usageCounters = new Int16Array(4);                    // +0x412 int16[4]
    usageFlags = new Int16Array(4);                       // +0x41a int16[4]

    // Original: sub_405610 at 0x405610
    /** Constructor (CAppConfig): sets config defaults (name, server IPs, location, volumes, net params). */
    initAppConfig(): this {
        this.playerName = "Mobster";
        this.gameType = 1;
        this.viewInset = 0;
        this.serverAddressCount = 4;
        this.serverAddresses.fill("");
        this.serverAddresses[0] = "194.100.92.99";
        this.serverAddresses[1] = "207.226.185.80";
        this.serverAddresses[2] = "194.100.92.102";
        this.serverAddresses[3] = "208.194.67.16";
        this.locationName = "Earth";
        this.soundVolume = MAX_VOLUME_LEVEL;
        this.musicVolume = MAX_VOLUME_LEVEL;
        this.commSettings[COMM_SETTING.RETRY0_MS] = 99;
        this.commSettings[COMM_SETTING.RETRY1_MS] = 2000;
        this.commSettings[COMM_SETTING.RETRY2_MS] = 2000;
        this.commSettings[COMM_SETTING.KEEPALIVE_MS] = 1500;
        this.commSettings[COMM_SETTING.SEND_WINDOW] = 2;
        this.localAddress = "";
        this.currentEpisode = 0;
        this.highestEpisode = 0;
        this.hostAddress = "";
        this.serverPort = 0x31d9;
        // The original's loop steps a byte offset over usageFlags (+0x41a..+0x422) and clears the counter 8 bytes
        // before each flag.
        for (let i = 0; i < 4; i++) {
            this.usageCounters[i] = 0;
            this.usageFlags[i] = 0;
        }
        return this;
    }

    // Original: sub_405770 at 0x405770
    /**
     * Splits a line on spaces, copies the token after "LOCAL" to the local address; 1 if LOCAL was last.
     *
     * Tokens longer than 79 characters are split too. Only tokens longer than 4 characters count: the one after a
     * "LOCAL" token is copied to localAddress, and the result is 1 if the last of them was "LOCAL", else 0.
     */
    parseLocalAddressLine(line: string) {
        let sawLocal = 0;
        let pos = 0;
        while (pos < line.length) {
            while (line[pos] === " ") {
                pos++;
            }
            const start = pos;
            while (pos < line.length && line[pos] !== " " && pos - start < 79) {
                pos++;
            }
            const token = line.slice(start, pos);
            if (token.length > 4) {
                if (token === "LOCAL") {
                    sawLocal = 1;
                } else {
                    if (sawLocal !== 0) {
                        this.localAddress = token;
                    }
                    sawLocal = 0;
                }
            }
        }
        return sawLocal;
    }

    // Original: sub_405850 at 0x405850
    /**
     * Reads Capone.config line by line with clamping; rewrites it on a missing or truncated file.
     *
     * path is "Capone.config". Reads it line by line (lines of up to 254 characters; most values are taken without
     * the line's last character, the '\n') and clamps the values. Returns 1 (null/empty path), 0 (loaded), or
     * saveConfigFile's result.
     */
    loadConfigFile(path: string) {
        if (!path) {
            return 1;
        }
        const file = TextFile.open(path);
        if (!file) {
            return this.saveConfigFile(path);
        }
        const rewrite = () => {
            file.close();
            return this.saveConfigFile(path);
        };

        // ---- line 1: playerName ----
        let line = file.readLine(0xff);
        if (line === null) {
            return rewrite();
        }
        if (line.length > 1) {
            this.setPlayerName(line.slice(0, -1));
        }

        // ---- line 2: gameType (1..4) ----
        line = file.readLine(0xff);
        if (line === null) {
            return rewrite();
        }
        if (line.length > 1) {
            const value = atol(line.slice(0, -1));
            this.gameType = value < 1 ? 1 : value > 4 ? 4 : value;
        }

        // ---- line 3: viewInset (0..MAX_VIEW_INSET) ----
        line = file.readLine(0xff);
        if (line === null) {
            return rewrite();
        }
        if (line.length > 1) {
            const value = atol(line.slice(0, -1));
            this.viewInset = value < 0 ? 0 : value > MAX_VIEW_INSET ? MAX_VIEW_INSET : value;
        }

        // ---- line 4: address list (" LOCAL <addr>") ----
        line = file.readLine(0xff);
        if (line === null) {
            return rewrite();
        }
        if (line.length > 10 && this.parseLocalAddressLine(line.slice(0, -1)) !== 0) {
            return rewrite();
        }

        // ---- line 5: locationName (server name) ----
        line = file.readLine(0xff);
        if (line === null) {
            return rewrite();
        }
        if (line.length > 2) {
            this.setLocationName(line.slice(0, -1));
        }

        // ---- line 6: soundVolume (0..MAX_VOLUME_LEVEL) ----
        line = file.readLine(0xff);
        if (line === null) {
            return rewrite();
        }
        if (line.length > 1) {
            const value = atol(line.slice(0, -1));
            this.soundVolume = value < 0 ? 0 : value > MAX_VOLUME_LEVEL ? MAX_VOLUME_LEVEL : value;
        }

        // ---- line 7: musicVolume (0..MAX_VOLUME_LEVEL) ----
        line = file.readLine(0xff);
        if (line === null) {
            return rewrite();
        }
        if (line.length > 1) {
            const value = atol(line.slice(0, -1));
            this.musicVolume = value < 0 ? 0 : value > MAX_VOLUME_LEVEL ? MAX_VOLUME_LEVEL : value;
        }

        // ---- line 8: commSettings[0..4] ----
        line = file.readLine(0xff);
        if (line === null) {
            return rewrite();
        }
        this.applyCommSettingsLine(line);

        // ---- line 9: currentEpisode (0..20) ----
        line = file.readLine(0xff);
        if (line === null) {
            return rewrite();
        }
        if (line.length !== 0) {
            const value = atol(line);
            this.currentEpisode = value < 0 ? 0 : value >= 21 ? 20 : value;
        }

        // ---- line 10: usageCounters[0..3] ----
        line = file.readLine(0xff);
        if (line === null) {
            this.usageCounters[3] = 100;
            return rewrite();
        }
        this.applyUsageCountersLine(line);

        // ---- line 11: highestEpisode ----
        line = file.readLine(0xff);
        if (line === null) {
            return rewrite();
        }
        if (line.length !== 0) {
            const { count, values } = scanText(line.slice(0, -1), "%d");
            this.highestEpisode = count === 1 ? values[0] : 0;
        }
        file.close();
        return 0;
    }

    /**
     * Applies line 8 of the config file: the five commSettings, if the line is longer than 8 characters.
     *
     * Split from: CAppConfig.loadConfigFile (sub_405850).
     */
    private applyCommSettingsLine(line: string) {
        if (line.length > 8) {
            // The original's format has six "%ld" for five settings; a sixth number lands in the line buffer, which is
            // not read again.
            const values = scanText(line.slice(0, -1), "%ld %ld %ld %ld %ld %ld").values;
            for (let i = 0; i < 5; i++) {
                if (values[i] !== undefined) {
                    this.commSettings[i] = values[i]!;
                }
            }
        }
    }

    /**
     * Applies line 10 of the config file: the four usageCounters; usageCounters[3] becomes 100 unless the line holds
     * all four numbers.
     *
     * Split from: CAppConfig.loadConfigFile (sub_405850).
     */
    private applyUsageCountersLine(line: string) {
        if (line.length !== 0) {
            // Each %d stores 32 bits into a 16-bit counter, so its high half lands in the next word: the next counter
            // (until that one is read too) or, after the last counter, usageFlags[0].
            const { count, values } = scanText(line.slice(0, -1), "%d %d %d %d");
            values.forEach((value, i) => {
                if (value === undefined) {
                    return;
                }
                this.usageCounters[i] = value;
                if (i < 3) {
                    this.usageCounters[i + 1] = value >> 16;
                } else {
                    this.usageFlags[0] = value >> 16;
                }
            });
            if (count !== 4) {
                this.usageCounters[3] = 100;
            }
        } else {
            this.usageCounters[3] = 100;
        }
    }

    // Original: sub_405d95 at 0x405d95
    /**
     * Writes all config fields to the text file; returns 0 ok, 1 bad path, 2 open failure.
     *
     * path is always "Capone.config". Returns 1 (null/empty path), 2 (the file could not be opened), 0 (written).
     */
    saveConfigFile(path: string) {
        if (!path) {
            return 1;
        }
        let text = format("%s\n%ld\n%ld\n", this.playerName, this.gameType, this.viewInset);
        text += this.localAddress !== "" ? format(" LOCAL %s\n", this.localAddress) : "\n";
        text += format("%s\n%ld\n%ld\n", this.locationName, this.soundVolume, this.musicVolume);
        text += format("%ld %ld %ld %ld %ld\n", this.commSettings[0], this.commSettings[1], this.commSettings[2],
            this.commSettings[3], this.commSettings[4]);
        text += format("%ld\n", this.currentEpisode);
        text += format("%d %d %d %d\n", int16(this.usageCounters[0]), int16(this.usageCounters[1]),
            int16(this.usageCounters[2]), int16(this.usageCounters[3]));
        text += format("%d\n", this.highestEpisode);
        return writeTextFile(path, text) ? 0 : 2;
    }

    // Original: sub_405f12 at 0x405f12
    /** Sets a non-empty location name (default "Earth"), cut to 9 chars. */
    setLocationName(name: string | 0) {
        const text = name ? cString(name) : "";
        if (text === "") {
            return;
        }
        this.locationName = text.slice(0, 9);
    }

    // Original: sub_405fc7 at 0x405fc7
    /** Sets a non-empty player name, cut to 19 chars. */
    setPlayerName(name: string | 0) {
        const text = name ? cString(name) : "";
        if (text === "") {
            return;
        }
        this.playerName = text.slice(0, 19);
    }

    // Original: sub_406010 at 0x406010
    /**
     * Stores the current episode index if it is below 21.
     *
     * Signed compare, no lower bound.
     */
    setCurrentEpisode(episode: number) {
        if (episode < 21) {
            this.currentEpisode = episode | 0;
        }
    }

    // Original: sub_414b60 at 0x414b60
    /** Returns the game view border inset (0..200) set by the preferences slider. */
    getViewInset() {
        return this.viewInset;
    }

    // Original: sub_414e20 at 0x414e20
    /**
     * Returns the player name.
     *
     * The original returns `this`, which every caller uses as the name (it is at offset 0).
     */
    getPlayerName() {
        return this.playerName;
    }

    // Original: sub_414eb0 at 0x414eb0
    /** Returns the current episode index (0..20). */
    getCurrentEpisode() {
        return this.currentEpisode;
    }

    // Original: sub_41eeb0 at 0x41eeb0
    /** Returns the location name (default "Earth"). */
    getLocationName() {
        return this.locationName;
    }

    // Original: sub_41ef50 at 0x41ef50
    /** Returns the saved music volume level (0..15). */
    getMusicVolume() {
        return this.musicVolume;
    }

    // Original: sub_41ef70 at 0x41ef70
    /** Returns the saved sound-effects volume level (0..15). */
    getSoundVolume() {
        return this.soundVolume;
    }

    // Original: sub_43dd90 at 0x43dd90
    /** Returns the highest unlocked episode index. */
    getHighestEpisode() {
        return this.highestEpisode;
    }

    // Original: sub_43ddb0 at 0x43ddb0
    /** Stores the highest unlocked episode index (no range check). */
    setHighestEpisode(episode: number) {
        this.highestEpisode = episode | 0;
    }

    // Original: sub_405ef0 at 0x405ef0
    /** Sets the sound volume if it is within 0..15. */
    setSoundVolume(volume: number) {
        if (volume < 0 || volume >= 16) {
            return;
        }
        this.soundVolume = volume | 0;
    }

    // Original: sub_405f64 at 0x405f64
    /** Sets the view inset value if it is within 0..MAX_VIEW_INSET. */
    setViewInset(inset: number) {
        if (inset < 0 || inset > MAX_VIEW_INSET) {
            return;
        }
        this.viewInset = inset | 0;
    }

    // Original: sub_405f86 at 0x405f86
    /** Sets the music volume if it is within 0..15. */
    setMusicVolume(volume: number) {
        if (volume < 0 || volume >= 16) {
            return;
        }
        this.musicVolume = volume | 0;
    }

    // Original: sub_405fa8 at 0x405fa8
    /**
     * Sets the saved game type (the new-game screen's spinner) if it is within 1..4.
     *
     * Original quirk: the new-game spinner reaches 0 ("Newbie") but 0 is refused here and the config loader
     * clamps to 1..4, so Newbie is never remembered. While the spinner is at 0 (an unlicensed game's stays there),
     * drawGameSettings sees a changed type and rewrites the config file on every frame. A licensed host's game list
     * announcement also keeps the last saved type; only its GAME_SETTINGS message sends Newbie.
     */
    setGameType(value: number) {
        if (value <= 0 || value >= 5) {
            return;
        }
        this.gameType = value | 0;
    }

    // Original: sub_41efb0 at 0x41efb0
    /** Returns the 16-bit server port (default 0x31d9). */
    getServerPort() {
        return this.serverPort;
    }

    // Original: sub_41efd0 at 0x41efd0
    /** Returns the configured host address. */
    getHostAddress() {
        return this.hostAddress;
    }

    // Original: sub_41f010 at 0x41f010
    /** Returns comm tuning value index (0..5, >5 -> 0) from commSettings. */
    getCommSetting(index: number) {
        let slot = index;
        if (slot > 5) {
            slot = 0;
        }
        if (slot === 5) {
            // Index 5 is past the end of commSettings: the original reads localAddress[0..3] as a little-endian dword.
            const bytes = encodeCp1251(this.localAddress.slice(0, 4));
            // past the text: its NUL and zeros
            return (bytes[0] | bytes[1] << 8 | bytes[2] << 16 | bytes[3] << 24) | 0;
        }
        // Original bug: a negative index reads the fields before commSettings in the original; ported literally as
        // arr[idx]. All known callers pass constants 0..4.
        return this.commSettings[slot];
    }

    // Original: sub_4268d0 at 0x4268d0
    /** Returns the saved game type (1..4), the new-game screen's spinner start value. */
    getGameType() {
        return this.gameType;
    }

    // Original: sub_436c50 at 0x436c50
    /** Returns the LOCAL address. */
    getLocalAddress() {
        return this.localAddress;
    }

    // Original: sub_442170 at 0x442170
    /** Returns the 16-bit usage counter for the given index (no bound check). */
    getUsageCounter(index: number) {
        // Original bug: no bound check in the original; i >= 4 would read usageFlags / beyond, i < 0 before the
        // array. Ported literally as arr[idx]. All known callers pass constants 0..3.
        return this.usageCounters[index];
    }

    // Original: sub_442190 at 0x442190
    /** Returns the number of initialised server address rows. */
    getServerAddressCount() {
        return this.serverAddressCount;
    }

    // Original: sub_4421b0 at 0x4421b0
    /** Returns the server address at the given index. */
    getServerAddress(index: number) {
        // Original bug: there is no bound check; an index outside 0..9 yields a pointer outside serverAddresses. That
        // pointer cannot be represented here, so the port throws instead of yielding undefined. CCListCommunication
        // passes (GetTickCount() | 0) % 4, a signed remainder that is negative (-3..-1) once the tick count passes
        // 2^31 ms (about 24.8 days of uptime); the original then reads before the array.
        if (index < 0 || index >= 10) throw new Error("CAppConfig.getServerAddress: row index " + index + " outside serverAddresses");
        return this.serverAddresses[index];
    }
}
