# Store the voice separately and let the picture follow it

A recording contains only the child's voice. The video isn't copied or changed. In review and in the assessment, the voice plays next to the silent story. When the two drift apart, the picture plays 20% slower or faster until they are together again. The voice always keeps its natural speed. The [plan](https://github.com/krachtstefan/onilo-boardstory-player/pull/11) stored the voice on its own, and [#20](https://github.com/krachtstefan/onilo-boardstory-player/pull/20) made the picture follow it.

## Alternatives

The first plan for playback was the opposite: move the voice when it is more than 0.1 seconds off ([#7](https://github.com/krachtstefan/onilo-boardstory-player/issues/7)). Chrome starts sound about 0.2 seconds late on AirPods, and again after every jump. So the voice jumped once a second and still stayed late. Now it only moves after a seek or when it is more than half a second off.

## Consequences

The video is stored once, however many children read it. Review needs both files, so the app has to handle a missing video and a missing voice. In Safari, voice and picture can still be up to half a second apart ([#29](https://github.com/krachtstefan/onilo-boardstory-player/issues/29)).
