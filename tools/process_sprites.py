import argparse
import os
from collections import deque
import numpy as np
from PIL import Image


def bfs_keyout_rgba(img: Image.Image, bg_mode: str = "auto") -> Image.Image:
    rgba = img.convert("RGBA")
    arr = np.array(rgba, dtype=np.uint8)
    h, w, _ = arr.shape
    r = arr[:, :, 0].astype(np.int16)
    g = arr[:, :, 1].astype(np.int16)
    b = arr[:, :, 2].astype(np.int16)

    # Sample 4 corners to detect bg color if auto
    corners = [arr[2, 2, :3], arr[2, w - 3, :3], arr[h - 3, 2, :3], arr[h - 3, w - 3, :3]]
    avg_c = np.mean(corners, axis=0)
    if bg_mode == "auto":
        if avg_c[1] > avg_c[0] + 35 and avg_c[1] > avg_c[2] + 35:
            bg_mode = "green"
        elif avg_c[0] > avg_c[1] + 35 and avg_c[2] > avg_c[1] + 35:
            bg_mode = "magenta"
        elif np.mean(avg_c) > 225:
            bg_mode = "white"
        else:
            bg_mode = "nearest"

    if bg_mode == "green":
        is_bg = (g > 130) & (g - r > 32) & (g - b > 32)
    elif bg_mode == "magenta":
        is_bg = (r > 130) & (b > 130) & (r - g > 32) & (b - g > 32)
    elif bg_mode == "white":
        is_bg = (r > 225) & (g > 225) & (b > 225)
    else:
        dist = np.abs(r - int(avg_c[0])) + np.abs(g - int(avg_c[1])) + np.abs(b - int(avg_c[2]))
        is_bg = dist < 72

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
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = cy + dy, cx + dx
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_bg[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))

    alpha = arr[:, :, 3].copy()
    alpha[visited] = 0

    # Soften & despill 1px fringe adjacent to removed background
    fringe = np.zeros((h, w), dtype=bool)
    fringe[1:, :] |= visited[:-1, :]
    fringe[:-1, :] |= visited[1:, :]
    fringe[:, 1:] |= visited[:, :-1]
    fringe[:, :-1] |= visited[:, 1:]
    fringe &= ~visited

    if bg_mode == "green":
        spill = fringe & (g > np.maximum(r, b))
        arr[spill, 1] = np.minimum(arr[spill, 0], arr[spill, 2])
    elif bg_mode == "magenta":
        spill = fringe & (r > g + 20) & (b > g + 20)
        arr[spill, 0] = np.minimum(arr[spill, 0], arr[spill, 1] + 20)
        arr[spill, 2] = np.minimum(arr[spill, 2], arr[spill, 1] + 20)

    arr[:, :, 3] = alpha
    out = Image.fromarray(arr, "RGBA")

    # Crop to non-transparent bounding box with 4% padding
    bbox = out.getbbox()
    if bbox:
        bw = bbox[2] - bbox[0]
        bh = bbox[3] - bbox[1]
        pad_x = max(4, int(bw * 0.04))
        pad_y = max(4, int(bh * 0.04))
        crop_box = (
            max(0, bbox[0] - pad_x),
            max(0, bbox[1] - pad_y),
            min(w, bbox[2] + pad_x),
            min(h, bbox[3] + pad_y),
        )
        out = out.crop(crop_box)
    return out


def save_compressed_sprite(img: Image.Image, out_path: str, max_w: int, max_h: int, max_kb: int = 60):
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    cur_w, cur_h = max_w, max_h
    for attempt in range(4):
        resized = img.copy()
        resized.thumbnail((cur_w, cur_h), Image.Resampling.LANCZOS)
        # Try 256-color FASTOCTREE quantized PNG with alpha
        q = resized.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
        q.save(out_path, format="PNG", optimize=True)
        size_kb = os.path.getsize(out_path) / 1024.0
        if size_kb <= max_kb:
            print(f"[sprite] {out_path} -> {resized.size[0]}x{resized.size[1]}, {size_kb:.1f} KB")
            return
        cur_w = int(cur_w * 0.85)
        cur_h = int(cur_h * 0.85)
    print(f"[sprite] {out_path} -> {resized.size[0]}x{resized.size[1]}, {os.path.getsize(out_path)/1024.0:.1f} KB")


def save_compressed_bg(img: Image.Image, out_path: str, target_w: int, target_h: int, max_kb: int = 150):
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    rgb = img.convert("RGB")
    sw, sh = rgb.size
    target_ratio = target_w / target_h
    src_ratio = sw / sh
    if src_ratio > target_ratio:
        new_w = int(sh * target_ratio)
        left = (sw - new_w) // 2
        rgb = rgb.crop((left, 0, left + new_w, sh))
    else:
        new_h = int(sw / target_ratio)
        top = (sh - new_h) // 2
        rgb = rgb.crop((0, top, sw, top + new_h))
    rgb = rgb.resize((target_w, target_h), Image.Resampling.LANCZOS)
    for qual in (82, 74, 66, 58):
        rgb.save(out_path, format="JPEG", quality=qual, optimize=True)
        size_kb = os.path.getsize(out_path) / 1024.0
        if size_kb <= max_kb:
            print(f"[bg] {out_path} -> {target_w}x{target_h}, q={qual}, {size_kb:.1f} KB")
            return
    print(f"[bg] {out_path} -> {target_w}x{target_h}, {os.path.getsize(out_path)/1024.0:.1f} KB")


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--mode", choices=["sprite", "bg"], required=True)
    p.add_argument("--src", required=True)
    p.add_argument("--dst", required=True)
    p.add_argument("--bg", default="auto")
    p.add_argument("--w", type=int, default=256)
    p.add_argument("--h", type=int, default=256)
    p.add_argument("--max-kb", type=int, default=60)
    args = p.parse_args()

    img = Image.open(args.src)
    if args.mode == "sprite":
        cut = bfs_keyout_rgba(img, args.bg)
        save_compressed_sprite(cut, args.dst, args.w, args.h, args.max_kb)
    else:
        save_compressed_bg(img, args.dst, args.w, args.h, args.max_kb)


if __name__ == "__main__":
    main()
