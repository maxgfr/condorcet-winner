# [2.0.0](https://github.com/maxgfr/condorcet-winner/compare/v1.2.0...v2.0.0) (2026-12-22)


### Bug Fixes

* ignore missing candidates and count the ballots one at a time ([6f14951](https://github.com/maxgfr/condorcet-winner/commit/6f14951e6f5253f5afd678db9b04a5abf9d6ad77))


### Continuous Integration

* read a ! after the commit type as a breaking change ([fb898f5](https://github.com/maxgfr/condorcet-winner/commit/fb898f5be36c15fca274910797ef0ceec3c3c1e4))


### BREAKING CHANGES

* Holes, `null` and `undefined` in the candidates are ignored instead of counting as one more candidate, which can change the Borda winner. An array with nothing else throws `Candidates array cannot be empty`.

# [1.2.0](https://github.com/maxgfr/condorcet-winner/compare/v1.1.2...v1.2.0) (2026-12-22)


### Features

* expose the pairwise matrix and count unranked candidates ([54f8038](https://github.com/maxgfr/condorcet-winner/commit/54f803897cede42d24e3bf317ed4a88d218e671b))
* rank every candidate with the Schulze method ([6300cbe](https://github.com/maxgfr/condorcet-winner/commit/6300cbe7de2f448f4293e96e88ec121f9ac3ec1c))
* return the Borda score of every candidate ([84bbe54](https://github.com/maxgfr/condorcet-winner/commit/84bbe54683275f154ccac380786b6601a6769df8))

## [1.1.2](https://github.com/maxgfr/condorcet-winner/compare/v1.1.1...v1.1.2) (2026-12-22)


### Bug Fixes

* rank only real candidates, once per ballot ([a9a3ade](https://github.com/maxgfr/condorcet-winner/commit/a9a3ade6c1ea98343b0c51581ca7032b0a87b050))

# 1.0.0 (2022-12-16)


### Features

* add impl ([2878398](https://github.com/maxgfr/condorcet-winner/commit/28783983d28950cda721ca944e6459b84d56b326))
