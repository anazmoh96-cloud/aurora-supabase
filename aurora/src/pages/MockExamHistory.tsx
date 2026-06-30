import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { collection, query, orderBy, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import { Calendar, ChevronRight, Target, Clock, ArrowLeft } from "lucide-react";

export default function MockExamHistory() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const loadHistory = async () => {
      try {
        const q = query(
          collection(db, "users", user.uid, "mockExamSessions"),
          orderBy("date", "desc")
        );
        const snap = await getDocs(q);
        const loaded: any[] = [];
        snap.forEach(doc => {
          loaded.push({ id: doc.id, ...doc.data() });
        });
        setSessions(loaded);
      } catch (err) {
        console.error("Error loading history:", err);
      } finally {
        setLoading(false);
      }
    };

    loadHistory();
  }, [user]);

  const viewSession = (sessionId: string) => {
    sessionStorage.setItem("lastMockExamSessionId", sessionId);
    navigate("/mock-exam/results");
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return "Unknown Date";
    const date = timestamp.toDate();
    return new Intl.DateTimeFormat('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: 'numeric', minute: '2-digit'
    }).format(date);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    return `${m}m`;
  };

  return (
    <div className="w-full max-w-5xl mx-auto pb-24 animate-in fade-in">
      <button
        onClick={() => navigate("/mock-exam")}
        className="flex items-center text-slate-500 hover:text-plum-800 transition-colors mb-6 text-sm font-medium"
      >
        <ArrowLeft className="w-4 h-4 mr-1" />
        Back to Mock Exams
      </button>

      <div className="mb-8">
        <h1 className="text-3xl font-serif text-plum-900 tracking-tight">Exam History</h1>
        <p className="text-slate-500 mt-2">Review your past mock exam performances.</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-plum-800"></div>
        </div>
      ) : sessions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
          <div className="w-16 h-16 bg-pink-50 rounded-full flex items-center justify-center mx-auto mb-4 text-plum-700">
            <Target className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-serif text-plum-900 mb-2">No Exams Taken Yet</h3>
          <p className="text-slate-500 max-w-sm mx-auto mb-6">
            You haven't completed any mock exams. Start a new exam to test your knowledge.
          </p>
          <button
            onClick={() => navigate("/mock-exam")}
            className="bg-plum-800 text-white px-6 py-2.5 rounded-xl font-medium hover:bg-plum-900 transition-colors"
          >
            Start Mock Exam
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 font-medium">
                  <th className="p-4">Date</th>
                  <th className="p-4">Exam</th>
                  <th className="p-4 text-center">Score</th>
                  <th className="p-4 text-center">Accuracy</th>
                  <th className="p-4 text-right">Time</th>
                  <th className="p-4"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sessions.map((session) => (
                  <tr 
                    key={session.id} 
                    onClick={() => viewSession(session.id)}
                    className="hover:bg-pink-50 transition-colors cursor-pointer group"
                  >
                    <td className="p-4">
                      <div className="flex items-center text-slate-700 whitespace-nowrap text-sm">
                        <Calendar className="w-4 h-4 mr-2 text-slate-400" />
                        {formatDate(session.date)}
                      </div>
                    </td>
                    <td className="p-4">
                      <div>
                        <p className="font-medium text-slate-900 capitalize">{session.category} QBank</p>
                        <p className="text-xs text-slate-500 truncate max-w-[200px]">
                          {session.subtopic || "All Topics (Mixed)"}
                        </p>
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <span className="inline-block bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md text-sm font-medium">
                        {session.correct} / {session.totalQuestions}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <span className={`inline-block px-2.5 py-1 rounded-md text-sm font-bold ${
                        session.accuracy >= 70 ? 'bg-emerald-100 text-emerald-800' : 
                        session.accuracy >= 50 ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {session.accuracy}%
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end text-slate-600 text-sm">
                        <Clock className="w-4 h-4 mr-1.5 opacity-60" />
                        {formatTime(session.timeTaken)}
                      </div>
                    </td>
                    <td className="p-4 text-right">
                      <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-plum-800 inline-block transition-colors" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
