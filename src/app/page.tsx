import { ScopeNotice } from '@/components/layout/scope-notice';
import { HeroSection } from '@/features/home/hero-section';
import { OverviewStats } from '@/features/home/overview-stats';

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      <HeroSection />
      <OverviewStats />
      <ScopeNotice />
    </div>
  );
}
