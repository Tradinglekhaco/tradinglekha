'use client';
import { WordScrub } from '@/components/motion/word-scrub';

export function StatementSection() {
  return (
    <section className="w-full max-w-[1320px] mx-auto px-4 sm:px-6 py-16 md:py-32 flex flex-col items-center justify-center text-center">
      <div className="w-full flex justify-center">
        <WordScrub text="Trading is hard. Managing your data shouldn't be. Tradinglekha brings institutional-grade analytics to retail traders in one seamless experience." />
      </div>
    </section>
  );
}
