# A submission keeps its title, passage label and video

A teacher can edit or delete a Boardstory after a child has submitted a reading. The submission has to stay understandable and playable. So it stores its own copy of the story title and the passage label, and an uploaded video stays in the browser as long as a submission needs it. The [plan](https://github.com/krachtstefan/onilo-boardstory-player/pull/11) kept the label and the video, [#20](https://github.com/krachtstefan/onilo-boardstory-player/pull/20) added the title, and [#23](https://github.com/krachtstefan/onilo-boardstory-player/pull/23) added the cleanup below.

## Consequences

- After a story is renamed, older submissions still show the old title. If its sections change, they keep the old label.
- Deleting a story takes it off the list, but its video can still use disk space. The video goes when the last submission that needs it is deleted.
- If a teacher deletes a story while a child is recording, the open player saves the video again together with the reading.
