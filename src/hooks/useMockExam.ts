import { useState, useEffect } from "react";
import { supabase } from "../supabase";
import { useAuth } from "../contexts/AuthContext";
import { Question } from "../types";
import { formatTopicSlug } from "../lib/topics";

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

export interface MockExamConfig {
  category: "obstetrics" | "gynaecology" | "basics";
  topic?: string;
  questionCount: number | "all";
  timerSetting: number | "unlimited";
}

export function useMockExam(config: MockExamConfig) {
  const { user } = useAuth();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [isFinished, setIsFinished] = useState(false);
  const [startTime] = useState<number>(Date.now());
  const [timeTaken, setTimeTaken] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(new Set());
  const [sessionId, setSessionId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);

        const cacheKey = `mockexam_questions_${config.category}_${config.topic || "all"}`;
        const cached = sessionStorage.getItem(cacheKey);
        let loadedQuestions: Question[] = [];

        if (cached) {
          loadedQuestions = JSON.parse(cached);
        } else {
          let query = supabase.from("questions").select("*").eq("qbank_category", config.category);
          if (config.topic) {
            query = query.eq("topic_slug", formatTopicSlug(config.topic));
          }
          const { data, error: qError } = await query;
          if (qError) throw qError;
          loadedQuestions = (data || []).map(normalizeQuestion);
          sessionStorage.setItem(cacheKey, JSON.stringify(loadedQuestions));
        }

        // Get seen questions
        const { data: progressData } = await supabase
          .from("mock_exam_progress")
          .select("seen_question_ids")
          .eq("user_id", user.id)
          .eq("category", config.category)
          .single();

        const seenQuestionIds: string[] = progressData?.seen_question_ids || [];

        let shuffled = shuffleArray(loadedQuestions);
        const unseen = shuffled.filter((q) => !seenQuestionIds.includes(q.id));
        const seen = shuffled.filter((q) => seenQuestionIds.includes(q.id));
        let finalQuestions = [...unseen, ...seen];

        if (unseen.length === 0 && finalQuestions.length > 0 && !config.topic) {
          finalQuestions = shuffleArray(loadedQuestions);
        }

        if (config.questionCount !== "all") {
          finalQuestions = finalQuestions.slice(0, config.questionCount);
        }

        setQuestions(finalQuestions);

        if (config.timerSetting !== "unlimited") {
          setTimeRemaining(config.timerSetting * 60);
        }
      } catch (err: any) {
        console.error("Error loading Mock Exam data:", err);
        setError(err.message || "Failed to load exam questions");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [user, config.category, config.topic, config.questionCount, config.timerSetting]);

  useEffect(() => {
    if (timeRemaining === null || isFinished || loading) return;
    if (timeRemaining <= 0) { submitExam(); return; }
    const interval = setInterval(() => {
      setTimeRemaining((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [timeRemaining, isFinished, loading]);

  const toggleFlag = (questionId: string) => {
    setFlaggedIds((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  };

  const answerQuestion = (index: number) => {
    const currentQ = questions[currentIndex];
    if (currentQ) setAnswers((prev) => ({ ...prev, [currentQ.id]: index }));
  };

  const nextQuestion = () => {
    if (currentIndex < questions.length - 1) setCurrentIndex((prev) => prev + 1);
  };

  const prevQuestion = () => {
    if (currentIndex > 0) setCurrentIndex((prev) => prev - 1);
  };

  const jumpToQuestion = (index: number) => {
    if (index >= 0 && index < questions.length) setCurrentIndex(index);
  };

  const submitExam = async () => {
    if (!user || questions.length === 0 || isFinished) return;
    setIsFinished(true);

    const elapsedSeconds =
      config.timerSetting !== "unlimited" && timeRemaining !== null
        ? config.timerSetting * 60 - timeRemaining
        : Math.round((Date.now() - startTime) / 1000);

    setTimeTaken(elapsedSeconds);

    let correct = 0;
    let wrong = 0;

    const questionsForDb = questions.map((q) => {
      const userAnswer = answers[q.id];
      const letter = userAnswer !== undefined ? String.fromCharCode(65 + userAnswer) : undefined;
      const correctAns = q.correct_answer || q.correctAnswer;
      const isCorrect = userAnswer !== undefined && correctAns === letter;
      if (userAnswer !== undefined) { if (isCorrect) correct++; else wrong++; }
      return {
        question_id: q.id,
        stem: q.text,
        options: q.options,
        correct_answer: correctAns,
        user_answer: userAnswer !== undefined ? userAnswer : null,
        explanation: q.explanation || "",
        flagged: flaggedIds.has(q.id),
      };
    });

    const accuracy = correct + wrong > 0 ? Math.round((correct / (correct + wrong)) * 100) : 0;

    try {
      const { data: sessionData, error: sessionError } = await supabase
        .from("mock_exam_sessions")
        .insert({
          user_id: user.id,
          category: config.category,
          subtopic: config.topic || null,
          total_questions: questions.length,
          correct,
          wrong,
          accuracy,
          time_taken: elapsedSeconds,
          questions: questionsForDb,
        })
        .select("id")
        .single();

      if (sessionError) throw sessionError;
      setSessionId(sessionData.id);

      // Update seen questions
      const { data: progressData } = await supabase
        .from("mock_exam_progress")
        .select("seen_question_ids")
        .eq("user_id", user.id)
        .eq("category", config.category)
        .single();

      const existing = progressData?.seen_question_ids || [];
      const newSeen = Array.from(new Set([...existing, ...questions.map((q) => q.id)]));

      await supabase.from("mock_exam_progress").upsert({
        user_id: user.id,
        category: config.category,
        seen_question_ids: newSeen,
      }, { onConflict: "user_id,category" });

    } catch (err) {
      console.error("Error saving mock exam session", err);
    }
  };

  return {
    questions, loading, error, currentIndex,
    currentQuestion: questions[currentIndex],
    answers, answerQuestion, nextQuestion, prevQuestion,
    jumpToQuestion, isFinished, submitExam, timeTaken,
    timeRemaining, flaggedIds, toggleFlag, sessionId,
  };
}
