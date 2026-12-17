import React, { useState } from 'react';
import { PageTransition } from '../components/ui/PageTransition';
import { SecondaryButton } from '../components/ui/Buttons';
import { ArtifactInformationPanel } from '../components/discovery/ArtifactInformationPanel';
import {
  getDiscoveryById,
  type ArtifactDiscovery,
} from '../data/discoveries';
import { TEMPORAL_WORLDS } from '../data/worlds';
import { useDiscoveryStore } from '../store/useDiscoveryStore';

const DISCOVERIES = TEMPORAL_WORLDS.flatMap((world) =>
  world.discoveryIds.map((id) => {
    const discovery = getDiscoveryById(id);
    if (!discovery || discovery.worldId !== world.id) {
      throw new Error(`Missing or mismatched discovery record "${id}" for world "${world.id}".`);
    }
    return discovery;
  })
);

export const DiscoveriesPage: React.FC = () => {
  const [activeItem, setActiveItem] = useState<ArtifactDiscovery | null>(null);
  const discoveredArtifacts = useDiscoveryStore((state) => state.discoveredArtifacts);
  const activeTarget = activeItem
    ? TEMPORAL_WORLDS.find((world) => world.id === activeItem.worldId)?.interactiveObjects.find(
        (target) => target.id === activeItem.id
      )
    : undefined;

  return (
    <PageTransition>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-16 sm:py-24">
        <header className="max-w-2xl mb-12">
          <p className="text-[11px] uppercase tracking-[0.3em] text-[#D8B46A] mb-3">Archive</p>
          <h1 className="font-display text-3xl sm:text-5xl text-[#E8DDC6]">World Discoveries</h1>
          <p className="font-editorial text-xl text-[#E8DDC6]/75 mt-4 leading-relaxed">
            Explore sourced historical context alongside clearly labeled fictional objects and
            imagined worlds.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {DISCOVERIES.map((item) => {
            const world = TEMPORAL_WORLDS.find(({ id }) => id === item.worldId);
            return (
              <article
                key={item.id}
                className="p-6 sm:p-7 bg-[#29231B]/30 border border-[#D8B46A]/20 flex flex-col justify-between"
              >
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#D8B46A] mb-2">
                    {item.period}
                  </p>
                  <p className="text-[9px] uppercase tracking-[0.16em] text-[#E8DDC6]/45 mb-2">
                    {world?.title ?? 'Unknown destination'} · {item.classification}
                  </p>
                  <h2 className="font-display text-xl text-[#E8DDC6] mb-3">{item.title}</h2>
                  <p className="text-sm text-[#E8DDC6]/75 leading-relaxed">{item.description}</p>
                </div>
                <div className="mt-6 pt-5 border-t border-[#D8B46A]/15 flex items-center justify-between gap-3">
                  <span className="text-[9px] uppercase tracking-[0.16em] text-[#D8B46A]/80">
                    {discoveredArtifacts[item.id] ? 'Discovered' : 'Not yet discovered'}
                  </span>
                  <SecondaryButton size="sm" onClick={() => setActiveItem(item)}>
                    Read Record
                  </SecondaryButton>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {activeItem && activeTarget && (
        <ArtifactInformationPanel
          discovery={activeItem}
          target={activeTarget}
          onClose={() => setActiveItem(null)}
        />
      )}
    </PageTransition>
  );
};
