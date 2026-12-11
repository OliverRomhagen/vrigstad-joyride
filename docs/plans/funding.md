# Funding: an association, a tip jar and itch.io

A proposal, nothing decided. It says how we could take money for the game without changing what it is (free, in the
browser, at vrigstad-joyride.se), and what has to be settled before the first krona comes in. The steps are ordered so
each one is useful on its own and none commits us to the next.

The facts about platforms, fees and Swedish rules below were checked in December 2026; each is linked at the end.
Check them again before acting on one: fees and terms change.

## The idea in short

- **The game stays free.** Money comes as tips and donations, never as a paywall. That keeps the audience (Vrigstad,
  Swedes online, people who like the tech) and keeps the association simple.
- **An ideell förening takes the money**, not one of us. It has a bank account, a board and a purpose written down, and
  it decides what the money is spent on.
- **Three channels, in this order:** Ko-fi for tips, GitHub's Sponsor button pointing at it, and an itch.io page that
  takes donations. Each costs nothing to run.
- **A concrete goal per collection**, such as a sound pass or proper car models, never "support development".

## Before any money: who owns the game

`LICENSE` makes the game "all rights reserved", with Oliver as the copyright holder. Contributions from Martina, Axel,
Mikael and others carry no agreement about who owns them. That is fine while nobody earns anything, and it has to be
settled before anyone does:

1. **Oliver grants the association a licence** to publish the game and take donations for it: a one-page written
   agreement, revocable if the association is wound up. Oliver keeps the copyright.
2. **Contributors agree in writing** that their contributions fall under that licence. A line in the PR template ("by
   opening this PR you agree that…") covers new work; existing contributors sign once.
3. **Real people.** Nothing changes for real places, and OpenStreetMap's licence (ODbL) allows commercial use with
   attribution. Real, identifiable people already need the maintainers' go-ahead (#9); once money comes in, get theirs
   in writing too.

None of this is a lawyer's work for a project this size, but it is worth one hour with someone who knows Swedish
association law before step 2 below.

## Which kind of association

We have talked about an _ekonomisk förening_. For what we want, an _ideell förening_ fits better:

| | Ideell förening | Ekonomisk förening |
| --- | --- | --- |
| Purpose | A non-economic aim: making and keeping a free game | Furthering the members' own economic interests |
| Members | At least three | At least three |
| Registration | None needed; it exists once it has statutes and a board. An organisationsnummer from Skatteverket (form SKV 8400), free | Registered with Bolagsverket, for a fee (1 900 kr online) |
| Auditor | Chosen by the members; can be a member | At least one revisor, by law |
| Tax | Gifts and membership fees always tax free; sales tax free only if it counts as _allmännyttig_ (see below) | Taxed on its profit like a company; files Inkomstdeklaration 2 |
| Fits when | Money pays for the game: assets, sound, servers | Members want to earn from selling the game |

An ekonomisk förening is the right choice only if we mean to sell the game and pay ourselves from it. Tips paying for a
free game is what an ideell förening is for, with no registration fee and less paperwork. If we later sell something
(a soundtrack, merch, a paid version), we can revisit it then.

**The catch is _allmännyttig_.** An ideell förening's gifts and membership fees are always tax free, but anything it
sells (Ko-fi perks, merch) is tax free only when Skatteverket counts it as allmännyttig: a purpose for the public good (culture counts), open to anyone, and most of its income actually spent on
that purpose. "Making a free game" may not count on its own; "promoting Vrigstad's local culture and history, among
other things through a free game" is likelier to. Write the statutes' purpose with that in mind, and make it the main
question for the lawyer. Moms: a gift with nothing in return is outside moms, but selling anything later may not be.

To start one: three people hold a founding meeting (_konstituerande möte_) that adopts statutes (_stadgar_) and elects a
board, writes minutes, applies to Skatteverket for an organisationsnummer, and opens a bank account. Banks ask for the
statutes, the minutes and the board's IDs. The statutes say what the money may be spent on; draft them from
Skatteverket's or a folkbildning organisation's template.

## The channels

### Ko-fi: the tip jar

- One-off tips have no Ko-fi fee on the free plan; PayPal or Stripe take their own processing fee, a few percent. Memberships
  and a shop cost 5 %, or nothing on Ko-fi Gold (12 USD a month), which isn't worth it at our size.
- Money goes straight to the association's PayPal or Stripe account, which needs the organisationsnummer and the bank
  account. Whether both accept an ideell förening as a business account is unchecked.
- Supporters' names, emails and messages make the association responsible for them under GDPR: keep only what Ko-fi
  keeps, and say so on the page.
- Ko-fi has "goals": a target and a progress bar, which is where the concrete goal lives.

### GitHub's Sponsor button: FUNDING.yml

`.github/FUNDING.yml` puts a Sponsor button on the repo. It takes Ko-fi, Patreon, GitHub Sponsors and others by
username, and up to four other links:

```yaml
ko_fi: vrigstadjoyride
custom: ['https://vrigstad-joyride.se/stod']
```

The button only shows once a repo admin (Oliver) ticks "Sponsorships" in the repo's settings.

GitHub Sponsors itself is a poor fit for now. Sweden is supported, but it is for people and organisations that
contribute to open source, and the game isn't open source (it's "all rights reserved"). The repo also belongs to
Oliver's own account, not an organisation. Point the button at Ko-fi instead. GitHub Sponsors becomes an option if the
repo moves to a GitHub organisation and the licence opens up.

### itch.io: players and a donation button

itch.io is where people go looking for small games, so it brings players more than money.

- **Upload:** a zip of the built game with `index.html` at its root, at most 1 000 files and 500 MB. `dist/play/` is
  10 MB in 23 files and loads its files by relative paths (Rapier, the car models, the fonts), so it should run there
  as it is. That hasn't been tried: the pointer lock inside itch's frame, itch's fullscreen button (the game asks for
  none itself) and whether itch serves `vendor/rapier.mjs` as JavaScript need a test.
- **Or a link page:** a page that sends players to vrigstad-joyride.se instead of hosting a copy. No second build to
  keep up to date, but no play-in-the-browser on itch itself, which is most of the point. Start by uploading; a GitHub
  Actions step with itch's `butler` tool can push every release later.
- **Money:** an HTML5 game on itch.io can only take donations ("No payments", "Donate" or "Pay what you want", with
  nothing required). itch's share is 10 % by default, and we choose it, down to 0 %. Payouts need its tax interview,
  which costs 3 USD at the first payout. An association fills in the company form (W-8BEN-E) with its
  organisationsnummer to claim the Swedish–US tax treaty; whether that brings US withholding to nothing is unchecked,
  and some sellers report it staying at 30 % until fixed.
- **The page:** a GIF of a chase through Torget, three screenshots (Torget, Slättsjön, a police chase at dusk), a short
  English description with one Swedish line, tags (`driving`, `open-world`, `3d`, `sweden`, `webgl`, `browser`), and
  the OSM attribution.

### Patreon and Kickstarter: not now

Both turn an existing audience into money; they don't make one. Patreon also expects regular posts for patrons, which is
a promise we can't keep alongside the game. Revisit once Ko-fi and itch show that people pay.

## The launch, step by step

1. **Decide** (the maintainers): this proposal, the association and who sits on its board.
2. **The association:** founding meeting, statutes, organisationsnummer, bank account. Its name is Ödebygdens
   Spelkollektiv; the drafts and the checklist are in [forening/](forening/README.md).
3. **Rights:** Oliver's licence to the association (it needs the association to exist first), contributors'
   agreement, the PR template line.
4. **Ko-fi and FUNDING.yml:** the association's Ko-fi page with its first goal; FUNDING.yml in a PR; a small "Stöd
   spelet" link in the game's pause menu and on the site.
5. **itch.io:** the page, the upload, a test on a phone and a desktop.
6. **Tell people:** the local papers (Smålands-Tidningen, Värnamo Nyheter), r/sweden, and Sävsjö kommun's culture and
   tourism side about a grant or a local sponsor. The story is the village, not the money.
7. **After three months:** what came in, from where, what it paid for, in a short public note. Decide then whether
   to do more.

Steps 4 and 5 are code and pages in this repo, and each is its own PR.

## Open questions

- Who are the association's three founders and its board?
- Does Oliver want to license the game to an association, or keep it personal and take tips himself (simpler, but the
  money is then his taxable income, declared as hobby income, and the others have no say in it)?
- What is the first goal, and what does it cost?
- Is a "support" link in the pause menu welcome, or should money stay outside the game entirely?
- Does the game's name, or anything in it, need clearing with the village or a local business before it carries a
  donation button?

## Sources

- [Skatteverket: ideell förening](https://www.skatteverket.se/foreningar/driva/ideellforening/) and
  [ansökan om organisationsnummer (SKV 8400)](https://www.skatteverket.se/4.39f16f103821c58f680007104.html)
- [Skatteverket: starta en ekonomisk förening](https://www.skatteverket.se/foreningar/driva/ekonomiskforeningellerbostadsrattsforening/startaenekonomiskforening.4.6a6688231259309ff1f800028168.html)
- [Förordning 2018:759, 4 kap. 1 §](https://lagen.nu/2018:759) (Bolagsverket's fee)
- [Skatteverket: villkor för en allmännyttig ideell förening](https://skatteverket.se/foreningar/driva/ideellforening/villkorforattvaraenallmannyttigideellforening.4.70ac421612e2a997f85800029958.html)
  and [moms i en ideell förening](https://skatteverket.se/foreningar/driva/ideellforening/moms.4.18e1b10334ebe8bc80003909.html)
- [GitHub: displaying a sponsor button](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/displaying-a-sponsor-button-in-your-repository)
- [Ko-fi: does Ko-fi take a fee?](https://help.ko-fi.com/hc/en-us/articles/360002506494) and
  [Ko-fi Gold](https://help.ko-fi.com/hc/en-us/articles/360005506873)
- [GitHub Sponsors](https://docs.github.com/en/sponsors/getting-started-with-github-sponsors/about-github-sponsors)
  and [for open source contributors](https://docs.github.com/en/sponsors/receiving-sponsorships-through-github-sponsors/about-github-sponsors-for-open-source-contributors)
- [itch.io: HTML5 games](https://itch.io/docs/creators/html5) and [payments](https://itch.io/docs/creators/payments)
