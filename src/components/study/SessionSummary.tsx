import React, { useState } from "react";
import { Question } from "../../types";
import { Link } from "react-router-dom";
import { CheckCircle2, Target, Clock, ArrowLeft, RefreshCw } from "lucide-react";

interface SessionSummaryProps {
  questions: Question[];
  answers: Record<string, number>;
  timeTaken: number; // in seconds
  mode: "tutor" | "test";
}

export default function SessionSummary({ questions, answers, timeTaken, mode }: SessionSummaryProps) {
  const [showReview, setShowReview] = useState(mode === "test");

  const total = questions.length;
  let attempted = 0;
  let correct = 0;

  questions.forEach(q => {
    if (answers[q.id] !== undefined) {
      attempted++;
      const letter = String.fromCharCode(65 + answers[q.id]);
      const isCorrect = (q as any).correctAnswer 
        ? (q as any).correctAnswer === letter 
        : (q as any).correctOptionIndex === answers[q.id];
      if (isCorrect) {
        correct++;
      }
    }
  });

  const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
  
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${s}s`;
  };

  return (
    <div className="w-full max-w-4xl mx-auto py-8 animate-in fade-in duration-500">
      <div className="text-center mb-10">
        <h2 className="text-3xl font-serif text-plum-900 mb-2">Session Complete!</h2>
        <p className="text-slate-500">Here's how you performed on this topic.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col items-center justify-center text-center">
          <div className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center mb-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mb-1">{correct} / {total}</p>
          <p className="text-sm font-medium text-slate-500">Correct Answers</p>
        </div>
        
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col items-center justify-center text-center">
          <div className="w-12 h-12 rounded-full bg-plum-50 flex items-center justify-center mb-3">
            <Target className="w-6 h-6 text-plum-700" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mb-1">{accuracy}%</p>
          <p className="text-sm font-medium text-slate-500">Accuracy</p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col items-center justify-center text-center">
          <div className="w-12 h-12 rounded-full bg-pink-50 flex items-center justify-center mb-3">
            <Clock className="w-6 h-6 text-pink-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mb-1">{formatTime(timeTaken)}</p>
          <p className="text-sm font-medium text-slate-500">Time Taken</p>
        </div>
      </div>

      <div className="flex justify-center space-x-4 mb-10">
        <Link 
          to="/study"
          className="flex items-center justify-center space-x-2 px-6 py-3 bg-white text-plum-800 border border-slate-200 hover:bg-slate-50 rounded-xl font-medium transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Topics</span>
        </Link>
        <button 
          onClick={() => window.location.reload()}
          className="flex items-center justify-center space-x-2 px-6 py-3 bg-plum-800 text-white hover:bg-plum-900 rounded-xl font-medium transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Practice Again</span>
        </button>
      </div>

      {showReview && (
        <div className="mt-12 space-y-8">
          <h3 className="text-2xl font-serif text-plum-900 border-b border-slate-200 pb-4">Question Review</h3>
          {questions.map((q, index) => {
            const userAnswer = answers[q.id];
            const letter = String.fromCharCode(65 + userAnswer);
            const isCorrect = userAnswer !== undefined && ((q as any).correctAnswer 
              ? (q as any).correctAnswer === letter 
              : (q as any).correctOptionIndex === userAnswer);
            
            return (
              <div key={q.id} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                <div className="flex items-start justify-between mb-4">
                  <span className="text-sm font-bold text-slate-400 uppercase tracking-wider">Question {index + 1}</span>
                  {userAnswer !== undefined ? (
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${isCorrect ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}`}>
                      {isCorrect ? "Correct" : "Incorrect"}
                    </span>
                  ) : (
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">Skipped</span>
                  )}
                </div>
                
                <h4 className="text-base font-medium text-slate-900 mb-4">{q.text}</h4>
                
                <div className="space-y-2 mb-6">
                  {q.options.map((opt, optIndex) => {
                    const isSelected = userAnswer === optIndex;
                    const optLetter = String.fromCharCode(65 + optIndex);
                    const isActuallyCorrect = (q as any).correctAnswer 
                      ? (q as any).correctAnswer === optLetter 
                      : (q as any).correctOptionIndex === optIndex;
                    
                    let bgClass = "bg-slate-50";
                    let borderClass = "border-slate-100";
                    let textClass = "text-slate-600";
                    
                    if (isActuallyCorrect) {
                      bgClass = "bg-emerald-50";
                      borderClass = "border-emerald-200";
                      textClass = "text-emerald-900 font-medium";
                    } else if (isSelected && !isActuallyCorrect) {
                      bgClass = "bg-red-50";
                      borderClass = "border-red-200";
                      textClass = "text-red-900";
                    }
                    
                    return (
                      <div key={optIndex} className={`p-3 rounded-lg border ${bgClass} ${borderClass} flex items-center`}>
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold mr-3 flex-shrink-0 ${isActuallyCorrect ? "bg-emerald-200 text-emerald-800" : isSelected ? "bg-red-200 text-red-800" : "bg-slate-200 text-slate-600"}`}>
                          {String.fromCharCode(65 + optIndex)}
                        </span>
                        <span className={`text-sm ${textClass}`}>{opt}</span>
                      </div>
                    );
                  })}
                </div>
                
                {q.explanation && (
                  <div className="bg-pink-50 rounded-lg p-4 text-sm text-slate-700">
                    <span className="font-bold text-plum-900 block mb-1">Explanation:</span>
                    {q.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
