const aliasGroups = [
  ['javascript', 'js', 'ecmascript'],
  ['typescript', 'ts'],
  ['react', 'reactjs', 'react.js'],
  ['node.js', 'nodejs', 'node'],
  ['express', 'express.js', 'expressjs'],
  ['mongodb', 'mongo'],
  ['postgresql', 'postgres', 'postgre sql'],
  ['mysql', 'mariadb'],
  ['machine learning', 'ml'],
  ['artificial intelligence', 'ai'],
  ['scikit-learn', 'sklearn', 'scikit learn'],
  ['amazon web services', 'aws'],
  ['google cloud platform', 'gcp'],
  ['c++', 'cpp'],
  ['c#', 'csharp'],
  ['rest api', 'rest apis', 'restful api', 'restful apis'],
];

const relatedFamilies = [
  ['react', 'vue', 'angular', 'svelte'],
  ['express', 'django', 'flask', 'fastapi', 'spring boot'],
  ['postgresql', 'mysql', 'mongodb', 'redis'],
  ['tensorflow', 'pytorch', 'scikit-learn'],
];

const normalize = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9+#. ]/g, ' ').replace(/\s+/g, ' ').trim();

const canonicalize = (value) => {
  const normalized = normalize(value);
  const group = aliasGroups.find((items) => items.some((item) => normalize(item) === normalized));
  return group ? normalize(group[0]) : normalized;
};

const skillSimilarity = (left, right) => {
  const a = canonicalize(left);
  const b = canonicalize(right);
  if (!a || !b) return 0;
  if (a === b) return 1;

  const related = relatedFamilies.some((family) => {
    const normalized = family.map(canonicalize);
    return normalized.includes(a) && normalized.includes(b);
  });
  return related ? 0.5 : 0;
};

const compareSkills = (studentSkills = [], requiredSkills = []) => {
  const skills = [...new Set(studentSkills.map((skill) => String(skill).trim()).filter(Boolean))];
  const requirements = [...new Set(requiredSkills.map((skill) => String(skill).trim()).filter(Boolean))];
  const fitScores = requirements.map((required) => ({
    required,
    score: Math.max(0, ...skills.map((skill) => skillSimilarity(skill, required))),
  }));
  const matchedSkills = fitScores.filter((item) => item.score >= 0.75).map((item) => item.required);
  const missingSkills = fitScores.filter((item) => item.score < 0.75).map((item) => item.required);
  const requiredKeys = requirements.map(canonicalize);
  const additionalSkills = skills.filter((skill) => !requiredKeys.includes(canonicalize(skill))
    && !requirements.some((required) => skillSimilarity(skill, required) > 0));
  const readinessScore = requirements.length
    ? Math.round((fitScores.reduce((total, item) => total + item.score, 0) / requirements.length) * 100)
    : 0;

  return { matchedSkills, missingSkills, additionalSkills, readinessScore };
};

const normalizeTextTokens = (value) => new Set(normalize(value)
  .split(' ')
  .filter((token) => token.length > 2 && !['and', 'the', 'for', 'with', 'from', 'this', 'that', 'you'].includes(token)));

const getContextFit = (studentContext, internshipContext) => {
  const studentTokens = normalizeTextTokens(studentContext);
  const opportunityTokens = normalizeTextTokens(internshipContext);
  if (!studentTokens.size || !opportunityTokens.size) return null;
  let overlap = 0;
  studentTokens.forEach((token) => { if (opportunityTokens.has(token)) overlap += 1; });
  return Math.round((overlap / Math.min(studentTokens.size, opportunityTokens.size)) * 100);
};

module.exports = { canonicalize, compareSkills, getContextFit, skillSimilarity };