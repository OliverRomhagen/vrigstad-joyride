// the wiki's home is a folder's index.html (wiki/index.html), where GitHub Pages serves /wiki/; without this it prerenders as
// wiki.html. Links to it end in the slash too (`{resolve('/(site)/wiki')}/`), or each one costs a redirect from /wiki to /wiki/.
export const trailingSlash = 'always';
