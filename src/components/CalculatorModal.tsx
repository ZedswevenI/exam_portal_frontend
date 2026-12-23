import React, { useState } from 'react';
import { X } from 'lucide-react';

interface CalculatorModalProps {
  mode: 'normal' | 'scientific';
  onClose: () => void;
}

export const CalculatorModal: React.FC<CalculatorModalProps> = ({ mode, onClose }) => {
  const [expr, setExpr] = useState('');
  const [result, setResult] = useState('0');

  const append = (val: string) => {
    setExpr((prev) => prev + val);
  };

  const clear = () => {
    setExpr('');
    setResult('0');
  };

  const backspace = () => {
    setExpr((prev) => prev.slice(0, -1));
  };

  const evaluate = () => {
    if (!expr.trim()) return;
    try {
      const sanitized = expr
        .replace(/×/g, '*')
        .replace(/÷/g, '/')
        .replace(/π/g, 'Math.PI')
        .replace(/\be\b/g, 'Math.E')
        .replace(/sin\(/g, 'Math.sin(')
        .replace(/cos\(/g, 'Math.cos(')
        .replace(/tan\(/g, 'Math.tan(')
        .replace(/log\(/g, 'Math.log10(')
        .replace(/ln\(/g, 'Math.log(')
        .replace(/sqrt\(/g, 'Math.sqrt(')
        .replace(/\^/g, '**');

      // Allow only safe math characters/functions
      if (!/^[0-9+\-*/().,%\sMathPIEsincoaglqrt]+$/.test(sanitized)) {
        setResult('Error');
        return;
      }
      const val = Function(`"use strict"; return (${sanitized})`)();
      if (typeof val === 'number' && Number.isFinite(val)) {
        setResult(String(Number(val.toPrecision(10))));
      } else {
        setResult('Error');
      }
    } catch {
      setResult('Error');
    }
  };

  const basicKeys = [
    ['7', '8', '9', '÷'],
    ['4', '5', '6', '×'],
    ['1', '2', '3', '-'],
    ['0', '.', '=', '+']
  ];

  const sciKeys = ['sin(', 'cos(', 'tan(', 'log(', 'ln(', 'sqrt(', 'π', '^', '(', ')'];

  return (
    <div className="fixed bottom-5 right-5 z-50 w-80 rounded-2xl bg-[#0B1736] text-white shadow-2xl border border-white/15 overflow-hidden select-none">
      <div className="px-4 py-2.5 bg-white/[0.06] border-b border-white/10 flex items-center justify-between">
        <span className="text-xs font-bold tracking-wide text-[#E5B94E] uppercase">
          {mode === 'scientific' ? 'Scientific Calculator' : 'Calculator'}
        </span>
        <button onClick={onClose} className="text-slate-300 hover:text-white cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 space-y-3">
        <div className="rounded-xl bg-white/10 px-3.5 py-2.5 text-right font-mono-num">
          <div className="text-xs text-slate-300 min-h-[16px] truncate">{expr || '0'}</div>
          <div className="text-xl font-bold text-white mt-0.5 truncate">{result}</div>
        </div>

        {mode === 'scientific' && (
          <div className="grid grid-cols-5 gap-1.5">
            {sciKeys.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => append(k)}
                className="h-8 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-mono-num font-semibold cursor-pointer"
              >
                {k.replace('(', '')}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={clear}
            className="col-span-2 h-9 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-xs font-bold cursor-pointer"
          >
            AC
          </button>
          <button
            type="button"
            onClick={backspace}
            className="col-span-2 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
          >
            DEL
          </button>

          {basicKeys.flat().map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => (k === '=' ? evaluate() : append(k))}
              className={`h-10 rounded-lg font-mono-num text-sm font-bold transition cursor-pointer ${
                k === '='
                  ? 'bg-[#E5B94E] text-[#0B1736] hover:bg-[#d8aa3e]'
                  : ['÷', '×', '-', '+'].includes(k)
                  ? 'bg-white/15 hover:bg-white/25 text-[#E5B94E]'
                  : 'bg-white/[0.07] hover:bg-white/15 text-white'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
