import { useState } from 'react';

export function guideText(className?: string, code?: string) {
  return [
    '소화 탐구 랩 · 3차시 프로젝트 안내',
    className ? `학급: ${className}${code ? ` (입장 코드 ${code})` : ''}` : '',
    '',
    '[입장 방법]',
    '1. 브라우저에서 앱 주소를 엽니다. (태블릿: Chrome/Safari 등)',
    '2. "학생으로 입장"을 누르고 학급 코드(4자리), 번호, 이름을 입력합니다. 계정은 만들지 않습니다.',
    '3. 번호와 이름은 선생님의 확인용으로만 쓰입니다. 다른 개인정보는 입력하지 마세요.',
    '',
    '[차시별 활동]',
    '1차시 소화 과정: 소화관 순서 → 영양소별 소화 예측 → 시뮬레이션 관찰 → 우리 학교 급식 적용 → 개념 확인',
    '2차시 효소 실험: 실험 설계(변인 통제) → 시뮬레이션 최대 8회(시행 전 예측 필수) → 결과 해석 → 모둠 실제 실험 기록',
    '3차시 비교·발표: 시뮬레이션과 실제 실험 비교 → CER 결론 작성 → 선생님 승인 후 갤러리 공개·동료 피드백',
    '',
    '[약속]',
    '- 시뮬레이션은 최대 8회만 시행할 수 있습니다. 조건을 바꾸기 전에 무엇이 달라질지 먼저 예측하세요.',
    '- 예측은 제출하면 수정할 수 없습니다. 이유를 충분히 적은 뒤 제출하세요.',
    '- 시뮬레이션은 실제 실험을 흉내 낸 교육용 모델입니다. 실제 실험 결과와 다를 수 있으며, 실제 실험 결과는 따로 기록합니다.',
    '- 친구의 결론에는 근거와 예의를 지켜 피드백을 남깁니다. 선생님이 승인한 결론만 이름과 함께 공개됩니다.',
    '- 실제 실험에서 가열할 때는 보안경과 장갑을 쓰고, 시험관 입구를 사람이 없는 쪽으로 향하게 합니다.',
    '',
    '[준비물] 태블릿, 필기도구, 모둠 번호(모둠 코드)',
  ].filter((l, i, arr) => !(l === '' && i > 0 && arr[i - 1] === '')).join('\n');
}

export default function StudentGuide({ className, code, compact }: { className?: string; code?: string; compact?: boolean }) {
  const [msg, setMsg] = useState('');
  async function copy() {
    const text = guideText(className, code);
    try {
      await navigator.clipboard.writeText(text);
      setMsg('안내문을 복사했습니다.');
    } catch {
      setMsg('복사가 되지 않으면 아래 내용을 길게 눌러 직접 복사하세요.');
    }
  }
  return (
    <div className="card">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div className="eyebrow">학생 안내문</div>
          <h3 style={{ marginTop: 4 }}>소화 탐구 랩 · 3차시 프로젝트 안내</h3>
          {(className || code) && (
            <p style={{ margin: '4px 0' }}>
              <b>{className}</b>{code && <> · 입장 코드 <span className="chip blue" style={{ fontSize: 18, fontWeight: 700 }}>{code}</span></>}
            </p>
          )}
        </div>
        {!compact && <span className="sticker st-sky no-print">🧪</span>}
      </div>

      <div className="grid2" style={{ marginTop: 12 }}>
        <div className="card-soft">
          <b>입장 방법</b>
          <ol className="checklist">
            <li>브라우저에서 앱 주소를 엽니다. (태블릿: Chrome/Safari 등)</li>
            <li><b>학생으로 입장</b>을 누르고 <b>학급 코드(4자리)·번호·이름</b>을 입력합니다. 계정은 만들지 않습니다.</li>
            <li>번호와 이름은 선생님 확인용으로만 쓰입니다. 다른 개인정보는 입력하지 않습니다.</li>
          </ol>
        </div>
        <div className="card-soft">
          <b>차시별 활동</b>
          <ul className="checklist">
            <li><b>1차시 소화 과정</b> — 소화관 순서 → 영양소별 소화 예측 → 시뮬레이션 관찰 → 급식 적용 → 개념 확인</li>
            <li><b>2차시 효소 실험</b> — 실험 설계 → 시뮬레이션 최대 8회(시행 전 예측) → 결과 해석 → 모둠 실제 실험 기록</li>
            <li><b>3차시 비교·발표</b> — 시뮬레이션·실제 실험 비교 → CER 결론 → 승인 후 갤러리 공개·동료 피드백</li>
          </ul>
        </div>
      </div>

      <div className="note warnbox">
        <b>활동 약속</b>
        <ul className="checklist">
          <li>시뮬레이션은 최대 <b>8회</b>만 시행할 수 있습니다. 조건을 바꾸기 전에 무엇이 달라질지 먼저 예측하세요.</li>
          <li>예측은 제출하면 <b>수정할 수 없습니다.</b> 이유를 충분히 적은 뒤 제출하세요.</li>
          <li>시뮬레이션은 실제 실험을 흉내 낸 <b>교육용 모델</b>입니다. 실제 실험 결과와 다를 수 있고, 실제 실험 결과는 따로 기록합니다.</li>
          <li>친구의 결론에는 근거와 예의를 지켜 피드백을 남깁니다. <b>선생님이 승인한 결론만 이름과 함께</b> 공개됩니다.</li>
          <li>실제 실험에서 가열할 때는 보안경·장갑을 쓰고, 시험관 입구를 사람이 없는 쪽으로 향하게 합니다.</li>
        </ul>
      </div>
      <p className="small"><b>준비물:</b> 태블릿, 필기도구, 모둠 번호(모둠 코드)</p>

      {!compact && (
        <div className="row no-print">
          <button className="ghost" onClick={copy}>안내문 복사</button>
          <button className="ghost" onClick={() => window.print()}>안내문 인쇄</button>
          {msg && <span className="small">{msg}</span>}
        </div>
      )}
    </div>
  );
}
