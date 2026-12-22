# Between Tenses

[Play Between Tenses](https://roberto-rodri.github.io/Scoreboard/) · [Print the nine sentence cards](output/pdf/between-tenses-cards.pdf) · [Read the teaching script](LESSON.md)

Can you spot three grammar mistakes in nine sentences? Between Tenses is an English learning game about the **present perfect continuous**. Play in a browser or gather around a table with a teacher, printed cards and a red button.

The game started at an English fair. After a short lesson, students pressed a physical button, searched for incorrect sentences and pressed the button again to stop the timer. The fastest players won prizes. This edition keeps that classroom challenge and adds a way to learn and play independently.

## What learners practice

A learner can recite *have or has + been + verb-ing* and still overlook the gap in “We have waiting since noon.” In Between Tenses, learners read complete sentences, identify mistakes and explain how to repair them. Only a round with all three mistakes found qualifies for the leaderboard.

Both modes use the **same nine numbered sentences**. A card keeps its number, wording, correction and explanation wherever it appears. Each round follows the same sequence of practice, preparation, timed search, review and replay.

## Play online

1. Choose **Online** and press **Play** for the [narrated lesson](https://roberto-rodri.github.io/Scoreboard/#listen). The computer guide pauses for three untimed questions about Maya’s reading time, *have* or *has*, and *for* or *since*. You can replay a clip, open its transcript, or choose **Read instead** to practice at your own pace.
2. Enter a nickname and choose **Get ready**. The clock stays at zero until you press the red **Start** button or **Enter**.
3. Select three incorrect sentences from the shuffled grid. Select a card again to change your mind. Press **Finish** to stop the clock.
4. Explain one correction aloud. Try the new example using *since* and *for* before revealing both sentences. Choose **Play again** to shuffle the same nine cards.

The speaker button mutes both the voice and sound effects. The lesson includes captions, hints and different sounds for a correct answer and a retry. During the race, all cards sound alike when you select them so everyone has to read the sentences.

## Run a classroom event

1. Choose **Physical** and print the cards on Letter or A4 paper. Cut along the lines. Keep each number with its sentence.
2. Teach the tense in person using the [short script and answer key](LESSON.md). The app skips the online lesson in this mode.
3. Connect a USB button configured to send **Enter**. Choose **Test the buzzer**, press and release twice, then check that both **Start** and **Stop** light up. This test saves no score. A keyboard or the on-screen red button also works for a round. Use the same computer and browser for the event.
4. Shuffle the cards and lay them face up under a cover. Enter a unique nickname and choose **Get ready**.
5. The player presses the red button once. Uncover all nine cards at that moment. The player collects three cards with mistakes and presses again. The clock stops immediately.
6. Keep the check off the projector. Select the three numbers the player handed in and choose **Check cards**. The result shows the score with the corrections hidden.
7. On a private screen, choose **Show teacher review** for the same explanations and follow-up example as online. Ask for one correction aloud. Hide the answers, return all nine cards, shuffle and cover them, then choose **Next player**.

For a prize round, keep waiting players away from the cards and answer review. Players can memorize the numbers after a round. Use the fresh example to check whether they can apply the rule.

## Scoring and privacy

Online and physical play have separate top tens because searching a table and reading a screen take different amounts of time. Each board keeps the fastest qualifying time per nickname, ignoring capitalization. Ties stay in the order recorded. Times show minutes, seconds and hundredths.

The game stores scores and the sound preference in this browser. It never sends nicknames or answers to a server. If browser storage is unavailable, scores last only for the current page session. Use **Leaderboard** to clear a mode’s results before a new event. For a prize round, keep the facilitator in charge of the device.

## Run locally

The playable site uses HTML, CSS and JavaScript modules. Serve the `docs` folder from the repository root with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Open [localhost on port 8000](http://127.0.0.1:8000/). No database or package installation is needed. For seeking within the voice clips, use a server that supports HTTP byte ranges or the hosted game. Run the deck, scoring and sound tests with Node.js 18 or later using `node --test tests/game.test.mjs tests/sounds.test.mjs`.

GitHub Pages serves `/docs` on the `codex/tense-trek` branch. The lesson questions live in `docs/lesson.mjs`. The player in `docs/voice.mjs` follows the caption and illustration timings in `docs/cues.mjs`. The browser generates the sound effects in `docs/sounds.mjs`. The cards and scoring live in `docs/game.mjs` and the screens in `docs/app.mjs`. If you change the printed deck, reprint it and update the answer key and tests.

## Project history and credits

Roberto Rodri created the original activity and scoreboard and recorded the four voice clips for this lesson. The first project also used a Roblox classroom simulation. The earlier web and backend prototypes remain in `frontend/` and `backend/`. The current browser game runs independently of Roblox and those prototypes.

This edition was developed with help from OpenAI Codex, including the original SVG illustrations of the computer guide, red buzzer and sky. The game uses [Nunito](docs/assets/nunito-license.txt). The earlier artwork made with OpenAI image generation and the [Jersey 10](docs/assets/jersey-10-license.txt) font remain in the repository. Both fonts use the SIL Open Font License.

For more practice, see the British Council’s [lesson on the present perfect simple and continuous](https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/present-perfect-simple-continuous).
