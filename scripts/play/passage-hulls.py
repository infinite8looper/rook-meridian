"""Inspect both working freighters from hull-relative cameras on the Alder review flight."""
import argparse
import json
from pathlib import Path
from runpy import run_path

from playwright.sync_api import sync_playwright

helpers = run_path(str(Path(__file__).with_name("sunward-frames.py")))
press = helpers["press"]

# Eye, focus and vertical field of view. Coordinates are in each ship's local frame.
VIEWS = {
    "wing": {
        "beam": ([2.98, .52, .1], [0, -.08, .02], .68),
        "quarter": ([1.7, .92, -2.44], [0, -.09, 0], .70),
        "bow": ([-1.94, .94, 3.00], [0, -.08, 0], .69),
        "stern": ([.12, .15, -2.26], [0, -.075, -.53], .64),
    },
    "lead": {
        "beam": ([-4.87, .71, -.4], [0, .04, 0], .61),
        "quarter": ([-2.8, 1.36, -4.1], [0, .02, -.04], .63),
        "bow": ([2.57, .96, 4.22], [0, .08, .13], .62),
        "stern": ([-.12, .3, -4.28], [0, .01, -1.36], .61),
    },
}
RIG = """() => {
 const original=flightCamera;
 flightCamera=dt=>{
   const view=window.hullView;
   if(!view)return original(dt);
   const {role,eye,at,fov}=view,e=passageShip(role);
   const basis=V.basis(e.yaw||0,e.pitch||0,e.roll||0),point=v=>mountToWorld(v,e.pos,basis,e.scale);
   const camera=lookAt(point(eye),point(at),fov,basis[1]);
   view.frames++;
   return camera;
 };
 // Changing flightBroadcastName would suspend the pilot's autopilot.
 // Hide the instrument layers without changing the sim or its controls.
 const style=document.createElement('style');
 style.textContent='#game > :not(#space){visibility:hidden!important}';
 document.head.append(style);
}"""


def impact(page, base, args):
    """Observe the same mine pass from a fixed offset on the lead ship."""
    page.goto(base + "review-starts.html?start=depotwatch")
    press(page, page.locator("#rehearse button[aria-current]"))
    page.wait_for_function("mode==='menu' && page==='pause' && passageState().mark===4")
    assert page.evaluate("!!renderer.gl") == (not args.canvas)
    press(page, page.get_by_role("button", name="Resume", exact=True))
    page.wait_for_function("mode==='flight' && passageState().phase==='travel'")
    page.evaluate(RIG)
    page.evaluate("""window.hullView={role:'lead',eye:[-1.40,.74,-3.52],
                    at:[-.21,.13,-1.60],fov:.77,frames:0}""")
    frames = {}
    for key, when in [
        ("intact", "s.mineReported && !s.mineGone"),
        ("closing", "s.delay<1.2 && !s.mineGone"),
        ("contact", "s.delay<.27 && !s.mineGone"),
        ("breach", "s.mineGone && s.age-s.mineAt>=.12"),
        ("fragments", "s.mineGone && s.age-s.mineAt>=.62"),
        ("trail", "s.mineGone && s.age-s.mineAt>=2.4"),
        ("isolated", "s.mineGone && s.age-s.mineAt>=7.6"),
    ]:
        page.wait_for_function("()=>{const s=passageState();return s.phase==='fight'&&" + when + "}",
                               timeout=90000)
        state = frames[key] = page.evaluate("""() => {
            const s=passageState(),lead=passageShip('lead');
            return {age:s.age,impact:s.mineAt,countdown:s.delay,hull:lead.health,view:hullView};
        }""")
        print(key, state["age"], state.get("impact"), state["hull"], flush=True)
        page.screenshot(path=args.frames / (key + ".jpg"), quality=96)
    assert frames["breach"]["hull"] < frames["contact"]["hull"]
    (args.frames / "impact.json").write_text(json.dumps(frames, indent=2) + "\n")


def fly(page, base, args):
    page.goto(base + "review-starts.html?start=aldermeet")
    press(page, page.locator("#rehearse button[aria-current]"))
    page.wait_for_function("mode==='menu' && page==='pause' && passageState().phase==='meet'")
    assert page.evaluate("!!renderer.gl") == (not args.canvas)
    press(page, page.get_by_role("button", name="Resume", exact=True))
    page.wait_for_function("passageState().age>1 && !!passageShip('wing')")
    page.evaluate(RIG)
    shots = {}
    for role, views in VIEWS.items():
        for name, (eye, at, fov) in views.items():
            key = f"{role}-{name}"
            page.evaluate("view=>{window.hullView=view}", dict(role=role, eye=eye, at=at, fov=fov, frames=0))
            page.wait_for_function("window.hullView.frames>=4")
            shots[key] = page.evaluate("""() => {
                const e=passageShip(hullView.role);
                return {name:e.name,model:e.model,scale:e.scale,age:passageState().age,
                  bundle:document.querySelector('script[src*="rook-meridian.js"]').src.split('?v=')[1],
                  view:hullView};
            }""")
            page.screenshot(path=args.frames / (key + ".jpg"), quality=96)
            print(key, shots[key]["age"], flush=True)
    (args.frames / "views.json").write_text(json.dumps(shots, indent=2) + "\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("frames", type=Path)
    parser.add_argument("--phone", action="store_true")
    parser.add_argument("--canvas", action="store_true")
    parser.add_argument("--impact", action="store_true")
    args = parser.parse_args()
    args.frames.mkdir(parents=True)
    flags = ["--mute-audio", "--disable-webgl" if args.canvas else "--enable-unsafe-swiftshader"]
    with helpers["preview"](args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", headless=True, args=flags)
        try:
            w, h = (844, 390) if args.phone else (1280, 720)
            page = browser.new_page(viewport={"width": w, "height": h},
                                    has_touch=args.phone, is_mobile=args.phone)
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            (impact if args.impact else fly)(page, base, args)
            assert not errors, errors
        finally:
            browser.close()


if __name__ == "__main__":
    main()
