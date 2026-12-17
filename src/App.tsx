import { useState } from 'react';
import { AlgsTab } from './ui/AlgsTab';
import { LearnTab } from './ui/LearnTab';
import { SolveTab } from './ui/SolveTab';
import { TimerTab } from './ui/TimerTab';
import { TrainerTab } from './ui/TrainerTab';
import { useStored } from './ui/storage';

const TABS = [
  { id: 'learn', label: '📘 Học' },
  { id: 'solve', label: '🧩 Giải' },
  { id: 'trainer', label: '🎯 Luyện' },
  { id: 'algs', label: '📚 Thuật toán' },
  { id: 'timer', label: '⏱ Luyện tập' },
] as const;
type TabId = (typeof TABS)[number]['id'];

export default function App() {
  const [tab, setTab] = useStored<TabId>('rubik.tab', 'learn');
  const [incoming, setIncoming] = useState<{ scramble: string; nonce: number } | null>(null);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo">▦</span> Rubik 3×3 <small>Học &amp; Giải CFOP</small>
        </div>
        <nav className="tabs">
          {TABS.map((t) => (
            <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>{t.label}</button>
          ))}
        </nav>
      </header>
      <main>
        {tab === 'learn' && <LearnTab />}
        {/* Giữ tab Giải luôn mount để không mất lời giải khi chuyển tab */}
        <div hidden={tab !== 'solve'}><SolveTab incoming={incoming} active={tab === 'solve'} /></div>
        {tab === 'trainer' && <TrainerTab />}
        {tab === 'algs' && <AlgsTab />}
        {tab === 'timer' && (
          <TimerTab onSolveScramble={(s) => { setIncoming({ scramble: s, nonce: Date.now() }); setTab('solve'); }} />
        )}
      </main>
    </div>
  );
}
