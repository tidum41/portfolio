# PS3 UI sounds

Clips from the [PlayStation 3 System Sounds](https://downloads.khinsider.com/game-soundtracks/album/playstation-3-system-sounds-ps3-gamerip-2006) gamerip (Sony, 2006), mapped by *intent*:

| ID | File | PS3 track | Use when |
| --- | --- | --- | --- |
| `cursor` | `public/audio/ui/snd_cursor.mp3` | SND Cursor | Hover over project cards and primary nav words (desktop / fine pointer only) |
| `confirm` | `public/audio/ui/snd-option.mp3` | SND Option | Any click or tap, including empty space; theme toggle; volume unmute. This is the click tick the site used before #226, not SND System Ok. Cancel hosts play cancel instead. Volume slider stays silent. |
| `cancel` | `public/audio/ui/snd-cancel.mp3` | SND Cancel | Back, lightbox X, project popup close |

Click uses the original `snd-option.mp3` file from before #226 (blob `88dfa25`, also identical to the #217 hover file). That is a different encode than the later `snd_cursor.mp3` rip, and it is not SND System Ok. Hover still uses `snd_cursor.mp3`; Back/close still use `snd-cancel.mp3`.

**Copyright:** these are Sony's official PS3 XMB sounds, ripped from system firmware.

## Rules of thumb

1. **One sound per gesture on click.** Confirm plays on any pointerdown, including empty space. Don't stack confirm + cancel on the same press — Back, lightbox X, and popup close play cancel only. Hover may tick first, then confirm on click — that's the XMB pattern. The volume control is `data-ui-sound="off"` so slider drags stay silent; unmute still plays confirm in code.
2. **UI ticks vs ambient.** Ticks are on by default and unlock on the first pointerdown. They never play on page load. The music icon only toggles the background bed (off by default). The volume slider can silence UI ticks (and the bed if it was on); that choice is stored separately from the old ambient-mute key.
3. **Reduced motion.** `prefers-reduced-motion` does not silence UI ticks. Animation elsewhere still honors it.
4. **Touch.** No hover ticks on touch. Taps still play confirm or cancel.
5. **Hover debounce.** Card / nav hover ticks are throttled (80ms) and don't retrigger while the pointer stays on the same host.
6. **Chrome vs content.** Habit/CD internals stay quiet — they're apps, not XMB chrome. The volume control is `data-ui-sound="off"` so slider drags stay silent; unmute still plays confirm in code.
7. **Overrides.** `data-ui-sound="cursor|confirm|cancel|off"`. Legacy `option` and `push` values still resolve to `confirm`.

## Persistence

- `site-audio-volume` — slider level (UI ticks, and the bed when it is on)
- `site-ambient-muted` — background bed muted state (default `true`)
- `site-ui-sound-muted-v2` — UI tick mute (default `false`). New key so a saved `site-ambient-muted=true` from the old default cannot keep ticks off.

## Performance

- Web Audio: decode each file **once**, replay via `AudioBufferSourceNode`
- Prefetch/decode on idle (works while AudioContext is still suspended); unlock synchronously in `pointerdown` / `touchend` / `click` (required for iOS WebKit, which ignores `resume()` inside `pointerdown`)
- Play click/tap on **pointerdown** when `AudioContext` is running (sync hot path when buffer is warm); `click` plays as the fallback when `pointerdown` did not unlock/play, plus keyboard activation
- `UI_GAIN`: `confirm: 1.0`, `cursor: 0.78`, `cancel: 0.18` (trimming `snd-cancel.mp3` by ~14.9 dB so Back/close matches click loudness)
- Clips are under 3KB and under 100ms — no streaming, no HTMLAudio pools
