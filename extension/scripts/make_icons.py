"""Draws FeedFree's icons at 16, 32, 48 and 128 px into icons/.

No dependencies: shapes are rasterised here with 4x4 supersampling and written as
PNG with zlib. Geometry is snapped to whole pixels per size so small icons stay
crisp. Run: python scripts/make_icons.py

The mark: an orange rounded square with three feed lines that fade and shorten
downwards, the feed dissolving.
"""
import os
import struct
import zlib

ORANGE = (194, 65, 12)  # --accent in shared/theme.css (#c2410c)
WHITE = (255, 255, 255)
SIZES = (16, 32, 48, 128)
SAMPLES = 4  # per axis


def rounded_rect_coverage(x, y, left, top, right, bottom, radius):
    """Fraction of pixel (x, y) inside the rounded rectangle."""
    inside = 0
    for sy in range(SAMPLES):
        for sx in range(SAMPLES):
            px = x + (sx + 0.5) / SAMPLES
            py = y + (sy + 0.5) / SAMPLES
            if not (left <= px <= right and top <= py <= bottom):
                continue
            cx = min(max(px, left + radius), right - radius)
            cy = min(max(py, top + radius), bottom - radius)
            if (px - cx) ** 2 + (py - cy) ** 2 <= radius ** 2:
                inside += 1
    return inside / SAMPLES ** 2


def draw(size):
    background_radius = size * 0.22
    margin = round(size * 0.22)
    bar = max(2, round(size * 0.12))
    gap = max(1, round(size * 0.09))
    top = round((size - (3 * bar + 2 * gap)) / 2)
    full = size - 2 * margin
    bar_radius = bar / 2 if size >= 32 else 0.5
    bars = [  # (top, width, opacity)
        (top, full, 1.0),
        (top + bar + gap, round(full * 0.8), 0.6),
        (top + 2 * (bar + gap), round(full * 0.58), 0.3),
    ]

    rows = []
    for y in range(size):
        row = bytearray([0])  # PNG filter: none
        for x in range(size):
            bg = rounded_rect_coverage(x, y, 0, 0, size, size, background_radius)
            r, g, b = ORANGE
            for bar_top, width, opacity in bars:
                c = rounded_rect_coverage(x, y, margin, bar_top, margin + width, bar_top + bar, bar_radius)
                a = c * opacity
                r, g, b = (round(cc * (1 - a) + w * a) for cc, w in zip((r, g, b), WHITE))
            row += bytes((r, g, b, round(bg * 255)))
        rows.append(bytes(row))
    return b"".join(rows)


def png(size, raw):
    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)

    header = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)  # 8-bit RGBA
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")


def main():
    out = os.path.join(os.path.dirname(__file__), "..", "icons")
    os.makedirs(out, exist_ok=True)
    for size in SIZES:
        path = os.path.join(out, f"icon{size}.png")
        with open(path, "wb") as f:
            f.write(png(size, draw(size)))
        print("wrote", os.path.normpath(path))


if __name__ == "__main__":
    main()
