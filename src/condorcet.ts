/**
 * Determines the Condorcet winner using pairwise comparisons.
 *
 * The Condorcet method finds the candidate who would win a head-to-head
 * election against every other candidate. If no such candidate exists
 * (Condorcet paradox), returns null.
 *
 * @param candidates - Array of candidate identifiers
 * @param ballots - Array of ranked ballots, where each ballot is an array
 *                  of candidates in order of preference
 * @returns The Condorcet winner, or null if no winner exists
 * @throws Error if candidates or ballots are empty
 *
 * @example
 * ```typescript
 * const candidates = ['A', 'B', 'C'];
 * const ballots = [
 *   ['A', 'B', 'C'],
 *   ['B', 'C', 'A'],
 *   ['A', 'C', 'B']
 * ];
 * const winner = condorcetWinner(candidates, ballots); // Returns 'A'
 * ```
 */
export function condorcetWinner(
  candidates: string[],
  ballots: string[][],
): string | null {
  validateInputs(candidates, ballots);

  const names = [...new Set(candidates)];
  const rankings = rankBallots(names, ballots);

  // Does `a` win the head-to-head against `b`? Only the ballots ranking both
  // candidates count, and an exact tie is a win for neither.
  const beats = (a: string, b: string): boolean => {
    let margin = 0;
    rankings.forEach((ranking) => {
      const rankA = ranking.get(a);
      const rankB = ranking.get(b);
      if (rankA !== undefined && rankB !== undefined) {
        margin += rankA < rankB ? 1 : -1;
      }
    });
    return margin > 0;
  };

  for (const candidate of names) {
    if (
      names.every((other) => candidate === other || beats(candidate, other))
    ) {
      return candidate;
    }
  }

  // No Condorcet winner (Condorcet paradox)
  return null;
}

/**
 * Determines the winner using the Borda count method.
 *
 * The Borda count assigns points to candidates based on their ranking position
 * in each ballot. The candidate ranked first receives n points (where n is the
 * number of candidates), second receives n-1 points, and so on. The candidate
 * with the most total points wins.
 *
 * Unlike Condorcet, Borda count has no paradox (only an exact tie is null) and
 * considers the intensity of preferences across all rankings, not just pairwise
 * comparisons.
 *
 * @param candidates - Array of candidate identifiers
 * @param ballots - Array of ranked ballots, where each ballot is an array
 *                  of candidates in order of preference
 * @returns The Borda count winner, or null if there is an exact tie
 * @throws Error if candidates or ballots are empty
 *
 * @example
 * ```typescript
 * const candidates = ['A', 'B', 'C'];
 * const ballots = [
 *   ['A', 'B', 'C'],  // A gets 3pts, B gets 2pts, C gets 1pt
 *   ['B', 'C', 'A'],  // B gets 3pts, C gets 2pts, A gets 1pt
 *   ['A', 'C', 'B']   // A gets 3pts, C gets 2pts, B gets 1pt
 * ];
 * const winner = bordaWinner(candidates, ballots); // Returns 'A' (7 points)
 * ```
 */
export function bordaWinner(
  candidates: string[],
  ballots: string[][],
): string | null {
  validateInputs(candidates, ballots);

  const names = [...new Set(candidates)];
  const scores = new Map<string, number>();
  names.forEach((name) => scores.set(name, 0));

  // First place is worth names.length points, second place one less, etc.
  rankBallots(names, ballots).forEach((ranking) => {
    ranking.forEach((rank, name) => {
      scores.set(name, (scores.get(name) as number) + names.length - rank);
    });
  });

  let maxScore = 0;
  scores.forEach((score) => {
    maxScore = Math.max(maxScore, score);
  });
  const winners = names.filter((name) => scores.get(name) === maxScore);

  // An exact tie has no winner
  return winners.length === 1 ? winners[0] : null;
}

function validateInputs(candidates: string[], ballots: string[][]): void {
  if (!candidates || candidates.length === 0) {
    throw new Error('Candidates array cannot be empty');
  }
  if (!ballots || ballots.length === 0) {
    throw new Error('Ballots array cannot be empty');
  }
}

// Turns each ballot into candidate -> rank (0 is first). Names that are not
// candidates do not take a rank, and a repeated name keeps its best one.
function rankBallots(
  names: string[],
  ballots: string[][],
): Map<string, number>[] {
  const known = new Set(names);
  return ballots.map((ballot) => {
    const ranking = new Map<string, number>();
    ballot.forEach((name) => {
      if (known.has(name) && !ranking.has(name)) {
        ranking.set(name, ranking.size);
      }
    });
    return ranking;
  });
}
