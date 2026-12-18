# The Go Coach library

Short articles about Go. When the coach has no ready answer, it searches these and shows the paragraph that fits the question
best; "tell me more" then shows the whole article. There is no library page: the articles are only shown in the chat.

How to edit: each article sits under a "## name" heading (leave the heading as it is). Its first line is its title, in **bold**.
Each paragraph is found on its own, so make every paragraph make sense by itself, and name its subject in it ("A ladder is…",
not "It is…"). Keep facts true and quotations real and attributed. A new article needs no change to the code: add a heading,
a bold title and paragraphs, then run node make-text.js.

## rules
**The rules of Go in brief**
Go is played by two players, Black and White, who take turns placing one stone on an empty point where the lines cross. Black plays first. Stones are never moved once placed; they leave the board only when captured.

A stone or a group of connected stones is captured when the opponent fills its last liberty, the last empty point next to it. Captured stones are removed from the board.

Two rules limit where you may play. Suicide is not allowed: you may not play a stone that would have no liberties, unless the move captures something first. And the ko rule forbids recreating the board position from just before your opponent's last move.

The game ends when both players pass in a row. Each side then scores its area: its living stones plus the empty points it surrounds, with komi added for White. The higher score wins.

## liberties
**Liberties and capturing**
A liberty is an empty point directly next to a stone, along a line: up, down, left or right. Diagonal points are not liberties. A lone stone in the middle has four liberties, on the edge three, and in a corner two.

Stones of one colour that touch along the lines form a group and share their liberties. A group lives or dies together: it is captured only when every one of its liberties is filled.

Counting liberties is the most important skill in a fight. When two groups fight, the one with more liberties usually wins, so before attacking, count yours and your opponent's.

## atari
**Atari and escaping**
A group with only one liberty left is in atari: the opponent can capture it with the next move. When your stones are in atari you can try to escape by extending into the last liberty, capture an enemy stone next to them, or let them go if escape is hopeless.

Extending out of atari only helps if it gains liberties. If the extended group still has only one or two liberties, it may be chased into a ladder or a net and captured anyway.

Giving atari is not always good. An atari that drives the opponent's stones where they want to go, or that leaves your own stones weak, can help the opponent more than you.

## ko
**Ko**
A ko is a shape where each player could capture a single stone back and forth for ever. The ko rule stops this: after a stone is captured in a ko, the other player may not recapture straight away, but must play elsewhere first.

The move played elsewhere is called a ko threat. A good ko threat is a move so big that the opponent must answer it. Then the first player may retake the ko, and the opponent now needs a threat of their own. The fight ends when one side fills the ko or has no threats left.

Before starting a ko, count the ko threats on both sides. The player with more and bigger threats usually wins the ko.

## eyes
**Eyes, life and death**
An eye is an empty point, or a small empty area, completely surrounded by one player's stones. The opponent cannot play inside a single-point eye, because the stone would have no liberties.

A group with two separate eyes can never be captured, because the opponent can never fill both at once. It is alive. A group that cannot make two eyes, and cannot connect to a living group, will eventually die.

A false eye looks like an eye but is not one: the opponent can capture some of the surrounding stones by playing on a diagonal point, so it cannot be relied on. Two false eyes do not make a group alive.

## eyeshapes
**Eye shapes: which groups live**
How much enclosed space a group has decides whether it lives. A straight row of three empty points, or a bent three, makes one eye only if the opponent plays in the middle first; whoever plays the middle point decides life or death.

A straight four or a bent four in the middle of the board is alive: if the opponent plays inside, the owner makes two eyes on the other side. A square four (two by two) is dead, because it can only ever make one eye.

The T-shaped four, the bulky five and the "flower six" (also called the rabbity six) each have one vital point. If the owner plays it, the group lives; if the opponent plays it first, the group dies.

On the second line, a traditional proverb says "six die, eight live": a row of six stones along the second line from the edge dies if the opponent attacks first, while a row of eight lives.

## seki
**Seki: mutual life**
Seki is a standoff in which two groups share liberties and neither side can attack without being captured itself. Neither player should play inside, so the stones stay on the board until the end. Both groups are alive.

In a seki the shared empty points belong to neither player. Seki is rare in beginners' games, but it is worth recognising, so that you do not play into the shared points and get your own stones captured.

## ladder
**The ladder (shicho)**
A ladder is a chase in which a group with two liberties is put in atari again and again, so that it runs in a zigzag across the board towards the edge, where it is captured.

A ladder only works if nothing is in the way. A stone of the running side on the ladder's path is a ladder breaker: when the ladder reaches it, the running stones connect and escape, and the chasing side is left with many weaknesses. Read out every ladder to its end before starting it.

## net
**The net (geta)**
A net captures stones without chasing them: instead of giving atari, you play a loose move that blocks every escape route. Whichever way the stones try to run, they stay short of liberties and are captured.

A net is often better than a ladder, because it works whatever stones lie further away on the board. When a ladder does not work, look for a net.

## snapback
**Snapback and the throw-in**
A snapback is a sacrifice: you let one stone be captured, and the capture leaves the opponent's stones in atari, so you capture them straight back, usually more stones than you gave.

A throw-in is a stone played inside the opponent's shape, where it can be captured at once. Its purpose is to destroy an eye or to reduce the opponent's liberties, and it often sets up a snapback or wins a capturing race.

## race
**Capturing races (semeai)**
A capturing race is a fight between two groups that cannot both live: each is trying to capture the other first. Count the liberties of both groups. The side with more liberties usually wins, and if the counts are equal, the side to move wins.

In a capturing race, start by filling the opponent's outside liberties, the ones that are not shared. Shared liberties are filled last, because filling one also takes a liberty from your own group.

An eye is worth a lot in a race: a group with an eye can only be captured after all its outside liberties and its eye are filled, while the opponent cannot fill the eye until then.

## connect
**Connecting and cutting**
Connected stones share liberties and are stronger together. Separated stones each have to live on their own. Much of Go is about keeping your own stones connected and cutting the opponent's apart.

A cutting point is an empty point where the opponent could separate two of your stones. Before playing elsewhere, look at your cutting points: if a cut would leave two weak groups, protect it.

Stones need not touch to be safely connected. A one-point jump, a bamboo joint (two pairs of stones with a gap) and a tiger's mouth are hard to cut, and they cover more of the board than solidly connected stones.

## shape
**Good and bad shape**
Shape is the way stones stand together. Good shape is efficient: the stones have many liberties, are hard to cut, and make eyes easily. Bad shape wastes moves.

The empty triangle, three stones in an L with the fourth point empty, is the best-known bad shape: the three stones have fewer liberties than three stones in a line and cover less space.

The ponnuki, the diamond of four stones left after capturing one stone, is one of the best shapes: it is strong in every direction. A traditional proverb says that a ponnuki is worth thirty points.

The tiger's mouth, three stones around an empty point, is good shape: an opponent's stone played in the gap would be in atari at once.

## opening
**The opening (fuseki)**
In the opening, players take the corners first, then the sides, then the centre. Corners come first because the two edges help to surround territory and to make eyes, so fewer stones are needed there.

Common first moves in a corner are the 4-4 point (star point), which is quick and aims at the sides and centre; the 3-4 point, a balance of territory and speed; and the 3-3 point, which takes the corner securely but low.

Stones on the third line from the edge aim at territory; stones on the fourth line aim at influence and the centre. A good opening mixes both and leaves each group with room to make a base.

## joseki
**Joseki**
A joseki is a standard sequence of moves in a corner, studied for generations, which is fair to both players. Each side gets something: one usually territory, the other strength facing outwards.

Joseki are tools, not rules. The right joseki depends on the stones elsewhere: one that gives the opponent a strong wall is a poor choice if that wall works well with their other stones. A traditional saying warns that learning joseki without understanding them loses two stones of strength.

## influence
**Territory, influence and moyo**
Territory is an area you have securely surrounded. Influence (or thickness) is the strength of a wall of stones facing an open area: it does not count as points yet, but it helps you attack and build.

A moyo is a large framework: an area that is loosely surrounded and could become territory, but where the opponent may still invade. Players with influence try to turn it into a moyo, or use it to attack.

A traditional proverb says "do not use thickness to make territory". Thick, strong stones are best used to attack the opponent's weak groups; walling in a small area next to them wastes their power.

## middle
**The middle game**
The middle game starts when the corners and sides have been taken and groups begin to fight. The main questions are: which groups are weak, mine or the opponent's, and where are the biggest open areas?

Attack the opponent's weak groups, but aim to gain while you do it, such as territory, a wall or a stronger position, rather than insisting on killing them. A chased group that lives easily may leave you with nothing.

Look after your own weak groups first: an attack launched while your own group is weak often ends with that group under attack instead. Splitting two weak enemy groups apart, so that each must run on its own, is one of the strongest attacking ideas.

## sente
**Sente, gote and tenuki**
A move is sente if the opponent has to answer it, so you keep the initiative and can play next where you like. A move is gote if the opponent does not need to answer, so they take the initiative.

Keeping sente is valuable: it lets you choose where the game goes. Strong players often prefer a slightly smaller move in sente to a bigger move in gote.

Tenuki means ignoring the opponent's last move and playing elsewhere. It is right when the local move is small or can be answered later; it is a mistake when the opponent's next move there would kill or capture something.

## endgame
**The endgame (yose)**
The endgame is the last stage of the game, when the groups are settled and the players close the borders between their areas. Every endgame move has a value in points, and the art is to play them biggest first.

A move that is sente for you counts double, because you play it and still keep the initiative. A move that is sente for both players (double sente) is usually the most urgent of all.

Beginners often lose games in the endgame by leaving borders open or answering moves that do not need an answer. Before passing, check that every border is closed and every neutral point (dame) is filled.

## counting
**Counting and scoring**
There are two ways of counting. Area scoring (Chinese rules, used by Go Coach) counts each side's living stones on the board plus the empty points it surrounds. Territory scoring (Japanese and Korean rules) counts only the surrounded empty points, plus the stones each side has captured.

The two methods almost always give the same result, within a point. The difference is mainly practical: under territory scoring, playing inside your own territory at the end costs a point, while under area scoring it costs nothing.

Dead stones are removed before counting. Under territory scoring they are added to the opponent's prisoners; under area scoring the points where they stood simply count for the side that surrounds them.

## komi
**Komi and handicap**
Komi is the compensation White receives for playing second. Professional komi has risen over the decades as players learned how big the first move is; today 6.5 points (Japanese and Korean rules) and 7.5 points (Chinese rules) are standard. Go Coach uses 6.5.

A handicap lets players of different strength have an even game. The weaker player takes Black and places two or more stones on the star points before White's first move. Each grade of difference is worth about one stone.

## ranks
**Ranks: kyu and dan**
Go ranks start at around 30 kyu for a complete beginner. The number goes down as you improve, to 1 kyu. After 1 kyu come the dan ranks, which go up: 1 dan (shodan), 2 dan and so on, to about 7 dan for amateurs.

Professional players have their own scale, from 1 dan professional to 9 dan professional. A strong amateur 7 dan is roughly the level of a young professional.

The difference between two amateur ranks is roughly one handicap stone. The Go Coach grade uses the same kyu numbers but is Go Coach's own scale, not an official rank.

## time
**Time limits**
Most serious games use a clock. Each player has a main time, and when it runs out, an overtime system takes over.

In byo-yomi, the player gets a number of periods, often 30 seconds each, and must move within each period; a period is used up only if the time runs out. In Canadian overtime, the player must make a set number of moves, such as 25, within a set time. In Fischer time, a few seconds are added to the clock after every move.

## history
**A short history of Go**
Go began in China more than 2,500 years ago; it is mentioned in writings from the 4th century BC. It spread to Korea and to Japan in the first millennium AD, and in each country it became part of a cultivated person's education.

In Japan the game flourished under the Tokugawa shoguns from the 17th century, when four schools, the houses of Honinbo, Inoue, Yasui and Hayashi, trained professional players and played annual castle games before the shogun. The Nihon Ki-in, the Japan Go Association, was founded in 1924.

During the 20th century Go spread to Europe, the Americas and Australia, and professional Go grew strongly in China and Korea. Go Coach has a whole page on the history of Go: ask for "history".

## computers
**Go and computers**
Go was long the hardest classic game for computers, because the board is large and positions are hard to judge. Programs improved greatly from about 2006 with Monte Carlo tree search: judging a move by playing many random games from it.

In 2016 DeepMind's AlphaGo, which added neural networks to Monte Carlo tree search, beat the top professional Lee Sedol 4 games to 1. Its successor AlphaGo Zero learned only from games against itself. Today free programs such as KataGo are far stronger than any human player.

KataGo, written by David Wu and first released in 2019, is a free, open-source program of the same kind as AlphaGo Zero: it learned only by playing millions of games against itself. It is far stronger than any human player, and professionals use it to study.

Go Coach runs one of KataGo's small networks on your own device (b10, or b6 on slower phones). It chooses the computer's moves, judges your moves and the position, and draws the Territory map and the score bar. The coach's words are written from the rules of Go; KataGo supplies the judgement behind them. Ask "why does Go Coach use KataGo?" or "how reliable is KataGo?" to learn more.

## players
**Great players**
Honinbo Dosaku (17th century) is often called the first great genius of Go; he reshaped how the game was played. Honinbo Shusaku (19th century) was unbeaten in his castle games; his "ear-reddening game" of 1846 is among the most famous games ever played.

Go Seigen (1914 to 2014), born in China and active in Japan, beat every leading player of his time in ten-game matches and, with Kitani Minoru, pioneered a new style of opening.

In recent decades Lee Changho, Lee Sedol, Gu Li, Ke Jie and Shin Jinseo have been among the strongest players in the world. Many of these players' games are in the famous games (Kifu).

## proverbs
**Go proverbs**
Go has many traditional proverbs that pass on experience in a few words. They are guides, not laws, and strong players know when to break them.

Some well-known traditional proverbs: "the opponent's key point is your own key point"; "play away from strength"; "hane at the head of two stones"; "do not use thickness to make territory"; "six die, eight live".

## learning
**How to learn Go**
Most players learn fastest by playing many short games on a small board, then moving up. Play 9×9 until capturing, eyes and simple life and death feel natural, then try 13×13 and 19×19.

Solve easy puzzles (tsumego) every day. They train you to see captures and life and death at a glance, and that skill wins more games than any opening knowledge.

Review your games: find the moves where the score changed most and ask why. Replaying professional games, even quickly, helps you absorb good shape and a sense of where the big moves are.
