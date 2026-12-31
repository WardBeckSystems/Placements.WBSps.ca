# MIDI 2.0 profile: Placements.WBSps.ca

Draft, under the development manufacturer identifier 7D. Written by `midi2_profiles.py` of the site building tools; do not edit by hand.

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

Profile `7D 00 00 05 01`. Resources: ResourceList, DeviceInfo, X-State, X-ParameterList, X-Blocks.

The order is that of every control protocol of the Tap: the inputs, then the named parameters, then bare numbered controls.

### Inputs (source connected, signal state, level)

| Parameter | Kind |
|---|---|
| `inputs/stage/posN-read-N/source` | text |
| `inputs/stage/posN-read-N/state` | enum |
| `inputs/stage/posN-read-N/level_db` | number |

### Parameters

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

An input reads `null` when nothing is connected, `connected` when the Tap does not measure it, `silent` or `active` when it does. A level is given only while the state is `active`.

## venues (bucket CONTROL, 19)

Profile `7D 00 00 13 01`. Resources: ResourceList, DeviceInfo, X-State, X-ParameterList, X-Blocks.

The order is that of every control protocol of the Tap: the inputs, then the named parameters, then bare numbered controls.

### Inputs (source connected, signal state, level)

| Parameter | Kind |
|---|---|
| `inputs/venues/arena-zone-N-read-N/source` | text |
| `inputs/venues/arena-zone-N-read-N/state` | enum |
| `inputs/venues/arena-zone-N-read-N/level_db` | number |
| `inputs/venues/audience-zone-N-read-N/source` | text |
| `inputs/venues/audience-zone-N-read-N/state` | enum |
| `inputs/venues/audience-zone-N-read-N/level_db` | number |
| `inputs/venues/bobsleigh-zone-N-read-N/source` | text |
| `inputs/venues/bobsleigh-zone-N-read-N/state` | enum |
| `inputs/venues/bobsleigh-zone-N-read-N/level_db` | number |
| `inputs/venues/boxing-zone-N-read-N/source` | text |
| `inputs/venues/boxing-zone-N-read-N/state` | enum |
| `inputs/venues/boxing-zone-N-read-N/level_db` | number |
| `inputs/venues/concerthall-zone-N-read-N/source` | text |
| `inputs/venues/concerthall-zone-N-read-N/state` | enum |
| `inputs/venues/concerthall-zone-N-read-N/level_db` | number |
| `inputs/venues/gathering-zone-N-read-N/source` | text |
| `inputs/venues/gathering-zone-N-read-N/state` | enum |
| `inputs/venues/gathering-zone-N-read-N/level_db` | number |
| `inputs/venues/hockey-zone-N-read-N/source` | text |
| `inputs/venues/hockey-zone-N-read-N/state` | enum |
| `inputs/venues/hockey-zone-N-read-N/level_db` | number |
| `inputs/venues/openfield-zone-N-read-N/source` | text |
| `inputs/venues/openfield-zone-N-read-N/state` | enum |
| `inputs/venues/openfield-zone-N-read-N/level_db` | number |
| `inputs/venues/pingpong-zone-N-read-N/source` | text |
| `inputs/venues/pingpong-zone-N-read-N/state` | enum |
| `inputs/venues/pingpong-zone-N-read-N/level_db` | number |
| `inputs/venues/places-zone-N-read-N/source` | text |
| `inputs/venues/places-zone-N-read-N/state` | enum |
| `inputs/venues/places-zone-N-read-N/level_db` | number |
| `inputs/venues/sports-zone-N-read-N/source` | text |
| `inputs/venues/sports-zone-N-read-N/state` | enum |
| `inputs/venues/sports-zone-N-read-N/level_db` | number |
| `inputs/venues/stadium-zone-N-read-N/source` | text |
| `inputs/venues/stadium-zone-N-read-N/state` | enum |
| `inputs/venues/stadium-zone-N-read-N/level_db` | number |
| `inputs/venues/studio-zone-N-read-N/source` | text |
| `inputs/venues/studio-zone-N-read-N/state` | enum |
| `inputs/venues/studio-zone-N-read-N/level_db` | number |
| `inputs/venues/swimming-zone-N-read-N/source` | text |
| `inputs/venues/swimming-zone-N-read-N/state` | enum |
| `inputs/venues/swimming-zone-N-read-N/level_db` | number |
| `inputs/venues/tennis-zone-N-read-N/source` | text |
| `inputs/venues/tennis-zone-N-read-N/state` | enum |
| `inputs/venues/tennis-zone-N-read-N/level_db` | number |

### Parameters

The device publishes no named parameter.

An input reads `null` when nothing is connected, `connected` when the Tap does not measure it, `silent` or `active` when it does. A level is given only while the state is `active`.
