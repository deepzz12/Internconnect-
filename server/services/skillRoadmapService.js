const { generateJson } = require('./geminiService');

const toStringList = (value, limit = 8) => Array.isArray(value)
  ? value.filter((item) => typeof item === 'string').map((item) => item.trim()).filter(Boolean).slice(0, limit)
  : [];

const generateLearningTasks = async ({ missingSkills, studentSkills, learningGoals, targetTitle }) => {
  if (!missingSkills.length) return [];

  const result = await generateJson({
    systemInstruction: 'Create a practical beginner-friendly learning plan for internship preparation. Do not claim the learner already has a skill. Use reputable, real resource names or URLs only when confident; otherwise provide a resource search phrase. Return JSON with a tasks array. Each task must address one supplied missing skill.',
    prompt: JSON.stringify({
      targetTitle: String(targetTitle || '').slice(0, 120),
      currentSkills: studentSkills.slice(0, 40),
      missingSkills,
      learningGoals: learningGoals.slice(0, 8),
      tasks: [{
        skill: 'one exact supplied missing skill',
        objectives: ['measurable objective'],
        explanation: 'beginner-friendly explanation',
        resources: ['resource name or search phrase'],
        exercises: ['practical exercise'],
        miniProject: 'small demonstrable project',
        estimatedDuration: 'duration such as 1-2 weeks',
      }],
    }),
  });

  if (!result || !Array.isArray(result.tasks)) throw new Error('Gemini returned an invalid learning roadmap.');

  const missingSet = new Set(missingSkills.map((skill) => skill.toLowerCase()));
  const tasks = result.tasks.slice(0, missingSkills.length).filter((task) => task && missingSet.has(String(task.skill || '').toLowerCase()));
  const taskMap = new Map(tasks.map((task) => [String(task.skill).toLowerCase(), task]));

  return missingSkills.map((skill) => {
    const task = taskMap.get(skill.toLowerCase());
    if (!task || !String(task.explanation || '').trim() || !String(task.miniProject || '').trim()
      || !String(task.estimatedDuration || '').trim()) {
      throw new Error('Gemini did not return a complete learning task for every missing skill. Please retry.');
    }
    return {
      skill,
      objectives: toStringList(task.objectives),
      explanation: String(task.explanation).trim().slice(0, 1200),
      resources: toStringList(task.resources),
      exercises: toStringList(task.exercises),
      miniProject: String(task.miniProject).trim().slice(0, 1200),
      estimatedDuration: String(task.estimatedDuration).trim().slice(0, 100),
    };
  });
};

module.exports = { generateLearningTasks };