'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import {
  Link as LinkIcon,
  Eye,
  Trash2,
  Copy,
  Check,
  Plus,
  Key,
  Clock,
  ShieldAlert,
  Calendar,
  ArrowLeft,
  Pencil,
  X,
  Save,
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
  const { toast, confirm } = useToast();

  const [note, setNote] = useState<NoteDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Edit note state
  const [editMode, setEditMode] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [saving, setSaving] = useState(false);

  // Create new share link state
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareType, setShareType] = useState<'ONE_TIME' | 'TIME_BASED'>('ONE_TIME');
  const [accessType, setAccessType] = useState<'PUBLIC' | 'PASSWORD'>('PUBLIC');
  const [expiresAt, setExpiresAt] = useState('');
  const [creatingShare, setCreatingShare] = useState(false);
  const [newShareResult, setNewShareResult] = useState<{ token: string; accessKey?: string } | null>(null);

  // Copy tracking
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  // Min datetime for the picker — current time rounded up to the next minute
  const getMinDatetime = () => {
    const now = new Date();
    now.setSeconds(0, 0);
    now.setMinutes(now.getMinutes() + 1);
    return now.toISOString().slice(0, 16);
  };

  const fetchNote = useCallback(async () => {
    const { data, error: fetchErr } = await apiFetch<{ note: NoteDetail }>(`/notes/${id}`);
    if (fetchErr || !data) {
      setError(fetchErr || 'Failed to load note');
    } else {
      setNote(data.note);
    }
  }, [id]);

  useEffect(() => {
    if (!id) return;
    let mounted = true;
    (async () => {
      setLoading(true);
      const { data, error: fetchErr } = await apiFetch<{ note: NoteDetail }>(`/notes/${id}`);
      if (mounted) {
        setLoading(false);
        if (fetchErr || !data) {
          setError(fetchErr || 'Failed to load note');
        } else {
          setNote(data.note);
        }
      }
    })();
    return () => { mounted = false; };
  }, [id]);

  // ── Fix #3: Re-fetch note when the window regains focus so view counts
  //    and link statuses stay in sync after a user visits a /share/[token] page.
  useEffect(() => {
    const onFocus = () => { if (!editMode) fetchNote(); };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [fetchNote, editMode]);

  // ── Fix #2: Inline edit note ──────────────────────────────────────────────
  const startEdit = () => {
    if (!note) return;
    setEditTitle(note.title);
    setEditContent(note.content);
    setEditMode(true);
  };

  const cancelEdit = () => setEditMode(false);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTitle.trim()) { toast('Title cannot be empty.', 'error'); return; }
    if (!editContent.trim()) { toast('Content cannot be empty.', 'error'); return; }
    setSaving(true);
    const { error: saveErr } = await apiFetch(`/notes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ title: editTitle.trim(), content: editContent.trim() }),
    });
    setSaving(false);
    if (saveErr) {
      toast(saveErr, 'error');
    } else {
      toast('Note updated successfully.', 'success');
      setEditMode(false);
      fetchNote();
    }
  };

  // ── Share link handlers ───────────────────────────────────────────────────
  const handleCreateShare = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingShare(true);

    const payload: Record<string, unknown> = { noteId: id, shareType, accessType };

    if (shareType === 'TIME_BASED') {
      if (!expiresAt) {
        toast('Expiration date & time is required for Time-Based share links.', 'error');
        setCreatingShare(false);
        return;
      }
      payload.expiresAt = new Date(expiresAt).toISOString();
    }

    const { data, error } = await apiFetch<{ shareLink: ShareLink; accessKey?: string }>(`/share/notes/${id}/share`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    setCreatingShare(false);

    if (error || !data) {
      toast(error || 'Failed to create share link', 'error');
    } else {
      setNewShareResult({ token: data.shareLink.token, accessKey: data.accessKey });
      toast('Share link created!', 'success');
      fetchNote();
    }
  };

  const handleRevokeShare = async (token: string) => {
    const ok = await confirm('Revoke this share link? Anyone with the link will immediately lose access.');
    if (!ok) return;

    const { error } = await apiFetch(`/share/${token}/revoke`, { method: 'DELETE' });
    if (error) {
      toast(error, 'error');
    } else {
      toast('Share link revoked.', 'warning');
      fetchNote();
    }
  };

  const handleDeleteNote = async () => {
    const ok = await confirm('Delete this note? All associated share links will also be deleted.');
    if (!ok) return;

    const { error } = await apiFetch(`/notes/${id}`, { method: 'DELETE' });
    if (error) {
      toast(error, 'error');
    } else {
      toast('Note deleted.', 'success');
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

        <div className="flex items-center gap-2">
          {!editMode && (
            <button
              onClick={startEdit}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-500/10 border border-indigo-500/20 hover:bg-indigo-500/20 text-indigo-400 rounded-lg text-xs font-medium transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Note</span>
            </button>
          )}
          <button
            onClick={handleDeleteNote}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-400 rounded-lg text-xs font-medium transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Note</span>
          </button>
        </div>
      </div>

      {/* ── Fix #2: Note Content — View or Edit ─────────────────────────── */}
      {editMode ? (
        <form onSubmit={handleSaveEdit} className="glass-panel p-8 rounded-2xl border border-slate-800 space-y-4">
          <h2 className="text-base font-semibold text-indigo-300 flex items-center gap-2">
            <Pencil className="w-4 h-4" /> Editing Note
          </h2>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Title</label>
            <input
              required
              maxLength={200}
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full bg-slate-900/80 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Content</label>
            <textarea
              required
              maxLength={50000}
              rows={10}
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full bg-slate-900/80 border border-slate-700 rounded-xl px-4 py-3 text-slate-200 text-sm font-mono focus:outline-none focus:border-indigo-500 transition-colors resize-none"
            />
            <p className="text-right text-[11px] text-slate-500">{editContent.length} / 50,000</p>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={cancelEdit}
              className="flex items-center gap-1.5 px-4 py-2 text-slate-400 hover:text-white text-xs transition-colors"
            >
              <X className="w-3.5 h-3.5" /> Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-1.5 px-5 py-2 gradient-btn text-white text-xs font-medium rounded-lg"
            >
              {saving ? (
                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      ) : (
        <div className="glass-panel p-8 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-start justify-between">
            <h1 className="text-2xl font-bold text-white">{note.title}</h1>
            <span className="text-xs text-slate-500 flex items-center gap-1 shrink-0 pt-1">
              <Calendar className="w-3.5 h-3.5" />
              {new Date(note.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          </div>
          <div className="p-4 bg-slate-900/90 border border-slate-800/80 rounded-xl text-sm font-mono text-slate-200 whitespace-pre-wrap leading-relaxed">
            {note.content}
          </div>
        </div>
      )}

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
            onClick={() => { setNewShareResult(null); setExpiresAt(''); setShareType('ONE_TIME'); setAccessType('PUBLIC'); setShowShareModal(true); }}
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

                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                        link.shareType === 'ONE_TIME'
                          ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                          : 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                      }`}>
                        {link.shareType === 'ONE_TIME' ? 'ONE TIME' : 'TIME BASED'}
                      </span>

                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                        link.accessType === 'PUBLIC'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                      }`}>
                        {link.accessType}
                      </span>

                      {isRevoked && (
                        <span className="text-[10px] font-semibold bg-red-500/10 text-red-400 border border-red-500/20 px-2 py-0.5 rounded">REVOKED</span>
                      )}
                      {!isRevoked && isUsed && (
                        <span className="text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded">USED</span>
                      )}
                      {!isRevoked && !isUsed && isExpired && (
                        <span className="text-[10px] font-semibold bg-red-500/10 text-red-400 border border-red-500/20 px-2 py-0.5 rounded">EXPIRED</span>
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

      {/* Modal: Create new share link */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 max-w-lg w-full space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <LinkIcon className="w-5 h-5 text-indigo-400" />
                <span>Generate Share Link</span>
              </h3>
              <button onClick={() => setShowShareModal(false)} className="text-slate-400 hover:text-white text-sm">✕</button>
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
                  {newShareResult.accessKey && (
                    <div className="mt-3 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                      <div className="text-[11px] text-amber-400 font-semibold mb-1">⚠️ Access Key — Save this now, shown only once!</div>
                      <div className="text-sm text-amber-300 font-mono font-bold text-center">{newShareResult.accessKey}</div>
                    </div>
                  )}
                </div>

                <div className="flex justify-end">
                  <button onClick={() => setShowShareModal(false)} className="px-4 py-2 bg-slate-800 text-white rounded-lg text-xs">
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateShare} className="space-y-4">
                {/* Share Type */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">Share Type</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => setShareType('ONE_TIME')}
                      className={`p-2.5 rounded-lg border text-left text-xs ${shareType === 'ONE_TIME' ? 'border-indigo-500 bg-indigo-500/10 text-white' : 'border-slate-800 text-slate-400'}`}
                    >
                      <div className="font-semibold">One-Time Access</div>
                      <div className="text-[10px] text-slate-500">Expires after 1st view</div>
                    </button>
                    <button type="button" onClick={() => setShareType('TIME_BASED')}
                      className={`p-2.5 rounded-lg border text-left text-xs ${shareType === 'TIME_BASED' ? 'border-indigo-500 bg-indigo-500/10 text-white' : 'border-slate-800 text-slate-400'}`}
                    >
                      <div className="font-semibold">Time-Based</div>
                      <div className="text-[10px] text-slate-500">Expires at specific time</div>
                    </button>
                  </div>
                </div>

                {/* Fix #4: min attribute prevents past dates */}
                {shareType === 'TIME_BASED' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">Expiration Date & Time</label>
                    <input
                      type="datetime-local"
                      required
                      min={getMinDatetime()}
                      value={expiresAt}
                      onChange={(e) => setExpiresAt(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                )}

                {/* Access Type */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">Access Type</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => setAccessType('PUBLIC')}
                      className={`p-2.5 rounded-lg border text-left text-xs ${accessType === 'PUBLIC' ? 'border-indigo-500 bg-indigo-500/10 text-white' : 'border-slate-800 text-slate-400'}`}
                    >
                      <div className="font-semibold">Public Link</div>
                      <div className="text-[10px] text-slate-500">No password required</div>
                    </button>
                    <button type="button" onClick={() => setAccessType('PASSWORD')}
                      className={`p-2.5 rounded-lg border text-left text-xs ${accessType === 'PASSWORD' ? 'border-indigo-500 bg-indigo-500/10 text-white' : 'border-slate-800 text-slate-400'}`}
                    >
                      <div className="font-semibold">Password Protected</div>
                      <div className="text-[10px] text-slate-500">Server generates access key</div>
                    </button>
                  </div>

                  {accessType === 'PASSWORD' && (
                    <div className="flex items-start gap-2 p-2.5 bg-amber-500/5 border border-amber-500/20 rounded-lg mt-2">
                      <Key className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <p className="text-[11px] text-amber-300/80">
                        A secure key is <strong>auto-generated by the server</strong>. It will be shown once after creation.
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-800 mt-4">
                  <button type="button" onClick={() => setShowShareModal(false)} className="px-4 py-2 text-slate-400 text-xs hover:text-white transition-colors">
                    Cancel
                  </button>
                  <button type="submit" disabled={creatingShare} className="px-5 py-2 gradient-btn text-white text-xs font-medium rounded-lg">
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
