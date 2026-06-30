import React, { useState, useEffect, useMemo } from "react";
import { ChevronDown, ChevronRight, BookOpen, Bookmark, Flag, Play, Search, CheckSquare, Square, Trash2, AlertCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { collection, getDocs, doc, deleteDoc } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import { STUDY_TOPICS, formatTopicSlug } from "../lib/topics";
import { TopicProgress } from "../types";

export default function StudyMode() {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [searchQuery, setSearchQuery] = useState("");
  
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    Obstetrics: false,
    Gynaecology: false,
    Basics: false,
  });
  
  const [selectedTopics, setSelectedTopics] = useState<Record<string, boolean>>({});
  
  const [progressData, setProgressData] = useState<Record<string, TopicProgress>>({});
  const [ongoingSessions, setOngoingSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedTopic, setSelectedTopic] = useState<{name: string, slug: string} | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sessionToDiscard, setSessionToDiscard] = useState<string | null>(null);
  
  // Modal state
  const [studyMode, setStudyMode] = useState<"tutor" | "test">("tutor");
  const [shuffle, setShuffle] = useState(true);

  useEffect(() => {
    if (!user) return;
    
    const fetchData = async () => {
      try {
        const progressRef = collection(db, "users", user.uid, "progress");
        const snap = await getDocs(progressRef);
        const data: Record<string, TopicProgress> = {};
        snap.forEach(doc => {
          data[doc.id] = doc.data() as TopicProgress;
        });
        setProgressData(data);

        const sessionsRef = collection(db, "users", user.uid, "ongoingSessions");
        const sessionsSnap = await getDocs(sessionsRef);
        const sessionsData: any[] = [];
        sessionsSnap.forEach(doc => {
          sessionsData.push({ id: doc.id, ...doc.data() });
        });
        setOngoingSessions(sessionsData.sort((a, b) => (b.pausedAt?.seconds || 0) - (a.pausedAt?.seconds || 0)));
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, [user]);

  const handleDiscardSession = (sessionId: string) => {
    setSessionToDiscard(sessionId);
  };

  const confirmDiscardSession = async () => {
    if (!user || !sessionToDiscard) return;
    try {
      await deleteDoc(doc(db, "users", user.uid, "ongoingSessions", sessionToDiscard));
      setOngoingSessions(prev => prev.filter(s => s.id !== sessionToDiscard));
    } catch (err) {
      console.error("Error discarding session", err);
    }
    setSessionToDiscard(null);
  };

  const handleResumeSession = (session: any) => {
    navigate(`/study/${session.topicSlug}`, { state: { resumeSession: session } });
  };

  // Handle Search filtering
  const filteredTopics = useMemo<Record<string, string[]>>(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return STUDY_TOPICS;
    
    const filtered: Record<string, string[]> = {};
    Object.entries(STUDY_TOPICS).forEach(([category, topics]) => {
      const matches = topics.filter(t => t.toLowerCase().includes(query));
      if (matches.length > 0) {
        filtered[category] = matches;
      }
    });
    return filtered;
  }, [searchQuery]);

  // Auto-expand on search
  useEffect(() => {
    if (searchQuery.trim().length > 0) {
      const newExpanded: Record<string, boolean> = {};
      Object.keys(filteredTopics).forEach(category => {
        newExpanded[category] = true;
      });
      setExpandedSections(prev => ({ ...prev, ...newExpanded }));
    }
  }, [searchQuery, filteredTopics]);

  const toggleSection = (section: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };
  
  const toggleSectionSelection = (category: string, topicsInCategory: string[], e: React.MouseEvent) => {
    e.stopPropagation();
    
    const allSelected = topicsInCategory.every(t => selectedTopics[t]);
    
    setSelectedTopics(prev => {
      const next = { ...prev };
      topicsInCategory.forEach(t => {
        next[t] = !allSelected;
      });
      return next;
    });
  };

  const toggleTopicSelection = (topic: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedTopics(prev => ({
      ...prev,
      [topic]: !prev[topic]
    }));
  };

  const handleTopicClick = (topicName: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedTopic({
      name: topicName,
      slug: formatTopicSlug(topicName)
    });
    setIsModalOpen(true);
  };
  
  const handleStartCombinedSession = () => {
    const selectedNames = Object.entries(selectedTopics)
      .filter(([_, isSelected]) => isSelected)
      .map(([name]) => name);
      
    if (selectedNames.length === 0) return;
    
    const allSlugs = selectedNames.map(t => formatTopicSlug(t)).join(',');
    
    setSelectedTopic({
      name: `${selectedNames.length} Topic${selectedNames.length > 1 ? 's' : ''} Selected`,
      slug: allSlugs
    });
    setIsModalOpen(true);
  };

  const startSession = () => {
    if (!selectedTopic) return;
    navigate(`/study/${selectedTopic.slug}?mode=${studyMode}&shuffle=${shuffle}`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-plum-800"></div>
      </div>
    );
  }

  const selectedCount = Object.values(selectedTopics).filter(Boolean).length;
  const hasSelection = selectedCount > 0;

  const getRelativeTime = (timestamp: any) => {
    if (!timestamp) return "";
    const seconds = Math.floor((new Date().getTime() - timestamp.toDate().getTime()) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " years ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " months ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + " days ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + " hours ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + " minutes ago";
    return Math.floor(seconds) + " seconds ago";
  };

  return (
    <div className="animate-in fade-in duration-500 w-full max-w-4xl mx-auto pb-24">
      <header className="mb-8">
        <h1 className="text-3xl font-serif text-plum-800 tracking-tight">Study Mode</h1>
        <p className="text-slate-500 mt-2">Browse topics and start practicing questions.</p>
      </header>

      {/* Ongoing Sessions */}
      {ongoingSessions.length > 0 && (
        <div className="mb-10">
          <h2 className="text-xl font-serif text-plum-900 mb-4 tracking-tight">Resume Where You Left Off</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {ongoingSessions.map(session => (
              <div key={session.id} className="bg-white rounded-xl border-l-4 border-l-plum-800 border-y border-r border-slate-200 p-4 shadow-sm flex flex-col justify-between">
                <div>
                  <h3 className="font-medium text-slate-900 leading-tight mb-2 truncate" title={session.topicName}>
                    {session.topicName}
                  </h3>
                  <div className="flex flex-wrap gap-2 mb-4">
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-bold uppercase tracking-wider rounded-full">
                      {session.category}
                    </span>
                    <span className="px-2 py-0.5 bg-pink-50 text-plum-700 text-[10px] font-bold uppercase tracking-wider rounded-full">
                      {session.mode}
                    </span>
                  </div>
                  <div className="flex flex-col mb-4">
                    <span className="text-sm font-semibold text-slate-700">Question {session.currentIndex + 1} of {session.questionIds?.length || 0}</span>
                    <span className="text-xs text-slate-500 mt-1">Paused {getRelativeTime(session.pausedAt)}</span>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button 
                    onClick={() => handleResumeSession(session)}
                    className="flex-1 bg-plum-800 hover:bg-plum-900 text-white text-sm font-medium py-2 rounded-lg transition-colors flex items-center justify-center space-x-2"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Resume</span>
                  </button>
                  <button 
                    onClick={() => handleDiscardSession(session.id)}
                    className="p-2 text-red-500 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors border border-transparent hover:border-red-100"
                    title="Discard Session"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search Bar */}
      <div className="relative mb-8">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-slate-400" />
        </div>
        <input
          type="text"
          className="block w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-pink-400 focus:border-transparent transition-all shadow-sm"
          placeholder="Search topics..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="space-y-4">
        {(Object.entries(filteredTopics) as [string, string[]][]).map(([category, topics]) => {
          const isSectionSelected = topics.length > 0 && topics.every(t => selectedTopics[t]);
          const isSectionIndeterminate = !isSectionSelected && topics.some(t => selectedTopics[t]);
          
          return (
          <div key={category} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div
              className="w-full flex items-center justify-between p-4 sm:p-5 bg-plum-800 text-white cursor-pointer hover:bg-plum-900 transition-colors"
              onClick={() => toggleSection(category)}
            >
              <div className="flex items-center space-x-3">
                <button 
                  onClick={(e) => toggleSectionSelection(category, topics, e)}
                  className="p-1 hover:bg-white hover:bg-opacity-20 rounded transition-colors"
                  title="Select all topics in section"
                >
                  {isSectionSelected ? (
                    <CheckSquare className="w-5 h-5 text-pink-300" />
                  ) : isSectionIndeterminate ? (
                    <div className="w-5 h-5 flex items-center justify-center border-2 border-pink-300 rounded text-pink-300">
                      <div className="w-2.5 h-0.5 bg-pink-300"></div>
                    </div>
                  ) : (
                    <Square className="w-5 h-5 opacity-70" />
                  )}
                </button>
                <h2 className="text-xl font-serif">{category}</h2>
              </div>
              <button 
                className="p-1"
                onClick={(e) => toggleSection(category, e)}
              >
                {expandedSections[category] ? (
                  <ChevronDown className="w-5 h-5 opacity-80" />
                ) : (
                  <ChevronRight className="w-5 h-5 opacity-80" />
                )}
              </button>
            </div>
            
            {expandedSections[category] && (
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {topics.map(topic => {
                  const slug = formatTopicSlug(topic);
                  const progress = progressData[slug];
                  const attempted = progress?.attempted || 0;
                  const correct = progress?.correct || 0;
                  const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
                  
                  return (
                      <div
                      key={topic}
                      onClick={() => toggleTopicSelection(topic)}
                      className={`text-left p-3 sm:p-4 rounded-xl border transition-colors group flex flex-col justify-between cursor-pointer ${
                        selectedTopics[topic] 
                          ? "bg-pink-50 border-pink-300"
                          : "bg-slate-50 border-slate-100 hover:border-pink-200 hover:bg-white"
                      }`}
                    >
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex items-start space-x-3">
                          <button
                            onClick={(e) => toggleTopicSelection(topic, e)}
                            className="mt-0.5 focus:outline-none flex-shrink-0"
                          >
                            {selectedTopics[topic] ? (
                              <CheckSquare className="w-4 h-4 text-plum-700" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-300 group-hover:text-pink-300 transition-colors" />
                            )}
                          </button>
                          <h3 className={`text-sm font-medium transition-colors leading-snug ${
                            selectedTopics[topic] ? "text-plum-900" : "text-slate-900 group-hover:text-plum-800"
                          }`}>
                            {topic}
                          </h3>
                        </div>
                      </div>
                      
                      <div className="mt-auto">
                        <div className="w-full h-1.5 bg-pink-50 rounded-full overflow-hidden mb-1.5">
                          <div 
                            className="h-full bg-plum-800 transition-all duration-300" 
                            style={{ width: `${Math.min(100, Math.max(0, attempted > 0 ? (attempted / 50) * 100 : 0))}%` }} 
                          />
                        </div>
                        {attempted > 0 ? (
                          <div className="text-[11px] text-slate-500 font-medium flex justify-between">
                            <span>{attempted} questions</span>
                            <span className="text-emerald-600 font-semibold">{accuracy}% accuracy</span>
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-400 font-medium">
                            Not started yet
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          );
        })}
        {Object.keys(filteredTopics).length === 0 && (
          <div className="text-center py-12 bg-white rounded-2xl border border-slate-200">
            <p className="text-slate-500 text-sm">No topics found matching "{searchQuery}"</p>
          </div>
        )}
      </div>

      {/* Sticky Bottom Bar for Selection */}
      {hasSelection && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 shadow-[0_-4px_20px_-10px_rgba(0,0,0,0.1)] p-4 z-40 animate-in slide-in-from-bottom-10">
          <div className="max-w-4xl mx-auto flex items-center justify-between px-2 sm:px-0">
            <div>
              <p className="text-sm font-bold text-plum-900">{selectedCount} Topic{selectedCount > 1 ? 's' : ''} Selected</p>
              <p className="text-xs text-slate-500">Combine topics for a comprehensive session</p>
            </div>
            <button
              onClick={handleStartCombinedSession}
              className="px-6 py-2.5 bg-plum-800 hover:bg-plum-900 text-white text-sm font-medium rounded-xl transition-colors flex items-center space-x-2"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start Session</span>
            </button>
          </div>
        </div>
      )}

      {/* Mode Selector Modal */}
      {isModalOpen && selectedTopic && (
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900 bg-opacity-50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md overflow-hidden shadow-xl animate-in slide-in-from-bottom-full sm:zoom-in-95 duration-300">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <div>
                <h3 className="text-xl font-serif text-plum-900 truncate">{selectedTopic.name}</h3>
                <p className="text-sm text-slate-500 mt-1">Configure your study session</p>
              </div>
            </div>
            
            <div className="p-6 space-y-6">
              <div>
                <p className="text-sm font-medium text-slate-900 mb-3">Study Mode</p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setStudyMode("tutor")}
                    className={`p-4 rounded-xl border text-left transition-colors ${
                      studyMode === "tutor"
                        ? "bg-pink-50 border-pink-200 text-plum-900"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <div className="font-semibold text-sm mb-1">Tutor Mode</div>
                    <div className="text-xs opacity-80">See explanations immediately after answering.</div>
                  </button>
                  <button
                    onClick={() => setStudyMode("test")}
                    className={`p-4 rounded-xl border text-left transition-colors ${
                      studyMode === "test"
                        ? "bg-pink-50 border-pink-200 text-plum-900"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <div className="font-semibold text-sm mb-1">Test Mode</div>
                    <div className="text-xs opacity-80">Answer all questions first, review at the end.</div>
                  </button>
                </div>
              </div>
              
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <p className="text-sm font-medium text-slate-900">Shuffle Questions</p>
                  <p className="text-xs text-slate-500">Randomize the order of questions</p>
                </div>
                <button
                  onClick={() => setShuffle(!shuffle)}
                  className={`w-12 h-6 rounded-full transition-colors relative ${
                    shuffle ? "bg-plum-700" : "bg-slate-300"
                  }`}
                >
                  <div className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${
                    shuffle ? "transform translate-x-6" : ""
                  }`} />
                </button>
              </div>
            </div>
            
            <div className="p-6 bg-slate-50 border-t border-slate-100 flex items-center justify-end space-x-3">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-3 sm:py-2 text-sm font-medium text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={startSession}
                className="px-6 py-3 sm:py-2 bg-plum-800 hover:bg-plum-900 text-white text-sm font-medium rounded-lg transition-colors flex items-center space-x-2"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Start Session</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Discard Session Confirmation Modal */}
      {sessionToDiscard && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900 bg-opacity-50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-xl animate-in zoom-in-95 duration-200">
            <div className="p-6">
              <div className="w-12 h-12 bg-red-50 text-red-600 rounded-full flex items-center justify-center mb-4 mx-auto">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-serif text-slate-900 text-center mb-2">Discard Session?</h3>
              <p className="text-slate-500 text-center text-sm">
                This action cannot be undone. Are you sure you want to discard this saved session?
              </p>
            </div>
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end space-x-3">
              <button
                onClick={() => setSessionToDiscard(null)}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDiscardSession}
                className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors"
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
