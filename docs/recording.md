# Recording in `/player`

[Open a story](listening.md) and go to the text you want to read. Press “Vorlesen und aufnehmen”. After a [countdown](#countdown), the recording starts there. In the last second of the story it starts from the beginning.

![While recording, the voice level and 0:07 take the place of the three playback keys, next to a red stop button](screenshots/recording/recording.jpg)

The screenshots come from Chrome with a [microphone made by the tests](../e2e/microphone.ts). It hums evenly, so the bars look very regular.

## Starting

### The browser asks for the microphone

If the browser is going to ask, the player explains that first. “Weiter” opens the browser's question. To see it again in Chrome, click the icon next to the address and reset the permission for the microphone.

![Darf Onilo dich hören? points at the round button, which says Abbrechen](screenshots/recording/ask.jpg)

### Waiting for the microphone

There is no time limit for the browser's question. Once the microphone is open, the player waits up to five seconds for its first sound, because a wireless headset can be slow. If none arrives, it says that the microphone isn't working. If something else takes too long, it says “Die Aufnahme hat nicht geklappt.” “Abbrechen” stops the waiting.

![The round button shows a loading circle above Abbrechen, and the playback keys are disabled](screenshots/recording/waiting.jpg)

### Countdown

The round button counts 3, 2, 1. The story stands still, so the child can look at the first words. Then the story and the recording start together. Nothing said before that is recorded. “Abbrechen” or another tab stops the countdown.

![The round button shows a 3 above Abbrechen, and the story stands still](screenshots/recording/countdown.jpg)

### Blocked microphone

Click the icon next to the address, block the microphone and press “Vorlesen und aufnehmen”. The story still plays. Allow the microphone again and press “Nochmal versuchen”.

![Das Mikrofon ist gesperrt. Erlaube es oben neben der Adresse.](screenshots/recording/blocked.jpg)

### Missing or busy microphone

Both states are rare. To see one, paste its line into the browser's console, then press “Vorlesen und aufnehmen”. A reload brings the real microphone back.

```js
// Missing
navigator.mediaDevices.getUserMedia = async () => { throw new DOMException("", "NotFoundError"); };
// Busy
navigator.mediaDevices.getUserMedia = async () => { throw new DOMException("", "NotReadableError"); };
```

| Missing | Busy |
| --- | --- |
| ![Ich finde kein Mikrofon. Schließe ein Mikrofon an und versuche es nochmal.](screenshots/recording/missing.jpg) | ![Das Mikrofon geht gerade nicht. Vielleicht benutzt es ein anderes Programm.](screenshots/recording/busy.jpg) |

## While recording

The story plays without sound, so the narrator doesn't end up in the recording. Pausing, jumping and changing the speed are locked, also for the keyboard. The sound and “Vollbild” still work. “Aufnahme stoppen” ends the recording. If it is shorter than one second, it is dropped, and the story goes back to where it was.

### Headphone hint

Press “Ton aus” while recording to hear the story. The hint appears once per recording and leaves after five seconds, or when the sound goes off again.

![Mit Kopfhörern hört man nur deine Stimme. points at Ton aus](screenshots/recording/headphones.jpg)

### Silent microphone

Mute the microphone, for example with the switch on a headset, and record for more than five seconds. “Ich höre dich nicht” replaces “Du nimmst auf” until sound arrives. A child who pauses doesn't trigger it, because even a quiet room makes some noise.

![Flat bars above Ich höre dich nicht](screenshots/recording/silent.jpg)

If there was no sound until the end, this message appears. The recording can still be submitted.

![The flat timeline of a silent recording, with Wir konnten dich nicht hören. Prüfe das Mikrofon und lies nochmal vor.](screenshots/recording/not-heard.jpg)

Without a mute switch, paste this into the console before recording:

```js
navigator.mediaDevices.getUserMedia = async () => {
  const context = new AudioContext();
  const microphone = context.createMediaStreamDestination();
  const silence = new ConstantSourceNode(context, { offset: 0 });
  silence.connect(microphone);
  silence.start();
  return microphone.stream;
};
```

### Interruption

Switch to another tab while recording and come back. The recording ended when you left. The part up to there can be played and submitted.

![The review with the message Die Aufnahme ist zu Ende, weil du die Seite verlassen hast.](screenshots/recording/interrupted.jpg)

There are four reasons, each with its own message:

| What happened | How to get there |
| --- | --- |
| The child switched tabs | Open another tab |
| The microphone is gone | Pull out a USB microphone |
| The story stopped loading for five seconds | Set the network to “Offline” in the developer tools. Chrome first plays what it has already loaded |
| The browser paused the story | I haven't seen it happen in a real browser |

While the story loads, the recording waits too. If Chrome doesn't report that the story stands still, the player notices it about 0.2 seconds later. Voice and picture can then be that far apart.

## Review

The timeline now belongs to the recording. It starts at 0:00 and shows how loud the voice was. The story plays without its own sound, and the volume controls the voice. The timeline counts real time: 30 seconds of story read with “Langsamer” are 40 seconds long.

![The recording at 0:03 of 0:12, with Löschen, Nochmal and Abgeben](screenshots/recording/review.jpg)

“Nochmal” starts again at the same place and the same speed. The child can stop at a different point. The old recording stays until the new one is at least one second long. “Löschen” asks first.

![Aufnahme löschen? Dann ist sie weg.](screenshots/recording/delete.jpg)

## Submitting

### First submission

“Abgeben” asks for an animal and a name with up to 40 characters. Press “Abgeben” in the dialog without filling in anything to see both errors.

| Empty | With errors |
| --- | --- |
| ![Wer bist du? with six animals and a name field](screenshots/recording/submit-first.jpg) | ![Wähle zuerst ein Tier. and Schreibe hier deinen Namen. below red borders](screenshots/recording/submit-errors.jpg) |

At 200% zoom, the form scrolls and the buttons stay visible.

![The dialog in a small window, with the lower animals cut off by the buttons](screenshots/recording/submit-small.jpg)

After saving, the story is paused where the passage started.

![Deine Aufnahme ist abgegeben. appears above the round button, with the story at 0:33](screenshots/recording/submitted.jpg)

Teachers find it under “Aufnahmen” on the starting page. [Assessing](assessment.md) goes on from there. The recording [keeps its video](adr/0005-submissions-keep-their-context.md), even if a teacher deletes the story.

### Second submission

Submit again in the same tab. The player remembers the child until the tab is closed. “Nein, jemand anderes” opens the empty form.

![Bist du Leni? with a rabbit, Nein, jemand anderes and Ja, abgeben](screenshots/recording/submit-again.jpg)

### Failed save

Record something, paste this into the console and submit. The dialog stays open, and the recording isn't lost. A reload repairs saving.

```js
IDBObjectStore.prototype.put = () => { throw new DOMException("", "QuotaExceededError"); };
```

![Das Abgeben hat nicht geklappt. Deine Aufnahme ist noch da.](screenshots/recording/not-saved.jpg)

The same message is expected in private Safari windows, because WebKit stores no files there. I saw it in a private window of Playwright's WebKit.

## Leaving

Press “Startseite” or the browser's Back button before submitting. While recording, this stops the recording first and then asks.

![Deine Aufnahme ist noch nicht abgegeben. Wenn du jetzt gehst, ist sie weg.](screenshots/recording/leave.jpg)

For a reload or a closed tab, the browser shows its own warning. Without a recording to lose, nobody is asked.

## Verification

**With a real microphone.** I recorded and listened with AirPods Pro in desktop Chrome and Safari. These also worked: the browser's question and the explanation before it, “Ich höre dich nicht” with the input volume at zero, reading very quietly, listening without headphones, pulling out the microphone and “Langsamer”.

**Voice and picture.** I also recorded near the end of a video of 15 minutes and 473 MB. By ear, voice and picture were together in both browsers. Measured, they were at most 0.02 seconds apart in Chrome after the first second. In Safari it was up to half a second, and one replay may have been silent ([#29](https://github.com/krachtstefan/onilo-boardstory-player/issues/29)).

**With VoiceOver.** I recorded, listened and submitted in Safari 27.0.1. VoiceOver read the countdown, “Du nimmst auf”, “Die Aufnahme ist fertig” and the message about a missing name. It didn't read “Deine Aufnahme ist abgegeben” ([#28](https://github.com/krachtstefan/onilo-boardstory-player/issues/28)). The [results](https://github.com/krachtstefan/onilo-boardstory-player/issues/9#issuecomment-8116124597) list every step, and [Accessibility](accessibility.md#checked-by-hand) says where I used the mouse.

**By script.** [Playwright](../e2e/recording.spec.ts) records, listens and submits in Chrome with the microphone described above. The recorder, the audio file and the playback are real. I also ran these tests in Playwright's WebKit 27.2, with a small change to the microphone. That is Safari's engine, but not Safari.

**Still open** ([#39](https://github.com/krachtstefan/onilo-boardstory-player/issues/39)):

- Another tab during a recording with a real microphone
- Media keys during a recording
- A wireless headset that starts more slowly than AirPods
