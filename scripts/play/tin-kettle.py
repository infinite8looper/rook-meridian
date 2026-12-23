"""Photograph the actual tanker and its escort during the chapter nine inspection.

uv run --offline --with playwright python scripts/play/tin-kettle.py SITE PILOT OUT
SITE is a local build or loopback address. PILOT is a raw classic save during
Salt Wren's inspection. The fitting cameras only run in a fresh browser context.
"""

import argparse
from base64 import b64decode
import json
from pathlib import Path
from runpy import run_path

from playwright.sync_api import sync_playwright

kit = run_path(str(Path(__file__).with_name("greyhaven-arrival.py")))
reference = Path(__file__).resolve().parents[2] / "docs/reference/tin-kettle/study.json"

# Photograph all views on one simulation tick, before the next animation frame.
# Keep the real hull, world lighting, fitted weapons and drive state.
PHOTOGRAPH = """({views, aim, fov})=>{
 const frames={};
 for(const [name,role,eye] of views){
  const ship=expeditionShip(role);
  if(!ship||ship.dead||ship.docked)throw Error('Missing vessel '+role);
  const basis=V.basis(ship.yaw,ship.pitch,ship.roll);
  const at=point=>mountToWorld(point,ship.pos,basis,ship.scale);
  renderWorld(lookAt(at(eye),at(aim),ship.veilFlagship?.68:fov,basis[1]),true);
  if(renderer.gl.getError()!==renderer.gl.NO_ERROR)throw Error('WebGL error at '+name);
  frames[name]=renderer.canvas.toDataURL('image/jpeg',.97).split(',')[1];
 }
 return frames;
}"""


def photograph(page, args, base):
    kit["restore"](page, base, args.pilot)
    page.wait_for_function("mode==='flight'&&!!renderer.cam&&!!expeditionShip('inspector')")
    assert page.evaluate("!!renderer.gl&&expeditionState().phase==='inspect'"), (
        "Use a WebGL browser and an in-flight save during Salt Wren’s inspection."
    )
    study = json.loads(reference.read_text())
    views = [
        ("bow", "marta", study["eye"][0]),
        ("stern", "marta", study["eye"][1]),
        ("keel", "marta", [4, -2.5, 4.3]),
        ("profile", "marta", [-5, .75, 0]),
        ("inspector", "inspector", [-5.8, 2.6, 5.8]),
        ("quarter", "inspector", [6, 2.6, -6]),
    ]
    page.wait_for_timeout(900)
    page.screenshot(path=args.out / "hold.jpg", quality=94)
    frames = page.evaluate(
        PHOTOGRAPH, {"views": views, "aim": study["aim"], "fov": study["fov"]}
    )
    assert not page.page_errors(), page.page_errors()
    assert len(frames) == len(views)
    for name, data in frames.items():
        path = args.out / (name + ".jpg")
        path.write_bytes(b64decode(data))
        print(path, flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("pilot", type=Path)
    parser.add_argument("out", type=Path)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    with kit["preview"](args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome", args=["--mute-audio", "--enable-unsafe-swiftshader"]
        )
        try:
            page = browser.new_page(viewport={"width": 1440, "height": 810})
            photograph(page, args, base)
        finally:
            browser.close()
