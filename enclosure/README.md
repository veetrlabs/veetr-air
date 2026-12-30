# Veetr Air enclosure with external antenna

This hinged PETG enclosure fits the [Veetr Air PCB](../pcb/). The display mounts to the base so its cable stays clear of the hinge.

## Print and assembly

1. Print [Air-SMA-test.stl](Air-SMA-test.stl) first. It includes samples of the base, lid, cable exits and antenna wall. Use the same orientation and slicer settings as the full print. Check clearances, bridging and the bulkhead fitting.
2. Print [Air-SMA-full.stl](Air-SMA-full.stl) for the open enclosure with a print-in-place hinge and two display rails. Allow about 248 × 203 mm without a brim. The [shell alone](Air-SMA-flat.stl) needs 248 × 150 mm. The [left](support-L.stl) and [right](support-R.stl) rails are also available separately.
3. Before assembly, remove only the knockouts you need. Four 1 × 0.8 mm bridges hold each cover. The side exits have two bridges in each half. Deburr the openings. The small slots between LAN and SERV accept a cable tie.
4. Dry-fit the display rails before attaching them to the base posts. Route the display cable away from the hinge and check for pinched wires as the lid closes.

## Cable routing

The 40 mm space in front of the PCB accommodates USB-C, RJ45 and SERV. The default route uses compact right-angle plugs through the base toward the wall. Check plug dimensions, access to the RJ45 latch and clearance behind the enclosure. Straight cables can exit through the side wall. Choose the route for each cable independently.

The 2 mm wall has a 6.6 mm hole for a panel-mounted SMA connector. Choose the coaxial pigtail and antenna separately. Check the module connector, cable length, bend radius, SMA type and antenna specifications. Allow for cable slack and nut tolerances in the physical build. Verify RF performance of the complete assembly after changing antennas.

## Regenerate the models

Run `python3 case.py` from this directory with NumPy and manifold3d installed. The generator checks STL meshes, nominal component envelopes, cable exits and lid travel in 1° increments with the latches released. Verify the fit on a physical print.
