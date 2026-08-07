'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ShieldCheck, Key, Lock, FileText, AlertTriangle, Eye, CheckCircle2 } from 'lucide-react';

interface SharedNoteResponse {
  requiresPassword?: boolean;
  note?: { title: string; content: string };
  viewCount?: number;
  error?: string;
}

export default function PublicSharePage() {
  const params = useParams();
  const token = params.token as string;

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<SharedNoteResponse | null>(null);
  const [status, setStatus] = useState(200);

  const [password, setPassword] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState('');

  useEffect(() => {
    if (!token) return;
    (async () => {
      setLoading(true);
      const res = await apiFetch<SharedNoteResponse>(`/share/${token}`);
      setLoading(false);
      setStatus(res.status);
      setData(res.data ?? { error: res.error || 'Failed to fetch share link' });
    })();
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
      setData({ requiresPassword: false, note: res.data.note, viewCount: res.data.viewCount });
    } else {
      setUnlockError(res.error || 'Incorrect access key / password');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
        <p className="text-sm text-muted-foreground">Decrypting share link...</p>
      </div>
    );
  }

  // 410 — Expired / Used / Revoked
  if (status === 410) {
    return (
      <div className="max-w-md mx-auto my-12">
        <Card className="glass-panel border-destructive/30">
          <CardHeader className="text-center">
            <div className="w-14 h-14 rounded-2xl bg-destructive/10 border border-destructive/20 flex items-center justify-center mx-auto text-destructive mb-2">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <CardTitle className="text-white">Share Link Unavailable</CardTitle>
            <CardDescription>{data?.error || 'This link has expired, been revoked, or already consumed.'}</CardDescription>
          </CardHeader>
          <CardContent>
            <Badge variant="destructive" className="w-full justify-center py-2 font-mono text-xs">
              HTTP 410 — Gone
            </Badge>
          </CardContent>
        </Card>
      </div>
    );
  }

  // 404 — Not Found
  if (status === 404) {
    return (
      <div className="max-w-md mx-auto my-12">
        <Card className="glass-panel border-border/50">
          <CardHeader className="text-center">
            <div className="w-14 h-14 rounded-2xl bg-secondary border border-border flex items-center justify-center mx-auto text-muted-foreground mb-2">
              <FileText className="w-7 h-7" />
            </div>
            <CardTitle className="text-white">Link Not Found</CardTitle>
            <CardDescription>The share link token is invalid or does not exist.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  // Password unlock screen
  if (data?.requiresPassword) {
    return (
      <div className="max-w-md mx-auto my-8">
        <Card className="glass-panel border-amber-500/20 shadow-2xl">
          <CardHeader className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto text-amber-400 mb-2">
              <Lock className="w-6 h-6" />
            </div>
            <CardTitle className="text-white">Password Protected Note</CardTitle>
            <CardDescription>Enter the access key provided by the note owner to view this content.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {unlockError && (
              <Alert variant="destructive" className="bg-destructive/10 border-destructive/30">
                <AlertDescription className="text-center font-medium">{unlockError}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleUnlock} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="access-key" className="text-slate-300">Access Key / Password</Label>
                <div className="relative">
                  <Key className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="access-key"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="e.g. AGLC-4UD6"
                    className="pl-9 bg-secondary/50 border-amber-500/30 text-amber-400 font-mono placeholder:text-muted-foreground focus-visible:ring-amber-500"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={unlocking}
                className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold shadow-lg shadow-amber-500/20 border-0"
              >
                {unlocking ? (
                  <div className="w-4 h-4 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 mr-2" />
                    Unlock Note
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Success — note content shown
  if (data?.note) {
    return (
      <div className="max-w-2xl mx-auto space-y-4 my-4">
        <Card className="glass-panel border-primary/30 shadow-2xl">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-xs">
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  Verified Access
                </Badge>
                <CardTitle className="text-2xl text-white">{data.note.title}</CardTitle>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-primary font-mono font-semibold">
                <Eye className="w-3.5 h-3.5" />
                <span>Views: {data.viewCount ?? 1}</span>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-5 bg-secondary/50 border border-border rounded-xl font-mono text-sm text-foreground whitespace-pre-wrap leading-relaxed">
              {data.note.content}
            </div>
            <div className="text-center text-xs text-muted-foreground flex items-center justify-center gap-1.5 pt-2">
              <ShieldCheck className="w-4 h-4 text-primary" />
              <span>Secured by SecureNotes Engine</span>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return null;
}
