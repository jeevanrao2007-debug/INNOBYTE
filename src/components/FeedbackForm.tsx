import React, { useState, useEffect, useCallback } from 'react';
import { Star, Send, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { analyzeFeedback, analyzeSentiment } from '../services/gemini';
import { cn } from '../lib/utils';
import { Sentiment } from '../types';

interface FeedbackFormProps {
  courseId: string;
  onSuccess: () => void;
}

export const FeedbackForm: React.FC<FeedbackFormProps> = ({ courseId, onSuccess }) => {
  const [ratings, setRatings] = useState({ teaching: 0, clarity: 0, engagement: 0 });
  const [comment, setComment] = useState('');
  const [biggestDifficulty, setBiggestDifficulty] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [liveSentiment, setLiveSentiment] = useState<Sentiment>('Neutral');
  const [isAnalyzingSentiment, setIsAnalyzingSentiment] = useState(false);

  // Debounced sentiment analysis
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (comment.trim().length > 10) {
        setIsAnalyzingSentiment(true);
        try {
          const sentiment = await analyzeSentiment(comment);
          setLiveSentiment(sentiment);
        } catch (err) {
          console.error(err);
        } finally {
          setIsAnalyzingSentiment(false);
        }
      } else {
        setLiveSentiment('Neutral');
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [comment]);

  const handleRating = (key: keyof typeof ratings, value: number) => {
    setRatings(prev => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (ratings.teaching === 0 || ratings.clarity === 0 || ratings.engagement === 0 || !comment.trim() || !biggestDifficulty) {
      setError('Please provide all ratings, a comment, and the biggest difficulty.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      // 1. AI Analysis on frontend
      const analysis = await analyzeFeedback(comment);

      // 2. Save to backend
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseId,
          ratingTeaching: ratings.teaching,
          ratingClarity: ratings.clarity,
          ratingEngagement: ratings.engagement,
          comment,
          biggestDifficulty,
          ...analysis
        }),
      });

      if (!response.ok) throw new Error('Failed to submit feedback');

      setRatings({ teaching: 0, clarity: 0, engagement: 0 });
      setComment('');
      setBiggestDifficulty('');
      onSuccess();
    } catch (err) {
      setError('Something went wrong. Please try again.');
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const RatingStars = ({ label, value, onSelect, hasError }: { label: string, value: number, onSelect: (v: number) => void, hasError?: boolean }) => (
    <div className="space-y-2">
      <label className={cn("text-sm font-medium transition-colors", hasError ? "text-red-500" : "text-zinc-700")}>
        {label} {hasError && "*"}
      </label>
      <div className={cn("flex gap-1 p-2 rounded-xl transition-colors", hasError && "bg-red-50")}>
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onSelect(star)}
            className={cn(
              "p-1 transition-colors",
              star <= value ? "text-amber-400" : "text-zinc-200 hover:text-zinc-300"
            )}
          >
            <Star className="w-6 h-6 fill-current" />
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-6 shadow-sm border border-zinc-100 space-y-6">
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-zinc-900">Submit Anonymous Feedback</h2>
        <p className="text-sm text-zinc-500">Your feedback helps improve the course. It is completely anonymous.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <RatingStars 
          label="Teaching Quality" 
          value={ratings.teaching} 
          onSelect={(v) => handleRating('teaching', v)} 
          hasError={error && ratings.teaching === 0}
        />
        <RatingStars 
          label="Clarity of Explanation" 
          value={ratings.clarity} 
          onSelect={(v) => handleRating('clarity', v)} 
          hasError={error && ratings.clarity === 0}
        />
        <RatingStars 
          label="Student Engagement" 
          value={ratings.engagement} 
          onSelect={(v) => handleRating('engagement', v)} 
          hasError={error && ratings.engagement === 0}
        />
      </div>

      <div className="space-y-3">
        <label className={cn("text-sm font-medium transition-colors", error && !biggestDifficulty ? "text-red-500" : "text-zinc-700")}>
          What was the biggest difficulty in this course? {error && !biggestDifficulty && "*"}
        </label>
        <div className={cn("flex flex-wrap gap-2 p-2 rounded-xl transition-colors", error && !biggestDifficulty && "bg-red-50")}>
          {['Pace', 'Explanation', 'Materials', 'Interaction', 'Workload'].map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setBiggestDifficulty(opt)}
              className={cn(
                "px-4 py-2 rounded-xl text-sm font-medium border transition-all",
                biggestDifficulty === opt 
                  ? "bg-zinc-900 text-white border-zinc-900" 
                  : "bg-white text-zinc-600 border-zinc-200 hover:border-zinc-400"
              )}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <label className={cn("text-sm font-medium transition-colors", error && !comment.trim() ? "text-red-500" : "text-zinc-700")}>
            Your Comments {error && !comment.trim() && "*"}
          </label>
          <div className="flex items-center gap-2">
            {isAnalyzingSentiment && <Loader2 className="w-3 h-3 animate-spin text-zinc-400" />}
            <span className={cn(
              "text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full transition-colors",
              liveSentiment === 'Positive' ? "bg-emerald-100 text-emerald-700" :
              liveSentiment === 'Negative' ? "bg-red-100 text-red-700" :
              "bg-zinc-100 text-zinc-500"
            )}>
              {liveSentiment} Sentiment
            </span>
          </div>
        </div>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="What did you think about the teaching, clarity, and engagement? Be specific..."
          className={cn(
            "w-full min-h-[120px] p-4 rounded-xl border focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none transition-all resize-none text-zinc-800 placeholder:text-zinc-400",
            error && !comment.trim() ? "border-red-300 bg-red-50" : "border-zinc-200"
          )}
        />
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
        <div className="flex items-center gap-2 text-zinc-400">
          <Lock className="w-4 h-4" />
          <span className="text-[11px] font-medium">No identity stored. Feedback anonymized locally.</span>
        </div>
        
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full sm:w-auto px-8 py-3 bg-zinc-900 text-white rounded-xl font-medium hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Submitting...
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              Submit Feedback
            </>
          )}
        </button>
      </div>

      {error && <p className="text-sm text-red-500 text-center">{error}</p>}
    </form>
  );
};
