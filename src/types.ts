export type UserRole = "user" | "admin";
export type SubscriptionStatus = "inactive" | "pending" | "active";

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  dob?: string;
  phone_number?: string;
  exam_date?: string;
  is_admin: boolean;
  role: UserRole;
  subscription_status: SubscriptionStatus;
  subscription_expires_at?: string | null;
  created_at: string;
  // Legacy aliases used in components
  fullName?: string;
  phoneNumber?: string;
  examDate?: string;
  subscriptionStatus?: SubscriptionStatus;
  subscriptionExpiry?: string | null;
  isAdmin?: boolean;
  createdAt?: string;
}

export interface TopicProgress {
  id: string;
  topic_name: string;
  attempted: number;
  correct: number;
  last_attempted: string;
  // legacy aliases
  topicName?: string;
  lastAttempted?: string;
}

export interface Question {
  id: string;
  subject?: string;
  qbank_category: string;
  topic: string;
  topic_slug: string;
  text: string;
  options: string[];
  correct_answer: "A" | "B" | "C" | "D";
  explanation: string;
  created_at: string;
  // legacy aliases used in components
  qbankCategory?: string;
  topicSlug?: string;
  correctAnswer?: "A" | "B" | "C" | "D";
  createdAt?: string;
}

export interface ExamAttempt {
  id: string;
  user_id: string;
  mode: "study" | "mock";
  score: number;
  total_questions: number;
  started_at: string;
  completed_at: string;
  answers: Record<string, number>;
  // legacy aliases
  userId?: string;
  totalQuestions?: number;
  startedAt?: string;
  completedAt?: string;
}
