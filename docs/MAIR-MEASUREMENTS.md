# Mair Bell · 04 body constraints and 05 clothing measurements

All coordinates are **local to each native 01 cell** in docs/art-reference/hearth/mair-01, origin at top left. x increases screen right and y down. Bounds below include both end pixels. Neither the six body cells' widths nor their optical axes agree. Add the offset in the table only when indexing a sheet. Angles are painting labels. Use the new 04 cameras for projection. Measurements here do not use any 02 model.

| ID | Nominal yaw | Sheet x offset | Cell w × h | Near anatomy |
|---|---:|---:|---|---|
| body-1 | 0 | 0 | 408 × 724 | right is screen left |
| body-2 | +40 | 408 | 327 × 724 | right is screen left |
| body-3 | +90 | 735 | 331 × 724 | right, facing right |
| body-4 | 180 | 1066 | 346 × 724 | left is screen left |
| body-5 | −90 | 1412 | 354 × 724 | left, facing left |
| body-6 | −40 | 1766 | 406 × 724 | left is screen right |
| rear-1 | +140 | 0 | 543 × 1448 | right is screen right |
| rear-2 | −140 | 543 | 543 × 1448 | left is screen left |

## Measurement method and confidence

Each native row was scanned independently. The measurement uses a grey background estimated from the two 17-pixel reference bands x=5…21 and x=w−22…w−6, interpolates the RGB between them and retains contiguous runs of at least three pixels with max absolute channel difference >18, closing single-pixel gaps. Visual checks covered the original cells, both profile edges and enlarged wrist and hem crops. Interior leather boundaries were located from warmer red-minus-green contrast, actual seams, dark folds and the occlusion order. Outer edges have high confidence, typically ±1–2 px. Individual internal edges are medium confidence, ±2–4 px body or ±4–8 px rear. The short annotations indicate lower confidence due to overlaps. Local swatches can vary widely across one fold. The distinction between an open side slit and a shadowed inset must be judged from multiple views.

## Measured envelope at the four principal angles

These are **outermost bounds**, including a sleeve or hand whenever present. A single interval spans any gaps, so never fill through those gaps automatically. See subsequent tables for torso, arms, apron and exposed wrist separation. The row at 113 can still include the chin and hair in profile.

| y | body-1 front | body-3 right | body-5 left | body-4 back | Dominant edge |
|---:|---|---|---|---|---|
|113|209–256|128–194|134–209|148–190|neck, chin in profile|
|122|199–265|119–174|154–210|144–193|shirt collar and nape|
|136|189–278|114–175|154–214|127–211|knit neckline|
|148|159–303|109–184|143–219|95–243|shoulder slope|
|160|148–315|104–187|138–225|85–253|outer knit shoulder|
|180|139–325|100–195|134–229|76–262|top of upper sleeve|
|202|131–332|97–210|114–231|70–268|front bib and upper arm|
|225|126–338|100–226|106–228|64–274|cloth protrudes beyond bib|
|250|118–344|101–228|101–228|56–281|elbow, hanging cloth|
|270|114–349|103–215|111–225|51–285|sleeve, bib bottom|
|286|112–351|101–217|109–226|51–287|gathered knit, waist belt|
|301|106–357|96–219|107–231|45–293|forearm, high hip|
|319|107–355|93–222|104–235|44–292|rolled cuff top|
|330|105–360|91–222|104–238|42–295|cuff|
|344|108–356|88–221|104–240|49–289|cuff, wrist|
|356|111–351|86–221|105–242|50–285|wrist, hip|
|365|112–349|86–221|105–242|51–284|wrist|
|378|111–350|86–221|105–243|50–285|palm, apron|
|393|109–352|85–221|105–243|48–287|knuckle, apron|
|406|114–347|85–221|104–244|52–283|fingers, apron|
|420|124–337|83–221|105–245|64–270|finger ends and apron|
|435|142–321|82–222|104–247|80–261|apron, long knit|
|453|141–322|80–222|104–248|79–263|apron, long knit|
|475|138–325|77–223|103–250|76–265|apron, long knit|
|497|136–327|77–224|101–252|74–267|apron, long knit|
|510|136–328|77–224|101–250|73–268|long knit flares at rear|
|518|134–330|77–225|100–249|72–269|hem band|
|524|134–330|105–225|100–222|71–270|trousers emerge in profiles|
|528|134–329|105–225|99–222|79–262|apron and leg overlap|

### Exposed anatomy and separated clothing

- Front neck at y113 is x209–256. Its centre is x232.5, not cell centre 204. Back nape at y113 is x148–190 centred 169. Profile y116 has cleared the projecting chin. Its outer span is x125–177 in body-3, x152–204 in body-5. At y119 approximately x131–174 and x154–199 remain skin. Collar begins to cover both sides here. High confidence on outer neck. Low confidence on hidden shoulder sockets.
- Front shirt opening at x196–270 in row 160 narrows to bib x198–267 at 188. Bib straps continue toward the shoulders. Front leather rows below are the portion exposed between button bands, not the hidden lateral chest width. Open knit panels cover additional leather.
- Rear belt y278–295 spans about x106–230 visible across the back. At y270 the two descending straps are approximately x148–162 and 178–194. Strap join near x171 y210. The two studs on the belt are about (153,287), (190,287). The small central overlap opens into a triangular knit gap below the belt.
- Sleeve intervals below are image-left then image-right. At 0° these are anatomical right then left. At 180° the ordering reverses. Where sleeve and knit merge the dark crease is used as their approximate boundary. Dashes indicate a missing second edge or occlusion. The wrist rows are visible skin, not sleeve.

| y | Front arms | Front exposed leather or torso | Back arms | Back body or apron |
|---:|---|---|---|---|
|202|131–165 / 299–332|bib 192–276|70–108 / 230–268|knit and straps ≈108–230|
|225|126–161 / 302–338|bib 192–279 with tools|64–107 / 231–274|knit ≈107–231|
|250|118–159 / 305–344|bib 190–280 with cloth|56–105 / 231–281|knit ≈105–231|
|270|114–156 / 307–349|bib 186–282|51–104 / 232–285|knit ≈104–232|
|286|112–155 / 309–351|apron 182–285|51–102 / 236–287|belt ≈106–230|
|301|106–154 / 309–357|apron 178–288|45–98 / 239–293|apron ≈107–234|
|319|107–151 / 314–355|apron 175–292|44–94 / 243–292|apron ≈101–240|
|330|105–147 / 317–360|apron 172–295|42–88 / 249–295|apron ≈94–242|
|344|108–142 / 321–356|apron 174–298|49–82 / 257–289|apron ≈97–245|
|356|111–133 / 330–351|knit 146–318, leather 171–297|50–69 / 266–285|knit 83–254, leather 91–248|
|365|112–134 / 327–349|knit 145–320, leather 167–297|51–71 / 265–284|knit 82–256, leather 91–252|
|378|111–141 / 321–350|148–314|50–77 / 258–285|85–253|
|393|109–143 / 320–352|147–316|48–79 / 258–287|84–255, right hand close|
|406|114–144 / 319–347|145–317, thumb contact|52–79 / 257–283|83–257, partial|
|420|124–138 / 324–337|143–319|64–76 / 256–270|81–260, partial|

| y | +90 near sleeve or hand | −90 near sleeve or hand | Profile construction |
|---:|---|---|---|
|180|≈127–150 seam apex|≈176–195 seam apex|dropped V shoulder seam, not a joint|
|202|≈109–171|≈162–222|upper knit arm overlays torso|
|225|≈109–170|≈161–222|hanging towel projects forward|
|250|≈110–168|≈161–216|loom ribs begin bunching|
|270|≈106–169|≈159–219|upper fold|
|286|≈112–171|≈158–221|lower fold|
|301|≈116–171|≈159–218|forearm|
|319|≈122–174|≈159–206|turn-up begins|
|330|≈129–176|≈155–201|buff rolled cuff|
|344|≈134–173|≈155–195|cuff partly covers wrist|
|356|148–174|154–180|exposed wrist|
|365|152–177|150–178|wrist|
|378|151–185|144–178|hand widens over side edge|
|393|151–187|141–177|knuckles|
|406|152–187|141–176|fingers|
|420|155–185|145–169|fingers|

Both profiles show the leather starting near y188, at x199–207 in +90 and 122–130 in −90. The bundle of cloth and tools at y208–265 projects approximately 10–17 px past the chest plane. Exclude this bulge from bust and waist estimates. At y286 the visible front leather runs about x200–217 in +90 and x109–128 in −90. The rear edge of the knit is x101 and x226 respectively. At y330 the exposed front strip is x197–222 and x104–132. The open button band and sleeve obscure the rest. The short knit front panels stop near y370 while the long knit back descends to y520–526.

### Lower apron and side openings

Back-centre gap = knit visible between the two leather tails. Profile side edge = rear edge of the forward leather panel, not the rear edge of the whole garment. On Mair's anatomical right (+90), dark trouser fabric or deep side shadow remains visible between the knit and leather. On her left the layers almost meet. The front side pocket hems are near y391, rear patch hems y400. The small worn slash on the front is near (202,466).

| y | Front leather | Back outer | Back-centre gap | +90 knit to / apron from | −90 apron to / knit from |
|---:|---|---|---|---|---|
|344|174–298|97–245|170–179|hand and cuff cover seam|hand and cuff cover seam|
|378|≈154–310|85–253|164–185|hand covers seam|hand covers seam|
|406|≈150–314|83–257|163–190|hand covers seam|hand covers seam|
|435|143–321|80–261|160–192|156 / 171|167 / 168|
|453|141–322|79–263|159–195|155 / 170|170 / 171|
|475|138–325|76–265|159–197|153 / 168|172 / 173|
|497|136–327|74–267|156–201|151 / 167|174 / 175|
|510|136–328|73–268|155–203|150 / 166|176 / 177|
|518|134–330|72–269|155–204, knit ends|149 / 165|177 / 178|

The front hem curves down to y534 near the centre and rises to y528 near the edges. At the back, two separate tails end near y533. The dark knit ends near y517, above the leather. At +90 the last frontal leather row is near y531 and at −90 near y532. The profile bounds after y521 also include trouser fabric, no longer a full-width hem.

## Oblique constraints

Outer columns include all limbs as above. Warm columns are approximate visible bib or apron bounds between the knits. Where a hand overlaps the side below y370, these give the visible span only. The small towel and chest pocket obscure the high bib on the obliques. Rows 113–160 are neck, collar and shoulder only.

| y | body-2 outer | body-2 visible leather | body-6 outer | body-6 visible leather |
|---:|---|---|---|---|
|113|140–205|chin at right|150–197|neck|
|119|139–187|neck|154–206|neck|
|136|124–200|collar|137–225|collar|
|148|108–216|shoulder|113–246|shoulder|
|160|99–227|shoulder|103–257|shoulder|
|180|89–234|straps|96–266|straps|
|202|84–240|171–230|90–274|114–193|
|225|83–247|171–240|85–277|114–193|
|250|79–250|172–230|77–283|114–192|
|270|74–254|169–226|71–286|115–193|
|286|74–260|169–234|70–289|112–200|
|301|77–266|165–240|63–287|103–200|
|319|80–270|162–243|59–284|101–199|
|330|80–274|161–244|56–286|99–206|
|344|84–267|164–249|63–282|97–208|
|356|91–271|157–247|59–270|94–221|
|365|90–272|155–250|58–269|92–223|
|378|91–275|144–251|55–270|91–223|
|393|90–279|144–250|52–270|88–228|
|406|90–276|141–252|56–267|87–227|
|420|89–265|135–250|65–259|86–233|
|435|88–254|130–253|85–259|86–243|
|475|86–256|122–255|81–262|82–247|
|510|86–259|119–256|77–263|79–254|
|518|86–260|117–260|75–263|75–255|

At y330 the near rolled cuff spans x81–127 in body-2 and x240–286 in body-6. The opposing cuff is foreshortened at x252–274 and x56–85. Near wrists at y356 span x95–121 and x246–271. Near knuckles at y393 span about x96–138 and x230–269.

## Native rear obliques

Do not double the front y rows. Crowns here are at ≈32–34, contact soles near y1385, collar starts y218–222, belt y517–548, knuckle y740–750, apron end y976. For an initial row correspondence use the collar, belt and hem directly. The lower hem has about 1.92× the front scale relative to the belt. The rear centre knit gap is displaced screen left in rear-1, right in rear-2. Numbers in brackets denote that gap. Read panels on either side. At the belt the gap closes. A visible gap filled with knit or shadow does not mean exposed skin.

| y | rear-1 outer | rear-1 internal | rear-2 outer | rear-2 internal |
|---:|---|---|---|---|
|223|236–324|skin/collar|226–312|skin/collar|
|232|222–321|knit neck|230–326|knit neck|
|254|208–338|collar roll|210–341|collar roll|
|277|177–360|slope|181–371|slope|
|302|157–383|straps 176–209 / 243–276|161–393|straps 272–307 / 341–378|
|326|142–392|knit|152–405|knit|
|363|130–398|straps 195–251|144–419|straps 298–356|
|387|125–403|join 205–243|138–421|join 305–345|
|411|122–410|204–247|126–428|301–346|
|455|107–420|200–258, cloth at 405–420|116–440|290–342, cloth at 116–136|
|484|103–418|200–223 / 234–264|118–446|285–312 / 327–349|
|515|95–426|200–221 / 238–267|110–450|277–308 / 330–340|
|532|94–430|belt 175–320|113–454|belt 209–367|
|549|87–431|178–323|101–453|209–364|
|569|86–436|166–329 [222–226]|102–462|201–376 [320–322]|
|591|79–443|159–342 [216–226]|93–460|198–388 [322–327]|
|610|74–449|147–349 [211–225]|85–467|190–395 [325–333]|
|630|81–444|147–352 [215–218]|88–464|190–398 [326–331]|
|650|87–444|142–358 [208–220]|91–452|185–400 [328–337]|
|690|82–454|137–355 [201–224]|81–455|185–406 [325–343]|
|730|79–468|133–364 [196–228]|67–457|178–409 [317–352]|
|771|85–469|126–373 [191–229]|66–450|172–416 [322–358]|
|810|124–433|124–378 [190–232]|96–419|169–419 [320–364]|
|865|122–417|≈116–382 [185–238]|113–426|166–426 [316–363]|
|910|109–421|109–389 [186–240]|111–432|162–432 [320–369]|
|950|103–424|103–391 [185–242]|109–440|157–440 [318–377]|
|960|101–425|101–391 [179–249]|109–442|157–442 [312–376]|
|968|107–427|last folded edges|108–433|last folded edges|

The split is tight at its top. Internal gap estimates between 569 and 650 can include a seam or part of the dark shadow. The visible leather boundary around x115 in rear-1 at y865 is worn pale grey and the grey-background estimate erodes its outer few pixels. Follow adjacent rows. Near patch topstitch rows run near y605–622 and bottom near y742–748. Rear-1 belt fastener centres ≈(203,532),(256,532), rear-2 ≈(290,532),(341,532). The near sleeve hides part of the belt at x>320 in rear-1 and x<209 in rear-2. The crosspiece is a stitched leather rectangle, near y370–404, no metal glare. Both near cuffs roll diagonally up toward their outside.

### Hands in the rear paintings

Sides here are anatomical. All four detections have 21 points and plausible anatomical labels. A detector estimate is not necessarily a visible digit. Bounds are x at y in the same native cell. Merged intervals are approximated from the local skin boundary. The far thumbs meet or disappear behind the apron edge. The near hands show the dorsum, with the thumb turning away behind the fingers. Both near thumbs are especially unreliable detector targets.

| y | rear-1 left, far | rear-1 right, near | rear-2 left, near | rear-2 right, far |
|---:|---|---|---|---|
|610|74–144 cuff|388–449 cuff|85–148 cuff|399–467 cuff|
|630|81–145 cuff|373–444 cuff|88–160 cuff|400–464 cuff|
|650|87–125|≈404–444|≈91–134|414–452|
|668|83–119|≈412–450|≈85–124|418–455|
|690|82–118|417–454|81–117|418–455|
|704|81–125|416–458|77–118|411–456|
|730|79–130|419–468|67–115|≈410–457|
|752|80–110 + 117–131|420–470|64–113|≈415–418 + 425–455|
|771|85–111, thumb at 126|422–469|66–110|424–450|
|790|97–120|≈416–459|≈73–118|≈416–438|
|810|ended|427–433|96–105|ended|

| Cell/side | Detector wrist | Detector tips, thumb to little | Independent visible check |
|---|---|---|---|
| rear-1 left |105,689|125,766 / 118,797 / 118,803 / 115,796 / 113,783|Thumb descends near x126 to y770 against apron. Lowest end about (122,808). The long tips overlap in projection.|
| rear-1 right |441,702|452,770 / 443,805 / 434,807 / 425,803 / 418,790|Wrist silhouette midpoint (436,690). Lowest clear end ≈(431,810), little finger points inward to ≈(417,791). Thumb hidden.|
| rear-2 left |93,692|79,762 / 83,800 / 91,801 / 99,797 / 107,784|Wrist midpoint (99,690). Lowest visible point ≈(103,812), offset +12,+11 from the middle estimate. Inner curled tip reaches x116 around y790. Thumb hidden.|
| rear-2 right |435,691|416,764 / 420,794 / 419,800 / 420,796 / 423,782|Wrist midpoint (437,690). Thumb partly behind apron at x415 and tip cluster also meets apron. Lowest near (419,804) is weak. Avoid forcing several tips through leather to match a repeated x. |

## Fit guidance for 04 and 05

- Use neck and exposed skin rows directly. At roughly 0.404 px per nominal fit mm, the front wrist widths 22–23 px are about 54–57 mm in fit space. The adjacent cuff widths 42–44 px are about 104–109 mm. The excess belongs to rolled cloth, folds, clearance and foreshortening. Do not scale the forearm to the cuff.
- The shoulder and upper arm are hidden under a thick ribbed layer, with a dropped seam. The full front y180 span 187 px and back span 187 px are outer constraints. Use the observed neck slope and arm paths to constrain the underlying body conservatively. Avoid using the sleeve-to-sleeve width as the torso.
- The back waist in row 286 gives about 125 px of leather between sleeves. With the knit and belt covering the torso, this is a softened constraint on the dressed width. The separately visible front leather width about 104 px at that height is truncated by the open knit panels.
- At y365, front centre width 176 px and back centre 175 px include the jacket vents. Near y378 these decrease as the short knit edges end. At y435–518 the front leather increases from 180 to 197 px with a matching separation of the back tails. This is hanging cloth beyond the pelvis. Do not swell the thighs or widen the stance to fill the lower apron.
- Keep the V of leather straps, horizontal waist strap, two separate hanging back panels, long knit layer below, two rolled cuffs, chest tools and draped cloth as distinct construction features. The irregular lower apron is asymmetrical in the profiles. its apparent width is sensitive to the gap between the knit and the front panel.
