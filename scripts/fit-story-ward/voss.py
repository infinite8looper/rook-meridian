"""Voss’s wire frames. Measurements in mm in the fitted face's coordinate system."""
import numpy as np


def study(person, p, labels, rgb):
    eyes = []
    for side in (1, -1):
        mask = (labels == 'eye') & (p[:, 0] * side > 0)
        eye = p[mask].mean(0)
        eyes.append(eye)
        # The heavy upper lids shadow the sclera in the window light.
        rgb[mask] *= np.where((rgb[mask].mean(1) > .48)[:, None], .68, .85)
        x, y, z = (p - eye).T
        aperture = np.exp(-((x / 17)**4 + (y / 11)**4))
        skin = (labels == 'head') & (z > 6)
        p[skin, 1] -= (aperture * (.29 * y + .82))[skin]

    # Centre the bridge above the nose. The brow, hinges and temples are a
    # single rigid accessory, never influenced by blink or speech weights.
    across = eyes[0] - eyes[1]
    across /= np.linalg.norm(across)
    forward = np.cross(across, [0., 1., 0.])
    up = np.cross(forward, across)
    frame = np.array([across, up, forward])
    origin = np.mean(eyes, axis=0)
    metal = np.array([.23, .19, .135])

    def wire(path, radius, loop=False):
        path = np.array(path, float)
        tangent = np.roll(path, -1, 0) - np.roll(path, 1, 0)
        if not loop:
            tangent[0] = path[1] - path[0]
            tangent[-1] = path[-1] - path[-2]
        tangent /= np.linalg.norm(tangent, axis=1)[:, None]
        axis = np.cross(tangent, [0, 0, 1] if loop else [0, 1, 0])
        axis /= np.linalg.norm(axis, axis=1)[:, None]
        radial = np.cross(tangent, axis)
        theta = np.arange(8)[:, None] * np.pi / 4
        ring = np.cos(theta)*axis[:, None] + np.sin(theta)*radial[:, None]
        points = path[:, None] + radius*ring
        i = np.arange(8*(len(path) if loop else len(path)-1))
        j = np.where(i % 8 == 7, i-7, i+1)
        k, l = i+8, j+8
        faces = np.r_[np.c_[i, j, k], np.c_[j, l, k]] % (8*len(path))
        person.add(origin + points.reshape(-1, 3) @ frame, faces, 'spectacles', metal, 0)

    for side in (1, -1):
        angle = np.arange(72) * np.pi / 36
        x, y = np.cos(angle), np.sin(angle)
        wire(np.c_[side*(35+25*x), 15*y-2, 35-5*x+1.5*y], 1.04, True)
        wire([(side*x, y, z) for x, y, z in [
            (59, 2, 30), (65, 2, 29), (68, 2, 25), (70, 3, -8),
            (73, 4, -56), (74, 4, -79), (74, 2, -89), (73, -12, -104)
        ]], 1.45)
    wire([(x, 1 + 4*(1-(x/10)**2), 40) for x in range(-10, 11)], 1.25)


def forearms(p, labels, joints):
    """Roll both sleeves to the middle of the forearm and relax the fingers."""
    for name, sign in [('left', -1), ('right', 1)]:
        w, e = joints[name+'-wrist'], joints[name+'-elbow']
        side = p[:, 0] * sign > 0
        palm = side & (labels == 'hand')
        hand = p[palm] - w
        # Ease the curled fingertips out from the palm as it takes weight.
        amount = np.clip((-hand[:, 1]-25)/115, 0, 1)
        hand[:, 0] *= 1 - .66*amount
        hand[:, 1] -= 8*amount
        p[palm] = w + hand
        sleeve = side & (labels == 'sleeve')
        y = p[sleeve, 1]
        cuff = w[1]+126
        gather = np.clip((e[1]+25-y)/(e[1]+25-y.min()), 0, 1)
        p[sleeve] += gather[:, None]*(e-w)*(cuff-y.min())/(e[1]-w[1])


def brow(p, labels):
    # The sparse landmarks above the eyes let the two temple ridges stand
    # proud of the forehead. Restore a continuous curve above the brows.
    x, y, z = p.T
    middle = x+7
    blend = np.clip((y-1625)/13,0,1)*np.clip((1690-y)/23,0,1)
    blend *= np.clip((59-np.abs(middle))/19,0,1)*(z>73)*(labels=='head')
    blend = blend**2*(3-2*blend)
    arch = 115.5 - .37*(y-1642) - .006*middle**2 + .052*middle
    p[:, 2] += (arch-z)*blend


def shirt(points, normals, colours):
    # Keep neck skin out of the shirt front beneath the zipper.
    x, y, z = points.T
    skin = (colours[:, 0] - colours[:, 2] > .12)
    return np.where((np.abs(x)<85)&(y>1300)&(z>0)&skin, 0., 1.)
