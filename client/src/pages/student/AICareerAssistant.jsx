import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import api from '../../utils/api';
import {
  ArrowRight, BookOpen, BriefcaseBusiness, Check, CircleAlert, FileText,
  RefreshCw, Sparkles, Target, Upload,
} from 'lucide-react';
import toast from 'react-hot-toast';

const views = [
  { id: 'overview', label: 'Career assistant', icon: Sparkles },
  { id: 'resume', label: 'Resume analyzer', icon: FileText },
  { id: 'matches', label: 'Internship matches', icon: BriefcaseBusiness },
  { id: 'roadmap', label: 'Skill roadmap', icon: BookOpen },
];

const SkillList = ({ title, items, tone = 'violet' }) => (
  <div>
    <h4 className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2">{title}</h4>
    {items?.length ? (
      <div className="flex flex-wrap gap-2">
        {items.map((item, index) => (
          <span key={`${item}-${index}`} className={`px-2.5 py-1 rounded-md border text-xs ${tone === 'green' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300' : tone === 'red' ? 'bg-rose-500/10 border-rose-500/20 text-rose-300' : 'bg-primary-600/15 border-primary-500/20 text-primary-200'}`}>
            {item}
          </span>
        ))}
      </div>
    ) : <p className="text-sm text-gray-500">None identified</p>}
  </div>
);

const AICareerAssistant = () => {
  const [view, setView] = useState('overview');
  const [analysis, setAnalysis] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [internships, setInternships] = useState([]);
  const [resumeFile, setResumeFile] = useState(null);
  const [selectedInternshipId, setSelectedInternshipId] = useState('');
  const [learningGoals, setLearningGoals] = useState('');
  const [roadmap, setRoadmap] = useState(null);
  const [loading, setLoading] = useState('');

  useEffect(() => {
    Promise.allSettled([api.get('/ai/history'), api.get('/internships')]).then(([historyResult, internshipResult]) => {
      if (historyResult.status === 'fulfilled') {
        const history = historyResult.value.data.history;
        setAnalysis(history.resumeAnalyses?.[0] || null);
        setRecommendations(history.recommendations || []);
        setRoadmap(history.roadmaps?.[0] || null);
      }
      if (internshipResult.status === 'fulfilled') setInternships(internshipResult.value.data.internships || []);
    });
  }, []);

  const analyzeResume = async () => {
    if (!resumeFile) return toast.error('Choose a PDF resume first.');
    const data = new FormData();
    data.append('resume', resumeFile);
    setLoading('resume');
    try {
      const response = await api.post('/ai/analyze-resume', data, { headers: { 'Content-Type': 'multipart/form-data' } });
      setAnalysis(response.data.analysis);
      toast.success('Resume analysis is ready.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Resume analysis failed. Try again.');
    } finally {
      setLoading('');
    }
  };

  const refreshRecommendations = async () => {
    setLoading('matches');
    try {
      const response = await api.get('/ai/recommendations?refresh=true');
      setRecommendations(response.data.recommendations || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not refresh recommendations. Try again.');
    } finally {
      setLoading('');
    }
  };

  const generateRoadmap = async () => {
    if (!selectedInternshipId) return toast.error('Choose an active internship to analyze.');
    setLoading('roadmap');
    try {
      const response = await api.post('/ai/skill-gap', {
        internshipId: selectedInternshipId,
        learningGoals: learningGoals.split(',').map((goal) => goal.trim()).filter(Boolean),
      });
      setRoadmap(response.data.roadmap);
      toast.success('Your learning roadmap is ready.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not create the roadmap. Try again.');
    } finally {
      setLoading('');
    }
  };

  const toggleTask = async (task) => {
    try {
      const response = await api.patch(`/ai/learning-roadmap/${roadmap._id}/tasks/${task._id}`, { completed: !task.completed });
      setRoadmap(response.data.roadmap);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update learning progress.');
    }
  };

  const setTargetFromRecommendation = (id) => {
    setSelectedInternshipId(id);
    setView('roadmap');
  };

  return (
    <DashboardLayout title="AI Career Assistant" subtitle="Resume insights, relevant internships, and a practical plan for your next step">
      <div className="flex gap-2 overflow-x-auto border-b border-white/10 mb-6 pb-3">
        {views.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setView(id)} className={`shrink-0 flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${view === id ? 'bg-primary-600/20 border border-primary-500/30 text-primary-200' : 'border border-transparent text-gray-400 hover:bg-white/5 hover:text-white'}`}>
            <Icon size={16} />{label}
          </button>
        ))}
      </div>

      {view === 'overview' && (
        <div className="space-y-6">
          <section className="glass-card p-6 md:p-8 border-primary-500/20">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 shrink-0 rounded-lg bg-primary-600/20 flex items-center justify-center text-primary-300"><Sparkles size={21} /></div>
              <div className="min-w-0">
                <h2 className="text-xl font-semibold text-white">A clearer path from skills to opportunity</h2>
                <p className="text-sm text-gray-400 mt-2 max-w-3xl">Review evidence from your resume, compare your current skills with active internships, and turn the gaps into learning tasks. Match scores describe fit only; they do not make hiring decisions.</p>
              </div>
            </div>
          </section>
          <div className="grid md:grid-cols-3 gap-4">
            {[
              { label: 'Latest resume score', value: analysis ? `${analysis.qualityScore}%` : 'Not analyzed', icon: FileText, target: 'resume' },
              { label: 'Recommended internships', value: recommendations.length, icon: BriefcaseBusiness, target: 'matches' },
              { label: 'Current readiness', value: roadmap ? `${roadmap.readinessScore}%` : 'Not assessed', icon: Target, target: 'roadmap' },
            ].map(({ label, value, icon: Icon, target }) => (
              <button key={label} onClick={() => setView(target)} className="glass-card p-5 text-left hover:border-primary-500/30 transition-colors">
                <div className="flex justify-between items-center"><Icon size={18} className="text-primary-300" /><ArrowRight size={15} className="text-gray-500" /></div>
                <div className="text-xl font-semibold text-white mt-5">{value}</div>
                <div className="text-sm text-gray-400 mt-1">{label}</div>
              </button>
            ))}
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {[
              { id: 'resume', number: '01', title: 'Review your resume', text: 'Extract skills and get evidence-based feedback from a PDF.' },
              { id: 'matches', number: '02', title: 'Find relevant roles', text: 'Rank active, approved internships against your profile.' },
              { id: 'roadmap', number: '03', title: 'Close skill gaps', text: 'Turn missing requirements into trackable learning tasks.' },
            ].map((item) => (
              <button key={item.id} onClick={() => setView(item.id)} className="border-l-2 border-primary-500/50 pl-4 py-2 text-left group">
                <div className="text-xs text-primary-300 mb-2">{item.number}</div>
                <h3 className="font-semibold text-white group-hover:text-primary-200">{item.title}</h3>
                <p className="text-sm text-gray-500 mt-1">{item.text}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {view === 'resume' && (
        <div className="space-y-5">
          <section className="glass-card p-5 md:p-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-white">Resume analyzer</h2>
                <p className="text-sm text-gray-400 mt-1">PDF only, up to 5 MB. Resume text is processed for this request and not stored.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="btn-secondary text-sm cursor-pointer flex items-center gap-2">
                  <Upload size={15} />{resumeFile ? resumeFile.name : 'Choose PDF'}
                  <input type="file" accept="application/pdf,.pdf" className="hidden" onChange={(event) => setResumeFile(event.target.files?.[0] || null)} />
                </label>
                <button onClick={analyzeResume} disabled={loading === 'resume'} className="btn-primary text-sm gap-2 disabled:opacity-60">
                  {loading === 'resume' ? <RefreshCw size={15} className="animate-spin" /> : <Sparkles size={15} />}
                  {loading === 'resume' ? 'Analyzing' : 'Analyze resume'}
                </button>
              </div>
            </div>
          </section>
          {analysis ? (
            <>
              <section className="glass-card p-5 md:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
                  <div><h3 className="font-semibold text-white">Resume quality</h3><p className="text-xs text-gray-500 mt-1">Based on structure and information present in the document</p></div>
                  <div className="text-3xl font-semibold text-primary-200">{analysis.qualityScore}<span className="text-base text-gray-400">/100</span></div>
                </div>
                <div className="progress-bar"><div className="h-full rounded-full bg-primary-500 transition-all" style={{ width: `${analysis.qualityScore}%` }} /></div>
                <p className="text-sm leading-6 text-gray-300 mt-5">{analysis.overallFeedback}</p>
              </section>
              <section className="glass-card p-5 md:p-6 space-y-5">
                <h3 className="font-semibold text-white">Extracted information</h3>
                <div className="grid md:grid-cols-2 gap-5">
                  <SkillList title="Technical skills" items={analysis.extracted?.technicalSkills} />
                  <SkillList title="Programming languages" items={analysis.extracted?.programmingLanguages} />
                  <SkillList title="Frameworks" items={analysis.extracted?.frameworks} />
                  <SkillList title="Databases" items={analysis.extracted?.databases} />
                  <SkillList title="Education" items={analysis.extracted?.education} />
                  <SkillList title="Certifications" items={analysis.extracted?.certifications} />
                </div>
                <SkillList title="Projects" items={analysis.extracted?.projects} />
                <SkillList title="Internship experience" items={analysis.extracted?.internshipExperience} />
              </section>
              <section className="grid md:grid-cols-2 gap-5">
                <div className="glass-card p-5 space-y-5"><SkillList title="Strengths" items={analysis.strengths} tone="green" /><SkillList title="Improvement areas" items={analysis.weaknesses} tone="red" /></div>
                <div className="glass-card p-5 space-y-5"><SkillList title="Missing sections" items={analysis.missingSections} tone="red" /><SkillList title="Suggested improvements" items={analysis.suggestions} /></div>
              </section>
              <section className="glass-card p-5"><SkillList title="Project recommendations" items={analysis.projectRecommendations} /></section>
            </>
          ) : <EmptyState text="Upload a PDF resume to see extracted skills and feedback." />}
        </div>
      )}

      {view === 'matches' && (
        <div className="space-y-5">
          <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div><h2 className="text-lg font-semibold text-white">Recommended internships</h2><p className="text-sm text-gray-400 mt-1">Only active, approved opportunities with open deadlines are considered.</p></div>
            <button onClick={refreshRecommendations} disabled={loading === 'matches'} className="btn-secondary text-sm gap-2 disabled:opacity-60">
              <RefreshCw size={15} className={loading === 'matches' ? 'animate-spin' : ''} />Refresh matches
            </button>
          </section>
          <p className="text-xs text-gray-500">Score = 80% skill fit + 20% interest/context overlap. Related skills receive partial credit; exact aliases receive full credit.</p>
          {loading === 'matches' && !recommendations.length ? <LoadingState text="Comparing your profile with current internships" /> : recommendations.length ? (
            <div className="space-y-4">
              {recommendations.map((recommendation) => {
                const internship = recommendation.internshipId;
                if (!internship) return null;
                const company = internship.companyId?.companyName || 'Company';
                return (
                  <article key={internship._id} className="glass-card p-5 md:p-6">
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-white">{internship.title}</h3><span className="text-xs text-primary-200 bg-primary-500/15 border border-primary-500/20 px-2 py-1 rounded-md">{internship.domain || 'Internship'}</span></div>
                        <p className="text-sm text-gray-400 mt-1">{company} · {internship.location} · {internship.duration}</p>
                      </div>
                      <div className="shrink-0 text-left md:text-right"><div className="text-2xl font-semibold text-emerald-300">{recommendation.matchScore}%</div><div className="text-xs text-gray-500">match score</div></div>
                    </div>
                    <p className="text-sm text-gray-300 leading-6 mt-4">{recommendation.explanation}</p>
                    <div className="grid md:grid-cols-2 gap-4 mt-5">
                      <SkillList title="Matched skills" items={recommendation.matchedSkills} tone="green" />
                      <SkillList title="Skills to build" items={recommendation.missingSkills} tone="red" />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3 mt-5 pt-4 border-t border-white/5">
                      <span className="text-xs text-gray-500">Skill fit {recommendation.scoreBreakdown?.skillFit}% · Context fit {recommendation.scoreBreakdown?.contextFit}%</span>
                      <button onClick={() => setTargetFromRecommendation(internship._id)} className="text-sm text-primary-300 hover:text-white flex items-center gap-2">Build a skill roadmap <ArrowRight size={14} /></button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : <EmptyState text="Refresh matches to rank current internships against your skills and interests." />}
        </div>
      )}

      {view === 'roadmap' && (
        <div className="space-y-5">
          <section className="glass-card p-5 md:p-6">
            <h2 className="text-lg font-semibold text-white">Skill gap analysis</h2>
            <p className="text-sm text-gray-400 mt-1 mb-5">Choose a target role and we’ll compare its requirements with your profile and latest resume analysis.</p>
            <div className="grid md:grid-cols-[1fr_1fr_auto] gap-3 items-end">
              <div>
                <label className="text-xs text-gray-400 block mb-1">Target internship</label>
                <select className="input-field" value={selectedInternshipId} onChange={(event) => setSelectedInternshipId(event.target.value)}>
                  <option value="">Select an active internship</option>
                  {internships.map((internship) => <option key={internship._id} value={internship._id}>{internship.title} · {internship.domain || 'General'}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-400 block mb-1">Learning goals (optional)</label>
                <input className="input-field" value={learningGoals} onChange={(event) => setLearningGoals(event.target.value)} placeholder="e.g. build portfolio projects, prepare for interviews" />
              </div>
              <button onClick={generateRoadmap} disabled={loading === 'roadmap'} className="btn-primary gap-2 disabled:opacity-60">
                {loading === 'roadmap' ? <RefreshCw size={15} className="animate-spin" /> : <Target size={15} />}
                Analyze gaps
              </button>
            </div>
            {!internships.length && <p className="text-xs text-amber-300 mt-3">No active internships are currently available.</p>}
          </section>
          {roadmap ? (
            <>
              <section className="glass-card p-5 md:p-6">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3">
                  <div><h3 className="font-semibold text-white">Readiness for {roadmap.targetTitle}</h3><p className="text-sm text-gray-400 mt-1">Expected readiness after completing the listed roadmap</p></div>
                  <div className="flex gap-5"><Metric label="Current" value={roadmap.readinessScore} /><Metric label="Expected" value={roadmap.expectedReadiness} /></div>
                </div>
                <div className="mt-5"><div className="flex justify-between text-xs text-gray-400 mb-2"><span>Current readiness</span><span>{roadmap.readinessScore}%</span></div><div className="progress-bar"><div className="h-full rounded-full bg-primary-500" style={{ width: `${roadmap.readinessScore}%` }} /></div></div>
                <div className="grid md:grid-cols-3 gap-4 mt-5">
                  <SkillList title="Matched requirements" items={roadmap.matchedSkills} tone="green" />
                  <SkillList title="Missing skills" items={roadmap.missingSkills} tone="red" />
                  <SkillList title="Additional strengths" items={roadmap.additionalSkills} />
                </div>
              </section>
              <section>
                <div className="flex items-center justify-between gap-3 mb-3"><h3 className="font-semibold text-white">Personalized learning roadmap</h3><span className="text-xs text-gray-500">{roadmap.tasks?.filter((task) => task.completed).length || 0}/{roadmap.tasks?.length || 0} completed</span></div>
                {roadmap.tasks?.length ? <div className="space-y-3">
                  {roadmap.tasks.map((task, index) => (
                    <article key={task._id} className={`glass-card p-5 ${task.completed ? 'border-emerald-500/20' : ''}`}>
                      <div className="flex gap-3">
                        <button onClick={() => toggleTask(task)} aria-label={`${task.completed ? 'Mark incomplete' : 'Mark complete'}: ${task.skill}`} className={`mt-0.5 w-6 h-6 shrink-0 rounded-md border flex items-center justify-center ${task.completed ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300' : 'border-white/20 text-transparent hover:border-primary-400'}`}>
                          <Check size={14} />
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2"><span className="text-xs text-primary-300">STEP {index + 1}</span><h4 className="font-semibold text-white">{task.skill}</h4><span className="text-xs text-gray-500">{task.estimatedDuration}</span></div>
                          <p className="text-sm text-gray-300 mt-2 leading-6">{task.explanation}</p>
                          <div className="grid md:grid-cols-2 gap-4 mt-4">
                            <SkillList title="Learning objectives" items={task.objectives} />
                            <SkillList title="Resources" items={task.resources} />
                            <SkillList title="Exercises" items={task.exercises} />
                            <div><h5 className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2">Mini project</h5><p className="text-sm text-gray-300">{task.miniProject}</p></div>
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div> : <div className="glass-card p-5 flex items-start gap-3"><Check size={18} className="text-emerald-300 mt-0.5" /><p className="text-sm text-gray-300">No missing required skills were found for this target. Keep your profile and resume up to date.</p></div>}
              </section>
            </>
          ) : <EmptyState text="Select an internship to see your readiness and build a learning plan." />}
        </div>
      )}
    </DashboardLayout>
  );
};

const Metric = ({ label, value }) => <div className="text-right"><div className="text-xl font-semibold text-white">{value}%</div><div className="text-xs text-gray-500">{label}</div></div>;

const EmptyState = ({ text }) => <div className="glass-card p-8 text-center"><CircleAlert size={20} className="mx-auto text-gray-500" /><p className="text-sm text-gray-400 mt-3">{text}</p></div>;

const LoadingState = ({ text }) => <div className="glass-card p-8 flex items-center justify-center gap-3 text-sm text-gray-400"><RefreshCw size={16} className="animate-spin text-primary-300" />{text}</div>;

export default AICareerAssistant;