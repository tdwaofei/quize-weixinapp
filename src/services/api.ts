import Taro from '@tarojs/taro';
import type {
  LoginResponse,
  CaptchaResponse,
  PasswordQuestion,
  User,
  QuestionSet,
  QuestionDetail,
  SubmitResponse,
  StudentProgress,
  UploadResponse,
  ApiResponse,
  AiGenerateRequest,
  AiGenerateResponse,
  AiPublishRequest,
  AiPublishResponse
} from '../types';
import { API_BASE_URL } from '../config';

// Token 存储 key
const TOKEN_KEY = 'quiz_token';
const USER_KEY = 'quiz_user';

// 获取存储的 Token
export const getToken = (): string => {
  try {
    return Taro.getStorageSync(TOKEN_KEY) || '';
  } catch (e) {
    console.error('[API] 获取Token失败', e);
    return '';
  }
};

// 存储 Token
export const setToken = (token: string): void => {
  try {
    Taro.setStorageSync(TOKEN_KEY, token);
  } catch (e) {
    console.error('[API] 存储Token失败', e);
  }
};

// 清除 Token
export const clearToken = (): void => {
  try {
    Taro.removeStorageSync(TOKEN_KEY);
  } catch (e) {
    console.error('[API] 清除Token失败', e);
  }
};

// 获取存储的用户信息
export const getStoredUser = (): User | null => {
  try {
    const user = Taro.getStorageSync(USER_KEY);
    return user || null;
  } catch (e) {
    console.error('[API] 获取用户信息失败', e);
    return null;
  }
};

// 存储用户信息
export const setStoredUser = (user: User): void => {
  try {
    Taro.setStorageSync(USER_KEY, user);
  } catch (e) {
    console.error('[API] 存储用户信息失败', e);
  }
};

// 清除用户信息
export const clearStoredUser = (): void => {
  try {
    Taro.removeStorageSync(USER_KEY);
  } catch (e) {
    console.error('[API] 清除用户信息失败', e);
  }
};

// 统一请求封装
const request = async <T>(
  url: string,
  options: Taro.request.Option = {}
): Promise<T> => {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.header || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  console.log(`[API] 请求: ${url}`, options.method || 'GET');

  try {
    const response = await Taro.request({
      url: `${API_BASE_URL}${url}`,
      method: options.method || 'GET',
      data: options.data,
      header: headers,
      timeout: options.timeout || 30000
    });

    console.log(`[API] 响应: ${url}`, response.statusCode);

    if (response.statusCode >= 200 && response.statusCode < 300) {
      return response.data as T;
    }

    if (response.statusCode === 401) {
      clearToken();
      clearStoredUser();
      Taro.showToast({ title: '请重新登录', icon: 'none' });
    }

    throw new Error(`HTTP ${response.statusCode}`);
  } catch (error) {
    console.error(`[API] 请求失败: ${url}`, error);
    throw error;
  }
};

// ============================================
// 认证相关 API
// ============================================

// 获取验证码
export const getCaptcha = async (): Promise<CaptchaResponse> => {
  return request<CaptchaResponse>('/api/captcha');
};

// 获取密码题（学生登录用）
export const getPasswordQuestion = async (username: string): Promise<PasswordQuestion> => {
  return request<PasswordQuestion>(`/api/password-question?username=${encodeURIComponent(username)}`);
};

// 登录
export const login = async (username: string, password: string): Promise<LoginResponse> => {
  return request<LoginResponse>('/api/login', {
    method: 'POST',
    data: { username, password }
  });
};

// 登出
export const logout = async (): Promise<ApiResponse> => {
  const result = await request<ApiResponse>('/api/logout', { method: 'POST' });
  clearToken();
  clearStoredUser();
  return result;
};

// 获取用户信息
export const getUserInfo = async (): Promise<{ success: boolean; user?: User }> => {
  return request<{ success: boolean; user?: User }>('/api/user/info');
};

// ============================================
// 题目相关 API
// ============================================

// 获取题单列表
export const getQuestions = async (): Promise<{ success: boolean; questions: QuestionSet[] }> => {
  return request<{ success: boolean; questions: QuestionSet[] }>('/api/questions');
};

// 获取题单详情
export const getQuestionDetail = async (questionId: string): Promise<{ success: boolean; data: QuestionDetail }> => {
  return request<{ success: boolean; data: QuestionDetail }>(`/api/questions/${questionId}`);
};

// 自动保存进度
export const autosaveProgress = async (
  questionId: string,
  answers: Record<string, string | { selected: string }>
): Promise<{ success: boolean; message?: string }> => {
  return request<{ success: boolean; message?: string }>(`/api/questions/${questionId}/autosave`, {
    method: 'POST',
    data: { answers }
  });
};

// 提交答案
export const submitAnswers = async (
  questionId: string,
  answers: Record<string, string | { selected: string }>
): Promise<SubmitResponse> => {
  return request<SubmitResponse>(`/api/questions/${questionId}/submit`, {
    method: 'POST',
    data: { answers }
  });
};

// ============================================
// 家长端 API
// ============================================

// 删除题单
export const deleteQuestion = async (questionId: string): Promise<ApiResponse> => {
  return request<ApiResponse>(`/api/parent/questions/${questionId}`, { method: 'DELETE' });
};

// 停止作答
export const stopQuestion = async (questionId: string): Promise<ApiResponse> => {
  return request<ApiResponse>(`/api/parent/questions/${questionId}/stop`, { method: 'POST' });
};

// 恢复作答
export const resumeQuestion = async (questionId: string): Promise<ApiResponse> => {
  return request<ApiResponse>(`/api/parent/questions/${questionId}/resume`, { method: 'POST' });
};

// 获取学生进度
export const getStudentProgress = async (questionId: string): Promise<{ success: boolean; progress: StudentProgress[] }> => {
  return request<{ success: boolean; progress: StudentProgress[] }>(`/api/parent/progress/${questionId}`);
};

// 上传MD文件（小程序文件上传）
export const uploadMdFile = async (filePath: string): Promise<UploadResponse> => {
  const token = getToken();
  console.log('[API] 上传文件:', filePath);

  try {
    const response = await Taro.uploadFile({
      url: `${API_BASE_URL}/api/parent/upload`,
      filePath,
      name: 'file',
      header: token ? { Authorization: `Bearer ${token}` } : {},
      timeout: 30000
    });

    console.log('[API] 上传响应:', response.statusCode);

    if (response.statusCode >= 200 && response.statusCode < 300) {
      return JSON.parse(response.data) as UploadResponse;
    }

    throw new Error(`HTTP ${response.statusCode}`);
  } catch (error) {
    console.error('[API] 上传失败', error);
    throw error;
  }
};

// AI 生成题目（出题较慢，单独 60s 超时）
export const aiGenerate = async (params: AiGenerateRequest): Promise<AiGenerateResponse> => {
  return request<AiGenerateResponse>('/api/parent/ai-generate', {
    method: 'POST',
    data: params,
    timeout: 60000
  });
};

// AI 发布题目
export const aiPublish = async (params: AiPublishRequest): Promise<AiPublishResponse> => {
  return request<AiPublishResponse>('/api/parent/ai-publish', {
    method: 'POST',
    data: params
  });
};
