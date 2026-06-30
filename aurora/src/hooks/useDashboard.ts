import { useState, useEffect } from "react";
import { collection, query, getDocs, orderBy, limit } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import { TopicProgress } from "../types";

export function useDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    questionsAttempted: 0,
    accuracy: 0,
    topicsCovered: 0
  });
  const [recentActivity, setRecentActivity] = useState<TopicProgress[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const fetchDashboardData = async () => {
      try {
        const progressRef = collection(db, "users", user.uid, "progress");
        const progressSnap = await getDocs(progressRef);
        
        let totalAttempted = 0;
        let totalCorrect = 0;
        let topicsCoveredCount = 0;
        
        const allProgress: TopicProgress[] = [];

        progressSnap.forEach((doc) => {
          const data = doc.data() as TopicProgress;
          if (data.attempted > 0) {
            totalAttempted += data.attempted;
            totalCorrect += data.correct;
            topicsCoveredCount += 1;
            allProgress.push({ ...data, id: doc.id });
          }
        });

        const accuracy = totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0;

        setStats({
          questionsAttempted: totalAttempted,
          accuracy,
          topicsCovered: topicsCoveredCount
        });

        // Sort by lastAttempted descending and take top 5
        allProgress.sort((a, b) => new Date(b.lastAttempted).getTime() - new Date(a.lastAttempted).getTime());
        setRecentActivity(allProgress.slice(0, 5));
        
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user]);

  return { stats, recentActivity, loading };
}
