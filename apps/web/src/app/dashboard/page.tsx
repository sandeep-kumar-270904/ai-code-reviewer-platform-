"use client";

import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { LogOut, LayoutDashboard, GitPullRequest, Settings, ShieldAlert } from "lucide-react";

export default function Dashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/");
    }
  }, [status, router]);

  if (status === "loading" || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-950">
        <div className="h-12 w-12 rounded-full border-b-2 border-emerald-500 animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-950 text-gray-100">
      {/* Sidebar */}
      <aside className="w-64 border-r border-gray-800 bg-gray-900/50 flex flex-col">
        <div className="p-6 border-b border-gray-800">
          <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            AntiGravity AI
          </h2>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <a href="#" className="flex items-center gap-3 rounded-lg bg-emerald-500/10 px-4 py-3 text-emerald-500 font-medium">
            <LayoutDashboard className="h-5 w-5" />
            Overview
          </a>
          <a href="#" className="flex items-center gap-3 rounded-lg px-4 py-3 text-gray-400 hover:bg-gray-800 hover:text-white transition-colors">
            <GitPullRequest className="h-5 w-5" />
            Pull Requests
          </a>
          <a href="#" className="flex items-center gap-3 rounded-lg px-4 py-3 text-gray-400 hover:bg-gray-800 hover:text-white transition-colors">
            <ShieldAlert className="h-5 w-5" />
            Security Scans
          </a>
          <a href="#" className="flex items-center gap-3 rounded-lg px-4 py-3 text-gray-400 hover:bg-gray-800 hover:text-white transition-colors">
            <Settings className="h-5 w-5" />
            Settings
          </a>
        </nav>
        <div className="p-4 border-t border-gray-800">
          <div className="flex items-center gap-3 mb-4 px-2">
            {session.user?.image && (
              <img src={session.user.image} alt="Avatar" className="h-10 w-10 rounded-full border border-gray-700" />
            )}
            <div className="flex flex-col">
              <span className="text-sm font-medium text-white">{session.user?.name}</span>
              <span className="text-xs text-gray-500">{session.user?.email}</span>
            </div>
          </div>
          <button
            onClick={() => signOut()}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-gray-800 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-red-500/10 hover:text-red-500 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <header className="flex h-16 items-center justify-between border-b border-gray-800 px-8">
          <h1 className="text-lg font-medium text-white">Dashboard Overview</h1>
        </header>
        <div className="p-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-6">
              <h3 className="text-sm font-medium text-gray-400">Active Repositories</h3>
              <p className="mt-2 text-3xl font-bold text-white">0</p>
            </div>
            <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-6">
              <h3 className="text-sm font-medium text-gray-400">Pending Reviews</h3>
              <p className="mt-2 text-3xl font-bold text-white">0</p>
            </div>
            <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-6">
              <h3 className="text-sm font-medium text-gray-400">Security Alerts</h3>
              <p className="mt-2 text-3xl font-bold text-emerald-500">0</p>
            </div>
          </div>

          <div className="mt-8 rounded-xl border border-gray-800 bg-gray-900/50 p-8 text-center">
            <GitPullRequest className="mx-auto h-12 w-12 text-gray-600 mb-4" />
            <h3 className="text-lg font-medium text-white">No active repositories</h3>
            <p className="mt-2 text-sm text-gray-400 mb-6">
              Connect your GitHub repositories to start receiving automated AI code reviews.
            </p>
            <button className="rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-emerald-500 transition-colors">
              Configure GitHub App
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
