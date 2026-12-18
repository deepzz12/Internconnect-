const mongoose = require('mongoose');

const recommendationSchema = new mongoose.Schema({
  internshipId: { type: mongoose.Schema.Types.ObjectId, ref: 'Internship', required: true },
  matchScore: { type: Number, min: 0, max: 100, required: true },
  scoreBreakdown: {
    skillFit: { type: Number, min: 0, max: 100, required: true },
    contextFit: { type: Number, min: 0, max: 100, required: true },
  },
  matchedSkills: [{ type: String }],
  missingSkills: [{ type: String }],
  explanation: { type: String, required: true },
}, { _id: false });

const aiRecommendationSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  recommendations: [recommendationSchema],
}, { timestamps: true });

module.exports = mongoose.model('AIRecommendation', aiRecommendationSchema);