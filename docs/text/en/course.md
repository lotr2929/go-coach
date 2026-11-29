# Learn by playing ("Teach me")

What the coach says in a Learn by playing game: a real 9×9 game against the computer, which sets up each lesson on purpose.
Level 1 was first tried on the Live Go Board (Boon, 28 Nov 2026). Words in curly brackets, such as {point}, are filled in by the app: keep them.

How to edit: change the words under a "## name" heading, but leave the heading itself as it is.

## level-1.title
Discovering Go

## level-1.lesson-1
Board and stones

## level-1.lesson-2
Liberties

## level-1.lesson-3
Atari: escape

## level-1.lesson-4
Capture

## level-1.lesson-5
Territory and the count

## level-1.intro
**Lesson 1: The board and stones.** Go is played on a 19×19 board (361 points), a 13×13 (169) or a 9×9 (81). The rules are the same on all three; the 9×9 board is quick, so it is the best place to learn. Stones are played on the points where the lines cross, not in the squares. Black plays first, then you take turns. The aim is to surround more of the board than your opponent.

You are Black. **Your turn:** place your first stone anywhere. A point near the middle, or on the third line in from a corner, is a good start.

## start
**Learn by playing: Level {level} ({kyu} kyu), {title}.** A real game against the computer, with these lessons on the way:
{progress}

## start-for-grade
Your grade is {grade} kyu, so we start with Level {level}.

## start-again
You have finished Level {level} before. Each game is different, so here is another one to practise on. The next level is not ready yet.

## start-beginning
From the beginning: Level 1, Lesson 1.

## not-ready
Your grade is {grade} kyu. The Learn by playing level for that grade is not ready yet: so far there is only Level 1 ({kyu} kyu), Discovering Go.
Say "teach me from the beginning" to play it, or play a game in Play mode to work on your grade.

## in-game
You are playing Level {level} now:
{progress}

## first-stone
Black plays {point}. Your stone stands where two lines cross, and it will never move again (unless it is captured). Right now it has {count} empty points next to it: remember that number.

## liberties
**Lesson 2: Liberties.** White plays {point}, right next to your stone.

The empty points directly beside a stone (up, down, left and right, not diagonally) are its **liberties**: its breathing space. Your stone at {mine} now has {count} liberties left ({list}), because White has taken one. White's stone has {white}.

Stones of the same colour that touch along a line join into one group and share their liberties. Keep your stones' liberties in mind as you play.

## atari-stone
**Lesson 3: Atari.** White plays {point}. Your stone at {stones} has only **one liberty left**, at {liberty}. A stone with one liberty is in **atari**: if White plays there next, it is captured.

**Your turn:** save it. Extend into the last liberty so that your stones join up and gain more liberties.

## atari-group
**Lesson 3: Atari.** White plays {point}. Your group at {stones} has only **one liberty left**, at {liberty}. A group with one liberty is in **atari**: if White plays there next, they are captured.

**Your turn:** save them. Extend into the last liberty so that your stones join up and gain more liberties.

## escaped
Well done: your stones now have {count} liberties. You escaped from atari.

## escaped-tight
Two liberties is still tight: keep an eye on them.

## still-atari
Your stones are still in atari, with one liberty at {liberty}. White will capture them next unless you save them now.

## punished-escape
White plays {point} and captures your stones: {count} prisoners for White. That is what happens to stones left in atari.

Tap Undo (the back arrow above the board) to take back your move and save them this time.

## punished-escape-one
White plays {point} and captures your stone: 1 prisoner for White. That is what happens to a stone left in atari.

Tap Undo (the back arrow above the board) to take back your move and save it this time.

## capture
**Lesson 4: Capture.** White plays {point}, but look: that stone has **only one liberty**, at {liberty}. White has put its own stone in atari, a beginner's mistake.

**Your turn:** capture it. Fill its last liberty and it comes off the board.

## still-capture
White's stone at {point} still has one liberty, at {liberty}. White will try to save it now.

## captured
Captured! White's stone comes off the board and becomes your prisoner. Capturing is how you remove stones: take away every liberty.

## punished-capture
White plays {point} and its stone escapes: now it has {count} liberties, and the chance has gone.

Tap Undo (the back arrow above the board) to take back your move and capture it this time.

## territory
**Lesson 5: Territory.** The game is now about borders. The empty points you surround are your **territory**; at the end each side scores its stones on the board plus the empty points it surrounds. White also gets {komi} points (komi) for moving second.

Close the gaps in your borders, and block White where its border meets yours. When there is nothing useful left, pass; when both pass, the game is counted.

## white-passes
White passes: it thinks there is nothing more worth playing. If you agree, pass too, and the game is counted.

## count
**The count.** Both players passed, so the game is over. Each side scores its stones plus the empty points it surrounds: Black {black}, White {white} + {komi} komi = {whiteTotal}. {winner} wins by {margin}.

If some stones are clearly dead (they could never escape), tap them to take them off before you confirm.

## black
Black

## white
White

## level-done
**Level {level} complete.**
{progress}

Say "teach me" for another game.

## level-not-done
Not every lesson came up in this game:
{progress}

Say "teach me" for another game; each one is different.

## confirm
Start a Learn by playing game? The game on the board will be closed.

## busy
Finish what is on the board first, or say "back to the game", then say "teach me" again.
