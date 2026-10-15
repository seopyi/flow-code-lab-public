import { Link } from 'react-router-dom';
export function Brand({ dark = false, home = '/login' }: { dark?: boolean; home?: string }) {
  return <Link className={`brand ${dark ? 'brand-dark' : ''}`} to={home} aria-label="Flow 홈"><span className="brand-mark" aria-hidden="true">f</span>flow<span className="brand-dot">.</span></Link>;
}
