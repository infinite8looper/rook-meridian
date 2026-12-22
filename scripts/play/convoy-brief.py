"""Inspect Copper Reach's departure briefing and follow the real Orders button.

node scripts/build.mjs --output SITE
node scripts/play/review-opening.mjs SITE --copper
uv run --with playwright python scripts/play/convoy-brief.py SITE FRAMES
"""
from argparse import ArgumentParser
from pathlib import Path
from runpy import run_path

from playwright.sync_api import sync_playwright

sunward = run_path(str(Path(__file__).with_name("sunward-frames.py")))
action, press = sunward["action"], sunward["press"]


def fly(browser, root, folder, width, height):
    mobile = width < 900
    page = browser.new_page(viewport=dict(width=width, height=height),
                            has_touch=mobile, is_mobile=mobile)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))

    def frame(label):
        page.screenshot(path=folder / f"{width}-{label}.jpg", quality=94)

    page.goto(root + "review-starts.html?start=borderlaunch")
    press(page, page.locator("#rehearse button[aria-current]"))
    page.wait_for_function("typeof mode !== 'undefined' && mode==='station'")
    action(page, "launch")
    page.wait_for_selector(".convoy-brief")
    page.evaluate("document.fonts.ready")
    frame("brief")
    # A Playwright click can silently scroll a clipped button back onscreen.
    # Measure the undisturbed page before taking any more actions.
    geometry = page.evaluate("""() => {
      const panel=document.querySelector('.panelmain'), box=panel.getBoundingClientRect();
      return Array.from(panel.querySelectorAll('.convoy-chart,.convoy-orders,.actions button'),e=>{
        const r=e.getBoundingClientRect();
        return [e.className,r.width,r.height,
          Math.min(r.left-box.left,r.top-box.top,box.right-r.right,box.bottom-r.bottom),
          Math.max(e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight)];
      });
    }""")
    print(width, geometry, flush=True)
    assert len(geometry) == 5
    for i, (name, w, h, margin, overflow) in enumerate(geometry):
        assert margin >= -1 and overflow <= 1, (width, name, margin, overflow)
        if mobile and i >= 2:
            assert min(w, h) >= 44
    assert page.evaluate("passageState().age===0 && !p.passageScanned")
    action(page, "borderlaunch")
    page.wait_for_function("mode==='approach'")
    frame("launch")
    for name, seconds in (("lift",2.1),("climb",4.3),("collar",7.8)):
        page.wait_for_function("t=>mode==='approach' && flight.sequence.t>=t",arg=seconds)
        assert page.evaluate("flight.view==='cockpit' && !!flight.sequence.iceLift")
        frame(name)
    page.wait_for_function("mode==='flight'")
    page.wait_for_function("passageState().age>1.5 && passageState().phase==='border'")
    frame("orders")
    helm = page.locator("#pump-helm")
    if helm.inner_text() == "Select ring 42":
        press(page, helm)
    page.wait_for_function("document.querySelector('#pump-helm')?.textContent==='Enter ring 42'")
    assert page.evaluate("pilotSightName(target())==='Ring 42 · Border lane'")
    if width == 568:
        # The courier plate moves slightly with the ship, so press the
        # physical switch at its current location instead of awaiting stillness.
        dock = page.locator('.courier-maneuvers [data-action="huddock"]')
        box = dock.bounding_box()
        assert dock.is_enabled() and min(box["width"], box["height"]) >= 44
        page.touchscreen.tap(box["x"] + box["width"]/2, box["y"] + box["height"]/2)
    else:
        press(page, helm)
    page.wait_for_function("flight.auto===borderEntry().id && flight.autoMode==='dock' || !!transit?.lane")
    frame("coupled")
    assert not errors, errors
    page.close()


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("frames", type=Path)
    args = parser.parse_args()
    args.frames.mkdir(parents=True)
    with sunward["preview"](args.site) as root, sync_playwright() as pw:
        for flag, sizes in [("--disable-webgl", [(568, 320), (844, 390)]),
                            ("--enable-unsafe-swiftshader", [(1440, 810)])]:
            browser = pw.chromium.launch(channel="chrome", headless=True, args=["--mute-audio", flag])
            try:
                for width, height in sizes:
                    fly(browser, root, args.frames, width, height)
            finally:
                browser.close()


if __name__ == "__main__":
    main()
