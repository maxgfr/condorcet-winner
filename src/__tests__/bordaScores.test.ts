import { bordaScores } from '../condorcet';

describe('bordaScores', () => {
  it('should give the points of every candidate, highest first', () => {
    const ballots = [
      ...Array.from({ length: 8 }, () => ['A', 'B', 'C', 'D']),
      ...Array.from({ length: 4 }, () => ['B', 'C', 'D', 'A']),
      ...Array.from({ length: 2 }, () => ['C', 'D', 'A', 'B']),
      ['D', 'A', 'B', 'C'],
    ];
    expect(bordaScores(['A', 'B', 'C', 'D'], ballots)).toEqual([
      { candidate: 'B', rank: 1, score: 44 },
      { candidate: 'A', rank: 2, score: 43 },
      { candidate: 'C', rank: 3, score: 37 },
      { candidate: 'D', rank: 4, score: 26 },
    ]);
  });

  it('should share ranks between tied candidates and skip the next one', () => {
    expect(
      bordaScores(
        ['C', 'B', 'A'],
        [
          ['A', 'B', 'C'],
          ['B', 'A', 'C'],
        ],
      ),
    ).toEqual([
      { candidate: 'B', rank: 1, score: 5 },
      { candidate: 'A', rank: 1, score: 5 },
      { candidate: 'C', rank: 3, score: 2 },
    ]);
  });

  it('should list candidates without points and ignore unknown names', () => {
    expect(bordaScores(['A', 'B', 'C'], [['X', 'B', 'B', 'A']])).toEqual([
      { candidate: 'B', rank: 1, score: 3 },
      { candidate: 'A', rank: 2, score: 2 },
      { candidate: 'C', rank: 3, score: 0 },
    ]);
    expect(bordaScores(['A', 'B'], [[]])).toEqual([
      { candidate: 'A', rank: 1, score: 0 },
      { candidate: 'B', rank: 1, score: 0 },
    ]);
  });

  it('should reject empty inputs', () => {
    expect(() => bordaScores([], [['A']])).toThrow(
      'Candidates array cannot be empty',
    );
    expect(() => bordaScores(['A'], [])).toThrow(
      'Ballots array cannot be empty',
    );
  });
});
