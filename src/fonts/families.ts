// The pages' fonts, served from the site instead of Google Fonts, so a visitor's browser asks no third party for them
// (#75). Saira draws the headings, buttons, numbers, the HUD and the map's labels, and Barlow the running text
// (docs/plans/type/). Saira is one variable file with a width axis, so a tight spot such as the HUD's street sign
// narrows it with font-stretch instead of loading a condensed cut. A browser downloads only the files a page draws with
// (the Saira file's other scripts are behind unicode-range, so only latin loads), and the files stay beside the page
// instead of being inlined into it (vite.config.ts).
import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource-variable/saira/wdth.css';
