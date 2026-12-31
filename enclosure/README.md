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
