import Image from 'next/image';
import Link from 'next/link';
import {
  FullSearchTrigger,
  SearchTrigger,
} from 'fumadocs-ui/layouts/shared/slots/search-trigger';
import { ThemeSwitch } from 'fumadocs-ui/layouts/shared/slots/theme-switch';
import { appName, appUrl, githubUrl } from '@/lib/config';

export function DocsHeader() {
  // One launch gate, mirrored with the marketing site (PUBLIC_APP_LIVE):
  // pre-launch the CTA goes to the meeting link, at launch to the app.
  const envFlag = (value: string | undefined) =>
    (value ?? '').trim().toLowerCase() === 'true';
  const appIsLive = envFlag(process.env.NEXT_PUBLIC_APP_LIVE);
  const meetingUrl = (process.env.NEXT_PUBLIC_MEETING_URL ?? '').trim();
  const signupUrl = appIsLive
    ? `${appUrl}/sign-up`
    : /^https?:\/\//i.test(meetingUrl)
      ? meetingUrl
      : 'https://cal.com/ashish-from-hvelv/30min';
  // Mirrors the marketing site's pre-launch GitHub CTA gate (PUBLIC_* there).
  const githubEnabled = envFlag(process.env.NEXT_PUBLIC_GITHUB_CTAS_ENABLED);

  return (
    <header className="nav">
      <div className="container nav__inner">
        <Link href="/getting-started/introduction" className="nav__brand">
          <Image
            className="nav__brand-mark"
            src="/brand.png"
            alt=""
            aria-hidden="true"
            width={24}
            height={24}
          />
          <span className="nav__brand-name">{appName}</span>
        </Link>

        <div className="nav__search">
          <div className="nav__search-desktop">
            <FullSearchTrigger className="w-full justify-start" />
          </div>
          <div className="nav__search-mobile">
            <SearchTrigger />
          </div>
        </div>

        <nav
          className="hidden items-center gap-5 text-sm font-medium lg:flex"
          aria-label="Hvelv website"
        >
          <a className="opacity-80 hover:opacity-100" href="https://www.hvelv.io/product">
            Product
          </a>
          <a className="opacity-80 hover:opacity-100" href="https://www.hvelv.io/pricing">
            Pricing
          </a>
          <a className="opacity-80 hover:opacity-100" href="https://www.hvelv.io/product/security">
            Security
          </a>
          <a className="opacity-80 hover:opacity-100" href="https://www.hvelv.io/contact">
            Contact
          </a>
        </nav>

        <div className="nav__actions">
          <a
            href={githubEnabled ? githubUrl : undefined}
            hidden={!githubEnabled}
            className="nav__icon-link"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Hvelv on GitHub (opens in a new tab)"
          >
            <svg
              width={20}
              height={20}
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 .7a11.3 11.3 0 0 0-3.57 22.02c.57.1.78-.24.78-.55v-2.13c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.2.66.79.55A11.3 11.3 0 0 0 12 .7Z" />
            </svg>
          </a>
          <ThemeSwitch />
          {appIsLive && (
            <a
              href={`${appUrl}/log-in`}
              className="text-sm font-medium opacity-80 hover:opacity-100"
            >
              Sign in
            </a>
          )}
          <a href={signupUrl} className="nav__cta">
            Get started
          </a>
        </div>
      </div>
    </header>
  );
}
