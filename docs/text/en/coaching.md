# Coaching: analysis, move feedback and game review

What the coach writes for Analyse, after each of your moves in Coach mode, for a game review, and when you switch between Play mode and Coach mode.
Headings appear in bold with a colon after them. The sections "Where things stand", "Safety" and "Biggest open area" take their
headings from commentary.md (the words before the colon there).

How to edit: change the words under a "## name" heading, but leave the heading itself as it is.
Words in curly brackets, such as {point}, are filled in by the app: keep them.

## kind.good
good move

## kind.slight
slight inaccuracy

## kind.mistake
mistake

## kind.blunder
blunder

## kind.pass
pass

## kind.unrated
not rated

## pass
pass

## h.position
Position

## h.territory
Territory estimate

## h.stones
Stones

## h.suggestions
Suggestions

## h.your-move
Your move

## h.review
Game review

## h.where-we-stand
Where we stand

## h.how-played
How each side played

## h.swings
Biggest swings

## h.move-by-move
Move by move

## h.why-beats
Why {better} beats {worse}

## h.comparing
Comparing {x} and {y}

## h.letter
{letter}: {point}

## stones
You ({colour}) {mine}, {other} {theirs}. Prisoners: you {mycaps}, {other} {theircaps}.

## ahead
{side} ahead by about {points} points (komi included).

## best
{player} to play; the best move wins about {pct}% of the random games I play out.

## best-katago
{player} to play; KataGo gives the best move about a {pct}% chance of winning.

## suggestion
{letter}. {point} · {pct}%: {what}

## after-move
After move {count} ({player} {point})

## hint-same
I looked again, {times} times as long: {point} is still my first choice.

## hint-changed
I looked again, {times} times as long, and now prefer {point} (before: {old}).

## hint-most
That is as long as I think about one position, so here are the same suggestions again.

## suggest-measures
The % is how often the move won in my quick random games; the points are the average final score from a second, shorter check. Both are rough, so they can disagree a little: moves within about 5% or 2 points of A are about as good.

## suggest-measures-katago
The % is KataGo's estimate of the chance of winning after the move; the points are its estimate of the final score. Moves within about 5% or 2 points of A are about as good.

## options-first
The board currently shows {count} options for {player}'s first move, marked {letters}.

## options
The board currently shows {count} options for {player}'s move, marked {letters}.

## start
Start of the game

## to-play
{after}: {player} to play.

## end-brief
Tap a lettered point to play it, or ask "why A?". You can also compare the different options.

## end-plain
Press Hint for the coach's suggested moves, A to E.

## end-full
Tap a lettered point on the board to play it, or ask "why A?", "compare A and B" or "explore A".

## analysing
Coach is analysing…

## not-top
{point} was not among my top ideas. My favourite was {best} ({pct}%).

## good
{point}: good move ({pct}%).

## missed-save
{point} leaves your stones at {stones} in atari: {best} would have saved them.

## missed-capture
{point} misses a capture: {best} would have taken the stones at {stones}.

## weaker
{point}: {kind} ({pct}% against {bestpct}% for {best}). {compare}

## you
{player} (you)

## tally
{who}: {good} good, {slight} slight inaccuracies, {mistake} mistakes, {blunder} blunders.

## swing
Move {count}, {player} {point}: {kind}, about {pct}% win chance lost. {best} was better.

## swing-points
Move {count}, {player} {point}: {kind}, about {points} points lost. {best} was better.

## no-swings
No big mistakes by either side.

## review-intro
{count} moves. The percentages are Black's chance of winning after each move; they come from quick random games, so small differences are noise.

## review-intro-katago
{count} moves. Each move is graded by the points it lost against KataGo's best move. The percentages are Black's chance of winning after the move. KataGo takes only a short look, so small differences are noise.

## final
{side} ahead by about {points} points (komi included).

## final-chance
{side} ahead by about {points} points (komi included); Black has roughly a {pct}% chance of winning.

## row
{count}. {stone} {point}: {kind} (Black {pct}%)

## row-points
{count}. {stone} {point}: {kind}, {points} points lost (Black {pct}%)

## h.resign
Resigning

## resign-early
It is too early to tell. Play on: most of the board is still open.

## resign-ahead
No. You are the favourite, with about a {pct}% chance of winning.

## resign-close
No, play on. You have about a {pct}% chance of winning, so the game is still open.

## resign-behind
Not yet. You are behind by about {points} points, but the gap is small enough for one big mistake to change it. Look for a weak group to attack, or play to the end and count.

## resign-resign
Yes, resigning is reasonable. You are behind by about {points} points (komi included), with almost no chance of winning, and resigning a lost position is good manners. You can also play on for practice. Type "review" to see where the game turned.

## resign-over
This game is already over. Type "review" to see where it turned.

## ask-after-move
The computer is choosing its move. Ask me again once it has played.

## nothing-to-review
There are no moves to review yet.

## reviewing
Reviewing move {count} of {total}…

## working-out
Working out where the game stands…

## changed
The board has changed since my last suggestions, so I will analyse the new position first.

## could-not
I could not analyse just now. Press Analyse when it is your turn, then ask again.

## compare
{x}: {xpoint}, {xpct}%. {y}: {ypoint}, {ypct}%.

## compare-equal
{x}: {xpoint}, {xpct}%. {y}: {ypoint}, {ypct}%. The win rates are within 5%, so treat them as about equal.

## not-your-turn
It is not your turn.

## ask-more
Ask "why A?" or "compare A and B" for more.

## estimate
{side} is ahead by about {points} points (komi included). A rough estimate from random games played out from this position.

## estimate-katago
{side} is ahead by about {points} points (komi included), as KataGo judges this position.

## komi-bar
Komi

## komi-tip
No stones yet: White starts with {points} points of komi for moving second. Once a stone is placed, the bar shows the estimate.

## coach-mode
Hi, I'm your Coach. I will advise you on each of your moves as you play. Press Hint when you would like me to suggest moves. Type "coach tour" to see what my buttons do. To learn Go step by step, type "Teach me".

## play-mode
Play mode: I stay quiet, as in a normal game of Go. Type "Coach me" for advice on your moves. Asking for a hint or an analysis also switches to Coach mode.

## suggest-off
Suggestions hidden. Press Hint when you want them again.

