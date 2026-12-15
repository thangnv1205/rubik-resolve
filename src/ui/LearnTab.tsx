import { useState } from 'react';
import { SOLVED_SOLVE_VIEW } from '../solver/cfop';
import { applyMoves } from '../cube/cube';
import { LESSONS, type Block } from '../content/lessons';
import { caseState, getAlg, type AlgEntry } from '../solver/catalog';
import { AlgCard } from './AlgCard';
import { DemoPanel, type Demo } from './DemoPanel';
import { useLearned, useStored } from './storage';

export function LearnTab() {
  const [lessonId, setLessonId] = useStored('rubik.lesson', LESSONS[0].id);
  const [demo, setDemo] = useState<Demo | null>(null);
  const [learned, setLearned] = useLearned();
  const lesson = LESSONS.find((l) => l.id === lessonId) ?? LESSONS[0];
  const li = LESSONS.indexOf(lesson);

  const showAlg = (a: AlgEntry) => setDemo({ title: a.name, initial: caseState(a.alg), alg: a.alg, note: a.hint });

  const render = (b: Block, k: number) => {
    switch (b.type) {
      case 'p': return <p key={k}>{b.text}</p>;
      case 'h': return <h3 key={k}>{b.text}</h3>;
      case 'tip': return <div key={k} className="tip">💡 {b.text}</div>;
      case 'list': return <ul key={k}>{b.items.map((t) => <li key={t}>{t}</li>)}</ul>;
      case 'moves':
        return (
          <div key={k} className="move-chips">
            {b.moves.map((m) => (
              <button key={m} className="chip" onClick={() => setDemo({ title: `Bước ${m}`, initial: SOLVED_SOLVE_VIEW, alg: m })}>{m}</button>
            ))}
          </div>
        );
      case 'demo':
        return (
          <button key={k} className="demo-link" onClick={() => setDemo({ title: b.label, initial: applyMoves(SOLVED_SOLVE_VIEW, b.setup), alg: b.alg })}>
            ▶ {b.label}
          </button>
        );
      case 'algs':
        return (
          <div key={k} className="alg-grid">
            {b.ids.map((id) => {
              const a = getAlg(id);
              return a ? (
                <AlgCard key={id} alg={a} onShow={showAlg} active={demo?.alg === a.alg}
                  learned={learned[id]} onToggleLearned={() => setLearned((p) => ({ ...p, [id]: !p[id] }))} />
              ) : null;
            })}
          </div>
        );
    }
  };

  return (
    <div className="learn-layout">
      <nav className="card lesson-nav">
        {LESSONS.map((l) => (
          <button key={l.id} className={l.id === lesson.id ? 'on' : ''} onClick={() => { setLessonId(l.id); setDemo(null); window.scrollTo({ top: 0 }); }}>
            <span>{l.title}</span>
            <small>{l.goal}</small>
          </button>
        ))}
      </nav>
      <article className="card lesson">
        <h2>{lesson.title}</h2>
        <p className="muted">{lesson.goal}</p>
        {lesson.blocks.map(render)}
        <div className="row lesson-pager">
          {li > 0 && <button onClick={() => { setLessonId(LESSONS[li - 1].id); setDemo(null); }}>← {LESSONS[li - 1].title}</button>}
          {li < LESSONS.length - 1 && <button className="primary" onClick={() => { setLessonId(LESSONS[li + 1].id); setDemo(null); }}>{LESSONS[li + 1].title} →</button>}
        </div>
      </article>
      <DemoPanel demo={demo} />
    </div>
  );
}
