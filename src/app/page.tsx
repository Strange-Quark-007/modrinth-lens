import { HeroSection } from '@/components/landing/hero-section';
import { OverviewStats } from '@/components/landing/overview-stats';

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      <HeroSection />
      <OverviewStats />
    </div>
  );
}
