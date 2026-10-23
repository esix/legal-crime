// A network datagram: a 256-byte message payload in network byte order (a union per message type, kept as raw
// bytes), the payload length and a 16-byte peer address. A CRefItem with tag 0.
// The first payload word is the message type; build* methods fill in a message, read* methods check the length and
// type and copy the fields out through refs and byte buffers.
// Offsets in the comments (+0xa, ...) are object offsets: the payload starts at +0x8, so +N is payload[N - 8].
// htons/ntohs read only the low 16 bits of their argument, so a dword argument is passed as its 16-bit read.
// The version word is the high half of the int32 global G.data_476970; VERSION_STRING is the image address of the
// version string.
// strcpy into the payload or into the caller's buffers is unbounded in the original; an overflow past the end of a
// JS byte array cannot reproduce the corruption of neighbouring memory.
// Original: vtable 0x48d6b8, size 0x11c.
// <imports>
import { G } from "../runtime/globals.js";
import { highUint16, int16, rd16u, rd32, ult, wr16, wr32 } from "../runtime/mem.js";
import { Ordinal_WSOCK32_14, Ordinal_WSOCK32_15, Ordinal_WSOCK32_8, Ordinal_WSOCK32_9 } from "../runtime/win32.js";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete, memmove, memset, strcmp, strcpy, strlen, strncpy } from "./crt.js";
import { htonl, htons, ntohl, ntohs } from "./winsock.js";
// </imports>

// Image address of the version string (char* at 0x47696c).
const VERSION_STRING = 4680029;

// vtable 0x48d6b8
export class CDatagram extends CRefItem {
    // Original: sub_442140 at 0x442140
    // Deleting destructor.
    destroy(flags: any) {
        this.destructDatagram();
        if ((flags & 1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_43e618 at 0x43e618
    // Length 0, payload zeroed. Returns this.
    /** Constructor (CDatagram). */
    initDatagram(): any {
      this.initRefItem(0);
      setClass(this, CDatagram);
      this.payloadLength = 0;
      memset(this.payload, 0, 0x100);
      return this;
    }

    // Original: sub_43e650 at 0x43e650
    // Returns the CRefItem destructor's result.
    /** Destructor (CDatagram); does not free the object. */
    destructDatagram(): any {
      setClass(this, CDatagram);
      return this.destructRefItem();
    }

    // Original: sub_4191e0 at 0x4191e0
    // Returns the memmove result (the destination).
    /** Copies a 16-byte peer address (SOCKADDR_IN) into +0x10c. */
    setPeerAddress(sockAddr: any) {
      const result = memmove(this.peerAddress, sockAddr, 0x10);
      return result;
    }

    // Original: sub_41f040 at 0x41f040
    /** Returns ntohs of the payload type word, or -1 when the payload is empty. */
    getMessageType() {
      if (this.payloadLength === 0) {
        return -1;
      }
      // ntohs of the payload word +0x8
      const r = Ordinal_WSOCK32_15(rd16u(this.payload, 0));
      return r & 0xffff;
    }

    // Original: sub_43e670 at 0x43e670
    // Returns 1 when the message is type 0x7a/0x7b, length >= 0x1e, ntohl(+0x10) == gameId, the 16 name bytes (type
    // 0x7a: +0x16, type 0x7b: +0x18) compare equal to hostName and ntohs(type 0x7a: +0x26, 0x7b: +0x28) == port (low
    // word, signed); else 0.
    /** Returns 1 if a 0x7a/0x7b message carries the given game id, 16-byte host name and port. */
    matchesGameHostKey(gameId: any, hostName: any, port: any) {
      const nameBuf = new Uint8Array(0x10);                // char[0x10] local, fully written before use
      let value;
      if (this.payloadLength < 0x1e) {
        return 0;
      }
      value = this.getMessageType();
      if (value !== 0x7a) {
        value = this.getMessageType();
        if (value !== 0x7b) {
          return 0;
        }
      }
      value = this.getMessageType();
      if (value === 0x7a) {
        value = Ordinal_WSOCK32_14(rd32(this.payload, 8));
        if ((value | 0) !== (gameId | 0)) {
          return 0;
        }

        memmove(nameBuf, this.payload.subarray(0xe), 0x10);
        // UNVERIFIED: the 16-byte local has no guaranteed NUL; the original strcmp then reads the stack above it;
        // JS has no adjacent memory (cbyte throws there).
        value = strcmp(nameBuf, hostName);
        if (value !== 0) {
          return 0;
        }
        const t = int16(port);
        // ntohs of the payload word +0x26
        const msgPort = Ordinal_WSOCK32_15(rd16u(this.payload, 0x1e)) & 0xffff;
        if (t !== msgPort) {
          return 0;
        }
        return 1;
      }
      value = Ordinal_WSOCK32_14(rd32(this.payload, 8));
      if ((value | 0) !== (gameId | 0)) {
        return 0;
      }
      memmove(nameBuf, this.payload.subarray(0x10), 0x10);
      // UNVERIFIED: as above, strcmp can read past the 16-byte local in the original.
      value = strcmp(nameBuf, hostName);
      if (value !== 0) {
        return 0;
      }
      const t2 = int16(port);
      // ntohs of the payload word +0x28
      const msgPort2 = Ordinal_WSOCK32_15(rd16u(this.payload, 0x20)) & 0xffff;
      if (t2 === msgPort2) {
        return 1;
      }
      return 0;
    }

    // Original: sub_43e760 at 0x43e760
    /** Returns 1 if this is a type-8 message (len >= 0x5c) whose dword +0xa equals id. */
    isMsg08ForId(id: any) {
      if (this.payloadLength < 0x5c) {
        return 0;
      }
      let value = this.getMessageType();
      if (value !== 8) {
        return 0;
      }
      value = Ordinal_WSOCK32_14(rd32(this.payload, 2));
      if ((value | 0) === (id | 0)) {
        return 1;
      }
      return 0;
    }

    // Original: sub_43e7a0 at 0x43e7a0
    /** Builds a type-0x7e message holding one htonl dword; length 6. */
    buildMsg7e(value: any) {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, Ordinal_WSOCK32_9(0x7e));
      wr32(this.payload, 2, Ordinal_WSOCK32_8(value));
      this.payloadLength = 6;
      // the original returns no value
      return;
    }

    // Original: sub_43e7e0 at 0x43e7e0
    // The three dwords go to +0xe/+0x12/+0x16.
    /** Builds a type-0x80 message with the version word and three htonl dwords; length 0x12. */
    buildMsg80(value0: any, value1: any, value2: any) {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, Ordinal_WSOCK32_9(0x80));
      wr16(this.payload, 2, Ordinal_WSOCK32_9(0));
      // version word
      wr16(this.payload, 4, Ordinal_WSOCK32_9(highUint16(G.data_476970)));
      wr32(this.payload, 6, Ordinal_WSOCK32_8(value0));
      wr32(this.payload, 0xa, Ordinal_WSOCK32_8(value1));
      wr32(this.payload, 0xe, Ordinal_WSOCK32_8(value2));
      this.payloadLength = 0x12;
      // the original returns no value
      return;
    }

    // Original: sub_43e9e6 at 0x43e9e6
    // playerId → +0xa, value → +0x12, playerName → +0x16 (terminator forced at +0x29), locationName → +0x2a
    // (terminator forced at +0x33). Length = strlen(+0x2a) + 0x22, also returned.
    /** Builds a type-0x3e message with id, value, player name and location; returns length. */
    buildMsg3ePlayerInfo(playerId: any, value: any, playerName: any, locationName: any) {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, Ordinal_WSOCK32_9(0x3e));
      wr32(this.payload, 2, Ordinal_WSOCK32_8(playerId));
      wr32(this.payload, 6, Ordinal_WSOCK32_8(0));
      wr32(this.payload, 0xa, Ordinal_WSOCK32_8(value));
      // UNVERIFIED: the original can overflow the payload (into +0x108 and beyond) here.
      strcpy(this.payload.subarray(0xe), playerName);
      this.payload[0x21] = 0;
      const locationDst = this.payload.subarray(0x22);
      // UNVERIFIED: the original can overflow the payload here.
      strcpy(locationDst, locationName);
      this.payload[0x2b] = 0;
      const msgLength = (strlen(locationDst) + 0x22) | 0;
      this.payloadLength = msgLength;
      return msgLength;
    }

    // Original: sub_43ea68 at 0x43ea68
    /** Builds an empty type-0x102 message; length 2. */
    buildMsg102() {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, Ordinal_WSOCK32_9(0x102));
      this.payloadLength = 2;
      // the original returns no value
      return;
    }

    // Original: sub_43eaa0 at 0x43eaa0
    /** Builds a type-0x40 message holding one htonl dword; length 6. */
    buildMsg40(playerId: any) {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, Ordinal_WSOCK32_9(0x40));
      wr32(this.payload, 2, Ordinal_WSOCK32_8(playerId));
      this.payloadLength = 6;
      // the original returns no value
      return;
    }

    // Original: sub_43eae0 at 0x43eae0
    // playerId → +0xa, value → +0x12, playerName → +0x16 (terminator forced at +0x29), locationName → +0x2a
    // (terminator at +0x33), text → +0x34 (terminator at +0x83). Length = strlen(+0x34) + 0x2c, also returned.
    /** Builds a type-0x3f message with id, value, player name, location and text; returns length. */
    buildMsg3fPlayerInfo(playerId: any, value: any, playerName: any, locationName: any, text: any) {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, Ordinal_WSOCK32_9(0x3f));
      wr32(this.payload, 2, Ordinal_WSOCK32_8(playerId));
      wr32(this.payload, 6, Ordinal_WSOCK32_8(0));
      wr32(this.payload, 0xa, Ordinal_WSOCK32_8(value));
      // UNVERIFIED: the original can overflow the payload here.
      strcpy(this.payload.subarray(0xe), playerName);
      this.payload[0x21] = 0;
      // UNVERIFIED: the original can overflow the payload here.
      strcpy(this.payload.subarray(0x22), locationName);
      this.payload[0x2b] = 0;
      const textDst = this.payload.subarray(0x2c);
      // UNVERIFIED: the original can overflow the payload here.
      strcpy(textDst, text);
      this.payload[0x7b] = 0;
      const msgLength = (strlen(textDst) + 0x2c) | 0;
      this.payloadLength = msgLength;
      return msgLength;
    }

    // Original: sub_43eb75 at 0x43eb75
    /** Builds an empty type-0x104 message; length 2. */
    buildMsg104() {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, Ordinal_WSOCK32_9(0x104));
      this.payloadLength = 2;
      // the original returns no value
      return;
    }

    // Original: sub_43ebb0 at 0x43ebb0
    /** Builds a type-0x18 message holding two htonl dwords; length 0xa. */
    buildMsg18(value0: any, value1: any) {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, Ordinal_WSOCK32_9(0x18));
      wr32(this.payload, 2, Ordinal_WSOCK32_8(value0));
      wr32(this.payload, 6, Ordinal_WSOCK32_8(value1));
      this.payloadLength = 0xa;
      // the original returns no value
      return;
    }

    // Original: sub_43ec00 at 0x43ec00
    /** Builds a type-0x85 message with the version word and one htonl dword; length 0xa. */
    buildMsg85(value: any) {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, Ordinal_WSOCK32_9(0x85));
      wr16(this.payload, 2, Ordinal_WSOCK32_9(0));
      // version word
      wr16(this.payload, 4, Ordinal_WSOCK32_9(highUint16(G.data_476970)));
      wr32(this.payload, 6, Ordinal_WSOCK32_8(value));
      this.payloadLength = 0xa;
      // the original returns no value
      return;
    }

    // Original: sub_43ec60 at 0x43ec60
    /** Builds a type-0x66 message holding one htons word at +0xc; length 6. */
    buildMsg66(word: any) {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, Ordinal_WSOCK32_9(0x66));
      wr16(this.payload, 2, Ordinal_WSOCK32_9(0));
      wr16(this.payload, 4, Ordinal_WSOCK32_9(word));
      this.payloadLength = 6;
      // the original returns no value
      return;
    }

    // Original: sub_43ed00 at 0x43ed00
    // word → +0xa (htons), value → +0xc (htonl).
    /** Builds a type-0x17 message with one htons word and one htonl dword; length 8. */
    buildMsg17(word: any, value: any) {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, Ordinal_WSOCK32_9(0x17));
      wr16(this.payload, 2, Ordinal_WSOCK32_9(word));
      wr32(this.payload, 4, Ordinal_WSOCK32_8(value));
      this.payloadLength = 8;
      // the original returns no value
      return;
    }

    // Original: sub_43ed50 at 0x43ed50
    // playerId → +0xa, playerName → +0x12 (terminator forced at +0x25), locationName → +0x26 (terminator forced at
    // +0x2f). Length = strlen(+0x26) + 0x1e, also returned.
    /** Builds a type-0x3c message with id, player name and location; returns length. */
    buildMsg3cPlayerInfo(playerId: any, playerName: any, locationName: any) {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, Ordinal_WSOCK32_9(0x3c));
      wr32(this.payload, 2, Ordinal_WSOCK32_8(playerId));
      wr32(this.payload, 6, Ordinal_WSOCK32_8(0));
      // UNVERIFIED: the original can overflow the payload here.
      strcpy(this.payload.subarray(0xa), playerName);
      this.payload[0x1d] = 0;
      const locationDst = this.payload.subarray(0x1e);
      // UNVERIFIED: the original can overflow the payload here.
      strcpy(locationDst, locationName);
      this.payload[0x27] = 0;
      const msgLength = (strlen(locationDst) + 0x1e) | 0;
      this.payloadLength = msgLength;
      return msgLength;
    }

    // Original: sub_43edc7 at 0x43edc7
    /** Builds a type-1 message holding two htonl dwords; length 0xa. */
    buildMsg01(value0: any, value1: any) {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, htons(1));
      wr32(this.payload, 2, htonl(value0));
      wr32(this.payload, 6, htonl(value1));
      this.payloadLength = 0xa;
      return; // the original returns no value
    }

    // Original: sub_43ee10 at 0x43ee10
    /** Builds a type-0x3d message with dwords (id, 0, value); length 0xe. */
    buildMsg3d(playerId: any, value: any) {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, htons(0x3d));
      wr32(this.payload, 2, htonl(playerId));
      wr32(this.payload, 6, htonl(0));
      wr32(this.payload, 0xa, htonl(value));
      this.payloadLength = 0xe;
      return; // the original returns no value
    }

    // Original: sub_43ee63 at 0x43ee63
    // Layout: htonl 0, htons 0, htonl gameId/value0/value1, htons version word, string-table string (0xb, 0),
    // playerName, htons word0/word1, locationName, htons word2, the version string, longText (max 0x36 chars) and
    // shortText (max 0x26 chars). Length = strlen(copied shortText) + 0xa5.
    /** Builds a type-0x7d game announcement (ids, names, version, texts); returns length. */
    buildMsg7dGameAnnounce(gameId: any, value0: any, value1: any, playerName: any, word0: any, word1: any, locationName: any, word2: any, longText: any, shortText: any) {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, htons(0x7d));
      wr32(this.payload, 2, htonl(0));
      wr16(this.payload, 6, htons(0));
      wr32(this.payload, 8, htonl(gameId));
      wr32(this.payload, 0xc, htonl(value0));
      wr32(this.payload, 0x10, htonl(value1));
      // version word
      wr16(this.payload, 0x14, htons(highUint16(G.data_476970)));
      const title = G.data_4a0cc0.getString(0xb, 0);
      // UNVERIFIED: the original can overflow the payload here (unbounded strcpy)
      strcpy(this.payload.subarray(0x16), title);
      // UNVERIFIED: the original can overflow the payload here (unbounded strcpy)
      strcpy(this.payload.subarray(0x3e), playerName);
      this.payload[0x51] = 0;
      wr16(this.payload, 0x52, htons(word0));
      wr16(this.payload, 0x54, htons(word1));
      // UNVERIFIED: the original can overflow the payload here (unbounded strcpy)
      strcpy(this.payload.subarray(0x56), locationName);
      this.payload[0x5f] = 0;
      wr16(this.payload, 0x60, htons(word2));
      strcpy(this.payload.subarray(0x62), VERSION_STRING);
      this.payload[0x6b] = 0;
      let len = strlen(longText);
      const maxLongLen = 0x36;
      if ((len >>> 0) > (maxLongLen)) {
        strncpy(this.payload.subarray(0x6c), longText, maxLongLen);
        this.payload[0xa2] = 0;
      } else {
        strcpy(this.payload.subarray(0x6c), longText);
      }
      len = strlen(shortText);
      if ((len >>> 0) > 0x26) {
        strncpy(this.payload.subarray(0xa3), shortText, 0x26);
        this.payload[0xc9] = 0;
      } else {
        strcpy(this.payload.subarray(0xa3), shortText);
      }
      len = (strlen(this.payload.subarray(0xa3)) + 0xa5) | 0;
      this.payloadLength = len;
      return len;
    }

    // Original: sub_43efd4 at 0x43efd4
    /** Builds a type-0x79 message with a zero dword and one htons word; length 8. */
    buildMsg79(word: any) {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, htons(0x79));
      wr32(this.payload, 2, htonl(0));
      wr16(this.payload, 6, htons(word));
      this.payloadLength = 8;
      return; // the original returns no value
    }

    // Original: sub_43f020 at 0x43f020
    // Layout: htonl 0, htons 0, htonl gameId/value0/value1, htons (version word + 1), extraText, htons extraWord,
    // string-table string (0xb, 0), playerName, htons word0/word1, locationName, htons word2, the version string,
    // longText (max 0x36 chars) and shortText (max 0x26 chars). Length = strlen(copied shortText) + 0xb7.
    /** Builds a type-0x7f game announcement (0x7d fields plus extra string/word); returns length. */
    buildMsg7fGameAnnounce(gameId: any, value0: any, value1: any, playerName: any, word0: any, word1: any, locationName: any, word2: any, longText: any, shortText: any, extraText: any, extraWord: any) {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, htons(0x7f));
      wr32(this.payload, 2, htonl(0));
      wr16(this.payload, 6, htons(0));
      wr32(this.payload, 8, htonl(gameId));
      wr32(this.payload, 0xc, htonl(value0));
      wr32(this.payload, 0x10, htonl(value1));
      // The original computes only the low 16 bits of this argument; the upper bits are whatever the htonl import
      // left in the register. htons reads only the low 16 bits, so the 16-bit value is passed.
      // UNVERIFIED: the stale upper bits are not reproduced.
      const cx = (highUint16(G.data_476970) + 1) & 0xffff;
      wr16(this.payload, 0x14, htons(cx));
      // UNVERIFIED: the original can overflow the payload here (unbounded strcpy)
      strcpy(this.payload.subarray(0x16), extraText);
      wr16(this.payload, 0x26, htons(extraWord));
      const title = G.data_4a0cc0.getString(0xb, 0);
      // UNVERIFIED: the original can overflow the payload here (unbounded strcpy)
      strcpy(this.payload.subarray(0x28), title);
      // UNVERIFIED: the original can overflow the payload here (unbounded strcpy)
      strcpy(this.payload.subarray(0x50), playerName);
      this.payload[0x63] = 0;
      wr16(this.payload, 0x64, htons(word0));
      wr16(this.payload, 0x66, htons(word1));
      // UNVERIFIED: the original can overflow the payload here (unbounded strcpy)
      strcpy(this.payload.subarray(0x68), locationName);
      this.payload[0x71] = 0;
      wr16(this.payload, 0x72, htons(word2));
      strcpy(this.payload.subarray(0x74), VERSION_STRING);
      this.payload[0x7d] = 0;
      let len = strlen(longText);
      const maxLongLen = 0x36;
      if ((len >>> 0) > (maxLongLen)) {
        strncpy(this.payload.subarray(0x7e), longText, maxLongLen);
        this.payload[0xb4] = 0;
      } else {
        strcpy(this.payload.subarray(0x7e), longText);
      }
      len = strlen(shortText);
      if ((len >>> 0) > 0x26) {
        strncpy(this.payload.subarray(0xb5), shortText, 0x26);
        this.payload[0xdb] = 0;
      } else {
        strcpy(this.payload.subarray(0xb5), shortText);
      }
      len = (strlen(this.payload.subarray(0xb5)) + 0xb7) | 0;
      this.payloadLength = len;
      return len;
    }

    // Original: sub_43f2f4 at 0x43f2f4
    /** Builds an empty type-0x101 message; length 2. */
    buildMsg101() {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, htons(0x101));
      this.payloadLength = 2;
      return; // the original returns no value
    }

    // Original: sub_43f328 at 0x43f328
    // Layout: htonl 0, htons 0, htonl value0/value1.
    /** Builds a type-0x7b message with two htonl dwords; length 0x22. */
    buildMsg7b(value0: any, value1: any) {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, htons(0x7b));
      wr32(this.payload, 2, htonl(0));
      wr16(this.payload, 6, htons(0));
      wr32(this.payload, 8, htonl(value0));
      wr32(this.payload, 0xc, htonl(value1));
      this.payloadLength = 0x22;
      return; // the original returns no value
    }

    // Original: sub_43f386 at 0x43f386
    // Layout: htonl 0, htons version word, htonl value0/value1, htons 0, playerName, locationName, htons 1.
    /** Builds a type-0x78 message with version, two dwords, player name and location; length 0x32. */
    buildMsg78(value0: any, value1: any, playerName: any, locationName: any) {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, htons(0x78));
      wr32(this.payload, 2, htonl(0));
      // version word
      wr16(this.payload, 6, htons(highUint16(G.data_476970)));
      wr32(this.payload, 8, htonl(value0));
      wr32(this.payload, 0xc, htonl(value1));
      wr16(this.payload, 0x10, htons(0));
      // UNVERIFIED: the original can overflow the payload here (unbounded strcpy)
      strcpy(this.payload.subarray(0x12), playerName);
      this.payload[0x25] = 0;
      // UNVERIFIED: the original can overflow the payload here (unbounded strcpy)
      strcpy(this.payload.subarray(0x26), locationName);
      this.payload[0x2f] = 0;
      wr16(this.payload, 0x30, htons(1));
      this.payloadLength = 0x32;
      return; // the original returns no value
    }

    // Original: sub_43f420 at 0x43f420
    /** Builds a type-0x64 message holding htons word 1; length 4. */
    buildMsg64() {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, htons(0x64));
      wr16(this.payload, 2, htons(1));
      this.payloadLength = 4;
      return; // the original returns no value
    }

    // Original: sub_43f460 at 0x43f460
    /** Builds a type-0x100 message holding one htons word; length 4. */
    buildMsg100(word: any) {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, htons(0x100));
      wr16(this.payload, 2, htons(word));
      this.payloadLength = 4;
      return; // the original returns no value
    }

    // Original: sub_43f4f0 at 0x43f4f0
    // Layout: htons 0, version word, the four config usage counters, and the low word of G.data_476970.
    /** Builds a type-0x28 message with version and four words from the app's object; length 0x10. */
    buildMsg28() {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, htons(0x28));
      wr16(this.payload, 2, htons(0));
      // version word
      wr16(this.payload, 4, htons(highUint16(G.data_476970)));
      const config = G.data_477994.getConfig();
      wr16(this.payload, 6, htons(config.getUsageCounter(0)));
      wr16(this.payload, 8, htons(config.getUsageCounter(1)));
      wr16(this.payload, 0xa, htons(config.getUsageCounter(2)));
      wr16(this.payload, 0xc, htons(config.getUsageCounter(3)));
      // the whole int32 is passed; htons uses its low 16 bits.
      wr16(this.payload, 0xe, htons(G.data_476970));
      this.payloadLength = 0x10;
      return; // the original returns no value
    }

    // Original: sub_43f5a5 at 0x43f5a5
    // Copies min(length, 0x100) bytes (signed compare) and stores length unclamped as the payload length.
    // Returns the memmove result (the destination).
    /** Clears the payload, copies up to 0x100 source bytes and stores the length. */
    loadRawPayload(srcBytes: any, length: any) {
      const dst = this.payload;
      memset(dst, 0, 0x100);
      let copyLen = 0x100;
      if (!((length | 0) > copyLen)) {
        copyLen = length;
      }
      const result = memmove(dst, srcBytes, copyLen);
      this.payloadLength = length | 0;
      return result;
    }

    // Original: sub_43f5f0 at 0x43f5f0
    // Requires length >= 5; copies length-2 bytes and terminates them.
    /** Reads a type-0xb message's bytes after the type word into outText; returns 1 or 0. */
    readMsg0bText(outText: any) {
      if (this.payloadLength < 5 || this.getMessageType() !== 0xb) {
        return 0;
      }
      memmove(outText, this.payload.subarray(2), (this.payloadLength + -2) | 0);
      outText[(this.payloadLength - 2) | 0] = 0;
      return 1;
    }

    // Original: sub_43f643 at 0x43f643
    // Requires length >= 0xa: two ntohl dwords, a 0x14-byte block (terminated at [0x13]) and the remaining
    // length-0x1e bytes (terminated).
    /** Reads a type-0x3e message: two dwords, a 20-byte name and trailing text; returns 1 or 0. */
    readMsg3ePlayerInfo(outPlayerId: any, outValue: any, outName: any, outText: any) {
      if (this.payloadLength < 0xa || this.getMessageType() !== 0x3e) {
        return 0;
      }
      outPlayerId.set(ntohl(rd32(this.payload, 2)));
      outValue.set(ntohl(rd32(this.payload, 6)));
      memmove(outName, this.payload.subarray(0xa), 0x14);
      outName[0x13] = 0;
      memmove(outText, this.payload.subarray(0x1e), (this.payloadLength + -0x1e) | 0);
      // UNVERIFIED: a length in 0xa..0x1d gives a negative index (byte before outText) and a huge memmove count;
      // ported literally.
      outText[(this.payloadLength - 0x1e) | 0] = 0;
      return 1;
    }

    // Original: sub_43f6c6 at 0x43f6c6
    // Requires length >= 0xb.
    /** Reads a type-0x15 message: one word and two dwords; returns 1 or 0. */
    readMsg15(outWord: any, outValue0: any, outValue1: any) {
      if (this.payloadLength < 0xb || this.getMessageType() !== 0x15) {
        return 0;
      }
      // ntohs reads only the low 16 bits, so the word +0xa is read.
      outWord.set(ntohs(rd16u(this.payload, 2)) & 0xffff);
      outValue0.set(ntohl(rd32(this.payload, 4)));
      outValue1.set(ntohl(rd32(this.payload, 8)));
      return 1;
    }

    // Original: sub_43f720 at 0x43f720
    // Requires length >= 8.
    /** Reads a type-0x86 message: one word and one dword; returns 1 or 0. */
    readMsg86(outWord: any, outValue: any) {
      if (this.payloadLength < 8 || this.getMessageType() !== 0x86) {
        return 0;
      }
      // ntohs reads only the low 16 bits, so the word +0xa is read.
      outWord.set(ntohs(rd16u(this.payload, 2)) & 0xffff);
      outValue.set(ntohl(rd32(this.payload, 4)));
      return 1;
    }

    // Original: sub_43f770 at 0x43f770
    // Requires length >= 6.
    /** Reads a type-0x40 message's dword; returns 1 or 0. */
    readMsg40(outPlayerId: any) {
      if (this.payloadLength < 6 || this.getMessageType() !== 0x40) {
        return 0;
      }
      outPlayerId.set(ntohl(rd32(this.payload, 2)));
      return 1;
    }

    // Original: sub_43f7b0 at 0x43f7b0
    // Requires length >= 0x1e. The three strings are terminated at [0x13], [9] and [0x4f].
    /** Reads a type-0x3f message: two dwords and three strings; returns 1 or 0. */
    readMsg3fPlayerInfo(outPlayerId: any, outValue: any, outName: any, outLocation: any, outText: any) {
      if (this.payloadLength < 0x1e || this.getMessageType() !== 0x3f) {
        return 0;
      }
      outPlayerId.set(ntohl(rd32(this.payload, 2)));
      outValue.set(ntohl(rd32(this.payload, 6)));
      // UNVERIFIED: the original can overflow outName here (unbounded strcpy from received data)
      strcpy(outName, this.payload.subarray(0xa));
      outName[0x13] = 0;
      // UNVERIFIED: the original can overflow outLocation here (unbounded strcpy from received data)
      strcpy(outLocation, this.payload.subarray(0x1e));
      outLocation[9] = 0;
      // UNVERIFIED: the original can overflow outText here (unbounded strcpy from received data)
      strcpy(outText, this.payload.subarray(0x28));
      outText[0x4f] = 0;
      return 1;
    }

    // Original: sub_43f833 at 0x43f833
    /** Reads two strings and a word from a type-0x7a message with sub-word 1; returns 1 or 0. */
    readMsg7aTexts(outText26: any, outWord: any, outText50: any) {
      const buf = this.payload;                                  // payload +0x8..+0x107
      if (this.payloadLength < 0x4a) return 0;
      if ((this.getMessageType() | 0) !== 0x7a) return 0;
      if ((Ordinal_WSOCK32_15(rd16u(buf, 0xe - 8)) & 0xffff) !== 1) return 0;
      memmove(outText26, buf.subarray(0x28 - 8), 0x26);
      outText26[0x25] = 0;
      outWord.set(int16(Ordinal_WSOCK32_15(rd16u(buf, 0x50 - 8))));
      memmove(outText50, buf.subarray(0x52 - 8), 0x50);
      outText50[0x4f] = 0;
      return 1;
    }

    // Original: sub_43f8b0 at 0x43f8b0
    /** Reads port and 16-byte host name from a type-0x7a message with sub-word 1; returns 1/0. */
    readMsg7aHostPort(outPort: any, outHostName: any) {
      const buf = this.payload;
      if (this.payloadLength < 0x4a) return 0;
      if ((this.getMessageType() | 0) !== 0x7a) return 0;
      if ((Ordinal_WSOCK32_15(rd16u(buf, 0xe - 8)) & 0xffff) !== 1) return 0;
      memmove(outHostName, buf.subarray(0x16 - 8), 0x10);
      outHostName[0xf] = 0;
      outPort.set(int16(Ordinal_WSOCK32_15(rd16u(buf, 0x26 - 8))));
      return 1;
    }

    // Original: sub_43f910 at 0x43f910
    // No direct call site.
    /** Reads a type-8 record (sub-word 0): id, words and five strings; returns 1 or 0. */
    readMsg08Record(outId: any, outWord0: any, outText0: any, outWord1: any, outWord2: any, outText1: any, outText2: any, outWord3: any, outText3: any, outText4: any) {
      const buf = this.payload;
      if (this.payloadLength < 0x62) return 0;
      if ((this.getMessageType() | 0) !== 8) return 0;
      if ((Ordinal_WSOCK32_15(rd16u(buf, 0x30 - 8)) & 0xffff) !== 0) return 0;
      outId.set(Ordinal_WSOCK32_14(rd32(buf, 0xa - 8)) | 0);
      outWord0.set(int16(Ordinal_WSOCK32_15(rd16u(buf, 0xe - 8))));
      // UNVERIFIED: the original can overflow the text out-params here (unbounded strcpy from the payload).
      strcpy(outText0, buf.subarray(0x10 - 8));
      outWord1.set(int16(Ordinal_WSOCK32_15(rd16u(buf, 0x24 - 8))));
      outWord2.set(int16(Ordinal_WSOCK32_15(rd16u(buf, 0x26 - 8))));
      strcpy(outText1, buf.subarray(0x28 - 8));
      strcpy(outText2, buf.subarray(0x34 - 8));
      outWord3.set(int16(Ordinal_WSOCK32_15(rd16u(buf, 0x3e - 8))));
      strcpy(outText3, buf.subarray(0x40 - 8));
      strcpy(outText4, buf.subarray(0x68 - 8));
      return 1;
    }

    // Original: sub_43f9d0 at 0x43f9d0
    // No direct call site.
    /** Reads a type-7 message word, plus a second word when the flag dword is 1; returns 1/0. */
    readMsg07Words(outWord: any, outOptionalWord: any) {
      const buf = this.payload;
      outOptionalWord.set(0);
      if (this.payloadLength < 8) return 0;
      if ((this.getMessageType() | 0) !== 7) return 0;
      outWord.set(int16(Ordinal_WSOCK32_15(rd16u(buf, 0xa - 8))));
      if ((Ordinal_WSOCK32_14(rd32(buf, 0xc - 8)) | 0) === 1) {
        outOptionalWord.set(int16(Ordinal_WSOCK32_15(rd16u(buf, 0x10 - 8))));
      }
      return 1;
    }

    // Original: sub_43fa30 at 0x43fa30
    // No direct call site.
    /** Reads the word at +0x30 of a type-8 message; returns 1 or 0. */
    readMsg08Word(outWord: any) {
      const buf = this.payload;
      if (this.payloadLength < 0x2a) return 0;
      if ((this.getMessageType() | 0) !== 8) return 0;
      outWord.set(int16(Ordinal_WSOCK32_15(rd16u(buf, 0x30 - 8))));
      return 1;
    }

    // Original: sub_43fa70 at 0x43fa70
    /** Reads the word of a type-0x16 message; returns 1 or 0. */
    readMsg16Word(outWord: any) {
      const buf = this.payload;
      if (this.payloadLength < 4) return 0;
      if ((this.getMessageType() | 0) !== 0x16) return 0;
      outWord.set(int16(Ordinal_WSOCK32_15(rd16u(buf, 0xa - 8))));
      return 1;
    }

    // Original: sub_43fab0 at 0x43fab0
    /** Reads a type-6 message's string and optional word (default 0x2a08); returns 1 or 0. */
    readMsg06TextAndPort(outText: any, outPort: any) {
      const buf = this.payload;
      if (this.payloadLength < 6) return 0;
      if ((this.getMessageType() | 0) !== 6) return 0;
      // UNVERIFIED: the original can overflow outText here (unbounded strcpy from the payload).
      strcpy(outText, buf.subarray(0xa - 8));
      outPort.set(0x2a08);
      if (this.payloadLength > 0x14) {
        outPort.set(int16(Ordinal_WSOCK32_15(rd16u(buf, 0x1b - 8))));
      }
      return 1;
    }

    // Original: sub_43fb12 at 0x43fb12
    // Writes 0x11 bytes to outText.
    /** Reads a type-0x2b message: 16-char string and a word; returns 1 or 0. */
    readMsg2b(outText: any, outWord: any) {
      const buf = this.payload;
      if (this.payloadLength < 0x14) return 0;
      if ((this.getMessageType() | 0) !== 0x2b) return 0;
      strncpy(outText, buf.subarray(0xa - 8), 0x10);
      outText[0x10] = 0;
      outWord.set(Ordinal_WSOCK32_15(rd16u(buf, 0x1b - 8)) & 0xffff);
      return 1;
    }

    // Original: sub_43fb68 at 0x43fb68
    // Writes 0x32 bytes to outText49 and 0x11 bytes to outText16.
    /** Reads a type-0x2a message: two strings and a word; returns 1 or 0. */
    readMsg2a(outText49: any, outText16: any, outWord: any) {
      const buf = this.payload;
      if (this.payloadLength < 0x46) return 0;
      if ((this.getMessageType() | 0) !== 0x2a) return 0;
      strncpy(outText49, buf.subarray(0xa - 8), 0x31);
      outText49[0x31] = 0;
      strncpy(outText16, buf.subarray(0x3c - 8), 0x10);
      outText16[0x10] = 0;
      outWord.set(Ordinal_WSOCK32_15(rd16u(buf, 0x4d - 8)) & 0xffff);
      return 1;
    }

    // Original: sub_43fbd4 at 0x43fbd4
    /** Reads a type-0x79 message: one word and one dword; returns 1 or 0. */
    readMsg79(outWord: any, outValue: any) {
      const buf = this.payload;
      if (this.payloadLength < 0xc) return 0;
      if ((this.getMessageType() | 0) !== 0x79) return 0;
      outWord.set(int16(Ordinal_WSOCK32_15(rd16u(buf, 0xe - 8))));
      outValue.set(Ordinal_WSOCK32_14(rd32(buf, 0x10 - 8)) | 0);
      return 1;
    }

    // Original: sub_43fc20 at 0x43fc20
    // No direct call site.
    /** Reads a type-5 message's two dwords (+0xe then +0xa); returns 1 or 0. */
    readMsg05(outValueE: any, outValueA: any) {
      const buf = this.payload;
      if (this.payloadLength < 0xa) return 0;
      if ((this.getMessageType() | 0) !== 5) return 0;
      outValueE.set(Ordinal_WSOCK32_14(rd32(buf, 0xe - 8)) | 0);
      outValueA.set(Ordinal_WSOCK32_14(rd32(buf, 0xa - 8)) | 0);
      return 1;
    }

    // Original: sub_43fc66 at 0x43fc66
    /** Reads a full type-0x7a game record into thirteen out-params; returns 1 or 0. */
    readMsg7aGameRecord(outGameId: any, outWord0: any, outHostName: any, outPort: any, outText40: any, outPlayerName: any, outWord1: any, outWord2: any, outLocation: any, outWord3: any, outText10: any, outDescription: any, outComment: any) {
      const buf = this.payload;
      if (this.payloadLength < 0x79) return 0;
      if ((this.getMessageType() | 0) !== 0x7a) return 0;
      outGameId.set(Ordinal_WSOCK32_14(rd32(buf, 0x10 - 8)) | 0);
      outWord0.set(int16(Ordinal_WSOCK32_15(rd16u(buf, 0x14 - 8))));
      memmove(outHostName, buf.subarray(0x16 - 8), 0x10);
      outHostName[0xf] = 0;
      outPort.set(int16(Ordinal_WSOCK32_15(rd16u(buf, 0x26 - 8))));
      memmove(outText40, buf.subarray(0x28 - 8), 0x28);
      outText40[0x27] = 0;
      memmove(outPlayerName, buf.subarray(0x50 - 8), 0x14);
      outPlayerName[0x13] = 0;
      outWord1.set(int16(Ordinal_WSOCK32_15(rd16u(buf, 0x64 - 8))));
      outWord2.set(int16(Ordinal_WSOCK32_15(rd16u(buf, 0x66 - 8))));
      memmove(outLocation, buf.subarray(0x68 - 8), 0xa);
      outLocation[9] = 0;
      outWord3.set(int16(Ordinal_WSOCK32_15(rd16u(buf, 0x72 - 8))));
      // UNVERIFIED: the original can overflow outText10 here (unbounded strcpy from the payload).
      strcpy(outText10, buf.subarray(0x74 - 8));
      outText10[9] = 0;
      // UNVERIFIED: the original can overflow outDescription here (unbounded strcpy from the payload).
      strcpy(outDescription, buf.subarray(0x7e - 8));
      outDescription[0x35] = 0;
      memmove(outComment, buf.subarray(0xb5 - 8), 0x27);
      outComment[0x27] = 0;
      if (ult(strlen(outComment), 1)) {
        strcpy(outComment, outText40);
      }
      return 1;
    }

    // Original: sub_43fd95 at 0x43fd95
    /** Reads the word at +0xe of a type-0x7a/0x7b message; returns 1 or 0. */
    readMsg7aOr7bSubWord(outWord: any) {
      const buf = this.payload;
      if (this.payloadLength < 8) return 0;
      if ((this.getMessageType() | 0) !== 0x7a && (this.getMessageType() | 0) !== 0x7b) return 0;
      outWord.set(int16(Ordinal_WSOCK32_15(rd16u(buf, 0xe - 8))));
      return 1;
    }

    // Original: sub_43fde0 at 0x43fde0
    /** Reads game id, 16-byte host name and port from a type-0x7b message; returns 1 or 0. */
    readMsg7bHostKey(outGameId: any, outHostName: any, outPort: any) {
      const buf = this.payload;
      if (this.payloadLength < 0x22) return 0;
      if ((this.getMessageType() | 0) !== 0x7b) return 0;
      outGameId.set(Ordinal_WSOCK32_14(rd32(buf, 0x10 - 8)) | 0);
      memmove(outHostName, buf.subarray(0x18 - 8), 0x10);
      outHostName[0xf] = 0;
      outPort.set(int16(Ordinal_WSOCK32_15(rd16u(buf, 0x28 - 8))));
      return 1;
    }

    // Original: sub_43fe40 at 0x43fe40
    /** Reads the dword at +0xa of a message typed 0x78..0x7f; returns 1 or 0. */
    readMsg78to7fDword(outValue: any) {
      const buf = this.payload;
      if (this.payloadLength < 6) return 0;
      if ((this.getMessageType() | 0) < 0x78) return 0;
      if ((this.getMessageType() | 0) > 0x7f) return 0;
      outValue.set(Ordinal_WSOCK32_14(rd32(buf, 0xa - 8)) | 0);
      return 1;
    }

    // Original: sub_43fe85 at 0x43fe85
    /** Reads a type-0x7c message's two dwords; returns 1 or 0. */
    readMsg7c(outValue0: any, outValue1: any) {
      const buf = this.payload;
      if (this.payloadLength < 0x10) return 0;
      if ((this.getMessageType() | 0) !== 0x7c) return 0;
      outValue0.set(Ordinal_WSOCK32_14(rd32(buf, 0x10 - 8)) | 0);
      outValue1.set(Ordinal_WSOCK32_14(rd32(buf, 0x14 - 8)) | 0);
      return 1;
    }

    // Original: sub_43fed0 at 0x43fed0
    /** Reads a type-0x65 message's two words; returns 1 or 0. */
    readMsg65Words(outWord0: any, outWord1: any) {
      const buf = this.payload;
      if (this.payloadLength < 6) return 0;
      if ((this.getMessageType() | 0) !== 0x65) return 0;
      outWord0.set(int16(Ordinal_WSOCK32_15(rd16u(buf, 0xa - 8))));
      outWord1.set(int16(Ordinal_WSOCK32_15(rd16u(buf, 0xc - 8))));
      return 1;
    }

    // Original: sub_43ff18 at 0x43ff18
    /** Reads the word of a type-0x100 message; returns 1 or 0. */
    readMsg100Word(outWord: any) {
      const buf = this.payload;
      if (this.payloadLength < 4) return 0;
      if ((this.getMessageType() | 0) !== 0x100) return 0;
      outWord.set(int16(Ordinal_WSOCK32_15(rd16u(buf, 0xa - 8))));
      return 1;
    }

    // Original: sub_43ff54 at 0x43ff54
    // Requires length >= 4.
    /** Reads the dword at +0xa of a message typed 0x3c..0x40; returns 1 or 0. */
    readMsg3cTo40PlayerId(outPlayerId: any) {
      if (this.payloadLength < 4) {
        return 0;
      }
      let value = this.getMessageType();
      if (value < 0x3c) {
        return 0;
      }
      value = this.getMessageType();
      if (value > 0x40) {
        return 0;
      }
      value = Ordinal_WSOCK32_14(rd32(this.payload, 2));
      outPlayerId.set(value);
      return 1;
    }

    // Original: sub_43ffa0 at 0x43ffa0
    // Requires length >= 0xa. Stores ntohl(+0xa) and ntohl(+0xe).
    /** Reads a type-0x29 message's two dwords; returns 1 or 0. */
    readMsg29(outValue0: any, outValue1: any) {
      if (this.payloadLength < 0xa) {
        return 0;
      }
      let value = this.getMessageType();
      if (value !== 0x29) {
        return 0;
      }
      value = Ordinal_WSOCK32_14(rd32(this.payload, 2));
      outValue0.set(value);
      value = Ordinal_WSOCK32_14(rd32(this.payload, 6));
      outValue1.set(value);
      return 1;
    }

    // Original: sub_43ffe6 at 0x43ffe6
    /** Overwrites the payload dword at +0xa with htonl(value). */
    patchPayloadDwordAt0a(value: any) {
      const netValue = Ordinal_WSOCK32_8(value);
      wr32(this.payload, 2, netValue);
      return;                                             // the original returns no value
    }

    // Original: sub_4421d0 at 0x4421d0
    /** Returns the payload length at +0x108. */
    getPayloadLength() {
      return this.payloadLength;
    }

    // Original: sub_4421f0 at 0x4421f0
    // A pointer to the start of a byte buffer is the Uint8Array itself.
    /** Returns the payload byte buffer (+0x8). */
    getPayloadBytes() {
      return this.payload;
    }

    // Original: sub_41f0b0 at 0x41f0b0
    // Returns the memmove result (the destination).
    /** Copies the packet's 16-byte peer socket address into the given buffer. */
    copyPeerAddressTo(outAddress: any) {
        return memmove(outAddress, this.peerAddress, 0x10);
    }

    // Original: sub_43e851 at 0x43e851
    // value → +0xe, values5[i] → +0x12 + 4*i (all htonl).
    /** Builds a type-0x14 message with version word, one dword and five dwords; length 0x1e. */
    buildMsg14(value: any, values5: any) {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, htons(0x14));
      wr16(this.payload, 2, htons(0));
      // version word
      wr16(this.payload, 4, htons(highUint16(G.data_476970)));
      let netValue = htonl(value);
      wr32(this.payload, 6, netValue);
      // 16-bit unsigned loop counter
      for (let i = 0; i < 5; i = (i + 1) & 0xffff) {
        const offset = int16(i) << 2;
        // UNVERIFIED: no direct call site, so the representation of values5 (int32 array) cannot be checked against a
        // caller.
        netValue = htonl(values5[offset >> 2]);
        wr32(this.payload, 0xa + offset, netValue);
      }
      this.payloadLength = 0x1e;
      return; // the original returns no value
    }

    // Original: sub_43e8e0 at 0x43e8e0
    // unused1 is never read. Length 0x64 + strlen(longText), or 0xc7 if longText has 100+ chars (then copied with
    // strncpy 100 and terminated).
    /** Builds a type-2 message with dwords, names, words and text; returns length. */
    buildMsg02(value0: any, value1: any, playerName: any, word0: any, word1: any, unused1: any, locationName: any, word2: any, infoText: any, longText: any) {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, htons(2));
      wr32(this.payload, 2, htonl(value0));
      wr32(this.payload, 6, htonl(value1));
      strcpy(this.payload.subarray(0xa), playerName);
      this.payload[0x1d] = 0;
      wr16(this.payload, 0x1e, htons(word0));
      wr16(this.payload, 0x20, htons(word1));
      strcpy(this.payload.subarray(0x22), VERSION_STRING);
      this.payload[0x2b] = 0;
      wr16(this.payload, 0x2c, htons(0));
      strcpy(this.payload.subarray(0x2e), locationName);
      this.payload[0x37] = 0;
      wr16(this.payload, 0x38, htons(word2));
      strcpy(this.payload.subarray(0x3a), infoText);
      this.payload[0x61] = 0;
      let len = strlen(longText);
      const maxLen = 0x64;
      if ((len >>> 0) < (maxLen)) {
        strcpy(this.payload.subarray(0x62), longText);
        len = (strlen(longText) + 0x64) | 0;
        this.payloadLength = len;
        return len;
      }
      len = strncpy(this.payload.subarray(0x62), longText, maxLen);
      this.payload[0xc6] = 0;
      this.payloadLength = 0xc7;
      return len;
    }

    // Original: sub_43ecb0 at 0x43ecb0
    /** Builds a type-4 message holding the version word; length 6. */
    buildMsg04() {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, htons(4));
      wr16(this.payload, 2, htons(0));
      // version word
      wr16(this.payload, 4, htons(highUint16(G.data_476970)));
      this.payloadLength = 6;
      return; // the original returns no value
    }

    // Original: sub_43f1b6 at 0x43f1b6
    // Length 0x60 + strlen(longText), or 0xc3 if longText has 100+ chars.
    /** Builds a type-0 message with version, names, words and text; returns length. */
    buildMsg00(playerName: any, word0: any, locationName: any, word1: any, infoText: any, longText: any) {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, htons(0));
      wr16(this.payload, 2, htons(0));
      // version word
      wr16(this.payload, 4, htons(highUint16(G.data_476970)));
      strcpy(this.payload.subarray(6), playerName);
      this.payload[0x19] = 0;
      wr16(this.payload, 0x1a, htons(1));
      wr16(this.payload, 0x1c, htons(word0));
      strcpy(this.payload.subarray(0x1e), VERSION_STRING);
      this.payload[0x27] = 0;
      wr16(this.payload, 0x28, htons(0));
      strcpy(this.payload.subarray(0x2a), locationName);
      this.payload[0x33] = 0;
      wr16(this.payload, 0x34, htons(word1));
      strcpy(this.payload.subarray(0x36), infoText);
      this.payload[0x5d] = 0;
      let len = strlen(longText);
      if ((len >>> 0) < 0x64) {
        strcpy(this.payload.subarray(0x5e), longText);
        len = (strlen(longText) + 0x60) | 0;
        this.payloadLength = len;
        return len;
      }
      len = strncpy(this.payload.subarray(0x5e), longText, 0x64);
      this.payload[0xc2] = 0;
      this.payloadLength = 0xc3;
      return len;
    }

    // Original: sub_43f2c0 at 0x43f2c0
    /** Builds an empty type-0x103 message; length 2. */
    buildMsg103() {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, htons(0x103));
      this.payloadLength = 2;
      return; // the original returns no value
    }

    // Original: sub_43f4a2 at 0x43f4a2
    /** Builds a type-3 message holding two htonl dwords; length 0xa. */
    buildMsg03(value0: any, value1: any) {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0, htons(3));
      wr32(this.payload, 2, htonl(value0));
      wr32(this.payload, 6, htonl(value1));
      this.payloadLength = 0xa;
      return; // the original returns no value
    }
}

