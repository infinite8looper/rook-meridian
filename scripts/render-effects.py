"""Rebuild Rook Meridian's stereo drive loops and cockpit effects. Requires numpy, scipy and FFmpeg."""
from pathlib import Path
import subprocess
import numpy as np
from scipy import signal

ROOT = Path(__file__).resolve().parents[1] / "assets" / "audio"
RATE = 44100
rng = np.random.default_rng(41802)


def times(seconds):
    return np.arange(round(seconds * RATE)) / RATE


def noise(t, low, high):
    sos = signal.butter(2, [low, high], btype='bandpass', fs=RATE, output='sos')
    x = signal.sosfilt(sos, rng.normal(size=len(t)))
    return x / max(.001, np.std(x))


def sweep(t, start, end, seconds):
    freq = end + (start - end) * np.exp(-t / seconds)
    return np.sin(np.cumsum(freq) * (2 * np.pi / RATE))


def add(dst, at, x, amp=1):
    start = round(at * RATE)
    n = min(len(dst) - start, len(x))
    if n > 0:
        dst[start:start+n] += amp * x[:n]


def field(name, speed=1):
    raw = subprocess.check_output(['ffmpeg', '-loglevel', 'error', '-i', str(ROOT / (name+'.mp3')),
                                   '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'])
    x = np.frombuffer(raw, dtype='<f4')
    return np.interp(np.arange(0, len(x)-1, speed), np.arange(len(x)), x)


metal, crush, fracture, links = [field(n) for n in ['rack', 'tear', 'glass', 'chain']]


def record(name, x, loop=False):
    if x.ndim == 1:
        # Short, irregular hull reflections. The direct transient stays in the center.
        ch = []
        for delays in [[.013,.049,.113],[.021,.071,.146]]:
            y=x.copy()
            for d,amp in zip(delays,[.19,.12,.06]):
                add(y,d,x,amp)
            ch.append(y)
        x=np.stack(ch,axis=1)
    if loop:
        n=RATE//2
        alpha=np.linspace(0,1,n)[:,None]
        x=np.concatenate([x[n:-n],x[-n:]*(1-alpha)+x[:n]*alpha])
    else:
        n=min(len(x)//8,RATE//7)
        x[:64]*=np.linspace(0,1,64)[:,None]
        x[-n:]*=np.linspace(1,0,n)[:,None]
    x=x/np.max(abs(x))*.86
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(RATE),'-ac','2','-i','-',
                    '-c:a','libmp3lame','-q:a','4',str(ROOT/'effects'/(name+'.mp3'))],
                   input=x.astype('<f4').tobytes(),check=True)


def detonation(size, take):
    length=[1.25,2.45,4.75][size]
    t=times(length); impulse=sweep(t,150-size*22,49-size*8,.038+size*.05)
    x=(impulse*.9+noise(t,38,390)*.72)*np.exp(-t/(.17+.1*size))
    x+=noise(t,650,7600)*np.exp(-t/.028)*.68
    for _ in range(4+size*4):
        at=rng.uniform(.015,length*.66)
        tail=times(rng.uniform(.19,.46+size*.18))
        fill=noise(tail,50,540)*.68+sweep(tail,rng.uniform(65,135),27,.05)*.58
        add(x,at,fill*np.exp(-tail/(.07+.065*size)),rng.uniform(.2,.62))
    for i in range(2+size):
        part=[metal,fracture,crush][(take+i)%3]
        add(x,rng.uniform(.015,length*.5),part[::1 if i%2 else 2],rng.uniform(.16,.42))
    x+=noise(t,27,135)*np.exp(-t/(.32+.45*size))*.75
    return np.tanh(x*1.15)


def launcher(kind):
    heavy=kind=='torpedo';ion=kind=='disruptor'
    t=times(1.8 if heavy else 1.12)
    x=np.zeros(len(t));add(x,0,metal, .55 if heavy else .36);add(x,.034,links[:RATE//4],.18)
    ignite=.19 if heavy else .09
    body=times(t[-1]-ignite);env=(1-np.exp(-body/.023))*np.exp(-body/(.48 if heavy else .25))
    roar=(noise(body,54 if heavy else 110,1200)*.6+noise(body,900,4500)*.23+sweep(body,240,62,.18)*.36)*env
    if ion:roar+=sweep(body,1570,320,.24)*env*.28
    add(x,ignite,roar);return x


def discharge(kind):
    hi,lo,dur={'laser':(1880,215,.22),'pulse':(710,82,.29),'plasma':(360,45,.52),'beam':(1110,410,.48),'particle':(2410,330,.31)}[kind]
    t=times(dur+.23);env=(1-np.exp(-t/.0025))*np.exp(-t/(dur*.30))
    phase=np.cumsum(lo+(hi-lo)*np.exp(-t/(dur*.22)))*2*np.pi/RATE
    plasma=kind=='plasma';grain=noise(t,600 if plasma else 2100,8200)
    x=(np.sin(phase+.55*np.sin(phase*1.506))*.52+sweep(t,180,55,.07)*.48+grain*.20)*env
    add(x,.009,metal[:RATE//8],.14)
    if kind=='pulse':add(x,.09,x.copy(),.52)
    return x


def crossing(kind):
    seconds={'lane':1.25,'gate':2.55,'hole':3.5}[kind];t=times(seconds)
    at=seconds*.49;pre=np.minimum(1,t/at)**2*np.exp(-np.maximum(0,t-at)/.036)
    freq=38+np.minimum(1,t/at)**2*(420 if kind=='lane' else 740)
    x=(np.sin(2*np.pi*np.cumsum(freq)/RATE+np.sin(t*154)*.45)*.35+noise(t,160,3900)*.4)*pre
    tail=times(seconds-at-.045)
    wash=noise(tail,42,650)*.65+sweep(tail,165,33,.18)*.54+noise(tail,1500,6500)*np.exp(-tail/.14)*.34
    if kind=='hole':wash+=sweep(tail,950,150,.52)*.24*np.cos(tail*14)
    add(x,at+.045,wash*np.exp(-tail/(seconds*.17)))
    return x


def engine(layer):
    t=times(7.5);base={'idle':42,'thrust':76,'boost':99,'cruise':67}[layer]
    phase=2*np.pi*np.cumsum(base*(1+.009*np.sin(t*1.4)+.005*np.sin(t*4.8)))/RATE
    rumble=np.sin(phase+np.sin(phase*.503)*.42)*.48+np.sin(phase*2.003)*.18
    low={'idle':32,'thrust':64,'boost':92,'cruise':105}[layer]
    high={'idle':380,'thrust':1400,'boost':3400,'cruise':2100}[layer]
    shared=noise(t,low,high);channels=[]
    for side in [-1,1]:
        turbulence=(.45*shared+.33*noise(t,low,high))*(.77+.15*np.sin(t*2.03+side*.6)+.08*np.sin(phase*.11))
        turbine=np.sin(phase*(3.99 if layer=='idle' else 6.02)+side*.48+.63*np.sin(t*5.3))* (.06 if layer=='idle' else .14)
        channels.append(np.tanh(rumble+turbulence+turbine))
    return np.stack(channels,axis=1)


def dark_matter():
    """Stretch recorded bowed and struck material into a quiet stereo hull resonance."""
    random = np.random.default_rng(80351)
    t = times(26.5)
    floor = signal.sosfilt(signal.butter(3, [42, 170], btype='bandpass', fs=RATE, output='sos'),
                           random.normal(size=len(t)))
    floor = floor / np.std(floor)
    bed = np.column_stack([floor, floor]) * .038
    for sample, speed, grain_seconds, interval, gain in [
        ('cello-c1', .73, 1.9, .61, .33), ('rack', .23, 1.3, .83, .24), ('glass', .36, .9, 1.07, .13)
    ]:
        take = field(sample, speed)
        take /= max(.001, np.max(np.abs(take)))
        n = min(len(take), round(RATE * grain_seconds))
        window = np.hanning(n)
        for at in np.arange(-grain_seconds, t[-1], interval):
            start = random.integers(0, len(take)-n+1)
            grain = take[start:start+n] * window * gain
            offset = round((at + random.uniform(0, interval*.25))*RATE)
            lo, hi = max(0, -offset), min(n, len(t)-offset)
            if lo >= hi:
                continue
            pan = random.uniform(-.8, .8)
            bed[offset+lo:offset+hi] += grain[lo:hi,None]*np.sqrt([(1-pan)/2, (1+pan)/2])
    return signal.sosfilt(signal.butter(3, [34, 1650], btype='bandpass', fs=RATE, output='sos'), bed, axis=0)


def landing_ring(closing):
    """Twin leaf bearings, pump under load and the locking dogs at either stop."""
    t = times(4)
    moving = np.sin(np.pi*t/4)**.78
    take = field('rack', .55 if closing else .66)
    chain = field('chain', .62)
    impact = field('anvil', .51 if closing else .68)
    rng = np.random.default_rng(78411 if closing else 49821)
    grit = signal.sosfilt(signal.butter(3, [75, 920], btype='bandpass', fs=RATE, output='sos'),
                          rng.normal(size=len(t)))
    # Pump tooth harmonics follow the speed of the ram, easing at both stops.
    shaft = np.cumsum(2*np.pi*(34+(28 if closing else 38)*moving)/RATE)
    pump = (.14*np.sin(shaft)+.048*np.sin(shaft*3.02)+.035*np.sin(shaft*7.12))*moving
    bed = np.zeros((len(t),2))
    for side in range(2):
        channel = (pump+.49*grit*moving).copy()
        # Desynchronised loaded bearings are two separate leaves on one port.
        for j, at in enumerate([.22,.64,1.14,1.77,2.31,2.93,3.38]):
            length = min(len(take), round(RATE*(.19+.08*(j%3))))
            start = rng.integers(0, max(1,len(take)-length+1))
            add(channel, at+side*.055, take[start:start+length]*np.hanning(length), .36)
        for at, sample, width, gain in [
                (.035, chain, .31, .43 if not closing else .22),
                (.15, impact, .34, .30 if not closing else .12),
                (3.56, chain, .40, .31), (3.77, impact, .23, .64 if closing else .33)]:
            piece=sample[:round(RATE*width)]
            tail=np.exp(-np.arange(len(piece))/(RATE*width*.36))
            add(channel, at+side*.026, piece*tail, gain)
        bed[:,side]=np.tanh(channel*1.5)
    return bed


def carrier_cloak():
    # A five-second field collapse. A slowed bow supplies the machinery tone,
    # with rubbed metal transients passing across the coil on each side.
    t = times(5)
    progress = t / 5
    envelope = np.sin(np.pi * progress) ** .75
    bow = field('cello-c1', .61)
    glass = field('glass', .54)
    bed = np.zeros((len(t), 2))
    random = np.random.default_rng(7061)
    for side in range(2):
        low = signal.sosfilt(signal.butter(3, [48, 490], fs=RATE, btype='bandpass', output='sos'),
                             random.normal(size=len(t)))
        body = np.resize(bow, len(t)) * (.75 + .18 * np.cos(t * 3.7 + side * .45))
        hum = sweep(t, 112 + side, 44, 1.8)
        channel = (.42 * body + .30 * low + .22 * hum) * envelope
        for i, at in enumerate([.28, .88, 1.56, 2.35, 3.24, 4.11]):
            width = round(RATE * (.32 + .07 * (i % 3)))
            offset = int(random.uniform(0, max(1, len(glass) - width)))
            grain = glass[offset:offset + width]
            add(channel, at + side * .035, grain * np.hanning(len(grain)), .28)
        shimmer = np.sin(2 * np.pi * (197 * t + 74 * t * progress) + 2.3 * np.sin(t * 19 + side * .5))
        bed[:, side] = channel + .07 * shimmer * envelope ** 2
    return bed


if __name__=='__main__':
    (ROOT/'effects').mkdir(exist_ok=True)
    for size,label in enumerate(['fighter','freighter','capital']):
        for take in range(3):record(label+'-'+str(take+1),detonation(size,take))
    for kind in ['missile','torpedo','disruptor']:record(kind,launcher(kind))
    for kind in ['laser','pulse','plasma','beam','particle']:record(kind,discharge(kind))
    for kind in ['gate','lane','hole']:record(kind,crossing(kind))
    for layer in ['idle','thrust','boost','cruise']:record(layer,engine(layer),loop=True)
    record('dark-matter', dark_matter(), loop=True)
    record('carrier-cloak', carrier_cloak())
    record('landing-ring-open', landing_ring(False))
    record('landing-ring-close', landing_ring(True))
