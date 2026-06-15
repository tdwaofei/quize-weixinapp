import React, { useState, useEffect } from 'react';
import { View, Text, Button } from '@tarojs/components';
import Taro, { useDidShow } from '@tarojs/taro';
import styles from './index.module.scss';
import { useAuth } from '../../store/AuthContext';
import { getQuestions, deleteQuestion, stopQuestion, resumeQuestion, uploadMdFile } from '../../services/api';
import { API_BASE_URL } from '../../config';
import type { QuestionSet } from '../../types';

const ParentPage: React.FC = () => {
  const { isLoggedIn, user } = useAuth();
  const [questions, setQuestions] = useState<QuestionSet[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  useDidShow(() => {
    if (isLoggedIn && user?.role === 'parent') {
      loadQuestions();
    }
  });

  useEffect(() => {
    if (!isLoggedIn) return;
    if (user?.role !== 'parent') {
      Taro.showToast({ title: '只有家长可以使用此功能', icon: 'none' });
      setTimeout(() => Taro.navigateBack(), 1500);
      return;
    }
    loadQuestions();
  }, [isLoggedIn, user]);

  const loadQuestions = async () => {
    setLoading(true);
    try {
      const result = await getQuestions();
      if (result.success) {
        setQuestions(result.questions || []);
        console.log('[Parent] 题单列表加载成功，数量:', result.questions?.length || 0);
      }
    } catch (error) {
      console.error('[Parent] 加载题单失败:', error);
      Taro.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = () => {
    Taro.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['md'],
      success: async (res) => {
        if (res.tempFiles && res.tempFiles.length > 0) {
          const file = res.tempFiles[0];
          console.log('[Parent] 选择文件:', file.name, file.path);

          if (!file.name.toLowerCase().endsWith('.md')) {
            Taro.showToast({ title: '请上传 .md 文件', icon: 'none' });
            return;
          }

          setUploading(true);
          Taro.showLoading({ title: '上传中...' });

          try {
            const result = await uploadMdFile(file.path);
            Taro.hideLoading();

            if (result.success) {
              Taro.showToast({
                title: `上传成功！${result.title}`,
                icon: 'success',
                duration: 2000
              });
              console.log('[Parent] 上传成功:', result);
              // 重新加载题单列表
              setTimeout(() => loadQuestions(), 1500);
            } else {
              Taro.showToast({ title: result.message || '上传失败', icon: 'none' });
            }
          } catch (error) {
            Taro.hideLoading();
            console.error('[Parent] 上传失败:', error);
            Taro.showToast({ title: '上传失败，请检查网络', icon: 'none' });
          } finally {
            setUploading(false);
          }
        }
      },
      fail: (err) => {
        console.error('[Parent] 选择文件失败:', err);
        if (err.errMsg && !err.errMsg.includes('cancel')) {
          Taro.showToast({ title: '选择文件失败', icon: 'none' });
        }
      }
    });
  };

  const handleStop = async (question: QuestionSet) => {
    const res = await Taro.showModal({
      title: '停止作答',
      content: `确定停止"${question.title}"的作答吗？学生将无法继续答题。`,
      confirmText: '停止'
    });

    if (!res.confirm) return;

    try {
      const result = await stopQuestion(question.id);
      if (result.success) {
        Taro.showToast({ title: '已停止', icon: 'success' });
        loadQuestions();
      }
    } catch (error) {
      console.error('[Parent] 停止失败:', error);
      Taro.showToast({ title: '操作失败', icon: 'none' });
    }
  };

  const handleResume = async (question: QuestionSet) => {
    try {
      const result = await resumeQuestion(question.id);
      if (result.success) {
        Taro.showToast({ title: '已恢复', icon: 'success' });
        loadQuestions();
      }
    } catch (error) {
      console.error('[Parent] 恢复失败:', error);
      Taro.showToast({ title: '操作失败', icon: 'none' });
    }
  };

  const handleDelete = async (question: QuestionSet) => {
    const res = await Taro.showModal({
      title: '删除题单',
      content: `确定删除"${question.title}"吗？此操作不可恢复。`,
      confirmText: '删除',
      confirmColor: '#f53f3f'
    });

    if (!res.confirm) return;

    try {
      const result = await deleteQuestion(question.id);
      if (result.success) {
        Taro.showToast({ title: '已删除', icon: 'success' });
        loadQuestions();
      }
    } catch (error) {
      console.error('[Parent] 删除失败:', error);
      Taro.showToast({ title: '操作失败', icon: 'none' });
    }
  };

  const handleViewProgress = (question: QuestionSet) => {
    Taro.navigateTo({
      url: `/pages/progress/index?id=${question.id}&title=${encodeURIComponent(question.title)}`
    });
  };

  const handleDownloadSample = () => {
    const sampleUrl = `${API_BASE_URL}/static/kaotiyangli.md`;
    Taro.showLoading({ title: '下载中...' });
    Taro.downloadFile({
      url: sampleUrl,
      success: (res) => {
        Taro.hideLoading();
        if (res.statusCode === 200) {
          Taro.openDocument({
            filePath: res.tempFilePath,
            fileType: 'md',
            success: () => {
              console.log('[Parent] 样例下载成功');
            },
            fail: () => {
              // 兜底：直接显示下载路径
              Taro.showModal({
                title: '样例链接',
                content: sampleUrl,
                showCancel: false
              });
            }
          });
        } else {
          Taro.showToast({ title: '下载失败', icon: 'none' });
        }
      },
      fail: (err) => {
        Taro.hideLoading();
        console.error('[Parent] 下载样例失败:', err);
        Taro.showToast({ title: '下载失败', icon: 'none' });
      }
    });
  };

  const handleOpenAIGenerate = () => {
    Taro.navigateTo({ url: '/pages/ai-generate/index' });
  };

  if (!isLoggedIn || user?.role !== 'parent') {
    return (
      <View className={styles.pageContainer}>
        <View className={styles.loginPrompt}>
          <Text className={styles.promptTitle}>需要家长权限</Text>
          <Text className={styles.promptText}>请使用家长账号登录以管理题单</Text>
          <Button
            className={styles.loginButton}
            onClick={() => Taro.switchTab({ url: '/pages/login/index' })}
          >
            去登录
          </Button>
        </View>
      </View>
    );
  }

  return (
    <View className={styles.pageContainer}>
      <View className={styles.header}>
        <Text className={styles.welcome}>您好，{user.name}</Text>
        <Text className={styles.subHint}>上传题单并查看孩子的学习进度</Text>
      </View>

      <Text className={styles.sectionTitle}>上传题单</Text>

      <View className={styles.uploadCard} onClick={handleUpload}>
        <Text className={styles.uploadIcon}>📤</Text>
        <Text className={styles.uploadText}>
          {uploading ? '上传中...' : '点击上传 Markdown 题目文件'}
        </Text>
        <Text className={styles.uploadHint}>支持 .md 格式的题目文件</Text>
      </View>

      <View className={styles.quickActions}>
        <View className={styles.actionBtn} onClick={handleDownloadSample}>
          <Text className={styles.actionIcon}>📋</Text>
          <Text className={styles.actionLabel}>下载样例</Text>
        </View>
        <View className={`${styles.actionBtn} ${styles.aiBtn}`} onClick={handleOpenAIGenerate}>
          <Text className={styles.actionIcon}>🤖</Text>
          <Text className={styles.actionLabel}>AI 出题</Text>
        </View>
      </View>

      <Text className={styles.sectionTitle}>已上传题单 ({questions.length})</Text>

      {loading && questions.length === 0 ? (
        <View className={styles.loading}>正在加载...</View>
      ) : questions.length === 0 ? (
        <View className={styles.emptyState}>
          <Text className={styles.emptyIcon}>📋</Text>
          <Text className={styles.emptyText}>暂无题单，点击上方按钮上传</Text>
        </View>
      ) : (
        <View className={styles.questionsList}>
          {questions.map((question) => (
            <View key={question.id} className={styles.questionItem}>
              {/* 第一行：标题（占满宽度） */}
              <Text className={styles.questionTitle}>{question.title}</Text>

              {/* 第二行：左侧元数据 + 右侧操作按钮（高度锁死） */}
              <View className={styles.questionRow}>
                <View className={styles.questionMeta}>
                  <Text className={styles.metaItem}>共 {question.totalQuestions} 题</Text>
                  <Text className={styles.metaItem}>进度 {question.progress}%</Text>
                  <Text
                    className={`${styles.statusTag} ${question.stopped ? styles.statusStopped : styles.statusActive}`}
                  >
                    {question.stopped ? '已停止' : '可答题'}
                  </Text>
                </View>
                <View className={styles.questionActions}>
                  <Button
                    className={styles.progressButton}
                    onClick={() => handleViewProgress(question)}
                  >
                    进度
                  </Button>
                  {question.stopped ? (
                    <Button
                      className={styles.actionButton}
                      onClick={() => handleResume(question)}
                    >
                      恢复
                    </Button>
                  ) : (
                    <Button
                      className={`${styles.actionButton} ${styles.stopButton}`}
                      onClick={() => handleStop(question)}
                    >
                      停止
                    </Button>
                  )}
                  <Button
                    className={`${styles.actionButton} ${styles.deleteButton}`}
                    onClick={() => handleDelete(question)}
                  >
                    删除
                  </Button>
                </View>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

export default ParentPage;
