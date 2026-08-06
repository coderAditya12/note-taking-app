'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { ShieldCheck, Key, Lock, FileText, AlertTriangle, Eye, Calendar, Sparkles, CheckCircle2 } from 'lucide-react';

interface SharedNoteResponse {
  requiresPassword?: boolean;
  note?: {
    title: string;
    content: string;
    createdAt?: string;
  };
  shareType?: 'ONE_TIME' | 'TIME_BASED';
  accessType?: 'PUBLIC' | 'PASSWORD';
  viewCount?: number;
  message?: string;
  error?: string;
}

export default function PublicSharePage() {
  const params = useParams();
  const token = params.token as string;

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<SharedNoteResponse | null>(null);
  const [status, setStatus] = useState<number>(200);

  // Password submission state
  const [password, setPassword] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState('');

  const fetchSharedNote = async () => {
    setLoading(true);
    const res = await apiFetch<SharedNoteResponse>(`/share/${token}`);
    setLoading(false);
    setStatus(res.status);

    if (res.data) {
      setData(res.data);
    } else {
      setData({ error: res.error || 'Failed to fetch share link' });
    }
  };

  useEffect(() => {
    if (token) fetchSharedNote();
  }, [token]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockError('');
    setUnlocking(true);

    const res = await apiFetch<SharedNoteResponse>(`/share/${token}/unlock`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    });

    setUnlocking(false);

    if (res.status === 200 && res.data?.note) {
      setData({
        requiresPassword: false,
        note: res.data.note,
        viewCount: res.data.viewCount,
      });
    } else {
      setUnlockError(res.error || 'Incorrect access key / password');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
        <p className="text-sm text-slate-400 font-medium">Decrypting share link...</p>
      </div>
    );
  }

  // 1. Link Expired / Consumed / Revoked (HTTP 410)
  if (status === 410) {
    return (
      <div className="max-w-md mx-auto my-12 text-center">
        <div className="glass-panel p-8 rounded-2xl border border-red-500/20 space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto text-red-400">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-white">Share Link Unavailable</h1>
            <p className="text-xs text-slate-400">
              {data?.error || 'This link has expired, been revoked, or already consumed.'}
            </p>
          </div>
          <div className="p-3 bg-red-950/40 border border-red-900/50 rounded-xl text-xs font-mono text-red-300">
            HTTP 410 — Link Expired or Used
          </div>
        </div>
      </div>
    );
  }

  // 2. Link Not Found (HTTP 404)
  if (status === 404) {
    return (
      <div className="max-w-md mx-auto my-12 text-center">
        <div className="glass-panel p-8 rounded-2xl border border-slate-800 space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center mx-auto text-slate-500">
            <FileText className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-white">Link Not Found</h1>
          <p className="text-xs text-slate-400">The share link token is invalid or does not exist.</p>
        </div>
      </div>
    );
  }

  // 3. Password Required Screen
  if (data?.requiresPassword) {
    return (
      <div className="max-w-md mx-auto my-8">
        <div className="glass-panel p-8 rounded-2xl border border-amber-500/20 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto text-amber-400">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-white">Password Protected Note</h1>
            <p className="text-xs text-slate-400">Enter the access key provided by the owner to view this note.</p>
          </div>

          {unlockError && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-xs text-red-400 text-center font-medium">
              {unlockError}
            </div>
          )}

          <form onSubmit={handleUnlock} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Access Key / Password
              </label>
              <div className="relative">
                <Key className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="e.g. AGLC-4UD6"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm font-mono text-amber-400 placeholder-slate-600 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={unlocking}
              className="w-full py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm rounded-xl shadow-lg shadow-amber-500/20 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
            >
              {unlocking ? (
                <div className="w-5 h-5 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Unlock Note</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 4. Content Unlocked / Public View Screen
  if (data?.note) {
    return (
      <div className="max-w-2xl mx-auto space-y-6 my-4">
        <div className="glass-panel p-8 rounded-2xl border border-indigo-500/30 shadow-2xl space-y-6">
          <div className="flex items-start justify-between border-b border-slate-800 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Verified Access</span>
                </span>
              </div>
              <h1 className="text-2xl font-bold text-white pt-1">{data.note.title}</h1>
            </div>

            <div className="text-right text-xs text-slate-400 shrink-0">
              <div className="flex items-center gap-1 text-indigo-400 font-mono font-semibold">
                <Eye className="w-3.5 h-3.5" />
                <span>Views: {data.viewCount ?? 1}</span>
              </div>
            </div>
          </div>

          <div className="p-5 bg-slate-900/90 border border-slate-800 rounded-xl font-mono text-sm text-slate-100 whitespace-pre-wrap leading-relaxed">
            {data.note.content}
          </div>

          <div className="pt-2 text-center text-xs text-slate-500 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-indigo-400" />
            <span>Secured by SecureNotes Engine</span>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
