"""Generate the PNG app icons (iOS needs PNG). Standard library only."""
import pathlib
import struct
import zlib

BG, FG = (0x2A, 0x78, 0xD6), (255, 255, 255)
BARS = [(112, 272, 184, 400), (220, 192, 292, 400), (328, 112, 400, 400)]
R = 20


def inside(x, y, bar):
    x0, y0, x1, y1 = bar
    if not (x0 <= x < x1 and y0 <= y < y1):
        return False
    cx = min(max(x, x0 + R), x1 - R)
    cy = min(max(y, y0 + R), y1 - R)
    return (x - cx) ** 2 + (y - cy) ** 2 <= R * R


def chunk(tag, data):
    return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data))


def png(size, path):
    rows = bytearray()
    for j in range(size):
        rows.append(0)
        for i in range(size):
            x, y = (i + .5) * 512 / size, (j + .5) * 512 / size
            rows += bytes(FG if any(inside(x, y, b) for b in BARS) else BG)
    header = struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)
    path.write_bytes(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header)
                     + chunk(b'IDAT', zlib.compress(bytes(rows), 9)) + chunk(b'IEND', b''))


out = pathlib.Path(__file__).resolve().parent.parent / 'public'
for name, size in [('apple-touch-icon.png', 180), ('icon-192.png', 192), ('icon-512.png', 512)]:
    png(size, out / name)
