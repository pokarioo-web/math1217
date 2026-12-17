// 2계층 AI 보조 진단 호출 지점 (D4: 1차 개발에서는 비활성)
//
// 규칙으로 분류하지 못한 오답(category === null)에 대해서만 호출한다.
// 나중에 서버리스 프록시를 붙일 때 createAiAnalyzer만 교체하면 된다.

import type { Question } from '../types/curriculum';

export interface AiAnalysisRequest {
  question: Pick<Question, 'questionText' | 'correctAnswer' | 'answerType'>;
  studentAnswer: string;
}

export interface AiAnalysisResult {
  /** 학생 눈높이의 한 줄 원인 추론 */
  oneLineReason: string;
}

export interface AiAnalyzer {
  readonly enabled: boolean;
  analyze(req: AiAnalysisRequest, signal?: AbortSignal): Promise<AiAnalysisResult | null>;
}

export const disabledAnalyzer: AiAnalyzer = {
  enabled: false,
  analyze: async () => null,
};

export function createAiAnalyzer(): AiAnalyzer {
  return disabledAnalyzer;
}
