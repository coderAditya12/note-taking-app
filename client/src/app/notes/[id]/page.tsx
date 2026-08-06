'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import {
  FileText,
  Link as LinkIcon,
  Eye,
  Trash2,
  Copy,
  Check,
  Plus,
  Key,
  Clock,
  Sparkles,
  ShieldAlert,
  Calendar,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';

interface ShareLink {
  id: string;
  token: string;
  shareType: 'ONE_TIME' | 'TIME_BASED';
  accessType: 'PUBLIC' | 'PASSWORD';
  expiresAt?: string;
  revokedAt?: string;
  usedAt?: string;
  viewCount: number;
  createdAt: string;
}

interface NoteDetail {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  shareLinks: ShareLink[];
}

export default function NoteDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();

  const [note, setNote] = useState<NoteDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create new share link state
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareType, setShareType] = useState<'ONE_TIME' | 'TIME_BASED'>('ONE_TIME');
  const [accessType, setAccessType] = useState<'PUBLIC' | 'PASSWORD'>('PUBLIC');
  const [expiresAt, setExpiresAt] = useState('');
  const [customPassword, setCustomPassword] = useState('');
  const [creatingShare, setCreatingShare] = useState(false);
  const [newShareResult, setNewShareResult] = useState<{ token: string; passwordKey?: string } | null>(null);

  // Copy tracking
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const fetchNote = async () => {
    setLoading(true);
    const { data, error } = await apiFetch<{ note: NoteDetail }>(`/notes/${id}`);
    setLoading(false);

    if (error || !data) {
      setError(error || 'Failed to load note');
    } else {
      setNote(data.note);
    }
  };

  useEffect(() => {
    if (id) fetchNote();
  }, [id]);

  const generateRandomKey = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let p1 = '', p2 = '';
    for (let i = 0; i < 4; i++) p1 += chars.charAt(Math.floor(Math.random() * chars.length));
    for (let i = 0; i < 4; i++) p2 += chars.charAt(Math.floor(Math.random() * chars.length));
    setCustomPassword(`${p1}-${p2}`);
  };

  const handleCreateShare = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingShare(true);

    const payload: any = {
      noteId: id,
      shareType,
      accessType,
    };

    if (shareType === 'TIME_BASED') {
      if (!expiresAt) {
        alert('Expiration date & time is required for Time-Based share links.');
        setCreatingShare(false);
        return;
      }
      payload.expiresAt = new Date(expiresAt).toISOString();
    }

    if (accessType === 'PASSWORD') {
      payload.password = customPassword || 'AGLC-4UD6';
    }

    const { data, error } = await apiFetch<{ shareLink: ShareLink; passwordKey?: string }>('/share/create', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    setCreatingShare(false);

    if (error || !data) {
      alert(error || 'Failed to create share link');
    } else {
      setNewShareResult({
        token: data.shareLink.token,
        passwordKey: data.passwordKey,
      });
      fetchNote(); // Refresh list
    }
  };

  const handleRevokeShare = async (token: string) => {
    if (!confirm('Are you sure you want to revoke this share link? Anyone with this link will immediately lose access.')) return;

    const { error } = await apiFetch(`/share/${token}/revoke`, {
      method: 'DELETE',
    });

    if (error) {
      alert(error);
    } else {
      fetchNote();
    }
  };

  const handleDeleteNote = async () => {
    if (!confirm('Are you sure you want to delete this note? All associated share links will also be deleted.')) return;

    const { error } = await apiFetch(`/notes/${id}`, {
      method: 'DELETE',
    });

    if (error) {
      alert(error);
    } else {
      router.push('/');
    }
  };

  const copyLink = (token: string) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const url = `${origin}/share/${token}`;
    navigator.clipboard.writeText(url);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !note) {
    return (
      <div className="max-w-xl mx-auto text-center py-12 space-y-4">
        <ShieldAlert className="w-12 h-12 text-red-400 mx-auto" />
        <h2 className="text-xl font-bold text-white">Note Not Found</h2>
        <p className="text-sm text-slate-400">{error || 'The requested note could not be loaded.'}</p>
        <button
          onClick={() => router.push('/')}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-sm transition-colors"
        >
          Back to Notes
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => router.push('/')}
          className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Notes</span>
        </button>

        <button
          onClick={handleDeleteNote}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-400 rounded-lg text-xs font-medium transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete Note</span>
        </button>
      </div>

      {/* Note Content Display */}
      <div className="glass-panel p-8 rounded-2xl border border-slate-800 space-y-4">
        <div className="flex items-start justify-between">
          <h1 className="text-2xl font-bold text-white">{note.title}</h1>
          <span className="text-xs text-slate-500 flex items-center gap-1 shrink-0 pt-1">
            <Calendar className="w-3.5 h-3.5" />
            {new Date(note.createdAt).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </span>
        </div>

        <div className="p-4 bg-slate-900/90 border border-slate-800/80 rounded-xl text-sm font-mono text-slate-200 whitespace-pre-wrap leading-relaxed">
          {note.content}
        </div>
      </div>

      {/* Share Links Manager */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LinkIcon className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-bold text-white">Share Links</h2>
            <span className="text-xs font-semibold bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded-full border border-indigo-500/20">
              {note.shareLinks.length}
            </span>
          </div>

          <button
            onClick={() => {
              setNewShareResult(null);
              setShowShareModal(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white gradient-btn rounded-xl shadow-md shadow-indigo-500/20"
          >
            <Plus className="w-4 h-4" />
            <span>Generate Share Link</span>
          </button>
        </div>

        {/* Share Links List */}
        {note.shareLinks.length === 0 ? (
          <div className="glass-panel p-8 rounded-2xl border border-slate-800/80 text-center space-y-2">
            <LinkIcon className="w-8 h-8 text-slate-600 mx-auto" />
            <p className="text-sm font-medium text-slate-300">No share links generated yet</p>
            <p className="text-xs text-slate-500">Create a secure link to share this note with others.</p>
          </div>
        ) : (
          <div className="grid gap-3">
            {note.shareLinks.map((link) => {
              const isRevoked = !!link.revokedAt;
              const isUsed = link.shareType === 'ONE_TIME' && !!link.usedAt;
              const isExpired = link.expiresAt && new Date(link.expiresAt) < new Date();
              const isInactive = isRevoked || isUsed || isExpired;

              return (
                <div
                  key={link.id}
                  className={`glass-panel p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                    isInactive ? 'opacity-60 bg-slate-950/40 border-slate-800' : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono text-indigo-300 bg-indigo-950/60 px-2.5 py-1 rounded border border-indigo-800/50 truncate">
                        /share/{link.token}
                      </span>

                      {/* Badges */}
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                          link.shareType === 'ONE_TIME'
                            ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                            : 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                        }`}
                      >
                        {link.shareType === 'ONE_TIME' ? 'ONE TIME' : 'TIME BASED'}
                      </span>

                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                          link.accessType === 'PUBLIC'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                        }`}
                      >
                        {link.accessType}
                      </span>

                      {/* Status Badges */}
                      {isRevoked && (
                        <span className="text-[10px] font-semibold bg-red-500/10 text-red-400 border border-red-500/20 px-2 py-0.5 rounded">
                          REVOKED
                        </span>
                      )}
                      {!isRevoked && isUsed && (
                        <span className="text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded">
                          USED
                        </span>
                      )}
                      {!isRevoked && !isUsed && isExpired && (
                        <span className="text-[10px] font-semibold bg-red-500/10 text-red-400 border border-red-500/20 px-2 py-0.5 rounded">
                          EXPIRED
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 text-[11px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <Eye className="w-3 h-3 text-indigo-400" />
                        <span>View Count: <strong className="text-white font-mono">{link.viewCount}</strong></span>
                      </span>

                      {link.expiresAt && (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-purple-400" />
                          <span>Expires: {new Date(link.expiresAt).toLocaleString()}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => copyLink(link.token)}
                      disabled={!!isInactive}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-white rounded-lg text-xs font-medium flex items-center gap-1 transition-colors"
                    >
                      {copiedToken === link.token ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedToken === link.token ? 'Copied' : 'Copy'}</span>
                    </button>

                    {!isRevoked && (
                      <button
                        onClick={() => handleRevokeShare(link.token)}
                        className="px-3 py-1.5 bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-400 rounded-lg text-xs font-medium transition-colors"
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal for creating a new share link */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 max-w-lg w-full space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <LinkIcon className="w-5 h-5 text-indigo-400" />
                <span>Generate Share Link</span>
              </h3>
              <button
                onClick={() => setShowShareModal(false)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            {newShareResult ? (
              <div className="space-y-4">
                <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl space-y-2">
                  <div className="text-xs font-semibold text-emerald-400">Share Link Created Successfully!</div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      readOnly
                      value={`${typeof window !== 'undefined' ? window.location.origin : ''}/share/${newShareResult.token}`}
                      className="flex-1 bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs font-mono text-indigo-300"
                    />
                    <button
                      onClick={() => copyLink(newShareResult.token)}
                      className="px-3 py-1.5 bg-indigo-600 text-white rounded text-xs"
                    >
                      Copy
                    </button>
                  </div>
                  {newShareResult.passwordKey && (
                    <div className="text-xs text-amber-400 pt-1 font-mono">
                      Password / Access Key: <strong>{newShareResult.passwordKey}</strong>
                    </div>
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    onClick={() => setShowShareModal(false)}
                    className="px-4 py-2 bg-slate-800 text-white rounded-lg text-xs"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateShare} className="space-y-4">
                {/* Share Type */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    Share Type
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setShareType('ONE_TIME')}
                      className={`p-2.5 rounded-lg border text-left text-xs ${
                        shareType === 'ONE_TIME' ? 'border-indigo-500 bg-indigo-500/10 text-white' : 'border-slate-800 text-slate-400'
                      }`}
                    >
                      <div className="font-semibold">One-Time Access</div>
                      <div className="text-[10px] text-slate-500">Expires after 1st view</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShareType('TIME_BASED')}
                      className={`p-2.5 rounded-lg border text-left text-xs ${
                        shareType === 'TIME_BASED' ? 'border-indigo-500 bg-indigo-500/10 text-white' : 'border-slate-800 text-slate-400'
                      }`}
                    >
                      <div className="font-semibold">Time-Based</div>
                      <div className="text-[10px] text-slate-500">Expires at specific time</div>
                    </button>
                  </div>
                </div>

                {shareType === 'TIME_BASED' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                      Expiration Date & Time
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={expiresAt}
                      onChange={(e) => setExpiresAt(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white"
                    />
                  </div>
                )}

                {/* Access Type */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    Access Type
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setAccessType('PUBLIC')}
                      className={`p-2.5 rounded-lg border text-left text-xs ${
                        accessType === 'PUBLIC' ? 'border-indigo-500 bg-indigo-500/10 text-white' : 'border-slate-800 text-slate-400'
                      }`}
                    >
                      <div className="font-semibold">Public Link</div>
                      <div className="text-[10px] text-slate-500">No password required</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAccessType('PASSWORD');
                        if (!customPassword) generateRandomKey();
                      }}
                      className={`p-2.5 rounded-lg border text-left text-xs ${
                        accessType === 'PASSWORD' ? 'border-indigo-500 bg-indigo-500/10 text-white' : 'border-slate-800 text-slate-400'
                      }`}
                    >
                      <div className="font-semibold">Password Protected</div>
                      <div className="text-[10px] text-slate-500">Requires access key</div>
                    </button>
                  </div>
                </div>

                {accessType === 'PASSWORD' && (
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                        Access Key
                      </label>
                      <button
                        type="button"
                        onClick={generateRandomKey}
                        className="text-[11px] text-indigo-400 hover:text-indigo-300"
                      >
                        Generate Key
                      </button>
                    </div>
                    <input
                      type="text"
                      value={customPassword}
                      onChange={(e) => setCustomPassword(e.target.value)}
                      placeholder="e.g. AGLC-4UD6"
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-amber-400"
                    />
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowShareModal(false)}
                    className="px-4 py-2 text-slate-400 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingShare}
                    className="px-5 py-2 gradient-btn text-white text-xs font-medium rounded-lg"
                  >
                    {creatingShare ? 'Generating...' : 'Create Link'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
