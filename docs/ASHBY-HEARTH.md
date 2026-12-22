# Hearth · The customs key

[Start the conversation on the local review Mac](http://127.0.0.1:9222/handoffs/review-starts.html?start=ashbybar). Click the highlighted **Hearth · The customs key** button. The pilot has finished two local contracts since Foundry and asked Kade about Lonner on the first visit.

## Play both leads

1. Follow the conversation through Kade's offer. Listen for the answer about the nurse, Kade's callback and Ward keeping his promise. Check that the case shows the scanner, pod link, crossing and transfer conditions before taking the key.
2. Choose **Take the customs key**, then **Launch** at the concourse. This first departure goes to the service stairs. Ask about the names or about the view from the shuttle. The list should stay folded over Rook's row.
3. Watch the lift as Lonner points out the man from the ward. Follow Lonner. After the clerk returns the list, watch it unfold and read the marked row. Send Kade the lead. The next departure goes to space with Ward. Check Orders and the case file in the pilot log.
4. Repeat the rehearsal with the other question. Each changes the information Kade can act on and her later [Slate response](SLATE-FIT.md). The separate Slate review starts with the shuttle camera lead.

The review launcher uses a temporary copy of the pilot. In the normal campaign Continue reopens an active conversation at its current line. Leaving through Concourse closes the scene. Taking other work preserves the offer and bookmarks the conversation. On a short landscape screen the **Menu** button contains these controls.

## Fit and inspect the props

* The [bar keyframe](reference/ashby/issue.webp) and the [Slate case](../assets/art/slate-customs-case.webp) show the same object at two points in the investigation. Run `uv run --with scipy python docs/reference/ashby/fit-issue.py` to recover the second camera against the fixed lens and physical dimensions of the first. The fit uses 13 common features and has a per-coordinate RMS error of 10.3 pixels on the 1672 × 941 guide. The game reuses the lid, key, lining, latch and light. The surface under the case and the live readout change. Advance to the next speaker and check that the camera keeps moving along the same track.
* Use the [paper study](reference/ashby/manifest.webp) to place the fold, name field and red circle. Its illustrative passenger data is excluded from the game. On the [wet landing](../assets/art/ashby-manifest.webp), check the registered fold at 0, 1 and 2 seconds. The upper sheet and flap meet at the same hinge. The marked face first appears when the clerk returns it. Check both narrow and wide screens for clipped lettering.
* The [lift opening](../assets/art/ashby-lift.webp) and [closed doors](../assets/art/ashby-lift-doors.webp) share jambs at x = 259 and 577 on an 836-wide grid. Check the two rigid panels at 1, 2, 4.5 and 5.2 seconds. The carriage recedes behind the frame. The doors close on the same rails. Reduced motion holds the view open.
* The [source prompts](reference/ashby/) describe the paintings and materials. The conversations still use illustrated cast frames. The lift passenger and trolley are part of a stationary interior study. Full-body performances and facial animation remain separate work.

## Reproduce the checks

Use Node 22, Chrome, uv and Playwright. Keep the rehearsals away from live saves. Use a new directory for each run.

~~~sh
review=$(mktemp -d "${TMPDIR:-/tmp}/rook-ashby.XXXXXX")
node scripts/build.mjs --output "$review/site"
node scripts/play/review-opening.mjs "$review/site" --handoffs
uv run --with playwright python scripts/play/ashby-frames.py "$review/site" "$review/desk" --natural
uv run --with playwright python scripts/play/ashby-frames.py "$review/site" "$review/phone" --canvas --phone
node --test tests/ashby-*.test.mjs tests/game-hearth-investigation.test.mjs
~~~

The script clicks the on-screen controls, captures six inserts, checks caption and choice visibility, and restores four separate saves per branch. Natural playback waits for recorded audio to finish in muted Chrome. Listen separately for acting and mix. Keep the latest captures and logs and remove the disposable site when done.

[Compare the desktop and landscape captures on the review Mac](http://127.0.0.1:9222/ashby/). Rebuild that page from fresh captures of the same site with `python3 scripts/play/ashby-review.py "$review/desk/faces" "$review/phone/windows" "$review/ashby"`. Serve the resulting directory alongside the matching handoffs site so the play link opens the corresponding version.
