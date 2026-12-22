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
 * A candidate and its rank: 1 + the number of candidates ranked above it. Tied
 * candidates share a rank.
 */
export interface RankedCandidate {
  candidate: string;
  /** 1 is the best rank */
  rank: number;
}

/**
 * A candidate with its rank and its total of Borda points.
 */
export interface BordaScore extends RankedCandidate {
  score: number;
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
  const winner = uniqueNames(candidates).find((_, a) =>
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

  const names = uniqueNames(candidates);
  const indexOf = new Map(names.map((name, index) => [name, index]));
  const matrix = names.map(() => names.map(() => 0));

  ballots.forEach((ballot) => {
    const ranking = rankBallot(indexOf, ballot);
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
 * Ranks every candidate with the Schulze method (also called beatpath).
 *
 * The Schulze method always gives a result, even when the majorities form a
 * cycle, and its winner is the Condorcet winner whenever there is one.
 *
 * A candidate X beats Y head-to-head when more ballots prefer X to Y than Y to
 * X, and the strength of that win is the number of ballots that prefer X
 * ("winning votes"). A path is a chain of wins, as strong as its weakest one.
 * X ranks above Y when its strongest path to Y is stronger than the way back.
 *
 * The rank of a candidate is 1 + the number of candidates ranked above it.
 * Tied candidates share a rank and keep the order of `candidates`. The next rank
 * is 3 when both are above the third candidate (1, 1, 3), and 2 when only one of
 * them is (1, 1, 2).
 *
 * @param candidates - Array of candidate identifiers
 * @param ballots - Array of ranked ballots, where each ballot is an array
 *                  of candidates in order of preference
 * @param options - How to count the candidates a ballot leaves out
 * @returns The candidates from best to worst, with their rank
 * @throws Error if candidates or ballots are empty
 *
 * @example
 * ```typescript
 * // A beats B 5-2, B beats C 5-2 and C beats A 4-3: no Condorcet winner
 * const ballots = [
 *   ['A', 'B', 'C'],
 *   ['A', 'B', 'C'],
 *   ['A', 'B', 'C'],
 *   ['B', 'C', 'A'],
 *   ['B', 'C', 'A'],
 *   ['C', 'A', 'B'],
 *   ['C', 'A', 'B'],
 * ];
 * schulzeRanking(['A', 'B', 'C'], ballots);
 * // Returns [{ candidate: 'A', rank: 1 }, { candidate: 'B', rank: 2 },
 * //          { candidate: 'C', rank: 3 }]
 * ```
 */
export function schulzeRanking(
  candidates: string[],
  ballots: string[][],
  options: PairwiseOptions = {},
): RankedCandidate[] {
  const preferences = pairwiseMatrix(candidates, ballots, options);

  // Strength of the strongest path from a to b, starting with the direct wins
  const paths = preferences.map((row, a) =>
    row.map((votes, b) => (votes > preferences[b][a] ? votes : 0)),
  );
  // Widest path (Floyd-Warshall): try every candidate as an intermediate step
  paths.forEach((fromVia, via) => {
    paths.forEach((from) => {
      from.forEach((strength, to) => {
        from[to] = Math.max(strength, Math.min(from[via], fromVia[to]));
      });
    });
  });

  return uniqueNames(candidates)
    .map((candidate, a) => ({
      candidate,
      rank: 1 + paths.filter((from, b) => from[a] > paths[a][b]).length,
    }))
    .sort((a, b) => a.rank - b.rank);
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
  const winners = bordaScores(candidates, ballots).filter(
    ({ rank }) => rank === 1,
  );

  // An exact tie has no winner
  return winners.length === 1 ? winners[0].candidate : null;
}

/**
 * Gives the Borda points of every candidate, with the same rules as
 * {@link bordaWinner}: first place is worth n points (n is the number of
 * candidates), second place n-1, and a candidate left out of a ballot gets
 * nothing from it.
 *
 * @param candidates - Array of candidate identifiers
 * @param ballots - Array of ranked ballots, where each ballot is an array
 *                  of candidates in order of preference
 * @returns The candidates from the highest to the lowest score. Tied candidates
 *          share a rank and keep the order of `candidates`
 * @throws Error if candidates or ballots are empty
 *
 * @example
 * ```typescript
 * bordaScores(['A', 'B', 'C'], [['A', 'B', 'C'], ['A', 'C', 'B']]);
 * // Returns [{ candidate: 'A', rank: 1, score: 6 },
 * //          { candidate: 'B', rank: 2, score: 3 },
 * //          { candidate: 'C', rank: 2, score: 3 }]
 * ```
 */
export function bordaScores(
  candidates: string[],
  ballots: string[][],
): BordaScore[] {
  validateInputs(candidates, ballots);

  const names = uniqueNames(candidates);
  const scores = new Map<string, number>();
  names.forEach((name) => scores.set(name, 0));

  // First place is worth names.length points, second place one less, etc.
  ballots.forEach((ballot) => {
    rankBallot(scores, ballot).forEach((rank, name) => {
      scores.set(name, (scores.get(name) as number) + names.length - rank);
    });
  });

  const sorted = [...scores].sort(([, a], [, b]) => b - a);
  let rank = 1;
  return sorted.map(([candidate, score], index) => {
    if (index > 0 && score < sorted[index - 1][1]) {
      rank = index + 1;
    }
    return { candidate, rank, score };
  });
}

function validateInputs(candidates: string[], ballots: string[][]): void {
  if (!candidates || uniqueNames(candidates).length === 0) {
    throw new Error('Candidates array cannot be empty');
  }
  if (!ballots || ballots.length === 0) {
    throw new Error('Ballots array cannot be empty');
  }
}

// The candidates without repeats nor missing entries, such as the holes that
// `delete` leaves in an array: Borda would count them as one more candidate
function uniqueNames(candidates: string[]): string[] {
  return [...new Set(candidates)].filter(
    (name) => name !== undefined && name !== null,
  );
}

// Turns a ballot into candidate -> rank (0 is first). Names that are not keys of
// `known` do not take a rank, and a repeated name keeps its best one.
function rankBallot(
  known: Map<string, number>,
  ballot: string[],
): Map<string, number> {
  const ranking = new Map<string, number>();
  ballot.forEach((name) => {
    if (known.has(name) && !ranking.has(name)) {
      ranking.set(name, ranking.size);
    }
  });
  return ranking;
}
