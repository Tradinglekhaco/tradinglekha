'use client';
import { WordScrub } from '@/components/motion/word-scrub';

export function StatementSection() {
  return (
    <section className="w-full max-w-[1320px] mx-auto px-4 sm:px-6 py-16 md:py-32 flex flex-col items-center justify-center text-center">
      <div className="w-full flex justify-center">
        <WordScrub
          lines={[
            { text: "The game is you." },
            { text: "Winning is temporary." },
            { text: "Discipline is forever.", accent: true },
            { text: "Build habits, not hopes." },
            { text: "Learn from every trade. Become a better trader with Trading Lekha." },
          ]}
        />
      </div>
    </section>
  );
}
