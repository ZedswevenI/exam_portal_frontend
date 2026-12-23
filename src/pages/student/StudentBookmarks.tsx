import { usePages } from '../../components/Pagination';
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark, BookOpen, CheckCircle2, Lightbulb, Search, Trash2, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { MathText } from '../../components/MathText';

export default function StudentBookmarks() {
  const navigate = useNavigate();
  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [openSolutions, setOpenSolutions] = useState<Record<string, boolean>>({});

  const loadBookmarks = () => {
    setLoading(true);
    apiFetch('/student/bookmarks')
      .then((res) => setBookmarks(res.bookmarks || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBookmarks();
  }, []);

  const subjectCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of bookmarks) {
      const subj = item.subject || 'General';
      map.set(subj, (map.get(subj) || 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [bookmarks]);

  const filtered = useMemo(() => {
    return bookmarks.filter((b) => {
      if (selectedSubject && (b.subject || 'General') !== selectedSubject) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const text = (b.question?.questionText || '').toLowerCase();
        const topic = (b.question?.topic || '').toLowerCase();
        const examName = (b.exam?.examName || '').toLowerCase();
        if (!text.includes(q) && !topic.includes(q) && !examName.includes(q)) return false;
      }
      return true;
    });
  }, [bookmarks, selectedSubject, searchQuery]);

  const handleRemove = async (questionId: string) => {
    setBookmarks((prev) => prev.filter((b) => b.question?._id !== questionId));
    try {
      await apiFetch(`/student/bookmarks/${questionId}`, { method: 'DELETE' });
    } catch {
      loadBookmarks();
    }
  };

  const toggleSolution = (id: string) => {
    setOpenSolutions((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const pager = usePages(filtered, 'bookmarks', [selectedSubject, searchQuery], 6);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] font-bold text-[#0B1736] tracking-tight leading-tight">
            Bookmarked Questions
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Revise saved questions and solutions organized subject-wise.
          </p>
        </div>

        <button onClick={() => navigate('/student/tests')} className="btn-secondary">
          <BookOpen className="w-3.5 h-3.5 text-[#C89B3C]" />
          Mock Exams
        </button>
      </div>

      {/* Subject-wise Filter Bar */}
      <div className="glass-panel rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedSubject('')}
            className={`h-8 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer ${
              selectedSubject === ''
                ? 'bg-[#0B1736] text-white shadow-xs'
                : 'bg-[#F5F7FB] text-slate-600 hover:bg-[#EEF3FA] hover:text-[#0B1736]'
            }`}
          >
            <span>All Subjects</span>
            <span
              className={`font-mono-num text-[10px] px-1.5 py-0.5 rounded-full ${
                selectedSubject === '' ? 'bg-white/15 text-[#E5B94E]' : 'bg-white text-slate-500'
              }`}
            >
              {bookmarks.length}
            </span>
          </button>

          {subjectCounts.map(([subj, count]) => (
            <button
              key={subj}
              type="button"
              onClick={() => setSelectedSubject(subj)}
              className={`h-8 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer ${
                selectedSubject === subj
                  ? 'bg-[#0B1736] text-white shadow-xs'
                  : 'bg-[#F5F7FB] text-slate-600 hover:bg-[#EEF3FA] hover:text-[#0B1736]'
              }`}
            >
              <span>{subj}</span>
              <span
                className={`font-mono-num text-[10px] px-1.5 py-0.5 rounded-full ${
                  selectedSubject === subj ? 'bg-white/15 text-[#E5B94E]' : 'bg-white text-slate-500'
                }`}
              >
                {count}
              </span>
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search question or topic..."
            className="h-9 pl-9 pr-8 rounded-full border border-slate-200/80 bg-white text-xs text-[#0B1736] placeholder:text-slate-400 w-52 sm:w-60 focus:outline-none transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Bookmarked Questions List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="glass-panel rounded-2xl h-44 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center space-y-3">
          <div className="w-11 h-11 rounded-full bg-[#EEF3FA] text-[#0B1736] flex items-center justify-center mx-auto">
            <Bookmark className="w-5 h-5 text-[#C89B3C]" />
          </div>
          <h3 className="font-display text-base font-bold text-[#0B1736]">
            {bookmarks.length === 0 ? 'No bookmarked questions yet' : 'No matching bookmarks'}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {bookmarks.length === 0
              ? 'Open any completed exam report, go to the Solutions tab, and click Bookmark on questions you want to revise later.'
              : 'Try selecting a different subject or clearing your search filter.'}
          </p>
        </div>
      ) : (
        <>
        <div className="space-y-4">
          {pager.rows.map((item) => {
            const q = item.question;
            const solOpen = !!openSolutions[q._id];
            return (
              <div key={item._id} className="glass-panel rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold px-3 py-1 rounded-full bg-[#0B1736] text-white">
                      {item.subject}
                    </span>
                    {q.topic && (
                      <span className="font-semibold px-3 py-1 rounded-full bg-[#EEF3FA] text-[#0B1736]">
                        {q.topic}
                      </span>
                    )}
                    {item.exam?.examName && (
                      <span className="text-slate-500 font-medium">
                        {item.exam.examName}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleSolution(q._id)}
                      className="btn-sm bg-[#EEF3FA] hover:bg-[#0B1736] text-[#0B1736] hover:text-white"
                    >
                      <Lightbulb className="w-3.5 h-3.5 text-[#C89B3C]" />
                      <span>{solOpen ? 'Hide Solution' : 'View Solution'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(q._id)}
                      title="Remove bookmark"
                      className="btn-icon hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {q.passageText && (
                  <div className="p-3.5 rounded-xl bg-[#F5F7FB] border-l-4 border-[#0B1736] text-xs text-slate-700">
                    <MathText text={q.passageText} />
                  </div>
                )}

                <div className="text-sm sm:text-[15px] text-[#0B1736] leading-relaxed">
                  <MathText text={q.questionText} />
                </div>

                {q.options?.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt: any) => {
                      const isKey = opt.isCorrect || opt.key === q.correctAnswer;
                      return (
                        <div
                          key={opt.key}
                          className={`p-3 rounded-xl border text-xs sm:text-sm flex items-center justify-between gap-2 ${
                            isKey
                              ? 'border-emerald-500 bg-emerald-50/70 text-emerald-950'
                              : 'border-slate-200/80 bg-white/70 text-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-mono-num font-bold">{opt.key}.</span>
                            <MathText text={opt.text} />
                          </div>
                          {isKey && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                        </div>
                      );
                    })}
                  </div>
                )}

                {solOpen && (
                  <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs sm:text-sm text-slate-800 space-y-1.5">
                    <div className="font-bold text-emerald-800">
                      Correct Answer: <span className="font-mono-num">{q.correctAnswer}</span>
                    </div>
                    {q.solutionText ? (
                      <MathText text={q.solutionText} />
                    ) : (
                      <p className="text-slate-500">No detailed explanation provided for this question.</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
          {pager.controls}
          </>
      )}
    </div>
  );
}
