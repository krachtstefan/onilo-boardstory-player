# Build our own controls on Vidstack

Onilo recommended Vidstack, and I didn't question it. Vidstack handles the playback state and provides sliders that work with a keyboard and a screen reader. The design of the controls is left to us, so children get large raised keys and teachers get a compact row. The [plan](https://github.com/krachtstefan/onilo-boardstory-player/pull/11) named Vidstack, [#13](https://github.com/krachtstefan/onilo-boardstory-player/pull/13) built the controls, and [#18](https://github.com/krachtstefan/onilo-boardstory-player/pull/18) moved `/player` from Vidstack's ready-made layout to them.

## Consequences

Since 6 October 2026, Vidstack only gets [security fixes, and only until January 2028](https://github.com/vidstack/player/issues/1868). I noticed this in the final review, too late to switch safely. The successor is Video.js 10. A rough check found no missing feature that blocks the switch, but the recording lock, the timeline and the keyboard handling need to be rebuilt. [#35](https://github.com/krachtstefan/onilo-boardstory-player/issues/35) tracks this.

Vidstack 1.15.7 also needed workarounds. [What we learned about Vidstack](../vidstack.md) lists them.
