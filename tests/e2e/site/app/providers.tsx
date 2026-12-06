'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { CaspianStoreProvider, type CaspianLinkProps } from '@caspian-explorer/script-caspian-store';
// Must run before the provider initialises Firebase.
import { e2eFirebaseConfig } from './emulators';

function CaspianNextLink({ href, children, ...rest }: CaspianLinkProps) {
  return (
    <Link href={href} {...rest}>
      {children}
    </Link>
  );
}

function useCaspianNextNavigation() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  return {
    pathname: pathname ?? '/',
    searchParams: new URLSearchParams(searchParams?.toString() ?? ''),
    push: (href: string) => router.push(href),
    replace: (href: string) => router.replace(href),
    back: () => router.back(),
  };
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <CaspianStoreProvider
      firebaseConfig={e2eFirebaseConfig}
      adapters={{ Link: CaspianNextLink, useNavigation: useCaspianNextNavigation }}
    >
      {children}
    </CaspianStoreProvider>
  );
}
