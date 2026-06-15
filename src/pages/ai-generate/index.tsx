import React, { useState } from 'react';
import { View, Text, Input, Textarea, Button, ScrollView } from '@tarojs/components';
import Taro from '@tarojs/taro';
import styles from './index.module.scss';
import { aiGenerate, aiPublish } from '../../services/api';
import type { AiGenerateResponse, AiPublishResponse } from '../../types';

type Subject = 'math' | 'cs' | 'chinese' | 'english';
type Grade = 'basic' | 'intermediate' | 'advanced';

interface SubjectOption {
  value: Subject;
  icon: string;
  label: string;
}

interface GradeOption {
  value: Grade;
  icon: string;
  label: string;
}

const SUBJECTS: SubjectOption[] = [
  { value: 'math', icon: '📐', label: '数学' },
  { value: 'cs', icon: '💻', label: '计算机' },
  { value: 'chinese', icon: '📚', label: '语文' },
  { value: 'english', icon: '🌍', label: '英语' }
];

const GRADES: GradeOption[] = [
  { value: 'basic', icon: '🌱', label: '基础' },
  { value: 'intermediate', icon: '🌿', label: '进阶' },
  { value: 'advanced', icon: '🌳', label: '高级' }
];

type Step = 'form' | 'preview';

const AiGeneratePage: React.FC = () => {
  const [step, setStep] = useState<Step>('form');
  const [subject, setSubject] = useState<Subject | null>(null);
  const [grade, setGrade] = useState<Grade | null>(null);
  const [title, setTitle] = useState('');
  const [scope, setScope] = useState('');
  const [singleCount, setSingleCount] = useState('0');
  const [multiCount, setMultiCount] = useState('0');
  const [tfCount, setTfCount] = useState('0');

  const [generating, setGenerating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [formStatus, setFormStatus] = useState<{ type: 'error' | 'loading'; msg: string } | null>(null);
  const [publishStatus, setPublishStatus] = useState<{ type: 'error' | 'success'; msg: string } | null>(null);
  const [generatedMd, setGeneratedMd] = useState('');

  const handleCountChange = (setter: (v: string) => void) => (e: any) => {
    const v = e.detail.value.replace(/[^\d]/g, '');
    setter(v);
  };

  const resetForm = () => {
    setSubject(null);
    setGrade(null);
    setTitle('');
    setScope('');
    setSingleCount('0');
    setMultiCount('0');
    setTfCount('0');
    setFormStatus(null);
    setGeneratedMd('');
  };

  const handleGenerate = async () => {
    if (!subject || !grade) {
      setFormStatus({ type: 'error', msg: '请选择学科和难度' });
      return;
    }
    const sc = parseInt(singleCount) || 0;
    const mc = parseInt(multiCount) || 0;
    const tfc = parseInt(tfCount) || 0;
    if (sc + mc + tfc === 0) {
      setFormStatus({ type: 'error', msg: '请至少选择一种题目类型并填写数量' });
      return;
    }

    setGenerating(true);
    setFormStatus({ type: 'loading', msg: 'AI 正在出题，请稍候...' });

    try {
      const res: AiGenerateResponse = await aiGenerate({
        subject,
        grade,
        scope,
        singleChoiceCount: sc,
        multipleChoiceCount: mc,
        trueFalseCount: tfc,
        title
      });

      if (res.success && res.markdown) {
        setGeneratedMd(res.markdown);
        setStep('preview');
        setFormStatus(null);
      } else {
        setFormStatus({ type: 'error', msg: res.message || '生成失败' });
      }
    } catch (err: any) {
      console.error('[AIGenerate] 生成失败:', err);
      setFormStatus({ type: 'error', msg: '生成失败，请重试' });
    } finally {
      setGenerating(false);
    }
  };

  const handlePublish = async () => {
    if (!generatedMd) return;

    const confirm = await Taro.showModal({
      title: '发布题单',
      content: '确认发布该 AI 生成的题单吗？'
    });
    if (!confirm.confirm) return;

    setPublishing(true);
    setPublishStatus(null);

    try {
      const res: AiPublishResponse = await aiPublish({
        subject: subject!,
        grade: grade!,
        scope,
        markdown: generatedMd,
        title
      });

      if (res.success) {
        setPublishStatus({ type: 'success', msg: `发布成功！共 ${res.questionCount || 0} 题` });
        setTimeout(() => {
          Taro.navigateBack();
        }, 1500);
      } else {
        setPublishStatus({ type: 'error', msg: res.message || '发布失败' });
      }
    } catch (err: any) {
      console.error('[AIGenerate] 发布失败:', err);
      setPublishStatus({ type: 'error', msg: '发布失败，请重试' });
    } finally {
      setPublishing(false);
    }
  };

  const handleBackToForm = () => {
    setStep('form');
    setPublishStatus(null);
  };

  return (
    <View className={styles.pageContainer}>
      <View className={styles.header}>
        <Text className={styles.headerTitle}>🤖 AI 智能出题</Text>
        <Text className={styles.headerSub}>填写信息，AI 自动为您生成题目</Text>
      </View>

      {step === 'form' ? (
        <ScrollView scrollY>
          {/* 学科 */}
          <View className={styles.section}>
            <Text className={styles.sectionTitle}>
              <Text className={styles.required}>学科</Text>
            </Text>
            <View className={styles.choiceRow}>
              {SUBJECTS.map((s) => (
                <View
                  key={s.value}
                  className={`${styles.choice} ${subject === s.value ? styles.choiceActive : ''}`}
                  onClick={() => setSubject(s.value)}
                >
                  <Text className={styles.choiceIcon}>{s.icon}</Text>
                  <Text>{s.label}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* 难度 */}
          <View className={styles.section}>
            <Text className={styles.sectionTitle}>
              <Text className={styles.required}>难度</Text>
            </Text>
            <View className={styles.choiceRow}>
              {GRADES.map((g) => (
                <View
                  key={g.value}
                  className={`${styles.choice} ${grade === g.value ? styles.choiceActive : ''}`}
                  onClick={() => setGrade(g.value)}
                >
                  <Text className={styles.choiceIcon}>{g.icon}</Text>
                  <Text>{g.label}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* 标题 */}
          <View className={styles.section}>
            <Text className={styles.sectionTitle}>题目标题（可选）</Text>
            <Input
              className={styles.input}
              value={title}
              onInput={(e) => setTitle(e.detail.value)}
              placeholder="例如：计算机数组类初级题"
            />
          </View>

          {/* 范围 */}
          <View className={styles.section}>
            <Text className={styles.sectionTitle}>出题范围（可选）</Text>
            <Textarea
              className={styles.textarea}
              value={scope}
              onInput={(e) => setScope(e.detail.value)}
              placeholder="例如：变量、函数、字符串、一维数组、排序、算法"
            />
          </View>

          {/* 题目类型 */}
          <View className={styles.section}>
            <Text className={styles.sectionTitle}>
              <Text className={styles.required}>题目类型和数量</Text>
            </Text>
            <View className={styles.countGrid}>
              <View className={styles.countItem}>
                <Text className={styles.countLabel}>单选题</Text>
                <Input
                  className={styles.countInput}
                  type="number"
                  value={singleCount}
                  onInput={handleCountChange(setSingleCount)}
                />
              </View>
              <View className={styles.countItem}>
                <Text className={styles.countLabel}>多选题</Text>
                <Input
                  className={styles.countInput}
                  type="number"
                  value={multiCount}
                  onInput={handleCountChange(setMultiCount)}
                />
              </View>
              <View className={styles.countItem}>
                <Text className={styles.countLabel}>判断题</Text>
                <Input
                  className={styles.countInput}
                  type="number"
                  value={tfCount}
                  onInput={handleCountChange(setTfCount)}
                />
              </View>
            </View>
          </View>

          {formStatus && (
            <View
              className={`${styles.formStatus} ${
                formStatus.type === 'error' ? styles.formStatusError : styles.formStatusLoading
              }`}
            >
              {formStatus.msg}
            </View>
          )}
        </ScrollView>
      ) : (
        <View>
          <View className={styles.previewContainer}>
            <Text className={styles.previewTitle}>📋 题目预览</Text>
            <View className={styles.markdown}>{generatedMd}</View>
          </View>

          {publishStatus && (
            <View
              className={`${styles.formStatus} ${
                publishStatus.type === 'success' ? styles.formStatusSuccess : styles.formStatusError
              }`}
              style={{ margin: '0 32rpx 24rpx' }}
            >
              {publishStatus.msg}
            </View>
          )}
        </View>
      )}

      <View className={styles.bottomBar}>
        {step === 'form' ? (
          <>
            <Button
              className={`${styles.bottomBtn} ${styles.btnSecondary}`}
              onClick={resetForm}
              disabled={generating}
            >
              重置
            </Button>
            <Button
              className={`${styles.bottomBtn} ${styles.btnPrimary}`}
              onClick={handleGenerate}
              disabled={generating}
              loading={generating}
            >
              {generating ? '生成中...' : '✨ 生成题目'}
            </Button>
          </>
        ) : (
          <>
            <Button
              className={`${styles.bottomBtn} ${styles.btnSecondary}`}
              onClick={handleBackToForm}
              disabled={publishing}
            >
              ← 返回修改
            </Button>
            <Button
              className={`${styles.bottomBtn} ${styles.btnSuccess}`}
              onClick={handlePublish}
              disabled={publishing}
              loading={publishing}
            >
              {publishing ? '发布中...' : '✅ 发布题单'}
            </Button>
          </>
        )}
      </View>
    </View>
  );
};

export default AiGeneratePage;
