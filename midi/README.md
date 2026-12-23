# MIDI 2.0 profile: Placements.WBSps.ca

Draft, under the development manufacturer identifier 7D. Written by `tools/midi2_profiles.py`; do not edit by hand.

## Profile messages (universal System Exclusive sub-ID 2)

| Sub-ID | Message |
|---|---|
| `20` | Profile Inquiry |
| `21` | Reply to Profile Inquiry |
| `22` | Set Profile On |
| `23` | Set Profile Off |
| `24` | Profile Enabled Report |
| `25` | Profile Disabled Report |

## stage (bucket PLACEMENT, 5)

Profile `7D 00 00 05 01`. Resources: ResourceList, DeviceInfo, State.

| Parameter | Kind |
|---|---|
| `stage/N/input` | text |
| `stage/N/level` | number |
| `stage/N/on` | bool |
| `stage/N/x` | number |
| `stage/N/y` | number |
| `stage/N/z` | number |
| `stage/master/N/format` | enum |
| `stage/master/N/level` | number |

## venues (bucket CONTROL, 19)

Profile `7D 00 00 13 01`. Resources: ResourceList, DeviceInfo, State.

| Parameter | Kind |
|---|---|
| none published | |
