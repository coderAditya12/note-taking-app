'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';
import {
  FileText,
  Plus,
  Link as LinkIcon,
  Search,
  Calendar,
  ChevronRight,
  ShieldCheck,
  Clock,
  Sparkles,
} from 'lucide-react';

interface NoteItem {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  shareLinks?: Array<{ id: string; viewCount: number }>;
}

export default function HomePage() {
  const { user, loading: authLoading } = useAuth();

  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const loadMoreNotes = async () => {
    if (!nextCursor || loadingMore) return;

    setLoadingMore(true);
    const { data } = await apiFetch<{ notes: NoteItem[]; nextCursor: string | null; hasMore: boolean }>(
      `/notes/all?limit=6&cursor=${nextCursor}`
    );
    setLoadingMore(false);

    if (data) {
      setNotes((prev) => [...prev, ...(data.notes || [])]);
      setNextCursor(data.nextCursor);
      setHasMore(data.hasMore);
    }
  };

  useEffect(() => {
    let mounted = true;
    if (authLoading) return;

    if (!user) {
      queueMicrotask(() => {
        if (mounted) setLoading(false);
      });
      return;
    }

    const loadNotes = async () => {
      const { data } = await apiFetch<{ notes: NoteItem[]; nextCursor: string | null; hasMore: boolean }>(
        '/notes/all?limit=6'
      );
      if (mounted) {
        setLoading(false);
        if (data) {
          setNotes(data.notes || []);
          setNextCursor(data.nextCursor);
          setHasMore(data.hasMore);
        }
      }
    };

    loadNotes();

    return () => {
      mounted = false;
    };
  }, [user, authLoading]);

  // Filter notes by search query
  const filteredNotes = notes.filter((n) =>
    n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    n.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
      </div>
    );
  }

  // Guest view if not logged in
  if (!user) {
    return (
      <div className="py-12 space-y-12 text-center max-w-3xl mx-auto">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-xs font-semibold text-indigo-400">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Secure & Expiring Note Sharing</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
            Share Secret Notes With <br />
            <span className="gradient-text">Complete Peace of Mind</span>
          </h1>
          <p className="text-base text-slate-400 max-w-xl mx-auto">
            Create self-destructing or password-protected share links for your notes. Built with zero-compromise security.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/register"
            className="w-full sm:w-auto px-8 py-3.5 gradient-btn text-white font-medium rounded-xl shadow-xl shadow-indigo-500/25 text-sm"
          >
            Get Started Free
          </Link>
          <Link
            href="/login"
            className="w-full sm:w-auto px-8 py-3.5 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 font-medium rounded-xl text-sm transition-all"
          >
            Sign In to Account
          </Link>
        </div>

        {/* Feature Highlights Grid */}
        <div className="grid sm:grid-cols-3 gap-4 pt-8">
          <div className="glass-panel p-5 rounded-2xl border border-slate-800 text-left space-y-2">
            <Sparkles className="w-6 h-6 text-indigo-400" />
            <h3 className="text-sm font-bold text-white">One-Time Access</h3>
            <p className="text-xs text-slate-400">Links automatically self-destruct after the first successful view.</p>
          </div>

          <div className="glass-panel p-5 rounded-2xl border border-slate-800 text-left space-y-2">
            <Clock className="w-6 h-6 text-purple-400" />
            <h3 className="text-sm font-bold text-white">Time-Based Expiry</h3>
            <p className="text-xs text-slate-400">Set precise expiration timestamps for automatic link invalidation.</p>
          </div>

          <div className="glass-panel p-5 rounded-2xl border border-slate-800 text-left space-y-2">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">Password Protection</h3>
            <p className="text-xs text-slate-400">Require dynamic bcrypt-hashed passwords to unlock secret notes.</p>
          </div>
        </div>
      </div>
    );
  }

  // Dashboard for logged-in user
  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel p-6 rounded-2xl border border-slate-800">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Welcome back, <span className="gradient-text">{user.name}</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">Manage your secure notes and active share links</p>
        </div>

        <Link
          href="/notes/new"
          className="flex items-center justify-center gap-2 px-5 py-2.5 gradient-btn text-white text-sm font-medium rounded-xl shadow-lg shadow-indigo-500/25 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Note</span>
        </Link>
      </div>

      {/* Search & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-indigo-400" />
          <h2 className="text-lg font-bold text-white">Your Notes</h2>
          <span className="text-xs font-semibold bg-slate-800 text-slate-300 px-2.5 py-0.5 rounded-full">
            {notes.length}
          </span>
        </div>

        <div className="relative max-w-xs w-full">
          <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes..."
            className="w-full bg-slate-900/80 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Notes Grid */}
      {filteredNotes.length === 0 ? (
        <div className="glass-panel p-12 rounded-2xl border border-slate-800 text-center space-y-3">
          <FileText className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">No notes found</h3>
          <p className="text-xs text-slate-400">
            {searchQuery ? 'No notes match your search term.' : 'Create your first note to get started.'}
          </p>
          {!searchQuery && (
            <Link
              href="/notes/new"
              className="inline-flex items-center gap-1.5 px-4 py-2 gradient-btn text-white text-xs font-medium rounded-lg mt-2"
            >
              <Plus className="w-4 h-4" />
              <span>Create Note</span>
            </Link>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredNotes.map((note) => (
            <Link
              key={note.id}
              href={`/notes/${note.id}`}
              className="glass-panel glass-panel-hover p-5 rounded-2xl border border-slate-800 flex flex-col justify-between space-y-4 group"
            >
              <div className="space-y-2">
                <h3 className="text-base font-bold text-white group-hover:text-indigo-300 transition-colors line-clamp-1">
                  {note.title}
                </h3>
                <p className="text-xs text-slate-400 font-mono line-clamp-3 leading-relaxed">
                  {note.content}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {new Date(note.createdAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>

                <span className="flex items-center gap-1 font-medium text-slate-400">
                  <LinkIcon className="w-3 h-3 text-indigo-400" />
                  <span>{note.shareLinks?.length || 0} links</span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-white transition-colors" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Pagination Load More Button */}
      {hasMore && (
        <div className="text-center pt-4">
          <button
            onClick={loadMoreNotes}
            disabled={loadingMore}
            className="px-6 py-2.5 bg-slate-900 border border-slate-800 hover:border-slate-700 text-indigo-400 hover:text-indigo-300 font-medium text-xs rounded-xl shadow-md transition-all flex items-center gap-2 mx-auto disabled:opacity-50"
          >
            {loadingMore ? (
              <div className="w-4 h-4 border-2 border-indigo-400/30 border-t-indigo-400 rounded-full animate-spin" />
            ) : (
              <span>Load More Notes (Cursor Pagination)</span>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
