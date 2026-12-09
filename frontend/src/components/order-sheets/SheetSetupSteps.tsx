'use client';

import { Check, Copy } from 'lucide-react';
import { useState, type ReactNode } from 'react';

/** The three steps to connect a Google Sheet; `children` is the link field. */
export function SheetSetupSteps({ email, children }: { email: string; children: ReactNode }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(email);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <ol className="flex flex-col gap-4 text-sm">
      <li className="flex gap-3">
        <Step n={1} />
        <div className="min-w-0">
          <p className="font-medium text-slate-900">Create a Google Sheet</p>
          <p className="text-slate-500">
            At{' '}
            <a href="https://sheets.new" target="_blank" rel="noreferrer">
              sheets.new
            </a>
            , or use one you already have. An &quot;Orders&quot; tab is added to it.
          </p>
        </div>
      </li>
      <li className="flex gap-3">
        <Step n={2} />
        <div className="min-w-0 flex-1">
          <p className="font-medium text-slate-900">Share it with this address as an Editor</p>
          <div className="mt-1.5 flex max-w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <code className="min-w-0 flex-1 truncate text-xs text-slate-800" dir="ltr">
              {email}
            </code>
            <button
              type="button"
              onClick={() => void copy()}
              className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-violet-700 hover:bg-violet-100"
            >
              {copied ? (
                <Check className="size-3.5" aria-hidden />
              ) : (
                <Copy className="size-3.5" aria-hidden />
              )}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <p className="mt-1 text-slate-500">
            In the sheet: Share, paste the address, choose Editor, then Send.
          </p>
        </div>
      </li>
      <li className="flex gap-3">
        <Step n={3} />
        <div className="min-w-0 flex-1">
          <p className="mb-1.5 font-medium text-slate-900">Paste the link of the sheet</p>
          {children}
        </div>
      </li>
    </ol>
  );
}

function Step({ n }: { n: number }) {
  return (
    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xs font-semibold text-violet-700">
      {n}
    </span>
  );
}
