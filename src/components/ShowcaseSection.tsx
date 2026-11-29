import React from 'react';
import { Film, ExternalLink } from 'lucide-react';

interface ShowcaseSectionProps {
  className?: string;
  embedded?: boolean;
}

const SHORTS = [
  {
    id: 'qkacucblHLo',
    title: 'BIODECAY Gameplay Short #1',
    url: 'https://www.youtube.com/shorts/qkacucblHLo'
  },
  {
    id: 'jIBI3JkWJuE',
    title: 'BIODECAY Gameplay Short #2',
    url: 'https://www.youtube.com/shorts/jIBI3JkWJuE'
  }
];

export const ShowcaseSection: React.FC<ShowcaseSectionProps> = ({
  className = '',
  embedded = false
}) => {
  const content = (
    <>
      <div className="section-head">
        <p className="eyebrow">// Field footage</p>
        <h2>See the outbreak in action.</h2>
        <p>Official trailers, gameplay previews, and survival clips straight from xGHOST.</p>
      </div>

      <div className="showcase-layout">
        {/* Featured 16:9 Video */}
        <div className="video-card featured-video">
          <div className="video-card-bar">
            <span className="video-card-label">
              <Film size={14} aria-hidden="true" />
              Featured Showcase
            </span>
            <a
              href="https://www.youtube.com/watch?v=DjEhZAvitlY"
              target="_blank"
              rel="noopener noreferrer"
              className="video-ext-link"
            >
              Watch on YouTube <ExternalLink size={12} aria-hidden="true" />
            </a>
          </div>
          <div className="video-embed-16x9">
            <iframe
              src="https://www.youtube.com/embed/DjEhZAvitlY?si=Pd4oyLSXUNoFPi4m"
              title="BIODECAY Official Showcase Video"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              loading="lazy"
            />
          </div>
        </div>

        {/* YouTube Shorts */}
        <div className="shorts-grid">
          {SHORTS.map((short, idx) => (
            <div key={short.id} className="video-card short-video">
              <div className="video-card-bar">
                <span className="video-card-label">Short 0{idx + 1}</span>
                <a
                  href={short.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="video-ext-link"
                >
                  YouTube <ExternalLink size={12} aria-hidden="true" />
                </a>
              </div>
              <div className="video-embed-9x16">
                <iframe
                  src={`https://www.youtube.com/embed/${short.id}`}
                  title={short.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                  loading="lazy"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );

  if (embedded) {
    return <div id="showcase" className={className}>{content}</div>;
  }

  return (
    <section id="showcase" className={className}>
      <div className="wrap">{content}</div>
    </section>
  );
};
