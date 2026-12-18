# The coach's questions and answers

Answers to questions people ask the coach that are not Go terms or requests, such as "what is the Monte Carlo method?".
There is no FAQ page: the coach gives these answers in the chat when it recognises the question.
The words the coach listens for are in faq.js; only the answers are here.

How to edit: change the words under a "## name" heading, but leave the heading itself as it is.
Each question has an answer under "## name". It may also have a longer one under "## name.more", which the coach gives when
asked to "tell me more" (or when the question itself asks for detail).
A new question needs its key words added to faq.js as well. Keep answers true and short; quotations must be real and attributed.

## move-score
The % next to a move is KataGo's estimate of your chance of winning after that move. KataGo's neural network learned, from millions of games it played against itself, to look at a position and judge who is winning. On your device it also looks ahead through about 10 to 32 positions, most closely at the strongest moves, and combines the network's judgements. The points are its estimate of the final score, komi included.

Moves within about 5% or 2 points of A are about as good. Each of the five suggestions gets the same look, so their numbers can be compared. If KataGo cannot run on your device, or fails, the numbers come from many quick random games instead, and are rougher still.

## katago-why
For three reasons. It is far stronger: the rules engine judged positions from quick random games, which often misread fights, while KataGo sees what a strong player sees, so the coach's suggestions and warnings can be trusted much more. It is quick enough for a phone: its small network judges a position in a fraction of a second, on your own device. And it is free and open: anyone may use KataGo and this network, and it sends nothing about you or your games anywhere. The coach still explains in plain words from the rules of Go; KataGo tells it which moves are good.

## katago-private
No. KataGo runs entirely on your device. Go Coach downloads its files once (about 20 MB) from Go Coach's own site and keeps them; KataGo sends nothing about you or your games anywhere, and works without the internet once loaded.

## katago-battery
A little more than before. KataGo works hardest for a second or two when you press Hint or Analyse and when the computer chooses its move; between moves it rests. Its files (about 20 MB) download once and are then kept on your device, so it uses no more data after that.

## katago-loading
When the app opens, KataGo takes a few seconds to start, and longer the first time while its files (about 20 MB) download. Meanwhile the chat says "KataGo is starting…" and the computer and the coach wait for it, so every judgement comes from KataGo. Only if KataGo cannot run on your device, or fails, does the older rules engine take over, for the rest of your visit; the coach's messages are then headed "Coach (rules engine)" instead of "Coach (KataGo b10)" or "b6".
## katago-who
KataGo was written by David Wu (known online as lightvector) and first released in 2019. It is free and open source. The network Go Coach uses comes from KataGo's 2020 training run (g170) and is in the public domain. Go Coach runs it with ONNX Runtime, Microsoft's free software for running neural networks.

## katago-rank
KataGo itself is far too strong for most players, so the computer holds it back: the weaker its rank, the fewer positions it reads and the more often it picks a move other than its favourite, as a weaker player would. The ranks are our estimates and are being checked against KataGo's human-style model.

## katago-disagree
KataGo plays to win, not to win by the most points. When it is ahead it may prefer a safe, small-looking move to a big one, and it judges the whole board at once, so its choice can differ from a proverb, a book or your own idea. Big differences in its numbers are worth learning from; when two moves are within a few % of each other, both are fine, and the proverb may still be the better guide for you.

## katago-swing
On a small board one move can decide a lot, and the chance of winning reacts strongly: on 9×9 a single point can move it by 20% or more. Watch the points as well; they change more gently. When both change a lot, the move really mattered.

## katago-bigger
Not yet. KataGo's bigger networks (b18, b28 and larger) are stronger but several times larger and slower, too slow for most phones. The small b10 (or b6 on a slower phone) is a good balance: much stronger than the old rules engine, and quick on a phone.

## katago-how
KataGo looks at the whole board with a neural network that learned from millions of games it played against itself. For any position it gives three judgements: the chance of winning, the expected final score, and who will own each point at the end (which also shows how likely each group is to live). On your device it also reads ahead through a few dozen likely moves and combines what it sees. Every % and every point the coach gives comes from these judgements.

## katago-reliable
Good, but not perfect. The full KataGo is far stronger than any human; Go Coach runs its small b10 network (b6 on slower phones) with a short look on your device, which we estimate plays at strong amateur level (not yet measured; b6 a little below). So a big difference, 10% or several points, can be trusted; a difference of a few % or 1 to 2 points is within its margin of error. It is least sure in complicated fights and kos, where a short look can miss a sequence. If KataGo cannot run on your device, the numbers come from quick random games instead and are much rougher.

## katago-b10
"b10" is the size of the KataGo network: 10 blocks, the layers its judgement passes through (c128 in its full name means 128 channels in each). Go Coach uses b10 on most phones and the smaller b6 (6 blocks, about three times faster) on slower ones: the first time the app opens, it times KataGo on your device and keeps that choice. b6 is a little weaker than b10 but still far stronger than the old rules engine. KataGo's bigger networks, such as b18 and b28, are stronger again but too large and slow for a phone. The label shows which one answered: "Coach (KataGo b10)" or "Coach (KataGo b6)".
## monte-carlo
The computer's moves, the score above the board, the Territory map and the coach's judgement of moves come from KataGo, a strong free Go program, with its small b10 neural network (b6 on slower phones) running on your own device. If KataGo cannot run on your device, or fails, they come from the Monte Carlo method instead: the computer plays hundreds of quick, random games to the end and counts each one.

The Monte Carlo method is how Go programs worked before neural networks. It sees the broad picture well but can miss fine detail. Say "tell me more" for how it works.

## monte-carlo.more
**How the Monte Carlo method works in Go Coach**

**Random games:** From the current position the computer plays a game to the end, choosing moves almost at random. It follows a few rules of thumb so the games are not silly: capture stones in atari, rescue its own stones in atari, and do not fill its own eyes.
**Counting:** At the end of each game it counts who owns every point, the same way a finished game is scored (area scoring, with komi for White).
**Averaging:** It repeats this hundreds or thousands of times. A point that Black owns in most games is probably Black's; the average lead is the score above the board. This is also where the Territory map comes from.
**Choosing a move:** For the Hard computer and the hints, it builds a tree of moves and replies, and spends more of its random games on the moves that are doing well (Monte Carlo tree search). The move that wins most often is chosen.

**Why random games work:** One random game tells you almost nothing, but the average of very many is a fair guide to which side is stronger, much as many coin tosses reveal a weighted coin.

**Its limits:** Random play does not read sharp fights the way a strong player does, so the estimate can be wrong in a close fight or a capturing race. Modern Go programs add a neural network to judge positions, so their estimates can differ from Go Coach's. The name comes from the casino in Monte Carlo, because the method relies on chance.

## is-ai
Not the kind you chat with. The computer's moves and the coach's judgement of moves come from KataGo's neural network, which runs on your own device; nothing about you or your game is sent anywhere. The coach's words come from the rules of Go and are written in advance: there is no AI chat service.

The answers to questions like this one are written in advance, and the coach finds them by the words you use. If it misses your question, try other words, or send it with the envelope at the top of the screen and a reply will come later.

## computer-strength
The computer plays at a set rank: from 30 kyu up to about 8 kyu on 9×9, 11 kyu on 13×13 and 14 kyu on 19×19, measured against the strong Go program KataGo. In the New game box, "Computer's rank" sets it, starting at your Go Coach grade.

## grade-credible
The Go Coach grade is only an estimate, so treat it as a guide, not an official rank. It works like the European Go Federation's rating: every win or loss moves it by how surprising the result was, against the computer's rank or a puzzle's grade.

The computer's ranks were measured by playing it against KataGo, a strong Go program, so a win against it is a fair test. Puzzles have grades checked by a program. Even so, the grade rests on few results at first, and games on a 9×9 board are a narrower test than games on 19×19. It becomes steadier the more you play without help. We try to keep it in line with international standards but cannot guarantee it.

## grade
The Go Coach grade is Go Coach's own kyu scale, shown beside your name, for example "18 kyu (17.62)". New players start at 25 kyu. It moves after every game played without help (no Coach mode, hints, Analyse or Undo) and every puzzle solved at the first try. Sign in to keep it. It is not an official rank.

## offline
Yes. Once Go Coach has been opened, it works without the internet. To install it, open the browser's menu and choose "Add to Home screen" (Chrome on Android) or tap Share, then "Add to Home Screen" (Safari on iPhone). Saving games to the cloud and messages need the internet.

## first-player
Black plays first, then the players take turns. Moving first is an advantage, so White receives komi, extra points added at the end (in Go Coach 6.5, or 7.5 on 19×19). In a handicap game the weaker player takes Black and places extra stones before White's first move.

## game-end
The game ends when both players pass, one after the other: neither can gain anything more. Dead stones are then removed and the score is counted. A player can also resign at any time, which ends the game at once.

## who-won
Go Coach counts the area: each side's stones on the board plus the empty points it surrounds, with komi added for White. The higher total wins. Because komi is 6.5, a game can never be a draw.

## dead-stones
At the end, stones that could not escape capture are dead even if they are still on the board: they are removed and count for the opponent. A group with two separate eyes is alive; a group the opponent could capture whatever its owner does is dead. If the players disagree, they play on until it is clear.

## rules-sets
There are several rule sets. They agree on how to play and differ mainly in how the game is counted, and the result is almost always the same within a point.

Japanese and Korean rules count territory: the empty points you surround plus the stones you captured, with 6.5 komi. Chinese rules count area: your stones on the board plus the empty points they surround, with 7.5 komi. AGA rules (American) give the same result either way, by handing the opponent a stone with each pass. Ing rules (used in the Ing Cup) and New Zealand rules count area too; New Zealand rules even allow suicide of more than one stone.

There is no single international rule set: an international event uses the rules of the country or organisation that runs it. Go Coach counts area, like Chinese rules, with 6.5 komi (7.5 on 19×19).

## board-size
19×19 is the standard board. Beginners usually start on 9×9: games are short, and capturing, eyes and life and death show up quickly. 13×13 adds room for opening ideas, and 19×19 is the full game, with the most strategy. Move up when 9×9 games start to feel familiar.

## move-stone
No. Once a stone is placed it stays on that point until it is captured. (Undo in Go Coach is a learning aid; in a real game a move cannot be taken back.)

## edge-play
Yes. You can play on any empty point where two lines cross, including the edge and the corners. A stone on the edge has only three liberties (two in a corner), so it is easier to capture, and moves on the first line are usually played late in the game.

## capture-own
No, you never capture your own stones. A move that would leave your own stones with no liberties is suicide and is not allowed, unless it captures some of the opponent's stones first, which gives your stones liberties again.

## draw
With a half-point komi, as in Go Coach, a game cannot end in a draw. With a whole-number komi a draw is possible; it is called jigo. A few very rare positions, such as a triple ko, can also end a game with no result. The famous games (Kifu) include some of each.

## pass-when
Pass when no move can gain anything: the borders between your areas and the opponent's are closed, the neutral points are filled, and none of your groups needs another move. If you pass too early, the opponent simply keeps playing. When both players pass in a row, the game ends.

## resign-when
Resign when you are clearly behind and nothing left on the board can change it. In a lost position it is good manners, not a disgrace. Beginners often learn more by playing to the end and counting, so there is no need to hurry.

## run-out
A full set has 181 black and 180 white stones, one for every point on a 19×19 board, so running out almost never happens. In Go Coach you can never run out.

## beginner-mistakes
The usual reasons for losing:
- Leaving a group without two eyes, so it dies.
- Playing too close to the opponent's strong stones.
- Chasing small captures while the opponent takes big areas.
- Not seeing an atari, or not counting liberties in a fight.
- Answering every move nearby instead of looking at the whole board.
After a game, ask the coach for a review: it shows the moves that cost the most points.

## improve
Play many short games on 9×9, then review them: the coach's review shows where you lost points. Solve easy puzzles every day; they train you to see captures and life and death at a glance. Replay famous games (Kifu) to absorb good shape. When you can, play people stronger than you.

## attack-defend
Defend first when one of your own groups is weak: few liberties, no eyes, or cut off from friends. Attack when an opponent's group is weak, and aim to gain something while you chase it, such as territory or strength, rather than insisting on killing it.

## weak-group
Give it room to make two eyes, run it out towards open space, or connect it to a strong group of yours. A weak group in danger is usually worth more than a small point elsewhere. Ask "am I in danger?" and the coach will check your groups.

## big-points
Early in the game the big points are the corners, then the sides, then the centre. Later, the biggest moves are those that save or capture groups. After that come the moves that settle the borders. A move the opponent must answer (sente) is usually worth playing before one they can ignore.

## reading
Reading means playing the moves in your head before you play them on the board: "if I play here, they play there, then I…". Start with short sequences in fights: count both sides' liberties, and always try the opponent's best answer, not the one you hope for. Puzzles are the best training.

## counting
Go Coach counts the area: each side's stones on the board plus the empty points they surround, with komi added for White (6.5, or 7.5 on 19×19). Dead stones are removed first. The higher total wins. Japanese rules count the surrounded points plus prisoners instead, which almost always gives the same result.

You can also count along the way: add up the areas each side is sure of and add komi to White. In Coach mode the score bar above the board shows Go Coach's own estimate after every move.

## score-bar
The bar at the top of the board, in Coach mode, shows who is ahead. "● +4.8" means Black is ahead by about 4.8 points, komi included; "+4.8 ○" means White is. The dark part of the bar is Black's chance of winning.

It is KataGo's estimate of the final score and the chance of winning, from its neural network running on your device (if KataGo cannot run on your device, from many quick random games), so it moves after each stone and can be wrong in a close fight. Before the first stone the bar shows White's komi ("Komi +6.5 ○"): White starts ahead because Black moves first.

## how-to-use
Tap a point on the board to play; the computer replies. Type in the chat box below to talk to me: "hint", "what is ko?", or a question about any button or part of the screen.

Type "help" for the welcome, then 5 for a tour of the screen, or "commands" for the list of things you can type. Resting the mouse on a button, or pressing and holding it, shows what it does.

## count-during
Count roughly: add up the areas each side is sure of, then add komi to White. If you are ahead, play safely and close your borders; if you are behind, look for a fight or an invasion. In Coach mode, the score bar above the board shows Go Coach's estimate as you play.

## invasion
An invasion is a move inside an area the opponent hopes to keep, trying to live there. A reduction is a move at its edge, making it smaller without trying to live inside. Invade when the area is large and open; reduce when it is too strong to live in.

## shodan
It varies a lot. With regular games and puzzles, many adults reach single-figure kyu in a year or two, and reaching 1 dan (shodan) often takes several years. Children often learn faster. Steady practice matters more than talent.

## game-length
On 9×9 a game takes about 10 to 20 minutes; a friendly 19×19 game takes about an hour. Some professional title games are played over two days.

## etiquette
- Greet your opponent before the game and thank them after it ("Please" and "Thank you for the game"; in Japanese, "onegaishimasu" and "arigatō gozaimashita").
- Take one stone at a time, place it firmly, and do not move it again.
- Keep the stones you capture in your bowl's lid.
- Stay quiet during the game, and do not comment on the opponent's moves.
- Resigning in a lost position is polite.

## hold-stone
Hold the stone between the tips of your index and middle fingers, with the middle finger on top, and place it on the point with a light click. Pick up one stone at a time.

## equipment
Traditional Japanese stones are slate (black) and clamshell (white), and the best boards are kaya wood. Chinese yunzi stones are a baked composite. Most players start with a wooden board and glass or plastic stones, which play just as well.

## names
"Go" is the Japanese name (igo). In China the game is called weiqi, "the surrounding game", and in Korea baduk. All three are the same game.

## alphago
AlphaGo, made by DeepMind, was the first program to beat a top professional. It beat Fan Hui in October 2015 and Lee Sedol 4 games to 1 in March 2016. Move 37 of game 2 and Lee Sedol's reply in game 4 became famous. All these games are in the famous games (Kifu).

## go-chess
Go has simpler rules than chess but a bigger board and far more possible positions: about 2 × 10^170 legal positions on 19×19, against roughly 10^44 for chess. Computers beat the world chess champion in 1997, but the best Go players only in 2016.

## how-many-play
Tens of millions of people play Go, most of them in China, Korea and Japan, with growing numbers in Europe, the Americas and Australia. Estimates vary widely.

## best-players
Some of the greatest players in history: Honinbo Dosaku (17th century), Honinbo Shusaku (19th century) and Go Seigen (20th century). In recent decades Lee Changho, Lee Sedol, Gu Li, Ke Jie and Shin Jinseo stand out. Many of their games are in the famous games (Kifu).

## play-online
Popular free places to play people online include OGS (online-go.com), KGS and Fox Weiqi. To play a friend on this device, ask the coach to "play both sides": you choose both colours' moves.

## go-bodies
Yes. The International Go Federation (IGF), founded in 1982, links the national Go associations of more than 70 countries and runs international amateur events such as the World Amateur Go Championship. It does not set one set of rules or ranks for everyone.

The most influential bodies are the professional associations of East Asia, which train and certify professional players and run the biggest tournaments: the Nihon Ki-in (Japan, founded 1924), the Korea Baduk Association and the Chinese Weiqi Association. Outside Asia, the European Go Federation and the American Go Association organise most play.

## clubs
National Go associations list clubs and tournaments, for example the Australian Go Association, the British Go Association and the American Go Association. Club players are usually happy to teach beginners.

## books
Good books for beginners:
- Learn to Play Go, by Janice Kim and Jeong Soo-hyun (a series of five).
- Graded Go Problems for Beginners, by Kano Yoshinori (four volumes of puzzles).
- Lessons in the Fundamentals of Go, by Kageyama Toshiro.
- Opening Theory Made Easy, by Otake Hideo.
