// CAppConfig — embedded struct at CApp+0xd450, 0x424 bytes, no vtable (docs/specs/structs/CApp.md §4;
// _layouts.json "CAppConfig"). Persisted to the text file "Capone.config" (path = ro_u32(0x4779ac) → 0x47799c).
// Fields: playerName (+0x0) char[0x14] (Int8Array), newGameOption (+0x14)/0x18 int32, serverAddresses (+0x1c) char[0x50]×10 (Array of Int8Array),
// serverAddressCount (+0x33c) int32, locationName (+0x340) char[0xc], soundVolume (+0x34c)/0x350 int32, commSettings (+0x354) int32[5] (Int32Array),
// localAddress (+0x368) char[0x50], currentEpisode (+0x3b8)/0x3bc int32, hostAddress (+0x3c0) char[0x50], serverPort (+0x410) int16,
// usageCounters (+0x412) int16[4] (Int16Array), usageFlags (+0x41a) int16[4] (Int16Array).
// No _abi.json existed when this file was written: parameter lists follow the canonical rule of
// _conventions.md §7a, derived from the disassembly (ecx = this → arg1; [ebp+8] → arg2).
// Helper (not an original function): a pointer to a 16-bit slot that the CRT stores a 32-bit "%d" through.
// CApp.md §4.1: each %d conversion in sub_405850 @0x405cac writes a dword at +0x412/+0x414/+0x416/+0x418, so
// the high half lands in the next int16 (for +0x418 that is usageFlags (+0x41a)[0]). Int16Array stores truncate mod 2^16.
//
// CAppConfig_part2.js — CAppConfig (embedded struct at CApp+0xd450, 0x424 bytes, no vtable;
// docs/specs/structs/CApp.md §4; _layouts.json "CAppConfig"), batch B_442190.
// Strict port of: sub_442190, sub_4421b0.
// serverAddresses (+0x1c) is char[0x50]×10 (Array of Int8Array(0x50), as zeroInit builds it and CAppConfig_part1.js uses it):
// a pointer to the start of row i (this+0x1c+i*0x50) is that row's Int8Array itself (§12b: pointer to offset 0
// of an element is the element).
// <imports>
import { ro_u8 } from "../runtime/image.js";
import { initLayout } from "../runtime/layouts.js";
import { i16, rd32, ref, ugt, ult, wr32 } from "../runtime/mem.js";
import { atol, fclose, fgets, fopen, fprintf, memset, sscanf, strcmp, strcpy, strlen, strncpy } from "./crt.js";
// </imports>

// CAppConfig has no vtable; its member functions are methods of this class (create one with new CAppConfig()).
export class CAppConfig {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_405610 at 0x405610
    // CAppConfig ctor. __thiscall (ecx = this), no stack slots (plain ret 0x405765). Returns this.
    /** Ctor: sets config defaults (name, server IPs, location, volumes, net params). */
    initAppConfig(): any {
      strcpy(this.playerName, 0x47657c);
      this.newGameOption = 1;
      this.viewInset = 0;
      this.serverAddressCount = 4;
      // pointer loop over char[0x50]×10
      let addrOff: any = 0x1c;                       // byte offset of the current element (element index = (ebx-0x1c)/0x50)
      const addrEnd = 0x33c;
      do {
        memset(this.serverAddresses[(addrOff - 0x1c) / 0x50], 0, 0x50);
        addrOff = (addrOff + 0x50) | 0;
      } while (ugt(addrEnd, addrOff));              // unsigned pointer compare
      strcpy(this.serverAddresses[0], 0x4765b6);   // strcpy(esi+0x1c, "194.100.92.99")
      strcpy(this.serverAddresses[1], 0x4765a7);   // strcpy(esi+0x6c, "207.226.185.80")
      strcpy(this.serverAddresses[2], 0x476598);   // strcpy(esi+0xbc, "194.100.92.102")
      strcpy(this.serverAddresses[3], 0x47658a);   // strcpy(esi+0x10c, "208.194.67.16")
      strcpy(this.locationName, 0x476584);     // strcpy(esi+0x340, "Earth")
      this.soundVolume = 0xf;
      this.musicVolume = 0xf;
      this.commSettings[0] = 0x63;
      this.commSettings[1] = 0x7d0;
      this.commSettings[2] = 0x7d0;
      this.commSettings[3] = 0x5dc;
      this.commSettings[4] = 2;
      memset(this.localAddress, 0, 0x50);   // memset(esi+0x368, 0, 0x50)
      this.currentEpisode = 0;
      this.highestEpisode = 0;
      memset(this.hostAddress, 0, 0x50);   // memset(esi+0x3c0, 0, 0x50)
      this.serverPort = 0x31d9;
      let ebx2: any = 0x41a;                     // byte offset of the current word in usageFlags (+0x41a)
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
    // __thiscall (ecx = this), 1 stack slot (ret 4): arg2 = char* line (sub_405850's local buffer).
    // Splits the line on spaces; the token that follows a "LOCAL" token (both longer than 4 chars) is copied
    // to this+0x368. Returns 1 if the last >4-char token was "LOCAL", else 0.
    /** Splits a line on spaces, copies the token after "LOCAL" to the local address; 1 if LOCAL was last. */
    parseLocalAddressLine(line: any): any {
      let sawLocal: any = 0;
      let pos: any = 0;
      const token = new Int8Array(0x50);   // local char buffer [ebp-0x54]..[ebp-0x5]
      let dest: any = 0;                        // [ebp-4]
      let tokenLen: any;                           // [ebp-0x5c]
      const len = strlen(line);          // strlen(edi)
      if (len > 0) {
        dest = this.localAddress;
        do {
          if (line[pos] === 0x20) {
            let j: any = (pos + 0) | 0;
            do {
              j = (j + 1) | 0;
              pos = (pos + 1) | 0;
            } while (line[j] === 0x20);
          }
          tokenLen = 0;
          if (pos < len && line[pos] !== 0x20) {
            let j: any = 0;                    // index into var_54
            let src: any = (pos + 0) | 0;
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
                strcpy(dest, token);  // strcpy([ebp-4], &[ebp-0x54])
              }
              sawLocal = 0;
            }
          }
        } while (pos < len);
      }
      // inc eax  → (var_58 <u 1) ? 0 : 1
      return ult(sawLocal, 1) ? 0 : 1;
    }

    // Original: sub_405850 at 0x405850
    // __thiscall (ecx = this), 1 stack slot (ret 4): arg2 = path (char*). The only caller (sub_419f10 @0x419f70)
    // passes ro_u32(0x4779ac) = 0x47799c "Capone.config", an image string → byte read via ro_u8.
    // Loads the config text file line by line; on a missing file / early EOF it rewrites it via sub_405d95.
    // Returns 1 (null/empty path), 0 (loaded), or sub_405d95's result.
    /** Reads Capone.config line by line with clamping; rewrites it on a missing or truncated file. */
    loadConfigFile(path: any): any {
      if (!path || ro_u8(path) === 0) {
        return 1;
      }
      // local char buf[0x100] at [ebp-0x100]. UNVERIFIED: initial stack contents unknown (taken as 0);
      // fgets always fills it before any read.
      const buf = new Int8Array(0x100);
      let value: any;
      const file = fopen(path, 0x4765ca);
      if (!file) {
        return this.saveConfigFile(path);
      }

      // ---- line 1: name (playerName (+0x0)) ----
      if (!fgets(buf, 0xff, file)) {
        fclose(file);                    // fclose(esi)
        return this.saveConfigFile(path);
      }
      if (ugt(strlen(buf), 1)) {        // strlen(buf)
        value = strlen(buf);              // strlen(buf) (its push stays on the stack)
        buf[value - 1] = 0;
        this.setPlayerName(buf);
      }

      // ---- line 2: newGameOption (+0x14) (1..4) ----
      if (!fgets(buf, 0xff, file)) {    // fgets
        fclose(file);
        return this.saveConfigFile(path);
      }
      if (ugt(strlen(buf), 1)) {        // strlen(buf)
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

      // ---- line 3: viewInset (+0x18) (0..0xc8) ----
      if (!fgets(buf, 0xff, file)) {    // fgets
        fclose(file);
        return this.saveConfigFile(path);
      }
      if (ugt(strlen(buf), 1)) {        // strlen(buf)
        value = strlen(buf);
        buf[value - 1] = 0;
        value = atol(buf);              // atol(buf)
        this.viewInset = value | 0;
        if (value < 0) {
          this.viewInset = 0;
        }
        if (this.viewInset > 0xc8) {
          this.viewInset = 0xc8;
        }
      }

      // ---- line 4: address list (" LOCAL <addr>") → sub_405770 ----
      if (!fgets(buf, 0xff, file)) {    // fgets
        fclose(file);
        return this.saveConfigFile(path);
      }
      if (ugt(strlen(buf), 0xa)) {      // strlen(buf)
        value = strlen(buf);              // 0x4059ee..0x4059f5 (add esp, 4 @0x405a02 pops it)
        buf[value - 1] = 0;
        if (this.parseLocalAddressLine(buf) !== 0) {
          fclose(file);
          return this.saveConfigFile(path);
        }
      }

      // ---- line 5: locationName (+0x340) (server name) ----
      if (!fgets(buf, 0xff, file)) {    // fgets
        fclose(file);
        return this.saveConfigFile(path);
      }
      if (ugt(strlen(buf), 2)) {        // strlen(buf)
        value = strlen(buf);              // 0x405a4c..0x405a53 (its push is popped by add esp, 4 @0x405a6e)
        buf[value - 1] = 0;
        this.setLocationName(buf);
      }

      // ---- line 6: soundVolume (+0x34c) (0..0xf) ----
      if (!fgets(buf, 0xff, file)) {    // fgets
        fclose(file);
        return this.saveConfigFile(path);
      }
      if (ugt(strlen(buf), 1)) {        // strlen(buf)
        value = strlen(buf);
        buf[value - 1] = 0;
        value = atol(buf);              // atol(buf)
        this.soundVolume = value | 0;
        if (value < 0) {
          this.soundVolume = 0;
        }
        if (this.soundVolume > 0xf) {
          this.soundVolume = 0xf;
        }
      }

      // ---- line 7: musicVolume (+0x350) (0..0xf) ----
      if (!fgets(buf, 0xff, file)) {    // fgets
        fclose(file);
        return this.saveConfigFile(path);
      }
      if (ugt(strlen(buf), 1)) {        // strlen(buf)
        value = strlen(buf);
        buf[value - 1] = 0;
        value = atol(buf);              // atol(buf)
        this.musicVolume = value | 0;
        if (value < 0) {
          this.musicVolume = 0;
        }
        if (this.musicVolume > 0xf) {
          this.musicVolume = 0xf;
        }
      }

      // ---- line 8: commSettings (+0x354)[0..4] ----
      if (!fgets(buf, 0xff, file)) {    // fgets
        fclose(file);
        return this.saveConfigFile(path);
      }
      if (ugt(strlen(buf), 8)) {        // strlen(buf)
        // this push (= &buf) is NOT popped before the sscanf
        // below, so it becomes sscanf's 8th argument, i.e. the pointer for the 6th "%ld" (CApp.md §4.1).
        value = strlen(buf);
        buf[value - 1] = 0;
        // &+0x360; &+0x35c; &+0x358; &+0x354
        // ("%ld %ld %ld %ld %ld %ld"); push buf; call sub_46a404 (sscanf); add esp, 0x20 (7 args + leftover slot)
        sscanf(buf, 0x4765cc,
          ref(this.commSettings, 0), ref(this.commSettings, 1), ref(this.commSettings, 2),
          ref(this.commSettings, 3), ref(this.commSettings, 4),
          bufDwordRef(buf));                // leftover push @0x405b94 (&buf): a 6th number is stored into buf[0..3]
      }

      // ---- line 9: currentEpisode (+0x3b8) (0..0x14) ----
      if (!fgets(buf, 0xff, file)) {    // fgets
        fclose(file);
        return this.saveConfigFile(path);
      }
      if (strlen(buf) !== 0) {          // strlen(buf)
        value = atol(buf);              // atol(buf) (no newline strip on this line)
        this.currentEpisode = value | 0;
        if (value < 0) {
          this.currentEpisode = 0;
        }
        if (this.currentEpisode >= 0x15) {
          this.currentEpisode = 0x14;
        }
      }

      // ---- line 10: usageCounters (+0x412)[0..3] ----
      if (!fgets(buf, 0xff, file)) {    // fgets
        this.usageCounters[3] = 0x64;
        fclose(file);                    // fclose(esi)
        return this.saveConfigFile(path);
      }
      if (strlen(buf) !== 0) {          // strlen(buf)
        value = strlen(buf);              // 0x405c6d..0x405c74 (popped by add esp, 4 @0x405c81)
        buf[value - 1] = 0;
        // &+0x416; &+0x414; &+0x412; "%d %d %d %d"
        // push buf; call sub_46a404 (sscanf). Each %d stores 32 bits through an int16 slot (CApp.md §4.1):
        // the high half overwrites the next word; for +0x418 that is usageFlags (+0x41a)[0].
        value = sscanf(buf, 0x4765e4,
          spill16Ref(this.usageCounters, 0, this.usageCounters, 1),
          spill16Ref(this.usageCounters, 1, this.usageCounters, 2),
          spill16Ref(this.usageCounters, 2, this.usageCounters, 3),
          spill16Ref(this.usageCounters, 3, this.usageFlags, 0));
        if (value !== 4) {
          this.usageCounters[3] = 0x64;
        }
      } else {
        this.usageCounters[3] = 0x64;          // je from 0x405c6b
      }

      // ---- line 11: highestEpisode (+0x3bc) ----
      if (!fgets(buf, 0xff, file)) {    // fgets
        fclose(file);
        return this.saveConfigFile(path);
      }
      if (strlen(buf) !== 0) {          // strlen(buf)
        value = strlen(buf);              // 0x405cf2..0x405cf9 (popped by add esp, 4 @0x405d06)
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
    // __thiscall (ecx = this), 1 stack slot (ret 4): arg2 = path (char*). All callers (sub_405850, sub_406030,
    // sub_424c51 @0x425184, sub_433705 @0x433872) pass ro_u32(0x4779ac) or sub_405850's own path → image string.
    // Writes the config file. Returns 1 (null/empty path), 2 (fopen failed), 0 (written).
    /** Writes all config fields to the text file; returns 0 ok, 1 bad path, 2 fopen failure. */
    saveConfigFile(path: any): any {
      if (!path || ro_u8(path) === 0) {
        return 1;
      }
      const file = fopen(path, 0x4765f3);
      if (!file) {
        return 2;
      }
      fprintf(file, 0x4765fa, this.playerName);       // fprintf(esi, "%s\n", this)
      fprintf(file, 0x4765f5, this.newGameOption);      // fprintf(esi, "%ld\n", [ebx+0x14])
      fprintf(file, 0x4765f5, this.viewInset);      // fprintf(esi, "%ld\n", [ebx+0x18])
      if (this.localAddress[0] !== 0) {
        fprintf(file, 0x4765fe, this.localAddress);   // fprintf(esi, " LOCAL %s\n", this+0x368)
      } else {
        fprintf(file, 0x476609);          // fprintf(esi, "\n")
      }
      fprintf(file, 0x4765fa, this.locationName);     // fprintf(esi, "%s\n", this+0x340)
      fprintf(file, 0x4765f5, this.soundVolume);     // fprintf(esi, "%ld\n", [ebx+0x34c])
      fprintf(file, 0x4765f5, this.musicVolume);     // fprintf(esi, "%ld\n", [ebx+0x350])
      // ("%ld %ld %ld %ld %ld\n"); push esi; call sub_46950c
      fprintf(file, 0x47661c, this.commSettings[0], this.commSettings[1], this.commSettings[2],
        this.commSettings[3], this.commSettings[4]);
      fprintf(file, 0x4765f5, this.currentEpisode);     // fprintf(esi, "%ld\n", [ebx+0x3b8])
      // "%d %d %d %d\n"
      fprintf(file, 0x47660f, i16(this.usageCounters[0]), i16(this.usageCounters[1]),
        i16(this.usageCounters[2]), i16(this.usageCounters[3]));
      fprintf(file, 0x47660b, this.highestEpisode);     // fprintf(esi, "%d\n", [ebx+0x3bc])
      fclose(file);                      // fclose(esi)
      return 0;
    }

    // Original: sub_405f12 at 0x405f12
    // __thiscall (ecx = this), 1 stack slot (ret 4): arg2 = char* (byte array). Setter of locationName (+0x340) char[0xc].
    /** Copies a non-empty location string (default "Earth") into the 9-char field. */
    setLocationName(name: any): any {
      if (!name || name[0] === 0) {
        return;                             // eax not set: original returns caller's stale eax
      }
      if (ugt(strlen(name), 9)) {
        const dest = strncpy(this.locationName, name, 9);
        this.locationName[9] = 0;
        return dest;
      }
      return strcpy(this.locationName, name);
    }

    // Original: sub_405fc7 at 0x405fc7
    // __thiscall (ecx = this), 1 stack slot (ret 4): arg2 = char* (byte array). Setter of playerName (+0x0) char[0x14]
    // (the name buffer is at offset 0, so the original's dst pointer `this` is playerName (+0x0)).
    /** Copies a non-empty player name into the 19-char name buffer. */
    setPlayerName(name: any): any {
      if (!name || name[0] === 0) {
        return;                             // eax not set: original returns caller's stale eax
      }
      if (ugt(strlen(name), 0x13)) {
        const dest = strncpy(this.playerName, name, 0x13);
        this.playerName[0x13] = 0;
        return dest;
      }
      return strcpy(this.playerName, name);
    }

    // Original: sub_406010 at 0x406010
    // __thiscall (ecx = this), 1 stack slot (ret 4). Setter of currentEpisode (+0x3b8), accepted if < 0x15 (signed; no lower bound).
    /** Stores the current episode index if it is below 0x15; returns the argument. */
    setCurrentEpisode(episode: any): any {
      if (episode < 0x15) {
        this.currentEpisode = episode | 0;
      }
      return episode;
    }

    // Original: sub_414b60 at 0x414b60
    // __thiscall (ecx = this), plain ret. Getter of viewInset (+0x18).
    /** Returns the game view border inset (0..200) set by the preferences slider. */
    getViewInset(): any {
      return this.viewInset;
    }

    // Original: sub_414e20 at 0x414e20
    // __thiscall (ecx = this), plain ret. Returns `this`, used by every caller as char* (the name at offset 0,
    // e.g. 0x40f3f5 push eax → sub_442ec6), so the JS value is the char[0x14] array playerName (+0x0).
    /** Returns the player name char buffer. */
    getPlayerName(): any {
      return this.playerName;                // = this = &this->playerName (+0x0)
    }

    // Original: sub_414eb0 at 0x414eb0
    // __thiscall (ecx = this), plain ret. Getter of currentEpisode (+0x3b8).
    /** Returns the current episode index (0..20). */
    getCurrentEpisode(): any {
      return this.currentEpisode;
    }

    // Original: sub_41eeb0 at 0x41eeb0
    // __thiscall (ecx = this), plain ret. Returns &this->locationName (+0x340) (char[0xc]).
    /** Returns the location name char buffer (default "Earth"). */
    getLocationName(): any {
      return this.locationName;
    }

    // Original: sub_41ef50 at 0x41ef50
    // __thiscall (ecx = this), plain ret. Getter of musicVolume (+0x350).
    /** Returns the saved music volume level (0..15). */
    getMusicVolume(): any {
      return this.musicVolume;
    }

    // Original: sub_41ef70 at 0x41ef70
    // __thiscall (ecx = this), plain ret. Getter of soundVolume (+0x34c).
    /** Returns the saved sound-effects volume level (0..15). */
    getSoundVolume(): any {
      return this.soundVolume;
    }

    // Original: sub_43dd90 at 0x43dd90
    // __thiscall (ecx = this), plain ret. Getter of highestEpisode (+0x3bc).
    /** Returns the highest unlocked episode index. */
    getHighestEpisode(): any {
      return this.highestEpisode;
    }

    // Original: sub_43ddb0 at 0x43ddb0
    // __thiscall (ecx = this), 1 stack slot (ret 4). Setter of highestEpisode (+0x3bc) (no range check).
    /** Stores the highest unlocked episode index (no range check); returns it. */
    setHighestEpisode(episode: any): any {
      this.highestEpisode = episode | 0;
      return episode;
    }

    // Original: sub_405ef0 at 0x405ef0
    // __thiscall (ecx = this), 1 stack slot (ret 4). Setter of soundVolume (+0x34c), accepted range 0..0xf.
    /** Sets the sound volume (+0x34c) if it is within 0..15. */
    setSoundVolume(volume: any): any {
      if (volume < 0 || volume >= 0x10) {
        return;                             // eax not set: original returns caller's stale eax
      }
      this.soundVolume = volume | 0;
      return this;
    }

    // Original: sub_405f64 at 0x405f64
    // __thiscall (ecx = this), 1 stack slot (ret 4). Setter of viewInset (+0x18), accepted range 0..0xc8.
    /** Sets the view inset value (+0x18) if it is within 0..200. */
    setViewInset(inset: any): any {
      if (inset < 0 || inset > 0xc8) {
        return;                             // eax not set: original returns caller's stale eax
      }
      this.viewInset = inset | 0;
      return this;
    }

    // Original: sub_405f86 at 0x405f86
    // __thiscall (ecx = this), 1 stack slot (ret 4). Setter of musicVolume (+0x350), accepted range 0..0xf.
    /** Sets the music volume (+0x350) if it is within 0..15. */
    setMusicVolume(volume: any): any {
      if (volume < 0 || volume >= 0x10) {
        return;                             // eax not set: original returns caller's stale eax
      }
      this.musicVolume = volume | 0;
      return this;
    }

    // Original: sub_405fa8 at 0x405fa8
    // __thiscall (ecx = this), 1 stack slot (ret 4). Setter of newGameOption (+0x14), accepted range 1..4.
    /** Sets the saved new-game slider option (+0x14) if it is within 1..4. */
    setNewGameOption(value: any): any {
      if (value <= 0 || value >= 5) {
        return;                             // eax not set: original returns caller's stale eax
      }
      this.newGameOption = value | 0;
      return this;
    }

    // Original: sub_41efb0 at 0x41efb0
    // __thiscall (ecx = this), plain ret. ax-only return: mov ax, word [this+0x410] (upper eax bits = upper
    // bits of `this`; no extension in the callee).
    /** Returns the 16-bit server port word at +0x410 (default 0x31d9). */
    getServerPort(): any {
      return this.serverPort;
    }

    // Original: sub_41efd0 at 0x41efd0
    // __thiscall (ecx = this), plain ret. Returns &this->hostAddress (+0x3c0) (char[0x50]).
    /** Returns the configured host address string buffer at +0x3c0. */
    getHostAddress(): any {
      return this.hostAddress;
    }

    // Original: sub_41f010 at 0x41f010
    // __thiscall (ecx = this), 1 stack slot (ret 4): arg2 = index. Returns dword [this+0x354+4*i] (i > 5 → i = 0).
    /** Returns comm tuning value index (0..5, >5 -> 0) from the int array at +0x354. */
    getCommSetting(index: any): any {
      let slot: any = index;
      if (!(slot <= 5)) {
        slot = 0;
      }
      if (slot === 5) {
        // CApp.md §4.1 overlap: i = 5 reads bytes +0x368..+0x36b (localAddress (+0x368)[0..3]) as a little-endian dword.
        return rd32(this.localAddress, 0);
      }
      // UNVERIFIED: a negative index reads before commSettings (+0x354) (fields +0x350, +0x34c, ...); ported literally as
      // arr[idx]. All known callers (0x41ce0e..0x41cfdb) pass constants 0..4.
      return this.commSettings[slot];
    }

    // Original: sub_4268d0 at 0x4268d0
    // __thiscall (ecx = this), plain ret. Getter of newGameOption (+0x14).
    /** Returns the saved new-game slider option at +0x14 (1..4). */
    getNewGameOption(): any {
      return this.newGameOption;
    }

    // Original: sub_436c50 at 0x436c50
    // __thiscall (ecx = this), plain ret. Returns &this->localAddress (+0x368) (char[0x50]).
    /** Returns the LOCAL address string buffer at +0x368. */
    getLocalAddress(): any {
      return this.localAddress;
    }

    // Original: sub_442170 at 0x442170
    // __thiscall (ecx = this), 1 stack slot (ret 4): arg2 = index. ax-only return: mov ax, word [this+2*i+0x412]
    // (upper eax bits = upper bits of the index; the callers @0x43f53d..0x43f576 use only ax via sub_472c6e).
    /** Returns the 16-bit usage counter at +0x412 for the given index (no bound check). */
    getUsageCounter(index: any): any {
      // UNVERIFIED: no bound check in the original; i >= 4 would read usageFlags (+0x41a) / beyond, i < 0 before the
      // array. Ported literally as arr[idx]. All known callers pass constants 0..3.
      return this.usageCounters[index];
    }

    // Original: sub_442190 at 0x442190
    // Getter of serverAddressCount (+0x33c) (count of initialised server-address rows, CApp.md §4). __thiscall (ecx = this),
    // no stack slots (plain ret 0x4421a3). _abi.json: params [ecx], returns eax.
    /** Returns the number of initialised server address rows (+0x33c). */
    getServerAddressCount(): any {
      // 32-bit load, no extension
      return this.serverAddressCount;
    }

    // Original: sub_4421b0 at 0x4421b0
    // Returns &this->serverAddresses (+0x1c)[s0] (char[0x50] row; no bound check). __thiscall (ecx = this), one stack slot
    // (ret 0x4 @0x4421c6). _abi.json: params [ecx, s0], returns eax.
    /** Returns the server address string row at the given index of the +0x1c table. */
    getServerAddress(index: any): any {
      // UNVERIFIED: the original performs no bound check; s0 outside 0..9 yields an address outside serverAddresses (+0x1c)
      // (past +0x33b or before +0x1c), which cannot be represented here; per §12b an unrepresentable pointer throws
      // instead of yielding undefined. Row count 10 = _layouts.json CAppConfig 0x1c "count": 10.
      if (index < 0 || index >= 10) throw new Error('sub_4421b0: row index ' + index + ' outside field_0x1c (UNVERIFIED)');
      return this.serverAddresses[index];
    }
}

function spill16Ref(loArr: any, loIdx: any, hiArr: any, hiIdx: any) {
  return {
    get: () => ((loArr[loIdx] & 0xffff) | (hiArr[hiIdx] << 16)) | 0,
    set: (v: any) => { loArr[loIdx] = v; hiArr[hiIdx] = v >> 16; },
  };
}

// Helper (not an original function): a pointer to the first dword of a local char buffer (little-endian,
// via mem.js rd32/wr32 per §12b). Used for the leftover strlen stack slot that sscanf @0x405bd1 receives as
// its 6th "%ld" pointer.
function bufDwordRef(buf: any) {
  return {
    get: () => rd32(buf, 0),
    set: (v: any) => { wr32(buf, 0, v); },
  };
}

