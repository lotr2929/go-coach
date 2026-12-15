# Learn by playing: the Basic course's game

The Basic course's game (learnplay.js): a real game against the computer, in which each lesson of the course is taught when the
game reaches it; the lessons it does not reach are offered after the count. "Teach me", "level 1" and "learn by playing" start it.
Words in curly brackets, such as {point}, are filled in by the app: keep them.

How to edit: change the words under a "## name" heading, but leave the heading itself as it is.

## start
**The Basic course: a real game.** You play Black against the coach on the 9×9 board. I teach each rule when the game reaches it, on this board; any lesson the game does not reach comes after the count.

**The board and the stones.** Go is played on a 19×19, 13×13 or 9×9 board; the rules are the same on all three. Stones go on the points where the lines cross, not in the squares. Black plays first, then you take turns, one stone at a time. Once placed, a stone never moves; it leaves the board only if it is captured.

**The aim.** Surround more of the board than your opponent. The empty points you fence in are your territory; at the end each side counts its stones plus its territory.

**Where to start.** Corners first, then the sides, then the centre: a corner is cheapest to fence in, because two edges already wall it in. The third and fourth lines from the edge are best. On this small board the centre point, E5, is also a strong start.

**Your turn:** place your first stone.

## start-again
**The Basic course: a new game.** You play Black against the coach. Lessons still to learn: {count}. I teach each one when the game reaches it; any the game does not reach come after the count.

## back
Back to your course game.

## first-stone
Black plays {point}. Your stone stands where two lines cross, and it will never move again (unless it is captured). Right now it has {count} empty points next to it: remember that number.

## first-good
A good first move: it is near a corner, on the third or fourth line, or on the centre point.

## first-other
It is legal, but a point on the third or fourth line near a corner (or the centre point, E5) would make territory more easily. Keep it in mind for your next game.

## liberties
**Liberties.** White plays {point}, right next to your stone.

The empty points directly beside a stone (up, down, left and right, not diagonally) are its **liberties**: its breathing space. Your stone at {stone} now has {count} liberties left ({list}, ringed in blue on the board), because White has taken one. White's stone has {white}.

Stones of the same colour that touch along a line join into one group and share their liberties. Keep your stones' liberties in mind as you play.

## atari-one
**Atari.** White plays {point}. Your stone at {stones} has only **one liberty left**, at {liberty}. A stone with one liberty is in **atari**: if White plays there next, it is captured.

**Your turn:** save it. Extend into the last liberty so that the stones join up and gain more liberties.

## atari-many
**Atari.** White plays {point}. Your group at {stones} has only **one liberty left**, at {liberty}. A stone with one liberty is in **atari**: if White plays there next, they are captured.

**Your turn:** save them. Extend into the last liberty so that the stones join up and gain more liberties.

## saved-joined
Well done: your stones joined up and now have {count} liberties. You escaped from atari.

## saved-away
Well done: your stones got away and now have {count} liberties. You escaped from atari.

## saved-tight
Two liberties is still tight: keep an eye on them.

## still-atari
Your stones are still in atari, with one liberty at {liberty}. White will capture them next unless you save them now.

## captured-one
White plays {point} and captures your stone: {count} prisoner for White. That is what happens to stones left in atari.

Tap Undo (↶ under the board) to take back your move and save them this time.

## captured-many
White plays {point} and captures your stones: {count} prisoners for White. That is what happens to stones left in atari.

Tap Undo (↶ under the board) to take back your move and save them this time.

## capture
**Capturing a stone.** White plays {point}, but look: that stone has **only one liberty**, at {liberty}. White has put its own stone in atari, a beginner's mistake.

**Your turn:** capture it. Fill its last liberty and it comes off the board.

## not-captured
White's stone at {point} still has one liberty, at {liberty}. White will try to save it now.

## captured
Captured! White's stone comes off the board and becomes your prisoner. Capturing is how you remove stones: take away every liberty.

## escaped
White plays {point} and its stone escapes: now it has {count} liberties, and the chance has gone.

Tap Undo (↶ under the board) to take back your move and capture it this time.

## captured-natural
**Capturing a stone.** You played {point} and took away the last liberty: White's stones came off the board and are your prisoners ({count}). Capturing is how stones are removed: take away every liberty.

## where-to-play
**Where to play.** Now you know how stones are captured, the next question is where to put them. Some points really are better than others: **corners first, then the sides, then the centre**.

The reason is territory. A corner is the cheapest place to fence in, because two edges of the board already wall it in. To fence in 4 points takes about 4 stones in a corner, 6 on a side and 8 in the centre.

How far from the edge? Count the lines in from the edge. The **third line** is best for taking territory; the **fourth line** builds strength facing the centre (influence). The first and second lines are too low: stones there have little room. The fifth line and above are too high to hold territory.

On a 19×19 board the favourite first moves are in the corners: the 4-4 point (the star point), the 3-4 point and the 3-3 point. On this 9×9 board they are C3, C4 or D3, and D4, and the same in each corner. The board is so small that the centre point, E5, is also a strong start.

The squares on the board now show the **territory map** of this game: who is likely to end up owning each empty point (dark for Black, light for White; the bigger the square, the surer). Look at where the territory is forming. If a corner or side is still open, that is usually the biggest place to play. The map goes away when you play your next move.

## groups-captured
**Groups.** {player} played {point} and captured {count} stones at once. Stones of one colour that touch along a line form one group: they share their liberties, and when the last one is taken, the whole group comes off together.

## groups-atari
**Groups.** The {colour} stones at {stones} touch along the lines, so they are one group and share their liberties. Together they have only one left, at {liberty}: the whole group is in atari, and one stone there would capture all of them.

## exception
**Capture beats suicide.** {player} played {point}, where a stone has no empty point next to it. That would normally be suicide, but the move captured: the captured stones come off first, which gives the new stone a liberty, so it is allowed.

## ko
**Ko.** {player} played {point} and captured one stone. {other} would like to take straight back at {ko}, but that would put the board back exactly as it was, and the two sides could go on for ever. The ko rule says {other} must play somewhere else first; next turn the recapture is allowed again.

## suicide
**No suicide.** Look at {point} (ringed): {owner} stones on every side. {player} may not play there: the stone would have no liberties and capture nothing. That is suicide, and it is not allowed.

## border
**Sealing the border.** Your move at {point} closed a gap in your border: {count} more empty points now touch only your stones, so they count as your territory. Territory only counts when it is sealed.

## territory
**Territory.** The game is now about borders. The empty points you surround are your territory. Close the gaps in your borders, and block White where its border meets yours. When there is nothing useful left, pass; when both pass, the game is counted.

## invade
**An invasion.** White plays {point}, inside your territory. A stone played in the other side's area is an invasion. The question is: can it make a living group there? It has {count} liberties and no friends nearby. Keep it shut in, or capture it; if it can never escape, it is dead and comes off at the count.

## invader-captured
The invader has been captured: your territory is whole again.

## white-passes
White passes: it thinks there is nothing more worth playing. If you agree, pass too, and the game is counted.

## pass-you
**Is it time to pass?** You passed: you are saying there is nothing useful left to play. Pass too early and your opponent gets the last useful moves; first check your borders are closed. If White passes too, the game ends.

## pass-white
**Is it time to pass?** Passing says "I have nothing useful left to play". If you agree, pass too, and the game is counted. If a border of yours still has a gap, close it first.

## dame
**Neutral points.** Look at {point} (ringed): it touches both colours, so it counts for nobody. With area scoring, a stone there is one more point for whoever plays it: fill points like this before you pass.

## ending
**Ending the game.** Both players passed one after the other, so the game is over. Dead stones come off the board, then each side counts.

## dead
**Dead stones.** The coach has marked {count} stones that could never survive (shown faded). They are taken off and count as prisoners, and their points count for the side that surrounds them. Tap a group to change that before you confirm.

## dame-end
**Neutral points.** {point} touches both colours, so it counts for nobody. Before passing it is worth filling such points: with area scoring, a stone there is one more point.

## count-black
**The count.** Each side scores its stones plus the empty points only it surrounds: Black {black}, White {white} + {komi} komi = {total}. Black wins by {margin}. Komi makes up for Black moving first; the half point means there are no ties.

## count-white
**The count.** Each side scores its stones plus the empty points only it surrounds: Black {black}, White {white} + {komi} komi = {total}. White wins by {margin}. Komi makes up for Black moving first; the half point means there are no ties.

## counting
**Other ways of counting.** This is area scoring (the Chinese rules). Japanese and Korean rules count only the surrounded points plus prisoners; the two ways almost always give the same winner.

## resign-close
**When to resign.** The margin was {margin}, so it was right to play to the end. A player who is far behind late in the game, with nothing left to attack, may resign instead: that is normal and polite in Go.

## resign-far
**When to resign.** The margin was {margin}: a lot on a 9×9 board. Late in a game like this, the player behind could have resigned, which is normal and polite in Go. While you are learning, though, playing to the count teaches you to count.

## resigned
**The game ended by resignation.** A resignation ends a game at once, with no count. Resigning is normal and polite in Go when a player is far behind with nothing left to attack.

## missed
**Lessons this game did not reach:** {list}. Tap "Missed lessons" to learn them now, one after another, or play another course game ("Teach me").

## missed-chip
Missed lessons

## all-done
**Basic course complete.** The game reached every lesson in the course.
