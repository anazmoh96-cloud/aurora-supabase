import { useState, useEffect } from "react";
import { collection, query, where, getDocs, doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import { Question } from "../types";
import { formatTopicSlug } from "../lib/topics";

// Fisher-Yates shuffle
function shuffleArray<T>(array: T[]): T[] {
  const newArr = [...array];
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
  }
  return newArr;
}

export interface MockExamConfig {
  category: "obstetrics" | "gynaecology" | "basics";
  topic?: string;
  questionCount: number | "all";
  timerSetting: number | "unlimited"; // in minutes
}

export function useMockExam(config: MockExamConfig) {
  const { user } = useAuth();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Session state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [isFinished, setIsFinished] = useState(false);
  const [startTime] = useState<number>(Date.now());
  const [timeTaken, setTimeTaken] = useState(0); // in seconds
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null); // in seconds

  // Flags
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(new Set());
  const [sessionId, setSessionId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch questions
        const cacheKey = `mockexam_questions_${config.category}_${config.topic || 'all'}`;
        const cached = sessionStorage.getItem(cacheKey);
        let loadedQuestions: Question[] = [];

        if (cached) {
          loadedQuestions = JSON.parse(cached);
        } else {
          const qRef = collection(db, "questions");
          let qQuery = query(qRef, where("qbankCategory", "==", config.category));
          
          if (config.topic) {
            qQuery = query(qRef, where("topicSlug", "==", formatTopicSlug(config.topic)));
          }

          const qSnap = await getDocs(qQuery);
          qSnap.forEach(doc => {
            loadedQuestions.push({ ...doc.data(), id: doc.id } as Question);
          });
          sessionStorage.setItem(cacheKey, JSON.stringify(loadedQuestions));
        }
        
        // Also get seen questions for this category
        const progressRef = doc(db, "users", user.uid, "mockExamProgress", config.category);
        const progressDoc = await getDoc(progressRef);
        let seenQuestionIds: string[] = [];
        if (progressDoc.exists()) {
          seenQuestionIds = progressDoc.data().seenQuestionIds || [];
        }

        // Shuffle with Fisher-Yates
        let shuffled = shuffleArray(loadedQuestions);

        // Deprioritize seen questions
        const unseen = shuffled.filter(q => !seenQuestionIds.includes(q.id));
        const seen = shuffled.filter(q => seenQuestionIds.includes(q.id));
        
        // Combine unseen first, then seen
        let finalQuestions = [...unseen, ...seen];

        // If all questions are seen, reset progress?
        // Prompt says: "If all questions in the category have been seen, reset seenQuestionIds and start fresh"
        if (unseen.length === 0 && finalQuestions.length > 0 && !config.topic) {
          seenQuestionIds = [];
          // we'll update this to DB when they submit, or we can just leave it to be updated.
          // Since unseen is 0, we just shuffle the full set
          finalQuestions = shuffleArray(loadedQuestions);
        }

        // Slice to requested count
        if (config.questionCount !== "all") {
          finalQuestions = finalQuestions.slice(0, config.questionCount);
        }

        setQuestions(finalQuestions);

        // Initialize Timer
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

  // Timer effect
  useEffect(() => {
    if (timeRemaining === null || isFinished || loading) return;

    if (timeRemaining <= 0) {
      submitExam(); // Auto-submit when timer reaches zero
      return;
    }

    const interval = setInterval(() => {
      setTimeRemaining(prev => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [timeRemaining, isFinished, loading]);

  const toggleFlag = (questionId: string) => {
    setFlaggedIds(prev => {
      const next = new Set(prev);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  };

  const answerQuestion = (index: number) => {
    const currentQ = questions[currentIndex];
    if (currentQ) {
      setAnswers(prev => ({ ...prev, [currentQ.id]: index }));
    }
  };

  const nextQuestion = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  };
  
  const prevQuestion = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };
  
  const jumpToQuestion = (index: number) => {
    if (index >= 0 && index < questions.length) {
      setCurrentIndex(index);
    }
  };

  const submitExam = async () => {
    if (!user || questions.length === 0 || isFinished) return;
    setIsFinished(true);
    
    // Calculate final time taken
    const elapsedSeconds = config.timerSetting !== "unlimited" && timeRemaining !== null
      ? (config.timerSetting * 60) - timeRemaining
      : Math.round((Date.now() - startTime) / 1000);
      
    setTimeTaken(elapsedSeconds);

    let correct = 0;
    let wrong = 0;
    const questionsForDb = questions.map(q => {
      const userAnswer = answers[q.id];
      const letter = userAnswer !== undefined ? String.fromCharCode(65 + userAnswer) : undefined;
      const isCorrect = userAnswer !== undefined && ((q as any).correctAnswer 
        ? (q as any).correctAnswer === letter 
        : (q as any).correctOptionIndex === userAnswer);
        
      if (userAnswer !== undefined) {
        if (isCorrect) correct++;
        else wrong++;
      }
      
      return {
        questionId: q.id,
        stem: q.text,
        options: q.options,
        correctAnswer: (q as any).correctAnswer || (q as any).correctOptionIndex,
        userAnswer: userAnswer !== undefined ? userAnswer : null,
        explanation: q.explanation || "",
        flagged: flaggedIds.has(q.id)
      };
    });

    const accuracy = correct + wrong > 0 ? Math.round((correct / (correct + wrong)) * 100) : 0;

    try {
      // Write session
      const sessionRef = doc(collection(db, "users", user.uid, "mockExamSessions"));
      const newSessionId = sessionRef.id;
      
      await setDoc(sessionRef, {
        category: config.category,
        subtopic: config.topic || null,
        totalQuestions: questions.length,
        correct,
        wrong,
        accuracy,
        timeTaken: elapsedSeconds,
        date: serverTimestamp(),
        questions: questionsForDb
      });
      
      setSessionId(newSessionId);

      // Update seen questions
      const progressRef = doc(db, "users", user.uid, "mockExamProgress", config.category);
      const progressDoc = await getDoc(progressRef);
      let seenQuestionIds: string[] = [];
      if (progressDoc.exists()) {
        seenQuestionIds = progressDoc.data().seenQuestionIds || [];
      }
      
      // Add newly seen questions
      const newSeen = new Set([...seenQuestionIds, ...questions.map(q => q.id)]);
      
      await setDoc(progressRef, {
        seenQuestionIds: Array.from(newSeen)
      }, { merge: true });

    } catch (err) {
      console.error("Error saving mock exam session", err);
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
    prevQuestion,
    jumpToQuestion,
    isFinished,
    submitExam,
    timeTaken,
    timeRemaining,
    flaggedIds,
    toggleFlag,
    sessionId
  };
}
