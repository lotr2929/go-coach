# Learn by playing

Level 1 of Learn by playing (learnplay.js): a real game against the computer, with six lessons on the way. It is also the whole
game at the end of the Basic course. Words in curly brackets, such as {point}, are filled in by the app: keep them.

How to edit: change the words under a "## name" heading, but leave the heading itself as it is.

## lesson.l1
Board and stones

## lesson.l2
Liberties

## lesson.l3
Atari: escape

## lesson.l4
Capture

## lesson.l5
Where to play

## lesson.l6
Territory and the count

## start
**Learn by playing — Level 1 (30 kyu): Discovering Go.** A real game against the computer, with six lessons on the way:
{progress}

**Lesson 1: The board and stones.** Go is played on a 19×19 board (361 points), a 13×13 (169) or a 9×9 (81). The rules are the same on all three; the 9×9 board is quick, so it is the best place to learn. Stones are played on the points where the lines cross, not in the squares. Black plays first, then you take turns. The aim is to surround more of the board than your opponent.

You are Black. **Your turn:** place your first stone anywhere. A point near the middle, or on the third line in from a corner, is a good start.

## first-stone
Black plays {point}. Your stone stands where two lines cross, and it will never move again (unless it is captured). Right now it has {count} empty points next to it: remember that number.

## white-passes
White passes: it thinks there is nothing more worth playing. If you agree, pass too, and the game is counted.

## captured-one
White plays {point} and captures your stone: {count} prisoner for White. That is what happens to stones left in atari.

Tap Undo (↶ under the board) to take back your move and save them this time.

## captured-many
White plays {point} and captures your stones: {count} prisoners for White. That is what happens to stones left in atari.

Tap Undo (↶ under the board) to take back your move and save them this time.

## escaped
White plays {point} and its stone escapes: now it has {count} liberties, and the chance has gone.

Tap Undo (↶ under the board) to take back your move and capture it this time.

## liberties
**Lesson 2: Liberties.** White plays {point}, right next to your stone.

The empty points directly beside a stone (up, down, left and right, not diagonally) are its **liberties**: its breathing space. Your stone at {stone} now has {count} liberties left ({list}, ringed in blue on the board), because White has taken one. White's stone has {white}.

Stones of the same colour that touch along a line join into one group and share their liberties. Keep your stones' liberties in mind as you play.

## atari-one
**Lesson 3: Atari.** White plays {point}. Your stone at {stones} has only **one liberty left**, at {liberty}. A stone with one liberty is in **atari**: if White plays there next, it is captured.

**Your turn:** save it. Extend into the last liberty so that the stones join up and gain more liberties.

## atari-many
**Lesson 3: Atari.** White plays {point}. Your group at {stones} has only **one liberty left**, at {liberty}. A stone with one liberty is in **atari**: if White plays there next, they are captured.

**Your turn:** save them. Extend into the last liberty so that the stones join up and gain more liberties.

## capture
**Lesson 4: Capture.** White plays {point}, but look: that stone has **only one liberty**, at {liberty}. White has put its own stone in atari, a beginner's mistake.

**Your turn:** capture it. Fill its last liberty and it comes off the board.

## territory
**Lesson 6: Territory.** The game is now about borders. The empty points you surround are your **territory**; at the end each side scores its stones on the board plus the empty points it surrounds. White also gets 6.5 points (komi) for moving second.

Close the gaps in your borders, and block White where its border meets yours. When there is nothing useful left, pass; when both pass, the game is counted.

## saved-joined
Well done: your stones joined up and now have {count} liberties. You escaped from atari.

## saved-away
Well done: your stones got away and now have {count} liberties. You escaped from atari.

## saved-tight
Two liberties is still tight: keep an eye on them.

## still-atari
Your stones are still in atari, with one liberty at {liberty}. White will capture them next unless you save them now.

## not-captured
White's stone at {point} still has one liberty, at {liberty}. White will try to save it now.

## captured
Captured! White's stone comes off the board and becomes your prisoner. Capturing is how you remove stones: take away every liberty.

{progress}

## where-to-play
**Lesson 5: Where to play.** Now you know how stones are captured, the next question is where to put them. Some points really are better than others: **corners first, then the sides, then the centre**.

The reason is territory. A corner is the cheapest place to fence in, because two edges of the board already wall it in. To fence in 4 points takes about 4 stones in a corner, 6 on a side and 8 in the centre.

How far from the edge? Count the lines in from the edge. The **third line** is best for taking territory; the **fourth line** builds strength facing the centre (influence). The first and second lines are too low: stones there have little room. The fifth line and above are too high to hold territory.

On a 19×19 board the favourite first moves are in the corners: the 4-4 point (the star point), the 3-4 point and the 3-3 point. On this 9×9 board they are C3, C4 or D3, and D4, and the same in each corner. The board is so small that the centre point, E5, is also a strong start.

The squares on the board now show the **territory map** of this game: who is likely to end up owning each empty point (dark for Black, light for White; the bigger the square, the surer). Look at where the territory is forming. If a corner or side is still open, that is usually the biggest place to play. The map goes away when you play your next move.

## count-black
**The count.** Both players passed, so the game is over. Each side scores its stones plus the empty points it surrounds: Black {black}, White {white} + 6.5 komi = {total}. Black wins by {margin}.

If some stones are clearly dead (they could never escape), tap them to take them off before you confirm.

**Level 1 complete.**
{progress}

Play Level 1 again for a new game, or try Level 2 when it is ready.

## count-white
**The count.** Both players passed, so the game is over. Each side scores its stones plus the empty points it surrounds: Black {black}, White {white} + 6.5 komi = {total}. White wins by {margin}.

If some stones are clearly dead (they could never escape), tap them to take them off before you confirm.

**Level 1 complete.**
{progress}

Play Level 1 again for a new game, or try Level 2 when it is ready.
