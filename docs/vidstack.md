# What we learned about Vidstack

These notes are for a team that is thinking about Vidstack for its own player. They describe version 1.15.7 with React, in this project. They were checked against our code in December 2026, and all but the one about React also against Vidstack's source.

## Maintenance status

**For a new project, look at Video.js 10 first.** Since 6 October 2026, Vidstack [only gets security fixes](https://github.com/vidstack/player/issues/1868), and only until January 2028. Other bugs won't be fixed there, so the workarounds below stay necessary. The team now works on Video.js 10 and has a [migration guide](https://videojs.org/docs/framework/react/guides/migrate-from-vidstack).

Our app works well with Vidstack today. [Why we use it](adr/0002-own-controls-on-vidstack.md) is in a decision record, and [#35](https://github.com/krachtstefan/onilo-boardstory-player/issues/35) tracks the switch.

## What worked well

- Its building blocks have no fixed look. We could design every control ourselves.
- Play, pause, seek and speed requests are events that the app can stop. The lock during a recording depends on that ([`playback-policy.ts`](../src/player/playback-policy.ts)).
- Sliders come with dragging, arrow keys and a role that screen readers understand.

## Keyboard

- **Home and End do nothing on sliders.** The source has code for both keys, but it is never reached. We added them in [`slider-keys.ts`](../src/player/slider-keys.ts).
- **An arrow key moves a slider only when it comes up again.** Our own arrow shortcuts act when the key goes down, so [`capture-keys.ts`](../src/player/capture-keys.ts) takes it before Vidstack sees it. It listens for the release on the whole window, because the focus can move while a key is down.
- **A held space bar, M or F switches back and forth.** In the teachers' players, [`key-button.tsx`](../src/teacher/key-button.tsx) handles these keys and acts once.
- **`<` and `>` change the speed in steps of 0.25.** We only offer two speeds, so [`player-shortcuts.ts`](../src/player/player-shortcuts.ts) turns them off.
- **Controls disappear after two seconds of playback.** They lose the focus, and the next key press only brings them back. Our controls always stay visible, so [`story-player.tsx`](../src/player/story-player.tsx) turns this off.

## Screen readers

- **Slider values are always in English**, such as “5 seconds out of 2 minutes”. There is no option to translate them. [`use-value-text.ts`](../src/player/use-value-text.ts) puts the German text back after every change.

## Seeking and position

- **A seek can't get close to the start or end.** Going exactly to either end works. A target less than 0.1 seconds from one of them is moved to 0.1 seconds. Vidstack also reports quick seeks up to 150 ms late. To move by a single picture (0.04 seconds), [`frames.ts`](../src/player/frames.ts) uses the video element directly. [`exact-time.ts`](../src/player/exact-time.ts) reads the position from it.
- **After the end, the position stays at the end.** A seek back doesn't change it until playback starts. `story-player.tsx` corrects this.
- **A seek near the end can count as the end.** This happens when the target and the length of the video have the same number of whole seconds. Vidstack then reports the full length as the position and can start playback by itself. `story-player.tsx` restores the position, and `playback-policy.ts` blocks the start.
- **A seek can be ignored** if Vidstack thinks the video is already there. [`use-passage-playback.ts`](../src/player/use-passage-playback.ts) sets the position on the video element.
- **A pause can get lost** while a seek is loading. The paused video then counts as playing. `pauseBefore` in the same file waits for the pause and then seeks.
- **Playing only a part reloads the video.** `clipStartTime` and `clipEndTime` belong to the source, so a change loads it again. They also count in story time, which is wrong for a recording at 0.75×. We keep the whole video and convert the times in `use-passage-playback.ts`.
- **The timeline only knows the pointer.** Our marks for sections are a few pixels wide and hard to hit. [`story-timeline.tsx`](../src/player/story-timeline.tsx) finds the nearest mark, draws its own preview and replaces the seek of a click.

## Volume

- **A muted slider can't return to the old volume.** While muted it shows zero. If someone moves it back to the volume from before, nothing happens. [`volume-slider.tsx`](../src/player/volume-slider.tsx) turns the sound on itself.

## Locking the player

- **Media keys can't be stopped the normal way.** Requests from the keyboard's media keys ignore `preventDefault`. `playback-policy.ts` also stops the event before Vidstack receives it. That only works if our handlers are there from the first render.

## Loading and errors

- **A video that can't load reports no error.** Vidstack loads it through a `<source>` element but only listens to the `<video>`. `StoryVideo` in `story-player.tsx` passes the error on.
- **A video loads only when it is on screen.** That is the default. The editor needs the length of the video right away, so [`editor-player.tsx`](../src/editor/editor-player.tsx) sets `load="eager"`.

## React

- **Never pass the player to a component as a prop.** React's development build looks into changed props, and Vidstack throws an error when that happens. The production build worked, so only `pnpm dev` froze. The editor shares the player through a context in [`player-context.ts`](../src/editor/player-context.ts), and a Playwright test now loads every page from the development server.

## What would change with Video.js 10

This comes from its documentation and from the rough check in #35. Our app hasn't run on it.

| Outcome | What |
| --- | --- |
| Probably solved | Home and End work on sliders. Held keys don't repeat play, sound or fullscreen. Controls can always stay visible. Setting a volume above zero turns the sound on. A video loads as soon as the player has it. Labels come in many languages, including German, but it isn't clear if that includes slider values |
| Needs to be rebuilt | Requests can't be stopped, so the recording lock needs its own central place. Media keys need our own handlers. The timeline seeks by itself after a click, so our marks need the generic slider. One arrow press can reach the slider and our shortcut |
| Missing, but no loss for us | Playing only a part of a video. Preview pictures taken directly from the video, because Video.js 10 needs a prepared file with pictures. We already built both ourselves |

For the other findings, the documentation gives no answer. They need a test after the switch.
