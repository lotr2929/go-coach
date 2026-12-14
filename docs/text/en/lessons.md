# Lessons

The step-by-step 9×9 lessons. The Basic course follows one whole game (lessons.js GAME) and teaches the lessons at its key moments ("moment.<name>": its title in the lessons menu, and what the coach says when the game pauses there; the notes on the other moves are in coursegame.md). For each lesson: its title, the explanation (".text", one paragraph per blank line), the task,
and what the coach says when the learner plays (".done" when the task is solved, the others when it is not yet).
Quiz lessons also have their answer options (".options", one per line, in the same order), ".wrong" and ".explain".

How to edit: change the words under a "## name" heading, but leave the heading itself as it is.
Words in curly brackets, such as {count}, are filled in by the app: keep them.
Do not change the order of the quiz options: the app knows which one is right by its place in the list.

## moment.start.title
Before the first move

## moment.start.intro
The board is empty. Before Black plays, the basics: the board and the stones, the aim of the game, and where to start.

## moment.touch.title
The stones touch

## moment.touch.intro
Black plays C5, right against White's stone at C6. Until now the stones stood apart; from here on, both sides count liberties: the empty points straight next to a stone. White's stone at C6 had four. Black's C5 has taken one, so it has three left: B6, C7 and D6.

## moment.atari.title
Atari

## moment.atari.intro
Black plays E5. Count the liberties of White's stone at D5: C5, D4 and E5 are black, so only D6 is left. A stone with one liberty left is in atari: if White does nothing, Black plays D6 next and captures it. It is White's turn, so White can still save it.

## moment.capture.title
The first capture

## moment.capture.intro
Black plays E3 and takes away the last liberty of White's stone at E4. The stone is captured: it comes off the board, and Black keeps it as a prisoner. The capture also saved Black's E5, which was in atari: it has liberties again at E4 and F5. Capturing is often the best way to escape.

## moment.ko.title
A ko

## moment.ko.intro
White plays E4 and captures Black's stone at A (E5). Look at White's new stone: black stones on three sides, and the only empty point next to it is A, where Black's stone was. A stone with no liberties is normally not allowed (suicide), but a move that captures is allowed, because the captured stones come off first.

Now Black would like to take straight back at A. That would capture E4 and put the board back exactly as it was a move ago, and the two sides could go on like that for ever. This is a ko, and the rule says Black must play somewhere else first.

## moment.group.title
Two stones captured at once

## moment.group.intro
Black plays A6 and captures two white stones, A5 and B5, with one move. They touched, so they were one group, and they shared their liberties: A6 was the last one. The same move saved Black's B6, which White had just put in atari.

## moment.invade.title
An invasion

## moment.invade.intro
White plays C2, deep inside the area Black has walled in at the bottom left. A stone played inside the other side's area is an invasion. The question is always: can it make a living group there? Black's stones are all around it.

## moment.border.title
Sealing the border

## moment.border.intro
Black plays J5. Before this move there was a gap at the right edge: the empty points on Black's side at the bottom right ran up past J5 to J6, which touches White's stones, so they counted for nobody, and White could have walked in at J5. One stone seals the border, and the bottom right becomes Black's territory.

## moment.pass.title
White passes

## moment.pass.intro
White passes: White thinks nothing useful is left. But look at A (J6). It touches White's stones at J7 and H6, and Black's at J5, so it is a neutral point: it counts for nobody. In area scoring, a stone on it is one more point for whoever plays there. White has left it for Black.

## moment.end.title
The game ends, and the count

## moment.end.intro
Black fills the neutral point at J6, White passes, and Black passes too: two passes in a row, so the game is over.

Before counting, dead stones come off the board. White's invader at A (C2) could never make a living group, so it is taken off, and its point counts for Black.

Now each side counts its stones plus the empty points that only it surrounds (the shading shows them): Black 44, White 37. White adds 6.5 points of komi for moving second, which makes 43.5. Black wins by half a point. The neutral point that White left was worth exactly that: passing too early lost White the game. And because it was so close, neither side should have resigned.
## reason.occupied
That point is already taken. Stones can only go on empty points.

## reason.ko
Ko: you may not retake straight away. Play somewhere else first, then you may retake.

## reason.suicide
Illegal: that stone would have no liberties and would capture nothing. This is called suicide.

## reason.illegal
Illegal move.

## board.title
Stones and the board

## board.text
Welcome to Go. You play with black and white stones on a grid of lines. This board has 9 lines across and 9 lines down. There are two other board sizes: 13×13 and 19×19.

Stones are not placed inside the squares. They go on the points where two lines cross. These crossing points are called intersections, or simply points. A 9×9 board has 81 points, a 13×13 board has 169 points and a 19×19 board has 361 points.

Black always plays first. After that, the players take turns, one stone each. Once a stone is on the board it is not moved. The only way it leaves the board is when it is captured. Stones are captured when they are completely surrounded.

**Go Coach scoring:** On an empty board the score above the board shows White's komi, 6.5 extra points for moving second. Once a stone is placed, it shows the score based on the Monte Carlo method which estimates the relative strength of the position played. This is calculated by the computer playing hundreds of quick random games from the position to the end and averaging the results. A later lesson will explain how a finished game is scored, using the standard Chinese rules.

## board.task
Tap any four empty points to place four stones. The colours take turns to play: black, white, black, white.{confirm} Note how the score changes depending on where you place the stone.

## board.task-confirm
Tap once to place the stone and tap a second time to confirm the placement of the stone.

## board.done
Well done. You placed four stones playing both sides, black and white. This is how every game of Go starts. Next you will learn what keeps a stone safe: its liberties.

## board.progress
{count} of 4 stones placed. Tap another empty point.

## liberties.title
Liberties

## liberties.text
Every stone needs room to breathe. The empty points directly next to a stone are called its liberties: the point straight above it, straight below, to the left and to the right. Points touching only at a corner (diagonally) do not count.

Liberties matter because a stone with no liberties left is captured. So whenever you look at a stone, ask: how many liberties does it have?

A stone in the open has four. But the edge of the board takes liberties away too: what happens to a stone placed right on the edge, or in a corner?

## liberties.task
Place a Black stone that has exactly two liberties.

## liberties.done
Yes: two liberties, because the board ends on two sides of a corner stone. Did you see the pattern? In the middle a stone has 4, on an edge 3, in a corner only 2. Stones near the edges are easier to capture.

## liberties.middle
Count the empty points straight up, down, left and right of that stone: {count}. Where could the board itself take some of those away?

## liberties.edge
That stone has {count}: the edge took one away. Can you find a place where the board ends on two sides?

## capture.title
Capturing a stone

## capture.text
You capture an enemy stone by taking away its last liberty. When a stone has no liberties left, it is captured: it is removed from the board, and you keep it as a prisoner.

Look at the white stone in the middle of the board. Count its liberties: look straight up, down, left and right of it. How many of those points are still empty?

A stone with only one liberty left is in atari. Atari is a warning: “you can be captured next move.” This white stone is in atari, and it is your turn.

## capture.task
Find the white stone’s last liberty and play a Black stone there to capture it.

## capture.done
Captured. The white stone was in atari, and you took its last liberty, so it was removed and you now hold one prisoner. Whenever an enemy stone is in atari, look whether you can capture it.

## capture.not-yet
Not yet: the white stone still has a liberty. Look straight up, down, left and right of it. Three sides are already black. Which side is still empty?

## groups.title
Groups

## groups.text
Stones of the same colour that touch each other along a line (up, down, left or right) are connected. Connected stones form a group.

A group acts as one unit. Its stones share all their liberties, and if the group loses its last liberty, every stone in it is captured at the same moment.

The two white stones here touch, so they are one group. Count the liberties of the whole group, not of each stone. How many are left?

## groups.task
Capture both white stones with one move.

## groups.done
Both stones were captured at once, because they were one group with one shared liberty, and you took it. The pair was in atari. You now hold two prisoners.

## groups.not-yet
Both white stones are still there. Look at the empty points beside the pair as a whole: which one is still open?

## atari.title
Atari and escape

## atari.text
A stone or group with only one liberty left is in atari. If it is the opponent’s turn, they can capture it with their next move. In the game White was in atari; here it is the other way round.

White has stones on three sides of the black stone. Count its liberties: it is in atari, and it is your turn.

You cannot take back a stone, and you cannot remove White’s stones. So how could one more black stone give this stone more room to breathe?

## atari.task
Save the black stone, so that White cannot capture it next move.

## atari.done
Saved. Your new stone joined the old one, so they are one group and share their liberties: now it has three, and White cannot capture it next move. This is called extending. When one of your stones is in atari, look first for a way to extend.

## atari.failed
That did not help: the black stone still has only one liberty, so White captures it next move. Press Reset. Where would a new stone join the black stone and bring it new liberties?

## suicide.title
No suicide

## suicide.text
There is one more rule about liberties. You may not place a stone where it would have no liberties at all, unless that move captures something. A move like that is called suicide, and it is not allowed.

Look at the four white stones. Is there an empty point where a black stone would have no liberties at all? Would it capture anything there? Each white stone has liberties of its own on its other sides.

## suicide.task
Find the point where Black may not play, and try to play there.

## suicide.done
Correct: the game refuses it. A stone there would have no liberties and would capture nothing, so it is suicide, and suicide is not allowed.

## suicide.legal
That move is legal: your stone has a liberty. Look for a point where all four sides are already white.

## exception.title
Capture beats suicide

## exception.text
There is an exception to the suicide rule: a move that captures is always allowed.

This is nearly the same shape as the last lesson. But look at the white stone at the top: how many liberties does it have now?

When you play, the stones you capture are removed first. Only then does the game check whether your own stone has any liberties.

## exception.task
Capture a white stone, even if the move looks like suicide.

## exception.done
Legal, because it captures. The white stone at the top had only one liberty, the point in the middle. Your stone took it, the white stone was removed, and that left your stone with a liberty. Capture comes before suicide.

## exception.not-yet
That does not capture. Which white stone has black stones on three sides? Where is its last liberty?

## ko.title
Ko

## ko.text
Sometimes two players could capture the same stone back and forth for ever. The ko rule stops this: you may not make a move that brings the board back to exactly how it was after your opponent’s last move. (“Ko” is Japanese for “eternity”.)

Here one white stone is in atari. Black can capture it. But look at the black stone that does the capturing: how many liberties will it have afterwards?

In this lesson you play both colours: first Black, then White.

## ko.task
Capture the white stone with Black. Then, as White, try to take your stone back straight away.

## ko.done
That is ko. Retaking at once would put the board back exactly as it was, so White must play somewhere else first, ideally a move that Black has to answer. Then White may retake.

## ko.captured
Captured. Your black stone now has only one liberty: the point where the white stone stood. Now play White and try to take it back straight away.

## ko.not-yet
That does not capture. Press Reset: which white stone has only one liberty?

## ko.elsewhere
That is a move somewhere else, which is exactly what White must do in a ko. But first try to retake straight away: where did the white stone stand? Press Reset to start again.

## eyes.title
Two eyes

## eyes.text
An eye is an empty point that is completely surrounded by your own stones. Eyes are what make a group safe.

Here is why. To capture a group, the opponent has to fill all of its liberties. But a stone placed in an eye has no liberties of its own, so it is suicide, unless it captures. A group with two separate eyes can therefore never be captured: the opponent cannot fill either eye while the other one is still there.

This black group in the corner has two eyes, the empty points A and B. We say a group with two eyes is alive. A group that cannot make two eyes is in danger, and a group that will be captured is called dead.

## eyes.task
You play White. Try to place a stone at A, and then at B.

## eyes.done
Neither eye can be filled. This group has two eyes, so it is alive and can never be captured.

## eyes.refused
Refused: that stone would have no liberties. Now try the other eye.

## eyes.legal
That is legal, but try the eyes at A and B.

## connect.title
Connecting stones

## connect.text
Your stones are connected when they touch along a line: up, down, left or right. Stones that touch only at a corner (diagonally) are not connected.

Connection matters because connected stones form one strong group that shares its liberties. Stones that are not connected can be separated by your opponent.

The two black stones here touch only at a corner, and White has stones nearby, waiting to push in between them. Which points would join them?

## connect.task
Connect the two black stones with one move.

## connect.done
Connected. The two stones now touch along a line, so they are one group and share their liberties. There were two points that work: can you see the other one?

## connect.not-yet
Not connected yet: the stones still meet only at a corner. Find an empty point that touches both of them.

## cut.title
Cutting

## cut.text
The opposite of connecting is cutting. When two enemy stones touch only at a corner, a stone on one of the two points between them separates them.

It is White’s turn in the same position. The black stones touch only at a corner.

After a cut, Black has to spend a move to reconnect, and separated stones are easier to attack than one strong group.

## cut.task
You play White. Cut the two black stones apart.

## cut.not-yet
Those stones are still joined. Find a point between them that touches both.

## cut.done
Cut. Black must now spend a move to reconnect at the other point, and a divided group is weaker.

## tiger.title
The tiger’s mouth

## tiger.text
Formations matter as much as single stones. Here two black stones stand one point apart, and White is approaching from below. White would like to push in at B and split them.

You could fill B yourself: a solid connection. It is safe, but it uses a stone on a point that claims nothing new.

There is a stronger formation, the tiger’s mouth: three black stones around an empty point, open on one side. A white stone pushed into the mouth would have only one liberty, so you capture it at once. Your stones are as good as connected, and the third stone reaches out to claim more ground.

## tiger.task
Make a tiger’s mouth around B with one stone.

## tiger.done
A tiger’s mouth. A white stone pushed in at B would be captured at once, so your stones are safe, and your formation covers more ground than a solid connection. As Edward Lasker wrote in Go and Go-Moku: “A premature tightening of the connection between the members of a chain is evidently a waste of time which the opponent can utilize to his advantage.” Turn on Shapes in Coach mode and I will point these out in your own games.

## tiger.solid
That connects solidly: safe, but slower, because the stone at B claims nothing new. Press Reset and look for a point that guards B without filling it.

## tiger.not-yet
That leaves B open for White to split your stones. Press Reset: put a stone so that three black stones surround B.

## triangle.title
Bad shape: the empty triangle

## triangle.text
Some formations waste stones. The best-known is the empty triangle: three stones in an L, with the fourth corner of the little square left empty.

Three stones in an empty triangle have fewer liberties than three stones spread out, and they claim less ground. You have spent three stones doing the work of two. Strong players avoid it unless nothing better exists.

## triangle.task
Black has two stones side by side. Which of the marked moves would make an empty triangle?

## triangle.options
A
B
C

## triangle.wrong
Not quite. Look for the move that makes an L of three stones with the fourth corner of the square empty.

## triangle.explain
A makes an empty triangle: three stones in an L, bunched together. B reaches out diagonally and C jumps one point: both claim more ground with the same stone. Turn on Shapes in Coach mode and empty triangles are marked in red.

## scoring.title
Counting the score

## scoring.text
When the game ends, we count to see who has more. We use area scoring: your score is the number of your stones on the board, plus the number of empty points that only your stones surround. Those empty points are called your territory.

White also receives a bonus called komi (usually 6.5 or 7.5 points). Black moves first, which is an advantage, and komi makes up for it. The half point means there are no ties.

In this picture a black wall encloses the empty points on its left, and a white wall encloses the empty points on its right. Ignore komi for this question.

## scoring.task
Count stones plus territory for each side. Who is ahead, ignoring komi?

## scoring.options
Black by 9
White by 9
White by 18
A tie

## scoring.wrong
Not quite. Count each side’s stones, then the empty points that only that side surrounds, and add the two numbers.

## scoring.explain
Black: 9 stones + 27 empty points = 36. White: 9 stones + 36 empty points = 45. White is ahead by 9 before komi.

## border.title
Sealing the border

## border.text
Territory only counts when it is sealed. Here Black has built a wall down the board, and White has a wall of its own. But Black’s wall has a gap.

Through the gap, the empty points on Black’s side join up with the empty column between the two walls, and that column touches White’s stones too. Ground that touches both colours belongs to nobody, so at the moment none of Black’s side counts as Black’s territory, and White could walk in.

## border.task
With one stone, make Black’s side count as Black’s territory.

## border.done
Sealed. Every empty point on Black’s side now touches only black stones, so it all counts as Black’s territory. One stone in the right place turned a whole area into points.

## border.not-yet
Black’s side still leaks. Press Reset: where does the empty ground on Black’s side meet the column between the walls?

## dame.title
Neutral points

## dame.text
When two walls face each other with a gap between them, the empty points in the gap touch both colours. In area scoring, an empty point counts only for a side that surrounds it alone, so these points count for nobody. They are called neutral points, or dame (say “dah-meh”).

Here a black wall and a white wall face each other across one empty column.

## dame.task
When the game is counted, whose point is A?

## dame.options
Black’s
White’s
Nobody’s: it is a neutral point

## dame.wrong
Not quite. Look at what A touches: which colours are next to it?

## dame.explain
A touches a black stone on one side and a white stone on the other, so it counts for nobody. B, on Black’s side, touches only black stones, so it is Black’s territory. Before you pass at the end of a game, fill the neutral points: in area scoring, a stone on a neutral point is one more point for you.

## ending.title
Ending the game

## ending.text
A player may pass instead of placing a stone. Passing means “I have nothing useful left to play.” When both players pass one after the other, the game is over.

Before counting, stones that could not possibly survive (dead stones) are taken off the board. Then each side scores its stones plus the empty points that only it surrounds.

## ending.task
What happens after two passes in a row?

## ending.options
The game ends and is scored
Black must play again
The game starts again
White wins automatically

## ending.wrong
Not quite. Think about what passing means: there is nothing useful left to play.

## ending.explain
Two passes in a row end the game. Dead stones come off the board, then both sides count their stones plus their territory.

## race.title
Counting before you fight: the capturing race

## race.text
Reading means working out a fight before you start it. The simplest case is the capturing race: two groups are trapped next to each other, and neither can escape or make two eyes. Each side fills the other’s liberties, one per move, and the first to fill them all captures.

In the top-left corner, two black stones and two white stones are locked together. Each pair is walled in by the other side’s strong stones. The points marked B are the black pair’s liberties, and the points marked W are the white pair’s: two each.

It is Black’s turn.

## race.task
Count the liberties. Who wins the race?

## race.options
Black, because Black moves first
White
Neither: both groups live

## race.wrong
Not quite. Play it out in your head: each move fills one liberty. Who runs out first?

## race.explain
Black fills one of White’s two liberties, White fills one of Black’s, and Black fills White’s last liberty and captures. With equal liberties, the side that moves first wins the race. So count before you fight: one liberty, or one move, decides it.

## ladder.title
The ladder: read it to the end

## ladder.text
A ladder is a chase. Black plays at A: atari. White runs, Black gives atari again from the other side, and the chase zig-zags across the board like the steps of a ladder. If nothing stops it, the white stones run into the edge and are captured.

But a ladder can only be judged by reading it to the end. Here a white stone, marked X, stands on the path the ladder will take.

## ladder.task
Black plays at A and keeps giving atari. Does the ladder capture White?

## ladder.options
Yes: a ladder always captures in the end
No: the stone at X lets White escape

## ladder.wrong
Not quite. Follow the chase in your head, one step at a time, all the way to the stone at X.

## ladder.explain
When the running stones reach X, they join it and gain liberties, so the chase fails, and Black is left with a line of weak stones that White can now attack. A stone like X is called a ladder breaker. Without it, this ladder would run into the edge and capture. Read every ladder to the end before you start it.

## net.title
The net

## net.text
Sometimes the direct attack fails. The white stone in the middle has two liberties. If you give atari on either one, it simply runs out of the other side and escapes.

The answer is a net: a move that does not touch the stone, but stands on its escape route. Whichever way White runs, Black can then close the net and capture. This is why reading matters: the strongest move is often not the most obvious one.

## net.task
Capture the white stone with a net. Do not give atari: find the move that blocks its escape.

## net.done
A net. White cannot get out: if it runs to either side, Black closes the net with atari and captures. You read past the obvious atari to the move that really works.

## net.atari
That is atari, and White escapes through the other liberty. Press Reset and look for a move that blocks the escape route without touching the stone.

## net.not-yet
White can still run out. Press Reset and look one point further along the escape route.

## handicap.title
Handicap and komi

## handicap.text
When two players are not equally strong, the weaker player takes Black and receives a head start: extra black stones are placed on the board before the game begins. This is called a handicap. Two handicap stones are shown here, on two opposite star points (the small dots printed on the board).

With a handicap, White plays first. Komi, White’s bonus for moving second, drops to half a point, because Black already has a head start.

You can choose 2 to 5 handicap stones when you start a new game.

## strategy.title
First ideas

## strategy.text
Here are a few first ideas. Corners come first: a corner stone is protected by two edges of the board, so it takes the fewest stones to claim an area there. Sides come next, and the centre last.

Keep your stones connected, and look for chances to cut your opponent’s stones apart.

Before every move, check for atari: is one of your groups down to a single liberty? Can you put one of your opponent’s groups into atari? And aim for two eyes in any group that is in danger.

The four stars mark good first points on a 9×9 board.

## opening.title
Where to start

## opening.text
Before the first stone goes down, the question is where to put it. On an empty board some points really are better than others: corners first, then the sides, and the centre last.

The reason is territory. A corner is cheapest to fence in, because two edges of the board already wall it in. The shading on the board shows three areas of the same size, 4 points each. Black's corner (lower left) needs only 4 stones. White's area on the side (top) needs 6. Black's area in the centre needs 8.

How far from the edge? Count the lines in from the edge. A stone on the third line is best for taking territory. A stone on the fourth line builds strength facing the centre, called influence. The first and second lines are too low: stones there have little room and gain very little. The fifth line and above are too high to hold territory.

On a big 19×19 board, the favourite first points are in the corners: the 4-4 point (four lines in from both edges; the star point), the 3-4 point and the 3-3 point. On this 9×9 board they are C3 (3-3), C4 or D3 (3-4) and D4 (4-4), and the same in each corner. The board is so small that the centre point, E5, is also a strong start: from there a stone reaches every part of the board.

Do not worry about finding the perfect point. Any of these is a good start, and strong Go programs rate them almost equally. Press Next and choose your first move.

## firstmove.title
Your first move

## firstmove.text
On an empty 9×9 board, Black plays first. Where would you start? Ask me to explain the first move in more detail if you would like the reasons.

## firstmove.task
Place your first stone on a good point.

## firstmove.done
A good first move: a corner point on the third or fourth line balances territory and safety.

## firstmove.centre
A good first move: the centre point. On a small 9×9 board a stone here reaches every corner and side. On bigger boards, start in a corner.

## firstmove.low
That is on the first or second line: the stone has little room and few liberties. Press Reset and try a point nearer the third line, close to a corner.

## firstmove.away
That is a point away from the corners. It can work, but corners make territory with the fewest stones. Press Reset and try a corner.

## firstmove.close
Close, but a point on the third or fourth line works better. Press Reset and try again.

## aim.title
The aim of the game

## aim.text
Go has very few rules. Black plays first, then the players take turns, one stone at a time. Once placed, a stone never moves; it leaves the board only if it is captured.

The aim is to surround more of the board than your opponent. The empty points you fence in are your territory. Stones are your fence posts: they do not need to touch, as long as the gaps are too small for the opponent to get through.

Instead of playing a stone you may pass. When both players pass one after the other, the game is over and is counted. You will learn all of that, step by step.

## invade.title
Capture the invader

## invade.text
Black has walled in the bottom-left corner: everything inside the wall is Black's territory. But White has played a stone inside it, at B2. That is called an invasion.

An invading stone is not dangerous if it cannot make a living group. Count this one’s liberties. It has no friends nearby, and it is surrounded by your stones. What do you need to do to capture it?

## invade.task
Capture the white stone at B2. (In this lesson you play twice in a row.)

## invade.done
Captured. The invader has gone, and the corner is all yours again. When your opponent invades, ask: can this stone live? If it cannot, you can capture it, or simply make sure it can never escape.

## invade.atari
Atari: one liberty left. Where is it?

## invade.not-yet
The white stone still has its liberties. Which empty points touch it?

## dead.title
Dead stones

## dead.text
At the end of a game there are sometimes stones left inside the other side's territory that could never survive: the white stone at A is one. It has no friends nearby and no room to make a living group. Such stones are called dead.

Nobody needs to spend moves capturing them. When the game is counted, dead stones are simply taken off the board and count as prisoners, and the point they stood on counts for the side that surrounds it. Here A is Black's territory.

In Go Coach, after both players pass, the coach marks the stones it thinks are dead. You can tap a group to change that before you confirm the result.

## count.title
Count a whole game

## count.text
Here is a finished game on the 9×9 board. Count it the way Go Coach does: each side has its stones on the board plus the empty points that only it surrounds. Then add komi for White: 6.5 points on this board.

## count.task
Who wins, and by how much?

## count.options
Black by 1
White by 5.5
White by 7.5

## count.wrong
Not quite. Count Black's stones and Black's empty points, then White's, and remember to add 6.5 to White.

## count.explain
Black: 10 stones + 31 empty points = 41. White: 9 stones + 31 empty points = 40, plus 6.5 komi = 46.5. White wins by 5.5. Black has more on the board, but not enough to make up the komi for moving first.

## counting.title
Other ways of counting

## counting.text
Go Coach counts the way the Chinese rules do (area scoring): stones on the board plus surrounded points. Japanese and Korean rules count differently (territory scoring): only the surrounded points, plus the prisoners you captured. The two ways almost always give the same winner, and differ by a point at most.

You can choose: type "Rules" to see which rules you are playing by, and, for example, "Use Japanese rules" to change. The count at the end of the game follows your choice.

## pass.title
Is it time to pass?

## pass.text
Passing says "I have nothing useful left to play". Pass too early and your opponent gets the last useful moves.

Look at Black's wall. It is almost finished, but there is a gap at A, right next to White's wall.

## pass.task
It is Black's turn. Should Black pass now?

## pass.options
No: close the gap at A first
Yes: nothing useful is left

## pass.wrong
Not yet. What could White do at A if Black passes?

## pass.explain
If Black passes, White plays A and pushes into Black's side: the shading shows that Black's area is not yet sealed. After Black plays A, every border is closed and nothing useful is left. Now both players should pass.

## resign.title
When to resign

## resign.text
You may also end a game early by resigning: you accept that you have lost. Resigning is a normal, polite part of Go, not a failure. Strong players resign when they are clearly behind and see no way back, and the opponent will understand.

How do you know you are clearly behind? Count roughly: your stones and your safe territory against your opponent's. In Coach mode, the bar at the top of the board shows the coach's estimate, for example "+12 ○" when White is about 12 points ahead. Behind by a lot late in the game, with no weak enemy group left to attack, is a good time to resign.

While you are learning, though, it is better to play to the end: counting finished games is how you learn to count. To resign, press Resign.

## game.title
The course's game

## game.text
One whole 9×9 game between two beginners, from the first stone to the count.
