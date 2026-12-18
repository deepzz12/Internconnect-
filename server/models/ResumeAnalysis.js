const mongoose = require('mongoose');

const resumeAnalysisSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  extracted: {
    technicalSkills: [{ type: String }],
    programmingLanguages: [{ type: String }],
    frameworks: [{ type: String }],
    databases: [{ type: String }],
    education: [{ type: String }],
    projects: [{ type: String }],
    internshipExperience: [{ type: String }],
    certifications: [{ type: String }],
  },
  qualityScore: { type: Number, min: 0, max: 100, required: true },
  strengths: [{ type: String }],
  weaknesses: [{ type: String }],
  missingSections: [{ type: String }],
  suggestions: [{ type: String }],
  projectRecommendations: [{ type: String }],
  overallFeedback: { type: String, required: true },
}, { timestamps: true });

resumeAnalysisSchema.index({ studentId: 1, createdAt: -1 });

module.exports = mongoose.model('ResumeAnalysis', resumeAnalysisSchema);