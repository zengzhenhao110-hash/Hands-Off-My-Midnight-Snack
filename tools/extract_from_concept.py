import os
from collections import deque
import numpy as np
from PIL import Image, ImageDraw
from process_sprites import save_compressed_sprite, save_compressed_bg

CONCEPT_PATH = r"C:\Users\Administrator\.gemini\antigravity\brain\0ef00f3a-3b7c-41d0-905b-b106a332a2b7\.user_uploaded\media_1798475551746_518214f7.jpg"


def keyout_by_corner_bfs(crop_img: Image.Image, tol: int = 58, extra_bg_mask=None) -> Image.Image:
    rgba = crop_img.convert("RGBA")
    arr = np.array(rgba, dtype=np.uint8)
    h, w, _ = arr.shape
    r = arr[:, :, 0].astype(np.int16)
    g = arr[:, :, 1].astype(np.int16)
    b = arr[:, :, 2].astype(np.int16)

    # Seed pixels along borders that aren't dark comic outlines
    is_dark_outline = (r < 75) & (g < 60) & (b < 55)
    is_bg = ~is_dark_outline
    if extra_bg_mask is not None:
        is_bg = is_bg & extra_bg_mask(r, g, b)

    visited = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        if is_bg[0, x]:
            visited[0, x] = True
            q.append((0, x))
        if is_bg[h - 1, x]:
            visited[h - 1, x] = True
            q.append((h - 1, x))
    for y in range(h):
        if is_bg[y, 0] and not visited[y, 0]:
            visited[y, 0] = True
            q.append((y, 0))
        if is_bg[y, w - 1] and not visited[y, w - 1]:
            visited[y, w - 1] = True
            q.append((y, w - 1))

    while q:
        cy, cx = q.popleft()
        cr, cg, cb = int(r[cy, cx]), int(g[cy, cx]), int(b[cy, cx])
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = cy + dy, cx + dx
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_bg[ny, nx]:
                diff = abs(int(r[ny, nx]) - cr) + abs(int(g[ny, nx]) - cg) + abs(int(b[ny, nx]) - cb)
                if diff < tol:
                    visited[ny, nx] = True
                    q.append((ny, nx))

    arr[visited, 3] = 0
    out = Image.fromarray(arr, "RGBA")
    bbox = out.getbbox()
    if bbox:
        pad = 6
        out = out.crop((max(0, bbox[0] - pad), max(0, bbox[1] - pad), min(w, bbox[2] + pad), min(h, bbox[3] + pad)))
    return out


def build_wood_shelf(out_path: str):
    W, H = 714, 500
    img = Image.new("RGB", (W, H), (58, 32, 18))
    draw = ImageDraw.Draw(img)
    # Warm dark kitchen wall gradient + wood grain
    for y in range(H):
        t = y / H
        c = (int(78 - t * 22), int(46 - t * 14), int(26 - t * 10))
        draw.line([(0, y), (W, y)], fill=c)

    # Vertical cabinet pillars
    draw.rectangle([0, 0, 22, H], fill=(104, 58, 28), outline=(45, 22, 11), width=3)
    draw.rectangle([W - 22, 0, W, H], fill=(104, 58, 28), outline=(45, 22, 11), width=3)

    # 3 3D walnut shelf tiers matching rowStep=166
    for row in range(3):
        sy = 114 + row * 166
        # Drop shadow
        draw.rectangle([16, sy + 24, W - 16, sy + 42], fill=(35, 18, 9))
        # Top slanted perspective lip
        draw.polygon([(20, sy - 14), (W - 20, sy - 14), (W - 10, sy + 6), (10, sy + 6)], fill=(176, 102, 50), outline=(45, 22, 11))
        # Front plank face
        draw.rectangle([10, sy + 6, W - 10, sy + 28], fill=(138, 76, 34), outline=(45, 22, 11), width=3)
        draw.line([(16, sy + 10), (W - 16, sy + 10)], fill=(210, 138, 78), width=2)

    save_compressed_bg(img, out_path, W, H, max_kb=80)


def main():
    im = Image.open(CONCEPT_PATH)

    # 1. Logo title (tight crop inside frame, keep full subtitle)
    logo_crop = im.crop((245, 4, 885, 222))
    logo_cut = keyout_by_corner_bfs(
        logo_crop,
        tol=60,
        extra_bg_mask=lambda r, g, b: (r > 180) & (g > 110) & (b < 145)
    )
    save_compressed_sprite(logo_cut, "assets/ui/logo_title.png", 480, 195, max_kb=58)

    # 2. Greedy cat (protect warm cream fur & pink tongue, only key out top/left/right outer frame)
    cat_crop = im.crop((675, 1345, 1118, 1795))
    cat_cut = keyout_by_corner_bfs(
        cat_crop,
        tol=48,
        extra_bg_mask=lambda r, g, b: (r < 175) | (g < 145) | (b < 105)
    )
    save_compressed_sprite(cat_cut, "assets/ui/greedy_cat.png", 260, 260, max_kb=55)

    # 3. Fly enemy
    fly_crop = im.crop((920, 1110, 1118, 1295))
    fly_cut = keyout_by_corner_bfs(fly_crop, tol=72)
    save_compressed_sprite(fly_cut, "assets/enemies/fly.png", 200, 200, max_kb=35)

    # 4. 3-tier wood shelf
    build_wood_shelf("assets/ui/wood_shelf.jpg")


if __name__ == "__main__":
    main()
