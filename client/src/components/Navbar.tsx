'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { ShieldCheck, Plus, LogOut, User, KeyRound, FileText } from 'lucide-react';

export const Navbar = () => {
  const { user, logout, loading } = useAuth();

  return (
    <nav className="sticky top-0 z-50 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl gradient-btn flex items-center justify-center text-white shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white font-sans">
              Secure<span className="gradient-text">Notes</span>
            </span>
          </Link>

          {/* Navigation Links */}
          <div className="flex items-center gap-4">
            {!loading && (
              <>
                {user ? (
                  <>
                    <Link
                      href="/notes/new"
                      className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white gradient-btn rounded-lg shadow-md shadow-indigo-500/20 hover:shadow-indigo-500/30 transition-all"
                    >
                      <Plus className="w-4 h-4" />
                      <span>New Note</span>
                    </Link>

                    <div className="h-4 w-px bg-slate-800" />

                    <div className="flex items-center gap-2 text-sm text-slate-300 bg-slate-900/60 px-3 py-1.5 rounded-lg border border-slate-800">
                      <User className="w-4 h-4 text-indigo-400" />
                      <span className="font-medium max-w-[120px] truncate">{user.name}</span>
                    </div>

                    <button
                      onClick={logout}
                      title="Logout"
                      className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-900 rounded-lg transition-colors border border-transparent hover:border-slate-800"
                    >
                      <LogOut className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/login"
                      className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
                    >
                      Login
                    </Link>
                    <Link
                      href="/register"
                      className="px-4 py-2 text-sm font-medium text-white gradient-btn rounded-lg shadow-md shadow-indigo-500/20"
                    >
                      Register
                    </Link>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};
