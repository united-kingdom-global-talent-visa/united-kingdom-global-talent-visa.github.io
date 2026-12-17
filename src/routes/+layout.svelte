<script lang="ts">
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { SkipLink } from '@lilydesignsystem/svelte-headless';
  import { themeName } from '@lilydesignsystem/svelte-theme-picker';
  import { sizeName } from '@lilydesignsystem/svelte-text-size-picker';
  import type { ShareTarget } from '@lilydesignsystem/svelte-share-picker';
  import PickerBar from '@lilydesignsystem/svelte-picker-bar';
  import SectionNav from '#lib/SectionNav.svelte';
  import { SITE_NAME } from '#lib/types.js';

  let { children, data } = $props();

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/eligible-sectors/', label: 'Eligible sectors' },
    { href: '/endorsement-routes/', label: 'Endorsement routes' },
    { href: '/costs-and-timelines/', label: 'Costs and timelines' },
    { href: '/search/', label: 'Search' }
  ];

  // Only link to sections that exist in this build's content.
  const known = $derived(new Set(['/', '/search/', ...data.nav.map((node) => node.href)]));

  function isCurrent(href: string): boolean {
    return href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(href);
  }

  // href is a function per SharePicker's contract: this site owns the
  // destination URLs, the component ships none of its own.
  const shareTargets: ShareTarget[] = [
    {
      id: 'email',
      label: 'Email link',
      href: (url, title) => `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`,
      newTab: false
    },
    {
      id: 'linkedin',
      label: 'Share on LinkedIn',
      href: (url) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`
    },
    {
      id: 'reddit',
      label: 'Share on Reddit',
      href: (url, title) =>
        `https://www.reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}`
    },
    {
      id: 'bluesky',
      label: 'Share on Bluesky',
      href: (url, title) => `https://bsky.app/intent/compose?text=${encodeURIComponent(`${title}\n${url}`)}`
    },
    {
      id: 'mastodon',
      label: 'Share on Mastodon',
      href: (url, title) =>
        `https://mastodonshare.com/?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`
    }
  ];

  const pickerLabels = {
    search: 'Search this site',
    searchInput: 'Search terms',
    searchSubmit: 'Search',
    theme: 'Choose colour theme',
    locale: 'Choose language',
    textSize: 'Choose text size',
    share: 'Share this page'
  };

  let themeStatus = $state('');
  let sizeStatus = $state('');

  const shareTitle = $derived(page.data.page?.title ?? page.data.title ?? SITE_NAME);
</script>

<SkipLink href="#main" label="Skip to main content" />

<header class="site-header">
  <div class="site-header-inner">
    <a class="site-brand" href="/">
      <img class="site-brand-mark" src="/assets/favicon.svg" alt="" aria-hidden="true" />
      <span class="site-brand-text">
        <span class="site-brand-name">UK Global Talent visa</span>
        <span class="site-brand-tagline">Unofficial research notes</span>
      </span>
    </a>
    <nav class="site-nav" aria-label="Main">
      {#each navLinks.filter((link) => known.has(link.href)) as link (link.href)}
        <a href={link.href} aria-current={isCurrent(link.href) ? 'page' : undefined}>
          {link.label}
        </a>
      {/each}
    </nav>
    <PickerBar
      class="site-tools"
      labels={pickerLabels}
      searchProps={{ action: '/search/', navigate: (href: string) => goto(href) }}
      themesUrl="/assets/themes/"
      themeProps={{
        storageKey: 'uk-global-talent-visa:theme',
        defaultValue: 'united-kingdom-government-digital-service',
        onChange: (theme: string) => (themeStatus = `Colour theme: ${themeName(theme)}`)
      }}
      locales={['en-gb']}
      localeProps={{ localeLabels: { 'en-gb': 'English' }, defaultValue: 'en-gb', storageKey: 'uk-global-talent-visa:locale' }}
      sizes={['small', 'medium', 'large', 'x-large']}
      textSizeProps={{
        defaultValue: 'medium',
        storageKey: 'uk-global-talent-visa:text-size',
        onChange: (size: string) => (sizeStatus = `Text size: ${sizeName(size)}`)
      }}
      {shareTargets}
      shareProps={{
        title: shareTitle,
        copyLabel: 'Copy link',
        copiedLabel: 'Link copied to your clipboard',
        copyFailedLabel: 'Could not copy the link'
      }}
    />
    <p class="visually-hidden" aria-live="polite">{themeStatus}</p>
    <p class="visually-hidden" aria-live="polite">{sizeStatus}</p>
  </div>
</header>

<div class="site-body">
  <main id="main" class="site-main" tabindex="-1">
    {@render children()}
  </main>
  <aside class="site-aside">
    <SectionNav nodes={data.nav} />
  </aside>
</div>

<footer class="site-footer">
  <div class="site-footer-inner">
    <div>
      <p>
        Research notes about the United Kingdom Global Talent visa, gathered from GOV.UK, the
        Immigration Rules, endorsing bodies and applicants' own accounts.
      </p>
      <p class="site-footer-fine">
        <strong>This is not legal advice</strong>, and this site is not affiliated with the Home
        Office or any endorsing body. UK immigration rules change often: check the linked primary
        sources before you act. Built with the
        <a href="https://lilydesignsystem.com/">Lily Design System™</a>.
      </p>
    </div>
    <div class="site-footer-links">
      <a href="/">Home</a>
      <a href="/search/">Search</a>
      <a href="/sitemap.xml">Sitemap</a>
      <a href="https://github.com/united-kingdom-global-talent-visa/united-kingdom-global-talent-visa.github.io">GitHub</a>
    </div>
  </div>
</footer>
