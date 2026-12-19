import { useState } from 'react';
import { store } from './lib/store';
import Student from './student/Student';
import Teacher from './teacher/Teacher';
import StudentGuide from './StudentGuide';

export default function App() {
  const [role, setRole] = useState<'home' | 'student' | 'teacher'>(() => (location.hash === '#teacher' ? 'teacher' : 'home'));
  const [guide, setGuide] = useState(false);
  const go = (r: 'home' | 'student' | 'teacher') => { location.hash = r === 'teacher' ? '#teacher' : ''; setRole(r); };
  return (
    <>
      <header className="appbar">
        <div className="appbar-in">
          <button className="brand" onClick={() => go('home')} aria-label="처음으로">
            <span className="sticker sm st-sky">🧪</span>
            <span className="brand-name">소화 탐구 랩</span>
          </button>
          <div className="row">
            {store.mode === 'local' && <span className="chip orange">체험 모드 · 이 기기에만 저장</span>}
            {role !== 'home' && <button className="ghost sm" onClick={() => go('home')}>처음으로</button>}
          </div>
        </div>
      </header>
      <main className="wrap">
        {role === 'home' && (
          <>
            <div style={{ padding: '20px 0 6px' }}>
              <div className="eyebrow">중학교 과학 · 소화 단원 · 3차시 프로젝트</div>
              <div className="hero-title">예측하고, 실험하고,<br />근거로 설명하는 소화 탐구</div>
              <p className="hero-sub">시뮬레이션으로 먼저 예측하고, 실제 실험과 비교한 뒤, 내 주장을 근거와 함께 정리합니다. 태블릿 1대로 개별 활동과 모둠 실험 기록을 모두 할 수 있습니다.</p>
            </div>

            <div className="grid2" style={{ marginTop: 16 }}>
              <div className="card elevated role-card">
                <span className="sticker st-teal">🧑‍🔬</span>
                <div className="eyebrow">학생</div>
                <h3>학생으로 입장</h3>
                <p className="small" style={{ margin: 0 }}>선생님이 알려 준 학급 코드와 번호·이름으로 입장합니다. 계정을 만들지 않습니다. 3차시 활동을 차례대로 진행하세요.</p>
                <button onClick={() => go('student')}>학생으로 입장</button>
              </div>
              <div className="card role-card">
                <span className="sticker st-purple">🧑‍🏫</span>
                <div className="eyebrow">교사</div>
                <h3>교사 화면</h3>
                <p className="small" style={{ margin: 0 }}>실시간 진행 현황, 학생별 포트폴리오·루브릭 평가, CER 공개 승인, 모둠 실험 확인, CSV 내보내기까지 한 곳에서 관리합니다.</p>
                <button className="ghost" onClick={() => go('teacher')}>교사 화면 열기</button>
              </div>
            </div>

            <div className="card">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div>
                  <div className="eyebrow">수업 흐름</div>
                  <h3 style={{ marginTop: 4 }}>예측 → 관찰 → 비교 → 설명</h3>
                </div>
              </div>
              <div className="grid3" style={{ marginTop: 8 }}>
                <div className="card-soft">
                  <span className="sticker sm st-sky">1</span>
                  <p style={{ marginTop: 8, marginBottom: 0 }}><b>1차시 · 소화 과정</b><br /><span className="small">소화관 순서, 영양소별 소화 기관 예측, 급식 메뉴 적용, 개념 확인</span></p>
                </div>
                <div className="card-soft">
                  <span className="sticker sm st-orange">2</span>
                  <p style={{ marginTop: 8, marginBottom: 0 }}><b>2차시 · 효소 실험</b><br /><span className="small">변인 통제 설계, 아밀레이스 가상 실험(최대 8회), 결과 해석, 모둠 실제 실험 기록</span></p>
                </div>
                <div className="card-soft">
                  <span className="sticker sm st-green">3</span>
                  <p style={{ marginTop: 8, marginBottom: 0 }}><b>3차시 · 비교와 발표</b><br /><span className="small">시뮬레이션과 실제 실험 비교, CER 결론, 승인 후 갤러리 공개·동료 피드백</span></p>
                </div>
              </div>
              <hr className="divider" />
              <div className="row">
                <button className="ghost" onClick={() => setGuide(g => !g)}>{guide ? '학생 안내문 닫기' : '학생 안내문 미리 보기'}</button>
                <span className="small">교사 화면의 ‘운영·안내’에서 학급 코드가 들어간 안내문을 복사·인쇄할 수 있습니다.</span>
              </div>
            </div>
            {guide && <StudentGuide />}
            <p className="small" style={{ textAlign: 'center', marginTop: 24 }}>교육용 시뮬레이션은 실제 실험의 경향을 단순화한 모델입니다. · 학생은 번호와 이름 외의 개인정보를 입력하지 않습니다.</p>
          </>
        )}
        {role === 'student' && <Student onExit={() => go('home')} />}
        {role === 'teacher' && <Teacher onExit={() => go('home')} />}
      </main>
    </>
  );
}
