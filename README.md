# condorcet-winner

A TypeScript library implementing the major ranked voting methods: **Condorcet method**, **Schulze method** and **Borda count**. Compare results, understand voting paradoxes, and choose the right method for your use case.

## Installation

```bash
yarn add condorcet-winner
```

or

```bash
npm install condorcet-winner
```

## Quick Start

```typescript
import { condorcetWinner, bordaWinner } from 'condorcet-winner';

const candidates = ['Alice', 'Bob', 'Charlie'];
const ballots = [
  ['Alice', 'Bob', 'Charlie'],
  ['Bob', 'Charlie', 'Alice'],
  ['Alice', 'Charlie', 'Bob'],
];

// Condorcet method: head-to-head comparisons
const condorcet = condorcetWinner(candidates, ballots);
console.log('Condorcet winner:', condorcet); // 'Alice'

// Borda count: ranking-based points
const borda = bordaWinner(candidates, ballots);
console.log('Borda winner:', borda); // 'Alice'
```

## API Reference

### `condorcetWinner(candidates, ballots, options?)`

Determines the winner using the **Condorcet method** (pairwise comparisons).

**How it works:**
- Compares every pair of candidates head-to-head
- A candidate wins if they beat all others in majority vote
- Returns `null` if no Condorcet winner exists (Condorcet paradox)

**Parameters:**
- `candidates: string[]` - Array of candidate identifiers
- `ballots: string[][]` - Array of ranked ballots (ordered by preference)
- `options.unranked: 'ignore' | 'last'` - How to count the candidates a ballot leaves out, see [Incomplete Ballots](#incomplete-ballots) (default: `'ignore'`)

**Returns:** `string | null` - The Condorcet winner, or `null` if paradox

**Example:**
```typescript
const winner = condorcetWinner(
  ['A', 'B', 'C'],
  [
    ['A', 'B', 'C'],
    ['B', 'C', 'A'],
    ['C', 'A', 'B']
  ]
);
// Returns null (rock-paper-scissors paradox)
```

---

### `bordaWinner(candidates, ballots)`

Determines the winner using the **Borda count** method (ranking points).

**How it works:**
- Assigns points based on ranking position (1st place = n points, 2nd = n-1, etc.)
- Sums all points across ballots
- Candidate with highest total wins
- Returns `null` only in case of exact tie

**Parameters:**
- `candidates: string[]` - Array of candidate identifiers
- `ballots: string[][]` - Array of ranked ballots (ordered by preference)

**Returns:** `string | null` - The Borda winner, or `null` if exact tie

**Example:**
```typescript
const winner = bordaWinner(
  ['A', 'B', 'C'],
  [
    ['A', 'B', 'C'], // A:3pts, B:2pts, C:1pt
    ['B', 'C', 'A'], // B:3pts, C:2pts, A:1pt
    ['A', 'C', 'B']  // A:3pts, C:2pts, B:1pt
  ]
);
// Returns 'A' (7 points total)
```

---

### `schulzeRanking(candidates, ballots, options?)`

Ranks every candidate with the **Schulze method** (beatpath), which gives a result even when `condorcetWinner` returns `null` because of a cycle. When there is a Condorcet winner, it is ranked first.

- **Win:** X beats Y when more ballots prefer X to Y than Y to X. The strength of the win is the number of ballots that prefer X ("winning votes").
- **Path:** a chain of wins, as strong as its weakest one. X ranks above Y when its strongest path to Y is stronger than the way back.
- **Rank:** 1 + the number of candidates ranked above. Tied candidates share a rank and keep the order of `candidates`.
  When two candidates tie for first, the third one is ranked 3 if both are above it, and 2 if only one of them is: with the ballots `['A', 'B', 'C']` and `['C', 'A', 'B']`, A is above B but C ties with both, so the ranks are A 1, C 1, B 2.

It takes the same parameters as `condorcetWinner` and returns `{ candidate, rank }[]`, from best to worst.

```typescript
import { condorcetWinner, schulzeRanking } from 'condorcet-winner';

// A beats B 5-2, B beats C 5-2, C beats A 4-3
const ballots = [
  ['A', 'B', 'C'], ['A', 'B', 'C'], ['A', 'B', 'C'],
  ['B', 'C', 'A'], ['B', 'C', 'A'],
  ['C', 'A', 'B'], ['C', 'A', 'B'],
];

condorcetWinner(['A', 'B', 'C'], ballots); // null
schulzeRanking(['A', 'B', 'C'], ballots);
// [
//   { candidate: 'A', rank: 1 },
//   { candidate: 'B', rank: 2 },
//   { candidate: 'C', rank: 3 }
// ]
```

---

### `pairwiseMatrix(candidates, ballots, options?)`

Returns the head-to-head counts behind both Condorcet methods, as a `number[][]`: `matrix[i][j]` is the number of ballots that prefer candidate `i` to candidate `j`. Rows and columns follow the order of `candidates`, without repeats.

```typescript
import { pairwiseMatrix } from 'condorcet-winner';

pairwiseMatrix(['A', 'B', 'C'], [['A', 'B', 'C'], ['B', 'C', 'A'], ['A', 'C', 'B']]);
// [
//   [0, 2, 2], // A is preferred to B by 2 ballots, to C by 2 ballots
//   [1, 0, 2],
//   [1, 1, 0]
// ]
```

---

### `bordaScores(candidates, ballots)`

Returns the points behind `bordaWinner` as `{ candidate, rank, score }[]`, highest score first. Tied candidates share a rank, and the next one is skipped (1, 1, 3).

```typescript
import { bordaScores } from 'condorcet-winner';

bordaScores(['A', 'B', 'C'], [['A', 'B', 'C'], ['A', 'C', 'B']]);
// [
//   { candidate: 'A', rank: 1, score: 6 },
//   { candidate: 'B', rank: 2, score: 3 },
//   { candidate: 'C', rank: 2, score: 3 }
// ]
```

## When to Use Each Method

### Use **Condorcet** when:
- ✅ You want the "majority preferred" winner
- ✅ Head-to-head matchup matters most
- ✅ You can handle potential paradoxes (no winner)
- ✅ You need to detect voting cycles

**Example use cases:** Political elections, executive decisions, board voting

### Use **Borda** when:
- ✅ You want a consensus candidate
- ✅ You need a guaranteed winner (no paradoxes)
- ✅ Overall ranking preferences matter
- ✅ You want to consider "intensity" of preferences

**Example use cases:** Award voting, rankings, preference aggregation

## Key Differences

| Feature | Condorcet | Borda |
|---------|-----------|-------|
| **Winner selection** | Beats all others head-to-head | Highest total points |
| **Always has winner?** | ❌ No (paradox possible) | ✅ Yes (unless exact tie) |
| **Considers full ranking** | ❌ Only pairwise | ✅ Yes (all positions) |
| **Majority criterion** | ✅ Yes | ❌ No |
| **Consensus-oriented** | ❌ No | ✅ Yes |

## When Condorcet ≠ Borda

The methods can produce **different winners**. Here's a real example:

```typescript
const candidates = ['A', 'B', 'C', 'D'];
const ballots = [
  // 8 voters
  ['A', 'B', 'C', 'D'],
  ['A', 'B', 'C', 'D'],
  ['A', 'B', 'C', 'D'],
  ['A', 'B', 'C', 'D'],
  ['A', 'B', 'C', 'D'],
  ['A', 'B', 'C', 'D'],
  ['A', 'B', 'C', 'D'],
  ['A', 'B', 'C', 'D'],
  // 4 voters
  ['B', 'C', 'D', 'A'],
  ['B', 'C', 'D', 'A'],
  ['B', 'C', 'D', 'A'],
  ['B', 'C', 'D', 'A'],
  // 2 voters
  ['C', 'D', 'A', 'B'],
  ['C', 'D', 'A', 'B'],
  // 1 voter
  ['D', 'A', 'B', 'C'],
];

condorcetWinner(candidates, ballots); // Returns 'A'
bordaWinner(candidates, ballots);     // Returns 'B'
```

**Why the difference?**
- **A** beats every other candidate head-to-head (Condorcet winner)
- **B** has the highest total points across all rankings (Borda winner)

This demonstrates that Borda rewards candidates who are ranked consistently high, while Condorcet rewards candidates who win direct matchups.

## Input Validation

Both methods validate inputs and throw descriptive errors:

```typescript
// Empty candidates
condorcetWinner([], ballots); // Error: "Candidates array cannot be empty"

// Empty ballots
bordaWinner(candidates, []); // Error: "Ballots array cannot be empty"
```

## Incomplete Ballots

Both methods handle incomplete ballots (voters who don't rank all candidates):

```typescript
const candidates = ['A', 'B', 'C'];
const ballots = [
  ['A', 'B'],    // C not ranked
  ['B'],         // Only ranks B
  ['A', 'C']     // B not ranked
];

condorcetWinner(candidates, ballots); // Returns 'A'
bordaWinner(candidates, ballots);     // Returns 'A'
```

- **Condorcet:** a head-to-head only counts the ballots that rank both candidates.
  With `{ unranked: 'last' }`, a ballot also prefers every candidate it ranks to every candidate it leaves out, and says nothing between two candidates it leaves out. This applies to `condorcetWinner`, `schulzeRanking` and `pairwiseMatrix`.
- **Borda:** a candidate missing from a ballot gets no points from it.
- Missing entries of `candidates` (`undefined`, `null` or a hole left by `delete`) are ignored. The array counts as empty when nothing else is left.
- Names that are not in `candidates` are ignored and do not take a rank. A name repeated on a ballot counts once, at its best rank.

```typescript
// 3 voters only rank A, 2 voters prefer B to A
const ballots = [['A'], ['A'], ['A'], ['B', 'A'], ['B', 'A']];

condorcetWinner(['A', 'B'], ballots); // 'B' (2-0)
condorcetWinner(['A', 'B'], ballots, { unranked: 'last' }); // 'A' (3-2)
```

## TypeScript Support

Full TypeScript support with type definitions included:

```typescript
function condorcetWinner(
  candidates: string[],
  ballots: string[][],
  options?: PairwiseOptions
): string | null;

function schulzeRanking(
  candidates: string[],
  ballots: string[][],
  options?: PairwiseOptions
): RankedCandidate[];

function pairwiseMatrix(
  candidates: string[],
  ballots: string[][],
  options?: PairwiseOptions
): number[][];

function bordaWinner(
  candidates: string[],
  ballots: string[][]
): string | null;

function bordaScores(
  candidates: string[],
  ballots: string[][]
): BordaScore[];
```

## Algorithm Complexity

- **Condorcet:** O(n² × m) where n = candidates, m = ballots
- **Schulze:** O(n² × m + n³)
- **Borda:** O(n × m + n log n) where n = candidates, m = ballots

All are efficient for typical election sizes (< 100 candidates, < 10,000 ballots).

## Contributing

Contributions welcome! Please ensure:
- ✅ Tests pass (`yarn test`)
- ✅ Coverage stays at 100% (`yarn test --coverage`)
- ✅ Code is properly formatted (`yarn lint`)
- ✅ Build succeeds (`yarn build`)

## License

MIT

## References

- [Condorcet method (Wikipedia)](https://en.wikipedia.org/wiki/Condorcet_method)
- [Schulze method (Wikipedia)](https://en.wikipedia.org/wiki/Schulze_method)
- [Borda count (Wikipedia)](https://en.wikipedia.org/wiki/Borda_count)
- [Condorcet paradox (Wikipedia)](https://en.wikipedia.org/wiki/Condorcet_paradox)
- [Voting systems comparison](https://en.wikipedia.org/wiki/Comparison_of_electoral_systems)
