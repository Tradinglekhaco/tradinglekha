'use client';
import { WordScrub } from '@/components/motion/word-scrub';

export function StatementSection() {
  return (
    <section className="w-full max-w-[1320px] mx-auto px-4 sm:px-6 py-16 md:py-32 flex flex-col items-center justify-center text-center">
      <div className="w-full flex justify-center">
        <WordScrub text="The game is you. Winning is temporary, discipline is forever. Build habits, not hopes — Tradinglekha turns every execution into institutional-grade clarity." />
      </div>
    </section>
  );
}
