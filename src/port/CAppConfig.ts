// Game settings saved in the text file "Capone.config": player name, server addresses, location, volumes,
// network tuning values, current/highest episode and usage counters. Embedded in CApp.
// Char buffers are Int8Arrays; serverAddresses is an array of 10 Int8Array(0x50) rows.
// Original: size 0x424, no vtable.
// <imports>
import { ro_u8 } from "../runtime/image.js";
import { initLayout } from "../runtime/layouts.js";
import { int16, rd32, ref, ugt, ult, wr32 } from "../runtime/mem.js";
import { atol, fclose, fgets, fopen, fprintf, memset, sscanf, strcmp, strcpy, strlen, strncpy } from "./crt.js";
// </imports>

// CAppConfig has no vtable; its member functions are methods of this class (create one with new CAppConfig()).
export class CAppConfig {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_405610 at 0x405610
    /** Ctor: sets config defaults (name, server IPs, location, volumes, net params). */
    initAppConfig(): any {
      strcpy(this.playerName, 0x47657c);
      this.newGameOption = 1;
      this.viewInset = 0;
      this.serverAddressCount = 4;
      // clear the 10 server address rows (0x50 bytes each)
      let addrOff = 0x1c;                       // byte offset of the current row
      const addrEnd = 0x33c;
      do {
        memset(this.serverAddresses[(addrOff - 0x1c) / 0x50], 0, 0x50);
        addrOff = (addrOff + 0x50) | 0;
      } while (ugt(addrEnd, addrOff));
      strcpy(this.serverAddresses[0], 0x4765b6);   // "194.100.92.99"
      strcpy(this.serverAddresses[1], 0x4765a7);   // "207.226.185.80"
      strcpy(this.serverAddresses[2], 0x476598);   // "194.100.92.102"
      strcpy(this.serverAddresses[3], 0x47658a);   // "208.194.67.16"
      strcpy(this.locationName, 0x476584);     // "Earth"
      this.soundVolume = 0xf;
      this.musicVolume = 0xf;
      this.commSettings[0] = 0x63;
      this.commSettings[1] = 0x7d0;
      this.commSettings[2] = 0x7d0;
      this.commSettings[3] = 0x5dc;
      this.commSettings[4] = 2;
      memset(this.localAddress, 0, 0x50);
      this.currentEpisode = 0;
      this.highestEpisode = 0;
      memset(this.hostAddress, 0, 0x50);
      this.serverPort = 0x31d9;
      let ebx2 = 0x41a;                     // byte offset of the current word in usageFlags
      const edi2 = 0x41a;
      const counterEnd = 0x422;
      do {
        const wordOff = (ebx2 - edi2) | 0;
        this.usageCounters[wordOff >> 1] = 0;
        this.usageFlags[(ebx2 - 0x41a) >> 1] = 0;
        ebx2 = (ebx2 + 2) | 0;
      } while (ugt(counterEnd, ebx2));
      return this;
    }

    // Original: sub_405770 at 0x405770
    // Splits the line on spaces; the token that follows a "LOCAL" token (both longer than 4 chars) is copied
    // to localAddress. Returns 1 if the last >4-char token was "LOCAL", else 0.
    /** Splits a line on spaces, copies the token after "LOCAL" to the local address; 1 if LOCAL was last. */
    parseLocalAddressLine(line: any) {
      let sawLocal = 0;
      let pos = 0;
      const token = new Int8Array(0x50);
      let dest = 0;
      let tokenLen;
      const len = strlen(line);
      if (len > 0) {
        dest = this.localAddress;
        do {
          if (line[pos] === 0x20) {
            let j = pos + 0;
            do {
              j = (j + 1) | 0;
              pos = (pos + 1) | 0;
            } while (line[j] === 0x20);
          }
          tokenLen = 0;
          if (pos < len && line[pos] !== 0x20) {
            let j = 0;                    // index into token
            let src = pos + 0;
            for (;;) {
              token[j] = line[src];
              j = (j + 1) | 0;
              src = (src + 1) | 0;
              pos = (pos + 1) | 0;
              if (pos >= len) break;
              if (line[src] === 0x20) break;
              if (!ult(j, 0x4f)) break;
            }
            tokenLen = j;
          }
          token[tokenLen] = 0;
          if (tokenLen > 4) {
            if (strcmp(token, 0x4765c4) === 0) {
              sawLocal = 1;
            } else {
              if (sawLocal !== 0) {
                strcpy(dest, token);
              }
              sawLocal = 0;
            }
          }
        } while (pos < len);
      }
      return (sawLocal < 1) ? 0 : 1;
    }

    // Original: sub_405850 at 0x405850
    // path is the image string "Capone.config" (read via ro_u8). On a missing file or early EOF it rewrites the
    // file. Returns 1 (null/empty path), 0 (loaded), or saveConfigFile's result.
    /** Reads Capone.config line by line with clamping; rewrites it on a missing or truncated file. */
    loadConfigFile(path: number) {
      if (!path || ro_u8(path) === 0) {
        return 1;
      }
      // UNVERIFIED: initial stack contents unknown (taken as 0); fgets always fills it before any read.
      const buf = new Int8Array(0x100);
      let value;
      const file = fopen(path, 0x4765ca);
      if (!file) {
        return this.saveConfigFile(path);
      }

      // ---- line 1: playerName ----
      if (!fgets(buf, 0xff, file)) {
        fclose(file);
        return this.saveConfigFile(path);
      }
      if (ugt(strlen(buf), 1)) {
        value = strlen(buf);
        buf[value - 1] = 0;
        this.setPlayerName(buf);
      }

      // ---- line 2: newGameOption (1..4) ----
      if (!fgets(buf, 0xff, file)) {
        fclose(file);
        return this.saveConfigFile(path);
      }
      if (ugt(strlen(buf), 1)) {
        value = strlen(buf);
        buf[value - 1] = 0;
        value = atol(buf);
        this.newGameOption = value | 0;
        if (value < 1) {
          this.newGameOption = 1;
        }
        if (this.newGameOption > 4) {
          this.newGameOption = 4;
        }
      }

      // ---- line 3: viewInset (0..0xc8) ----
      if (!fgets(buf, 0xff, file)) {
        fclose(file);
        return this.saveConfigFile(path);
      }
      if (ugt(strlen(buf), 1)) {
        value = strlen(buf);
        buf[value - 1] = 0;
        value = atol(buf);
        this.viewInset = value | 0;
        if (value < 0) {
          this.viewInset = 0;
        }
        if (this.viewInset > 0xc8) {
          this.viewInset = 0xc8;
        }
      }

      // ---- line 4: address list (" LOCAL <addr>") ----
      if (!fgets(buf, 0xff, file)) {
        fclose(file);
        return this.saveConfigFile(path);
      }
      if (ugt(strlen(buf), 0xa)) {
        value = strlen(buf);
        buf[value - 1] = 0;
        if (this.parseLocalAddressLine(buf) !== 0) {
          fclose(file);
          return this.saveConfigFile(path);
        }
      }

      // ---- line 5: locationName (server name) ----
      if (!fgets(buf, 0xff, file)) {
        fclose(file);
        return this.saveConfigFile(path);
      }
      if (ugt(strlen(buf), 2)) {
        value = strlen(buf);
        buf[value - 1] = 0;
        this.setLocationName(buf);
      }

      // ---- line 6: soundVolume (0..0xf) ----
      if (!fgets(buf, 0xff, file)) {
        fclose(file);
        return this.saveConfigFile(path);
      }
      if (ugt(strlen(buf), 1)) {
        value = strlen(buf);
        buf[value - 1] = 0;
        value = atol(buf);
        this.soundVolume = value | 0;
        if (value < 0) {
          this.soundVolume = 0;
        }
        if (this.soundVolume > 0xf) {
          this.soundVolume = 0xf;
        }
      }

      // ---- line 7: musicVolume (0..0xf) ----
      if (!fgets(buf, 0xff, file)) {
        fclose(file);
        return this.saveConfigFile(path);
      }
      if (ugt(strlen(buf), 1)) {
        value = strlen(buf);
        buf[value - 1] = 0;
        value = atol(buf);
        this.musicVolume = value | 0;
        if (value < 0) {
          this.musicVolume = 0;
        }
        if (this.musicVolume > 0xf) {
          this.musicVolume = 0xf;
        }
      }

      // ---- line 8: commSettings[0..4] ----
      if (!fgets(buf, 0xff, file)) {
        fclose(file);
        return this.saveConfigFile(path);
      }
      if (ugt(strlen(buf), 8)) {
        // Original quirk: the format has six "%ld" but only five targets are passed; a leftover stack slot
        // holding &buf becomes the 6th pointer, so a 6th number is stored into buf[0..3].
        value = strlen(buf);
        buf[value - 1] = 0;
        // "%ld %ld %ld %ld %ld %ld"
        sscanf(buf, 0x4765cc,
          ref(this.commSettings, 0), ref(this.commSettings, 1), ref(this.commSettings, 2),
          ref(this.commSettings, 3), ref(this.commSettings, 4),
          bufDwordRef(buf));                // the leftover &buf slot
      }

      // ---- line 9: currentEpisode (0..0x14) ----
      if (!fgets(buf, 0xff, file)) {
        fclose(file);
        return this.saveConfigFile(path);
      }
      if (strlen(buf) !== 0) {
        value = atol(buf);              // no newline strip on this line
        this.currentEpisode = value | 0;
        if (value < 0) {
          this.currentEpisode = 0;
        }
        if (this.currentEpisode >= 0x15) {
          this.currentEpisode = 0x14;
        }
      }

      // ---- line 10: usageCounters[0..3] ----
      if (!fgets(buf, 0xff, file)) {
        this.usageCounters[3] = 0x64;
        fclose(file);
        return this.saveConfigFile(path);
      }
      if (strlen(buf) !== 0) {
        value = strlen(buf);
        buf[value - 1] = 0;
        // "%d %d %d %d". Each %d stores 32 bits through an int16 slot: the high half overwrites the next word;
        // for usageCounters[3] that is usageFlags[0].
        value = sscanf(buf, 0x4765e4,
          spill16Ref(this.usageCounters, 0, this.usageCounters, 1),
          spill16Ref(this.usageCounters, 1, this.usageCounters, 2),
          spill16Ref(this.usageCounters, 2, this.usageCounters, 3),
          spill16Ref(this.usageCounters, 3, this.usageFlags, 0));
        if (value !== 4) {
          this.usageCounters[3] = 0x64;
        }
      } else {
        this.usageCounters[3] = 0x64;
      }

      // ---- line 11: highestEpisode ----
      if (!fgets(buf, 0xff, file)) {
        fclose(file);
        return this.saveConfigFile(path);
      }
      if (strlen(buf) !== 0) {
        value = strlen(buf);
        buf[value - 1] = 0;
        value = sscanf(buf, 0x4765f0, ref(this, 'field_0x3bc'));
        if (value !== 1) {
          this.highestEpisode = 0;
        }
      }
      fclose(file);
      return 0;
    }

    // Original: sub_405d95 at 0x405d95
    // path is always the image string "Capone.config". Returns 1 (null/empty path), 2 (fopen failed), 0 (written).
    /** Writes all config fields to the text file; returns 0 ok, 1 bad path, 2 fopen failure. */
    saveConfigFile(path: number) {
      if (!path || ro_u8(path) === 0) {
        return 1;
      }
      const file = fopen(path, 0x4765f3);
      if (!file) {
        return 2;
      }
      fprintf(file, 0x4765fa, this.playerName);       // "%s\n"
      fprintf(file, 0x4765f5, this.newGameOption);      // "%ld\n"
      fprintf(file, 0x4765f5, this.viewInset);      // "%ld\n"
      if (this.localAddress[0] !== 0) {
        fprintf(file, 0x4765fe, this.localAddress);   // " LOCAL %s\n"
      } else {
        fprintf(file, 0x476609);          // "\n"
      }
      fprintf(file, 0x4765fa, this.locationName);     // "%s\n"
      fprintf(file, 0x4765f5, this.soundVolume);     // "%ld\n"
      fprintf(file, 0x4765f5, this.musicVolume);     // "%ld\n"
      // "%ld %ld %ld %ld %ld\n"
      fprintf(file, 0x47661c, this.commSettings[0], this.commSettings[1], this.commSettings[2],
        this.commSettings[3], this.commSettings[4]);
      fprintf(file, 0x4765f5, this.currentEpisode);     // "%ld\n"
      // "%d %d %d %d\n"
      fprintf(file, 0x47660f, int16(this.usageCounters[0]), int16(this.usageCounters[1]),
        int16(this.usageCounters[2]), int16(this.usageCounters[3]));
      fprintf(file, 0x47660b, this.highestEpisode);     // "%d\n"
      fclose(file);
      return 0;
    }

    // Original: sub_405f12 at 0x405f12
    /** Copies a non-empty location string (default "Earth") into the 9-char field. */
    setLocationName(name: Int8Array) {
      if (!name || name[0] === 0) {
        return;                             // the original returns no value here
      }
      if (ugt(strlen(name), 9)) {
        const dest = strncpy(this.locationName, name, 9);
        this.locationName[9] = 0;
        return dest;
      }
      return strcpy(this.locationName, name);
    }

    // Original: sub_405fc7 at 0x405fc7
    /** Copies a non-empty player name into the 19-char name buffer. */
    setPlayerName(name: Int8Array) {
      if (!name || name[0] === 0) {
        return;                             // the original returns no value here
      }
      if (ugt(strlen(name), 0x13)) {
        const dest = strncpy(this.playerName, name, 0x13);
        this.playerName[0x13] = 0;
        return dest;
      }
      return strcpy(this.playerName, name);
    }

    // Original: sub_406010 at 0x406010
    // Signed compare, no lower bound.
    /** Stores the current episode index if it is below 0x15; returns the argument. */
    setCurrentEpisode(episode: number) {
      if (episode < 0x15) {
        this.currentEpisode = episode | 0;
      }
      return episode;
    }

    // Original: sub_414b60 at 0x414b60
    /** Returns the game view border inset (0..200) set by the preferences slider. */
    getViewInset() {
      return this.viewInset;
    }

    // Original: sub_414e20 at 0x414e20
    // The original returns `this`, which every caller uses as the name (it is at offset 0).
    /** Returns the player name char buffer. */
    getPlayerName() {
      return this.playerName;
    }

    // Original: sub_414eb0 at 0x414eb0
    /** Returns the current episode index (0..20). */
    getCurrentEpisode() {
      return this.currentEpisode;
    }

    // Original: sub_41eeb0 at 0x41eeb0
    /** Returns the location name char buffer (default "Earth"). */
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
    /** Stores the highest unlocked episode index (no range check); returns it. */
    setHighestEpisode(episode: number) {
      this.highestEpisode = episode | 0;
      return episode;
    }

    // Original: sub_405ef0 at 0x405ef0
    /** Sets the sound volume if it is within 0..15. */
    setSoundVolume(volume: any) {
      if (volume < 0 || volume >= 0x10) {
        return;                             // the original returns no value here
      }
      this.soundVolume = volume | 0;
      return this;
    }

    // Original: sub_405f64 at 0x405f64
    /** Sets the view inset value if it is within 0..200. */
    setViewInset(inset: any) {
      if (inset < 0 || inset > 0xc8) {
        return;                             // the original returns no value here
      }
      this.viewInset = inset | 0;
      return this;
    }

    // Original: sub_405f86 at 0x405f86
    /** Sets the music volume if it is within 0..15. */
    setMusicVolume(volume: any) {
      if (volume < 0 || volume >= 0x10) {
        return;                             // the original returns no value here
      }
      this.musicVolume = volume | 0;
      return this;
    }

    // Original: sub_405fa8 at 0x405fa8
    /** Sets the saved new-game slider option if it is within 1..4. */
    setNewGameOption(value: any) {
      if (value <= 0 || value >= 5) {
        return;                             // the original returns no value here
      }
      this.newGameOption = value | 0;
      return this;
    }

    // Original: sub_41efb0 at 0x41efb0
    /** Returns the 16-bit server port (default 0x31d9). */
    getServerPort() {
      return this.serverPort;
    }

    // Original: sub_41efd0 at 0x41efd0
    /** Returns the configured host address string buffer. */
    getHostAddress() {
      return this.hostAddress;
    }

    // Original: sub_41f010 at 0x41f010
    /** Returns comm tuning value index (0..5, >5 -> 0) from commSettings. */
    getCommSetting(index: any) {
      let slot = index;
      if (!(slot <= 5)) {
        slot = 0;
      }
      if (slot === 5) {
        // Index 5 is past the end of commSettings: the original reads localAddress[0..3] as a little-endian dword.
        return rd32(this.localAddress, 0);
      }
      // UNVERIFIED: a negative index reads the fields before commSettings in the original; ported literally as
      // arr[idx]. All known callers pass constants 0..4.
      return this.commSettings[slot];
    }

    // Original: sub_4268d0 at 0x4268d0
    /** Returns the saved new-game slider option (1..4). */
    getNewGameOption() {
      return this.newGameOption;
    }

    // Original: sub_436c50 at 0x436c50
    /** Returns the LOCAL address string buffer. */
    getLocalAddress() {
      return this.localAddress;
    }

    // Original: sub_442170 at 0x442170
    /** Returns the 16-bit usage counter for the given index (no bound check). */
    getUsageCounter(index: any) {
      // UNVERIFIED: no bound check in the original; i >= 4 would read usageFlags / beyond, i < 0 before the
      // array. Ported literally as arr[idx]. All known callers pass constants 0..3.
      return this.usageCounters[index];
    }

    // Original: sub_442190 at 0x442190
    /** Returns the number of initialised server address rows. */
    getServerAddressCount() {
      return this.serverAddressCount;
    }

    // Original: sub_4421b0 at 0x4421b0
    /** Returns the server address string row at the given index. */
    getServerAddress(index: any) {
      // UNVERIFIED: the original performs no bound check; an index outside 0..9 yields a pointer outside
      // serverAddresses, which cannot be represented here, so it throws instead of yielding undefined.
      if (index < 0 || index >= 10) throw new Error('sub_4421b0: row index ' + index + ' outside field_0x1c (UNVERIFIED)');
      return this.serverAddresses[index];
    }
}

// A pointer to a 16-bit slot that sscanf stores a 32-bit "%d" through: the low half goes to loArr[loIdx], the
// high half to hiArr[hiIdx] (the next int16). Int16Array stores truncate mod 2^16.
function spill16Ref(loArr: Int16Array, loIdx: number, hiArr: Int16Array, hiIdx: number) {
  return {
    get: () => (loArr[loIdx] & 0xffff) | (hiArr[hiIdx] << 16),
    set: (v: any) => { loArr[loIdx] = v; hiArr[hiIdx] = v >> 16; },
  };
}

// A pointer to the first dword of a local char buffer (little-endian). Used as the 6th "%ld" target of the
// commSettings sscanf (see loadConfigFile).
function bufDwordRef(buf: Int8Array) {
  return {
    get: () => rd32(buf, 0),
    set: (v: any) => { wr32(buf, 0, v); },
  };
}

