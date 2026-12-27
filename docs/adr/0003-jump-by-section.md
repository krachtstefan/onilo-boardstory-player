# “Zurück” and “Vor” jump by section

“Zurück” and “Vor” go to the start of a section, not a fixed number of seconds back or ahead. Teachers put a section start where new text begins, so a child can repeat a meaningful passage without searching for it. From three seconds of story time into a section, “Zurück” restarts it. Before that, it goes to the previous one. The [plan](https://github.com/krachtstefan/onilo-boardstory-player/pull/11) set the jumps, and I settled the three seconds in [#6](https://github.com/krachtstefan/onilo-boardstory-player/issues/6#issuecomment-7995578490). [#18](https://github.com/krachtstefan/onilo-boardstory-player/pull/18) brought both to `/player`.

## Alternatives

Buttons for ten seconds back and ahead were left out. Jumping by section already lets a child repeat a passage, and the timeline reaches every other point ([#3](https://github.com/krachtstefan/onilo-boardstory-player/issues/3)).

## Consequences

A story without sections has nothing to jump to, so both buttons are disabled there. The timeline still works.
