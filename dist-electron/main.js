import { PrismaClient as gt, Prisma as Me } from "@prisma/client";
import { app as G, ipcMain as D, BrowserWindow as oe, dialog as ie, protocol as Nt, net as wt } from "electron";
import { createRequire as It } from "node:module";
import { fileURLToPath as vt, pathToFileURL as At } from "node:url";
import M from "node:path";
import * as V from "fs";
import yt from "fs";
import Ve from "path";
import tt from "zlib";
import ot from "crypto";
function Ct(r) {
  return r && r.__esModule && Object.prototype.hasOwnProperty.call(r, "default") ? r.default : r;
}
var he = { exports: {} }, at = {
  /* The local file header */
  LOCHDR: 30,
  // LOC header size
  LOCSIG: 67324752,
  // "PK\003\004"
  LOCVER: 4,
  // version needed to extract
  LOCFLG: 6,
  // general purpose bit flag
  LOCHOW: 8,
  // compression method
  LOCTIM: 10,
  // modification time (2 bytes time, 2 bytes date)
  LOCCRC: 14,
  // uncompressed file crc-32 value
  LOCSIZ: 18,
  // compressed size
  LOCLEN: 22,
  // uncompressed size
  LOCNAM: 26,
  // filename length
  LOCEXT: 28,
  // extra field length
  /* The Data descriptor */
  EXTSIG: 134695760,
  // "PK\007\008"
  EXTHDR: 16,
  // EXT header size
  EXTCRC: 4,
  // uncompressed file crc-32 value
  EXTSIZ: 8,
  // compressed size
  EXTLEN: 12,
  // uncompressed size
  /* The central directory file header */
  CENHDR: 46,
  // CEN header size
  CENSIG: 33639248,
  // "PK\001\002"
  CENVEM: 4,
  // version made by
  CENVER: 6,
  // version needed to extract
  CENFLG: 8,
  // encrypt, decrypt flags
  CENHOW: 10,
  // compression method
  CENTIM: 12,
  // modification time (2 bytes time, 2 bytes date)
  CENCRC: 16,
  // uncompressed file crc-32 value
  CENSIZ: 20,
  // compressed size
  CENLEN: 24,
  // uncompressed size
  CENNAM: 28,
  // filename length
  CENEXT: 30,
  // extra field length
  CENCOM: 32,
  // file comment length
  CENDSK: 34,
  // volume number start
  CENATT: 36,
  // internal file attributes
  CENATX: 38,
  // external file attributes (host system dependent)
  CENOFF: 42,
  // LOC header offset
  /* The entries in the end of central directory */
  ENDHDR: 22,
  // END header size
  ENDSIG: 101010256,
  // "PK\005\006"
  ENDSUB: 8,
  // number of entries on this disk
  ENDTOT: 10,
  // total number of entries
  ENDSIZ: 12,
  // central directory size in bytes
  ENDOFF: 16,
  // offset of first CEN header
  ENDCOM: 20,
  // zip file comment length
  END64HDR: 20,
  // zip64 END header size
  END64SIG: 117853008,
  // zip64 Locator signature, "PK\006\007"
  END64START: 4,
  // number of the disk with the start of the zip64
  END64OFF: 8,
  // relative offset of the zip64 end of central directory
  END64NUMDISKS: 16,
  // total number of disks
  ZIP64SIG: 101075792,
  // zip64 signature, "PK\006\006"
  ZIP64HDR: 56,
  // zip64 record minimum size
  ZIP64LEAD: 12,
  // leading bytes at the start of the record, not counted by the value stored in ZIP64SIZE
  ZIP64SIZE: 4,
  // zip64 size of the central directory record
  ZIP64VEM: 12,
  // zip64 version made by
  ZIP64VER: 14,
  // zip64 version needed to extract
  ZIP64DSK: 16,
  // zip64 number of this disk
  ZIP64DSKDIR: 20,
  // number of the disk with the start of the record directory
  ZIP64SUB: 24,
  // number of entries on this disk
  ZIP64TOT: 32,
  // total number of entries
  ZIP64SIZB: 40,
  // zip64 central directory size in bytes
  ZIP64OFF: 48,
  // offset of start of central directory with respect to the starting disk number
  ZIP64EXTRA: 56,
  // extensible data sector
  /* Compression methods */
  STORED: 0,
  // no compression
  SHRUNK: 1,
  // shrunk
  REDUCED1: 2,
  // reduced with compression factor 1
  REDUCED2: 3,
  // reduced with compression factor 2
  REDUCED3: 4,
  // reduced with compression factor 3
  REDUCED4: 5,
  // reduced with compression factor 4
  IMPLODED: 6,
  // imploded
  // 7 reserved for Tokenizing compression algorithm
  DEFLATED: 8,
  // deflated
  ENHANCED_DEFLATED: 9,
  // enhanced deflated
  PKWARE: 10,
  // PKWare DCL imploded
  // 11 reserved by PKWARE
  BZIP2: 12,
  //  compressed using BZIP2
  // 13 reserved by PKWARE
  LZMA: 14,
  // LZMA
  // 15-17 reserved by PKWARE
  IBM_TERSE: 18,
  // compressed using IBM TERSE
  IBM_LZ77: 19,
  // IBM LZ77 z
  AES_ENCRYPT: 99,
  // WinZIP AES encryption method
  /* General purpose bit flag */
  // values can obtained with expression 2**bitnr
  FLG_ENC: 1,
  // Bit 0: encrypted file
  FLG_COMP1: 2,
  // Bit 1, compression option
  FLG_COMP2: 4,
  // Bit 2, compression option
  FLG_DESC: 8,
  // Bit 3, data descriptor
  FLG_ENH: 16,
  // Bit 4, enhanced deflating
  FLG_PATCH: 32,
  // Bit 5, indicates that the file is compressed patched data.
  FLG_STR: 64,
  // Bit 6, strong encryption (patented)
  // Bits 7-10: Currently unused.
  FLG_EFS: 2048,
  // Bit 11: Language encoding flag (EFS)
  // Bit 12: Reserved by PKWARE for enhanced compression.
  // Bit 13: encrypted the Central Directory (patented).
  // Bits 14-15: Reserved by PKWARE.
  FLG_MSK: 4096,
  // mask header values
  /* Load type */
  FILE: 2,
  BUFFER: 1,
  NONE: 0,
  /* 4.5 Extensible data fields */
  EF_ID: 0,
  EF_SIZE: 2,
  /* Header IDs */
  ID_ZIP64: 1,
  ID_AVINFO: 7,
  ID_PFS: 8,
  ID_OS2: 9,
  ID_NTFS: 10,
  ID_OPENVMS: 12,
  ID_UNIX: 13,
  ID_FORK: 14,
  ID_PATCH: 15,
  ID_X509_PKCS7: 20,
  ID_X509_CERTID_F: 21,
  ID_X509_CERTID_C: 22,
  ID_STRONGENC: 23,
  ID_RECORD_MGT: 24,
  ID_X509_PKCS7_RL: 25,
  ID_IBM1: 101,
  ID_IBM2: 102,
  ID_POSZIP: 18064,
  EF_ZIP64_OR_32: 4294967295,
  EF_ZIP64_OR_16: 65535,
  EF_ZIP64_SUNCOMP: 0,
  EF_ZIP64_SCOMP: 8,
  EF_ZIP64_RHO: 16,
  EF_ZIP64_DSN: 24
}, Re = {};
(function(r) {
  const t = {
    /* Header error messages */
    INVALID_LOC: "Invalid LOC header (bad signature)",
    INVALID_CEN: "Invalid CEN header (bad signature)",
    INVALID_END: "Invalid END header (bad signature)",
    /* Descriptor */
    DESCRIPTOR_NOT_EXIST: "No descriptor present",
    DESCRIPTOR_UNKNOWN: "Unknown descriptor format",
    DESCRIPTOR_FAULTY: "Descriptor data is malformed",
    /* ZipEntry error messages*/
    NO_DATA: "Nothing to decompress",
    BAD_CRC: "CRC32 checksum failed {0}",
    FILE_IN_THE_WAY: "There is a file in the way: {0}",
    UNKNOWN_METHOD: "Invalid/unsupported compression method",
    /* Inflater error messages */
    AVAIL_DATA: "inflate::Available inflate data did not terminate",
    INVALID_DISTANCE: "inflate::Invalid literal/length or distance code in fixed or dynamic block",
    TO_MANY_CODES: "inflate::Dynamic block code description: too many length or distance codes",
    INVALID_REPEAT_LEN: "inflate::Dynamic block code description: repeat more than specified lengths",
    INVALID_REPEAT_FIRST: "inflate::Dynamic block code description: repeat lengths with no first length",
    INCOMPLETE_CODES: "inflate::Dynamic block code description: code lengths codes incomplete",
    INVALID_DYN_DISTANCE: "inflate::Dynamic block code description: invalid distance code lengths",
    INVALID_CODES_LEN: "inflate::Dynamic block code description: invalid literal/length code lengths",
    INVALID_STORE_BLOCK: "inflate::Stored block length did not match one's complement",
    INVALID_BLOCK_TYPE: "inflate::Invalid block type (type == 3)",
    /* ADM-ZIP error messages */
    CANT_EXTRACT_FILE: "Could not extract the file",
    CANT_OVERRIDE: "Target file already exists",
    DISK_ENTRY_TOO_LARGE: "Number of disk entries is too large",
    NO_ZIP: "No zip file was loaded",
    NO_ENTRY: "Entry doesn't exist",
    DIRECTORY_CONTENT_ERROR: "A directory cannot have content",
    FILE_NOT_FOUND: 'File not found: "{0}"',
    NOT_IMPLEMENTED: "Not implemented",
    INVALID_FILENAME: "Invalid filename",
    INVALID_FORMAT: "Invalid or unsupported zip format. No END header found",
    INVALID_PASS_PARAM: "Incompatible password parameter",
    WRONG_PASSWORD: "Wrong Password",
    /* ADM-ZIP */
    COMMENT_TOO_LONG: "Comment is too long",
    // Comment can be max 65535 bytes long (NOTE: some non-US characters may take more space)
    EXTRA_FIELD_PARSE_ERROR: "Extra field parsing error"
  };
  function e(o) {
    return function(...a) {
      return a.length && (o = o.replace(/\{(\d)\}/g, (n, i) => a[i] || "")), new Error("ADM-ZIP: " + o);
    };
  }
  for (const o of Object.keys(t))
    r[o] = e(t[o]);
})(Re);
const Dt = yt, Q = Ve, ke = at, Ot = Re, St = typeof process == "object" && process.platform === "win32", Ze = (r) => typeof r == "object" && r !== null, rt = new Uint32Array(256).map((r, t) => {
  for (let e = 0; e < 8; e++)
    t & 1 ? t = 3988292384 ^ t >>> 1 : t >>>= 1;
  return t >>> 0;
});
function J(r) {
  this.sep = Q.sep, this.fs = Dt, Ze(r) && Ze(r.fs) && typeof r.fs.statSync == "function" && (this.fs = r.fs);
}
var Rt = J;
J.prototype.makeDir = function(r) {
  const t = this;
  function e(o) {
    let a = o.split(t.sep)[0];
    o.split(t.sep).forEach(function(n) {
      if (!(!n || n.substr(-1, 1) === ":")) {
        a += t.sep + n;
        var i;
        try {
          i = t.fs.statSync(a);
        } catch {
          t.fs.mkdirSync(a);
        }
        if (i && i.isFile()) throw Ot.FILE_IN_THE_WAY(`"${a}"`);
      }
    });
  }
  e(r);
};
J.prototype.writeFileTo = function(r, t, e, o) {
  const a = this;
  if (a.fs.existsSync(r)) {
    if (!e) return !1;
    var n = a.fs.statSync(r);
    if (n.isDirectory())
      return !1;
  }
  var i = Q.dirname(r);
  a.fs.existsSync(i) || a.makeDir(i);
  var s;
  try {
    s = a.fs.openSync(r, "w", 438);
  } catch {
    a.fs.chmodSync(r, 438), s = a.fs.openSync(r, "w", 438);
  }
  if (s)
    try {
      a.fs.writeSync(s, t, 0, t.length, 0);
    } finally {
      a.fs.closeSync(s);
    }
  return a.fs.chmodSync(r, o || 438), !0;
};
J.prototype.writeFileToAsync = function(r, t, e, o, a) {
  typeof o == "function" && (a = o, o = void 0);
  const n = this;
  n.fs.exists(r, function(i) {
    if (i && !e) return a(!1);
    n.fs.stat(r, function(s, c) {
      if (i && c.isDirectory())
        return a(!1);
      var f = Q.dirname(r);
      n.fs.exists(f, function(p) {
        p || n.makeDir(f), n.fs.open(r, "w", 438, function(N, h) {
          N ? n.fs.chmod(r, 438, function() {
            n.fs.open(r, "w", 438, function(l, b) {
              n.fs.write(b, t, 0, t.length, 0, function() {
                n.fs.close(b, function() {
                  n.fs.chmod(r, o || 438, function() {
                    a(!0);
                  });
                });
              });
            });
          }) : h ? n.fs.write(h, t, 0, t.length, 0, function() {
            n.fs.close(h, function() {
              n.fs.chmod(r, o || 438, function() {
                a(!0);
              });
            });
          }) : n.fs.chmod(r, o || 438, function() {
            a(!0);
          });
        });
      });
    });
  });
};
J.prototype.findFiles = function(r) {
  const t = this;
  function e(o, a, n) {
    let i = [];
    return t.fs.readdirSync(o).forEach(function(s) {
      const c = Q.join(o, s), f = t.fs.statSync(c);
      i.push(Q.normalize(c) + (f.isDirectory() ? t.sep : "")), f.isDirectory() && n && (i = i.concat(e(c, a, n)));
    }), i;
  }
  return e(r, void 0, !0);
};
J.prototype.findFilesAsync = function(r, t) {
  const e = this;
  let o = [];
  e.fs.readdir(r, function(a, n) {
    if (a) return t(a);
    let i = n.length;
    if (!i) return t(null, o);
    n.forEach(function(s) {
      s = Q.join(r, s), e.fs.stat(s, function(c, f) {
        if (c) return t(c);
        f && (o.push(Q.normalize(s) + (f.isDirectory() ? e.sep : "")), f.isDirectory() ? e.findFilesAsync(s, function(p, N) {
          if (p) return t(p);
          o = o.concat(N), --i || t(null, o);
        }) : --i || t(null, o));
      });
    });
  });
};
J.prototype.getAttributes = function() {
};
J.prototype.setAttributes = function() {
};
J.crc32update = function(r, t) {
  return rt[(r ^ t) & 255] ^ r >>> 8;
};
J.crc32 = function(r) {
  typeof r == "string" && (r = Buffer.from(r, "utf8"));
  let t = r.length, e = -1;
  for (let o = 0; o < t; ) e = J.crc32update(e, r[o++]);
  return ~e >>> 0;
};
J.methodToString = function(r) {
  switch (r) {
    case ke.STORED:
      return "STORED (" + r + ")";
    case ke.DEFLATED:
      return "DEFLATED (" + r + ")";
    default:
      return "UNSUPPORTED (" + r + ")";
  }
};
J.canonical = function(r) {
  if (!r) return "";
  const t = Q.posix.normalize("/" + r.split("\\").join("/"));
  return Q.join(".", t);
};
J.zipnamefix = function(r) {
  if (!r) return "";
  const t = Q.posix.normalize("/" + r.split("\\").join("/"));
  return Q.posix.join(".", t);
};
J.findLast = function(r, t) {
  if (!Array.isArray(r)) throw new TypeError("arr is not array");
  const e = r.length >>> 0;
  for (let o = e - 1; o >= 0; o--)
    if (t(r[o], o, r))
      return r[o];
};
J.sanitize = function(r, t) {
  r = Q.resolve(Q.normalize(r));
  for (var e = t.split("/"), o = 0, a = e.length; o < a; o++) {
    var n = Q.normalize(Q.join(r, e.slice(o, a).join(Q.sep)));
    if (n.indexOf(r) === 0)
      return n;
  }
  return Q.normalize(Q.join(r, Q.basename(t)));
};
J.toBuffer = function(t, e) {
  return Buffer.isBuffer(t) ? t : t instanceof Uint8Array ? Buffer.from(t) : typeof t == "string" ? e(t) : Buffer.alloc(0);
};
J.readBigUInt64LE = function(r, t) {
  var e = Buffer.from(r.slice(t, t + 8));
  return e.swap64(), parseInt(`0x${e.toString("hex")}`);
};
J.fromDOS2Date = function(r) {
  return new Date((r >> 25 & 127) + 1980, Math.max((r >> 21 & 15) - 1, 0), Math.max(r >> 16 & 31, 1), r >> 11 & 31, r >> 5 & 63, (r & 31) << 1);
};
J.fromDate2DOS = function(r) {
  let t = 0, e = 0;
  return r.getFullYear() > 1979 && (t = (r.getFullYear() - 1980 & 127) << 9 | r.getMonth() + 1 << 5 | r.getDate(), e = r.getHours() << 11 | r.getMinutes() << 5 | r.getSeconds() >> 1), t << 16 | e;
};
J.isWin = St;
J.crcTable = rt;
const Tt = Ve;
var Lt = function(r, { fs: t }) {
  var e = r || "", o = n(), a = null;
  function n() {
    return {
      directory: !1,
      readonly: !1,
      hidden: !1,
      executable: !1,
      mtime: 0,
      atime: 0
    };
  }
  return e && t.existsSync(e) ? (a = t.statSync(e), o.directory = a.isDirectory(), o.mtime = a.mtime, o.atime = a.atime, o.executable = (73 & a.mode) !== 0, o.readonly = (128 & a.mode) === 0, o.hidden = Tt.basename(e)[0] === ".") : console.warn("Invalid path: " + e), {
    get directory() {
      return o.directory;
    },
    get readOnly() {
      return o.readonly;
    },
    get hidden() {
      return o.hidden;
    },
    get mtime() {
      return o.mtime;
    },
    get atime() {
      return o.atime;
    },
    get executable() {
      return o.executable;
    },
    decodeAttributes: function() {
    },
    encodeAttributes: function() {
    },
    toJSON: function() {
      return {
        path: e,
        isDirectory: o.directory,
        isReadOnly: o.readonly,
        isHidden: o.hidden,
        isExecutable: o.executable,
        mTime: o.mtime,
        aTime: o.atime
      };
    },
    toString: function() {
      return JSON.stringify(this.toJSON(), null, "	");
    }
  };
}, Ft = {
  efs: !0,
  encode: (r) => Buffer.from(r, "utf8"),
  decode: (r) => r.toString("utf8")
};
he.exports = Rt;
he.exports.Constants = at;
he.exports.Errors = Re;
he.exports.FileAttr = Lt;
he.exports.decoder = Ft;
var ve = he.exports, Te = {}, de = ve, S = de.Constants, _t = function() {
  var r = 20, t = 10, e = 0, o = 0, a = 0, n = 0, i = 0, s = 0, c = 0, f = 0, p = 0, N = 0, h = 0, l = 0, b = 0;
  r |= de.isWin ? 2560 : 768, e |= S.FLG_EFS;
  const u = {
    extraLen: 0
  }, x = (d) => Math.max(0, d) >>> 0, E = (d) => Math.max(0, d) & 255;
  return a = de.fromDate2DOS(/* @__PURE__ */ new Date()), {
    get made() {
      return r;
    },
    set made(d) {
      r = d;
    },
    get version() {
      return t;
    },
    set version(d) {
      t = d;
    },
    get flags() {
      return e;
    },
    set flags(d) {
      e = d;
    },
    get flags_efs() {
      return (e & S.FLG_EFS) > 0;
    },
    set flags_efs(d) {
      d ? e |= S.FLG_EFS : e &= ~S.FLG_EFS;
    },
    get flags_desc() {
      return (e & S.FLG_DESC) > 0;
    },
    set flags_desc(d) {
      d ? e |= S.FLG_DESC : e &= ~S.FLG_DESC;
    },
    get method() {
      return o;
    },
    set method(d) {
      switch (d) {
        case S.STORED:
          this.version = 10;
        case S.DEFLATED:
        default:
          this.version = 20;
      }
      o = d;
    },
    get time() {
      return de.fromDOS2Date(this.timeval);
    },
    set time(d) {
      this.timeval = de.fromDate2DOS(d);
    },
    get timeval() {
      return a;
    },
    set timeval(d) {
      a = x(d);
    },
    get timeHighByte() {
      return E(a >>> 8);
    },
    get crc() {
      return n;
    },
    set crc(d) {
      n = x(d);
    },
    get compressedSize() {
      return i;
    },
    set compressedSize(d) {
      i = x(d);
    },
    get size() {
      return s;
    },
    set size(d) {
      s = x(d);
    },
    get fileNameLength() {
      return c;
    },
    set fileNameLength(d) {
      c = d;
    },
    get extraLength() {
      return f;
    },
    set extraLength(d) {
      f = d;
    },
    get extraLocalLength() {
      return u.extraLen;
    },
    set extraLocalLength(d) {
      u.extraLen = d;
    },
    get commentLength() {
      return p;
    },
    set commentLength(d) {
      p = d;
    },
    get diskNumStart() {
      return N;
    },
    set diskNumStart(d) {
      N = x(d);
    },
    get inAttr() {
      return h;
    },
    set inAttr(d) {
      h = x(d);
    },
    get attr() {
      return l;
    },
    set attr(d) {
      l = x(d);
    },
    // get Unix file permissions
    get fileAttr() {
      return (l || 0) >> 16 & 4095;
    },
    get offset() {
      return b;
    },
    set offset(d) {
      b = x(d);
    },
    get encrypted() {
      return (e & S.FLG_ENC) === S.FLG_ENC;
    },
    get centralHeaderSize() {
      return S.CENHDR + c + f + p;
    },
    get realDataOffset() {
      return b + S.LOCHDR + u.fnameLen + u.extraLen;
    },
    get localHeader() {
      return u;
    },
    loadLocalHeaderFromBinary: function(d) {
      var m = d.slice(b, b + S.LOCHDR);
      if (m.readUInt32LE(0) !== S.LOCSIG)
        throw de.Errors.INVALID_LOC();
      u.version = m.readUInt16LE(S.LOCVER), u.flags = m.readUInt16LE(S.LOCFLG), u.method = m.readUInt16LE(S.LOCHOW), u.time = m.readUInt32LE(S.LOCTIM), u.crc = m.readUInt32LE(S.LOCCRC), u.compressedSize = m.readUInt32LE(S.LOCSIZ), u.size = m.readUInt32LE(S.LOCLEN), u.fnameLen = m.readUInt16LE(S.LOCNAM), u.extraLen = m.readUInt16LE(S.LOCEXT);
      const w = b + S.LOCHDR + u.fnameLen, I = w + u.extraLen;
      return d.slice(w, I);
    },
    loadFromBinary: function(d) {
      if (d.length !== S.CENHDR || d.readUInt32LE(0) !== S.CENSIG)
        throw de.Errors.INVALID_CEN();
      r = d.readUInt16LE(S.CENVEM), t = d.readUInt16LE(S.CENVER), e = d.readUInt16LE(S.CENFLG), o = d.readUInt16LE(S.CENHOW), a = d.readUInt32LE(S.CENTIM), n = d.readUInt32LE(S.CENCRC), i = d.readUInt32LE(S.CENSIZ), s = d.readUInt32LE(S.CENLEN), c = d.readUInt16LE(S.CENNAM), f = d.readUInt16LE(S.CENEXT), p = d.readUInt16LE(S.CENCOM), N = d.readUInt16LE(S.CENDSK), h = d.readUInt16LE(S.CENATT), l = d.readUInt32LE(S.CENATX), b = d.readUInt32LE(S.CENOFF);
    },
    localHeaderToBinary: function() {
      var d = Buffer.alloc(S.LOCHDR);
      return d.writeUInt32LE(S.LOCSIG, 0), d.writeUInt16LE(t, S.LOCVER), d.writeUInt16LE(e, S.LOCFLG), d.writeUInt16LE(o, S.LOCHOW), d.writeUInt32LE(a, S.LOCTIM), d.writeUInt32LE(n, S.LOCCRC), d.writeUInt32LE(i, S.LOCSIZ), d.writeUInt32LE(s, S.LOCLEN), d.writeUInt16LE(c, S.LOCNAM), d.writeUInt16LE(u.extraLen, S.LOCEXT), d;
    },
    centralHeaderToBinary: function() {
      var d = Buffer.alloc(S.CENHDR + c + f + p);
      return d.writeUInt32LE(S.CENSIG, 0), d.writeUInt16LE(r, S.CENVEM), d.writeUInt16LE(t, S.CENVER), d.writeUInt16LE(e, S.CENFLG), d.writeUInt16LE(o, S.CENHOW), d.writeUInt32LE(a, S.CENTIM), d.writeUInt32LE(n, S.CENCRC), d.writeUInt32LE(i, S.CENSIZ), d.writeUInt32LE(s, S.CENLEN), d.writeUInt16LE(c, S.CENNAM), d.writeUInt16LE(f, S.CENEXT), d.writeUInt16LE(p, S.CENCOM), d.writeUInt16LE(N, S.CENDSK), d.writeUInt16LE(h, S.CENATT), d.writeUInt32LE(l, S.CENATX), d.writeUInt32LE(b, S.CENOFF), d;
    },
    toJSON: function() {
      const d = function(m) {
        return m + " bytes";
      };
      return {
        made: r,
        version: t,
        flags: e,
        method: de.methodToString(o),
        time: this.time,
        crc: "0x" + n.toString(16).toUpperCase(),
        compressedSize: d(i),
        size: d(s),
        fileNameLength: d(c),
        extraLength: d(f),
        commentLength: d(p),
        diskNumStart: N,
        inAttr: h,
        attr: l,
        offset: b,
        centralHeaderSize: d(S.CENHDR + c + f + p)
      };
    },
    toString: function() {
      return JSON.stringify(this.toJSON(), null, "	");
    }
  };
}, pe = ve, k = pe.Constants, Pt = function() {
  var r = 0, t = 0, e = 0, o = 0, a = 0;
  return {
    get diskEntries() {
      return r;
    },
    set diskEntries(n) {
      r = t = n;
    },
    get totalEntries() {
      return t;
    },
    set totalEntries(n) {
      t = r = n;
    },
    get size() {
      return e;
    },
    set size(n) {
      e = n;
    },
    get offset() {
      return o;
    },
    set offset(n) {
      o = n;
    },
    get commentLength() {
      return a;
    },
    set commentLength(n) {
      a = n;
    },
    get mainHeaderSize() {
      return k.ENDHDR + a;
    },
    loadFromBinary: function(n) {
      if ((n.length !== k.ENDHDR || n.readUInt32LE(0) !== k.ENDSIG) && (n.length < k.ZIP64HDR || n.readUInt32LE(0) !== k.ZIP64SIG))
        throw pe.Errors.INVALID_END();
      n.readUInt32LE(0) === k.ENDSIG ? (r = n.readUInt16LE(k.ENDSUB), t = n.readUInt16LE(k.ENDTOT), e = n.readUInt32LE(k.ENDSIZ), o = n.readUInt32LE(k.ENDOFF), a = n.readUInt16LE(k.ENDCOM)) : (r = pe.readBigUInt64LE(n, k.ZIP64SUB), t = pe.readBigUInt64LE(n, k.ZIP64TOT), e = pe.readBigUInt64LE(n, k.ZIP64SIZE), o = pe.readBigUInt64LE(n, k.ZIP64OFF), a = 0);
    },
    toBinary: function() {
      var n = Buffer.alloc(k.ENDHDR + a);
      return n.writeUInt32LE(k.ENDSIG, 0), n.writeUInt32LE(0, 4), n.writeUInt16LE(r, k.ENDSUB), n.writeUInt16LE(t, k.ENDTOT), n.writeUInt32LE(e, k.ENDSIZ), n.writeUInt32LE(o, k.ENDOFF), n.writeUInt16LE(a, k.ENDCOM), n.fill(" ", k.ENDHDR), n;
    },
    toJSON: function() {
      const n = function(i, s) {
        let c = i.toString(16).toUpperCase();
        for (; c.length < s; ) c = "0" + c;
        return "0x" + c;
      };
      return {
        diskEntries: r,
        totalEntries: t,
        size: e + " bytes",
        offset: n(o, 4),
        commentLength: a
      };
    },
    toString: function() {
      return JSON.stringify(this.toJSON(), null, "	");
    }
  };
};
Te.EntryHeader = _t;
Te.MainHeader = Pt;
var Le = {}, Mt = function(r) {
  var t = tt, e = { chunkSize: (parseInt(r.length / 1024) + 1) * 1024 };
  return {
    deflate: function() {
      return t.deflateRawSync(r, e);
    },
    deflateAsync: function(o) {
      var a = t.createDeflateRaw(e), n = [], i = 0;
      a.on("data", function(s) {
        n.push(s), i += s.length;
      }), a.on("end", function() {
        var s = Buffer.alloc(i), c = 0;
        s.fill(0);
        for (var f = 0; f < n.length; f++) {
          var p = n[f];
          p.copy(s, c), c += p.length;
        }
        o && o(s);
      }), a.end(r);
    }
  };
};
const Bt = +(process.versions ? process.versions.node : "").split(".")[0] || 0;
var Ut = function(r, t) {
  var e = tt;
  const o = Bt >= 15 && t > 0 ? { maxOutputLength: t } : {};
  return {
    inflate: function() {
      return e.inflateRawSync(r, o);
    },
    inflateAsync: function(a) {
      var n = e.createInflateRaw(o), i = [], s = 0;
      n.on("data", function(c) {
        i.push(c), s += c.length;
      }), n.on("end", function() {
        var c = Buffer.alloc(s), f = 0;
        c.fill(0);
        for (var p = 0; p < i.length; p++) {
          var N = i[p];
          N.copy(c, f), f += N.length;
        }
        a && a(c);
      }), n.end(r);
    }
  };
};
const { randomFillSync: He } = ot, $t = Re, Vt = new Uint32Array(256).map((r, t) => {
  for (let e = 0; e < 8; e++)
    t & 1 ? t = t >>> 1 ^ 3988292384 : t >>>= 1;
  return t >>> 0;
}), nt = (r, t) => Math.imul(r, t) >>> 0, qe = (r, t) => Vt[(r ^ t) & 255] ^ r >>> 8, Ne = () => typeof He == "function" ? He(Buffer.alloc(12)) : Ne.node();
Ne.node = () => {
  const r = Buffer.alloc(12), t = r.length;
  for (let e = 0; e < t; e++) r[e] = Math.random() * 256 & 255;
  return r;
};
const ye = {
  genSalt: Ne
};
function Fe(r) {
  const t = Buffer.isBuffer(r) ? r : Buffer.from(r);
  this.keys = new Uint32Array([305419896, 591751049, 878082192]);
  for (let e = 0; e < t.length; e++)
    this.updateKeys(t[e]);
}
Fe.prototype.updateKeys = function(r) {
  const t = this.keys;
  return t[0] = qe(t[0], r), t[1] += t[0] & 255, t[1] = nt(t[1], 134775813) + 1, t[2] = qe(t[2], t[1] >>> 24), r;
};
Fe.prototype.next = function() {
  const r = (this.keys[2] | 2) >>> 0;
  return nt(r, r ^ 1) >> 8 & 255;
};
function jt(r) {
  const t = new Fe(r);
  return function(e) {
    const o = Buffer.alloc(e.length);
    let a = 0;
    for (let n of e)
      o[a++] = t.updateKeys(n ^ t.next());
    return o;
  };
}
function Gt(r) {
  const t = new Fe(r);
  return function(e, o, a = 0) {
    o || (o = Buffer.alloc(e.length));
    for (let n of e) {
      const i = t.next();
      o[a++] = n ^ i, t.updateKeys(n);
    }
    return o;
  };
}
function zt(r, t, e) {
  if (!r || !Buffer.isBuffer(r) || r.length < 12)
    return Buffer.alloc(0);
  const o = jt(e), a = o(r.slice(0, 12)), n = (t.flags & 8) === 8 ? t.timeHighByte : t.crc >>> 24;
  if (a[11] !== n)
    throw $t.WRONG_PASSWORD();
  return o(r.slice(12));
}
function kt(r) {
  Buffer.isBuffer(r) && r.length >= 12 ? ye.genSalt = function() {
    return r.slice(0, 12);
  } : r === "node" ? ye.genSalt = Ne.node : ye.genSalt = Ne;
}
function Zt(r, t, e, o = !1) {
  r == null && (r = Buffer.alloc(0)), Buffer.isBuffer(r) || (r = Buffer.from(r.toString()));
  const a = Gt(e), n = ye.genSalt();
  n[11] = t.crc >>> 24 & 255, o && (n[10] = t.crc >>> 16 & 255);
  const i = Buffer.alloc(r.length + 12);
  return a(n, i), a(r, i, 12);
}
var Ht = { decrypt: zt, encrypt: Zt, _salter: kt };
Le.Deflater = Mt;
Le.Inflater = Ut;
Le.ZipCrypto = Ht;
var U = ve, qt = Te, H = U.Constants, Be = Le, it = function(r, t) {
  var e = new qt.EntryHeader(), o = Buffer.alloc(0), a = Buffer.alloc(0), n = !1, i = null, s = Buffer.alloc(0), c = Buffer.alloc(0), f = !0;
  const p = r, N = typeof p.decoder == "object" ? p.decoder : U.decoder;
  f = N.hasOwnProperty("efs") ? N.efs : !1;
  function h() {
    return !t || !(t instanceof Uint8Array) ? Buffer.alloc(0) : (c = e.loadLocalHeaderFromBinary(t), t.slice(e.realDataOffset, e.realDataOffset + e.compressedSize));
  }
  function l(m) {
    if (e.flags_desc) {
      const w = {}, I = e.realDataOffset + e.compressedSize;
      if (t.readUInt32LE(I) == H.LOCSIG || t.readUInt32LE(I) == H.CENSIG)
        throw U.Errors.DESCRIPTOR_NOT_EXIST();
      if (t.readUInt32LE(I) == H.EXTSIG)
        w.crc = t.readUInt32LE(I + H.EXTCRC), w.compressedSize = t.readUInt32LE(I + H.EXTSIZ), w.size = t.readUInt32LE(I + H.EXTLEN);
      else if (t.readUInt16LE(I + 12) === 19280)
        w.crc = t.readUInt32LE(I + H.EXTCRC - 4), w.compressedSize = t.readUInt32LE(I + H.EXTSIZ - 4), w.size = t.readUInt32LE(I + H.EXTLEN - 4);
      else
        throw U.Errors.DESCRIPTOR_UNKNOWN();
      if (w.compressedSize !== e.compressedSize || w.size !== e.size || w.crc !== e.crc)
        throw U.Errors.DESCRIPTOR_FAULTY();
      if (U.crc32(m) !== w.crc)
        return !1;
    } else if (U.crc32(m) !== e.localHeader.crc)
      return !1;
    return !0;
  }
  function b(m, w, I) {
    if (typeof w > "u" && typeof m == "string" && (I = m, m = void 0), n)
      return m && w && w(Buffer.alloc(0), U.Errors.DIRECTORY_CONTENT_ERROR()), Buffer.alloc(0);
    var v = h();
    if (v.length === 0)
      return m && w && w(v), v;
    if (e.encrypted) {
      if (typeof I != "string" && !Buffer.isBuffer(I))
        throw U.Errors.INVALID_PASS_PARAM();
      v = Be.ZipCrypto.decrypt(v, e, I);
    }
    var A = Buffer.alloc(e.size);
    switch (e.method) {
      case U.Constants.STORED:
        if (v.copy(A), l(A))
          return m && w && w(A), A;
        throw m && w && w(A, U.Errors.BAD_CRC()), U.Errors.BAD_CRC();
      case U.Constants.DEFLATED:
        var y = new Be.Inflater(v, e.size);
        if (m)
          y.inflateAsync(function(C) {
            C.copy(C, 0), w && (l(C) ? w(C) : w(C, U.Errors.BAD_CRC()));
          });
        else {
          if (y.inflate(A).copy(A, 0), !l(A))
            throw U.Errors.BAD_CRC(`"${N.decode(o)}"`);
          return A;
        }
        break;
      default:
        throw m && w && w(Buffer.alloc(0), U.Errors.UNKNOWN_METHOD()), U.Errors.UNKNOWN_METHOD();
    }
  }
  function u(m, w) {
    if ((!i || !i.length) && Buffer.isBuffer(t))
      return m && w && w(h()), h();
    if (i.length && !n) {
      var I;
      switch (e.method) {
        case U.Constants.STORED:
          return e.compressedSize = e.size, I = Buffer.alloc(i.length), i.copy(I), m && w && w(I), I;
        default:
        case U.Constants.DEFLATED:
          var v = new Be.Deflater(i);
          if (m)
            v.deflateAsync(function(y) {
              I = Buffer.alloc(y.length), e.compressedSize = y.length, y.copy(I), w && w(I);
            });
          else {
            var A = v.deflate();
            return e.compressedSize = A.length, A;
          }
          v = null;
          break;
      }
    } else if (m && w)
      w(Buffer.alloc(0));
    else
      return Buffer.alloc(0);
  }
  function x(m, w) {
    return (m.readUInt32LE(w + 4) << 4) + m.readUInt32LE(w);
  }
  function E(m) {
    try {
      for (var w = 0, I, v, A; w + 4 < m.length; )
        I = m.readUInt16LE(w), w += 2, v = m.readUInt16LE(w), w += 2, A = m.slice(w, w + v), w += v, H.ID_ZIP64 === I && d(A);
    } catch {
      throw U.Errors.EXTRA_FIELD_PARSE_ERROR();
    }
  }
  function d(m) {
    var w, I, v, A;
    m.length >= H.EF_ZIP64_SCOMP && (w = x(m, H.EF_ZIP64_SUNCOMP), e.size === H.EF_ZIP64_OR_32 && (e.size = w)), m.length >= H.EF_ZIP64_RHO && (I = x(m, H.EF_ZIP64_SCOMP), e.compressedSize === H.EF_ZIP64_OR_32 && (e.compressedSize = I)), m.length >= H.EF_ZIP64_DSN && (v = x(m, H.EF_ZIP64_RHO), e.offset === H.EF_ZIP64_OR_32 && (e.offset = v)), m.length >= H.EF_ZIP64_DSN + 4 && (A = m.readUInt32LE(H.EF_ZIP64_DSN), e.diskNumStart === H.EF_ZIP64_OR_16 && (e.diskNumStart = A));
  }
  return {
    get entryName() {
      return N.decode(o);
    },
    get rawEntryName() {
      return o;
    },
    set entryName(m) {
      o = U.toBuffer(m, N.encode);
      var w = o[o.length - 1];
      n = w === 47 || w === 92, e.fileNameLength = o.length;
    },
    get efs() {
      return typeof f == "function" ? f(this.entryName) : f;
    },
    get extra() {
      return s;
    },
    set extra(m) {
      s = m, e.extraLength = m.length, E(m);
    },
    get comment() {
      return N.decode(a);
    },
    set comment(m) {
      if (a = U.toBuffer(m, N.encode), e.commentLength = a.length, a.length > 65535) throw U.Errors.COMMENT_TOO_LONG();
    },
    get name() {
      var m = N.decode(o);
      return n ? m.substr(m.length - 1).split("/").pop() : m.split("/").pop();
    },
    get isDirectory() {
      return n;
    },
    getCompressedData: function() {
      return u(!1, null);
    },
    getCompressedDataAsync: function(m) {
      u(!0, m);
    },
    setData: function(m) {
      i = U.toBuffer(m, U.decoder.encode), !n && i.length ? (e.size = i.length, e.method = U.Constants.DEFLATED, e.crc = U.crc32(m), e.changed = !0) : e.method = U.Constants.STORED;
    },
    getData: function(m) {
      return e.changed ? i : b(!1, null, m);
    },
    getDataAsync: function(m, w) {
      e.changed ? m(i) : b(!0, m, w);
    },
    set attr(m) {
      e.attr = m;
    },
    get attr() {
      return e.attr;
    },
    set header(m) {
      e.loadFromBinary(m);
    },
    get header() {
      return e;
    },
    packCentralHeader: function() {
      e.flags_efs = this.efs, e.extraLength = s.length;
      var m = e.centralHeaderToBinary(), w = U.Constants.CENHDR;
      return o.copy(m, w), w += o.length, s.copy(m, w), w += e.extraLength, a.copy(m, w), m;
    },
    packLocalHeader: function() {
      let m = 0;
      e.flags_efs = this.efs, e.extraLocalLength = c.length;
      const w = e.localHeaderToBinary(), I = Buffer.alloc(w.length + o.length + e.extraLocalLength);
      return w.copy(I, m), m += w.length, o.copy(I, m), m += o.length, c.copy(I, m), m += c.length, I;
    },
    toJSON: function() {
      const m = function(w) {
        return "<" + (w && w.length + " bytes buffer" || "null") + ">";
      };
      return {
        entryName: this.entryName,
        name: this.name,
        comment: this.comment,
        isDirectory: this.isDirectory,
        header: e.toJSON(),
        compressedData: m(t),
        data: m(i)
      };
    },
    toString: function() {
      return JSON.stringify(this.toJSON(), null, "	");
    }
  };
};
const Je = it, Jt = Te, K = ve;
var Xt = function(r, t) {
  var e = [], o = {}, a = Buffer.alloc(0), n = new Jt.MainHeader(), i = !1;
  const s = /* @__PURE__ */ new Set(), c = t, { noSort: f, decoder: p } = c;
  r ? l(c.readEntries) : i = !0;
  function N() {
    const u = /* @__PURE__ */ new Set();
    for (const x of Object.keys(o)) {
      const E = x.split("/");
      if (E.pop(), !!E.length)
        for (let d = 0; d < E.length; d++) {
          const m = E.slice(0, d + 1).join("/") + "/";
          u.add(m);
        }
    }
    for (const x of u)
      if (!(x in o)) {
        const E = new Je(c);
        E.entryName = x, E.attr = 16, E.temporary = !0, e.push(E), o[E.entryName] = E, s.add(E);
      }
  }
  function h() {
    if (i = !0, o = {}, n.diskEntries > (r.length - n.offset) / K.Constants.CENHDR)
      throw K.Errors.DISK_ENTRY_TOO_LARGE();
    e = new Array(n.diskEntries);
    for (var u = n.offset, x = 0; x < e.length; x++) {
      var E = u, d = new Je(c, r);
      d.header = r.slice(E, E += K.Constants.CENHDR), d.entryName = r.slice(E, E += d.header.fileNameLength), d.header.extraLength && (d.extra = r.slice(E, E += d.header.extraLength)), d.header.commentLength && (d.comment = r.slice(E, E + d.header.commentLength)), u += d.header.centralHeaderSize, e[x] = d, o[d.entryName] = d;
    }
    s.clear(), N();
  }
  function l(u) {
    var x = r.length - K.Constants.ENDHDR, E = Math.max(0, x - 65535), d = E, m = r.length, w = -1, I = 0;
    for ((typeof c.trailingSpace == "boolean" ? c.trailingSpace : !1) && (E = 0), x; x >= d; x--)
      if (r[x] === 80) {
        if (r.readUInt32LE(x) === K.Constants.ENDSIG) {
          w = x, I = x, m = x + K.Constants.ENDHDR, d = x - K.Constants.END64HDR;
          continue;
        }
        if (r.readUInt32LE(x) === K.Constants.END64SIG) {
          d = E;
          continue;
        }
        if (r.readUInt32LE(x) === K.Constants.ZIP64SIG) {
          w = x, m = x + K.readBigUInt64LE(r, x + K.Constants.ZIP64SIZE) + K.Constants.ZIP64LEAD;
          break;
        }
      }
    if (w == -1) throw K.Errors.INVALID_FORMAT();
    n.loadFromBinary(r.slice(w, m)), n.commentLength && (a = r.slice(I + K.Constants.ENDHDR)), u && h();
  }
  function b() {
    e.length > 1 && !f && e.sort((u, x) => u.entryName.toLowerCase().localeCompare(x.entryName.toLowerCase()));
  }
  return {
    /**
     * Returns an array of ZipEntry objects existent in the current opened archive
     * @return Array
     */
    get entries() {
      return i || h(), e.filter((u) => !s.has(u));
    },
    /**
     * Archive comment
     * @return {String}
     */
    get comment() {
      return p.decode(a);
    },
    set comment(u) {
      a = K.toBuffer(u, p.encode), n.commentLength = a.length;
    },
    getEntryCount: function() {
      return i ? e.length : n.diskEntries;
    },
    forEach: function(u) {
      this.entries.forEach(u);
    },
    /**
     * Returns a reference to the entry with the given name or null if entry is inexistent
     *
     * @param entryName
     * @return ZipEntry
     */
    getEntry: function(u) {
      return i || h(), o[u] || null;
    },
    /**
     * Adds the given entry to the entry list
     *
     * @param entry
     */
    setEntry: function(u) {
      i || h(), e.push(u), o[u.entryName] = u, n.totalEntries = e.length;
    },
    /**
     * Removes the file with the given name from the entry list.
     *
     * If the entry is a directory, then all nested files and directories will be removed
     * @param entryName
     * @returns {void}
     */
    deleteFile: function(u, x = !0) {
      i || h();
      const E = o[u];
      this.getEntryChildren(E, x).map((m) => m.entryName).forEach(this.deleteEntry);
    },
    /**
     * Removes the entry with the given name from the entry list.
     *
     * @param {string} entryName
     * @returns {void}
     */
    deleteEntry: function(u) {
      i || h();
      const x = o[u], E = e.indexOf(x);
      E >= 0 && (e.splice(E, 1), delete o[u], n.totalEntries = e.length);
    },
    /**
     *  Iterates and returns all nested files and directories of the given entry
     *
     * @param entry
     * @return Array
     */
    getEntryChildren: function(u, x = !0) {
      if (i || h(), typeof u == "object")
        if (u.isDirectory && x) {
          const E = [], d = u.entryName;
          for (const m of e)
            m.entryName.startsWith(d) && E.push(m);
          return E;
        } else
          return [u];
      return [];
    },
    /**
     *  How many child elements entry has
     *
     * @param {ZipEntry} entry
     * @return {integer}
     */
    getChildCount: function(u) {
      if (u && u.isDirectory) {
        const x = this.getEntryChildren(u);
        return x.includes(u) ? x.length - 1 : x.length;
      }
      return 0;
    },
    /**
     * Returns the zip file
     *
     * @return Buffer
     */
    compressToBuffer: function() {
      i || h(), b();
      const u = [], x = [];
      let E = 0, d = 0;
      n.size = 0, n.offset = 0;
      let m = 0;
      for (const v of this.entries) {
        const A = v.getCompressedData();
        v.header.offset = d;
        const y = v.packLocalHeader(), C = y.length + A.length;
        d += C, u.push(y), u.push(A);
        const R = v.packCentralHeader();
        x.push(R), n.size += R.length, E += C + R.length, m++;
      }
      E += n.mainHeaderSize, n.offset = d, n.totalEntries = m, d = 0;
      const w = Buffer.alloc(E);
      for (const v of u)
        v.copy(w, d), d += v.length;
      for (const v of x)
        v.copy(w, d), d += v.length;
      const I = n.toBinary();
      return a && a.copy(I, K.Constants.ENDHDR), I.copy(w, d), r = w, i = !1, w;
    },
    toAsyncBuffer: function(u, x, E, d) {
      try {
        i || h(), b();
        const m = [], w = [];
        let I = 0, v = 0, A = 0;
        n.size = 0, n.offset = 0;
        const y = function(C) {
          if (C.length > 0) {
            const R = C.shift(), L = R.entryName + R.extra.toString();
            E && E(L), R.getCompressedDataAsync(function(P) {
              d && d(L), R.header.offset = v;
              const _ = R.packLocalHeader(), z = _.length + P.length;
              v += z, m.push(_), m.push(P);
              const $ = R.packCentralHeader();
              w.push($), n.size += $.length, I += z + $.length, A++, y(C);
            });
          } else {
            I += n.mainHeaderSize, n.offset = v, n.totalEntries = A, v = 0;
            const R = Buffer.alloc(I);
            m.forEach(function(P) {
              P.copy(R, v), v += P.length;
            }), w.forEach(function(P) {
              P.copy(R, v), v += P.length;
            });
            const L = n.toBinary();
            a && a.copy(L, K.Constants.ENDHDR), L.copy(R, v), r = R, i = !1, u(R);
          }
        };
        y(Array.from(this.entries));
      } catch (m) {
        x(m);
      }
    }
  };
};
const Z = ve, q = Ve, Wt = it, Qt = Xt, le = (...r) => Z.findLast(r, (t) => typeof t == "boolean"), Xe = (...r) => Z.findLast(r, (t) => typeof t == "string"), Kt = (...r) => Z.findLast(r, (t) => typeof t == "function"), Yt = {
  // option "noSort" : if true it disables files sorting
  noSort: !1,
  // read entries during load (initial loading may be slower)
  readEntries: !1,
  // default method is none
  method: Z.Constants.NONE,
  // file system
  fs: null
};
var eo = function(r, t) {
  let e = null;
  const o = Object.assign(/* @__PURE__ */ Object.create(null), Yt);
  r && typeof r == "object" && (r instanceof Uint8Array || (Object.assign(o, r), r = o.input ? o.input : void 0, o.input && delete o.input), Buffer.isBuffer(r) && (e = r, o.method = Z.Constants.BUFFER, r = void 0)), Object.assign(o, t);
  const a = new Z(o);
  if ((typeof o.decoder != "object" || typeof o.decoder.encode != "function" || typeof o.decoder.decode != "function") && (o.decoder = Z.decoder), r && typeof r == "string")
    if (a.fs.existsSync(r))
      o.method = Z.Constants.FILE, o.filename = r, e = a.fs.readFileSync(r);
    else
      throw Z.Errors.INVALID_FILENAME();
  const n = new Qt(e, o), { canonical: i, sanitize: s, zipnamefix: c } = Z;
  function f(l) {
    if (l && n) {
      var b;
      if (typeof l == "string" && (b = n.getEntry(q.posix.normalize(l))), typeof l == "object" && typeof l.entryName < "u" && typeof l.header < "u" && (b = n.getEntry(l.entryName)), b)
        return b;
    }
    return null;
  }
  function p(l) {
    const { join: b, normalize: u, sep: x } = q.posix;
    return b(".", u(x + l.split("\\").join(x) + x));
  }
  function N(l) {
    return l instanceof RegExp ? /* @__PURE__ */ function(b) {
      return function(u) {
        return b.test(u);
      };
    }(l) : typeof l != "function" ? () => !0 : l;
  }
  const h = (l, b) => {
    let u = b.slice(-1);
    return u = u === a.sep ? a.sep : "", q.relative(l, b) + u;
  };
  return {
    /**
     * Extracts the given entry from the archive and returns the content as a Buffer object
     * @param {ZipEntry|string} entry ZipEntry object or String with the full path of the entry
     * @param {Buffer|string} [pass] - password
     * @return Buffer or Null in case of error
     */
    readFile: function(l, b) {
      var u = f(l);
      return u && u.getData(b) || null;
    },
    /**
     * Returns how many child elements has on entry (directories) on files it is always 0
     * @param {ZipEntry|string} entry ZipEntry object or String with the full path of the entry
     * @returns {integer}
     */
    childCount: function(l) {
      const b = f(l);
      if (b)
        return n.getChildCount(b);
    },
    /**
     * Asynchronous readFile
     * @param {ZipEntry|string} entry ZipEntry object or String with the full path of the entry
     * @param {callback} callback
     *
     * @return Buffer or Null in case of error
     */
    readFileAsync: function(l, b) {
      var u = f(l);
      u ? u.getDataAsync(b) : b(null, "getEntry failed for:" + l);
    },
    /**
     * Extracts the given entry from the archive and returns the content as plain text in the given encoding
     * @param {ZipEntry|string} entry - ZipEntry object or String with the full path of the entry
     * @param {string} encoding - Optional. If no encoding is specified utf8 is used
     *
     * @return String
     */
    readAsText: function(l, b) {
      var u = f(l);
      if (u) {
        var x = u.getData();
        if (x && x.length)
          return x.toString(b || "utf8");
      }
      return "";
    },
    /**
     * Asynchronous readAsText
     * @param {ZipEntry|string} entry ZipEntry object or String with the full path of the entry
     * @param {callback} callback
     * @param {string} [encoding] - Optional. If no encoding is specified utf8 is used
     *
     * @return String
     */
    readAsTextAsync: function(l, b, u) {
      var x = f(l);
      x ? x.getDataAsync(function(E, d) {
        if (d) {
          b(E, d);
          return;
        }
        E && E.length ? b(E.toString(u || "utf8")) : b("");
      }) : b("");
    },
    /**
     * Remove the entry from the file or the entry and all it's nested directories and files if the given entry is a directory
     *
     * @param {ZipEntry|string} entry
     * @returns {void}
     */
    deleteFile: function(l, b = !0) {
      var u = f(l);
      u && n.deleteFile(u.entryName, b);
    },
    /**
     * Remove the entry from the file or directory without affecting any nested entries
     *
     * @param {ZipEntry|string} entry
     * @returns {void}
     */
    deleteEntry: function(l) {
      var b = f(l);
      b && n.deleteEntry(b.entryName);
    },
    /**
     * Adds a comment to the zip. The zip must be rewritten after adding the comment.
     *
     * @param {string} comment
     */
    addZipComment: function(l) {
      n.comment = l;
    },
    /**
     * Returns the zip comment
     *
     * @return String
     */
    getZipComment: function() {
      return n.comment || "";
    },
    /**
     * Adds a comment to a specified zipEntry. The zip must be rewritten after adding the comment
     * The comment cannot exceed 65535 characters in length
     *
     * @param {ZipEntry} entry
     * @param {string} comment
     */
    addZipEntryComment: function(l, b) {
      var u = f(l);
      u && (u.comment = b);
    },
    /**
     * Returns the comment of the specified entry
     *
     * @param {ZipEntry} entry
     * @return String
     */
    getZipEntryComment: function(l) {
      var b = f(l);
      return b && b.comment || "";
    },
    /**
     * Updates the content of an existing entry inside the archive. The zip must be rewritten after updating the content
     *
     * @param {ZipEntry} entry
     * @param {Buffer} content
     */
    updateFile: function(l, b) {
      var u = f(l);
      u && u.setData(b);
    },
    /**
     * Adds a file from the disk to the archive
     *
     * @param {string} localPath File to add to zip
     * @param {string} [zipPath] Optional path inside the zip
     * @param {string} [zipName] Optional name for the file
     * @param {string} [comment] Optional file comment
     */
    addLocalFile: function(l, b, u, x) {
      if (a.fs.existsSync(l)) {
        b = b ? p(b) : "";
        const E = q.win32.basename(q.win32.normalize(l));
        b += u || E;
        const d = a.fs.statSync(l), m = d.isFile() ? a.fs.readFileSync(l) : Buffer.alloc(0);
        d.isDirectory() && (b += a.sep), this.addFile(b, m, x, d);
      } else
        throw Z.Errors.FILE_NOT_FOUND(l);
    },
    /**
     * Callback for showing if everything was done.
     *
     * @callback doneCallback
     * @param {Error} err - Error object
     * @param {boolean} done - was request fully completed
     */
    /**
     * Adds a file from the disk to the archive
     *
     * @param {(object|string)} options - options object, if it is string it us used as localPath.
     * @param {string} options.localPath - Local path to the file.
     * @param {string} [options.comment] - Optional file comment.
     * @param {string} [options.zipPath] - Optional path inside the zip
     * @param {string} [options.zipName] - Optional name for the file
     * @param {doneCallback} callback - The callback that handles the response.
     */
    addLocalFileAsync: function(l, b) {
      l = typeof l == "object" ? l : { localPath: l };
      const u = q.resolve(l.localPath), { comment: x } = l;
      let { zipPath: E, zipName: d } = l;
      const m = this;
      a.fs.stat(u, function(w, I) {
        if (w) return b(w, !1);
        E = E ? p(E) : "";
        const v = q.win32.basename(q.win32.normalize(u));
        if (E += d || v, I.isFile())
          a.fs.readFile(u, function(A, y) {
            return A ? b(A, !1) : (m.addFile(E, y, x, I), setImmediate(b, void 0, !0));
          });
        else if (I.isDirectory())
          return E += a.sep, m.addFile(E, Buffer.alloc(0), x, I), setImmediate(b, void 0, !0);
      });
    },
    /**
     * Adds a local directory and all its nested files and directories to the archive
     *
     * @param {string} localPath - local path to the folder
     * @param {string} [zipPath] - optional path inside zip
     * @param {(RegExp|function)} [filter] - optional RegExp or Function if files match will be included.
     */
    addLocalFolder: function(l, b, u) {
      if (u = N(u), b = b ? p(b) : "", l = q.normalize(l), a.fs.existsSync(l)) {
        const x = a.findFiles(l), E = this;
        if (x.length)
          for (const d of x) {
            const m = q.join(b, h(l, d));
            u(m) && E.addLocalFile(d, q.dirname(m));
          }
      } else
        throw Z.Errors.FILE_NOT_FOUND(l);
    },
    /**
     * Asynchronous addLocalFolder
     * @param {string} localPath
     * @param {callback} callback
     * @param {string} [zipPath] optional path inside zip
     * @param {RegExp|function} [filter] optional RegExp or Function if files match will
     *               be included.
     */
    addLocalFolderAsync: function(l, b, u, x) {
      x = N(x), u = u ? p(u) : "", l = q.normalize(l);
      var E = this;
      a.fs.open(l, "r", function(d) {
        if (d && d.code === "ENOENT")
          b(void 0, Z.Errors.FILE_NOT_FOUND(l));
        else if (d)
          b(void 0, d);
        else {
          var m = a.findFiles(l), w = -1, I = function() {
            if (w += 1, w < m.length) {
              var v = m[w], A = h(l, v).split("\\").join("/");
              A = A.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\x20-\x7E]/g, ""), x(A) ? a.fs.stat(v, function(y, C) {
                y && b(void 0, y), C.isFile() ? a.fs.readFile(v, function(R, L) {
                  R ? b(void 0, R) : (E.addFile(u + A, L, "", C), I());
                }) : (E.addFile(u + A + "/", Buffer.alloc(0), "", C), I());
              }) : process.nextTick(() => {
                I();
              });
            } else
              b(!0, void 0);
          };
          I();
        }
      });
    },
    /**
     * Adds a local directory and all its nested files and directories to the archive
     *
     * @param {object | string} options - options object, if it is string it us used as localPath.
     * @param {string} options.localPath - Local path to the folder.
     * @param {string} [options.zipPath] - optional path inside zip.
     * @param {RegExp|function} [options.filter] - optional RegExp or Function if files match will be included.
     * @param {function|string} [options.namefix] - optional function to help fix filename
     * @param {doneCallback} callback - The callback that handles the response.
     *
     */
    addLocalFolderAsync2: function(l, b) {
      const u = this;
      l = typeof l == "object" ? l : { localPath: l }, localPath = q.resolve(p(l.localPath));
      let { zipPath: x, filter: E, namefix: d } = l;
      E instanceof RegExp ? E = /* @__PURE__ */ function(I) {
        return function(v) {
          return I.test(v);
        };
      }(E) : typeof E != "function" && (E = function() {
        return !0;
      }), x = x ? p(x) : "", d == "latin1" && (d = (I) => I.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\x20-\x7E]/g, "")), typeof d != "function" && (d = (I) => I);
      const m = (I) => q.join(x, d(h(localPath, I))), w = (I) => q.win32.basename(q.win32.normalize(d(I)));
      a.fs.open(localPath, "r", function(I) {
        I && I.code === "ENOENT" ? b(void 0, Z.Errors.FILE_NOT_FOUND(localPath)) : I ? b(void 0, I) : a.findFilesAsync(localPath, function(v, A) {
          if (v) return b(v);
          A = A.filter((y) => E(m(y))), A.length || b(void 0, !1), setImmediate(
            A.reverse().reduce(function(y, C) {
              return function(R, L) {
                if (R || L === !1) return setImmediate(y, R, !1);
                u.addLocalFileAsync(
                  {
                    localPath: C,
                    zipPath: q.dirname(m(C)),
                    zipName: w(C)
                  },
                  y
                );
              };
            }, b)
          );
        });
      });
    },
    /**
     * Adds a local directory and all its nested files and directories to the archive
     *
     * @param {string} localPath - path where files will be extracted
     * @param {object} props - optional properties
     * @param {string} [props.zipPath] - optional path inside zip
     * @param {RegExp|function} [props.filter] - optional RegExp or Function if files match will be included.
     * @param {function|string} [props.namefix] - optional function to help fix filename
     */
    addLocalFolderPromise: function(l, b) {
      return new Promise((u, x) => {
        this.addLocalFolderAsync2(Object.assign({ localPath: l }, b), (E, d) => {
          E && x(E), d && u(this);
        });
      });
    },
    /**
     * Allows you to create a entry (file or directory) in the zip file.
     * If you want to create a directory the entryName must end in / and a null buffer should be provided.
     * Comment and attributes are optional
     *
     * @param {string} entryName
     * @param {Buffer | string} content - file content as buffer or utf8 coded string
     * @param {string} [comment] - file comment
     * @param {number | object} [attr] - number as unix file permissions, object as filesystem Stats object
     */
    addFile: function(l, b, u, x) {
      l = c(l);
      let E = f(l);
      const d = E != null;
      d || (E = new Wt(o), E.entryName = l), E.comment = u || "";
      const m = typeof x == "object" && x instanceof a.fs.Stats;
      m && (E.header.time = x.mtime);
      var w = E.isDirectory ? 16 : 0;
      let I = E.isDirectory ? 16384 : 32768;
      return m ? I |= 4095 & x.mode : typeof x == "number" ? I |= 4095 & x : I |= E.isDirectory ? 493 : 420, w = (w | I << 16) >>> 0, E.attr = w, E.setData(b), d || n.setEntry(E), E;
    },
    /**
     * Returns an array of ZipEntry objects representing the files and folders inside the archive
     *
     * @param {string} [password]
     * @returns Array
     */
    getEntries: function(l) {
      return n.password = l, n ? n.entries : [];
    },
    /**
     * Returns a ZipEntry object representing the file or folder specified by ``name``.
     *
     * @param {string} name
     * @return ZipEntry
     */
    getEntry: function(l) {
      return f(l);
    },
    getEntryCount: function() {
      return n.getEntryCount();
    },
    forEach: function(l) {
      return n.forEach(l);
    },
    /**
     * Extracts the given entry to the given targetPath
     * If the entry is a directory inside the archive, the entire directory and it's subdirectories will be extracted
     *
     * @param {string|ZipEntry} entry - ZipEntry object or String with the full path of the entry
     * @param {string} targetPath - Target folder where to write the file
     * @param {boolean} [maintainEntryPath=true] - If maintainEntryPath is true and the entry is inside a folder, the entry folder will be created in targetPath as well. Default is TRUE
     * @param {boolean} [overwrite=false] - If the file already exists at the target path, the file will be overwriten if this is true.
     * @param {boolean} [keepOriginalPermission=false] - The file will be set as the permission from the entry if this is true.
     * @param {string} [outFileName] - String If set will override the filename of the extracted file (Only works if the entry is a file)
     *
     * @return Boolean
     */
    extractEntryTo: function(l, b, u, x, E, d) {
      x = le(!1, x), E = le(!1, E), u = le(!0, u), d = Xe(E, d);
      var m = f(l);
      if (!m)
        throw Z.Errors.NO_ENTRY();
      var w = i(m.entryName), I = s(b, d && !m.isDirectory ? d : u ? w : q.basename(w));
      if (m.isDirectory) {
        var v = n.getEntryChildren(m);
        return v.forEach(function(C) {
          if (C.isDirectory) return;
          var R = C.getData();
          if (!R)
            throw Z.Errors.CANT_EXTRACT_FILE();
          var L = i(C.entryName), P = s(b, u ? L : q.basename(L));
          const _ = E ? C.header.fileAttr : void 0;
          a.writeFileTo(P, R, x, _);
        }), !0;
      }
      var A = m.getData(n.password);
      if (!A) throw Z.Errors.CANT_EXTRACT_FILE();
      if (a.fs.existsSync(I) && !x)
        throw Z.Errors.CANT_OVERRIDE();
      const y = E ? l.header.fileAttr : void 0;
      return a.writeFileTo(I, A, x, y), !0;
    },
    /**
     * Test the archive
     * @param {string} [pass]
     */
    test: function(l) {
      if (!n)
        return !1;
      for (var b in n.entries)
        try {
          if (b.isDirectory)
            continue;
          var u = n.entries[b].getData(l);
          if (!u)
            return !1;
        } catch {
          return !1;
        }
      return !0;
    },
    /**
     * Extracts the entire archive to the given location
     *
     * @param {string} targetPath Target location
     * @param {boolean} [overwrite=false] If the file already exists at the target path, the file will be overwriten if this is true.
     *                  Default is FALSE
     * @param {boolean} [keepOriginalPermission=false] The file will be set as the permission from the entry if this is true.
     *                  Default is FALSE
     * @param {string|Buffer} [pass] password
     */
    extractAllTo: function(l, b, u, x) {
      if (u = le(!1, u), x = Xe(u, x), b = le(!1, b), !n) throw Z.Errors.NO_ZIP();
      n.entries.forEach(function(E) {
        var d = s(l, i(E.entryName));
        if (E.isDirectory) {
          a.makeDir(d);
          return;
        }
        var m = E.getData(x);
        if (!m)
          throw Z.Errors.CANT_EXTRACT_FILE();
        const w = u ? E.header.fileAttr : void 0;
        a.writeFileTo(d, m, b, w);
        try {
          a.fs.utimesSync(d, E.header.time, E.header.time);
        } catch {
          throw Z.Errors.CANT_EXTRACT_FILE();
        }
      });
    },
    /**
     * Asynchronous extractAllTo
     *
     * @param {string} targetPath Target location
     * @param {boolean} [overwrite=false] If the file already exists at the target path, the file will be overwriten if this is true.
     *                  Default is FALSE
     * @param {boolean} [keepOriginalPermission=false] The file will be set as the permission from the entry if this is true.
     *                  Default is FALSE
     * @param {function} callback The callback will be executed when all entries are extracted successfully or any error is thrown.
     */
    extractAllToAsync: function(l, b, u, x) {
      if (x = Kt(b, u, x), u = le(!1, u), b = le(!1, b), !x)
        return new Promise((I, v) => {
          this.extractAllToAsync(l, b, u, function(A) {
            A ? v(A) : I(this);
          });
        });
      if (!n) {
        x(Z.Errors.NO_ZIP());
        return;
      }
      l = q.resolve(l);
      const E = (I) => s(l, q.normalize(i(I.entryName))), d = (I, v) => new Error(I + ': "' + v + '"'), m = [], w = [];
      n.entries.forEach((I) => {
        I.isDirectory ? m.push(I) : w.push(I);
      });
      for (const I of m) {
        const v = E(I), A = u ? I.header.fileAttr : void 0;
        try {
          a.makeDir(v), A && a.fs.chmodSync(v, A), a.fs.utimesSync(v, I.header.time, I.header.time);
        } catch {
          x(d("Unable to create folder", v));
        }
      }
      w.reverse().reduce(function(I, v) {
        return function(A) {
          if (A)
            I(A);
          else {
            const y = q.normalize(i(v.entryName)), C = s(l, y);
            v.getDataAsync(function(R, L) {
              if (L)
                I(L);
              else if (!R)
                I(Z.Errors.CANT_EXTRACT_FILE());
              else {
                const P = u ? v.header.fileAttr : void 0;
                a.writeFileToAsync(C, R, b, P, function(_) {
                  _ || I(d("Unable to write file", C)), a.fs.utimes(C, v.header.time, v.header.time, function(z) {
                    z ? I(d("Unable to set times", C)) : I();
                  });
                });
              }
            });
          }
        };
      }, x)();
    },
    /**
     * Writes the newly created zip file to disk at the specified location or if a zip was opened and no ``targetFileName`` is provided, it will overwrite the opened zip
     *
     * @param {string} targetFileName
     * @param {function} callback
     */
    writeZip: function(l, b) {
      if (arguments.length === 1 && typeof l == "function" && (b = l, l = ""), !l && o.filename && (l = o.filename), !!l) {
        var u = n.compressToBuffer();
        if (u) {
          var x = a.writeFileTo(l, u, !0);
          typeof b == "function" && b(x ? null : new Error("failed"), "");
        }
      }
    },
    /**
             *
             * @param {string} targetFileName
             * @param {object} [props]
             * @param {boolean} [props.overwrite=true] If the file already exists at the target path, the file will be overwriten if this is true.
             * @param {boolean} [props.perm] The file will be set as the permission from the entry if this is true.
    
             * @returns {Promise<void>}
             */
    writeZipPromise: function(l, b) {
      const { overwrite: u, perm: x } = Object.assign({ overwrite: !0 }, b);
      return new Promise((E, d) => {
        !l && o.filename && (l = o.filename), l || d("ADM-ZIP: ZIP File Name Missing"), this.toBufferPromise().then((m) => {
          const w = (I) => I ? E(I) : d("ADM-ZIP: Wasn't able to write zip file");
          a.writeFileToAsync(l, m, u, x, w);
        }, d);
      });
    },
    /**
     * @returns {Promise<Buffer>} A promise to the Buffer.
     */
    toBufferPromise: function() {
      return new Promise((l, b) => {
        n.toAsyncBuffer(l, b);
      });
    },
    /**
     * Returns the content of the entire zip file as a Buffer object
     *
     * @prop {function} [onSuccess]
     * @prop {function} [onFail]
     * @prop {function} [onItemStart]
     * @prop {function} [onItemEnd]
     * @returns {Buffer}
     */
    toBuffer: function(l, b, u, x) {
      return typeof l == "function" ? (n.toAsyncBuffer(l, b, u, x), null) : n.compressToBuffer();
    }
  };
};
const ct = /* @__PURE__ */ Ct(eo);
var Ue = null;
function to(r) {
  try {
    return crypto.getRandomValues(new Uint8Array(r));
  } catch {
  }
  try {
    return ot.randomBytes(r);
  } catch {
  }
  if (!Ue)
    throw Error(
      "Neither WebCryptoAPI nor a crypto module is available. Use bcrypt.setRandomFallback to set an alternative"
    );
  return Ue(r);
}
function oo(r) {
  Ue = r;
}
function je(r, t) {
  if (r = r || Ge, typeof r != "number")
    throw Error(
      "Illegal arguments: " + typeof r + ", " + typeof t
    );
  r < 4 ? r = 4 : r > 31 && (r = 31);
  var e = [];
  return e.push("$2b$"), r < 10 && e.push("0"), e.push(r.toString()), e.push("$"), e.push(De(to(we), we)), e.join("");
}
function st(r, t, e) {
  if (typeof t == "function" && (e = t, t = void 0), typeof r == "function" && (e = r, r = void 0), typeof r > "u") r = Ge;
  else if (typeof r != "number")
    throw Error("illegal arguments: " + typeof r);
  function o(a) {
    re(function() {
      try {
        a(null, je(r));
      } catch (n) {
        a(n);
      }
    });
  }
  if (e) {
    if (typeof e != "function")
      throw Error("Illegal callback: " + typeof e);
    o(e);
  } else
    return new Promise(function(a, n) {
      o(function(i, s) {
        if (i) {
          n(i);
          return;
        }
        a(s);
      });
    });
}
function dt(r, t) {
  if (typeof t > "u" && (t = Ge), typeof t == "number" && (t = je(t)), typeof r != "string" || typeof t != "string")
    throw Error("Illegal arguments: " + typeof r + ", " + typeof t);
  return $e(r, t);
}
function ut(r, t, e, o) {
  function a(n) {
    typeof r == "string" && typeof t == "number" ? st(t, function(i, s) {
      $e(r, s, n, o);
    }) : typeof r == "string" && typeof t == "string" ? $e(r, t, n, o) : re(
      n.bind(
        this,
        Error("Illegal arguments: " + typeof r + ", " + typeof t)
      )
    );
  }
  if (e) {
    if (typeof e != "function")
      throw Error("Illegal callback: " + typeof e);
    a(e);
  } else
    return new Promise(function(n, i) {
      a(function(s, c) {
        if (s) {
          i(s);
          return;
        }
        n(c);
      });
    });
}
function lt(r, t) {
  for (var e = r.length ^ t.length, o = 0; o < r.length; ++o)
    e |= r.charCodeAt(o) ^ t.charCodeAt(o);
  return e === 0;
}
function ao(r, t) {
  if (typeof r != "string" || typeof t != "string")
    throw Error("Illegal arguments: " + typeof r + ", " + typeof t);
  return t.length !== 60 ? !1 : lt(
    dt(r, t.substring(0, t.length - 31)),
    t
  );
}
function ro(r, t, e, o) {
  function a(n) {
    if (typeof r != "string" || typeof t != "string") {
      re(
        n.bind(
          this,
          Error(
            "Illegal arguments: " + typeof r + ", " + typeof t
          )
        )
      );
      return;
    }
    if (t.length !== 60) {
      re(n.bind(this, null, !1));
      return;
    }
    ut(
      r,
      t.substring(0, 29),
      function(i, s) {
        i ? n(i) : n(null, lt(s, t));
      },
      o
    );
  }
  if (e) {
    if (typeof e != "function")
      throw Error("Illegal callback: " + typeof e);
    a(e);
  } else
    return new Promise(function(n, i) {
      a(function(s, c) {
        if (s) {
          i(s);
          return;
        }
        n(c);
      });
    });
}
function no(r) {
  if (typeof r != "string")
    throw Error("Illegal arguments: " + typeof r);
  return parseInt(r.split("$")[2], 10);
}
function io(r) {
  if (typeof r != "string")
    throw Error("Illegal arguments: " + typeof r);
  if (r.length !== 60)
    throw Error("Illegal hash length: " + r.length + " != 60");
  return r.substring(0, 29);
}
function co(r) {
  if (typeof r != "string")
    throw Error("Illegal arguments: " + typeof r);
  return ft(r) > 72;
}
var re = typeof setImmediate == "function" ? setImmediate : typeof scheduler == "object" && typeof scheduler.postTask == "function" ? scheduler.postTask.bind(scheduler) : setTimeout;
function ft(r) {
  for (var t = 0, e = 0, o = 0; o < r.length; ++o)
    e = r.charCodeAt(o), e < 128 ? t += 1 : e < 2048 ? t += 2 : (e & 64512) === 55296 && (r.charCodeAt(o + 1) & 64512) === 56320 ? (++o, t += 4) : t += 3;
  return t;
}
function so(r) {
  for (var t = 0, e, o, a = new Array(ft(r)), n = 0, i = r.length; n < i; ++n)
    e = r.charCodeAt(n), e < 128 ? a[t++] = e : e < 2048 ? (a[t++] = e >> 6 | 192, a[t++] = e & 63 | 128) : (e & 64512) === 55296 && ((o = r.charCodeAt(n + 1)) & 64512) === 56320 ? (e = 65536 + ((e & 1023) << 10) + (o & 1023), ++n, a[t++] = e >> 18 | 240, a[t++] = e >> 12 & 63 | 128, a[t++] = e >> 6 & 63 | 128, a[t++] = e & 63 | 128) : (a[t++] = e >> 12 | 224, a[t++] = e >> 6 & 63 | 128, a[t++] = e & 63 | 128);
  return a;
}
var be = "./ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789".split(""), se = [
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  0,
  1,
  54,
  55,
  56,
  57,
  58,
  59,
  60,
  61,
  62,
  63,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  2,
  3,
  4,
  5,
  6,
  7,
  8,
  9,
  10,
  11,
  12,
  13,
  14,
  15,
  16,
  17,
  18,
  19,
  20,
  21,
  22,
  23,
  24,
  25,
  26,
  27,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  28,
  29,
  30,
  31,
  32,
  33,
  34,
  35,
  36,
  37,
  38,
  39,
  40,
  41,
  42,
  43,
  44,
  45,
  46,
  47,
  48,
  49,
  50,
  51,
  52,
  53,
  -1,
  -1,
  -1,
  -1,
  -1
];
function De(r, t) {
  var e = 0, o = [], a, n;
  if (t <= 0 || t > r.length) throw Error("Illegal len: " + t);
  for (; e < t; ) {
    if (a = r[e++] & 255, o.push(be[a >> 2 & 63]), a = (a & 3) << 4, e >= t) {
      o.push(be[a & 63]);
      break;
    }
    if (n = r[e++] & 255, a |= n >> 4 & 15, o.push(be[a & 63]), a = (n & 15) << 2, e >= t) {
      o.push(be[a & 63]);
      break;
    }
    n = r[e++] & 255, a |= n >> 6 & 3, o.push(be[a & 63]), o.push(be[n & 63]);
  }
  return o.join("");
}
function mt(r, t) {
  var e = 0, o = r.length, a = 0, n = [], i, s, c, f, p, N;
  if (t <= 0) throw Error("Illegal len: " + t);
  for (; e < o - 1 && a < t && (N = r.charCodeAt(e++), i = N < se.length ? se[N] : -1, N = r.charCodeAt(e++), s = N < se.length ? se[N] : -1, !(i == -1 || s == -1 || (p = i << 2 >>> 0, p |= (s & 48) >> 4, n.push(String.fromCharCode(p)), ++a >= t || e >= o) || (N = r.charCodeAt(e++), c = N < se.length ? se[N] : -1, c == -1) || (p = (s & 15) << 4 >>> 0, p |= (c & 60) >> 2, n.push(String.fromCharCode(p)), ++a >= t || e >= o))); )
    N = r.charCodeAt(e++), f = N < se.length ? se[N] : -1, p = (c & 3) << 6 >>> 0, p |= f, n.push(String.fromCharCode(p)), ++a;
  var h = [];
  for (e = 0; e < a; e++) h.push(n[e].charCodeAt(0));
  return h;
}
var we = 16, Ge = 10, uo = 16, lo = 100, We = [
  608135816,
  2242054355,
  320440878,
  57701188,
  2752067618,
  698298832,
  137296536,
  3964562569,
  1160258022,
  953160567,
  3193202383,
  887688300,
  3232508343,
  3380367581,
  1065670069,
  3041331479,
  2450970073,
  2306472731
], Qe = [
  3509652390,
  2564797868,
  805139163,
  3491422135,
  3101798381,
  1780907670,
  3128725573,
  4046225305,
  614570311,
  3012652279,
  134345442,
  2240740374,
  1667834072,
  1901547113,
  2757295779,
  4103290238,
  227898511,
  1921955416,
  1904987480,
  2182433518,
  2069144605,
  3260701109,
  2620446009,
  720527379,
  3318853667,
  677414384,
  3393288472,
  3101374703,
  2390351024,
  1614419982,
  1822297739,
  2954791486,
  3608508353,
  3174124327,
  2024746970,
  1432378464,
  3864339955,
  2857741204,
  1464375394,
  1676153920,
  1439316330,
  715854006,
  3033291828,
  289532110,
  2706671279,
  2087905683,
  3018724369,
  1668267050,
  732546397,
  1947742710,
  3462151702,
  2609353502,
  2950085171,
  1814351708,
  2050118529,
  680887927,
  999245976,
  1800124847,
  3300911131,
  1713906067,
  1641548236,
  4213287313,
  1216130144,
  1575780402,
  4018429277,
  3917837745,
  3693486850,
  3949271944,
  596196993,
  3549867205,
  258830323,
  2213823033,
  772490370,
  2760122372,
  1774776394,
  2652871518,
  566650946,
  4142492826,
  1728879713,
  2882767088,
  1783734482,
  3629395816,
  2517608232,
  2874225571,
  1861159788,
  326777828,
  3124490320,
  2130389656,
  2716951837,
  967770486,
  1724537150,
  2185432712,
  2364442137,
  1164943284,
  2105845187,
  998989502,
  3765401048,
  2244026483,
  1075463327,
  1455516326,
  1322494562,
  910128902,
  469688178,
  1117454909,
  936433444,
  3490320968,
  3675253459,
  1240580251,
  122909385,
  2157517691,
  634681816,
  4142456567,
  3825094682,
  3061402683,
  2540495037,
  79693498,
  3249098678,
  1084186820,
  1583128258,
  426386531,
  1761308591,
  1047286709,
  322548459,
  995290223,
  1845252383,
  2603652396,
  3431023940,
  2942221577,
  3202600964,
  3727903485,
  1712269319,
  422464435,
  3234572375,
  1170764815,
  3523960633,
  3117677531,
  1434042557,
  442511882,
  3600875718,
  1076654713,
  1738483198,
  4213154764,
  2393238008,
  3677496056,
  1014306527,
  4251020053,
  793779912,
  2902807211,
  842905082,
  4246964064,
  1395751752,
  1040244610,
  2656851899,
  3396308128,
  445077038,
  3742853595,
  3577915638,
  679411651,
  2892444358,
  2354009459,
  1767581616,
  3150600392,
  3791627101,
  3102740896,
  284835224,
  4246832056,
  1258075500,
  768725851,
  2589189241,
  3069724005,
  3532540348,
  1274779536,
  3789419226,
  2764799539,
  1660621633,
  3471099624,
  4011903706,
  913787905,
  3497959166,
  737222580,
  2514213453,
  2928710040,
  3937242737,
  1804850592,
  3499020752,
  2949064160,
  2386320175,
  2390070455,
  2415321851,
  4061277028,
  2290661394,
  2416832540,
  1336762016,
  1754252060,
  3520065937,
  3014181293,
  791618072,
  3188594551,
  3933548030,
  2332172193,
  3852520463,
  3043980520,
  413987798,
  3465142937,
  3030929376,
  4245938359,
  2093235073,
  3534596313,
  375366246,
  2157278981,
  2479649556,
  555357303,
  3870105701,
  2008414854,
  3344188149,
  4221384143,
  3956125452,
  2067696032,
  3594591187,
  2921233993,
  2428461,
  544322398,
  577241275,
  1471733935,
  610547355,
  4027169054,
  1432588573,
  1507829418,
  2025931657,
  3646575487,
  545086370,
  48609733,
  2200306550,
  1653985193,
  298326376,
  1316178497,
  3007786442,
  2064951626,
  458293330,
  2589141269,
  3591329599,
  3164325604,
  727753846,
  2179363840,
  146436021,
  1461446943,
  4069977195,
  705550613,
  3059967265,
  3887724982,
  4281599278,
  3313849956,
  1404054877,
  2845806497,
  146425753,
  1854211946,
  1266315497,
  3048417604,
  3681880366,
  3289982499,
  290971e4,
  1235738493,
  2632868024,
  2414719590,
  3970600049,
  1771706367,
  1449415276,
  3266420449,
  422970021,
  1963543593,
  2690192192,
  3826793022,
  1062508698,
  1531092325,
  1804592342,
  2583117782,
  2714934279,
  4024971509,
  1294809318,
  4028980673,
  1289560198,
  2221992742,
  1669523910,
  35572830,
  157838143,
  1052438473,
  1016535060,
  1802137761,
  1753167236,
  1386275462,
  3080475397,
  2857371447,
  1040679964,
  2145300060,
  2390574316,
  1461121720,
  2956646967,
  4031777805,
  4028374788,
  33600511,
  2920084762,
  1018524850,
  629373528,
  3691585981,
  3515945977,
  2091462646,
  2486323059,
  586499841,
  988145025,
  935516892,
  3367335476,
  2599673255,
  2839830854,
  265290510,
  3972581182,
  2759138881,
  3795373465,
  1005194799,
  847297441,
  406762289,
  1314163512,
  1332590856,
  1866599683,
  4127851711,
  750260880,
  613907577,
  1450815602,
  3165620655,
  3734664991,
  3650291728,
  3012275730,
  3704569646,
  1427272223,
  778793252,
  1343938022,
  2676280711,
  2052605720,
  1946737175,
  3164576444,
  3914038668,
  3967478842,
  3682934266,
  1661551462,
  3294938066,
  4011595847,
  840292616,
  3712170807,
  616741398,
  312560963,
  711312465,
  1351876610,
  322626781,
  1910503582,
  271666773,
  2175563734,
  1594956187,
  70604529,
  3617834859,
  1007753275,
  1495573769,
  4069517037,
  2549218298,
  2663038764,
  504708206,
  2263041392,
  3941167025,
  2249088522,
  1514023603,
  1998579484,
  1312622330,
  694541497,
  2582060303,
  2151582166,
  1382467621,
  776784248,
  2618340202,
  3323268794,
  2497899128,
  2784771155,
  503983604,
  4076293799,
  907881277,
  423175695,
  432175456,
  1378068232,
  4145222326,
  3954048622,
  3938656102,
  3820766613,
  2793130115,
  2977904593,
  26017576,
  3274890735,
  3194772133,
  1700274565,
  1756076034,
  4006520079,
  3677328699,
  720338349,
  1533947780,
  354530856,
  688349552,
  3973924725,
  1637815568,
  332179504,
  3949051286,
  53804574,
  2852348879,
  3044236432,
  1282449977,
  3583942155,
  3416972820,
  4006381244,
  1617046695,
  2628476075,
  3002303598,
  1686838959,
  431878346,
  2686675385,
  1700445008,
  1080580658,
  1009431731,
  832498133,
  3223435511,
  2605976345,
  2271191193,
  2516031870,
  1648197032,
  4164389018,
  2548247927,
  300782431,
  375919233,
  238389289,
  3353747414,
  2531188641,
  2019080857,
  1475708069,
  455242339,
  2609103871,
  448939670,
  3451063019,
  1395535956,
  2413381860,
  1841049896,
  1491858159,
  885456874,
  4264095073,
  4001119347,
  1565136089,
  3898914787,
  1108368660,
  540939232,
  1173283510,
  2745871338,
  3681308437,
  4207628240,
  3343053890,
  4016749493,
  1699691293,
  1103962373,
  3625875870,
  2256883143,
  3830138730,
  1031889488,
  3479347698,
  1535977030,
  4236805024,
  3251091107,
  2132092099,
  1774941330,
  1199868427,
  1452454533,
  157007616,
  2904115357,
  342012276,
  595725824,
  1480756522,
  206960106,
  497939518,
  591360097,
  863170706,
  2375253569,
  3596610801,
  1814182875,
  2094937945,
  3421402208,
  1082520231,
  3463918190,
  2785509508,
  435703966,
  3908032597,
  1641649973,
  2842273706,
  3305899714,
  1510255612,
  2148256476,
  2655287854,
  3276092548,
  4258621189,
  236887753,
  3681803219,
  274041037,
  1734335097,
  3815195456,
  3317970021,
  1899903192,
  1026095262,
  4050517792,
  356393447,
  2410691914,
  3873677099,
  3682840055,
  3913112168,
  2491498743,
  4132185628,
  2489919796,
  1091903735,
  1979897079,
  3170134830,
  3567386728,
  3557303409,
  857797738,
  1136121015,
  1342202287,
  507115054,
  2535736646,
  337727348,
  3213592640,
  1301675037,
  2528481711,
  1895095763,
  1721773893,
  3216771564,
  62756741,
  2142006736,
  835421444,
  2531993523,
  1442658625,
  3659876326,
  2882144922,
  676362277,
  1392781812,
  170690266,
  3921047035,
  1759253602,
  3611846912,
  1745797284,
  664899054,
  1329594018,
  3901205900,
  3045908486,
  2062866102,
  2865634940,
  3543621612,
  3464012697,
  1080764994,
  553557557,
  3656615353,
  3996768171,
  991055499,
  499776247,
  1265440854,
  648242737,
  3940784050,
  980351604,
  3713745714,
  1749149687,
  3396870395,
  4211799374,
  3640570775,
  1161844396,
  3125318951,
  1431517754,
  545492359,
  4268468663,
  3499529547,
  1437099964,
  2702547544,
  3433638243,
  2581715763,
  2787789398,
  1060185593,
  1593081372,
  2418618748,
  4260947970,
  69676912,
  2159744348,
  86519011,
  2512459080,
  3838209314,
  1220612927,
  3339683548,
  133810670,
  1090789135,
  1078426020,
  1569222167,
  845107691,
  3583754449,
  4072456591,
  1091646820,
  628848692,
  1613405280,
  3757631651,
  526609435,
  236106946,
  48312990,
  2942717905,
  3402727701,
  1797494240,
  859738849,
  992217954,
  4005476642,
  2243076622,
  3870952857,
  3732016268,
  765654824,
  3490871365,
  2511836413,
  1685915746,
  3888969200,
  1414112111,
  2273134842,
  3281911079,
  4080962846,
  172450625,
  2569994100,
  980381355,
  4109958455,
  2819808352,
  2716589560,
  2568741196,
  3681446669,
  3329971472,
  1835478071,
  660984891,
  3704678404,
  4045999559,
  3422617507,
  3040415634,
  1762651403,
  1719377915,
  3470491036,
  2693910283,
  3642056355,
  3138596744,
  1364962596,
  2073328063,
  1983633131,
  926494387,
  3423689081,
  2150032023,
  4096667949,
  1749200295,
  3328846651,
  309677260,
  2016342300,
  1779581495,
  3079819751,
  111262694,
  1274766160,
  443224088,
  298511866,
  1025883608,
  3806446537,
  1145181785,
  168956806,
  3641502830,
  3584813610,
  1689216846,
  3666258015,
  3200248200,
  1692713982,
  2646376535,
  4042768518,
  1618508792,
  1610833997,
  3523052358,
  4130873264,
  2001055236,
  3610705100,
  2202168115,
  4028541809,
  2961195399,
  1006657119,
  2006996926,
  3186142756,
  1430667929,
  3210227297,
  1314452623,
  4074634658,
  4101304120,
  2273951170,
  1399257539,
  3367210612,
  3027628629,
  1190975929,
  2062231137,
  2333990788,
  2221543033,
  2438960610,
  1181637006,
  548689776,
  2362791313,
  3372408396,
  3104550113,
  3145860560,
  296247880,
  1970579870,
  3078560182,
  3769228297,
  1714227617,
  3291629107,
  3898220290,
  166772364,
  1251581989,
  493813264,
  448347421,
  195405023,
  2709975567,
  677966185,
  3703036547,
  1463355134,
  2715995803,
  1338867538,
  1343315457,
  2802222074,
  2684532164,
  233230375,
  2599980071,
  2000651841,
  3277868038,
  1638401717,
  4028070440,
  3237316320,
  6314154,
  819756386,
  300326615,
  590932579,
  1405279636,
  3267499572,
  3150704214,
  2428286686,
  3959192993,
  3461946742,
  1862657033,
  1266418056,
  963775037,
  2089974820,
  2263052895,
  1917689273,
  448879540,
  3550394620,
  3981727096,
  150775221,
  3627908307,
  1303187396,
  508620638,
  2975983352,
  2726630617,
  1817252668,
  1876281319,
  1457606340,
  908771278,
  3720792119,
  3617206836,
  2455994898,
  1729034894,
  1080033504,
  976866871,
  3556439503,
  2881648439,
  1522871579,
  1555064734,
  1336096578,
  3548522304,
  2579274686,
  3574697629,
  3205460757,
  3593280638,
  3338716283,
  3079412587,
  564236357,
  2993598910,
  1781952180,
  1464380207,
  3163844217,
  3332601554,
  1699332808,
  1393555694,
  1183702653,
  3581086237,
  1288719814,
  691649499,
  2847557200,
  2895455976,
  3193889540,
  2717570544,
  1781354906,
  1676643554,
  2592534050,
  3230253752,
  1126444790,
  2770207658,
  2633158820,
  2210423226,
  2615765581,
  2414155088,
  3127139286,
  673620729,
  2805611233,
  1269405062,
  4015350505,
  3341807571,
  4149409754,
  1057255273,
  2012875353,
  2162469141,
  2276492801,
  2601117357,
  993977747,
  3918593370,
  2654263191,
  753973209,
  36408145,
  2530585658,
  25011837,
  3520020182,
  2088578344,
  530523599,
  2918365339,
  1524020338,
  1518925132,
  3760827505,
  3759777254,
  1202760957,
  3985898139,
  3906192525,
  674977740,
  4174734889,
  2031300136,
  2019492241,
  3983892565,
  4153806404,
  3822280332,
  352677332,
  2297720250,
  60907813,
  90501309,
  3286998549,
  1016092578,
  2535922412,
  2839152426,
  457141659,
  509813237,
  4120667899,
  652014361,
  1966332200,
  2975202805,
  55981186,
  2327461051,
  676427537,
  3255491064,
  2882294119,
  3433927263,
  1307055953,
  942726286,
  933058658,
  2468411793,
  3933900994,
  4215176142,
  1361170020,
  2001714738,
  2830558078,
  3274259782,
  1222529897,
  1679025792,
  2729314320,
  3714953764,
  1770335741,
  151462246,
  3013232138,
  1682292957,
  1483529935,
  471910574,
  1539241949,
  458788160,
  3436315007,
  1807016891,
  3718408830,
  978976581,
  1043663428,
  3165965781,
  1927990952,
  4200891579,
  2372276910,
  3208408903,
  3533431907,
  1412390302,
  2931980059,
  4132332400,
  1947078029,
  3881505623,
  4168226417,
  2941484381,
  1077988104,
  1320477388,
  886195818,
  18198404,
  3786409e3,
  2509781533,
  112762804,
  3463356488,
  1866414978,
  891333506,
  18488651,
  661792760,
  1628790961,
  3885187036,
  3141171499,
  876946877,
  2693282273,
  1372485963,
  791857591,
  2686433993,
  3759982718,
  3167212022,
  3472953795,
  2716379847,
  445679433,
  3561995674,
  3504004811,
  3574258232,
  54117162,
  3331405415,
  2381918588,
  3769707343,
  4154350007,
  1140177722,
  4074052095,
  668550556,
  3214352940,
  367459370,
  261225585,
  2610173221,
  4209349473,
  3468074219,
  3265815641,
  314222801,
  3066103646,
  3808782860,
  282218597,
  3406013506,
  3773591054,
  379116347,
  1285071038,
  846784868,
  2669647154,
  3771962079,
  3550491691,
  2305946142,
  453669953,
  1268987020,
  3317592352,
  3279303384,
  3744833421,
  2610507566,
  3859509063,
  266596637,
  3847019092,
  517658769,
  3462560207,
  3443424879,
  370717030,
  4247526661,
  2224018117,
  4143653529,
  4112773975,
  2788324899,
  2477274417,
  1456262402,
  2901442914,
  1517677493,
  1846949527,
  2295493580,
  3734397586,
  2176403920,
  1280348187,
  1908823572,
  3871786941,
  846861322,
  1172426758,
  3287448474,
  3383383037,
  1655181056,
  3139813346,
  901632758,
  1897031941,
  2986607138,
  3066810236,
  3447102507,
  1393639104,
  373351379,
  950779232,
  625454576,
  3124240540,
  4148612726,
  2007998917,
  544563296,
  2244738638,
  2330496472,
  2058025392,
  1291430526,
  424198748,
  50039436,
  29584100,
  3605783033,
  2429876329,
  2791104160,
  1057563949,
  3255363231,
  3075367218,
  3463963227,
  1469046755,
  985887462
], bt = [
  1332899944,
  1700884034,
  1701343084,
  1684370003,
  1668446532,
  1869963892
];
function Ie(r, t, e, o) {
  var a, n = r[t], i = r[t + 1];
  return n ^= e[0], a = o[n >>> 24], a += o[256 | n >> 16 & 255], a ^= o[512 | n >> 8 & 255], a += o[768 | n & 255], i ^= a ^ e[1], a = o[i >>> 24], a += o[256 | i >> 16 & 255], a ^= o[512 | i >> 8 & 255], a += o[768 | i & 255], n ^= a ^ e[2], a = o[n >>> 24], a += o[256 | n >> 16 & 255], a ^= o[512 | n >> 8 & 255], a += o[768 | n & 255], i ^= a ^ e[3], a = o[i >>> 24], a += o[256 | i >> 16 & 255], a ^= o[512 | i >> 8 & 255], a += o[768 | i & 255], n ^= a ^ e[4], a = o[n >>> 24], a += o[256 | n >> 16 & 255], a ^= o[512 | n >> 8 & 255], a += o[768 | n & 255], i ^= a ^ e[5], a = o[i >>> 24], a += o[256 | i >> 16 & 255], a ^= o[512 | i >> 8 & 255], a += o[768 | i & 255], n ^= a ^ e[6], a = o[n >>> 24], a += o[256 | n >> 16 & 255], a ^= o[512 | n >> 8 & 255], a += o[768 | n & 255], i ^= a ^ e[7], a = o[i >>> 24], a += o[256 | i >> 16 & 255], a ^= o[512 | i >> 8 & 255], a += o[768 | i & 255], n ^= a ^ e[8], a = o[n >>> 24], a += o[256 | n >> 16 & 255], a ^= o[512 | n >> 8 & 255], a += o[768 | n & 255], i ^= a ^ e[9], a = o[i >>> 24], a += o[256 | i >> 16 & 255], a ^= o[512 | i >> 8 & 255], a += o[768 | i & 255], n ^= a ^ e[10], a = o[n >>> 24], a += o[256 | n >> 16 & 255], a ^= o[512 | n >> 8 & 255], a += o[768 | n & 255], i ^= a ^ e[11], a = o[i >>> 24], a += o[256 | i >> 16 & 255], a ^= o[512 | i >> 8 & 255], a += o[768 | i & 255], n ^= a ^ e[12], a = o[n >>> 24], a += o[256 | n >> 16 & 255], a ^= o[512 | n >> 8 & 255], a += o[768 | n & 255], i ^= a ^ e[13], a = o[i >>> 24], a += o[256 | i >> 16 & 255], a ^= o[512 | i >> 8 & 255], a += o[768 | i & 255], n ^= a ^ e[14], a = o[n >>> 24], a += o[256 | n >> 16 & 255], a ^= o[512 | n >> 8 & 255], a += o[768 | n & 255], i ^= a ^ e[15], a = o[i >>> 24], a += o[256 | i >> 16 & 255], a ^= o[512 | i >> 8 & 255], a += o[768 | i & 255], n ^= a ^ e[16], r[t] = i ^ e[uo + 1], r[t + 1] = n, r;
}
function xe(r, t) {
  for (var e = 0, o = 0; e < 4; ++e)
    o = o << 8 | r[t] & 255, t = (t + 1) % r.length;
  return { key: o, offp: t };
}
function Ke(r, t, e) {
  for (var o = 0, a = [0, 0], n = t.length, i = e.length, s, c = 0; c < n; c++)
    s = xe(r, o), o = s.offp, t[c] = t[c] ^ s.key;
  for (c = 0; c < n; c += 2)
    a = Ie(a, 0, t, e), t[c] = a[0], t[c + 1] = a[1];
  for (c = 0; c < i; c += 2)
    a = Ie(a, 0, t, e), e[c] = a[0], e[c + 1] = a[1];
}
function fo(r, t, e, o) {
  for (var a = 0, n = [0, 0], i = e.length, s = o.length, c, f = 0; f < i; f++)
    c = xe(t, a), a = c.offp, e[f] = e[f] ^ c.key;
  for (a = 0, f = 0; f < i; f += 2)
    c = xe(r, a), a = c.offp, n[0] ^= c.key, c = xe(r, a), a = c.offp, n[1] ^= c.key, n = Ie(n, 0, e, o), e[f] = n[0], e[f + 1] = n[1];
  for (f = 0; f < s; f += 2)
    c = xe(r, a), a = c.offp, n[0] ^= c.key, c = xe(r, a), a = c.offp, n[1] ^= c.key, n = Ie(n, 0, e, o), o[f] = n[0], o[f + 1] = n[1];
}
function Ye(r, t, e, o, a) {
  var n = bt.slice(), i = n.length, s;
  if (e < 4 || e > 31)
    if (s = Error("Illegal number of rounds (4-31): " + e), o) {
      re(o.bind(this, s));
      return;
    } else throw s;
  if (t.length !== we)
    if (s = Error(
      "Illegal salt length: " + t.length + " != " + we
    ), o) {
      re(o.bind(this, s));
      return;
    } else throw s;
  e = 1 << e >>> 0;
  var c, f, p = 0, N;
  typeof Int32Array == "function" ? (c = new Int32Array(We), f = new Int32Array(Qe)) : (c = We.slice(), f = Qe.slice()), fo(t, r, c, f);
  function h() {
    if (a && a(p / e), p < e)
      for (var b = Date.now(); p < e && (p = p + 1, Ke(r, c, f), Ke(t, c, f), !(Date.now() - b > lo)); )
        ;
    else {
      for (p = 0; p < 64; p++)
        for (N = 0; N < i >> 1; N++) Ie(n, N << 1, c, f);
      var u = [];
      for (p = 0; p < i; p++)
        u.push((n[p] >> 24 & 255) >>> 0), u.push((n[p] >> 16 & 255) >>> 0), u.push((n[p] >> 8 & 255) >>> 0), u.push((n[p] & 255) >>> 0);
      if (o) {
        o(null, u);
        return;
      } else return u;
    }
    o && re(h);
  }
  if (typeof o < "u")
    h();
  else
    for (var l; ; ) if (typeof (l = h()) < "u") return l || [];
}
function $e(r, t, e, o) {
  var a;
  if (typeof r != "string" || typeof t != "string")
    if (a = Error("Invalid string / salt: Not a string"), e) {
      re(e.bind(this, a));
      return;
    } else throw a;
  var n, i;
  if (t.charAt(0) !== "$" || t.charAt(1) !== "2")
    if (a = Error("Invalid salt version: " + t.substring(0, 2)), e) {
      re(e.bind(this, a));
      return;
    } else throw a;
  if (t.charAt(2) === "$") n = "\0", i = 3;
  else {
    if (n = t.charAt(2), n !== "a" && n !== "b" && n !== "y" || t.charAt(3) !== "$")
      if (a = Error("Invalid salt revision: " + t.substring(2, 4)), e) {
        re(e.bind(this, a));
        return;
      } else throw a;
    i = 4;
  }
  if (t.charAt(i + 2) > "$")
    if (a = Error("Missing salt rounds"), e) {
      re(e.bind(this, a));
      return;
    } else throw a;
  var s = parseInt(t.substring(i, i + 1), 10) * 10, c = parseInt(t.substring(i + 1, i + 2), 10), f = s + c, p = t.substring(i + 3, i + 25);
  r += n >= "a" ? "\0" : "";
  var N = so(r), h = mt(p, we);
  function l(b) {
    var u = [];
    return u.push("$2"), n >= "a" && u.push(n), u.push("$"), f < 10 && u.push("0"), u.push(f.toString()), u.push("$"), u.push(De(h, h.length)), u.push(De(b, bt.length * 4 - 1)), u.join("");
  }
  if (typeof e > "u")
    return l(Ye(N, h, f));
  Ye(
    N,
    h,
    f,
    function(b, u) {
      b ? e(b, null) : e(null, l(u));
    },
    o
  );
}
function mo(r, t) {
  return De(r, t);
}
function bo(r, t) {
  return mt(r, t);
}
const Ae = {
  setRandomFallback: oo,
  genSaltSync: je,
  genSalt: st,
  hashSync: dt,
  hash: ut,
  compareSync: ao,
  compare: ro,
  getRounds: no,
  getSalt: io,
  truncates: co,
  encodeBase64: mo,
  decodeBase64: bo
}, Oe = It(import.meta.url), Y = M.dirname(vt(import.meta.url));
G.isPackaged;
process.env.APP_ROOT = M.join(Y, "..");
const po = "ferreteria.db", xo = G.getPath("userData"), ho = M.join(xo, po), pt = `file:${ho}`;
process.env.DATABASE_URL = pt;
const g = new gt({
  datasources: {
    db: {
      url: pt
    }
  }
});
async function fe(r, t, e, o, a, n) {
  try {
    await (n || g).auditoria.create({
      data: {
        accion: r,
        entidad: t,
        entidadId: e,
        descripcion: o,
        usuarioId: a || (T == null ? void 0 : T.id) || null
      }
    });
  } catch (i) {
    console.error("⚠️ Error registrando auditoría (no crítico):", i);
  }
}
async function Eo() {
  try {
    return (await g.$queryRawUnsafe("PRAGMA user_version;"))[0].user_version;
  } catch (r) {
    return console.error("Error leyendo versión de BD, asumiendo 0:", r), 0;
  }
}
async function et(r) {
  await g.$executeRawUnsafe(`PRAGMA user_version = ${r};`);
}
async function go() {
  console.log("🛠️ Iniciando Gestor de Migraciones...");
  try {
    const r = await Eo();
    console.log(`📂 Versión actual de la Base de Datos: v${r}`), r < 1 && (console.log("✨ Estableciendo base de datos inicial como v1."), await et(1)), r < 2 && (console.log("🚀 [Migración v2] Aplicando cambios de schema..."), await g.$executeRawUnsafe(
      `
        ALTER TABLE "CajaSesion" ADD COLUMN "usuarioId" INTEGER REFERENCES "Usuario"("id");
      `
    ).catch((t) => {
      var e;
      if (!((e = t.message) != null && e.includes("duplicate column"))) throw t;
      console.log("   ⚠️ Columna 'usuarioId' ya existía, omitiendo.");
    }), await g.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS "CajaSesion_usuarioId_idx"
        ON "CajaSesion"("usuarioId");
      `), await g.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS "Abono_clienteId_anulado_ventaId_idx"
        ON "Abono"("clienteId", "anulado", "ventaId");
      `), await et(2), console.log("✅ [Migración v2] Completada exitosamente.")), await g.$queryRawUnsafe("PRAGMA journal_mode = WAL;"), await g.$queryRawUnsafe("PRAGMA synchronous = NORMAL;"), await g.$queryRawUnsafe("PRAGMA foreign_keys = ON;"), await g.$queryRawUnsafe("PRAGMA busy_timeout = 5000;");
  } catch (r) {
    console.error("❌ ERROR CRÍTICO EN MIGRACIÓN:", r), ie.showErrorBox(
      "Error de Actualización",
      `Hubo un error actualizando la base de datos. Contacte a soporte.
` + r
    );
  }
}
async function No() {
  try {
    const r = /* @__PURE__ */ new Date();
    r.setDate(r.getDate() - 180);
    const t = await g.auditoria.deleteMany({
      where: {
        createdAt: { lt: r }
      }
    });
    t.count > 0 ? (console.log(
      `🧹 [Mantenimiento] ${t.count} registros de auditoría antiguos eliminados.`
    ), console.log("✅ [Mantenimiento] Limpieza completada.")) : console.log(
      "✅ [Mantenimiento] Sin registros antiguos de auditoría. No se requiere limpieza."
    );
  } catch (r) {
    console.warn(
      "⚠️ [Mantenimiento] Falló el mantenimiento de BD (no crítico):",
      r
    );
  }
}
const Ce = process.env.VITE_DEV_SERVER_URL, Uo = M.join(process.env.APP_ROOT, "dist-electron"), xt = M.join(process.env.APP_ROOT, "dist"), ht = Ce ? M.join(process.env.APP_ROOT, "public") : xt;
process.env.VITE_PUBLIC = ht;
let Ee = null, T = null;
const ge = M.join(G.getPath("userData"), ".session.json");
function ze(r) {
  try {
    r ? V.writeFileSync(ge, JSON.stringify(r), "utf-8") : V.existsSync(ge) && V.unlinkSync(ge);
  } catch (t) {
    console.error("Error persistiendo sesión:", t);
  }
}
async function ue() {
  try {
    if (!V.existsSync(ge)) return;
    const r = V.readFileSync(ge, "utf-8"), t = JSON.parse(r);
    if (!(t != null && t.id)) return;
    const e = await g.usuario.findUnique({
      where: { id: t.id },
      select: { id: !0, nombre: !0, rol: !0, activo: !0 }
    });
    e && e.activo ? (T = { id: e.id, nombre: e.nombre, rol: e.rol }, console.log(
      `🔑 [SESIÓN] Restaurada automáticamente: ${e.nombre} (ID: ${e.id})`
    )) : (ze(null), console.log("🔓 [SESIÓN] No se restauró: usuario inactivo o eliminado."));
  } catch (r) {
    console.error("Error restaurando sesión desde archivo:", r);
  }
}
async function ce(r, t) {
  const e = await t.venta.aggregate({
    where: {
      clienteId: r,
      anulada: !1
    },
    _sum: { pagoCredito: !0 }
  }), o = await t.abono.aggregate({
    where: {
      clienteId: r,
      anulado: !1,
      ventaId: { not: null }
    },
    _sum: { monto: !0 }
  }), a = await t.abono.aggregate({
    where: {
      clienteId: r,
      anulado: !1,
      ventaId: null
    },
    _sum: { monto: !0 }
  }), n = new Me.Decimal(e._sum.pagoCredito || 0).minus(new Me.Decimal(o._sum.monto || 0)).minus(new Me.Decimal(a._sum.monto || 0));
  await t.cliente.update({
    where: { id: r },
    data: { saldoActual: n }
  });
}
async function wo() {
  try {
    if (console.log("🌱 Iniciando verificación de datos base..."), await g.usuario.count() === 0) {
      const e = await Ae.hash("123", 10);
      await g.usuario.create({
        data: {
          nombre: "Administrador Principal",
          username: "admin",
          password: e,
          rol: "ADMIN",
          permisos: JSON.stringify(["TODO"])
        }
      }), console.log("✅ Usuario 'admin' creado por defecto.");
    }
    await g.unidadMedida.upsert({
      where: { nombre: "UNIDAD" },
      update: {},
      create: { nombre: "UNIDAD", codigo: "UND" }
    }), await g.categoria.upsert({
      where: { nombre: "SIN CATEGORIA" },
      update: { activo: !0 },
      create: { nombre: "SIN CATEGORIA", activo: !0 }
    }), await g.marca.upsert({
      where: { nombre: "GENERICA" },
      update: { activo: !0 },
      create: { nombre: "GENERICA", activo: !0 }
    }), await g.cliente.findFirst({
      where: { nombre: "CF" }
    }) || (await g.cliente.create({
      data: {
        nombre: "CF",
        direccion: "Ciudad",
        nit: "CF",
        telefono: "00000000",
        limiteCredito: 0
      }
    }), console.log("✅ Cliente 'CF' creado por defecto.")), console.log("✨ Datos base verificados correctamente.");
  } catch (r) {
    console.error("❌ Error inicializando datos:", r);
  }
}
function Io(r) {
  const {
    total: t,
    pagoEfectivo: e,
    pagoDeposito: o,
    pagoCredito: a,
    pagoSaldoFavor: n = 0
  } = r, i = e + o + a + n;
  return Math.abs(t - i) > 0.01 ? {
    valido: !1,
    error: `La suma de pagos (Q${i.toFixed(2)}) no coincide con el total (Q${t.toFixed(2)})`
  } : e < 0 || o < 0 || a < 0 || n < 0 ? {
    valido: !1,
    error: "Los montos de pago no pueden ser negativos"
  } : { valido: !0 };
}
async function vo(r, t, e, o) {
  const a = o || g;
  if (!r || r.trim() === "")
    return { valida: !0 };
  const n = r.trim().toUpperCase();
  if (n === "PENDIENTE")
    return { valida: !0 };
  const i = await a.venta.findFirst({
    where: {
      referenciaBancaria: n,
      id: void 0,
      anulada: !1
    }
  });
  if (i)
    return {
      valida: !1,
      error: `La referencia ${r} ya fue usada en la venta #${i.id}`
    };
  const s = await a.abono.findFirst({
    where: {
      referenciaBancaria: n,
      id: void 0,
      anulado: !1
    }
  });
  return s ? {
    valida: !1,
    error: `La referencia ${r} ya fue usada en el abono #${s.id}`
  } : { valida: !0 };
}
function Ao(r) {
  const {
    totalVenta: t,
    efectivoRecibido: e,
    pagoDeposito: o,
    pagoCredito: a,
    pagoSaldoFavor: n = 0
  } = r, i = Math.max(
    0,
    t - o - a - n
  );
  return e > i ? e - i : 0;
}
D.handle("obtener-usuarios", async () => (await g.usuario.findMany({
  orderBy: { nombre: "asc" }
})).map((t) => ({
  ...t,
  permisos: t.permisos ? JSON.parse(t.permisos) : []
})));
D.handle(
  "imprimir-estado-cuenta",
  async (r, { ventaId: t, formato: e }) => {
    var o, a, n;
    try {
      console.log(
        `🖨️ Imprimiendo estado de cuenta - Venta #${t} - Formato: ${e}`
      );
      const i = await g.venta.findUnique({
        where: { id: t },
        include: {
          cliente: !0,
          detalles: {
            include: {
              producto: !0
            }
          }
        }
      });
      if (!i)
        return { success: !1, error: "Venta no encontrada" };
      const s = await g.abono.findMany({
        where: { ventaId: t, anulado: !1 },
        include: {
          usuario: !0
        },
        orderBy: {
          fecha: "asc"
        }
      }), c = await g.configuracion.findFirst(), f = {
        ventaId: i.id,
        cliente: ((o = i.cliente) == null ? void 0 : o.nombre) || "Sin cliente",
        clienteNIT: ((a = i.cliente) == null ? void 0 : a.nit) || "C/F",
        clienteTelefono: ((n = i.cliente) == null ? void 0 : n.telefono) || "",
        fecha: i.createdAt,
        totalVenta: Number(i.total),
        pagoEfectivo: Number(i.pagoEfectivo),
        pagoDeposito: Number(i.pagoDeposito),
        pagoCredito: Number(i.pagoCredito),
        estadoPago: i.estadoPago,
        listaAbonos: s.map((l) => {
          var b;
          return {
            id: l.id,
            fecha: l.fecha,
            monto: Number(l.monto),
            pagoEfectivo: Number(l.pagoEfectivo),
            pagoDeposito: Number(l.pagoDeposito),
            referenciaBancaria: l.referenciaBancaria,
            bancoDeposito: l.bancoDeposito,
            nota: l.nota,
            usuario: ((b = l.usuario) == null ? void 0 : b.nombre) || "Sistema",
            anulado: l.anulado,
            motivoAnulacion: l.motivoAnulacion,
            anuladoPor: l.anuladoPorId
          };
        }),
        config: {
          nombre: (c == null ? void 0 : c.nombre) || "MI EMPRESA",
          direccion: (c == null ? void 0 : c.direccion) || "Ciudad, Guatemala",
          nit: (c == null ? void 0 : c.nit) || "C/F",
          telefono: (c == null ? void 0 : c.telefono) || "",
          mensajeFinal: (c == null ? void 0 : c.mensajeFinal) || "Gracias por su preferencia"
        }
      }, { BrowserWindow: p } = Oe("electron"), N = Oe("path");
      let h;
      if (e === "TICKET") {
        h = new p({
          width: 220,
          // ~58mm
          height: 800,
          show: !1,
          webPreferences: {
            nodeIntegration: !0,
            contextIsolation: !1
          }
        });
        const l = N.join(
          Y,
          "../renderer/HistorialTicketPrint.html"
        );
        h.loadFile(l);
      } else {
        h = new p({
          width: 900,
          height: 1100,
          show: !1,
          webPreferences: {
            nodeIntegration: !0,
            contextIsolation: !1
          }
        });
        const l = N.join(
          Y,
          "../renderer/HistorialAbonosPrint.html"
        );
        h.loadFile(l);
      }
      return h.webContents.on("did-finish-load", () => {
        h.webContents.send("datos-historial", f), setTimeout(() => {
          h.show();
        }, 100);
      }), h.on("closed", () => {
        h = null;
      }), { success: !0 };
    } catch (i) {
      return console.error("❌ Error al imprimir estado de cuenta:", i), {
        success: !1,
        error: i.message
      };
    }
  }
);
D.handle("obtener-inventario", async (r) => {
  try {
    return {
      success: !0,
      data: (await g.producto.findMany({
        include: {
          categoria: !0,
          marca: !0,
          unidadMedida: !0
        },
        orderBy: {
          nombre: "asc"
        }
      })).map((o) => ({
        id: o.id,
        nombre: o.nombre,
        descripcion: o.descripcion,
        codigoBarras: o.codigoBarras,
        precioCompra: Number(o.precioCompra),
        // ⭐ Decimal → Number
        precioVenta: Number(o.precioVenta),
        // ⭐ Decimal → Number
        stock: Number(o.stock),
        // ⭐ Decimal → Number
        stockMinimo: Number(o.stockMinimo),
        // ⭐ Decimal → Number
        activo: o.activo,
        imagen: o.imagen,
        createdAt: o.createdAt,
        updatedAt: o.updatedAt,
        categoriaId: o.categoriaId,
        marcaId: o.marcaId,
        unidadMedidaId: o.unidadMedidaId,
        // Relaciones
        categoria: o.categoria,
        marca: o.marca,
        unidadMedida: o.unidadMedida
      }))
    };
  } catch (t) {
    return console.error("❌ Error en obtener-inventario:", t), {
      success: !1,
      error: t.message
    };
  }
});
const yo = "FERRE-CAMPEON-2024";
D.handle("reset-admin-emergency", async (r, t) => {
  try {
    if (t !== yo)
      return { success: !1, error: "Clave maestra inválida" };
    const e = await Ae.hash("admin123", 10);
    return await g.usuario.upsert({
      where: { username: "admin" },
      update: {
        password: e,
        // Contraseña temporal de rescate (hasheada)
        activo: !0,
        rol: "ADMIN",
        permisos: JSON.stringify(["TODO"])
      },
      create: {
        nombre: "Administrador Sistema",
        username: "admin",
        password: e,
        activo: !0,
        rol: "ADMIN",
        permisos: JSON.stringify(["TODO"])
      }
    }), console.log(
      "⚠️ [RESCATE] El usuario administrador ha sido reseteado por clave maestra."
    ), { success: !0 };
  } catch (e) {
    return console.error("Error en reset de emergencia:", e), { success: !1, error: "Error de base de datos" };
  }
});
D.handle("crear-usuario", async (r, t) => {
  try {
    const e = await Ae.hash(t.password, 10);
    return { success: !0, usuario: await g.usuario.create({
      data: {
        nombre: t.nombre,
        username: t.username,
        password: e,
        rol: t.rol,
        // Guardamos el array como texto
        permisos: JSON.stringify(t.permisos || [])
      }
    }) };
  } catch {
    return {
      success: !1,
      error: "Error al crear usuario (¿Quizás ya existe?)"
    };
  }
});
D.handle("editar-usuario", async (r, t) => {
  try {
    const e = await g.usuario.findUnique({
      where: { id: t.id }
    });
    (e == null ? void 0 : e.username) === "admin" && (t.rol = "ADMIN", t.activo = !0);
    const o = {
      nombre: t.nombre,
      username: t.username,
      rol: t.rol,
      activo: t.activo,
      permisos: JSON.stringify(t.permisos || [])
    };
    t.password && t.password.trim() !== "" && (o.password = await Ae.hash(
      t.password.trim(),
      10
    ));
    const a = await g.usuario.update({
      where: { id: t.id },
      data: o
    }), { password: n, ...i } = a;
    let s = [];
    try {
      s = JSON.parse(a.permisos || "[]");
    } catch {
      s = [];
    }
    return a.rol === "ADMIN" && (s = ["TODO"]), {
      success: !0,
      usuario: { ...i, permisos: s }
    };
  } catch (e) {
    return { success: !1, error: e.message };
  }
});
D.handle("eliminar-usuario", async (r, t) => {
  try {
    const e = await g.usuario.findUnique({ where: { id: t } });
    return e ? e.username === "admin" ? { success: !1, error: "No puedes desactivar al Super Admin" } : (await g.usuario.update({ where: { id: t }, data: { activo: !1 } }), { success: !0 }) : { success: !1, error: "Usuario no encontrado" };
  } catch (e) {
    return { success: !1, error: e.message };
  }
});
D.handle("toggle-usuario-activo", async (r, t) => {
  try {
    const e = await g.usuario.findUnique({ where: { id: Number(t) } });
    return e ? e.username === "admin" ? { success: !1, error: "No puedes modificar al Super Admin" } : (await g.usuario.update({
      where: { id: Number(t) },
      data: { activo: !e.activo }
    }), { success: !0 }) : { success: !1, error: "Usuario no encontrado" };
  } catch (e) {
    return { success: !1, error: e.message };
  }
});
D.handle("login", async (r, { username: t, password: e }) => {
  try {
    const o = await g.usuario.findUnique({ where: { username: t } });
    if (!o) return { success: !1, error: "Usuario no encontrado" };
    if (!await Ae.compare(e, o.password))
      return { success: !1, error: "Contraseña incorrecta" };
    if (!o.activo)
      return { success: !1, error: "Usuario desactivado." };
    const { password: n, ...i } = o;
    let s = [];
    try {
      s = JSON.parse(o.permisos || "[]");
    } catch {
      s = [];
    }
    return o.rol === "ADMIN" && (s = ["TODO"]), T = {
      id: o.id,
      nombre: o.nombre,
      rol: o.rol
    }, ze(T), console.log(
      `🔐 [SESIÓN] Usuario activo: ${o.nombre} (ID: ${o.id})`
    ), {
      success: !0,
      usuario: { ...i, permisos: s }
    };
  } catch (o) {
    return console.error("Error login:", o), { success: !1, error: "Error de servidor" };
  }
});
D.handle("obtener-sesion-activa", async () => (T || await ue(), { success: !0, usuario: T }));
D.handle("cerrar-sesion", async () => (console.log(
  `🔓 [SESIÓN] Cerrando sesión de: ${(T == null ? void 0 : T.nombre) || "?"}`
), T = null, ze(null), { success: !0 }));
D.handle("editar-producto", async (r, ...t) => {
  var e, o, a, n, i, s;
  try {
    let c, f;
    if (t.length === 1 && t[0].id && t[0].datos)
      c = t[0].id, f = t[0].datos, console.log("📝 Formato detectado: objeto único");
    else if (t.length === 2)
      c = t[0], f = t[1], console.log("📝 Formato detectado: dos parámetros");
    else
      throw new Error("Formato de parámetros inválido");
    if (console.log("📝 Editando producto ID:", c), console.log("📝 Datos recibidos:", f), !f || !f.nombre)
      throw new Error("Datos inválidos: falta el nombre del producto");
    const p = await g.producto.findUnique({
      where: { id: Number(c) },
      include: {
        categoria: !0,
        marca: !0,
        unidadMedida: !0
      }
    });
    if (!p)
      throw new Error("Producto no encontrado");
    const N = {
      nombre: f.nombre,
      descripcion: f.descripcion || null,
      codigoBarras: f.codigoBarras || null,
      precioVenta: Number(f.precioVenta),
      stock: Number(f.stock),
      stockMinimo: Number(f.stockMinimo),
      categoriaId: Number(f.categoriaId),
      marcaId: Number(f.marcaId),
      unidadMedidaId: Number(f.unidadMedidaId)
    };
    f.precioCompra !== void 0 && f.precioCompra !== null && (N.precioCompra = Number(f.precioCompra)), f.imagen !== void 0 && (N.imagen = f.imagen), console.log("💾 Datos a actualizar:", N);
    const h = await g.producto.update({
      where: { id: Number(c) },
      data: N,
      include: {
        categoria: !0,
        marca: !0,
        unidadMedida: !0
      }
    }), l = Number(p.stock), b = Number(h.stock), u = b - l;
    if (Math.abs(u) > 1e-3 && await g.movimientoInventario.create({
      data: {
        productoId: h.id,
        tipo: u > 0 ? "ENTRADA" : "SALIDA",
        cantidad: Math.abs(u),
        motivo: `Ajuste manual por edición de producto (${l} → ${b})`,
        usuarioId: f.usuarioId || (T == null ? void 0 : T.id) || null
      }
    }), console.log("✅ Producto actualizado correctamente"), f.usuarioId)
      try {
        const E = {};
        p.nombre !== h.nombre && (E.nombre = {
          anterior: p.nombre,
          nuevo: h.nombre
        }), p.descripcion !== h.descripcion && (E.descripcion = {
          anterior: p.descripcion,
          nuevo: h.descripcion
        }), p.codigoBarras !== h.codigoBarras && (E.codigoBarras = {
          anterior: p.codigoBarras,
          nuevo: h.codigoBarras
        }), Number(p.precioCompra) !== Number(h.precioCompra) && (E.precioCompra = {
          anterior: Number(p.precioCompra),
          nuevo: Number(h.precioCompra)
        }), Number(p.precioVenta) !== Number(h.precioVenta) && (E.precioVenta = {
          anterior: Number(p.precioVenta),
          nuevo: Number(h.precioVenta)
        }), Number(p.stock) !== Number(h.stock) && (E.stock = {
          anterior: Number(p.stock),
          nuevo: Number(h.stock)
        }), Number(p.stockMinimo) !== Number(h.stockMinimo) && (E.stockMinimo = {
          anterior: Number(p.stockMinimo),
          nuevo: Number(h.stockMinimo)
        }), p.categoriaId !== h.categoriaId && (E.categoria = {
          anterior: ((e = p.categoria) == null ? void 0 : e.nombre) || "N/A",
          nuevo: ((o = h.categoria) == null ? void 0 : o.nombre) || "N/A"
        }), p.marcaId !== h.marcaId && (E.marca = {
          anterior: ((a = p.marca) == null ? void 0 : a.nombre) || "N/A",
          nuevo: ((n = h.marca) == null ? void 0 : n.nombre) || "N/A"
        }), p.unidadMedidaId !== h.unidadMedidaId && (E.unidadMedida = {
          anterior: ((i = p.unidadMedida) == null ? void 0 : i.nombre) || "N/A",
          nuevo: ((s = h.unidadMedida) == null ? void 0 : s.nombre) || "N/A"
        }), Object.keys(E).length > 0 && await g.auditoria.create({
          data: {
            accion: "PRODUCTO_EDITADO",
            entidad: "Producto",
            entidadId: h.id,
            // IMPORTANTE: Aquí enviamos el JSON.
            // El frontend ahora lo recibirá y el mapeador lo pondrá bonito.
            descripcion: JSON.stringify(E),
            usuarioId: f.usuarioId,
            createdAt: /* @__PURE__ */ new Date()
          }
        });
      } catch (E) {
        console.warn(
          "⚠️ Error al registrar auditoría (no crítico):",
          E
        );
      }
    return {
      success: !0,
      data: {
        id: h.id,
        nombre: h.nombre,
        descripcion: h.descripcion,
        codigoBarras: h.codigoBarras,
        precioCompra: Number(h.precioCompra),
        precioVenta: Number(h.precioVenta),
        stock: Number(h.stock),
        stockMinimo: Number(h.stockMinimo),
        activo: h.activo,
        imagen: h.imagen,
        createdAt: h.createdAt,
        updatedAt: h.updatedAt,
        categoriaId: h.categoriaId,
        marcaId: h.marcaId,
        unidadMedidaId: h.unidadMedidaId,
        categoria: h.categoria,
        marca: h.marca,
        unidadMedida: h.unidadMedida
      }
    };
  } catch (c) {
    return console.error("❌ Error COMPLETO en editar-producto:", c), console.error("❌ Stack trace:", c.stack), (c == null ? void 0 : c.code) === "P2002" ? {
      success: !1,
      error: "El código de barras ya existe",
      message: "CODIGO_DUPLICADO"
    } : {
      success: !1,
      error: (c == null ? void 0 : c.message) || "Error desconocido al editar producto"
    };
  }
});
D.handle(
  "actualizar-deposito",
  async (r, { id: t, origen: e, referencia: o, banco: a, ventaId: n }) => {
    try {
      return await g.$transaction(async (i) => {
        await i.movimientoCaja.update({
          where: { id: t },
          data: {
            referenciaDeposito: o,
            bancoDeposito: a
          }
        }), e === "VENTA" && n && await i.venta.update({
          where: { id: Number(n) },
          data: {
            referenciaBancaria: o,
            bancoDeposito: a
          }
        });
      }), { success: !0 };
    } catch (i) {
      return console.error("Error al actualizar depósito:", i), { success: !1, error: i.message };
    }
  }
);
D.handle(
  "eliminar-producto",
  async (r, { id: t, usuarioId: e, nuevoEstado: o }) => {
    try {
      const a = Number(t), n = await g.producto.findUnique({
        where: { id: a }
      });
      if (!n) throw new Error("Producto no encontrado");
      const i = !!o;
      await g.producto.update({
        where: { id: a },
        data: { activo: i }
      });
      const s = {
        activo: {
          anterior: n.activo ? "Activo" : "Desactivado",
          nuevo: i ? "Activo" : "Desactivado"
        }
      };
      return await g.auditoria.create({
        data: {
          accion: i ? "PRODUCTO_REACTIVADO" : "PRODUCTO_DESACTIVADO",
          entidad: "Producto",
          entidadId: a,
          descripcion: JSON.stringify(s),
          usuarioId: e ? Number(e) : null
        }
      }), { success: !0 };
    } catch (a) {
      return { success: !1, error: a.message };
    }
  }
);
D.handle("obtener-auditoria-producto", async (r, t) => {
  try {
    const e = await g.auditoria.findMany({
      where: { entidad: "Producto", entidadId: Number(t) },
      orderBy: { createdAt: "desc" },
      include: { usuario: { select: { id: !0, nombre: !0 } } }
    });
    return { success: !0, data: JSON.parse(JSON.stringify(e)) };
  } catch (e) {
    return console.error("❌ Error en obtener-auditoria-producto:", e), { success: !1, error: e.message };
  }
});
D.handle("obtener-auditoria-venta", async (r, t) => {
  try {
    const e = await g.auditoria.findMany({
      where: { entidad: "Venta", entidadId: Number(t) },
      orderBy: { createdAt: "desc" },
      include: { usuario: { select: { id: !0, nombre: !0 } } }
    });
    return { success: !0, data: JSON.parse(JSON.stringify(e)) };
  } catch (e) {
    return console.error("❌ Error en obtener-auditoria-venta:", e), { success: !1, error: e.message };
  }
});
D.handle("validar-sesion-usuario", async (r, t) => {
  try {
    const e = await g.usuario.findUnique({
      where: { id: Number(t) }
    });
    if (!e) return null;
    if (!e.activo)
      return console.warn(
        `⛔ Usuario #${t} está desactivado. Sesión invalidada.`
      ), null;
    const { password: o, ...a } = e;
    let n = [];
    try {
      n = JSON.parse(e.permisos || "[]");
    } catch {
      n = [];
    }
    return e.rol === "ADMIN" && (n = ["TODO"]), { ...a, permisos: n };
  } catch (e) {
    return console.error("Error validando sesión (DB posiblemente ocupada):", e), { __errorDB: !0 };
  }
});
D.handle("actualizar-producto", async (r, t, e) => {
  try {
    const o = await g.producto.update({
      where: {
        id: Number(t)
      },
      data: e
    });
    return { success: !0, data: JSON.parse(JSON.stringify(o)) };
  } catch (o) {
    return console.error("Error actualizando producto con Prisma:", o), { success: !1, error: o.message };
  }
});
D.handle("editar-categoria", async (r, { id: t, nombre: e }) => {
  try {
    const o = e.trim();
    return o ? (await g.categoria.update({
      where: { id: t },
      data: { nombre: o }
    }), { success: !0 }) : { success: !1, error: "El nombre no puede estar vacío." };
  } catch (o) {
    return o.code === "P2002" ? {
      success: !1,
      error: "Ya existe otra categoría con este nombre."
    } : { success: !1, error: o.message };
  }
});
D.handle("eliminar-categoria", async (r, t) => {
  try {
    const e = await g.producto.count({
      where: { categoriaId: t }
    });
    return e > 0 ? (await g.categoria.update({
      where: { id: t },
      data: { activo: !1 }
    }), {
      success: !0,
      tipo: "archivado",
      // Le avisamos al front que fue archivado
      mensaje: `La categoría se archivó porque tiene ${e} productos.`
    }) : (await g.categoria.delete({
      where: { id: t }
    }), {
      success: !0,
      tipo: "eliminado",
      mensaje: "Categoría eliminada permanentemente."
    });
  } catch {
    return { success: !1, error: "Error al eliminar la categoría." };
  }
});
D.handle("reactivar-categoria", async (r, t) => {
  try {
    return await g.categoria.update({
      where: { id: t },
      data: { activo: !0 }
    }), { success: !0 };
  } catch {
    return { success: !1, error: "No se pudo reactivar." };
  }
});
D.handle("reactivar-marca", async (r, t) => {
  try {
    return await g.marca.update({
      where: { id: t },
      data: { activo: !0 }
    }), { success: !0 };
  } catch {
    return { success: !1, error: "No se pudo reactivar." };
  }
});
D.handle("editar-marca", async (r, { id: t, nombre: e }) => {
  try {
    const o = e.trim();
    return o ? (await g.marca.update({
      where: { id: t },
      data: { nombre: o }
    }), { success: !0 }) : { success: !1, error: "El nombre no puede estar vacío." };
  } catch (o) {
    return o.code === "P2002" ? { success: !1, error: "Ya existe otra marca con este nombre." } : { success: !1, error: o.message };
  }
});
D.handle("eliminar-marca", async (r, t) => {
  try {
    const e = await g.producto.count({
      where: { marcaId: t }
    });
    return e > 0 ? (await g.marca.update({
      where: { id: t },
      data: { activo: !1 }
    }), {
      success: !0,
      tipo: "archivado",
      mensaje: `La marca se archivó porque tiene ${e} productos asociados.`
    }) : (await g.marca.delete({
      where: { id: t }
    }), {
      success: !0,
      tipo: "eliminado",
      mensaje: "Marca eliminada permanentemente."
    });
  } catch {
    return { success: !1, error: "Error al eliminar la marca." };
  }
});
D.handle("guardar-categoria", async (r, t) => {
  try {
    const e = t.trim();
    return e ? { success: !0, data: await g.categoria.create({
      data: { nombre: e }
    }) } : { success: !1, error: "El nombre no puede estar vacío." };
  } catch (e) {
    return e.code === "P2002" ? {
      success: !1,
      error: "Ya existe una categoría con este nombre."
    } : (console.error("Error BD:", e), { success: !1, error: "Error inesperado: " + e.message });
  }
});
D.handle("obtener-categorias", async () => {
  try {
    return { success: !0, data: await g.categoria.findMany({
      orderBy: [
        { activo: "desc" },
        // Primero los true (activos)
        { nombre: "asc" }
        // Alfabéticamente
      ]
    }) };
  } catch (r) {
    return console.log(r), { success: !1, error: "Error al cargar categorías." };
  }
});
D.handle("guardar-marca", async (r, t) => {
  try {
    const e = t.trim();
    return e ? { success: !0, data: await g.marca.create({
      data: { nombre: e }
    }) } : { success: !1, error: "El nombre no puede estar vacío." };
  } catch (e) {
    return e.code === "P2002" ? { success: !1, error: "Ya existe una marca con este nombre." } : (console.error("Error BD:", e), { success: !1, error: "Error inesperado: " + e.message });
  }
});
D.handle("obtener-marcas", async () => {
  try {
    return { success: !0, data: await g.marca.findMany({
      orderBy: [
        { activo: "desc" },
        // Primero las true
        { nombre: "asc" }
        // Luego alfabéticamente
      ]
    }) };
  } catch (r) {
    return console.error("Error al obtener marcas:", r), { success: !1, error: "Error al cargar marcas." };
  }
});
D.handle("guardar-producto", async (r, t) => {
  try {
    console.log("Datos recibidos para guardar:", t);
    const e = !t.codigoBarras || t.codigoBarras.trim() === "" ? null : t.codigoBarras, o = await g.$transaction(async (n) => {
      const i = await n.producto.create({
        data: {
          // ... (datos del producto igual que antes)
          nombre: t.nombre,
          codigoBarras: e,
          precioCompra: parseFloat(t.precioCompra),
          precioVenta: parseFloat(t.precioVenta),
          stock: Number(t.stock),
          stockMinimo: Number(t.stockMinimo),
          imagen: t.imagen || "",
          categoria: { connect: { id: Number(t.categoriaId) } },
          marca: { connect: { id: Number(t.marcaId) } },
          unidadMedida: { connect: { id: Number(t.unidadMedidaId) } }
        }
      });
      return Number(t.stock) > 0 && await n.movimientoInventario.create({
        data: {
          productoId: i.id,
          tipo: "ENTRADA",
          cantidad: Number(t.stock),
          motivo: "REGISTRO INICIAL",
          // 🔥 AQUÍ ESTÁ EL CAMBIO:
          // Usamos el ID que viene del frontend. Si falla, usa 1 (Admin)
          usuarioId: Number(t.usuarioId || 1)
        }
      }), i;
    });
    return {
      success: !0,
      data: {
        ...JSON.parse(JSON.stringify(o)),
        precioCompra: Number(o.precioCompra),
        precioVenta: Number(o.precioVenta),
        stock: Number(o.stock),
        stockMinimo: Number(o.stockMinimo)
      }
    };
  } catch (e) {
    return console.error("Error detallado Prisma:", e), e.code === "P2002" ? {
      success: !1,
      error: "El CÓDIGO DE BARRAS ya existe en otro producto."
    } : { success: !1, error: `Error al guardar: ${e.message}` };
  }
});
D.handle(
  "registrar-entrada-stock",
  // 1. Agregamos usuarioId a los argumentos que recibimos
  async (r, { productoId: t, cantidad: e, motivo: o, usuarioId: a }) => {
    try {
      const n = await g.$transaction(async (s) => {
        const c = await s.producto.update({
          where: { id: Number(t) },
          data: {
            stock: {
              increment: Number(e)
            }
          }
        });
        return await s.movimientoInventario.create({
          data: {
            productoId: Number(t),
            tipo: "ENTRADA",
            cantidad: Number(e),
            motivo: o || "Entrada de mercadería",
            // 🔥 CORRECCIÓN AQUÍ:
            // Usamos usuarioId en lugar de "usuario".
            // Si no llega un ID (usuarioId || 1), asignamos el 1 (Admin) por defecto.
            usuarioId: (T == null ? void 0 : T.id) || Number(a || 1)
          }
        }), c;
      }), i = JSON.parse(JSON.stringify(n));
      return {
        success: !0,
        data: {
          ...i,
          precioCompra: Number(i.precioCompra),
          precioVenta: Number(i.precioVenta),
          stock: Number(i.stock)
        }
      };
    } catch (n) {
      return console.error("Error en registrar-entrada-stock:", n), { success: !1, error: n.message };
    }
  }
);
D.handle(
  "registrar-movimiento-stock",
  async (r, { productoId: t, cantidad: e, motivo: o, tipo: a, usuarioId: n }) => {
    try {
      if (a !== "ENTRADA" && a !== "SALIDA")
        throw new Error("Tipo de movimiento inválido.");
      const i = await g.producto.findUnique({
        where: { id: Number(t) },
        select: { id: !0, activo: !0, nombre: !0 }
      });
      if (!i) throw new Error("Producto no encontrado");
      if (!i.activo)
        throw new Error(
          `⛔ El producto "${i.nombre}" está desactivado y no puede ser modificado`
        );
      const s = await g.$transaction(async (f) => {
        if (a === "SALIDA") {
          const h = await f.producto.findUnique({
            where: { id: Number(t) },
            select: { stock: !0, nombre: !0 }
          });
          if (!h) throw new Error("Producto no encontrado");
          if (Number(h.stock) < Number(e))
            throw new Error(
              `Stock insuficiente para "${h.nombre}". Disponible: ${h.stock}, Solicitado: ${e}`
            );
        }
        const p = a === "ENTRADA" ? { increment: Number(e) } : { decrement: Number(e) }, N = await f.producto.update({
          where: { id: Number(t) },
          data: { stock: p }
        });
        return await f.movimientoInventario.create({
          data: {
            productoId: Number(t),
            tipo: a,
            // "ENTRADA" o "SALIDA"
            cantidad: Number(e),
            motivo: o || (a === "ENTRADA" ? "Entrada Manual" : "Salida Manual"),
            usuarioId: (T == null ? void 0 : T.id) || Number(n || 1)
            // Asigna el usuario actual o Admin por defecto
          }
        }), N;
      }), c = JSON.parse(JSON.stringify(s));
      return {
        success: !0,
        data: {
          ...c,
          precioCompra: Number(c.precioCompra),
          precioVenta: Number(c.precioVenta),
          stock: Number(c.stock)
        }
      };
    } catch (i) {
      return console.error("Error en registrar-movimiento-stock:", i), { success: !1, error: i.message };
    }
  }
);
D.handle("imprimir-historial-abonos", async (r, t) => {
  console.log("🚀 [Main] Iniciando proceso de impresión...");
  try {
    const e = t.ventaId;
    let o = t.listaAbonos ?? [];
    const a = await g.configuracion.findFirst(), n = {
      nombre: (a == null ? void 0 : a.nombre) || "MI FERRETERÍA",
      direccion: (a == null ? void 0 : a.direccion) || "Ciudad, Guatemala",
      nit: (a == null ? void 0 : a.nit) || "C/F",
      telefono: (a == null ? void 0 : a.telefono) || "",
      mensajeFinal: (a == null ? void 0 : a.mensajeFinal) || "¡Gracias por su preferencia!"
    };
    if (!e) {
      const l = t.ventas || [], b = t.listaAbonos || [], u = l.filter((y) => !y.anulada).reduce((y, C) => y + Number(C.pagoCredito || 0), 0), x = b.filter((y) => !y.anulado && y.ventaId != null).reduce((y, C) => y + Number(C.monto || 0), 0), E = b.filter((y) => !y.anulado && y.ventaId == null).reduce((y, C) => y + Number(C.monto || 0), 0), d = Math.max(
        0,
        u - x - E
      ), m = [];
      for (const y of l.filter((C) => !C.anulada))
        m.push({
          tipo: "VENTA",
          id: y.id,
          fecha: y.createdAt,
          descripcion: `Venta #${y.id}`,
          monto: Number(y.pagoCredito || y.total || 0),
          // ← muestra el crédito si existe
          credito: Number(y.pagoCredito || 0),
          estadoPago: y.estadoPago
        });
      for (const y of b.filter((C) => !C.anulado))
        m.push({
          tipo: y.ventaId ? "ABONO" : "ANTICIPO",
          id: y.id,
          ventaId: y.ventaId,
          fecha: y.fecha,
          descripcion: y.ventaId ? `Abono Venta #${y.ventaId}` : "Saldo a Favor",
          monto: Number(y.monto || 0),
          metodoPago: Number(y.pagoDeposito || 0) > 0 ? "DEPOSITO" : "EFECTIVO"
        });
      m.sort(
        (y, C) => new Date(C.fecha).getTime() - new Date(y.fecha).getTime()
      );
      const w = m.slice(0, 10), I = {
        // Modo resumen global
        modoGlobal: !0,
        clienteNombre: t.clienteNombre || "Cliente",
        clienteNit: t.clienteNit || "C/F",
        saldoActual: Number(t.saldoActual || 0),
        // Cifras calculadas
        deudaTotal: u,
        totalAbonado: x,
        totalAnticipos: E,
        saldoPendiente: d,
        // Detalle de movimientos
        ultimosMovimientos: w,
        // Contadores
        totalVentas: l.filter((y) => !y.anulada).length,
        ventasPendientes: l.filter(
          (y) => !y.anulada && (y.estadoPago === "PENDIENTE" || y.estadoPago === "PARCIAL")
        ).length,
        // Para compatibilidad con el ticket
        ventaId: null,
        listaAbonos: b,
        config: n
      }, v = t.formato || "TICKET";
      let A;
      if (v === "CARTA") {
        A = new oe({
          title: "Estado de Cuenta - Carta",
          width: 850,
          height: 650,
          show: !0,
          webPreferences: { nodeIntegration: !0, contextIsolation: !1 }
        });
        const y = G.isPackaged ? `file://${M.join(Y, "../dist/index.html")}#/imprimir-historial-carta` : "http://localhost:5173/#/imprimir-historial-carta", C = `ventana-historial-lista-${Date.now()}-${Math.random()}`;
        D.once(C, (R) => {
          R.sender.send("datos-historial", I);
        }), await A.loadURL(
          `${y}?channel=${encodeURIComponent(C)}`
        );
      } else {
        A = new oe({
          title: "Estado de Cuenta - Ticket",
          width: 350,
          height: 700,
          show: !0,
          webPreferences: { nodeIntegration: !0, contextIsolation: !1 }
        });
        const y = G.isPackaged ? `file://${M.join(Y, "../dist/index.html")}#/imprimir-historial-ticket` : "http://localhost:5173/#/imprimir-historial-ticket", C = `ventana-historial-lista-${Date.now()}-${Math.random()}`;
        D.once(C, (R) => {
          R.sender.send("datos-historial", I);
        }), await A.loadURL(
          `${y}?channel=${encodeURIComponent(C)}`
        );
      }
      return { success: !0 };
    }
    e && (o = (await g.abono.findMany({
      where: { ventaId: Number(e) },
      include: { usuario: !0, anuladoPor: !0 },
      orderBy: { fecha: "asc" }
    })).map((b) => {
      var u, x;
      return {
        id: b.id,
        monto: Number(b.monto),
        fecha: b.fecha,
        nota: b.nota || "Abono a cuenta",
        anulado: b.anulado,
        motivoAnulacion: b.motivoAnulacion,
        usuario: ((u = b.usuario) == null ? void 0 : u.nombre) || "Sistema",
        anuladoPor: ((x = b.anuladoPor) == null ? void 0 : x.nombre) || "Admin",
        pagoEfectivo: Number(b.pagoEfectivo || 0),
        pagoDeposito: Number(b.pagoDeposito || 0),
        referenciaBancaria: b.referenciaBancaria || null,
        bancoDeposito: b.bancoDeposito || null
      };
    }), console.log("✅ [Main] Abonos re-consultados desde DB:", {
      ventaId: e,
      total: o.length,
      anulados: o.filter((b) => b.anulado).length
    }));
    let i = Number(t.pagoEfectivo || 0), s = Number(t.pagoDeposito || 0), c = Number(t.pagoCredito || 0), f = t.estadoPago || "";
    if (e) {
      const l = await g.venta.findUnique({
        where: { id: Number(e) }
      });
      l && (i = Number(l.pagoEfectivo || 0), s = Number(l.pagoDeposito || 0), c = Number(l.pagoCredito || 0), f = l.estadoPago);
    }
    const p = {
      ...t,
      modoGlobal: !1,
      listaAbonos: o,
      config: n,
      pagoEfectivo: i,
      pagoDeposito: s,
      pagoCredito: c,
      estadoPago: f
    }, N = t.formato || "TICKET";
    let h;
    if (N === "CARTA") {
      h = new oe({
        title: "Imprimir Estado de Cuenta - Carta",
        width: 850,
        height: 650,
        show: !0,
        webPreferences: {
          nodeIntegration: !0,
          contextIsolation: !1
        }
      });
      const l = G.isPackaged ? `file://${M.join(Y, "../dist/index.html")}#/imprimir-historial-carta` : "http://localhost:5173/#/imprimir-historial-carta", b = `ventana-historial-lista-${Date.now()}-${Math.random()}`;
      D.once(b, (u) => {
        u.sender.send("datos-historial", p);
      }), await h.loadURL(
        `${l}?channel=${encodeURIComponent(b)}`
      );
    } else {
      h = new oe({
        title: "Imprimir Estado de Cuenta - Ticket",
        width: 350,
        // Ancho correcto
        height: 650,
        show: !0,
        webPreferences: {
          nodeIntegration: !0,
          contextIsolation: !1
        }
      });
      const l = G.isPackaged ? `file://${M.join(Y, "../dist/index.html")}#/imprimir-historial-ticket` : "http://localhost:5173/#/imprimir-historial-ticket", b = `ventana-historial-lista-${Date.now()}-${Math.random()}`;
      D.once(b, (u) => {
        u.sender.send("datos-historial", p);
      }), await h.loadURL(
        `${l}?channel=${encodeURIComponent(b)}`
      );
    }
    return { success: !0 };
  } catch (e) {
    return console.error("❌ Error en impresión:", e), { success: !1, error: e.message };
  }
});
D.handle("obtener-abonos-sesion-actual", async () => {
  try {
    const r = await g.cajaSesion.findFirst({
      where: { estado: "ABIERTA" }
    });
    if (!r) return [];
    const t = r.fechaInicio, o = (await g.abono.findMany({
      where: {
        fecha: { gte: t }
        // 🔥 FIX BUG #3.1: Eliminado el filtro `ventaId: { not: null }`.
        // Ahora se traen TODOS los abonos del turno (con y sin venta).
      },
      include: {
        usuario: { select: { nombre: !0 } },
        venta: {
          select: {
            id: !0,
            cliente: { select: { nombre: !0 } }
          }
        }
      },
      orderBy: { fecha: "desc" }
    })).map((a) => {
      const n = Number(a.pagoDeposito || 0), i = Number(a.pagoEfectivo || 0);
      let s;
      return n > 0 && i === 0 ? s = "DEPOSITO" : i > 0 && n === 0 ? s = "EFECTIVO" : n > 0 && i > 0 ? s = "MIXTO" : s = "EFECTIVO", {
        ...a,
        monto: Number(a.monto),
        pagoEfectivo: i,
        pagoDeposito: n,
        // 🔥 FIX BUG #3.1: Incluir `nota` explícitamente para que el frontend
        // pueda detectar "saldo a favor" y clasificar correctamente el abono.
        nota: a.nota || null,
        metodoPago: s,
        anulado: a.anulado,
        motivoAnulacion: a.motivoAnulacion || null
      };
    });
    return JSON.parse(JSON.stringify(o));
  } catch (r) {
    return console.error("Error obteniendo abonos sesión:", r), [];
  }
});
D.handle("imprimir-ticket-abono", async (r, t) => {
  try {
    console.log("🖨️ Preparando recibo de abono...", t);
    const e = await g.configuracion.findFirst(), o = {
      ...t,
      empresaNombre: (e == null ? void 0 : e.nombre) || "Mi Empresa",
      empresaDireccion: (e == null ? void 0 : e.direccion) || "Ciudad",
      empresaTel: (e == null ? void 0 : e.telefono) || "",
      empresaNit: (e == null ? void 0 : e.nit) || ""
    }, a = oe.getFocusedWindow(), n = t.formato || "ticket", i = n === "carta" || n === "CARTA";
    let s = new oe({
      show: !1,
      parent: a || void 0,
      modal: !0,
      width: i ? 850 : 350,
      height: i ? 600 : 650,
      title: i ? "Imprimir Recibo - Carta" : "Imprimir Recibo - Ticket",
      autoHideMenuBar: !0,
      minimizable: !1,
      webPreferences: {
        nodeIntegration: !0,
        contextIsolation: !1
      }
    });
    const c = process.env.NODE_ENV === "development", f = i ? "imprimir-abono-carta" : "imprimir-ticket-abono", p = c ? `http://localhost:5173/#/${f}` : `file://${M.join(Y, "../dist/index.html")}#/${f}`;
    return await s.loadURL(p), D.removeHandler("guardar-pdf-abono"), D.once("ventana-ticket-lista", (N) => {
      s && !s.isDestroyed() && (s.webContents.send(
        "datos-para-imprimir",
        o
      ), s.show(), s.focus());
    }), D.handle("guardar-pdf-abono", async () => {
      if (!s || s.isDestroyed())
        return { success: !1, error: "Ventana cerrada" };
      const { filePath: N, canceled: h } = await ie.showSaveDialog(
        s,
        {
          title: "Guardar Recibo de Abono",
          defaultPath: `Recibo_Abono_${t.idVenta ?? ""}_${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.pdf`,
          filters: [{ name: "PDF", extensions: ["pdf"] }]
        }
      );
      if (h || !N)
        return { success: !1, message: "Cancelado" };
      const l = await s.webContents.printToPDF({
        printBackground: !0,
        margins: { marginType: "none" },
        pageSize: i ? "Letter" : { width: 8e4, height: 6e5 }
      });
      return V.writeFileSync(N, l), { success: !0 };
    }), s.on("closed", () => {
      D.removeHandler("guardar-pdf-abono");
    }), { success: !0 };
  } catch (e) {
    return console.error("Error imprimiendo:", e), { success: !1, error: e.message };
  }
});
D.handle("anular-abono", async (r, t) => {
  console.log("🔄 [ANULAR-ABONO] Iniciando proceso..."), console.log("📦 Payload:", t);
  try {
    const { abonoId: e, motivo: o, usuarioId: a } = t;
    if (!e) throw new Error("ID de abono no proporcionado.");
    T || await ue();
    const n = (T == null ? void 0 : T.id) || (a ? Number(a) : null);
    if (!n)
      throw new Error("⛔ No hay sesión activa. Inicia sesión primero.");
    return await g.$transaction(async (i) => {
      const s = await i.cajaSesion.findFirst({
        where: { estado: "ABIERTA" }
      });
      if (!s)
        throw new Error(
          "No se puede anular sin una caja abierta. Abre la caja primero."
        );
      const c = await i.abono.findUnique({
        where: { id: Number(e) },
        include: {
          venta: {
            include: {
              abonos: !0
              // Necesario para recalcular
            }
          }
        }
      });
      if (!c) throw new Error("El abono no existe.");
      if (c.anulado) throw new Error("Este abono ya fue anulado.");
      const f = Number(c.monto);
      if (console.log(`💰 Monto a anular: Q${f.toFixed(2)}`), await i.abono.update({
        where: { id: c.id },
        data: {
          anulado: !0,
          motivoAnulacion: o || "Sin motivo especificado",
          anuladoPorId: n,
          fechaAnulacion: /* @__PURE__ */ new Date()
        }
      }), console.log("✅ Abono marcado como anulado"), await i.cliente.update({
        where: { id: c.clienteId },
        data: { saldoActual: { increment: f } }
      }), await ce(c.clienteId, i), console.log("✅ Deuda devuelta al cliente"), s) {
        const p = Number(c.pagoEfectivo || 0), N = Number(c.pagoDeposito || 0);
        p > 0 && await i.movimientoCaja.create({
          data: {
            cajaSesionId: s.id,
            tipo: "EGRESO",
            metodoPago: "EFECTIVO",
            monto: p,
            descripcion: `ANULACIÓN ABONO #${c.id} - Efectivo: ${o}`,
            ventaId: c.ventaId,
            usuarioId: n
          }
        }), N > 0 && await i.movimientoCaja.create({
          data: {
            cajaSesionId: s.id,
            tipo: "EGRESO",
            metodoPago: "DEPOSITO",
            monto: N,
            // ✅ El motivo de anulación va en descripcion, NO en referenciaDeposito
            descripcion: c.ventaId ? `ANULACIÓN ABONO #${c.id} - Depósito: ${o}` : `ANULACIÓN SALDO A FAVOR #${c.id} - ${o}`,
            // ✅ Se conserva la referencia original para trazabilidad bancaria
            referenciaDeposito: c.referenciaBancaria || null,
            bancoDeposito: c.bancoDeposito || null,
            ventaId: c.ventaId,
            usuarioId: n
          }
        }), p === 0 && N === 0 && await i.movimientoCaja.create({
          data: {
            cajaSesionId: s.id,
            tipo: "EGRESO",
            metodoPago: "EFECTIVO",
            monto: f,
            descripcion: `ANULACIÓN ABONO #${c.id}: ${o}`,
            ventaId: c.ventaId,
            usuarioId: n
          }
        }), console.log("✅ Movimiento de caja registrado");
      }
      if (c.ventaId && c.venta) {
        const p = Number(c.venta.pagoCredito || 0), N = Number(c.venta.total), h = c.venta.abonos.reduce((x, E) => {
          if (E.id === c.id || E.anulado) return x;
          const d = (E.nota || "").toLowerCase().includes("saldo a favor"), m = Number(E.pagoEfectivo || 0) === 0 && Number(E.pagoDeposito || 0) === 0;
          return d || m && Number(E.monto) > 0 ? x : x + Number(E.monto);
        }, 0), b = (p > 0 ? p : N) - h, u = b > 0.01 ? "PENDIENTE" : "PAGADO";
        await i.venta.update({
          where: { id: c.ventaId },
          data: { estadoPago: u }
        }), console.log(`✅ Estado de venta #${c.ventaId}: ${u}`), console.log(`   📊 Total: Q${N.toFixed(2)}`), console.log(`   💵 Abonado: Q${h.toFixed(2)}`), console.log(`   🔴 Deuda: Q${b.toFixed(2)}`);
      }
      return console.log("✅ [ANULAR-ABONO] Proceso completado con éxito"), { success: !0 };
    });
  } catch (e) {
    return console.error("❌ [ANULAR-ABONO] Error:", e.message), { success: !1, error: e.message };
  }
});
D.handle(
  "registrar-ingreso-masivo",
  // 1. Agregamos usuarioId aquí también
  async (r, { listaProductos: t, motivoGeneral: e, usuarioId: o }) => {
    try {
      return { success: !0, count: (await g.$transaction(async (n) => {
        const i = [];
        for (const s of t) {
          const c = await n.producto.update({
            where: { id: Number(s.id) },
            data: { stock: { increment: Number(s.cantidad) } }
          });
          await n.movimientoInventario.create({
            data: {
              productoId: c.id,
              tipo: "ENTRADA",
              cantidad: Number(s.cantidad),
              motivo: e || "Ingreso por lote / Camión",
              // 🔥 CORRECCIÓN AQUÍ TAMBIÉN:
              usuarioId: (T == null ? void 0 : T.id) || Number(o || 1)
            }
          }), i.push(c);
        }
        return i;
      })).length };
    } catch (a) {
      return { success: !1, error: a.message };
    }
  }
);
D.handle(
  "registrar-venta",
  async (r, {
    carrito: t,
    clienteId: e,
    usuarioId: o,
    total: a,
    pagoEfectivo: n = 0,
    pagoDeposito: i = 0,
    pagoCredito: s = 0,
    pagoSaldoFavor: c = 0,
    efectivoRecibido: f = 0,
    referenciaDeposito: p = null,
    bancoDeposito: N = null,
    pagoCon: h = 0,
    tipoPago: l = "CONTADO",
    estadoEntrega: b = "ENTREGADO",
    fechaEntrega: u = null,
    notas: x = null
  }) => {
    console.log("📦 [REGISTRAR-VENTA] Iniciando proceso...");
    try {
      if (typeof t == "string")
        try {
          t = JSON.parse(t);
        } catch {
          t = [];
        }
      if (!Array.isArray(t) || t.length === 0)
        throw new Error("El carrito está vacío o es inválido");
      const E = t.reduce((C, R) => {
        const L = Number(R.precioVenta) || 0, P = Number(R.cantidadVenta) || 0, _ = Number(R.descuento) || 0;
        return C + (L * P - _);
      }, 0);
      if (Math.abs(E - Number(a)) > 0.01)
        throw new Error(
          `⛔ Total inconsistente: enviado Q${Number(a).toFixed(2)}, calculado Q${E.toFixed(2)}. Reinicia la venta.`
        );
      T || await ue();
      const d = (T == null ? void 0 : T.id) || (o ? Number(o) : null);
      if (!d)
        throw new Error("⛔ No hay sesión activa. Inicia sesión primero.");
      if (!await g.cajaSesion.findFirst({
        where: { estado: "ABIERTA" }
      }))
        throw new Error("⛔ No hay caja abierta. Debe abrir caja primero.");
      const w = await g.usuario.findUnique({
        where: { id: Number(d) }
      });
      if (!w) throw new Error("Usuario no encontrado");
      if (!w.activo)
        throw new Error("Usuario desactivado, no puede registrar ventas");
      const I = Io({
        total: Number(a),
        pagoEfectivo: Number(n),
        pagoDeposito: Number(i),
        pagoCredito: Number(s),
        pagoSaldoFavor: Number(c) || 0
      });
      if (!I.valido)
        throw new Error(I.error);
      if (Number(i) > 0 && (!p || p.trim() === "") && (p = "PENDIENTE"), Number(s) > 0) {
        if (!e)
          throw new Error(
            "⛔ Debe seleccionar un cliente para ventas a crédito"
          );
        const C = await g.cliente.findUnique({
          where: { id: Number(e) }
        });
        if (!C) throw new Error("Cliente no encontrado");
        if (!C.activo)
          throw new Error(
            "⛔ El cliente está desactivado y no puede realizar esta operación"
          );
        const R = (C.nombre || "").toUpperCase().trim(), L = (C.nit || "").toUpperCase().trim(), P = ["CF", "C/F", "C.F.", "C-F"], _ = R === "CONSUMIDOR FINAL" || R.startsWith("CONSUMIDOR F"), z = P.includes(L) && !R;
        if (_ || z)
          throw new Error(
            "⛔ No se puede otorgar crédito a Consumidor Final. Seleccione un cliente registrado."
          );
        if (Number(C.saldoActual) < 0) {
          const $ = Math.abs(Number(C.saldoActual));
          if (Number(c) < $ && Number(a) >= $)
            throw new Error(
              `⛔ El cliente tiene Q${$.toFixed(2)} a favor. Debe consumirlos totalmente antes de solicitar crédito adicional.`
            );
        }
      }
      const v = Ao({
        totalVenta: Number(a),
        efectivoRecibido: Number(f),
        pagoDeposito: Number(i),
        pagoCredito: Number(s),
        pagoSaldoFavor: Number(c) || 0
      }), A = Number(s) > 0 ? "PENDIENTE" : "PAGADO";
      return { success: !0, data: await g.$transaction(async (C) => {
        const R = await C.cajaSesion.findFirst({
          where: { estado: "ABIERTA" }
        });
        if (!R)
          throw new Error(
            "⛔ La caja fue cerrada durante la operación. Intente nuevamente."
          );
        if (Number(i) > 0 && p) {
          const _ = await vo(
            p,
            void 0,
            void 0,
            C
          );
          if (!_.valida) throw new Error(_.error);
        }
        for (const _ of t) {
          const z = await C.producto.update({
            where: { id: _.id },
            data: { stock: { decrement: Number(_.cantidadVenta) } },
            select: { id: !0, nombre: !0, stock: !0 }
          });
          if (Number(z.stock) < 0) {
            const $ = Number(z.stock) + Number(_.cantidadVenta);
            throw new Error(
              `Stock insuficiente para ${z.nombre}. Disponible: ${$}, Solicitado: ${_.cantidadVenta}`
            );
          }
        }
        const L = await C.venta.create({
          data: {
            total: Number(a),
            pagoEfectivo: Number(n),
            pagoDeposito: Number(i),
            pagoCredito: Number(s),
            referenciaBancaria: (p == null ? void 0 : p.trim().toUpperCase()) || null,
            bancoDeposito: (N == null ? void 0 : N.trim()) || null,
            pagoCon: Number(f),
            cambio: Number(v),
            clienteId: e ? Number(e) : null,
            usuarioId: d,
            estadoPago: A,
            estadoEntrega: b,
            tipoPago: A === "PENDIENTE" ? "CREDITO" : "CONTADO",
            fechaEntrega: u,
            notas: x,
            detalles: {
              create: t.map((_) => ({
                productoId: _.id,
                cantidad: Number(_.cantidadVenta),
                precioUnit: Number(_.precioVenta),
                descuento: Number(_.descuento || 0),
                subtotal: Number(_.precioVenta) * Number(_.cantidadVenta) - Number(_.descuento || 0)
              }))
            }
          },
          include: { usuario: !0, cliente: !0 }
        });
        if (await C.movimientoInventario.createMany({
          data: t.map((_) => ({
            productoId: _.id,
            tipo: "SALIDA",
            cantidad: Number(_.cantidadVenta),
            motivo: `Venta #${L.id}`,
            usuarioId: d
          }))
        }), Number(n) > 0 && await C.movimientoCaja.create({
          data: {
            cajaSesionId: R.id,
            tipo: "INGRESO",
            metodoPago: "EFECTIVO",
            monto: Number(n),
            descripcion: `Venta #${L.id} - Pago Efectivo`,
            ventaId: L.id,
            usuarioId: d
          }
        }), Number(i) > 0 && await C.movimientoCaja.create({
          data: {
            cajaSesionId: R.id,
            tipo: "INGRESO",
            metodoPago: "DEPOSITO",
            monto: Number(i),
            descripcion: `Venta #${L.id} - Depósito`,
            referenciaDeposito: (p == null ? void 0 : p.trim().toUpperCase()) || null,
            bancoDeposito: (N == null ? void 0 : N.trim()) || null,
            ventaId: L.id,
            usuarioId: d
          }
        }), Number(s) > 0 && e && (await C.cliente.update({
          where: { id: e },
          data: { saldoActual: { increment: Number(s) } }
        }), await ce(Number(e), C)), Number(c) > 0 && e) {
          const _ = await C.abono.findMany({
            where: {
              clienteId: Number(e),
              ventaId: null,
              // son anticipos, no abonos de venta
              anulado: !1
            },
            orderBy: { fecha: "asc" },
            select: { id: !0, monto: !0 }
          });
          let z = Number(c);
          for (const $ of _) {
            if (z <= 0.01) break;
            const ee = Number($.monto);
            ee <= z + 0.01 ? (await C.abono.update({
              where: { id: $.id },
              data: {
                anulado: !0,
                motivoAnulacion: `Consumido en Venta #${L.id}`,
                anuladoPorId: d,
                fechaAnulacion: /* @__PURE__ */ new Date()
              }
            }), z -= ee) : (await C.abono.update({
              where: { id: $.id },
              data: { monto: ee - z }
            }), z = 0);
          }
          await ce(Number(e), C);
        }
        const P = [`Total: Q${Number(a).toFixed(2)}`];
        return Number(n) > 0 && P.push(`Efec: Q${n}`), Number(i) > 0 && P.push(`Dep: Q${i}`), Number(s) > 0 && P.push(`Cred: Q${s}`), Number(c) > 0 && P.push(`S.Favor: Q${c}`), await fe(
          "VENTA_CREADA",
          "Venta",
          L.id,
          `${P.join(" | ")}`,
          d,
          C
        ), {
          id: L.id,
          total: Number(L.total),
          pagoEfectivo: Number(L.pagoEfectivo),
          pagoDeposito: Number(L.pagoDeposito),
          pagoCredito: Number(L.pagoCredito),
          pagoSaldoFavor: Number(c) || 0,
          pagoCon: Number(L.pagoCon),
          cambio: Number(L.cambio),
          estadoPago: L.estadoPago,
          createdAt: L.createdAt.toISOString(),
          usuario: L.usuario ? { id: L.usuario.id, nombre: L.usuario.nombre } : null,
          cliente: L.cliente ? {
            id: L.cliente.id,
            nombre: L.cliente.nombre,
            saldoActual: Number(L.cliente.saldoActual)
          } : null
        };
      }) };
    } catch (E) {
      return console.error("❌ [REGISTRAR-VENTA] Error:", E), {
        success: !1,
        error: E instanceof Error ? E.message : "Error desconocido"
      };
    }
  }
);
D.handle(
  "obtener-ventas",
  async (r, t) => {
    try {
      const e = (t == null ? void 0 : t.page) || 1, o = (t == null ? void 0 : t.limit) || 200, a = (e - 1) * o, [n, i] = await Promise.all([
        g.venta.findMany({
          include: {
            cliente: !0,
            usuario: !0,
            abonos: { include: { usuario: !0 } },
            detalles: {
              include: { producto: !0 }
            }
          },
          orderBy: { createdAt: "desc" },
          skip: a,
          take: o
        }),
        g.venta.count()
      ]), s = n.map((c) => {
        const f = c.abonos.map((h) => {
          var l;
          return {
            id: `abono-${h.id}`,
            accion: "💰 ABONO RECIBIDO",
            descripcion: `Pago de Q${Number(h.monto).toFixed(2)} (${Number(h.pagoDeposito) > 0 ? "Depósito" : "Efectivo"}). ${h.nota ? `Nota: ${h.nota}` : ""}`,
            createdAt: h.fecha.toISOString(),
            usuario: { nombre: ((l = h.usuario) == null ? void 0 : l.nombre) || "Caja" }
          };
        }), p = [], N = [...f, ...p].sort(
          (h, l) => new Date(l.createdAt).getTime() - new Date(h.createdAt).getTime()
        );
        return {
          id: Number(c.id),
          total: Number(c.total),
          anulada: c.anulada,
          motivoAnulacion: c.motivoAnulacion,
          pagoCon: Number(c.pagoCon),
          cambio: Number(c.cambio),
          estadoPago: c.estadoPago,
          estadoEntrega: c.estadoEntrega,
          tipoPago: c.tipoPago,
          fechaEntrega: c.fechaEntrega ? new Date(c.fechaEntrega).toISOString() : null,
          createdAt: c.createdAt.toISOString(),
          pagoEfectivo: Number(c.pagoEfectivo || 0),
          pagoDeposito: Number(c.pagoDeposito || 0),
          pagoCredito: Number(c.pagoCredito || 0),
          referenciaBancaria: c.referenciaBancaria || null,
          bancoDeposito: c.bancoDeposito || null,
          historial: N,
          abonos: c.abonos.map((h) => {
            var l;
            return {
              id: Number(h.id),
              ventaId: Number(c.id),
              // ← fix: garantiza que nunca llegue undefined
              monto: Number(h.monto),
              fecha: h.fecha.toISOString(),
              nota: h.nota,
              anulado: h.anulado,
              motivoAnulacion: h.motivoAnulacion,
              pagoEfectivo: Number(h.pagoEfectivo || 0),
              pagoDeposito: Number(h.pagoDeposito || 0),
              referenciaBancaria: h.referenciaBancaria || null,
              bancoDeposito: h.bancoDeposito || null,
              usuario: ((l = h.usuario) == null ? void 0 : l.nombre) || "Sistema"
            };
          }),
          usuario: c.usuario ? { nombre: c.usuario.nombre } : null,
          cliente: c.cliente ? {
            id: Number(c.cliente.id),
            nombre: c.cliente.nombre,
            saldoActual: Number(c.cliente.saldoActual)
          } : null,
          detalles: c.detalles.map((h) => ({
            id: Number(h.id),
            productoId: Number(h.productoId),
            cantidad: Number(h.cantidad),
            cantidadEntregada: Number(h.cantidadEntregada || 0),
            descuento: Number(h.descuento || 0),
            precioUnitario: Number(
              h.precioUnit || h.precioUnitario || 0
            ),
            subtotal: Number(h.subtotal || 0),
            producto: {
              id: Number(h.producto.id),
              nombre: h.producto.nombre,
              codigoBarras: h.producto.codigoBarras,
              precioVenta: Number(h.producto.precioVenta),
              precioCompra: Number(h.producto.precioCompra)
            }
          }))
        };
      });
      return {
        success: !0,
        data: JSON.parse(JSON.stringify(s)),
        pagination: {
          page: e,
          limit: o,
          total: i,
          pages: Math.ceil(i / o)
        }
      };
    } catch (e) {
      return console.error("Error fatal obteniendo ventas:", e), { success: !1, error: e.message };
    }
  }
);
D.handle("editar-cliente", async (r, { id: t, data: e }) => {
  var o, a, n;
  try {
    const i = ((o = e.nit) == null ? void 0 : o.trim()) || "C/F";
    if (i !== "C/F" && i !== "") {
      const f = await g.cliente.findFirst({
        where: {
          nit: i,
          NOT: { id: Number(t) }
          // Que no sea yo mismo
        }
      });
      if (f)
        return {
          success: !1,
          error: `El NIT ${i} ya está en uso por ${f.nombre}.`
        };
    }
    const s = await g.cliente.update({
      where: { id: Number(t) },
      data: {
        nombre: e.nombre.trim(),
        telefono: (a = e.telefono) == null ? void 0 : a.trim(),
        direccion: (n = e.direccion) == null ? void 0 : n.trim(),
        nit: i
        // Asegúrate de enviar esto desde el frontend
      }
    });
    return { success: !0, data: JSON.parse(JSON.stringify(s)) };
  } catch (i) {
    return console.error("Error al editar cliente:", i), { success: !1, error: i.message };
  }
});
D.handle("eliminar-cliente", async (r, t) => {
  try {
    const e = await g.cliente.findUnique({
      where: { id: Number(t) }
    });
    if (!e) throw new Error("Cliente no encontrado");
    return e.nit === "CF" && e.nombre === "CF" ? {
      success: !1,
      error: "El cliente 'CF' es del sistema y no puede ser archivado."
    } : (await g.cliente.update({
      where: { id: Number(t) },
      data: { activo: !1 }
    }), { success: !0, message: "Cliente archivado correctamente." });
  } catch (e) {
    return console.error("Error al eliminar cliente:", e), { success: !1, error: e.message };
  }
});
D.handle("reactivar-cliente", async (r, t) => {
  try {
    const e = await g.cliente.update({
      where: { id: Number(t) },
      data: { activo: !0 }
      // Simplemente lo volvemos a despertar
    });
    return { success: !0, message: "Cliente reactivado exitosamente." };
  } catch (e) {
    return console.error("Error reactivando cliente:", e), { success: !1, error: e.message };
  }
});
D.handle(
  "cargar-saldo",
  async (r, { clienteId: t, monto: e, metodo: o, referencia: a, banco: n, usuarioId: i }) => {
    try {
      const s = await g.cajaSesion.findFirst({
        where: { estado: "ABIERTA" },
        orderBy: { fechaInicio: "desc" }
      });
      if (!s)
        return {
          success: !1,
          error: "No hay Caja Abierta. Abra caja primero."
        };
      const c = await g.$transaction(async (f) => {
        const p = await f.cliente.findUnique({
          where: { id: t },
          select: {
            id: !0,
            nombre: !0,
            saldoActual: !0,
            activo: !0
          }
        });
        if (!p)
          throw new Error("Cliente no encontrado");
        if (!p.activo)
          throw new Error(
            "⛔ El cliente está desactivado y no puede realizar esta operación"
          );
        const N = Number(p.saldoActual || 0);
        let h = Number(e), l = 0;
        const b = [];
        if (console.log(
          `💰 Cargar Saldo: Cliente "${p.nombre}" | Monto Q${e} | Deuda actual Q${N.toFixed(2)}`
        ), N > 0) {
          console.log("🔍 Cliente tiene deuda. Aplicando FIFO...");
          const E = await f.venta.findMany({
            where: {
              clienteId: t,
              estadoPago: { in: ["PENDIENTE", "PARCIAL"] },
              anulada: !1
            },
            orderBy: {
              createdAt: "asc"
            },
            select: {
              id: !0,
              createdAt: !0,
              total: !0,
              pagoEfectivo: !0,
              pagoDeposito: !0,
              pagoCredito: !0,
              estadoPago: !0
            }
          });
          for (const d of E) {
            if (h <= 0.01) break;
            const m = await f.abono.aggregate({
              where: {
                ventaId: d.id,
                anulado: !1
              },
              _sum: {
                monto: !0
              }
            }), w = Number(m._sum.monto || 0), I = Number(d.pagoCredito || 0);
            if (I <= 0) continue;
            const v = I - w;
            if (v > 0.01) {
              const A = Math.min(h, v), y = await f.abono.create({
                data: {
                  ventaId: d.id,
                  clienteId: t,
                  monto: A,
                  pagoEfectivo: o === "EFECTIVO" ? A : 0,
                  pagoDeposito: o === "DEPOSITO" ? A : 0,
                  referenciaBancaria: o === "DEPOSITO" ? a : null,
                  bancoDeposito: o === "DEPOSITO" ? n : null,
                  nota: "Abono automático vía Cargar Saldo (FIFO)",
                  usuarioId: i,
                  anulado: !1,
                  fecha: /* @__PURE__ */ new Date()
                }
              }), R = v - A <= 0.01 ? "PAGADO" : "PARCIAL";
              await f.venta.update({
                where: { id: d.id },
                data: { estadoPago: R }
              }), await f.auditoria.create({
                data: {
                  accion: "ABONO_RECIBIDO",
                  entidad: "Abono",
                  entidadId: d.id,
                  descripcion: `Abono FIFO: Q${A.toFixed(2)}. Estado: ${R}`,
                  usuarioId: i,
                  createdAt: /* @__PURE__ */ new Date()
                }
              }), await f.movimientoCaja.create({
                data: {
                  cajaSesionId: s.id,
                  tipo: "INGRESO",
                  metodoPago: o === "EFECTIVO" ? "EFECTIVO" : "DEPOSITO",
                  monto: A,
                  descripcion: `Abono de ${p.nombre} (#${y.id})`,
                  referenciaDeposito: o === "DEPOSITO" ? a : null,
                  bancoDeposito: o === "DEPOSITO" ? n : null,
                  usuarioId: i,
                  ventaId: d.id,
                  fecha: /* @__PURE__ */ new Date()
                }
              }), b.push({
                ventaId: d.id,
                monto: A,
                fechaVenta: d.createdAt
              }), h -= A, l++;
            }
          }
        }
        const u = Number(e) - h;
        h > 0.01 && (await f.abono.create({
          data: {
            ventaId: null,
            clienteId: t,
            monto: h,
            pagoEfectivo: o === "EFECTIVO" ? h : 0,
            pagoDeposito: o === "DEPOSITO" ? h : 0,
            referenciaBancaria: o === "DEPOSITO" ? a : null,
            bancoDeposito: o === "DEPOSITO" ? n : null,
            nota: "Carga de saldo a favor (Anticipo)",
            usuarioId: i,
            anulado: !1,
            fecha: /* @__PURE__ */ new Date()
          }
        }), await f.movimientoCaja.create({
          data: {
            cajaSesionId: s.id,
            tipo: "INGRESO",
            metodoPago: o === "EFECTIVO" ? "EFECTIVO" : "DEPOSITO",
            monto: h,
            descripcion: `Carga Saldo a Favor - ${p.nombre}`,
            referenciaDeposito: o === "DEPOSITO" ? a : null,
            bancoDeposito: o === "DEPOSITO" ? n : null,
            usuarioId: i,
            ventaId: null,
            fecha: /* @__PURE__ */ new Date()
          }
        }), await f.auditoria.create({
          data: {
            accion: "SALDO_CARGADO",
            entidad: "Cliente",
            entidadId: t,
            descripcion: `Carga de saldo a favor: Q${h.toFixed(2)}`,
            usuarioId: i,
            createdAt: /* @__PURE__ */ new Date()
          }
        })), await ce(t, f);
        let x = l > 0 ? `✅ Amortizadas ${l} ventas (Q${u.toFixed(2)})` : `✅ Saldo cargado: Q${Number(e).toFixed(2)} a favor`;
        return l > 0 && h > 0.01 && (x += `
💰 Q${h.toFixed(2)} extra como saldo a favor`), {
          mensaje: x,
          montoAplicadoADeuda: u,
          montoRestante: h,
          ventasAmortizadas: l,
          ventasAmortizadasDetalle: b
        };
      });
      return {
        success: !0,
        mensaje: c.mensaje,
        detalles: c
      };
    } catch (s) {
      return console.error("❌ Error en cargarSaldo:", s), {
        success: !1,
        error: s.message || "Error al cargar saldo"
      };
    }
  }
);
D.handle("obtener-clientes", async () => {
  try {
    return {
      success: !0,
      data: (await g.cliente.findMany({
        orderBy: { nombre: "asc" }
      })).map((t) => ({
        ...t,
        limiteCredito: Number(t.limiteCredito),
        saldoActual: Number(t.saldoActual)
      }))
    };
  } catch (r) {
    return { success: !1, error: r.message };
  }
});
D.handle("guardar-cliente", async (r, t) => {
  var e, o, a;
  try {
    const n = ((e = t.nit) == null ? void 0 : e.trim()) || "C/F";
    if (n !== "C/F" && n !== "") {
      const c = await g.cliente.findFirst({
        where: { nit: n, activo: !0 }
      });
      if (c)
        return {
          success: !1,
          error: `El NIT ${n} ya pertenece a ${c.nombre}.`
        };
    }
    const i = await g.cliente.create({
      data: {
        nombre: t.nombre.trim(),
        telefono: (o = t.telefono) == null ? void 0 : o.trim(),
        direccion: (a = t.direccion) == null ? void 0 : a.trim(),
        nit: n,
        limiteCredito: Number(t.limiteCredito) || 0,
        saldoActual: 0
      }
    });
    return { success: !0, data: JSON.parse(JSON.stringify(i)) };
  } catch (n) {
    return console.error("Error al guardar cliente:", n), { success: !1, error: n.message };
  }
});
D.handle("obtener-historial-producto", async (r, t) => {
  try {
    const o = (await g.movimientoInventario.findMany({
      where: { productoId: Number(t) },
      orderBy: { createdAt: "desc" },
      include: { usuario: !0 }
    })).map((a) => ({
      ...a,
      id: Number(a.id),
      cantidad: Number(a.cantidad),
      createdAt: a.createdAt.toISOString(),
      usuario: a.usuario ? { id: Number(a.usuario.id), nombre: a.usuario.nombre } : null
    }));
    return { success: !0, data: JSON.parse(JSON.stringify(o)) };
  } catch (e) {
    return console.error("❌ Error en obtener-historial-producto:", e), { success: !1, error: e.message };
  }
});
D.handle("seleccionar-imagen", async () => {
  const r = await ie.showOpenDialog({
    properties: ["openFile"],
    filters: [{ name: "Imágenes", extensions: ["jpg", "png", "jpeg", "webp"] }]
  });
  if (r.canceled || r.filePaths.length === 0) return null;
  const t = r.filePaths[0], e = M.extname(t), o = `${Date.now()}${e}`, a = M.join(
    G.getPath("userData"),
    "imagenes-productos"
  );
  await V.promises.mkdir(a, { recursive: !0 });
  const n = M.join(a, o);
  return await V.promises.copyFile(t, n), o;
});
D.handle("obtener-ruta-imagenes", () => M.join(G.getPath("userData"), "imagenes-productos"));
G.whenReady().then(async () => {
  try {
    console.log("🚀 Electron está listo, inicializando..."), Nt.handle("media", (r) => {
      const t = r.url.replace("media://", ""), e = M.join(
        G.getPath("userData"),
        "imagenes-productos",
        t
      );
      return wt.fetch(At(e).toString());
    }), console.log("🔄 Conectando/Sincronizando base de datos..."), await Co(), await go(), await wo(), await ue(), await No(), Et(), console.log("✅ Ventana creada exitosamente");
  } catch (r) {
    console.error("💥 ERROR CRÍTICO AL INICIALIZAR:", r), ie.showErrorBox(
      "Error de Inicio",
      `La aplicación no pudo inicializarse:

${r.message}`
    ), G.quit();
  }
});
D.handle("actualizar-entrega", async (r, t) => {
  try {
    const e = await g.$transaction(async (a) => {
      const n = await a.detalleVenta.findMany({
        where: { ventaId: Number(t) }
      });
      for (const i of n)
        await a.detalleVenta.update({
          where: { id: i.id },
          data: { cantidadEntregada: i.cantidad }
        });
      return await a.venta.update({
        where: { id: Number(t) },
        data: { estadoEntrega: "ENTREGADO", fechaEntrega: /* @__PURE__ */ new Date() }
      });
    }), o = {
      ...e,
      total: Number(e.total),
      pagoCon: Number(e.pagoCon),
      cambio: Number(e.cambio),
      pagoEfectivo: Number(e.pagoEfectivo || 0),
      pagoDeposito: Number(e.pagoDeposito || 0),
      pagoCredito: Number(e.pagoCredito || 0),
      createdAt: e.createdAt.toISOString(),
      //updatedAt: venta.updatedAt ? venta.updatedAt.toISOString() : null,
      fechaEntrega: e.fechaEntrega ? new Date(e.fechaEntrega).toISOString() : null
    };
    return { success: !0, data: JSON.parse(JSON.stringify(o)) };
  } catch (e) {
    return console.error("Error en actualizar-entrega:", e), { success: !1, error: e.message };
  }
});
D.handle(
  "entrega-parcial",
  async (r, {
    ventaId: t,
    entregas: e
  }) => {
    try {
      return await g.$transaction(async (o) => {
        const a = await o.venta.findUnique({
          where: { id: Number(t) },
          include: { detalles: !0 }
        });
        if (!a) throw new Error("Venta no encontrada");
        if (a.estadoEntrega === "ENTREGADO")
          throw new Error("Esta venta ya fue entregada completamente");
        for (const p of e) {
          const N = a.detalles.find((x) => x.id === p.detalleId);
          if (!N) continue;
          const h = Number(N.cantidadEntregada), l = Number(p.cantidadEntregar), b = h + l, u = Number(N.cantidad);
          if (b > u)
            throw new Error(
              `No se puede entregar más de lo vendido para el producto del detalle #${N.id}`
            );
          await o.detalleVenta.update({
            where: { id: p.detalleId },
            data: { cantidadEntregada: b }
          });
        }
        const n = await o.detalleVenta.findMany({
          where: { ventaId: Number(t) }
        }), i = n.every(
          (p) => Number(p.cantidadEntregada) >= Number(p.cantidad) - 1e-3
        ), s = n.some(
          (p) => Number(p.cantidadEntregada) > 0
        );
        let c = a.estadoEntrega;
        i ? c = "ENTREGADO" : s && (c = "PARCIAL"), await o.venta.update({
          where: { id: Number(t) },
          data: {
            estadoEntrega: c,
            fechaEntrega: i ? /* @__PURE__ */ new Date() : null
          }
        });
        const f = e.filter((p) => p.cantidadEntregar > 0).map((p) => `Detalle#${p.detalleId}: ${p.cantidadEntregar}`).join(", ");
        return await fe(
          c === "ENTREGADO" ? "ENTREGA_TOTAL" : "ENTREGA_PARCIAL",
          "Venta",
          Number(t),
          `Estado → ${c} | ${f}`,
          null,
          o
        ), { success: !0, estadoEntrega: c };
      });
    } catch (o) {
      return console.error("❌ Error en entrega-parcial:", o), { success: !1, error: o.message };
    }
  }
);
D.handle("liquidar-venta", async (r, t) => {
  try {
    const e = await g.cajaSesion.findFirst({
      where: { estado: "ABIERTA" }
    });
    if (!e)
      return {
        success: !1,
        error: "No hay Caja Abierta. Abra caja primero."
      };
    const o = await g.$transaction(async (n) => {
      var l;
      const i = await n.venta.findUnique({
        where: { id: Number(t) },
        include: { cliente: !0 }
      });
      if (!i) throw new Error("Venta no encontrada");
      if (i.estadoPago === "PAGADO")
        throw new Error("Esta venta ya está pagada");
      if (!i.clienteId)
        throw new Error("Esta venta no tiene cliente asociado");
      if (i.cliente && !i.cliente.activo)
        throw new Error(
          `⛔ El cliente "${i.cliente.nombre}" está desactivado y no puede liquidar deudas.`
        );
      const s = Number(i.pagoCredito || 0), c = s > 0 ? s : i.estadoPago === "PENDIENTE" ? Number(i.total) : 0, p = (await n.abono.findMany({
        where: { ventaId: Number(t), anulado: !1 }
      })).reduce(
        (b, u) => b + Number(u.monto),
        0
      ), N = Math.max(0, c - p);
      N > 0.01 && (await n.abono.create({
        data: {
          ventaId: Number(t),
          clienteId: i.clienteId,
          monto: N,
          pagoEfectivo: N,
          pagoDeposito: 0,
          nota: `Liquidación total de venta #${t}`,
          usuarioId: (T == null ? void 0 : T.id) || null,
          anulado: !1,
          fecha: /* @__PURE__ */ new Date()
        }
      }), await n.movimientoCaja.create({
        data: {
          cajaSesionId: e.id,
          tipo: "INGRESO",
          metodoPago: "EFECTIVO",
          monto: N,
          descripcion: `Liquidación venta #${t} - ${((l = i.cliente) == null ? void 0 : l.nombre) || "Cliente"}`,
          ventaId: Number(t),
          usuarioId: (T == null ? void 0 : T.id) || null,
          fecha: /* @__PURE__ */ new Date()
        }
      }));
      const h = await n.venta.update({
        where: { id: Number(t) },
        data: { estadoPago: "PAGADO" }
      });
      return i.clienteId && await ce(i.clienteId, n), h;
    });
    return { success: !0, data: {
      ...o,
      total: Number(o.total),
      pagoCon: Number(o.pagoCon),
      cambio: Number(o.cambio),
      createdAt: o.createdAt
    } };
  } catch (e) {
    return console.error("Error al liquidar:", e), { success: !1, error: e.message };
  }
});
D.handle(
  "realizar-abono",
  async (r, {
    ventaId: t,
    monto: e,
    nota: o,
    usuarioId: a,
    // 🔥 NUEVOS PARÁMETROS
    pagoEfectivo: n = 0,
    pagoDeposito: i = 0,
    referenciaDeposito: s = null,
    bancoDeposito: c = null
  }) => {
    console.log("💰 [REALIZAR-ABONO] Iniciando proceso...");
    try {
      T || await ue();
      const f = (T == null ? void 0 : T.id) || (a ? Number(a) : null);
      if (!f)
        throw new Error("⛔ No hay sesión activa. Inicia sesión primero.");
      if (!await g.cajaSesion.findFirst({
        where: { estado: "ABIERTA" }
      }))
        throw new Error("⛔ No hay Caja Abierta. Abra caja primero.");
      const N = Number(e);
      if (isNaN(N) || N <= 0)
        throw new Error("⛔ El monto del abono debe ser un número positivo.");
      const h = Math.max(0, Number(n) || 0) + Math.max(0, Number(i) || 0);
      if (Math.abs(h - N) > 0.01)
        throw new Error(
          `La suma de pagos (Q${h.toFixed(2)}) no coincide con el monto del abono (Q${N.toFixed(2)})`
        );
      if (Number(i) > 0 && s == null)
        throw new Error("⛔ Error de comunicación: La referencia es nula.");
      return await g.$transaction(async (l) => {
        var y, C, R;
        const b = await l.cajaSesion.findFirst({
          where: { estado: "ABIERTA" }
        });
        if (!b)
          throw new Error(
            "⛔ La caja fue cerrada durante la operación. Intente nuevamente."
          );
        const u = await l.venta.findUnique({
          where: { id: Number(t) },
          include: { cliente: !0, abonos: !0 }
        });
        if (!u)
          throw new Error("Venta no encontrada");
        if (u.cliente && !u.cliente.activo)
          throw new Error(
            "⛔ El cliente está desactivado y no puede realizar esta operación"
          );
        const x = u.abonos.reduce((L, P) => {
          const _ = (P.nota || "").toLowerCase().includes("saldo a favor"), z = Number(P.pagoEfectivo || 0) === 0 && Number(P.pagoDeposito || 0) === 0, $ = _ || z && Number(P.monto) > 0;
          return L + (P.anulado || $ ? 0 : Number(P.monto));
        }, 0), E = Number(u.pagoCredito || 0), d = E > 0 ? E : u.estadoPago === "PENDIENTE" ? Number(u.total) : 0, m = Math.max(0, d - x);
        if (N > m + 0.01)
          throw new Error(
            `El abono (Q${N}) supera la deuda pendiente (Q${m.toFixed(2)})`
          );
        const w = ((y = u.cliente) == null ? void 0 : y.nombre) || "Consumidor Final", I = await l.abono.create({
          data: {
            monto: N,
            pagoEfectivo: Number(n),
            pagoDeposito: Number(i),
            // ✅ 2. FIX: Si viene vacío, forzar "PENDIENTE", nunca null
            referenciaBancaria: s && s.trim() !== "" ? s.trim().toUpperCase() : "PENDIENTE",
            bancoDeposito: c && c.trim() !== "" ? c.trim().toUpperCase() : "PENDIENTE",
            nota: o || `Abono Venta #${u.id}`,
            clienteId: ((C = u.cliente) == null ? void 0 : C.id) || null,
            ventaId: u.id,
            usuarioId: f
          }
        });
        (R = u.cliente) != null && R.id && (await l.cliente.update({
          where: { id: u.cliente.id },
          data: { saldoActual: { decrement: N } }
        }), await ce(u.cliente.id, l)), Number(n) > 0 && await l.movimientoCaja.create({
          data: {
            cajaSesionId: b.id,
            tipo: "INGRESO",
            metodoPago: "EFECTIVO",
            monto: Number(n),
            descripcion: `Abono de ${w} (#${I.id})`,
            ventaId: u.id,
            usuarioId: f
          }
        }), Number(i) > 0 && await l.movimientoCaja.create({
          data: {
            cajaSesionId: b.id,
            tipo: "INGRESO",
            metodoPago: "DEPOSITO",
            monto: Number(i),
            descripcion: `Abono de ${w} (#${I.id}) - Depósito`,
            referenciaDeposito: s && s.trim() !== "" ? s.trim().toUpperCase() : "PENDIENTE",
            bancoDeposito: c && c.trim() !== "" ? c.trim().toUpperCase() : "PENDIENTE",
            ventaId: u.id,
            usuarioId: f
          }
        });
        const v = m - N, A = v <= 0.01 ? "PAGADO" : "PARCIAL";
        return await l.venta.update({
          where: { id: u.id },
          data: { estadoPago: A }
        }), console.log(`✅ [REALIZAR-ABONO] Abono #${I.id} registrado`), await fe(
          "ABONO_RECIBIDO",
          "Venta",
          u.id,
          `Abono #${I.id}: Q${N.toFixed(2)} | Saldo restante: Q${(v < 0 ? 0 : v).toFixed(2)}`,
          f,
          l
        ), {
          success: !0,
          ticket: {
            fecha: (/* @__PURE__ */ new Date()).toLocaleString("es-GT"),
            cliente: w,
            idVenta: u.id,
            montoOriginal: Number(u.total),
            deudaAnterior: m,
            montoAbonado: N,
            nuevoSaldo: v < 0 ? 0 : v,
            pagoEfectivo: Number(n || 0),
            pagoDeposito: Number(i || 0),
            referenciaBancaria: s || null,
            bancoDeposito: c || null
          }
        };
      });
    } catch (f) {
      return console.error("❌ [REALIZAR-ABONO] Error:", f), { success: !1, error: f.message };
    }
  }
);
D.handle(
  "editar-venta",
  async (r, { ventaId: t, clienteId: e, nuevosDetalles: o, nuevoTotal: a, usuarioId: n }) => {
    try {
      const i = await g.$transaction(async (c) => {
        const f = await c.venta.findUnique({
          where: { id: Number(t) },
          include: { detalles: !0 }
        });
        if (!f) throw new Error("Venta original no encontrada");
        if (f.estadoEntrega !== "POR_ENVIAR")
          throw new Error("El pedido ya salió, no se puede editar.");
        if (f.estadoPago === "PAGADO")
          throw new Error("El pedido ya fue cobrado, anule y cree uno nuevo.");
        if (e) {
          const I = await c.cliente.findUnique({
            where: { id: Number(e) },
            select: { activo: !0, nombre: !0 }
          });
          if (!I) throw new Error("Cliente no encontrado.");
          if (!I.activo)
            throw new Error(
              `⛔ El cliente "${I.nombre}" está desactivado y no puede ser modificado.`
            );
        }
        await c.venta.update({
          where: { id: Number(t) },
          data: {
            notas: [
              f.notas || "",
              `[EDITADO ${(/* @__PURE__ */ new Date()).toLocaleString("es-GT")} por Usuario#${n || "?"}] Total anterior: Q${Number(f.total).toFixed(2)}, Nuevo: Q${Number(a).toFixed(2)}`
            ].filter(Boolean).join(" | ")
          }
        }), await c.movimientoInventario.createMany({
          data: f.detalles.map((I) => ({
            productoId: I.productoId,
            tipo: "ENTRADA",
            cantidad: I.cantidad,
            motivo: `Edición Venta #${t} (Reverso)`,
            usuarioId: f.usuarioId
          }))
        });
        for (const I of f.detalles)
          await c.producto.update({
            where: { id: I.productoId },
            data: { stock: { increment: I.cantidad } }
          });
        await c.detalleVenta.deleteMany({
          where: { ventaId: Number(t) }
        });
        const p = Number(f.pagoCredito);
        e && p > 0 && await c.cliente.update({
          where: { id: Number(e) },
          data: { saldoActual: { decrement: p } }
        });
        const N = [];
        for (const I of o) {
          const v = await c.producto.findUnique({
            where: { id: I.id }
          });
          if (!v || v.stock < I.cantidad)
            throw new Error(`Stock insuficiente para ${I.nombre}.`);
          const A = Number(I.precio), y = Number(I.cantidad), C = A * y, R = Number(I.descuento || 0);
          await c.detalleVenta.create({
            data: {
              ventaId: Number(t),
              productoId: I.id,
              cantidad: y,
              precioUnit: A,
              descuento: R,
              subtotal: C - R
            }
          }), await c.producto.update({
            where: { id: I.id },
            data: { stock: { decrement: y } }
          }), N.push({
            productoId: I.id,
            tipo: "SALIDA",
            cantidad: y,
            motivo: `Edición Venta #${t} (Actualización)`,
            usuarioId: f.usuarioId
          });
        }
        N.length > 0 && await c.movimientoInventario.createMany({
          data: N
        });
        const h = Number(f.total), l = Number(a) - h, b = Math.max(
          0,
          p + l
        );
        e && b > 0 && await c.cliente.update({
          where: { id: Number(e) },
          data: { saldoActual: { increment: b } }
        });
        const u = Number(f.total), x = Number(a), E = Number(f.pagoCredito), d = x - u, m = Math.max(0, E + d), w = await c.venta.update({
          where: { id: Number(t) },
          data: {
            total: x,
            pagoCredito: m
          }
        });
        return await fe(
          "VENTA_EDITADA",
          "Venta",
          Number(t),
          `Total: Q${u.toFixed(2)} → Q${x.toFixed(2)} | Crédito: Q${E.toFixed(2)} → Q${m.toFixed(2)}`,
          f.usuarioId,
          c
        ), e && await ce(Number(e), c), w;
      });
      return {
        success: !0,
        message: "Pedido actualizado correctamente",
        data: {
          ...i,
          total: Number(i.total),
          pagoCon: Number(i.pagoCon),
          cambio: Number(i.cambio),
          pagoEfectivo: Number(i.pagoEfectivo || 0),
          pagoDeposito: Number(i.pagoDeposito || 0),
          pagoCredito: Number(i.pagoCredito || 0)
        }
      };
    } catch (i) {
      return console.error("Error al editar venta:", i), { success: !1, error: i.message };
    }
  }
);
D.handle(
  "modificar-pedido-pagado",
  async (r, { ventaId: t, nuevosItems: e, usuarioId: o }) => {
    try {
      T || await ue();
      const a = (T == null ? void 0 : T.id) || (o ? Number(o) : null);
      if (!a) throw new Error("⛔ No hay sesión activa.");
      return await g.$transaction(async (n) => {
        const i = await n.venta.findUnique({
          where: { id: Number(t) },
          include: { detalles: !0, cliente: !0 }
        });
        if (!i) throw new Error("Venta no encontrada");
        if (i.estadoEntrega !== "POR_ENVIAR")
          throw new Error("El pedido ya fue entregado");
        if (i.estadoPago !== "PAGADO")
          throw new Error("Este flujo solo aplica para pedidos ya pagados");
        let s = 0;
        for (const f of e) {
          const p = await n.producto.findUnique({
            where: { id: Number(f.productoId) }
          });
          if (!p)
            throw new Error(`Producto #${f.productoId} no encontrado`);
          const N = Number(p.precioVenta) * Number(f.cantidad);
          s += N, await n.detalleVenta.create({
            data: {
              ventaId: i.id,
              productoId: p.id,
              cantidad: Number(f.cantidad),
              precioUnit: Number(p.precioVenta),
              subtotal: N
            }
          }), await n.producto.update({
            where: { id: p.id },
            data: { stock: { decrement: Number(f.cantidad) } }
          }), await n.movimientoInventario.create({
            data: {
              productoId: p.id,
              tipo: "SALIDA",
              cantidad: Number(f.cantidad),
              motivo: `Modificación Pedido #${i.id} (Adición)`,
              usuarioId: a
            }
          });
        }
        const c = Number(i.total) + s;
        return await n.venta.update({
          where: { id: i.id },
          data: {
            total: c,
            estadoPago: "PENDIENTE",
            // Ahora debe la diferencia
            pagoCredito: s,
            // La diferencia queda como crédito
            notas: [
              i.notas || "",
              `[MODIFICADO ${(/* @__PURE__ */ new Date()).toLocaleString("es-GT")} por Usuario#${a}] +Q${s.toFixed(2)} en productos adicionales. Total anterior: Q${Number(i.total).toFixed(2)}`
            ].filter(Boolean).join(" | ")
          }
        }), i.clienteId && await n.cliente.update({
          where: { id: i.clienteId },
          data: { saldoActual: { increment: s } }
        }), { success: !0, diferencia: s, nuevoTotal: c };
      });
    } catch (a) {
      return console.error("❌ Error modificar-pedido-pagado:", a), { success: !1, error: a.message };
    }
  }
);
D.handle("guardar-pdf", async () => {
  try {
    const r = oe.getFocusedWindow();
    if (!r) return { success: !1, error: "No hay ventana activa" };
    const { filePath: t, canceled: e } = await ie.showSaveDialog(r, {
      title: "Guardar como PDF",
      defaultPath: `Documento_${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.pdf`,
      filters: [{ name: "PDF", extensions: ["pdf"] }]
    });
    if (e || !t) return { success: !1, message: "Cancelado" };
    const o = await r.webContents.printToPDF({
      printBackground: !0,
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
      pageSize: "Letter"
    });
    return V.writeFileSync(t, o), { success: !0, message: `PDF guardado en: ${t}` };
  } catch (r) {
    return console.error("❌ Error guardar-pdf:", r), { success: !1, error: r.message };
  }
});
D.handle("abrir-impresion", async (r, t, e) => {
  try {
    const o = await g.venta.findUnique({
      where: { id: Number(t) },
      include: {
        detalles: {
          include: { producto: { include: { categoria: !0, marca: !0 } } }
        },
        cliente: !0
      }
    });
    if (!o) throw new Error("Venta no encontrada para imprimir");
    let a = await g.configuracion.findFirst();
    a || (a = await g.configuracion.create({
      data: { nombre: "Mi Ferretería", direccion: "Ciudad" }
    }));
    const n = {
      ...o,
      total: Number(o.total),
      pagoCon: Number(o.pagoCon),
      cambio: Number(o.cambio),
      // 🔥 FIX: convert Decimal→Number for payment fields
      pagoEfectivo: Number(o.pagoEfectivo || 0),
      pagoDeposito: Number(o.pagoDeposito || 0),
      pagoCredito: Number(o.pagoCredito || 0),
      // Saldo a favor = total - (efectivo + depósito + crédito). Si > 0, fue pagado con anticipo.
      pagoSaldoFavor: Math.max(
        0,
        Number(o.total) - Number(o.pagoEfectivo || 0) - Number(o.pagoDeposito || 0) - Number(o.pagoCredito || 0)
      ),
      referenciaBancaria: o.referenciaBancaria || null,
      bancoDeposito: o.bancoDeposito || null,
      cliente: o.cliente ? {
        ...o.cliente,
        saldoActual: Number(o.cliente.saldoActual)
      } : null,
      detalles: o.detalles.map((l) => {
        const b = Number(l.cantidad), u = Number(l.subtotal), x = Number(l.descuento || 0);
        let E = Number(l.precioUnit);
        return !E && b > 0 && (E = (u + x) / b), {
          ...l,
          cantidad: b,
          precioUnitario: E,
          subtotal: u,
          descuento: x,
          producto: {
            ...l.producto,
            categoria: l.producto.categoria || { nombre: "S/C" },
            marca: l.producto.marca || { nombre: "S/M" },
            precio: Number(l.producto.precioVenta),
            costo: Number(l.producto.precioCompra),
            stock: Number(l.producto.stock)
          }
        };
      })
    }, i = (e == null ? void 0 : e.toUpperCase()) === "TICKET", s = i ? "imprimir-ticket" : "imprimir", c = i ? 420 : 850, f = i ? 700 : 800, p = i ? "Ticket de Venta" : "Imprimir Factura";
    let N = new oe({
      width: c,
      height: f,
      title: p,
      autoHideMenuBar: !0,
      webPreferences: {
        preload: M.join(Y, "preload.mjs")
      }
    });
    if (process.env.VITE_DEV_SERVER_URL)
      N.loadURL(`${process.env.VITE_DEV_SERVER_URL}#/${s}`);
    else {
      const l = M.join(Y, "../dist/index.html");
      N.loadURL(`file://${l}#${s}`);
    }
    const h = JSON.parse(
      JSON.stringify({
        venta: n,
        config: a
      })
    );
    return N.webContents.on("did-finish-load", () => {
      N.webContents.send("datos-impresion", h);
    }), { success: !0 };
  } catch (o) {
    return console.error("Error abriendo ventana de impresión:", o), { success: !1, error: o.message };
  }
});
D.handle("obtener-configuracion", async () => await g.configuracion.findFirst() || { nombre: "", direccion: "", mensajeFinal: "" });
D.handle("guardar-configuracion", async (r, t) => {
  try {
    const e = await g.configuracion.findFirst();
    return e ? await g.configuracion.update({
      where: { id: e.id },
      data: {
        nombre: t.nombre,
        direccion: t.direccion,
        telefono: t.telefono,
        nit: t.nit,
        mensajeFinal: t.mensajeFinal
      }
    }) : await g.configuracion.create({
      data: {
        nombre: t.nombre,
        direccion: t.direccion,
        telefono: t.telefono,
        nit: t.nit,
        mensajeFinal: t.mensajeFinal
      }
    }), { success: !0 };
  } catch (e) {
    return console.error("Error guardando config:", e), { success: !1, error: e.message };
  }
});
D.handle(
  "abrir-caja",
  async (r, { montoInicial: t, usuario: e, usuarioId: o }) => {
    try {
      const a = Number(t);
      if (isNaN(a) || a < 0)
        return {
          success: !1,
          error: "Monto inicial inválido. Debe ser un número mayor o igual a cero."
        };
      if (await g.cajaSesion.findFirst({
        where: { estado: "ABIERTA" }
      }))
        throw new Error(
          "Ya existe una caja abierta. Debes cerrarla antes de abrir una nueva."
        );
      T || await ue();
      const i = (T == null ? void 0 : T.id) || (o ? Number(o) : null), s = await g.cajaSesion.create({
        data: {
          saldoInicial: Number(t),
          usuario: e || "Admin",
          // Mantenido para compatibilidad de registros existentes
          // 🔥 FIX #9: también guardamos la FK a Usuario para trazabilidad correcta
          usuarioId: i,
          estado: "ABIERTA",
          fechaInicio: /* @__PURE__ */ new Date(),
          movimientos: {
            create: {
              tipo: "APERTURA",
              monto: Number(t),
              descripcion: "Apertura de Caja (Saldo Inicial)",
              usuarioId: i
            }
          }
        },
        include: { movimientos: !0 }
      });
      return { success: !0, data: {
        ...s,
        saldoInicial: Number(s.saldoInicial),
        saldoFinal: s.saldoFinal ? Number(s.saldoFinal) : null,
        movimientos: s.movimientos.map((f) => ({
          ...f,
          monto: Number(f.monto)
        }))
      } };
    } catch (a) {
      return console.error("Error al abrir caja:", a), { success: !1, error: a.message };
    }
  }
);
D.handle("obtener-movimientos-caja", async () => {
  try {
    const r = await g.cajaSesion.findFirst({
      where: { estado: "ABIERTA" }
    });
    if (!r) return [];
    const t = await g.movimientoCaja.findMany({
      where: { cajaSesionId: r.id },
      include: {
        usuario: {
          select: { nombre: !0 }
        }
      },
      orderBy: { fecha: "desc" }
    }), e = t.filter((a) => a.ventaId).map((a) => a.ventaId);
    let o = {};
    return e.length > 0 && (await g.venta.findMany({
      where: { id: { in: e } },
      select: {
        id: !0,
        total: !0,
        pagoEfectivo: !0,
        pagoDeposito: !0,
        pagoCredito: !0
      }
    })).forEach((n) => {
      const i = Number(n.total), s = Number(n.pagoEfectivo || 0), c = Number(n.pagoDeposito || 0), f = Number(n.pagoCredito || 0);
      o[n.id] = {
        total: i,
        pagoEfectivo: s,
        pagoDeposito: c,
        pagoCredito: f,
        saldoFavorUsado: Math.max(0, i - s - c - f)
        // 🔥 Calculado
      };
    }), t.map((a) => ({
      ...a,
      monto: Number(a.monto),
      venta: a.ventaId && o[a.ventaId] || null
    }));
  } catch (r) {
    return console.error(r), [];
  }
});
D.handle("crear-movimiento-caja", async (r, t) => {
  try {
    const e = await g.cajaSesion.findFirst({
      where: { estado: "ABIERTA" }
    });
    if (!e)
      throw new Error(
        "⛔ No hay ninguna caja abierta para registrar movimientos."
      );
    t.usuarioId || console.warn("⚠️ Se está creando un movimiento sin usuarioId");
    const o = await g.movimientoCaja.create({
      data: {
        cajaSesionId: e.id,
        usuarioId: t.usuarioId,
        // 🔥 AQUÍ GUARDAMOS QUIÉN LO HIZO
        tipo: t.tipo,
        monto: Number(t.monto),
        descripcion: t.descripcion
      },
      // Incluimos usuario en el retorno para que la tabla se actualice al instante con el nombre
      include: {
        usuario: { select: { nombre: !0 } }
      }
    });
    return {
      success: !0,
      movimiento: { ...o, monto: Number(o.monto) }
    };
  } catch (e) {
    return console.error(e), { success: !1, error: e.message };
  }
});
D.handle(
  "obtener-reporte-depositos-banco",
  async (r, { fechaInicio: t, fechaFin: e }) => {
    try {
      const o = await g.movimientoCaja.findMany({
        where: {
          metodoPago: "DEPOSITO",
          tipo: "INGRESO",
          fecha: {
            gte: new Date(t),
            lte: new Date(e)
          }
        },
        include: {
          usuario: !0
        },
        orderBy: { fecha: "desc" }
      }), a = {};
      let n = 0;
      return o.forEach((s) => {
        var f;
        const c = s.bancoDeposito || "Sin especificar";
        a[c] || (a[c] = []), a[c].push({
          fecha: s.fecha,
          monto: Number(s.monto),
          referencia: s.referenciaDeposito,
          descripcion: s.descripcion,
          usuario: ((f = s.usuario) == null ? void 0 : f.nombre) || "Sistema"
        }), n += Number(s.monto);
      }), {
        success: !0,
        resumen: Object.entries(a).map(([s, c]) => ({
          banco: s,
          cantidad: c.length,
          total: c.reduce((f, p) => f + p.monto, 0),
          movimientos: c
        })),
        totalGeneral: n,
        periodo: { fechaInicio: t, fechaFin: e }
      };
    } catch (o) {
      return console.error("Error en reporte depósitos:", o), { success: !1, error: o.message };
    }
  }
);
D.handle("obtener-estado-caja", async () => {
  try {
    const r = await g.cajaSesion.findFirst({
      where: { estado: "ABIERTA" },
      include: { movimientos: !0 }
    });
    if (!r)
      return { abierta: !1, saldoActual: 0 };
    let t = Number(r.saldoInicial);
    return r.movimientos.forEach((e) => {
      e.tipo !== "APERTURA" && (e.tipo === "INGRESO" && (t += Number(e.monto)), e.tipo === "EGRESO" && (t -= Number(e.monto)));
    }), {
      abierta: !0,
      // 🔥 CORRECCIÓN: Convertimos a JSON y de vuelta a Objeto
      // para que los tipos Decimal de Prisma se vuelvan strings/números legibles por Electron
      datos: JSON.parse(JSON.stringify(r)),
      saldoActual: t
    };
  } catch (r) {
    return console.error("Error en obtener-estado-caja:", r), { success: !1, error: r.message };
  }
});
D.handle("obtener-resumen-caja", async () => {
  try {
    const r = await g.cajaSesion.findFirst({
      where: { estado: "ABIERTA" },
      include: { movimientos: !0 }
    });
    if (!r)
      return {
        apertura: 0,
        ventasEfectivo: 0,
        abonosEfectivo: 0,
        ventasDeposito: 0,
        abonosDeposito: 0,
        ventasCredito: 0,
        ingresosExtras: 0,
        egresos: 0,
        egresosAnulaciones: 0,
        saldoEnCaja: 0,
        depositosBancarios: 0
      };
    const t = await g.venta.findMany({
      where: {
        createdAt: { gte: r.fechaInicio },
        anulada: !0
      },
      select: { id: !0 }
    }), e = new Set(t.map((v) => v.id)), o = r.movimientos.filter(
      (v) => v.tipo === "INGRESO" && (v.descripcion || "").toLowerCase().includes("abono")
    ), a = [], n = /* @__PURE__ */ new Map();
    for (const v of o) {
      const A = v.descripcion.match(/\(#(\d+)\)/);
      if (A) {
        const y = parseInt(A[1]);
        a.push(y), n.set(v.id, y);
      }
    }
    const i = a.length > 0 ? await g.abono.findMany({
      where: { id: { in: a } },
      select: { id: !0, anulado: !0 }
    }) : [], s = new Set(
      i.filter((v) => v.anulado).map((v) => v.id)
    ), c = await g.abono.findMany({
      where: {
        ventaId: null,
        anulado: !0,
        fecha: { gte: r.fechaInicio }
      },
      select: {
        id: !0,
        monto: !0,
        pagoEfectivo: !0,
        pagoDeposito: !0,
        motivoAnulacion: !0
      }
    });
    let f = 0, p = 0;
    for (const v of c)
      (v.motivoAnulacion || "").toLowerCase().includes("consumido en venta") || (f += Number(v.pagoEfectivo || 0), p += Number(v.pagoDeposito || 0));
    let N = 0, h = 0, l = 0, b = 0, u = 0, x = 0, E = 0;
    r.movimientos.forEach((v) => {
      const A = Number(v.monto), y = (v.descripcion || "").toLowerCase();
      if (v.tipo === "INGRESO") {
        if (v.ventaId && e.has(v.ventaId)) return;
        const C = n.get(v.id);
        if (C && s.has(C)) return;
        const R = y.includes("abono") || y.includes("liquidaci");
        v.ventaId || y.includes("venta") || R ? v.metodoPago === "EFECTIVO" ? R ? h += A : N += A : v.metodoPago === "DEPOSITO" && (R ? b += A : l += A) : y.includes("apertura") && y.includes("caja") || (v.metodoPago === "EFECTIVO" ? u += A : v.metodoPago === "DEPOSITO" && (b += A));
      } else v.tipo === "EGRESO" && (y.includes("anulación") || y.includes("anulacion") || y.includes("devolución") || y.includes("devolucion") ? (v.metodoPago === "EFECTIVO" || v.metodoPago === "DEPOSITO") && (E += A) : (v.metodoPago === "EFECTIVO" || v.metodoPago === "DEPOSITO") && (x += A));
    }), u = Math.max(0, u - f);
    const m = (await g.venta.findMany({
      where: {
        createdAt: { gte: r.fechaInicio },
        pagoCredito: { gt: 0 },
        anulada: !1
      },
      select: { pagoCredito: !0 }
    })).reduce(
      (v, A) => v + Number(A.pagoCredito),
      0
    ), w = Number(r.saldoInicial), I = w + N + h + u - x;
    return {
      apertura: w,
      ventasEfectivo: N,
      abonosEfectivo: h,
      ventasDeposito: l,
      abonosDeposito: b,
      ventasCredito: m,
      ingresosExtras: u,
      egresos: x,
      egresosAnulaciones: E,
      totalBancario: l + b,
      saldoEnCaja: I,
      depositosBancarios: l + b
    };
  } catch (r) {
    return console.error("Error obteniendo resumen:", r), {
      apertura: 0,
      ventasEfectivo: 0,
      abonosEfectivo: 0,
      ventasDeposito: 0,
      abonosDeposito: 0,
      ventasCredito: 0,
      ingresosExtras: 0,
      egresos: 0,
      egresosAnulaciones: 0,
      saldoEnCaja: 0,
      depositosBancarios: 0
    };
  }
});
D.handle("imprimir-corte", async (r, t) => {
  try {
    let e = await g.cajaSesion.findFirst({
      where: { estado: "ABIERTA" },
      include: { movimientos: !0 }
    });
    if (e || (e = await g.cajaSesion.findFirst({
      orderBy: { fechaInicio: "desc" },
      include: { movimientos: !0 }
    })), !e)
      throw new Error(
        "No se encontró ningún registro de caja (ni abierta ni cerrada)."
      );
    const o = (F) => Math.round(Number(F || 0) * 100), a = (F) => Number((F / 100).toFixed(2)), n = Number(e.saldoInicial);
    let i = 0, s = 0, c = 0, f = 0, p = 0, N = 0, h = 0;
    const l = await g.abono.findMany({
      where: {
        ventaId: null,
        anulado: !0,
        fecha: { gte: e.fechaInicio }
      },
      select: {
        id: !0,
        pagoEfectivo: !0,
        pagoDeposito: !0,
        motivoAnulacion: !0
      }
    });
    let b = 0, u = 0;
    for (const F of l)
      (F.motivoAnulacion || "").toLowerCase().includes("consumido en venta") || (b += o(F.pagoEfectivo), u += o(F.pagoDeposito));
    const x = await g.venta.findMany({
      where: {
        createdAt: { gte: e.fechaInicio },
        anulada: !0
      },
      select: { id: !0 }
    }), E = new Set(
      x.map((F) => F.id)
    ), d = (e.movimientos || []).filter(
      (F) => F.tipo === "INGRESO" && (F.descripcion || "").toLowerCase().includes("abono")
    ), m = [], w = /* @__PURE__ */ new Map();
    for (const F of d) {
      const X = F.descripcion.match(/\(#(\d+)\)/);
      if (X) {
        const W = parseInt(X[1]);
        m.push(W), w.set(F.id, W);
      }
    }
    const I = m.length > 0 ? await g.abono.findMany({
      where: { id: { in: m } },
      select: { id: !0, anulado: !0 }
    }) : [], v = new Set(
      I.filter((F) => F.anulado).map((F) => F.id)
    );
    e.movimientos && e.movimientos.forEach((F) => {
      const X = o(F.monto), W = F.descripcion ? F.descripcion.toLowerCase() : "";
      if (!(F.tipo === "APERTURA" || W.includes("apertura") && W.includes("caja")))
        if (F.tipo === "INGRESO") {
          if (F.ventaId && E.has(F.ventaId)) return;
          const _e = w.get(F.id);
          if (_e && v.has(_e)) return;
          const Pe = W.includes("abono") || W.includes("liquidaci");
          F.ventaId || W.includes("venta") || Pe ? F.metodoPago === "EFECTIVO" ? Pe ? c += X : i += X : F.metodoPago === "DEPOSITO" && (Pe ? f += X : s += X) : W.includes("apertura") && W.includes("caja") || (F.metodoPago === "EFECTIVO" ? p += X : F.metodoPago === "DEPOSITO" && (s += X));
        } else F.tipo === "EGRESO" && (W.includes("anulación") || W.includes("anulacion") || W.includes("devolución") || W.includes("devolucion") ? h += X : (F.metodoPago === "EFECTIVO" || F.metodoPago === "DEPOSITO") && (N += X));
    }), p = Math.max(0, p - b), s = Math.max(0, s - u);
    const A = await g.venta.findMany({
      where: {
        createdAt: { gte: e.fechaInicio }
      },
      include: { abonos: !0 }
    });
    let y = 0, C = 0, R = 0, L = 0;
    for (const F of A) {
      if (F.anulada) continue;
      L++, R += o(F.total), y += o(F.pagoCredito);
      const X = (F.abonos || []).filter((W) => {
        const ne = (W.nota || "").toLowerCase();
        return ne.includes("saldo a favor") || ne.includes("consumo de saldo");
      });
      for (const W of X) C += o(W.monto);
    }
    if (C === 0)
      for (const F of A) {
        if (F.anulada) continue;
        const X = o(F.total) - o(F.pagoEfectivo) - o(F.pagoDeposito) - o(F.pagoCredito);
        X > 1 && (C += X);
      }
    const P = o(n), _ = P + i + c + p - N, z = s + f, $ = await g.configuracion.findFirst(), ee = {
      fecha: /* @__PURE__ */ new Date(),
      config: $ || { nombre: "Mi Negocio" },
      usuario: e.usuario,
      // Valores precalculados (fuente de verdad)
      apertura: a(P),
      ventasEfectivo: a(i),
      ventasDeposito: a(s),
      ventasCredito: a(y),
      abonosEfectivo: a(c),
      abonosDeposito: a(f),
      saldoFavorAplicado: a(C),
      ingresosExtra: a(p),
      egresos: a(N),
      egresosAnulaciones: a(h),
      efectivoEsperado: a(_),
      totalBancario: a(z),
      ventasBrutas: a(R),
      totalVentasActivas: L
    }, me = t === "carta", O = me ? "corte-carta" : "corte", B = me ? 850 : 400, j = me ? 800 : 600;
    let ae = new oe({
      width: B,
      height: j,
      title: me ? "Corte de Caja (Carta)" : "Corte de Caja",
      autoHideMenuBar: !0,
      icon: M.join(Y, "../dist/icon.ico"),
      webPreferences: { preload: M.join(Y, "preload.mjs") }
    });
    const te = process.env.VITE_DEV_SERVER_URL ? `${process.env.VITE_DEV_SERVER_URL}` : `file://${M.join(Y, "../dist/index.html")}`;
    return ae.loadURL(`${te}#${O}`), ae.webContents.on("did-finish-load", () => {
      ae.webContents.send("datos-corte", ee);
    }), { success: !0 };
  } catch (e) {
    return console.error("Error generando corte:", e), { success: !1, error: e.message };
  }
});
D.handle(
  "reimprimir-cierre",
  async (r, t, e) => {
    try {
      const o = await g.configuracion.findFirst(), a = {
        fecha: t.fechaFin || /* @__PURE__ */ new Date(),
        config: o || { nombre: "Mi Negocio" },
        usuario: t.usuario || "Admin",
        esReimpresion: !0,
        // Valores precalculados (fuente de verdad = calcularResumenContable)
        apertura: Number(t.saldoInicial || 0),
        ventasEfectivo: Number(t.ventasEfectivo || 0),
        ventasDeposito: Number(t.ventasDeposito || 0),
        ventasCredito: Number(t.ventasCredito || 0),
        abonosEfectivo: Number(t.abonosEfectivo || 0),
        abonosDeposito: Number(t.abonosDeposito || 0),
        saldoFavorAplicado: Number(t.saldoFavorAplicado || 0),
        ingresosExtra: Number(t.ingresosExtras || 0),
        egresos: Number(t.egresos || 0),
        efectivoEsperado: Number(t.saldoFinal || 0),
        totalBancario: Number(
          t.totalBancario || t.ventasDeposito || 0
        ),
        ventasBrutas: Number(t.ventasBrutas || 0),
        totalVentasActivas: t.totalVentasActivas || 0
      }, n = e === "carta", i = n ? "corte-carta" : "corte";
      let s = new oe({
        width: n ? 850 : 400,
        height: n ? 800 : 600,
        title: n ? "Reimpresión de Corte (Carta)" : "Reimpresión de Corte",
        autoHideMenuBar: !0,
        webPreferences: { preload: M.join(Y, "preload.mjs") }
      });
      if (process.env.VITE_DEV_SERVER_URL)
        s.loadURL(`${process.env.VITE_DEV_SERVER_URL}#${i}`);
      else {
        const c = M.join(Y, "../dist/index.html");
        s.loadURL(`file://${c}#${i}`);
      }
      return s.webContents.on("did-finish-load", () => {
        s.webContents.send("datos-corte", a);
      }), { success: !0 };
    } catch (o) {
      return console.error("Error reimprimiendo corte:", o), { success: !1, error: o.message };
    }
  }
);
D.handle("guardar-cierre-dia", async (r, t) => {
  try {
    const e = await g.cajaSesion.findFirst({
      where: { estado: "ABIERTA" },
      include: { movimientos: !0 }
    });
    if (!e) throw new Error("No hay caja abierta para cerrar.");
    const { usuarioCierre: o } = t || {}, a = e.usuario || "Admin", n = o || "Usuario Desconocido";
    console.log("--- PROCESANDO CIERRE ---"), console.log("Apertura original por:", a), console.log("Cierre solicitado por:", n);
    let i = Number(e.saldoInicial), s = 0, c = 0, f = 0;
    const p = await g.venta.findMany({
      where: {
        createdAt: { gte: e.fechaInicio },
        anulada: !0
      },
      select: { id: !0 }
    }), N = new Set(
      p.map((d) => d.id)
    ), h = e.movimientos.filter(
      (d) => d.tipo === "INGRESO" && (d.descripcion || "").toLowerCase().includes("abono")
    ), l = [], b = /* @__PURE__ */ new Map();
    for (const d of h) {
      const m = d.descripcion.match(/\(#(\d+)\)/);
      if (m) {
        const w = parseInt(m[1]);
        l.push(w), b.set(d.id, w);
      }
    }
    const u = l.length > 0 ? await g.abono.findMany({
      where: { id: { in: l } },
      select: { id: !0, anulado: !0 }
    }) : [], x = new Set(
      u.filter((d) => d.anulado).map((d) => d.id)
    );
    e.movimientos.forEach((d) => {
      if (d.tipo === "APERTURA") return;
      const m = Number(d.monto), w = (d.descripcion || "").toLowerCase();
      if (!(w.includes("apertura") && w.includes("caja"))) {
        if (d.tipo === "INGRESO") {
          if (d.ventaId && N.has(d.ventaId)) return;
          const v = b.get(d.id);
          if (v && x.has(v)) return;
          d.metodoPago === "EFECTIVO" ? (i += m, s += m) : d.metodoPago === "DEPOSITO" ? c += m : f += m;
        }
        if (d.tipo === "EGRESO") {
          if (w.includes("anulación") || w.includes("anulacion")) return;
          i -= m, d.metodoPago === "EFECTIVO" ? s -= m : d.metodoPago === "DEPOSITO" && (c -= m);
        }
      }
    });
    const E = `${a} / ${n}`;
    return await g.cajaSesion.update({
      where: { id: e.id },
      data: {
        fechaFin: /* @__PURE__ */ new Date(),
        saldoFinal: i,
        estado: "CERRADA",
        usuario: E
        // <--- Aquí se guarda la dupla
      }
    }), await fe(
      "CAJA_CERRADA",
      "CajaSesion",
      e.id,
      `Cierre por ${n}. Saldo final: Q${i.toFixed(2)}`
    ), { success: !0 };
  } catch (e) {
    return console.error("Error al cerrar caja:", e), { success: !1, error: e.message };
  }
});
D.handle("obtener-historial-cierres", async () => {
  try {
    const r = await g.cajaSesion.findMany({
      where: { estado: "CERRADA" },
      include: { movimientos: !0 },
      orderBy: { fechaFin: "desc" }
    });
    return await Promise.all(
      r.map(async (e) => {
        const o = Number(e.saldoInicial), a = e.fechaFin || /* @__PURE__ */ new Date(), i = (await g.venta.findMany({
          where: {
            createdAt: { gte: e.fechaInicio },
            anulada: !1
          },
          select: { pagoEfectivo: !0 }
        })).reduce(
          (u, x) => u + Number(x.pagoEfectivo || 0),
          0
        ), s = await g.abono.findMany({
          where: {
            fecha: { gte: e.fechaInicio },
            anulado: !1
          },
          select: {
            monto: !0,
            nota: !0,
            pagoEfectivo: !0,
            pagoDeposito: !0,
            ventaId: !0
            // 🔥 FIX: necesario para detectar abonos huérfanos vs consumos de saldo
          }
        });
        let c = 0, f = 0;
        for (const u of s) {
          if (u.ventaId === null) continue;
          const x = (u.nota || "").toLowerCase();
          if ((x.includes("saldo a favor") || x.includes("consumo de saldo")) && u.ventaId != null) continue;
          const d = Number(u.pagoEfectivo || 0), m = Number(u.pagoDeposito || 0);
          d > 0 && m === 0 ? c += d : m > 0 && d === 0 ? f += m : d > 0 && m > 0 ? (c += d, f += m) : c += Number(u.monto);
        }
        let p = 0, N = 0;
        const h = await g.abono.findMany({
          where: {
            ventaId: null,
            anulado: !0,
            fecha: { gte: e.fechaInicio }
          },
          select: { pagoEfectivo: !0, motivoAnulacion: !0 }
        });
        let l = 0;
        for (const u of h)
          (u.motivoAnulacion || "").toLowerCase().includes("consumido en venta") || (l += Number(u.pagoEfectivo || 0));
        for (const u of e.movimientos) {
          const x = (u.descripcion || "").toLowerCase(), E = Number(u.monto), d = x.includes("apertura") && x.includes("caja");
          u.tipo === "INGRESO" && u.metodoPago === "EFECTIVO" ? !(u.ventaId || x.includes("venta") || x.includes("abono")) && !d && (p += E) : u.tipo === "EGRESO" && u.metodoPago === "EFECTIVO" && (x.includes("anulación") || x.includes("anulacion") || (N += E));
        }
        p = Math.max(
          0,
          p - l
        );
        const b = o + i + c + p - N;
        return {
          id: e.id,
          fechaInicio: e.fechaInicio,
          fechaFin: e.fechaFin,
          usuario: e.usuario,
          estado: e.estado,
          saldoInicial: o,
          saldoFinal: b,
          balance: b - o,
          // Si necesitas enviar los movimientos al frontend, hay que mapearlos también:
          movimientos: e.movimientos.map((u) => ({
            id: u.id,
            tipo: u.tipo,
            monto: Number(u.monto),
            descripcion: u.descripcion,
            fecha: u.fecha,
            metodoPago: u.metodoPago
          }))
        };
      })
    );
  } catch (r) {
    return console.error("Error obteniendo historial:", r), [];
  }
});
D.handle("obtener-ventas-sesion-actual", async () => {
  try {
    const r = await g.cajaSesion.findFirst({
      where: { estado: "ABIERTA" }
    });
    return r ? (await g.venta.findMany({
      where: { createdAt: { gte: r.fechaInicio } },
      include: {
        cliente: !0,
        usuario: !0,
        abonos: !0,
        detalles: { include: { producto: !0 } }
      },
      orderBy: { createdAt: "desc" }
    })).map((e) => {
      var o;
      return {
        id: e.id,
        createdAt: e.createdAt,
        total: Number(e.total),
        pagoCon: Number(e.pagoCon),
        cambio: Number(e.cambio),
        tipoPago: e.tipoPago,
        estadoEntrega: e.estadoEntrega,
        estadoPago: e.estadoPago,
        notas: e.notas,
        anulada: e.anulada,
        motivoAnulacion: e.motivoAnulacion,
        // 🔥 FIX: payment fields
        pagoEfectivo: Number(e.pagoEfectivo || 0),
        pagoDeposito: Number(e.pagoDeposito || 0),
        pagoCredito: Number(e.pagoCredito || 0),
        referenciaBancaria: e.referenciaBancaria || null,
        bancoDeposito: e.bancoDeposito || null,
        abonos: ((o = e.abonos) == null ? void 0 : o.map((a) => ({
          id: a.id,
          monto: Number(a.monto),
          fecha: a.fecha
        }))) || [],
        usuario: e.usuario ? { nombre: e.usuario.nombre, rol: e.usuario.rol } : { nombre: "Sistema", rol: "ADMIN" },
        cliente: e.cliente ? {
          id: e.cliente.id,
          nombre: e.cliente.nombre,
          saldoActual: Number(e.cliente.saldoActual || 0),
          limiteCredito: Number(e.cliente.limiteCredito || 0)
        } : null,
        items: e.detalles.map((a) => ({
          id: a.id,
          cantidad: Number(a.cantidad),
          precioUnit: Number(a.precioUnit),
          subtotal: Number(a.subtotal),
          nombreProducto: a.producto.nombre
        }))
      };
    }) : [];
  } catch (r) {
    return console.error("Error obteniendo ventas sesión:", r), [];
  }
});
D.handle("obtener-stats-dashboard", async (r, t) => {
  try {
    const e = /* @__PURE__ */ new Date();
    let o = t != null && t.fechaInicio ? new Date(t.fechaInicio) : /* @__PURE__ */ new Date(), a = t != null && t.fechaFin ? new Date(t.fechaFin) : /* @__PURE__ */ new Date();
    o.setHours(0, 0, 0, 0), a.setHours(23, 59, 59, 999);
    const n = await g.venta.findMany({
      where: {
        createdAt: {
          gte: o,
          lte: a
        },
        anulada: !1
        // <--- CRUCIAL: No contar dinero de ventas canceladas
      },
      include: { detalles: { include: { producto: !0 } } },
      orderBy: { createdAt: "asc" }
    });
    let i = 0, s = 0, c = 0, f = n.length;
    const p = /* @__PURE__ */ new Map();
    n.forEach((d) => {
      const m = d.createdAt.toLocaleDateString("es-ES", {
        day: "2-digit",
        month: "2-digit"
      });
      let w = Number(d.total), I = 0;
      d.detalles.forEach((A) => {
        const y = Number(A.cantidad), C = Number(A.precioUnit), R = Number(A.producto.precioCompra || 0), L = Number(A.descuento || 0), _ = C * y - L - R * y;
        I += _, c += y;
      }), i += w, s += I, p.has(m) || p.set(m, { name: m, venta: 0, ganancia: 0 });
      const v = p.get(m);
      v.venta += w, v.ganancia += I;
    });
    const N = Array.from(p.values()), h = await g.cliente.aggregate({
      where: {
        saldoActual: { gt: 0 }
        // ← SOLO clientes que DEBEN (saldo positivo)
      },
      _sum: { saldoActual: !0 }
    }), b = (await g.producto.findMany({
      where: { activo: !0 },
      select: { stock: !0, stockMinimo: !0 }
    })).filter((d) => {
      const m = Number(d.stock), w = d.stockMinimo ? Number(d.stockMinimo) : 5;
      return m <= w;
    }).length, x = (await g.cliente.findMany({
      where: {
        saldoActual: { gt: 0 }
      },
      orderBy: { saldoActual: "desc" },
      take: 5
    })).map((d) => ({
      id: d.id,
      nombre: d.nombre,
      telefono: d.telefono,
      saldoActual: Number(d.saldoActual)
    })), E = await (async () => {
      if (T) {
        if (T.rol === "ADMIN") return !0;
        try {
          const d = await g.usuario.findUnique({
            where: { id: T.id },
            select: { permisos: !0 }
          });
          if (JSON.parse((d == null ? void 0 : d.permisos) || "[]").includes("VER_COSTOS")) return !0;
        } catch {
        }
      }
      if (t != null && t.usuarioId)
        try {
          const d = await g.usuario.findUnique({
            where: { id: Number(t.usuarioId) },
            select: { rol: !0, permisos: !0 }
          });
          return d ? d.rol === "ADMIN" ? !0 : JSON.parse(d.permisos || "[]").includes("VER_COSTOS") : !1;
        } catch {
        }
      return !1;
    })();
    return console.log("🔍 [DEBUG DASHBOARD]", {
      sesionActiva: T,
      filtroUsuarioId: t == null ? void 0 : t.usuarioId,
      verCostos: E,
      totalGanancia: s
    }), {
      periodo: { inicio: o, fin: a },
      totalVendido: Number(i.toFixed(2)),
      totalGanancia: E ? Number(s.toFixed(2)) : 0,
      itemsVendidos: c,
      ventasCount: f,
      totalCredito: Number(h._sum.saldoActual || 0),
      productosBajos: b,
      topDeudores: x,
      dataGrafica: E ? N : N.map((d) => ({ ...d, ganancia: 0 }))
    };
  } catch (e) {
    return console.error("Error en dashboard:", e), null;
  }
});
D.handle("obtener-detalle-historial", async (r, t) => {
  console.log("🔍 [DETALLE-HISTORIAL] Buscando sesión ID:", t);
  try {
    const e = await g.cajaSesion.findUnique({
      where: { id: Number(t) },
      include: {
        movimientos: {
          include: { usuario: !0 }
        }
      }
    });
    if (!e)
      return console.log("❌ [DETALLE-HISTORIAL] Sesión no encontrada"), { success: !1, error: "Sesión no encontrada" };
    console.log("✅ [DETALLE-HISTORIAL] Sesión encontrada, procesando...");
    const o = e.movimientos.filter((O) => O.ventaId).map((O) => O.ventaId);
    let a = {};
    o.length > 0 && (await g.venta.findMany({
      where: { id: { in: o } },
      select: {
        id: !0,
        total: !0,
        pagoEfectivo: !0,
        pagoDeposito: !0,
        pagoCredito: !0
      }
    })).forEach((B) => {
      const j = Number(B.total), ae = Number(B.pagoEfectivo || 0), te = Number(B.pagoDeposito || 0), F = Number(B.pagoCredito || 0);
      a[B.id] = {
        total: j,
        pagoEfectivo: ae,
        pagoDeposito: te,
        pagoCredito: F,
        saldoFavorUsado: Math.max(0, j - ae - te - F)
      };
    });
    let n = 0, i = 0, s = 0, c = 0, f = 0, p = 0, N = 0;
    const h = e.fechaFin || /* @__PURE__ */ new Date(), l = await g.abono.findMany({
      where: {
        ventaId: null,
        anulado: !0,
        fecha: { gte: e.fechaInicio }
      },
      select: { pagoEfectivo: !0, motivoAnulacion: !0 }
    });
    let b = 0;
    for (const O of l)
      (O.motivoAnulacion || "").toLowerCase().includes("consumido en venta") || (b += Number(O.pagoEfectivo || 0));
    const u = await g.venta.findMany({
      where: {
        createdAt: { gte: e.fechaInicio },
        anulada: !0
      },
      select: { id: !0 }
    }), x = new Set(u.map((O) => O.id)), E = e.movimientos.filter(
      (O) => O.tipo === "INGRESO" && (O.descripcion || "").toLowerCase().includes("abono")
    ), d = [], m = /* @__PURE__ */ new Map();
    for (const O of E) {
      const B = O.descripcion.match(/\(#(\d+)\)/);
      if (B) {
        const j = parseInt(B[1]);
        d.push(j), m.set(O.id, j);
      }
    }
    const w = d.length > 0 ? await g.abono.findMany({
      where: { id: { in: d } },
      select: { id: !0, anulado: !0 }
    }) : [], I = new Set(
      w.filter((O) => O.anulado).map((O) => O.id)
    );
    let v = 0;
    const A = e.movimientos.map((O) => {
      const B = Number(O.monto), j = (O.descripcion || "").toLowerCase();
      if (O.tipo !== "APERTURA") {
        if (O.tipo === "INGRESO") {
          if (!(j.includes("apertura") && j.includes("caja"))) {
            if (!(O.ventaId && x.has(O.ventaId))) {
              if (!(m.has(O.id) && I.has(m.get(O.id))))
                if (O.ventaId || j.includes("venta") || j.includes("abono") || j.includes("liquidaci")) {
                  const te = j.includes("abono") || j.includes("liquidaci");
                  O.metodoPago === "DEPOSITO" ? te ? c += B : s += B : te ? i += B : n += B;
                } else
                  O.metodoPago === "DEPOSITO" ? s += B : f += B;
            }
          }
        } else if (O.tipo === "EGRESO")
          if (j.includes("anulación") || j.includes("anulacion")) {
            N += B;
            const te = !j.includes("abono") && !O.ventaId;
            O.metodoPago === "DEPOSITO" && te && (v += B);
          } else
            p += B;
      }
      return {
        ...O,
        monto: B,
        venta: O.ventaId && a[O.ventaId] || null
      };
    });
    f = Math.max(0, f - b), s = Math.max(
      0,
      s - v
    );
    const y = await g.venta.findMany({
      where: {
        createdAt: { gte: e.fechaInicio }
      },
      include: {
        cliente: !0,
        usuario: !0,
        detalles: { include: { producto: !0 } }
      },
      orderBy: { createdAt: "desc" }
    });
    let C = 0;
    const R = y.map((O) => {
      const B = Number(O.total);
      return !O.anulada && Number(O.pagoCredito || 0) > 0 && (C += Number(O.pagoCredito)), {
        id: O.id,
        hora: O.createdAt,
        cliente: O.cliente ? O.cliente.nombre : "Cliente Final",
        tipoPago: O.tipoPago,
        total: B,
        vendedor: O.usuario ? O.usuario.nombre : "Sistema",
        anulada: O.anulada,
        motivoAnulacion: O.motivoAnulacion,
        pagoEfectivo: Number(O.pagoEfectivo || 0),
        pagoDeposito: Number(O.pagoDeposito || 0),
        pagoCredito: Number(O.pagoCredito || 0),
        referenciaBancaria: O.referenciaBancaria || null,
        estadoPago: O.estadoPago,
        items: O.detalles.map((j) => ({
          cantidad: Number(j.cantidad),
          producto: j.producto.nombre
        }))
      };
    }), L = A.filter(
      (O) => O.tipo === "INGRESO" && O.descripcion.toLowerCase().includes("abono")
    ), P = await Promise.all(
      L.map(async (O) => {
        const B = O.descripcion.match(/\(#(\d+)\)/), j = B ? parseInt(B[1]) : null;
        let ae = !1, te = null;
        if (j) {
          const ne = await g.abono.findUnique({
            where: { id: j },
            select: { anulado: !0, motivoAnulacion: !0 }
          });
          ne && (ae = ne.anulado, te = ne.motivoAnulacion);
        }
        let F = null;
        if (j) {
          const ne = await g.abono.findUnique({
            where: { id: j },
            select: { ventaId: !0 }
          });
          ne && (F = ne.ventaId);
        }
        const X = Number(O.monto), W = (O.metodoPago || "").toUpperCase() === "DEPOSITO";
        return {
          id: O.id,
          fecha: O.fecha,
          descripcion: O.descripcion,
          metodoPago: O.metodoPago || "EFECTIVO",
          usuario: O.usuario ? O.usuario.nombre : "Sistema",
          monto: X,
          pagoEfectivo: W ? 0 : X,
          pagoDeposito: W ? X : 0,
          ventaId: F,
          anulado: ae,
          motivoAnulacion: te
        };
      })
    ), _ = await g.abono.findMany({
      where: {
        ventaId: null,
        anulado: !0,
        fecha: { gte: e.fechaInicio },
        NOT: { motivoAnulacion: { contains: "Consumido en Venta" } }
      },
      select: {
        id: !0,
        fecha: !0,
        monto: !0,
        pagoEfectivo: !0,
        pagoDeposito: !0,
        motivoAnulacion: !0,
        nota: !0
      }
    });
    for (const O of _) {
      const B = Number(O.pagoDeposito || 0);
      P.push({
        id: O.id * -1,
        fecha: O.fecha,
        descripcion: O.nota || `Anticipo #${O.id} — anulado`,
        metodoPago: B > 0 ? "DEPOSITO" : "EFECTIVO",
        usuario: "Sistema",
        monto: Number(O.monto),
        pagoEfectivo: Number(O.pagoEfectivo || 0),
        pagoDeposito: B,
        ventaId: null,
        anulado: !0,
        motivoAnulacion: O.motivoAnulacion
      });
    }
    P.sort(
      (O, B) => new Date(B.fecha).getTime() - new Date(O.fecha).getTime()
    );
    let z = 0, $ = 0;
    for (const O of R)
      O.anulada || ($++, z += Number(O.total || 0));
    const ee = Number(e.saldoInicial) + n + i + f - p, me = {
      success: !0,
      datos: {
        ...e,
        saldoInicial: Number(e.saldoInicial),
        saldoFinal: ee,
        movimientos: A,
        ventasEfectivo: n,
        abonosEfectivo: i,
        abonosDeposito: c,
        ventasDeposito: s,
        ingresosExtras: f,
        egresos: p,
        egresosAnulaciones: N,
        ventasCredito: C,
        totalBancario: s + c,
        ventasBrutas: z,
        totalVentasActivas: $,
        saldoFavorAplicado: 0,
        totalVendido: n + s + C,
        listaVentas: R,
        listaAbonos: P
      }
    };
    return console.log("✅ [DETALLE-HISTORIAL] Retornando resultado exitoso"), me;
  } catch (e) {
    return console.error("❌ [DETALLE-HISTORIAL] Error:", e), {
      success: !1,
      error: e.message || "Error desconocido en detalle historial"
    };
  }
});
function Se(r, t) {
  const [e, o, a] = r.split("-").map(Number);
  return t ? new Date(Date.UTC(e, o - 1, a, 6, 0, 0, 0)) : new Date(Date.UTC(e, o - 1, a + 1, 5, 59, 59, 999));
}
D.handle(
  "exportar-ventas-excel",
  async (r, { fechaInicio: t, fechaFin: e }) => {
    try {
      const o = Oe("xlsx"), a = Se(t, !0), n = Se(e, !1), i = await g.venta.findMany({
        where: {
          createdAt: { gte: a, lte: n },
          anulada: !1
        },
        include: {
          cliente: !0,
          usuario: !0,
          detalles: { include: { producto: !0 } }
        },
        orderBy: { createdAt: "asc" }
      }), s = i.map((b) => {
        var u, x;
        return {
          ID: b.id,
          Fecha: new Date(b.createdAt).toLocaleString("es-GT"),
          Cliente: ((u = b.cliente) == null ? void 0 : u.nombre) || "Consumidor Final",
          Vendedor: ((x = b.usuario) == null ? void 0 : x.nombre) || "Sistema",
          Total: Number(b.total),
          Efectivo: Number(b.pagoEfectivo || 0),
          Depósito: Number(b.pagoDeposito || 0),
          Crédito: Number(b.pagoCredito || 0),
          "Estado Pago": b.estadoPago,
          Referencia: b.referenciaBancaria || "",
          Banco: b.bancoDeposito || ""
        };
      }), c = [];
      i.forEach((b) => {
        b.detalles.forEach((u) => {
          const x = Number(u.cantidad), E = Number(u.precioUnit), d = Number(u.producto.precioCompra), m = Number(u.subtotal), w = d * x;
          c.push({
            "Venta #": b.id,
            Fecha: new Date(b.createdAt).toLocaleDateString("es-GT"),
            Producto: u.producto.nombre,
            Código: u.producto.codigoBarras || "",
            Cantidad: x,
            "P. Venta": E,
            "P. Compra": d,
            Subtotal: m,
            Costo: w,
            Ganancia: m - w,
            "% Margen": w > 0 ? ((m - w) / w * 100).toFixed(1) + "%" : "N/A"
          });
        });
      });
      const f = o.utils.book_new(), p = o.utils.json_to_sheet(s), N = o.utils.json_to_sheet(c);
      p["!cols"] = [
        { wch: 8 },
        // ID
        { wch: 22 },
        // Fecha
        { wch: 25 },
        // Cliente
        { wch: 20 },
        // Vendedor
        { wch: 12 },
        // Total
        { wch: 12 },
        // Efectivo
        { wch: 12 },
        // Depósito
        { wch: 12 },
        // Crédito
        { wch: 14 },
        // Estado Pago
        { wch: 18 },
        // Referencia
        { wch: 18 }
        // Banco
      ], N["!cols"] = [
        { wch: 10 },
        // Venta #
        { wch: 16 },
        // Fecha
        { wch: 30 },
        // Producto
        { wch: 16 },
        // Código
        { wch: 10 },
        // Cantidad
        { wch: 12 },
        // P. Venta
        { wch: 12 },
        // P. Compra
        { wch: 12 },
        // Subtotal
        { wch: 12 },
        // Costo
        { wch: 12 },
        // Ganancia
        { wch: 12 }
        // % Margen
      ], o.utils.book_append_sheet(f, p, "Ventas"), o.utils.book_append_sheet(f, N, "Detalle y Ganancias");
      const { filePath: h, canceled: l } = await ie.showSaveDialog({
        title: "Guardar Reporte de Ventas",
        defaultPath: `Reporte_Ventas_${t}_al_${e}.xlsx`,
        filters: [{ name: "Excel", extensions: ["xlsx"] }]
      });
      return l || !h ? { success: !1, error: "Cancelado" } : (o.writeFile(f, h), { success: !0, filePath: h });
    } catch (o) {
      return console.error("Error exportando Excel ventas:", o), { success: !1, error: o.message };
    }
  }
);
D.handle("obtener-bancos", async () => {
  try {
    return { success: !0, data: await g.banco.findMany({
      where: { activo: !0 },
      orderBy: { nombre: "asc" }
    }) };
  } catch (r) {
    return { success: !1, error: r.message };
  }
});
D.handle("crear-banco", async (r, t) => {
  try {
    return { success: !0, data: await g.banco.create({
      data: { nombre: t.trim().toUpperCase() }
    }) };
  } catch (e) {
    return e.code === "P2002" ? { success: !1, error: "Este banco ya existe" } : { success: !1, error: e.message };
  }
});
D.handle("obtener-unidades", async () => await g.unidadMedida.findMany());
D.handle("crear-unidad", async (r, t) => {
  try {
    return await g.unidadMedida.create({
      data: {
        nombre: t.nombre.toUpperCase(),
        // Guardamos siempre en mayúsculas
        codigo: t.codigo ? t.codigo.toUpperCase() : null
      }
    });
  } catch (e) {
    throw console.error("Error creando unidad:", e), e;
  }
});
D.handle("crear-respaldo", async () => {
  try {
    try {
      await g.$executeRawUnsafe("PRAGMA wal_checkpoint(TRUNCATE)");
    } catch {
      console.log("⚠️ WAL checkpoint no disponible (no crítico)");
    }
    const r = G.getPath("userData");
    let t = "";
    if (G.isPackaged ? t = M.join(r, "ferreteria.db") : t = M.join(process.cwd(), "prisma", "dev.db"), console.log("📍 Buscando Base de Datos para backup en:", t), !V.existsSync(t)) {
      if (G.isPackaged)
        return {
          success: !1,
          error: `No se encuentra la base de datos en: ${t}`
        };
      {
        const f = M.join(process.cwd(), "prisma", "dev.db");
        if (V.existsSync(f))
          t = f;
        else
          return {
            success: !1,
            error: "No se encuentra la base de datos dev.db"
          };
      }
    }
    const e = V.statSync(t);
    if (e.size < 100)
      return {
        success: !1,
        error: "La base de datos parece estar corrupta (archivo muy pequeño)"
      };
    const { filePath: o, canceled: a } = await ie.showSaveDialog({
      title: "Guardar Copia de Seguridad",
      defaultPath: `Respaldo_Ferreteria_${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.zip`,
      filters: [{ name: "Archivos ZIP", extensions: ["zip"] }]
    });
    if (a || !o) return { success: !1, message: "Cancelado" };
    const n = new ct();
    n.addLocalFile(t);
    const i = t + "-wal", s = t + "-shm";
    V.existsSync(i) && n.addLocalFile(i), V.existsSync(s) && n.addLocalFile(s);
    const c = M.join(r, "imagenes-productos");
    return V.existsSync(c) && n.addLocalFolder(c, "imagenes-productos"), n.writeZip(o), await fe(
      "RESPALDO_CREADO",
      "Sistema",
      null,
      `Respaldo guardado en: ${o}`
    ), {
      success: !0,
      message: `Respaldo creado exitosamente (${(e.size / 1024 / 1024).toFixed(1)} MB)`
    };
  } catch (r) {
    return console.error("❌ Error respaldo:", r), {
      success: !1,
      error: r.message || "Error desconocido al crear respaldo"
    };
  }
});
D.handle("anular-venta", async (r, t) => {
  console.log("🚫 [ANULAR-VENTA] Iniciando anulación...");
  try {
    const { ventaId: e, motivo: o, usuarioId: a } = t;
    T || await ue();
    const n = (T == null ? void 0 : T.id) || (a ? Number(a) : null);
    if (!n)
      throw new Error("⛔ No hay sesión activa. Inicia sesión primero.");
    return await g.$transaction(async (i) => {
      const s = await i.cajaSesion.findFirst({
        where: { estado: "ABIERTA" }
      });
      if (!s)
        throw new Error(
          "No se puede anular sin una caja abierta. Abre la caja primero."
        );
      const c = await i.venta.findUnique({
        where: { id: Number(e) },
        include: {
          detalles: { include: { producto: !0 } },
          cliente: !0
        }
      });
      if (!c) throw new Error("Venta no encontrada");
      if (c.anulada) throw new Error("Esta venta ya fue anulada");
      await i.venta.update({
        where: { id: c.id },
        data: {
          anulada: !0,
          motivoAnulacion: o,
          anuladaPorId: n,
          fechaAnulacion: /* @__PURE__ */ new Date()
        }
      });
      for (const N of c.detalles)
        await i.producto.update({
          where: { id: N.productoId },
          data: { stock: { increment: N.cantidad } }
        }), await i.movimientoInventario.create({
          data: {
            productoId: N.productoId,
            tipo: "ENTRADA",
            cantidad: N.cantidad,
            motivo: `Anulación Venta #${c.id}: ${o}`,
            usuarioId: n
          }
        });
      s && (Number(c.pagoEfectivo) > 0 && await i.movimientoCaja.create({
        data: {
          cajaSesionId: s.id,
          tipo: "EGRESO",
          metodoPago: "EFECTIVO",
          monto: Number(c.pagoEfectivo),
          descripcion: `ANULACIÓN Venta #${c.id} - Efectivo: ${o}`,
          ventaId: c.id,
          usuarioId: n
        }
      }), Number(c.pagoDeposito) > 0 && (await i.movimientoCaja.create({
        data: {
          cajaSesionId: s.id,
          tipo: "EGRESO",
          metodoPago: "DEPOSITO",
          monto: Number(c.pagoDeposito),
          descripcion: `ANULACIÓN Venta #${c.id} - Depósito: ${o}`,
          // 🔥 NUEVO: Marcar referencia como anulada
          referenciaDeposito: c.referenciaBancaria ? `ANULADA-${c.referenciaBancaria}` : null,
          ventaId: c.id,
          usuarioId: n
        }
      }), console.log(
        `⚠️ Referencia bancaria anulada: ${c.referenciaBancaria}`
      ), console.log(`   Usuario: ${a}`), console.log(`   Motivo: ${o}`))), Number(c.pagoCredito) > 0 && c.clienteId && await i.cliente.update({
        where: { id: c.clienteId },
        data: {
          saldoActual: { decrement: Number(c.pagoCredito) }
        }
      });
      const f = Math.max(
        0,
        Number(c.total) - Number(c.pagoEfectivo) - Number(c.pagoDeposito) - Number(c.pagoCredito)
      );
      f > 0.01 && c.clienteId && (await i.cliente.update({
        where: { id: c.clienteId },
        data: {
          saldoActual: { decrement: f }
          // ✅ variable correcta
        }
      }), await ce(c.clienteId, i));
      const p = await i.abono.findMany({
        where: { ventaId: c.id, anulado: !1 },
        select: {
          id: !0,
          monto: !0,
          pagoEfectivo: !0,
          pagoDeposito: !0,
          referenciaBancaria: !0,
          bancoDeposito: !0
        }
      });
      for (const N of p) {
        const h = Number(N.pagoEfectivo || 0), l = Number(N.pagoDeposito || 0), b = Number(N.monto);
        h > 0 && await i.movimientoCaja.create({
          data: {
            cajaSesionId: s.id,
            tipo: "EGRESO",
            metodoPago: "EFECTIVO",
            monto: h,
            descripcion: `ANULACIÓN VENTA #${c.id} — Reverso Abono #${N.id}`,
            ventaId: c.id,
            usuarioId: n
          }
        }), l > 0 && await i.movimientoCaja.create({
          data: {
            cajaSesionId: s.id,
            tipo: "EGRESO",
            metodoPago: "DEPOSITO",
            monto: l,
            descripcion: `ANULACIÓN VENTA #${c.id} — Reverso Abono #${N.id}`,
            referenciaDeposito: N.referenciaBancaria ? `ANULADA-${N.referenciaBancaria}` : null,
            bancoDeposito: N.bancoDeposito || null,
            ventaId: c.id,
            usuarioId: n
          }
        }), h === 0 && l === 0 && b > 0 && await i.movimientoCaja.create({
          data: {
            cajaSesionId: s.id,
            tipo: "EGRESO",
            metodoPago: "EFECTIVO",
            monto: b,
            descripcion: `ANULACIÓN VENTA #${c.id} — Reverso Abono #${N.id} (legacy)`,
            ventaId: c.id,
            usuarioId: n
          }
        });
      }
      return await i.abono.updateMany({
        where: { ventaId: c.id, anulado: !1 },
        data: {
          anulado: !0,
          motivoAnulacion: `Anulación automática por Venta #${c.id} anulada`,
          anuladoPorId: n,
          fechaAnulacion: /* @__PURE__ */ new Date()
        }
      }), c.clienteId && await ce(c.clienteId, i), await fe(
        "VENTA_ANULADA",
        "Venta",
        c.id,
        `Anulada por ${(T == null ? void 0 : T.nombre) || "?"}: ${o}`,
        n,
        i
      ), console.log(`✅ [ANULAR-VENTA] Venta #${c.id} anulada exitosamente`), console.log(
        `   💵 Efectivo revertido: Q${Number(c.pagoEfectivo).toFixed(2)}`
      ), console.log(
        `   🏦 Depósito revertido: Q${Number(c.pagoDeposito).toFixed(2)}`
      ), console.log(
        `   📝 Crédito revertido: Q${Number(c.pagoCredito).toFixed(2)}`
      ), { success: !0 };
    });
  } catch (e) {
    return console.error("❌ [ANULAR-VENTA] Error:", e), { success: !1, error: e.message };
  }
});
D.handle(
  "obtener-reporte-depositos",
  async (r, { fechaInicio: t, fechaFin: e }) => {
    try {
      const o = await g.movimientoCaja.findMany({
        where: {
          metodoPago: "DEPOSITO",
          fecha: {
            gte: new Date(t),
            lte: new Date(e)
          }
        },
        include: {
          cajaSesion: !0,
          usuario: !0
        },
        orderBy: { fecha: "desc" }
      }), a = await Promise.all(
        o.map(async (s) => {
          var h, l, b, u, x, E;
          let c, f, p, N = s.tipo === "EGRESO" ? "EGRESO" : "VENTA";
          if (s.ventaId) {
            const d = await g.venta.findUnique({
              where: { id: s.ventaId },
              include: { cliente: !0 }
            });
            d && (c = d.id, f = (h = d.cliente) == null ? void 0 : h.nombre, p = (l = d.cliente) == null ? void 0 : l.id), (b = s.descripcion) != null && b.includes("Abono") && (N = s.tipo === "EGRESO" ? "EGRESO" : "ABONO");
          }
          if (!f && s.descripcion) {
            const d = s.descripcion.match(
              /^(?:Carga Saldo a Favor|Abono FIFO venta #\d+)\s*[-–]\s*(.+)$/i
            );
            d && (f = d[1].trim());
          }
          if (!f) {
            const d = (u = s.descripcion) == null ? void 0 : u.match(/ABONO\s*#(\d+)/i);
            if (d) {
              const m = await g.abono.findUnique({
                where: { id: Number(d[1]) },
                include: { cliente: !0 }
              });
              m != null && m.cliente && (f = m.cliente.nombre, p = m.cliente.id);
            }
          }
          return {
            id: s.id,
            fecha: s.fecha,
            tipo: s.tipo,
            monto: Number(s.monto),
            referencia: s.referenciaDeposito,
            banco: s.bancoDeposito,
            descripcion: s.descripcion,
            usuario: ((x = s.usuario) == null ? void 0 : x.nombre) || "Sistema",
            turno: (E = s.cajaSesion) == null ? void 0 : E.id,
            ventaId: c,
            clienteNombre: f,
            clienteId: p,
            origen: N
          };
        })
      ), n = a.filter((s) => s.tipo === "INGRESO").reduce((s, c) => s + c.monto, 0), i = a.filter((s) => s.tipo === "EGRESO").reduce((s, c) => s + c.monto, 0);
      return {
        success: !0,
        depositos: a,
        totalIngresos: n,
        totalEgresos: i,
        neto: n - i
      };
    } catch (o) {
      return console.error("Error en reporte depósitos:", o), { success: !1, error: o.message };
    }
  }
);
D.handle("obtener-historial-cliente", async (r, t) => {
  try {
    const e = await g.abono.findMany({
      where: { clienteId: Number(t) },
      orderBy: { fecha: "desc" },
      include: {
        usuario: !0,
        // Quién lo creó
        anuladoPor: !0
        // Quién lo anuló
      }
    }), o = await g.venta.findMany({
      where: { clienteId: Number(t) },
      orderBy: { createdAt: "desc" },
      include: { abonos: !0 }
      // 🔥 FIX: include abonos for debt calculation
    }), a = e.map((i) => {
      var s, c;
      return {
        id: i.id,
        ventaId: i.ventaId ?? null,
        // ← fix: incluir el campo real de BD
        monto: Number(i.monto),
        fecha: i.fecha,
        tipo: i.ventaId ? "ABONO" : "ANTICIPO",
        nota: i.nota,
        anulado: i.anulado,
        motivoAnulacion: i.motivoAnulacion,
        usuario: ((s = i.usuario) == null ? void 0 : s.nombre) || "SISTEMA",
        anuladoPor: ((c = i.anuladoPor) == null ? void 0 : c.nombre) || "ADMIN",
        pagoEfectivo: Number(i.pagoEfectivo || 0),
        pagoDeposito: Number(i.pagoDeposito || 0),
        referenciaBancaria: i.referenciaBancaria || null,
        bancoDeposito: i.bancoDeposito || null
      };
    }), n = o.map((i) => ({
      id: i.id,
      total: Number(i.total),
      estadoPago: i.estadoPago,
      createdAt: i.createdAt,
      // 🔥 FIX: payment fields for display
      pagoEfectivo: Number(i.pagoEfectivo || 0),
      pagoDeposito: Number(i.pagoDeposito || 0),
      pagoCredito: Number(i.pagoCredito || 0),
      referenciaBancaria: i.referenciaBancaria || null,
      tipoPago: i.tipoPago,
      anulada: i.anulada,
      // 🔥 FIX: include abonos for debt calculation in UI
      abonos: i.abonos.map((s) => ({
        id: s.id,
        monto: Number(s.monto),
        anulado: s.anulado,
        // 🔥 NUEVO: Agregar campos necesarios para identificar abono de saldo a favor
        nota: s.nota || null,
        pagoEfectivo: Number(s.pagoEfectivo || 0),
        pagoDeposito: Number(s.pagoDeposito || 0)
      }))
    }));
    return {
      success: !0,
      data: { abonos: a, ventas: n }
    };
  } catch (e) {
    return { success: !1, error: e.message };
  }
});
D.handle("obtener-historial-venta", async (r, t) => {
  try {
    return { success: !0, data: (await g.abono.findMany({
      where: { ventaId: Number(t) },
      include: {
        usuario: !0,
        anuladoPor: !0
      },
      orderBy: { fecha: "asc" }
      // 'asc' es mejor para estados de cuenta (cronológico)
    })).map((a) => {
      var n, i;
      return {
        id: a.id,
        monto: Number(a.monto),
        fecha: a.fecha,
        nota: a.nota || "Abono a cuenta",
        anulado: a.anulado,
        motivoAnulacion: a.motivoAnulacion,
        usuario: ((n = a.usuario) == null ? void 0 : n.nombre) || "Sistema",
        anuladoPor: ((i = a.anuladoPor) == null ? void 0 : i.nombre) || "Admin",
        // 🔥 FIX: payment method fields
        pagoEfectivo: Number(a.pagoEfectivo || 0),
        pagoDeposito: Number(a.pagoDeposito || 0),
        referenciaBancaria: a.referenciaBancaria || null,
        bancoDeposito: a.bancoDeposito || null
      };
    }) };
  } catch (e) {
    return { success: !1, error: e.message };
  }
});
D.handle("restaurar-respaldo", async () => {
  try {
    const { response: r } = await ie.showMessageBox({
      type: "warning",
      buttons: ["Cancelar", "SÍ, RESTAURAR"],
      defaultId: 0,
      title: "PELIGRO - Restaurar Datos",
      message: "⚠️ ADVERTENCIA CRÍTICA ⚠️",
      detail: `Se borrarán TODOS los datos actuales y se reemplazarán con la copia.

La aplicación se reiniciará automáticamente.
¿Estás seguro?`
    });
    if (r === 0) return { success: !1, message: "Cancelado" };
    const { filePaths: t, canceled: e } = await ie.showOpenDialog({
      title: "Seleccionar archivo de Respaldo",
      filters: [{ name: "Archivos ZIP", extensions: ["zip"] }],
      properties: ["openFile"]
    });
    if (e || t.length === 0)
      return { success: !1, message: "Cancelado" };
    const o = t[0];
    let a;
    try {
      a = new ct(o);
      const f = a.getEntries();
      if (!f || f.length === 0)
        return {
          success: !1,
          error: "El archivo ZIP está vacío o corrupto"
        };
    } catch (f) {
      return {
        success: !1,
        error: `El archivo ZIP es inválido: ${f.message}`
      };
    }
    const n = G.getPath("userData");
    let i = "";
    G.isPackaged ? i = M.join(n, "ferreteria.db") : i = M.join(process.cwd(), "prisma", "dev.db"), console.log("♻️ Restaurando hacia:", i);
    try {
      await g.$disconnect(), console.log("🔌 Prisma desconectado");
    } catch {
      console.log("⚠️ Error desconectando Prisma (no crítico)");
    }
    const s = a.getEntries();
    let c = !1;
    if (s.forEach((f) => {
      if (!f.isDirectory && (f.entryName.endsWith(".db") || f.entryName.endsWith(".sqlite") || f.entryName.endsWith(".sqlite3"))) {
        console.log("📄 Base de datos encontrada en ZIP:", f.entryName);
        const p = M.join(n, "temp_restore");
        try {
          V.mkdirSync(p, { recursive: !0 });
        } catch {
        }
        a.extractEntryTo(f, p, !1, !0);
        const N = M.join(p, f.name);
        if (V.existsSync(N) && V.statSync(N).size > 100)
          try {
            try {
              V.unlinkSync(i + "-wal");
            } catch {
            }
            try {
              V.unlinkSync(i + "-shm");
            } catch {
            }
            V.copyFileSync(N, i), c = !0;
            const h = s.find(
              (l) => l.entryName.endsWith("-wal")
            );
            if (h) {
              a.extractEntryTo(h, p, !1, !0);
              const l = M.join(p, h.name);
              V.existsSync(l) && V.copyFileSync(l, i + "-wal");
            }
          } catch (h) {
            console.error("Error copiando DB:", h);
          }
        try {
          V.rmSync(p, { recursive: !0, force: !0 });
        } catch {
        }
      }
    }), !c)
      return await g.$connect(), {
        success: !1,
        error: "El archivo ZIP no contiene una base de datos válida (.db o .sqlite)"
      };
    try {
      const f = s.filter(
        (p) => p.entryName.startsWith("imagenes-productos/")
      );
      f.length > 0 && (a.extractEntryTo("imagenes-productos/", n, !1, !0), console.log(`📸 ${f.length} imágenes restauradas`));
    } catch {
      console.log("No se encontraron imágenes (no crítico)");
    }
    return console.log("✅ Restauración completada con éxito."), G.isPackaged ? (G.relaunch(), G.exit(0)) : (console.log("⚠️ MODO DEV: Reinicio."), G.exit(0)), { success: !0 };
  } catch (r) {
    console.error("❌ Error restaurando:", r);
    try {
      await g.$connect();
    } catch {
    }
    return {
      success: !1,
      error: r.message || "Error desconocido al restaurar"
    };
  }
});
D.handle("obtener-reporte-rentabilidad", async (r, t) => {
  var e, o, a;
  try {
    let n = t != null && t.fechaInicio ? new Date(t.fechaInicio) : /* @__PURE__ */ new Date(), i = t != null && t.fechaFin ? new Date(t.fechaFin) : /* @__PURE__ */ new Date();
    n.setHours(0, 0, 0, 0), i.setHours(23, 59, 59, 999);
    const s = ((e = t == null ? void 0 : t.sku) == null ? void 0 : e.trim()) || void 0, c = await (async () => {
      if (T) {
        if (T.rol === "ADMIN") return !0;
        try {
          const m = await g.usuario.findUnique({
            where: { id: T.id },
            select: { permisos: !0 }
          });
          if (JSON.parse((m == null ? void 0 : m.permisos) || "[]").includes("VER_COSTOS")) return !0;
        } catch {
        }
      }
      if (t != null && t.usuarioId)
        try {
          const m = await g.usuario.findUnique({
            where: { id: Number(t.usuarioId) },
            select: { rol: !0, permisos: !0 }
          });
          return m ? m.rol === "ADMIN" ? !0 : JSON.parse(m.permisos || "[]").includes("VER_COSTOS") : !1;
        } catch {
        }
      return !1;
    })(), f = await g.venta.findMany({
      where: {
        createdAt: { gte: n, lte: i },
        anulada: !1,
        ...s && {
          detalles: {
            some: {
              producto: {
                OR: [
                  { nombre: { contains: s } },
                  { codigoBarras: { contains: s } }
                ]
              }
            }
          }
        }
      },
      include: {
        cliente: { select: { nombre: !0 } },
        usuario: { select: { nombre: !0 } },
        detalles: {
          include: {
            producto: {
              select: {
                id: !0,
                nombre: !0,
                codigoBarras: !0,
                precioCompra: !0,
                precioVenta: !0
              }
            }
          },
          ...s && {
            where: {
              producto: {
                OR: [
                  { nombre: { contains: s } },
                  { codigoBarras: { contains: s } }
                ]
              }
            }
          }
        }
      },
      orderBy: { createdAt: "asc" }
    });
    let p = 0, N = 0, h = 0, l = 0;
    const b = /* @__PURE__ */ new Map(), u = /* @__PURE__ */ new Map(), x = [];
    for (const m of f) {
      const w = m.createdAt.toLocaleDateString("es-GT", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
      });
      b.has(w) || b.set(w, {
        name: w,
        venta: 0,
        costo: 0,
        utilidad: 0
      });
      const I = b.get(w);
      for (const v of m.detalles) {
        const A = Number(v.cantidad), y = Number(v.precioUnit), C = Number(v.producto.precioCompra || 0), R = Number(v.descuento || 0), L = y * A - R, P = C * A, _ = L - P, z = L > 0 ? _ / L * 100 : 0;
        p += L, N += P, h += _, l += A, I.venta += L, I.costo += P, I.utilidad += _;
        const $ = v.producto.id;
        u.has($) || u.set($, {
          id: $,
          nombre: v.producto.nombre,
          sku: v.producto.codigoBarras || `ID-${$}`,
          cantidadVendida: 0,
          ingresos: 0,
          costoTotal: 0,
          utilidad: 0
        });
        const ee = u.get($);
        ee.cantidadVendida += A, ee.ingresos += L, ee.costoTotal += P, ee.utilidad += _, x.push({
          ventaId: m.id,
          fecha: m.createdAt.toLocaleString("es-GT"),
          cliente: ((o = m.cliente) == null ? void 0 : o.nombre) || "Consumidor Final",
          vendedor: ((a = m.usuario) == null ? void 0 : a.nombre) || "Sistema",
          productoId: $,
          producto: v.producto.nombre,
          sku: v.producto.codigoBarras || `ID-${$}`,
          cantidad: A,
          precioVenta: y,
          precioCompra: C,
          subtotalVenta: Number(L.toFixed(2)),
          subtotalCosto: Number(P.toFixed(2)),
          utilidad: Number(_.toFixed(2)),
          margen: Number(z.toFixed(2))
        });
      }
    }
    const E = Array.from(b.values()).map((m) => ({
      ...m,
      venta: Number(m.venta.toFixed(2)),
      costo: Number(m.costo.toFixed(2)),
      utilidad: Number(m.utilidad.toFixed(2))
    })), d = Array.from(u.values()).map((m) => ({
      ...m,
      margen: m.ingresos > 0 ? Number((m.utilidad / m.ingresos * 100).toFixed(1)) : 0,
      ingresos: Number(m.ingresos.toFixed(2)),
      costoTotal: Number(m.costoTotal.toFixed(2)),
      utilidad: Number(m.utilidad.toFixed(2))
    })).sort((m, w) => w.utilidad - m.utilidad);
    return {
      success: !0,
      periodo: { inicio: n, fin: i },
      resumen: {
        totalVentas: Number(p.toFixed(2)),
        totalCosto: c ? Number(N.toFixed(2)) : 0,
        totalUtilidad: c ? Number(h.toFixed(2)) : 0,
        margenGlobal: c && p > 0 ? Number((h / p * 100).toFixed(1)) : 0,
        totalItems: l,
        totalTransacciones: f.length
      },
      dataGrafica: c ? E : E.map((m) => ({ ...m, costo: 0, utilidad: 0 })),
      productosRentabilidad: c ? d : d.map((m) => ({
        ...m,
        costoTotal: 0,
        utilidad: 0,
        margen: 0
      })),
      trazabilidad: c ? x : x.map((m) => ({
        ...m,
        precioCompra: 0,
        subtotalCosto: 0,
        utilidad: 0,
        margen: 0
      }))
    };
  } catch (n) {
    return console.error("❌ Error en reporte rentabilidad:", n), { success: !1, error: n.message };
  }
});
D.handle(
  "exportar-inventario-excel",
  async (r, { desde: t, hasta: e }) => {
    try {
      const o = Oe("xlsx"), a = Se(t, !0), n = Se(e, !1), i = await g.producto.findMany({
        include: {
          categoria: { select: { nombre: !0 } },
          marca: { select: { nombre: !0 } },
          unidadMedida: { select: { nombre: !0, codigo: !0 } }
        },
        orderBy: { nombre: "asc" }
      }), s = await g.movimientoInventario.findMany({
        where: { createdAt: { gte: a, lte: n } },
        select: { productoId: !0, tipo: !0, cantidad: !0 }
      }), c = await g.detalleVenta.findMany({
        where: {
          venta: {
            createdAt: { gte: a, lte: n },
            anulada: !1
          }
        },
        select: { productoId: !0, cantidad: !0 }
      }), f = {}, p = {};
      for (const x of s) {
        const E = Number(x.cantidad);
        x.tipo === "ENTRADA" ? f[x.productoId] = (f[x.productoId] || 0) + E : x.tipo === "SALIDA" && (p[x.productoId] = (p[x.productoId] || 0) + E);
      }
      for (const x of c)
        p[x.productoId] = (p[x.productoId] || 0) + Number(x.cantidad);
      const N = i.map((x) => {
        var I, v, A;
        const E = f[x.id] || 0, d = p[x.id] || 0, m = Number(x.stock), w = m - E + d;
        return {
          Código: x.codigoBarras || `ID-${x.id}`,
          Nombre: x.nombre,
          Categoría: ((I = x.categoria) == null ? void 0 : I.nombre) || "N/A",
          Marca: ((v = x.marca) == null ? void 0 : v.nombre) || "N/A",
          Unidad: ((A = x.unidadMedida) == null ? void 0 : A.codigo) || "UND",
          "Stock Inicial": w,
          Entradas: E,
          Salidas: d,
          "Stock Final": m,
          "Stock Mínimo": Number(x.stockMinimo),
          "P. Compra (Q)": Number(x.precioCompra),
          "P. Venta (Q)": Number(x.precioVenta),
          Estado: x.activo === !0 ? "Activo" : "Inactivo"
        };
      }), h = o.utils.book_new(), l = o.utils.json_to_sheet(N);
      l["!cols"] = [
        { wch: 18 },
        // Código
        { wch: 35 },
        // Nombre
        { wch: 20 },
        // Categoría
        { wch: 18 },
        // Marca
        { wch: 8 },
        // Unidad
        { wch: 14 },
        // Stock Inicial
        { wch: 12 },
        // Entradas
        { wch: 12 },
        // Salidas
        { wch: 12 },
        // Stock Final
        { wch: 14 },
        // Stock Mínimo
        { wch: 15 },
        // P. Compra
        { wch: 15 },
        // P. Venta
        { wch: 10 }
        // Estado
      ], o.utils.book_append_sheet(h, l, "Inventario");
      const { filePath: b, canceled: u } = await ie.showSaveDialog({
        title: "Guardar Inventario Excel",
        defaultPath: `Inventario_${t}_al_${e}.xlsx`,
        filters: [{ name: "Excel", extensions: ["xlsx"] }]
      });
      return u || !b ? { success: !1, error: "Cancelado" } : (o.writeFile(h, b), { success: !0, filePath: b });
    } catch (o) {
      return console.error("❌ Error exportando inventario:", o), { success: !1, error: o.message };
    }
  }
);
function Et() {
  if (console.log("🪟 Creando ventana de la aplicación..."), Ee = new oe({
    width: 1200,
    height: 900,
    icon: M.join(ht, "icon.ico"),
    webPreferences: {
      preload: M.join(Y, "preload.mjs"),
      webSecurity: !0,
      nodeIntegration: !1,
      contextIsolation: !0
    }
  }), Ee.webContents.on("did-finish-load", () => {
    console.log("✅ Página cargada exitosamente");
  }), Ce)
    console.log(`🌐 Cargando desde DEV SERVER: ${Ce}`), Ee.loadURL(Ce);
  else {
    const r = M.join(xt, "index.html");
    console.log(`📁 Cargando desde archivo: ${r}`), Ee.loadFile(r);
  }
}
G.on("window-all-closed", () => {
  console.log("🚪 Todas las ventanas cerradas"), process.platform !== "darwin" && (G.quit(), Ee = null);
});
G.on("activate", () => {
  console.log("🔄 App activada"), oe.getAllWindows().length === 0 && Et();
});
process.on("uncaughtException", (r) => {
  console.error("💥 UNCAUGHT EXCEPTION:", r);
});
process.on("unhandledRejection", (r, t) => {
  console.error("💥 UNHANDLED REJECTION:", r);
});
async function Co() {
  const r = G.getPath("userData"), e = M.join(r, "ferreteria.db");
  if (V.existsSync(e)) {
    console.log("✅ Base de datos existente detectada.");
    return;
  }
  console.log("🆕 Primera ejecución detectada. Inicializando base de datos...");
  let o = "";
  if (G.isPackaged ? o = M.join(process.resourcesPath, "prisma", "dev.db") : o = M.join(process.cwd(), "prisma", "dev.db"), V.existsSync(o))
    try {
      await V.promises.copyFile(o, e), console.log(
        "✅ Base de datos inicializada correctamente en:",
        e
      );
    } catch (a) {
      console.error("❌ Error copiando base de datos inicial:", a);
    }
  else
    console.error(
      "⚠️ No se encontró la base de datos origen en:",
      o
    );
}
export {
  Uo as MAIN_DIST,
  ht as PUBLIC,
  xt as RENDERER_DIST,
  Ce as VITE_DEV_SERVER_URL
};
