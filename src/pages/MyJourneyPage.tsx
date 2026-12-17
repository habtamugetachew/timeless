import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Trash2 } from 'lucide-react';
import { PageTransition } from '../components/ui/PageTransition';
import { useAppStore } from '../store/useAppStore';
import { TEMPORAL_WORLDS } from '../data/worlds';
import { PrimaryButton, SecondaryButton } from '../components/ui/Buttons';
import { DiscoveryJournal } from '../components/discovery/DiscoveryJournal';
import { useAuth } from '../auth/useAuth';
import { useUserDataStore } from '../store/useUserDataStore';

export const MyJourneyPage: React.FC = () => {
  const { user } = useAuth();
  const addNotification = useAppStore((s) => s.addNotification);
  const journeys = useUserDataStore((s) => s.journeys);
  const loading = useUserDataStore((s) => s.loading);
  const saving = useUserDataStore((s) => s.saving);
  const error = useUserDataStore((s) => s.error);
  const toggleJourney = useUserDataStore((s) => s.toggleJourney);
  const loadAccount = useUserDataStore((s) => s.loadAccount);

  const savedWorlds = TEMPORAL_WORLDS.filter((world) =>
    journeys.some((journey) => journey.world_id === world.id && journey.is_saved)
  );

  const handleRemove = async (worldId: string, title: string) => {
    if (!user) return;
    try {
      await toggleJourney(user.id, worldId, false);
      addNotification({
        title: 'Removed from Journey',
        message: `${title} is no longer in your saved journeys.`,
        type: 'success',
      });
    } catch (reason) {
      addNotification({
        title: 'Could Not Remove Journey',
        message: reason instanceof Error ? reason.message : 'Please try again.',
        type: 'warning',
      });
    }
  };

  return (
    <PageTransition>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-16 sm:py-24">
        <header className="max-w-2xl mb-12">
          <p className="text-[11px] uppercase tracking-[0.3em] text-[#D8B46A] mb-3">
            Expedition Log
          </p>
          <h1 className="font-display text-3xl sm:text-5xl text-[#E8DDC6]">My Journey</h1>
          <p className="font-editorial text-xl text-[#E8DDC6]/75 mt-4 leading-relaxed">
            Review your discoveries, visited locations, and bookmarked destinations.
          </p>
        </header>

        <div className="mb-14">
          <DiscoveryJournal />
        </div>

        <h2 className="mb-5 font-display text-2xl text-[#E8DDC6]">Saved Destinations</h2>
        {error && (
          <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 border border-red-300/30 bg-red-950/20 p-4 text-sm text-red-100/85">
            <span>Account data needs attention: {error}</span>
            {user && (
              <SecondaryButton size="sm" onClick={() => void loadAccount(user.id)}>
                Retry
              </SecondaryButton>
            )}
          </div>
        )}
        {loading ? (
          <p className="text-sm text-[#E8DDC6]/60">Loading your saved destinations…</p>
        ) : savedWorlds.length === 0 ? (
          <div className="p-10 border border-[#D8B46A]/20 bg-[#29231B]/25 text-center max-w-xl">
            <p className="font-display text-xl text-[#E8DDC6] mb-2">No Saved Journeys Yet</p>
            <p className="text-sm text-[#E8DDC6]/70 mb-6">
              Explore our temporal destinations and bookmark eras you wish to revisit.
            </p>
            <Link to="/explore">
              <PrimaryButton>Explore Destinations</PrimaryButton>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {savedWorlds.map((world) => (
              <article
                key={world.id}
                className="p-6 sm:p-7 bg-[#29231B]/30 border border-[#D8B46A]/25 flex flex-col justify-between"
              >
                <div>
                  <p className="text-[10px] uppercase tracking-[0.25em] text-[#D8B46A] mb-2">
                    {world.era} · {world.year}
                  </p>
                  <h2 className="font-display text-2xl text-[#E8DDC6] mb-2">{world.title}</h2>
                  <p className="text-sm text-[#E8DDC6]/75 leading-relaxed">{world.summary}</p>
                </div>
                <div className="mt-8 pt-5 border-t border-[#D8B46A]/15 flex items-center justify-between gap-4">
                  <SecondaryButton
                    size="sm"
                    disabled={saving}
                    onClick={() => void handleRemove(world.id, world.title)}
                    aria-label={`Remove ${world.title}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </SecondaryButton>
                  <Link to={`/experience/${world.id}`}>
                    <PrimaryButton size="sm">
                      Resume <ArrowRight className="w-3.5 h-3.5" />
                    </PrimaryButton>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </PageTransition>
  );
};
