export type UserRole = "user" | "admin";
export type SubscriptionStatus = "inactive" | "pending" | "active";

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  dob?: string;
  phoneNumber?: string;
  examDate?: string;
  isAdmin: boolean;
  role: UserRole; // keeping role as fallback or mapped to isAdmin
  subscriptionStatus: SubscriptionStatus;
  subscriptionExpiry?: string | null;
  subscription_expires_at?: any; // Firestore Timestamp
  createdAt: string;
}

export interface TopicProgress {
  id: string;
  topicName: string;
  attempted: number;
  correct: number;
  lastAttempted: string;
}

export interface Question {
  id: string;
  subject: string;
  topic: string;
  text: string;
  options: string[];
  correctAnswer: "A" | "B" | "C" | "D";
  explanation: string;
  createdAt: string;
}

export interface ExamAttempt {
  id: string;
  userId: string;
  mode: "study" | "mock";
  score: number;
  totalQuestions: number;
  startedAt: string;
  completedAt: string;
  answers: Record<string, number>; // questionId -> selectedOptionIndex
}
