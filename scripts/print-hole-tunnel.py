"""Bake two seamless tunnel walls from the game's original filament painting."""
import math
from pathlib import Path
from subprocess import check_output, run

root = Path(__file__).resolve().parents[1]
art = root / 'assets/art'
size = 1024
pixels = check_output(['magick', str(art / 'transit-filaments.webp'), '-colorspace',
                       'Gray', '-depth', '8', 'gray:-'])
assert len(pixels) == size * size


def sample(x, y):
    # Fold the outer 12% of the painting into a shared border on both axes.
    # A feature crossing a tile boundary keeps its slope and brightness.
    x = (x % 1) * 900
    y = (y % 1) * 900
    a, b = min(1, x / 124), min(1, y / 124)
    a, b = a*a*(3-2*a), b*b*(3-2*b)
    x, y = int(x), int(y)
    near = pixels[y*size+x]*a + pixels[y*size+x+900]*(1-a) if x < 124 else pixels[y*size+x]
    if y >= 124:
        return near / 255
    back = (y+900)*size+x
    far = pixels[back]*a + pixels[back+900]*(1-a) if x < 124 else pixels[back]
    return (near*b+far*(1-b)) / 255


for layer, name in enumerate(('outer', 'inner')):
    rgb = bytearray()
    for y in range(size):
        v = y / size
        drift = math.sin(2*math.pi*v + layer) * (.044 if layer else .083)
        for x in range(size):
            u = x / size
            light = sample(v + .31*layer, u + drift)
            detail = sample(2*v + .17, 3*u - drift)
            if layer:
                glow = (light**1.15)*(.85+.35*detail)
                channels = (125*glow, 202*glow, 255*glow)
            else:
                glow = min(1, 1.06*light+.14*detail)
                channels = (13+84*glow, 21+108*glow, 42+165*glow)
            rgb.extend(min(255, int(c)) for c in channels)
    run(['magick', '-size', f'{size}x{size}', '-depth', '8', 'rgb:-',
         '-quality', '94', str(art / f'hole-tunnel-{name}.webp')], input=rgb, check=True)

# The bright far aperture is visible between the two sheets. Keep its uneven
# arcs and streamers in a separate plane so they can drift behind the walls.
aperture, shell = bytearray(), bytearray()
for y in range(size):
    for x in range(size):
        dx, dy = (x+.5-size/2)/(size/2), (y+.5-size/2)/(size/2)
        r, a = math.hypot(dx, dy), math.atan2(dy, dx)
        u = a / (2*math.pi)
        mist = sample(u + .25*r, 2*r + .07*math.sin(3*a))
        centre = math.exp(-((r / .135)**2.8))
        iris = math.exp(-((r - .183) / .088)**2)
        edge = .285 + .009*math.sin(7*a) + .007*math.sin(11*a+.8) + .020*(mist-.3)
        vein = math.exp(-abs(r - edge)*94)
        cloud = math.exp(-r*r*4.7)
        sweep = a + .22*r + .09*math.sin(5*a + 3*r)
        beam = (.5+.5*math.cos(9*sweep + 1.8*math.cos(3*a)))**8
        warm = (.5+.5*math.cos(3*sweep-.4))**12
        spread = max(0, 1-r)**.65
        light = (126+100*mist)*centre + iris*(19+168*mist) + vein*(46+175*mist)
        rays = cloud*(22+98*mist+112*beam)*spread
        aperture.extend(int(min(255, v)) for v in
                        (light+rays*(.74+.56*warm), 1.06*light+rays*(.95+.22*warm), 1.12*light+rays*(1.40-.65*warm)))
        broken = max(0, 1.4*math.sin(4*a+.7) + .83*math.cos(7*a) + .63)
        glow = (math.exp(-((r-edge)/.028)**2)*(175+90*mist) + math.exp(-abs(r-edge)*17)*31) * min(1, broken)
        shell.extend(int(min(255, glow*k)) for k in (.94, 1.04, 1.15))
for name, data in [('aperture', aperture), ('wave', shell)]:
    run(['magick', '-size', f'{size}x{size}', '-depth', '8', 'rgb:-',
         '-quality', '95', str(art / f'hole-tunnel-{name}.webp')], input=data, check=True)

# Two original soft flare cards share a texture page. The horizontal axis runs
# along the passing sheet, with a narrow bright line inside the diffuse edge.
streak = bytearray()
for y in range(256):
    dy = ((y % 128)+.5)/64 - 1
    for x in range(512):
        u = (x+.5)/512
        spread = .14 + .40*u
        body = math.exp(-(dy/spread)**2) * math.sin(math.pi*u)**.86
        hot = math.exp(-(dy/(.046+.18*u))**2) * math.sin(math.pi*u)**1.8
        tone = (147, 136, 220) if y < 128 else (248, 220, 94)
        streak.extend(int(min(255, body*c+hot*55)) for c in tone)
run(['magick', '-size', '512x256', '-depth', '8', 'rgb:-',
     '-quality', '95', str(art / 'hole-tunnel-streak.webp')], input=streak, check=True)
