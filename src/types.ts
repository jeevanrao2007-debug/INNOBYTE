/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type TeachingQuality = 'Excellent' | 'Good' | 'Needs Improvement';
export type Sentiment = 'Positive' | 'Neutral' | 'Negative';

export interface Feedback {
  id?: number;
  courseId: string;
  ratingTeaching: number;
  ratingClarity: number;
  ratingEngagement: number;
  comment: string;
  teachingQuality: TeachingQuality;
  sentiment: Sentiment;
  detectedIssues: string[];
  biggestDifficulty: string;
  timestamp: string;
}

export interface CourseSummary {
  averageTeaching: number;
  averageClarity: number;
  averageEngagement: number;
  totalFeedback: number;
  qualityDistribution: Record<TeachingQuality, number>;
  topIssues: { issue: string; count: number }[];
  improvementSuggestions: string[];
}
