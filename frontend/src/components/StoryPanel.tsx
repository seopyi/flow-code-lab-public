import { Brand } from './Brand';
export function StoryPanel() {
  return <section className="story-panel" aria-label="Flow 소개">
    <Brand />
    <div className="story-copy"><p className="eyebrow">A SPACE TO WORK TOGETHER</p><h1>함께하는 일에,<br />자연스러운 흐름을.</h1><p>아이디어가 만나고, 팀의 다음 걸음이 시작되는 곳.</p></div>
    <div className="flow-art" aria-hidden="true"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" /><div className="art-core"><span className="core-symbol">f</span></div><div className="art-node node-one"><svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6" /></svg></div><div className="art-node node-two"><svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z" /><path d="M8 9h8M8 12h5" /></svg></div><div className="art-node node-three"><svg viewBox="0 0 24 24"><path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z" /></svg></div><span className="art-spark spark-one">+</span><span className="art-spark spark-two">+</span></div>
    <footer className="story-footer"><span>작은 시작, 함께 만드는 가능성.</span><span>© {new Date().getFullYear()} Flow</span></footer>
  </section>;
}
