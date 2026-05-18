import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 flex flex-col items-center justify-center gap-10 p-8">
      <div className="text-center">
        <h1 className="text-7xl font-black text-white tracking-widest mb-3">
          BREAK<span className="text-purple-500">OUT</span>
        </h1>
        <p className="text-slate-400 text-lg">클래식 벽돌깨기 게임</p>
      </div>

      <div className="flex flex-col gap-3 items-center w-full max-w-xs">
        <Link
          href="/game"
          className="w-full text-center px-8 py-4 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-full transition-all text-xl shadow-lg shadow-purple-900"
        >
          게임 시작
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-8 text-center text-slate-400 text-sm max-w-md">
        <div>
          <div className="text-2xl mb-1">🎮</div>
          <div>마우스 또는</div>
          <div>← → 키 조작</div>
        </div>
        <div>
          <div className="text-2xl mb-1">🧱</div>
          <div>3단계 레벨</div>
          <div>난이도 증가</div>
        </div>
        <div>
          <div className="text-2xl mb-1">🏆</div>
          <div>최고 점수</div>
          <div>자동 저장</div>
        </div>
      </div>
    </main>
  );
}
