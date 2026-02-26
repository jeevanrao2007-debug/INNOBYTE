/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { FeedbackForm } from './components/FeedbackForm';
import { Dashboard } from './components/Dashboard';
import { GraduationCap, LayoutDashboard, MessageSquarePlus } from 'lucide-react';
import { cn } from './lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [view, setView] = useState<'student' | 'instructor'>('student');
  const courseId = "CS101"; // Hardcoded for this demo

  return (
    <div className="min-h-screen bg-zinc-50 font-sans text-zinc-900">
      {/* Header */}
      <header className="bg-white border-b border-zinc-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-zinc-900 rounded-lg flex items-center justify-center text-white">
              <GraduationCap className="w-5 h-5" />
            </div>
            <span className="font-bold text-lg tracking-tight">EduPulse</span>
          </div>

          <nav className="flex bg-zinc-100 p-1 rounded-xl">
            <button
              onClick={() => setView('student')}
              className={cn(
                "flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition-all",
                view === 'student' ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-700"
              )}
            >
              <MessageSquarePlus className="w-4 h-4" />
              Student
            </button>
            <button
              onClick={() => setView('instructor')}
              className={cn(
                "flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition-all",
                view === 'instructor' ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-700"
              )}
            >
              <LayoutDashboard className="w-4 h-4" />
              Instructor
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 py-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {view === 'student' ? (
              <div className="max-w-2xl mx-auto space-y-8">
                <div className="text-center space-y-2">
                  <h1 className="text-4xl font-bold tracking-tight text-zinc-900">Course Feedback</h1>
                  <p className="text-zinc-500">Help us improve CS101: Introduction to Computer Science</p>
                </div>
                <FeedbackForm courseId={courseId} onSuccess={() => setView('instructor')} />
              </div>
            ) : (
              <Dashboard courseId={courseId} />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="max-w-5xl mx-auto px-4 py-12 border-t border-zinc-200">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-zinc-400">
          <p>© 2026 EduPulse AI. All feedback is encrypted and anonymous.</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-zinc-600 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-zinc-600 transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-zinc-600 transition-colors">Help Center</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
