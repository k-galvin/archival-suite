import React from 'react';
import './SuiteSpine.scss';

export interface SuiteSpineProps {
  activeVolume: string;
  onOpenSwitcher?: () => void;
  onGoHome?: () => void;
}

export const SuiteSpine: React.FC<SuiteSpineProps> = ({
  activeVolume,
  onOpenSwitcher,
  onGoHome,
}) => {
  return (
    <aside className="suite-spine" aria-label="Archival Suite Spine">
      <button
        type="button"
        className="suite-spine__brand"
        onClick={onOpenSwitcher || onGoHome}
        title="Switch Archival Volume"
      >
        <span className="suite-spine__dot" />
        <span className="suite-spine__wordmark">ARCHIVAL</span>
      </button>
      <div className="suite-spine__meta">
        <span className="suite-spine__vol">{activeVolume}</span>
      </div>
    </aside>
  );
};
