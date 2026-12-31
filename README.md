<p align="center"><img src="assets/icon.png" width="120" alt="Platypus logo"></p>

<h1 align="center">Platypus</h1>

<p align="center">A meeting companion for Windows that listens, suggests answers and writes your notes.<br>It runs on your own PC, works offline, and has no paid features.</p>

![The live window during a session](docs/live-window.png)

## Contents

- [What it does](#what-it-does)
- [What you need](#what-you-need)
- [Install](#install)
- [Your first session](#your-first-session)
- [Question bank](#question-bank)
- [Use your own AI key](#use-your-own-ai-key)
- [Privacy](#privacy)
- [Use it responsibly](#use-it-responsibly)
- [How it works](#how-it-works)
- [Speed and accuracy](#speed-and-accuracy)
- [Problems and fixes](#problems-and-fixes)
- [For developers](#for-developers)
- [Credits](#credits)

## What it does

**During a call**

- Writes a live transcript of both sides, from your microphone and the computer's sound. No bot joins the call.
- Suggests an answer when the other person asks a question. It follows their whole turn, so a pause in the middle of a question does not cut it short.
- Shows a saved answer at once when the question is in your question bank, and asks the AI for everything else.
- Recaps the conversation, lists tasks, explains a term, or reads the text on your screen.
- Stays in a see-through window at the top of the screen, which you can move, resize and fade.

**After a call**

- Writes notes with decisions and action items, in a layout that suits the type of meeting.
- Drafts a follow-up email. Nothing is sent for you.
- Searches everything that was said, and answers questions across past meetings.
- Exports to Markdown, PDF, text or JSON, or sends notes to Slack, Discord, Zapier and similar by webhook.

**Made to fit you**

- Add your background, a job post, notes and reference files, so answers are true to you.
- Nine built-in modes, such as sales, lecture, support and interview practice, plus your own modes and buttons.
- Add names and special words. Platypus corrects words that sound like them, which helps most with accents.
- English by default, with optional Hindi and mixed Hindi-English.

## What you need

| | Minimum | Recommended |
|---|---|---|
| Windows | 10 or 11, 64-bit | Windows 10 version 2004 or newer |
| Memory | 4 GB, with the smaller AI model | 8 GB or more |
| Free disk space | About 2 GB | About 5 GB |
| Internet | Only for the first download | |

No graphics card is needed. The minimum figures are estimates; Platypus has been tested on one PC, a 12th-generation Intel Core i5 with 16 GB of memory.

## Install

There is no ready-made download yet, so you build the app once. You need [Node.js](https://nodejs.org) 22 or newer and [Git](https://git-scm.com).

```powershell
git clone https://github.com/Jatink1210/platypus.git
cd platypus
npm install
npm run pack
```

Then open `App\Platypus.exe`. To try it without building, run `npm start` instead.

On first run, Platypus picks models that suit your PC and downloads them. Each download is checked before it is used.

| Model | Used for | Size |
|---|---|---|
| Parakeet 110M | Hearing English, fast on old PCs | 108 MB |
| Parakeet 0.6B (optional) | Hearing English more accurately, best with accents | 488 MB |
| Omnilingual 300M (optional) | Hearing Hindi | 280 MB |
| Gemma 4 E2B | Writing answers and notes | 3 GB |
| Qwen 3.5 0.8B | The same, on PCs with little memory | 533 MB |

To move Platypus to another PC, copy the `App` folder. Leave out `App\data` if it is for someone else, because it holds your meetings and profile.

## Your first session

1. Open **About me** and paste your background.
2. On the home page, click **Check before a call**. It tests the microphone, the call sound, speech recognition and the AI.
3. Choose a mode and click **Start listening**.
4. Join your call as usual. Headphones give the best results.
5. Click **End** when you finish. Your notes are written straight away.

![The home page](docs/home.png)

| Shortcut | What it does |
|---|---|
| `Ctrl` + `Alt` + `A` | Suggest what to say |
| `Ctrl` + `Alt` + `S` | Read the text on the screen |
| `Ctrl` + `Alt` + `U` | Show or hide the live window |

## Question bank

Platypus comes with 219 questions and answers on AI, machine learning, deep learning, linear algebra, algorithms and computer science. Add your own by dropping a file on the **Question bank** page.

![The question bank](docs/question-bank.png)

| File | How to lay it out |
|---|---|
| Excel, CSV | One column called *Question* and one called *Answer* |
| Word, PDF, text | `Q:` and `A:` lines, or each question ending in `?` with its answer below |
| JSON | A list of `{ "question": "...", "answer": "..." }` |

```text
Q: What is our refund policy?
A: Customers can return a product within 30 days for a full refund.

Q: How long does setup take?
A: About ten minutes.
```

- Questions without answers are fine. The AI can write them, and marks each one for you to check.
- Add other wordings to a question so it is recognised however it is asked.
- Use **Try it** to see which answer a question brings up.
- Switch any set on or off.

## Use your own AI key

The offline AI is free and private. An online service is often more accurate, and you can use your own key for Groq, Google Gemini, OpenAI, Anthropic, OpenRouter, or any service that works like OpenAI. Ollama works too, without a key.

![AI and keys](docs/ai-and-keys.png)

1. Open **AI and keys** and choose a service.
2. Paste your key and click **Save and test**. Platypus checks it, lists the models and times a real answer.
3. Click **Use this**.

If the service fails or goes quiet during a call, the offline AI takes over. The service may charge you for what you use.

## Privacy

- **On your PC:** meetings, notes, your profile and your questions stay in `App\data`. There are no accounts and no tracking.
- **Audio:** sound is turned into text and then discarded. No recordings are kept.
- **Online AI:** only if you choose it. The question, your profile and matching passages from your files are then sent to that service. Writing notes or asking about past meetings sends that text too.
- **Keys:** encrypted for your Windows account. They do not work on another PC.
- **Screen sharing:** Platypus asks Windows to leave its windows out of screen shares and recordings, so your notes stay private while you present. You can turn this off in Settings. It needs Windows 10 version 2004 or newer; older versions show a black box. It does not hide the app from software on your own PC, or from a camera.
- **Backups:** the data file is backed up once a day, and the last five copies are kept. They are on the same PC, so copy `App\data` somewhere safe now and then.

## Use it responsibly

- Tell people when you are transcribing them. In many places the law requires it.
- Follow the rules of your workplace, school, interview or exam. Some do not allow assistants.
- Check what it writes. AI answers can be wrong, especially when a word was misheard.

## How it works

```mermaid
flowchart LR
  Mic[Microphone] --> Hear
  PC[Computer sound] --> Hear
  Hear[Speech recognition] --> Turn[Follow the speaker's turn]
  Turn -->|question| Bank{In the question bank?}
  Bank -->|yes| Show[Live window]
  Bank -->|no| AI[Offline or online AI]
  AI --> Show
  Hear --> Store[(Meetings on this PC)]
  Store --> Notes[Notes and email]
```

- **Two passes over speech.** A small model follows live, and a larger one writes the final line.
- **Answers start early.** Platypus begins as soon as the words form a complete question, and redoes the answer in place if the person carries on.
- **Noise is handled gently.** In testing, cleaning the sound before recognition added mistakes. The cleaned copy is used only to tell when someone is speaking.
- **Speech runs in its own process.** If it stops, it restarts without ending the session. The same goes for the AI and the live window.

## Speed and accuracy

Measured on the test PC described above, with recordings of real speakers. Your results will differ.

| | Result |
|---|---|
| Answer appears after the speaker stops | About 1 second, typically |
| Answer complete | About 2.5 seconds |
| Saved answer | Almost at once when the question is recognised |
| Words wrong, Indian English, 30 speakers | 7.4% with the larger model, 9.7% with the smaller |
| Letters wrong, Hindi, 19 recordings | About 10% |

These are small tests, not a formal benchmark. Hindi is slower than English.

## Problems and fixes

| Problem | Try this |
|---|---|
| Nothing appears for the other person | Check that the call plays through this PC, then run **Check before a call** |
| Your own words do not appear | Choose your microphone in **Settings**. Avoid "Stereo Mix", which is not a microphone |
| Their words appear as yours | Wear headphones, so the microphone does not pick up the speakers |
| Names are misheard | Add them under **Names and special words** in Settings |
| Answers are slow | Set **Answer length** to Short, close heavy programs, or use an online service |
| The window is in the way | Fade it with the slider, or press `Ctrl` + `Alt` + `U` |
| Something else | Errors are listed in `App\data\log.txt`. It is meant for errors only, but look through it before sharing |

## For developers

```powershell
npm start       # run from source
npm test        # run the checks
npm run pack    # build App, keeping its data and models
```

| Folder | What is in it |
|---|---|
| `src/main` | App logic: sessions, AI, question bank, storage, downloads |
| `src/asr` | Listening: speech detection, recognition and text clean-up |
| `src/ui` | The windows, in plain HTML, CSS and JavaScript |
| `src/knowledge` | The built-in questions and answers |
| `test` | Automated checks |

Built with Electron. There is no framework and no bundler, so what you read is what runs. `App`, models and personal data are ignored by Git.

## Credits

Platypus is independent, original work. It builds on:

- [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) for running speech models (Apache-2.0)
- [Parakeet](https://huggingface.co/nvidia) speech models by NVIDIA (CC BY 4.0), converted by the sherpa-onnx project
- Omnilingual ASR by Meta (Apache-2.0)
- Silero VAD and GTCRN (MIT)
- [llama.cpp](https://github.com/ggml-org/llama.cpp) for running language models (MIT)
- Gemma 4 by Google and Qwen 3.5 by Alibaba (Apache-2.0)
- [Electron](https://www.electronjs.org) (MIT), PDF.js (Apache-2.0), Mammoth (BSD-2-Clause) and JSZip (MIT)

## License

No license has been chosen yet, so all rights are reserved. You may read the code here. Please ask before reusing it.
