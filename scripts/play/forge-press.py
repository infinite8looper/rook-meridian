"""Review the Forge Vale attack in muted, disposable desktop and touch profiles.

Pass a built game, an earned attack save with Lea Brand adrift and out of
tractor range, an attack save with all five aboard and a damaged prototype
in tracking range, and a new output directory. See docs/BROWSER-QA.md.
"""

import argparse
from pathlib import Path
from runpy import run_path

from playwright.sync_api import sync_playwright

flight = run_path(str(Path(__file__).with_name("greyhaven-arrival.py")))


def shot(page, out, name):
    page.screenshot(path=out / (name + ".jpg"), quality=94)
    assert not page.page_errors(), page.page_errors()


def rescue(page, out, touch):
    def tap(selector, command):
        if touch:
            page.wait_for_function(
                "cmd=>pressTouchSwitch?.action?.startsWith(cmd)", arg=command
            )
            x, y = page.evaluate(
                "[pressTouchSwitch.x*innerWidth,pressTouchSwitch.y*innerHeight]"
            )
            page.touchscreen.tap(x, y)
        else:
            page.locator(selector).click()

    page.wait_for_function("pressDiversion()?.pod.yardPatient==='Brand'")
    role = page.evaluate("expeditionState().forgeSortie.engagedHull")
    assert role
    page.wait_for_timeout(750)
    shot(page, out, "signal")
    tap("#vale-service", "pressdivert:")
    page.wait_for_function("target()?.yardPatient==='Brand' && flight.auto===target().id")
    page.wait_for_function(
        "kesselHelmControl()?.action?.startsWith('kesselhelm:KeyB/')"
    )
    shot(page, out, "within-reach")
    tap("#pump-helm", "kesselhelm:KeyB/")
    page.wait_for_function(
        "p.mission.yardPatients.some(q=>q.name==='Brand' && q.state==='aboard')"
    )
    page.keyboard.press("n")
    assert page.evaluate("target()?.expeditionRole") == role
    shot(page, out, "returned")


def fire(page, out):
    page.wait_for_function("target()?.kesselHull && flight.auto===target().id")
    assert page.evaluate("p.mission.yardPatients.filter(q=>q.state==='aboard').length") == 5
    page.wait_for_timeout(850)
    shot(page, out, "plates")
    page.keyboard.down("j")
    try:
        page.wait_for_function("!!expeditionState().forgeSortie.firstSlip")
    finally:
        page.keyboard.up("j")
    shot(page, out, "detonation")
    page.wait_for_function("world.some(e=>e.forgeMoving)")
    shot(page, out, "folding")
    page.wait_for_function("!world.some(e=>e.forgeMoving)")
    shot(page, out, "withdrawn")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("site", "brand", "plates", "out"):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    with flight["preview"](str(args.site)) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome", args=["--mute-audio", "--enable-unsafe-swiftshader"]
        )
        try:
            for name, pilot, width, height in [
                ("strike", args.plates, 1440, 810),
                ("touch", args.brand, 667, 375),
                ("desktop", args.brand, 1440, 810),
            ]:
                touch = name == "touch"
                page = browser.new_page(
                    viewport={"width": width, "height": height}, has_touch=touch
                )
                page.set_default_timeout(60000)
                out = args.out / name
                try:
                    flight["restore"](page, base, pilot)
                    if name == "strike":
                        fire(page, out)
                    else:
                        rescue(page, out, touch)
                    print(name, "passed", flush=True)
                except Exception:
                    shot(page, out, "error")
                    raise
                finally:
                    page.context.close()
        finally:
            browser.close()
