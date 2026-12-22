import { transformFileSync } from '@swc/core';
import { once } from 'events';
import { Worker } from 'worker_threads';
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

  it('should skip as many ranks as there are tied candidates', () => {
    const ranks = bordaScores([...'ABCDE'], [['A'], ['B'], ['C', 'D'], ['E']]);
    expect(ranks.map(({ candidate, rank }) => candidate + rank)).toEqual([
      ...['A1', 'B1', 'C1', 'E1', 'D5'],
    ]);
  });

  it('should rank many candidates without comparing every pair', () => {
    // Less than 0.1 s, and about 8 s when each rank searches the list
    const candidates = Array.from(
      { length: 100000 },
      (_, i) => `candidate ${i}`,
    );
    const start = performance.now();
    const scores = bordaScores(candidates, [candidates]);
    expect(performance.now() - start).toBeLessThan(2000);
    expect(scores[99999]).toEqual({
      candidate: 'candidate 99999',
      rank: 100000,
      score: 1,
    });
  });

  it('should not keep every ballot ranking in memory', async () => {
    const { code } = transformFileSync('src/condorcet.ts');
    // 9000 rankings of 95 candidates take more than the 24 MB of the worker
    const worker = new Worker(
      `${code}
      const candidates = Array.from({ length: 95 }, (_, i) => 'candidate ' + i);
      const ballots = new Array(9000).fill(candidates);
      const [{ score }] = exports.bordaScores(candidates, ballots);
      const [, [votes]] = exports.pairwiseMatrix(candidates, ballots);
      const [first] = exports.pairwiseMatrix(candidates, ballots);
      require('worker_threads').parentPort.postMessage([score, votes, first[1]]);`,
      {
        eval: true,
        resourceLimits: {
          maxOldGenerationSizeMb: 24,
          maxYoungGenerationSizeMb: 4,
        },
      },
    );
    const [message] = await once(worker, 'message');
    expect(message).toEqual([95 * 9000, 0, 9000]);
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
