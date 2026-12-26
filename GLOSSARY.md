# Onilo Boardstory Player

The player lets primary school students watch Boardstories and make recordings during playback. Teachers can listen to and assess those recordings.

## Language

**Boardstory**:
An animated, narrated digital picture book for primary school children. The interface calls it a **Geschichte** where children read and a **Boardstory** where teachers read.

**Example story**:
The **Boardstory** the player ships with, so students can watch without any preparation. Teachers can change its title and **sections** and restore the originals, but can't delete it.
_Avoid_: demo video, test clip

**Active story**:
The one **Boardstory** that opens in the player. It is the story the teacher last opened in the editor, or the **example story** if there is none.
_Avoid_: selected story, current story

**Reading screen**:
The text shown together at one point in a **Boardstory**, such as a whole speech bubble. A new reading screen begins when the text is replaced. Adding a line, highlighting words or changing the illustration leaves the reading screen unchanged.

**Section**:
The part of a **Boardstory** from one **cue point** to the next or to the end of the story, called an **Abschnitt** in German. Students jump from section to section. A section can cover one **reading screen** or a longer part of the story, and can have a title.

**Chapter**:
A titled **section** together with the untitled ones after it, up to the next title. Students see the title above the video. The editor calls it a **Kapitel** where it explains what a title does. Nowhere else does the interface name it.
_Avoid_: using it for a single **section**

**Cue point**:
A timestamp marking the start of a **section**. When the author divides a story, the first section starts at the beginning of the video.

**Passage**:
A continuous interval of a **Boardstory** that a student reads. It can start or end anywhere, even when the story has no **sections**.

**Passage label**:
The name of a submitted **passage** that teachers read: “Ganze Geschichte”, its **sections**, or a time range if it starts or ends inside a section. It stays as it was at **submission**, even if the sections change later.

**Student**:
The child who reads. A student chooses an animal and enters a name when submitting, and teachers recognize the **submission** by both.
_Avoid_: user, account

**Student recording**:
The student's voice captured while a **passage** plays.

**Recording attempt**:
A **student recording** that the student can review, discard or submit. If something interrupts it, the part up to there is still a recording attempt. It stays out of the teacher's dashboard until the student submits it. The code calls it a take.

**Submission**:
A **recording attempt** the student explicitly shares for review. A student can submit several readings of the same **passage**.

**Assessment**:
A teacher's internal qualitative evaluation of a **submission**, optionally accompanied by a note.
