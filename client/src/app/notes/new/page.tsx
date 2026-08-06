'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { FileText, Link as LinkIcon, Key, Clock, ShieldAlert, Copy, Check, Sparkles, ArrowRight } from 'lucide-react';

export default function NewNotePage() {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [createShare, setCreateShare] = useState(false);
  const [shareType, setShareType] = useState<'ONE_TIME' | 'TIME_BASED'>('ONE_TIME');
  const [accessType, setAccessType] = useState<'PUBLIC' | 'PASSWORD'>('PUBLIC');
  const [expiresAt, setExpiresAt] = useState('');
  const [customPassword, setCustomPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [createdResult, setCreatedResult] = useState<{
    noteId: string;
    token?: string;
    passwordKey?: string;
    shareUrl?: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const router = useRouter();

  const generateRandomKey = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let p1 = '', p2 = '';
    for (let i = 0; i < 4; i++) p1 += chars.charAt(Math.floor(Math.random() * chars.length));
    for (let i = 0; i < 4; i++) p2 += chars.charAt(Math.floor(Math.random() * chars.length));
    setCustomPassword(`${p1}-${p2}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // 1. Create Note
    const { data: noteData, error: noteError } = await apiFetch<{ note: { id: string; title: string } }>('/notes/create', {
      method: 'POST',
      body: JSON.stringify({ title, content }),
    });

    if (noteError || !noteData) {
      setLoading(false);
      setError(noteError || 'Failed to create note');
      return;
    }

    const noteId = noteData.note.id;

    // 2. If Share Link creation requested
    if (createShare) {
      const sharePayload: any = {
        noteId,
        shareType,
        accessType,
      };

      if (shareType === 'TIME_BASED') {
        if (!expiresAt) {
          setLoading(false);
          setError('Expiration date & time is required for Time-Based share links.');
          return;
        }
        sharePayload.expiresAt = new Date(expiresAt).toISOString();
      }

      if (accessType === 'PASSWORD') {
        const pwd = customPassword || 'AGLC-4UD6';
        sharePayload.password = pwd;
      }

      const { data: shareData, error: shareError } = await apiFetch<{
        shareLink: { token: string };
        passwordKey?: string;
      }>('/share/create', {
        method: 'POST',
        body: JSON.stringify(sharePayload),
      });

      setLoading(false);

      if (shareError || !shareData) {
        setError(shareError || 'Note created, but share link creation failed.');
        router.push(`/notes/${noteId}`);
        return;
      }

      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      setCreatedResult({
        noteId,
        token: shareData.shareLink.token,
        passwordKey: shareData.passwordKey,
        shareUrl: `${origin}/share/${shareData.shareLink.token}`,
      });
    } else {
      setLoading(false);
      router.push(`/notes/${noteId}`);
    }
  };

  const copyShareUrl = () => {
    if (createdResult?.shareUrl) {
      navigator.clipboard.writeText(createdResult.shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <FileText className="w-6 h-6 text-indigo-400" />
            <span>Create New Note</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">Write your note and optionally generate an expiring share link</p>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-sm text-red-400">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Success Modal overlay if share link created */}
      {createdResult ? (
        <div className="glass-panel p-8 rounded-2xl border border-emerald-500/30 space-y-6 animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center gap-3 text-emerald-400">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Note & Share Link Created!</h2>
              <p className="text-xs text-slate-400">Your secure note is published and shareable.</p>
            </div>
          </div>

          <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-xl space-y-3">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Share URL
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={createdResult.shareUrl}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-indigo-300 focus:outline-none"
              />
              <button
                onClick={copyShareUrl}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            {createdResult.passwordKey && (
              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-xs text-slate-400 flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-amber-400" />
                  <span>Access Password / Key:</span>
                </span>
                <span className="text-xs font-mono font-bold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded border border-amber-500/20">
                  {createdResult.passwordKey}
                </span>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              onClick={() => router.push(`/notes/${createdResult.noteId}`)}
              className="px-5 py-2.5 gradient-btn text-white text-sm font-medium rounded-xl flex items-center gap-2"
            >
              <span>Go to Note Details</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Title *
              </label>
              <input
                type="text"
                required
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Project Roadmap & Q3 Goals"
                className="w-full bg-slate-900/80 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Content *
              </label>
              <textarea
                required
                rows={8}
                maxLength={50000}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your secret notes or instructions here..."
                className="w-full bg-slate-900/80 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-mono transition-all"
              />
              <div className="text-right text-[11px] text-slate-500 mt-1">
                {content.length} / 50,000 chars
              </div>
            </div>
          </div>

          {/* Share Link Settings Toggle */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                  <LinkIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Generate Share Link Immediately</h3>
                  <p className="text-xs text-slate-400">Configure access rules and expiration policies</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={createShare}
                  onChange={(e) => setCreateShare(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600" />
              </label>
            </div>

            {createShare && (
              <div className="pt-4 border-t border-slate-800/80 space-y-5 animate-in fade-in duration-200">
                {/* Share Type Selector */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    Share Type
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setShareType('ONE_TIME')}
                      className={`p-3 rounded-xl border text-left flex items-start gap-3 transition-all ${
                        shareType === 'ONE_TIME'
                          ? 'border-indigo-500 bg-indigo-500/10 text-white'
                          : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <Sparkles className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-xs font-semibold">One-Time Access</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">Self-destructs after first successful view</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShareType('TIME_BASED')}
                      className={`p-3 rounded-xl border text-left flex items-start gap-3 transition-all ${
                        shareType === 'TIME_BASED'
                          ? 'border-indigo-500 bg-indigo-500/10 text-white'
                          : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <Clock className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-xs font-semibold">Time-Based Expiry</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">Active until expiration timestamp</div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Expiration DateTime Picker if TIME_BASED */}
                {shareType === 'TIME_BASED' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                      Expiration Date & Time *
                    </label>
                    <input
                      type="datetime-local"
                      required={shareType === 'TIME_BASED'}
                      value={expiresAt}
                      onChange={(e) => setExpiresAt(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                )}

                {/* Access Type Selector */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    Access Type
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setAccessType('PUBLIC')}
                      className={`p-3 rounded-xl border text-left flex items-start gap-3 transition-all ${
                        accessType === 'PUBLIC'
                          ? 'border-indigo-500 bg-indigo-500/10 text-white'
                          : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <LinkIcon className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-xs font-semibold">Public Link</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">Anyone with link can view</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAccessType('PASSWORD');
                        if (!customPassword) generateRandomKey();
                      }}
                      className={`p-3 rounded-xl border text-left flex items-start gap-3 transition-all ${
                        accessType === 'PASSWORD'
                          ? 'border-indigo-500 bg-indigo-500/10 text-white'
                          : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <Key className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-xs font-semibold">Password Protected</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">Requires dynamic access key to unlock</div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Dynamic Password Key Field */}
                {accessType === 'PASSWORD' && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                        Access Key / Password
                      </label>
                      <button
                        type="button"
                        onClick={generateRandomKey}
                        className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
                      >
                        Generate Random Key
                      </button>
                    </div>
                    <input
                      type="text"
                      value={customPassword}
                      onChange={(e) => setCustomPassword(e.target.value)}
                      placeholder="e.g., AGLC-4UD6"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-sm font-mono text-amber-400 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => router.push('/')}
              className="px-5 py-2.5 text-sm font-medium text-slate-400 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 gradient-btn text-white text-sm font-medium rounded-xl shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 disabled:opacity-50 transition-all flex items-center gap-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <span>Save Note</span>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
