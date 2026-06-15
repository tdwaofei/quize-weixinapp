// ============================================
// 类型定义 - 在线练习系统
// ============================================

// 用户角色
export type UserRole = 'student' | 'parent';

// 用户信息
export interface User {
  username: string;
  name: string;
  role: UserRole;
  tenantId: string;
  tenantName: string;
}

// 登录响应
export interface LoginResponse {
  success: boolean;
  message?: string;
  token?: string;
  user?: User;
  redirect?: string;
}

// 验证码响应
export interface CaptchaResponse {
  success: boolean;
  captchaId: string;
  image: string;
}

// 密码题信息
export interface PasswordQuestion {
  hasQuestion: boolean;
  question: string;
  setTime?: string;
}

// 题目类型
export type QuestionType = 'single' | 'multiple' | 'truefalse';

// 单个题目
export interface QuestionItem {
  id?: string;
  title?: string;
  type: QuestionType;
  question: string;
  options?: Record<string, string>;
  answer: string;
  solution?: string;
  keyPoints?: string;
  review?: string;
}

// 题单
export interface QuestionSet {
  id: string;
  title: string;
  createDate: string;
  totalQuestions: number;
  answeredCount: number;
  progress: number;
  lastScore?: number;
  completeDate?: string;
  status: 'not_started' | 'in_progress' | 'completed' | 'stopped';
  stopped: boolean;
}

// 题单详情
export interface QuestionDetail {
  title: string;
  createDate: string;
  questions: QuestionItem[];
  progress?: ProgressData;
  stopped: boolean;
}

// 进度数据
export interface ProgressData {
  answers: Record<string, string | { selected: string }>;
  correctCount: number;
  totalCount: number;
  lastScore: number;
  lastSubmitTime: string;
  status: 'not_started' | 'in_progress' | 'completed' | 'stopped';
  completeDate?: string;
}

// 提交答案响应
export interface SubmitResponse {
  success: boolean;
  score: number;
  correctCount: number;
  totalCount: number;
  message?: string;
}

// 家长端 - 学生进度
export interface StudentProgress {
  username: string;
  lastScore: number;
  correctCount: number;
  totalCount: number;
  completeDate?: string;
  status: string;
  questionDetails: QuestionDetailItem[];
}

// 题目详情项（家长查看）
export interface QuestionDetailItem {
  index: number;
  id: string;
  title: string;
  type: QuestionType;
  question: string;
  options: Record<string, string>;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean | null;
  submitted: boolean;
  solution?: string;
  keyPoints?: string;
  review?: string;
}

// 上传响应
export interface UploadResponse {
  success: boolean;
  message?: string;
  questionId?: string;
  title?: string;
  questionCount?: number;
}

// API 通用响应
export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
}

// AI 出题请求
export interface AiGenerateRequest {
  subject: 'math' | 'cs' | 'chinese' | 'english';
  grade: 'basic' | 'intermediate' | 'advanced';
  scope?: string;
  singleChoiceCount?: number;
  multipleChoiceCount?: number;
  trueFalseCount?: number;
  title?: string;
}

// AI 出题响应
export interface AiGenerateResponse {
  success: boolean;
  message?: string;
  markdown?: string;
}

// AI 发布请求
export interface AiPublishRequest {
  subject: 'math' | 'cs' | 'chinese' | 'english';
  grade: 'basic' | 'intermediate' | 'advanced';
  scope?: string;
  markdown: string;
  title?: string;
}

// AI 发布响应
export interface AiPublishResponse {
  success: boolean;
  message?: string;
  questionId?: string;
  title?: string;
  questionCount?: number;
}
