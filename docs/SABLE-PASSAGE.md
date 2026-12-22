# Through Sable Passage

Rook has a choice about what leaves the freight office. The clerk calls the shipment optical chips. A scan of Iona’s hold shows nine artifacts too. The captains can speak for themselves if Rook prefers to leave that scan unsigned.

## Fly the escort

1. In [Research convoy](http://127.0.0.1:8094/review-starts.html?start=borderlaunch), launch from Copper Reach. Follow the helm to ring 42, ride through ring 51 and listen for clearance. The sight follows the far aperture unless you select something else.
2. [Meet Alder](http://127.0.0.1:8094/review-starts.html?start=aldermeet). Look for the white mast light. Use **Go to Alder** and then **Form up** within 2.5 km. The scan is optional. Open the convoy roster and scan within 700 m of Larch. Check that Alder still leads and that Kade does not request a scan you already filed.
3. At [the second buoy](http://127.0.0.1:8094/review-starts.html?start=depotwatch), stay with the carriers until Iona spots a mine. When the raiders arrive, open the convoy roster and pick a bridge. Call for cover, mark one of its attackers and break formation to pursue. Protect Alder. Losing Larch changes who speaks for the shipment. After the fighting, form up again. Request the Pale Reach berth and let the convoy clear the collars.
4. At [the freight desk](http://127.0.0.1:8094/review-starts.html?start=paledesk), check the two arrivals and the 3,000 cr advance. Take the crew’s account or countersign the scan. Hear the reply to finish the statement. On return to Copper Reach, if you have stopped outside Kade’s reporting range, use the berth request to close the distance.
5. [Meet Strider](http://127.0.0.1:8094/review-starts.html?start=stridertable). The table pilot has both survivors and a signed scan. When Strider describes the Directorate’s losses, decide whether to attach your record to Greyfin’s log. The relief register reflects the choice. Skipping it keeps the document private.

The pilot links are independent saves in a private review build. Start the server below before opening them. The second buoy pilot has flown the formation leg and taken the scan. The desk and table pilots model a successful crossing separately.

## Rebuild the comparisons

Use the repository root, Node 22, Chrome and uv. The script builds from current sources, drives Chrome with sound muted, then compares fresh WebGL and emulated landscape Canvas views in [one gallery](http://127.0.0.1:8094/review.html). The optional `--parallel` switch flies both sets at once. Leave it off on busy machines. Add `--evidence "$study/logs"` to retain per-flight logs and uncropped stills.

```sh
study=$(mktemp -d "${TMPDIR:-/tmp}/rook-passage.XXXXXXXX")
uv run --with playwright python scripts/play/passage-review.py "$study/site"
python3 -m http.server 8094 --bind 127.0.0.1 --directory "$study/site"
```

The gallery labels cockpit flights and the separate camera that follows the live freighters. The camera changes where the renderer looks and hides the instruments. It leaves the simulation clock, ship steering, targeting and lighting alone. The guide images are separate links. A finished capture cannot prove that a later build still matches it. Regenerate the gallery after gameplay or art changes.

## Fit the models and motion

- **Larch**. Start from the [paired design study](reference/copper/larch.webp) and its [source views](reference/copper/larch.json). Preserve the long open skids, runner gaps, machinery cabinets, five front windows, dorsal socket and ten weapon seats. Fit stripes to the changing width of the runners. Use the same two triangles as the armor shell to seat the aft panels. Cast rays through both engine throats and the ten fittings after modifying the mesh. Repeat the inspection from both sides and astern. Other armored vessels keep their own paint.
- **Alder**. Use the [impact sequence](reference/copper/drive.webp) and its [camera source](reference/copper/drive.json). The hot engines point toward the observer. The mine approaches the vent over the nearer engine on the left. Match the warning, impact, detached louvers, damaged panel and cooling plume in order. Keep the debris in its own frame as the hull accelerates. The other drive stays lit. Reload during the warning and check the same selected contact, time to impact, and single damage event.
- **From the seat**. Check whether you can pick the leader out against the ice, whether the radio and the controls agree, and whether you can reach the scan, cover and tracking controls. The gallery includes separate saved starts and a cold reload. Physical-phone controls, spoken emphasis and real-time combat by a human need separate review.

## Check the connected route

With the same build directory, run the simulation pilots from a second Terminal with `study` set to the same path. They use the current repository code and the pilot in that build. The browser tests verify actual camera and switch behavior. The seeded simulations drive the input handlers at a fixed time step with rendering disabled.

```sh
node scripts/play/defend-depot.mjs "$study/site" --from-launch
node scripts/play/defend-depot.mjs "$study/site"
node scripts/play/defend-depot.mjs "$study/site" --unattended
node --test tests/{armored-transport-hull,pressure-carrier,border-run,sable-depot-order,greyfin-freight}.test.mjs
```

The first run starts at the ice works and checks payment and a signed scan on Continue. The second protects both carriers from the second buoy through rejoining the formation. In the third, Rook never intervenes and the loss review should open. The freight tests cover both Larch outcomes, both kinds of evidence, privacy and the return approach. They advance positions and resolve combat directly for the later Greyfin checks.

Stop the local server after review. Retire the temporary site and scratch images when the comparison is superseded. Keep reference inputs and annotated evidence.
