# Changelog

## [2.7.0] - 2026-12-16

### Features

- Let the Config set the order of Sections on the Portfolio ([#61](https://github.com/leomosley/create-boring-portfolio/pull/61))

## [2.6.0] - 2026-12-16

### Features

- Add a Papers Section linking to a PDF in public/ or a page such as arXiv ([#59](https://github.com/leomosley/create-boring-portfolio/pull/59))

## [2.5.0] - 2026-12-16

### Features

- Add an icon key for a favicon shared by every Site ([#56](https://github.com/leomosley/create-boring-portfolio/pull/56)) ([#57](https://github.com/leomosley/create-boring-portfolio/pull/57))

## [2.4.1] - 2026-12-16

### Fixes

- Show an icon for LinkedIn links ([#54](https://github.com/leomosley/create-boring-portfolio/pull/54)) ([#55](https://github.com/leomosley/create-boring-portfolio/pull/55))

## [2.4.0] - 2026-12-16

### Features

- Justify the intro and row description paragraphs ([#52](https://github.com/leomosley/create-boring-portfolio/pull/52)) ([#53](https://github.com/leomosley/create-boring-portfolio/pull/53))

## [2.3.0] - 2026-12-16

### Features

- Describe each work role and right align dates on the home page ([#51](https://github.com/leomosley/create-boring-portfolio/pull/51))

## [2.2.1] - 2026-12-16

### Fixes

- Make create work on Windows ([#47](https://github.com/leomosley/create-boring-portfolio/pull/47)) ([#48](https://github.com/leomosley/create-boring-portfolio/pull/48))

## [2.2.0] - 2026-12-16

### Features

- Add an opt-in link page with short links and thumbnails ([#45](https://github.com/leomosley/create-boring-portfolio/pull/45))

## [2.1.0] - 2026-12-16

### Features

- Show your real GitHub contribution calendar on the Portfolio ([#43](https://github.com/leomosley/create-boring-portfolio/pull/43))

## [2.0.0] - 2026-12-16

### Features

- Create a Portfolio from the portfolio Template ([#12](https://github.com/leomosley/create-boring-portfolio/pull/12))
- Detect the GitHub username and pre-fill prompts from GitHub ([#13](https://github.com/leomosley/create-boring-portfolio/pull/13))
- Add the By page Template and prompt ([#14](https://github.com/leomosley/create-boring-portfolio/pull/14))
- Add weighted Items with shadcn and Config examples ([#15](https://github.com/leomosley/create-boring-portfolio/pull/15))
- Add the github, rss, sitemap, vercel and vercel-analytics Items ([#16](https://github.com/leomosley/create-boring-portfolio/pull/16))
- Add context-aware runs and the Space Template ([#17](https://github.com/leomosley/create-boring-portfolio/pull/17))
- Add the friends, music-player, r6, wordmark and background Space Items ([#19](https://github.com/leomosley/create-boring-portfolio/pull/19))
- Answer every prompt with a flag and add agent setup instructions ([#21](https://github.com/leomosley/create-boring-portfolio/pull/21))
- Move create.boring-portfolio.dev into the repo and redesign it ([#22](https://github.com/leomosley/create-boring-portfolio/pull/22))
- Move example and by sites into the repo
- Drop the r6 Widget until r6fetch.cc allows any origin ([#18](https://github.com/leomosley/create-boring-portfolio/pull/18))
- Give every page and blog post a generated link preview image ([#41](https://github.com/leomosley/create-boring-portfolio/pull/41))

### Fixes

- Run shadcn correctly under npm create, skip build logs and protect non-empty folders ([#23](https://github.com/leomosley/create-boring-portfolio/pull/23))
- Start Items a Source fills empty and match By page link labels ([#24](https://github.com/leomosley/create-boring-portfolio/pull/24))
- Report already-added Items and document deploying the By page ([#25](https://github.com/leomosley/create-boring-portfolio/pull/25))
- Show expected errors as one line with exit code 1 ([#27](https://github.com/leomosley/create-boring-portfolio/pull/27))
- Deploy the Space from main or master ([#28](https://github.com/leomosley/create-boring-portfolio/pull/28))
- Serve the Config schema from create.boring-portfolio.dev ([#29](https://github.com/leomosley/create-boring-portfolio/pull/29))
- Clear dist on CLI build and rebuild when the Registry or Templates change

### Design

- Rebuild create.boring-portfolio.dev in the t3.codes taste ([#30](https://github.com/leomosley/create-boring-portfolio/pull/30))
- Cut the docs site down to the command, the Items and agents.md ([#31](https://github.com/leomosley/create-boring-portfolio/pull/31))
- Drop the Items list from the docs site ([#32](https://github.com/leomosley/create-boring-portfolio/pull/32))
- Rebuild the docs site after halaska.com with renders of the three sites ([#33](https://github.com/leomosley/create-boring-portfolio/pull/33))
- One intro paragraph with command and prompt copy rows under it ([#34](https://github.com/leomosley/create-boring-portfolio/pull/34))
- Shorten the docs site intro ([#35](https://github.com/leomosley/create-boring-portfolio/pull/35))
- Put the command and prompt inside the intro sentence ([#36](https://github.com/leomosley/create-boring-portfolio/pull/36))
- Stop the docs site frames jumping as they land, and show copies in a toast ([#37](https://github.com/leomosley/create-boring-portfolio/pull/37))
- Write the docs site copy in lowercase to match its vibe ([#38](https://github.com/leomosley/create-boring-portfolio/pull/38))
- Let the docs site frames actually slide in, with lighter webp renders ([#39](https://github.com/leomosley/create-boring-portfolio/pull/39))
- Give blog posts proper tables, code blocks and quotes ([#42](https://github.com/leomosley/create-boring-portfolio/pull/42))

### Refactors

- Remove a nested ternary from Config examples ([#26](https://github.com/leomosley/create-boring-portfolio/pull/26))

## [1.4.2] - 2024-11-03

### Fixes

- Install legacy-peer-deps

## [1.4.1] - 2024-11-03

### Fixes

- Remove next install

## [1.4.0] - 2024-10-30

### Features

- Ugrade to next 15

## [1.3.0] - 2024-10-25

### Features

- Update template

## [1.1.1] - 2024-05-11

### Features

- Add some eslint rules
- Added gql
- Update version dependencies and fix tests for jest 27
- Add serverless and react hook form templates
- Add react query templates
- Add eslint plugins for testing library and jest dom
- Improve node typescript backend template
- Add improved next.js frontend project
- Add eslint rule

### Fixes

- Remove package lock

### Refactors

- Cleanup
- Rename dev and start scripts
- Clean up of gql project to use better typing and structure

