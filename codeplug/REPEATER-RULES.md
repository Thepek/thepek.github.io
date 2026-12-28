# Repeater programming rules

* The two stored frequencies are from the handheld's perspective: repeater output → radio RX; repeater input → radio TX. ETCC API `tx` is the repeater output, `rx` is its input. Match the station and corroborate the pair; never assume that the higher frequency is the output. A contradictory API pair stays receive-only unless the station settings are corroborated or verified manually. Shift is **radio TX minus radio RX**; never use it to overwrite a station's verified pair.
* Use the station's declared FM bandwidth and access settings. CTCSS access tone is encoded on TX only. Do not copy it into the RX tone filter. A declared 1750 Hz access burst is a separate flag. An empty or unrecognised tone is not confirmation of carrier access; an explicit zero is distinct.
* For digital channels, a verified RF pair does not establish access or routing parameters. Do not invent DMR Colour Code, slot or talkgroup.
* Run `node --test codeplug/repeater.test.mjs` before publishing changes to the channel rules. The regression test exercises both BIN profiles, independently reads them back, and checks that frequencies, tone, shift and RX-only locks survive the export. It does not test on-air operation.

References: [RSGB band plans](https://rsgb.services/public/bandplans/) and [ETCC repeater access](https://ukrepeater.net/access.html).
