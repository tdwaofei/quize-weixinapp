import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, Button } from '@tarojs/components';
import Taro, { useDidShow, usePullDownRefresh } from '@tarojs/taro';
import styles from './index.module.scss';
import { useAuth } from '../../store/AuthContext';
import { getQuestions } from '../../services/api';
import type { QuestionSet } from '../../types';

const PracticePage: React.FC = () => {
  const { user, isLoggedIn } = useAuth();
  const [questions, setQuestions] = useState<QuestionSet[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchData = useCallback(async () => {
    if (!isLoggedIn) return;

    setLoading(true);
    try {
      const result = await getQuestions();
      if (result.success) {
        setQuestions(result.questions || []);
        console.log('[Practice] 题单列表加载成功，数量:', result.questions?.length || 0);
      }
    } catch (error) {
      console.error('[Practice] 加载题单失败:', error);
      Taro.showToast({ title: '加载失败，请检查网络', icon: 'none' });
    } finally {
      setLoading(false);
      Taro.stopPullDownRefresh();
    }
  }, [isLoggedIn]);

  useDidShow(() => {
    if (isLoggedIn) {
      fetchData();
    }
  });

  useEffect(() => {
    if (isLoggedIn) {
      fetchData();
    }
  }, [isLoggedIn, fetchData]);

  usePullDownRefresh(() => {
    fetchData();
  });

  const handleOpenQuestion = (question: QuestionSet) => {
    if (question.stopped) {
      Taro.showToast({ title: '该题单已被停止作答', icon: 'none' });
      return;
    }
    Taro.navigateTo({
      url: `/pages/exam/index?id=${question.id}&title=${encodeURIComponent(question.title)}`
    });
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    } catch {
      return '';
    }
  };

  const getStatusClass = (status: string, stopped: boolean) => {
    if (stopped || status === 'stopped') return styles.statusStopped;
    if (status === 'completed') return styles.statusCompleted;
    if (status === 'in_progress') return styles.statusInProgress;
    return styles.statusNotStarted;
  };

  const getStatusText = (status: string, stopped: boolean) => {
    if (stopped || status === 'stopped') return '已停止';
    if (status === 'completed') return '已完成';
    if (status === 'in_progress') return '进行中';
    return '未开始';
  };

  const getTotalProgress = () => {
    if (questions.length === 0) return { total: 0, answered: 0, avgScore: 0 };
    const total = questions.reduce((sum, q) => sum + q.totalQuestions, 0);
    const answered = questions.reduce((sum, q) => sum + q.answeredCount, 0);
    const completedOnes = questions.filter(q => q.lastScore !== undefined && q.lastScore !== null);
    const avgScore = completedOnes.length > 0
      ? Math.round(completedOnes.reduce((sum, q) => sum + (q.lastScore || 0), 0) / completedOnes.length)
      : 0;
    return { total, answered, avgScore };
  };

  // 未登录状态
  if (!isLoggedIn || !user) {
    return (
      <View className={styles.pageContainer}>
        <View className={styles.header}>
          <Text className={styles.welcomeText}>在线练习系统</Text>
        </View>
        <View className={styles.loginPrompt}>
          <Text className={styles.promptTitle}>请先登录</Text>
          <Text className={styles.promptText}>登录后即可查看和答题练习</Text>
          <Button className={styles.loginButton} onClick={() => Taro.switchTab({ url: '/pages/login/index' })}>
            去登录
          </Button>
        </View>
      </View>
    );
  }

  const stats = getTotalProgress();

  return (
    <View className={styles.pageContainer}>
      <View className={styles.header}>
        <View className={styles.welcomeRow}>
          <Text className={styles.welcomeText}>你好，{user.name}</Text>
          <Text className={styles.roleTag}>{user.role === 'student' ? '学生' : '家长'}</Text>
        </View>

        <View className={styles.statsRow}>
          <View className={styles.statCard}>
            <Text className={styles.statNumber}>{questions.length}</Text>
            <Text className={styles.statLabel}>题单总数</Text>
          </View>
          <View className={styles.statCard}>
            <Text className={styles.statNumber}>{stats.answered}</Text>
            <Text className={styles.statLabel}>已答题目</Text>
          </View>
          <View className={styles.statCard}>
            <Text className={styles.statNumber}>{stats.avgScore > 0 ? `${stats.avgScore}分` : '-'}</Text>
            <Text className={styles.statLabel}>平均得分</Text>
          </View>
        </View>
      </View>

      <Text className={styles.sectionTitle}>我的题单</Text>

      {questions.length === 0 && !loading ? (
        <View className={styles.emptyState}>
          <Text className={styles.emptyIcon}>📚</Text>
          <Text className={styles.emptyText}>暂无题单，请联系家长上传题单</Text>
        </View>
      ) : (
        questions.map((question) => (
          <View
            key={question.id}
            className={styles.questionCard}
            onClick={() => handleOpenQuestion(question)}
          >
            <View className={styles.cardHeader}>
              <Text className={styles.questionTitle}>{question.title}</Text>
              <Text className={`${styles.statusBadge} ${getStatusClass(question.status, question.stopped)}`}>
                {getStatusText(question.status, question.stopped)}
              </Text>
            </View>

            <View className={styles.cardInfo}>
              <Text className={styles.infoItem}>📅 {formatDate(question.createDate)}</Text>
              <Text className={styles.infoItem}>共 {question.totalQuestions} 题</Text>
            </View>

            <View className={styles.progressBar}>
              <View
                className={styles.progressFill}
                style={{ width: `${question.progress}%` }}
              />
            </View>

            <View className={styles.progressText}>进度: {question.progress}%</View>

            {(question.lastScore !== undefined && question.lastScore !== null) && (
              <View className={styles.scoreRow}>
                <Text className={styles.scoreItem}>上次得分</Text>
                <Text className={styles.scoreValue}>{question.lastScore} 分</Text>
              </View>
            )}
          </View>
        ))
      )}
    </View>
  );
};

export default PracticePage;
