import { condorcetWinner, pairwiseMatrix } from '../condorcet';

describe('pairwiseMatrix', () => {
  it('should count the ballots that prefer the row to the column', () => {
    const ballots = [
      ['A', 'B', 'C'],
      ['B', 'C', 'A'],
      ['A', 'C', 'B'],
    ];
    expect(pairwiseMatrix(['A', 'B', 'C'], ballots)).toEqual([
      [0, 2, 2],
      [1, 0, 2],
      [1, 1, 0],
    ]);
  });

  it('should follow the order of the candidates', () => {
    expect(pairwiseMatrix(['B', 'A'], [['A', 'B']])).toEqual([
      [0, 0],
      [1, 0],
    ]);
  });

  it('should only compare ranked candidates by default', () => {
    expect(pairwiseMatrix(['A', 'B', 'C', 'D'], [['B', 'A']])).toEqual([
      [0, 0, 0, 0],
      [1, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ]);
  });

  it("should put unranked candidates below the ranked ones with 'last'", () => {
    const options = { unranked: 'last' } as const;
    expect(pairwiseMatrix(['A', 'B', 'C', 'D'], [['B', 'A']], options)).toEqual(
      [
        [0, 0, 1, 1],
        [1, 0, 1, 1],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ],
    );
  });

  it('should handle a single candidate, an empty ballot and odd names', () => {
    expect(pairwiseMatrix(['A'], [['A']])).toEqual([[0]]);
    expect(
      pairwiseMatrix(['A', 'B'], [[], ['X']], { unranked: 'last' }),
    ).toEqual([
      [0, 0],
      [0, 0],
    ]);
    expect(
      pairwiseMatrix(
        ['__proto__', 'constructor', '__proto__'],
        [['X', '__proto__', '__proto__', 'constructor']],
      ),
    ).toEqual([
      [0, 1],
      [0, 0],
    ]);
  });

  it('should reject invalid inputs', () => {
    expect(() => pairwiseMatrix([], [['A']])).toThrow(
      'Candidates array cannot be empty',
    );
    expect(() => pairwiseMatrix(['A'], [])).toThrow(
      'Ballots array cannot be empty',
    );
    expect(() =>
      pairwiseMatrix(['A'], [['A']], { unranked: 'first' as 'last' }),
    ).toThrow("Option unranked must be 'ignore' or 'last'");
  });
});

describe('condorcetWinner with the unranked option', () => {
  // 3 voters only like A, 2 prefer B to A
  const candidates = ['A', 'B'];
  const ballots = [['A'], ['A'], ['A'], ['B', 'A'], ['B', 'A']];

  it('should ignore the candidates a ballot leaves out by default', () => {
    expect(condorcetWinner(candidates, ballots)).toBe('B');
    expect(condorcetWinner(candidates, ballots, {})).toBe('B');
    expect(condorcetWinner(candidates, ballots, { unranked: 'ignore' })).toBe(
      'B',
    );
  });

  it("should count them as less preferred with 'last'", () => {
    expect(condorcetWinner(candidates, ballots, { unranked: 'last' })).toBe(
      'A',
    );
  });
});
