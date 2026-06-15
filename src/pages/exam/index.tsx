import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, Button, ScrollView } from '@tarojs/components';
import Taro, { useRouter, useDidShow, useDidHide } from '@tarojs/taro';
import styles from './index.module.scss';
import { useAuth } from '../../store/AuthContext';
import { getQuestionDetail, autosaveProgress, submitAnswers } from '../../services/api';
import type { QuestionDetail, QuestionItem, QuestionType } from '../../types';

const ExamPage: React.FC = () => {
  const router = useRouter();
  const { isLoggedIn, user } = useAuth();
  const questionId = router.params.id || '';
  const rawTitle = router.params.title || '答题';
  let questionTitle = rawTitle;
  try { questionTitle = decodeURIComponent(rawTitle); } catch (_) { /* keep raw */ }

  const [detail, setDetail] = useState<QuestionDetail | null>(null);
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string>('');
  const [showResult, setShowResult] = useState(false);
  const [resultScore, setResultScore] = useState(0);
  const [resultCorrect, setResultCorrect] = useState(0);
  const [resultTotal, setResultTotal] = useState(0);

  const autosaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!isLoggedIn) {
      Taro.showToast({ title: '请先登录', icon: 'none' });
      Taro.switchTab({ url: '/pages/login/index' });
      return;
    }
    fetchQuestionDetail();
  }, [questionId, isLoggedIn]);

  useDidShow(() => {
    // 页面显示时，如果有已保存的答案，可以在这里恢复
  });

  useDidHide(() => {
    // 页面隐藏时自动保存
    triggerAutosave();
  });

  // 自动保存定时器
  useEffect(() => {
    if (detail && !detail.stopped) {
      autosaveTimerRef.current = setInterval(() => {
        triggerAutosave(true);
      }, 30000); // 每30秒自动保存
    }

    return () => {
      if (autosaveTimerRef.current) {
        clearInterval(autosaveTimerRef.current);
      }
    };
  }, [detail]);

  const fetchQuestionDetail = async () => {
    if (!questionId) return;

    setLoading(true);
    Taro.showLoading({ title: '加载中...' });

    try {
      const result = await getQuestionDetail(questionId);
      if (result.success) {
        setDetail(result.data);
        // 如果有之前保存的进度，恢复答案
        if (result.data.progress && result.data.progress.answers) {
          setAnswers(result.data.progress.answers as any);
        }
        console.log('[Exam] 题目详情加载成功，题目数量:', result.data.questions?.length || 0);
      }
    } catch (error) {
      console.error('[Exam] 加载题目失败:', error);
      Taro.showToast({ title: '加载失败，请重试', icon: 'none' });
    } finally {
      setLoading(false);
      Taro.hideLoading();
    }
  };

  const handleSelectOption = (questionIndex: number, optionKey: string, type: QuestionType) => {
    const key = String(questionIndex);

    if (type === 'multiple') {
      // 多选题：切换选择
      const current = (answers[key] as string[]) || [];
      if (current.includes(optionKey)) {
        setAnswers({ ...answers, [key]: current.filter(k => k !== optionKey) });
      } else {
        setAnswers({ ...answers, [key]: [...current, optionKey] });
      }
    } else {
      // 单选和判断：直接替换
      setAnswers({ ...answers, [key]: optionKey });
    }
  };

  const triggerAutosave = useCallback(async (silent = false) => {
    if (!detail || detail.stopped || Object.keys(answers).length === 0 || saving) return;

    setSaving(true);
    if (!silent) setSaveStatus('保存中...');

    try {
      const result = await autosaveProgress(questionId, answers);
      if (result.success) {
        console.log('[Exam] 进度自动保存成功');
        if (!silent) {
          setSaveStatus('已保存');
          setTimeout(() => setSaveStatus(''), 2000);
        }
      }
    } catch (error) {
      console.error('[Exam] 自动保存失败:', error);
      if (!silent) setSaveStatus('保存失败');
    } finally {
      setSaving(false);
    }
  }, [questionId, answers, detail, saving]);

  const handleSubmit = async () => {
    if (!detail || detail.stopped) return;

    const answeredCount = Object.keys(answers).length;
    const totalCount = detail.questions?.length || 0;

    const confirmText = answeredCount < totalCount
      ? `您还有 ${totalCount - answeredCount} 题未作答，确认提交吗？`
      : '确认提交并查看得分？';

    const res = await Taro.showModal({
      title: '提交确认',
      content: confirmText,
      confirmText: '提交'
    });

    if (!res.confirm) return;

    Taro.showLoading({ title: '提交中...' });

    try {
      const result = await submitAnswers(questionId, answers);
      Taro.hideLoading();

      if (result.success) {
        setResultScore(result.score);
        setResultCorrect(result.correctCount);
        setResultTotal(result.totalCount);
        setShowResult(true);
        console.log('[Exam] 提交成功，得分:', result.score);
      } else {
        Taro.showToast({ title: result.message || '提交失败', icon: 'none' });
      }
    } catch (error) {
      Taro.hideLoading();
      console.error('[Exam] 提交失败:', error);
      Taro.showToast({ title: '提交失败，请重试', icon: 'none' });
    }
  };

  const handleResultClose = () => {
    setShowResult(false);
    Taro.navigateBack();
  };

  const formatAnswersForDisplay = (answer: string | string[] | undefined) => {
    if (!answer) return '';
    if (Array.isArray(answer)) return answer.join(', ');
    return answer;
  };

  const getTypeClass = (type: QuestionType) => {
    switch (type) {
      case 'multiple': return styles.typeMultiple;
      case 'truefalse': return styles.typeTruefalse;
      default: return styles.typeSingle;
    }
  };

  const getTypeText = (type: QuestionType) => {
    switch (type) {
      case 'multiple': return '多选题';
      case 'truefalse': return '判断题';
      default: return '单选题';
    }
  };

  if (loading) {
    return (
      <View className={styles.pageContainer}>
        <Text className={styles.loadingState}>正在加载题目...</Text>
      </View>
    );
  }

  if (!detail) {
    return (
      <View className={styles.pageContainer}>
        <Text className={styles.loadingState}>加载失败，请返回重试</Text>
      </View>
    );
  }

  const questions = detail.questions || [];
  const answeredCount = Object.keys(answers).length;
  const progressPercent = questions.length > 0
    ? Math.round((answeredCount / questions.length) * 100)
    : 0;

  return (
    <View className={styles.pageContainer}>
      <View className={styles.header}>
        <Text className={styles.title}>{questionTitle}</Text>
        <View className={styles.progressInfo}>
          <Text className={styles.progressText}>
            已答 <Text className={styles.progressValue}>{answeredCount}</Text> / {questions.length} 题
          </Text>
          {saveStatus && <Text className={styles.saveStatus}>{saveStatus}</Text>}
        </View>
        <View className={styles.progressBar}>
          <View className={styles.progressFill} style={{ width: `${progressPercent}%` }} />
        </View>
      </View>

      {detail.stopped && (
        <View className={styles.stoppedNotice}>
          该题单已被家长停止作答，无法继续
        </View>
      )}

      <View className={styles.questionContainer}>
        {questions.map((question, index) => (
          <View key={index} className={styles.questionCard}>
            <View className={styles.questionHeader}>
              <Text className={styles.questionIndex}>第 {index + 1} 题</Text>
              <Text className={`${styles.questionType} ${getTypeClass(question.type)}`}>
                {getTypeText(question.type)}
              </Text>
            </View>

            <Text className={styles.questionText}>{question.question}</Text>

            {question.type === 'truefalse' ? (
              <View className={styles.tfOptions}>
                <Button
                  className={answers[String(index)] === '正确' || answers[String(index)] === 'T'
                    ? styles.tfButtonActive
                    : styles.tfButton}
                  onClick={() => !detail.stopped && handleSelectOption(index, '正确', question.type)}
                  disabled={detail.stopped}
                >
                  ✓ 正确
                </Button>
                <Button
                  className={answers[String(index)] === '错误' || answers[String(index)] === 'F'
                    ? styles.tfButtonActive
                    : styles.tfButton}
                  onClick={() => !detail.stopped && handleSelectOption(index, '错误', question.type)}
                  disabled={detail.stopped}
                >
                  ✗ 错误
                </Button>
              </View>
            ) : (
              <View className={styles.optionsList}>
                {question.options && Object.entries(question.options).map(([key, value]) => {
                  const isSelected = question.type === 'multiple'
                    ? Array.isArray(answers[String(index)]) && (answers[String(index)] as string[]).includes(key)
                    : answers[String(index)] === key;
                  return (
                    <View
                      key={key}
                      className={`${styles.optionItem} ${isSelected ? styles.optionItemActive : ''}`}
                      onClick={() => !detail.stopped && handleSelectOption(index, key, question.type)}
                    >
                      <Text className={`${styles.optionLetter} ${isSelected ? styles.optionLetterActive : ''}`}>
                        {key}
                      </Text>
                      <Text className={styles.optionText}>{value as string}</Text>
                    </View>
                  );
                })}
                {question.type === 'multiple' && (
                  <Text className={styles.optionHint}>* 本题为多选题，可选择多个答案</Text>
                )}
              </View>
            )}
          </View>
        ))}
      </View>

      {!detail.stopped && (
        <View className={styles.bottomBar}>
          <Button
            className={styles.autosaveButton}
            onClick={() => triggerAutosave(false)}
            disabled={saving}
          >
            {saving ? '保存中...' : '保存进度'}
          </Button>
          <Button
            className={questions.length === 0 ? styles.submitButtonDisabled : styles.submitButton}
            onClick={handleSubmit}
            disabled={questions.length === 0}
          >
            提交答案
          </Button>
        </View>
      )}

      {showResult && (
        <View className={styles.resultModal} onClick={handleResultClose}>
          <View className={styles.resultCard} onClick={(e) => e.stopPropagation()}>
            <Text className={styles.resultIcon}>{resultScore >= 60 ? '🎉' : '💪'}</Text>
            <Text className={styles.resultTitle}>答题完成</Text>
            <Text className={styles.resultScore}>{resultScore} 分</Text>
            <Text className={styles.resultDetail}>
              共 {resultTotal} 题，答对 {resultCorrect} 题
            </Text>
            <Button className={styles.resultButton} onClick={handleResultClose}>
              返回
            </Button>
          </View>
        </View>
      )}
    </View>
  );
};

export default ExamPage;
