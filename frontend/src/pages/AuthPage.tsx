import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../App';
import { authApi, ApiError } from '../api/auth';
import { StoryPanel } from '../components/StoryPanel';

function PasswordField({ name, label, error, signup }: { name: string; label: string; error?: string; signup: boolean }) {
  const [visible, setVisible] = useState(false);
  return <div className="field"><label htmlFor={name}>{label}</label><div className="password-wrap">
    <input id={name} name={name} type={visible ? 'text' : 'password'} autoComplete={signup ? 'new-password' : 'current-password'} placeholder={name === 'passwordConfirm' ? '비밀번호를 한 번 더 입력하세요' : signup ? '8자 이상 비밀번호' : '비밀번호를 입력하세요'} required minLength={8} maxLength={128} aria-invalid={!!error} aria-describedby={`${name}-error`} />
    <button type="button" className="password-toggle" aria-label={`${label} ${visible ? '숨기기' : '표시'}`} aria-pressed={visible} onClick={() => setVisible(!visible)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg></button>
  </div>{signup && name === 'password' && <p className="field-hint">8~128자를 사용해 주세요.</p>}<p className="field-error" id={`${name}-error`}>{error}</p></div>;
}
export function AuthPage({ signup = false }: { signup?: boolean }) {
  const { user, setUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { document.title = `${signup ? '회원가입' : '로그인'} · Flow`; }, [signup]);
  if (user) return <Navigate to="/app" replace />;
  const other = signup ? '/login' : '/signup';
  const otherLabel = signup ? '로그인' : '회원가입';
  function focusField(field: string) { (form.current?.elements.namedItem(field) as HTMLInputElement | null)?.focus(); }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    setErrors({}); setMessage('');
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name') || '').trim();
    const email = String(data.get('email') || '').trim();
    const password = String(data.get('password') || '');
    const passwordConfirm = String(data.get('passwordConfirm') || '');
    const invalid: Record<string, string> = {};
    if (signup && (name.length < 2 || name.length > 40)) invalid.name = '이름은 2~40자로 입력해 주세요.';
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) invalid.email = '올바른 이메일 주소를 입력해 주세요.';
    if (password.length < 8 || password.length > 128) invalid.password = '비밀번호는 8~128자로 입력해 주세요.';
    if (signup && password !== passwordConfirm) invalid.passwordConfirm = '비밀번호가 일치하지 않습니다.';
    if (Object.keys(invalid).length) { setErrors(invalid); focusField(Object.keys(invalid)[0]); return; }
    setBusy(true);
    try {
      const result = signup ? await authApi.signup({ name, email, password, passwordConfirm }) : await authApi.login({ email, password, remember: data.get('remember') === 'on' });
      setUser(result.user);
    } catch (error) {
      if (error instanceof ApiError && error.field) { setErrors({ [error.field]: error.message }); focusField(error.field); }
      else setMessage(error instanceof Error ? error.message : '잠시 후 다시 시도해 주세요.');
    } finally { setBusy(false); }
  }
  return <div className={`auth-body ${signup ? 'signup-mode' : ''}`}><a className="skip-link" href="#auth-form">본문으로 이동</a><main className="auth-layout"><StoryPanel />
    <section className="form-panel" aria-labelledby="form-title"><div className="mobile-brand" aria-hidden="true"><span className="brand-mark">f</span>flow.</div>
      <div className="form-top"><span>{signup ? '이미 계정이 있으신가요?' : 'Flow가 처음이신가요?'}</span><Link to={other}>{otherLabel} <span aria-hidden="true">↗</span></Link></div>
      <div className="form-content"><div className="section-kicker"><span /><p>{signup ? 'YOUR NEXT CHAPTER' : 'WELCOME BACK'}</p></div>
        <h2 id="form-title">{signup ? '함께할 준비가 되었나요?' : '다시 만나 반가워요'}</h2><p className="form-description">{signup ? '계정을 만들고 Flow에서 첫걸음을 시작하세요.' : '로그인하고 함께하는 일을 이어가세요.'}</p>
        <form id="auth-form" ref={form} onSubmit={submit} noValidate aria-busy={busy} onInput={() => { setErrors({}); setMessage(''); }}>
          {signup && <div className="field"><label htmlFor="name">이름</label><input id="name" name="name" autoComplete="name" placeholder="팀에서 사용할 이름" required minLength={2} maxLength={40} aria-invalid={!!errors.name} aria-describedby="name-error" /><p className="field-error" id="name-error">{errors.name}</p></div>}
          <div className="field"><label htmlFor="email">이메일</label><input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required maxLength={254} aria-invalid={!!errors.email} aria-describedby="email-error" /><p className="field-error" id="email-error">{errors.email}</p></div>
          <PasswordField name="password" label="비밀번호" error={errors.password} signup={signup} />
          {signup && <PasswordField name="passwordConfirm" label="비밀번호 확인" error={errors.passwordConfirm} signup />}
          {!signup && <label className="remember"><input type="checkbox" name="remember" />로그인 상태 유지 <span>7일</span></label>}
          {message && <div className="form-error" role="alert">{message}</div>}
          <button className="primary-button" type="submit" disabled={busy}><span>{busy ? signup ? '계정을 만드는 중…' : '로그인하는 중…' : signup ? '계정 만들기' : '로그인'}</span><span aria-hidden="true">→</span></button>
        </form>
        <p className="bottom-switch"><span>{signup ? '이미 Flow를 사용하고 계신가요?' : '아직 계정이 없으신가요?'}</span> <Link to={other}>{otherLabel}</Link></p>
        <div className="form-note"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10h14v11H5zM8 10V6a4 4 0 0 1 8 0v4" /></svg><span>비밀번호는 원문으로 저장되지 않습니다.</span></div>
      </div><footer className="form-footer">함께 일하는 우리의 공간, Flow.</footer>
    </section></main></div>;
}
