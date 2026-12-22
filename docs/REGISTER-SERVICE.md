# A service stop for the returning convoy

The [last two Register crossings](CAMPAIGN-CONTINUITY.md#the-return-of-second-shift) can leave a pilot short of stores. Between systems on **Dead Reckoning** and **In Good Order**, Orders offers an optional berth when a rack is at or below one quarter capacity or hull is below 75%. It prefers an eligible selected port, then the nearest known port that will admit the ship. The pilot log can show it on the local chart.

**Dock** starts the regular approach. Buy supplies at **Concourse → Repair & resupply**, then launch and return to Orders. The normal gate button stays available before committing. Neither a purchase nor a landing is required. The suggestion disappears during local objectives, custom routes and autopilot. After reloading in free flight the pilot may need to request the approach again.

## Recheck

[Temporary pilot](http://127.0.0.1:9222/vale-service/review-starts.html?start=repairs) · [Landscape layout](http://127.0.0.1:9222/vale-service/review-landscape.html?start=repairs)

This isolated pilot starts in Rift-41 with five nanobots, no batteries and 2,300 cr. Open Orders on the left. Choose **Dock · Cedar Gate Station**, buy three batteries for 600 cr, and launch. The next crossing is still Rift-5. Reload the temporary start to try the gate directly. These screens use a staged ship and inventory. Check the two escorts from a continuous pilot separately.

Run `node --test tests/register-service.test.mjs tests/register-guidance.test.mjs tests/apron-fitting-view.test.mjs` for the controls, purchase, save, launch and inspection background checks.
