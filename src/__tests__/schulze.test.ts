import { condorcetWinner, schulzeRanking } from '../condorcet';

// [5, 'ACB'] is 5 ballots ranking A, then C, then B
const expand = (groups: [number, string][]): string[][] =>
  groups.flatMap(([count, order]) =>
    Array.from({ length: count }, () => [...order]),
  );

const summary = (
  candidates: string,
  ballots: string[][],
  unranked?: 'ignore' | 'last',
): string =>
  schulzeRanking([...candidates], ballots, { unranked })
    .map(({ candidate, rank }) => `${candidate}${rank}`)
    .join(' ');

describe('schulzeRanking', () => {
  it('should match the published 45-voter example', () => {
    // https://en.wikipedia.org/wiki/Schulze_method#Example: E > A > C > B > D
    const ballots = expand([
      [5, 'ACBED'],
      [5, 'ADECB'],
      [8, 'BEDAC'],
      [3, 'CABED'],
      [7, 'CAEBD'],
      [2, 'CBADE'],
      [7, 'DCEBA'],
      [8, 'EBADC'],
    ]);
    expect(condorcetWinner([...'ABCDE'], ballots)).toBe(null);
    expect(summary('ABCDE', ballots)).toBe('E1 A2 C3 B4 D5');
  });

  it('should rank the Condorcet winner first when there is one', () => {
    const ballots = expand([
      [8, 'ABCD'],
      [4, 'BCDA'],
      [2, 'CDAB'],
      [1, 'DABC'],
    ]);
    expect(condorcetWinner([...'ABCD'], ballots)).toBe('A');
    expect(summary('ABCD', ballots)).toBe('A1 B2 C3 D4');
  });

  it('should break a cycle at its weakest win', () => {
    // A beats B 5-2, B beats C 5-2, C beats A 4-3
    const ballots = expand([
      [3, 'ABC'],
      [2, 'BCA'],
      [2, 'CAB'],
    ]);
    expect(condorcetWinner([...'ABC'], ballots)).toBe(null);
    expect(summary('CBA', ballots)).toBe('A1 B2 C3');
  });

  it('should give tied candidates the same rank in the order received', () => {
    const cycle = expand([
      [1, 'ABC'],
      [1, 'BCA'],
      [1, 'CAB'],
    ]);
    expect(summary('BCA', cycle)).toBe('B1 C1 A1');
    expect(
      summary(
        'CBA',
        expand([
          [1, 'ABC'],
          [1, 'BAC'],
        ]),
      ),
    ).toBe('B1 A1 C3');
    expect(summary('AB', [[]])).toBe('A1 B1');
  });

  it('should rank by the number of candidates above, as documented', () => {
    // A is above B, and C ties with both
    expect(summary('ABC', [[...'ABC'], [...'CAB']])).toBe('A1 C1 B2');
  });

  it('should apply the unranked option', () => {
    const ballots = [['A'], ['A'], ['A'], ['B', 'A'], ['B', 'A']];
    expect(summary('AB', ballots)).toBe('B1 A2');
    expect(summary('AB', ballots, 'last')).toBe('A1 B2');
  });

  it('should handle a single or repeated candidate', () => {
    expect(summary('A', [['A']])).toBe('A1');
    expect(summary('AAB', [['B', 'A']])).toBe('B1 A2');
  });

  it('should reject empty inputs', () => {
    expect(() => schulzeRanking([], [['A']])).toThrow(
      'Candidates array cannot be empty',
    );
    expect(() => schulzeRanking(['A'], [])).toThrow(
      'Ballots array cannot be empty',
    );
  });
});
