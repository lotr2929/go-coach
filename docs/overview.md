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
evidence, that restraint wins (Go as a war you win by building, not destroying). It stays local: no AI service in the app. Since 16 Dec 2026 it is moving
to KataGo's neural network, run on the player's own device (see "KataGo and Coach2Go"); the rules-based version is Coach2Go.
World of Go, a later app, would add bigger networks and Claude (some files still say "World of Go" in their first line; they are
Go Coach's).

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
  off. There is no Play mode with suggestions (Boon, 1 Dec 2026). **Live.** The **Hint** button, before Analyse (Boon, 15 Dec
  2026), is always off: a press shows A to E for this position once; they go with the next move; "Show suggestions" does the
  same; a saved "suggestions on" is cleared. Hidden in Play mode like Analyse. **Analyse** says how the game stands and never
  suggests moves. **Live.** A capture of two or more stones whose capturing stones keep two liberties always comes first as A
  (coaching.js bigCapture; Boon, 15 Dec 2026: D4 took 11 stones and was missed, because when almost every move wins the
  random games the search never looked at it). **Live** (PR #95). When Black or White leads by more than 10 points, Hint and
  Analyse judge moves by whether they gain points on that lead (search.js `points`, "dynamic komi"), else every move wins and
  good ones are never tried (Boon, 15 Dec 2026: H5 at move 40). The % shown is still the real win rate. The computer's own
  moves are unchanged. **Live** (PR #96).
  Saving your own stones from atari is always listed too (coaching.js saveAtari; Boon, 16 Dec 2026: E6 was in atari, the
  warning said "Extend at E5", but the suggestions put C6 first): extending must leave three or more liberties, capturing a
  neighbour two or more; whichever of the rescue and the capture has more stones at stake comes first. If you then play
  elsewhere, "Your move" says what it missed ("C6 leaves your stones at E6 in atari: E5 would have saved them"). **Branch**
  claude/determined-edison-jhrdf6.
- **End of a game**: the top line shows only the short title ("The computer resigned", "You win"); the full result is in the
  chat and the result box. Two lines there pushed the chat off a phone's screen (Boon, 15 Dec 2026). **Live** (PR #97).
  After the game the arrows and the move strip step through it to study it ("Move 37 of 40"), without reopening the game:
  play.js `Play.look`, `lookAt` (Boon, 15 Dec 2026: "the whole idea of Go Coach is to step through a game and study it").
  **Live** (PR #98).
- **What a suggested move gains**: each Hint line (and the fight reading's lines) adds the points the move gains compared with
  the position before it, and the area where most of them are, and names opponent stones it leaves much weaker
  (suggestwhy.js `gains`, from play-outs before and after; reading.js takes them as `extra`). Boon, 15 Dec 2026: the coach
  said what a move does but not what it is for. **Waiting** (PR for this).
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

- **Rules and scoring**: `engine.js` (rules, captures, ko, area scoring, SGF of the game) and `engineanalysis.js` (the
  territory map, ranking moves for Analyse and Hint, dead stones at the end; it adds itself to GoEngine).
- **Choosing the rules by typing** (Boon, 1 Dec 2026): "What rules are we using?" lists the rules in force and six to tap
  (Chinese, Japanese, Korean, AGA, Ing, New Zealand); "Use Japanese rules" (or "Japanese rules", "Play by ...") changes them at
  once, mid-game too. "Rules" alone also shows the rules in force and how to change them (the teacher stays on
  "teach me the rules" and "basic rules"). The count at the end, the komi, the coach's estimate (the bar, Analyse) and the game record follow; suicide
  of two or more stones is allowed under New Zealand and Ing rules. Two ways of counting underneath: area (Chinese, AGA, Ing, New
  Zealand) and territory (Japanese, Korean: surrounded points plus prisoners); over a game they differ by exactly the stones
  Black placed minus those White placed, so the estimate converts by that. `rulesets.js` (laid over the engine's own functions; wording in
  `rulesets.md`). **Live** (17 Dec 2026, PR #108).
- **The computer's strength**: `search.js` (tree search over fast random games), `rank.js` (the computer plays at a kyu rank,
  30 kyu up to 8 kyu on 9×9, 11 kyu on 13×13, 14 kyu on 19×19, measured against KataGo; no more Easy, Medium and Hard). The New
  game box offers "Computer's rank", starting at the player's grade. **Live.** A Settings choice "Computer's rank" with Auto (at
  your grade): `computerrank.js` (Settings > Computer). **Live** (17 Dec 2026, PR #108).
- **Resigning and passing**: the computer resigns when clearly lost and passes first when nothing is left (`endgame.js`).
  **Live.**
- **Playing**: `play.js` (turns, undo and redo, hints, scoring, result), `newgame.js` (the New game box), `movetree.js` (keeps the tree of moves
  tried, Play.tree; the dots were removed on 17 Dec 2026, the chat shows the moves and branches), `boardbar.js` (the undo and redo triangles under the board), `setup.js` (Set up: place stones by hand),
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
- **Buttons you tap show in the chat** (Boon, 25 Dec 2026: "it shows the dialogue between the user and the Coach"): Hint, Analyse,
  Shapes, the mode button and the other game buttons appear above the coach's answer, like typed words (`taps.js`); a tap the coach
  does not answer in the chat (Territory, Save) is not shown. **Live** (25 Dec 2026, #125).
- **The review counts points, and "should I resign?"** (Boon, 24 Dec 2026): with KataGo loaded, each move in a review is graded by the
  points it lost against KataGo's best move (`reviewgrade.js`; under 2 good, 2-3 slight, 4-7 mistake, 8 or more blunder), because in a
  nearly decided game grading by the chance of winning called every move good. Without KataGo it grades by chance, as before.
  "Where did I go wrong?" and similar run the review; "should I resign?" is answered from the points gap and the chance of winning
  (coaching.js `shouldResign`; test-reviewgrade.js). **Live** (25 Dec 2026, #125). Next, suggested and not built: "why am I
  behind?" (territory and dead groups) and "can I play D1 then C1?" (KataGo plays the line out).
- **Analysis, review and move feedback**: `coaching.js` (analysis on every core, `parallel.js`; the letters A to E; game
  review; the verdict on your move; the score bar showing the points lead, e.g. "● +8.5"). The coach always thinks at the
  strongest level. **Live.** A short reaction to every move in Coach mode, even when you move quickly, and the A to E
  marks off in Play mode: `coachreact.js`. **Live** (17 Dec 2026, PR #108).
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
  switches to Coach mode quietly (learn.js openLesson); the lesson row shows "Coach mode" as a button, which leaves the lesson for your game in Play mode (main.js), and so does "Teach me" / the Basic course game (learnplay.js start). **Anything that wakes up Coach takes the board to Coach
  mode** (Boon, 15 Dec 2026; only two modes, Play and Coach), quietly (coaching.js wakeCoach): a question typed to the coach in your
  own game (chat.js; game commands such as undo, pass or a new game do not), the basic rules (teachui.js), explore and "show me"
  (exploreui.js), review, Hint and Analyse. The game is in Coach mode afterwards. Puzzles stay Puzzle mode's own.
- **Lessons have the Coach mode board** (Boon, 14 Dec 2026: "the board should remain the same in both Coach and Lessons mode"):
  Shapes and Territory under the board work on the lesson's position (terr.js, shapesui.js, boardbar.js; the undo arrows and Clear
  are left out, the lesson has Reset), letters and numbers follow Settings, the first tap on a point shows the same short note
  as in Coach mode (play.js moveTip, learn.js), and the score bar starts at **Komi +6.5** on an empty board, in lessons and in
  Coach mode games alike, with the estimate from the first stone (lessonscore.js, coaching.js paintPos). Puzzles keep their
  own bar and give no notes. **Live** (17 Dec 2026, PR #108).
- **The coach's voice** (Boon): realistic, not moralistic ("here is what each move costs or gains"); evidence first, saying
  last; quotes must be real and attributed ("attributed to" until checked against a book); war vocabulary welcome, with the Go
  term in brackets. British English.

## The chat

- **How it is kept**: `chatlog.js`. One list under the session's date and time, oldest first; only the newest coach's message
  shows in full, earlier lines fold to one line (tap to open). Only New starts a new session; pull down for earlier sessions,
  folded by day. The last 100 sessions are kept on the device. **Live.**
  Headings (Boon, 17 Dec 2026): the date on its own line ("Thu 17 Dec 2026", today too), each session's time under it
  ("7:58pm"), then the session (Welcome, the moves, the explanations), each level folding the next; never date and time on one
  line. Past sessions keep their Welcome. **Live** (PR #113).
- **Stage 1 of putting the artifact's trials into Go Coach (Boon, 13 Dec 2026: "all of them"), Live (merged 14 Dec 2026):** the metal
  board switch beside the stone counts (board.js, style.css, index.html); reasons for the suggestions A to E (suggestwhy.js, from
  PR #70); earlier chat sessions fold away when something new arrives (chatlog.js); no Game mode (boardbig.js); the game buttons
  in Boon's order with New and Set up as a pair (index.html); the Clear button under the board, undone by Undo (clearboard.js);
  the message row at the buttons' size (style.css). Stage 2 (the Moves panel, reactions, A to E off in Play mode, the computer's
  rank) and stage 3 (Learn by playing, the Basic course, the rules, the chat in sections) follow.
- **The chat, move by move** (Boon, 17 Dec 2026; replaces the chat in sections and Play mode's moves panel): one panel that
  works the same way all the time, Play or Coach mode, game, course, lesson or famous game. It lists the moves, Black and White
  on one row under a header ("Black (you) | White (KataGo)"; "12. D4"; tap a move to go back to it). What the coach said sits inside the row of the move it followed (what you ask
  between moves 12 and 13 is in row 12); such rows have ▸ and open with a tap. Only the answer to your latest instruction (a
  message or a move you play) shows; the rest folds, rows opened by hand too. The welcome shows once and folds into "Start".
  A row where the game branches has + instead of ▸; open it for the moves tried there and tap one to follow it. Every game
  shows a Welcome row first, then the Black | White header, then the moves (Boon, 17 Dec 2026). A new game opens with the
  welcome showing (it says how the app works, welcome.md); a saved game opened keeps it folded in its row. Help (or anything that shows the welcome again) opens that row and
  scrolls to it instead of saying the welcome again: one Welcome, always at the top (G.chatOpenWelcome),
  titled by its row only: the message's own heading shows in the history alone (Boon, 23 Dec 2026; **Live**). Its first line says what the chat's full-screen arrows do and does it when tapped
  (welcomeui.js sizeLine, welcome.md expand / shrink; Boon, 24 Dec 2026; **Waiting**, on the artifact). Lessons and famous games
  have their own rows, headed by the lesson's title. `chatmoves.js` (chatlog.js tags each message with its board and moves),
  `panels.css`, words in moves.md. **Live** (17 Dec 2026, PR #108).
  The open row shows each question you typed, in a soft box on the right, above its answer, as in any chat (Boon, 24 Dec 2026).
  The Black | White header waits for the first move. **Live** (25 Dec 2026, #125).
- **The panel and requests**: `chat.js` (sending, what each request does in a game, a lesson or the teacher; full screen and
  swipe up). **Live.**
- **The welcome**: `welcome.js`, `welcomeui.js`, words in welcome.md. Short and to the point (Boon, 24 Dec 2026): how to read it
  full screen, the beta, the three modes by name (no buttons: "the user taps on the various buttons to enter the modes. If
  uncertain, they can ask Coach"), each with one line on how to switch to it, the ranking, asking the coach, "Tour", "Commands" and "Welcome", and a link to
  the **Membership** page (pages/membership.md; "membership" typed opens it too). Why Play Go?, the
  history and Teach me are not in it; they still work when typed. faq.js answers how to open each mode, and typing 1, 2 or 3
  gives that answer. **Live** (24 Dec 2026, PR #123).
- **The tour** ("How to use the app"): `tour.js`, words in tour.md. "tour" opens a menu in the middle of the screen
  (Boon, 24 Dec 2026: the earlier tour was too complicated; the menu is a pop-up, not in the chat): Overview, Puzzles, Play,
  Coach. The **Overview** has four stops: the title bar (name and ranking, messages, update, settings), then Puzzles, Play and
  Coach, each mode turned on as it is introduced, with a **Details** button for its own tour. A mode's tour has **Return**: to the
  Overview stop it was opened from, otherwise to the menu. Only the menu and the Overview have **Exit**. Nothing moves on by
  itself. The player's own mode or puzzle comes back at the menu and at the end; the puzzle shown is not counted or kept
  (gcmode.js `preview`). It runs from your own game or from Puzzles; elsewhere it says to go back to the game first. "overview
  tour", "puzzles tour", "play tour" and "coach tour" go straight to one. Back and Next are triangles. **Live** (24 Dec 2026, PR #122).
  The mode button is bold in Play mode as in Coach mode, and the Play and Coach stops say to tap it to change (Boon, 24 Dec 2026).

## Learning

- **The basic course must teach the whole game, scoring included (Boon, 13 Dec 2026).** Its topics: how to play; how to capture
  stones (with atari and suicide); how to capture and protect territory; how to score; when to pass and when to resign. Boon's
  reason: most books teach the first two and strategy, few teach the rest, yet a beginner cannot finish a game without them.
- **The Basic course is a real game against the coach (Boon, 15 Dec 2026):** "What if you play with the user, so that each lesson
  continues from the previous one? ... If a lesson is missed, you can teach that lesson after the game has ended." (This replaced
  a prepared 37-move game to step through, PR #86, which Boon chose to drop.) "Teach me", "level 1" and "learn by playing" start
  a 9×9 game against the easy computer, played to the count (`learnplay.js`, wording `learnplay.md`). Each of the course's 21
  lessons is taught when the game reaches its moment, on the game's own board, and ticked: before the first stone the board, the
  aim and where to start, then your first move is judged; the computer sets up liberties (it touches your stone), atari (you
  escape), a capture (it leaves a stone with one liberty) and, late on, an invasion; groups, suicide, capture beats suicide, ko,
  a border closed, passing, neutral points, dead stones, the count, other rules and resigning are noticed when they happen.
  The course is kept with the game (learnplay.js, key gocoach.course, signed in or on the artifact), so it carries on when the page
  is opened again ("Back to your course game"; Boon, 15 Dec 2026, after a reload quietly ended it). After the count, or after a
  resignation, the coach lists the lessons the game did not reach; "Missed lessons" opens them one after another (the
  lessons' own small boards, `learn.js` startMissed), then "Basic course complete". "Course" lists the lessons in six parts of
  the game (`lessons.js` STEPS: before the first move, when stones meet, moves you may not play, territory, ending the game, the
  count), ticked. "Where to play" with the territory map still follows the first capture (Boon, 29 Nov 2026). The ten built-in
  lessons outside the course (lessons.js EXTRA) are not in the menu; "lesson 22" and up still opens them. **Live** (PR #87, 15 Dec
  2026). Lesson games of one whole game (PR #58) are superseded by this.
- **Lessons today**: `lessons.js` and `learn.js` (9×9 lessons in the Basic course's parts of the game, run on the main board), `problems.js` and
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

- **98 puzzles** (28 Nov 2026), 9×9 or from famous games: 69 at 30-25k, 20 at 25-20k, 7 at 20-15k, 2 at 15-10k. **Live.** 119 since 17 Dec 2026: four Beginners lessons copied in as puzzles (p0351 to p0354) and 17 Scoring puzzles (p05xx).
- **Puzzles (+ Tsumego)** (Boon, 17 Dec 2026): the mode keeps the name Puzzles, with "(+ Tsumego)" beside it; a life-and-death
  puzzle says "Tsumego" in its heading, the others stay as they are. A **Topics** button lists the topics in three sections:
  Learn the game (30-25k: atari and capturing, escaping and connecting, making two eyes, taking away eyes), Beginners (25-20k:
  cutting and connecting, ladders and nets, atari in real games) and Tsumego (life and death, graded from 20 kyu up). A
  chosen topic plays its puzzles easiest first; "All topics, at my grade" goes back to puzzles at the player's grade. A puzzle
  names its topic with TP[key] (`puzzletopics.js` lists them; make-lessons.js refuses others). **Live** (#109, 17 Dec 2026).
- **Scoring** (Boon, 17 Dec 2026; the section after Beginners, before 20 kyu): 12 "Pass, resign or play on?" puzzles and 5
  "Count the game" puzzles (`puzzles/25-20k/p05xx`), from KataGo's human-style games and checked by KataGo
  (`tools/katago/scoring-games.js`, `make-scoring.js`). Every answer has a second step, so guessing is not enough (Boon): Play on,
  then tap the move; Pass, then answer the opponent's tempting move; Resign, then say about how far behind. A wrong choice is
  explained and the right way shown (the move marked). Counting: who wins and by how much. Buttons under the board
  (`scoringpuzzle.js`; the file format in lessons/README.md). **Live** (#109, 17 Dec 2026).
- **Tsumego from real games** (17 Dec 2026): 21 life-and-death problems (p0601 to p0624, TP[life]) found in KataGo's human-style
  games by `tools/katago/make-tsumego.js`: one move decides whether a group of 3 stones or more lives (KataGo's ownership swings),
  the answer is unique and survives a deeper search, and wrong tries come with KataGo's answer. Graded by the human-style model
  (the weakest rank finding it one time in two); problems no rank finds that often are not used. Reading with the fast b10
  network, the human-style model only for grading (Boon: "Why not use KataGo b6?"). 10 at 30-25k, 6 at 25-20k, 4 at 10-5k,
  1 at 2 dan. **Live** (#110, 17 Dec 2026).
- **Corner Tsumego and grading at 20-15k** (Boon, 17 Dec 2026: "Both"): `tools/katago/kggrade.js` is the grading rule for every
  KataGo-built problem: the weakest rank that finds it one time in two, and between 20 and 15 kyu by how often a 20-kyu player
  finds it (30% to 50%: 15k to 19k), because the human-style model hardly tells 20k from 15k. `tools/katago/make-corner.js` builds
  corner problems on a quiet board (every eye space of 3 to 6 points in the corner, with or without one stone inside; the rest of
  the board filled), live or kill, Black to play, each checked by KataGo like make-tsumego.js. 40 problems (p0651 to p0690):
  30 at 20-15k, 8 at 25-20k, 1 at 30-25k, 1 at 11k; and 3 real-game problems regraded into 20-15k (p0605, p0611, p0620).
  **Live** (#111, 17 Dec 2026).
- **Hint gives five, "why" adds only what is new** (Boon, 17 Dec 2026): with KataGo, Hint is topped up to five options
  (katago.js `analyse`); "why" after a move's note no longer repeats the reasons already given (commentary.js `deepDive`).
  **Live** (#111, 17 Dec 2026).
- **Boon's plan for puzzles (17 Dec 2026)**: then about 30 life-and-death problems a session, one grade band at a time from 20 kyu up, graded by KataGo's
  human-style model and checked to about 1 to 3 dan; dan-level problems later from public-domain classics (Gokyo Shumyo,
  Xuanxuan Qijing), never modern copyrighted books. Games in Coach mode stay out of the grade: Play games and puzzles count.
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
- **Planned**: publishing the method. (The earlier plan, free up to 10 kyu with a subscription above, is replaced by the plan
  below.)
- **Two memberships (Boon, 24 Dec 2026): Free (sign-in and ranking) and Annual, US$12 a year.** The Membership page lists what
  Annual is planned to add, chosen from the Premium list below, and says none of it is on sale yet. **Live** (24 Dec 2026, PR #123).
- **Free and Premium (Boon, 15 Dec 2026; not built, nothing switched on during the beta)**: Go Coach is free; a Premium
  subscription adds more. Keep the free app good enough to teach: the Basic Course, play against the computer, Hint and
  puzzles up to the middle grades stay free. **Premium**, Boon's list: tracking on all devices; lessons beyond the Basic
  Course; puzzles at higher levels; play with friends; a chat room (undecided: needs moderation, especially with children;
  preset messages such as "Good game" are the safer first step). **Premium**, suggested and agreed to record: review of your
  own games (the turning point and the better move); puzzles made from your own mistakes; deeper and unlimited hints;
  13x13 and 19x19 coaching (free stays 9x9); all 100 famous games with commentary; grade history and a weekly progress note;
  a shareable Go Coach grade certificate (never an official rank); an unlimited saved-games library; questions to the
  coach-maker through messages (limited); friendly tournaments or a monthly ladder; early access to World of Go for founding
  subscribers. **Trial**: one month of Premium free.
- **Market first (Boon, 15 Dec 2026)**: tweak Go Coach a little more, then roll it out to test whether there is a market. If
  there is, it funds World of Go (KataGo + Claude); if not, World of Go is not pursued. Plan: the "World of Go plan" doc.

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
  - `telemetry.js`: an anonymous usage log, insert-only, with a Settings switch. **Live.** Each chat message is logged once and in full (16 Dec 2026:
    chatsections.js moves every message after each click, and the log had recorded them all again, cut at 700 characters;
    events before this date repeat). **Branch** claude/determined-edison-jhrdf6.
  - `lessonfiles.js`: fetches lesson and puzzle files from Go Coach's own site. **Live.**
- **Problem / open question**: the cloud tables share Boon's Supabase project with his private data; a separate project was
  recommended before the public release.

## Look, screen and wording

- `style.css` (all colours as tokens at the top; light and dark) and `features.css` (its second half: tour, chat history,
  boxes, modes, layout; loaded straight after style.css, order matters), `fontsize.js` (Settings > Text size), `pagetext.js` and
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
  game in progress, a guest's too (Boon, 13 Dec 2026), and its chat (Boon, 17 Dec 2026; chatlog.js). **Live** (14 Dec 2026).
- Tests: `node test.js` runs everything (`test-*.js`). Version: `node bump-version.js`. Wording: `node make-text.js`. Lessons
  and puzzles: `node make-lessons.js`. Famous games: `node make-kifu.js`. Icons: `node make-icons.js`.
- `deploy.bat`: the laptop's only way to put a change live (tests, version, merge into `main`, push).
- `tools/katago/`: measuring the computer's ranks and building and ranking puzzles with KataGo (developer's computer only);
  `make-scoring.js` makes the Scoring puzzles from `scoring-games.js`'s games (`kgengine.js` talks to KataGo).
- `tools/lessons/`: the capture-and-escape reader that checks lesson and puzzle answers.
- `tools/browsertest/walk.js`: the browser walk-through test (cloud sessions; needs Playwright, never loaded by the app).
- `tools/lgb/`: builds the Live Go Board from the app (`build.js`), plus its bridge to Claude (`lgb.js`), the board log
  (`boardlog.js`), trials while they are tried (none on 14 Dec 2026: all were built into Go Coach), and a Refresh button ↻ beside the gear (`refresh.js`; keeps the
  game in progress).
  The board also has `boardkeep.js` (its history between visits), `boarddrive.js` (the log's copy in Boon's Google Drive) and
  `boardstatus.js` (the "Board memory" line in Settings: device storage, history, log, Drive), and `claude-chat.js` (Boon, 21 Dec 2026: the round chat button, shared with his Sketch and MarkPad artifacts: a full-screen chat with Claude where files and pictures can be attached and a screenshot of the board goes with each message; kept in the board's database `claude/talk`, sent with comments.sendToClaude; Claude answers by adding to `claude/talk`). It opens its database once
  (window.lgbDb), with a 10-second limit on each call, since on the phone a call can go unanswered. Anything tried on the
  artifact goes into `tools/lgb` on `main` in the same session, or the next build drops it.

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
board's database, one document a day (`log/<YYYY-MM-DD>`, Perth date; a busy day goes on in `-2`, `-3`). Board only. When Boon
asks Claude to look at it, Claude reads it (db_get), makes the day's page with `tools/lgb/log2md.js` and saves it in Boon's Google
Drive, folder "Go Coach board log" (Boon, 14 Dec 2026), with Claude's notes at the end, and improves the coach from the questions
it missed or answered badly. On the board, "Yes, send it" (unanswered.js) goes to Claude (`tools/lgb/lgb.js`), since the
envelope's server cannot be reached from inside claude.ai.

**The board keeps its history** (Boon, 15 Dec 2026: "Can it keep its history?"): Go Coach wipes a guest's game, chat and
progress at every open on purpose, so the board started fresh each time. `tools/lgb/boardkeep.js` (board only) copies everything
the app keeps under 'gocoach.' to the board's database (`keep/state`) a few seconds after a change and when the board is hidden.
At open it puts the copy back and reloads once, signed in as "board" (or the name signed in), so the game, chat, lessons and
grade come back. ↻ Refresh does not put the copy back.

## Code health

- **One list of board modes** (16 Dec 2026): `G.boardMode()` in `util.js` says which mode has the board (lesson, teaching,
  exploring, famous game, Set up) or null for your own game. Every "is the board my own game?" check uses it (CLAUDE.md rule 4).
  **Live.**
- **Unused code removed** (16 Dec 2026): 13 shared functions nobody called, the never-read `suggest` setting, and the `_retired`
  folder (old copies are in git history). Kept on purpose: chatlog.js's two conversions of chats saved by older versions, so
  players' saved chats still load. **Live.**
- **Big files split** (16 Dec 2026): engine.js 499 to 391 lines (analysis to `engineanalysis.js`), play.js 456 to 415 (New game
  box to `newgame.js`), style.css 490 to 233 (second half to `features.css`), test.js 480 to 281 (`test-kifu.js`,
  `test-teach.js`). text-data.js is longer, but it is built by make-text.js and never edited by hand. **Live.**
- **Browser walk-through test** (16 Dec 2026): `node tools/browsertest/walk.js` serves the app locally, opens it in a headless
  Chromium and checks 27 things across every mode (KataGo included) (which buttons and panels show, the tour, a famous game, the engine's
  analysis) and that no script error happens. Requests to other sites are blocked, so no player data is touched. Cloud sessions
  run it as check 4 in CLAUDE.md. **Live.**

## KataGo and Coach2Go (Boon, 16 Dec 2026)

- **Coach2Go**: today's rules-based Go Coach, kept under its own name in its own private repository, **lotr2929/coach2go**
  (one fresh first commit from branch `coach2go` here; its CLAUDE.md says what it is). **Live** at https://coach2go.pages.dev
  (Cloudflare Pages project coach2go, production branch `main`; set up by Boon on 16 Dec 2026, since Cloudflare lets one
  repository feed only one Pages site). Shares the usage log, saved games and messages with Go Coach. The branch `coach2go` here
  is no longer used.
- **Go Coach moves to KataGo** in the player's browser; the coach keeps explaining. Free for everyone: b10c128 (6 MB as 16-bit
  ONNX), with b6c96 (2 MB) for old phones and while the main one downloads. Bigger networks (b15c192, b18c384nbt) for subscribers
  later. Converter and checks in `tools/katago/` (to-onnx.py, check-onnx.py), speed trial at /tools/katago/trial/. Boon's phone
  (8 cores): b10 42 ms a look (24 a second), b6 17 ms; four cores no faster than one.
- **The computer plays with KataGo** (16 Dec 2026): `kataboard.js` (the network's inputs, KataGo's own rules ported: ladders,
  Benson's pass-alive areas, history, komi; matches KataGo exactly on 198 of 200 random 9×9 positions, the other two within 1%,
  `tools/katago/check-kataboard.py`), `katasearch.js` (KataGo-style tree search guided by the network), `katago.js` (runs it in a
  Web Worker with ONNX Runtime Web; the computer's move at a rank: 64 positions looked at for the strongest, 1 for the weakest,
  more freedom to pick other moves at weaker ranks; falls back to the rules-based engine until KataGo has loaded or if it fails).
  Files in `katago/` (19 MB; the network as base64 text, b10c128.onnx.txt, because the artifact cannot serve .onnx; licences in katago/LICENCES.md), kept by sw.js in their own cache so updates do not download them
  again. The coach's analysis in a game (Analyse, Hint, the verdict on your move) uses KataGo too once loaded (`GoKata.analyse`, coaching.js strongAnalysis; its "Why X beats Y" evidence, which plays moves out with the rules engine, is left out then). Each coach message starts with a line "Coach (KataGo b10)" or "Coach (rules engine)" (chatlog.js, chat.md). Everything else that judges a position follows KataGo too once loaded (`katahook.js`, Boon: "KataGo all the way"): GoSearch.ownership and E.territory (score bar, Territory map, the coach's "why" evidence, lesson counting), E.estimateDead (the count), E.analyse (Kifu ideas, game review) and E.chooseMove (course opponent at 30 kyu, Explore lines). The rules engine answers only until KataGo has loaded or where it cannot run. The coach's words (move notes, commentary) are still written from the rules of Go. Still to reword: help, tour and Settings pages that describe the score bar and Territory as random games. The ranks are not yet measured against KataGo's human-style
  model, so they are estimates. **Live** (17 Dec 2026, PR #108).

## Work waiting in pull requests (1 Dec 2026)

Each needs Boon's decision: try it, merge it, or drop it.

| PR | What | State |
|---|---|---|
| #70 | Suggestions A to E: a specific explanation for each move, with points compared with A | On the board; waiting for Boon |
| #69 | Coach me / Show suggestions; no Analyse in Play mode (includes #67) | On the board; waiting for Boon |
| #67 | Coach mode: quiet switch, friendlier first message, "No suggestions" | Contained in #69 and #63 |
| #66 | Learn by playing Level 1 in the app; Teach me starts it | Waiting |
| #65 | Learn by playing: Lesson 5 "Where to play" | Waiting |
| (new) | Board: full-screen chat with Claude (`tools/lgb/claude-chat.js`) | On the board; waiting for Boon |
| #63 | Live Go Board v20 (move reactions, A to E in Play mode, Computer rank setting) | Its last change (Show suggestions replaces Coach me) was not wanted |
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
