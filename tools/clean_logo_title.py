import sys
import os
sys.path.insert(0, os.path.dirname(__file__))
from collections import deque
import numpy as np
from PIL import Image
from process_sprites import save_compressed_sprite

CONCEPT_PATH = r"C:\Users\Administrator\.gemini\antigravity\brain\0ef00f3a-3b7c-41d0-905b-b106a332a2b7\.user_uploaded\media_1798475551746_518214f7.jpg"


def clean_logo():
    im = Image.open(CONCEPT_PATH)
    # Crop around the top title banner
    crop = im.crop((250, 4, 880, 226)).convert("RGBA")
    arr = np.array(crop, dtype=np.uint8)
    h, w, _ = arr.shape
    r = arr[:, :, 0].astype(np.int16)
    g = arr[:, :, 1].astype(np.int16)
    b = arr[:, :, 2].astype(np.int16)

    # Background pixels connected to borders:
    # 1. Warm yellow/orange/peach poster backdrop
    # 2. Dark black/charcoal comic frame strips at left/right margins (y > 90)
    # 3. Gray-brown inner wall corners near left/right bottom (y > 108, x < 105 or x > w - 105)
    is_warm_bg = (r > 180) & (g > 110) & (b < 150)
    is_black_bar = (r < 55) & (g < 55) & (b < 55)
    is_corner_wall = ((np.arange(h)[:, None] > 105) & ((np.arange(w)[None, :] < 95) | (np.arange(w)[None, :] > w - 100)))
    is_bg_candidate = is_warm_bg | (is_black_bar & (np.arange(h)[:, None] > 95)) | (is_corner_wall & (r > 130) & (g > 100))

    visited = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if is_bg_candidate[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if is_bg_candidate[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))

    while q:
        cy, cx = q.popleft()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = cy + dy, cx + dx
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx]:
                if is_bg_candidate[ny, nx]:
                    visited[ny, nx] = True
                    q.append((ny, nx))

    arr[visited, 3] = 0
    # Also remove any disconnected dark frame pixels in outer bottom-left / bottom-right corners
    arr[110:, :42, 3] = 0
    arr[110:, w - 42:, 3] = 0

    out = Image.fromarray(arr, "RGBA")
    bbox = out.getbbox()
    if bbox:
        pad = 4
        out = out.crop((max(0, bbox[0] - pad), max(0, bbox[1] - pad), min(w, bbox[2] + pad), min(h, bbox[3] + pad)))
    save_compressed_sprite(out, "assets/ui/logo_title.png", 480, 195, max_kb=58)


if __name__ == "__main__":
    clean_logo()
