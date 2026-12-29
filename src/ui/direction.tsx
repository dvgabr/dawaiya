import React, { createContext, useContext } from 'react';

/**
 * One place that knows which way the app reads.
 *
 * The app handles direction in JS (I18nManager stays LTR, see App.tsx), so
 * every text and row has to opt in. Rather than threading `rtl` through every
 * call site, the shell publishes it here and components read it as a default.
 */
const DirectionContext = createContext<boolean>(false);

export function DirectionProvider(props: { rtl: boolean; children: React.ReactNode }) {
  return (
    <DirectionContext.Provider value={props.rtl}>{props.children}</DirectionContext.Provider>
  );
}

export function useRtl(): boolean {
  return useContext(DirectionContext);
}
