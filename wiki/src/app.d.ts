declare global {
  /** the site's addresses, from wiki/.env (lib/site.ts) */
  interface ImportMetaEnv {
    /** the game's dev server, for `npm run dev` only */
    readonly VITE_GAME_URL: string;
    readonly VITE_SOURCE_URL: string;
    readonly VITE_DISCORD_URL: string;
  }
  namespace App {
    interface PageState {
      /** the phone's menu drawer is open: a shallow history entry, so going back closes it (routes/+layout.svelte) */
      menu?: boolean;
    }
  }
}

export {};
