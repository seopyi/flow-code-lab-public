import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { designs } from './designs';
import { findLesson, findScenario, lessons, selectionFromHash, steps } from './lessons';
import { kindLabels, locateSource, sources, type LessonId, type Step } from './model';
import { emptyState, mergeStudyState, parseStudyState, storageKey, type StudyState } from './storage';

type IconName = 'book' | 'route' | 'code' | 'note' | 'arrow' | 'back' | 'check' | 'download' | 'upload' | 'branch' | 'close' | 'menu';
const iconPaths: Record<IconName, ReactNode> = {
  book: <><path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Z"/><path d="M12 5v15"/></>,
  route: <><circle cx="5" cy="5" r="2"/><circle cx="19" cy="19" r="2"/><path d="M7 5h8a4 4 0 0 1 0 8H9a4 4 0 0 0 0 8h7"/></>,
  code: <><path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 18"/></>,
  note: <><path d="M14 3H5v18h14V9m-5-6v6h5M8 13h8m-8 4h5"/></>,
  arrow: <path d="M4 12h16m-6-6 6 6-6 6"/>, back: <path d="M20 12H4m6-6-6 6 6 6"/>,
  check: <path d="m5 12 4 4L19 6"/>,
  download: <path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>,
  upload: <path d="M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5"/>,
  branch: <><circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M6 7v10m0-5c8 0 12-1 12-5"/></>,
  close: <path d="m6 6 12 12M6 18 18 6"/>, menu: <path d="M4 6h16M4 12h16M4 18h16"/>,
};
function Icon({ name, className = '' }: { name: IconName; className?: string }) {
  return <svg className={`icon ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{iconPaths[name]}</svg>;
}

function loadState(): { state: StudyState; warning: string } {
  try {
    const value = localStorage.getItem(storageKey);
    return { state: value ? parseStudyState(value) : emptyState(), warning: '' };
  } catch {
    return { state: emptyState(), warning: '이 브라우저의 저장된 기록을 읽지 못했어요. 새 메모는 내보내기로 보관해 주세요.' };
  }
}

function Highlight({ text }: { text: string }) {
  const tokens = text.split(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\/.*$|@[A-Za-z]+|\b(?:const|let|var|return|if|else|try|catch|finally|await|async|function|export|import|from|new|throw|public|private|class|record|void|boolean|int|long|extends|implements|true|false|null|String|Account|Authentication)\b|\b\d+\b)/g);
  return <>{tokens.map((token, index) => {
    const className = /^['"]/.test(token) ? 'syntax-string' : token.startsWith('//') ? 'syntax-comment' : token.startsWith('@') ? 'syntax-annotation' : /^(\d+)$/.test(token) ? 'syntax-number' : /^(const|let|var|return|if|else|try|catch|finally|await|async|function|export|import|from|new|throw|public|private|class|record|void|boolean|int|long|extends|implements|true|false|null)$/.test(token) ? 'syntax-keyword' : '';
    return <span className={className || undefined} key={index}>{token}</span>;
  })}</>;
}

function FlowDiagram({ path, selected, onSelect, read, lesson }: { path: string[]; selected: string; onSelect: (id: string) => void; read: string[]; lesson: LessonId }) {
  const canvas = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState<{ d: string; kind: string; id: string }[]>([]);
  const pathKey = path.join('|');
  useLayoutEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const draw = () => {
      const origin = element.getBoundingClientRect();
      const dots = Array.from(element.querySelectorAll<HTMLElement>('.trace-dot')).map(dot => {
        const box = dot.getBoundingClientRect();
        return { x: box.left - origin.left + box.width / 2, y: box.top - origin.top + box.height / 2 };
      });
      const next = dots.slice(1).map((point, index) => {
        const previous = dots[index];
        return { d: `M${previous.x},${previous.y + 8} V${(point.y + previous.y) / 2} H${point.x} V${point.y - 10}`, kind: steps[path[index + 1]].kind, id: path[index + 1] };
      });
      setEdges(previous => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(element);
    return () => observer.disconnect();
  }, [pathKey]);
  useEffect(() => {
    const parent = canvas.current?.parentElement;
    const row = canvas.current?.querySelector<HTMLElement>(`[data-step="${selected}"]`);
    if (!parent || !row) return;
    const top = row.offsetTop;
    if (top < parent.scrollTop + 8 || top + row.offsetHeight > parent.scrollTop + parent.clientHeight - 8) {
      parent.scrollTo({ top: Math.max(0, top - parent.clientHeight / 3), behavior: 'instant' });
    }
  }, [selected, pathKey]);
  return <div className="trace-scroll" aria-label="호출과 반환의 실행 순서">
    <div className="trace-canvas" ref={canvas}>
      <svg className="trace-edges" aria-hidden="true" width="100%" height="100%">
        <defs><marker id="trace-arrow" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 6 3 0 6" fill="context-stroke"/></marker></defs>
        {edges.map(edge => <path key={edge.id} d={edge.d} className={`edge edge-${edge.kind} ${selected === edge.id ? 'edge-active' : ''}`} markerEnd="url(#trace-arrow)" />)}
      </svg>
      {path.map((id, index) => {
        const step = steps[id];
        const isRead = read.includes(`${lesson}/${id}`);
        return <div className="trace-row" data-step={id} key={id} style={{ paddingLeft: `${Math.min(step.depth, 5) * 14}px` }}>
          <span className={`trace-dot ${selected === id ? 'dot-selected' : ''} ${isRead ? 'dot-read' : ''}`} aria-hidden="true" />
          <button className={`trace-node ${selected === id ? 'node-selected' : ''} kind-${step.kind}`} onClick={() => onSelect(id)} aria-current={selected === id ? 'step' : undefined}>
            <span className="trace-node-top"><span className="step-number">{String(index + 1).padStart(2, '0')}</span><span className={`kind-label kind-${step.kind}`}>{kindLabels[step.kind]}</span>{isRead && <Icon name="check" className="read-icon"/>}</span>
            <span className="trace-title">{step.title}</span>
            <span className="trace-relationship">{step.from}<span aria-hidden="true">{step.kind === 'return' ? '↶' : '→'}</span>{step.to}</span>
          </button>
        </div>;
      })}
    </div>
  </div>;
}

function CodePanel({ step }: { step: Step }) {
  const [full, setFull] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const viewer = useRef<HTMLDivElement>(null);
  const source = locateSource(step.ref, full);
  useEffect(() => { setFull(false); setCopied(false); setCopyFailed(false); }, [step.id]);
  useEffect(() => {
    const active = viewer.current?.querySelector<HTMLElement>('.code-active');
    if (viewer.current && active) viewer.current.scrollTop = Math.max(0, active.offsetTop - viewer.current.offsetTop - 60);
  }, [step.id, full]);
  async function copy() {
    const text = source.lines.map(line => line.text).join('\n');
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      else {
        const previousFocus = document.activeElement as HTMLElement | null;
        const temporary = document.createElement('textarea');
        temporary.value = text;
        temporary.style.cssText = 'position:fixed;left:-9999px;top:0';
        document.body.append(temporary); temporary.select();
        const success = document.execCommand('copy'); temporary.remove(); previousFocus?.focus();
        if (!success) throw new Error('Clipboard unavailable');
      }
      setCopied(true); setCopyFailed(false);
    } catch { setCopied(false); setCopyFailed(true); }
  }
  return <section className="source-section" aria-label="실제 소스 코드">
    <div className="source-file"><span className="file-symbol">{source.path.endsWith('.tsx') ? 'TSX' : source.path.endsWith('.ts') ? 'TS' : source.path.endsWith('.sql') ? 'SQL' : 'JAVA'}</span><span>{source.path.split('/').at(-1)}</span><span className="source-line">L{source.focus}</span></div>
    <div className="source-path">{source.path}</div>
    <div className="code-toolbar"><span>강조된 줄이 현재 실행 위치</span><div><button onClick={() => setFull(!full)}>{full ? '주변 코드' : '전체 파일'}</button><button onClick={() => void copy()}>{copied ? '복사됨' : '코드 복사'}</button></div></div>
    <div className="code-viewer" ref={viewer} tabIndex={0} aria-label={`${source.path}, ${source.focus}번째 줄 강조`}>
      <pre><code>{source.lines.map(line => <span className={`code-line ${line.active ? 'code-active' : ''}`} key={line.number}><span className="line-number" aria-hidden="true">{line.number}</span><span className="line-text"><Highlight text={line.text || ' '}/></span></span>)}</code></pre>
    </div>
    <div className="source-caption"><span className="live-dot"/> 저장소의 실제 소스 <span>· {source.hash}</span></div>
    {copyFailed && <p className="copy-help" role="status">이 브라우저에서는 코드를 길게 눌러 선택한 뒤 복사해 주세요.</p>}
  </section>;
}

function DesignContent({ name }: { name: string }) {
  const design = designs[name];
  return <div className="design-content">
    <h3>{design.title}</h3>
    <div className="design-block"><span className="section-label">이렇게 선택한 이유</span><p>{design.why}</p></div>
    <div className="design-block"><span className="section-label">그 대신 감수하는 것</span><p>{design.cost}</p></div>
    <details className="interview"><summary><Icon name="book"/><span>면접에서 설명해 보기</span></summary><h4>{design.question}</h4><p>{design.answer}</p></details>
  </div>;
}

export function App() {
  const [selection, setSelection] = useState(() => selectionFromHash(window.location.hash));
  const [initial] = useState(loadState);
  const [state, setState] = useState<StudyState>(initial.state);
  const [warning, setWarning] = useState(initial.warning);
  const [saved, setSaved] = useState(true);
  const [mode, setMode] = useState<'flow' | 'designs' | 'notes'>('flow');
  const [detailTab, setDetailTab] = useState<'code' | 'design' | 'note'>('code');
  const [sidebar, setSidebar] = useState(false);
  const [notice, setNotice] = useState('');
  const [incoming, setIncoming] = useState<StudyState | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const importDialog = useRef<HTMLElement>(null);
  const lesson = findLesson(selection.lesson);
  const scenario = findScenario(lesson, selection.scenario);
  const selectedId = scenario.steps.includes(selection.step) ? selection.step : scenario.steps[0];
  const step = steps[selectedId];
  const index = scenario.steps.indexOf(selectedId);
  const noteKey = `${lesson.id}/${selectedId}`;
  const completed = state.read.includes(noteKey);
  const scenarioRead = scenario.steps.filter(id => state.read.includes(`${lesson.id}/${id}`)).length;

  useEffect(() => {
    const changed = () => {
      if (!/^#(signup|login|session)(\/|$)/.test(window.location.hash)) return;
      setSelection(selectionFromHash(window.location.hash)); setMode('flow');
    };
    window.addEventListener('hashchange', changed);
    return () => window.removeEventListener('hashchange', changed);
  }, []);
  useEffect(() => {
    setSaved(false);
    const timer = window.setTimeout(() => {
      try { localStorage.setItem(storageKey, JSON.stringify(state)); setSaved(true); }
      catch { setWarning('브라우저에 저장하지 못했어요. 메모를 내보내기로 보관해 주세요.'); setSaved(false); }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [state]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);
  useEffect(() => { document.title = `${lesson.title} · Flow 학습실`; }, [lesson.id]);
  useEffect(() => {
    if (!incoming) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const buttons = importDialog.current?.querySelectorAll<HTMLButtonElement>('button');
    buttons?.[0]?.focus();
    const trapFocus = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); setIncoming(null); }
      if (event.key === 'Tab' && buttons?.length) {
        const first = buttons[0]; const last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', trapFocus);
    return () => { document.removeEventListener('keydown', trapFocus); previousFocus?.focus(); };
  }, [incoming]);

  function select(lessonId: string, scenarioId: string, stepId?: string) {
    const nextLesson = findLesson(lessonId);
    const nextScenario = findScenario(nextLesson, scenarioId);
    const nextStep = stepId && nextScenario.steps.includes(stepId) ? stepId : nextScenario.steps[0];
    const next = { lesson: nextLesson.id, scenario: nextScenario.id, step: nextStep };
    setSelection(next);
    window.history.replaceState(null, '', `#${next.lesson}/${next.scenario}/${next.step}`);
    setMode('flow'); setSidebar(false);
  }
  function move(offset: number) {
    const target = scenario.steps[index + offset];
    if (target) select(lesson.id, scenario.id, target);
  }
  function toggleRead() {
    setState(previous => ({ ...previous, read: previous.read.includes(noteKey) ? previous.read.filter(key => key !== noteKey) : [...previous.read, noteKey] }));
  }
  function readNext() {
    if (!completed) setState(previous => ({ ...previous, read: [...new Set([...previous.read, noteKey])] }));
    if (index < scenario.steps.length - 1) move(1);
    else setNotice('이 경로의 마지막 단계까지 읽었어요. 다른 분기도 살펴보세요.');
  }
  function exportNotes() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
    const date = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
    const link = document.createElement('a'); link.href = url; link.download = `flow-study-${date}.json`; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice('학습 기록을 내보냈어요. 다른 기기에서 가져오기로 이어갈 수 있습니다.');
  }
  async function importNotes(file?: File) {
    if (!file) return;
    try {
      if (file.size > 1_000_000) throw new Error('1MB 이하의 학습 파일을 선택해 주세요.');
      setIncoming(parseStudyState(await file.text()));
    } catch (error) { setNotice(error instanceof Error ? error.message : '학습 파일을 읽지 못했어요.'); }
    if (fileInput.current) fileInput.current.value = '';
  }
  function jumpRelated() {
    if (!step.related) return;
    const target = findLesson(step.related.lesson);
    select(target.id, target.scenarios[0].id, step.related.step);
    setDetailTab('code');
  }
  function scrollToPanel(id: string) {
    document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  return <div className="study-app">
    <a className="skip-link" href="#study-main">학습 내용으로 이동</a>
    <aside className={`sidebar ${sidebar ? 'sidebar-open' : ''}`} aria-label="학습 주제">
      <a className="brand" href="#signup/success/form" onClick={() => { setMode('flow'); setSidebar(false); }}><span className="brand-mark">f<span>·</span></span><span>flow<span className="brand-study">학습실</span></span></a>
      <div className="sidebar-heading">코드를 읽는 작은 습관</div>
      <nav className="primary-nav" aria-label="주요 화면">
        {([{ id: 'flow', icon: 'route', text: '흐름 따라 읽기' }, { id: 'designs', icon: 'book', text: '설계의 이유' }, { id: 'notes', icon: 'note', text: '내 학습 기록' }] as const).map(item => <button key={item.id} className={mode === item.id ? 'nav-active' : ''} aria-current={mode === item.id ? 'page' : undefined} onClick={() => { setMode(item.id); setSidebar(false); }}><Icon name={item.icon}/>{item.text}{item.id === 'notes' && Object.values(state.notes).some(Boolean) && <span className="nav-count">{Object.values(state.notes).filter(Boolean).length}</span>}</button>)}
      </nav>
      <div className="chapter-heading"><span>CHAPTER 01</span><span>인증 시스템</span></div>
      <nav className="lesson-nav" aria-label="인증 학습 경로">
        {lessons.map(item => {
          const allIds = [...new Set(item.scenarios.flatMap(path => path.steps))];
          const count = allIds.filter(id => state.read.includes(`${item.id}/${id}`)).length;
          return <button className={lesson.id === item.id && mode === 'flow' ? 'lesson-active' : ''} key={item.id} onClick={() => select(item.id, 'success')} aria-current={lesson.id === item.id && mode === 'flow' ? 'page' : undefined}>
            <span className="lesson-num">{item.number}</span><span className="lesson-label"><strong>{item.title}</strong><span>{item.subtitle}</span><span className="lesson-progress"><span style={{ width: `${count / allIds.length * 100}%` }}/></span></span><span className="lesson-count">{count}/{allIds.length}</span>
          </button>;
        })}
      </nav>
      <div className="sidebar-bottom"><span className="sidebar-book"><Icon name="book"/></span><strong>그냥 읽지 말고, 연결해요.</strong><p>넘겨준 값과 돌아온 결과를<br/>나만의 말로 적어 보세요.</p><span className="local-label"><span className="live-dot"/> 메모는 이 브라우저에 저장</span></div>
    </aside>
    {sidebar && <button className="sidebar-backdrop" aria-label="목차 닫기" onClick={() => setSidebar(false)}/>}
    <div className="workspace">
      <header className="topbar"><div className="breadcrumb"><button className="icon-button mobile-menu" aria-label="목차 열기" onClick={() => setSidebar(!sidebar)}><Icon name="menu"/></button><span>나의 코드 서재</span><span className="breadcrumb-slash">/</span><strong>Flow 인증 시스템</strong></div><div className="topbar-actions"><button className="quiet-button" aria-label="가져오기" onClick={() => fileInput.current?.click()}><Icon name="upload"/><span>가져오기</span></button><button className="outline-button" aria-label="기록 내보내기" onClick={exportNotes}><Icon name="download"/><span>기록 내보내기</span></button><input type="file" accept="application/json,.json" hidden ref={fileInput} onChange={event => void importNotes(event.target.files?.[0])}/></div></header>
      <main id="study-main">
        {warning && <div className="warning" role="alert">{warning}</div>}
        {mode === 'flow' ? <>
          <div className="page-heading"><div><span className="eyebrow">READ THE FLOW <span/> 실제 코드로 이어 읽기</span><h1>{lesson.title}<span className="heading-dot">.</span> <span className="heading-subtitle">{lesson.subtitle}</span></h1><p>{lesson.introduction}</p></div><div className="chapter-stamp"><span>CHAPTER</span><strong>{lesson.number}</strong><span>AUTHENTICATION</span></div></div>
          <div className="lesson-toolbar"><div className="endpoint"><span>{lesson.endpoint.split(' ')[0]}</span><code>{lesson.endpoint.split(' ')[1]}</code></div><div className="scenario-control"><Icon name="branch"/><label htmlFor="scenario">따라갈 경로</label><select id="scenario" value={scenario.id} onChange={event => select(lesson.id, event.target.value)}>{lesson.scenarios.map(path => <option key={path.id} value={path.id}>{path.label}</option>)}</select></div></div>
          <div className="learning-grid">
            <section className="flow-panel" aria-labelledby="flow-title"><div className="panel-heading"><div><h2 id="flow-title"><Icon name="route"/> 실행 흐름</h2><span>단계를 누르면 코드와 설명이 연결됩니다</span></div><div className="flow-legend"><span><i/> 호출</span><span><i className="return-legend"/> 반환</span></div></div><div className="scenario-summary"><span className={`status-dot ${scenario.id !== 'success' && scenario.id !== 'upgrade' ? 'status-branch' : ''}`}/>{scenario.summary}</div>
              <FlowDiagram path={scenario.steps} selected={selectedId} onSelect={id => select(lesson.id, scenario.id, id)} read={state.read} lesson={lesson.id}/>
              <div className="step-controls"><button className="icon-button" aria-label="이전 단계" disabled={index === 0} onClick={() => move(-1)}><Icon name="back"/></button><span><strong>{String(index + 1).padStart(2, '0')}</strong> / {scenario.steps.length} 단계</span><button className="mobile-panel-jump" onClick={() => scrollToPanel('detail-title')}>코드 보기 ↓</button><button className="next-button" disabled={index === scenario.steps.length - 1} onClick={() => move(1)}>다음 단계<Icon name="arrow"/></button></div>
            </section>
            <section className="detail-panel" aria-labelledby="detail-title"><div className="detail-heading"><button className="mobile-panel-jump jump-back" onClick={() => scrollToPanel('flow-title')}>↑ 흐름으로 돌아가기</button><div className="detail-kicker"><span className={`kind-label kind-${step.kind}`}>{kindLabels[step.kind]}</span><button className={`read-toggle ${completed ? 'is-read' : ''}`} aria-pressed={completed} onClick={toggleRead}><Icon name="check"/>{completed ? '읽었어요' : '읽음 표시'}</button></div><h2 id="detail-title">{step.title}</h2><p>{step.detail}</p></div>
              <div className="detail-tabs" role="tablist" aria-label="단계 상세 정보">{([{ id: 'code', text: '실제 코드', icon: 'code' }, { id: 'design', text: '왜 이렇게?', icon: 'book' }, { id: 'note', text: '내 필기', icon: 'note' }] as const).map(tab => <button key={tab.id} id={`tab-${tab.id}`} role="tab" aria-selected={detailTab === tab.id} aria-controls={`panel-${tab.id}`} onClick={() => setDetailTab(tab.id)}><Icon name={tab.icon}/>{tab.text}{tab.id === 'note' && state.notes[noteKey] && <span className="note-dot"/>}</button>)}</div>
              <div role="tabpanel" id="panel-code" aria-labelledby="tab-code" hidden={detailTab !== 'code'}><CodePanel step={step}/><dl className="value-trace"><div><dt><span className="value-arrow">↘</span> 들어오는 값</dt><dd>{step.input}</dd></div><div><dt><span className="value-arrow return-color">↗</span> 결과 · 반환값</dt><dd>{step.output}</dd></div></dl><div className="next-execution"><span className="section-label">돌아온 다음에는</span><p>{step.next}</p>{index < scenario.steps.length - 1 && <button onClick={() => move(1)}>{steps[scenario.steps[index + 1]].title}<Icon name="arrow"/></button>}</div>{step.related && <button className="related-link" onClick={jumpRelated}><Icon name="branch"/>{step.related.label}<Icon name="arrow"/></button>}</div>
              <div role="tabpanel" id="panel-design" aria-labelledby="tab-design" hidden={detailTab !== 'design'}><DesignContent name={step.design}/></div>
              <div role="tabpanel" id="panel-note" aria-labelledby="tab-note" hidden={detailTab !== 'note'} className="note-panel"><label htmlFor="step-note">이 단계를 나의 말로 정리하기</label><p>어떤 값이 들어왔고, 어디로 돌아갔나요?</p><textarea id="step-note" maxLength={20000} placeholder="예: Service가 Account를 반환하면 Controller의 account에 들어간다. 그다음 줄에서 establish를 호출한다…" value={state.notes[noteKey] ?? ''} onChange={event => { const value = event.target.value; setState(previous => ({ ...previous, notes: { ...previous.notes, [noteKey]: value } })); }}/><div className="note-status"><span>{saved ? '이 브라우저에 저장됨' : warning ? '내보내기로 보관해 주세요' : '저장 중…'}</span><span>{(state.notes[noteKey] ?? '').length.toLocaleString()} / 20,000</span></div><div className="note-hint"><Icon name="download"/>다른 기기에서는 기록을 내보낸 뒤 가져와 주세요. 자동 동기화되지는 않습니다.</div></div>
              <div className="detail-footer"><span>{scenarioRead}/{scenario.steps.length} 단계 읽음</span><button className="primary-button" onClick={readNext}>{index === scenario.steps.length - 1 ? '읽음 표시하고 마치기' : '읽음 표시하고 다음'}<Icon name={index === scenario.steps.length - 1 ? 'check' : 'arrow'}/></button></div>
            </section>
          </div>
          <div className="learning-footnote"><Icon name="code"/><span>실제 소스에 연결한 학습 경로입니다. 이 화면에서 계정을 만들거나 Flow API를 실행하지 않습니다.</span><span>{Object.keys(sources).length}개 소스 파일</span></div>
        </> : mode === 'designs' ? <>
          <div className="page-heading"><div><span className="eyebrow">BEHIND THE CODE</span><h1>설계의 이유<span className="heading-dot">.</span></h1><p>얻는 것과 감수하는 것. 코드에서 확인한 사실을 바탕으로 생각합니다.</p></div><Icon name="book" className="page-heading-icon"/></div>
          <div className="evidence-note"><strong>근거의 범위도 함께 읽어요.</strong><span>기존 기록에는 테스트 6개 통과 결과가 있습니다. 실제 병렬 부하·성능·취업 효과는 측정하지 않았습니다. 초기 구현의 AI 기여와 직접 학습·검증한 부분을 구분합니다.</span></div>
          <div className="design-library">{Object.entries(designs).map(([key, value], itemIndex) => <details key={key} className="design-entry"><summary><span className="design-number">{String(itemIndex + 1).padStart(2, '0')}</span><span>{value.title}</span><span className="expand-symbol">+</span></summary><DesignContent name={key}/><button className="related-link" onClick={() => { const target = lessons.flatMap(lesson => lesson.scenarios.map(path => ({ lesson, path }))).find(({ path }) => path.steps.some(id => steps[id].design === key)); if (target) { const id = target.path.steps.find(id => steps[id].design === key)!; select(target.lesson.id, target.path.id, id); setDetailTab('design'); } }}><Icon name="route"/>이 설계가 쓰인 실제 단계 보기<Icon name="arrow"/></button></details>)}</div>
        </> : <>
          <div className="page-heading"><div><span className="eyebrow">MY LEARNING NOTES</span><h1>조금씩, 내 것으로<span className="heading-dot">.</span></h1><p>다시 읽고 싶은 순간과 나만의 설명을 모았습니다.</p></div><Icon name="note" className="page-heading-icon"/></div>
          <div className="notes-tools"><span>{Object.values(state.notes).filter(note => note.trim()).length}개의 필기 · {state.read.length}개 단계 읽음</span><button className="outline-button" aria-label="기록 내보내기" onClick={exportNotes}><Icon name="download"/>기록 내보내기</button></div>
          {Object.entries(state.notes).filter(([, note]) => note.trim()).length === 0 ? <div className="empty-notes"><Icon name="note"/><h2>첫 번째 연결을 적어 보세요.</h2><p>흐름에서 단계를 선택하고 ‘내 필기’에 적으면<br/>이곳에서 다시 읽을 수 있어요.</p><button className="primary-button" onClick={() => setMode('flow')}>흐름으로 돌아가기<Icon name="arrow"/></button></div> : <div className="notes-list">{Object.entries(state.notes).filter(([, note]) => note.trim()).map(([key, note]) => { const [lessonId, id] = key.split('/'); const item = steps[id]; if (!item) return null; const topic = findLesson(lessonId); const path = topic.scenarios.find(scenario => scenario.steps.includes(id)); if (!path) return null; return <article key={key} className="saved-note"><div><span className="eyebrow">{topic.number} / {topic.title}</span><button className="quiet-button" onClick={() => { select(topic.id, path.id, id); setDetailTab('note'); }}>단계로 돌아가기<Icon name="arrow"/></button></div><h2>{item.title}</h2><p>{note}</p><span className="source-path">{sources[item.ref.file].path}</span></article>; })}</div>}
          <p className="storage-explanation">학습 기록은 이 브라우저에 보관됩니다. 브라우저 데이터를 지우기 전이나 다른 기기로 옮기기 전에는 내보내기로 백업해 주세요.</p>
        </>}
      </main>
      <footer className="site-footer"><span>flow 학습실</span><span>코드의 흐름을 읽고, 선택의 이유를 생각합니다.</span><span>개인 학습 공간</span></footer>
    </div>
    {notice && <div className="toast" role="status">{notice}<button aria-label="알림 닫기" onClick={() => setNotice('')}><Icon name="close"/></button></div>}
    {incoming && <div className="modal-backdrop"><section className="import-dialog" ref={importDialog} role="dialog" aria-modal="true" aria-labelledby="import-title"><Icon name="upload"/><h2 id="import-title">학습 기록을 합칠까요?</h2><p>필기 {Object.keys(incoming.notes).length}개와 읽은 단계 {incoming.read.length}개를 가져옵니다. 같은 항목의 메모는 가져온 내용으로 바뀝니다. 기존 기록을 보관하려면 먼저 내보내세요.</p><div><button className="outline-button" onClick={() => setIncoming(null)}>취소</button><button className="primary-button" onClick={() => { setState(previous => mergeStudyState(previous, incoming)); setIncoming(null); setNotice('학습 기록을 합쳤어요.'); }}>합쳐서 가져오기</button></div></section></div>}
  </div>;
}
