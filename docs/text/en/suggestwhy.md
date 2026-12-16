# What each suggested move (A to E) does

One line per suggested move under "Suggestions". It says what is particular about that move (its shape next to the
nearest stone, or which corner point it takes) and, from games played out after it, how it compares with A in points.
{point} is the move, {near} the nearest stone, {who} "White" or "Black", {whose} "your" or "White's", {where} an area
of the board (from commentary.md, region.…).

How to edit: change the words under a "## name" heading, but leave the heading itself as it is.
Words in curly brackets are filled in by the app: keep them.

## own-solid
It extends solidly from {whose} stone at {near}: the two cannot be cut apart, but it moves slowly.

## own-diagonal
It is a diagonal step from {whose} stone at {near}: quick, and the two are hard to cut apart.

## own-jump
It is a one-point jump from {whose} stone at {near}: faster than touching it, and still hard to cut.

## own-knight
It is a knight's move from {whose} stone at {near}: it covers ground quickly, though it can be pushed through.

## own-extend
It extends two points from {whose} stone at {near}, marking out the space between them.

## opp-contact
It touches {whose} stone at {near} (a contact play), which usually needs an answer at once.

## opp-shoulder
It sits diagonally against {whose} stone at {near}, pressing it down and keeping it low.

## opp-close
It stands two points from {whose} stone at {near}, blocking its way into this area.

## opp-knight
It approaches {whose} stone at {near} at a knight's move, limiting the space it can claim.

## opp-loose
It approaches {whose} stone at {near} from a distance, starting to share this area.

## corner-33
It takes the 3-3 point of the {where}: the safest way to take a corner, but low.

## corner-44
It takes the 4-4 point of the {where}: quicker and higher than 3-3, aiming at the sides and centre too.

## corner-34
It takes the 3-4 point of the {where}: a balance between a safe corner and reaching along a side.

## centre-point
It takes the centre point: it looks over the whole board, but claims little by itself.

## side
It takes the open {where}, where no stones stand yet.

## gains
It gains about {points} points, mostly around the {where}.

## weakens
It leaves {other} {stones} much weaker.

## best-ahead
After it the games finish about {points} points in {whose} favour on average.

## best-behind
After it the games still finish about {points} points in {other} favour on average, but no move does better.

## best-even
After it the game is about even on points.

## same
It scores about as well as A.

## less
It scores about {points} points less than A, mostly in the {where}.

## less-spread
It scores about {points} points less than A.

## more
The quick play-outs give it about {points} points more than A, but my deeper search prefers A.

## more-katago
KataGo's first look gives it about {points} points more than A, but its deeper search prefers A.

## more-save
The quick play-outs give it about {points} points more than A, but they do not answer an atari properly: saving your stones at A comes first.

## more-save-katago
KataGo's first look gives it about {points} points more than A, but saving your stones at A comes first.

## more-capture
The quick play-outs give it about {points} points more than A, but they can miss a capture: taking the stones at A comes first.

## more-capture-katago
KataGo's first look gives it about {points} points more than A, but taking the stones at A comes first.
