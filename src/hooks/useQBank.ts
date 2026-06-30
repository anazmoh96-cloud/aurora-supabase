import { useState, useEffect } from "react";
import { supabase } from "../supabase";
import { useAuth } from "../contexts/AuthContext";
import { Question, TopicProgress } from "../types";

function shuffleArray<T>(array: T[]): T[] {
  const newArr = [...array];
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
  }
  return newArr;
}

function normalizeQuestion(q: any): Question {
  return {
    ...q,
    qbankCategory: q.qbank_category,
    topicSlug: q.topic_slug,
    correctAnswer: q.correct_answer,
    createdAt: q.created_at,
  };
}

export function useQBank(topicSlug: string, shuffle: boolean) {
  const { user } = useAuth();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [isFinished, setIsFinished] = useState(false);
  const [startTime] = useState<number>(Date.now());
  const [timeTaken, setTimeTaken] = useState(0);

  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!user) return;

    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);

        const cacheKey = `qbank_questions_${topicSlug}`;
        const cached = sessionStorage.getItem(cacheKey);
        let loadedQuestions: Question[] = [];

        if (cached) {
          loadedQuestions = JSON.parse(cached);
        } else {
          const slugs = topicSlug.split(",").map((s) => s.trim()).filter(Boolean);
          if (slugs.length > 0) {
            const { data, error: qError } = await supabase
              .from("questions")
              .select("*")
              .in("topic_slug", slugs);
            if (qError) throw qError;
            loadedQuestions = (data || []).map(normalizeQuestion);
            sessionStorage.setItem(cacheKey, JSON.stringify(loadedQuestions));
          }
        }

        if (shuffle) loadedQuestions = shuffleArray(loadedQuestions);
        setQuestions(loadedQuestions);

        // Load bookmarks
        const { data: bData } = await supabase
          .from("bookmarks")
          .select("question_id")
          .eq("user_id", user.id);
        setBookmarkedIds(new Set((bData || []).map((b) => b.question_id)));

        // Load flags
        const { data: fData } = await supabase
          .from("flags")
          .select("question_id")
          .eq("user_id", user.id);
        setFlaggedIds(new Set((fData || []).map((f) => f.question_id)));
      } catch (err: any) {
        console.error("Error loading QBank data:", err);
        setError(err.message || "Failed to load questions");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [user, topicSlug, shuffle]);

  const toggleBookmark = async (questionId: string) => {
    if (!user) return;
    const isBookmarked = bookmarkedIds.has(questionId);
    const newSet = new Set(bookmarkedIds);
    try {
      if (isBookmarked) {
        newSet.delete(questionId);
        await supabase.from("bookmarks").delete().eq("user_id", user.id).eq("question_id", questionId);
      } else {
        newSet.add(questionId);
        await supabase.from("bookmarks").insert({ user_id: user.id, question_id: questionId });
      }
      setBookmarkedIds(newSet);
    } catch (err) {
      console.error("Error toggling bookmark", err);
    }
  };

  const toggleFlag = async (questionId: string) => {
    if (!user) return;
    const isFlagged = flaggedIds.has(questionId);
    const newSet = new Set(flaggedIds);
    try {
      if (isFlagged) {
        newSet.delete(questionId);
        await supabase.from("flags").delete().eq("user_id", user.id).eq("question_id", questionId);
      } else {
        newSet.add(questionId);
        await supabase.from("flags").insert({ user_id: user.id, question_id: questionId });
      }
      setFlaggedIds(newSet);
    } catch (err) {
      console.error("Error toggling flag", err);
    }
  };

  const answerQuestion = (index: number) => {
    const currentQ = questions[currentIndex];
    if (currentQ) {
      setAnswers((prev) => ({ ...prev, [currentQ.id]: index }));
    }
  };

  const nextQuestion = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      finishSession();
    }
  };

  const finishSession = async () => {
    if (!user || questions.length === 0) return;
    setIsFinished(true);
    setTimeTaken(Math.round((Date.now() - startTime) / 1000));

    try {
      const topicStats: Record<string, { attempted: number; correct: number; topicName: string }> = {};

      questions.forEach((q) => {
        if (answers[q.id] !== undefined) {
          const slug = q.topic_slug || q.topicSlug || q.topic.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
          if (!topicStats[slug]) {
            topicStats[slug] = { attempted: 0, correct: 0, topicName: q.topic };
          }
          topicStats[slug].attempted++;
          const letter = String.fromCharCode(65 + answers[q.id]);
          const correctAns = q.correct_answer || q.correctAnswer;
          if (correctAns === letter) topicStats[slug].correct++;
        }
      });

      for (const [slug, stats] of Object.entries(topicStats)) {
        const { data: existing } = await supabase
          .from("topic_progress")
          .select("*")
          .eq("user_id", user.id)
          .eq("topic_slug", slug)
          .single();

        const newAttempted = stats.attempted + (existing?.attempted || 0);
        const newCorrect = stats.correct + (existing?.correct || 0);

        await supabase.from("topic_progress").upsert({
          user_id: user.id,
          topic_slug: slug,
          topic_name: stats.topicName,
          attempted: newAttempted,
          correct: newCorrect,
          last_attempted: new Date().toISOString(),
        }, { onConflict: "user_id,topic_slug" });
      }

      await supabase.from("ongoing_sessions").delete().eq("user_id", user.id).eq("topic_slug", topicSlug);
    } catch (err) {
      console.error("Error saving progress", err);
    }
  };

  return {
    questions,
    loading,
    error,
    currentIndex,
    currentQuestion: questions[currentIndex],
    answers,
    answerQuestion,
    nextQuestion,
    isFinished,
    finishSession,
    timeTaken,
    bookmarkedIds,
    toggleBookmark,
    flaggedIds,
    toggleFlag,
    restoreSession: (session: any) => {
      if (session.questionIds && questions.length > 0) {
        const sorted = session.questionIds.map((id: string) => questions.find((q) => q.id === id)).filter(Boolean);
        if (sorted.length > 0) setQuestions(sorted);
      }
      if (session.currentIndex !== undefined) setCurrentIndex(session.currentIndex);
      if (session.answers) setAnswers(session.answers);
      if (session.flagged) setFlaggedIds(new Set(session.flagged));
    },
  };
}
