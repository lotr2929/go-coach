# The coach's answers

What the coach says when you type in the chat. What the coach *recognises* in your message stays in the code;
only its answers are here. Go terms ("what is ko?") are in terms.md, notes about a point on the board in point.md,
and the extra help inside lessons in lesson-help.md.

How to edit: change the words under a "## name" heading, but leave the heading itself as it is.
Words in curly brackets, such as {point}, are filled in by the app: keep them.
In the app, a single line break starts a new line and a blank line starts a new paragraph.

## empty
Type a question, or tap one of the suggestions below.

## hello
Hello! Ask for a hint, an analysis, a review of your moves, or what a Go term means.

## thanks
You are welcome. Ask me anything else about the position or the rules.

## history
Opening the history of Go in the board window.

## kifu
Opening the famous games in the board window.

## first-move
Start in a corner, then the sides, then the centre: corners make territory with the fewest stones. Ask me to "explain the first move in more detail" for the full reasoning, or say "hint" for a suggestion in this position.

## first-move-detail
Why the first move usually goes in a corner:
1. A corner stone has two edges to help it, so it takes fewer stones to claim territory there than anywhere else.
2. The sides come next. The centre is the hardest area to hold, so it is usually left until later.
3. Which point? Count the lines in from the edges: the third line takes territory, the fourth builds influence. On a 9×9 board good points are the 3-3 points (C3, G3, C7, G7), the 3-4 points (such as C4 or D3) and the 4-4 points (D4, F4, D6, F6). The centre point (E5) is also strong on so small a board. On 13×13 and 19×19 the favourites are the 4-4 point (the star point), the 3-4 point and the 3-3 point in each corner.
4. Avoid the first line (the edge) and usually the second line: a stone there has few liberties and little room for territory.
5. After your move your opponent replies. You can then take another corner, or press the stone that came near yours.

## squares
The squares on the board are an estimate of who will own each empty point. Switch them on with the Territory tab under the board.
1. KataGo's neural network, running on your device, judges who will own each point at the end. (If KataGo cannot run on your device, I play many quick random games from the position instead and score each one; the Accuracy slider in Settings sets how long that may take.)
2. For every empty point the square shows how sure that judgement is. A dark square means Black usually got it, a light square means White did, and a bigger, stronger square means the result was more consistent. Hover over a point to see its score, from 0 (an even split) to 1 (the same side owned it in every game); the colour shows which side. Squares appear once a score reaches 0.15.
3. In a real score, an empty region counts for a side only if it touches only that side's stones.
4. Early in the game the squares are mostly noise, and more so on 13×13 and 19×19. Trust them more in the middle of a game, and most of all on 9×9.

## rules
The rules in brief:
1. Black plays first; players alternate placing one stone on an intersection.
2. A stone or group with no liberties (empty neighbouring points) is captured.
3. You may not play a stone with no liberties unless it captures.
4. Ko: you may not recreate the previous position.
5. When both players pass, the game ends. Score = stones plus surrounded empty points; White adds komi.
Say "basic rules" and I will teach them step by step on the board, or "teach me" for the lessons.

## more.liberty
Liberties are the lifeblood of a group. Count them by looking at the empty points next to every stone of the group: a group on the edge has fewer, so it is easier to capture. Fighting in Go is mostly a race to take away the opponent's liberties while keeping your own.

## more.atari
Atari is a warning, not yet a capture. The player in atari can extend (add a stone that brings new liberties), capture a neighbouring stone, or give the group up. Think before you put an enemy group in atari: if it can simply escape, you may only have made it stronger.

## more.ko
A ko fight is a contest over who can force the other to answer elsewhere. A move that threatens something bigger elsewhere is a ko threat: if the opponent answers it, you may retake the ko. The player with more useful threats usually wins the ko.

## more.eye
One eye is not enough. The opponent fills the outside liberties until your group is in atari, then plays into the eye, which is legal because it captures. With two separate eyes the opponent can never play in either, so the group lives. Making two eyes is the central idea of life and death.

## more.komi
Black moves first, which is worth roughly 6 to 7 points on a normal board, so White receives komi as compensation. The half point (6.5 or 7.5) means a draw is impossible.

## library-more
From the Go Coach library. Say "tell me more" for the whole article.

## help-more
From Go Coach's help. Say "tell me more" for the whole page, or "5" for the tour of the screen.

## more-what
More detail about what? Ask about a Go term (for example "what is ko?"), the first move, or a point on the board.

## undo
Taking that back.

## hint
Let me look for a good move…

## analyse
Analysing the position: the lettered points on the board are the best alternatives.

## review
Reviewing the game. This takes a few seconds, and the result will appear here.

## pass
Passing.

## resign
Are you sure? Confirm in the box that appears.

## new-game
Setting up a new game. Check the options and press Start.

## lesson
Opening that lesson.

## lessons
Here are the lessons. Tap one to start.

## libs-on
Showing liberties: green dots, red when a group is in atari.

## libs-off
Hiding liberties.

## coords-on
Showing coordinates.

## coords-off
Hiding coordinates.

## tips-on
Coach tips are on.

## tips-off
Coach tips are off.

## sound-on
Sound on.

## sound-off
Sound off.

## explore
Let us explore {point} on the board.

## play
Playing {point}.

## fallback
I'm sorry, this question is outside the scope of my programming. Can I send a copy of it to the developer so that they can improve the app?
