const Application = require('../models/Application');
const Internship = require('../models/Internship');
const User = require('../models/User');
const path = require('path');
const fs = require('fs');


const getMyApplications = async (req, res) => {
  try {
    const applications = await Application.find({ studentId: req.user._id })
      .populate({ path: 'internshipId', populate: { path: 'companyId', select: 'companyName logo' } })
      .sort({ createdAt: -1 });
    res.json({ success: true, applications });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


const getCompanyApplications = async (req, res) => {
  try {
    const internships = await Internship.find({ companyId: req.user._id }).select('_id');
    const internshipIds = internships.map(i => i._id);
    const applications = await Application.find({ internshipId: { $in: internshipIds } })
      .populate('studentId', 'name email phone college skills resume profileImage')
      .populate('internshipId', 'title duration stipend')
      .sort({ createdAt: -1 });
    res.json({ success: true, applications });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


const updateStatus = async (req, res) => {
  try {
    const { status, companyFeedback } = req.body;
    const validStatuses = ['Applied', 'Under Review', 'Selected', 'Rejected', 'Completed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const application = await Application.findById(req.params.id)
      .populate('internshipId', 'companyId');

    if (!application) return res.status(404).json({ success: false, message: 'Application not found' });
    if (application.internshipId.companyId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    application.status = status;
    if (companyFeedback) application.companyFeedback = companyFeedback;
    await application.save();

    res.json({ success: true, application, message: `Status updated to ${status}` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


const getApplication = async (req, res) => {
  try {
    const application = await Application.findById(req.params.id)
      .populate('studentId', 'name email phone college skills resume profileImage bio')
      .populate({ path: 'internshipId', populate: { path: 'companyId', select: 'companyName logo' } });
    if (!application) return res.status(404).json({ success: false, message: 'Not found' });
    const isStudentOwner = application.studentId._id.toString() === req.user._id.toString();
    const isCompanyOwner = application.internshipId.companyId._id.toString() === req.user._id.toString();
    if (!isStudentOwner && !isCompanyOwner && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to view this application' });
    }
    res.json({ success: true, application });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const downloadApplicantResume = async (req, res) => {
  try {
    const application = await Application.findById(req.params.id).populate('internshipId', 'companyId');
    if (!application) return res.status(404).json({ success: false, message: 'Application not found' });
    if (application.internshipId.companyId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this resume' });
    }
    const user = await User.findById(application.studentId).select('resume');
    const filename = path.basename(user?.resume || application.resume || '');
    if (!filename) return res.status(404).json({ success: false, message: 'No resume uploaded' });
    const filePath = path.join(__dirname, '..', 'uploads', 'resumes', filename);
    if (!fs.existsSync(filePath)) return res.status(404).json({ success: false, message: 'Resume file not found' });
    res.type(path.extname(filename).toLowerCase() === '.pdf' ? 'application/pdf' : 'application/octet-stream')
      .download(filePath, filename);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Could not download resume' });
  }
};

module.exports = { getMyApplications, getCompanyApplications, updateStatus, getApplication, downloadApplicantResume };
