import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../App';
import { authApi } from '../api/auth';
import { Brand } from '../components/Brand';
export function WorkspacePage() {
  const { user, setUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { document.title = '내 공간 · Flow'; }, []);
  if (!user) return <Navigate to="/login" replace />;
  async function logout() {
    if (busy) return; setBusy(true); setError('');
    try { await authApi.logout(); setUser(null); }
    catch (error) { setError(error instanceof Error ? error.message : '로그아웃하지 못했습니다. 다시 시도해 주세요.'); }
    finally { setBusy(false); }
  }
  return <div className="workspace-body"><header className="workspace-header"><Brand dark home="/app" /><div className="account-actions"><span className="user-avatar" aria-hidden="true">{Array.from(user.name)[0]}</span><span id="header-name">{user.name}</span><button className="secondary-button" onClick={logout} disabled={busy}>{busy ? '로그아웃 중…' : '로그아웃'}</button></div></header>
    <main className="workspace-main"><div className="section-kicker"><span /><p>MY SPACE</p></div><h1>{user.name}님, 반가워요.</h1><p className="workspace-description">함께할 일의 시작을 위한 나만의 공간입니다.</p>
      {error && <div className="form-error" role="alert">{error}</div>}
      <section className="account-card" aria-labelledby="account-title"><div className="card-heading"><h2 id="account-title">내 계정</h2><span className="status-pill"><span />로그인됨</span></div><dl><div><dt>이름</dt><dd>{user.name}</dd></div><div><dt>이메일</dt><dd>{user.email}</dd></div><div><dt>가입일</dt><dd>{new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long' }).format(new Date(user.createdAt))}</dd></div></dl></section>
      <section className="empty-workspace" aria-labelledby="empty-title"><div className="empty-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 7h18v13H3zM3 7V4h7l3 3M8 12h8M12 9v6" /></svg></div><h2 id="empty-title">우리의 협업은 여기서 시작됩니다</h2><p>아직 만들어진 프로젝트가 없습니다.<br />프로젝트와 팀 공간은 다음 단계에서 추가됩니다.</p><span className="quiet-label">첫걸음 완료 · 계정 준비됨</span></section>
    </main><footer className="workspace-footer">© {new Date().getFullYear()} Flow · 함께 일하는 우리의 공간</footer></div>;
}
