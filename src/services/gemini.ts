import { GoogleGenAI, Type } from "@google/genai";
import { TeachingQuality, Sentiment } from "../types";

function getAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not defined");
  return new GoogleGenAI({ apiKey });
}

export async function analyzeFeedback(comment: string) {
  const ai = getAI();
  const model = "gemini-3-flash-preview";
  
  const response = await ai.models.generateContent({
    model,
    contents: `Analyze the following student feedback for a course:
    "${comment}"
    
    Classify the teaching quality as 'Excellent', 'Good', or 'Needs Improvement'.
    Detect the sentiment as 'Positive', 'Neutral', or 'Negative'.
    Identify common issues from this list: 'fast teaching', 'unclear explanation', 'low interaction', 'workload difficulty', 'other'.
    If no issues are found, return an empty list.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          teachingQuality: {
            type: Type.STRING,
            enum: ["Excellent", "Good", "Needs Improvement"],
          },
          sentiment: {
            type: Type.STRING,
            enum: ["Positive", "Neutral", "Negative"],
          },
          detectedIssues: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ["teachingQuality", "sentiment", "detectedIssues"],
      },
    },
  });

  return JSON.parse(response.text);
}

export async function generateSummary(feedbackList: any[]) {
  const ai = getAI();
  const model = "gemini-3-flash-preview";
  
  const feedbackData = feedbackList.map(f => ({
    comment: f.comment,
    quality: f.teachingQuality,
    issues: f.detectedIssues
  }));

  const response = await ai.models.generateContent({
    model,
    contents: `Based on the following feedback data from multiple students, provide a summary for the instructor:
    ${JSON.stringify(feedbackData)}
    
    Identify top recurring concerns and provide 3 actionable improvement suggestions.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          topIssues: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                issue: { type: Type.STRING },
                count: { type: Type.NUMBER }
              },
              required: ["issue", "count"]
            }
          },
          improvementSuggestions: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        },
        required: ["topIssues", "improvementSuggestions"],
      },
    },
  });

  return JSON.parse(response.text);
}

export async function analyzeSentiment(text: string): Promise<Sentiment> {
  if (!text.trim()) return 'Neutral';
  const ai = getAI();
  const model = "gemini-3-flash-preview";
  const response = await ai.models.generateContent({
    model,
    contents: `Analyze the sentiment of this text and return ONLY 'Positive', 'Neutral', or 'Negative': "${text}"`,
  });
  const sentiment = response.text?.trim() as Sentiment;
  return ['Positive', 'Neutral', 'Negative'].includes(sentiment) ? sentiment : 'Neutral';
}

export async function generateActionPlan(feedbackList: any[]) {
  const ai = getAI();
  const model = "gemini-3-flash-preview";
  const feedbackData = feedbackList.map(f => ({
    comment: f.comment,
    issues: f.detectedIssues
  }));

  const response = await ai.models.generateContent({
    model,
    contents: `The following feedback indicates critical issues in the course. Generate a detailed 3-step action plan for the instructor to address these immediately:
    ${JSON.stringify(feedbackData)}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          plan: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                step: { type: Type.STRING },
                action: { type: Type.STRING }
              },
              required: ["step", "action"]
            }
          }
        },
        required: ["plan"],
      },
    },
  });

  return JSON.parse(response.text);
}
