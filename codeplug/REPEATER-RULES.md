# CodeplugFoundry channel policy

- Exported Airband airport and ACC channels are AM and receive-only.
- Every other exported channel is RX/TX. A candidate without verified TX settings or with a setup not supported by the selected profile is listed as omitted. The preview, CSV and BIN use the same exported rows.
- For repeaters, the station output is handheld RX; the station input is handheld TX. Shift is handheld TX minus RX. ETCC names its frequency fields from the station side. Don't infer direction from frequency order alone. CTCSS access is TX only; a documented 1750 Hz burst is separate. Zero tone and an unknown tone are distinct. Don't guess digital routing, CC, slots or groups.
- Marine is a subset of UK/INT voice channels, from the ship's perspective. Ship TX uses the ship frequency, RX the coast frequency on duplex channels. No coast-side TX or DSC/AIS in this profile. PMR446 export is 16 analogue simplex entries. These presets do not confer authority or certify equipment.
- Test: `node --test codeplug/repeater.test.mjs`. It checks both BIN profiles and CSV, frequencies, offsets, CTCSS, omission behavior and the Airband exception. It is not an over-the-air test.

References: [RSGB band plans](https://rsgb.services/public/bandplans/), [ETCC repeater access](https://ukrepeater.net/access.html), [Ofcom ship radio](https://www.ofcom.org.uk/siteassets/resources/documents/manage-your-licence/ships/ship-radio-licences-guidance-notes-for-licensing.pdf#page=17).
