import { useState, type ReactNode } from 'react';
import { type AppRoute } from '../App';

export interface Footer4Link {
  label: string;
  href: string;
}

export interface Footer4LinkGroup {
  title: string;
  links: Footer4Link[];
}

export interface Footer4SocialLink {
  icon: ReactNode;
  href: string;
  label: string;
}

export interface Footer4BadgeItem {
  label: string;
  icon?: ReactNode;
}

export interface Footer4Props {
  /** Brand logo node */
  logo?: ReactNode;
  /** Brand / product name */
  brandName: string;
  /** Short punchy tagline rendered large */
  tagline: string;
  /** Supporting sentence beneath the tagline */
  description?: string;
  /** Optional badge shown above the tagline */
  badge?: Footer4BadgeItem;
  /** Newsletter section title */
  newsletterTitle: string;
  /** Newsletter supporting copy */
  newsletterSubtitle?: string;
  /** Input placeholder */
  newsletterPlaceholder?: string;
  /** Button label */
  newsletterButtonLabel?: string;
  /** Link columns */
  linkGroups?: Footer4LinkGroup[];
  /** Social icon links shown in the bottom bar */
  socialLinks?: Footer4SocialLink[];
  /** Bottom bar legal / nav links */
  legalLinks?: Footer4Link[];
  /** Copyright text */
  copyright: string;
  onNavigate?: (to: AppRoute) => void;
}

export function Footer4({
  logo,
  brandName,
  tagline,
  description,
  badge,
  newsletterTitle,
  newsletterSubtitle,
  newsletterPlaceholder = 'you@email.com',
  newsletterButtonLabel = 'Subscribe',
  linkGroups = [],
  socialLinks = [],
  legalLinks = [],
  copyright,
  onNavigate,
}: Footer4Props) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer className="bg-[#12110F] border-t border-[#EFE9DE]/8 w-full">
      <div className="mx-auto max-w-7xl px-6 pt-16 pb-0 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-0">
          {/* Left Column */}
          <div className="flex flex-col justify-between gap-6 lg:col-span-5 lg:pr-16">
            <div className="flex items-center gap-3">
              {logo && (
                <div className="flex items-center justify-center shrink-0">
                  {logo}
                </div>
              )}
              <span className="font-[family-name:var(--font-display)] text-[#EFE9DE] text-xl font-medium tracking-tight">
                {brandName}
              </span>
            </div>

            <div className="flex flex-col gap-4">
              {badge && (
                <div className="inline-flex w-fit items-center gap-2 rounded-md border border-[#EFE9DE]/10 bg-[#1C1A18] px-3 py-1 font-[family-name:var(--font-mono)] text-xs text-[#AAA398]">
                  {badge.icon && (
                    <span className="text-[#FF4D1C]">{badge.icon}</span>
                  )}
                  <span>{badge.label}</span>
                </div>
              )}

              <h2 className="font-[family-name:var(--font-display)] text-[#EFE9DE] text-3xl leading-[1.08] font-medium tracking-[-0.02em] sm:text-4xl lg:text-[2.75rem]">
                {tagline}
              </h2>

              {description && (
                <p className="text-[#AAA398] max-w-sm text-sm leading-relaxed">
                  {description}
                </p>
              )}
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:border-[#EFE9DE]/8 flex flex-col gap-12 lg:col-span-7 lg:border-l lg:pl-16">
            <div className="bg-[#1C1A18] border border-[#EFE9DE]/8 rounded-[14px] p-6 sm:p-8">
              <div className="mb-5 flex flex-col gap-1">
                <h3 className="font-[family-name:var(--font-display)] text-[#EFE9DE] text-base font-medium">
                  {newsletterTitle}
                </h3>
                {newsletterSubtitle && (
                  <p className="text-[#AAA398] text-sm">
                    {newsletterSubtitle}
                  </p>
                )}
              </div>

              <form
                className="flex flex-col gap-2.5 sm:flex-row"
                onSubmit={handleSubmit}
              >
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (subscribed) setSubscribed(false);
                  }}
                  placeholder={newsletterPlaceholder}
                  className="bg-[#161513] border border-[#EFE9DE]/12 focus:border-[#FF4D1C] w-full h-11 rounded-lg px-4 text-sm text-[#EFE9DE] placeholder:text-[#8A847A] outline-none transition-colors duration-150"
                />
                <button
                  type="submit"
                  className="shrink-0 h-11 rounded-lg bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] px-5 text-sm font-medium transition-colors duration-150 active:scale-[0.98] cursor-pointer"
                >
                  {subscribed ? 'Joined' : newsletterButtonLabel}
                </button>
              </form>

              <p className="text-[#8A847A] mt-3 text-xs">
                {subscribed
                  ? 'You are on the drop alert list.'
                  : 'Drop alerts and restocks only. Unsubscribe anytime.'}
              </p>
            </div>

            {linkGroups.length > 0 && (
              <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
                {linkGroups.map((group, gi) => (
                  <div key={gi} className="flex flex-col gap-4">
                    <h4 className="font-[family-name:var(--font-mono)] text-[#EFE9DE] text-xs font-medium">
                      {group.title}
                    </h4>
                    <ul className="flex flex-col gap-3">
                      {group.links.map((link, li) => (
                        <li key={li}>
                          <a
                            href={link.href}
                            target={link.href.startsWith('http') ? '_blank' : undefined}
                            rel={link.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                            onClick={(e) => {
                              if (link.href.startsWith('/') && onNavigate) {
                                e.preventDefault();
                                onNavigate(link.href as AppRoute);
                              }
                            }}
                            className="text-[#AAA398] hover:text-[#EFE9DE] text-sm transition-colors duration-150"
                          >
                            {link.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="mt-12 h-px w-full bg-[#EFE9DE]/8" />

        <div className="flex flex-col items-center justify-between gap-4 py-6 sm:flex-row">
          <p className="font-[family-name:var(--font-mono)] text-[#8A847A] text-xs">
            {copyright}
          </p>

          {legalLinks.length > 0 && (
            <div className="flex flex-wrap items-center gap-5">
              {legalLinks.map((link, i) => (
                <a
                  key={i}
                  href={link.href}
                  onClick={(e) => {
                    if (link.href.startsWith('/') && onNavigate) {
                      e.preventDefault();
                      onNavigate(link.href as AppRoute);
                    }
                  }}
                  className="text-[#8A847A] hover:text-[#EFE9DE] text-xs transition-colors duration-150"
                >
                  {link.label}
                </a>
              ))}
            </div>
          )}

          {socialLinks.length > 0 && (
            <div className="flex items-center gap-2">
              {socialLinks.map((social, i) => (
                <a
                  key={i}
                  href={social.href}
                  aria-label={social.label}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#AAA398] hover:text-[#EFE9DE] hover:bg-[#1C1A18] flex h-8 w-8 items-center justify-center rounded-lg transition-colors duration-150"
                >
                  {social.icon}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
