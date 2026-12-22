/**
 * Options of the methods based on head-to-head comparisons.
 */
export interface PairwiseOptions {
  /**
   * How a ballot counts for the candidates it leaves out:
   * - `'ignore'` (default): it only counts between the candidates it ranks.
   * - `'last'`: it prefers each candidate it ranks to every candidate it leaves
   *   out, and says nothing between two candidates it leaves out.
   *
   * @default 'ignore'
   */
  unranked?: 'ignore' | 'last';
}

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
 * @param options - How to count the candidates a ballot leaves out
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
  options: PairwiseOptions = {},
): string | null {
  const preferences = pairwiseMatrix(candidates, ballots, options);

  // An exact tie is a win for neither, so the winner has to do strictly better
  const winner = [...new Set(candidates)].find((_, a) =>
    preferences.every((row, b) => a === b || preferences[a][b] > row[a]),
  );

  // No Condorcet winner (Condorcet paradox)
  return winner ?? null;
}

/**
 * Counts the head-to-head preferences behind every pairwise comparison.
 *
 * Rows and columns follow the order of `candidates` (a repeated candidate only
 * counts at its first position): `matrix[i][j]` is the number of ballots that
 * prefer candidate `i` to candidate `j`. The diagonal is 0.
 *
 * @param candidates - Array of candidate identifiers
 * @param ballots - Array of ranked ballots, where each ballot is an array
 *                  of candidates in order of preference
 * @param options - How to count the candidates a ballot leaves out
 * @returns The square matrix of pairwise preferences
 * @throws Error if candidates or ballots are empty
 *
 * @example
 * ```typescript
 * pairwiseMatrix(['A', 'B'], [['A', 'B'], ['B', 'A'], ['A', 'B']]);
 * // Returns [[0, 2], [1, 0]]: 2 ballots prefer A to B, 1 prefers B to A
 * ```
 */
export function pairwiseMatrix(
  candidates: string[],
  ballots: string[][],
  options: PairwiseOptions = {},
): number[][] {
  validateInputs(candidates, ballots);

  const { unranked = 'ignore' } = options;
  if (unranked !== 'ignore' && unranked !== 'last') {
    throw new Error("Option unranked must be 'ignore' or 'last'");
  }

  const names = [...new Set(candidates)];
  const indexOf = new Map(names.map((name, index) => [name, index]));
  const matrix = names.map(() => names.map(() => 0));

  rankBallots(names, ballots).forEach((ranking) => {
    // A ranking iterates from its first to its last candidate
    const ranked = [...ranking.keys()];
    const others =
      unranked === 'last' ? names.filter((name) => !ranking.has(name)) : [];
    const order = [...ranked, ...others].map(
      (name) => indexOf.get(name) as number,
    );
    for (let i = 0; i < ranked.length; i++) {
      const row = matrix[order[i]];
      for (let j = i + 1; j < order.length; j++) {
        row[order[j]]++;
      }
    }
  });

  return matrix;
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
