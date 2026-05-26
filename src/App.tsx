import { useState, useEffect, useRef } from 'react';
import { calculateTOEICScore } from './utils/scoring';
import type { HistoryRecord } from './utils/scoring';
import Button from './components/Button';
import Card from './components/Card';
import QuestionRow from './components/QuestionRow';
import ReviewRow from './components/ReviewRow';

type AppMode = 'HOME' | 'SELECT_TYPE' | 'SHEET' | 'CHECKING' | 'RESULT';
type TestType = 'FULL' | 'LISTENING' | 'READING';

interface ExtendedHistoryRecord extends HistoryRecord {
  type: TestType;
}

const App = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<AppMode>('HOME');
  const [testType, setTestType] = useState<TestType>('FULL');
  const [answers, setAnswers] = useState<string[]>(Array(200).fill(''));
  const [keys, setKeys] = useState<string[]>(Array(200).fill(''));
  const [history, setHistory] = useState<ExtendedHistoryRecord[]>(() => {
    const saved = localStorage.getItem('toeic_history_v2');
    return saved ? JSON.parse(saved) : [];
  });
  const [startTime, setStartTime] = useState<string>('');
  const [currentSessionId, setCurrentSessionId] = useState<string>('');
  const [timeLeft, setTimeLeft] = useState<number>(120 * 60); 
  const [timerActive, setTimerActive] = useState<boolean>(false);
  const [showJsonInput, setShowJsonInput] = useState<boolean>(false);
  const [jsonText, setJsonText] = useState<string>('');
  const [viewingRecord, setViewingRecord] = useState<ExtendedHistoryRecord | null>(null);

  useEffect(() => {
    let interval: number | undefined;
    if (timerActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && timerActive) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTimerActive(false);
      alert('Time is up! The system will save your current answers.');
      setMode('CHECKING');
    }
    return () => clearInterval(interval);
  }, [timerActive, timeLeft]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const saveHistory = (newRecord: ExtendedHistoryRecord) => {
    const updated = [newRecord, ...history];
    setHistory(updated);
    localStorage.setItem('toeic_history_v2', JSON.stringify(updated));
  };

  const exportToCSV = () => {
    if (history.length === 0) return alert('No data available to export');
    const headers = ["ID","Date","Type","StartTime","EndTime","L_Raw","R_Raw","L_Score","R_Score","Total","Answers","Keys"];
    const rows = history.map(h => [
      h.id, `"${h.date}"`, h.type, `"${h.startTime}"`, `"${h.endTime}"`,
      h.listeningRaw, h.readingRaw, h.listeningScore, h.readingScore, h.totalScore,
      `"${h.answers.join('|')}"`, `"${h.correctKeys.join('|')}"`
    ].join(','));
    const csvContent = "\uFEFF" + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `toeic_history_${new Date().toLocaleDateString()}.csv`;
    link.click();
  };

  const importFromCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        let text = event.target?.result as string;
        if (text.startsWith('\uFEFF')) text = text.substring(1);

        const parseLine = (line: string) => {
          const result = [];
          let cur = '';
          let inQuote = false;
          for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '"' && line[i + 1] === '"') {
              cur += '"'; i++;
            } else if (char === '"') {
              inQuote = !inQuote;
            } else if (char === ',' && !inQuote) {
              result.push(cur); cur = '';
            } else {
              cur += char;
            }
          }
          result.push(cur);
          return result;
        };

        const lines = text.replace(/\r/g, '').split('\n').filter(l => l.trim() !== '');
        const dataRows = lines.slice(1);
        const importedHistory: ExtendedHistoryRecord[] = dataRows.map(row => {
          const cols = parseLine(row);
          if (cols.length < 12) return null;
          return {
            id: cols[0], date: cols[1], type: cols[2] as TestType, startTime: cols[3], endTime: cols[4],
            listeningRaw: parseInt(cols[5]) || 0, readingRaw: parseInt(cols[6]) || 0,
            listeningScore: parseInt(cols[7]) || 0, readingScore: parseInt(cols[8]) || 0,
            totalScore: parseInt(cols[9]) || 0, answers: cols[10].split('|'), correctKeys: cols[11].split('|')
          };
        }).filter(Boolean) as ExtendedHistoryRecord[];

        if (importedHistory.length === 0) {
          alert('No valid data found in file');
          return;
        }

        if (confirm(`Do you want to import ${importedHistory.length} records?`)) {
          const merged = [...importedHistory, ...history];
          const unique = Array.from(new Map(merged.map(item => [item.id, item])).values());
          setHistory(unique);
          localStorage.setItem('toeic_history_v2', JSON.stringify(unique));
          alert('Import successful!');
        }
      } catch { alert('Error reading file'); }
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  const clearHistory = () => {
    if (confirm('Are you sure you want to clear all exam history?')) {
      setHistory([]);
      localStorage.removeItem('toeic_history_v2');
    }
  };

  const deleteHistoryRecord = (id: string) => {
    if (confirm('Are you sure you want to delete this record?')) {
      const updated = history.filter(item => item.id !== id);
      setHistory(updated);
      localStorage.setItem('toeic_history_v2', JSON.stringify(updated));
    }
  };

  const startNewTest = (type: TestType) => {
    setViewingRecord(null);
    setTestType(type);
    setAnswers(Array(200).fill(''));
    setKeys(Array(200).fill(''));
    const now = new Date();
    setStartTime(now.toLocaleString());
    setCurrentSessionId(now.getTime().toString());
    
    let time = 120 * 60;
    if (type === 'LISTENING') time = 45 * 60;
    if (type === 'READING') time = 75 * 60;
    
    setTimeLeft(time);
    setTimerActive(true);
    setMode('SHEET');
  };

  const fillRandomAnswers = () => {
    const choices = ['A', 'B', 'C', 'D'];
    const newAnswers = [...answers];
    const start = testType === 'READING' ? 100 : 0;
    const end = testType === 'LISTENING' ? 100 : 200;
    for (let i = start; i < end; i++) newAnswers[i] = choices[Math.floor(Math.random() * 4)];
    setAnswers(newAnswers);
  };

  const fillRandomKeys = () => {
    const choices = ['A', 'B', 'C', 'D'];
    const newKeys = [...keys];
    const start = testType === 'READING' ? 100 : 0;
    const end = testType === 'LISTENING' ? 100 : 200;
    for (let i = start; i < end; i++) newKeys[i] = choices[Math.floor(Math.random() * 4)];
    setKeys(newKeys);
  };

  const calculateResults = () => {
    let listeningRaw = 0; let readingRaw = 0;
    for (let i = 0; i < 100; i++) if (answers[i] === keys[i] && keys[i] !== '') listeningRaw++;
    for (let i = 100; i < 200; i++) if (answers[i] === keys[i] && keys[i] !== '') readingRaw++;
    
    const lScore = calculateTOEICScore(listeningRaw, 'listening');
    const rScore = calculateTOEICScore(readingRaw, 'reading');
    
    const record: ExtendedHistoryRecord = {
      id: currentSessionId, date: new Date().toLocaleDateString(), type: testType,
      startTime, endTime: new Date().toLocaleString(),
      answers, correctKeys: keys, listeningScore: lScore, readingScore: rScore,
      totalScore: lScore + rScore, listeningRaw, readingRaw
    };
    saveHistory(record); setViewingRecord(record); setMode('RESULT'); setTimerActive(false);
  };

  const isKeysComplete = () => {
    const start = testType === 'READING' ? 100 : 0;
    const end = testType === 'LISTENING' ? 100 : 200;
    for (let i = start; i < end; i++) if (keys[i] === '') return false;
    return true;
  };

  const finishSheet = () => { setTimerActive(false); setMode('CHECKING'); };

  const handleImportKeys = () => {
    try {
      const parsed = JSON.parse(jsonText);
      const newKeys = [...keys];
      const start = testType === 'READING' ? 100 : 0;
      
      if (Array.isArray(parsed)) {
        parsed.forEach((val, idx) => {
          if (start + idx < 200) newKeys[start + idx] = val.toUpperCase();
        });
      } else if (typeof parsed === 'object') {
        Object.entries(parsed).forEach(([key, val]) => {
          const num = parseInt(key);
          if (num >= 1 && num <= 200) newKeys[num - 1] = (val as string).toUpperCase();
        });
      }
      
      setKeys(newKeys);
      setShowJsonInput(false);
      setJsonText('');
      alert('Answer keys imported successfully!');
    } catch {
      alert('Invalid JSON. Please check the format again.');
    }
  };

  return (
    <div className="max-w-[900px] mx-auto px-5 py-10 font-['Inter',sans-serif] text-gray-800 bg-white min-h-screen">
      <h1 className="text-center font-black uppercase tracking-[2px] text-3xl mb-10">TOEIC Answer Sheet</h1>

      {mode === 'HOME' && (
        <div className="animate-in fade-in duration-500">
          <div className="flex gap-3 mb-10 items-center flex-wrap">
            <Button onClick={() => setMode('SELECT_TYPE')}>+ Create New Answer Sheet</Button>
            <Button variant="secondary" onClick={exportToCSV}>EXPORT CSV (BACKUP)</Button>
            <div className="flex">
              <Button variant="outline" onClick={() => fileInputRef.current?.click()}>IMPORT CSV (RESTORE)</Button>
              <input type="file" ref={fileInputRef} accept=".csv" onChange={importFromCSV} className="hidden" />
            </div>
          </div>
          
          <h3 className="border-b-2 border-black pb-2 mb-5 flex justify-between items-center font-bold text-lg">
            <span>Exam History</span>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-500 font-normal">({history.length} items)</span>
              {history.length > 0 && (
                <button onClick={clearHistory} className="text-red-600 text-xs font-bold underline hover:text-red-700">
                  Clear All History
                </button>
              )}
            </div>
          </h3>
          
          {history.length === 0 ? (
            <p className="text-gray-400 text-center py-10 italic">No exam history yet</p>
          ) : (
            <div className="flex flex-col gap-5">
              {history.map(item => (
                <Card 
                  key={item.id} 
                  onClick={() => { setViewingRecord(item); setTestType(item.type); setMode('RESULT'); }}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <b className="text-lg uppercase tracking-wider">{item.date} · {item.type}</b>
                      <div className="text-xs text-gray-500 mt-1">Session ID: {item.id}</div>
                    </div>
                    <div className="flex gap-4 items-start">
                      <div className="text-right">
                        <div className="text-4xl font-black leading-none">{item.totalScore}</div>
                        <div className="text-[10px] text-black font-black uppercase mt-1">Total Score</div>
                      </div>
                      <button 
                        onClick={(e) => { e.stopPropagation(); deleteHistoryRecord(item.id); }} 
                        className="text-red-500 hover:text-red-700 text-lg p-1 transition-colors"
                        title="Delete this record"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                  <div className="mt-5 flex gap-5 border-t border-gray-100 pt-5">
                    {(item.type === 'FULL' || item.type === 'LISTENING') && (
                      <div className={`flex-1 ${item.type === 'FULL' ? 'border-r border-gray-50' : ''}`}>
                        <div className="text-[10px] text-gray-400 font-black tracking-tighter">LISTENING</div>
                        <b className="text-base">{item.listeningRaw}/100</b> 
                        <span className="text-gray-500 text-sm ml-1">({item.listeningScore})</span>
                      </div>
                    )}
                    {(item.type === 'FULL' || item.type === 'READING') && (
                      <div className="flex-1">
                        <div className="text-[10px] text-gray-400 font-black tracking-tighter">READING</div>
                        <b className="text-base">{item.readingRaw}/100</b> 
                        <span className="text-gray-500 text-sm ml-1">({item.readingScore})</span>
                      </div>
                    )}
                    <div className="flex-[2] text-right text-[11px] text-gray-400 flex flex-col justify-center">
                      <span>{item.startTime}</span>
                      <span>{item.endTime}</span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {mode === 'SELECT_TYPE' && (
        <div className="text-center py-14 animate-in fade-in zoom-in-95 duration-300">
          <h2 className="font-black text-2xl mb-10">Select Answer Sheet Type</h2>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-5">
            {[
              { type: 'FULL' as TestType, label: 'FULL TEST', q: '200 Questions (1-200)', time: '120 MINUTES' },
              { type: 'LISTENING' as TestType, label: 'LISTENING ONLY', q: '100 Questions (1-100)', time: '45 MINUTES' },
              { type: 'READING' as TestType, label: 'READING ONLY', q: '100 Questions (101-200)', time: '75 MINUTES' },
            ].map(opt => (
              <Card 
                key={opt.type} 
                className="p-10 px-5 flex flex-col items-center hover:bg-gray-50"
                onClick={() => startNewTest(opt.type)}
              >
                <h3 className="font-bold text-xl mb-2">{opt.label}</h3>
                <p className="text-sm text-gray-500 mb-0">{opt.q}</p>
                <b className="text-3xl my-6 block">{opt.time}</b>
                <Button className="w-full">Select</Button>
              </Card>
            ))}
          </div>
          <Button variant="light" onClick={() => setMode('HOME')} className="mt-10 mx-auto">Cancel</Button>
        </div>
      )}

      {(mode === 'SHEET' || mode === 'CHECKING') && (
        <div className="animate-in fade-in duration-500">
          <div className="sticky top-0 bg-white/95 backdrop-blur-sm py-5 z-50 border-b-2 border-black mb-8">
            <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
              <div>
                <h2 className="m-0 text-xl font-black">{mode === 'SHEET' ? `${testType} EXAM` : `${testType} CHECKING`}</h2>
                {mode === 'SHEET' && (
                  <div className="flex items-center gap-4 mt-1.5">
                    <div className={`text-lg font-bold ${timeLeft < 300 ? 'text-red-600 animate-pulse' : 'text-black'}`}>
                      TIME LEFT: {formatTime(timeLeft)}
                    </div>
                    <Button 
                      onClick={() => setTimerActive(!timerActive)} 
                      variant={timerActive ? 'outline' : 'primary'}
                      className="px-3 py-1 text-[10px] min-h-0"
                    >
                      {timerActive ? 'PAUSE' : 'RESUME'}
                    </Button>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button 
                  onClick={() => setShowJsonInput(!showJsonInput)} 
                  variant="danger-outline"
                  className="px-3 py-2"
                >
                  {showJsonInput ? 'CLOSE JSON' : 'IMPORT JSON KEYS'}
                </Button>
                <Button 
                  onClick={mode === 'SHEET' ? fillRandomAnswers : fillRandomKeys} 
                  variant="light"
                  className="px-3 py-2 text-gray-500"
                >
                  AUTO-FILL
                </Button>
                {mode === 'SHEET' && (
                  <Button onClick={finishSheet} className="px-5 py-2">FINISH & SAVE</Button>
                )}
                {mode === 'CHECKING' && (
                  <Button 
                    disabled={!isKeysComplete()} 
                    onClick={calculateResults} 
                    className="px-5 py-2"
                  >
                    CALCULATE SCORE
                  </Button>
                )}
              </div>
            </div>
            
            {showJsonInput && (
              <div className="mt-5 p-5 border-2 border-dashed border-red-200 rounded-lg bg-red-50/30 animate-in slide-in-from-top-2 duration-200">
                <p className="mb-2 text-xs font-bold text-red-800">Paste answer JSON here (e.g. {"{\"1\": \"A\", \"2\": \"B\"}"} or ["A", "B"])</p>
                <textarea 
                  value={jsonText}
                  onChange={(e) => setJsonText(e.target.value)}
                  placeholder='Example: {"1": "A", "2": "C"} or ["A", "B", "C"]'
                  className="w-full h-24 p-3 rounded border border-gray-300 font-mono text-xs focus:ring-2 focus:ring-red-100 focus:border-red-400 outline-none"
                />
                <Button onClick={handleImportKeys} className="mt-3 w-full" variant="danger">APPLY KEYS</Button>
              </div>
            )}
          </div>

          <div className={`grid ${testType === 'FULL' ? 'md:grid-cols-2' : 'grid-cols-1'} gap-10`}>
            {(testType === 'FULL' || testType === 'LISTENING') && (
              <div className="flex flex-col">
                <h4 className="bg-black text-white p-3 rounded-t font-black text-xs tracking-widest uppercase">PART 1: LISTENING (1-100)</h4>
                <div className="flex flex-col max-h-[60vh] overflow-y-auto border border-gray-100 p-5 bg-white rounded-b-lg scrollbar-thin scrollbar-thumb-gray-200">
                  {Array.from({ length: 100 }).map((_, i) => (
                    <QuestionRow 
                      key={i} 
                      num={i + 1} 
                      val={mode === 'SHEET' ? answers[i] : keys[i]} 
                      onChange={(v) => mode === 'SHEET' 
                        ? setAnswers(prev => { const n = [...prev]; n[i] = v; return n; }) 
                        : setKeys(prev => { const n = [...prev]; n[i] = v; return n; })
                      } 
                    />
                  ))}
                </div>
              </div>
            )}
            {(testType === 'FULL' || testType === 'READING') && (
              <div className="flex flex-col">
                <h4 className="bg-black text-white p-3 rounded-t font-black text-xs tracking-widest uppercase">PART 2: READING (101-200)</h4>
                <div className="flex flex-col max-h-[60vh] overflow-y-auto border border-gray-100 p-5 bg-white rounded-b-lg scrollbar-thin scrollbar-thumb-gray-200">
                  {Array.from({ length: 100 }).map((_, i) => (
                    <QuestionRow 
                      key={i + 100} 
                      num={i + 101} 
                      val={mode === 'SHEET' ? answers[i+100] : keys[i+100]} 
                      onChange={(v) => mode === 'SHEET' 
                        ? setAnswers(prev => { const n = [...prev]; n[i+100] = v; return n; }) 
                        : setKeys(prev => { const n = [...prev]; n[i+100] = v; return n; })
                      } 
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {mode === 'RESULT' && viewingRecord && (
        <div className="text-center py-10 animate-in fade-in duration-700">
          <h2 className="text-black text-2xl font-black mb-2 uppercase">{testType} COMPLETED</h2>
          <div className="text-8xl font-black my-10 py-8 border-y-4 border-black inline-block px-10">
            {viewingRecord.totalScore}
          </div>
          
          <div className="flex flex-wrap justify-center gap-10 md:gap-20 mb-14">
            {(testType === 'FULL' || testType === 'LISTENING') && (
              <div className="min-w-[150px]">
                <h3 className="border-b border-gray-200 pb-2 text-xs text-gray-400 font-black tracking-widest">LISTENING</h3>
                <p className="text-4xl my-3 font-black">{viewingRecord.listeningRaw}/100</p>
                <p className="font-bold text-gray-600">SCORE: {viewingRecord.listeningScore}</p>
              </div>
            )}
            {(testType === 'FULL' || testType === 'READING') && (
              <div className="min-w-[150px]">
                <h3 className="border-b border-gray-200 pb-2 text-xs text-gray-400 font-black tracking-widest">READING</h3>
                <p className="text-4xl my-3 font-black">{viewingRecord.readingRaw}/100</p>
                <p className="font-bold text-gray-600">SCORE: {viewingRecord.readingScore}</p>
              </div>
            )}
          </div>

          <div className="text-left mt-10 border-t-2 border-black pt-10">
            <h3 className="font-black text-xl mb-5 uppercase">Detailed Review</h3>
            <div className={`grid ${testType === 'FULL' ? 'md:grid-cols-2' : 'grid-cols-1'} gap-10`}>
              {(testType === 'FULL' || testType === 'LISTENING') && (
                <div>
                  <h4 className="bg-black text-white p-3 rounded-t font-black text-xs tracking-widest uppercase">PART 1: LISTENING</h4>
                  <div className="flex flex-col max-h-[50vh] overflow-y-auto border border-gray-100 p-5 bg-white rounded-b-lg">
                    {viewingRecord.answers.slice(0, 100).map((ans, i) => (
                      <ReviewRow key={i} num={i + 1} userAns={ans} correctAns={viewingRecord.correctKeys[i]} />
                    ))}
                  </div>
                </div>
              )}
              {(testType === 'FULL' || testType === 'READING') && (
                <div>
                  <h4 className="bg-black text-white p-3 rounded-t font-black text-xs tracking-widest uppercase">PART 2: READING</h4>
                  <div className="flex flex-col max-h-[50vh] overflow-y-auto border border-gray-100 p-5 bg-white rounded-b-lg">
                    {viewingRecord.answers.slice(100, 200).map((ans, i) => (
                      <ReviewRow key={i + 100} num={i + 101} userAns={ans} correctAns={viewingRecord.correctKeys[i + 100]} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <Button 
            onClick={() => setMode('HOME')} 
            className="text-lg px-10 py-4 mt-14 mx-auto"
          >
            BACK TO DASHBOARD
          </Button>
        </div>
      )}
    </div>
  );
};

export default App;
