import React, { useState, useEffect } from "react";
import { useParams, useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { useQBank } from "../hooks/useQBank";
import QuestionCard from "../components/study/QuestionCard";
import ExplanationBox from "../components/study/ExplanationBox";
import SessionSummary from "../components/study/SessionSummary";
import { X, Bookmark, Flag, ChevronRight, Pause, AlertCircle } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
import toast from "react-hot-toast";

export default function QBankView() {
  const { topicId } = useParams<{ topicId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  
  const mode = (searchParams.get("mode") as "tutor" | "test") || "tutor";
  const shuffle = searchParams.get("shuffle") !== "false"; // default true
  
  const {
    questions,
    loading,
    error,
    currentIndex,
    currentQuestion,
    answers,
    answerQuestion,
    nextQuestion,
    isFinished,
    timeTaken,
    bookmarkedIds,
    toggleBookmark,
    flaggedIds,
    toggleFlag,
    finishSession,
    restoreSession
  } = useQBank(topicId || "", shuffle);

  // Local state for tutor mode to show explanation
  const [showFeedback, setShowFeedback] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  // Check if we are resuming a session
  useEffect(() => {
    if (location.state?.resumeSession && questions.length > 0) {
      const session = location.state.resumeSession;
      restoreSession(session);
      // clear the state so we don't restore again on re-renders
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, questions, restoreSession, navigate, location.pathname]);

  // Reset feedback when question changes
  useEffect(() => {
    if (mode === "tutor") {
      setShowFeedback(answers[currentQuestion?.id || ""] !== undefined);
    } else {
      setShowFeedback(false);
    }
  }, [currentIndex, currentQuestion, answers, mode]);

  const handleSelectOption = (index: number) => {
    if (answers[currentQuestion?.id || ""] !== undefined) return; // already answered
    answerQuestion(index);
    if (mode === "tutor") {
      setShowFeedback(true);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-plum-800"></div>
      </div>
    );
  }

  if (error || questions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center px-4">
        <div className="w-16 h-16 bg-pink-50 rounded-full flex items-center justify-center mb-4 text-plum-700">
          <X className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-serif text-plum-900 mb-2">No Questions Found</h2>
        <p className="text-slate-500 max-w-md mb-6">
          {error || "There are no questions available for this topic yet."}
        </p>
        <button 
          onClick={() => navigate("/study")}
          className="px-6 py-2.5 bg-plum-800 text-white font-medium rounded-xl hover:bg-plum-900 transition-colors"
        >
          Return to Study Mode
        </button>
      </div>
    );
  }

  if (isFinished) {
    return (
      <SessionSummary 
        questions={questions} 
        answers={answers} 
        timeTaken={timeTaken} 
        mode={mode} 
      />
    );
  }

  const answeredCount = Object.keys(answers).length;
  const progressPercent = (answeredCount / questions.length) * 100;
  
  // Calculate live accuracy for tutor mode
  let liveCorrect = 0;
  Object.entries(answers).forEach(([qId, ansIndex]) => {
    const q = questions.find(q => q.id === qId);
    if (q) {
      const idx = Number(ansIndex);
      const letter = String.fromCharCode(65 + idx);
      const isCorrect = (q as any).correctAnswer 
        ? (q as any).correctAnswer === letter 
        : (q as any).correctOptionIndex === idx;
      if (isCorrect) liveCorrect++;
    }
  });
  const liveAccuracy = answeredCount > 0 ? Math.round((liveCorrect / answeredCount) * 100) : 0;

  const isBookmarked = currentQuestion ? bookmarkedIds.has(currentQuestion.id) : false;
  const isFlagged = currentQuestion ? flaggedIds.has(currentQuestion.id) : false;
  const hasAnsweredCurrent = currentQuestion ? answers[currentQuestion.id] !== undefined : false;

  const topicDisplay = currentQuestion?.topic || topicId?.replace(/-/g, " ").replace(/\b\w/g, l => l.toUpperCase());

  const handlePauseSession = async () => {
    if (!user || !topicId) return;
    const sessionRef = doc(db, "users", user.uid, "ongoingSessions", topicId);
    
    // Calculate score
    let correct = 0;
    Object.entries(answers).forEach(([qId, ansIndex]) => {
      const q = questions.find(q => q.id === qId);
      if (q) {
        const idx = Number(ansIndex);
        const letter = String.fromCharCode(65 + idx);
        const isCorrect = (q as any).correctAnswer 
          ? (q as any).correctAnswer === letter 
          : (q as any).correctOptionIndex === idx;
        if (isCorrect) correct++;
      }
    });

    const category = questions[0]?.qbankCategory || "unknown";

    await setDoc(sessionRef, {
      topicSlug: topicId,
      topicName: topicDisplay,
      category: category,
      mode: mode,
      questionIds: questions.map(q => q.id),
      currentIndex,
      answers,
      flagged: Array.from(flaggedIds),
      score: { correct, attempted: answeredCount },
      pausedAt: serverTimestamp()
    });

    toast.success("Session paused — you can resume it from Study Mode");
    navigate("/study");
  };

  return (
    <div className="w-full max-w-3xl mx-auto h-full flex flex-col pt-4 pb-12 animate-in fade-in duration-300">
      {/* Top Bar */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-serif text-plum-900">{topicDisplay}</h2>
          <div className="flex items-center space-x-3 text-sm text-slate-500 mt-1">
            <span>Question {currentIndex + 1} of {questions.length}</span>
            {mode === "tutor" && answeredCount > 0 && (
              <>
                <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                <span className="text-plum-700 font-medium">Accuracy: {liveAccuracy}%</span>
              </>
            )}
            <span className="w-1 h-1 rounded-full bg-slate-300"></span>
            <span className="uppercase tracking-wider text-[10px] bg-slate-100 px-2 py-0.5 rounded-full font-bold">
              {mode} Mode
            </span>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <button 
            onClick={() => currentQuestion && toggleBookmark(currentQuestion.id)}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${isBookmarked ? "bg-plum-100 text-plum-800" : "bg-white border border-slate-200 text-slate-400 hover:bg-slate-50"}`}
            title="Bookmark Question"
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? "fill-current" : ""}`} />
          </button>
          <button 
            onClick={() => currentQuestion && toggleFlag(currentQuestion.id)}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${isFlagged ? "bg-pink-100 text-pink-600" : "bg-white border border-slate-200 text-slate-400 hover:bg-slate-50"}`}
            title="Flag for Review"
          >
            <Flag className={`w-4 h-4 ${isFlagged ? "fill-current" : ""}`} />
          </button>
          <button 
            onClick={handlePauseSession}
            className="w-10 h-10 rounded-full flex items-center justify-center bg-white border border-slate-200 text-slate-400 hover:bg-amber-50 hover:text-amber-600 hover:border-amber-200 transition-colors ml-2"
            title="Pause Session"
          >
            <Pause className="w-5 h-5" />
          </button>
          <button 
            onClick={() => setShowExitConfirm(true)}
            className="w-10 h-10 rounded-full flex items-center justify-center bg-white border border-slate-200 text-slate-400 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors ml-2"
            title="End Session"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-1.5 bg-slate-100 rounded-full mb-8 overflow-hidden">
        <div 
          className="h-full bg-plum-700 transition-all duration-300 ease-out"
          style={{ width: `${progressPercent}%` }}
        ></div>
      </div>

      {/* Question Area */}
      <div className="flex-1">
        {currentQuestion && (
          <>
            <QuestionCard 
              question={currentQuestion}
              selectedOption={answers[currentQuestion.id]}
              onSelectOption={handleSelectOption}
              showFeedback={showFeedback}
            />
            
            {showFeedback && currentQuestion.explanation && (
              <ExplanationBox explanation={currentQuestion.explanation} />
            )}
          </>
        )}
      </div>

      {/* Bottom Actions */}
      <div className="mt-8 flex justify-end">
        <button
          onClick={nextQuestion}
          disabled={!hasAnsweredCurrent}
          className={`flex items-center space-x-2 px-6 py-3 rounded-xl font-medium transition-all ${
            hasAnsweredCurrent
              ? "bg-plum-800 text-white hover:bg-plum-900 shadow-sm"
              : "bg-slate-100 text-slate-400 cursor-not-allowed"
          }`}
        >
          <span>{currentIndex < questions.length - 1 ? "Next Question" : "Finish Session"}</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Exit Confirmation Modal */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900 bg-opacity-50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-xl">
            <div className="p-6">
              <div className="w-12 h-12 bg-red-50 text-red-600 rounded-full flex items-center justify-center mb-4 mx-auto">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-serif text-slate-900 text-center mb-2">Exit without saving?</h3>
              <p className="text-slate-500 text-center text-sm">
                Your progress for this session will be lost. To save your progress, use the "Pause Session" button instead.
              </p>
            </div>
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end space-x-3">
              <button
                onClick={() => setShowExitConfirm(false)}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowExitConfirm(false);
                  navigate("/study");
                }}
                className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors"
              >
                Exit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
