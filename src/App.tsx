import { useState } from 'react';
import { store } from './lib/store';
import Student from './student/Student';
import Teacher from './teacher/Teacher';

export default function App() {
  const [role, setRole] = useState<'home' | 'student' | 'teacher'>(() => (location.hash === '#teacher' ? 'teacher' : 'home'));
  const go = (r: 'home' | 'student' | 'teacher') => { location.hash = r === 'teacher' ? '#teacher' : ''; setRole(r); };
  return (
    <div className="wrap">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h1 style={{ cursor: 'pointer' }} onClick={() => go('home')}>🧪 소화 탐구 랩</h1>
        {store.mode === 'local' && <span className="note">체험 모드: 이 기기에만 저장됩니다(Supabase 미설정)</span>}
      </div>
      {role === 'home' && (
        <div className="card">
          <p>중학교 과학 · 소화 단원 3차시 프로젝트 (시뮬레이션 → 실제 실험 → 비교 발표)</p>
          <div className="row"><button onClick={() => go('student')}>학생으로 입장</button><button className="ghost" onClick={() => go('teacher')}>교사 화면</button></div>
        </div>
      )}
      {role === 'student' && <Student onExit={() => go('home')} />}
      {role === 'teacher' && <Teacher onExit={() => go('home')} />}
    </div>
  );
}
