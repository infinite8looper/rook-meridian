"""Bake spherical terrain and cloud atlases for static hosting. Requires NumPy, SciPy, FFmpeg and ImageMagick."""
import argparse
import subprocess
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "assets/art/worlds"
TYPES = ("terran", "ice", "desert", "volcanic", "gas")
PALETTES = {
    "terran": [(10, 32, 66), (21, 64, 96), (42, 110, 120), (156, 143, 101),
               (82, 101, 69), (50, 76, 58), (121, 109, 84), (167, 159, 143), (228, 228, 211)],
    "desert": [(72, 49, 48), (131, 77, 54), (181, 108, 64), (216, 162, 108),
               (173, 118, 77), (131, 85, 63), (208, 171, 133)],
    "ice": [(27, 53, 80), (53, 91, 121), (103, 147, 159), (166, 193, 197),
            (214, 226, 220), (126, 155, 172), (229, 236, 235)],
    "volcanic": [(31, 27, 36), (61, 52, 56), (94, 71, 67), (49, 47, 52),
                 (112, 86, 73), (144, 115, 98)],
    "gas": [(76, 67, 87), (144, 121, 122), (218, 195, 163), (163, 116, 96),
            (217, 177, 139), (241, 222, 190), (132, 144, 157)],
}


class Globe:
    def __init__(self, seed, width):
        self.rng = np.random.default_rng(seed)
        self.field = self.rng.normal(size=(57, 57, 57)).astype("f")
        h = width // 2
        self.lat, self.lon = np.broadcast_arrays(
            ((0.5 - (np.arange(h, dtype="f") + .5) / h) * np.pi)[:, None],
            (((np.arange(width, dtype="f") + .5) / width - .5) * 2 * np.pi)[None, :])
        self.xyz = self.axes(self.lat, self.lon)

    @staticmethod
    def axes(lat, lon):
        return np.array([np.cos(lat) * np.cos(lon), np.sin(lat), np.cos(lat) * np.sin(lon)], dtype="f")

    def noise(self, scale, origin, axes=None):
        coords = (self.xyz if axes is None else axes) * scale + origin
        return map_coordinates(self.field, coords, order=3, mode="grid-wrap", prefilter=False)


def source_texture(kind, width):
    source = ROOT / f"assets/art/planet-{kind}.webp"
    raw = subprocess.check_output(["ffmpeg", "-loglevel", "error", "-i", str(source),
                                   "-vf", f"scale={width}:{width//2}", "-pix_fmt", "gray",
                                   "-f", "rawvideo", "-"])
    return np.frombuffer(raw, np.uint8).reshape(width // 2, width).astype("f")


def generate(kind, variant, width, detail):
    family = (*TYPES, "weather").index(kind)
    g = Globe(71239 + 1777 * family + 659 * variant, width)
    lat, lon, rng = g.lat, g.lon, g.rng
    # Warp in three dimensions so the terrain and its drainage cross the date line.
    broad = g.noise(2.7, 13)
    flow = g.noise(5.8, 31)
    lat2 = np.clip(lat + .15 * broad * np.cos(lat), -np.pi/2, np.pi/2)
    lon2 = lon + broad * .34 + flow * .11
    axes = g.axes(lat2, lon2)
    plate = g.noise(rng.uniform(2.7, 5.0), 11, axes)
    hills = g.noise(12, 25, axes)
    grain = g.noise(33, 7, axes)
    fine = g.noise(99, 41, axes)
    h = plate + .43 * hills + .18 * grain + .085 * fine
    latitude = np.abs(np.sin(lat))
    if kind in ("gas", "weather"):
        # Zonal shear bends cloud fronts around vortices. Individual storms are
        # attached to points on the sphere, including any crossing the meridian.
        vort = np.zeros_like(h)
        for _ in range(5):
            centre = rng.uniform(-1.18, 1.18)
            delta = lon - rng.uniform(-np.pi, np.pi)
            x = np.arctan2(np.sin(delta), np.cos(delta)) * np.cos(centre)
            y = lat - centre
            radius = rng.uniform(.12, .32)
            r = np.hypot(x * .7, y) / radius
            angle = np.arctan2(y, x * .7) + 5 * np.exp(-r)
            vort += radius * np.exp(-r*r) * np.sin(angle) * np.minimum(r, 1)
        weather_lat = np.clip(lat + (flow * .13 + vort) * np.cos(lat), -1.57, 1.57)
        wind = g.axes(weather_lat, lon + 1.7 * np.sin(3.4 * weather_lat) + broad * .53)
        cloud = g.noise(9, 15, wind) + .50 * g.noise(22, 34, wind) + .18 * g.noise(67, 2, wind)
        bands = np.sin(weather_lat * rng.uniform(16, 36) + broad * 2.8)
        if kind == "weather":
            mask = np.clip((cloud + bands * .115 - .06) * 2.2, 0, 1)
            rgba = np.full((*mask.shape, 4), 244, dtype="uint8")
            rgba[:, :, 3] = np.round(255 * mask ** 1.45)
            return rgba
        height = .50 + bands * .16 + .18 * np.sin(weather_lat * 67 + hills) + cloud * .48
    else:
        height = .48 + h * (.51 if kind == "terran" else .68)
    colors = np.array(PALETTES[kind]) * rng.uniform(.82, 1.10, size=(1, 3))
    stops = ([0, .24, .44, .452, .47, .52, .61, .69, .86] if kind == "terran"
             else np.linspace(.03, .96, len(colors)))
    rgb = np.stack([np.interp(height, stops, c) for c in colors.T], axis=-1).astype("f")
    if kind == "terran":
        snow = np.clip((latitude + .11 * h - rng.uniform(.82, .96)) * 8, 0, 1)
        rgb += (np.array([211, 226, 225]) - rgb) * snow[:, :, None]
        # Lowland climate varies across a continent; the coast does not predict its vegetation.
        land = np.clip((height - .448) * 100, 0, 1) * (1 - snow)
        dryness = np.clip(.46 + .95 * g.noise(4, 38) - .34 * latitude, 0, 1)
        soil = np.array([78, 98, 67]) + dryness[:, :, None] * np.array([92, 40, 29])
        valleys = land * np.clip((.84 - height) * 3.8, 0, .82)
        rgb += (soil - rgb) * valleys[:, :, None]
    # Give low-angle light a broken edge along ridges. Keep water smooth.
    east = (np.roll(h, 1, axis=1) - np.roll(h, -1, axis=1)) / np.maximum(.15, np.cos(lat))
    slope = np.clip((east - 2 * np.gradient(h, axis=0)) * width * .0035, -.14, .16)
    if kind == "terran":
        slope *= np.clip((height - .44) * 35, .06, 1)
    if kind == "volcanic":
        fissure = np.exp(-np.abs(plate + .22 * hills + .08 * grain) * 135) * np.clip(hills + .22, 0, .9)
        rgb += fissure[:, :, None] * [245, 82, 10]
    # Retain photographic high-frequency structure while the seed sets the
    # continents, latitude bands, mountains, colours and shorelines.
    u = ((lon2 / (2*np.pi) + rng.uniform()) % 1) * width
    v = np.clip((.5 - lat2/np.pi) * (width//2), 0, width//2-1)
    fleck = map_coordinates(detail, [v, u], order=1, mode="grid-wrap", prefilter=False)
    return np.uint8(np.clip(rgb * (1 + slope[:, :, None] * (.35 if kind == "gas" else 1))
                            + fleck[:, :, None] * .33, 0, 255))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--type", choices=(*TYPES, "weather"))
    parser.add_argument("--variant", type=int, choices=range(10))
    args = parser.parse_args()
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for kind in ([args.type] if args.type else (*TYPES, "weather")):
        width = 1024 if kind == "weather" else 2048
        detail = None
        if kind != "weather":
            tex = source_texture(kind, width)
            detail = tex - gaussian_filter(tex, sigma=7, mode=("nearest", "wrap"))
        for variant in ([args.variant] if args.variant is not None else range(10)):
            img = generate(kind, variant, width, detail)
            file = OUTPUT / f"{kind}-{variant}.webp"
            subprocess.run(["magick", "-size", f"{width}x{width//2}", "-depth", "8",
                            "rgba:-" if kind == "weather" else "rgb:-",
                            "-quality", "89", str(file)],
                           input=img.tobytes(), check=True)
            print(file.name, flush=True)


if __name__ == "__main__":
    main()
