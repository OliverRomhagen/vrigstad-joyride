declare global {
  /** the site's addresses, from site/.env (lib/site.ts) */
  interface ImportMetaEnv {
    /** the live site, from the repo's CNAME (vite.config.ts) */
    readonly VITE_SITE_URL: string;
    /** the game's dev server, for `pnpm run dev` only */
    readonly VITE_GAME_URL: string;
    /** which build this is, `PR 681` or `Playtest`, from SITE_LABEL (vite.config.ts); empty on the live site */
    readonly VITE_SITE_LABEL: string;
    readonly VITE_SOURCE_URL: string;
    readonly VITE_DISCORD_URL: string;
    readonly VITE_MEDIA_URL: string;
  }
  namespace App {
    interface PageState {
      /** the phone's menu drawer is open: a shallow history entry, so going back closes it (routes/+layout.svelte) */
      menu?: boolean;
    }
  }
}

export {};
