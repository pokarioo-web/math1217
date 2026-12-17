// localStorage 학습 이력 타입 (PRD 7.2, 10.8)

import type { DescentState } from '../engine/remediation';

export const STORAGE_KEY = 'math_ladder_progress_v1';
export const BACKUP_KEY = 'math_ladder_progress_backup';
export const SCHEMA_VERSION = 1;

export type Theme = 'light' | 'dark';
export type Character = 'girl' | 'boy';

/** 마지막 진단 응시 기록 (결과 화면을 다시 보여 주기 위함) */
export interface AttemptRecord {
  questionIds: string[];
  answers: Record<string, string>;
  finishedAt: string;
}

export interface UnitRecord {
  attempts: number;
  lastAttempt?: AttemptRecord;
  lastScore: number | null;
  bestScore: number | null;
  passed: boolean;
  fullyMastered: boolean;
  seenQuestionIds: string[];
  activeRemediationQueue: string[];
  remediationSkipped: boolean;
  masteredNodes: string[];
  /** 이번 진단 회차의 계단 확인(2문항)을 통과한 노드. 맵에 '통과' 색으로 표시 (D12). 새 진단 때 비운다. */
  checkPassedNodes?: string[];
}

export interface NodeProgress {
  currentStep: 1 | 2 | 3 | 4;
  practiceSolvedCount: number;
  seenCheckIds: string[];
  seenQuizIds: string[];
  isMastered: boolean;
}

export interface DiagnosticSession {
  kind: 'diagnostic';
  unitId: string;
  questionIds: string[];
  answers: Record<string, string>;
  currentIndex: number;
  /** 응시를 마치면 저장할 seenQuestionIds (중도 포기 시 문항을 소모하지 않도록 완료 때만 반영) */
  nextSeenIds: string[];
  updatedAt: string;
}

export interface RemediationSession {
  kind: 'remediation';
  unitId: string;
  /** 지금 처리 중인 정복 큐 항목 (하강 시작 노드) */
  entryNodeId: string;
  /** 계단 하강 상태. done이면 학습 단계(learnPlan[learnIndex]를 4스텝 학습) */
  descent: DescentState;
  learnIndex: number;
  updatedAt: string;
}

export type ActiveSession = DiagnosticSession | RemediationSession;

export interface ProgressData {
  schemaVersion: number;
  theme: Theme;
  character: Character | null;
  unitRecords: Record<string, UnitRecord>;
  nodeProgress: Record<string, NodeProgress>;
  activeSession?: ActiveSession;
}

export function createEmptyProgress(): ProgressData {
  return {
    schemaVersion: SCHEMA_VERSION,
    theme: 'light',
    character: null,
    unitRecords: {},
    nodeProgress: {},
  };
}

export function createEmptyUnitRecord(): UnitRecord {
  return {
    attempts: 0,
    lastScore: null,
    bestScore: null,
    passed: false,
    fullyMastered: false,
    seenQuestionIds: [],
    activeRemediationQueue: [],
    remediationSkipped: false,
    masteredNodes: [],
  };
}

export function createEmptyNodeProgress(): NodeProgress {
  return {
    currentStep: 1,
    practiceSolvedCount: 0,
    seenCheckIds: [],
    seenQuizIds: [],
    isMastered: false,
  };
}
