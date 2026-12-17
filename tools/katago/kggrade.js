/* The level of a problem from KataGo's human-style model: found = { '20k': p, '15k': p, '10k': p, '5k': p, '1d': p }, the chance
   that a player of each rank plays a right answer. Building only; never part of the app.
   - The weakest rank that finds it one time in two, in proportion between two ranks (Boon, 27 Nov 2026).
   - A 20-kyu player finds it 80% of the time or more: 25 kyu; 50% or more: 21 kyu (below 20 kyu the model cannot tell
     levels apart, so these are split by how sure a 20-kyu player is).
   - 20 to 15 kyu (Boon, 17 Dec 2026, "Both"): the model gives 20k and 15k players almost the same chances, so a problem a
     20-kyu player finds 30% to 50% of the time is graded by that chance, 15 kyu (30%) to 19 kyu (just under 50%), unless a
     rank of 15k or weaker already finds it half the time.
   - null when no rank finds it half the time: the model cannot grade it. */
const PROFILES = ['20k', '15k', '10k', '5k', '1d'], RANKS = [20, 15, 10, 5, 0];
function level(found) {
  const p20 = found['20k'];
  if (p20 >= 0.8) return 25;
  if (p20 >= 0.5) return 21;
  let kyu = null;
  for (let q = 1; q < PROFILES.length; q++) {
    const p = found[PROFILES[q]], prev = found[PROFILES[q - 1]];
    if (p >= 0.5) { kyu = Math.round(RANKS[q - 1] - (RANKS[q - 1] - RANKS[q]) * (0.5 - prev) / (p - prev)); break; }
  }
  if (p20 >= 0.3 && (kyu === null || kyu < 15)) return Math.min(19, 15 + Math.floor((p20 - 0.3) / 0.05));
  return kyu;
}
module.exports = { PROFILES, level };
