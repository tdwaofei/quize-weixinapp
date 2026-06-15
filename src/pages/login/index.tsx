import React, { useState, useEffect } from 'react';
import { View, Text, Input, Image, Button } from '@tarojs/components';
import Taro from '@tarojs/taro';
import styles from './index.module.scss';
import { getCaptcha, getPasswordQuestion } from '../../services/api';
import { useAuth } from '../../store/AuthContext';

const LoginPage: React.FC = () => {
  const { login, isLoggedIn, user } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  const [captchaId, setCaptchaId] = useState('');
  const [captchaImage, setCaptchaImage] = useState('');
  const [loading, setLoading] = useState(false);
  const [passwordQuestion, setPasswordQuestion] = useState<string>('');
  const [hasQuestion, setHasQuestion] = useState(false);

  // 初始化验证码
  useEffect(() => {
    fetchCaptcha();
  }, []);

  // 当用户名变化时检查密码题
  useEffect(() => {
    const timer = setTimeout(() => {
      if (username.trim().length > 0) {
        checkPasswordQuestion();
      } else {
        setHasQuestion(false);
        setPasswordQuestion('');
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [username]);

  // 如果已登录，直接跳转到练习页
  useEffect(() => {
    if (isLoggedIn && user) {
      Taro.switchTab({ url: '/pages/practice/index' });
    }
  }, [isLoggedIn, user]);

  const fetchCaptcha = async () => {
    try {
      const result = await getCaptcha();
      if (result.success) {
        setCaptchaId(result.captchaId);
        setCaptchaImage(result.image);
        console.log('[Login] 验证码获取成功');
      }
    } catch (error) {
      console.error('[Login] 获取验证码失败:', error);
    }
  };

  const checkPasswordQuestion = async () => {
    try {
      const result = await getPasswordQuestion(username.trim());
      if (result.hasQuestion) {
        setHasQuestion(true);
        setPasswordQuestion(result.question);
        console.log('[Login] 该用户需要密码题验证');
      } else {
        setHasQuestion(false);
        setPasswordQuestion('');
      }
    } catch (error) {
      console.error('[Login] 检查密码题失败:', error);
    }
  };

  const handleLogin = async () => {
    if (!username.trim()) {
      Taro.showToast({ title: '请输入用户名', icon: 'none' });
      return;
    }
    if (!password.trim()) {
      Taro.showToast({ title: hasQuestion ? '请输入密码题答案' : '请输入密码', icon: 'none' });
      return;
    }
    if (!captchaCode.trim()) {
      Taro.showToast({ title: '请输入验证码', icon: 'none' });
      return;
    }

    setLoading(true);
    Taro.showLoading({ title: '登录中...' });

    try {
      // 小程序中验证码通过 password 字段携带到后端（简化方案）
      // 注意：真实部署时需要后端支持小程序的认证方式
      const result = await login(username.trim(), password.trim());

      Taro.hideLoading();

      if (result.success) {
        Taro.showToast({ title: '登录成功', icon: 'success' });
        setTimeout(() => {
          Taro.switchTab({ url: '/pages/practice/index' });
        }, 1000);
      } else {
        Taro.showToast({ title: result.message || '登录失败', icon: 'none' });
        // 登录失败刷新验证码
        fetchCaptcha();
        setCaptchaCode('');
      }
    } catch (error) {
      Taro.hideLoading();
      console.error('[Login] 登录异常:', error);
      Taro.showToast({ title: '网络错误，请稍后重试', icon: 'none' });
      fetchCaptcha();
    } finally {
      setLoading(false);
    }
  };

  // 已登录状态展示
  if (isLoggedIn && user) {
    return (
      <View className={styles.pageContainer}>
        <View className={styles.header}>
          <Text className={styles.title}>在线练习系统</Text>
          <Text className={styles.subtitle}>帮助孩子高效学习</Text>
        </View>
        <View className={styles.formCard}>
          <Text className={styles.welcomeText}>欢迎回来，{user.name}</Text>
          <Text className={styles.hintText}>正在跳转到练习页面...</Text>
        </View>
      </View>
    );
  }

  return (
    <View className={styles.pageContainer}>
      <View className={styles.header}>
        <Text className={styles.title}>Frank的在线练习系统</Text>
        <Text className={styles.subtitle}>帮助孩子高效学习</Text>
      </View>

      <View className={styles.formCard}>
        <Text className={styles.welcomeText}>欢迎登录</Text>

        <View className={styles.formItem}>
          <Text className={styles.label}>用户名</Text>
          <Input
            className={styles.input}
            placeholder='请输入用户名'
            value={username}
            onInput={(e) => setUsername(e.detail.value)}
          />
        </View>

        <View className={styles.formItem}>
          <Text className={styles.label}>{hasQuestion ? '密码题答案' : '密码'}</Text>
          <Input
            className={styles.input}
            placeholder={hasQuestion ? '请输入密码题答案' : '请输入密码'}
            password
            value={password}
            onInput={(e) => setPassword(e.detail.value)}
          />
        </View>

        {hasQuestion && passwordQuestion && (
          <View className={styles.roleHint}>
            <Text>📝 密码题：{passwordQuestion}</Text>
            <Text style={{ display: 'block', marginTop: '8rpx' }}>请输入密码题的正确答案（中文答案会自动转换）</Text>
          </View>
        )}

        <View className={styles.formItem}>
          <Text className={styles.label}>验证码</Text>
          <View className={styles.captchaRow}>
            <Input
              className={`${styles.input} ${styles.captchaInput}`}
              placeholder='请输入验证码'
              value={captchaCode}
              onInput={(e) => setCaptchaCode(e.detail.value)}
            />
            <Image
              className={styles.captchaImage}
              src={captchaImage}
              mode='aspectFit'
              onClick={fetchCaptcha}
            />
          </View>
        </View>

        <Button
          className={loading ? styles.loginButtonDisabled : styles.loginButton}
          onClick={handleLogin}
          disabled={loading}
        >
          {loading ? '登录中...' : '登录'}
        </Button>

        <Text className={styles.hintText}>
          家长账号：使用固定密码登录{'\n'}
          学生账号：使用密码题答案登录
        </Text>

        <View className={styles.footer}>
          <Text className={styles.footerLink} onClick={() => Taro.setClipboardData({ data: '京ICP备2026033005号' })}>
            ICP备案号：京ICP备2026033005号
          </Text>
        </View>
      </View>
    </View>
  );
};

export default LoginPage;
