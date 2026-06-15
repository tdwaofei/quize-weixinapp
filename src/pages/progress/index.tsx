import React, { useState, useEffect } from 'react';
import { View, Text } from '@tarojs/components';
import Taro, { useRouter, useDidShow } from '@tarojs/taro';
import styles from './index.module.scss';
import { useAuth } from '../../store/AuthContext';
import { getQuestionDetail } from '../../services/api';
import type { QuestionDetail, StudentProgress } from '../../types';

const ProgressPage: React.FC = () => {
  const router = useRouter();
  const { isLoggedIn, user } = useAuth();
  const questionId = router.params.id || '';
  const rawTitle = router.params.title || '答题详情';
  let questionTitle = rawTitle;
  try { questionTitle = decodeURIComponent(rawTitle); } catch (_) { /* keep raw */ }

  const [detail, setDetail] = useState<QuestionDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useDidShow(() => {
    if (isLoggedIn && user?.role === 'parent') {
      fetchData();
    }
  });

  useEffect(() => {
    if (!isLoggedIn) {
      Taro.showToast({ title: '请先登录', icon: 'none' });
      Taro.switchTab({ url: '/pages/login/index' });
      return;
    }
    if (user?.role !== 'parent') {
      Taro.showToast({ title: '需要家长权限', icon: 'none' });
      setTimeout(() => Taro.navigateBack(), 1500);
      return;
    }
    fetchData();
  }, [isLoggedIn, user]);

  const fetchData = async () => {
    if (!questionId) return;

    setLoading(true);
    Taro.showLoading({ title: '加载中...' });

    try {
      const result = await getQuestionDetail(questionId);
      if (result.success) {
        setDetail(result.data);
        console.log('[Progress] 答题详情加载成功');
      }
    } catch (error) {
      console.error('[Progress] 加载失败:', error);
      Taro.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      setLoading(false);
      Taro.hideLoading();
    }
  };

  if (loading) {
    return (
      <View className={styles.pageContainer}>
        <Text className={styles.loadingState}>正在加载答题详情...</Text>
      </View>
    );
  }

  if (!detail) {
    return (
      <View className={styles.pageContainer}>
        <Text className={styles.loadingState}>加载失败</Text>
      </View>
    );
  }

  // 分析答题统计
  const questions = detail.questions || [];
  const answers = (detail.progress?.answers || {}) as Record<string, string | string[]>;
  const correctAnswers = detail.correctAnswers || {};

  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;

  questions.forEach((question, index) => {
    const key = String(index);
    const studentAnswer = answers[key];
    const correctAnswer = correctAnswers[key];

    if (studentAnswer === undefined || studentAnswer === null ||
        (Array.isArray(studentAnswer) && studentAnswer.length === 0) ||
        studentAnswer === '') {
      unansweredCount++;
    } else if (correctAnswer !== undefined) {
      // 比较答案
      const isCorrect = Array.isArray(correctAnswer)
        ? JSON.stringify([...(studentAnswer as string[])].sort()) === JSON.stringify([...correctAnswer].sort())
        : studentAnswer === correctAnswer;
      if (isCorrect) correctCount++;
      else wrongCount++;
    } else {
      // 没有正确答案，也算未评分
      unansweredCount++;
    }
  });

  const totalCount = questions.length;
  const answeredCount = totalCount - unansweredCount;
  const score = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
  const correctPercent = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

  return (
    <View className={styles.pageContainer}>
      <View className={styles.header}>
        <Text className={styles.title}>{questionTitle}</Text>

        <View className={styles.statsRow}>
          <View className={styles.statItem}>
            <Text className={styles.statNumber}>{score}</Text>
            <Text className={styles.statLabel}>得分</Text>
          </View>
          <View className={styles.statItem}>
            <Text className={styles.statNumber}>{totalCount}</Text>
            <Text className={styles.statLabel}>总题数</Text>
          </View>
          <View className={styles.statItem}>
            <Text className={styles.statNumber}>{answeredCount}</Text>
            <Text className={styles.statLabel}>已作答</Text>
          </View>
        </View>
      </View>

      <Text className={styles.sectionTitle}>答题统计</Text>

      <View className={styles.progressCard}>
        <View className={styles.studentInfo}>
          <Text className={styles.studentName}>学生答题情况</Text>
          <Text className={styles.studentScore}>{score} 分</Text>
        </View>

        <View className={styles.summaryRow}>
          <View className={styles.summaryItem}>
            <Text className={styles.summaryValue} style={{ color: '#00b42a' }}>{correctCount}</Text>
            <Text className={styles.summaryLabel}>答对</Text>
          </View>
          <View className={styles.summaryItem}>
            <Text className={styles.summaryValue} style={{ color: '#f53f3f' }}>{wrongCount}</Text>
            <Text className={styles.summaryLabel}>答错</Text>
          </View>
          <View className={styles.summaryItem}>
            <Text className={styles.summaryValue} style={{ color: '#86909c' }}>{unansweredCount}</Text>
            <Text className={styles.summaryLabel}>未答</Text>
          </View>
          <View className={styles.summaryItem}>
            <Text className={styles.summaryValue}>{correctPercent}%</Text>
            <Text className={styles.summaryLabel}>正确率</Text>
          </View>
        </View>
      </View>

      <Text className={styles.sectionTitle}>详细答题情况</Text>

      {questions.length === 0 ? (
        <View className={styles.emptyState}>
          <Text className={styles.emptyIcon}>📊</Text>
          <Text className={styles.emptyText}>暂无答题记录</Text>
        </View>
      ) : (
        <View className={styles.questionList}>
          {questions.map((question, index) => {
            const key = String(index);
            const studentAnswer = answers[key];
            const correctAnswer = correctAnswers[key];

            let statusClass = styles.questionItemUnanswered;
            let statusText = '未答';
            let statusTextClass = styles.statusUnanswered;

            if (studentAnswer !== undefined && studentAnswer !== null &&
                studentAnswer !== '' && !(Array.isArray(studentAnswer) && studentAnswer.length === 0) &&
                correctAnswer !== undefined) {
              const isCorrect = Array.isArray(correctAnswer)
                ? JSON.stringify([...(studentAnswer as string[])].sort()) === JSON.stringify([...correctAnswer].sort())
                : studentAnswer === correctAnswer;

              if (isCorrect) {
                statusClass = styles.questionItemCorrect;
                statusText = '✓ 答对';
                statusTextClass = styles.statusCorrect;
              } else {
                statusClass = styles.questionItemWrong;
                statusText = '✗ 答错';
                statusTextClass = styles.statusWrong;
              }
            }

            const formatAnswer = (ans: string | string[] | undefined) => {
              if (ans === undefined || ans === null) return '未作答';
              if (Array.isArray(ans)) {
                return ans.length > 0 ? ans.join(', ') : '未作答';
              }
              return ans || '未作答';
            };

            return (
              <View key={index} className={`${styles.questionItem} ${statusClass}`}>
                <Text className={styles.questionIndex}>第{index + 1}题</Text>
                <View className={styles.questionContent}>
                  <Text className={styles.questionText}>{question.question}</Text>
                  <Text className={styles.answerInfo}>
                    你的答案: {formatAnswer(studentAnswer)}
                    {correctAnswer !== undefined && statusText !== '未答' && (
                      <> ｜ 正确答案: {formatAnswer(correctAnswer as any)}</>
                    )}
                  </Text>
                </View>
                <Text className={`${styles.questionStatus} ${statusTextClass}`}>
                  {statusText}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
};

export default ProgressPage;
