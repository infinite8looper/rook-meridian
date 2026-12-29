"""still.py OUT.png STATE [view]  STATE: JS run on `e` (the Sundial) before the frame."""
import sys,json,threading,functools,http.server
from pathlib import Path
from playwright.sync_api import sync_playwright
W=str(Path.cwd());S=Path.cwd()/'scripts/play/flagship-fights'
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
class T(http.server.ThreadingHTTPServer):
    request_queue_size=512;daemon_threads=True
srv=T(('127.0.0.1',0),functools.partial(H,directory=W));threading.Thread(target=srv.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{srv.server_port}/'
doc=json.loads((S/'saves/c_veil.json').read_text());rec=doc.get('pilot',doc)
shots=json.loads(sys.argv[1])
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True,args=['--use-angle=metal','--mute-audio'])
    page=b.new_page(viewport={'width':1600,'height':900});errs=[]
    page.on('requestfailed',lambda r:errs.append('FAILED '+r.url[-50:]));page.on('pageerror',lambda e:errs.append(str(e)))
    page.goto(base+'index.html');page.evaluate("r=>{localStorage.clear();localStorage.setItem('sirius.pilot.3.classic',JSON.stringify(r))}",rec)
    page.reload();page.wait_for_function("typeof startPilot==='function'&&typeof Landmarks==='object'");page.wait_for_timeout(1500)
    print('mode',page.evaluate("()=>{startPilot('classic');return [mode,!!renderer.gl,p.mission.expeditionState.phase]}"))
    page.wait_for_timeout(2500)
    page.evaluate("""()=>{window.still=null;const old=flightCamera;flightCamera=dt=>{const v=window.still;if(!v)return old(dt);const e=expeditionShip(window.role||'line2');if(!e)return old(dt);
      const q=V.basis(e.yaw||0,e.pitch||0,e.roll||0),at=x=>mountToWorld(x,e.pos,q,e.scale);return lookAt(at(v.eye),at(v.at),v.fov,q[1])};
      const st=document.createElement('style');st.id='hide';st.textContent='#game > :not(#space){visibility:hidden!important}';document.head.append(st)}""")
    for s in shots:
        page.evaluate("""s=>{document.getElementById('hide').disabled=!!s.hud;const e=expeditionShip(window.role||'line2');if(s.js)eval(s.js);window.still=s.eye?{eye:s.eye,at:s.at,fov:s.fov||.7}:null}""",s)
        page.wait_for_timeout(s.get('wait',900));page.screenshot(path=str(Path(sys.argv[2])/s['out']))
        print(s['out'],page.evaluate("()=>{const e=expeditionShip(window.role||'line2');return e?[Math.round(e.health),Math.round(e.shield),JSON.stringify(e.fittingHealth||{})]:null}"))
    print(errs[:3]);b.close()
