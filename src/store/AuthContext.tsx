import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import Taro from '@tarojs/taro';
import type { User, UserRole } from '../types';
import {
  login as apiLogin,
  logout as apiLogout,
  getToken,
  setToken,
  clearToken,
  getStoredUser,
  setStoredUser,
  clearStoredUser
} from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string;
  isLoggedIn: boolean;
  login: (username: string, password: string) => Promise<{ success: boolean; message?: string; role?: UserRole }>;
  logout: () => Promise<void>;
  setUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUserState] = useState<User | null>(null);
  const [token, setTokenState] = useState<string>('');
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);

  // 初始化：从存储中恢复登录状态
  useEffect(() => {
    const storedToken = getToken();
    const storedUser = getStoredUser();
    if (storedToken && storedUser) {
      setTokenState(storedToken);
      setUserState(storedUser);
      setIsLoggedIn(true);
      console.log('[Auth] 已恢复登录状态:', storedUser.username);
    }
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    try {
      console.log('[Auth] 尝试登录:', username);
      const result = await apiLogin(username, password);

      if (result.success && result.token && result.user) {
        // 使用后端返回的真实 Token（带签名和过期时间，支持跨设备无状态认证）
        setToken(result.token);
        setStoredUser(result.user);
        setTokenState(result.token);
        setUserState(result.user);
        setIsLoggedIn(true);
        console.log('[Auth] 登录成功:', result.user.name, '角色:', result.user.role);
        return { success: true, role: result.user.role };
      }

      console.log('[Auth] 登录失败:', result.message);
      return { success: false, message: result.message || '登录失败' };
    } catch (error) {
      console.error('[Auth] 登录异常:', error);
      return { success: false, message: '网络错误，请重试' };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiLogout();
    } catch (error) {
      console.error('[Auth] 登出API调用失败:', error);
    }

    clearToken();
    clearStoredUser();
    setTokenState('');
    setUserState(null);
    setIsLoggedIn(false);
    console.log('[Auth] 已登出');

    Taro.showToast({ title: '已退出登录', icon: 'success' });
  }, []);

  const setUser = useCallback((newUser: User | null) => {
    setUserState(newUser);
    if (newUser) {
      setStoredUser(newUser);
      setIsLoggedIn(true);
    } else {
      clearStoredUser();
      setIsLoggedIn(false);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, isLoggedIn, login, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
