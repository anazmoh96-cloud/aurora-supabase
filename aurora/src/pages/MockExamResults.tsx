import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import { Clock, CheckCircle2, XCircle, Flag, ChevronLeft } from "lucide-react";

export default function MockExamResults() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [sessionData, setSessionData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"all" | "wrong" | "flagged">("all");

  useEffect(() => {
    const sessionId = sessionStorage.getItem("lastMockExamSessionId");
    if (!sessionId || !user) {
      navigate("/mock-exam");
      return;
    }

    const loadSession = async () => {
      try {
        const docRef = doc(db, "users", user.uid, "mockExamSessions", sessionId);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          setSessionData(docSnap.data());
        } else {
          navigate("/mock-exam");
        }
      } catch (err) {
        console.error("Error loading session:", err);
      } finally {
        setLoading(false);
      }
    };

    loadSession();
  }, [user, navigate]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-plum-800 mb-4"></div>
        <p className="text-slate-500">Loading results...</p>
      </div>
    );
  }

  if (!sessionData) return null;

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${h}h ${m}m ${s}s`;
    return `${m}m ${s}s`;
  };

  const { totalQuestions, correct, wrong, accuracy, timeTaken, questions, category } = sessionData;
  const categoryTitle = category.charAt(0).toUpperCase() + category.slice(1);

  const displayQuestions = questions.filter((q: any) => {
    if (activeTab === "wrong") return q.userAnswer !== q.correctAnswer;
    if (activeTab === "flagged") return q.flagged;
    return true;
  });

  return (
    <div className="w-full max-w-4xl mx-auto pb-24 animate-in fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-serif text-plum-900 tracking-tight">Exam Results</h1>
          <p className="text-slate-500 mt-2">{categoryTitle} Mock Exam</p>
        </div>
        <button 
          onClick={() => navigate("/mock-exam/history")}
          className="bg-plum-800 text-white px-6 py-2.5 rounded-xl font-medium hover:bg-plum-900 transition-colors"
        >
          Close & Save
        </button>
      </div>

      {/* Summary Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 mb-8 shadow-sm flex flex-col md:flex-row items-center justify-between gap-8">
        
        {/* Ring Chart */}
        <div className="relative w-40 h-40 flex-shrink-0">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
            <circle 
              cx="50" cy="50" r="45" 
              fill="none" stroke="#f1f5f9" strokeWidth="10" 
            />
            <circle 
              cx="50" cy="50" r="45" 
              fill="none" stroke="#883B65" strokeWidth="10"
              strokeDasharray={`${2 * Math.PI * 45}`}
              strokeDashoffset={`${2 * Math.PI * 45 * (1 - accuracy / 100)}`}
              strokeLinecap="round"
              className="transition-all duration-1000 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold text-plum-900">{accuracy}%</span>
            <span className="text-[10px] uppercase tracking-widest text-slate-500 font-medium mt-1">Accuracy</span>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Total</p>
            <p className="text-2xl font-bold text-slate-900">{totalQuestions}</p>
          </div>
          <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100">
            <p className="text-xs text-emerald-600 uppercase tracking-wider mb-1">Correct</p>
            <p className="text-2xl font-bold text-emerald-700">{correct}</p>
          </div>
          <div className="bg-red-50 p-4 rounded-xl border border-red-100">
            <p className="text-xs text-red-600 uppercase tracking-wider mb-1">Wrong</p>
            <p className="text-2xl font-bold text-red-700">{wrong}</p>
          </div>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Time</p>
            <p className="text-xl font-bold text-slate-900 flex items-center">
              <Clock className="w-4 h-4 mr-1.5 text-slate-400" />
              {formatTime(timeTaken)}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 mb-6 overflow-x-auto no-scrollbar whitespace-nowrap">
        <button
          onClick={() => setActiveTab("all")}
          className={`px-6 py-3 font-medium text-sm border-b-2 transition-colors ${activeTab === "all" ? "border-plum-800 text-plum-900" : "border-transparent text-slate-500 hover:text-slate-700"}`}
        >
          All Questions ({questions.length})
        </button>
        <button
          onClick={() => setActiveTab("wrong")}
          className={`px-6 py-3 font-medium text-sm border-b-2 transition-colors ${activeTab === "wrong" ? "border-red-500 text-red-600" : "border-transparent text-slate-500 hover:text-slate-700"}`}
        >
          Wrong/Unanswered ({totalQuestions - correct})
        </button>
        <button
          onClick={() => setActiveTab("flagged")}
          className={`px-6 py-3 font-medium text-sm border-b-2 transition-colors ${activeTab === "flagged" ? "border-amber-400 text-amber-600" : "border-transparent text-slate-500 hover:text-slate-700"}`}
        >
          Flagged ({questions.filter((q: any) => q.flagged).length})
        </button>
      </div>

      {/* Questions List */}
      <div className="space-y-6">
        {displayQuestions.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-slate-200">
            <p className="text-slate-500">No questions in this category.</p>
          </div>
        ) : (
          displayQuestions.map((q: any, idx: number) => {
            const isCorrect = q.userAnswer === q.correctAnswer;
            const isUnanswered = q.userAnswer === null;
            
            return (
              <div key={q.questionId} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className={`p-4 border-b flex items-center justify-between ${
                  isCorrect ? 'bg-emerald-50 border-emerald-100' : 
                  isUnanswered ? 'bg-slate-50 border-slate-200' : 'bg-red-50 border-red-100'
                }`}>
                  <div className="flex items-center space-x-3">
                    {isCorrect ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <XCircle className={`w-5 h-5 ${isUnanswered ? 'text-slate-400' : 'text-red-500'}`} />
                    )}
                    <span className={`font-medium ${isCorrect ? 'text-emerald-800' : isUnanswered ? 'text-slate-700' : 'text-red-800'}`}>
                      {isCorrect ? 'Correct' : isUnanswered ? 'Unanswered' : 'Incorrect'}
                    </span>
                  </div>
                  {q.flagged && (
                    <div className="flex items-center space-x-1 text-amber-600 text-sm font-medium bg-amber-50 px-2 py-1 rounded">
                      <Flag className="w-4 h-4 fill-current" />
                      <span>Flagged</span>
                    </div>
                  )}
                </div>
                
                <div className="p-6">
                  <p className="text-lg text-slate-800 font-medium mb-6">{q.stem}</p>
                  
                  <div className="space-y-3 mb-6">
                    {q.options.map((opt: string, optIdx: number) => {
                      const isUserChoice = q.userAnswer === optIdx;
                      const isActualCorrect = q.correctAnswer === optIdx;
                      
                      let bgClass = "bg-slate-50 border-slate-100 text-slate-600";
                      let iconClass = "bg-slate-200 text-slate-500";
                      
                      if (isActualCorrect) {
                        bgClass = "bg-emerald-50 border-emerald-200 text-emerald-900";
                        iconClass = "bg-emerald-500 text-white";
                      } else if (isUserChoice && !isActualCorrect) {
                        bgClass = "bg-red-50 border-red-200 text-red-900";
                        iconClass = "bg-red-500 text-white";
                      }

                      return (
                        <div key={optIdx} className={`flex items-start space-x-4 p-4 rounded-xl border ${bgClass}`}>
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold ${iconClass}`}>
                            {String.fromCharCode(65 + optIdx)}
                          </div>
                          <span className="text-[15px]">{opt}</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Explanation Box */}
                  <div className="bg-pink-50 border-l-4 border-plum-800 p-5 rounded-r-xl text-sm text-plum-900 leading-relaxed">
                    <h4 className="font-bold mb-2 text-plum-900">Explanation</h4>
                    <p>{q.explanation || "No explanation provided for this question."}</p>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
