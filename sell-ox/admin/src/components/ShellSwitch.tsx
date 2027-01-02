'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

/** The dealer portal is its own site on its own address, so it does not get the console around it. */
export function ShellSwitch({
  console: consoleShell,
  children,
}: {
  readonly console: ReactNode;
  readonly children: ReactNode;
}) {
  return usePathname()?.startsWith('/dealers') ? children : consoleShell;
}
