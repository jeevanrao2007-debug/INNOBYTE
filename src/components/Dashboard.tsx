import React, { useEffect, useState, useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell 
} from 'recharts';
import { 
  AlertCircle, CheckCircle2, TrendingUp, Users, MessageSquare, 
  Lightbulb, AlertTriangle, Loader2, RefreshCw, Star, ShieldAlert,
  ChevronRight, ClipboardList
} from 'lucide-react';
import { generateSummary, generateActionPlan } from '../services/gemini';
import { Feedback, CourseSummary } from '../types';
import { cn } from '../lib/utils';

interface DashboardProps {
  courseId: string;
}

export const Dashboard: React.FC<DashboardProps> = ({ courseId }) => {
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [summary, setSummary] = useState<CourseSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [actionPlan, setActionPlan] = useState<{ step: string; action: string }[] | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/feedback/${courseId}`);
      const data = await response.json();
      setFeedback(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [courseId]);

  const handleGenerateSummary = async () => {
    if (feedback.length === 0) return;
    setIsSummarizing(true);
    try {
      const aiSummary = await generateSummary(feedback);
      
      const qualityDistribution = feedback.reduce((acc, f) => {
        acc[f.teachingQuality] = (acc[f.teachingQuality] || 0) + 1;
        return acc;
      }, { 'Excellent': 0, 'Good': 0, 'Needs Improvement': 0 } as Record<string, number>);

      setSummary({
        averageTeaching: feedback.reduce((a, b) => a + b.ratingTeaching, 0) / feedback.length,
        averageClarity: feedback.reduce((a, b) => a + b.ratingClarity, 0) / feedback.length,
        averageEngagement: feedback.reduce((a, b) => a + b.ratingEngagement, 0) / feedback.length,
        totalFeedback: feedback.length,
        qualityDistribution,
        ...aiSummary
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleGenerateActionPlan = async () => {
    const negativeFeedback = feedback.filter(f => f.sentiment === 'Negative' || f.teachingQuality === 'Needs Improvement');
    if (negativeFeedback.length === 0) return;
    
    setIsGeneratingPlan(true);
    try {
      const plan = await generateActionPlan(negativeFeedback);
      setActionPlan(plan.plan);
    } catch (err) {
      console.error(err);
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  const healthScore = useMemo(() => {
    if (feedback.length === 0) return 0;
    const avg = (
      feedback.reduce((a, b) => a + b.ratingTeaching, 0) +
      feedback.reduce((a, b) => a + b.ratingClarity, 0) +
      feedback.reduce((a, b) => a + b.ratingEngagement, 0)
    ) / (feedback.length * 3);
    return Math.round(avg * 20); // Scale to 100
  }, [feedback]);

  const healthLabel = useMemo(() => {
    if (healthScore >= 80) return { text: 'Excellent', color: 'text-emerald-500', bg: 'bg-emerald-50' };
    if (healthScore >= 60) return { text: 'Attention Needed', color: 'text-amber-500', bg: 'bg-amber-50' };
    return { text: 'Critical', color: 'text-red-500', bg: 'bg-red-50' };
  }, [healthScore]);

  const negativeCount = useMemo(() => 
    feedback.filter(f => f.sentiment === 'Negative' || f.teachingQuality === 'Needs Improvement').length
  , [feedback]);

  const chartData = useMemo(() => {
    if (!summary) return [];
    return [
      { name: 'Teaching', value: Number(summary.averageTeaching.toFixed(1)) },
      { name: 'Clarity', value: Number(summary.averageClarity.toFixed(1)) },
      { name: 'Engagement', value: Number(summary.averageEngagement.toFixed(1)) },
    ];
  }, [summary]);

  const pieData = useMemo(() => {
    if (!summary) return [];
    return Object.entries(summary.qualityDistribution).map(([name, value]) => ({ name, value }));
  }, [summary]);

  const COLORS = ['#10b981', '#3b82f6', '#f59e0b'];

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-zinc-400" />
        <p className="text-zinc-500">Loading feedback data...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-zinc-900">Instructor Dashboard</h2>
          <p className="text-zinc-500">Overview of student feedback and AI analysis</p>
        </div>
        <button 
          onClick={handleGenerateSummary}
          disabled={isSummarizing || feedback.length === 0}
          className="flex items-center gap-2 px-6 py-2.5 bg-zinc-900 text-white rounded-xl hover:bg-zinc-800 transition-all disabled:opacity-50 font-medium"
        >
          {isSummarizing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          {summary ? 'Refresh Analysis' : 'Generate AI Summary'}
        </button>
      </div>

      {feedback.length === 0 ? (
        <div className="bg-zinc-50 border border-dashed border-zinc-200 rounded-2xl p-12 text-center">
          <MessageSquare className="w-12 h-12 text-zinc-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-zinc-900">No feedback yet</h3>
          <p className="text-zinc-500">Feedback will appear here once students start submitting.</p>
        </div>
      ) : (
        <>
          {/* Health Score & Stats */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 bg-white p-8 rounded-2xl border border-zinc-100 shadow-sm flex flex-col items-center justify-center text-center space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-400">Course Health Score</h3>
              <div className="relative w-40 h-40 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="80"
                    cy="80"
                    r="70"
                    fill="none"
                    stroke="#f4f4f5"
                    strokeWidth="12"
                  />
                  <circle
                    cx="80"
                    cy="80"
                    r="70"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="12"
                    strokeDasharray={440}
                    strokeDashoffset={440 - (440 * healthScore) / 100}
                    className={cn("transition-all duration-1000", healthLabel.color)}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-4xl font-black text-zinc-900">{healthScore}</span>
                  <span className="text-[10px] font-bold text-zinc-400 uppercase">out of 100</span>
                </div>
              </div>
              <div className={cn("px-4 py-1 rounded-full text-xs font-bold uppercase tracking-wider", healthLabel.bg, healthLabel.color)}>
                {healthLabel.text}
              </div>
            </div>

            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <StatCard icon={<Users className="w-5 h-5" />} label="Total Feedback" value={feedback.length} />
              <StatCard icon={<TrendingUp className="w-5 h-5" />} label="Excellent Quality" value={feedback.filter(f => f.teachingQuality === 'Excellent').length} />
              <StatCard icon={<AlertCircle className="w-5 h-5" />} label="Needs Improvement" value={feedback.filter(f => f.teachingQuality === 'Needs Improvement').length} />
              <StatCard icon={<MessageSquare className="w-5 h-5" />} label="Recent Sentiment" value={feedback[0]?.sentiment || 'N/A'} />
            </div>
          </div>

          {/* Critical Alert */}
          {negativeCount >= 2 && (
            <div className="bg-red-50 border border-red-100 rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center text-red-600">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-red-900">Immediate Review Recommended</h3>
                  <p className="text-red-700 text-sm">Multiple negative feedback entries detected. AI suggests immediate intervention.</p>
                </div>
              </div>
              <button 
                onClick={handleGenerateActionPlan}
                disabled={isGeneratingPlan}
                className="w-full md:w-auto px-6 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-red-200"
              >
                {isGeneratingPlan ? <Loader2 className="w-4 h-4 animate-spin" /> : <ClipboardList className="w-4 h-4" />}
                Generate Action Plan
              </button>
            </div>
          )}

          {/* Action Plan Modal/Section */}
          {actionPlan && (
            <div className="bg-zinc-900 text-white rounded-2xl p-8 space-y-6 shadow-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-zinc-800 rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-emerald-400" />
                  </div>
                  <h3 className="text-xl font-bold">AI-Generated Action Plan</h3>
                </div>
                <button onClick={() => setActionPlan(null)} className="text-zinc-500 hover:text-white transition-colors">Dismiss</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {actionPlan.map((step, idx) => (
                  <div key={idx} className="bg-zinc-800 p-6 rounded-xl border border-zinc-700 space-y-3">
                    <div className="text-[10px] font-black uppercase tracking-widest text-emerald-400">Step {idx + 1}: {step.step}</div>
                    <p className="text-sm text-zinc-300 leading-relaxed">{step.action}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {summary && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Charts */}
              <div className="bg-white p-6 rounded-2xl border border-zinc-100 shadow-sm space-y-6">
                <h3 className="font-semibold text-zinc-900">Rating Distribution</h3>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f4f4f5" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 5]} axisLine={false} tickLine={false} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                      />
                      <Bar dataKey="value" fill="#18181b" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-zinc-100 shadow-sm space-y-6">
                <h3 className="font-semibold text-zinc-900">Quality Classification</h3>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* AI Insights */}
              <div className="bg-amber-50 p-6 rounded-2xl border border-amber-100 space-y-4">
                <div className="flex items-center gap-2 text-amber-800">
                  <AlertTriangle className="w-5 h-5" />
                  <h3 className="font-semibold">Top Recurring Concerns</h3>
                </div>
                <div className="space-y-2">
                  {summary.topIssues.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between bg-white/50 p-3 rounded-xl">
                      <span className="text-amber-900 capitalize">{item.issue}</span>
                      <span className="bg-amber-200 text-amber-900 px-2 py-0.5 rounded-lg text-xs font-bold">
                        {item.count} mentions
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-emerald-50 p-6 rounded-2xl border border-emerald-100 space-y-4">
                <div className="flex items-center gap-2 text-emerald-800">
                  <Lightbulb className="w-5 h-5" />
                  <h3 className="font-semibold">Improvement Suggestions</h3>
                </div>
                <ul className="space-y-3">
                  {summary.improvementSuggestions.map((suggestion, idx) => (
                    <li key={idx} className="flex gap-3 text-emerald-900 text-sm">
                      <span className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-200 flex items-center justify-center text-[10px] font-bold">
                        {idx + 1}
                      </span>
                      {suggestion}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Individual Feedback List */}
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-zinc-900">Recent Feedback</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {feedback.map((f) => (
                <FeedbackCard key={f.id} feedback={f} />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

const StatCard = ({ icon, label, value, suffix = '' }: { icon: React.ReactNode, label: string, value: string | number, suffix?: string }) => (
  <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm space-y-2">
    <div className="text-zinc-400">{icon}</div>
    <div className="flex items-baseline gap-1">
      <span className="text-2xl font-bold text-zinc-900">{value}</span>
      {suffix && <span className="text-sm text-zinc-400">{suffix}</span>}
    </div>
    <p className="text-xs text-zinc-500 font-medium uppercase tracking-wider">{label}</p>
  </div>
);

const FeedbackCard: React.FC<{ feedback: Feedback }> = ({ feedback }) => {
  const isNegative = feedback.sentiment === 'Negative' || feedback.teachingQuality === 'Needs Improvement';
  const isPositive = feedback.teachingQuality === 'Excellent';

  return (
    <div className={cn(
      "p-5 rounded-2xl border transition-all",
      isNegative ? "bg-red-50 border-red-100" : 
      isPositive ? "bg-emerald-50 border-emerald-100" : 
      "bg-white border-zinc-100"
    )}>
      <div className="flex justify-between items-start mb-4">
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((s) => (
            <Star key={s} className={cn("w-3 h-3 fill-current", s <= feedback.ratingTeaching ? "text-amber-400" : "text-zinc-200")} />
          ))}
        </div>
        <span className={cn(
          "text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-lg",
          isNegative ? "bg-red-200 text-red-900" : 
          isPositive ? "bg-emerald-200 text-emerald-900" : 
          "bg-zinc-100 text-zinc-600"
        )}>
          {feedback.teachingQuality}
        </span>
      </div>
      
      <p className="text-sm text-zinc-800 mb-2 italic">"{feedback.comment}"</p>
      
      <div className="flex flex-wrap gap-2 mb-4">
        <span className="text-[10px] bg-zinc-900 text-white px-2 py-0.5 rounded-full">Difficulty: {feedback.biggestDifficulty}</span>
        {feedback.detectedIssues.map((issue, idx) => (
          <span key={idx} className="text-[10px] bg-white/50 border border-current/10 px-2 py-0.5 rounded-full text-zinc-600 capitalize">
            {issue}
          </span>
        ))}
      </div>
      
      <div className="mt-4 pt-4 border-t border-current/5 flex justify-between items-center text-[10px] text-zinc-400">
        <span>{new Date(feedback.timestamp).toLocaleDateString()}</span>
        <span className="capitalize">{feedback.sentiment} Sentiment</span>
      </div>
    </div>
  );
};
