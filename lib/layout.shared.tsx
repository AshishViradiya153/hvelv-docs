import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';

import { appName } from '@/lib/config';

export function baseOptions(): BaseLayoutProps {
  return {
    nav: { title: appName },
    themeSwitch: { enabled: false },
  };
}
