# Go Coach: the map

The whole app on one page: every feature, the files that run it, whether it works, and Boon's current decisions about it.
Anyone taking over (a Claude session or a programmer) starts here. Last updated 1 Dec 2026.

## How the documents fit together

- **This map** (`docs/overview.md`): what the app is and does **now**, and Boon's decisions as they stand. Update it in the
  same change as the code: a feature's status, its files, a new or changed decision (in the area it belongs to), and the list
  of work waiting in pull requests.
- **The code journal** (`docs/code-journal/`): one note per working session, phone, cloud or laptop, named
  `YYYY-MM-DD-HHMM.md`: what was asked, what changed, what Boon decided and why, what is left, how to try it. The newest notes
  show the latest state of the code. Older decisions with their full reasons are in
  `docs/code-journal/decisions-until-2026-12-01.md` (the old decisions file, kept as history).
- **`CLAUDE.md`**: the rules for working on the code (Boon's rules 1 to 9), how to check work, how to put a change live.
- Details elsewhere: `lessons/README.md` (puzzle and lesson file format), `docs/text/README.md` (the wording files),
  `tools/katago/README.md` (KataGo, used only on a developer's computer), `docs/supabase/` (the cloud tables).

**Status words used below**

- **Live**: in `main` and on https://go-coach.pages.dev. "Live" means it is in the app; it does not mean every case has been
  checked in a browser (the tests check the logic, not the screen).
- **Board only**: tried on the Live Go Board (below), not yet in Go Coach.
- **Waiting**: built on a branch, in an open pull request, not merged.
- **Planned**: decided or discussed, not built.
- **Problem**: known not to work, or to work badly.

## What Go Coach is

The beginner's Go app by Boon Ong: a web app that installs on a phone (a PWA: plain JavaScript files loaded by `index.html`,
no build step, no libraries). Live at https://go-coach.pages.dev (Cloudflare Pages, published automatically from `main` on
GitHub, lotr2929/go-coach). Free beta now; subscriptions planned for the new year. Its aim: show competitive people, with
evidence, that restraint wins (Go as a war you win by building, not destroying). It stays local: rules and random play-outs, no
neural network and no AI service in the app. A separate later app, World of Go, will have the neural network (some files still
say "World of Go" in their first line; they are Go Coach's).

**How the code is put together.** `index.html` loads about 60 small script files in order (each under 500 lines). `util.js`
creates the shared object `window.GC` (written `G` in the files); each file adds its functions to it, and `main.js` starts the
app last. Files that need no screen (the engine, the coach's brain, the wording) also run in Node, so `node test.js` can test
them. `sw.js` is the offline cache; its version number (`node bump-version.js`) makes installed copies update.

## Modes and layouts

- **Play mode**: a normal, silent game against the computer, like a real game of Go. The stone counts and prisoners show; no
  move notes, Territory, Shapes or score bar (`play.js` `playSilent()`); the Territory and Shapes tabs are hidden, not greyed (Boon, 14 Dec 2026). There is no Analyse or hint in Play mode: the Analyse
  button is hidden, and typing "analyse", asking for a hint or anything else that needs the coach switches to Coach mode
  first (Boon, 1 Dec 2026; `coaching.js` `toCoach`, `play.js`). **Live.**
- **Coach mode**: the same game with the coach advising on every move you make, hover notes, Territory, Shapes and the score
  bar. Switched on by the mode button or by typing "Coach me". The coach introduces itself once a session. **Suggested moves**
  (letters A to E on the board) are off when Coach mode starts: the coach tells you to type "Show suggestions". "Show
  suggestions" switches to Coach mode with suggestions (from Play mode too); "Stop suggestions" or "No suggestions" turns them
  off. There is no Play mode with suggestions (Boon, 1 Dec 2026). **Waiting** (PR #69; on the board). In `main` today Coach
  mode always suggests moves and analyses as soon as it is switched on.
- **Puzzle mode**: tap the title "Go Coach" (or its logo). Puzzles at the player's grade, one after another, with a streak of
  days. Only "Back to game" at the top; Hint, Previous puzzle, Next puzzle and Puzzles list as buttons in the chat; four
  video-style buttons under the board. `gcmode.js`, `learn.js`. **Live.**
- **Full-screen board** (the button beside the prisoners): the board as large as the screen, with Pass, Resign and New, and
  no coach; in a game against the computer the Computer panel lists its moves (`boardbig.js`, `computer.js`). **Live.**
  Boon's later decision (28 Nov 2026): **three modes only, Play, Coach and Puzzles, no Game mode**: the board's expand arrow
  shows only while a reading page is open, and the full screen ends when the page closes (boardbig.js). **Live** (14 Dec 2026).
- **The chat full screen**: the button at the top right of the chat, or swiping up on the chat. Covers the app (not the
  phone's full screen, so Chrome shows no notice); only the button shrinks it; the Ask row stays above the keyboard.
  `chat.js`, `style.css`. **Live** (1 Dec 2026).

## The game against the computer

- **Rules and scoring**: `engine.js` (rules, captures, ko, area scoring with dead stones, SGF of the game).
- **Choosing the rules by typing** (Boon, 1 Dec 2026): "What rules are we using?" lists the rules in force and six to tap
  (Chinese, Japanese, Korean, AGA, Ing, New Zealand); "Use Japanese rules" (or "Japanese rules", "Play by ...") changes them at
  once, mid-game too. "Rules" alone also shows the rules in force and how to change them (the teacher stays on
  "teach me the rules" and "basic rules"). The count at the end, the komi, the coach's estimate (the bar, Analyse) and the game record follow; suicide
  of two or more stones is allowed under New Zealand and Ing rules. Two ways of counting underneath: area (Chinese, AGA, Ing, New
  Zealand) and territory (Japanese, Korean: surrounded points plus prisoners); over a game they differ by exactly the stones
  Black placed minus those White placed, so the estimate converts by that. `rulesets.js` (laid over the engine's own functions; wording in
  `rulesets.md`). **Waiting** (on the branch; on the artifact).
- **The computer's strength**: `search.js` (tree search over fast random games), `rank.js` (the computer plays at a kyu rank,
  30 kyu up to 8 kyu on 9×9, 11 kyu on 13×13, 14 kyu on 19×19, measured against KataGo; no more Easy, Medium and Hard). The New
  game box offers "Computer's rank", starting at the player's grade. **Live.** A Settings choice "Computer's rank" with Auto (at
  your grade): `computerrank.js` (Settings > Computer). **Waiting** (on the branch; on the artifact).
- **Resigning and passing**: the computer resigns when clearly lost and passes first when nothing is left (`endgame.js`).
  **Live.**
- **Playing**: `play.js` (new game box, turns, undo and redo, hints, scoring, result), `movetree.js` (every move as a dot; tap
  to go back), `boardbar.js` (the undo and redo triangles under the board), `setup.js` (Set up: place stones by hand),
  `board.js` (drawing the board and taps). **Live.**
- **Board sizes**: 9×9, 13×13, 19×19, with handicap. **Live.**
- **Problem**: the engine misjudges whether a big group lives; its losses are large. On a slow phone the computer plays
  somewhat weaker than measured (it thinks for a fixed time). 19×19 strength is partly estimated.

## The coach

- **Understanding typed messages**: `coach.js` (keyword rules; plain requests such as "basic rules", "show me the welcome
  message", a point such as "D4", a letter A to E). Boon's rule: anything the app has, asked for in plain words, should take the
  player there; add the obvious phrasings and a test with every feature. **Live.** Forgiving spelling slips and "Did you mean"
  buttons: **Waiting** (PR #62, `understand.js`).
- **The coach's questions and answers** (Boon, 14 Dec 2026: no FAQ page; the questions are kept and the coach uses them, so it
  seems more intelligent): `faq.js` (each question's key words: words joined by "&" must all appear, "|" gives alternatives, a
  word matches the start of a word) and `docs/text/en/faq.md` (the answer, and optionally a longer ".more" one for "tell me
  more"). Checked first, before "what does X mean", so key words must never be only a request's words (test-faq.js checks the
  requests still work). 45 questions: how Go Coach works (including the score bar, how to use the app and how credible the
  grade is), the rules (including counting and the other rule systems), playing well, and Go's world (etiquette, equipment,
  AlphaGo, players, Go's governing bodies, clubs, books). **Live** (14 Dec 2026); Go's governing bodies **Waiting** (PR #81).
- **The library** (Boon, 14 Dec 2026: "route 2", the furthest the coach can go without AI): `library.js` searches the articles in
  `docs/text/en/library.md` (28 so far: rules, liberties, atari, ko, eyes, eye shapes, seki, ladder, net, snapback, races,
  connecting, shape, opening, joseki, influence, middle game, sente, endgame, counting, komi, ranks, time, history, computers,
  players, proverbs, learning) by word matching (BM25 with Go synonyms; no AI) and shows the best paragraph; "tell me more"
  gives the whole article, also after a Go term. It is the coach's last resort before "I don't know", except that a very
  good match for a question (such as "ladder breaker") comes straight after the question store. A new article needs no code.
  **Live** (14 Dec 2026).
- **The coach's help about the app** (Boon, 14 Dec 2026: "make sure that everything about the app can be answered by Coach"):
  `docs/text/en/help.md`, 27 pages (how to use Go Coach, modes, the score bar, counts and prisoners, suggestions, Analyse, Territory, Shapes, Pass and
  Resign, New game, the Clear buttons, Undo, Set up, Save, the board's look, the chat, Puzzle mode, lessons, Kifu, reading pages,
  review, the grade, signing in, Settings, messages, updates, what goes over the internet), searched by `library.js` like the
  library. A question about the app needs a less close match than a Go question; "what does undo do?" explains the button
  instead of pressing it. Describe only what is Live; when a feature changes, change its help page. **Live** (14 Dec 2026, PR #78).
- **When the coach cannot answer** (Boon, 14 Dec 2026): "I'm sorry, this question is outside the scope of my programming. Can I
  send a copy of it to the developer so that they can improve the app?" with "Yes, send it" / "No, thanks" (`unanswered.js`);
  yes sends it as an envelope message with the position and chat (`messages.js` G.sendToDeveloper). **Live** (14 Dec 2026).
- **On the artifact**, only a message starting "Ask Claude" goes to Claude (tools/lgb/lgb.js, Boon, 14 Dec 2026): alone, it
  sends the previous question; "Ask Claude <question>" sends that one. Everything else is Go Coach's own coach.
- **Analysis, review and move feedback**: `coaching.js` (analysis on every core, `parallel.js`; the letters A to E; game
  review; the verdict on your move; the score bar showing the points lead, e.g. "● +8.5"). The coach always thinks at the
  strongest level. **Live.** A short reaction to every move in Coach mode, even when you move quickly, and the A to E
  marks off in Play mode: `coachreact.js`. **Waiting** (on the branch; on the artifact).
- **Explanations**: `commentary.js` (what a move does, in plain words), `reading.js` (reading a fight when stones are short of
  liberties: weak stones, your safety, the best move against the opponent's best answer), `explain.js` (plays two moves out
  and says why one beats the other, with points), `proverbs.js` (one real, attributed saying at the end). **Live.**
  The line under each suggestion A to E, `suggestwhy.js` (Boon, 3 Dec 2026: the old lines were vague and the same for every
  move): what is particular to that move (a capture, atari, rescue, connection or cut; else its shape next to the nearest
  stone, such as a one-point jump, knight's move, contact or shoulder hit, or the 3-3, 3-4 or 4-4 point of a corner), then
  its points from quick play-outs: A's average result, and for B to E how many points less than A and where. **Live** (14 Dec 2026).
- **Territory and Shapes tabs** under the board: `terr.js` (who owns what, from many random games), `shapes.js` and
  `shapesui.js` (good and bad shapes boxed on the board; tap a number for its explanation). Coach mode only. **Live.**
- **There is no separate lessons mode** (Boon, 14 Dec 2026): "The Lessons are taught by Coach so the mode remains the same. The only
  difference is what Coach does. Along the way, the user will also become familiar with the Coach mode." Opening a lesson
  switches to Coach mode quietly (learn.js openLesson), and the game is in Coach mode afterwards. Puzzles stay Puzzle mode's own.
- **Lessons have the Coach mode board** (Boon, 14 Dec 2026: "the board should remain the same in both Coach and Lessons mode"):
  Shapes and Territory under the board work on the lesson's position (terr.js, shapesui.js, boardbar.js; the undo arrows and Clear
  are left out, the lesson has Reset), letters and numbers follow Settings, the first tap on a point shows the same short note
  as in Coach mode (play.js moveTip, learn.js), and the score bar starts at **Komi +6.5** on an empty board, in lessons and in
  Coach mode games alike, with the estimate from the first stone (lessonscore.js, coaching.js paintPos). Puzzles keep their
  own bar and give no notes. **Waiting** (on the branch; tried on the artifact).
- **The coach's voice** (Boon): realistic, not moralistic ("here is what each move costs or gains"); evidence first, saying
  last; quotes must be real and attributed ("attributed to" until checked against a book); war vocabulary welcome, with the Go
  term in brackets. British English.

## The chat

- **How it is kept**: `chatlog.js`. One list under the session's date and time, oldest first; only the newest coach's message
  shows in full, earlier lines fold to one line (tap to open). Only New starts a new session; pull down for earlier sessions,
  folded by day. The last 100 sessions are kept on the device. **Live.**
- **Stage 1 of putting the artifact's trials into Go Coach (Boon, 13 Dec 2026: "all of them"), Live (merged 14 Dec 2026):** the metal
  board switch beside the stone counts (board.js, style.css, index.html); reasons for the suggestions A to E (suggestwhy.js, from
  PR #70); earlier chat sessions fold away when something new arrives (chatlog.js); no Game mode (boardbig.js); the game buttons
  in Boon's order with New and Set up as a pair (index.html); the Clear button under the board, undone by Undo (clearboard.js);
  the message row at the buttons' size (style.css). Stage 2 (the Moves panel, reactions, A to E off in Play mode, the computer's
  rank) and stage 3 (Learn by playing, the Basic course, the rules, the chat in sections) follow.
- **The chat in sections** (Boon, 13 Dec 2026: "the folding away is badly planned"): the chat folds by topic, not by message.
  Each thing you start (something typed, a lesson, a puzzle, the course) is a section with a heading bar and its state ("Your
  turn", "✓ Done", "✓ Answered"); the section you are in stays open in full; earlier ones fold to their bar, greyed once dealt
  with (tap to open); a new section is shown from its heading. `chatsections.js`, `panels.css`. **Waiting** (on the branch; on the artifact).
- **The panel and requests**: `chat.js` (sending, what each request does in a game, a lesson or the teacher; full screen and
  swipe up). **Live.**
- **The welcome**: `welcome.js`, `welcomeui.js`. Five choices: 1 Why Play Go?, 2 A Short History of Go, 3 Teach me, 4 Coach me,
  5 How to use the app. "Help" brings it back. It starts with a sentence saying Go Coach is in beta. **Live.**
- **The tour** ("How to use the app"): `tour.js`, a moving highlight over each part of the screen. **Live.**
- **The moves panel**: in Play mode the chat panel becomes a moves panel (every move, Black and White in two columns; tap to go
  to a move); sending a message or Analyse brings the chat back. `movespanel.js`, `panels.css`. **Waiting** (on the branch; on the artifact).

## Learning

- **Teach me** goes to the lessons. Boon's decision (28 Nov 2026): **no separate lessons in future**; the coach teaches through
  games in which the computer is set up to teach a lesson ("Learn by playing"). Learn by playing Level 1: `learnplay.js`,
  the whole game at the end of the Basic course, or on its own ("level 1", "learn by playing"). **Waiting** (on the branch; on the artifact). (PR #66 and #65 were
  earlier versions of it.) Lesson games of one whole
  game: **Waiting**, unfinished (PR #58).
- **The basic course must teach the whole game, scoring included (Boon, 13 Dec 2026).** Five steps, in order: 1 How to play;
  2 How to capture stones (with atari and suicide); 3 How to capture and protect territory; 4 How to score; 5 When to pass
  and when to resign. Advanced strategy comes after these. Boon's reason: most books teach 1, 2 and strategy, few teach 3, 4
  and 5, yet a beginner cannot finish a game without them. `lessons.js` (STEPS, the new lessons), `learn.js` (the course menu, headings, Next); **Waiting** (on the branch; on the artifact): "Teach me" starts the
  Basic course: 20 short lessons in the five steps (the fitting built-in lessons reused, plus "The aim of the game", "Capture
  the invader", "Dead stones", "Count a whole game", "Other ways of counting", "Is it time to pass?", "When to resign"), then a
  whole game to the count (Learn by playing Level 1). "Course" lists the steps with ticks. Boon goes through it step by step.
  "The aim of the game" opens Step 3, not Step 1, and no longer mentions passing (Boon, 14 Dec 2026: too hard that early), so
  Liberties is the second lesson. Next always works (Boon, 14 Dec 2026): a task left undone is skipped, not ticked, and does
  not count towards the grade. "Where to start" names each fence by its points and asks the learner to count the stones; lessons
  that are only read, and quizzes, show no score bar (lessonscore.js: it gave the answer away). **Waiting** (on the artifact).
  Lessons look like real games (Boon, 14 Dec 2026: two straight walls "isn't that a draw?"; "playing two times in a row is not
  aligned with the way the game is played"): Sealing the border, Counting the score, Neutral points, Dead stones, Count a whole
  game, Ending the game and Is it time to pass? all use one finished 9×9 game (lessons.js GAME; Black 45 to 36, and Black by 1.5
  with komi once D6 is left neutral and the dead stone is taken off). In Capture the invader White answers every move (a lesson's
  `reply`; it runs to the most liberties). In a one-move task (`solo`) each new try starts from the lesson's position, so the
  learner never has two stones of their own played in a row. **Waiting** (on the artifact).
- **Your place is kept across a reload** (Boon, 14 Dec 2026): `place.js` writes the open lesson (built-in lessons, opened again at
  their start) and the game in progress to localStorage (key gcplace, which account.js does not wipe) every two seconds and when
  the page goes away, and puts them back if less than five minutes old. sessionStorage did not survive a new artifact version.
  Settings > "Start again from the beginning" reloads with nothing kept. Opening the app later still starts new. On the Live
  Go Board, tools/lgb/boardplace.js also keeps the place in the board's database (place/now, every five seconds) and Settings
  shows "Board memory" (whether this device's storage and the database last), because the phone app lost both kinds of storage.
  update.js and the board's refresh.js no longer keep the game themselves. **Waiting** (on the artifact).
- **One numbering for the lessons** (Boon, 14 Dec 2026): headings, the lessons menu and "lesson 3" all count through the whole
  course (1 to 21), with the step shown above; "step 3" or "go to step 3" opens a step's first lesson (coach.js STEP_RE, learn.js
  openStep). "Teach me", "Lessons" and "Course" show the course as a list to tap, under a bold "Lessons":
  each step as a heading with its numbered lessons under it, then the whole game and the lessons by grade. **Waiting** (on the
  artifact).
  The lessons menu is the course, then the whole game, then the lessons by grade. The ten built-in lessons outside the course
  (eyes, connect, cut, tiger, triangle, race, ladder, net, strategy, handicap; lessons.js EXTRA) are no longer in the menu, as on
  the artifact; "lesson 22" and up still opens them. In Lesson 1 the coach says what each stone does and how the score moved
  (`stonenote.js`).
- **Lessons today**: `lessons.js` and `learn.js` (9×9 lessons in the Basic course's steps, run on the main board), `problems.js` and
  `lessonfiles.js` (lessons and puzzles as SGF files in `lessons/` and `puzzles/`, fetched from Go Coach's own site; built and
  checked by `make-lessons.js`). **Live.**
  Lessons ask rather than show (Boon, 14 Dec 2026): no lesson in the Basic course shows liberty dots, and Liberties, Groups,
  Atari, No suicide, Capture beats suicide, Ko, Capture the invader (and Connecting, Cutting, Tiger's mouth) no longer mark the
  answer with a letter: the text asks a question and the not-yet messages nudge without giving the point away. The Hint button
  still shows it. Capturing a stone: **Live** (#83). The rest: **Waiting** (on the artifact).
- **The teacher of the rules**: `curriculum.js`, `teach.js`, `teachui.js` (scripted steps; "basic rules"). **Live.**
- **Guided first game**: `guide.js`. **Live** (still uses the old easy level).
- **Explore a move**: `explore.js`, `exploreui.js` (follow a move through a few replies on a copy of the game). **Live.**
- **Famous games (Kifu)**: `kifu.js`, `kifuui.js`, `sgf.js`, the 100 games in `kifu/` (built by `make-kifu.js`). **Live.**
- **Reading pages**: `history.js`, `page.js` (Why Play Go?, A Short History of Go, the beta page; text in
  `docs/text/en/pages/`). **Live.**

## Puzzles

- **98 puzzles** (28 Nov 2026), 9×9 or from famous games: 69 at 30-25k, 20 at 25-20k, 7 at 20-15k, 2 at 15-10k. **Live.**
- **Rules**: one SGF file per puzzle in its grade-band folder (`puzzles/30-25k/`, ...; format in `lessons/README.md`).
  Numbers: Boon's account 0001 to 4999, a second account 5000 to 9999. Every answer checked by a program (`tools/lessons/` or
  KataGo), never just written; stories about a famous game come only from the game file's own details. After adding files run
  `node make-lessons.js` then `node test.js`.
- **How a puzzle should read** (Boon, 28 Nov 2026): background first, hints step by step after wrong moves (the area first,
  never the point), a short explanation at the end and a longer one on request. **Planned**: the app change, then the puzzles
  rewritten a batch at a time.
- **Planned**: about 750 puzzles (30 per grade from 30 to 5 kyu), growing to 2,000 to 3,000; eye-point puzzles; more 13×13
  and 19×19; tagging by the principle taught; dan puzzles later.

## The Go Coach grade

- `grade.js`: a kyu grade, shown as "18 kyu (17.62)" beside the name, moving after every counted game and puzzle. Only games
  without help count (not Coach mode, Analyse, hints, undo, the guided game, both sides, Set up or games under 10 moves);
  puzzles count on the first try only. New players start at 25 kyu. A Settings switch hides it. **Live.**
- Always called "Go Coach grade", Go Coach's own scale, never an official rank (Australian consumer law).
- **Planned**: free up to 10 kyu, a subscription above (not switched on during the beta); publishing the method.

## Accounts, storage and the network

- **Accounts**: `account.js`, `username.js`. The app opens fresh as a guest every time; a guest's data is wiped at the next
  open and a guest's puzzles and grade are not recorded. Signing in is typing a name (no password yet); several names can share
  a device. **Live.**
- **Storage**: `storagewarn.js` (a browser gives about 5 MB; a warning at 80%, a choice at 95%). **Live.**
- **Network** (the only files allowed to use it, CLAUDE.md rule 2):
  - `cloudsave.js`: the Save button and the Saved games tab (Supabase, five functions, private to the device by a random key).
    **Live.** Saved games on the device with Export and Import instead: **Waiting** (PR #31, old).
  - `messages.js`: the envelope at the top right; players write to Go Coach and Claude answers for Boon (Supabase, four
    functions, `docs/supabase/gocoach_messages.sql`). **Live.**
  - `telemetry.js`: an anonymous usage log, insert-only, with a Settings switch. **Live.**
  - `lessonfiles.js`: fetches lesson and puzzle files from Go Coach's own site. **Live.**
- **Problem / open question**: the cloud tables share Boon's Supabase project with his private data; a separate project was
  recommended before the public release.

## Look, screen and wording

- `style.css` (all colours as tokens at the top; light and dark), `fontsize.js` (Settings > Text size), `pagetext.js` and
  `text.js` (the wording), `index.html`. Design: calm and light, square corners, no borders, buttons as plain words. **Live.**
- **Board side** (`boardside.js`): with the screen on its side, the chat is on the left and the board on the right (Boon,
  14 Dec 2026); Settings > Board > "Swap board and chat" puts the board on the left, remembered on the device. The full-screen
  board (boardbig.js) is unchanged. **Live** (14 Dec 2026).
- **Wording**: every sentence the app shows is in `docs/text/en/*.md`; run `node make-text.js` after changing one (it rebuilds
  `text-data.js`). **Live.**
- **Logo**: two realistic overlapping stones on a grid cross (`logo-mark.svg`, `docs/logo.svg`, icons by `make-icons.js`).
- **Installing and updating**: `manifest.webmanifest`, `sw.js` (offline cache), `update.js` (asks for a new version when the
  app is opened). **Live.**

## Tools and checks (never loaded by the app)

  A Refresh button ↻ beside the Settings gear does the same as Check for updates; every reload made by update.js keeps the
  game in progress, a guest's too (Boon, 13 Dec 2026). **Live** (14 Dec 2026).
- Tests: `node test.js` runs everything (`test-*.js`). Version: `node bump-version.js`. Wording: `node make-text.js`. Lessons
  and puzzles: `node make-lessons.js`. Famous games: `node make-kifu.js`. Icons: `node make-icons.js`.
- `deploy.bat`: the laptop's only way to put a change live (tests, version, merge into `main`, push).
- `tools/katago/`: measuring the computer's ranks and building and ranking puzzles with KataGo (developer's computer only).
- `tools/lessons/`: the capture-and-escape reader that checks lesson and puzzle answers.
- `tools/lgb/`: builds the Live Go Board from the app (`build.js`), plus its bridge to Claude (`lgb.js`), the board log
  (`boardlog.js`), trials while they are tried (none on 14 Dec 2026: all were built into Go Coach), and a Refresh button ↻ beside the gear (`refresh.js`; keeps the
  game in progress).
- `_retired/`: old files kept for reference, not loaded.

## The Live Go Board (Boon calls it "the artifact")

Boon, 13 Dec 2026: call it **the artifact**, not the Live Go Board (that name belonged to an earlier, separate board).

Boon's private claude.ai page (https://claude.ai/artifact/LDuvdwuhbf6FRxBQDKcXEd): a copy of Go Coach where Claude is the
coach and new ideas are tried first, because Claude can change it in seconds. When Boon is happy with an idea, it is built into
Go Coach properly. Anything that relies on Claude answering freely must become text written in advance first. Go Coach has no
link to the board.

**From the artifact straight to the website (Boon, 13 Dec 2026):** changes are tried on the artifact, then go live on the
website on Boon's yes. The Cloudflare preview links are no longer offered to Boon (he finds them clumsy; they are still made
automatically). For this to work the artifact must be the website plus the trials: after every merge, rebuild the artifact
from `main` (`tools/lgb/build.js`) so the two never drift apart.

The board's title shows "Board updated <date, time>" (Boon's time, Perth): whoever publishes to the board updates it in the
same publish, so Boon can see after ↻ Refresh that he has the latest version. The same stamp shows under "Go Coach" on the board itself
(Boon, 14 Dec 2026: the title is cut short on a phone); `tools/lgb/build.js` writes it at every build, so rebuild before publishing.

**The board log** (Boon, 14 Dec 2026: "store every conversation and interaction so that you can see it and respond to it", readable
as md): `tools/lgb/boardlog.js` saves everything typed on the board, every coach reply, each button pressed and each move in the
board's database, one document a day (`log/<YYYY-MM-DD>`, Perth date; a busy day goes on in `-2`, `-3`). Board only. Since 14 Dec 2026 (Boon: "log to my Google Drive") `tools/lgb/boarddrive.js` also writes it straight into that Drive folder through Boon's own Google Drive connector (the board's mcp capability): "Board log <date> <start>.md", rewritten about once a minute (the older copy goes to Drive's bin). When Boon
asks Claude to look at it, Claude reads it (db_get), makes the day's page with `tools/lgb/log2md.js` and saves it in Boon's Google
Drive, folder "Go Coach board log" (Boon, 14 Dec 2026), with Claude's notes at the end, and improves the coach from the questions
it missed or answered badly. On the board, "Yes, send it" (unanswered.js) goes to Claude (`tools/lgb/lgb.js`), since the
envelope's server cannot be reached from inside claude.ai.

## Work waiting in pull requests (1 Dec 2026)

Each needs Boon's decision: try it, merge it, or drop it.

| PR | What | State |
|---|---|---|
| #70 | Suggestions A to E: a specific explanation for each move, with points compared with A | On the board; waiting for Boon |
| #69 | Coach me / Show suggestions; no Analyse in Play mode (includes #67) | On the board; waiting for Boon |
| #67 | Coach mode: quiet switch, friendlier first message, "No suggestions" | Contained in #69 and #63 |
| #66 | Learn by playing Level 1 in the app; Teach me starts it | Waiting |
| #65 | Learn by playing: Lesson 5 "Where to play" | Waiting |
| #63 | Live Go Board v20 (move reactions, A to E in Play mode, Computer rank setting) | Its last change (Show suggestions replaces Coach me) was not wanted |
| #84 | Every lesson asks rather than shows: no liberty dots, no answer letters | On the artifact; waiting for Boon |
| #62 | Coach forgives spelling slips; "Did you mean" buttons | Waiting |
| #61 | Trial: a small KataGo model above the engine (plan and script only) | Trial, nothing in the app |
| #58 | Lesson games: a lesson that is one whole game | Unfinished |
| #31 | Saved games on the device, with Export and Import | Old; may clash with newer code |
| #25 | Score bar in Play both sides; lesson steps in the folded chat | Old; may clash with newer code |

## Plans and ideas (not built)

- **Business**: free beta now; subscriptions in the new year. Before charging: real sign-in (Supabase Auth), a member flag,
  payments (PayPal or Stripe), ABN, privacy policy and terms.
- **Discussion board** for subscribers (topics and replies; Claude answers once or twice a day).
- **Partnerships**: the International Go Federation and the Australian Go Association, after Go Coach is finished. No own
  multiplayer server; playing a friend online later (an invite link first).
- **Promotion**: web first, spending nothing (r/baduk, Go forums, Australian Go Association, Perth clubs, short videos).
- **Engine**: a stronger engine can wait for subscribers; next ideas are life and death in the play-outs and ladders.
- **Open items**: sequences shown move by move; Japanese/Korean scoring; a privacy note; more sayings.
