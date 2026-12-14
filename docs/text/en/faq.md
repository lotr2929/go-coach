# The coach's questions and answers

Answers to questions people ask the coach that are not Go terms or requests, such as "what is the Monte Carlo method?".
There is no FAQ page: the coach gives these answers in the chat when it recognises the question.
The words the coach listens for are in faq.js; only the answers are here.

How to edit: change the words under a "## name" heading, but leave the heading itself as it is.
Each question has two answers: "## name" (the short answer) and "## name.more" (what the coach says to "tell me more").
A new question needs its listening words added to faq.js as well.

## monte-carlo
The score above the board and the computer's moves come from the Monte Carlo method. From the position on the board, the computer plays hundreds of quick, random games to the end and counts each one. The average of those results is the score estimate; the move that wins most often is the one it likes best.

It is how Go programs worked before neural networks. It sees the broad picture well but can miss fine detail. Say "tell me more" for how it works.

## monte-carlo.more
**How the Monte Carlo method works in Go Coach**

**Random games:** From the current position the computer plays a game to the end, choosing moves almost at random. It follows a few rules of thumb so the games are not silly: capture stones in atari, rescue its own stones in atari, and do not fill its own eyes.
**Counting:** At the end of each game it counts who owns every point, the same way a finished game is scored (area scoring, with komi for White).
**Averaging:** It repeats this hundreds or thousands of times. A point that Black owns in most games is probably Black's; the average lead is the score above the board. This is also where the Territory map comes from.
**Choosing a move:** For the Hard computer and the hints, it builds a tree of moves and replies, and spends more of its random games on the moves that are doing well (Monte Carlo tree search). The move that wins most often is chosen.

**Why random games work:** One random game tells you almost nothing, but the average of very many is a fair guide to which side is stronger, much as many coin tosses reveal a weighted coin.

**Its limits:** Random play does not read sharp fights the way a strong player does, so the estimate can be wrong in a close fight or a capturing race. Modern Go programs add a neural network to judge positions, so their estimates can differ from Go Coach's. The name comes from the casino in Monte Carlo, because the method relies on chance.
