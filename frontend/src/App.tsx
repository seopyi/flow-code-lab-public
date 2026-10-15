import { createContext, useContext, useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { authApi, ApiError } from './api/auth';
import type { User } from './types/auth';
import { AuthPage } from './pages/AuthPage';
import { WorkspacePage } from './pages/WorkspacePage';
const AuthContext = createContext<{ user: User | null; setUser: Dispatch<SetStateAction<User | null>> } | null>(null);
export function useAuth() { const value = useContext(AuthContext); if (!value) throw new Error('Auth context missing'); return value; }
export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  async function refresh() {
    try { const result = await authApi.me(); setUser(result.user); setError(''); }
    catch (error) { if (error instanceof ApiError && error.status === 401) { setUser(null); setError(''); } else setError(error instanceof Error ? error.message : '계정 정보를 불러올 수 없습니다.'); }
    finally { setLoaded(true); }
  }
  useEffect(() => {
    void refresh();
    const visible = () => { if (!document.hidden) void refresh(); };
    window.addEventListener('pageshow', visible); document.addEventListener('visibilitychange', visible);
    return () => { window.removeEventListener('pageshow', visible); document.removeEventListener('visibilitychange', visible); };
  }, []);
  if (!loaded || error) return <main className="workspace-main"><p role={error ? 'alert' : 'status'}>{error || '계정을 확인하는 중…'}</p>{error && <button className="secondary-button" onClick={() => void refresh()}>다시 시도</button>}</main>;
  return <AuthContext.Provider value={{ user, setUser }}><BrowserRouter><Routes>
    <Route path="/login" element={<AuthPage key="login" />} /><Route path="/signup" element={<AuthPage key="signup" signup />} />
    <Route path="/app" element={<WorkspacePage />} /><Route path="/" element={<Navigate to={user ? '/app' : '/login'} replace />} />
    <Route path="*" element={<main className="workspace-main"><h1>페이지를 찾을 수 없습니다.</h1><a href="/">홈으로 돌아가기</a></main>} />
  </Routes></BrowserRouter></AuthContext.Provider>;
}
