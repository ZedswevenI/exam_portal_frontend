import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Clock, PauseCircle, Info, CheckCircle2, AlertTriangle, ShieldAlert, Lock, Calculator } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { MathText } from '../../components/MathText';
import { engageScreenLock, isExamFullscreen, releaseScreenLock } from '../../lib/examLock';
import { CompeteEduLogo } from '../../components/CompeteEduLogo';
import { CalculatorModal } from '../../components/CalculatorModal';

interface AnswerState {
  questionId: string;
  sectionId: string;
  subject: string;
  selectedOptions: string[];
  numericValue: string;
  markedForReview: boolean;
  visited: boolean;
  timeSpentSeconds: number;
}

export default function ExamPlayer() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [exam, setExam] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<string, AnswerState>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const currentIndexRef = useRef(currentIndex);
  currentIndexRef.current = currentIndex;
  const [timeLeft, setTimeLeft] = useState(10800);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [requiresPasscode, setRequiresPasscode] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [passcodeError, setPasscodeError] = useState('');
  const [submittingPasscode, setSubmittingPasscode] = useState(false);
  const [isPausedByAdmin, setIsPausedByAdmin] = useState(false);
  const [isStudentLocked, setIsStudentLocked] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [saveWarning, setSaveWarning] = useState('');
  const [textSize, setTextSize] = useState<0 | 1 | 2>(1);
  const [showCalculator, setShowCalculator] = useState(false);
  const [violationCount, setViolationCount] = useState(0);
  const [violationWarning, setViolationWarning] = useState('');
  const [hasAgreedGate, setHasAgreedGate] = useState(false);
  const [gateChecked, setGateChecked] = useState(false);
  const [needsRelock, setNeedsRelock] = useState(false);
  const [fullscreenError, setFullscreenError] = useState('');
  const [enteringFullscreen, setEnteringFullscreen] = useState(false);
  const [reportingIncident, setReportingIncident] = useState(false);
  const [pollWarning, setPollWarning] = useState('');
  const [canRetryOpen, setCanRetryOpen] = useState(false);
  const [accessSuspended, setAccessSuspended] = useState('');
  const [localBackupAvailable, setLocalBackupAvailable] = useState(true);
  const answersRef = useRef(answers);
  const timeLeftRef = useRef(timeLeft);
  const pending = useRef(new Map<string, AnswerState>());
  const saving = useRef(false);
  const round = useRef(0);
  const attemptId = useRef('');
  const ownsFullscreen = useRef(false);
  const exiting = useRef(false);
  const nextAutoSubmit = useRef(0);
  const lastSave = useRef(0);
  const incident = useRef<{ type: string; detail: string; eventId: string; proctoringRound: number } | null>(null);
  const sendingIncident = useRef(false);
  const polling = useRef(false);
  const backupKey = user?._id && id ? 'exam_pending_' + user._id + '_' + id : '';

  const updateTime = (seconds: number) => {
    timeLeftRef.current = seconds;
    setTimeLeft(seconds);
  };

  const persistPending = () => {
    if (!backupKey || !attemptId.current) return;
    try {
      localStorage.setItem(backupKey, JSON.stringify({
        attemptId: attemptId.current, timeLeft: timeLeftRef.current,
        currentIndex: currentIndexRef.current, answers: [...pending.current.values()]
      }));
    } catch {
      setLocalBackupAvailable(false);
    }
  };

  const updateAnswer = (answer: AnswerState) => {
    const next = { ...answersRef.current, [answer.questionId]: answer };
    answersRef.current = next;
    setAnswers(next);
    pending.current.set(answer.questionId, answer);
    persistPending();
  };

  const navigateToResult = () => {
    if (exiting.current) return;
    exiting.current = true;
    if (backupKey) {
      try { localStorage.removeItem(backupKey); } catch { /* storage unavailable */ }
    }
    void releaseScreenLock();
    navigate('/student/analysis/' + id, { replace: true });
  };

  useEffect(() => {
    exiting.current = false;
    return () => {
      exiting.current = true;
      if (ownsFullscreen.current) void releaseScreenLock();
    };
  }, [id]);

  const startExam = (code?: string) => {
    if (!id) return Promise.resolve();
    setError('');
    setCanRetryOpen(false);
    return apiFetch(`/student/exams/${id}/start`, {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify(code !== undefined ? { passcode: code } : {})
    })
      .then((res) => {
        setRequiresPasscode(false);
        setPasscodeError('');
        setExam(res.exam);
        setQuestions(res.questions || []);
        const seconds = res.attempt?.timeRemainingSeconds ?? (res.exam.durationMinutes || 180) * 60;
        updateTime(seconds);
        round.current = res.attempt?.proctoringRound || 0;
        attemptId.current = res.attempt?.attemptId || '';
        const initViolations = res.attempt?.violationCount || 0;
        setViolationCount(initViolations);


        const map: Record<string, AnswerState> = {};
        (res.questions || []).forEach((q: any, idx: number) => {
          const existing = (res.attempt?.answers || []).find((a: any) => a.questionId === q._id);
          map[q._id] = {
            questionId: q._id,
            sectionId: q.sectionId || q.subject,
            subject: q.subject,
            selectedOptions: existing?.selectedOptions || [],
            numericValue: existing?.numericValue || '',
            markedForReview: existing?.markedForReview || false,
            visited: idx === 0 ? true : Boolean(existing?.visited),
            timeSpentSeconds: existing?.timeSpentSeconds || 0
          };
        });
        if (backupKey) {
          try {
            const raw = localStorage.getItem(backupKey);
            const backup = raw ? JSON.parse(raw) : null;
            if (backup?.attemptId === attemptId.current && Array.isArray(backup.answers)) {
              for (const answer of backup.answers) {
                if (!map[answer.questionId]) continue;
                map[answer.questionId] = answer;
                pending.current.set(answer.questionId, answer);
              }
              if (Number.isFinite(backup.timeLeft)) updateTime(Math.min(seconds, Math.max(0, backup.timeLeft)));
              if (Number.isInteger(backup.currentIndex) && res.questions?.[backup.currentIndex]) {
                currentIndexRef.current = backup.currentIndex;
                setCurrentIndex(backup.currentIndex);
              }
            }
          } catch { /* continue with the server copy */ }
        }
        answersRef.current = map;
        setAnswers(map);
      })
      .catch((err) => {
        if (err.data?.studentLocked) {
          setIsStudentLocked(true);
        } else if (err.status === 423 || err.data?.paused) {
          setIsPausedByAdmin(true);
        } else if (err.data?.requiresPasscode) {
          setRequiresPasscode(true);
          setPasscodeError(code !== undefined ? err.message || 'Incorrect exam passcode.' : '');
        } else if (err.data?.alreadySubmitted) {
          navigateToResult();
        } else {
          setCanRetryOpen(!err.status || err.status >= 500);
          setError(err.message || 'Unable to start exam');
        }
      });
  };

  useEffect(() => {
    if (!id) return;
    startExam().finally(() => setLoading(false));
  }, [id]);

  const active = !loading && !error && !accessSuspended && hasAgreedGate && !isPausedByAdmin &&
    !isStudentLocked && !needsRelock && !reportingIncident && questions.length > 0;

  const handleStateError = (err: any) => {
    if (err.data?.studentLocked) setIsStudentLocked(true);
    else if (err.status === 423 || err.data?.paused) setIsPausedByAdmin(true);
    else if (err.data?.ended || err.data?.forceSubmitted) navigateToResult();
    else if ([401, 403, 404].includes(err.status)) setAccessSuspended(err.message || 'Exam access is unavailable.');
    else return false;
    return true;
  };

  const flushAnswers = async (heartbeat = false) => {
    if (!id || !active || saving.current || submittingRef.current || !isExamFullscreen()) return;
    saving.current = true;
    const batch = [...pending.current.values()];
    const writes = batch.length ? batch : heartbeat ? [undefined] : [];
    try {
      for (const answer of writes) {
        if (submittingRef.current || exiting.current) break;
        await apiFetch('/student/exams/' + id + '/answer', {
          method: 'POST', signal: AbortSignal.timeout(8000),
          body: JSON.stringify({ ...answer, proctoringRound: round.current, timeRemainingSeconds: timeLeftRef.current })
        });
        lastSave.current = Date.now();
        if (answer && pending.current.get(answer.questionId) === answer) pending.current.delete(answer.questionId);
      }
      persistPending();
      if (writes.length) setSaveWarning('');
    } catch (err: any) {
      if (!handleStateError(err) && !err.data?.staleRound) {
        setSaveWarning(!err.status || err.status >= 500
          ? 'Answer sync interrupted. Your changes will retry automatically.'
          : 'Could not save an answer. Keep this page open and retry.');
      }
      persistPending();
    } finally {
      saving.current = false;
    }
  };

  const sendIncident = async () => {
    const current = incident.current;
    if (!id || !current || sendingIncident.current) return;
    sendingIncident.current = true;
    try {
      const result = await apiFetch('/student/exams/' + id + '/violation', {
        method: 'POST', body: JSON.stringify(current), signal: AbortSignal.timeout(8000)
      });
      incident.current = null;
      setReportingIncident(false);
      setPollWarning('');
      if (result.proctoringRound === round.current) {
        setViolationCount(result.violationCount || 0);
        if (result.locked) setIsStudentLocked(true);
        else if (result.ok) setViolationWarning(current.detail + '. This event was logged.');
      }
    } catch (err: any) {
      if (handleStateError(err)) {
        incident.current = null;
        setReportingIncident(false);
      } else {
        setPollWarning('Waiting for the exam server. This event will retry automatically.');
      }
    } finally {
      sendingIncident.current = false;
    }
  };

  const recordIncident = (type: string, detail: string) => {
    if (incident.current || exiting.current || submittingRef.current) return;
    incident.current = { type, detail, eventId: crypto.randomUUID(), proctoringRound: round.current };
    setReportingIncident(true);
    persistPending();
    void sendIncident();
  };

  const handlers = useRef({ recordIncident, flushAnswers, sendIncident, pollStatus: async () => {} });
  handlers.current = {
    recordIncident, flushAnswers, sendIncident,
    pollStatus: async () => {
      if (!id || exiting.current) return;
      try {
        const state = await apiFetch('/student/exams/' + id + '/status', { signal: AbortSignal.timeout(7000) });
        if (exiting.current || state.proctoringRound < round.current) return;
        if (['submitted', 'evaluated'].includes(state.attemptStatus) ||
            ['ended', 'result_published'].includes(state.examStatus)) {
          navigateToResult();
          return;
        }
        setPollWarning(incident.current ? 'Waiting for the exam server to confirm the event.' : '');
        setAccessSuspended('');
        const locked = state.attemptStatus === 'paused';
        const paused = state.examStatus === 'paused';
        if (state.examStatus !== 'live' && !paused) {
          setIsPausedByAdmin(true);
          return;
        }
        const resumed = !locked && !paused && (isStudentLocked || isPausedByAdmin);
        const changedRound = state.proctoringRound !== round.current;
        round.current = state.proctoringRound;
        setViolationCount(state.violationCount || 0);
        setIsStudentLocked(locked);
        setIsPausedByAdmin(paused);
        if (resumed || changedRound) {
          setViolationWarning('');
          if (hasAgreedGate) setNeedsRelock(!isExamFullscreen());
          if (!questions.length && resumed) await startExam();
          if (Number.isFinite(state.timeRemainingSeconds) && questions.length) {
            updateTime(Math.min(timeLeftRef.current, state.timeRemainingSeconds));
          }
        }
      } catch (err: any) {
        if (!handleStateError(err)) setPollWarning('Cannot check exam status. Retrying automatically.');
      }
    }
  };

  useEffect(() => {
    if (loading || error || requiresPasscode || (!exam && !isPausedByAdmin && !isStudentLocked)) return;
    const poll = async () => {
      if (polling.current || exiting.current) return;
      polling.current = true;
      try {
        if (incident.current) await handlers.current.sendIncident();
        await handlers.current.pollStatus();
      } finally {
        polling.current = false;
      }
    };
    const interval = window.setInterval(poll, 2500);
    window.addEventListener('online', poll);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('online', poll);
    };
  }, [loading, error, requiresPasscode, exam, isPausedByAdmin, isStudentLocked]);

  useEffect(() => {
    if (!active) return;
    const flush = () => { void handlers.current.flushAnswers(Date.now() - lastSave.current >= 8000); };
    flush();
    const interval = window.setInterval(flush, 1800);
    window.addEventListener('online', flush);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('online', flush);
    };
  }, [active]);

  useEffect(() => {
    if (!hasAgreedGate || !id) return;
    let blurTimer: number | undefined;
    let incidentAt = 0;
    const cancelBlur = () => window.clearTimeout(blurTimer);
    const report = (type: string, detail: string) => {
      if (!active || Date.now() - incidentAt < 800) return;
      incidentAt = Date.now();
      handlers.current.recordIncident(type, detail);
    };
    const onVisibility = () => {
      cancelBlur();
      if (document.hidden) {
        if (!isExamFullscreen()) setNeedsRelock(true);
        report('tab_switch', 'Exam tab was hidden');
      }
    };
    const onBlur = () => {
      cancelBlur();
      blurTimer = window.setTimeout(() => {
        if (!document.hasFocus() && !document.hidden) report('window_blur', 'Exam window lost focus');
      }, 500);
    };
    const onFullscreen = () => {
      cancelBlur();
      if (isExamFullscreen()) {
        setNeedsRelock(false);
        return;
      }
      if (submittingRef.current || exiting.current) return;
      setNeedsRelock(true);
      report(document.hidden ? 'tab_switch' : 'fullscreen_exit',
        document.hidden ? 'Exam tab was hidden' : 'Fullscreen exited');
    };
    const onClipboard = (event: ClipboardEvent) => {
      if (!active) return;
      event.preventDefault();
      report('copy_paste', 'Clipboard action blocked');
    };
    const onContextMenu = (event: MouseEvent) => { if (active) event.preventDefault(); };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', cancelBlur);
    document.addEventListener('fullscreenchange', onFullscreen);
    document.addEventListener('webkitfullscreenchange', onFullscreen);
    document.addEventListener('copy', onClipboard);
    document.addEventListener('paste', onClipboard);
    document.addEventListener('contextmenu', onContextMenu);
    return () => {
      cancelBlur();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', cancelBlur);
      document.removeEventListener('fullscreenchange', onFullscreen);
      document.removeEventListener('webkitfullscreenchange', onFullscreen);
      document.removeEventListener('copy', onClipboard);
      document.removeEventListener('paste', onClipboard);
      document.removeEventListener('contextmenu', onContextMenu);
    };
  }, [active, hasAgreedGate, id]);

  const handleSubmitExam = async () => {
    if (!id || !active || submittingRef.current || !isExamFullscreen()) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await apiFetch('/student/exams/' + id + '/submit', {
        method: 'POST', signal: AbortSignal.timeout(12000),
        body: JSON.stringify({ answers: Object.values(answersRef.current), timeRemainingSeconds: timeLeftRef.current,
          proctoringRound: round.current })
      });
      navigateToResult();
    } catch (err: any) {
      if (handleStateError(err)) {
        setShowSubmitConfirm(false);
      } else if (err.status === 409) {
        await handlers.current.pollStatus();
      } else {
        setSaveWarning('Submission could not be confirmed. Your answers remain here. Retry when connected.');
        setShowSubmitConfirm(true);
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
      if (!isExamFullscreen() && !exiting.current) setNeedsRelock(true);
    }
  };

  const submitRef = useRef(handleSubmitExam);
  submitRef.current = handleSubmitExam;
  useEffect(() => {
    if (!active || submitting) return;
    let lastTick = performance.now();
    const timer = window.setInterval(() => {
      if (!isExamFullscreen() || submittingRef.current || exiting.current) return;
      const now = performance.now();
      const elapsed = Math.floor((now - lastTick) / 1000);
      if (!elapsed) return;
      lastTick += elapsed * 1000;
      const current = questions[currentIndexRef.current];
      if (current && timeLeftRef.current > 0) {
        const elapsedInQuestion = Math.min(timeLeftRef.current, elapsed);
        updateTime(timeLeftRef.current - elapsedInQuestion);
        const answer = answersRef.current[current._id];
        if (answer) updateAnswer({ ...answer, visited: true,
          timeSpentSeconds: answer.timeSpentSeconds + elapsedInQuestion });
      }
      if (timeLeftRef.current === 0 && Date.now() >= nextAutoSubmit.current) {
        nextAutoSubmit.current = Date.now() + 6000;
        void submitRef.current();
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [active, submitting, questions]);

  const handleSelectOption = (q: any, key: string) => {
    const answer = answersRef.current[q._id];
    if (!active || !answer) return;
    const selectedOptions = q.questionType !== 'mcq_multi' ? [key] : answer.selectedOptions.includes(key)
      ? answer.selectedOptions.filter(option => option !== key) : [...answer.selectedOptions, key];
    updateAnswer({ ...answer, selectedOptions, visited: true });
  };

  const handleNumericChange = (q: any, value: string) => {
    const answer = answersRef.current[q._id];
    if (!active || !answer) return;
    let numericValue = value;
    if (q.questionType === 'integer') numericValue = value.replace(/(?!^-)[^0-9]/g, '');
    else if (q.questionType === 'numeric') numericValue = value.replace(/(?!^-)[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
    updateAnswer({ ...answer, numericValue, visited: true });
  };

  const goToIndex = (idx: number) => {
    const next = questions[idx];
    if (!active || !next) return;
    const answer = answersRef.current[next._id];
    if (!answer.visited) updateAnswer({ ...answer, visited: true });
    currentIndexRef.current = idx;
    setCurrentIndex(idx);
    persistPending();
    void flushAnswers();
  };

  const handleClearResponse = () => {
    const answer = answersRef.current[questions[currentIndex]?._id];
    if (!active || !answer) return;
    updateAnswer({ ...answer, selectedOptions: [], numericValue: '', markedForReview: false });
    void flushAnswers();
  };

  const saveAndNext = (markedForReview: boolean) => {
    const answer = answersRef.current[questions[currentIndex]?._id];
    if (!active || !answer) return;
    updateAnswer({ ...answer, markedForReview, visited: true });
    if (currentIndex + 1 < questions.length) goToIndex(currentIndex + 1);
    else void flushAnswers();
  };
  const handleMarkAndNext = () => saveAndNext(true);
  const handleSaveAndNext = () => saveAndNext(false);

  const handleEnterExamWithLock = async () => {
    if (enteringFullscreen || reportingIncident) return;
    setEnteringFullscreen(true);
    setFullscreenError('');
    const engaged = await engageScreenLock();
    setEnteringFullscreen(false);
    if (!engaged || !isExamFullscreen()) {
      setFullscreenError('Fullscreen could not start. Allow fullscreen for this page and try again.');
      return;
    }
    ownsFullscreen.current = true;
    setNeedsRelock(false);
    setHasAgreedGate(true);
  };

  const formatTimer = (sec: number) => {
    const minutes = Math.floor(sec / 60);
    return [Math.floor(minutes / 60), minutes % 60, sec % 60].map(value => String(value).padStart(2, '0')).join(':');
  };

  const isAnswered = (a?: AnswerState) =>
    Boolean(a && (a.selectedOptions.length > 0 || String(a.numericValue).trim() !== ''));

  const toggleMatrixPair = (q: any, leftKey: string, rightKey: string) => {
    const answer = answersRef.current[q._id];
    if (!active || !answer) return;
    const pair = leftKey + '-' + rightKey;
    const selectedOptions = answer.selectedOptions.includes(pair)
      ? answer.selectedOptions.filter(option => option !== pair) : [...answer.selectedOptions, pair];
    updateAnswer({ ...answer, selectedOptions, visited: true });
  };

  const getPaletteStyle = (qId: string, isCurrent: boolean) => {
    const a = answers[qId];
    const ans = isAnswered(a);
    const rev = a?.markedForReview;
    const vis = a?.visited;

    let base = 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'; // Not visited
    if (ans && rev) {
      base = 'bg-blue-600 text-white border-slate-900 ring-2 ring-slate-900/40'; // Answered & marked
    } else if (ans) {
      base = 'bg-blue-600 text-white border-blue-600'; // Answered
    } else if (rev) {
      base = 'bg-slate-900 text-white border-slate-900'; // Marked for review
    } else if (vis) {
      base = 'bg-amber-100 text-amber-900 border-amber-300'; // Not answered (visited)
    }

    if (isCurrent) {
      base += ' ring-2 ring-blue-500 ring-offset-2';
    }
    return base;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-sm text-slate-500">
        Loading examination environment...
      </div>
    );
  }

  if (isStudentLocked && !accessSuspended) {
    return (
      <div className="min-h-screen bg-[#F3F6FB] flex items-center justify-center p-6">
        <div className="glass-modal rounded-[28px] max-w-md w-full p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#0B1736]">Exam Locked</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Ask your administrator to resume your attempt in Live Monitor. After it is unlocked, you can re-enter fullscreen and continue.
          </p>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#EEF3FA] text-xs font-semibold text-[#0B1736]">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            Waiting for Administrator to resume...
          </div>
          {pollWarning && <p role="status" className="text-sm text-amber-800">{pollWarning}</p>}
        </div>
      </div>
    );
  }

  if (isPausedByAdmin && !accessSuspended) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-amber-200 rounded-2xl p-8 text-center shadow-sm">
          <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto mb-4">
            <PauseCircle className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Examination Paused</h2>
          <p className="text-sm text-slate-600 mt-2">
            Your school has paused this exam. Keep this tab open. When the exam resumes, you can continue in fullscreen.
          </p>
          {pollWarning && <p role="status" className="mt-2 text-sm text-amber-800">{pollWarning}</p>}
          <button
            onClick={() => navigate('/student')}
            className="mt-6 w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 rounded-xl text-sm cursor-pointer"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (requiresPasscode) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!passcode.trim()) {
              setPasscodeError('Please enter the exam passcode.');
              return;
            }
            setSubmittingPasscode(true);
            await startExam(passcode.trim());
            setSubmittingPasscode(false);
          }}
          className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 shadow-sm space-y-4"
        >
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="text-center">
            <h2 className="text-lg font-bold text-slate-900">Exam Passcode Required</h2>
            <p className="text-xs text-slate-500 mt-1">Enter the passcode provided by your teacher/admin to unlock this exam.</p>
          </div>
          <div>
            <input
              type="password"
              value={passcode}
              onChange={(e) => {
                setPasscode(e.target.value);
                setPasscodeError('');
              }}
              placeholder="Enter exam passcode"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
              autoFocus
            />
            {passcodeError && <p className="text-xs text-rose-600 font-medium mt-1.5">{passcodeError}</p>}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => navigate('/student')}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold cursor-pointer"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={submittingPasscode}
              className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {submittingPasscode ? 'Verifying...' : 'Unlock Exam'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm">
          <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900">Cannot open exam</h2>
          <p className="text-sm text-slate-500 mt-1">{error}</p>
          {canRetryOpen && <button type="button" className="btn-secondary mt-5 mr-2"
            onClick={() => { setLoading(true); void startExam().finally(() => setLoading(false)); }}>
            Retry
          </button>}
          <button
            onClick={() => navigate('/student')}
            className="mt-5 px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  if (accessSuspended || reportingIncident || (hasAgreedGate && needsRelock)) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <section className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-7 text-center space-y-4 shadow-sm">
          <ShieldAlert className="w-8 h-8 mx-auto text-amber-700" />
          <h2 className="text-xl font-semibold text-slate-900">
            {accessSuspended ? 'Exam access interrupted' : reportingIncident ? 'Checking exam status' : 'Resume in fullscreen'}
          </h2>
          <p className="text-sm text-slate-600">
            {accessSuspended || (reportingIncident
              ? 'Please wait while the exam server confirms that you can continue.'
              : 'Select the button to restore fullscreen and continue from the same question.')}
          </p>
          {(fullscreenError || pollWarning) && <p role="status" className="text-sm text-amber-800">{fullscreenError || pollWarning}</p>}
          {!accessSuspended && !reportingIncident && (
            <button type="button" onClick={handleEnterExamWithLock} disabled={enteringFullscreen} className="btn-primary mx-auto">
              {enteringFullscreen ? 'Entering fullscreen…' : 'Resume in fullscreen'}
            </button>
          )}
          <button type="button" className="block mx-auto text-sm text-slate-600 underline" onClick={() => navigate('/student/tests')}>
            Back to Mock Exams
          </button>
        </section>
      </div>
    );
  }

  // Pre-Exam Instructions & Screen-Lock Gate (mirrors previous exam web)
  if (!hasAgreedGate && exam) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-2xl w-full bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                {exam.examCategory} · {exam.examCode}
              </span>
              <h1 className="text-2xl font-bold text-slate-900 mt-1">{exam.examName}</h1>
              <p className="text-xs text-slate-500 mt-1">
                {user?.name} ({user?.rollNo}) · {exam.durationMinutes} mins · {questions.length} Questions · {exam.totalMarks} Marks
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900">General Instructions & Screen-Lock Rules</h2>
            <ul className="space-y-2 text-sm text-slate-600 list-disc pl-5">
              {(exam.instructions || []).map((line: string, i: number) => (
                <li key={i}>{line}</li>
              ))}
              <li className="text-amber-800 font-medium">
                This exam runs in <strong>Fullscreen Screen-Lock Mode</strong>. Exiting fullscreen, switching tabs, or copying text is automatically logged and reported to the Administrator.
              </li>
            </ul>
          </div>

          <label className="flex items-start gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              className="mt-1"
              checked={gateChecked}
              onChange={(e) => setGateChecked(e.target.checked)}
            />
            <span>
              I have read and understood all instructions. I agree to enter <strong>Fullscreen Screen-Lock</strong> and abide by the examination proctoring rules.
            </span>
          </label>
          {fullscreenError && <p role="alert" className="text-sm text-amber-800">{fullscreenError}</p>}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/student/tests')}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!gateChecked || enteringFullscreen}
              onClick={handleEnterExamWithLock}
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              {enteringFullscreen ? 'Entering fullscreen…' : 'Agree & Start Exam (Lock Screen)'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const currentAns = currentQ ? answers[currentQ._id] : undefined;

  // Group subjects for top tabs (PDF Page 5)
  const subjects = Array.from(new Set(questions.map((q) => q.subject)));
  const currentSubject = currentQ?.subject || subjects[0];

  const subjectQuestions = questions.filter((q) => q.subject === currentSubject);
  const sectionsInSubject = Array.from(new Set(subjectQuestions.map((q) => q.sectionId || q.subject)));

  // Counts for legend
  const countAnswered = Object.values(answers).filter((a) => isAnswered(a) && !a.markedForReview).length;
  const countAnsMarked = Object.values(answers).filter((a) => isAnswered(a) && a.markedForReview).length;
  const countMarked = Object.values(answers).filter((a) => !isAnswered(a) && a.markedForReview).length;
  const countNotAns = Object.values(answers).filter((a) => !isAnswered(a) && !a.markedForReview && a.visited).length;
  const countNotVisited = Object.values(answers).filter((a) => !a.visited).length;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {(saveWarning || pollWarning) && <div role="status" className="sticky top-0 z-40 bg-amber-100 text-amber-950 text-sm px-4 py-3 text-center">
        {saveWarning || pollWarning}
        {saveWarning && !localBackupAvailable && ' Keep this tab open because browser storage is unavailable.'}
      </div>}
      {/* Top Header */}
      <header className="bg-gradient-to-r from-[#0F172A] via-[#1E1B4B] to-[#0F172A] text-white px-3 sm:px-6 min-h-16 py-2 flex flex-wrap gap-2 items-center justify-between sticky top-0 z-30 shadow-md">
        <div className="flex items-center gap-3">
          <CompeteEduLogo size={36} className="hidden sm:block rounded-xl shadow-xs" />
          <div>
            <div className="font-bold text-white text-sm sm:text-base leading-tight max-w-[42vw] truncate">
              {exam?.examName}
            </div>
            <div className="hidden lg:block text-xs text-indigo-200">
              {user?.name} · {user?.rollNo} · {user?.batchName}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className={`px-2 sm:px-3.5 py-1.5 rounded-xl border font-mono text-sm sm:text-base font-extrabold flex items-center gap-2 ${
            timeLeft < 300
              ? 'bg-rose-500/20 border-rose-400 text-rose-200 animate-pulse'
              : 'bg-white/10 border-white/20 text-cyan-300'
          }`}>
            <Clock className="w-4 h-4" />
            {formatTimer(timeLeft)}
          </div>
        {/* Text Size A- / A / A+ */}
        <div className="hidden sm:inline-flex items-center rounded-xl bg-white/10 border border-white/15 p-0.5 text-xs font-bold">
          {(['A-', 'A', 'A+'] as const).map((lbl, idx) => (
            <button
              key={lbl}
              type="button"
              onClick={() => setTextSize(idx as 0 | 1 | 2)}
              className={`px-2 py-1 rounded-lg transition cursor-pointer ${
                textSize === idx ? 'bg-white text-[#0B1736]' : 'text-slate-200 hover:text-white'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        {exam?.calculatorType && exam.calculatorType !== 'none' && (
          <button
            type="button"
            onClick={() => setShowCalculator((v) => !v)}
            className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
              showCalculator
                ? 'bg-[#E5B94E] text-[#0B1736] border-[#E5B94E]'
                : 'border-white/20 bg-white/10 hover:bg-white/15 text-white'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            Calc
          </button>
        )}

        <button
            onClick={() => setShowInstructions(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/20 bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
          >
            <Info className="w-3.5 h-3.5" />
            Instructions
          </button>
          <button
            onClick={() => setShowSubmitConfirm(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white text-xs sm:text-sm font-bold transition shadow-sm cursor-pointer"
          >
            Submit test
          </button>
        </div>
      </header>

      {/* Subject Tabs Bar (PDF Page 5) */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 overflow-x-auto">
        <div className="flex items-center gap-6">
          {subjects.map((subj) => {
            const qs = questions.filter((q) => q.subject === subj);
            const ansCount = qs.filter((q) => isAnswered(answers[q._id])).length;
            const active = subj === currentSubject;
            return (
              <button
                key={subj}
                onClick={() => {
                  const firstIdx = questions.findIndex((q) => q.subject === subj);
                  if (firstIdx >= 0) goToIndex(firstIdx);
                }}
                className={`py-3.5 text-sm font-medium border-b-2 whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'border-blue-600 text-blue-700 font-semibold'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                {subj} · <span className="text-xs opacity-80">{ansCount} of {qs.length} answered</span>
              </button>
            );
          })}
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 px-3 py-1.5 shrink-0">
          <Lock className="size-3" /> Fullscreen {violationCount > 0 ? `(${violationCount} logged)` : ''}
        </span>
      </div>

      {violationWarning && (
        <div className="bg-rose-50 border-b border-rose-200 px-4 sm:px-6 py-2 text-xs text-rose-800 flex items-center justify-between">
          <span className="font-semibold">{violationWarning}</span>
          <button onClick={() => setViolationWarning('')} className="font-bold underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Question Card */}
        {currentQ && (
          <div className="min-w-0 lg:col-span-8 xl:col-span-9 bg-white border border-slate-200 rounded-2xl p-4 sm:p-8 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">Question {currentIndex + 1}</h2>
              <div className="text-xs font-medium text-slate-500">
                {currentQ.questionType === 'numeric'
                  ? 'Numerical'
                  : currentQ.questionType === 'integer'
                  ? 'Integer'
                  : currentQ.questionType === 'mcq_multi'
                  ? 'Multiple correct'
                  : currentQ.questionType === 'true_false'
                  ? 'True / False'
                  : currentQ.questionType === 'subjective'
                  ? 'Subjective'
                  : currentQ.questionType === 'passage_qns'
                  ? 'Passage'
                  : currentQ.questionType === 'matrix'
                  ? 'Matrix match'
                  : 'Single correct'}{' '}
                · <span className="text-blue-600 font-semibold">+{currentQ.positiveMarks} correct</span>,{' '}
                <span className="text-rose-600 font-semibold">−{currentQ.negativeMarks} wrong</span>
                {currentQ.hasPartialMarking && ['mcq_multi', 'matrix'].includes(currentQ.questionType) && (
                  <span className="ml-1.5 text-emerald-700 font-semibold">(Partial marking)</span>
                )}
              </div>
            </div>

            {currentQ.enablePassage && currentQ.passageText && (
              <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700 leading-relaxed">
                <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600 mb-1">Passage</div>
                <MathText text={currentQ.passageText} />
              </div>
            )}

            <div className={`py-6 text-slate-900 leading-relaxed ${
              textSize === 0 ? 'text-sm sm:text-base' : textSize === 2 ? 'text-lg sm:text-xl' : 'text-base sm:text-lg'
            }`}>
              <MathText text={currentQ.questionText} />
            </div>

            {currentQ.questionType === 'numeric' || currentQ.questionType === 'integer' ? (
              <div className="max-w-xs space-y-2 mb-6">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Enter {currentQ.questionType === 'integer' ? 'Integer' : 'Numerical'} Value
                </label>
                <input
                  type="text"
                  inputMode={currentQ.questionType === 'integer' ? 'numeric' : 'decimal'}
                  value={currentAns?.numericValue || ''}
                  onChange={(e) => handleNumericChange(currentQ, e.target.value)}
                  placeholder={currentQ.questionType === 'integer' ? 'Enter integer (e.g. 42)' : 'Enter number (e.g. 3.14)'}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-base font-mono focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            ) : currentQ.questionType === 'subjective' ? (
              <div className="space-y-2 mb-6">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Write your descriptive answer
                </label>
                <textarea
                  rows={5}
                  value={currentAns?.numericValue || ''}
                  onChange={(e) => handleNumericChange(currentQ, e.target.value)}
                  placeholder="Type your detailed solution here..."
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
                />
              </div>
            ) : currentQ.questionType === 'true_false' ? (
              <div className="flex gap-3 mb-6">
                {['True', 'False'].map((val) => {
                  const selected = currentAns?.selectedOptions?.includes(val);
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => handleSelectOption(currentQ, val)}
                      className={`px-6 py-3 rounded-xl border text-sm font-semibold transition cursor-pointer ${
                        selected
                          ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-600'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      {val}
                    </button>
                  );
                })}
              </div>
            ) : currentQ.questionType === 'matrix' ? (
              <div className="space-y-4 mb-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-sm">
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-slate-500 uppercase">Column I</div>
                    {(currentQ.leftColumn || []).map((item: any) => (
                      <div key={item.key}><strong>({item.key})</strong> <MathText text={item.text} /></div>
                    ))}
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-slate-500 uppercase">Column II</div>
                    {(currentQ.rightColumn || []).map((item: any) => (
                      <div key={item.key}><strong>({item.key})</strong> <MathText text={item.text} /></div>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-500">Select matching pairs:</div>
                  {(currentQ.leftColumn || []).map((l: any) => (
                    <div key={l.key} className="flex items-center gap-2">
                      <span className="w-8 font-bold text-xs text-slate-700">{l.key} →</span>
                      {(currentQ.rightColumn || []).map((r: any) => {
                        const pair = `${l.key}-${r.key}`;
                        const active = currentAns?.selectedOptions?.includes(pair);
                        return (
                          <button
                            key={r.key}
                            type="button"
                            onClick={() => toggleMatrixPair(currentQ, l.key, r.key)}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                              active ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-slate-300'
                            }`}
                          >
                            {r.key}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3 mb-6">
                <p className="text-xs text-slate-400 font-medium">
                  {currentQ.questionType === 'mcq_multi' ? 'Choose one or more options' : 'Choose one option'}
                </p>
                {(currentQ.options || []).map((opt: any) => {
                  const selected = currentAns?.selectedOptions?.includes(opt.key);
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => handleSelectOption(currentQ, opt.key)}
                      className={`w-full text-left p-4 rounded-xl border transition flex items-center gap-3.5 cursor-pointer ${
                        selected
                          ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                          : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 ${currentQ.questionType === 'mcq_multi' ? 'rounded-md' : 'rounded-full'} border flex items-center justify-center shrink-0 ${
                          selected ? 'border-blue-600 bg-blue-600' : 'border-slate-300 bg-white'
                        }`}
                      >
                        {selected && <span className="w-2 h-2 rounded-full bg-white" />}
                      </span>
                      <span className="text-xs font-bold text-slate-500 w-6">({opt.key})</span>
                      <span className="text-sm sm:text-base text-slate-800">
                        <MathText text={opt.text} />
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="text-right text-[11px] text-slate-400 mb-4">
              {user?.rollNo} · {currentQ.topic || currentQ.subject}
            </div>

            {/* Footer Action Buttons (PDF Page 5) */}
            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => goToIndex(currentIndex - 1)}
                  disabled={currentIndex === 0}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <button
                  onClick={handleClearResponse}
                  className="text-sm font-medium text-slate-500 hover:text-slate-900 underline cursor-pointer"
                >
                  Clear response
                </button>
              </div>

              <div className="grid grid-cols-2 sm:flex items-stretch gap-2">
                <button
                  onClick={handleMarkAndNext}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {currentIndex === questions.length - 1 ? 'Mark for review' : 'Mark for review & next'}
                </button>
                {currentIndex === questions.length - 1 ? (
                  <button
                    onClick={() => {
                      handleSaveAndNext();
                      setShowSubmitConfirm(true);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition cursor-pointer"
                  >
                    Submit Test
                  </button>
                ) : (
                  <button
                    onClick={handleSaveAndNext}
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition cursor-pointer"
                  >
                    Save &amp; next
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Right: Question Palette (PDF Page 5) */}
        <aside className="lg:col-span-4 xl:col-span-3 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-5">
          <div className="font-bold text-slate-900 text-sm">{currentSubject} questions</div>

          {sectionsInSubject.map((secId) => {
            const secQs = questions
              .map((q, globalIdx) => ({ q, globalIdx }))
              .filter((item) => (item.q.sectionId || item.q.subject) === secId);
            return (
              <div key={secId}>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                  {secId} · {secQs.length} Qs
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {secQs.map(({ q, globalIdx }) => (
                    <button
                      key={q._id}
                      onClick={() => goToIndex(globalIdx)}
                      className={`h-9 rounded-lg border text-xs font-bold transition cursor-pointer ${getPaletteStyle(
                        q._id,
                        globalIdx === currentIndex
                      )}`}
                    >
                      {globalIdx + 1}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}

          {/* Legend (PDF Page 5) */}
          <div className="pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-600">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded bg-blue-600 inline-block" /> Answered
              </span>
              <span className="font-bold text-slate-900">{countAnswered}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded bg-blue-600 ring-2 ring-slate-900/50 inline-block" /> Answered & marked
              </span>
              <span className="font-bold text-slate-900">{countAnsMarked}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded bg-slate-900 inline-block" /> Marked for review
              </span>
              <span className="font-bold text-slate-900">{countMarked}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded bg-amber-100 border border-amber-300 inline-block" /> Not answered
              </span>
              <span className="font-bold text-slate-900">{countNotAns}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded bg-white border border-slate-300 inline-block" /> Not visited
              </span>
              <span className="font-bold text-slate-900">{countNotVisited}</span>
            </div>
          </div>
        </aside>
      </div>

      {/* Instructions Modal */}
      {showInstructions && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">{exam?.examName} · Instructions</h3>
            <ul className="mt-4 space-y-2 text-sm text-slate-600 list-disc pl-5">
              {(exam?.instructions || []).map((line: string, i: number) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
            <div className="mt-6 text-right">
              <button
                onClick={() => setShowInstructions(false)}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Submit Confirm Modal */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center gap-3 mb-3">
              <CheckCircle2 className="w-6 h-6 text-blue-600" />
              <h3 className="text-lg font-bold text-slate-900">Submit Examination?</h3>
            </div>
            <p className="text-sm text-slate-600">
              You have answered <strong>{countAnswered + countAnsMarked}</strong> out of{' '}
              <strong>{questions.length}</strong> questions. Once submitted, you cannot change your answers.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setShowSubmitConfirm(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 cursor-pointer"
              >
                Continue Test
              </button>
              <button
                onClick={handleSubmitExam}
                disabled={submitting}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Confirm & Submit'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showCalculator && exam?.calculatorType && exam.calculatorType !== 'none' && (
        <CalculatorModal
          mode={exam.calculatorType === 'scientific' ? 'scientific' : 'normal'}
          onClose={() => setShowCalculator(false)}
        />
      )}
    </div>
  );
}
