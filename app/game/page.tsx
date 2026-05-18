import GameCanvas from "@/components/GameCanvas";
import Link from "next/link";

export default function GamePage() {
  return (
    <main className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 gap-6">
      <GameCanvas />
      <Link href="/" className="text-slate-600 hover:text-slate-400 text-xs transition-colors">
        ← 메인으로
      </Link>
    </main>
  );
}
