import React from 'react';
import { BookOpen, MapPin, Trash2, X } from 'lucide-react';
import {
  ARTIFACT_DISCOVERIES,
  getDiscoveryById,
  type ArtifactDiscovery,
} from '../../data/discoveries';
import { TEMPORAL_WORLDS } from '../../data/worlds';
import { useDiscoveryStore } from '../../store/useDiscoveryStore';
import { useAuth } from '../../auth/useAuth';
import { useUserDataStore } from '../../store/useUserDataStore';
import { useAppStore } from '../../store/useAppStore';

const formatDate = (date: string) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(date));

interface DiscoveryJournalProps {
  onClose?: () => void;
}

export const DiscoveryJournal: React.FC<DiscoveryJournalProps> = ({ onClose }) => {
  const { user } = useAuth();
  const localDiscoveries = useDiscoveryStore((state) => state.discoveredArtifacts);
  const localVisits = useDiscoveryStore((state) => state.visitedWorlds);
  const removeLocalDiscovery = useDiscoveryStore((state) => state.removeArtifactDiscovery);
  const accountDiscoveries = useUserDataStore((state) => state.savedDiscoveries);
  const accountJourneys = useUserDataStore((state) => state.journeys);
  const accountLoading = useUserDataStore((state) => state.loading);
  const accountError = useUserDataStore((state) => state.error);
  const saving = useUserDataStore((state) => state.saving);
  const toggleDiscovery = useUserDataStore((state) => state.toggleDiscovery);
  const loadAccount = useUserDataStore((state) => state.loadAccount);
  const addNotification = useAppStore((state) => state.addNotification);
  const discoveredArtifacts = user
    ? Object.fromEntries(
        accountDiscoveries.map(({ discovery_id, discovered_at }) => [discovery_id, discovered_at])
      )
    : localDiscoveries;
  const visitedWorlds = user
    ? Object.fromEntries(
        accountJourneys
          .filter((journey) => journey.first_visited_at || journey.last_visited_at)
          .map((journey) => [
            journey.world_id,
            journey.first_visited_at ?? journey.last_visited_at ?? '',
          ])
      )
    : localVisits;
  const discoveries = Object.entries(discoveredArtifacts)
    .map(([id, date]) => ({ discovery: getDiscoveryById(id), date }))
    .filter(
      (entry): entry is { discovery: ArtifactDiscovery; date: string } => Boolean(entry.discovery)
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  const visited = Object.entries(visitedWorlds)
    .flatMap(([id, date]) => {
      const world = TEMPORAL_WORLDS.find((candidate) => candidate.id === id);
      return world ? [{ world, date }] : [];
    });
  const progress = Math.round((discoveries.length / ARTIFACT_DISCOVERIES.length) * 100);
  const periods = [...new Set(discoveries.map(({ discovery }) => discovery.period))];

  const handleRemoveDiscovery = async (id: string, title: string) => {
    if (!user) {
      removeLocalDiscovery(id);
      return;
    }
    try {
      await toggleDiscovery(user.id, id, false);
      addNotification({
        title: 'Discovery Removed',
        message: `${title} was removed from your journal.`,
        type: 'info',
      });
    } catch (error) {
      addNotification({
        title: 'Could Not Remove Discovery',
        message: error instanceof Error ? error.message : 'Please try again.',
        type: 'warning',
      });
    }
  };

  return (
    <div
      className={
        onClose
          ? 'pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#100E0A]/85 p-3 backdrop-blur-md sm:p-6'
          : ''
      }
      role={onClose ? 'dialog' : undefined}
      aria-modal={onClose ? true : undefined}
      aria-labelledby="discovery-journal-title"
    >
      <section
        className={`w-full border border-[#D8B46A]/30 bg-[#100E0A] ${
          onClose ? 'max-h-[92vh] max-w-4xl overflow-y-auto shadow-2xl' : ''
        }`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#D8B46A]/20 p-5 sm:p-7">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-[#D8B46A]">Expedition log</p>
            <h2 id="discovery-journal-title" className="mt-1 font-display text-2xl text-[#E8DDC6] sm:text-3xl">
              Discovery Journal
            </h2>
            <p className="mt-2 text-sm text-[#E8DDC6]/65">
              Records are saved on this device as you explore.
            </p>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close discovery journal"
              className="p-2 text-[#E8DDC6]/65 transition-colors hover:text-[#D8B46A]"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <div className="grid gap-6 p-5 sm:grid-cols-3 sm:p-7">
          <div className="border border-[#D8B46A]/15 bg-[#29231B]/25 p-4">
            <p className="text-[9px] uppercase tracking-[0.22em] text-[#E8DDC6]/55">Artifacts found</p>
            <p className="mt-2 font-display text-2xl text-[#E8DDC6]">
              {discoveries.length} <span className="text-sm text-[#E8DDC6]/50">/ {ARTIFACT_DISCOVERIES.length}</span>
            </p>
            <div
              className="mt-3 h-1.5 overflow-hidden bg-[#E8DDC6]/10"
              role="progressbar"
              aria-label="Artifact discovery progress"
              aria-valuenow={discoveries.length}
              aria-valuemin={0}
              aria-valuemax={ARTIFACT_DISCOVERIES.length}
            >
              <div className="h-full bg-[#D8B46A] transition-all" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-2 text-[10px] text-[#E8DDC6]/50">{progress}% of all discoveries</p>
          </div>

          <div className="border border-[#D8B46A]/15 bg-[#29231B]/25 p-4">
            <p className="text-[9px] uppercase tracking-[0.22em] text-[#E8DDC6]/55">Locations visited</p>
            <p className="mt-2 font-display text-2xl text-[#E8DDC6]">
              {visited.length} <span className="text-sm text-[#E8DDC6]/50">/ {TEMPORAL_WORLDS.length}</span>
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {TEMPORAL_WORLDS.map((world) => (
                <span
                  key={world.id}
                  title={world.title}
                  aria-label={`${world.title}: ${visitedWorlds[world.id] ? 'visited' : 'not visited'}`}
                  className={`h-1.5 flex-1 ${
                    visitedWorlds[world.id] ? 'bg-[#D8B46A]' : 'bg-[#E8DDC6]/10'
                  }`}
                />
              ))}
            </div>
            <p className="mt-2 text-[10px] text-[#E8DDC6]/50">Destinations explored</p>
          </div>

          <div className="border border-[#D8B46A]/15 bg-[#29231B]/25 p-4">
            <p className="text-[9px] uppercase tracking-[0.22em] text-[#E8DDC6]/55">Historical periods</p>
            <p className="mt-2 font-display text-2xl text-[#E8DDC6]">{periods.length}</p>
            <p className="mt-2 text-xs leading-relaxed text-[#E8DDC6]/55">
              {periods.length ? periods.join(' · ') : 'Discover artifacts to record their periods.'}
            </p>
          </div>
        </div>

        <div className="grid gap-8 border-t border-[#D8B46A]/15 p-5 sm:grid-cols-2 sm:p-7">
          {user && accountError && (
            <p role="alert" className="sm:col-span-2 border border-red-300/30 bg-red-950/20 p-3 text-sm text-red-100/85">
              Account data could not be synchronized: {accountError}
              <button
                type="button"
                onClick={() => void loadAccount(user.id)}
                className="ml-3 text-xs uppercase tracking-[0.16em] text-[#D8B46A] underline underline-offset-2"
              >
                Retry
              </button>
            </p>
          )}
          {user && accountLoading && (
            <p role="status" className="sm:col-span-2 text-sm text-[#E8DDC6]/60">
              Loading your private discoveries…
            </p>
          )}
          <section>
            <h3 className="flex items-center gap-2 text-[10px] uppercase tracking-[0.24em] text-[#D8B46A]">
              <BookOpen className="h-3.5 w-3.5" /> Discovered objects
            </h3>
            {discoveries.length ? (
              <ol className="mt-4 space-y-3">
                {discoveries.map(({ discovery, date }) => (
                  <li key={discovery.id} className="flex items-start justify-between gap-3 border-l border-[#D8B46A]/35 pl-3">
                    <div>
                      <p className="font-display text-base text-[#E8DDC6]">{discovery.title}</p>
                      <p className="mt-1 text-[10px] text-[#E8DDC6]/55">
                        {discovery.civilization} · {formatDate(date)}
                      </p>
                      <p className="mt-1 text-[10px] uppercase tracking-[0.13em] text-[#D8B46A]/80">
                        {discovery.classification}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleRemoveDiscovery(discovery.id, discovery.title)}
                      aria-label={`Remove ${discovery.title} from journal`}
                      className="shrink-0 p-1.5 text-[#E8DDC6]/45 hover:text-[#D8B46A] disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-4 text-sm leading-relaxed text-[#E8DDC6]/60">
                Approach an artifact and interact with it to add your first journal entry.
              </p>
            )}
          </section>

          <section>
            <h3 className="flex items-center gap-2 text-[10px] uppercase tracking-[0.24em] text-[#D8B46A]">
              <MapPin className="h-3.5 w-3.5" /> Visited locations
            </h3>
            {visited.length ? (
              <ol className="mt-4 space-y-3">
                {visited.map(({ world, date }) => (
                  <li key={world.id} className="border-l border-[#D8B46A]/35 pl-3">
                    <p className="font-display text-base text-[#E8DDC6]">{world.title}</p>
                    <p className="mt-1 text-[10px] text-[#E8DDC6]/55">
                      {world.era} · Visited {formatDate(date)}
                    </p>
                    <p className="mt-1 text-[10px] uppercase tracking-[0.13em] text-[#D8B46A]/80">
                      {world.classification}
                    </p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-4 text-sm leading-relaxed text-[#E8DDC6]/60">
                A location will be recorded after its environment has loaded successfully.
              </p>
            )}
          </section>
        </div>
      </section>
    </div>
  );
};
