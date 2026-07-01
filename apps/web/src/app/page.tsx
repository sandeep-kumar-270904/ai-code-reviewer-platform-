"use client";

import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ShieldCheck, Code, Zap } from "lucide-react";

export default function LandingPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated") {
      router.push("/dashboard");
    }
  }, [status, router]);

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-950 text-white">
        <div className="animate-pulse flex flex-col items-center">
          <div className="h-12 w-12 rounded-full border-b-2 border-emerald-500 animate-spin"></div>
          <p className="mt-4 text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-gray-950 text-gray-100">
      <header className="flex items-center justify-between px-8 py-6 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-8 w-8 text-emerald-500" />
          <span className="text-xl font-bold tracking-tight">AntiGravity AI</span>
        </div>
        <button
          onClick={() => signIn("github")}
          className="rounded-full bg-white px-5 py-2.5 text-sm font-medium text-gray-950 transition-colors hover:bg-gray-200"
        >
          Sign in with GitHub
        </button>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 text-center">
        <div className="inline-flex items-center rounded-full border border-gray-800 bg-gray-900/50 px-3 py-1 text-sm text-gray-300 mb-8">
          <span className="flex h-2 w-2 rounded-full bg-emerald-500 mr-2"></span>
          Enterprise-Grade Code Review
        </div>
        
        <h1 className="max-w-4xl text-5xl font-extrabold tracking-tight sm:text-7xl bg-gradient-to-br from-white to-gray-500 bg-clip-text text-transparent">
          Ship secure code faster with AI-powered reviews.
        </h1>
        
        <p className="mt-6 max-w-2xl text-lg text-gray-400">
          AntiGravity integrates directly into your GitHub workflow to detect vulnerabilities, 
          suggest optimizations, and enforce architectural standards before you merge.
        </p>

        <div className="mt-10 flex gap-4">
          <button
            onClick={() => signIn("github")}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-8 py-4 font-semibold text-white transition-all hover:bg-emerald-500 hover:shadow-lg hover:shadow-emerald-900/20"
          >
            <Code className="h-5 w-5" />
            Connect Repository
          </button>
        </div>

        <div className="mt-24 grid grid-cols-1 gap-8 sm:grid-cols-3 max-w-5xl w-full">
          {[
            { icon: ShieldCheck, title: "Zero Trust Security", desc: "Automated threat modeling and dependency scanning." },
            { icon: Code, title: "AST-Aware Analysis", desc: "Deep code understanding, not just regex matching." },
            { icon: Zap, title: "Sub-second Feedback", desc: "Real-time PR comments and fix suggestions." },
          ].map((feature, i) => (
            <div key={i} className="flex flex-col items-center p-6 rounded-2xl bg-gray-900/50 border border-gray-800">
              <feature.icon className="h-10 w-10 text-emerald-500 mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
              <p className="text-sm text-gray-400">{feature.desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
