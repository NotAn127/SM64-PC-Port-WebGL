#!/usr/bin/env python3
"""Locks the SM64 Plus web build with a Super Mario 64 (USA) ROM.

The site never hosts the game as-is. Each file is compressed, then XOR'd with the
bytes of the ROM (repeated), so it is useless noise without a matching ROM. In the
browser, the player's own ROM unlocks it again (see the page's loader).

Usage:
  python3 tools/scramble.py ROM.z64 BUILD_DIR OUT_DIR

  BUILD_DIR is the SM64 Plus web build folder (with sm64.us.wasm and gfx/).
  OUT_DIR gets: sm64plus.wasm.gz.x, textures.pack.gz.x, manifest.json

The ROM itself is only read, never copied into the output.
"""
import gzip
import hashlib
import json
import os
import struct
import sys

US_ROM_SHA1 = "9bef1128717f958171a4afac3ed78ee2bb4e86ce"


def normalize_rom(data: bytes) -> bytes:
    """Returns the ROM in big-endian (.z64) byte order, whatever order it came in."""
    first = data[:4]
    if first == b"\x80\x37\x12\x40":            # .z64
        return data
    out = bytearray(len(data))
    if first == b"\x37\x80\x40\x12":            # .v64: 16-bit byte-swapped
        out[0::2], out[1::2] = data[1::2], data[0::2]
        return bytes(out)
    if first == b"\x40\x12\x37\x80":            # .n64: 32-bit little-endian
        for i in range(4):
            out[i::4] = data[3 - i::4]
        return bytes(out)
    raise SystemExit("Not an N64 ROM")


def xor_with_rom(data: bytes, key: bytes) -> bytes:
    """XORs data with the ROM bytes, repeated as many times as needed."""
    repeats = len(data) // len(key) + 1
    stream = (key * repeats)[: len(data)]
    return (int.from_bytes(data, "little") ^ int.from_bytes(stream, "little")).to_bytes(len(data), "little")


def pack_textures(gfx_dir: str) -> bytes:
    """One file holding every texture: [4-byte index length][JSON index][file data...]."""
    files, blobs, offset = [], [], 0
    for root, _, names in os.walk(gfx_dir):
        for name in sorted(names):
            if not name.endswith(".png"):
                continue
            full = os.path.join(root, name)
            rel = "gfx/" + os.path.relpath(full, gfx_dir).replace(os.sep, "/")
            with open(full, "rb") as f:
                blob = f.read()
            files.append([rel, offset, len(blob)])
            blobs.append(blob)
            offset += len(blob)
    index = json.dumps({"files": files}, separators=(",", ":")).encode()
    return struct.pack("<I", len(index)) + index + b"".join(blobs)


def lock(name: str, data: bytes, key: bytes, out_dir: str) -> dict:
    gz = gzip.compress(data, compresslevel=9, mtime=0)
    locked = xor_with_rom(gz, key)
    with open(os.path.join(out_dir, name), "wb") as f:
        f.write(locked)
    print(f"{name}: {len(data):,} bytes -> {len(gz):,} compressed")
    return {"file": name, "size": len(data), "lockedSize": len(locked),
            "sha256": hashlib.sha256(data).hexdigest()}


def main():
    if len(sys.argv) != 4:
        raise SystemExit(__doc__)
    rom_path, build_dir, out_dir = sys.argv[1:]
    with open(rom_path, "rb") as f:
        key = normalize_rom(f.read())
    if hashlib.sha1(key).hexdigest() != US_ROM_SHA1:
        raise SystemExit("This isn't the Super Mario 64 (USA) ROM the build needs.")
    os.makedirs(out_dir, exist_ok=True)

    with open(os.path.join(build_dir, "sm64.us.wasm"), "rb") as f:
        wasm = f.read()
    manifest = {
        "romSha1": US_ROM_SHA1,
        "wasm": lock("sm64plus.wasm.gz.x", wasm, key, out_dir),
        "textures": lock("textures.pack.gz.x", pack_textures(os.path.join(build_dir, "gfx")), key, out_dir),
    }
    with open(os.path.join(out_dir, "manifest.json"), "w") as f:
        json.dump(manifest, f, indent=2)
    print("manifest.json written")


if __name__ == "__main__":
    main()
