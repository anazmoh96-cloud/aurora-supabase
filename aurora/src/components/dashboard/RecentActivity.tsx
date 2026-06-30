import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { TopicProgress } from "../../types";
import { Clock, ChevronRight, BookOpen } from "lucide-react";

interface RecentActivityProps {
  recentActivity: TopicProgress[];
}

export default function RecentActivity({ recentActivity }: RecentActivityProps) {
  const navigate = useNavigate();
  
  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    const today = new Date();
    const isToday = date.getDate() === today.getDate() && date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear();
    
    if (isToday) {
      return `Today at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex flex-col h-full">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold text-slate-900">Recent Activity</h3>
        <Link to="/study" className="text-xs font-medium text-plum-700 hover:text-plum-800 transition-colors">
          View All Topics
        </Link>
      </div>

      <div className="flex-1">
        {recentActivity.length > 0 ? (
          <div className="space-y-4">
            {recentActivity.map((activity) => {
              const accuracy = activity.attempted > 0 ? Math.round((activity.correct / activity.attempted) * 100) : 0;
              
              return (
                <div key={activity.id} className="flex items-center justify-between group">
                  <div className="flex items-start space-x-3">
                    <div className="mt-1 w-8 h-8 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center flex-shrink-0">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900 line-clamp-1">{activity.topicName}</p>
                      <div className="flex items-center space-x-2 mt-0.5">
                        <p className="text-[11px] text-slate-500">{formatDate(activity.lastAttempted)}</p>
                        <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                        <p className="text-[11px] font-medium text-plum-700">{activity.attempted} questions</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3 pl-4">
                    <div className="text-right">
                      <p className="text-xs font-bold text-slate-700">{accuracy}%</p>
                      <p className="text-[10px] text-slate-400 uppercase tracking-wider">Score</p>
                    </div>
                    <Link to={`/study/${activity.id}`} className="w-6 h-6 rounded-full bg-slate-50 text-slate-400 flex items-center justify-center hover:bg-plum-50 hover:text-plum-700 transition-colors">
                      <ChevronRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full py-8 text-center">
            <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center mb-3">
              <BookOpen className="w-5 h-5 text-slate-300" />
            </div>
            <p className="text-sm font-medium text-slate-900 mb-1">No activity yet</p>
            <p className="text-xs text-slate-500 max-w-[200px] mb-4">
              You haven't started studying yet. Jump into Study Mode to begin.
            </p>
            <button 
              onClick={() => navigate('/study')}
              className="inline-flex items-center justify-center px-4 py-2 bg-plum-50 hover:bg-plum-100 text-plum-800 text-xs font-medium rounded-lg transition-colors"
            >
              Go to Study Mode
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
