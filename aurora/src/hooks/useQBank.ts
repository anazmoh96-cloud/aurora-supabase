import { useState, useEffect } from "react";
import { collection, query, where, getDocs, doc, setDoc, getDoc, serverTimestamp, deleteDoc } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import { Question, TopicProgress } from "../types";

// Fisher-Yates shuffle
function shuffleArray<T>(array: T[]): T[] {
  const newArr = [...array];
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
  }
  return newArr;
}

export function useQBank(topicSlug: string, shuffle: boolean) {
  const { user } = useAuth();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Session state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [isFinished, setIsFinished] = useState(false);
  const [startTime] = useState<number>(Date.now());
  const [timeTaken, setTimeTaken] = useState(0);

  // Bookmarks and flags
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(new Set());

  // Load questions and user marks
  useEffect(() => {
    if (!user) return;

    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch questions for topic
        const cacheKey = `qbank_questions_${topicSlug}`;
        const cached = sessionStorage.getItem(cacheKey);
        let loadedQuestions: Question[] = [];

        if (cached) {
          loadedQuestions = JSON.parse(cached);
        } else {
          const qRef = collection(db, "questions");
          const slugs = topicSlug.split(',').map(s => s.trim()).filter(s => s);
          
          if (slugs.length > 0) {
            const chunkSize = 30;
            const chunks = [];
            for (let i = 0; i < slugs.length; i += chunkSize) {
              chunks.push(slugs.slice(i, i + chunkSize));
            }

            const snaps = await Promise.all(
              chunks.map(chunk => getDocs(query(qRef, where("topicSlug", "in", chunk))))
            );

            snaps.forEach(snap => {
              snap.forEach(doc => {
                loadedQuestions.push({ ...doc.data(), id: doc.id } as Question);
              });
            });
            
            sessionStorage.setItem(cacheKey, JSON.stringify(loadedQuestions));
          }
        }


        if (shuffle) {
          loadedQuestions = shuffleArray(loadedQuestions);
        }
        setQuestions(loadedQuestions);

        // Load bookmarks and flags
        const bSnap = await getDocs(collection(db, "users", user.uid, "bookmarks"));
        const fSnap = await getDocs(collection(db, "users", user.uid, "flags"));
        
        const bSet = new Set<string>();
        bSnap.forEach(doc => bSet.add(doc.id));
        setBookmarkedIds(bSet);

        const fSet = new Set<string>();
        fSnap.forEach(doc => fSet.add(doc.id));
        setFlaggedIds(fSet);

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
    const docRef = doc(db, "users", user.uid, "bookmarks", questionId);

    try {
      if (isBookmarked) {
        newSet.delete(questionId);
        await deleteDoc(docRef);
      } else {
        newSet.add(questionId);
        await setDoc(docRef, { addedAt: serverTimestamp() });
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
    const docRef = doc(db, "users", user.uid, "flags", questionId);

    try {
      if (isFlagged) {
        newSet.delete(questionId);
        await deleteDoc(docRef);
      } else {
        newSet.add(questionId);
        await setDoc(docRef, { addedAt: serverTimestamp() });
      }
      setFlaggedIds(newSet);
    } catch (err) {
      console.error("Error toggling flag", err);
    }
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
    } else {
      finishSession();
    }
  };
  
  const finishSession = async () => {
    if (!user || questions.length === 0) return;
    setIsFinished(true);
    setTimeTaken(Math.round((Date.now() - startTime) / 1000));
    
    try {
      // Calculate score for this session per topic
      const topicStats: Record<string, { attempted: number, correct: number, topicName: string }> = {};
      
      questions.forEach(q => {
        if (answers[q.id] !== undefined) {
          // get a slug for the topic
          const slug = q.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
          if (!topicStats[slug]) {
            topicStats[slug] = { attempted: 0, correct: 0, topicName: q.topic };
          }
          topicStats[slug].attempted++;
          const letter = String.fromCharCode(65 + answers[q.id]);
          const isCorrect = (q as any).correctAnswer 
            ? (q as any).correctAnswer === letter 
            : (q as any).correctOptionIndex === answers[q.id];
          if (isCorrect) {
            topicStats[slug].correct++;
          }
        }
      });
      
      if (Object.keys(topicStats).length === 0) return;

      for (const [slug, stats] of Object.entries(topicStats)) {
        const progressRef = doc(db, "users", user.uid, "progress", slug);
        const progressDoc = await getDoc(progressRef);
        
        let newAttempted = stats.attempted;
        let newCorrect = stats.correct;
        
        if (progressDoc.exists()) {
          const data = progressDoc.data() as TopicProgress;
          newAttempted += (data.attempted || 0);
          newCorrect += (data.correct || 0);
        }
        
        await setDoc(progressRef, {
          topicName: stats.topicName,
          attempted: newAttempted,
          correct: newCorrect,
          lastAttempted: new Date().toISOString()
        }, { merge: true });
      }

      // If finished, remove any saved ongoing session
      try {
        await deleteDoc(doc(db, "users", user.uid, "ongoingSessions", topicSlug));
      } catch (err) {
        // ignore
      }
      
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
        const sortedQuestions = session.questionIds.map((id: string) => questions.find(q => q.id === id)).filter(Boolean);
        if (sortedQuestions.length > 0) {
          setQuestions(sortedQuestions);
        }
      }
      if (session.currentIndex !== undefined) setCurrentIndex(session.currentIndex);
      if (session.answers) setAnswers(session.answers);
      if (session.flagged) setFlaggedIds(new Set(session.flagged));
    }
  };
}
