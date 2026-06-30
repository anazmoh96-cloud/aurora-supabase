import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { STUDY_TOPICS } from "../lib/topics";
import { Clock, CheckSquare, Target, Settings, Play } from "lucide-react";

export default function MockExamLanding() {
  const navigate = useNavigate();

  const [selectedCategory, setSelectedCategory] = useState<"Obstetrics" | "Gynaecology" | "Basics" | null>(null);
  const [selectedSubtopic, setSelectedSubtopic] = useState<string>("all");
  const [questionCount, setQuestionCount] = useState<number | "all">(50);
  const [timerSetting, setTimerSetting] = useState<number | "unlimited">(60); // minutes

  const examPresets = [
    { id: "Obstetrics", title: "Obstetrics QBank", description: "Comprehensive obstetrics exam" },
    { id: "Gynaecology", title: "Gynaecology QBank", description: "Comprehensive gynaecology exam" },
    { id: "Basics", title: "Basics QBank", description: "Core medical sciences exam" }
  ];

  const handleStartExam = (category: string) => {
    // Save config to sessionStorage
    const config = {
      category: category.toLowerCase(),
      topic: selectedSubtopic !== "all" ? selectedSubtopic : undefined,
      questionCount,
      timerSetting
    };
    sessionStorage.setItem("mockExamConfig", JSON.stringify(config));
    navigate("/mock-exam/session");
  };

  return (
    <div className="animate-in fade-in duration-500 w-full max-w-5xl mx-auto pb-24">
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-serif text-plum-800 tracking-tight">Mock Exams</h1>
          <p className="text-slate-500 mt-2">Test your knowledge under timed exam conditions.</p>
        </div>
        <button 
          onClick={() => navigate("/mock-exam/history")}
          className="bg-white border border-slate-200 text-plum-800 hover:bg-slate-50 px-4 py-2 rounded-xl text-sm font-medium transition-colors"
        >
          View Exam History
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {examPresets.map((preset) => {
          const category = preset.id as keyof typeof STUDY_TOPICS;
          const subtopics = STUDY_TOPICS[category] || [];
          
          return (
            <div key={preset.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col hover:border-pink-200 transition-colors group relative overflow-hidden">
              <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                <Target className="w-24 h-24 text-plum-800" />
              </div>
              
              <div className="relative z-10 flex-1">
                <div className="flex items-center space-x-3 mb-2">
                  <div className="w-10 h-10 rounded-full bg-pink-50 flex items-center justify-center text-plum-700">
                    <CheckSquare className="w-5 h-5" />
                  </div>
                  <h2 className="text-xl font-serif text-plum-900">{preset.title}</h2>
                </div>
                <p className="text-sm text-slate-500 mb-6">{preset.description}</p>

                <div className="space-y-4 mb-8">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">Subtopic</label>
                    <select 
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-sm text-slate-700 focus:ring-2 focus:ring-pink-400 focus:border-transparent transition-all outline-none"
                      onChange={(e) => {
                        setSelectedCategory(category);
                        setSelectedSubtopic(e.target.value);
                      }}
                    >
                      <option value="all">All Topics (Mixed)</option>
                      {subtopics.map(topic => (
                        <option key={topic} value={topic}>{topic}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">Questions</label>
                      <select 
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-sm text-slate-700 focus:ring-2 focus:ring-pink-400 outline-none"
                        onChange={(e) => {
                          setSelectedCategory(category);
                          const val = e.target.value;
                          setQuestionCount(val === "all" ? "all" : parseInt(val));
                        }}
                        defaultValue="50"
                      >
                        <option value="10">10 Questions</option>
                        <option value="20">20 Questions</option>
                        <option value="30">30 Questions</option>
                        <option value="50">50 Questions</option>
                        <option value="all">All Available</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">Timer</label>
                      <select 
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-sm text-slate-700 focus:ring-2 focus:ring-pink-400 outline-none"
                        onChange={(e) => {
                          setSelectedCategory(category);
                          const val = e.target.value;
                          setTimerSetting(val === "unlimited" ? "unlimited" : parseInt(val));
                        }}
                        defaultValue="60"
                      >
                        <option value="30">30 min</option>
                        <option value="60">1 hour</option>
                        <option value="120">2 hours</option>
                        <option value="unlimited">Unlimited</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              <button
                onClick={() => handleStartExam(category)}
                className="relative z-10 w-full flex items-center justify-center space-x-2 bg-plum-800 text-white rounded-xl py-3 font-medium hover:bg-plum-900 transition-colors shadow-sm"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Start Exam</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
