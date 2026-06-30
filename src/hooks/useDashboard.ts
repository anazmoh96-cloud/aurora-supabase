import { useState, useEffect } from "react";
import { supabase } from "../supabase";
import { useAuth } from "../contexts/AuthContext";
import { TopicProgress } from "../types";

export function useDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    questionsAttempted: 0,
    accuracy: 0,
    topicsCovered: 0,
  });
  const [recentActivity, setRecentActivity] = useState<TopicProgress[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const fetchDashboardData = async () => {
      try {
        const { data, error } = await supabase
          .from("topic_progress")
          .select("*")
          .eq("user_id", user.id)
          .gt("attempted", 0);

        if (error) throw error;

        let totalAttempted = 0;
        let totalCorrect = 0;

        (data || []).forEach((row) => {
          totalAttempted += row.attempted;
          totalCorrect += row.correct;
        });

        const accuracy =
          totalAttempted > 0
            ? Math.round((totalCorrect / totalAttempted) * 100)
            : 0;

        setStats({
          questionsAttempted: totalAttempted,
          accuracy,
          topicsCovered: (data || []).length,
        });

        const sorted = [...(data || [])].sort(
          (a, b) =>
            new Date(b.last_attempted).getTime() -
            new Date(a.last_attempted).getTime()
        );

        setRecentActivity(
          sorted.slice(0, 5).map((row) => ({
            id: row.id,
            topic_name: row.topic_name,
            topicName: row.topic_name,
            attempted: row.attempted,
            correct: row.correct,
            last_attempted: row.last_attempted,
            lastAttempted: row.last_attempted,
          }))
        );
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
