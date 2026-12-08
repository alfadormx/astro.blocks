# Changelog

## 0.11.0 — 2026-12-08

### Breaking changes

- **collections:** replace doc preset with single-level parts ([5688326](https://github.com/alfadormx/astro.blocks/commit/568832612bdb793e08711ce2f7ad2942a96b6998))
  the doc preset is removed. In config.yaml, replace `preset: doc` with `preset: part` and list the folders under `chapters:` as { folder, title } in order; delete `section` from every entry's frontmatter. Each part needs `order` or a numeric file prefix. Such a collection rejects `slug` and language folders. `PartInfo` is now a type alias (a union across collections), so `interface X extends PartInfo` no longer compiles; use a type intersection instead.

## 0.10.0 — 2026-12-07

### Breaking changes

- **collections:** add SeriesCard and series list pages ([4ecb7c8](https://github.com/alfadormx/astro.blocks/commit/4ecb7c859dc395fd3cffd1452fffe7dbdf324493))
- **collections:** add preset field extension and card mapper ([bbb521a](https://github.com/alfadormx/astro.blocks/commit/bbb521a9b76fda55c4550689e83e54610150cd40))

### Features

- **blocks:** add PartLayout and renderPart layout ([b15343a](https://github.com/alfadormx/astro.blocks/commit/b15343a807358c7329c8afe424d16f6f43824d78))
- **blocks:** add SeriesLayout and renderSeries layout ([dfa2a69](https://github.com/alfadormx/astro.blocks/commit/dfa2a69f40b82d2001b6d24e7892387395bdbc25))
- **blocks:** add SeriesNavigation and Button meta ([dc76f51](https://github.com/alfadormx/astro.blocks/commit/dc76f513280875fe8a1c57242321cc33f0f9295d))
- **collections:** add series and part routing helpers ([37d639c](https://github.com/alfadormx/astro.blocks/commit/37d639c4125f88f9d9ebb6eba17028535b388175))
- **collections:** add series and part presets ([8809ac2](https://github.com/alfadormx/astro.blocks/commit/8809ac2b8ca175131125d293b9daf5442a311d05))
- **blocks:** add Badge and FactList, badge on entry cards and layouts ([d463c63](https://github.com/alfadormx/astro.blocks/commit/d463c63ce4ed84f7225c904a69a5b338ef0dbdda))
- **Video:** add caption and subtitle tracks to html5 sources ([ae39089](https://github.com/alfadormx/astro.blocks/commit/ae39089fa3a2c7447cc2c4a59744f09b96007663))

## 0.9.0 — 2026-12-02

### Features

- **Callout:** add callout primitive for admonitions ([de426fb](https://github.com/alfadormx/astro.blocks/commit/de426fb8c333478273da25d2ec1843b8236239ed))
- **collections:** render an entry on an on-demand route ([4d10efa](https://github.com/alfadormx/astro.blocks/commit/4d10efa13816ef47ed71507b1c510f39ef6d786d))
- **Header:** add left and right site slots ([24870b2](https://github.com/alfadormx/astro.blocks/commit/24870b20f7b716c99d4f384aaf0997b4c688f997))

## 0.8.0 — 2026-12-01

### Breaking changes

- **Metadata:** replace page metadata arrays over site defaults ([5b7ac03](https://github.com/alfadormx/astro.blocks/commit/5b7ac036f04640e2a20f2d103e6646b1d525815b))
- **site-config:** replace arrays and validate languages in site config ([74c5db8](https://github.com/alfadormx/astro.blocks/commit/74c5db853447042605e756dd131866cf07ffc3d4))
- **mergeConfigs:** replace arrays and keep false over layer objects ([37d93e4](https://github.com/alfadormx/astro.blocks/commit/37d93e4586ab1819bf6c802d5f6d01b1556d0f09))
- **types:** strip id and anchorId from layers at every depth ([dc31601](https://github.com/alfadormx/astro.blocks/commit/dc31601c17fc327a314623034d296441dcc3dee1))
- **Modal:** render on native dialog for focus and inert page ([eb5ca8f](https://github.com/alfadormx/astro.blocks/commit/eb5ca8fe189213bce6b42e0cae2ecb090f12dfd7))
- **Modal:** track open state with the hidden attribute ([cdbd9e3](https://github.com/alfadormx/astro.blocks/commit/cdbd9e35972de0cdfc253663447777024c99abd9))
- **NavigationTree:** move recursion into NavigationTreeLevel ([78a14ea](https://github.com/alfadormx/astro.blocks/commit/78a14ea002554e5c98b376b33c9e51e9c33b31af))
- **Example:** replace code and single-child layers with codeBlock ([ccbdbfc](https://github.com/alfadormx/astro.blocks/commit/ccbdbfc2e6b176483dbc7dceb9bf9cdbbdcfceb5))
- **Testimonials:** rename author.avatar to author.image ([6329daa](https://github.com/alfadormx/astro.blocks/commit/6329daab08a1234c5df7c37b225bbb5f6e6a63d0))
- **Team:** move grid props into itemsGrid ([171f615](https://github.com/alfadormx/astro.blocks/commit/171f61531097f13de0d05a712a4fc59d9ac1b204))
- **EventCard:** type location as the venue name only ([c7eabb5](https://github.com/alfadormx/astro.blocks/commit/c7eabb500e495278af4faa239ebeb27aa8e05778))
- **Container:** drop the unused ContainerItem.style ([50081db](https://github.com/alfadormx/astro.blocks/commit/50081dbd90676de1260e29b3ec67e9b19d2671dc))
- **NavigationTree:** name collapsed strategy and fold maxDepth into it ([0dcca34](https://github.com/alfadormx/astro.blocks/commit/0dcca346a71c9d9b4e2fef1e2946556c66a55c94))
- **NavigationTree:** keyboard-operable toggles with aria-expanded ([6bb6248](https://github.com/alfadormx/astro.blocks/commit/6bb62484f877f37da28f075c36fa80e7bf7b2e2c))
- **TocList:** mark TocList internal and guard internal markers ([0d9eb6c](https://github.com/alfadormx/astro.blocks/commit/0d9eb6ccbdadd390ccfc5522d733d433e0378039))

### Features

- **Headline:** add inherit alignment for titles in composites ([9fdcddc](https://github.com/alfadormx/astro.blocks/commit/9fdcddc6e82a06ac0786d73b19d453544544a6bc))
- **Configurator:** add headingTag and render headings via Headline ([d660924](https://github.com/alfadormx/astro.blocks/commit/d660924b9e22491d869383ef98f6828fd071fdcf))

### Fixes

- **components:** close non-breaking composition contract gaps ([b89854a](https://github.com/alfadormx/astro.blocks/commit/b89854a58280d9ea544e34edeb8e1cb8dc58cea1))
- **PricingTier:** render the tier name through Headline ([306309f](https://github.com/alfadormx/astro.blocks/commit/306309f0a96f3c63525ed4dffa97791cbff93495))
- **Button,ToggleGroup:** lift hover and selection text to 4.5:1 ([1978180](https://github.com/alfadormx/astro.blocks/commit/1978180c196e54d67b3f81863088cc7fd7b15478))

## 0.7.0 — 2026-12-01

### Breaking changes

- **exports:** hide internal components from package exports ([45c6e0c](https://github.com/alfadormx/astro.blocks/commit/45c6e0c2fb2d69a22aac90da8363b2d4cf266b64))

### Fixes

- **PricingTier:** drop text-base colour from the period label ([66752a8](https://github.com/alfadormx/astro.blocks/commit/66752a859b86ffa6f96c3ffea70d3b6debb79ab0))

## 0.6.1 — 2026-11-30

### Fixes

- **NavigationTreeHorizontal:** stack dropdown links inside the panel ([3d79be3](https://github.com/alfadormx/astro.blocks/commit/3d79be362634fc5f5b04a47f839b9bda97899c23))

## 0.6.0 — 2026-11-30

### Features

- **LanguageBanner:** add sticky placement under Header ([2127b1d](https://github.com/alfadormx/astro.blocks/commit/2127b1d39e272bd491bc0436900a6d57516afe19))
- **LanguageBanner:** remember dismissal across pages ([37bd06c](https://github.com/alfadormx/astro.blocks/commit/37bd06c6d7316813f4851dfeb4c4cf91ba307d6e))
- **LanguageBanner:** show it to visitors preferring another language ([9de17de](https://github.com/alfadormx/astro.blocks/commit/9de17de15c8c97b43563014b5ea0d889cf153185))
- **LanguageBanner:** add server-rendered banner ([32fdbce](https://github.com/alfadormx/astro.blocks/commit/32fdbce65467514c1e9ec505027bfa6a231be7c9))
- **Hero:** stagger headline parts, actions and media with reveal ([379f5de](https://github.com/alfadormx/astro.blocks/commit/379f5dec78e87f1ba6995e6d84839d80eb12ba65))
- **lists:** add reveal to ItemsGrid, timelines and Testimonials ([bc5bf94](https://github.com/alfadormx/astro.blocks/commit/bc5bf941d3dfea647d7ae7502e3a7ffcc2e8b5b9))
- **Container:** add scroll reveal ([fbf13df](https://github.com/alfadormx/astro.blocks/commit/fbf13df4af84aaf050afb452dc5301700fdc9dae))

### Fixes

- **LanguageBanner:** emphasise languages to switch to ([86ae6b1](https://github.com/alfadormx/astro.blocks/commit/86ae6b1b133e957df5bebd0d00ed12404353651e))

## 0.5.0 — 2026-11-30

### Breaking changes

- **NavigationTreeHorizontal:** type items one level deep ([99c1347](https://github.com/alfadormx/astro.blocks/commit/99c13478159da9d6e375afbe3ef9652d82b1d64e))
- **NavigationTree:** drop strategies that alias active-only ([673c9c1](https://github.com/alfadormx/astro.blocks/commit/673c9c196b0866f1a975a76ea991bb897c2b49cf))

### Fixes

- **Content:** render the headline and image column on presence ([7423fd2](https://github.com/alfadormx/astro.blocks/commit/7423fd2e0063c8732af996058c0d3fa310564947))
- **ItemsContent:** render the headline and items grid on presence ([efbdcda](https://github.com/alfadormx/astro.blocks/commit/efbdcdafd2188723d821f5633215fd097af2d77b))
- **Footer:** render the footnote and its row on presence ([28dd720](https://github.com/alfadormx/astro.blocks/commit/28dd7201d02b00579ef7c39a0b28b6d6a4c7a10f))
- **Example:** merge container classes into the Container root ([3b1810c](https://github.com/alfadormx/astro.blocks/commit/3b1810c2d7ff9f1b824dfdb8a0b35f81116bf59f))

## 0.4.0 — 2026-11-30

### Breaking changes

- **Background,ContentCarousel:** omit script-owned hidden from toggles ([603e02a](https://github.com/alfadormx/astro.blocks/commit/603e02a72cab513169fea660e12331fcc975fb49))
- **ToggleGroup:** omit id from option images ([b882fe5](https://github.com/alfadormx/astro.blocks/commit/b882fe5eff82189943f64bc7f8fad97da98b67ce))

### Features

- **styles:** add text-on and text-legible colour utilities ([64173e7](https://github.com/alfadormx/astro.blocks/commit/64173e7f70790b82f34c14b47ee775256419d895))
- **integration:** wrap markdown tables in a scroll container ([d92b9dc](https://github.com/alfadormx/astro.blocks/commit/d92b9dcebdc19573d5cd6985f26ab95616782ce9))
- **Toc:** add a table-of-contents block ([b560ff6](https://github.com/alfadormx/astro.blocks/commit/b560ff66c0a50436df253b0fbbbf33122175af08))

### Fixes

- **Button:** keep outline, ghost and link text legible on the page ([d543e97](https://github.com/alfadormx/astro.blocks/commit/d543e97cbf273f85121716dc7666a22efdc95d1d))
- **Button:** derive solid text colour from the fill ([ce576f2](https://github.com/alfadormx/astro.blocks/commit/ce576f2a697463090153d74b2a99b3bcbc20dcb5))
- **ToggleGroup:** drop option image ids at render ([8cc871d](https://github.com/alfadormx/astro.blocks/commit/8cc871d7fa4b33e1e3a81435030c700c995d19de))
- **Pager:** merge titled-link styling under the consumer's layers ([08f4753](https://github.com/alfadormx/astro.blocks/commit/08f4753f0c355fe91280e7029308aa4852d5e502))
- **Pricing:** let consumer order classes beat the highlighted default ([54cb241](https://github.com/alfadormx/astro.blocks/commit/54cb241a4a5205d7e2e602917f23cfae32b35cd1))

## 0.3.0 — 2026-11-26

### Features

- **Layout:** add a head slot ([1ccb75e](https://github.com/alfadormx/astro.blocks/commit/1ccb75e92ba0c74b457adb808bc417f11074238d))
- **Header:** add a languageToggle in the right zone ([06bdfad](https://github.com/alfadormx/astro.blocks/commit/06bdfad68756561ca24e2c5b7008cee9f3925908))
- **blocks:** render titles and short copy as inline rich text ([f0d3742](https://github.com/alfadormx/astro.blocks/commit/f0d3742dd42258bfef43a52021f6637241f6b182))

### Fixes

- **integration:** silence astro-icon when a site has no src/icons ([3dca54a](https://github.com/alfadormx/astro.blocks/commit/3dca54a9a942092c99d1a8270c7fff7818dd06a8))
- **blocks:** safelist sidebar grid ratios at every breakpoint ([a66450a](https://github.com/alfadormx/astro.blocks/commit/a66450a8f34d9df4e7c31d1fadef004823a7372b))
- **Footer:** use the muted token and drop the footnote margin ([e5e2aa7](https://github.com/alfadormx/astro.blocks/commit/e5e2aa799b7c1cb09dc25244af774aab5fbe2892))
- **integration:** pre-bundle leaflet for installed sites ([e413592](https://github.com/alfadormx/astro.blocks/commit/e413592ed772912ae0fb51c84b27a24594c9338d))
- **blocks:** render icon links once and keep og:image fields ([bbdcdf0](https://github.com/alfadormx/astro.blocks/commit/bbdcdf069df1830e8280af2c7ae91a060084b733))
  Metadata now renders the icon links. A custom layout that renders `<Favicons />` next to `<Metadata>` gets each icon twice: drop `<Favicons />`.
- **Item:** let mediaClass size an image ([bab8e40](https://github.com/alfadormx/astro.blocks/commit/bab8e405a5cff21bfcb6bd4004467bed32acb693))
- **ContentCarousel:** render the default slot once ([e166caf](https://github.com/alfadormx/astro.blocks/commit/e166caf0d4b8cfa151642c410ca144bdd051abf9))
- **blocks:** let Header and Footer take logo={false} ([cf2f80b](https://github.com/alfadormx/astro.blocks/commit/cf2f80b86d0c046bcc6c0e4769375e876b89c352))
- **Container:** keep air padding inside minHeight ([b4ba8bf](https://github.com/alfadormx/astro.blocks/commit/b4ba8bfa12821af13e4435c72bf2df1f5fdfe490))

## 0.2.0 — 2026-11-26

### Features

- **Background:** add alt for meaningful background images ([37831ee](https://github.com/alfadormx/astro.blocks/commit/37831ee22ecad43ef7a554ed2e5b64bbabc60079))
- **CallToAction:** add plain surface for full-bleed backgrounds ([42d4f27](https://github.com/alfadormx/astro.blocks/commit/42d4f273737b1a6780cfec3a2238c205e6c41dcf))
- **Hero:** add contentPosition for bottom-aligned copy ([a062a79](https://github.com/alfadormx/astro.blocks/commit/a062a795804c71eff93f6173f0aeeb0d01bb9858))

### Fixes

- **Hero:** let a consumer overlayClass replace the default wash ([4e79706](https://github.com/alfadormx/astro.blocks/commit/4e797061fe519bf1c5ed9b3a9c9424cf9b49702e))

## 0.1.1 — 2026-11-23

### Fixes

- **ContentCarousel:** stop animating nav button visibility ([a86b523](https://github.com/alfadormx/astro.blocks/commit/a86b523bf3a086b0d9f3cc143ac40f77dd4fc2f9))
- **Image:** allow aspectRatio alone for responsive layout ([a58e816](https://github.com/alfadormx/astro.blocks/commit/a58e816694da6bc981954cdd5b329da4fef697de))

## 0.1.0 — 2026-11-21

First tagged release. Install it in a site with `github:alfadormx/astro.blocks#v0.1.0&path:packages/blocks` and follow the Installing guide in the docs site for the required icon sets and setup.
