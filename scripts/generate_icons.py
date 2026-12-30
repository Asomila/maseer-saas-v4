#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Pure-Python branded PNG + ICO icon generator for Maseer SaaS v4.0 (zero pip dependencies)."""

import math
import struct
import zlib
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
TAURI_ICONS = BASE_DIR / "desktop" / "src-tauri" / "icons"
ANDROID_ICON_SRC = BASE_DIR / "mobile" / "resources"


def make_png_rgba(size: int) -> bytes:
    """Render a crisp rounded-square gradient Maseer icon as PNG bytes."""
    rows = []
    radius = size * 0.22
    # Bold geometric 'M' polygon bitmap in normalized [0..1] coords
    def inside_m(nx: float, ny: float) -> bool:
        if ny < 0.23 or ny > 0.72 or nx < 0.20 or nx > 0.80:
            return False
        # Left & right vertical bars
        if 0.20 <= nx <= 0.305:
            return True
        if 0.695 <= nx <= 0.80:
            return True
        # Two diagonal strokes meeting at center (0.50, 0.56)
        if 0.20 <= nx <= 0.52:
            y_mid = 0.23 + (nx - 0.25) * 1.25
            if abs(ny - y_mid) <= 0.068 and ny <= 0.62:
                return True
        if 0.48 <= nx <= 0.80:
            y_mid = 0.23 + (0.75 - nx) * 1.25
            if abs(ny - y_mid) <= 0.068 and ny <= 0.62:
                return True
        return False

    for y in range(size):
        row = bytearray([0])  # filter type 0
        for x in range(size):
            # Rounded rect alpha
            dx = max(0.0, radius - x, x - (size - 1 - radius))
            dy = max(0.0, radius - y, y - (size - 1 - radius))
            dist = math.hypot(dx, dy)
            if dist > radius + 1.0:
                row.extend((0, 0, 0, 0))
                continue
            alpha = 255 if dist <= radius else int(max(0.0, min(1.0, radius + 1.0 - dist)) * 255)

            t = (x + y) / (2.0 * max(1, size - 1))
            # Gradient: #1e3a8a (30,58,138) -> #6d28d9 (109,40,217)
            r = int(30 + (109 - 30) * t)
            g = int(58 + (40 - 58) * t)
            b = int(138 + (217 - 138) * t)

            nx = x / max(1, size - 1)
            ny = y / max(1, size - 1)

            # Subtle highlight circle top-right
            if math.hypot(nx - 0.82, ny - 0.18) < 0.28:
                r = min(255, r + 14)
                g = min(255, g + 14)
                b = min(255, b + 20)

            # Cyan bottom accent bar
            if 0.77 <= ny <= 0.825 and 0.25 <= nx <= 0.75:
                r, g, b = 56, 189, 248
            # White crisp 'M'
            elif inside_m(nx, ny):
                r, g, b = 255, 255, 255

            row.extend((r, g, b, alpha))
        rows.append(bytes(row))

    raw_data = b"".join(rows)

    def chunk(ctype: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(ctype + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + ctype + data + struct.pack(">I", crc)

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    idat = zlib.compress(raw_data, level=9)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")


def make_ico(png_blobs: list[tuple[int, bytes]]) -> bytes:
    """Wrap one or more PNG images inside a Windows .ico container (Vista+ PNG-in-ICO)."""
    header = struct.pack("<HHH", 0, 1, len(png_blobs))
    entries = bytearray()
    offset = 6 + 16 * len(png_blobs)
    payload = bytearray()
    for sz, blob in png_blobs:
        w = 0 if sz >= 256 else sz
        h = 0 if sz >= 256 else sz
        entries.extend(struct.pack("<BBBBHHII", w, h, 0, 0, 1, 32, len(blob), offset))
        payload.extend(blob)
        offset += len(blob)
    return header + bytes(entries) + bytes(payload)


def main() -> None:
    TAURI_ICONS.mkdir(parents=True, exist_ok=True)
    ANDROID_ICON_SRC.mkdir(parents=True, exist_ok=True)

    p32 = make_png_rgba(32)
    p48 = make_png_rgba(48)
    p128 = make_png_rgba(128)
    p256 = make_png_rgba(256)
    p512 = make_png_rgba(512)

    (TAURI_ICONS / "32x32.png").write_bytes(p32)
    (TAURI_ICONS / "128x128.png").write_bytes(p128)
    (TAURI_ICONS / "128x128@2x.png").write_bytes(p256)
    (TAURI_ICONS / "icon.png").write_bytes(p512)
    (TAURI_ICONS / "icon.ico").write_bytes(make_ico([(32, p32), (48, p48), (128, p128), (256, p256)]))

    (ANDROID_ICON_SRC / "icon-48.png").write_bytes(p48)
    (ANDROID_ICON_SRC / "icon-128.png").write_bytes(p128)
    (ANDROID_ICON_SRC / "icon-256.png").write_bytes(p256)
    (ANDROID_ICON_SRC / "icon-512.png").write_bytes(p512)
    print("Generated Tauri PNG/ICO icons and Android launcher icons successfully.")


if __name__ == "__main__":
    main()
