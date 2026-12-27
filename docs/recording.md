# Recording in `/player`

Open “Geschichte ansehen” on the [starting page](screenshots/player/home.jpg) and go to the text you want to read. Press “Vorlesen und aufnehmen”. After a [countdown](#countdown), the recording starts there. In the last second of the story it starts from the beginning.

![While recording, the voice level and 0:07 take the place of the three playback keys, next to a red stop button](screenshots/recording/recording.jpg)

I took the screenshots in Chrome with a [microphone made by the tests](../e2e/microphone.ts), whose hum rises and falls evenly. That's why the bars look so regular. [Listening](listening.md) describes the rest of the player.

## Starting

### The browser asks for the microphone

If Chrome is going to ask, the player explains that first. “Weiter” opens the browser's question. To see it again later, click the icon next to the address and reset the permission for the microphone.

![Darf Onilo dich hören? points at the round button, which says Abbrechen](screenshots/recording/ask.jpg)

### Waiting for the microphone

Take as long as you need to answer the browser's question. Once the microphone opens, the player has five seconds to start the recording, not counting the countdown. “Abbrechen” stops waiting.

The story stays paused until the microphone sends sound. A wireless headset can take a few seconds. If nothing arrives in time, the player says that the microphone isn't working. If sound arrives but the recorder or the picture takes too long to start, the player turns off the microphone and says “Die Aufnahme hat nicht geklappt.”

![The round button shows a loading circle above Abbrechen, and the playback keys are disabled](screenshots/recording/waiting.jpg)

### Countdown

Once the microphone sends sound, the round button counts 3, 2, 1. The story stands still, so the child can look at the first words. Then the story and the recording start together. Nothing said during the countdown is recorded. “Abbrechen” stops it, and switching tabs does too. “Nochmal” counts down again.

![The round button shows a 3 above Abbrechen, and the story stands still](screenshots/recording/countdown.jpg)

### Blocked microphone

Click the icon next to the address, block the microphone and press “Vorlesen und aufnehmen”. The story still works. “Nochmal versuchen” starts the recording once the microphone is allowed again.

![Das Mikrofon ist gesperrt. Erlaube es oben neben der Adresse.](screenshots/recording/blocked.jpg)

### Missing or busy microphone

Without a microphone, or if another program is using it, the message says which it is. Few computers get into either state by themselves. Paste one of these lines into the browser's console, then press “Vorlesen und aufnehmen”. A reload brings the real microphone back.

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

The story plays without sound, so the narrator doesn't end up in the recording. Pausing, jumping and changing the speed are locked, also for the keyboard. “Ton aus”, the volume and “Vollbild” still work. Press “Aufnahme stoppen” to finish. A recording under one second is dropped, and the story goes back to where it was.

### Headphone hint

Press “Ton aus” while recording to hear the story. The hint appears once per recording and leaves after five seconds, or when the sound goes off again. If you turn the sound on with the volume under “Mehr”, the hint waits until “Mehr” is closed.

![Mit Kopfhörern hört man nur deine Stimme. points at Ton aus](screenshots/recording/headphones.jpg)

### Silent microphone

Mute the microphone, for example with the switch on a headset, and record for more than five seconds. The bars go flat and “Ich höre dich nicht” replaces “Du nimmst auf”. It changes back when sound arrives. A child who pauses doesn't trigger it, because even a quiet room makes some noise.

![Flat bars above Ich höre dich nicht](screenshots/recording/silent.jpg)

Stop without having made a sound to get this message. The recording can still be submitted.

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

Switch to another tab while recording and come back. The recording ended when you left, and the part up to there is ready to play or submit.

![The review with the message Die Aufnahme ist zu Ende, weil du die Seite verlassen hast.](screenshots/recording/interrupted.jpg)

The message names one of four reasons:

| What happened | How to get there |
| --- | --- |
| The child switched tabs | Open another tab |
| The microphone is gone | Pull out a USB microphone |
| The story stopped loading for five seconds | Set the network to “Offline” in the developer tools. Chrome first plays what it has already loaded |
| The browser paused the story | I haven't seen it happen in a real browser |

While the story loads, the recording waits with it, so the voice still fits the picture afterwards.

## Review

The timeline now belongs to the recording. It starts at 0:00 and shows how loud the voice was. The story plays without its own sound, and “Ton aus” and the volume control the voice. After “Langsamer” the timeline counts the time of the voice. A passage of 30 seconds is 40 seconds long.

![The recording at 0:03 of 0:12, with Löschen, Nochmal and Abgeben](screenshots/recording/review.jpg)

“Nochmal” records the same passage again at the same speed. The old recording stays until the new one is at least one second long. “Löschen” asks first.

![Aufnahme löschen? Dann ist sie weg.](screenshots/recording/delete.jpg)

## Submitting

### First submission

“Abgeben” asks for an animal and a name. Press “Abgeben” in the empty dialog to see both errors.

| Empty | With errors |
| --- | --- |
| ![Wer bist du? with six animals and a name field](screenshots/recording/submit-first.jpg) | ![Wähle zuerst ein Tier. and Schreibe hier deinen Namen. below red borders](screenshots/recording/submit-errors.jpg) |

At 640 × 400, the space left at 200% zoom, the form scrolls and the buttons stay visible.

![The dialog in a small window, with the lower animals cut off by the buttons](screenshots/recording/submit-small.jpg)

After saving, the story is paused where the passage started.

![Deine Aufnahme ist abgegeben. appears above the round button, with the story at 0:33](screenshots/recording/submitted.jpg)

Teachers find it under “Aufnahmen” on the starting page. [Assessing](assessment.md) goes on from there.

Deleting an uploaded story in the editor removes it from the list along with its sections. Submitted recordings keep their video. If the teacher deletes the story in another tab before the first submission, the open player saves the video again with the recording. The story stays off the list.

### Second submission

Record and submit again in the same tab. The player remembers the child until the tab is closed. “Nein, jemand anderes” opens the empty form.

![Bist du Leni? with a rabbit, Nein, jemand anderes and Ja, abgeben](screenshots/recording/submit-again.jpg)

### Failed save

Record something, paste this into the console and submit. The dialog stays open and the recording isn't lost. After a reload, saving works again.

```js
IDBObjectStore.prototype.put = () => { throw new DOMException("", "QuotaExceededError"); };
```

![Das Abgeben hat nicht geklappt. Deine Aufnahme ist noch da.](screenshots/recording/not-saved.jpg)

A private Safari window should show the same message, because WebKit doesn't store files there. I saw it in a private window of Playwright's WebKit.

## Leaving

Press “Startseite” or the browser's Back button before submitting. While recording, this stops the recording first and then asks.

![Deine Aufnahme ist noch nicht abgegeben. Wenn du jetzt gehst, ist sie weg.](screenshots/recording/leave.jpg)

Reloading the page or closing the tab shows the browser's own warning. Without a recording to lose, nobody is asked.

## Verification

I recorded and listened with AirPods Pro in desktop Chrome and Safari. In Chrome the voice was about 0.2 seconds late and jumped once a second. Now the silent picture slows down for a moment until both are together. The browser's question and the explanation before it, “Ich höre dich nicht” with the input volume at zero, reading very quietly, listening without headphones, pulling out the microphone and “Langsamer” worked too.

With a 473 MB video of 15 minutes, I recorded near the end in both browsers. Voice and picture sounded together in review. Measured, they stayed within 0.02 seconds in Chrome after the first second. In Safari they were up to half a second apart, and one replay may have been silent ([#29](https://github.com/krachtstefan/onilo-boardstory-player/issues/29)).

I also recorded, listened and submitted in Safari 27.0.1 with VoiceOver and the keyboard. VoiceOver read the countdown, “Du nimmst auf”, “Die Aufnahme ist fertig” and the message about a missing name. It didn't read “Deine Aufnahme ist abgegeben” ([#28](https://github.com/krachtstefan/onilo-boardstory-player/issues/28)). The [results](https://github.com/krachtstefan/onilo-boardstory-player/issues/9#issuecomment-8116124597) list every step.

These checks are still open:

- Switching tabs and pressing the media keys while recording
- A wireless headset that starts more slowly than AirPods

The Playwright tests record, listen and submit in Chrome with the microphone described above. The recorder, the audio file and the playback behind it are real. The voice began about 10 ms after the picture, and loading pauses left no gap. A pause that the browser doesn't report can move the voice by up to 0.2 seconds.

I also ran the recording tests in Playwright's WebKit 27.2, with a small change to the test microphone. Starting, silence, a lost microphone, sync at both speeds, volume and leaving passed there. In a normal profile, a script submitted twice and found both audio files in the database. That isn't Safari with a microphone, so the list above applies to Safari too.
