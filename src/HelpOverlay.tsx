import { forwardRef } from 'react';
import { EVERYWHERE_KEYS, HELP_ORDER, MODE_KEYS, MODE_LABELS, MODE_SUMMARIES, modeHelp, type KeyHelp } from './modes';

const HelpList = ({ help }: { help: KeyHelp[] }) => (
  <dl className="help-list">
    {help.map(({ keys, description }) => (
      <div key={keys} className="help-row">
        <dt>{keys}:</dt>
        <dd>{description}</dd>
      </div>
    ))}
  </dl>
);

/** The overview of all keyboard shortcuts shown in help mode, made from the key descriptions in modes.ts. */
export const HelpOverlay = forwardRef<HTMLDivElement>(function HelpOverlay(_props, ref) {
  return (
    <div ref={ref} className="help-overlay" role="dialog" aria-label="Keyboard shortcuts">
      <h1>Keyboard shortcuts</h1>
      <p>Type m and then a mode's key to switch to that mode.</p>
      <p>
        <a href={`${import.meta.env.BASE_URL}cheatsheet.html`} target="_blank" rel="noreferrer">
          A printable cheat sheet of all keys
        </a>{' '}
        (opens in a new tab; the browser's Print makes a PDF of it).
      </p>
      <dl className="help-list">
        {HELP_ORDER.map((mode) => (
          <div key={mode} className="help-row">
            <dt>
              {MODE_LABELS[mode]} (m {MODE_KEYS[mode]}):
            </dt>
            <dd>{MODE_SUMMARIES[mode]}</dd>
          </div>
        ))}
      </dl>
      <section>
        <h2>Everywhere</h2>
        <HelpList help={EVERYWHERE_KEYS} />
      </section>
      {HELP_ORDER.map((mode) => (
        <section key={mode}>
          <h2>{MODE_LABELS[mode]} mode</h2>
          <HelpList help={modeHelp(mode)} />
        </section>
      ))}
    </div>
  );
});
