import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useMockExam, MockExamConfig } from "../hooks/useMockExam";
import { Clock, Pause, Play, Flag, ChevronLeft, ChevronRight, LayoutGrid, CheckCircle } from "lucide-react";

export default function MockExamSession() {
  const navigate = useNavigate();
  const [config, setConfig] = useState<MockExamConfig | null>(null);
  
  useEffect(() => {
    const saved = sessionStorage.getItem("mockExamConfig");
    if (saved) {
      setConfig(JSON.parse(saved));
    } else {
      navigate("/mock-exam");
    }
  }, [navigate]);

  if (!config) return null;

  return <MockExamSessionContent config={config} />;
}

function MockExamSessionContent({ config }: { config: MockExamConfig }) {
  const navigate = useNavigate();
  const {
    questions,
    loading,
    error,
    currentIndex,
    currentQuestion,
    answers,
    answerQuestion,
    nextQuestion,
    prevQuestion,
    jumpToQuestion,
    isFinished,
    submitExam,
    timeRemaining,
    flaggedIds,
    toggleFlag,
    sessionId
  } = useMockExam(config);

  const [isPaused, setIsPaused] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [showNavigator, setShowNavigator] = useState(false);

  useEffect(() => {
    if (isFinished && sessionId) {
      sessionStorage.setItem("lastMockExamSessionId", sessionId);
      navigate("/mock-exam/results", { replace: true });
    }
  }, [isFinished, sessionId, navigate]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-plum-800 mb-4"></div>
        <p className="text-slate-500">Preparing your exam...</p>
      </div>
    );
  }

  if (error || questions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
        <p className="text-slate-500 mb-4">{error || "No questions found for this configuration."}</p>
        <button 
          onClick={() => navigate("/mock-exam")}
          className="bg-plum-800 text-white px-6 py-2 rounded-xl"
        >
          Go Back
        </button>
      </div>
    );
  }

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const isLowTime = timeRemaining !== null && timeRemaining <= 300; // < 5 mins
  const answeredCount = Object.keys(answers).length;
  const isAnswered = (id: string) => answers[id] !== undefined;
  const isFlagged = (id: string) => flaggedIds.has(id);

  const categoryTitle = config.category.charAt(0).toUpperCase() + config.category.slice(1);
  const examTitle = `${categoryTitle} Mock Exam`;

  return (
    <div className="w-full max-w-6xl mx-auto h-[calc(100vh-6rem)] flex flex-col relative">
      {/* Top Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-4 flex items-center justify-between shadow-sm shrink-0">
        <div>
          <h2 className="text-lg font-serif text-plum-900 hidden sm:block">{examTitle}</h2>
          <p className="text-xs text-slate-500 sm:hidden">Mock Exam</p>
        </div>

        <div className="flex items-center space-x-4 sm:space-x-6">
          {timeRemaining !== null && (
            <div className={`flex items-center space-x-2 font-mono text-lg font-bold ${isLowTime ? 'text-red-600 animate-pulse' : 'text-plum-800'}`}>
              <Clock className="w-5 h-5" />
              <span>{formatTime(timeRemaining)}</span>
            </div>
          )}

          <div className="flex items-center space-x-2">
            <button 
              onClick={() => setIsPaused(!isPaused)}
              className="p-2 text-slate-400 hover:text-plum-800 hover:bg-slate-50 rounded-lg transition-colors"
              title={isPaused ? "Resume Exam" : "Pause Exam"}
            >
              {isPaused ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
            </button>
            <button 
              onClick={() => setShowSubmitConfirm(true)}
              className="bg-plum-800 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-plum-900 transition-colors"
            >
              Submit
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex flex-1 gap-6 overflow-hidden relative">
        
        {/* Left: Question Navigator (Desktop) */}
        <div className="hidden lg:flex flex-col w-64 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm shrink-0">
          <div className="p-4 border-b border-slate-100 bg-slate-50">
            <h3 className="font-medium text-slate-700 text-sm">Question Navigator</h3>
            <p className="text-xs text-slate-500 mt-1">{answeredCount} of {questions.length} answered</p>
          </div>
          <div className="p-4 overflow-y-auto grid grid-cols-4 gap-2 content-start">
            {questions.map((q, idx) => (
              <button
                key={q.id}
                onClick={() => jumpToQuestion(idx)}
                className={`
                  h-10 rounded-lg text-sm font-medium transition-all
                  ${currentIndex === idx ? 'ring-2 ring-plum-800 ring-offset-1' : ''}
                  ${isFlagged(q.id) ? 'border-2 border-amber-400' : 'border border-transparent'}
                  ${isAnswered(q.id) 
                    ? 'bg-plum-100 text-plum-900' 
                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}
                `}
              >
                {idx + 1}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Question Area */}
        <div className="flex-1 flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden relative">
          
          {/* Pause Overlay */}
          {isPaused && (
            <div className="absolute inset-0 z-20 bg-white/60 backdrop-blur-md flex items-center justify-center">
              <div className="bg-white p-8 rounded-2xl shadow-xl text-center border border-slate-100 max-w-sm w-full mx-4">
                <Pause className="w-12 h-12 text-plum-800 mx-auto mb-4" />
                <h3 className="text-xl font-serif text-plum-900 mb-2">Exam Paused</h3>
                <p className="text-slate-500 mb-6">Your timer has been paused. Click below to resume your exam.</p>
                <button 
                  onClick={() => setIsPaused(false)}
                  className="w-full bg-plum-800 text-white py-3 rounded-xl font-medium"
                >
                  Resume Exam
                </button>
              </div>
            </div>
          )}

          {currentQuestion && (
            <div className="flex-1 overflow-y-auto p-6 lg:p-8">
              <div className="flex items-center justify-between mb-6">
                <span className="text-sm font-bold text-plum-900 bg-pink-50 px-3 py-1 rounded-full uppercase tracking-wider">
                  Question {currentIndex + 1} of {questions.length}
                </span>
                <button
                  onClick={() => toggleFlag(currentQuestion.id)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    isFlagged(currentQuestion.id) ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                  }`}
                >
                  <Flag className={`w-4 h-4 ${isFlagged(currentQuestion.id) ? 'fill-current' : ''}`} />
                  <span>Flag</span>
                </button>
              </div>
              
              <div className="prose prose-slate max-w-none mb-8">
                <p className="text-lg text-slate-800 leading-relaxed font-medium">
                  {currentQuestion.text}
                </p>
              </div>

              <div className="space-y-3">
                {currentQuestion.options.map((opt, idx) => {
                  const isSelected = answers[currentQuestion.id] === idx;
                  return (
                    <button
                      key={idx}
                      onClick={() => answerQuestion(idx)}
                      className={`w-full text-left p-4 rounded-xl border-2 transition-all flex items-start space-x-4 ${
                        isSelected 
                          ? 'border-plum-800 bg-pink-50' 
                          : 'border-slate-100 bg-white hover:border-plum-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                        isSelected ? 'bg-plum-800 text-white' : 'bg-slate-100 text-slate-500'
                      }`}>
                        <span className="text-xs font-bold">{String.fromCharCode(65 + idx)}</span>
                      </div>
                      <span className={`text-[15px] ${isSelected ? 'text-plum-900 font-medium' : 'text-slate-700'}`}>
                        {opt}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Bottom Navigation */}
          <div className="border-t border-slate-100 p-4 bg-slate-50 flex items-center justify-between shrink-0">
            <button
              onClick={prevQuestion}
              disabled={currentIndex === 0}
              className="flex items-center space-x-2 px-4 py-3 sm:py-2 rounded-lg text-slate-600 font-medium hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
              <span className="hidden sm:inline">Previous</span>
            </button>
            
            <button
              onClick={() => setShowNavigator(!showNavigator)}
              className="lg:hidden flex items-center space-x-2 text-plum-800 font-medium px-4 py-3 sm:py-2 rounded-lg hover:bg-pink-100 transition-colors"
            >
              <LayoutGrid className="w-5 h-5" />
              <span>Navigator</span>
            </button>

            {currentIndex === questions.length - 1 ? (
              <button
                onClick={() => setShowSubmitConfirm(true)}
                className="flex items-center space-x-2 px-6 py-3 sm:py-2 rounded-lg bg-plum-800 text-white font-medium hover:bg-plum-900 transition-colors"
              >
                <span>Submit</span>
                <CheckCircle className="w-5 h-5" />
              </button>
            ) : (
              <button
                onClick={nextQuestion}
                className="flex items-center space-x-2 px-4 py-3 sm:py-2 rounded-lg text-plum-800 font-medium hover:bg-pink-100 transition-colors"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Navigator Drawer */}
      {showNavigator && (
        <div className="lg:hidden absolute inset-0 z-30 flex flex-col justify-end bg-slate-900/50">
          <div className="bg-white rounded-t-2xl max-h-[70vh] flex flex-col">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 rounded-t-2xl">
              <div>
                <h3 className="font-medium text-slate-700">Question Navigator</h3>
                <p className="text-xs text-slate-500">{answeredCount} of {questions.length} answered</p>
              </div>
              <button onClick={() => setShowNavigator(false)} className="text-slate-500 p-2 min-h-[44px]">Close</button>
            </div>
            <div className="p-4 overflow-y-auto grid grid-cols-5 sm:grid-cols-8 gap-2 pb-8">
              {questions.map((q, idx) => (
                <button
                  key={q.id}
                  onClick={() => { jumpToQuestion(idx); setShowNavigator(false); }}
                  className={`
                    h-11 sm:h-10 rounded-lg text-sm font-medium transition-all
                    ${currentIndex === idx ? 'ring-2 ring-plum-800 ring-offset-1' : ''}
                    ${isFlagged(q.id) ? 'border-2 border-amber-400' : 'border border-transparent'}
                    ${isAnswered(q.id) 
                      ? 'bg-plum-100 text-plum-900' 
                      : 'bg-slate-100 text-slate-500'}
                  `}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl p-6 md:p-8 max-w-md w-full shadow-2xl animate-in zoom-in-95">
            <div className="w-16 h-16 bg-pink-100 rounded-full flex items-center justify-center text-plum-800 mx-auto mb-4">
              <CheckCircle className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-serif text-center text-plum-900 mb-2">Submit Exam?</h3>
            
            <div className="bg-slate-50 rounded-xl p-4 my-6 text-center space-y-2">
              <p className="text-slate-700">
                You have answered <span className="font-bold text-plum-900">{answeredCount}</span> out of <span className="font-bold">{questions.length}</span> questions.
              </p>
              {questions.length - answeredCount > 0 && (
                <p className="text-amber-600 text-sm font-medium">
                  {questions.length - answeredCount} questions remain unanswered.
                </p>
              )}
            </div>
            
            <div className="flex space-x-3">
              <button 
                onClick={() => setShowSubmitConfirm(false)}
                className="flex-1 py-3 bg-white border border-slate-200 text-slate-700 rounded-xl font-medium hover:bg-slate-50 transition-colors"
              >
                Continue Exam
              </button>
              <button 
                onClick={submitExam}
                className="flex-1 py-3 bg-plum-800 text-white rounded-xl font-medium hover:bg-plum-900 transition-colors"
              >
                Submit Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
