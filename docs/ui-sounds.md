# PS3 UI sounds

Clips from the [PlayStation 3 System Sounds](https://downloads.khinsider.com/game-soundtracks/album/playstation-3-system-sounds-ps3-gamerip-2006) gamerip (Sony, 2006), mapped by *intent*:

| ID | File | PS3 track | Use when |
| --- | --- | --- | --- |
| `cursor` | `public/audio/ui/snd_cursor.mp3` | SND Cursor | Unused / removed Dec 5 2026. There are no hover sounds. |
| `confirm` | `public/audio/ui/snd-option.mp3` | SND Option | Any click or tap, including empty space; theme toggle; volume unmute. This is the click tick the site used before #226, not SND System Ok. Cancel hosts play cancel instead. Volume slider stays silent. |
| `cancel` | `public/audio/ui/snd-cancel.mp3` | SND Cancel | Back, lightbox X, project popup close |

Click uses the original `snd-option.mp3` file from before #226 (blob `88dfa25`, also identical to the #217 hover file). That is a different encode than the later `snd_cursor.mp3` rip, and it is not SND System Ok. Hover plays nothing; Back/close still use `snd-cancel.mp3`.

**Copyright:** these are Sony's official PS3 XMB sounds, ripped from system firmware.

## Rules of thumb

1. **One sound per gesture on click.** Confirm plays on any pointerdown, including empty space. Don't stack confirm + cancel on the same press — Back, lightbox X, and popup close play cancel only. The volume control is `data-ui-sound="off"` so slider drags stay silent; unmute still plays confirm in code.
2. **UI ticks vs ambient.** Ticks are on by default and unlock on the first pointerdown. They never play on page load. The music icon only toggles the background bed (off by default). The volume slider can silence UI ticks (and the bed if it was on); that choice is stored separately from the old ambient-mute key.
3. **Reduced motion.** `prefers-reduced-motion` does not silence UI ticks. Animation elsewhere still honors it.
4. **No hover sounds.** Hover is silent on every device and viewport. Only click/tap (confirm) and Back/close (cancel) play.
5. **Chrome vs content.** Habit/CD internals stay quiet — they're apps, not XMB chrome. The volume control is `data-ui-sound="off"` so slider drags stay silent; unmute still plays confirm in code.
6. **Overrides.** `data-ui-sound="confirm|cancel|off"`. Legacy `option` and `push` values still resolve to `confirm`.

## Persistence

- `site-audio-volume` — slider level (UI ticks, and the bed when it is on)
- `site-ambient-muted` — background bed muted state (default `true`)
- `site-ui-sound-muted-v2` — UI tick mute (default `false`). New key so a saved `site-ambient-muted=true` from the old default cannot keep ticks off.

## Performance

- Web Audio: decode each file **once**, replay via `AudioBufferSourceNode`
- Prefetch/decode on idle (works while AudioContext is still suspended); unlock synchronously in `pointerdown` / `touchend` / `click` (required for iOS WebKit, which ignores `resume()` inside `pointerdown`)
- Play click/tap on **pointerdown** when `AudioContext` is running (sync hot path when buffer is warm); `click` plays as the fallback when `pointerdown` did not unlock/play, plus keyboard activation
- `UI_GAIN`: `confirm: 1.0`, `cancel: 0.18` (trimming `snd-cancel.mp3` by ~14.9 dB so Back/close matches click loudness)
- Clips are under 3KB and under 100ms — no streaming, no HTMLAudio pools
