# PS3 UI sounds

Clips from the [PlayStation 3 System Sounds](https://downloads.khinsider.com/game-soundtracks/album/playstation-3-system-sounds-ps3-gamerip-2006) gamerip (Sony, 2006), mapped by *intent*:

| ID | File | PS3 track | Use when |
| --- | --- | --- | --- |
| `cursor` | `public/audio/ui/snd_cursor.mp3` | SND Cursor | Hover over project cards and primary nav words (desktop / fine pointer only) |
| `confirm` | `public/audio/ui/snd-system-ok.mp3` | SND System Ok | Any click or tap, including empty space; theme toggle; volume unmute. Cancel hosts play cancel instead. Volume slider stays silent. |
| `cancel` | `public/audio/ui/snd-cancel.mp3` | SND Cancel | Back, lightbox X, project popup close |

SND Decide, SND Option, SND Category Decide, and SND Oskenter in this rip are byte-identical to SND Cursor (MP3 and FLAC), so they can't be used as a distinct confirm. SND System Ok is the album's distinct accept chime (~100ms after trimming the silent tail). Click is peak-normalized louder than hover.

**Copyright:** these are Sony's official PS3 XMB sounds, ripped from system firmware.

## Rules of thumb

1. **One sound per gesture on click.** Confirm plays on any pointerdown, including empty space. Don't stack confirm + cancel on the same press — Back, lightbox X, and popup close play cancel only. Hover may tick first, then confirm on click — that's the XMB pattern. The volume control is `data-ui-sound="off"` so slider drags stay silent; unmute still plays confirm in code.
2. **UI ticks vs ambient.** Ticks unlock on the first pointerdown and respect the nav mute and volume slider. They never play on page load.
3. **Reduced motion.** `prefers-reduced-motion: reduce` disables UI ticks (ambient still opt-in via volume icon).
4. **Touch.** No hover ticks on touch. Taps still play confirm or cancel.
5. **Hover debounce.** Card / nav hover ticks are throttled (80ms) and don't retrigger while the pointer stays on the same host.
6. **Chrome vs content.** Habit/CD internals stay quiet — they're apps, not XMB chrome. The volume control is `data-ui-sound="off"` so slider drags stay silent; unmute still plays confirm in code.
7. **Overrides.** `data-ui-sound="cursor|confirm|cancel|off"`. Legacy `option` and `push` values still resolve to `confirm`.

## Persistence

- `site-audio-volume` — slider level (UI + ambient when unmuted)
- `site-ambient-muted` — background bed muted state (default `true`)

## Performance

- Web Audio: decode each file **once**, replay via `AudioBufferSourceNode`
- Prefetch/decode on idle (works while AudioContext is still suspended); unlock on first pointerdown
- Play click/tap on **pointerdown** (sync hot path when buffer is warm); click is the keyboard fallback only
- Clips are under 3KB and under 100ms — no streaming, no HTMLAudio pools
