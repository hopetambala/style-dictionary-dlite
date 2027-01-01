declare module 'virtual:dlite-playground' {
  export const themes: import('./playground-data').PlaygroundThemes;
  export const loadMode: Record<string, () => Promise<{ default: import('./playground-data').PlaygroundMode }>>;
}

declare module 'virtual:dlite-playground/project' {
  const sample: import('./playground-data').PlaygroundProject;
  export default sample;
}
