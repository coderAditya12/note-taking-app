'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  FileText, Link as LinkIcon, Key, Clock,
  ShieldAlert, Copy, Check, Sparkles, ArrowRight,
} from 'lucide-react';

export default function NewNotePage() {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [createShare, setCreateShare] = useState(false);
  const [shareType, setShareType] = useState<'ONE_TIME' | 'TIME_BASED'>('ONE_TIME');
  const [accessType, setAccessType] = useState<'PUBLIC' | 'PASSWORD'>('PUBLIC');
  const [expiresAt, setExpiresAt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [createdResult, setCreatedResult] = useState<{
    noteId: string;
    token?: string;
    accessKey?: string; // returned by backend only once — we never generate it on frontend
    shareUrl?: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Step 1: Create the note
    const { data: noteData, error: noteError } = await apiFetch<{ note: { id: string } }>('/notes/create', {
      method: 'POST',
      body: JSON.stringify({ title, content }),
    });

    if (noteError || !noteData) {
      setLoading(false);
      setError(noteError || 'Failed to create note');
      return;
    }

    const noteId = noteData.note.id;

    // Step 2: Create share link if requested
    if (createShare) {
      // Only send what the backend schema accepts: noteId, shareType, accessType, expiresAt
      // The backend auto-generates the password key — we NEVER send one from frontend
      const sharePayload: Record<string, unknown> = { noteId, shareType, accessType };

      if (shareType === 'TIME_BASED') {
        if (!expiresAt) {
          setLoading(false);
          setError('Expiration date & time is required for Time-Based links.');
          return;
        }
        sharePayload.expiresAt = new Date(expiresAt).toISOString();
      }

      const { data: shareData, error: shareError } = await apiFetch<{
        shareLink: { token: string };
        accessKey?: string; // backend returns plain key ONCE in this response
      }>(`/share/notes/${noteId}/share`, {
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
        accessKey: shareData.accessKey, // only set if PASSWORD type — shown once!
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

  // Success screen — shown after note + share link are created
  if (createdResult) {
    return (
      <div className="max-w-2xl mx-auto">
        <Card className="glass-panel border-emerald-500/30 shadow-2xl">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <CardTitle className="text-white">Note & Share Link Created!</CardTitle>
                <CardDescription>Your secure note is published and ready to share.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label className="text-slate-400 uppercase text-xs tracking-wider">Share URL</Label>
              <div className="flex gap-2">
                <Input
                  readOnly
                  value={createdResult.shareUrl}
                  className="flex-1 font-mono text-xs text-indigo-300 bg-secondary/50 border-border"
                />
                <Button onClick={copyShareUrl} variant="secondary" size="sm" className="shrink-0">
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span className="ml-1.5">{copied ? 'Copied' : 'Copy'}</span>
                </Button>
              </div>
            </div>

            {/* Only show access key if backend returned one (PASSWORD type) */}
            {createdResult.accessKey && (
              <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl space-y-2">
                <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold">
                  <Key className="w-3.5 h-3.5" />
                  Access Key (shown only once — save this now!)
                </div>
                <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30 font-mono text-base px-4 py-2 w-full justify-center">
                  {createdResult.accessKey}
                </Badge>
                <p className="text-[11px] text-amber-400/70 text-center">
                  This key is generated by the server and cannot be recovered. Store it securely.
                </p>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Button onClick={() => router.push(`/notes/${createdResult.noteId}`)} className="gradient-btn border-0">
                Go to Note Details
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <FileText className="w-6 h-6 text-primary" />
          Create New Note
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Write your note and optionally generate an expiring share link</p>
      </div>

      {error && (
        <Alert variant="destructive" className="bg-destructive/10 border-destructive/30">
          <ShieldAlert className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Note Content Card */}
        <Card className="glass-panel border-border/50">
          <CardContent className="pt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title" className="text-slate-300">
                Title <span className="text-destructive">*</span>
              </Label>
              <Input
                id="title"
                required
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Project Roadmap & Q3 Goals"
                className="bg-secondary/50 border-border text-white placeholder:text-muted-foreground focus-visible:ring-primary"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="content" className="text-slate-300">
                Content <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="content"
                required
                rows={8}
                maxLength={50000}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your secret notes or instructions here..."
                className="bg-secondary/50 border-border text-white placeholder:text-muted-foreground focus-visible:ring-primary font-mono resize-none"
              />
              <p className="text-right text-xs text-muted-foreground">{content.length} / 50,000</p>
            </div>
          </CardContent>
        </Card>

        {/* Share Link Configuration Card */}
        <Card className="glass-panel border-border/50">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                  <LinkIcon className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-white text-base">Generate Share Link</CardTitle>
                  <CardDescription className="text-xs">Configure access rules and expiration</CardDescription>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={createShare}
                  onChange={(e) => setCreateShare(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-secondary rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary" />
              </label>
            </div>
          </CardHeader>

          {createShare && (
            <CardContent className="space-y-5 pt-0 border-t border-border/50">
              {/* Share Type */}
              <div className="space-y-2 pt-4">
                <Label className="text-slate-300 text-xs uppercase tracking-wider">Share Type</Label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: 'ONE_TIME', label: 'One-Time Access', desc: 'Self-destructs after first view', icon: Sparkles, color: 'text-indigo-400' },
                    { value: 'TIME_BASED', label: 'Time-Based Expiry', desc: 'Active until expiration date', icon: Clock, color: 'text-purple-400' },
                  ].map(({ value, label, desc, icon: Icon, color }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setShareType(value as 'ONE_TIME' | 'TIME_BASED')}
                      className={`p-3 rounded-xl border text-left flex items-start gap-3 transition-all ${shareType === value ? 'border-primary bg-primary/10 text-white' : 'border-border bg-secondary/30 text-muted-foreground hover:border-border/80'}`}
                    >
                      <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${color}`} />
                      <div>
                        <div className="text-xs font-semibold">{label}</div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">{desc}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {shareType === 'TIME_BASED' && (
                <div className="space-y-2">
                  <Label htmlFor="expires-at" className="text-slate-300 text-xs uppercase tracking-wider">
                    Expiration Date & Time <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="expires-at"
                    type="datetime-local"
                    required
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    className="bg-secondary/50 border-border text-white focus-visible:ring-primary"
                  />
                </div>
              )}

              {/* Access Type */}
              <div className="space-y-2">
                <Label className="text-slate-300 text-xs uppercase tracking-wider">Access Type</Label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: 'PUBLIC', label: 'Public Link', desc: 'Anyone with link can view directly', icon: LinkIcon, color: 'text-emerald-400' },
                    { value: 'PASSWORD', label: 'Password Protected', desc: 'Server generates a one-time access key', icon: Key, color: 'text-amber-400' },
                  ].map(({ value, label, desc, icon: Icon, color }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setAccessType(value as 'PUBLIC' | 'PASSWORD')}
                      className={`p-3 rounded-xl border text-left flex items-start gap-3 transition-all ${accessType === value ? 'border-primary bg-primary/10 text-white' : 'border-border bg-secondary/30 text-muted-foreground hover:border-border/80'}`}
                    >
                      <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${color}`} />
                      <div>
                        <div className="text-xs font-semibold">{label}</div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">{desc}</div>
                      </div>
                    </button>
                  ))}
                </div>

                {/* Informational note — no input field, backend handles key generation */}
                {accessType === 'PASSWORD' && (
                  <div className="flex items-start gap-2 p-3 bg-amber-500/5 border border-amber-500/20 rounded-xl">
                    <Key className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-300/80">
                      A secure access key will be <strong>automatically generated by the server</strong> and shown to you once after creation. You cannot set a custom password.
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          )}
        </Card>

        <div className="flex items-center justify-end gap-3">
          <Button type="button" variant="ghost" onClick={() => router.push('/')} className="text-muted-foreground">
            Cancel
          </Button>
          <Button type="submit" disabled={loading} className="gradient-btn border-0 shadow-lg shadow-indigo-500/25 px-6">
            {loading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              'Save Note'
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
