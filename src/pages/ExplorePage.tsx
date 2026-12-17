import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Bookmark } from 'lucide-react';
import { PageTransition } from '../components/ui/PageTransition';
import { TEMPORAL_WORLDS, type TemporalWorld, type WorldCategory } from '../data/worlds';
import { useAppStore } from '../store/useAppStore';
import { PrimaryButton } from '../components/ui/Buttons';
import { useAuth } from '../auth/useAuth';
import { useUserDataStore } from '../store/useUserDataStore';

const CATEGORIES: Array<'All' | WorldCategory> = [
  'All',
  'Ancient Civilizations',
  'Medieval Age',
  'Modern History',
  'Fictional Futures',
  'Mysterious Dimensions',
];

export const ExplorePage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<'All' | TemporalWorld['category']>('All');
  const addNotification = useAppStore((s) => s.addNotification);
  const journeys = useUserDataStore((s) => s.journeys);
  const accountLoading = useUserDataStore((s) => s.loading);
  const saving = useUserDataStore((s) => s.saving);
  const toggleJourney = useUserDataStore((s) => s.toggleJourney);
  const accountError = useUserDataStore((s) => s.error);
  const loadAccount = useUserDataStore((s) => s.loadAccount);

  const filtered =
    selectedCategory === 'All'
      ? TEMPORAL_WORLDS
      : TEMPORAL_WORLDS.filter((w) => w.category === selectedCategory);

  const handleBookmark = async (world: TemporalWorld, isSaved: boolean) => {
    if (!user) {
      navigate('/login', { state: { from: { pathname: location.pathname } } });
      return;
    }
    try {
      await toggleJourney(user.id, world.id, !isSaved);
      addNotification({
        title: isSaved ? 'Removed from Journey' : 'Saved to Journey',
        message: `${world.title} ${isSaved ? 'removed from' : 'added to'} your saved journeys.`,
        type: 'success',
      });
    } catch (error) {
      addNotification({
        title: 'Journey Not Saved',
        message: error instanceof Error ? error.message : 'This journey could not be saved.',
        type: 'warning',
      });
    }
  };

  return (
    <PageTransition>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-16 sm:py-24">
        <header className="max-w-2xl mb-12">
          <p className="text-[11px] uppercase tracking-[0.3em] text-[#D8B46A] mb-3">
            Destinations
          </p>
          <h1 className="font-display text-3xl sm:text-5xl text-[#E8DDC6]">
            Explore Temporal Worlds
          </h1>
          <p className="font-editorial text-xl text-[#E8DDC6]/75 mt-4 leading-relaxed">
            Select an era to enter its real-time 3D sanctuary or bookmark it for your personal
            expedition.
          </p>
        </header>

        {/* Category Filter */}
        <div className="flex flex-wrap gap-2.5 mb-12 pb-6 border-b border-[#D8B46A]/15">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`px-4 py-2 text-xs uppercase tracking-[0.18em] border transition-colors cursor-pointer ${
                  active
                    ? 'border-[#D8B46A] bg-[#D8B46A] text-[#100E0A]'
                    : 'border-[#D8B46A]/25 text-[#E8DDC6]/75 hover:border-[#D8B46A]/60 hover:text-[#E8DDC6]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {user && accountError && (
          <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-red-300/30 bg-red-950/20 p-4 text-sm text-red-100/85">
            <span>Account data could not be synchronized: {accountError}</span>
            <button
              type="button"
              onClick={() => void loadAccount(user.id)}
              className="text-xs uppercase tracking-[0.16em] text-[#D8B46A] underline underline-offset-2"
            >
              Retry
            </button>
          </div>
        )}

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((world) => {
            const isSaved = Boolean(user && journeys.some((journey) => journey.world_id === world.id && journey.is_saved));
            return (
              <article
                key={world.id}
                className="group flex flex-col justify-between p-6 sm:p-7 bg-[#29231B]/30 border border-[#D8B46A]/20 hover:border-[#D8B46A]/55 hover:-translate-y-1 hover:shadow-[0_18px_60px_rgba(216,180,106,0.08)] transition-all duration-500"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="space-y-1">
                      <span className="block text-[10px] uppercase tracking-[0.24em] text-[#D8B46A]">
                        {world.category}
                      </span>
                      <span className="block text-[9px] uppercase tracking-[0.16em] text-[#E8DDC6]/45">
                        {world.classification}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleBookmark(world, isSaved)}
                      disabled={saving || Boolean(user && accountLoading)}
                      aria-label={
                        !user
                          ? `Sign in to save ${world.title}`
                          : isSaved
                            ? `Remove ${world.title} from saved journeys`
                            : `Save ${world.title} to journeys`
                      }
                      className={`p-1.5 border transition-colors cursor-pointer ${
                        isSaved
                          ? 'border-[#D8B46A] text-[#D8B46A] bg-[#D8B46A]/10'
                          : 'border-[#D8B46A]/25 text-[#E8DDC6]/50 hover:text-[#D8B46A]'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                  <h2 className="font-display text-xl text-[#E8DDC6] mb-1">{world.title}</h2>
                  <p className="text-xs tracking-[0.16em] text-[#E8DDC6]/55 uppercase mb-4">
                    {world.era} · {world.year}
                  </p>
                  <p className="text-sm text-[#E8DDC6]/75 leading-relaxed">{world.summary}</p>
                </div>

                <div className="mt-8 pt-5 border-t border-[#D8B46A]/15 flex items-center justify-between gap-4">
                  <span className="text-[11px] text-[#E8DDC6]/50 tracking-[0.12em]">
                    {world.coordinates}
                  </span>
                  <Link to={`/experience/${world.id}`}>
                    <PrimaryButton size="sm">
                      Enter <ArrowRight className="w-3.5 h-3.5" />
                    </PrimaryButton>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </PageTransition>
  );
};
