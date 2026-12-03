# PS3 UI sounds

Clips from the [PlayStation 3 System Sounds](https://downloads.khinsider.com/game-soundtracks/album/playstation-3-system-sounds-ps3-gamerip-2006) gamerip (Sony, 2006), mapped by *intent*:

| ID | File | PS3 track | Use when |
| --- | --- | --- | --- |
| `cursor` | `public/audio/ui/snd_cursor.mp3` | SND Cursor | Hover over project cards and primary nav words (desktop / fine pointer only) |
| `confirm` | `public/audio/ui/snd-system-ok.mp3` | SND System Ok | Click or tap a link, card, or button, including the theme toggle and the music icon |
| `cancel` | `public/audio/ui/snd-cancel.mp3` | SND Cancel | Back, lightbox X, project popup close |

The clips are processed to stay gentle: 4ms fade-in, 7 kHz low-pass, short tails, and peaks under about −14 dBFS for click (lower for hover). A shared, hard-capped GainNode plays one voice at a time, so rapid hovers cannot stack. Hover is clearly quieter than click.

SND Decide, SND Option, SND Category Decide, and SND Oskenter in this rip are byte-identical to SND Cursor, so they can't be used as a distinct confirm. SND System Ok is the album's distinct accept chime.

**Copyright:** these are Sony's official PS3 XMB sounds, ripped from system firmware.

## UI ticks vs background music

1. **Ticks are on by default** after the first user gesture (browser autoplay rules). They are not tied to `prefers-reduced-motion`. They stay silent when the tab is hidden or the AudioContext is interrupted (OS / browser mute). Nothing plays on page load.
2. **The nav music icon toggles only the background bed** (`public/audio/ps3-xmb-menu.mp3`, the existing 10-minute PS3 XMB menu loop). Music is off by default, fades in and out over 400ms, and the hover slider (desktop) sets music volume only. It does not mute or scale UI ticks.
3. **Touch.** No hover ticks on touch. Taps still play confirm or cancel.
4. **Hover debounce.** Card / nav hover ticks are throttled (90ms) and one voice at a time.
5. **Chrome vs content.** Habit/CD internals stay quiet. The music *slider* is `data-ui-sound="off"` so drags stay silent; the icon itself still ticks on click.
6. **Overrides.** `data-ui-sound="cursor|confirm|cancel|off"`. Legacy `option` and `push` values still resolve to `confirm`.

## Persistence

- `site-audio-volume` — background music slider level
- `site-ambient-muted` — background music muted state (default `true`)

## Performance

- Web Audio: decode each file **once**, replay via `AudioBufferSourceNode` into one shared GainNode
- Prefetch/decode on idle; unlock on first pointerdown
- Play click/tap on **pointerdown** (sync hot path when buffer is warm); click is the keyboard fallback only
- Clips are under 3KB and under 80ms — no streaming, no HTMLAudio pools for ticks
