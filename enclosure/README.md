# Veetr Air enclosure with external antenna

This hinged PETG enclosure fits the [Veetr Air PCB](../pcb/). The display mounts to the base so its cable stays clear of the hinge.

## Print and assembly

1. Print [Air-SMA-test.stl](Air-SMA-test.stl) first. It includes samples of the base, lid, one complete hinge, cable exits and antenna wall. Use the same orientation and slicer settings as the full print. Check clearances, bridging and the bulkhead fitting.
2. Print [Air-SMA-full.stl](Air-SMA-full.stl) for the open enclosure with a print-in-place hinge and two display rails. Allow about 248 × 189 mm without a brim. The [shell alone](Air-SMA-flat.stl) needs 248 × 136 mm. The [left](support-L.stl) and [right](support-R.stl) rails are also available separately.
3. Before assembly, remove only the knockouts you need. Four 1 × 0.8 mm bridges hold each cover. The side exits have two bridges in each half. Deburr the openings. The small slots between LAN and SERV accept a cable tie.
4. Install the CR1220 in J6 on the unpowered board before mounting the display. The display partly covers the holder. For service, disconnect power and lift the display clear first. Check clip engagement and removal on a physical sample before production.
5. Dry-fit the display rails before attaching them to the base posts. Route the display cable away from the hinge and check for pinched wires as the lid closes.

## Print-in-place hinges

The hinges and opposite snap latches share the same centre lines, 23 mm from each end. Each lid knuckle has two tapered pins captured in matching sockets in the base. The axial gap between knuckles is 0.5 mm. No separate filament pin is required. Check that the joints move freely on the test print before printing the full case.

![Longitudinal section of the tapered pins and sockets](hinge.svg)

## Lid marking

The sailboat follows the [Veetr icon](../public/favicon.svg) with a wider mast gap and a single wake for printing. The logo and `air.veetr.org` are recessed 0.6 mm into the lid below the display, leaving 1.6 mm of material. Check the lettering on the test print before printing the full enclosure. The [letter outlines](air.veetr.org.json) use [Lato Bold](../firmware/Lato-OFL.txt).

## Cable routing

The 40 mm space in front of the PCB accommodates USB-C, RJ45 and SERV. The default route uses compact right-angle plugs through the base toward the wall. Check plug dimensions, access to the RJ45 latch and clearance behind the enclosure. Straight cables can exit through the side wall. Choose the route for each cable independently.

The 2 mm wall has a 6.6 mm hole for a panel-mounted SMA connector. Choose the coaxial pigtail and antenna separately. Check the module connector, cable length, bend radius, SMA type and antenna specifications. The model leaves 8.75 mm between the edge of the board connector and the bulkhead body along the cable axis. Allow for cable slack and nut tolerances in the physical build. Verify RF performance of the complete assembly after changing antennas.

## Regenerate the models

Run `python3 case.py` from this directory with NumPy and manifold3d installed. The generator checks STL meshes, nominal component envelopes, cable exits and lid travel in 1° increments with the latches released. Verify the fit on a physical print.

## Bottom antenna and magnetic mounting prototype

Run `python3 case.py --bottom` to generate this variant. The original upper SMA files remain available. Print PETG in the supplied orientation, starting with 0.2 mm layers. Inspect bridges in the slicer, keep the moving hinge clear of supports and allow for bed margins.

- [Fit coupon](Air-Bottom-test.stl) (61 × 38 mm) contains a rear pocket and the lower antenna tray with a scored SMA opening.
- [Complete print](Air-Bottom-full.stl) (248 × 189 mm) includes both display rails.
- [Shell](Air-Bottom-flat.stl) (248 × 136 mm) uses the screw-mounted [left](Air-Magnetic-support-L.stl) and [right](Air-Magnetic-support-R.stl) rails.

Use one antenna. Bond a flat antenna up to 25 × 12 × 2 mm in the bottom right tray with the lead exiting on the right, or cut through the remaining 0.4 mm skin around the 6.6 mm bottom SMA opening before assembly. Deburr and check the bulkhead nut. Route the lead along the top then down the right side, below the display harness. The nominal external cable path is 224 mm. Check slack, actual plug geometry and minimum bend radius before selecting a cable. Test reception on the installed unit with all cables connected.

Align the bottom 40 mm below the metal panel. Four rear pockets are 15.6 mm in diameter and 2.6 mm deep for 15 × 3 mm discs including coating. Test fit and bridge sag on the coupon. Secure magnets with a compatible structural adhesive after printing. Keep loose magnets away from children. Test sliding and peeling on the actual panel with the full load and cable pull before relying on this mount. Use adhesive pads on the flat rear areas without magnets if needed. No physical load or RF tests have been performed.

## Magnetic lid and screw-mounted PCB prototype

Run `python3 case.py --magnetic`. Start with [the fit coupon](Air-Magnetic-test.stl), then print [the complete assembly](Air-Magnetic-full.stl) or [the shell](Air-Magnetic-flat.stl) and the screw-mounted [left](Air-Magnetic-support-L.stl) and [right](Air-Magnetic-support-R.stl) rails. This variant keeps the four rear magnets and the bottom antenna options above. Route the coax around the lid magnet post on the PCB side (nominal external route 231 mm).

- Bond one 6 × 2 mm disc magnet into the right edge of the base (Ø6.4 × 2.1 mm pocket) and a magnetic zinc-plated steel DIN 125A M3 washer (3.2 × 7 × 0.5 mm) into the lid (Ø7.5 × 0.6 mm pocket). Keep both faces flush or slightly recessed. Test closure force with the coupon before bonding. Check the lid opens without pulling the case off the panel.
- Before fitting electronics, finish the four blind pilots to Ø2.1 mm if needed and tap M2.5 × 0.45 using a bottoming tap. Limit depth to 6 mm. Clear chips and test on the extra post first. Fit the PCB with four M2.5 × 6 mm pan head screws (head up to Ø5 × 2.6 mm) before the display rails. Tighten gently into PETG. Check actual component clearance and electrical isolation.

Both magnetic variants use screw-mounted rails. Install the main board first. Use four M2 × 8 mm screws for the rail ends (Ø1.6 mm pilots, tap M2), then four M1.6 × 6 mm screws with heads up to Ø3.3 × 1.6 mm for the [Waveshare display](https://www.waveshare.com/img/devkit/LCD/2.9inch-e-Paper-Module/2.9inch-e-Paper-Module-details-size.jpg) (Ø1.3 mm pilots, tap M1.6). Check the actual PCB thickness, clearances to the glass and screw lengths on the sample before tightening. The CAD assumes 1.6 mm exposed PCB corners. Avoid loading the glass.

## Filament hinge option

Run `python3 case.py --filament` for the same magnetic closure and mounts with two straight hinge pins. [Fit coupon](Air-Filament-test.stl) · [Full assembly](Air-Filament-full.stl) · [Shell](Air-Filament-flat.stl). Keep the print flat. Slide a straight 1.75 mm filament segment through each aligned hinge (2.1 mm nominal bore, 22.7 mm hinge length). Start with two 25 mm pieces. Check movement, trim and secure each pin to one fixed outer lug only, keeping adhesive clear of the rotating joint. Confirm retention and fit before wall mounting.

## Adjustable magnetic closure

Run `python3 case.py --adjustable`. [Full plate](Air-Adjustable-full.stl) includes the shell, screw-mounted display rails, carrier and four spacers. [Fit coupon](Air-Adjustable-test.stl) · [Carrier and spacers](Air-Adjustable-adjuster.stl) · [Extra spacers](Air-Adjustable-shims.stl). Use the filament hinge and screw mounting instructions above. Print spacers flat in two 0.2 mm layers. Inspect the slicer preview and measure their thickness.

Use five coated 15 × 3 mm discs in total. Bond the fifth magnet into the Ø15.6 × 3.1 mm base pocket and the steel M3 washer onto the carrier's central locating pin. Keep the glue line thin and secure both parts before testing. Tap the two blind pilots in the lid M2 to accommodate 6 mm engagement. Mount the carrier with two nonmagnetic M2 × 8 mm screws (heads up to Ø4 × 2 mm), washer facing the magnet. Place 0–4 loose spacers between carrier and lid. Keep them free of glue. Each spacer reduces the nominal face gap by 0.4 mm, from 1.8 mm down to 0.2 mm. Start without spacers. With power off, add one at a time until the lid holds and opens easily on the actual panel. Stop if hardware touches or the case shifts. Check cable clearance around the magnet post. Force, tolerances and retention require physical testing.

## Four magnets total — shared rear mount and lid catch (current prototype)

Run `python3 case.py --four`. Use the [complete plate](Air-Four-full.stl) or [sample](Air-Four-test.stl). [Carrier and spacers](Air-Four-adjuster.stl) · [spare spacers](Air-Four-shims.stl). Do not mix the shorter five-magnet carrier with this shell.

All four 15 × 3 mm discs mount from the rear. The lower right one also attracts the lid washer through an 11.2 mm opening in the retaining shoulder. Bond the rim securely, keeping the centre clean. There is no fifth magnet. Use the same M3 washer, two nonmagnetic M2 × 8 screws and 0–4 spacers described above on the longer carrier. Start with no spacers and check retention with the enclosure mounted on the actual steel panel. Test lid release, mounting stability and magnet retention separately before use. The printed shoulder and adhesive thickness affect the final gap.

## Six internal sockets and internal SMA — latest prototype

Run `python3 case.py --six`. [Full plate](Air-Six-full.stl) · [socket and split ring test](Air-Six-socket.stl) · [fit sample](Air-Six-test.stl). Use only matching Air-Six parts. Start with four nickel-plated 15 × 3 mm discs at the upper and lower ends of the side banks. The middle socket on each side is optional. The upper left socket is inset to clear the PCB mounting post. No pocket overlaps J4 in plan view. Check Ethernet operation under load with and without magnets on the actual panel. Insert from inside before mounting the PCB, behind a 0.4 mm floor. Fit one split ring into each occupied socket groove. Test compression and retention on the coupon first. Do not mount with loose magnets. The lower right magnet also closes the lid. Use the same washer and spacers as the four-magnet model. Test slip and lid pull on the actual panel.

Install a bulkhead SMA in the lower right internal 2 mm web (Ø6.6 mm hole), thread facing down. The prototype allows a short antenna projecting up to 31 mm from the web including fitting, Ø10 mm max. Alternatively use a flexible extension beside SERV through the enlarged exit. Verify actual cable bend radius, nut access and RF reception before use. The nominal pigtail path is 188 mm.

For the guided lid, print the [corner pair](Air-Six-corner.stl) first. Align the curved outlines and bring the two seam faces together. Two internal ribs per corner extend 2.2 mm above the base and taper at 45° over the last 1.2 mm. Nominal clearance at each wall is 0.25 mm. Check the fit with the intended PETG profile before printing the complete plate. The ribs guide alignment only. The magnet retains the lid.

### Air-Six pairing button

The full plate generated by `--six` now has an 11 mm flush round pad, a 6 mm spring neck and a travel stop. Print the lid face down as laid out. Leave the slot and the 0.8 mm gap below the stop bridge free of supports. Check that the bridge has not fused to the button before fitting the electronics. With power off, verify free return, no preload and a tactile click without forcing the switch. The nominal 0.4 mm initial clearance and the motion check use the SW2 envelope and a rigid pivot approximation. Actual flexure, switch travel and print tolerances require physical testing.

### Air-Six single screw specification

Use 14 identical A2 M1.6 × 6 mm DIN 912 socket screws (head Ø3 × 1.6 mm, 1.5 mm hex). Four secure the main PCB, four secure the rails, four secure the display and two secure the adjustable carrier. Use four Ø4 mm OD, 0.3 mm thick M1.6 flat washers under the main PCB screw heads only. Centre the PCB and check copper clearance. The M3 steel washer on the magnet carrier remains the latch target. Check the carrier screws for magnetic attraction before assembly.

Chase the printed Ø1.3 mm pilots and tap M1.6 × 0.35 before assembly. Keep the main PCB holes blind (6 mm maximum depth). Try the sample post first and start each screw by hand. The shortest nominal engagement is 2.4 mm at four shims. Test retention and avoid overtightening in PETG. Use the complete matching plate, including the updated supports, shims and carrier. Earlier screw sizes apply only to earlier variants.

### Hex key storage

Use a short 1.5 mm L-key (nominal 45 × 14 mm). With power disconnected and the lid open, thread the long arm through both loops above the display with the short arm pointing away from the lid. Rotate the short arm into the spring clip. Reverse to remove. Keep supports out of the loops and clip. Before installing electronics, test repeated insertion and removal and shake the detached lid over a soft surface. Do not store a loose key inside the unit. The model checks the clearance envelope and lid sweep. Clip retention, service life and fit of the chosen key require a physical test.

## Air-Clip prototype — four screws on the main board only

Run `python3 case.py --clip`. Use the [complete matching plate](Air-Clip-full.stl). This variant retains the six magnet pockets, spring rings, antenna mount, pairing button, guides and optional 1.5 mm key holder from Air-Six. Check the actual screw drive before choosing the key.

1. Print the [pilot gauge](Air-Clip-test.stl) first. From the marked end the nominal holes are 1.9, 2.0, 2.1, 2.2 and 2.3 mm. Try a screw with a 1.6 mm spacer, starting with the largest hole. The enclosure assumes a 2.1 mm pilot. Test for splitting, stripping and retention. Do not tap these holes. Use four 2.6 × 6 mm plastic screws only if the threads pass freely through the actual 2.7 mm PCB holes and the heads clear the hardware (model envelope Ø5 × 2.6 mm). Do not enlarge the board holes.
2. With the board installed, press the supports over their locating pins between the base catches. The long edges with the offset feet face the side walls. Align the display PCB with the two diagonal pins and ease the clips apart to seat it vertically. Only contact the exposed PCB corners. Check with a dummy board before fitting the glass display. Release the hooks before lifting the module.
3. Match a [cassette and back](Air-Clip-adjuster.stl) by dot count. Place one steel M3 washer (3.2 × 7 × 0.5 mm) in the large opening followed by the printed disc, flat side toward the washer. Keep the back against the lid pedestal and slide the cassette from the display end toward the cable end while holding the side catch clear. Release behind the flange. Start with one dot. More dots move the washer closer to the magnet. Nominal steel-to-magnet clearances with the washer seated against the lip are 2.6, 2.2, 1.8, 1.4 and 1.0 mm. Only one pair is installed at a time.
4. Verify the latch holds during repeated lid operation and no parts can escape before fitting electronics. If the steel washer is attracted too weakly or the cassette releases, do not rely on the latch. Snap forces, magnet strength, actual screw fit and plastic fatigue are unverified.

## RC3 and Waveshare 12956 fit gauges

Run `python3 case.py --clip --mock`. [One separate plate](Air-Clip-Mock-Set.stl) includes the [RC3 gauge](Air-Clip-Mock-PCB.stl), [display front](Air-Clip-Mock-Display.stl) and [rear clearance gauge](Air-Clip-Mock-Back.stl). Print at 100% in the supplied orientation. These are mechanical samples with simplified component envelopes. They do not model solder tails, flexible cable routing, real switch travel, glass strength or electrical operation.

- The 84 × 75 × 1.6 mm board follows the KiCad Edge.Cuts and four nominal Ø2.7 mm holes. The connector edge is 2 mm closer to the lower mounting holes than in the old enclosure clearance model. Install connectors toward the cable bay. Test screw passage without forcing the printed holes. Repeat on the real PCB before assembly.
- Snap in the rails. Test the screen front with the larger inactive margin on the left. The recessed line outlines the active area. Check the lid window without forcing the solid simulated switches.
- Use two straight 4 mm offcuts of 1.75 mm filament in the blind holes to align the back with the front, flat faces together. The thicker connector block projects to the right, and the ribbon envelope is on the left. Hold the parts together while inserting, the pins only locate them. Check for interference, then remove all dummy parts before fitting real hardware.
- [Manufacturer outline drawing](https://www.waveshare.com/img/devkit/LCD/2.9inch-e-Paper-Module/2.9inch-e-Paper-Module-details-size.jpg). Carrier and glass thicknesses, connector volume and screen offset use the enclosure's provisional dimensions.

### Air-Clip cable exits

The rear knockouts for right-angle plugs retain a 1.5 mm divider between USB and LAN. The side exits are open-top U knockouts in the base only, with an uninterrupted lid. Cut the four tabs per opening and deburr before laying the cables in from above. The slots are 7 mm wide for USB, 9 mm for LAN and 12 mm for SERV plus optional coax. The nominal cable checks use 5, 7 and 6 mm jackets respectively with 2.5 mm coax. Check your rigid plug boots, cable bends and the closing lid before use. [Cable fit sample](Air-Clip-Mock-Exits.stl).

Install the main PCB before clipping in the two rails. The 78.9 mm gap between installed rails is narrower than the 84 mm PCB. Base clips hold the rails, and the rail clips hold the display.

Three pairs of 2 × 5 mm tie slots sit left of USB, between LAN and SERV, and right of SERV. Thread the ties before mounting the enclosure. The model checks a 3.6 × 1.2 mm strap with its loop below 7 mm from the outside of the back panel. Keep the locking head and wires clear of the antenna, particularly at the right pair. Verify actual strain relief and cable bends with the selected plugs.

## Interactive RC3 preview

The landing page shows the newer Air Clip prototype with the internal antenna holder.
Run `python3 case.py --clip --viewer` from this directory with NumPy and manifold3d
installed to regenerate the print files and `../public/build/air-clip.glb`.
The viewer uses the assembled coordinates, moves the lid around the hinge and
separates the parts for inspection. Electronic components are simplified and
the display uses sample data. Use the mechanical files for fit checks.
