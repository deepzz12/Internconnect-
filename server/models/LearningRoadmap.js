const mongoose = require('mongoose');

const roadmapTaskSchema = new mongoose.Schema({
  skill: { type: String, required: true },
  objectives: [{ type: String }],
  explanation: { type: String, required: true },
  resources: [{ type: String }],
  exercises: [{ type: String }],
  miniProject: { type: String, required: true },
  estimatedDuration: { type: String, required: true },
  completed: { type: Boolean, default: false },
  completedAt: { type: Date, default: null },
});

const learningRoadmapSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  targetInternshipId: { type: mongoose.Schema.Types.ObjectId, ref: 'Internship', default: null },
  targetTitle: { type: String, default: '' },
  requiredSkills: [{ type: String }],
  matchedSkills: [{ type: String }],
  missingSkills: [{ type: String }],
  additionalSkills: [{ type: String }],
  readinessScore: { type: Number, min: 0, max: 100, required: true },
  expectedReadiness: { type: Number, min: 0, max: 100, required: true },
  learningGoals: [{ type: String }],
  tasks: [roadmapTaskSchema],
}, { timestamps: true });

learningRoadmapSchema.index({ studentId: 1, updatedAt: -1 });

module.exports = mongoose.model('LearningRoadmap', learningRoadmapSchema);