import React from 'react';
import { View, Text, Button } from '@tarojs/components';
import Taro from '@tarojs/taro';
import styles from './index.module.scss';
import { useAuth } from '../../store/AuthContext';

const MinePage: React.FC = () => {
  const { user, isLoggedIn, logout } = useAuth();

  const handleLogout = async () => {
    const res = await Taro.showModal({
      title: '确认退出',
      content: '确定要退出登录吗？',
      confirmText: '退出',
      confirmColor: '#f53f3f'
    });

    if (res.confirm) {
      await logout();
      setTimeout(() => {
        Taro.switchTab({ url: '/pages/login/index' });
      }, 500);
    }
  };

  const handleGoToParent = () => {
    if (!isLoggedIn) {
      Taro.showToast({ title: '请先登录', icon: 'none' });
      return;
    }
    if (user?.role !== 'parent') {
      Taro.showToast({ title: '只有家长可以使用此功能', icon: 'none' });
      return;
    }
    Taro.navigateTo({ url: '/pages/parent/index' });
  };

  const handleCheckICP = () => {
    Taro.setClipboardData({
      data: '京ICP备2026033005号',
      success: () => {
        Taro.showToast({ title: '备案号已复制', icon: 'success' });
      }
    });
  };

  // 未登录状态
  if (!isLoggedIn || !user) {
    return (
      <View className={styles.pageContainer}>
        <View className={styles.loginPrompt}>
          <Text className={styles.promptIcon}>👤</Text>
          <Text className={styles.promptTitle}>未登录</Text>
          <Text className={styles.promptText}>登录后可进行答题练习和管理</Text>
          <Button
            className={styles.loginButton}
            onClick={() => Taro.switchTab({ url: '/pages/login/index' })}
          >
            去登录
          </Button>
        </View>

        <View className={styles.footer}>
          <Text className={styles.footerLink} onClick={handleCheckICP}>
            ICP备案号：京ICP备2026033005号
          </Text>
          <Text className={styles.versionText}>在线练习系统 v1.1.0</Text>
        </View>
      </View>
    );
  }

  const roleText = user.role === 'student' ? '学生' : '家长';
  const avatarEmoji = user.role === 'student' ? '👨‍🎓' : '👨‍👩‍👧';

  return (
    <View className={styles.pageContainer}>
      <View className={styles.profileHeader}>
        <Text className={styles.avatar}>{avatarEmoji}</Text>
        <Text className={styles.userName}>{user.name}</Text>
        <Text className={styles.userRole}>{roleText}</Text>
        <Text className={styles.tenantName}>🏠 {user.tenantName}</Text>
      </View>

      <Text className={styles.sectionTitle}>功能</Text>

      <View className={styles.menuCard}>
        <View className={styles.menuItem} onClick={handleGoToParent}>
          <Text className={styles.menuIcon}>📋</Text>
          <Text className={styles.menuText}>题单管理</Text>
          <Text className={styles.menuBadge}>{user.role === 'parent' ? '' : '(仅家长)'}</Text>
          <Text className={styles.menuArrow}>›</Text>
        </View>

        <View className={styles.menuItem} onClick={() => Taro.switchTab({ url: '/pages/practice/index' })}>
          <Text className={styles.menuIcon}>📝</Text>
          <Text className={styles.menuText}>我的练习</Text>
          <Text className={styles.menuArrow}>›</Text>
        </View>
      </View>

      <Text className={styles.sectionTitle}>账号</Text>

      <View className={`${styles.menuCard} ${styles.logoutCard}`}>
        <View className={`${styles.menuItem} ${styles.logoutItem}`} onClick={handleLogout}>
          <Text className={styles.menuIcon}>🚪</Text>
          <Text className={styles.menuText}>退出登录</Text>
        </View>
      </View>

      <View className={styles.footer}>
        <Text className={styles.footerLink} onClick={handleCheckICP}>
          ICP备案号：京ICP备2026033005号
        </Text>
        <Text className={styles.versionText}>在线练习系统 v1.1.0</Text>
      </View>
    </View>
  );
};

export default MinePage;
