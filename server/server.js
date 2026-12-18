const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const connectDB = require('./config/db');
const User = require('./models/User');


const app = express();


app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());


['avatars', 'assignments', 'logos', 'certificates'].forEach((folder) => {
  app.use(`/uploads/${folder}`, express.static(path.join(__dirname, 'uploads', folder)));
});


app.use('/api/auth', require('./routes/auth'));
app.use('/api/students', require('./routes/students'));
app.use('/api/internships', require('./routes/internships'));
app.use('/api/applications', require('./routes/applications'));
app.use('/api/assignments', require('./routes/assignments'));
app.use('/api/discussions', require('./routes/discussions'));
app.use('/api/certificates', require('./routes/certificates'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/ai', require('./routes/aiRoutes'));


app.get('/api/health', (req, res) => res.json({ status: 'OK', message: 'InternConnect API running' }));


const seedAdmin = async () => {
  try {
    const adminExists = await User.findOne({ role: 'admin' });
    if (!adminExists) {
      await User.create({
        name: 'Admin',
        email: 'admin@internconnect.com',
        password: 'Admin@123',
        role: 'admin',
        isActive: true,
      });
      console.log('✅ Admin account seeded: admin@internconnect.com / Admin@123');
    }
  } catch (err) {
    console.error('Seed error:', err.message);
  }
};


const seedSampleData = async () => {
  try {
    const studentExists = await User.findOne({ role: 'student', email: 'student@demo.com' });
    if (!studentExists) {
      await User.create({
        name: 'Demo Student',
        email: 'student@demo.com',
        password: 'Student@123',
        role: 'student',
        college: 'Demo University',
        isActive: true,
      });
      console.log('✅ Demo Student account seeded');
    }

    const companyExists = await User.findOne({ role: 'company', email: 'techcorp@demo.com' });
    if (!companyExists) {
      const company = await User.create({
        name: 'TechCorp Solutions',
        email: 'techcorp@demo.com',
        password: 'Company@123',
        role: 'company',
        companyName: 'TechCorp Solutions',
        industry: 'Information Technology',
        description: 'Leading tech company specializing in software development, AI/ML, and cloud solutions.',
        website: 'https://techcorp.example.com',
        location: 'Bangalore, India',
        isActive: true,
      });

      const Internship = require('./models/Internship');
      const internships = [
        {
          title: 'Frontend Developer Intern',
          description: 'Work on modern React.js applications, build reusable components, and collaborate with the design team to deliver pixel-perfect UIs.',
          skillsRequired: ['React.js', 'JavaScript', 'CSS', 'Git'],
          stipend: 15000,
          duration: '3 Months',
          deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          domain: 'Web Development',
          location: 'Remote',
          openings: 5,
          companyId: company._id,
          status: 'active',
          isApprovedByAdmin: true,
        },
        {
          title: 'Machine Learning Intern',
          description: 'Research and implement ML models for real-world problems. Work with Python, TensorFlow, and large datasets.',
          skillsRequired: ['Python', 'TensorFlow', 'Scikit-learn', 'Pandas'],
          stipend: 20000,
          duration: '6 Months',
          deadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
          domain: 'Artificial Intelligence',
          location: 'Hybrid',
          openings: 3,
          companyId: company._id,
          status: 'active',
          isApprovedByAdmin: true,
        },
        {
          title: 'Backend Developer Intern',
          description: 'Build scalable REST APIs using Node.js and Express. Work with MongoDB and design efficient database schemas.',
          skillsRequired: ['Node.js', 'Express.js', 'MongoDB', 'REST APIs'],
          stipend: 18000,
          duration: '3 Months',
          deadline: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000),
          domain: 'Web Development',
          location: 'Remote',
          openings: 4,
          companyId: company._id,
          status: 'active',
          isApprovedByAdmin: true,
        },
        {
          title: 'UI/UX Design Intern',
          description: 'Create stunning wireframes, prototypes and user experiences. Collaborate with developers to implement designs.',
          skillsRequired: ['Figma', 'Adobe XD', 'UI Design', 'Prototyping'],
          stipend: 12000,
          duration: '2 Months',
          deadline: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
          domain: 'Design',
          location: 'Remote',
          openings: 2,
          companyId: company._id,
          status: 'active',
          isApprovedByAdmin: true,
        },
        {
          title: 'Data Science Intern',
          description: 'Analyze large datasets, build dashboards, and extract insights. Experience with SQL and visualization tools preferred.',
          skillsRequired: ['Python', 'SQL', 'Pandas', 'Matplotlib', 'Power BI'],
          stipend: 16000,
          duration: '4 Months',
          deadline: new Date(Date.now() + 35 * 24 * 60 * 60 * 1000),
          domain: 'Data Science',
          location: 'Bangalore, India',
          openings: 3,
          companyId: company._id,
          status: 'active',
          isApprovedByAdmin: true,
        },
      ];
      await Internship.insertMany(internships);
      console.log('✅ Sample company and 5 internships seeded');
    }
  } catch (err) {
    console.error('Sample data seed error:', err.message);
  }
};

const bootstrapProductionAdmin = async () => {
  if (process.env.NODE_ENV !== 'production') return;

  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if (!email || !password) {
    console.warn('No production admin bootstrap configured. Set it before enabling listing moderation.');
    return;
  }
  if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 16) {
    throw new Error('Production admin bootstrap requires a valid email and a password of at least 16 characters.');
  }

  const existingAdmin = await User.findOne({ role: 'admin' });
  if (existingAdmin) return;

  await User.create({
    name: 'Platform Administrator',
    email,
    password,
    role: 'admin',
    isActive: true,
  });
  console.log('Initial production administrator created. Remove bootstrap credentials from the host environment.');
};


app.use((err, req, res, next) => {
  const status = err.status || (err.name === 'MulterError' ? (err.code === 'LIMIT_FILE_SIZE' ? 413 : 400) : 500);
  if (status >= 500) console.error(err.stack);
  res.status(status).json({
    success: false,
    message: err.expose ? err.message : status >= 500 ? 'Internal Server Error' : (err.message || 'Invalid request'),
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  if (process.env.NODE_ENV !== 'production' && process.env.SEED_DEMO_DATA !== 'false') {
    await seedAdmin();
    await seedSampleData();
  } else {
    await bootstrapProductionAdmin();
  }

  app.listen(PORT, () => {
    console.log(`InternConnect API running on port ${PORT}`);
    console.log(`API health: http://localhost:${PORT}/api/health`);
  });
};

startServer().catch((error) => {
  console.error(`Server startup failed: ${error.message}`);
  process.exit(1);
});
