const test = require('node:test');
const assert = require('node:assert/strict');
const { canonicalize, compareSkills, getContextFit, skillSimilarity } = require('../services/skillGapService');

test('canonicalizes common technology aliases', () => {
  assert.equal(canonicalize('React.js'), 'react');
  assert.equal(canonicalize('JS'), 'javascript');
  assert.equal(skillSimilarity('Node.js', 'nodejs'), 1);
});

test('gives partial credit for related frameworks without treating them as exact matches', () => {
  assert.equal(skillSimilarity('Vue', 'React'), 0.5);
  const result = compareSkills(['Vue'], ['React', 'TypeScript']);
  assert.deepEqual(result.matchedSkills, []);
  assert.deepEqual(result.missingSkills, ['React', 'TypeScript']);
  assert.equal(result.readinessScore, 25);
});

test('returns exact matches, missing requirements, and unrelated additional skills', () => {
  const result = compareSkills(['JavaScript', 'React.js', 'Figma'], ['JS', 'React', 'TypeScript']);
  assert.deepEqual(result.matchedSkills, ['JS', 'React']);
  assert.deepEqual(result.missingSkills, ['TypeScript']);
  assert.deepEqual(result.additionalSkills, ['Figma']);
  assert.equal(result.readinessScore, 67);
});

test('scores context overlap deterministically and handles empty context', () => {
  assert.equal(getContextFit('web development react', 'web development internship'), 67);
  assert.equal(getContextFit('', 'web development internship'), null);
});