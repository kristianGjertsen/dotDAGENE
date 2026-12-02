/// <reference types="vite/client" />

declare module 'virtual:advent-entries' {
  const entries: import('./pages/AdventPage/types').AdventEntry[];
  export default entries;
}
