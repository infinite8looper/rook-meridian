"""Play the two Eisenmark conversations from actual Chapter 9 landings.
uv run --offline --with playwright python scripts/play/market-scales.py SITE PILOTS OUT
PILOTS holds photograph/final-land.json and remember/final-land.json.
Optionally pass --terrace DIR with clearance-juniper.json in each branch.
Chrome runs muted. The second pilot uses touch in landscape.
"""

import argparse
from pathlib import Path
from runpy import run_path
from playwright.sync_api import sync_playwright

slate = run_path(str(Path(__file__).with_name("slate-offer.py")))
kit, press = slate["kit"], slate["press"]


def visit(page, base, pilot, folder, choice):
    folder.mkdir(parents=True, exist_ok=True)
    kit["restore"](page, base, pilot)
    answer = "yes" if choice == "photograph" else "stop"
    press(page, "dock:kessel")
    for key in ("scale", "hands", "left", "frost", "knock", "read", answer,
                "slate", "forgive", "terrace", "rings"):
        page.wait_for_timeout(660)
        current, voice, art, caption, scroll = page.evaluate("""()=>{
          const key=kesselCurrent('scales'),line=kesselTalk[key],el=ui.querySelector('.hearth-dialogue p');
          return [key,line&&VoiceBank.key(line[1],line[0]),storyBackdrop,
            line?el.innerText===line[1]:el.innerText,
            [ui.scrollWidth-ui.clientWidth,ui.scrollHeight-ui.clientHeight]]
        }""")
        print(choice, key, current, voice, art, caption, scroll, flush=True)
        assert not page.page_errors()
        assert current == key and caption and scroll == [0, 0]
        assert page.evaluate("""()=>[...ui.querySelectorAll('.actions button')].every(b=>{
          const r=b.getBoundingClientRect();
          return r.top>=0 && r.bottom<=innerHeight && r.left>=0 && r.right<=innerWidth
        })""")
        if key == "slate":
            assert art == ("eisenmark-slate" if answer == "yes" else "eisenmark-covered")
            page.reload()
            press(page, "campaigns")
            press(page, "slot:classic")
            page.wait_for_selector(".emil-writing")
            page.wait_for_timeout(4600)
            assert page.evaluate("p.kesselReading") == answer
            assert page.evaluate("storyBackdrop") == art
            assert not page.evaluate("AudioDeck.isSpeaking()")
            assert page.evaluate("""()=>{
              const svg=document.querySelector('.emil-writing');
              const r=svg.getBBox(),s=ui.querySelector('.hearth-dialogue p').innerText;
              return svg.querySelectorAll('path').length===s.replaceAll(' ','').length&&
                r.x>265 && r.x+r.width<1390 && r.y>120 && r.y+r.height<802
            }""")
        else:
            assert voice
            page.wait_for_function("k=>AudioDeck.recordedTime(k)>.06", arg=voice)
        kit["snap"](page, folder, key)
        press(page, "kessel:" + (answer if key == "read" else "next"))
    orders = page.locator(".next-sortie p")
    assert "Marta Seifert aboard Tin Kettle" in orders.inner_text()
    assert not page.locator("#toast.show").count()
    assert orders.evaluate("""el=>{
      const box=el.getBoundingClientRect();
      return box.top>=document.querySelector('.panel>.tabs').getBoundingClientRect().bottom
        && box.bottom<=document.querySelector('.panelFoot').getBoundingClientRect().top
    }""")
    saved = kit["snap"](page, folder, "departure")
    assert saved["mission"]["step"] == 5 and saved["vahlSlateRead"]
    assert saved["kesselReading"] == answer
    page.evaluate("()=>{notify('Repaired');stationPage('concourse')}")
    assert page.locator('#toast.show').inner_text() == 'Repaired'
    assert not page.page_errors()


def terrace(page, base, pilot, folder, still):
    folder.mkdir(parents=True, exist_ok=True)
    page.emulate_media(reduced_motion="reduce" if still else "no-preference")
    kit["restore"](page, base, pilot)
    press(page, "dock:kessel")
    for cue, shot in [("coat", "coat"), ("trade", "coat"), ("wire", "wire"),
                      ("consent", "wire"), ("wet", "pump"), ("leave", "wet")]:
        page.wait_for_timeout(720)
        state = page.evaluate("""()=>{
          const key=kesselCurrent('terrace'),[actor,text]=kesselTalk[key],b=ui.querySelector('.actions button');
          return [key,storyBackdrop,VoiceBank.key(text,actor),
            ui.querySelector('.hearth-dialogue p').innerText===text,
            ui.scrollWidth-ui.clientWidth,ui.scrollHeight-ui.clientHeight,
            b.getBoundingClientRect().bottom<=innerHeight,!!portMotion?.drawRoom];
        }""")
        print(cue, state, flush=True)
        assert state[:2] == [cue, "juniper-" + shot]
        assert state[3:] == [True, 0, 0, True, cue == "wet" and not still]
        page.wait_for_function("k=>AudioDeck.recordedTime(k)>.06", arg=state[2])
        if cue == "wet" and not still:
            page.wait_for_function("portMotion?.patches?.length===4")
        kit["snap"](page, folder, cue)
        press(page, "kessel:next")
    saved = kit["snap"](page, folder, "departure")
    assert saved["mission"]["step"] == 8
    assert not page.page_errors()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("site", "pilots", "out"):
        parser.add_argument(arg, type=Path)
    parser.add_argument('--terrace', type=Path)
    args = parser.parse_args()
    with kit["preview"](str(args.site)) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome", args=["--mute-audio", "--enable-unsafe-swiftshader"]
        )
        try:
            for choice, width, height in [("photograph", 1360, 765), ("remember", 667, 375)]:
                page = browser.new_page(
                    viewport={"width": width, "height": height}, has_touch=width < 800
                )
                page.set_default_timeout(12000)
                pilot = args.pilots / choice / "final-land.json"
                try:
                    visit(page, base, pilot, args.out / choice, choice)
                    if args.terrace:
                        pilot = args.terrace / choice / "clearance-juniper.json"
                        terrace(page, base, pilot, args.out / choice / "terrace", width < 800)
                except Exception:
                    page.screenshot(path=args.out / (choice + "-error.jpg"))
                    raise
                finally:
                    page.context.close()
        finally:
            browser.close()
