import { useState, useEffect, useRef, useCallback } from 'react';

// --- UTILITY: TIME FORMATTING ---
const formatTime = (timeInMs, showMs = true) => {
  const h = Math.floor(timeInMs / 3600000);
  const m = Math.floor((timeInMs % 3600000) / 60000);
  const s = Math.floor((timeInMs % 60000) / 1000);
  const ms = Math.floor((timeInMs % 1000) / 10);
  const pad = (num) => num.toString().padStart(2, '0');
  let formatted = `${pad(m)}:${pad(s)}`;
  if (h > 0) formatted = `${pad(h)}:` + formatted;
  if (showMs) formatted += `.${pad(ms)}`;
  return formatted;
};

// --- RESPONSIVE CIRCULAR PROGRESS RING ---
function ProgressRing({ progress, stroke = 2, color = '#34C759', isTimeUp = false }) {
  const r = 50 - stroke;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - Math.max(0, Math.min(1, progress)));
  
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full absolute inset-0 transform -rotate-90">
      <circle cx="50" cy="50" r={r} fill="none" stroke="#F0EFEF" strokeWidth={stroke} />
      <circle
        cx="50" cy="50" r={r} fill="none"
        stroke={isTimeUp ? '#DC2626' : color}
        strokeWidth={stroke}
        strokeDasharray={circ}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.05s linear, stroke 0.3s' }}
      />
    </svg>
  );
}

// --- RESPONSIVE TICK MARKS ---
function TickMarks({ count = 60 }) {
  const cx = 50, cy = 50;
  const outerR = 48;
  const ticks = [];
  
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * 2 * Math.PI - Math.PI / 2;
    const isMajor = i % 5 === 0;
    const innerR = outerR - (isMajor ? 6 : 2.5);
    const x1 = cx + outerR * Math.cos(angle);
    const y1 = cy + outerR * Math.sin(angle);
    const x2 = cx + innerR * Math.cos(angle);
    const y2 = cy + innerR * Math.sin(angle);
    
    ticks.push(
      <line key={i} x1={x1} y1={y1} x2={x2} y2={y2}
        stroke={isMajor ? '#A3A3A3' : '#E5E4E3'} 
        strokeWidth={isMajor ? 0.8 : 0.4} 
        strokeLinecap="round" 
      />
    );
  }
  
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full absolute inset-0">
      {ticks}
    </svg>
  );
}

export default function DelphiTime() {
  // Credit bar custom style variables
  const creditBarStyle = {
    
  };
  const creditBarLinkStyle = {
    color: 'var(--black, #16171d)',
    textDecoration: 'none',
    fontWeight: 700,
    transition: 'opacity 0.2s',
  };
  const [activeTab, setActiveTab] = useState('stopwatch');

  // --- STOPWATCH STATE ---
  const [swTime, setSwTime] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [laps, setLaps] = useState([]);
  const swIntervalRef = useRef(null);
  const swStartRef = useRef(0);

  // --- TIMER STATE ---
  const [tInput, setTInput] = useState({ h: 0, m: 0, s: 0 });
  const [tTotal, setTTotal] = useState(0);
  const [tLeft, setTLeft] = useState(0);
  const [tRunning, setTRunning] = useState(false);
  const [isTimeUp, setIsTimeUp] = useState(false);
  const tIntervalRef = useRef(null);
  const tEndRef = useRef(0);

  // --- STOPWATCH LOGIC ---
  const toggleStopwatch = useCallback(() => {
    if (swRunning) {
      clearInterval(swIntervalRef.current);
      setSwRunning(false);
    } else {
      swStartRef.current = Date.now() - swTime;
      swIntervalRef.current = setInterval(() => {
        setSwTime(Date.now() - swStartRef.current);
      }, 10);
      setSwRunning(true);
    }
  }, [swRunning, swTime]);

  const resetStopwatch = useCallback(() => {
    clearInterval(swIntervalRef.current);
    setSwRunning(false);
    setSwTime(0);
    setLaps([]);
  }, []);

  const recordLap = useCallback(() => {
    if (!swRunning) return;
    setLaps((prev) => {
      const prevTotal = prev.length > 0 ? prev[0].time : 0;
      const split = swTime - prevTotal;
      return [{ time: swTime, split }, ...prev];
    });
  }, [swRunning, swTime]);

  // --- TIMER LOGIC ---
  const toggleTimer = useCallback(() => {
    if (tLeft <= 0 && !tRunning) return;
    if (tRunning) {
      clearInterval(tIntervalRef.current);
      setTRunning(false);
    } else {
      setIsTimeUp(false);
      tEndRef.current = Date.now() + tLeft;
      tIntervalRef.current = setInterval(() => {
        const remaining = tEndRef.current - Date.now();
        if (remaining <= 0) {
          clearInterval(tIntervalRef.current);
          setTLeft(0);
          setTRunning(false);
          setIsTimeUp(true);
        } else {
          setTLeft(remaining);
        }
      }, 10);
      setTRunning(true);
    }
  }, [tLeft, tRunning]);

  const resetTimer = useCallback(() => {
    clearInterval(tIntervalRef.current);
    setTRunning(false);
    setIsTimeUp(false);
    const totalMs = (tInput.h * 3600 + tInput.m * 60 + tInput.s) * 1000;
    setTLeft(totalMs);
    setTTotal(totalMs);
  }, [tInput]);

  const handleTimerInput = useCallback((field, value) => {
    if (tRunning) return;
    let num = parseInt(value, 10) || 0;
    if (field !== 'h' && num > 59) num = 59;
    if (num < 0) num = 0;
    setTInput((prev) => {
      const next = { ...prev, [field]: num };
      const totalMs = (next.h * 3600 + next.m * 60 + next.s) * 1000;
      setTLeft(totalMs);
      setTTotal(totalMs);
      return next;
    });
    setIsTimeUp(false);
  }, [tRunning]);

  useEffect(() => () => {
    clearInterval(swIntervalRef.current);
    clearInterval(tIntervalRef.current);
  }, []);

  // Derived values
  const timerProgress = tTotal > 0 ? tLeft / tTotal : 0;
  const swProgress = (swTime % 60000) / 60000;
  const isRunning = swRunning || tRunning;


  const lapSplits = laps.map(l => l.split);
  const bestLap = lapSplits.length > 1 ? Math.min(...lapSplits) : null;
  const worstLap = lapSplits.length > 1 ? Math.max(...lapSplits) : null;

  return (
    <>
      {/* Credit Bar */}
      <div className="credit-bar" style={creditBarStyle}>
        made by{' '}
        <a href="https://www.himanshubalani.com" target="_blank" rel="noopener noreferrer" style={creditBarLinkStyle}>
          himanshubalani.com
        </a>
        {' '}| Read{' '}
        <a href="https://blog.himanshubalani.com/" target="_blank" rel="noopener noreferrer" style={creditBarLinkStyle}>
          Blog
        </a>
      </div>
      <div className="min-h-screen bg-[#FDFCFB] text-[#1A1A1A] flex flex-col lg:flex-row" style={{paddingTop: 'var(--credit-bar-height, 25px)'}}>

      {/* ── MAIN AREA (Top on mobile, Right on Desktop) ── */}
      <main className="order-1 lg:order-2 flex-1 flex flex-col bg-[#FDFCFB] lg:w-1/2 w-full justify-center items-center">
        <div className="flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 w-full">
          <div className="w-full max-w-[180px] sm:max-w-[220px] lg:max-w-[360px] aspect-square relative mx-auto my-4">
            <TickMarks />
            <ProgressRing
              progress={activeTab === 'stopwatch' ? swProgress : timerProgress}
              isTimeUp={isTimeUp}
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <div className="text-[10px] tracking-[0.25em] uppercase mb-1 font-semibold transition-colors"
                style={{ color: isRunning ? '#34C759' : isTimeUp ? '#DC2626' : '#737373' }}>
                {activeTab === 'stopwatch' ? 'elapsed time' : isTimeUp ? '● time up' : 'remaining'}
              </div>
              <div className={`font-bold tabular-nums leading-none tracking-tighter transition-colors
                ${isTimeUp ? 'text-[#DC2626]' : 'text-[#1A1A1A]'}
                ${(activeTab === 'stopwatch' ? swTime : tLeft) >= 3600000 ? 'text-3xl sm:text-4xl lg:text-5xl' : 'text-4xl sm:text-5xl lg:text-6xl'}`}
                style={{ animation: isTimeUp ? 'timePulse 0.8s ease-in-out infinite' : 'none' }}>
                {activeTab === 'stopwatch'
                  ? formatTime(swTime, true)
                  : formatTime(tLeft, true)}
              </div>
              {activeTab === 'stopwatch' && laps.length > 0 && (
                <div className="text-[9px] text-[#737373] mt-2 font-semibold tracking-widest uppercase">
                  LAP {laps.length}
                </div>
              )}
              {activeTab === 'timer' && tTotal > 0 && (
                <div className="text-[10px] text-[#737373] mt-2 tabular-nums font-semibold tracking-widest">
                  {tTotal > 0 ? `${Math.round((1 - timerProgress) * 100)}%` : ''}
                </div>
              )}
            </div>
          </div>
          {activeTab === 'stopwatch' && laps.length > 0 && (
            <div className="flex gap-4 sm:gap-6 text-center mt-2">
              <div>
                <div className="text-[9px] tracking-[0.2em] uppercase text-[#737373] mb-1 font-semibold">Best</div>
                <div className="text-xs tabular-nums text-[#059669] font-bold">{formatTime(bestLap ?? 0)}</div>
              </div>
              <div className="w-px bg-[#E5E4E3]" />
              <div>
                <div className="text-[9px] tracking-[0.2em] uppercase text-[#737373] mb-1 font-semibold">Worst</div>
                <div className="text-xs tabular-nums text-[#DC2626] font-bold">{formatTime(worstLap ?? 0)}</div>
              </div>
            </div>
          )}
        </div>
      </main>
      {/* Controls - 50% */}
      <aside className="order-2 lg:order-1 w-full lg:w-1/2 flex flex-col bg-[#FDFCFB] z-20 justify-between min-h-[50vh]">
        {/* Brand, Tab switcher, Timer inputs (unchanged) */}
        <div className="px-6 py-6 border-b border-[#E5E4E3] hidden lg:block">
          <div className="flex items-center gap-2"></div>
          <h1 className="text-2xl font-bold text-[#1A1A1A] mt-1.5 tracking-tight">Stopwatch amd Timer</h1>
        </div>
        <div className="px-5 py-5 border-b border-[#E5E4E3]">
          <div className="grid grid-cols-2 bg-[#F5F4F1] rounded-lg p-1.5 border border-[#E5E4E3]">
            {['stopwatch', 'timer'].map(tab => (
              <button key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-3 px-3 rounded-md text-[11px] tracking-[0.2em] uppercase font-bold transition-all duration-150 ${
                  activeTab === tab
                    ? 'bg-[#34C759] text-[#1A1A1A] shadow-[0_1px_3px_rgba(0,0,0,0.1)]'
                    : 'text-[#737373] hover:text-[#1A1A1A]'
                }`}>
                {tab}
              </button>
            ))}
          </div>
        </div>
        {activeTab === 'timer' && (
          <div className="px-5 py-6 border-b border-[#E5E4E3] bg-[#FFFFFF]">
            <div className="text-[10px] tracking-[0.2em] uppercase text-[#737373] mb-4 font-semibold">Set Duration</div>
            <div className="flex gap-3">
              {[['h', 'HH', 99], ['m', 'MM', 59], ['s', 'SS', 59]].map(([field, ph, max]) => (
                <div key={field} className="flex-1">
                  <div className="text-[10px] text-[#737373] tracking-[0.2em] uppercase text-center mb-1.5 font-bold">{field}</div>
                  <input
                    type="number" min="0" max={max}
                    disabled={tRunning}
                    value={tInput[field].toString().padStart(2, '0')}
                    onChange={e => handleTimerInput(field, e.target.value)}
                    placeholder={ph}
                    className="w-full h-14 bg-[#FFFFFF] border border-[#E5E4E3] rounded-lg text-center text-[#1A1A1A] text-2xl font-bold tabular-nums
                      focus:outline-none focus:border-[#34C759] focus:ring-2 focus:ring-[#34C759]/20 transition-all
                      disabled:opacity-50 disabled:bg-[#F5F4F1] disabled:cursor-not-allowed"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
        {/* Controls */}
        <div className="px-5 py-4 flex flex-col gap-2">
          <button
            onClick={activeTab === 'stopwatch' ? toggleStopwatch : toggleTimer}
            disabled={activeTab === 'timer' && tLeft === 0 && !tRunning}
            className="w-full h-10 rounded-lg font-bold text-sm tracking-[0.12em] uppercase transition-all duration-150
              bg-[#34C759] text-[#1A1A1A] hover:bg-[#FFC333] active:scale-[0.98]
              shadow-[0_2px_10px_rgba(255,176,0,0.2)] hover:shadow-[0_4px_15px_rgba(255,176,0,0.3)]
              disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none flex items-center justify-center gap-2">
            {isRunning ? (
              <>
                <svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor">
                  <rect x="0" y="0" width="4" height="14" rx="1"/>
                  <rect x="8" y="0" width="4" height="14" rx="1"/>
                </svg>
                Pause
              </>
            ) : (
              <>
                <svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor">
                  <polygon points="0,0 12,7 0,14"/>
                </svg>
                {activeTab === 'stopwatch' ? (swTime > 0 ? 'Resume' : 'Start') : (tLeft > 0 ? (tRunning ? 'Pause' : 'Start') : 'Start')}
              </>
            )}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={activeTab === 'stopwatch' ? resetStopwatch : resetTimer}
              className="h-8 rounded-lg border border-[#D1D1D1] text-[#737373] hover:text-[#1A1A1A] hover:bg-[#F5F4F1] hover:border-[#A3A3A3]
                text-xs tracking-[0.12em] uppercase font-bold transition-all active:scale-[0.97] flex items-center justify-center gap-1.5">
              <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <path d="M10 5.5A4.5 4.5 0 1 1 5.5 1"/>
                <polyline points="5.5,1 8,1 8,3.5"/>
              </svg>
              Reset
            </button>
            {activeTab === 'stopwatch' && (
              <button
                onClick={recordLap}
                disabled={!swRunning}
                className="h-8 rounded-lg border border-[#D1D1D1] text-[#737373] hover:text-[#1A1A1A] hover:bg-[#F5F4F1] hover:border-[#A3A3A3]
                  text-xs tracking-[0.12em] uppercase font-bold transition-all active:scale-[0.97]
                  disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent flex items-center justify-center gap-1.5">
                <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                  <circle cx="5.5" cy="5.5" r="4.5"/>
                  <line x1="5.5" y1="1" x2="5.5" y2="5.5"/>
                </svg>
                Lap
              </button>
            )}
          </div>
        </div>
        
        {/* Lap Table below controls */}
        {activeTab === 'stopwatch' && laps.length > 0 && (
          <div className="border-t border-[#E5E4E3] h-[180px] overflow-y-auto bg-[#FFFFFF] mt-2">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-[#FDFCFB] border-b border-[#E5E4E3] z-10 shadow-sm">
                <tr>
                  {['#', 'Split', 'Total'].map(h => (
                    <th key={h} className="px-3 py-2 text-[9px] tracking-[0.2em] uppercase text-[#737373] font-bold text-right first:text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {laps.map((lap, idx) => {
                  const lapNum = laps.length - idx;
                  const isBest = lapSplits.length > 1 && lap.split === bestLap;
                  const isWorst = lapSplits.length > 1 && lap.split === worstLap;
                  return (
                    <tr key={idx} className="border-b border-[#F5F4F1] hover:bg-[#F5F4F1] transition-colors">
                      <td className="px-3 py-2 text-[#737373] tabular-nums font-medium">{lapNum.toString().padStart(2, '0')}</td>
                      <td className={`px-3 py-2 text-right tabular-nums font-bold ${isBest ? 'text-[#059669]' : isWorst ? 'text-[#DC2626]' : 'text-[#1A1A1A]'}`}>
                        {formatTime(lap.split)}
                        {isBest && <span className="ml-2 text-[8px] tracking-widest text-[#059669] opacity-80">BEST</span>}
                        {isWorst && <span className="ml-2 text-[8px] tracking-widest text-[#DC2626] opacity-80">SLOW</span>}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-[#737373] font-medium">{formatTime(lap.time)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </aside>

      <style>{`
        @keyframes timePulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.7; transform: scale(0.85); }
        }
      `}</style>
      </div>
    </>
  );
}