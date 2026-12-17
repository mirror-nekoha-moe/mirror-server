<a name="top"></a>
# mirror.nekoha.moe v3.3.0

REST API documentation for mirror.nekoha.moe

# Table of contents

- [Archive](#Archive)
  - [Download a monthly archive](#Download-a-monthly-archive)
  - [Download a yearly archive](#Download-a-yearly-archive)
  - [Get a yearly archive torrent file](#Get-a-yearly-archive-torrent-file)
  - [Get monthly archives](#Get-monthly-archives)
  - [Get yearly archives](#Get-yearly-archives)
- [Beatmap](#Beatmap)
  - [Get beatmap metadata](#Get-beatmap-metadata)
  - [Get beatmap metadata by checksum](#Get-beatmap-metadata-by-checksum)
- [Beatmapset](#Beatmapset)
  - [Get .osz file size for a beatmapset](#Get-.osz-file-size-for-a-beatmapset)
  - [Get all beatmapset .osz file sizes](#Get-all-beatmapset-.osz-file-sizes)
  - [Get beatmapset metadata](#Get-beatmapset-metadata)
  - [Search beatmapsets](#Search-beatmapsets)
- [Events](#Events)
  - [Beatmapset events (WebSocket)](#Beatmapset-events-(WebSocket))
  - [osu! events (WebSocket)](#osu!-events-(WebSocket))
  - [osu! scores (WebSocket)](#osu!-scores-(WebSocket))
- [File](#File)
  - [Download a beatmapset (.osz file)](#Download-a-beatmapset-(.osz-file))
  - [Download a beatmapset by beatmap ID](#Download-a-beatmapset-by-beatmap-ID)
  - [Download several beatmapsets as one zip](#Download-several-beatmapsets-as-one-zip)
  - [Get .osu file for a beatmap](#Get-.osu-file-for-a-beatmap)
  - [Get .osz archive contents](#Get-.osz-archive-contents)
- [Media](#Media)
  - [Get the audio preview](#Get-the-audio-preview)
  - [Get the full song](#Get-the-full-song)
- [Stats](#Stats)
  - [Get all time data served](#Get-all-time-data-served)
  - [Get beatmap mirror statistics](#Get-beatmap-mirror-statistics)
  - [Get daily API request statistics](#Get-daily-API-request-statistics)
  - [Get daily download statistics](#Get-daily-download-statistics)
  - [Get live API requests per second](#Get-live-API-requests-per-second)
  - [Get osu! API call statistics (last 6 hours, per minute)](#Get-osu!-API-call-statistics-(last-6-hours,-per-minute))

___


# <a name='Archive'></a> Archive

## <a name='Download-a-monthly-archive'></a> Download a monthly archive
[Back to top](#top)

<p>Streams the zip. Downloads can be paused and resumed.</p>

```
GET /api/archive/:year/:month/:mode
```

### Parameters - `Parameter`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| year | `String` | <p>Year (YYYY)</p> |
| month | `String` | <p>Month (MM)</p> |
| mode | `String` | <p>std, taiko, catch or mania</p> |

### Examples

Example usage:

```curl
curl -OJ https://mirror.nekoha.moe/api/archive/2015/05/std
```

### Success response

#### Success response - `Success 200`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| .zip | `File` | <p>The archive (application/zip)</p> |

### Error response

#### Error response - `Error 4xx`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| 400 |  | <p>Invalid year, month or mode</p> |
| 404 |  | <p>Archive not found</p> |
| 500 |  | <p>Internal server error</p> |

## <a name='Download-a-yearly-archive'></a> Download a yearly archive
[Back to top](#top)

<p>Streams the zip. Downloads can be paused and resumed.</p>

```
GET /api/archive/:year/:mode
```

### Parameters - `Parameter`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| year | `String` | <p>Year (YYYY)</p> |
| mode | `String` | <p>std, taiko, catch or mania</p> |

### Examples

Example usage:

```curl
curl -OJ https://mirror.nekoha.moe/api/archive/2015/std
```

### Success response

#### Success response - `Success 200`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| .zip | `File` | <p>The archive (application/zip)</p> |

### Error response

#### Error response - `Error 4xx`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| 400 |  | <p>Invalid year or mode</p> |
| 404 |  | <p>Archive not found</p> |
| 500 |  | <p>Internal server error</p> |

## <a name='Get-a-yearly-archive-torrent-file'></a> Get a yearly archive torrent file
[Back to top](#top)

<p>Sends the .torrent for the yearly archive.</p>

```
GET /api/archive/:year/:mode/torrent
```

### Parameters - `Parameter`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| year | `String` | <p>Year (YYYY)</p> |
| mode | `String` | <p>std, taiko, catch or mania</p> |

### Examples

Example usage:

```curl
curl -OJ https://mirror.nekoha.moe/api/archive/2015/std/torrent
```

### Success response

#### Success response - `Success 200`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| .torrent | `File` | <p>The torrent file (application/x-bittorrent)</p> |

### Error response

#### Error response - `Error 4xx`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| 400 |  | <p>Invalid year or mode</p> |
| 404 |  | <p>Torrent not found</p> |
| 500 |  | <p>Internal server error</p> |

## <a name='Get-monthly-archives'></a> Get monthly archives
[Back to top](#top)

<p>Returns all monthly archives. One zip per month and mode with every ranked, approved and loved beatmapset ranked in that month (UTC). Cached in Redis.</p>

```
GET /api/archive
```

### Examples

Example usage:

```curl
curl https://mirror.nekoha.moe/api/archive
```

### Success response

#### Success response - `Success 200`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| archives | `Object[]` |  |
| archives.month | `String` | <p>Month (YYYY-MM)</p> |
| archives.mode | `String` | <p>std, taiko, catch or mania</p> |
| archives.file_name | `String` | <p>Zip file name</p> |
| archives.size_gb | `Number` | <p>Size in GB</p> |
| archives.beatmapset_count | `Number` | <p>Beatmapsets in the zip</p> |
| archives.created_at | `String` | <p>ISO date when the zip was built</p> |
| archives.url | `String` | <p>Download URL</p> |

### Error response

#### Error response - `Error 4xx`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| 500 |  | <p>Internal server error</p> |

## <a name='Get-yearly-archives'></a> Get yearly archives
[Back to top](#top)

<p>Returns all yearly archives with their torrents. Cached in Redis.</p>

```
GET /api/archive/yearly
```

### Examples

Example usage:

```curl
curl https://mirror.nekoha.moe/api/archive/yearly
```

### Success response

#### Success response - `Success 200`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| archives | `Object[]` |  |
| archives.year | `String` | <p>Year (YYYY)</p> |
| archives.mode | `String` | <p>std, taiko, catch or mania</p> |
| archives.file_name | `String` | <p>Zip file name</p> |
| archives.size | `Number` | <p>Size in bytes</p> |
| archives.beatmapset_count | `Number` | <p>Beatmapsets in the zip</p> |
| archives.url | `String` | <p>Download URL</p> |
| archives.torrent_url | `String` | <p>.torrent download URL</p> |
| archives.seeds | `Number` | <p>Seeds, null if unknown</p> |
| archives.peers | `Number` | <p>Seeds and leechers, null if unknown</p> |
| archives.leechers | `Number` | <p>Leechers, null if unknown</p> |
| archives.magnet | `String` | <p>Magnet link, null if unknown</p> |

### Error response

#### Error response - `Error 4xx`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| 500 |  | <p>Internal server error</p> |

# <a name='Beatmap'></a> Beatmap

## <a name='Get-beatmap-metadata'></a> Get beatmap metadata
[Back to top](#top)

<p>Returns full metadata for a single beatmap. Cached in Redis.</p>

```
GET /api/beatmaps/:id
```

### Parameters - `Parameter`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| id | `Number` | <p>Beatmap ID</p> |

### Examples

Example usage:

```curl
curl https://mirror.nekoha.moe/api/beatmaps/123456
```

### Success response

#### Success response - `Success 200`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| beatmapset_id | `Number` | <p>Parent beatmapset ID</p> |
| difficulty_rating | `Number` | <p>Star rating</p> |
| id | `Number` | <p>Beatmap ID</p> |
| lazer_only | `Boolean` | <p>Whether this beatmap is only available in osu!lazer</p> |
| mode | `String` | <p>Game mode (osu/taiko/fruits/mania)</p> |
| status | `String` | <p>Ranked status</p> |
| total_length | `Number` | <p>Total length in seconds</p> |
| user_id | `Number` | <p>UserID of the beatmap creator</p> |
| version | `String` | <p>Difficulty name</p> |
| accuracy | `Number` | <p>Overall difficulty (OD)</p> |
| ar | `Number` | <p>Approach rate</p> |
| bpm | `Number` | <p>BPM</p> |
| convert | `Boolean` | <p>Whether this is a converted difficulty</p> |
| count_circles | `Number` | <p>Hit circle count</p> |
| count_sliders | `Number` | <p>Slider count</p> |
| count_spinners | `Number` | <p>Spinner count</p> |
| cs | `Number` | <p>Circle size</p> |
| deleted_at | `String` | <p>ISO date when deleted (null if not deleted)</p> |
| drain | `Number` | <p>HP drain rate</p> |
| hit_length | `Number` | <p>Drain length in seconds</p> |
| is_scoreable | `Boolean` | <p>Whether scores can be submitted</p> |
| last_updated | `String` | <p>ISO date of last update</p> |
| mode_int | `Number` | <p>Game mode (0 osu/1 taiko/2 fruits/3 mania)</p> |
| passcount | `Number` | <p>Pass count for this difficulty</p> |
| playcount | `Number` | <p>Play count for this difficulty</p> |
| ranked | `Number` | <p>Ranked status in integer</p> |
| url | `String` | <p>URL to beatmap</p> |
| checksum | `String` | <p>MD5 checksum of the .osu file</p> |
| max_combo | `Number` | <p>Max Combo</p> |
| failtimes | `Object` | <p>Fail and exit points</p> |
| failtimes.exit | `Number[]` |  |
| failtimes.fail | `Number[]` |  |
| owners | `Object[]` | <p>Difficulty owners (id, username)</p> |
| current_user_playcount | `Number` | <p>Always 0</p> |
| beatmapset | `Object` | <p>Parent beatmapset without beatmaps (see /api/beatmapsets/:id for structure)</p> |

### Error response

#### Error response - `Error 4xx`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| 400 |  | <p>Invalid beatmap ID (must be a positive number)</p> |
| 404 |  | <p>Beatmap not found</p> |
| 500 |  | <p>Internal server error</p> |

## <a name='Get-beatmap-metadata-by-checksum'></a> Get beatmap metadata by checksum
[Back to top](#top)

<p>Returns full metadata for a single beatmap. Cached in Redis.</p>

```
GET /api/beatmaps/lookup
```

### Query Parameters

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| checksum | `String` | <p>MD5 checksum of the .osu file</p> |

### Examples

Example usage:

```curl
curl "https://mirror.nekoha.moe/api/beatmaps/lookup?checksum=233f55099932d0696a3ef192041bc30d"
```


### Error response

#### Error response - `Error 4xx`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| 400 |  | <p>Invalid checksum (must be 32 hex characters)</p> |
| 404 |  | <p>Beatmap not found</p> |
| 500 |  | <p>Internal server error</p> |

# <a name='Beatmapset'></a> Beatmapset

## <a name='Get-.osz-file-size-for-a-beatmapset'></a> Get .osz file size for a beatmapset
[Back to top](#top)

<p>Returns the stored file size (in bytes) of a beatmapset's .osz archive.</p>

```
GET /api/osz/:id
```

### Parameters - `Parameter`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| id | `Number` | <p>Beatmapset ID</p> |

### Examples

Example usage:

```curl
curl https://mirror.nekoha.moe/api/osz/12345
```

### Success response

#### Success response - `Success 200`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| id | `Number` | <p>Beatmapset ID</p> |
| file_size | `Number` | <p>Size of the .osz file in bytes</p> |

### Error response

#### Error response - `Error 4xx`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| 400 |  | <p>Invalid beatmapset ID (must be a positive number)</p> |
| 404 |  | <p>Beatmapset not found</p> |
| 500 |  | <p>Internal server error</p> |

## <a name='Get-all-beatmapset-.osz-file-sizes'></a> Get all beatmapset .osz file sizes
[Back to top](#top)

<p>Returns id + file_size for every beatmapset in the database.</p>

```
GET /api/oszFull
```

### Examples

Example usage:

```curl
curl https://mirror.nekoha.moe/api/oszFull
```

### Success response

#### Success response - `Success 200`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| beatmapsets | `Object[]` | <p>List of beatmapsets</p> |
| beatmapsets.id | `Number` | <p>Beatmapset ID</p> |
| beatmapsets.file_size | `Number` | <p>Size of the .osz file in bytes</p> |

### Error response

#### Error response - `Error 4xx`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| 404 |  | <p>No beatmapsets found</p> |
| 500 |  | <p>Internal server error</p> |

## <a name='Get-beatmapset-metadata'></a> Get beatmapset metadata
[Back to top](#top)

<p>Returns full metadata for a single beatmapset. Cached in Redis.</p>

```
GET /api/beatmapsets/:id
```

### Parameters - `Parameter`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| id | `Number` | <p>Beatmapset ID</p> |

### Examples

Example usage:

```curl
curl https://mirror.nekoha.moe/api/beatmapsets/12345
```

### Success response

#### Success response - `Success 200`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| anime_cover | `Boolean` | <p>Whether the cover uses anime art style</p> |
| artist | `String` | <p>Song artist</p> |
| artist_unicode | `String` | <p>Song artist (unicode)</p> |
| bpm | `Number` | <p>BPM</p> |
| can_be_hyped | `Boolean` | <p>Whether the beatmapset can be hyped</p> |
| creator | `String` | <p>Mapper username</p> |
| deleted_at | `String` | <p>ISO date when deleted</p> |
| description | `Object` | <p>Description object</p> |
| description.description | `String` | <p>Beatmapset description</p> |
| discussion_enabled | `Boolean` | <p>Whether the discussion page is enabled</p> |
| discussion_locked | `Boolean` | <p>Whether the discussion page is locked</p> |
| favourite_count | `Number` | <p>Number of favourites</p> |
| genre_id | `Number` | <p>Genre ID</p> |
| genre | `Object` | <p>Genre object</p> |
| genre.id | `Number` | <p>Genre ID</p> |
| genre.name | `String` | <p>Genre name</p> |
| hype | `Object` | <p>Hype progress (current, required), null when not hypeable</p> |
| id | `Number` | <p>Beatmapset ID</p> |
| is_scoreable | `Boolean` | <p>Whether scores can be submitted</p> |
| language_id | `Number` | <p>Language ID</p> |
| language | `Object` | <p>Language object</p> |
| language.id | `Number` | <p>Language ID</p> |
| language.name | `String` | <p>Language name</p> |
| last_updated | `String` | <p>ISO date of last update</p> |
| legacy_thread_url | `String` | <p>Forum thread URL</p> |
| more_information | `String` | <p>Additional information</p> |
| nsfw | `Boolean` | <p>Whether the beatmapset is marked NSFW</p> |
| offset | `Number` | <p>Audio offset</p> |
| play_count | `Number` | <p>Total play count</p> |
| preview_url | `String` | <p>Audio preview URL</p> |
| ranked | `Number` | <p>Ranked status in integer</p> |
| ranked_date | `String` | <p>ISO date when ranked</p> |
| rating | `Number` | <p>Average map rating</p> |
| source | `String` | <p>Source</p> |
| spotlight | `Boolean` | <p>Whether this is a spotlight beatmapset</p> |
| status | `String` | <p>Ranked status as string</p> |
| storyboard | `Boolean` | <p>Whether the beatmapset includes a storyboard</p> |
| submitted_date | `String` | <p>ISO date when submitted</p> |
| tags | `String` | <p>Space-separated tags</p> |
| title | `String` | <p>Song title</p> |
| title_unicode | `String` | <p>Song title (unicode)</p> |
| track_id | `Number` | <p>Featured artist track ID</p> |
| user_id | `Number` | <p>Mapper user ID</p> |
| version_count | `Number` | <p>Number of uploaded versions</p> |
| video | `Boolean` | <p>Whether the beatmapset includes a video</p> |
| covers | `Object` | <p>Cover image URLs</p> |
| covers.cover | `String` |  |
| covers.cover@2x | `String` |  |
| covers.card | `String` |  |
| covers.card@2x | `String` |  |
| covers.list | `String` |  |
| covers.list@2x | `String` |  |
| covers.slimcover | `String` |  |
| covers.slimcover@2x | `String` |  |
| availability | `Object` | <p>// download_disabled is not reliable, mirror stores its own state</p> |
| availability.download_disabled | `Boolean` |  |
| availability.more_information | `String` |  |
| beatmaps | `Object[]` | <p>Array of beatmaps in this set (see /api/beatmaps/:id for structure, plus top_tag_ids and current_user_tag_ids)</p> |
| converts | `Object[]` | <p>Converted difficulties for the other modes, same structure as beatmaps</p> |
| current_nominations | `Object[]` | <p>Current nominations</p> |
| nominations_summary | `Object` | <p>Nomination progress</p> |
| pack_tags | `String[]` | <p>Beatmap pack tags</p> |
| ratings | `Number[]` | <p>Rating counts from 0 to 10</p> |
| recent_favourites | `Object[]` | <p>Users who recently favourited</p> |
| related_tags | `Object[]` | <p>User tags used on the difficulties</p> |
| related_users | `Object[]` | <p>Users related to the beatmapset</p> |
| user | `Object` | <p>Mapper user object</p> |
| mirror | `Object` | <p>Mirror-only data</p> |
| mirror.beatmap_count | `Number` |  |
| mirror.downloaded | `Boolean` |  |
| mirror.downloaded_last_updated | `String` | <p>last_updated of the stored .osz</p> |
| mirror.download_disabled | `Boolean` |  |
| mirror.file_size | `Number` |  |
| mirror.mode_osu_count | `Number` |  |
| mirror.mode_taiko_count | `Number` |  |
| mirror.mode_fruits_count | `Number` |  |
| mirror.mode_mania_count | `Number` |  |

### Error response

#### Error response - `Error 4xx`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| 400 |  | <p>Invalid beatmapset ID (must be a positive number)</p> |
| 404 |  | <p>Beatmapset not found</p> |
| 500 |  | <p>Internal server error</p> |

## <a name='Search-beatmapsets'></a> Search beatmapsets
[Back to top](#top)

<p>Full beatmapset search with text, status, mode, difficulty, and metadata filters. Returns 100 results per page with embedded beatmaps array. Cached in Redis.</p>

```
GET /api/beatmapsets/search
```

### Parameters - `Parameter`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| q | `String` | **optional** <p>Search text, can have filters like stars&gt;=6 or ranked&gt;=2015 Keys: stars, ar, cs, od, hp, length, drain, circles, sliders, spinners, combo, passes, map, diff, md5, id, user, track, pack, bpm, plays, favourites, diffs, rating, size, genre, language, submitted, ranked, updated, title, artist, creator, tags, source, status, mode</p> |
| page | `Number` | **optional** <p>Page number (100 results per page)</p>_Default value: 1_<br> |
| sort | `String` | **optional** <p>Sort field: id, title, artist, creator, bpm, updated, ranked, submitted, favourites, difficulty, size, plays, rating</p> |
| order | `String` | **optional** <p>Sort direction: asc / desc</p>_Default value: desc_<br> |
| status | `String` | **optional** <p>Comma-separated status filter: ranked, approved, loved, qualified, pending, wip, graveyard</p> |
| mode | `String` | **optional** <p>Comma-separated mode filter: osu, taiko, fruits, mania</p> |
| id | `Number` | **optional** <p>Exact beatmapset ID lookup</p> |
| map_id | `Number` | **optional** <p>Exact beatmap (difficulty) ID lookup</p> |
| video | `String` | **optional** <p>Filter by video presence: &quot;true&quot; = has video, &quot;false&quot; = no video</p> |
| storyboard | `String` | **optional** <p>true or false</p> |
| nsfw | `String` | **optional** <p>true or false</p> |
| spotlight | `String` | **optional** <p>true or false</p> |
| scoreable | `String` | **optional** <p>true or false</p> |
| unavailable | `String` | **optional** <p>Download disabled on osu!, true or false</p> |
| dmca | `String` | **optional** <p>Has a DMCA notice on osu!, true or false</p> |
| deleted | `String` | **optional** <p>Deleted on osu!, true or false</p> |
| lazer | `String` | **optional** <p>Has a lazer only difficulty, true or false</p> |
| downloaded | `String` | **optional** <p>Stored on the mirror, true, false or any</p>_Default value: true_<br> |

### Examples

Basic search:

```curl
curl "https://mirror.nekoha.moe/api/beatmapsets/search?q=camellia&status=ranked&page=1"
```

With filters:

```curl
curl "https://mirror.nekoha.moe/api/beatmapsets/search?q=camellia+stars>=6+ranked>=2015"
```

With video filter:

```curl
curl "https://mirror.nekoha.moe/api/beatmapsets/search?video=true&status=ranked"
```

### Success response

#### Success response - `Success 200`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| beatmapsets | `Object[]` | <p>List of beatmapsets, each with a nested beatmaps array</p> |

### Error response

#### Error response - `Error 4xx`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| 500 |  | <p>Internal server error</p> |

# <a name='Events'></a> Events

## <a name='Beatmapset-events-(WebSocket)'></a> Beatmapset events (WebSocket)
[Back to top](#top)

<p>Same as /api/event, only beatmapset events.</p>

```
GET /api/event/beatmapset
```

### Examples

Example usage:

```js
const ws = new WebSocket('wss://mirror.nekoha.moe/api/event/beatmapset');
```

### Success response

#### Success response - `Success 200`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| source | `String` | <p>events or beatmapset_events</p> |
| type | `String` | <p>osu! event type</p> |
| event | `Object` | <p>osu! event</p> |
| beatmapset | `Object` | <p>Beatmapset with beatmaps (see /api/beatmapsets/:id for structure)</p> |

## <a name='osu!-events-(WebSocket)'></a> osu! events (WebSocket)
[Back to top](#top)

<p>Sends every osu! event as JSON. /api/ws is the same.</p>

```
GET /api/event
```

### Examples

Example usage:

```js
const ws = new WebSocket('wss://mirror.nekoha.moe/api/event');
```

### Success response

#### Success response - `Success 200`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| source | `String` | <p>events or beatmapset_events</p> |
| type | `String` | <p>osu! event type</p> |
| event | `Object` | <p>osu! event</p> |
| beatmapset | `Object` | <p>Beatmapset with beatmaps (see /api/beatmapsets/:id for structure), null for events without a beatmapset</p> |

## <a name='osu!-scores-(WebSocket)'></a> osu! scores (WebSocket)
[Back to top](#top)

<p>Sends every new passed osu! score as JSON, same format as osu! api v2 /scores.</p>

```
GET /api/scores
```

### Parameters - `Parameter`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| mode | `String` | **optional** <p>Only scores of this mode, all modes when left out</p>_Allowed values: "osu","taiko","fruits","mania"_ |

### Examples

Example usage:

```js
const ws = new WebSocket('wss://mirror.nekoha.moe/api/scores?mode=osu');
```


# <a name='File'></a> File

## <a name='Download-a-beatmapset-(.osz-file)'></a> Download a beatmapset (.osz file)
[Back to top](#top)

<p>Streams the .osz archive of the beatmapset.</p>

```
GET /api/beatmapsets/:id/download
```

### Parameters - `Parameter`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| id | `Number` | <p>Beatmapset ID</p> |

### Query Parameters

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| noVideo | `String` | **optional** <p>Pass noVideo=1 to strip video files from the .osz (only applied when the beatmapset actually has a video)</p>_Default value: 0_<br> |

### Examples

Download with video (default):

```curl
curl -OJ https://mirror.nekoha.moe/api/beatmapsets/12345/download
```

Download without video:

```curl
curl -OJ "https://mirror.nekoha.moe/api/beatmapsets/12345/download?noVideo=1"
```

### Success response

#### Success response - `Success 200`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| .osz | `File` | <p>The beatmapset archive file (application/x-osu-beatmap-archive)</p> |

### Error response

#### Error response - `Error 4xx`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| 400 |  | <p>Invalid beatmapset ID (must be a positive number)</p> |
| 404 |  | <p>Beatmapset not found (not yet downloaded), or folder/.osz is missing</p> |
| 410 |  | <p>Beatmapset unavailable (missing audio/DMCA takedown, NOTIFY ME TO FIX THIS SET)</p> |
| 500 |  | <p>Internal server error, or archive/repack failure</p> |

## <a name='Download-a-beatmapset-by-beatmap-ID'></a> Download a beatmapset by beatmap ID
[Back to top](#top)

<p>Streams the .osz archive of the beatmap.</p>

```
GET /b/:id
```

### Parameters - `Parameter`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| id | `Number` | <p>Beatmap ID</p> |

### Query Parameters

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| noVideo | `String` | **optional** <p>Pass noVideo=1 to strip video files from the .osz</p>_Default value: 0_<br> |

### Examples

Download:

```curl
curl -OJ https://mirror.nekoha.moe/b/4753900
```


### Error response

#### Error response - `Error 4xx`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| 400 |  | <p>Invalid beatmap ID (must be a positive number)</p> |
| 404 |  | <p>Beatmap not found, or the beatmapset is not downloaded</p> |
| 410 |  | <p>Beatmapset unavailable (missing audio/DMCA takedown)</p> |

## <a name='Download-several-beatmapsets-as-one-zip'></a> Download several beatmapsets as one zip
[Back to top](#top)

<p>Streams a zip of up to 100 .osz files.</p>

```
GET /api/zip
```

### Query Parameters

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| ids | `String` | <p>Comma separated beatmapset IDs</p> |

### Examples

Example usage:

```curl
curl -OJ "https://mirror.nekoha.moe/api/zip?ids=1,3,4"
```

### Success response

#### Success response - `Success 200`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| .zip | `File` | <p>The .osz files, sets that aren't downloaded are left out</p> |

### Error response

#### Error response - `Error 4xx`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| 400 |  | <p>No valid beatmapset IDs, or more than 100</p> |
| 404 |  | <p>None of the beatmapsets are downloaded</p> |

## <a name='Get-.osu-file-for-a-beatmap'></a> Get .osu file for a beatmap
[Back to top](#top)

<p>Returns the raw .osu file content for a beatmap.</p>

```
GET /api/osu/:id
```

### Parameters - `Parameter`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| id | `Number` | <p>Beatmap ID</p> |

### Examples

Basic request:

```curl
curl -X GET https://mirror.nekoha.moe/api/osu/4753900
```

### Success response

#### Success response - `Success 200`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| - | `String` | <p>Raw .osu file content (text/plain)</p> |

### Error response

#### Error response - `Error 4xx`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| 400 |  | <p>Invalid beatmap ID (must be a positive number)</p> |
| 404 |  | <p>.osu file not found for this beatmap</p> |
| 500 |  | <p>Invalid or corrupted zip archive</p> |

## <a name='Get-.osz-archive-contents'></a> Get .osz archive contents
[Back to top](#top)

<p>Returns json of files inside .osz archive.</p>

```
GET /api/osz/:id/content
```

### Parameters - `Parameter`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| id | `Number` | <p>Beatmapset ID</p> |

### Examples

Basic request:

```curl
curl -X GET https://mirror.nekoha.moe/api/osz/12345/content
```

### Success response

#### Success response - `Success 200`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| id | `Number` | <p>Beatmapset ID</p> |
| file | `String` | <p>Name of the .osz file</p> |
| entries | `Object[]` | <p>List of archive entries</p> |
| entries.name | `String` | <p>File path inside archive</p> |
| entries.directory | `Boolean` | <p>Whether entry is a directory</p> |
| entries.compressedSizeBytes | `Number` | <p>Size of compressed data in bytes</p> |
| entries.uncompressedSizeBytes | `Number` | <p>Size after extraction in bytes</p> |
| entries.crc32 | `Number` | <p>CRC32 checksum of entry</p> |
| entries.version | `Number` | <p>ZIP version required to extract entry</p> |

### Success response example

#### Success response example - `Success response:`

```json
{
  "id": 12345,
  "file": "song.osz",
  "entries": [
    {
      "name": "Audio.mp3",
      "directory": false,
      "compressedSizeBytes": 1234567,
      "uncompressedSizeBytes": 2345678,
      "crc32": 123456789,
      "version": 20
    }
  ]
}
```

### Error response

#### Error response - `Error 4xx`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| 400 |  | <p>Invalid beatmapset ID (must be a positive number)</p> |
| 404 |  | <p>Beatmapset not found or no .osz file exists</p> |
| 500 |  | <p>Invalid or corrupted ZIP archive, or internal server error</p> |

# <a name='Media'></a> Media

## <a name='Get-the-audio-preview'></a> Get the audio preview
[Back to top](#top)

<p>Returns a 30 second mp3 preview.</p>

```
GET /api/media/:id/preview
```

### Parameters - `Parameter`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| id | `Number` | <p>Beatmapset ID</p> |

### Examples

Example usage:

```curl
curl -O https://mirror.nekoha.moe/api/media/12345/preview
```

### Success response

#### Success response - `Success 200`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| audio | `File` | <p>The preview (audio/mpeg)</p> |

### Error response

#### Error response - `Error 4xx`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| 400 |  | <p>Invalid beatmapset ID (must be a positive number)</p> |
| 404 |  | <p>Beatmapset not found, not downloaded, or has no audio</p> |

## <a name='Get-the-full-song'></a> Get the full song
[Back to top](#top)

<p>Returns the audio file, or a zip if the beatmapset has several songs. Needs an API key.</p>

```
GET /api/media/:id/audio
```

### Headers - `Header`

| Name    | Type      | Description                          |
|---------|-----------|--------------------------------------|
| X-API-Key | `String` | <p>Your API key</p> |

### Parameters - `Parameter`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| id | `Number` | <p>Beatmapset ID</p> |

### Examples

Example usage:

```curl
curl -OJ -H "X-API-Key: YOUR_KEY" https://mirror.nekoha.moe/api/media/12345/audio
```

### Success response

#### Success response - `Success 200`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| audio | `File` | <p>The song (mp3 or ogg), or a zip with all songs</p> |

### Error response

#### Error response - `Error 4xx`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| 400 |  | <p>Invalid beatmapset ID (must be a positive number)</p> |
| 401 |  | <p>Missing or invalid API key</p> |
| 404 |  | <p>Beatmapset not found, not downloaded, or has no audio</p> |

# <a name='Stats'></a> Stats

## <a name='Get-all-time-data-served'></a> Get all time data served
[Back to top](#top)

<p>Total bytes sent to clients since tracking started, downloads and API responses.</p>

```
GET /api/data-served
```
### Success response

#### Success response - `Success 200`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| download_bytes | `Number` | <p>Bytes sent by beatmapset downloads</p> |
| api_bytes | `Number` | <p>Bytes sent by all other API responses</p> |
| total_bytes | `Number` | <p>download_bytes + api_bytes</p> |

## <a name='Get-beatmap-mirror-statistics'></a> Get beatmap mirror statistics
[Back to top](#top)

<p>Returns stats table row.</p>

```
GET /api/stats
```

### Examples

Example usage:

```curl
curl https://mirror.nekoha.moe/api/stats
```

### Success response

#### Success response - `Success 200`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| beatmapset_count | `Number` | <p>Total number of beatmapsets stored</p> |
| beatmap_count | `Number` | <p>Total number of individual beatmaps</p> |
| total_size | `Number` | <p>Total storage size in bytes</p> |

### Error response

#### Error response - `Error 4xx`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| 404 |  | <p>No stats found</p> |
| 500 |  | <p>Internal server error</p> |

## <a name='Get-daily-API-request-statistics'></a> Get daily API request statistics
[Back to top](#top)

<p>Requests served by this API per day, downloads not included (see /api/download-stats).</p>

```
GET /api/api-request-stats
```

### Query Parameters

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| days | `Number` | **optional** <p>Number of past days to return</p>_Default value: 30_<br> |
### Success response

#### Success response - `Success 200`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| rows | `Array` | <p>Array of { day, requests }</p> |

## <a name='Get-daily-download-statistics'></a> Get daily download statistics
[Back to top](#top)

```
GET /api/download-stats
```

### Query Parameters

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| days | `Number` | **optional** <p>Number of past days to return</p>_Default value: 30_<br> |
### Success response

#### Success response - `Success 200`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| rows | `Array` | <p>Array of { day, downloads, bytes_sent }</p> |

## <a name='Get-live-API-requests-per-second'></a> Get live API requests per second
[Back to top](#top)

<p>Average API requests per second over the last 10 minutes, downloads not included.</p>

```
GET /api/api-requests-per-second
```
### Success response

#### Success response - `Success 200`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| requests_per_second | `Number` | <p>Average requests per second</p> |

## <a name='Get-osu!-API-call-statistics-(last-6-hours,-per-minute)'></a> Get osu! API call statistics (last 6 hours, per minute)
[Back to top](#top)

```
GET /api/api-call-stats
```
### Success response

#### Success response - `Success 200`

| Name     | Type       | Description                           |
|----------|------------|---------------------------------------|
| v2 | `Array` | <p>Array of { minute, calls } for API v2</p> |

