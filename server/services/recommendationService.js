const { generateJson } = require('./geminiService');
const { compareSkills, getContextFit } = require('./skillGapService');

const buildRecommendations = async ({ studentSkills, studentContext, internships }) => {
  const ranked = internships.map((internship) => {
    const comparison = compareSkills(studentSkills, internship.skillsRequired || []);
    const context = [internship.title, internship.domain, internship.description].filter(Boolean).join(' ');
    const contextFit = getContextFit(studentContext, context);
    const score = contextFit === null
      ? comparison.readinessScore
      : Math.round(comparison.readinessScore * 0.8 + contextFit * 0.2);

    return {
      internship,
      matchScore: score,
      scoreBreakdown: {
        skillFit: comparison.readinessScore,
        contextFit: contextFit === null ? comparison.readinessScore : contextFit,
      },
      matchedSkills: comparison.matchedSkills,
      missingSkills: comparison.missingSkills,
    };
  }).sort((a, b) => b.matchScore - a.matchScore).slice(0, 8);

  if (!ranked.length) return [];

  const explanations = await generateJson({
    systemInstruction: 'Write concise internship recommendation explanations. Use only supplied facts. Never infer qualifications, experience, or achievements. Return valid JSON as an array of objects with internshipId and explanation.',
    prompt: JSON.stringify({
      studentSkills,
      scoring: 'matchScore is computed outside AI: 80% skill coverage (aliases exact, related-framework similarity partial) and 20% keyword context overlap when profile context exists. Scores are not an employment decision.',
      opportunities: ranked.map(({ internship, matchedSkills, missingSkills, matchScore }) => ({
        internshipId: String(internship._id),
        title: internship.title,
        domain: internship.domain,
        requiredSkills: internship.skillsRequired || [],
        matchedSkills,
        missingSkills,
        matchScore,
      })),
      responseShape: [{ internshipId: 'provided id', explanation: 'one or two factual sentences' }],
    }),
  });

  if (!Array.isArray(explanations)) throw new Error('Gemini returned an invalid recommendation explanation list.');
  const validIds = new Set(ranked.map(({ internship }) => String(internship._id)));
  const explanationMap = new Map(explanations
    .filter((item) => item && validIds.has(String(item.internshipId)) && typeof item.explanation === 'string' && item.explanation.trim())
    .map((item) => [String(item.internshipId), item.explanation.trim().slice(0, 600)]));

  if (ranked.some(({ internship }) => !explanationMap.has(String(internship._id)))) {
    throw new Error('Gemini did not return an explanation for every recommendation. Please retry.');
  }

  return ranked.map((item) => ({
    internshipId: item.internship._id,
    matchScore: item.matchScore,
    scoreBreakdown: item.scoreBreakdown,
    matchedSkills: item.matchedSkills,
    missingSkills: item.missingSkills,
    explanation: explanationMap.get(String(item.internship._id)),
  }));
};

module.exports = { buildRecommendations };