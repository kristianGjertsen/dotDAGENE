import type { PropsWithChildren } from 'react';

//Layout component that wraps the entire application
export const AppLayout = ({ children }: PropsWithChildren) => (
  <main className="bg-dotbackground relative isolate min-h-screen">
    <div className="relative z-10 mx-auto flex max-w-[90rem] flex-col px-3 sm:px-5 lg:px-6">
      {children}
    </div>
  </main>
);