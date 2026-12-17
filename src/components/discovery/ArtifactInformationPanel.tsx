import React from 'react';
import {
  Anvil,
  ArrowUpRight,
  Bell,
  CircleHelp,
  Compass,
  Landmark,
  Lightbulb,
  Orbit,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import {
  getSourceById,
  type ArtifactDiscovery,
} from '../../data/discoveries';
import type { InteractiveTarget } from '../../engine/interaction';

const PREVIEW_ICONS = {
  astronomy: Orbit,
  inscription: Landmark,
  ankh: Sparkles,
  seal: Shield,
  bell: Bell,
  engine: Anvil,
  lamp: Lightbulb,
  solar: Orbit,
  transit: Compass,
  monolith: Landmark,
  keystone: Sparkles,
};

const ArtifactPreview: React.FC<{ discovery: ArtifactDiscovery }> = ({ discovery }) => {
  const Icon = PREVIEW_ICONS[discovery.preview];

  return (
    <div
      className="relative flex h-44 items-center justify-center overflow-hidden border border-[#D8B46A]/20 bg-[radial-gradient(ellipse_at_center,_rgba(216,180,106,0.16),_rgba(16,14,10,0.96)_70%)] sm:h-52"
      aria-label={`${discovery.title} illustrative preview`}
      role="img"
    >
      <div className="absolute h-32 w-32 rounded-full border border-[#D8B46A]/15" />
      <div className="absolute h-24 w-24 rounded-full border border-[#D8B46A]/20" />
      <div className="absolute h-16 w-16 rotate-45 border border-[#D8B46A]/25" />
      <Icon className="relative h-12 w-12 text-[#D8B46A] drop-shadow-[0_0_16px_rgba(216,180,106,0.45)]" />
      <span className="absolute bottom-3 left-4 text-[9px] uppercase tracking-[0.24em] text-[#E8DDC6]/45">
        Illustrative preview · not a photograph
      </span>
    </div>
  );
};

interface ArtifactInformationPanelProps {
  discovery?: ArtifactDiscovery;
  target: InteractiveTarget;
  onClose: () => void;
}

export const ArtifactInformationPanel: React.FC<ArtifactInformationPanelProps> = ({
  discovery,
  target,
  onClose,
}) => (
  <div
    className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#100E0A]/80 p-3 backdrop-blur-sm sm:p-5"
    role="dialog"
    aria-modal="true"
    aria-labelledby="artifact-panel-title"
  >
    <div className="flex max-h-[92vh] w-full max-w-3xl flex-col border border-[#D8B46A]/45 bg-[#100E0A] shadow-2xl">
      <div className="flex items-start justify-between gap-4 border-b border-[#D8B46A]/20 p-5 sm:p-7">
        <div>
          <p className="text-[10px] uppercase tracking-[0.28em] text-[#D8B46A]">
            {discovery?.classification ?? 'Historical record unavailable'}
          </p>
          <h2 id="artifact-panel-title" className="mt-1 font-display text-2xl text-[#E8DDC6] sm:text-3xl">
            {discovery?.title ?? target.title}
          </h2>
          {discovery && (
            <p className="mt-2 text-xs tracking-wide text-[#E8DDC6]/65">
              {discovery.period} · {discovery.civilization}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close artifact information"
          className="shrink-0 p-2 text-[#E8DDC6]/65 transition-colors hover:text-[#D8B46A]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="overflow-y-auto p-5 sm:p-7">
        {!discovery ? (
          <div className="border border-red-300/30 bg-red-950/20 p-4 text-sm text-red-100/85">
            This object has no educational record configured yet. Its description is shown below so
            the missing content is clear.
            <p className="mt-3 text-[#E8DDC6]/80">{target.details}</p>
          </div>
        ) : (
          <>
            <ArtifactPreview discovery={discovery} />
            <p className="mt-5 font-editorial text-lg leading-relaxed text-[#E8DDC6]/90">
              {discovery.description}
            </p>

            <section className="mt-6 border-l-2 border-[#D8B46A]/55 pl-4">
              <h3 className="text-[10px] uppercase tracking-[0.24em] text-[#D8B46A]">
                Historical significance
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#E8DDC6]/80">
                {discovery.significance}
              </p>
            </section>

            {discovery.verifiedContext.length > 0 ? (
              <section className="mt-7">
                <h3 className="text-[10px] uppercase tracking-[0.24em] text-[#D8B46A]">
                  Verified historical context
                </h3>
                <ul className="mt-3 space-y-3">
                  {discovery.verifiedContext.map((fact, index) => (
                    <li key={`${discovery.id}-fact-${index}`} className="text-sm leading-relaxed text-[#E8DDC6]/80">
                      <span>{fact.text}</span>
                      <span className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                        {fact.sourceIds.map((sourceId) => {
                          const source = getSourceById(sourceId);
                          return source ? (
                            <a
                              key={source.id}
                              href={source.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-[#D8B46A] underline decoration-[#D8B46A]/35 underline-offset-2 hover:decoration-[#D8B46A]"
                            >
                              {source.organization} <ArrowUpRight className="h-3 w-3" />
                            </a>
                          ) : null;
                        })}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : (
              <section className="mt-7 flex gap-3 border border-[#D8B46A]/20 bg-[#29231B]/25 p-4 text-sm text-[#E8DDC6]/75">
                <CircleHelp className="mt-0.5 h-4 w-4 shrink-0 text-[#D8B46A]" />
                <p>This destination is speculative fiction and makes no verified historical claims.</p>
              </section>
            )}

            {discovery.scholarlyInterpretations.length > 0 && (
              <section className="mt-7">
                <h3 className="text-[10px] uppercase tracking-[0.24em] text-[#D8B46A]">
                  Scholarly interpretations
                </h3>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#E8DDC6]/80">
                  {discovery.scholarlyInterpretations.map((interpretation) => (
                    <li key={interpretation}>{interpretation}</li>
                  ))}
                </ul>
              </section>
            )}

            {discovery.fictionalStory && (
              <section className="mt-7 border border-violet-300/25 bg-violet-950/20 p-4">
                <h3 className="text-[10px] uppercase tracking-[0.24em] text-violet-200">
                  Fictional storytelling
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#E8DDC6]/80">
                  {discovery.fictionalStory}
                </p>
              </section>
            )}

            {discovery.sourceIds.length > 0 && (
              <section className="mt-7 border-t border-[#D8B46A]/15 pt-5">
                <h3 className="text-[10px] uppercase tracking-[0.24em] text-[#D8B46A]">
                  Sources
                </h3>
                <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                  {discovery.sourceIds.map((sourceId) => {
                    const source = getSourceById(sourceId);
                    return source ? (
                      <li key={source.id}>
                        <a
                          href={source.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-[#E8DDC6]/70 hover:text-[#D8B46A]"
                        >
                          {source.title} · {source.organization}
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                      </li>
                    ) : null;
                  })}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
      <div className="flex justify-end border-t border-[#D8B46A]/20 p-4 sm:px-7">
        <button
          type="button"
          onClick={onClose}
          className="border border-[#D8B46A]/45 px-4 py-2 text-[10px] uppercase tracking-[0.2em] text-[#E8DDC6] transition-colors hover:border-[#D8B46A] hover:text-[#D8B46A]"
        >
          Continue Exploring
        </button>
      </div>
    </div>
  </div>
);
