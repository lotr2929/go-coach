# How to use the app (the coach's help)

The coach's answers to questions about Go Coach itself: its buttons, modes and settings. The coach searches these pages by the
words in a question (library.js) and gives the paragraph that fits best; "tell me more" gives the whole page.

How to edit: change the words under a "## name" heading, but leave the heading itself as it is. The first line of each page
is its title, in **bold**; paragraphs are separated by an empty line. Keep each paragraph about one thing, using the words a
player would use when asking about it (the button's name, for example). A new page needs only a new "## name" here, then
node make-text.js. Describe only what the app does today.

## start
**How to use Go Coach**
Go Coach is the board, the buttons under it and the chat with the coach. Tap a point to play a stone; the computer replies. Type anything in the chat box at the bottom, such as "hint", "what is ko?" or a question about a button, and press Send.

To see the welcome again, type "help". Its choices are 1 Why Play Go?, 2 A Short History of Go, 3 Teach me, 4 Coach me and 5 How to use the app. Type 5 for the tour, which highlights each part of the screen in turn and explains it. It has three parts: type "app tour", "play tour" or "coach tour" for just one.

To see everything you can type, type "commands". Resting the mouse on a button, or pressing and holding it with a finger, shows what it does.

## modes
**Play mode and Coach mode**
The button at the left of the row under the board switches between Play mode and Coach mode. Play mode is a normal, quiet game of Go: the coach says nothing unless you ask. Coach mode helps all the time: it tells you how each of your moves went and shows who is ahead. (Puzzle mode, the third, starts when you tap the title Go Coach.)

In Play mode there is no score bar, Territory, Shapes or suggestions. In Coach mode the coach says how each of your moves went and why, and shows the score bar, Territory and Shapes. Hint shows its best moves A to E. Asking for a hint or typing "analyse" switches to Coach mode.

Only games without help count towards your grade: to build it, play in Play mode, without hints, Analyse or Undo.

## score-bar
**The score bar**
The bar at the top of the board shows who is ahead, in Coach mode. The dark part is Black's share and the light part White's: the bigger a side's part, the better its chance of winning.

The number is the lead in points, komi included. "● +4.8" means Black is ahead by about 4.8 points; "+4.8 ○" means White is. It is KataGo's estimate, from its neural network running on your device (if KataGo cannot run on your device, from many quick random games), so it moves after each stone and can be wrong in a close fight. It looks faded while the computer is still working it out.

Before the first stone the bar shows "Komi +6.5 ○": White starts 6.5 points ahead because of komi, the points White receives for moving second (7.5 on 19×19, 0.5 in a handicap game). The estimate begins once a stone is on the board.

## counts
**Stone counts and prisoners**
At the top left of the board are the number of stones each side has on the board; your colour is underlined. Further along are the prisoners: how many stones each side has captured.

## suggestions
**The suggestions A to E**
Press Hint (or type "Show suggestions") and the coach marks its five best moves for this position on the board with the letters A to E, each with its chance of winning. A is the move it likes best. The letters go with the next move; press Hint again on a later turn for new ones.

Type a letter, such as "A", to play it. Ask "why A?" for what the move does, "compare A and B" for why one is better, or "explore A" to follow it a few moves ahead.

## analyse
**Analyse and Hint**
Hint, under the board, shows the suggestions A to E for this position, once. Pressed again on the same position, the coach thinks twice as long (then four times) and says whether its first choice held. Analyse writes out how the game stands (who is ahead, stones short of liberties, safety, the biggest open area) and suggests no moves. Typing "hint" gives one good move, ringed on the board. Both switch to Coach mode first, so the game no longer counts towards your grade.

## territory
**The Territory tab**
Territory shades each empty point by the side likely to own it at the end. Bigger, stronger squares mean the owner is more certain; small, faint ones mean the point is still open. It is KataGo's judgement of who will own each point (if KataGo cannot run on your device, from many quick random games), and in your own game it works in Coach mode only. Settings > Territory accuracy sets how long it may think.

## shapes
**The Shapes tab**
Shapes marks good shapes in green, bad ones in red, neutral ones in blue and weak points in orange. Dashed boxes are shapes you could make next. Tap one of your stones inside a box to hear about its shape. In your own game it works in Coach mode only.

## pass-resign
**Pass and Resign**
Pass skips your turn. When both players pass, one after the other, the game ends and is counted; the coach shows the count and the result.

Resign gives up the game at once.

## new-game
**Starting a new game**
To change the board size, press New. It opens the New game box: the board size (9×9 is quick, 13×13 medium, 19×19 the full game), your colour, the computer's rank and any handicap stones. The computer's rank starts at your Go Coach grade; on 9×9 it goes from 30 kyu up to about 8 kyu. The box also has the Saved games tab. Starting a new game clears the chat.

## clear
**The Clear buttons**
Clear, under the board, empties the board for a new game with the same settings. Undo brings the stones back if you pressed it by mistake.

Clear, beside Send, empties the chat. Type "help" afterwards to see the welcome again.

Clear Account, in Settings, removes your account and everything kept under it from this device, and signs you out.

## undo
**Undo and Redo**
The triangles under the board take back your last move and play it again. In a famous game or a puzzle they step back and forward through the moves. A game in which you used Undo does not count towards your grade.

## setup
**Set up the board**
Set up lets you place and remove stones by hand, for example to copy a position from a book, then play on from it. Typing "set up the board" does the same, and Cancel leaves it. A game changed with Set up does not count towards your grade.

## save
**Saving games**
Save keeps the game in the cloud. Pressing it again saves your latest moves over the same game. Find your saved games under New, on the Saved games tab. Saving needs the internet. The games are private to this device; clearing the account means this device can no longer open them.

Settings > Copy game record (SGF) copies the game as an SGF file, the usual format for Go games, which other Go programs can open.

## board
**The board's look**
The small switch beside the stone counts turns the board from timber to metal and back.

The button at the top right of the board shows the board full screen; press it again to go back.

Settings has Show coordinates (the letters and numbers around the board), Show liberties (green dots, red when in atari) and Tap twice to place, which shows where your stone will go on the first tap and places it on the second, to avoid slips on a phone.

## chat
**The chat**
The coach's messages appear in the chat beside or under the board. Type in the box at the bottom and press Send, or Enter.

The button at the top of the chat makes the chat full screen; on a phone you can also swipe up on it. Press it again to go back to the board.

Type "help" at any time to see the welcome again.

## puzzles
**Puzzles (+ Tsumego)**
Tap the title Go Coach at the top to start the puzzles: puzzles chosen for your grade, each asking you to find the move that matters. Tap Topics to choose what to practise: Learn the game, Beginners or Tsumego (life and death). Tap the title again to leave. Each puzzle solved at the first try moves your Go Coach grade, and solving one a day builds your streak. Puzzles count only when you are signed in.

The streak is the number of days in a row on which you have solved a puzzle; it shows at the top with a 🔥. Settings > Level of the puzzles makes the puzzles easier or harder than your grade.

## lessons
**Lessons and teaching**
Type "teach me" for the Basic course: a real 9×9 game against the coach, in which each rule is taught when the game reaches it; the lessons the game does not reach come after the count ("Missed lessons"). Type "course" or "lessons" for the list of lessons, each a short task on the board, or "lesson 3" for a chosen one. In a lesson, Hint helps, Reset starts it again and Next goes on. "Basic rules" teaches the rules step by step, and "guided game" is a first game with the coach explaining each move.

## kifu
**Famous games (Kifu)**
Type "famous games" to choose one of 100 famous games and play through it. The buttons step through the moves (« First, ‹ Back, Next ›, Last »), Auto plays it through by itself, Analyse suggests moves for the position, Games chooses another and Exit goes back to your own game.

## reading
**Reading pages**
Type "why play go" or "history of go" for the reading pages, Why Play Go? and A Short History of Go. They are also choices 1 and 2 of the welcome.

## review
**Review and explore**
Type "review" after a game, or during it, for how each side played, move by move, with the biggest swings. "Explain the position" says who has which part of the board and who is ahead.

"Show me" plays the move the coach would choose on a copy of the board; step through with "next" and "back". "Explore D4" does the same for a move you name. "Back to game" returns to your game.

## grade
**The Go Coach grade**
Your Go Coach grade is shown at the top beside your name, for example "18 kyu (17.62)". The first number is your steady grade; the one in brackets moves after every game and puzzle that counts. New players start at 25 kyu.

Only games without help count: not games in Coach mode or with Analyse, hints, Undo or Set up, nor the guided game, playing both sides, or games under 10 moves. Puzzles count at the first try only. You must be signed in. Settings has a switch to hide the grade.

## account
**Signing in**
Tap Sign in at the top and type your name. Your grade, streak, games and chat are kept under it on this device and come back when you sign in again. Without signing in you play as a guest, and nothing is kept after you close the app. The app opens signed out each time.

There is no password yet, so anyone using this device can sign in with your name. Several people can have accounts on one device. Sign out is in Settings, after your name. Clear Account in Settings removes your name, grade, streak, lessons, settings and chat from this device.

## settings
**Settings**
The ⚙ button at the top right opens Settings, in three parts. Board: Show coordinates, Show liberties, Tap twice to place and Stone sound. Coach: Coach tips and Territory accuracy. General: your name, Copy game record (SGF), the level of Puzzle mode (easier or harder than your grade), Check for updates and Clear Account.

Coach tips, in Coach mode, warns you about stones in danger, such as a group in atari.

Settings also has Text size, which makes all the words bigger or smaller, a switch to hide your Go Coach grade, and a switch to stop sharing the anonymous usage log.

## messages
**Messages (the envelope)**
The envelope at the top right is for writing to Go Coach: a question, or something that looks wrong. The board position and the last lines of the chat go with it. Replies come within a day, and the number on the envelope shows how many are waiting. It needs the internet.

## updates
**Updates and installing**
The date under the title is the version you have. The ↻ (refresh) button at the top loads the newest version and keeps your game; Settings > Check for updates does the same.

To install Go Coach like an app: in Chrome or Edge use the install icon in the address bar; on Android use ⋮ › Add to Home screen; on an iPhone tap Share, then Add to Home Screen. Once opened, it works without the internet.

## privacy
**What Go Coach sends over the internet**
The computer, the coach and the analysis all work on your device. Only four things use the internet: an anonymous usage log (Settings has a switch to turn it off), saving games to the cloud, the envelope messages, and fetching lesson and puzzle files from Go Coach's own site.
