import React, { useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase";
import toast from "react-hot-toast";

export default function WelcomeBanner() {
  const { user, profile, refreshProfile } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [examDateInput, setExamDateInput] = useState(profile?.examDate || "");
  const [isSaving, setIsSaving] = useState(false);
  
  // Calculate days to exam
  const examDateStr = profile?.examDate;
  let daysUntilExam: number | null = null;
  
  if (examDateStr) {
    const examDate = new Date(examDateStr);
    const today = new Date();
    // Reset time portions for accurate day calc
    examDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    
    if (examDate >= today) {
      const diffTime = Math.abs(examDate.getTime() - today.getTime());
      daysUntilExam = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    } else {
      // Date is in the past
      daysUntilExam = -1;
    }
  }

  const handleSaveDate = async () => {
    if (!user) return;
    setIsSaving(true);
    try {
      await updateDoc(doc(db, "users", user.uid), {
        examDate: examDateInput
      });
      await refreshProfile();
      toast.success("Exam date saved!");
      setIsModalOpen(false);
    } catch (error) {
      console.error("Error saving exam date:", error);
      toast.error("Failed to save exam date");
    } finally {
      setIsSaving(false);
    }
  };

  const openModal = () => {
    setExamDateInput(profile?.examDate || "");
    setIsModalOpen(true);
  };

  return (
    <>
      <div className="w-full bg-gradient-to-r from-plum-900 to-plum-700 rounded-2xl p-8 text-white shadow-sm mb-8 relative overflow-hidden">
        {/* Decorative abstract shapes */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-white opacity-5 blur-3xl"></div>
        <div className="absolute bottom-0 right-32 -mb-16 w-48 h-48 rounded-full bg-pink-300 opacity-10 blur-2xl"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between">
          <div>
            <h2 className="text-3xl font-serif mb-2">Welcome back, Dr. {profile?.fullName?.split(' ')[0] || 'User'}</h2>
            <p className="text-plum-100 max-w-lg text-sm leading-relaxed">
              Ready to continue your MRCOG preparation? Review your stats below or jump right into your next study session.
            </p>
          </div>
          
          <div className="mt-6 md:mt-0 bg-white shadow-md rounded-xl p-5 min-w-[200px] text-center">
            {daysUntilExam !== null && daysUntilExam >= 0 ? (
              <>
                <p className="text-xs text-plum-900 uppercase tracking-wider mb-1 font-medium">Countdown</p>
                <div className="flex items-baseline justify-center space-x-1 text-plum-900 mb-1">
                  <span className="text-4xl font-bold">{daysUntilExam}</span>
                  <span className="text-sm">days left</span>
                </div>
                {profile?.examDate && (
                  <p className="text-[11px] text-plum-800 font-medium mb-2">
                    {new Date(profile.examDate).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}
                  </p>
                )}
                <button 
                  onClick={openModal}
                  className="text-[10px] uppercase tracking-wider text-plum-900 hover:text-plum-700 transition-colors"
                >
                  Change date
                </button>
              </>
            ) : daysUntilExam === -1 ? (
              <div className="flex flex-col items-center justify-center h-full">
                <p className="text-sm text-plum-900 font-medium mb-1">Exam date passed</p>
                {profile?.examDate && (
                  <p className="text-[11px] text-plum-800 mb-2">
                    {new Date(profile.examDate).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}
                  </p>
                )}
                <button 
                  onClick={openModal}
                  className="text-xs bg-plum-900 text-white px-3 py-1.5 rounded-full font-medium hover:bg-plum-800 transition-colors shadow-sm"
                >
                  Update exam date
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full">
                <p className="text-sm text-plum-900 font-medium mb-2">No exam date set</p>
                <button 
                  onClick={openModal}
                  className="text-xs bg-plum-900 text-white px-3 py-1.5 rounded-full font-medium hover:bg-plum-800 transition-colors shadow-sm"
                >
                  Set your exam date
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6">
              <h3 className="text-xl font-serif text-slate-900 mb-2">Set Exam Date</h3>
              <p className="text-sm text-slate-500 mb-6">Enter your upcoming MRCOG exam date to start the countdown.</p>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Exam Date</label>
                  <input 
                    type="date" 
                    value={examDateInput}
                    onChange={(e) => setExamDateInput(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-lg outline-none focus:border-plum-400 text-slate-800"
                  />
                </div>
                
                <div className="flex space-x-3 pt-2">
                  <button 
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 px-4 py-2 bg-slate-100 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleSaveDate}
                    disabled={isSaving || !examDateInput}
                    className="flex-1 px-4 py-2 bg-[#883B65] text-white rounded-lg text-sm font-medium hover:bg-plum-900 transition-colors disabled:opacity-50"
                  >
                    {isSaving ? "Saving..." : "Save"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
