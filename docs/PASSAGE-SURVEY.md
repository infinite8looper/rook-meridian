# Jump holes in the original system charts

The post-campaign survey follows a chapter-13 pilot into each of the 47 ordinary systems. The 220 directed intersystem mouths comprise 84 constructed gates and 136 natural holes. A gate and a hole can lead to the same destination. Hamburg and Frankfurt each have two separate holes to the other system. New York’s locked, same-system Badlands pair belongs to the presidential rescue mission. The finale’s story instances and the additional Rook Meridian routes sit outside this count. [Original system charts](https://github.com/Makeshift/freelancer_binis/tree/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS)

The local solar loadout determines what the pilot sees. Leeds to Magellan is amber, and Magellan to Leeds is pale. Omicron Gamma to Unknown Gamma has green dust, and the return entrance has rust-coloured dust with blue smoke. Rook’s notebook keeps the observed end when the pilot crosses into the other system. Earlier entries can recover their destination from the stored contact name. [Solar archetypes](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SOLAR/solararch.ini#L933-L1010)

| Local effect | Mouths | Broad dust tint | Smoke tint | Peak dust / smoke opacity |
| --- | ---: | --- | --- | --- |
| Standard | 68 | #984b41 | #5555ff | .298 / .217 |
| Light | 37 | #dbb3ac | #e6e6ff | .155 / .164 |
| Red | 13 | #984b41 | #ff5559 | .235 / .226 |
| Orange | 13 | #9a7a3f | #ffc855 | .268 / .250 |
| Green | 5 | #499841 | #fbff55 | .619 / .066 |

Each source ALE pairs four emitters with four rectangular particle appearances. Broad dust emits about ten times per second and lives for three seconds. Smoke emits fifteen times per second. A lightning sprite and a short-lived dust flash have variable emission rates. Each particle travels radially in the local plane. The long side of its card follows that direction, while the transverse side depends on the observer. A pilot passing abeam sees a thinner, broken cloud. The quoted colours multiply the underlying particle texture, so the resulting screenshot also depends on texture and background brightness. The game generates its own dust, smoke and lightning artwork. [Original space effects](https://github.com/HeIIoween/opensirius/tree/59ea961ad227433e8b51f8dff6d39c17fcba8250/DATA/FX/SPACE) · [ALE structure reader](https://github.com/Librelancer/Librelancer/blob/cb80ee68da7da9ef22f2a79aaee957c9ccead6e3/src/LibreLancer/Utf/Ale/AlchemyNodeLibrary.cs)

The phantom hull has separate hardpoints for graphics and navigation. The particle socket is at (−1.168, −0.438, −58.248) metres and reverses local Y and Z. The dock mount is at (0.146, −0.438, −28.158) inside a 150-metre docking sphere. The next two approach points are at Z = −168.776 and −330.645 metres. The exit origin is at Z = +52.276 metres. When checking an oblique flight capture, centre the camera on the particle socket. [Original jump hole geometry](https://github.com/HeIIoween/opensirius/blob/59ea961ad227433e8b51f8dff6d39c17fcba8250/DATA/SOLAR/DOCKABLE/jump_hole.3db)

## Spatial survey

In a chapter-13 before-and-after comparison, 37 mouths in 15 systems had previously been placed on a generated circle 1.91 or 2.50 km from the origin. These now use their surveyed coordinates in the applicable local chart frame. The other 99 kept their existing positions. The closest solid to any moved mouth was 3.94 km away in Dublin. A pilot already airborne in the older layout can load at the same saved position and adopt the survey on a clean return. A previously recorded chart mark then follows its own mouth. The source nickname distinguishes the two ports at each end of the Hamburg–Frankfurt pair. It also preserves the ordinary gate beside a natural crossing to the same system.

## Watching a crossing

A pilot can fly near a quiet hole or use Go To without waking it. A cleared docking request occupies the local terminal within 2.5 km of its dock mount. The original client waits for its local clock to pass one second, then starts two simultaneous white flashes at the effects socket. The flashes expand and fade in about 0.2 seconds. Two independently moving streams of pale yellow and lavender glints form around them. This effect inherits the body’s rotation and the socket’s position. The ambient dust keeps moving underneath it. [Dock queue distance test](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/src/Content/DockQueues.cpp#L969-L1012) · [Client glow creation](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/src/freelancer/Client/jump_effect.cpp#L159-L207)

Fighters and freight ships can occupy the same terminal. Five seconds after its last occupant clears, the original solar enters its closing state. These five hole archetypes have no moving door. Their active field remains visible until the local solar is rebuilt. Returning immediately or approaching from the other side gives two different checks. A renewed request to an already active solar keeps its glints. Arriving in another system leaves that new solar’s field quiet until its own terminal receives a request. [Door states](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/src/Common/common_csolar.cpp#L542-L579)

The original server chooses an arrival bearing around the reciprocal hole. In its own frame the ship stops on a circle 500 metres from the axis and 350 metres out along local −Z, facing down that axis. Its release distance from the body centre is about 610 metres. The Rook Meridian clearance check also looks ahead along the next 180 metres of manual flight. The Texas–New York crossing can be seen in the last playthrough session at about 5:12:26, with the HUD returning around 5:12:44. This recording uses the chase camera. [Original arrival selection](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/src/Server/server_gameobject.cpp#L6273-L6301) · [Sinatar playthrough, Session 2](https://archive.org/details/sinatar_Freelancer_2003)

### Time inside a natural passage

Once the terminal accepts a free or post-campaign pilot, a natural hole keeps the accepted ship position and attitude. The original client overrides the descriptor’s 1.5-second external departure with zero for this solar class. The outgoing tunnel runs for seven seconds, with a 1.5-second white fade across each side of the system switch. Three more seconds pass in the receiving tunnel. During the following second the ship moves 2,000 metres down the reciprocal axis, decelerating from 4,000 m/s to rest. The arrival announcement coincides with the end of braking. The helm unlocks one second later, twelve seconds after acceptance. A saved pilot resumes the same phase, reciprocal, and remaining flight. Scripted crossings retain their authored timing. [Effect descriptor](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/FX/jumpeffect.ini) · [Hole-specific override](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/src/freelancer/Client/jump_effect.cpp#L524-L540) · [Tunnel and fade clocks](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/src/freelancer/Client/client_gameobj.cpp#L3082-L3129) · [Arrival announcement and control lock](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/src/freelancer/Client/client_gameobj.cpp#L4163-L4299) · [Physical braking curve](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/src/Common/common_launchaction.cpp#L638-L679)

Rook Meridian checks both the braking path and the next 180 metres of manual travel. An obstructed approach can use a different point on the same circle. The clearance check samples 24 azimuths before considering a displacement along the same axis. All 136 charted mouths had an unobstructed on-ring option in the geographic survey.

## Reproduce the survey

Use a decoded copy of the pinned charts and run the following command from the repository root. It compares the passages actually spawned by the shipped game with the named objects and destinations in the independent chart tree. A discrepancy exits with a failing status and prints the local system and the differing passages.

```sh
node scripts/audit-retail-passages.mjs /path/to/fl_release/DATA
node --test tests/passage-survey.test.mjs
```
