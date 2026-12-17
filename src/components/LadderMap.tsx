// 계단형 선수학습 맵 (PRD 4.1, D11, D12)
//   위: 현재 단원, 아래로 갈수록 낮은 학년. 화면 번호는 가장 낮은 학년이 1계단.
//   통과(확인 통과 또는 정복)한 노드·계단은 초록색으로 표시한다.

import { nodeLabel } from '../data/nodes';
import { displayStep } from '../engine/remediation';
import type { Unit } from '../types/curriculum';
import type { ProgressData } from '../types/progress';

interface Props {
  unit: Unit;
  queue: string[];
  progress: ProgressData;
  /** 지금 체크·학습 중인 노드 */
  currentNodeId?: string | null;
  /** 이번 역추적에서 학습할 노드 */
  learnPlan?: string[];
  compact?: boolean;
}

export function LadderMap({ unit, queue, progress, currentNodeId, learnPlan = [], compact = false }: Props) {
  const passedNodes = progress.unitRecords[unit.id]?.checkPassedNodes ?? [];
  const isCleared = (id: string) => Boolean(progress.nodeProgress[id]?.isMastered) || passedNodes.includes(id);

  return (
    <section className={`ladder${compact ? ' ladder-compact' : ''}`} aria-label="계단형 선수학습 맵">
      {!compact && <h2>선수학습 계단</h2>}
      <div className="ladder-step" style={{ ['--depth' as string]: 0 }}>
        <div className="ladder-card ladder-current">
          <small>현재 단원</small>
          <strong>
            {unit.grade}-{unit.semester} {unit.title}
          </strong>
        </div>
      </div>
      {unit.prerequisiteChain.map((s) => {
        const stepCleared = s.nodeIds.every(isCleared);
        return (
          <div
            key={s.step}
            className={`ladder-step${stepCleared ? ' step-cleared' : ''}`}
            style={{ ['--depth' as string]: s.step }}
          >
            <span className="ladder-label">{displayStep(unit, s.step)}계단</span>
            <div className="ladder-nodes">
              {s.nodeIds.map((id) => {
                const cleared = isCleared(id);
                const active = id === currentNodeId;
                const pending = !cleared && (queue.includes(id) || learnPlan.includes(id));
                const cls = ['ladder-card', cleared && !active && 'node-cleared', pending && 'node-queued', active && 'node-active']
                  .filter(Boolean)
                  .join(' ');
                return (
                  <div
                    key={id}
                    className={cls}
                    aria-current={active ? 'step' : undefined}
                    aria-label={`${nodeLabel(id)}${cleared ? ', 통과' : pending ? ', 학습 필요' : ''}`}
                  >
                    <strong>{nodeLabel(id)}</strong>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </section>
  );
}
