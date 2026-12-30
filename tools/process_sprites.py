import argparse
import os
from collections import deque
import numpy as np
from PIL import Image


def rgb_to_hsv_np(rgb_u8: np.ndarray):
    rgb = rgb_u8.astype(np.float32) / 255.0
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    maxc = np.maximum(np.maximum(r, g), b)
    minc = np.minimum(np.minimum(r, g), b)
    v = maxc
    deltac = maxc - minc
    s = np.where(maxc > 1e-5, deltac / np.maximum(maxc, 1e-5), 0.0)
    h = np.zeros_like(maxc)
    mask = deltac > 1e-5
    mr = mask & (maxc == r)
    mg = mask & (maxc == g)
    mb = mask & (maxc == b)
    h[mr] = ((g[mr] - b[mr]) / deltac[mr]) % 6.0
    h[mg] = ((b[mg] - r[mg]) / deltac[mg]) + 2.0
    h[mb] = ((r[mb] - g[mb]) / deltac[mb]) + 4.0
    h = h * 60.0
    return h, s, v


def dilate_mask(mask: np.ndarray, iters: int = 1) -> np.ndarray:
    out = mask.copy()
    for _ in range(iters):
        nxt = out.copy()
        nxt[1:, :] |= out[:-1, :]
        nxt[:-1, :] |= out[1:, :]
        nxt[:, 1:] |= out[:, :-1]
        nxt[:, :-1] |= out[:, 1:]
        out = nxt
    return out


def global_chromakey_rgba(img: Image.Image, bg_mode: str = "auto", preserve_natural_green: bool = False) -> Image.Image:
    """Global HSV chroma-key + interior hole removal + smooth AA + 2px despill."""
    rgba = img.convert("RGBA")
    arr = np.array(rgba, dtype=np.uint8)
    h_img, w_img, _ = arr.shape
    r = arr[:, :, 0].astype(np.float32)
    g = arr[:, :, 1].astype(np.float32)
    b = arr[:, :, 2].astype(np.float32)
    alpha = arr[:, :, 3].astype(np.float32)

    hue, sat, val = rgb_to_hsv_np(arr[:, :, :3])

    # Auto-detect corner bg if needed
    corners = [arr[2, 2, :3], arr[2, w_img - 3, :3], arr[h_img - 3, 2, :3], arr[h_img - 3, w_img - 3, :3]]
    avg_c = np.mean(corners, axis=0)
    if bg_mode == "auto":
        if avg_c[1] > avg_c[0] + 35 and avg_c[1] > avg_c[2] + 35:
            bg_mode = "green"
        elif avg_c[0] > avg_c[1] + 35 and avg_c[2] > avg_c[1] + 35:
            bg_mode = "magenta"
        else:
            bg_mode = "both"

    remove_green = bg_mode in ("green", "both")
    remove_magenta = bg_mode in ("magenta", "both")

    removed = np.zeros((h_img, w_img), dtype=bool)
    soft_alpha = alpha.copy()

    if remove_green:
        if preserve_natural_green:
            # Strict neon #00FF00 screen only (preserves leafy/durian greens)
            is_g_hard = (hue >= 100) & (hue <= 140) & (sat > 0.72) & (val > 0.45) & (g - r > 70) & (g - b > 70)
            is_g_soft = (hue >= 96) & (hue <= 144) & (sat > 0.56) & (val > 0.35) & (g - r > 45) & (g - b > 45)
        else:
            is_g_hard = (hue >= 88) & (hue <= 152) & (sat > 0.52) & (val > 0.32) & (g - r > 32) & (g - b > 32)
            is_g_soft = (hue >= 84) & (hue <= 156) & (sat > 0.36) & (val > 0.24) & (g - r > 18) & (g - b > 18)
        removed |= is_g_hard
        soft_alpha[is_g_hard] = 0.0
        # Smooth anti-aliased edge on soft halo bordering removed pixels
        g_fringe = is_g_soft & (~is_g_hard) & dilate_mask(is_g_hard | (alpha < 20), 2)
        if np.any(g_fringe):
            spill_strength = np.clip(((g[g_fringe] - np.maximum(r[g_fringe], b[g_fringe])) / 80.0), 0.0, 1.0)
            soft_alpha[g_fringe] = soft_alpha[g_fringe] * (1.0 - spill_strength * 0.85)
        # 2px despill on surviving neighbors
        despill_g = dilate_mask(is_g_hard | (alpha < 20), 2) & (~is_g_hard) & (soft_alpha > 0)
        g_cap = np.maximum(r, b)
        mask_dg = despill_g & (g > g_cap)
        arr[mask_dg, 1] = np.clip(g_cap[mask_dg], 0, 255).astype(np.uint8)

    if remove_magenta:
        is_m_hard = (hue >= 275) & (hue <= 332) & (sat > 0.45) & (val > 0.32) & (r - g > 30) & (b - g > 30)
        is_m_soft = (hue >= 270) & (hue <= 338) & (sat > 0.30) & (val > 0.22) & (r - g > 16) & (b - g > 16)
        removed |= is_m_hard
        soft_alpha[is_m_hard] = 0.0
        m_fringe = is_m_soft & (~is_m_hard) & dilate_mask(is_m_hard | (alpha < 20), 2)
        if np.any(m_fringe):
            spill_m = np.clip((np.minimum(r[m_fringe], b[m_fringe]) - g[m_fringe]) / 80.0, 0.0, 1.0)
            soft_alpha[m_fringe] = soft_alpha[m_fringe] * (1.0 - spill_m * 0.85)
        despill_m = dilate_mask(is_m_hard | (alpha < 20), 2) & (~is_m_hard) & (soft_alpha > 0)
        mask_dm = despill_m & (r > g + 16) & (b > g + 16)
        arr[mask_dm, 0] = np.clip(g[mask_dm] + 16, 0, 255).astype(np.uint8)
        arr[mask_dm, 2] = np.clip(g[mask_dm] + 16, 0, 255).astype(np.uint8)

    arr[:, :, 3] = np.clip(soft_alpha, 0, 255).astype(np.uint8)
    return Image.fromarray(arr, "RGBA")


def bfs_keyout_rgba(img: Image.Image, bg_mode: str = "auto") -> Image.Image:
    """Compatibility entry: runs BFS exterior removal followed by global chroma-key hole cleanup."""
    rgba = img.convert("RGBA")
    arr = np.array(rgba, dtype=np.uint8)
    h, w, _ = arr.shape
    r = arr[:, :, 0].astype(np.int16)
    g = arr[:, :, 1].astype(np.int16)
    b = arr[:, :, 2].astype(np.int16)

    corners = [arr[2, 2, :3], arr[2, w - 3, :3], arr[h - 3, 2, :3], arr[h - 3, w - 3, :3]]
    avg_c = np.mean(corners, axis=0)
    det = bg_mode
    if det == "auto":
        if avg_c[1] > avg_c[0] + 35 and avg_c[1] > avg_c[2] + 35:
            det = "green"
        elif avg_c[0] > avg_c[1] + 35 and avg_c[2] > avg_c[1] + 35:
            det = "magenta"
        elif np.mean(avg_c) > 225:
            det = "white"
        else:
            det = "nearest"

    if det == "green":
        return global_chromakey_rgba(rgba, "green")
    elif det == "magenta":
        return global_chromakey_rgba(rgba, "magenta")

    if det == "white":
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
    arr[:, :, 3] = alpha
    out = global_chromakey_rgba(Image.fromarray(arr, "RGBA"), "both")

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
    os.makedirs(os.path.dirname(out_path) or ".", exist_ok=True)
    cur_w, cur_h = max_w, max_h
    for _ in range(4):
        resized = img.copy()
        resized.thumbnail((cur_w, cur_h), Image.Resampling.LANCZOS)
        q = resized.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
        q.save(out_path, format="PNG", optimize=True)
        size_kb = os.path.getsize(out_path) / 1024.0
        if size_kb <= max_kb:
            print(f"[sprite] {out_path} -> {resized.size[0]}x{resized.size[1]}, {size_kb:.1f} KB")
            return
        cur_w = int(cur_w * 0.85)
        cur_h = int(cur_h * 0.85)
    print(f"[sprite] {out_path} -> {resized.size[0]}x{resized.size[1]}, {os.path.getsize(out_path)/1024.0:.1f} KB")


def save_compressed_bg(img: Image.Image, out_path: str, target_w: int, target_h: int, max_kb: int = 165):
    os.makedirs(os.path.dirname(out_path) or ".", exist_ok=True)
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
    for qual in (84, 78, 70, 62):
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
