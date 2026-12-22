import {
  bordaScores,
  bordaWinner,
  condorcetWinner,
  pairwiseMatrix,
  schulzeRanking,
} from '../condorcet';

const withHole = ['A', 'dropped', 'B'];
delete withHole[1];

describe('missing candidates', () => {
  it.each([
    ['a hole', withHole],
    ['undefined', ['A', undefined, 'B'] as string[]],
    ['null', ['A', null, 'B'] as string[]],
  ])('should give the same results with %s as without it', (_, candidates) => {
    const real = ['A', 'B'];
    const ballots = [['A', 'B'], ['A', 'B'], ['B']];
    // With a third candidate, B would win 7-6
    expect(bordaScores(candidates, ballots)).toEqual([
      { candidate: 'A', rank: 1, score: 4 },
      { candidate: 'B', rank: 1, score: 4 },
    ]);
    expect(bordaWinner(candidates, ballots)).toBe(null);
    expect(condorcetWinner(candidates, ballots)).toBe('A');
    (['ignore', 'last'] as const).forEach((unranked) => {
      const options = { unranked };
      expect(pairwiseMatrix(candidates, ballots, options)).toEqual(
        pairwiseMatrix(real, ballots, options),
      );
      expect(schulzeRanking(candidates, ballots, options)).toEqual(
        schulzeRanking(real, ballots, options),
      );
    });
  });

  it('should ignore missing names on a ballot', () => {
    const ballot = [undefined, 'B', null, 'A'] as string[];
    expect(bordaScores(withHole, [ballot])).toEqual([
      { candidate: 'B', rank: 1, score: 2 },
      { candidate: 'A', rank: 2, score: 1 },
    ]);
  });

  it('should reject an array with nothing else', () => {
    [bordaWinner, bordaScores, condorcetWinner, schulzeRanking].forEach(
      (method) => {
        expect(() => method(new Array(1), [[]])).toThrow(
          'Candidates array cannot be empty',
        );
      },
    );
  });

  it('should keep an empty name, which is a string', () => {
    expect(bordaWinner(['', 'A'], [['', 'A']])).toBe('');
    expect(condorcetWinner(['', 'A'], [['', 'A']])).toBe('');
  });
});
