#### 2.0.1 (2026-12-11)

##### Bug Fixes

- compact font fallback data ([#1410](https://github.com/yext/visual-editor/pull/1410)) ([a9017318](https://github.com/yext/visual-editor/commit/a901731851fb258c183dee932ee1d1f6776604b0))
- invalid font field value triggers react error ([#1409](https://github.com/yext/visual-editor/pull/1409)) ([272444d3](https://github.com/yext/visual-editor/commit/272444d39af966da5e457d4dfcb73448d636ef8b))

#### 2.0.0 (2026-12-07)

##### Chores

- upgrade puck to 0.24.2 ([#1404](https://github.com/yext/visual-editor/pull/1404)) ([8d285978](https://github.com/yext/visual-editor/commit/8d2859780f79e80a80d6dfae9a1ac12bcc554ba6))

##### New Features

- add stripHtml handlebars helper ([#1407](https://github.com/yext/visual-editor/pull/1407)) ([c0d2efe0](https://github.com/yext/visual-editor/commit/c0d2efe02df45f021bad453de56f1d67e59f9171))
- add yextve logs for Section Library revisions ([#1406](https://github.com/yext/visual-editor/pull/1406)) ([2239ccae](https://github.com/yext/visual-editor/commit/2239ccae06f4a6c308c84c11a5906a3db6154532))

#### 2.0.0-beta.15 (2026-12-01)

##### Chores

- layout assistant editing improvements ([#1399](https://github.com/yext/visual-editor/pull/1399)) ([0184ef1e](https://github.com/yext/visual-editor/commit/0184ef1ed2117bf4db83879301bb650028f1354e))

##### New Features

- remove layout from child url resolution ([#1402](https://github.com/yext/visual-editor/pull/1402)) ([98545e1f](https://github.com/yext/visual-editor/commit/98545e1ffb8ab5e8e89089f62920983af6fd861f))
- pass tracking query params to CTA links ([#1401](https://github.com/yext/visual-editor/pull/1401)) ([1609330e](https://github.com/yext/visual-editor/commit/1609330eff1cf05587b4cee9fcad0aead1f5ad76))
- add field for IncludeCount when dm_baseEntityCount exists ([#1397](https://github.com/yext/visual-editor/pull/1397)) ([0e2bf431](https://github.com/yext/visual-editor/commit/0e2bf431ef81dd73c75d5dab10dbd50aca70488d))

#### 2.0.0-beta.14 (2026-11-20)

##### New Features

- restore dev releases ([#1393](https://github.com/yext/visual-editor/pull/1393)) ([316158ba](https://github.com/yext/visual-editor/commit/316158ba1cd3ec8b464c3ba29f9b645935c2e447))

##### Bug Fixes

- custom fonts fail to load in section-library editors ([#1395](https://github.com/yext/visual-editor/pull/1395)) ([50c8140f](https://github.com/yext/visual-editor/commit/50c8140f9d440cb25ebcc48784f2c1e9ff887f46))
- prevent local-editor server-rendering crash ([#1394](https://github.com/yext/visual-editor/pull/1394)) ([022bf16c](https://github.com/yext/visual-editor/commit/022bf16caf3bd1fa696abcffb5ee4dd9ac865d52))

#### 2.0.0-beta.13 (2026-11-18)

##### New Features

- allow custom entity types for locator ([#1392](https://github.com/yext/visual-editor/pull/1392)) ([8b00d1ca](https://github.com/yext/visual-editor/commit/8b00d1ca7bc48f5475a2767275faf77a2106e242))
- add locator auto-search option ([#1391](https://github.com/yext/visual-editor/pull/1391)) ([f8086171](https://github.com/yext/visual-editor/commit/f808617149c79eeffde1af93002694ae58ae4ccc))
- add km/mi toggle and default distance unit option ([#1390](https://github.com/yext/visual-editor/pull/1390)) ([6699da74](https://github.com/yext/visual-editor/commit/6699da748edb4c6cc8dcc46de89c3e81ce342c3e))
- improve usage of kg fields in layout generation ([#1388](https://github.com/yext/visual-editor/pull/1388)) ([3ef25104](https://github.com/yext/visual-editor/commit/3ef25104e83e2f0030d6c74425110b01a251a5ca))

#### 2.0.0-beta.12 (2026-11-13)

##### Chores

- upgrade playwrite and adjust local layout gen ([#1387](https://github.com/yext/visual-editor/pull/1387)) ([5a337716](https://github.com/yext/visual-editor/commit/5a337716170dd684b7b69ebc27ee992bff3eedbd))

##### New Features

- add optional field type ([#1389](https://github.com/yext/visual-editor/pull/1389)) ([72bb1ee3](https://github.com/yext/visual-editor/commit/72bb1ee36179702cf03db64c209f19e06958c7ce))
- add new tab option to Locator ([#1385](https://github.com/yext/visual-editor/pull/1385)) ([9bc4e0fb](https://github.com/yext/visual-editor/commit/9bc4e0fb79ac1d17349b6282b904bd9cb55a9768))

#### 2.0.0-beta.11 (2026-11-06)

##### Bug Fixes

- adjust transforms logic ([#1383](https://github.com/yext/visual-editor/pull/1383)) ([27256d20](https://github.com/yext/visual-editor/commit/27256d20bc560d2fca7bbbd0c1c64bb4bb547824))
- layout generation edge cases ([#1384](https://github.com/yext/visual-editor/pull/1384)) ([315fa819](https://github.com/yext/visual-editor/commit/315fa81998f2f83ddf9bb3b1c022e99c044a2013))

#### 2.0.0-beta.10 (2026-11-06)

##### New Features

- infer zod schema for layout generation ([#1382](https://github.com/yext/visual-editor/pull/1382)) ([70faea78](https://github.com/yext/visual-editor/commit/70faea78e99c9d346962ed14da784d5ada1c4af9))

##### Bug Fixes

- tooltips appearing for styled fields ([#1381](https://github.com/yext/visual-editor/pull/1381)) ([b75e50f4](https://github.com/yext/visual-editor/commit/b75e50f42a8070657681fdfa509809c5ae529a8c))

#### 2.0.0-beta.9 (2026-11-04)

##### Bug Fixes

- handle permission changes for layout generation ([#1378](https://github.com/yext/visual-editor/pull/1378)) ([d3741c3d](https://github.com/yext/visual-editor/commit/d3741c3d0e4b78bf8f82fe0601cd4be14b7c7fc4))

#### 2.0.0-beta.8 (2026-11-04)

##### New Features

- re-add field transforms work ([#1377](https://github.com/yext/visual-editor/pull/1377)) ([5bda26b7](https://github.com/yext/visual-editor/commit/5bda26b7a95444fd5bf0902881049d4cd84d99e1))

##### Bug Fixes

- analytics for section libraries ([#1379](https://github.com/yext/visual-editor/pull/1379)) ([b997bd33](https://github.com/yext/visual-editor/commit/b997bd3358e5911160ca9b03ab3868072354fadc))

#### 2.0.0-beta.7 (2026-11-03)

##### Chores

- upgrade to puck 0.24.0 ([#1375](https://github.com/yext/visual-editor/pull/1375)) ([1aa6b158](https://github.com/yext/visual-editor/commit/1aa6b1589aaecf1b0667127b2df2ee4396f67b39))

##### New Features

- intent page generation ([#1372](https://github.com/yext/visual-editor/pull/1372)) ([000a24eb](https://github.com/yext/visual-editor/commit/000a24eb38e0f91d9a617e54a0a616a56243e71e))
- layout generation ([#1370](https://github.com/yext/visual-editor/pull/1370)) ([c13ca3c0](https://github.com/yext/visual-editor/commit/c13ca3c04f852aeea1da36f34e5815e8438a4f5f))
- add directory list textTransform ([#1371](https://github.com/yext/visual-editor/pull/1371)) ([4e0daae4](https://github.com/yext/visual-editor/commit/4e0daae412ef48d25b0405cef43745de6294c315))

##### Refactors

- miscellaneous layout generation follow ups ([#1376](https://github.com/yext/visual-editor/pull/1376)) ([d710d229](https://github.com/yext/visual-editor/commit/d710d229870e716196db90820b6d18a76529e9c1))
- move prompts to alpha ([#1374](https://github.com/yext/visual-editor/pull/1374)) ([691e6efc](https://github.com/yext/visual-editor/commit/691e6efc002fb55f82541f9c4c86e40a6002f0aa))

#### 2.0.0-beta.6 (2026-10-19)

##### Chores

- upgrade handlebars ([#1367](https://github.com/yext/visual-editor/pull/1367)) ([fabf297e](https://github.com/yext/visual-editor/commit/fabf297e8de4406a7563ea9cf982c9695816bcfd))

##### Bug Fixes

- use accounts/me for section library revision lookup ([#1368](https://github.com/yext/visual-editor/pull/1368)) ([ad6015b1](https://github.com/yext/visual-editor/commit/ad6015b107fd9402b46b6bc8d18c4646914703cd))

#### 2.0.0-beta.5 (2026-10-15)

##### Chores

- upgrade puck to 0.22.4 ([#1365](https://github.com/yext/visual-editor/pull/1365)) ([621b7ab3](https://github.com/yext/visual-editor/commit/621b7ab3b7d61cd640990e98b80bdc9c7ff98aa5))

##### New Features

- add new rename migration ([#1366](https://github.com/yext/visual-editor/pull/1366)) ([808ffc17](https://github.com/yext/visual-editor/commit/808ffc17718353dd4759697bf06aafd44f82f558))
- add fieldTransforms support for basicSelector, styled* fields, price, and code field types ([#1359](https://github.com/yext/visual-editor/pull/1359)) ([56e75a9e](https://github.com/yext/visual-editor/commit/56e75a9e3ca28fcab22e723de8d847cdfb87587a))
- add support for fieldTransforms ([#1355](https://github.com/yext/visual-editor/pull/1355)) ([5f262a4c](https://github.com/yext/visual-editor/commit/5f262a4c64db8e6d602af59e1b3f58c88022defc))

##### Bug Fixes

- revert fieldTransforms ([#1364](https://github.com/yext/visual-editor/pull/1364)) ([2051df9a](https://github.com/yext/visual-editor/commit/2051df9a3349e6c9f379e1cc7b1042ac769097c6))
- normalize locales in breadcrumbs schema ([#1362](https://github.com/yext/visual-editor/pull/1362)) ([92092199](https://github.com/yext/visual-editor/commit/92092199f6ca6aff35f507a48b3478253d4ef57d))
- breadcrumbs schema ([#1361](https://github.com/yext/visual-editor/pull/1361)) ([e52a972f](https://github.com/yext/visual-editor/commit/e52a972fd14fb64019eedfff872897f02b3db28e))
- restore local-dev RTF editor ([#1357](https://github.com/yext/visual-editor/pull/1357)) ([c7caa1a3](https://github.com/yext/visual-editor/commit/c7caa1a3dcf30cd0581dbfa9de327bc9831dcebf))

#### 2.0.0-beta.4 (2026-10-07)

##### Chores

- improve convert-template error messages ([#1353](https://github.com/yext/visual-editor/pull/1353)) ([f5153f9b](https://github.com/yext/visual-editor/commit/f5153f9bff14dffb05afa2ecf73c9b99b8c47689))

##### New Features

- support complete list items in itemSource ([#1354](https://github.com/yext/visual-editor/pull/1354)) ([20256417](https://github.com/yext/visual-editor/commit/2025641768a83652a04c629ae31f9e4d53ba24c6))

##### Bug Fixes

- allow built-ins to pass validation ([#1356](https://github.com/yext/visual-editor/pull/1356)) ([a3d116c2](https://github.com/yext/visual-editor/commit/a3d116c2db9a515394fc6f4d72d74039b45a31dd))
- restore local-editor image modal ([#1351](https://github.com/yext/visual-editor/pull/1351)) ([0ef10c49](https://github.com/yext/visual-editor/commit/0ef10c49b962bb73b95b52f4b07dae6b579b7ad0))
- adjust yextve validate and deploy commands ([#1352](https://github.com/yext/visual-editor/pull/1352)) ([4c8711f2](https://github.com/yext/visual-editor/commit/4c8711f27ca9ef2dd2cc1b28ae7e0ae3af5dff83))

#### 2.0.0-beta.3 (2026-10-05)

##### New Features

- fully custom schema ([#1344](https://github.com/yext/visual-editor/pull/1344)) ([8b3417e5](https://github.com/yext/visual-editor/commit/8b3417e5997dd1d86c2d3b9f132e10eb80e96223))
- preserve q param in language dropdown ([#1345](https://github.com/yext/visual-editor/pull/1345)) ([46507e0b](https://github.com/yext/visual-editor/commit/46507e0b70f8a27dc715ba9cfcd3ebad0bbd41a9))

##### Bug Fixes

- app icon dom nesting ([#1350](https://github.com/yext/visual-editor/pull/1350)) ([ae18e086](https://github.com/yext/visual-editor/commit/ae18e086a400b94f35f791b2bc60a0ab5008ea83))
- disallow atoms from MainContent ([#1347](https://github.com/yext/visual-editor/pull/1347)) ([836f5474](https://github.com/yext/visual-editor/commit/836f5474f4b4c29fa7a720afb5f39b04d8e08a93))
- xs variant for rtf ([#1349](https://github.com/yext/visual-editor/pull/1349)) ([ad9f4e5c](https://github.com/yext/visual-editor/commit/ad9f4e5c987f092b5a01115a6f1b37ea081d39f6))

#### 2.0.0-beta.2 (2026-10-02)

##### New Features

- add npm release tags by major version and identifier ([#1341](https://github.com/yext/visual-editor/pull/1341)) ([214b6c58](https://github.com/yext/visual-editor/commit/214b6c5847d66ca9e1ec38f563c6f3a5218fed0d))
- loosen itemSource mapping requirements ([#1283](https://github.com/yext/visual-editor/pull/1283)) ([34edfb5f](https://github.com/yext/visual-editor/commit/34edfb5fbc3adeb93a1900653a11d88f30c96b6a))

##### Bug Fixes

- reduce request frequency in deploy script ([#1340](https://github.com/yext/visual-editor/pull/1340)) ([96594cf7](https://github.com/yext/visual-editor/commit/96594cf779682e53d2fc808d6502a507404c4d48))

#### 2.0.0-beta.1 (2026-09-29)

##### Chores

- remove OOTB components and build ([#1321](https://github.com/yext/visual-editor/pull/1321)) ([df6dc146](https://github.com/yext/visual-editor/commit/df6dc14690e174c1abaada119d63b650c397f106))
- merge changes from main ([#1313](https://github.com/yext/visual-editor/pull/1313)) ([a27a50a1](https://github.com/yext/visual-editor/commit/a27a50a152e1c8f8824ae40b857f5dd70d7c182d))
- adjust section library exports ([#1312](https://github.com/yext/visual-editor/pull/1312)) ([d77bb832](https://github.com/yext/visual-editor/commit/d77bb832247f8abe17cf1d11c6b973a5378eb088))
- convert section library scripts to cli commands ([#1305](https://github.com/yext/visual-editor/pull/1305)) ([f19c69df](https://github.com/yext/visual-editor/commit/f19c69df47142a7ec1056223b191f6e3df0354c5))
- minor cli improvements ([#1304](https://github.com/yext/visual-editor/pull/1304)) ([fc559f42](https://github.com/yext/visual-editor/commit/fc559f426dd5fa4d002f2c59ca392764e4c79269))
- fix bugs in template conversion script ([#1295](https://github.com/yext/visual-editor/pull/1295)) ([81b8d2a3](https://github.com/yext/visual-editor/commit/81b8d2a397b5fe763a3ba5971613dc33e97e4d8a))
- fix bugs in template conversion script ([35f096aa](https://github.com/yext/visual-editor/commit/35f096aaaf7eb3e2f306dfc3f3ce976f736caaff))
- update js-yaml version ([#1286](https://github.com/yext/visual-editor/pull/1286)) ([46c322fd](https://github.com/yext/visual-editor/commit/46c322fd11ec5fef319d4bf63a75be1556e4adfa))

##### Documentation Changes

- update for removal of OOTB components ([#1322](https://github.com/yext/visual-editor/pull/1322)) ([fe09d5e2](https://github.com/yext/visual-editor/commit/fe09d5e2892195be3fb3ca765509c1302ffb1865))

##### New Features

- add location param to locator url ([#1335](https://github.com/yext/visual-editor/pull/1335)) ([7561f687](https://github.com/yext/visual-editor/commit/7561f68755fc2ef2ccd7e5c7cf225f2e2b5cfd3b))
- allow deploy to run non-interactively ([#1334](https://github.com/yext/visual-editor/pull/1334)) ([97ccf52d](https://github.com/yext/visual-editor/commit/97ccf52d9adf4e552fda7ada9acddd4688900c53))
- allow 6 columns in grid ([#1320](https://github.com/yext/visual-editor/pull/1320)) ([5a9387c8](https://github.com/yext/visual-editor/commit/5a9387c81c189e968a05ed0645faf2b55d0713b3))
- i18n cli scripts for section libraries ([#1319](https://github.com/yext/visual-editor/pull/1319)) ([d938519c](https://github.com/yext/visual-editor/commit/d938519c9c262cd157ab96fc28d61a24dba71b48))
- support section library migrations ([#1318](https://github.com/yext/visual-editor/pull/1318)) ([cc85005c](https://github.com/yext/visual-editor/commit/cc85005c7c9789d032b246907a596118fa336251))
- extend i18n for section libraries ([#1316](https://github.com/yext/visual-editor/pull/1316)) ([b96742cc](https://github.com/yext/visual-editor/commit/b96742cc79aa1875487e6a2eb87324e7b875e372))
- qol improvements for deploy script ([#1315](https://github.com/yext/visual-editor/pull/1315)) ([984607ac](https://github.com/yext/visual-editor/commit/984607ac0a454b2238e6a834af9f2e06c593e839))
- enable preview image upload for layouts ([#1308](https://github.com/yext/visual-editor/pull/1308)) ([29c81c2a](https://github.com/yext/visual-editor/commit/29c81c2a0b71e4002e11152af39523fbca1cb2c1))
- allow multiple entity layouts in a section library ([#1303](https://github.com/yext/visual-editor/pull/1303)) ([e5d493f7](https://github.com/yext/visual-editor/commit/e5d493f7be3d27d05722bc3544570773645faea0))
- add Section library deploy script ([#1293](https://github.com/yext/visual-editor/pull/1293)) ([431406ba](https://github.com/yext/visual-editor/commit/431406ba3f1ac63b0c0420a2523483b563b5a888))
- include header/footer in directory/locator layouts in template conversion script ([#1299](https://github.com/yext/visual-editor/pull/1299)) ([6a9a3f76](https://github.com/yext/visual-editor/commit/6a9a3f767810f1b536ebca2bfb593f137cec49e7))
- section library validate command ([#1297](https://github.com/yext/visual-editor/pull/1297)) ([e676f509](https://github.com/yext/visual-editor/commit/e676f509099a93c3f0869748319421e56a328c0d))
- add local-editor and exports for templates ([#1292](https://github.com/yext/visual-editor/pull/1292)) ([44402b34](https://github.com/yext/visual-editor/commit/44402b34ac0e6eb4567097cc853128f4bd3c8f6f))
- edit url uses SECTION_LIBRARY_REVISION_ID ([#1294](https://github.com/yext/visual-editor/pull/1294)) ([14b2e2a3](https://github.com/yext/visual-editor/commit/14b2e2a30330df364abe4a2a0a156df1f35d65d9))
- edit url uses SECTION_LIBRARY_REVISION_ID ([76bbf82a](https://github.com/yext/visual-editor/commit/76bbf82adcc084b6c659706a28a574f7058d747f))
- add template conversion script ([#1291](https://github.com/yext/visual-editor/pull/1291)) ([3b67c053](https://github.com/yext/visual-editor/commit/3b67c0530e3a1dcd762d4fa49e45e0972b8f0f3b))
- add Directory and Locator to the Section Library starter ([#1290](https://github.com/yext/visual-editor/pull/1290)) ([87da57cb](https://github.com/yext/visual-editor/commit/87da57cb9171e42e450dbedee8c15fc1dc3d99b0))
- support section library repo structure ([#1287](https://github.com/yext/visual-editor/pull/1287)) ([1a8e677a](https://github.com/yext/visual-editor/commit/1a8e677a7daac1f3cc10821ede815a86e689f983))

##### Bug Fixes

- reduce max preview image size to 1 mb ([#1325](https://github.com/yext/visual-editor/pull/1325)) ([2073a218](https://github.com/yext/visual-editor/commit/2073a21870bb07e7140e48291bc43d091fae4134))
- dedupe categories ([#1314](https://github.com/yext/visual-editor/pull/1314)) ([0c3a2bc0](https://github.com/yext/visual-editor/commit/0c3a2bc017a6036cc0119ffd8933b725a2cfd962))
- remove yext prefix from layout component ids and analytics names ([#1311](https://github.com/yext/visual-editor/pull/1311)) ([29ff7152](https://github.com/yext/visual-editor/commit/29ff7152db55b01108ae47dddbbea978138df515))
- updates to directory/locator and template migration scripts ([#1310](https://github.com/yext/visual-editor/pull/1310)) ([6e6514f9](https://github.com/yext/visual-editor/commit/6e6514f9cb6c846b2df0e5e487b5f2523d36b425))
- align api ([#1307](https://github.com/yext/visual-editor/pull/1307)) ([3aeccb39](https://github.com/yext/visual-editor/commit/3aeccb39d07dbd06e67ee7903cdf62b084a0b57b))
- complex fields in local editor ([#1301](https://github.com/yext/visual-editor/pull/1301)) ([b505321e](https://github.com/yext/visual-editor/commit/b505321e3c1f14c182a5a2f660023e3dee318d26))
- add ora dependency ([#1300](https://github.com/yext/visual-editor/pull/1300)) ([7696ca78](https://github.com/yext/visual-editor/commit/7696ca782b05fdbfe60bc264c2c9642deda27221))
- preserve directory card data ([#1284](https://github.com/yext/visual-editor/pull/1284)) ([7f3bd989](https://github.com/yext/visual-editor/commit/7f3bd989d8e735265c2066c761b1e7a8319c66cf))

#### 1.4.8 (2026-09-02)

##### Bug Fixes

- update footer links to be translatableString ([#1309](https://github.com/yext/visual-editor/pull/1309)) ([bed2adec](https://github.com/yext/visual-editor/commit/bed2adecbe042352709b7673ffb6866e3546aa7b))

#### 1.4.7 (2026-09-01)

##### New Features

- add keyword display name to locator ([#1306](https://github.com/yext/visual-editor/pull/1306)) ([819af72a](https://github.com/yext/visual-editor/commit/819af72ae9405795ba87665ed0463cb3e89e912d))

##### Bug Fixes

- spacing for blank links in header and footer ([#1302](https://github.com/yext/visual-editor/pull/1302)) ([b04cfd5f](https://github.com/yext/visual-editor/commit/b04cfd5fb4265f25f324d05ee8eeabdee2bae20a))

#### 1.4.6 (2026-08-26)

##### New Features

- add phone number to hero section ([#1298](https://github.com/yext/visual-editor/pull/1298)) ([5254dfcb](https://github.com/yext/visual-editor/commit/5254dfcb35f1e31b1cd492e69cba21ec6c8a2bf9))
- allow indexing of lists in embedded fields ([#1288](https://github.com/yext/visual-editor/pull/1288)) ([480c2149](https://github.com/yext/visual-editor/commit/480c2149d178f2712e4f5bd60410130d992cd67d))

#### 1.4.5 (2026-08-13)

##### Chores

- update js-yaml version ([#1286](https://github.com/yext/visual-editor/pull/1286)) ([46c322fd](https://github.com/yext/visual-editor/commit/46c322fd11ec5fef319d4bf63a75be1556e4adfa))

##### Bug Fixes

- preserve directory card data ([#1284](https://github.com/yext/visual-editor/pull/1284)) ([7f3bd989](https://github.com/yext/visual-editor/commit/7f3bd989d8e735265c2066c761b1e7a8319c66cf))

#### 1.4.4 (2026-08-07)

##### New Features

- add image styling props for expanded header and footer images ([#1282](https://github.com/yext/visual-editor/pull/1282)) ([763b8ea9](https://github.com/yext/visual-editor/commit/763b8ea90fb7bbd0081ecafa4ab616dcf16d5e96))

##### Other Changes

- v1.4.4 ([2e1d39d6](https://github.com/yext/visual-editor/commit/2e1d39d6f076176400b558000cbfcc278ad51806))
- v1.4.4 ([da53dd17](https://github.com/yext/visual-editor/commit/da53dd1794c340271f3b8dc3b5f95de7cacb5d21))

#### 1.4.3 (2026-08-04)

##### Chores

- set js-yaml override to avoid vulnerability ([#1277](https://github.com/yext/visual-editor/pull/1277)) ([a6c28b52](https://github.com/yext/visual-editor/commit/a6c28b524360d215cdd2f8c3f251221d0ec7d37b))

##### New Features

- override links in directory cards ([#1279](https://github.com/yext/visual-editor/pull/1279)) ([a7d9aaa7](https://github.com/yext/visual-editor/commit/a7d9aaa7f6705129efa093af096ec258d10922bb))
- add image fill prop ([#1280](https://github.com/yext/visual-editor/pull/1280)) ([8a182870](https://github.com/yext/visual-editor/commit/8a182870e3abe1c043ddef1936489932e41b886d))
- add option to show both distances in locator cards ([#1281](https://github.com/yext/visual-editor/pull/1281)) ([5de21ea8](https://github.com/yext/visual-editor/commit/5de21ea856ea4390894c808dae11a4eaa420db48))

#### 1.4.2 (2026-07-23)

##### New Features

- numeric embedded fields ([#1275](https://github.com/yext/visual-editor/pull/1275)) ([53622bfc](https://github.com/yext/visual-editor/commit/53622bfc95b3cddd0ad492c27083407d35ac37b5))

##### Bug Fixes

- editor header padding ([#1274](https://github.com/yext/visual-editor/pull/1274)) ([94230677](https://github.com/yext/visual-editor/commit/94230677c4f3f32e2b302e5eefaf7e60bb82ad82))

#### 1.4.1 (2026-07-17)

##### Bug Fixes

- pin npm version used in publish ([#1270](https://github.com/yext/visual-editor/pull/1270)) ([8cba4f7a](https://github.com/yext/visual-editor/commit/8cba4f7a2ed55c8e558b63dc54eb70e9b9473caf))

#### 1.4.0 (2026-07-17)

##### Chores

- upgrade puck to 0.22.2 ([#1269](https://github.com/yext/visual-editor/pull/1269)) ([9fa34d26](https://github.com/yext/visual-editor/commit/9fa34d26157d9cc8574b2cdb10171f7ccdb60cac))

##### New Features

- use breadcrumbPrefix as slug for DM Root entities ([#1268](https://github.com/yext/visual-editor/pull/1268)) ([83be9ed9](https://github.com/yext/visual-editor/commit/83be9ed9b758e3e27ebdcd74e8bb4639dc5e724a))
- support multiline strings in getDefaultRTF ([#1267](https://github.com/yext/visual-editor/pull/1267)) ([fb9da3c7](https://github.com/yext/visual-editor/commit/fb9da3c7eb18598a53c0b6b20c5dc01ce1724fe6))
- add tooltip to itemSource for mapping requirements ([#1266](https://github.com/yext/visual-editor/pull/1266)) ([f60905ad](https://github.com/yext/visual-editor/commit/f60905ad24812368a0f246bdf8e16cae3287c193))
- support analytics for custom code section ([#1262](https://github.com/yext/visual-editor/pull/1262)) ([2f068279](https://github.com/yext/visual-editor/commit/2f068279242b6f75447bd11998bed9bb0a34e64f))

##### Bug Fixes

- render correct font on Default font label ([#1264](https://github.com/yext/visual-editor/pull/1264)) ([a46fa45b](https://github.com/yext/visual-editor/commit/a46fa45bd5e058023707070a5feaae163892bdc6))
- use Radix popover for ColorSelector ([#1263](https://github.com/yext/visual-editor/pull/1263)) ([8eca4e9b](https://github.com/yext/visual-editor/commit/8eca4e9b180503fc6bfaabbb05e99e4b2de284c2))

#### 1.3.4 (2026-07-07)

##### Chores

- split locator up into smaller files ([#1238](https://github.com/yext/visual-editor/pull/1238)) ([cafaf4d9](https://github.com/yext/visual-editor/commit/cafaf4d9d4431df5c74a037a5483bf914702c224))
- update esbuild ([#1240](https://github.com/yext/visual-editor/pull/1240)) ([dfe66fb2](https://github.com/yext/visual-editor/commit/dfe66fb2c60deae78d0edbe871270d9f4672131f))

##### New Features

- add showIncludeCaretField option to StyledLinkField ([#1245](https://github.com/yext/visual-editor/pull/1245)) ([9181469b](https://github.com/yext/visual-editor/commit/9181469bccde619e0e927b983a62cd4d7d242261))

##### Bug Fixes

- favicons tags ([#1258](https://github.com/yext/visual-editor/pull/1258)) ([f7d31e3b](https://github.com/yext/visual-editor/commit/f7d31e3b47c0302bd83552d7bde7fbb9a4224345))
- complex images in hero/promo background image ([#1253](https://github.com/yext/visual-editor/pull/1253)) ([e1204dcb](https://github.com/yext/visual-editor/commit/e1204dcb94b5cc663a6cee6cdbb4b19cbd24b6c4))
- locator mobile test ([#1251](https://github.com/yext/visual-editor/pull/1251)) ([f23f7ee6](https://github.com/yext/visual-editor/commit/f23f7ee67d199f257d0a4c83cb0ce3e2c2e8ea63))

#### 1.3.3 (2026-06-12)

##### New Features

- add additional fields in Professional Hero ([#1234](https://github.com/yext/visual-editor/pull/1234)) ([d03f15f4](https://github.com/yext/visual-editor/commit/d03f15f405f3d71f1a24dbf980ac08dcdc5a7f19))
- mapbox uses YEXT_MAPBOX_API_KEY ([#1227](https://github.com/yext/visual-editor/pull/1227)) ([9467295b](https://github.com/yext/visual-editor/commit/9467295beb7a57acbdd2a2cf45786df587c745ef))
- text satisfies rich_text selectors ([#1229](https://github.com/yext/visual-editor/pull/1229)) ([18d19723](https://github.com/yext/visual-editor/commit/18d197233b6b5c76b1f1d576b97466194ff6d69b))

##### Bug Fixes

- remove separate locator results scrollbar for mobile ([#1237](https://github.com/yext/visual-editor/pull/1237)) ([e211f13c](https://github.com/yext/visual-editor/commit/e211f13c5bad860aecc76623ff1f6e816854ef3c))
- squished email icon ([#1232](https://github.com/yext/visual-editor/pull/1232)) ([67e03aa2](https://github.com/yext/visual-editor/commit/67e03aa2d04e2410f49d1fe3127ad8ec91652726))

#### 1.3.2 (2026-06-02)

##### New Features

- pass comingSoon into HoursTable and HoursStatus ([#1223](https://github.com/yext/visual-editor/pull/1223)) ([d48f1dbc](https://github.com/yext/visual-editor/commit/d48f1dbc0c51a54cc952ef67dd64a86ed5c0d3b7))

##### Bug Fixes

- comingSoon in locator results ([#1225](https://github.com/yext/visual-editor/pull/1225)) ([3768f5d3](https://github.com/yext/visual-editor/commit/3768f5d3a0b7436a28b19693911da050002ef8f9))

#### 1.3.1 (2026-05-19)

##### Bug Fixes

- primary locale url normalization ([#1219](https://github.com/yext/visual-editor/pull/1219)) ([f1c1465c](https://github.com/yext/visual-editor/commit/f1c1465c42242fd5bd2318dda8c88fe79c3910cd))

#### 1.3.0 (2026-05-18)

##### Bug Fixes

- use display name for multiple linked entities warning ([#1217](https://github.com/yext/visual-editor/pull/1217)) ([c253d9ef](https://github.com/yext/visual-editor/commit/c253d9ef3a0c1d2f3648d284eb3247fe53456e34))

#### 1.3.0-alpha.2 (2026-05-18)

##### New Features

- improve warning message for multiple linked entities ([#1216](https://github.com/yext/visual-editor/pull/1216)) ([517ed851](https://github.com/yext/visual-editor/commit/517ed851aa92ada6b750bd84285073beebe93607))

##### Bug Fixes

- embedded field pickers in mapping are not scoped ([#1215](https://github.com/yext/visual-editor/pull/1215)) ([38be7643](https://github.com/yext/visual-editor/commit/38be7643f9ecc57d664b62c3990eab9094999dce))

#### 1.3.0-alpha.1 (2026-05-14)

##### Chores

- make toPuckFields a runtime adapter instead of a TS cast ([#1211](https://github.com/yext/visual-editor/pull/1211)) ([360d9e2a](https://github.com/yext/visual-editor/commit/360d9e2a8b08099f58792b320b4ab8297c21bfa5))
- prevent shell injection in github action (vuln-44055) ([#1185](https://github.com/yext/visual-editor/pull/1185)) ([ebec8fb8](https://github.com/yext/visual-editor/commit/ebec8fb8f7aa02ea8b942a97bc4b52641c62e628))
- upgrade pnpm to 10.33.0 ([#1171](https://github.com/yext/visual-editor/pull/1171)) ([1507a012](https://github.com/yext/visual-editor/commit/1507a012408950026da5456891db5a614170b423))

##### New Features

- allow editing of the directory card's title ([#1208](https://github.com/yext/visual-editor/pull/1208)) ([838faf32](https://github.com/yext/visual-editor/commit/838faf32e31a45d8686271fe265ac13b7619d4cb))
- add support for Linked Entity Slots ([#1210](https://github.com/yext/visual-editor/pull/1210)) ([80a193e3](https://github.com/yext/visual-editor/commit/80a193e342691a3d094bfa3799b81619734b64ef))
- add framework for linked entity mapping ([#1206](https://github.com/yext/visual-editor/pull/1206)) ([a736d119](https://github.com/yext/visual-editor/commit/a736d11927b324760cbd791daea4c95d6278388a))
- allow boolean display fields in locator ([#1207](https://github.com/yext/visual-editor/pull/1207)) ([5fef9a82](https://github.com/yext/visual-editor/commit/5fef9a822175f250c92585f3311d6ce37ea3d872))
- add styledImage option for fields ([#1202](https://github.com/yext/visual-editor/pull/1202)) ([a296e4b0](https://github.com/yext/visual-editor/commit/a296e4b0d3029f52b48925730cb5aa02f8769990))
- add styledPageSection option to field ([#1200](https://github.com/yext/visual-editor/pull/1200)) ([cc682be7](https://github.com/yext/visual-editor/commit/cc682be73c8315f11fdd5b4fab4a000a0c7e7c49))
- add styledLink option for fields ([#1199](https://github.com/yext/visual-editor/pull/1199)) ([cd5c81d8](https://github.com/yext/visual-editor/commit/cd5c81d8eb2487691ea8fb1d73a1413fa0cbc10a))
- add styledButton option for fields ([#1198](https://github.com/yext/visual-editor/pull/1198)) ([cf6564c3](https://github.com/yext/visual-editor/commit/cf6564c332abae30b1b1ace622cc173789bd4900))
- support using custom image for map pin icon in locator ([#1194](https://github.com/yext/visual-editor/pull/1194)) ([9b796aed](https://github.com/yext/visual-editor/commit/9b796aed2ab39cb825102936d00a1e59811110c2))
- add 'styledText' fieldType ([#1197](https://github.com/yext/visual-editor/pull/1197)) ([f881e026](https://github.com/yext/visual-editor/commit/f881e026bb9256b59bbd92bae74b2f2d91045915))
- allow Other color option in basicSelector ([#1183](https://github.com/yext/visual-editor/pull/1183)) ([d3bf7394](https://github.com/yext/visual-editor/commit/d3bf7394f1865c994717ae2a8c3043da25a11f62))
- handle single linked entity field ([#1167](https://github.com/yext/visual-editor/pull/1167)) ([2e76a4be](https://github.com/yext/visual-editor/commit/2e76a4be74ebeb2e7aae56556c1d573a7a80af5a))

##### Bug Fixes

- use ids to map categories to schema ([#1187](https://github.com/yext/visual-editor/pull/1187)) ([77cdb111](https://github.com/yext/visual-editor/commit/77cdb11163e16e869506b9132bd50bb3a5021d5b))
- images in Grid would stretch to fit the container ([#1204](https://github.com/yext/visual-editor/pull/1204)) ([54bd67c8](https://github.com/yext/visual-editor/commit/54bd67c8ad24da71702a6e822bb7155e34ba42b4))
- hide components with missing entity data ([#1159](https://github.com/yext/visual-editor/pull/1159)) ([1f82905a](https://github.com/yext/visual-editor/commit/1f82905aa577487f277ceb15a443ea0464231059))
- footer logo migration ([#1193](https://github.com/yext/visual-editor/pull/1193)) ([9aee0a65](https://github.com/yext/visual-editor/commit/9aee0a65a4ace3bcb1830ef1b945a3426bb1ddd1))
- handle product price struct ([#1175](https://github.com/yext/visual-editor/pull/1175)) ([67fd06ca](https://github.com/yext/visual-editor/commit/67fd06ca54f9cdae107455760056bd0662538de6))
- localStorage history state not loading ([#1173](https://github.com/yext/visual-editor/pull/1173)) ([73592275](https://github.com/yext/visual-editor/commit/7359227574c603c9b440290b019d1477b89e0a82))
- cta outline variant colors ([#1165](https://github.com/yext/visual-editor/pull/1165)) ([f9c30fef](https://github.com/yext/visual-editor/commit/f9c30feff4d87e81ebcd8c0c5a2adc9e6f8e8d80))

##### Refactors

- remove YextField ([#1201](https://github.com/yext/visual-editor/pull/1201)) ([37f1f542](https://github.com/yext/visual-editor/commit/37f1f542b96b23004693ef478b0821755c2a0ed2))
- add entityField type ([#1196](https://github.com/yext/visual-editor/pull/1196)) ([a3fe737e](https://github.com/yext/visual-editor/commit/a3fe737ea4bf230cd38e25de33de6ea398b4efe5))
- update dynamicOptionsSelector ([#1195](https://github.com/yext/visual-editor/pull/1195)) ([86b14389](https://github.com/yext/visual-editor/commit/86b143899be8da63daec69668ed3201bd427a7a6))
- add image fieldType ([#1184](https://github.com/yext/visual-editor/pull/1184)) ([9ebdce19](https://github.com/yext/visual-editor/commit/9ebdce19c93425b33d6ea44cab62dc36b44c8d5e))
- use 'basicSelector' for maxWidth ([#1192](https://github.com/yext/visual-editor/pull/1192)) ([23e21bc3](https://github.com/yext/visual-editor/commit/23e21bc3d784033456acc425ac7421cd315409a7))
- update callers to use the 'code' fieldType ([#1191](https://github.com/yext/visual-editor/pull/1191)) ([3ae2db9a](https://github.com/yext/visual-editor/commit/3ae2db9a63927c7e70c880fcf5322a9e9d2891d8))
- add 'translatableString' fieldType ([#1190](https://github.com/yext/visual-editor/pull/1190)) ([be8bf3a9](https://github.com/yext/visual-editor/commit/be8bf3a92cfc92998f8f6f40f4243cf057b36536))
- remove video from YextField ([#1186](https://github.com/yext/visual-editor/pull/1186)) ([4ffb1402](https://github.com/yext/visual-editor/commit/4ffb14022dbfde632f7c35c456ba6e1248c228cd))
- remove text from YextField ([#1182](https://github.com/yext/visual-editor/pull/1182)) ([f633ff8b](https://github.com/yext/visual-editor/commit/f633ff8ba3a798af4e672bfbb6189e0c0ce398ad))
- remove radio from YextField ([#1179](https://github.com/yext/visual-editor/pull/1179)) ([cd397a29](https://github.com/yext/visual-editor/commit/cd397a294f83bf9b190bfe22e2e80305dad5068e))
- add 'optionalNumber' a fieldType ([#1174](https://github.com/yext/visual-editor/pull/1174)) ([cba35157](https://github.com/yext/visual-editor/commit/cba3515713b8bc16bae5f6cb1eac985625c86d23))
- add 'ctaSelector' fieldType ([#1170](https://github.com/yext/visual-editor/pull/1170)) ([143da776](https://github.com/yext/visual-editor/commit/143da7766c4435b58df7d29f1e1c71736347e7f4))
- use 'basicSelector' everywhere ([#1166](https://github.com/yext/visual-editor/pull/1166)) ([b7c0370e](https://github.com/yext/visual-editor/commit/b7c0370ea692e80d7c7f4fe645b8c790a2ea4110))

#### 1.2.2 (2026-04-17)

##### Chores

- export breadcrumb and nearby location utils ([#1157](https://github.com/yext/visual-editor/pull/1157)) ([6bfa8ea6](https://github.com/yext/visual-editor/commit/6bfa8ea6cfb9a0942f0d76405c74a0ef26623f51))
- add aria fields to locator hours ([#1155](https://github.com/yext/visual-editor/pull/1155)) ([9a8b5abe](https://github.com/yext/visual-editor/commit/9a8b5abe174d44b19f2ec442fdc603b40f30f33a))
- upgrade to Puck 0.21.2 ([#1145](https://github.com/yext/visual-editor/pull/1145)) ([3c82a5a1](https://github.com/yext/visual-editor/commit/3c82a5a1a5b5ee4edb049999b63096eafd146b2f))

##### New Features

- use paths for custom fonts ([#1146](https://github.com/yext/visual-editor/pull/1146)) ([122261da](https://github.com/yext/visual-editor/commit/122261daf17b547e5681d2479d2647043aa9a333))
- get locator working in local dev fake starter ([#1156](https://github.com/yext/visual-editor/pull/1156)) ([19ffc41c](https://github.com/yext/visual-editor/commit/19ffc41ce9ccb19010bd407f4e1d9cffad33e72f))
- add brand reference as a facet option ([#1152](https://github.com/yext/visual-editor/pull/1152)) ([879a7dbf](https://github.com/yext/visual-editor/commit/879a7dbfcfad7b854b74844aa8ea2d646c225cba))
- add main landmark ([#1147](https://github.com/yext/visual-editor/pull/1147)) ([5243a112](https://github.com/yext/visual-editor/commit/5243a11231e9bbe7b87aebf1149800dd34d3019e))
- add font style option to theme ([#1142](https://github.com/yext/visual-editor/pull/1142)) ([b572a7fc](https://github.com/yext/visual-editor/commit/b572a7fca487da9d1035313570807727eda956f4))

##### Bug Fixes

- locator accessibility improvements ([#1144](https://github.com/yext/visual-editor/pull/1144)) ([b8091d3c](https://github.com/yext/visual-editor/commit/b8091d3c7d32017a9257a704b07e39044061128b))

##### Refactors

- dateTimeSelector fieldType ([#1160](https://github.com/yext/visual-editor/pull/1160)) ([e533d064](https://github.com/yext/visual-editor/commit/e533d064d71a2467300a8b83a3406be649875c93))
- merge dynamicSingleSelect into basicSelector ([#1158](https://github.com/yext/visual-editor/pull/1158)) ([1b0c6cf6](https://github.com/yext/visual-editor/commit/1b0c6cf65f525840c11c5a556f8324ceaac018fa))
- fontSizeSelector fieldType ([#1153](https://github.com/yext/visual-editor/pull/1153)) ([99b1364f](https://github.com/yext/visual-editor/commit/99b1364f24571475851d7552e6a9504206791059))
- code fieldType ([#1151](https://github.com/yext/visual-editor/pull/1151)) ([3d81b129](https://github.com/yext/visual-editor/commit/3d81b129d68a6a5220fa8bdf107398946d567295))
- basicSelector fieldType ([#1148](https://github.com/yext/visual-editor/pull/1148)) ([112b8498](https://github.com/yext/visual-editor/commit/112b8498b4daa35e560149d10662fe9fb714f476))

#### 1.2.1 (2026-04-03)

##### Chores

- fix innerHtml vulnerability in CustomCode component ([#1141](https://github.com/yext/visual-editor/pull/1141)) ([8e5eeb18](https://github.com/yext/visual-editor/commit/8e5eeb1861d9ead1243002175afa86635d3894c6))

##### New Features

- additional style options for Photo Gallery ([#1136](https://github.com/yext/visual-editor/pull/1136)) ([0ba74935](https://github.com/yext/visual-editor/commit/0ba74935935cd017e9c2020117665d7a6bf86f8b))

##### Bug Fixes

- debounce color picker ([#1139](https://github.com/yext/visual-editor/pull/1139)) ([9ed648e6](https://github.com/yext/visual-editor/commit/9ed648e641f18b7cb40406069413cdbab45db9d5))
- ensure breadcrumbs are readable ([#1137](https://github.com/yext/visual-editor/pull/1137)) ([b0e3fc2c](https://github.com/yext/visual-editor/commit/b0e3fc2c32866b8085280080cd028d23924e63cf))

#### 1.2.0-alpha.1 (2026-04-01)

##### Chores

- enable AdvancedCoreInfo components for all accounts ([#1135](https://github.com/yext/visual-editor/pull/1135)) ([d89baadd](https://github.com/yext/visual-editor/commit/d89baaddea41ef8590b2db83285810e8f5e72619))
- upgrade happy-dom to ^20.8.8 with pnpm override ([#1134](https://github.com/yext/visual-editor/pull/1134)) ([542a4221](https://github.com/yext/visual-editor/commit/542a4221941e2ede2131787a01fa1a042dfd7078))
- upgrade handlebars to 4.7.9 ([#1133](https://github.com/yext/visual-editor/pull/1133)) ([cab3f93c](https://github.com/yext/visual-editor/commit/cab3f93c17f01ef82a94e07c3e504b6bde1fe4dc))
- update German translations ([#1131](https://github.com/yext/visual-editor/pull/1131)) ([35c08097](https://github.com/yext/visual-editor/commit/35c080979d2dfb2dde6d16bd095bdf3c377c828e))
- mapbox-gl, search-ui-react, pages-components upgrade ([#1126](https://github.com/yext/visual-editor/pull/1126)) ([97149259](https://github.com/yext/visual-editor/commit/97149259aab2658ee84660278b2ad056eed0c938))
- add AGENTS.md for codex ([#1123](https://github.com/yext/visual-editor/pull/1123)) ([e4e227fc](https://github.com/yext/visual-editor/commit/e4e227fc41e0bbb8cdf76897f7e359d3317eb69a))

##### New Features

- add code template helpers ([#1132](https://github.com/yext/visual-editor/pull/1132)) ([2f013cab](https://github.com/yext/visual-editor/commit/2f013cab95135bd929e5272ac301ec0d2ed55f71))
- footer prop enhancement ([#1125](https://github.com/yext/visual-editor/pull/1125)) ([4d50ca33](https://github.com/yext/visual-editor/commit/4d50ca33e3bd253de7e8602a4a743b0c7f21e6c4))
- more site color fields ([#1124](https://github.com/yext/visual-editor/pull/1124)) ([b373d78b](https://github.com/yext/visual-editor/commit/b373d78b48686d1d60935d2917cffc6ad963b83d))

##### Bug Fixes

- alignment in Grid and Professional Hero Section ([#1130](https://github.com/yext/visual-editor/pull/1130)) ([0b3c91b3](https://github.com/yext/visual-editor/commit/0b3c91b3d1a80844e3f29a574d5347d3bbfa9d5a))
- add aria label to close filters button ([#1129](https://github.com/yext/visual-editor/pull/1129)) ([6863e624](https://github.com/yext/visual-editor/commit/6863e62474b8e4173bbacf70d11a0060074bf123))
- reduce memory usage in Directory PageSets ([#1121](https://github.com/yext/visual-editor/pull/1121)) ([4829ec12](https://github.com/yext/visual-editor/commit/4829ec12e5a4b68e4fae50d34ca32b0eafb4c8f2))
- locator initial location rendering ([#1120](https://github.com/yext/visual-editor/pull/1120)) ([c76aa4d7](https://github.com/yext/visual-editor/commit/c76aa4d7bf6c9b4cff77abab5d81e5beb8324bdc))
- lost field focus after first edit ([#1127](https://github.com/yext/visual-editor/pull/1127)) ([8afc10b1](https://github.com/yext/visual-editor/commit/8afc10b15d6bf288ed6b27ac27137f245912d727))

##### Refactors

- theme color objects ([#1117](https://github.com/yext/visual-editor/pull/1117)) ([accd37bb](https://github.com/yext/visual-editor/commit/accd37bbad725d12acefd742591ecdc9246a8ff1))

#### 1.1.1 (2026-03-24)

##### Bug Fixes

- directory backgrounds ([#1118](https://github.com/yext/visual-editor/pull/1118)) ([2b9f5e91](https://github.com/yext/visual-editor/commit/2b9f5e91df34e49d3414c658f1127b618cb0a910))
- schema for google crawling ([#1119](https://github.com/yext/visual-editor/pull/1119)) ([ea5c656c](https://github.com/yext/visual-editor/commit/ea5c656ca70bc2ca32eb961dae69106a8b8c3b0d))
- constant value editor tab switching part 2 ([#1114](https://github.com/yext/visual-editor/pull/1114)) ([67b954bc](https://github.com/yext/visual-editor/commit/67b954bc2d58dc5cfab4e0456a8903d4553f9a32))

#### 1.1.0 (2026-03-20)

#### 1.1.0-alpha.8 (2026-03-20)

##### Chores

- better clipboard error message and cleanup local data ([#1113](https://github.com/yext/visual-editor/pull/1113)) ([14f8f75d](https://github.com/yext/visual-editor/commit/14f8f75d6e6baa46f9e42f9145a895045b6a6375))

##### Bug Fixes

- add migration for breadcrumbs currentPage prop ([#1111](https://github.com/yext/visual-editor/pull/1111)) ([d0c023b9](https://github.com/yext/visual-editor/commit/d0c023b9480329240bcbc0c94edb52da22e62779))
- immersive promo image ([#1112](https://github.com/yext/visual-editor/pull/1112)) ([3207fb5a](https://github.com/yext/visual-editor/commit/3207fb5a8051ebc57e46769ae03e478cbcf6a8a6))

#### 1.1.0-alpha.7 (2026-03-19)

##### Chores

- pin pages-components to 2.0.2 ([#1110](https://github.com/yext/visual-editor/pull/1110)) ([5c5a4a6c](https://github.com/yext/visual-editor/commit/5c5a4a6ce32c2a030b90a4fc7feb136d59394f1e))

##### New Features

- locator map enable/disable window functions ([#1104](https://github.com/yext/visual-editor/pull/1104)) ([320728e2](https://github.com/yext/visual-editor/commit/320728e2262980f08f2e77252b4edff62b8a0fee))
- add props to Breadcrumbs ([#1087](https://github.com/yext/visual-editor/pull/1087)) ([da684546](https://github.com/yext/visual-editor/commit/da6845466487c8c2f34bc9aed262b507f1c60348))

##### Bug Fixes

- banner rtf alignment and colors ([#1107](https://github.com/yext/visual-editor/pull/1107)) ([7124f6a5](https://github.com/yext/visual-editor/commit/7124f6a5b2add7b13d2fefdb985d0f6ebd48382c))
- clone data before resolving in editor ([#1084](https://github.com/yext/visual-editor/pull/1084)) ([e9a0275d](https://github.com/yext/visual-editor/commit/e9a0275d714a802962d607175b384ccc7038bf74))
- google tag manager script ([#955](https://github.com/yext/visual-editor/pull/955)) ([a0d0afa9](https://github.com/yext/visual-editor/commit/a0d0afa9753c5699322d8964205d2cadbd46e2cf))
- dynamic field selector deletes ([#1105](https://github.com/yext/visual-editor/pull/1105)) ([a38c1742](https://github.com/yext/visual-editor/commit/a38c1742f73927985265ed12382437e6856c8df4))
- constant value editor loses value after tab switching ([#1102](https://github.com/yext/visual-editor/pull/1102)) ([c35d18e6](https://github.com/yext/visual-editor/commit/c35d18e6e4b75f5fec7d41821a719a4b42d36ce9))
- directory titles ([#1100](https://github.com/yext/visual-editor/pull/1100)) ([7cb6b38e](https://github.com/yext/visual-editor/commit/7cb6b38ecd8bf72dea741c5f6f30bebd5d1c4741))
- memoize PinComponent for locator ([#1099](https://github.com/yext/visual-editor/pull/1099)) ([687e0450](https://github.com/yext/visual-editor/commit/687e04500b26a770723832d73e6e1cc6188e88c0))
- normalize cta ([#1092](https://github.com/yext/visual-editor/pull/1092)) ([2ed1b3b9](https://github.com/yext/visual-editor/commit/2ed1b3b98d8c69a2a0d880a735817f973e8cda7e))
- url resolution for standalone locators ([#1089](https://github.com/yext/visual-editor/pull/1089)) ([73955d8f](https://github.com/yext/visual-editor/commit/73955d8f9723fcee32dc96b8d3ae242f8c049449))
- support all built-in types with address field in locator ([#1095](https://github.com/yext/visual-editor/pull/1095)) ([55d73b58](https://github.com/yext/visual-editor/commit/55d73b5833e37bb45dd9285f5e43d9d58b87055d))
- dispatch data when resolvedData differs from appState ([#1093](https://github.com/yext/visual-editor/pull/1093)) ([e7b92c8a](https://github.com/yext/visual-editor/commit/e7b92c8aae6fbade49271d1e10ec3f80a1e89134))

#### 1.1.0-alpha.6 (2026-03-12)

##### Chores

- expose image style prop ([#1081](https://github.com/yext/visual-editor/pull/1081)) ([4ec56ff8](https://github.com/yext/visual-editor/commit/4ec56ff8d74f39ebacca973e5557284d6a17f150))
- upgrade vite ([#1080](https://github.com/yext/visual-editor/pull/1080)) ([2ba60210](https://github.com/yext/visual-editor/commit/2ba6021074136cc8690184ea026a7a6a39016187))

##### New Features

- show hide address data ([#1079](https://github.com/yext/visual-editor/pull/1079)) ([2d716027](https://github.com/yext/visual-editor/commit/2d716027373e6499af7fde10920bdc7545b0eb35))
- allow static primary CTA url templates in locator result cards ([#1072](https://github.com/yext/visual-editor/pull/1072)) ([0ace80a0](https://github.com/yext/visual-editor/commit/0ace80a0ff2240268ec5bd1d792317054546c095))
- set defaultValue data for constantValues ([#1077](https://github.com/yext/visual-editor/pull/1077)) ([3fa23f79](https://github.com/yext/visual-editor/commit/3fa23f7961796c8ef3534af88d2fdbad75d8e979))
- customized result styles per entity type ([#1058](https://github.com/yext/visual-editor/pull/1058)) ([5f02efe2](https://github.com/yext/visual-editor/commit/5f02efe2f2bbee445b777cabc9d02bb2ad931c35))
- distance setting for locators ([#1076](https://github.com/yext/visual-editor/pull/1076)) ([53ec5ede](https://github.com/yext/visual-editor/commit/53ec5ede7cd9c749ccdafc1d3ace2d8dd9549e38))
- support multiple source entity page sets in locator CTAs ([#1063](https://github.com/yext/visual-editor/pull/1063)) ([21bf1560](https://github.com/yext/visual-editor/commit/21bf156084181553119adccd9ff4097c53ed334f))
- show "Update Page" tooltips instantly ([#1074](https://github.com/yext/visual-editor/pull/1074)) ([60588eac](https://github.com/yext/visual-editor/commit/60588eac6bbac508843affcc355059d65fc91693))
- handle head deploy state ([#1066](https://github.com/yext/visual-editor/pull/1066)) ([a980cfcc](https://github.com/yext/visual-editor/commit/a980cfcc269dcdc8c0e8034d49a32c7e2a8c5de7))

##### Bug Fixes

- remove legacy Locator resultCard from defaultLayoutData ([#1086](https://github.com/yext/visual-editor/pull/1086)) ([933fe20f](https://github.com/yext/visual-editor/commit/933fe20fbeaf464868e87c34b4c83a969b4a0e8d))
- add FoodEstablishment schema type ([#1088](https://github.com/yext/visual-editor/pull/1088)) ([791fa9f9](https://github.com/yext/visual-editor/commit/791fa9f919d53bfba5fbc68f3422fc5734eabc60))
- directory link adhering to theme ([#1078](https://github.com/yext/visual-editor/pull/1078)) ([af06466a](https://github.com/yext/visual-editor/commit/af06466a67bd8cb59ade462358ba7f051df17b67))
- prevent user from exiting interactive mode while in Theme mode and hide sidebar breadcrumbs ([#1073](https://github.com/yext/visual-editor/pull/1073)) ([7b08ecd3](https://github.com/yext/visual-editor/commit/7b08ecd368d13b0519d97a8d0dd1e8dad4b3a4e7))
- empty body text and directory grid resolve data ([#1071](https://github.com/yext/visual-editor/pull/1071)) ([2f6a59bf](https://github.com/yext/visual-editor/commit/2f6a59bf1ca3e50a4fceb44ee742d979f7548f00))
- locator result card address format ([#1067](https://github.com/yext/visual-editor/pull/1067)) ([1cf28b2c](https://github.com/yext/visual-editor/commit/1cf28b2cfb5f75239951babac8ff4736e9be223b))

##### Other Changes

- distance setting for locators ([#1076](https://github.com/yext/visual-editor/pull/1076))" ([9975c001](https://github.com/yext/visual-editor/commit/9975c0011ae27d1e9e5824927bcca143c04a3e01))
- distance setting for locators ([#1076](https://github.com/yext/visual-editor/pull/1076))" ([2ba64074](https://github.com/yext/visual-editor/commit/2ba6407444b3d1695f7564787bec329894225e63))

#### 1.1.0-alpha.5 (2026-02-25)

##### Bug Fixes

- dm display field name ([#1062](https://github.com/yext/visual-editor/pull/1062)) ([223b6034](https://github.com/yext/visual-editor/commit/223b6034fbbb1408353c1e4a4a812f73de66ded4))

#### 1.1.0-alpha.4 (2026-02-25)

##### New Features

- disable Update Pages button while a deployment is in progress ([#1057](https://github.com/yext/visual-editor/pull/1057)) ([fc48a59c](https://github.com/yext/visual-editor/commit/fc48a59cb77d84ecc027f9053fa05914b295a298))
- locator static content toggles ([#1040](https://github.com/yext/visual-editor/pull/1040)) ([a5f1196c](https://github.com/yext/visual-editor/commit/a5f1196c318eb3d868cc17bbe0daff6203fc7b30))

##### Bug Fixes

- more 1.1.0-alpha quick fixes ([#1060](https://github.com/yext/visual-editor/pull/1060)) ([caea1661](https://github.com/yext/visual-editor/commit/caea16618f3a943cac8d45cba42469ebcb3e88ce))

#### 1.1.0-alpha.3 (2026-02-24)

##### New Features

- read requireAnalyticsOptIn setting from visual editor config ([#1059](https://github.com/yext/visual-editor/pull/1059)) ([1aafd792](https://github.com/yext/visual-editor/commit/1aafd7929ae2ae80fb68134ae392eb1b07cef636))
- add Locator Map Opt-In ([#1051](https://github.com/yext/visual-editor/pull/1051)) ([aa1691eb](https://github.com/yext/visual-editor/commit/aa1691eb4ba653424e7e8ea53bdd0ddfc05429d8))
- add analytics opt-in to the Locator ([#1052](https://github.com/yext/visual-editor/pull/1052)) ([af9dc12a](https://github.com/yext/visual-editor/commit/af9dc12adfa4a987fd5b653c373a6ffc838a56e3))

##### Bug Fixes

- additional locale and directory link handling ([#1056](https://github.com/yext/visual-editor/pull/1056)) ([441f37a3](https://github.com/yext/visual-editor/commit/441f37a3adc172999f9972ee71d8d3be64a8a5ef))
- allow % in normalizeLink ([#1055](https://github.com/yext/visual-editor/pull/1055)) ([9b77e214](https://github.com/yext/visual-editor/commit/9b77e214e9a40a33c4eae93be866d3f07d23a93a))
- small default data and empty state fixes ([#1054](https://github.com/yext/visual-editor/pull/1054)) ([7c1e5904](https://github.com/yext/visual-editor/commit/7c1e5904435164d92f1611164aec2ba7b56bab46))

#### 1.1.0-alpha.2 (2026-02-20)

##### Bug Fixes

- resolve urls for directory list children ([#1053](https://github.com/yext/visual-editor/pull/1053)) ([d8e99ccf](https://github.com/yext/visual-editor/commit/d8e99ccfb7c5c105442f3542666bf21640fa3f8a))

#### 1.1.0-alpha.1 (2026-02-19)

##### Chores

- swap to i18next-cli ([#1033](https://github.com/yext/visual-editor/pull/1033)) ([8d261533](https://github.com/yext/visual-editor/commit/8d2615335896f7f34eb0544ac5bbc1c15ff55f68))
- bump search-ui-react version to 2.0.5 ([#1045](https://github.com/yext/visual-editor/pull/1045)) ([1370e128](https://github.com/yext/visual-editor/commit/1370e128a47e27e7818b962a647bb2cb6f8de781))
- update screenshots batch 2 ([#1039](https://github.com/yext/visual-editor/pull/1039)) ([d5aa996e](https://github.com/yext/visual-editor/commit/d5aa996e78e8298358660139fc632aa3e4fdc529))
- remove shadcn registry and use relative imports ([#1013](https://github.com/yext/visual-editor/pull/1013)) ([e8ec46c2](https://github.com/yext/visual-editor/commit/e8ec46c2d72b5eb36a1cfcd62da645cfb774931d))

##### New Features

- use breadcrumbPrefix for breadcrumb urls ([#1006](https://github.com/yext/visual-editor/pull/1006)) ([4d09dfb6](https://github.com/yext/visual-editor/commit/4d09dfb6e704bbce7f19b60a680ced622ad942c8))
- add text atom ([#1037](https://github.com/yext/visual-editor/pull/1037)) ([ecaa59f5](https://github.com/yext/visual-editor/commit/ecaa59f5f0112324dbcfe8e5c61db05f09b55a55))
- customizable primary CTA label in locator result cards ([#1047](https://github.com/yext/visual-editor/pull/1047)) ([f2152d6f](https://github.com/yext/visual-editor/commit/f2152d6f05f70c112d26e0400620e3a46ceb4d96))
- allow show/hide for email and phone icons ([#1043](https://github.com/yext/visual-editor/pull/1043)) ([8868102d](https://github.com/yext/visual-editor/commit/8868102db709e3c27630ef357459c598a8d51e43))
- add color prop to RTF fields ([#1041](https://github.com/yext/visual-editor/pull/1041)) ([25e39042](https://github.com/yext/visual-editor/commit/25e390420dc7d9dc7c2dad5a4111160b2372dd90))
- allow styling of Expanded Header links and adjust hamburger logic ([#1038](https://github.com/yext/visual-editor/pull/1038)) ([dcc64922](https://github.com/yext/visual-editor/commit/dcc649226b9cd9fc8f93335f4f9bc7be64db5782))
- locator's page title is editable and set to h1, color selection added to locator's page title, locator cards and nearby locations cards ([#1035](https://github.com/yext/visual-editor/pull/1035)) ([e50207ae](https://github.com/yext/visual-editor/commit/e50207ae79558990ec228bce3ed24dcdc2635ea5))
- add show/hide options ([#1032](https://github.com/yext/visual-editor/pull/1032)) ([54ac44db](https://github.com/yext/visual-editor/commit/54ac44dbe364e77d7338303c5274fdf157a06137))
- dynamic directory title and address converted to slots ([#1036](https://github.com/yext/visual-editor/pull/1036)) ([a56d6f69](https://github.com/yext/visual-editor/commit/a56d6f6938ba4114b723cb0e6d6e1f51fa8ba6f1))
- add custom button functionality to cta ([#1023](https://github.com/yext/visual-editor/pull/1023)) ([5146c54a](https://github.com/yext/visual-editor/commit/5146c54a8ce711161c065ec13b82f72a41cdda9d))
- actionBar add parent arrow ([#1031](https://github.com/yext/visual-editor/pull/1031)) ([e7948d28](https://github.com/yext/visual-editor/commit/e7948d28f15a1efdf0f8caf28ba6b0113fa42d0f))
- add default header font option ([#1027](https://github.com/yext/visual-editor/pull/1027)) ([5187cd25](https://github.com/yext/visual-editor/commit/5187cd254797417ce5788a673ffc9ab9d20ecba1))
- preload fonts ([#1024](https://github.com/yext/visual-editor/pull/1024)) ([ecc91559](https://github.com/yext/visual-editor/commit/ecc9155931993a9be746ecfbef36620274d9c626))
- show custom fonts first ([#1019](https://github.com/yext/visual-editor/pull/1019)) ([f8eabe8a](https://github.com/yext/visual-editor/commit/f8eabe8a0a33a1b03e3b866f8802ebe5b8a464d1))

##### Bug Fixes

- default layout and qa nits ([#1049](https://github.com/yext/visual-editor/pull/1049)) ([fc4fa5f3](https://github.com/yext/visual-editor/commit/fc4fa5f3eaa3065d49ed2a2f34d91b2be13598c4))
- rtf to plain text conversion vuln ([#1050](https://github.com/yext/visual-editor/pull/1050)) ([6409dd90](https://github.com/yext/visual-editor/commit/6409dd90612581af98fcb439ff25df34f9a58131))
- about section show more button and test improvements ([#1048](https://github.com/yext/visual-editor/pull/1048)) ([93cba48b](https://github.com/yext/visual-editor/commit/93cba48b63fc2c26467978e158002b742d07f751))
- sort NearbyLocations results by proximity ([#1046](https://github.com/yext/visual-editor/pull/1046)) ([6e9cfb80](https://github.com/yext/visual-editor/commit/6e9cfb804e2327b3d9c3ffdd25a4b89325d63edb))
- block empty meta titles ([#1030](https://github.com/yext/visual-editor/pull/1030)) ([5baef471](https://github.com/yext/visual-editor/commit/5baef471eb116b9ecb91989b0fce13e9d63dee58))
- handle language dropdown in ExpandedHeader ([#1042](https://github.com/yext/visual-editor/pull/1042)) ([63fe6154](https://github.com/yext/visual-editor/commit/63fe615409fecdfb17343de0a20e5a1dcd358e68))
- footer logo field ([#1034](https://github.com/yext/visual-editor/pull/1034)) ([1e8a0534](https://github.com/yext/visual-editor/commit/1e8a05343740a1ffe3a5e91351eab96a9116205c))
- memoize mapboxOptions for locator ([#1028](https://github.com/yext/visual-editor/pull/1028)) ([95be9ef3](https://github.com/yext/visual-editor/commit/95be9ef31ee824e8ed9843354f941eff38ba03ba))
- convert to km in locator component ([#1026](https://github.com/yext/visual-editor/pull/1026)) ([7fa2fe22](https://github.com/yext/visual-editor/commit/7fa2fe220e88ff9c76ddc4d209a58d14c46d80f9))
- text list constant value input ([#1029](https://github.com/yext/visual-editor/pull/1029)) ([e1432060](https://github.com/yext/visual-editor/commit/e1432060c59b711604e2c3a7753ab949d534f00d))
- font weight updates on font family change ([#1020](https://github.com/yext/visual-editor/pull/1020)) ([f6ce8b7b](https://github.com/yext/visual-editor/commit/f6ce8b7b8a24faedcbc4c552f48b0ce7bb3c1f60))
- make empty product card slots visible in editor ([#1025](https://github.com/yext/visual-editor/pull/1025)) ([76e0daa6](https://github.com/yext/visual-editor/commit/76e0daa6ba112b6c882c6f42538431829523223f))
- theme in locator ([#1017](https://github.com/yext/visual-editor/pull/1017)) ([307e451c](https://github.com/yext/visual-editor/commit/307e451c7e10ab1effc877229e01d337e6aaad3a))
- auto focus on search when opening font dropdown ([#1018](https://github.com/yext/visual-editor/pull/1018)) ([0f60e5a0](https://github.com/yext/visual-editor/commit/0f60e5a0fdb1647fd7c0297d68f3175c181b0a71))
- case where address.region doesn't exist and add support for sourceEntityPageSetTemplate ([#1016](https://github.com/yext/visual-editor/pull/1016)) ([d2d5b8ae](https://github.com/yext/visual-editor/commit/d2d5b8aedcc7c43ef7ce4c34b747b510395eaad4))

#### 1.0.8 (2026-01-30)

##### Bug Fixes

- add title migration fallback ([#1014](https://github.com/yext/visual-editor/pull/1014)) ([7716ddea](https://github.com/yext/visual-editor/commit/7716ddea066fbf138d309e8c46a663cf28ab18b6))
- product card image aspect ratios ([#1012](https://github.com/yext/visual-editor/pull/1012)) ([45e41726](https://github.com/yext/visual-editor/commit/45e41726159776bf4931c251a15ac2094c7b22ab))
- theme is not disabled anymore ([#1011](https://github.com/yext/visual-editor/pull/1011)) ([ae80a367](https://github.com/yext/visual-editor/commit/ae80a367445115a08f6f6b00af06e70f0bd56217))

#### 1.0.7 (2026-01-29)

##### Bug Fixes

- add migrated layout to document before getHeadConfig ([#1008](https://github.com/yext/visual-editor/pull/1008)) ([65bdce17](https://github.com/yext/visual-editor/commit/65bdce173481b69a1ac35fbd8c9b6bc4a77ee642))
- rename blocks plugin to sections ([#1009](https://github.com/yext/visual-editor/pull/1009)) ([34d4b830](https://github.com/yext/visual-editor/commit/34d4b830e8c23605eda17542d1ea1a61ecfd0166))
- team section entity values ([#1007](https://github.com/yext/visual-editor/pull/1007)) ([638156f1](https://github.com/yext/visual-editor/commit/638156f15ab4f847548861eaeca9d5e4302176fa))

#### 1.0.6 (2026-01-28)

##### Chores

- update puck to 0.21 ([#1002](https://github.com/yext/visual-editor/pull/1002)) ([0ac8d9a2](https://github.com/yext/visual-editor/commit/0ac8d9a2e9064b7da7c94271d8a0cc226e32dbfd))
- adjust templates getPath ([#999](https://github.com/yext/visual-editor/pull/999)) ([bcfec3d4](https://github.com/yext/visual-editor/commit/bcfec3d464f529eebc23203445ec36f8971a13dd))
- bump search-ui-react to 2.0.2 ([#989](https://github.com/yext/visual-editor/pull/989)) ([a80b16d2](https://github.com/yext/visual-editor/commit/a80b16d2610c4da59a935b6c48013e96183121e3))
- update screenshots batch 1 ([#985](https://github.com/yext/visual-editor/pull/985)) ([bdc48ae7](https://github.com/yext/visual-editor/commit/bdc48ae7488c18b56d4f846923f253f2e2d45f72))
- ignore flaky tests ([#987](https://github.com/yext/visual-editor/pull/987)) ([7a1d267e](https://github.com/yext/visual-editor/commit/7a1d267eb0c70cb08a4a58550854427217a39228))
- update search sdk version ([#982](https://github.com/yext/visual-editor/pull/982)) ([05fe4a0a](https://github.com/yext/visual-editor/commit/05fe4a0a4d32520806204dac812c4c08db367c3d))

##### New Features

- adjust url logic and fallbacks ([#998](https://github.com/yext/visual-editor/pull/998)) ([b9cbdc69](https://github.com/yext/visual-editor/commit/b9cbdc69ea86b31bce02cb62c3d4e5e35ade1e25))
- add variants and new props to product section ([#996](https://github.com/yext/visual-editor/pull/996)) ([71ea44da](https://github.com/yext/visual-editor/commit/71ea44da9516b918297b668e2f534c2e07aad0d9))
- add variants to Photo Gallery ([#993](https://github.com/yext/visual-editor/pull/993)) ([9fbf0485](https://github.com/yext/visual-editor/commit/9fbf0485dc708a9ecdfb2324960c871843b7f4ae))
- add default meta values for locator/directory ([#990](https://github.com/yext/visual-editor/pull/990)) ([027bc7e1](https://github.com/yext/visual-editor/commit/027bc7e186e8f2c19aaca040df2c0722df687652))
- update search-ui-react to unlock events api ([#986](https://github.com/yext/visual-editor/pull/986)) ([5c4d8464](https://github.com/yext/visual-editor/commit/5c4d84643cef2e786de1a4904200ab8a4bc2b311))
- add ProfessionalHeroSection ([#983](https://github.com/yext/visual-editor/pull/983)) ([764f2724](https://github.com/yext/visual-editor/commit/764f2724721d1e860c9e1ab7c05c040c775c5067))
- about section ([#980](https://github.com/yext/visual-editor/pull/980)) ([762e5aa2](https://github.com/yext/visual-editor/commit/762e5aa22039bfaa56ab223e505049ff9e2317a6))
- convert miles to kilometers ([#984](https://github.com/yext/visual-editor/pull/984)) ([3d3c8a79](https://github.com/yext/visual-editor/commit/3d3c8a79fe7755d63da677319f97579fc3e5d3aa))
- wrap components in error boundaries ([#975](https://github.com/yext/visual-editor/pull/975)) ([cadd6c36](https://github.com/yext/visual-editor/commit/cadd6c36955daf0edc5505da287bcb92c0dbd0b3))

##### Bug Fixes

- normalizeLink for ctas ([#1004](https://github.com/yext/visual-editor/pull/1004)) ([ed15b8c1](https://github.com/yext/visual-editor/commit/ed15b8c1e92caacc76d5dd0a5f983bec71fdb86c))
- array item summaries ([#1005](https://github.com/yext/visual-editor/pull/1005)) ([0e0084ec](https://github.com/yext/visual-editor/commit/0e0084ec8691c0f1c4b377e6b536278854d7f768))
- show/hide caret theme setting ([#1000](https://github.com/yext/visual-editor/pull/1000)) ([e5322266](https://github.com/yext/visual-editor/commit/e5322266cb48cd254ce07cce637ee66216ba3837))
- render addresses based on country code ([#997](https://github.com/yext/visual-editor/pull/997)) ([c791dd8a](https://github.com/yext/visual-editor/commit/c791dd8aad9120243fd6d5b63e1a07c2f5317043))
- prop label and format in hour atom, german translations ([#994](https://github.com/yext/visual-editor/pull/994)) ([a7827640](https://github.com/yext/visual-editor/commit/a7827640b72a7bd4cbb914f725d240bafd828cb1))
- future hours translations ([#995](https://github.com/yext/visual-editor/pull/995)) ([bf1a5df2](https://github.com/yext/visual-editor/commit/bf1a5df2c490f4a763d04356cd45ae374b6cf096))
- regional locales in editor ([#992](https://github.com/yext/visual-editor/pull/992)) ([9e8a1cd0](https://github.com/yext/visual-editor/commit/9e8a1cd064b96b2a2f8ee174275a1f4c3f75c503))
- immersive variant opacity ([#991](https://github.com/yext/visual-editor/pull/991)) ([550f46e4](https://github.com/yext/visual-editor/commit/550f46e44a36638c19a2b8184db19c7212602e21))
- only load necessary translations ([#802](https://github.com/yext/visual-editor/pull/802)) ([e11cb118](https://github.com/yext/visual-editor/commit/e11cb118a21acd37e0849543ca4f8760e4601b99))
- compact variants on 2xl screens ([#981](https://github.com/yext/visual-editor/pull/981)) ([e31586ea](https://github.com/yext/visual-editor/commit/e31586eaf1dcce4d9942ba2486c05ef62cb4bafd))

##### Other Changes

- block' to autocomplete dropdowns ([#1003](https://github.com/yext/visual-editor/pull/1003)) ([8143f8b8](https://github.com/yext/visual-editor/commit/8143f8b8ee6cec1dc6345979eb07e2c19d25ad6f))

##### Refactors

- header improvements ([#1001](https://github.com/yext/visual-editor/pull/1001)) ([10c2e4ef](https://github.com/yext/visual-editor/commit/10c2e4ef4edc4160cf88a3795210369b0e0460b5))

#### 1.0.5 (2026-01-09)

##### Chores

- update pages-components ([#977](https://github.com/yext/visual-editor/pull/977)) ([d97a13c5](https://github.com/yext/visual-editor/commit/d97a13c55c3d839ffc522d37f80f0a9be60bdcc1))
- update pages-components to 1.2.x ([#961](https://github.com/yext/visual-editor/pull/961)) ([b3f86e3e](https://github.com/yext/visual-editor/commit/b3f86e3e20200ddede48a1463d14cc0cff742efa))

##### New Features

- add padding-y for link variants and fixed show prop ([#978](https://github.com/yext/visual-editor/pull/978)) ([a4f4ca9e](https://github.com/yext/visual-editor/commit/a4f4ca9eebbb687eb655bcd8b9310aa67426df41))
- renamed media orientation, fixed truncate in event section ([#971](https://github.com/yext/visual-editor/pull/971)) ([9963525a](https://github.com/yext/visual-editor/commit/9963525a01ec41447fef09cebe7d559022783944))
- added open in new tab and center aligned the secondary footer ([#967](https://github.com/yext/visual-editor/pull/967)) ([c156ffd4](https://github.com/yext/visual-editor/commit/c156ffd453d849f97b4b1eddedc0a48fe151ebc8))
- generate adjusted font fallbacks for smoother font loading ([#959](https://github.com/yext/visual-editor/pull/959)) ([aa5a135d](https://github.com/yext/visual-editor/commit/aa5a135dfede4e2cce08012e5e7ab6e5cf9b3adb))
- added color options to heading text ([#963](https://github.com/yext/visual-editor/pull/963)) ([e82dc4a3](https://github.com/yext/visual-editor/commit/e82dc4a3ffae1c9aef5b737d5e1b2761da25e6e7))
- promo variants ([#958](https://github.com/yext/visual-editor/pull/958)) ([a52252f1](https://github.com/yext/visual-editor/commit/a52252f19dc9c554e09145068a587a5b109142e7))
- support \*.optimizelocation.com for useMessage ([#965](https://github.com/yext/visual-editor/pull/965)) ([0cb573fb](https://github.com/yext/visual-editor/commit/0cb573fb5ca7fbde99dae0557fea724a52db1a0d))
- add brand certified facts to main template ([#964](https://github.com/yext/visual-editor/pull/964)) ([535ebe7b](https://github.com/yext/visual-editor/commit/535ebe7bd9ec4806655503ac0e8bbba714dce810))

##### Bug Fixes

- cta text transform ([#979](https://github.com/yext/visual-editor/pull/979)) ([4e10bc9c](https://github.com/yext/visual-editor/commit/4e10bc9c2b0bc441e246290b62837654844a9c35))
- line height in rich text and reduced event description ([#972](https://github.com/yext/visual-editor/pull/972)) ([886dce8b](https://github.com/yext/visual-editor/commit/886dce8bdfaf5b324791f8730acee1d70a0660e9))
- added min-height for logo slot ([#968](https://github.com/yext/visual-editor/pull/968)) ([0df2427e](https://github.com/yext/visual-editor/commit/0df2427eb358f572f8e705c6783c3c6aa0a914ab))
- support optimizelocation for sending messages ([#970](https://github.com/yext/visual-editor/pull/970)) ([4099eb7b](https://github.com/yext/visual-editor/commit/4099eb7be2e2d97fa396c27ac857f0b15aae14c8))
- simplify FAQsSection ([#957](https://github.com/yext/visual-editor/pull/957)) ([fc7e84ac](https://github.com/yext/visual-editor/commit/fc7e84acc103b8eda5639efd78f10535173214fb))

##### Other Changes

- drop Node 18 support and add 24 ([#966](https://github.com/yext/visual-editor/pull/966)) ([2c4682d1](https://github.com/yext/visual-editor/commit/2c4682d15a4b1bdc3bf84bd0b107cf403b9ddee9))
- drop cjs support ([#960](https://github.com/yext/visual-editor/pull/960)) ([5db89d9f](https://github.com/yext/visual-editor/commit/5db89d9fcccc93ce20ddb7ac67deff97fd96869c))

##### Refactors

- use reviews from stream ([#976](https://github.com/yext/visual-editor/pull/976)) ([98f3106e](https://github.com/yext/visual-editor/commit/98f3106ee5c3d175a41d4097a6ec99d543179600))
- adjust promo content layout ([#974](https://github.com/yext/visual-editor/pull/974)) ([17f12382](https://github.com/yext/visual-editor/commit/17f12382d90e70378eae5704d849cb5397c446f7))

#### 1.0.4 (2025-12-22)

##### New Features

- make images and cta links translatable fields ([#944](https://github.com/yext/visual-editor/pull/944)) ([d2e4f241](https://github.com/yext/visual-editor/commit/d2e4f2411674c87c1b964ae775eed6c1279139fd))

#### 1.0.3 (2025-12-19)

##### Chores

- add additional tests for FAQsSection ([#956](https://github.com/yext/visual-editor/pull/956)) ([2564686c](https://github.com/yext/visual-editor/commit/2564686c7e52e2bfe10459a6ff4a272b64320a31))
- bump search-ui-react version ([#953](https://github.com/yext/visual-editor/pull/953)) ([03d05fb3](https://github.com/yext/visual-editor/commit/03d05fb3add0dfa09ad1f73186ccf48dd54a394c))

##### New Features

- add delivery service CTA presets ([#954](https://github.com/yext/visual-editor/pull/954)) ([8dc44e1d](https://github.com/yext/visual-editor/commit/8dc44e1d3107252e0c23a59722b8920d1daca654))
- normalize links ([#952](https://github.com/yext/visual-editor/pull/952)) ([bc2f83b7](https://github.com/yext/visual-editor/commit/bc2f83b7dbaad8103ceb7b34085a1c8267f203c9))
- add color selection for CTAs ([#936](https://github.com/yext/visual-editor/pull/936)) ([3e1e985a](https://github.com/yext/visual-editor/commit/3e1e985a26bf1e2ec9ba23f3e1273ed700a174e4))
- placeholder image for header/footer logo ([#949](https://github.com/yext/visual-editor/pull/949)) ([f6272d92](https://github.com/yext/visual-editor/commit/f6272d92d313d582afb7f08196a18bc8a0639b13))
- added link to header logo ([#943](https://github.com/yext/visual-editor/pull/943)) ([935f0fc2](https://github.com/yext/visual-editor/commit/935f0fc2fc895a2f99d92f3994378ecfb36c79ff))

##### Bug Fixes

- loading Hero Section Image eagerly and map lazily ([#950](https://github.com/yext/visual-editor/pull/950)) ([b15dd720](https://github.com/yext/visual-editor/commit/b15dd720c797fada9d0c2429f357dbc63451c99c))
- nearby locations coordinate and empty state ([#951](https://github.com/yext/visual-editor/pull/951)) ([fdf599ba](https://github.com/yext/visual-editor/commit/fdf599ba7c8ee11e274eefe4cf85948fda285d71))

#### 1.0.2 (2025-12-15)

##### New Features

- unique schema identifiers and subtype classification ([#942](https://github.com/yext/visual-editor/pull/942)) ([51affe12](https://github.com/yext/visual-editor/commit/51affe126f71bc2c218accdd6b6d1526e43724dc))
- added global transformations to heading and body ([#926](https://github.com/yext/visual-editor/pull/926)) ([538fda4c](https://github.com/yext/visual-editor/commit/538fda4c030ef9968854efbe614bc3868aa7ebd3))

##### Bug Fixes

- promo slots migration ([#948](https://github.com/yext/visual-editor/pull/948)) ([99d85093](https://github.com/yext/visual-editor/commit/99d85093e35720d89afe2ac1b4e05d01210ad46c))
- add coordinate validation before making LngLat object ([#947](https://github.com/yext/visual-editor/pull/947)) ([0b45176f](https://github.com/yext/visual-editor/commit/0b45176f1952dac8d2f0086174e40e65119bdc03))
- fixed header rendering flash and product card image ratio ([#946](https://github.com/yext/visual-editor/pull/946)) ([638908d5](https://github.com/yext/visual-editor/commit/638908d5dff010f62f91606d47e0686341a88980))
- dev plugin during local testing ([#945](https://github.com/yext/visual-editor/pull/945)) ([e381a5d9](https://github.com/yext/visual-editor/commit/e381a5d92f7086891be753d32e9b7081e1dddc5e))
- wrap nearby location link ([#941](https://github.com/yext/visual-editor/pull/941)) ([50166bfd](https://github.com/yext/visual-editor/commit/50166bfdce79ff984d9f19952a0a5d79b9cd0876))
- tab slowness ([#940](https://github.com/yext/visual-editor/pull/940)) ([2b730069](https://github.com/yext/visual-editor/commit/2b73006969067a0b7f35056cf5f643f37291e209))

#### 1.0.1 (2025-12-10)

##### New Features

- use custom fonts ([#932](https://github.com/yext/visual-editor/pull/932)) ([b40a06dc](https://github.com/yext/visual-editor/commit/b40a06dc7df858c7a72128043f08c68d61e9ef48))
- show custom fonts in theme editor ([#923](https://github.com/yext/visual-editor/pull/923)) ([f0cede8a](https://github.com/yext/visual-editor/commit/f0cede8a81138a6c5be2a17bb40163441961594f))
- full layout copy and paste ([#930](https://github.com/yext/visual-editor/pull/930)) ([afbf2aee](https://github.com/yext/visual-editor/commit/afbf2aee4e3ce7fd772a6c5ebf294602ee111720))

##### Bug Fixes

- shared styles lost when new card is added ([#938](https://github.com/yext/visual-editor/pull/938)) ([d1196961](https://github.com/yext/visual-editor/commit/d11969612cf181f27eb15995e4f4f0742bc074c3))
- state/history bugs ([#935](https://github.com/yext/visual-editor/pull/935)) ([811d9eee](https://github.com/yext/visual-editor/commit/811d9eee50f0622472510908fe2d69799290727e))
- save inputs immediately on blur ([#933](https://github.com/yext/visual-editor/pull/933)) ([e7c18893](https://github.com/yext/visual-editor/commit/e7c1889384c0e7157ba42cb09e649134108867b9))
- footer logo empty state and body font family for banner and hours table ([#934](https://github.com/yext/visual-editor/pull/934)) ([992631c7](https://github.com/yext/visual-editor/commit/992631c7985b86e56af1573fb12c9aa718a57087))

#### 1.0.0 (2025-12-03)

##### New Features

- add pagination to locator ([#924](https://github.com/yext/visual-editor/pull/924)) ([e687d1dc](https://github.com/yext/visual-editor/commit/e687d1dc5ce61fafd2cb2714a16b9795ca9ccead))

##### Bug Fixes

- logic in PromoSection slots migration ([#931](https://github.com/yext/visual-editor/pull/931)) ([ea6f36b7](https://github.com/yext/visual-editor/commit/ea6f36b7744042333e34bdb9e5c9c2b0e4a06cda))

#### 1.0.0-beta.3 (2025-12-02)

##### Chores

- merge fall-2025-slot-ify-components into main ([#928](https://github.com/yext/visual-editor/pull/928)) ([4418b6f2](https://github.com/yext/visual-editor/commit/4418b6f26b5a8213b8c143f9be43880fd90aa3c7))

##### New Features

- allow custom code component for all users ([#922](https://github.com/yext/visual-editor/pull/922)) ([fb049bb1](https://github.com/yext/visual-editor/commit/fb049bb1d912b939066c36d838e147380da4e4b3))

##### Bug Fixes

- undefined state error ([#917](https://github.com/yext/visual-editor/pull/917)) ([2c09fa18](https://github.com/yext/visual-editor/commit/2c09fa18cfb520d2eb4173b9dfcdb95cf59448d9))

#### 1.0.0-beta.2 (2025-11-24)

##### Chores

- upgrade pages-components to 1.1.16 ([#918](https://github.com/yext/visual-editor/pull/918)) ([a846b1ca](https://github.com/yext/visual-editor/commit/a846b1ca07a8422b05fec9e81406f0dd4039e6fd))
- increase threshold for recently flaky tests ([#911](https://github.com/yext/visual-editor/pull/911)) ([7a3cf1e3](https://github.com/yext/visual-editor/commit/7a3cf1e3d2928d6b622e04e35a6076cfa774e662))

##### Bug Fixes

- add optional chaining to streamDocument usages in migrations ([#888](https://github.com/yext/visual-editor/pull/888)) ([e5c119b0](https://github.com/yext/visual-editor/commit/e5c119b0624433fc9692c47a5978a2e15301eb8a))
- update default phone numbers ([#913](https://github.com/yext/visual-editor/pull/913)) ([a029ce05](https://github.com/yext/visual-editor/commit/a029ce05d133d5bec61b86f4871c78397d292595))

#### 1.0.0-beta.1 (2025-11-19)

##### Chores

- restore schema code from main branch ([8427b65e](https://github.com/yext/visual-editor/commit/8427b65eb2651eb282bdf3716d489e17abaded80))
- merge main into fall-2025-slot-ify-components ([#908](https://github.com/yext/visual-editor/pull/908)) ([051176d6](https://github.com/yext/visual-editor/commit/051176d6522eeb57b663e14e7b83c0525025cfb3))
- remove types from migrations ([#875](https://github.com/yext/visual-editor/pull/875)) ([04992786](https://github.com/yext/visual-editor/commit/04992786db5cb63d275bcf20d3bff4d73e4f3673))
- upgrade playwright ([#842](https://github.com/yext/visual-editor/pull/842)) ([c2d8558c](https://github.com/yext/visual-editor/commit/c2d8558cd48c3ca9b7c479bef2379965f86656fa))
- move Open Now in locator to filters modal ([#821](https://github.com/yext/visual-editor/pull/821)) ([809f4401](https://github.com/yext/visual-editor/commit/809f44019a9392f9620ddd33c62a86ad0b63d8ce))

##### New Features

- empty secondary header state ([#889](https://github.com/yext/visual-editor/pull/889)) ([6f8f7e9f](https://github.com/yext/visual-editor/commit/6f8f7e9f7cf1d7d776ef01bebb3ce277f3ebd72c))
- empty states for promo and banner sections ([#874](https://github.com/yext/visual-editor/pull/874)) ([759c0ef0](https://github.com/yext/visual-editor/commit/759c0ef073321ee12717360fd61e7d52a4299313))
- empty state for reviews section ([#869](https://github.com/yext/visual-editor/pull/869)) ([f59cd8ec](https://github.com/yext/visual-editor/commit/f59cd8ec849634659b2ad968c5c4b245cc90e312))
- empty state for NearbyLocations ([#868](https://github.com/yext/visual-editor/pull/868)) ([30f6b01c](https://github.com/yext/visual-editor/commit/30f6b01cec55e9b9fc873a677194214221cbb283))
- make showing distance options in filters modal a toggleable prop ([#866](https://github.com/yext/visual-editor/pull/866)) ([cf036a04](https://github.com/yext/visual-editor/commit/cf036a04c833d428e2791626f43a0b12a7aed514))
- add mapbox empty state ([#864](https://github.com/yext/visual-editor/pull/864)) ([de0ca722](https://github.com/yext/visual-editor/commit/de0ca72289bf7846b8d720ff33d08487bce9bd7c))
- derive Get Directions link in locator from ref_listings if present ([#860](https://github.com/yext/visual-editor/pull/860)) ([068bd240](https://github.com/yext/visual-editor/commit/068bd240bbcc2a87fdc3ba1b06341d82c056be22))
- read Locator starting location from initialLocation query parameter ([#849](https://github.com/yext/visual-editor/pull/849)) ([5e0ee30b](https://github.com/yext/visual-editor/commit/5e0ee30bb87b1c60e772bb903fa32729d1c410e7))
- remove empty values from schema ([#850](https://github.com/yext/visual-editor/pull/850)) ([7be26926](https://github.com/yext/visual-editor/commit/7be269268df49c417b8a7b85a3b6751ff6ce1f8c))
- add facets to locator component filter modal ([#833](https://github.com/yext/visual-editor/pull/833)) ([00dc6e45](https://github.com/yext/visual-editor/commit/00dc6e4593e65b73f61ea9a0e6f4708609be99fe))
- add breadcrumbs and reviews schema ([#843](https://github.com/yext/visual-editor/pull/843)) ([eb209b5c](https://github.com/yext/visual-editor/commit/eb209b5cd8f2f3622b396c98ec41e0ee00935f61))
- use ref_listings ([#846](https://github.com/yext/visual-editor/pull/846)) ([7e955c0a](https://github.com/yext/visual-editor/commit/7e955c0a2f8386fabb70b93ae92f91869b77dc8d))
- add root migrations and migrate schema ([#848](https://github.com/yext/visual-editor/pull/848)) ([19562ae9](https://github.com/yext/visual-editor/commit/19562ae9ae38fcb4e5c9835386d36f3548d64ebe))
- dynamic option selector field and locator dynamic fields setting ([#826](https://github.com/yext/visual-editor/pull/826)) ([05743973](https://github.com/yext/visual-editor/commit/057439732d361a7b9bbc1b83d32c7a44e50fc17d))
- add canonical url to pages ([#827](https://github.com/yext/visual-editor/pull/827)) ([f9d86987](https://github.com/yext/visual-editor/commit/f9d86987338df39335588962a628a0717ce592f3))
- remove all field icons ([#813](https://github.com/yext/visual-editor/pull/813)) ([3c96f5f1](https://github.com/yext/visual-editor/commit/3c96f5f124dd6ffa65442564df26a9e9725e81f5))
- add Banner Section to Locator and Directory pages ([#811](https://github.com/yext/visual-editor/pull/811)) ([0aeaeca7](https://github.com/yext/visual-editor/commit/0aeaeca73614ba65c00356ca0b2ef87eefde6d5f))
- provide default schema to parent window ([#791](https://github.com/yext/visual-editor/pull/791)) ([b8c4aa14](https://github.com/yext/visual-editor/commit/b8c4aa145bf813876eebf3d4e78805485a770e70))

##### Bug Fixes

- default layout data fixes ([#910](https://github.com/yext/visual-editor/pull/910)) ([18ea6156](https://github.com/yext/visual-editor/commit/18ea6156bddcb03bf1078a9d89db96e8c45bf198))
- handle insight section react issues and RTF's logic ([#906](https://github.com/yext/visual-editor/pull/906)) ([f7ec4e5a](https://github.com/yext/visual-editor/commit/f7ec4e5a52670799aef476fcea05be7bf66983e7))
- timestamp hydration issues ([#907](https://github.com/yext/visual-editor/pull/907)) ([731400d4](https://github.com/yext/visual-editor/commit/731400d4091f9581a45be8bba8cb3d74dd8541d6))
- set pointer capture errors leading to stuck state ([#901](https://github.com/yext/visual-editor/pull/901)) ([4a63b75b](https://github.com/yext/visual-editor/commit/4a63b75b4ad2c5a4d497dcf42c21aec7a10340de))
- classic hero image doesn't respect width prop ([#900](https://github.com/yext/visual-editor/pull/900)) ([1107aaed](https://github.com/yext/visual-editor/commit/1107aaedfb26c180f89eb223b79fc5485fc5f873))
- copyright not updating and alignments not respected ([#899](https://github.com/yext/visual-editor/pull/899)) ([f6954085](https://github.com/yext/visual-editor/commit/f6954085a83e87a9664cb129fb92b5fedab0e1d8))
- card image aspect ratios ([#897](https://github.com/yext/visual-editor/pull/897)) ([eb67d0e0](https://github.com/yext/visual-editor/commit/eb67d0e00f2b24e1d49a7cd372dbb0cefedf690b))
- directory title redirects and props ([#894](https://github.com/yext/visual-editor/pull/894)) ([891bbf9a](https://github.com/yext/visual-editor/commit/891bbf9a0633dc332caed88216f9790132508b35))
- allow other fields for Services list ([#896](https://github.com/yext/visual-editor/pull/896)) ([5b40d48e](https://github.com/yext/visual-editor/commit/5b40d48e1c0f71c097f18bf316c8e74591018805))
- faq and insight indexing ([#895](https://github.com/yext/visual-editor/pull/895)) ([32ae218f](https://github.com/yext/visual-editor/commit/32ae218fa76e63900dd994219c898c9981b029fb))
- team section event names ([#891](https://github.com/yext/visual-editor/pull/891)) ([eafaf145](https://github.com/yext/visual-editor/commit/eafaf145a41f50918e33f4d7b96105630bb1fc10))
- footer styles ([#893](https://github.com/yext/visual-editor/pull/893)) ([e072f10b](https://github.com/yext/visual-editor/commit/e072f10b77505f99bd390800d09a8835680d1f40))
- migrate missing props ([#887](https://github.com/yext/visual-editor/pull/887)) ([3f65c4e5](https://github.com/yext/visual-editor/commit/3f65c4e554fa50f0a12077cdeada853a37c5d888))
- header event names ([#892](https://github.com/yext/visual-editor/pull/892)) ([239368b6](https://github.com/yext/visual-editor/commit/239368b6e648735174c91196c881167494a0efc9))
- hero cta migration ([#890](https://github.com/yext/visual-editor/pull/890)) ([2f2ad55c](https://github.com/yext/visual-editor/commit/2f2ad55c0b73e85888ad3884f9a26781e44a997b))
- slots performance when tab is switched ([#883](https://github.com/yext/visual-editor/pull/883)) ([c23a2448](https://github.com/yext/visual-editor/commit/c23a2448ebc4c55fee1ffdea19952f926b74604c))
- address cta migration fallback ([#885](https://github.com/yext/visual-editor/pull/885)) ([49c524ed](https://github.com/yext/visual-editor/commit/49c524ed1ec83f6dade36972e59082e6cbbf697c))
- add slots to Locator config ([#879](https://github.com/yext/visual-editor/pull/879)) ([41761ce5](https://github.com/yext/visual-editor/commit/41761ce53b66cf2b77c6952cf1f895ae252b0fd4))
- restore functionality from merge ([#882](https://github.com/yext/visual-editor/pull/882)) ([e3bfe053](https://github.com/yext/visual-editor/commit/e3bfe0536f7f655225da0ea86303f6da67357432))
- only derive results summary name from location/countryCode ([#877](https://github.com/yext/visual-editor/pull/877)) ([8bc0c75e](https://github.com/yext/visual-editor/commit/8bc0c75eece6b8c0aa2df9effae10f5567e734e5))
- hide pill boxes for address.countryCode filters in locator ([#873](https://github.com/yext/visual-editor/pull/873)) ([4f3b28fc](https://github.com/yext/visual-editor/commit/4f3b28fcbee962abfee88093f24453c59f143ee3))
- schema resolution for special cases ([#862](https://github.com/yext/visual-editor/pull/862)) ([ecf2edc4](https://github.com/yext/visual-editor/commit/ecf2edc44dad36eca07251fd4621fcad4820c90d))
- locator migrations ([#865](https://github.com/yext/visual-editor/pull/865)) ([507da022](https://github.com/yext/visual-editor/commit/507da0222e3cf6d82bcc54e1305f58c27c6c3608))
- handle the equals matcher for field value static filters in locator ([#870](https://github.com/yext/visual-editor/pull/870)) ([b3dc19ee](https://github.com/yext/visual-editor/commit/b3dc19ee99a108f681b59a0bfa09c5582ae83a1b))
- adjust appearance and spacing of Locator Filter modal on small ([#867](https://github.com/yext/visual-editor/pull/867)) ([cca1907a](https://github.com/yext/visual-editor/commit/cca1907aeaf729dffe0fca8ea126188c09af0401))
- prevent re-rendering footer logo ([#861](https://github.com/yext/visual-editor/pull/861)) ([8d394ba8](https://github.com/yext/visual-editor/commit/8d394ba82a0abcac11e6936afa413fbc4b5a6f45))
- language picker when url templates are in use ([#840](https://github.com/yext/visual-editor/pull/840)) ([cefe7a6f](https://github.com/yext/visual-editor/commit/cefe7a6f2262a7e9b85e31d5aa45eca93b88a631))
- starter template ([#852](https://github.com/yext/visual-editor/pull/852)) ([cccf72a2](https://github.com/yext/visual-editor/commit/cccf72a2e19ad1c1da45304005e107d1eeb3cb0a))
- improve directory and locator schema ([#845](https://github.com/yext/visual-editor/pull/845)) ([1581ca46](https://github.com/yext/visual-editor/commit/1581ca46ce6ff56f6b5203c743c7769fba24ee0a))
- hours status not localized, filter does not persist ([#841](https://github.com/yext/visual-editor/pull/841)) ([7422d792](https://github.com/yext/visual-editor/commit/7422d792cab3b9ca76220f92dff681dd42b8c467))
- plugin build ([#844](https://github.com/yext/visual-editor/pull/844)) ([2cfbac9a](https://github.com/yext/visual-editor/commit/2cfbac9a55604897b7ad4b169cb47b41895ae741))
- directory meta fields ([#839](https://github.com/yext/visual-editor/pull/839)) ([012c91ad](https://github.com/yext/visual-editor/commit/012c91ad87416f9ca098b9690030b98d71130336))
- use timezone in HoursStatus content block ([#834](https://github.com/yext/visual-editor/pull/834)) ([9c73c51e](https://github.com/yext/visual-editor/commit/9c73c51eea9eeccf334bf0807d007ef268cabccb))
- locator phone number and search input ([#818](https://github.com/yext/visual-editor/pull/818)) ([e4b3fb09](https://github.com/yext/visual-editor/commit/e4b3fb09e378c850763d38037237ecf0b4aaaf3f))
- add pages-component css to rendered page css bundle ([#812](https://github.com/yext/visual-editor/pull/812)) ([33dd0b0a](https://github.com/yext/visual-editor/commit/33dd0b0aef86551e6b08f8e0de52fa2ccff6ad38))
- fixed position for expanded header ([#806](https://github.com/yext/visual-editor/pull/806)) ([85297926](https://github.com/yext/visual-editor/commit/8529792602024a1abba9dace26dd24d7ca4e1fac))
- provide LocalBusiness schema to location entity types ([#808](https://github.com/yext/visual-editor/pull/808)) ([3d0d392a](https://github.com/yext/visual-editor/commit/3d0d392a7f3f104ec482faa1b5b6c4903fe5863b))
- use entityPageSetUrlTemplates for resolving locator card urls ([#807](https://github.com/yext/visual-editor/pull/807)) ([74515526](https://github.com/yext/visual-editor/commit/74515526897bb30519eb2c53c89f0d34e8ccdd10))
- improve color contrast handling ([#805](https://github.com/yext/visual-editor/pull/805)) ([011d6c20](https://github.com/yext/visual-editor/commit/011d6c20571217e4305a301b2db629b4794fb376))
- refactor to remove vulnerability ([#799](https://github.com/yext/visual-editor/pull/799)) ([6e6dd90c](https://github.com/yext/visual-editor/commit/6e6dd90ca23efab778181b4122f6689e9193b6eb))
- load fonts in font selector ([#796](https://github.com/yext/visual-editor/pull/796)) ([bfcfe02d](https://github.com/yext/visual-editor/commit/bfcfe02d679288b63447cf3072a7d3a07c2c0095))
- fonts not loading in editor ([#793](https://github.com/yext/visual-editor/pull/793)) ([2eeb0f07](https://github.com/yext/visual-editor/commit/2eeb0f07d9407d96ffb06c2553077cf1503fb4ee))

##### Other Changes

- v0.0.64 ([ac4abe00](https://github.com/yext/visual-editor/commit/ac4abe0072c145a21bfb15a3cff7c74f59d4e99d))
- v0.0.63 ([3993d3ad](https://github.com/yext/visual-editor/commit/3993d3ad2026f355205fa5eb8bb2bf72638b8d9d))
- v0.0.62 ([b077096d](https://github.com/yext/visual-editor/commit/b077096d67acbd22d8e41d98e6fbbc8ee9393888))
- v0.0.61 ([a36cfe7e](https://github.com/yext/visual-editor/commit/a36cfe7e852f62a31505dd1388e357a3808d7ad4))
- v0.0.60 ([59b3fb36](https://github.com/yext/visual-editor/commit/59b3fb36ebfb315546009a536ff82b18d1ab6461))

#### 1.0.0-beta.0 (2025-11-05)

##### Chores

- slots QA part 4 ([#871](https://github.com/yext/visual-editor/pull/871)) ([e0d7c19b](https://github.com/yext/visual-editor/commit/e0d7c19bc4a9d56bfcbd244d5292bb3a8bb827a2))
- add placeholder images to defaultLayoutData ([9bfbbf69](https://github.com/yext/visual-editor/commit/9bfbbf697a593d086c5f53562b5bf10ed9545636))
- update layout data for version 41 ([#854](https://github.com/yext/visual-editor/pull/854)) ([c11ab898](https://github.com/yext/visual-editor/commit/c11ab898d7cb768c074ec21462b9802437cacadb))
- merge 'main' into 'fall-2025-slot-ify-components' ([#853](https://github.com/yext/visual-editor/pull/853)) ([5e4a7610](https://github.com/yext/visual-editor/commit/5e4a7610808b516484c955fce5ff87d7ef8d4194))
- merge main into fall-2025-slot-ify-components ([#814](https://github.com/yext/visual-editor/pull/814)) ([1943100a](https://github.com/yext/visual-editor/commit/1943100a13b10e8deeee7553000674ed4bbc30aa))
- merge main into fall-2025-slot-ify-components ([#804](https://github.com/yext/visual-editor/pull/804)) ([29222343](https://github.com/yext/visual-editor/commit/29222343d6de9aebb2be30776fdabb0bb0263553))
- page section translations and pass document in metadata ([#798](https://github.com/yext/visual-editor/pull/798)) ([c3c4f426](https://github.com/yext/visual-editor/commit/c3c4f42689abbc95aa6588a1439c64ed634c9e28))
- add VideoSection tests ([#795](https://github.com/yext/visual-editor/pull/795)) ([66f84bf7](https://github.com/yext/visual-editor/commit/66f84bf7a1cea5e13f5eed4d388ffc50e3031cbc))

##### New Features

- new placeholders and delete state for images ([#858](https://github.com/yext/visual-editor/pull/858)) ([4ef41432](https://github.com/yext/visual-editor/commit/4ef414324327ff9d9a15f75f0dc2b609366f473b))
- slot-ify footer ([#838](https://github.com/yext/visual-editor/pull/838)) ([57ac5d38](https://github.com/yext/visual-editor/commit/57ac5d38d4d42eac2f8f215b0a86e5ed90db6003))
- slotify expanded header ([#837](https://github.com/yext/visual-editor/pull/837)) ([e5b432ea](https://github.com/yext/visual-editor/commit/e5b432ea429200f634b238507e1ccef6828428cf))
- slot-ify directory ([#832](https://github.com/yext/visual-editor/pull/832)) ([8bc88a91](https://github.com/yext/visual-editor/commit/8bc88a913136bf2d7287ab39e0e51538e29778b9))
- slot-ify reviews ([#831](https://github.com/yext/visual-editor/pull/831)) ([bdfd91a9](https://github.com/yext/visual-editor/commit/bdfd91a9631275b381eaeb39f848ba6da0cf23a5))
- slot-ify PhotoGallerySection ([#828](https://github.com/yext/visual-editor/pull/828)) ([146d3450](https://github.com/yext/visual-editor/commit/146d34503d1f096338fb96b7f76e189e14a8713f))
- slot-ify testimonial section ([#830](https://github.com/yext/visual-editor/pull/830)) ([dc69f83d](https://github.com/yext/visual-editor/commit/dc69f83d429c1b9e169cfc14f7f37fbe1e88affe))
- use slots in nearby locations section ([#823](https://github.com/yext/visual-editor/pull/823)) ([58a219b2](https://github.com/yext/visual-editor/commit/58a219b26bcb24e313184bd21bce1730265909ca))
- slot-ify FAQSection ([#825](https://github.com/yext/visual-editor/pull/825)) ([2a630898](https://github.com/yext/visual-editor/commit/2a630898838fad309dd69e825b25537c49da2c91))
- slot-ify team section ([#824](https://github.com/yext/visual-editor/pull/824)) ([e685a186](https://github.com/yext/visual-editor/commit/e685a186687def4c197012999d21fe0e97cf1b39))
- slot-ify insights section ([#817](https://github.com/yext/visual-editor/pull/817)) ([16917c1a](https://github.com/yext/visual-editor/commit/16917c1ab34832063b0accd2048557f03980439f))
- use slots in events section ([#815](https://github.com/yext/visual-editor/pull/815)) ([3d4b9ee4](https://github.com/yext/visual-editor/commit/3d4b9ee4702597b482688654670ab51e3d7d408e))
- use slots in Product Section ([#810](https://github.com/yext/visual-editor/pull/810)) ([97dd7052](https://github.com/yext/visual-editor/commit/97dd70528a06ccdd9060df6720a87fd5cbb00b1a))
- slot-ify hero section ([#809](https://github.com/yext/visual-editor/pull/809)) ([9cde54c7](https://github.com/yext/visual-editor/commit/9cde54c78c2900d810ba32493d62889cdce4c4a7))
- use slots in promo section ([#803](https://github.com/yext/visual-editor/pull/803)) ([2620c2fb](https://github.com/yext/visual-editor/commit/2620c2fb1e5a91bc15b23e144e54bf32ab7e5ce9))
- slot-ify emails and phones for CoreInfoSection ([#801](https://github.com/yext/visual-editor/pull/801)) ([70a1ba0b](https://github.com/yext/visual-editor/commit/70a1ba0be4a22395b45147b8428bfc1bf6a5f785))
- slot-ify HoursTable and TextList for CoreInfoSection ([#800](https://github.com/yext/visual-editor/pull/800)) ([fadad574](https://github.com/yext/visual-editor/commit/fadad57429e1b4569fcea0a254ef5ecc59c0e459))
- add address slot ([#794](https://github.com/yext/visual-editor/pull/794)) ([c9fdd82a](https://github.com/yext/visual-editor/commit/c9fdd82a7ae7f38ec9bef8a2b539c56c6f0b49b5))
- use slots for Video Section ([#797](https://github.com/yext/visual-editor/pull/797)) ([b26640d6](https://github.com/yext/visual-editor/commit/b26640d618e0c0234c10a67c6f93cb40fa478a1c))
- add heading text slot ([#790](https://github.com/yext/visual-editor/pull/790)) ([7a677345](https://github.com/yext/visual-editor/commit/7a67734515c7e30716f4bb9257aa92684a856f7b))
- use img sizes attribute to improve page load speed ([#767](https://github.com/yext/visual-editor/pull/767)) ([db37b1d0](https://github.com/yext/visual-editor/commit/db37b1d0af81700827fce4e98368a24e2e860d8d))

##### Bug Fixes

- slots qa part 3 ([#863](https://github.com/yext/visual-editor/pull/863)) ([b2176684](https://github.com/yext/visual-editor/commit/b21766848da98dac89b1b8857c7105fed09a83d4))
- slots qa part 2 ([#859](https://github.com/yext/visual-editor/pull/859)) ([70d95e51](https://github.com/yext/visual-editor/commit/70d95e51a18d49a6bf733885e508f3445dedfbd1))
- promoSection migration with Video / Image ([#857](https://github.com/yext/visual-editor/pull/857)) ([885a26a3](https://github.com/yext/visual-editor/commit/885a26a3bd66092d11dbb238e953fe21600ad549))
- slots qa part 1 ([#855](https://github.com/yext/visual-editor/pull/855)) ([b36ff437](https://github.com/yext/visual-editor/commit/b36ff437a1a0a1f9e41ed0d893ad6580a537714a))
- migrations for slots ([#856](https://github.com/yext/visual-editor/pull/856)) ([bf6d2304](https://github.com/yext/visual-editor/commit/bf6d230472c8de441e8cc2054907b005458fa201))
- translation updates ([#851](https://github.com/yext/visual-editor/pull/851)) ([6b608673](https://github.com/yext/visual-editor/commit/6b608673d7a0b5a4e70560c6cf399c54fe8f6432))
- resize and truncate prop breadcrumbs ([#835](https://github.com/yext/visual-editor/pull/835)) ([23040767](https://github.com/yext/visual-editor/commit/23040767c3bc08584abd015c650f7d5700a46426))
- use parent id in migrated card ids ([#836](https://github.com/yext/visual-editor/pull/836)) ([6eeacdf0](https://github.com/yext/visual-editor/commit/6eeacdf053f0faf4b7f9e9c5cc7506b27f5102fd))
- duplicate action bar in promo and hero ([#822](https://github.com/yext/visual-editor/pull/822)) ([97d1873f](https://github.com/yext/visual-editor/commit/97d1873f579d7d178b7691b7d82333c993ae4238))
- miscellaneous slot bugs ([#816](https://github.com/yext/visual-editor/pull/816)) ([673cd303](https://github.com/yext/visual-editor/commit/673cd30363281f60ce834a478653338e76d4cf8d))
- insert schema as json instead of string ([#789](https://github.com/yext/visual-editor/pull/789)) ([752341c5](https://github.com/yext/visual-editor/commit/752341c5c89e533ad1f43597cdff61840814c7a4))
- locator jumpiness on hours component ([#787](https://github.com/yext/visual-editor/pull/787)) ([2d3b649e](https://github.com/yext/visual-editor/commit/2d3b649e4620347ca0970b04a69cf45cc13970b4))
- photo gallery css and update component tests ([#786](https://github.com/yext/visual-editor/pull/786)) ([b2eeabb8](https://github.com/yext/visual-editor/commit/b2eeabb8919d4149deaf56fa59ac11d94ad8ee55))

##### Other Changes

- v1.0.0-beta.0" ([6118c363](https://github.com/yext/visual-editor/commit/6118c363aa20d5d1be084e1bacdc42209c22faf2))
- v1.0.0-beta.0 ([e1a1957c](https://github.com/yext/visual-editor/commit/e1a1957cae876c669b54d5307224801150d6b04c))

##### Refactors

- cta prop fields ([#819](https://github.com/yext/visual-editor/pull/819)) ([6f2ba069](https://github.com/yext/visual-editor/commit/6f2ba069b558e6c7b47f454587ba0e8b822bfd37))
- pass variants directly into resolveComponentData ([#788](https://github.com/yext/visual-editor/pull/788)) ([a7072ecb](https://github.com/yext/visual-editor/commit/a7072ecba993e065329b74291cec2dae90ae7b79))

#### 0.0.67 (2025-11-21)

##### Chores

- more release tag fixes ([#914](https://github.com/yext/visual-editor/pull/914)) ([d59311ef](https://github.com/yext/visual-editor/commit/d59311ef0a12f7822255eda6461eabd37507f70f))

##### New Features

- customizable locator result cards ([#916](https://github.com/yext/visual-editor/pull/916)) ([019f599f](https://github.com/yext/visual-editor/commit/019f599fda1daa1dda8e679c7d3ef2555dd836a7))
- added grid-1 prop to existing grid layout ([#903](https://github.com/yext/visual-editor/pull/903)) ([6a08909a](https://github.com/yext/visual-editor/commit/6a08909a986e532e420b8b0014a47424b18f3471))
- adding comma seperated prop for TextList Component ([#902](https://github.com/yext/visual-editor/pull/902)) ([68a8e554](https://github.com/yext/visual-editor/commit/68a8e554b04f4d4a1059e721f71ccf60d72bd528))

##### Bug Fixes

- release tag sorting ([#909](https://github.com/yext/visual-editor/pull/909)) ([1d50111e](https://github.com/yext/visual-editor/commit/1d50111e14f365673726b5c0430ca9f09c513fe4))

#### 0.0.66 (2025-11-13)

##### Bug Fixes

- call migrate in locator template ([#904](https://github.com/yext/visual-editor/pull/904)) ([87abbf1d](https://github.com/yext/visual-editor/commit/87abbf1df499ff2e6dd31a3b986e5b778281daee))

#### 0.0.65 (2025-11-13)

##### Chores

- upgrade playwright ([#842](https://github.com/yext/visual-editor/pull/842)) ([c2d8558c](https://github.com/yext/visual-editor/commit/c2d8558cd48c3ca9b7c479bef2379965f86656fa))

##### New Features

- send schema preview to storm ([#876](https://github.com/yext/visual-editor/pull/876)) ([acd798ee](https://github.com/yext/visual-editor/commit/acd798ee0ffd1c79237ed4de100a8ecb1e844247))
- empty state for reviews section ([#869](https://github.com/yext/visual-editor/pull/869)) ([f59cd8ec](https://github.com/yext/visual-editor/commit/f59cd8ec849634659b2ad968c5c4b245cc90e312))
- empty state for NearbyLocations ([#868](https://github.com/yext/visual-editor/pull/868)) ([30f6b01c](https://github.com/yext/visual-editor/commit/30f6b01cec55e9b9fc873a677194214221cbb283))
- make showing distance options in filters modal a toggleable prop ([#866](https://github.com/yext/visual-editor/pull/866)) ([cf036a04](https://github.com/yext/visual-editor/commit/cf036a04c833d428e2791626f43a0b12a7aed514))
- add mapbox empty state ([#864](https://github.com/yext/visual-editor/pull/864)) ([de0ca722](https://github.com/yext/visual-editor/commit/de0ca72289bf7846b8d720ff33d08487bce9bd7c))
- derive Get Directions link in locator from ref_listings if present ([#860](https://github.com/yext/visual-editor/pull/860)) ([068bd240](https://github.com/yext/visual-editor/commit/068bd240bbcc2a87fdc3ba1b06341d82c056be22))
- read Locator starting location from initialLocation query parameter ([#849](https://github.com/yext/visual-editor/pull/849)) ([5e0ee30b](https://github.com/yext/visual-editor/commit/5e0ee30bb87b1c60e772bb903fa32729d1c410e7))
- remove empty values from schema ([#850](https://github.com/yext/visual-editor/pull/850)) ([7be26926](https://github.com/yext/visual-editor/commit/7be269268df49c417b8a7b85a3b6751ff6ce1f8c))
- add facets to locator component filter modal ([#833](https://github.com/yext/visual-editor/pull/833)) ([00dc6e45](https://github.com/yext/visual-editor/commit/00dc6e4593e65b73f61ea9a0e6f4708609be99fe))
- add breadcrumbs and reviews schema ([#843](https://github.com/yext/visual-editor/pull/843)) ([eb209b5c](https://github.com/yext/visual-editor/commit/eb209b5cd8f2f3622b396c98ec41e0ee00935f61))
- use ref_listings ([#846](https://github.com/yext/visual-editor/pull/846)) ([7e955c0a](https://github.com/yext/visual-editor/commit/7e955c0a2f8386fabb70b93ae92f91869b77dc8d))
- add root migrations and migrate schema ([#848](https://github.com/yext/visual-editor/pull/848)) ([19562ae9](https://github.com/yext/visual-editor/commit/19562ae9ae38fcb4e5c9835386d36f3548d64ebe))
- dynamic option selector field and locator dynamic fields setting ([#826](https://github.com/yext/visual-editor/pull/826)) ([05743973](https://github.com/yext/visual-editor/commit/057439732d361a7b9bbc1b83d32c7a44e50fc17d))

##### Bug Fixes

- allow selected distance to be unset ([#872](https://github.com/yext/visual-editor/pull/872)) ([16e94c7b](https://github.com/yext/visual-editor/commit/16e94c7b1446dbd9ae49a61dfed6054ba41e2657))
- hide filter modal when there is no applicable filters ([#880](https://github.com/yext/visual-editor/pull/880)) ([137e4fee](https://github.com/yext/visual-editor/commit/137e4fee5aab9a85a76025876174bcd5ce5e70fe))
- only derive results summary name from location/countryCode ([#877](https://github.com/yext/visual-editor/pull/877)) ([8bc0c75e](https://github.com/yext/visual-editor/commit/8bc0c75eece6b8c0aa2df9effae10f5567e734e5))
- hide pill boxes for address.countryCode filters in locator ([#873](https://github.com/yext/visual-editor/pull/873)) ([4f3b28fc](https://github.com/yext/visual-editor/commit/4f3b28fcbee962abfee88093f24453c59f143ee3))
- schema resolution for special cases ([#862](https://github.com/yext/visual-editor/pull/862)) ([ecf2edc4](https://github.com/yext/visual-editor/commit/ecf2edc44dad36eca07251fd4621fcad4820c90d))
- locator migrations ([#865](https://github.com/yext/visual-editor/pull/865)) ([507da022](https://github.com/yext/visual-editor/commit/507da0222e3cf6d82bcc54e1305f58c27c6c3608))
- handle the equals matcher for field value static filters in locator ([#870](https://github.com/yext/visual-editor/pull/870)) ([b3dc19ee](https://github.com/yext/visual-editor/commit/b3dc19ee99a108f681b59a0bfa09c5582ae83a1b))
- adjust appearance and spacing of Locator Filter modal on small ([#867](https://github.com/yext/visual-editor/pull/867)) ([cca1907a](https://github.com/yext/visual-editor/commit/cca1907aeaf729dffe0fca8ea126188c09af0401))
- prevent re-rendering footer logo ([#861](https://github.com/yext/visual-editor/pull/861)) ([8d394ba8](https://github.com/yext/visual-editor/commit/8d394ba82a0abcac11e6936afa413fbc4b5a6f45))
- language picker when url templates are in use ([#840](https://github.com/yext/visual-editor/pull/840)) ([cefe7a6f](https://github.com/yext/visual-editor/commit/cefe7a6f2262a7e9b85e31d5aa45eca93b88a631))
- starter template ([#852](https://github.com/yext/visual-editor/pull/852)) ([cccf72a2](https://github.com/yext/visual-editor/commit/cccf72a2e19ad1c1da45304005e107d1eeb3cb0a))
- improve directory and locator schema ([#845](https://github.com/yext/visual-editor/pull/845)) ([1581ca46](https://github.com/yext/visual-editor/commit/1581ca46ce6ff56f6b5203c743c7769fba24ee0a))
- hours status not localized, filter does not persist ([#841](https://github.com/yext/visual-editor/pull/841)) ([7422d792](https://github.com/yext/visual-editor/commit/7422d792cab3b9ca76220f92dff681dd42b8c467))
- plugin build ([#844](https://github.com/yext/visual-editor/pull/844)) ([2cfbac9a](https://github.com/yext/visual-editor/commit/2cfbac9a55604897b7ad4b169cb47b41895ae741))
- directory meta fields ([#839](https://github.com/yext/visual-editor/pull/839)) ([012c91ad](https://github.com/yext/visual-editor/commit/012c91ad87416f9ca098b9690030b98d71130336))

##### Other Changes

- v0.0.65" ([59f88ff7](https://github.com/yext/visual-editor/commit/59f88ff7983aae5590afdafe07e656eb33b4dd70))
- v0.0.65 ([384762cb](https://github.com/yext/visual-editor/commit/384762cb9494ad006bc01dce36e5a83c6ffd8878))

#### 0.0.64 (2025-10-24)

##### Chores

- move Open Now in locator to filters modal ([#821](https://github.com/yext/visual-editor/pull/821)) ([809f4401](https://github.com/yext/visual-editor/commit/809f44019a9392f9620ddd33c62a86ad0b63d8ce))

##### Bug Fixes

- use timezone in HoursStatus content block ([#834](https://github.com/yext/visual-editor/pull/834)) ([9c73c51e](https://github.com/yext/visual-editor/commit/9c73c51eea9eeccf334bf0807d007ef268cabccb))

#### 0.0.63 (2025-10-21)

##### New Features

- add canonical url to pages ([#827](https://github.com/yext/visual-editor/pull/827)) ([f9d86987](https://github.com/yext/visual-editor/commit/f9d86987338df39335588962a628a0717ce592f3))

#### 0.0.62 (2025-10-16)

##### Bug Fixes

- locator phone number and search input ([#818](https://github.com/yext/visual-editor/pull/818)) ([e4b3fb09](https://github.com/yext/visual-editor/commit/e4b3fb09e378c850763d38037237ecf0b4aaaf3f))

#### 0.0.61 (2025-10-10)

##### New Features

- remove all field icons ([#813](https://github.com/yext/visual-editor/pull/813)) ([3c96f5f1](https://github.com/yext/visual-editor/commit/3c96f5f124dd6ffa65442564df26a9e9725e81f5))
- add Banner Section to Locator and Directory pages ([#811](https://github.com/yext/visual-editor/pull/811)) ([0aeaeca7](https://github.com/yext/visual-editor/commit/0aeaeca73614ba65c00356ca0b2ef87eefde6d5f))

##### Bug Fixes

- add pages-component css to rendered page css bundle ([#812](https://github.com/yext/visual-editor/pull/812)) ([33dd0b0a](https://github.com/yext/visual-editor/commit/33dd0b0aef86551e6b08f8e0de52fa2ccff6ad38))
- fixed position for expanded header ([#806](https://github.com/yext/visual-editor/pull/806)) ([85297926](https://github.com/yext/visual-editor/commit/8529792602024a1abba9dace26dd24d7ca4e1fac))
- provide LocalBusiness schema to location entity types ([#808](https://github.com/yext/visual-editor/pull/808)) ([3d0d392a](https://github.com/yext/visual-editor/commit/3d0d392a7f3f104ec482faa1b5b6c4903fe5863b))
- use entityPageSetUrlTemplates for resolving locator card urls ([#807](https://github.com/yext/visual-editor/pull/807)) ([74515526](https://github.com/yext/visual-editor/commit/74515526897bb30519eb2c53c89f0d34e8ccdd10))
- improve color contrast handling ([#805](https://github.com/yext/visual-editor/pull/805)) ([011d6c20](https://github.com/yext/visual-editor/commit/011d6c20571217e4305a301b2db629b4794fb376))

#### 0.0.60 (2025-10-03)

##### New Features

- provide default schema to parent window ([#791](https://github.com/yext/visual-editor/pull/791)) ([b8c4aa14](https://github.com/yext/visual-editor/commit/b8c4aa145bf813876eebf3d4e78805485a770e70))
- use img sizes attribute to improve page load speed ([#767](https://github.com/yext/visual-editor/pull/767)) ([db37b1d0](https://github.com/yext/visual-editor/commit/db37b1d0af81700827fce4e98368a24e2e860d8d))

##### Bug Fixes

- refactor to remove vulnerability ([#799](https://github.com/yext/visual-editor/pull/799)) ([6e6dd90c](https://github.com/yext/visual-editor/commit/6e6dd90ca23efab778181b4122f6689e9193b6eb))
- load fonts in font selector ([#796](https://github.com/yext/visual-editor/pull/796)) ([bfcfe02d](https://github.com/yext/visual-editor/commit/bfcfe02d679288b63447cf3072a7d3a07c2c0095))
- fonts not loading in editor ([#793](https://github.com/yext/visual-editor/pull/793)) ([2eeb0f07](https://github.com/yext/visual-editor/commit/2eeb0f07d9407d96ffb06c2553077cf1503fb4ee))
- insert schema as json instead of string ([#789](https://github.com/yext/visual-editor/pull/789)) ([752341c5](https://github.com/yext/visual-editor/commit/752341c5c89e533ad1f43597cdff61840814c7a4))
- locator jumpiness on hours component ([#787](https://github.com/yext/visual-editor/pull/787)) ([2d3b649e](https://github.com/yext/visual-editor/commit/2d3b649e4620347ca0970b04a69cf45cc13970b4))
- photo gallery css and update component tests ([#786](https://github.com/yext/visual-editor/pull/786)) ([b2eeabb8](https://github.com/yext/visual-editor/commit/b2eeabb8919d4149deaf56fa59ac11d94ad8ee55))

##### Refactors

- pass variants directly into resolveComponentData ([#788](https://github.com/yext/visual-editor/pull/788)) ([a7072ecb](https://github.com/yext/visual-editor/commit/a7072ecba993e065329b74291cec2dae90ae7b79))

#### 0.0.59 (2025-09-26)

##### Chores

- upgrade pages-components to 1.1.3 ([#782](https://github.com/yext/visual-editor/pull/782)) ([5b1d567f](https://github.com/yext/visual-editor/commit/5b1d567f9732caef9b08777a1c629d7033a6a9cf))

##### Continuous Integration

- publishing improvements ([#781](https://github.com/yext/visual-editor/pull/781)) ([b927ef16](https://github.com/yext/visual-editor/commit/b927ef164a3cad7e81594645f3efe34573cd1aba))
- use npm trusted publishing ([#764](https://github.com/yext/visual-editor/pull/764)) ([92b05104](https://github.com/yext/visual-editor/commit/92b051040385fd59ca3379dbe6c257c3c4d63cba))

##### New Features

- use resolved user-edited schema ([#784](https://github.com/yext/visual-editor/pull/784)) ([864ce5b1](https://github.com/yext/visual-editor/commit/864ce5b19fa613fdab0b40810bda3ad95e33aabb))
- add Map Starting Location prop to Locator ([#777](https://github.com/yext/visual-editor/pull/777)) ([469c6856](https://github.com/yext/visual-editor/commit/469c68567069b23c8719595da2c4593594b9ebb2))
- add default schemas to advanced settings ([#775](https://github.com/yext/visual-editor/pull/775)) ([bd5a88a4](https://github.com/yext/visual-editor/commit/bd5a88a4fd9507a641b989dc5c5d328c15bf9aba))
- send schema markup message to YSS ([#771](https://github.com/yext/visual-editor/pull/771)) ([b7729e3d](https://github.com/yext/visual-editor/commit/b7729e3dde5480fb9972de967cd03c389eaf658b))
- add advanced settings in sidebar ([#769](https://github.com/yext/visual-editor/pull/769)) ([006ecf98](https://github.com/yext/visual-editor/commit/006ecf98090340228ac35bbd590932d6dfc3c8e3))
- component types documentation for AI ([#762](https://github.com/yext/visual-editor/pull/762)) ([86618dc3](https://github.com/yext/visual-editor/commit/86618dc35fd83f9cbd67a9c177edfb3a8601a950))

##### Bug Fixes

- make theme apply correct fonts ([#780](https://github.com/yext/visual-editor/pull/780)) ([e057f969](https://github.com/yext/visual-editor/commit/e057f96968c2c5daf1ad2fae1fd8cdfc24f919c0))
- cannot convert undefined or null to object sentry ([#785](https://github.com/yext/visual-editor/pull/785)) ([c69fcaff](https://github.com/yext/visual-editor/commit/c69fcaff41c08e6b2cd98c2e329343651071070b))
- save schemaMarkup to root across page loads ([#783](https://github.com/yext/visual-editor/pull/783)) ([fb00a939](https://github.com/yext/visual-editor/commit/fb00a939f48a112a322895204c5cd292492dfdd0))
- adjust height of insight, product, and team cards ([#779](https://github.com/yext/visual-editor/pull/779)) ([10991dbd](https://github.com/yext/visual-editor/commit/10991dbd6685b9afe47182cbefb913f440937051))
- mapbox performance on mobile ([#778](https://github.com/yext/visual-editor/pull/778)) ([fdc88a8b](https://github.com/yext/visual-editor/commit/fdc88a8b1466c870de6c37a9d73e3c46933a18b3))
- don't treat advanced settings as a component ([#772](https://github.com/yext/visual-editor/pull/772)) ([b6c9b976](https://github.com/yext/visual-editor/commit/b6c9b976fb679b75f1074fc8a2f6f0de9268bd9d))
- phoneNumbers in CoreInfoSection bombing out ([#773](https://github.com/yext/visual-editor/pull/773)) ([ba7049c7](https://github.com/yext/visual-editor/commit/ba7049c72890fc14d550706e7cd7fe95cfd63d90))
- handle event card description overflow ([#748](https://github.com/yext/visual-editor/pull/748)) ([69d5099c](https://github.com/yext/visual-editor/commit/69d5099c8ac014912312e1163317a9e36f80ec70))
- resolve base entity url templates in directory pages ([#770](https://github.com/yext/visual-editor/pull/770)) ([eb907bbb](https://github.com/yext/visual-editor/commit/eb907bbbd1c868ce8d4b695f8b6d979f6748a2e6))
- correct German 'open now' translation ([#768](https://github.com/yext/visual-editor/pull/768)) ([aaafe013](https://github.com/yext/visual-editor/commit/aaafe013aa61b21ab60fd18f770ec2eaaf7700b0))
- set openNow default prop for Locator ([#765](https://github.com/yext/visual-editor/pull/765)) ([358440f8](https://github.com/yext/visual-editor/commit/358440f820be342b3fd58a1064a2e63a7e0791ce))
- text list input ([#766](https://github.com/yext/visual-editor/pull/766)) ([ed8923e7](https://github.com/yext/visual-editor/commit/ed8923e7242f74318b3b9737892d1473c447c1dd))

##### Refactors

- styles into separate css exports ([#763](https://github.com/yext/visual-editor/pull/763)) ([baad20c4](https://github.com/yext/visual-editor/commit/baad20c41547a436c02adb8e86fdbcb66c19d160))

#### 0.0.58 (2025-09-12)

##### Chores

- move ve.config to package ([#756](https://github.com/yext/visual-editor/pull/756)) ([c2a34cc5](https://github.com/yext/visual-editor/commit/c2a34cc50cdeb8e4c68bc47dff44e7fca999714a))

##### Continuous Integration

- swap to public npm token ([e50af91a](https://github.com/yext/visual-editor/commit/e50af91a16a0d101de4f7693a7910f7ec8cd384b))
- swap to global npm token ([#761](https://github.com/yext/visual-editor/pull/761)) ([8f892e87](https://github.com/yext/visual-editor/commit/8f892e87ed5436374129d3ec05ec355bdb1cc3d0))

##### New Features

- handle embedded fields in html component ([#758](https://github.com/yext/visual-editor/pull/758)) ([722473b3](https://github.com/yext/visual-editor/commit/722473b377af1e5fbf4495e6640732d72d724029))

##### Bug Fixes

- dark brand colors in RTF ([#760](https://github.com/yext/visual-editor/pull/760)) ([0a0f3ed6](https://github.com/yext/visual-editor/commit/0a0f3ed65879173c5efc7ddcaa07185f031382a1))
- locator no results mobile width ([#757](https://github.com/yext/visual-editor/pull/757)) ([4734b6b1](https://github.com/yext/visual-editor/commit/4734b6b172d27fe903ccfd4b32053b59afea7cd3))
- resolve undefined 'state' error ([#755](https://github.com/yext/visual-editor/pull/755)) ([db52b5c8](https://github.com/yext/visual-editor/commit/db52b5c85d9d432506b0a0fd33acf9f0285ca549))

##### Other Changes

- v0.0.58 ([a83e4d23](https://github.com/yext/visual-editor/commit/a83e4d23285612c91518a604b42cc345a6292287))
- v0.0.58 ([2e1acfe8](https://github.com/yext/visual-editor/commit/2e1acfe86f96f2494914d46df0c08187e0491e18))
- v0.0.58 ([c88aaaa6](https://github.com/yext/visual-editor/commit/c88aaaa6299ecef7110a299d6bfb175865e79305))
- v0.0.58 ([409545a4](https://github.com/yext/visual-editor/commit/409545a4f074aea0a052a9a995f30967a47d38c1))
- v0.0.58 ([aff58b96](https://github.com/yext/visual-editor/commit/aff58b96984bab2ca607556bd8084177cbe21e55))
- v0.0.58 ([5161276a](https://github.com/yext/visual-editor/commit/5161276a6ab98e2c2f5e1b7a373e9c828dcdae45))
- v0.0.58 ([275081f6](https://github.com/yext/visual-editor/commit/275081f6de29fe70976d225c7184a53f61f14ac7))
- v0.0.58" ([fe55aa26](https://github.com/yext/visual-editor/commit/fe55aa26823287ab34a9650287d2d63a8e63a21c))
- v0.0.58 ([b02dedac](https://github.com/yext/visual-editor/commit/b02dedac7455d558486981c6dc87cc1fd84ff3ca))
- v0.0.58" ([ba09b6b4](https://github.com/yext/visual-editor/commit/ba09b6b40e620cc551d0b9b1a3cc635a22a711b1))
- v0.0.58 ([bd21958b](https://github.com/yext/visual-editor/commit/bd21958bf180f6664aa5309f2bfc804fd20e32ba))

#### 0.0.57 (2025-09-04)

##### Chores

- remove field not found warnings (#752) (ce9130f4)
- move theme config to package (#750) (bcc2658b)

##### Bug Fixes

- category filtering (#753) (0209525f)
- page metadata (#754) (42cd551f)
- cannot read properties of null error during editor load (#751) (66851806)
- prevent cta link from crashing when empty (#749) (eda3a461)
- fallback to primary template if alternate is missing (#747) (13b5a713)

#### 0.0.56 (2025-08-28)

##### Chores

- update fonts to match platform (#742) (57ad4b63)
- upgrade to Puck 0.20.1 (#741) (505199d9)
- ignore flaky footer change (#738) (758c63a2)
- add Grid test (#725) (243f9e14)
- continue improving flaky component tests (#722) (8b1d3468)

##### New Features

- use urlTemplate from \_pageset.config (#689) (20a49b83)
- video assets (#733) (baf30722)
- add Fixed option for Expanded Header (#737) (8f980987)
- improve locale deletion warning (#715) (e9223258)
- add liveVisibility to CustomCodeSection (#724) (5c51a2cd)
- have BannerSection's text use rich text (#723) (6085fd09)
- improve open now styling (#712) (5f360683)

##### Bug Fixes

- prevent HeroSection image flickering (#746) (bf66f553)
- image/video toggle (#745) (22a3ad09)
- embedded field conversion (#744) (bc51f892)
- translate select options (#743) (f0a1e74b)
- emailsComponent constant value crash (#740) (fab98f6c)
- add CTA Type option in entity field mode (#731) (bf0af512)
- prevent infinite re-renders with PhoneInput (#736) (80c4ace9)
- remove "flex-reverse" usage (#730) (c3865e83)
- live visibility in some sections (#732) (6da5356e)
- heroSection variants properly resolve struct fields (#729) (94e393db)
- adjust atoms to match new styling (#726) (2603cb31)
- use previously selected field for HeroSection and PromoSection (#728) (c389858d)

##### Other Changes

- open image upload drawer for static images (#687)" (#714)" (#716)" (#719)" (#721) (46ad0fa8)

##### Refactors

- additional asset image support (#727) (4f5676c2)

#### 0.0.55 (2025-08-14)

##### New Features

- update directory site name field (#720) (d0486843)
- add CTA Group component (#697) (888a41a8)
- hero variants (#704) (7a1c05ec)
- enhance CTA behavior (#702) (394d76b8)

#### 0.0.54 (2025-08-13)

##### New Features

- add Header Position prop to ExpandedHeader (#717) (39c4e8ef)
- add Hours props to directory (#711) (d9571b56)

##### Bug Fixes

- heroComponent's entity overrides broke (#718) (00033af3)

##### Other Changes

- open image upload drawer for static images (#687)" (#714)"" (#719) (4980aa9f)
- open image upload drawer for static images (#687)" (#714)" (#716) (548f6c80)

#### 0.0.53 (2025-08-12)

##### New Features

- sendLoadingProgress to parent (#707) (a35865a9)
- open image upload drawer for static images (#687) (29915e62)
- display hex values in background picker (#709) (5d7a2fe3)

##### Bug Fixes

- apply page section to grid (#713) (b5199d27)
- directory wrapping (#710) (0cbe8bd3)

##### Other Changes

- open image upload drawer for static images (#687)" (#714) (401d6585)

#### 0.0.52 (2025-08-11)

##### Chores

- add TranslatableString type to YextField (#706) (2fb957e8)

##### New Features

- update array field item labels (#708) (4b816dde)
- support category filtering (#705) (d3663709)
- warn when translation keys are deleted (#700) (f79ec675)
- allow different urls per locale for CTA links (#698) (800601d8)
- improve CoreInfoSection styling for tablet (#701) (1e03777a)

##### Refactors

- hybrid developer work flow (#699) (fdf820e1)

#### 0.0.51 (2025-08-06)

##### Chores

- test insight section (#680) (076c7219)
- update screenshot writing (#691) (b07849ef)
- update test folder name (#686) (51e8571b)
- more component test updates (#688) (18fa842d)
- reduce flaky tests again (#685) (95445a13)
- upgrade to Puck 0.19.3 (#658) (3ba22562)
- add tablet screenshots (#669) (57257316)
- swap react-phone-number-input to react-international-phone (#670) (ff603dc3)
- reduce flaky tests (#663) (60e33735)
- replace document with streamDocument (#655) (76f06fc5)

##### Documentation Changes

- add autogenerated component docs (#632) (9584c352)

##### New Features

- use entity type name in field selector (#695) (a0311f86)
- ignore locale warning flag (#694) (3fd52e01)
- support for component filtering (#673) (732cfe53)
- add max width options to ExpandedHeader and ExpandedFooter (#678) (4ebb12d8)
- revamp grid to new core information grid section (#660) (ddc7b253)
- nearbyLocations loading state and props fix (#676) (da347a02)
- use favicon from document (#671) (18240920)
- add i18n for contentBlocks (#664) (2860ed88)
- honor layoutTaskApprovals site setting (#667) (c2353a1b)
- custom code component (#662) (de78733e)
- use pageset contentEndpointId (#651) (645c06ce)
- use starter template for StackBlitz (#636) (1b852ec6)
- improve fallbacks for ZH languages (#644) (f134a75d)

##### Bug Fixes

- revert hoursStyling changes (#692) (4a42c7fa)
- small translation bugs for ExpandedFooter (#693) (02f5e3dc)
- coreInfo headingAlign prop applies to all columns (#677) (0396e0fa)
- collapse expanded header for narrow windows (#666) (bddb72bb)
- promo medium viewport (#674) (cb062991)
- long directory root causes breadcrumbs overflow (#665) (ef2cd309)
- typos (#672) (12f401bd)
- have photo gallery properly render on mobile view and promo in medium view (#668) (d164cc30)
- adjust padding in locator map (#661) (02110336)
- mapbox static map updates (#656) (407a0263)
- handle RTF objects outside of Translatables (#659) (0f5c6a09)
- use workspace for starter ve package (#657) (5b726020)
- removes horizontal padding from PromoSection's text (#654) (ea353ca8)
- add zh fallbacks for platform (#650) (05814243)
- name field on locator filters (#649) (44c83577)

##### Other Changes

- false (#690) (ab7bfdb7)

##### Refactors

- use slots for grid (#696) (3fc3cdf0)
- resolve translations and entity fields together (#652) (cb6ed71d)
- switch to awesome-phonenumber (#653) (451413ee)

#### 0.0.50 (2025-07-18)

##### Bug Fixes

- replace const { document } = useDocument(); (#648) (3455b317)

#### 0.0.49 (2025-07-17)

##### Bug Fixes

- use old constant value input for string lists (#647) (3fe13904)
- useDocument instead of document args (#646) (9e45112c)

#### 0.0.48 (2025-07-17)

##### Chores

- fix issues caused by merges (#635) (b4708a00)
- more Directory and PageSection tests (#612) (1a6ecd8a)
- add tests for static map and reviews (#628) (fba1f5a1)
- wait for image load in component tests (#620) (99e4859c)
- add tests for NearbyLocations and Locator (#624) (be8f6faa)
- fix unit test action vulnerability 2 (#625) (bbe6cbcf)
- expanded footer tests (#621) (73519086)
- tests for ExpandedHeader (#613) (971c015f)
- unit test action vulnerability (#617) (edf80bf8)

##### New Features

- add Title prop to Directory component (#595) (06391873)
- add variant for all CTA's (#639) (570e3153)
- normalize locales (#630) (ac8ea89b)
- add entity field embedding to constant fields (#582) (1662f1d5)
- resolve embedded fields in constant values (#614) (82512790)
- copy/paste component data (#618) (3839963d)

##### Bug Fixes

- pass the correct document to resolveTranslatableString (#643) (7896e887)
- resolved embedded fields in resolveTranslatableString (#642) (0e15252f)
- change "zh-CN" to "zh" (#638) (15cf4de9)
- lint and i18n (#640) (4b8419e8)
- expanded header migration (#627) (42324170)
- cleanup release json error (#633) (c102580c)
- install pkg.pr.new package (#629) (f6b94e94)
- dark background handling for brand colors (#631) (ecf51494)
- minor UI fixes and updated social validations in ExpandedFooter (#619) (6ccf7db8)
- image rendering on live page (#623) (e12cca9d)

##### Refactors

- run component tests on playwright docker image (#603) (4c8540ed)
- filter current location from nearbyLocations (#616) (edc62161)

#### 0.0.47 (2025-07-11)

##### New Features

- document data in reviews component (#611) (d8cf5e94)

##### Bug Fixes

- use shared getPath for Directory/Locator/NearbyLocations links (#615) (b8df0d80)
- hide/show props for Header CTAs (#610) (c907e70b)

#### 0.0.46 (2025-07-10)

##### Chores

- update default layout data again (#600) (0860c140)
- add component screenshot tests (#578) (cb824451)

##### New Features

- add ReviewStars atom to Hero (#589) (f077fd19)
- add workflow to clean up dev release branches (#591) (cfeb3252)
- add borderRadius selector (#597) (098ea85a)
- add theme Image section with BorderRadius (#599) (ddcb733c)

##### Bug Fixes

- logo alignment WRT links alignment (#607) (8b3b664a)
- copyright message alignment based on secondary links alignment (#609) (c1626ae7)
- added tiktok link (#608) (c7019eea)
- text wrapping for footer links (#606) (d8f065e9)
- show header background color on mobile (#605) (22081d25)
- hero hours (#602) (6c6b549c)
- add defaultItemProps for Expanded Footer Links (#604) (a8a45a30)
- test updates for recently added tests (#601) (75fff8ae)

#### 0.0.45 (2025-07-09)

##### Chores

- clean up header/footer image styling (#598) (701050f3)

##### New Features

- non-link analytics for ReviewsSection (#586) (c8cd28af)

##### Bug Fixes

- language dropdown fails page generation (#596) (1ab4d398)

#### 0.0.44 (2025-07-09)

##### Chores

- update default layout data for expanded header and footer (#594) (0d50bec9)
- deprecate header and footer (#592) (4af3c076)
- upgrade search-ui-react for more translations (#581) (458148f7)
- swap from eslint to oxlint (#553) (358fcd61)

##### New Features

- add backgroundColor to Breadcrumbs and Directory (#585) (51d301b4)
- expanded header and footer (#593) (5d78f64c)
- set up workflow to create a new dev release (#580) (3fcadbbc)
- reviews component (#564) (12b08b42)
- add non-link analytics to FAQ section and mobile header (#574) (a00a972c)
- add image styling props (#573) (012471ac)
- add Open Now button to locator (#569) (3a70acd7)
- add rtf functionality (#560) (81fe991d)
- make banner text RTF (#567) (9f75e959)
- hide banner if missing data (#566) (a617291f)
- add reviews component skeleton (#561) (cfa011ad)
- update i18n for context (#559) (0fba9813)
- add links to nearby location cards (#554) (dc968be3)
- **components:** add card styles (#583) (cc454c8d)

##### Bug Fixes

- display heading spans as block (#590) (e290f4f4)
- update hero/promo images on mobile (#588) (017d0ba5)
- re-add directory card border (#587) (25fe6d37)
- set default button font to font-normal (#584) (22eef1aa)
- default_directory to defaultdirectory in starter (#579) (bdec50cb)
- truncate strings in BasicSelector (#572) (6251f611)
- nearbyLocations warning spam (#576) (9895d54e)
- reduce fonts imported into generated pages (#571) (a1ccd2fe)
- update faq to work without js (#565) (64db6d6e)
- react warnings and proxied dev migrations (#563) (278bedef)
- default language dropdown value in Editor (#557) (a71a90d7)
- add missing locale labels (#555) (222e08a3)
- **components:** added missing i18n to header (#570) (06f517eb)

##### Refactors

- update hoursTable translations (#575) (ca7b88f2)
- adjust analytics (#562) (7ae1756e)
- background color selector (#558) (d43d7417)
- remove chevron from entity field selector (#556) (d49ea059)

#### 0.0.43 (2025-06-18)

##### Bug Fixes

- locator results link (5fb1767e)

#### 0.0.42 (2025-06-18)

##### Chores

- upgrade pages and pages-components for local dev (#540) (1a3b54a5)
- hide translation diffs (#533) (29218359)
- separate translatableString and RTF2 configs (#531) (aae76f64)
- remove collections (#523) (fa38702f)
- add site setting instructions to hybrid development docs (#519) (5660b844)

##### New Features

- update template manifest (#552) (40f9a418)
- add defaultProps to arrays (#551) (b3b0e90e)
- add “near me” button and add analytics to locator (#542) (5538429b)
- add hasLocalizedValue to translation struct (#546) (9301c284)
- add heading styles for promo section (#541) (bf86a330)
- add directory root prop (#539) (937101eb)
- const value defaults for non-core components (#536) (3a012497)
- add heading align for testimonial component (#537) (4be4bee4)
- edit constant value rtf fields in drawer (#538) (68880607)
- add heading alignment prop (#522) (4b0ebcbd)
- translate Phone label for CoreInfoSection (#527) (58efda1c)
- add i18n for CTA type and locale labels (#524) (732e2d80)
- add i18n support in components (#520) (56808e04)
- add Language Dropdown to Header (#514) (9840a74d)
- add platform translations part 2 (#521) (01cbd9a7)
- add platform translations part 1 (#509) (c6dffaec)
- useDocumentLocale for constant value translations (#518) (e2d2a778)
- add constant value i18n support (#508) (08256922)

##### Bug Fixes

- limit mapbox size (#550) (0944f985)
- persist struct constant value (#547) (e8fabc6d)
- translate "Get Directions" (#526) (a97d81a7)
- add struct label translation (#525) (c4f25193)
- allow multiple phones in phone list (#515) (af0e2391)

##### Refactors

- translatable string labels (#543) (ed25db0a)
- add overrides for specific problem fonts (#548) (fbaa14d0)
- struct fields (#532) (88fc8a13)
- remove unsupported fonts (#528) (ad4941f4)

##### Tests

- add i18n Github action check (#504) (ae14f3e5)

#### 0.0.41 (2025-06-05)

##### Chores

- update languages to generics (#506) (8a3f5ddc)
- automatic testing improvements (#488) (1075bcfa)

##### Documentation Changes

- update Migrations title (#478) (f46727d3)
- add hybrid implementation docs (#469) (2b68f25d)

##### New Features

- make locator map interactive and update locator component stylings (#511) (82b24620)
- add hoursTable atom with translations (#502) (9a3564cd)
- set translation languages (#503) (76861274)
- add translations for HoursStatus (#494) (57cc29f9)
- add generateTranslation script (#501) (305a9633)
- extract strings for translation (#483) (0f5f4e7c)
- resize tooltips based on viewport (#497) (81ec1b9d)
- update analytics (#496) (1bb41c3d)
- add RTF body variants (#493) (54603344)
- update colors for entity field tooltips (#491) (f8ca4514)
- show entity type name in field label (#489) (e93e5448)
- use string constant value for RTF (#492) (46f08312)
- adjust paths in main template (#490) (d049168d)
- support component prop overrides (#486) (b209aec8)
- add entity field switch (#485) (3f244a28)

##### Bug Fixes

- ignore email list length in constant value mode (#513) (efd52422)
- update template manifest description (#510) (0787f847)
- hide email list length when using constant value (#500) (61baef67)
- handle static fonts with multiple weights (#487) (fbe4be5b)
- do not cleanup manifest file (#477) (e1938299)

##### Refactors

- enable locales in hours status (#512) (a831d64f)
- only comment migration warning once (#499) (4338c25c)

#### 0.0.40 (2025-05-22)

##### Chores

- improve automated tests (#459) (1210ee5b)
- update test data (#454) (e63591aa)

##### New Features

- update publish to update pages (#471) (ef9567a8)
- update fields to data, styles, liveVis format (#475) (ca9681b7)
- font search (#474) (baffdbb4)
- header updates (#470) (2b4ca9b7)
- update text and tooltip for YextEntityFieldSelector (#472) (5db5b0aa)
- expand font options (#460) (d1090523)
- phone constant input (#468) (2fc2c589)
- add search locator component (#453) (b5752a0e)
- add migration check (#462) (15611fcc)
- use app API key for analytics (#465) (2066858a)
- update NearbyLocations to use new document data (#463) (277d788c)
- generate template manifest (#451) (591e3549)
- add modal for Send for Approval flow (#456) (41ddab2a)
- support boolean and option with YextEntityField (#458) (7f4e8492)
- data migrations (#452) (cee1c445)
- add const value support for testimonials section (#449) (62c04ffc)
- support const values for team section (#448) (b93ac418)
- add const support for faqs section (#447) (8b3b45e6)
- product section const value support (#444) (0a29c8da)
- insight section const value support (#443) (556360d1)
- event section constant value support (#441) (3785204a)

##### Bug Fixes

- fix image warnings (#467) (8ef85bd0)
- react warnings and RTF styling (#455) (05fe4dc6)
- small component updates (#466) (302f8c1d)
- remove text-body-fontSize-sm (#464) (6a0c378d)
- card heading levels (#457) (4b3276f4)
- hide columns in CoreInfoComponent if no data (#442) (be00e55d)
- cleanup component registry (#439) (8997d635)

##### Refactors

- handle missing data in Insights and Products (#473) (7b318116)
- update entity field tooltips (#445) (8148f7c7)

#### 0.0.39 (2025-05-09)

##### New Features

- built-in fields component updates (#434) (6243f6f2)
- support fullstory in editor iframe (#423) (0b30929a)
- apply headerScript from document (#413) (9542a127)

##### Bug Fixes

- adjust list types (#438) (b22c3a92)
- heading -> name (#437) (a86c629f)
- adjust types (#436) (1cee828d)
- upgrading doesn't break page generation (#435) (a315bc08)

#### 0.0.38 (2025-04-29)

##### New Features

- add directory template (#409) (3a799774)
- add rows option to grid (#406) (63972234)
- support type.rich_text_v2 (#405) (70d310e2)

##### Bug Fixes

- remove buildSchema logic and use document.\_schema (#408) (43567ba9)
- photoGallery returning zero (#407) (85b68294)
- disallow all pointer events and hover states in Theme Editor (#395) (93cf75ff)

#### 0.0.37 (2025-04-25)

##### Bug Fixes

- issue calling .map on undefined (#404) (cae399fa)

#### 0.0.36 (2025-04-24)

##### Bug Fixes

- handle undefined in FAQsSection (#403) (8167d831)
- handle older FAQs components w/o collection values (#402) (ea4fb08d)

#### 0.0.35 (2025-04-24)

##### Chores

- add wcag testing (#367) (300e6e11)

##### New Features

- update mapbox size on various events (#366) (d294da17)
- adjust FAQsSection into Collection (#397) (9f0dcc28)
- add docs build (#389) (78405347)
- add alignItems to flex (#385) (8a9a9724)
- use field display names in Entity Field selector (#380) (655319ad)
- add liveVisibility prop to Promo (#381) (78e355b4)
- add YextField (#373) (d9dc7574)

##### Bug Fixes

- hero link misalignment (#401) (69559e49)
- adjust YextEntityFieldSelector (#400) (247fcd1e)
- adjust PhotoGallery to supports constant (#398) (e3d249f5)
- fix Collection "grid" mode applying in entity mode (#394) (6c8162ed)
- photoGallery bugs and update for list (#393) (3c0a9822)
- swap to commonjs for postcss and registry build (#392) (383e3441)
- handle ComplexImageType in image atom (#391) (2c4d80e4)
- entity fields missing in local dev (#390) (60165b49)
- replace break-all in Promo (#388) (2acb8a53)
- header image size on mobile (#387) (3e9ed2cd)
- handle visibilityWrapper on older props (#386) (da3c5cdf)
- hide header/footer links if Link is not set (#384) (9170f3d4)
- adjust Product Card props (#383) (69541a50)
- card heights adjust (#382) (17d26ae0)
- cta undefined (#378) (c09b5db8)
- switch unit test dependency install order (#379) (25353bad)
- adjust address in NearbyLocations (#375) (b3b2eee4)
- default address to entity value (#372) (a110ba29)
- don't render sample text if field is mapped (#371) (d7dfda74)
- correct column spacing for core info section (#370) (35f5a853)
- update yextVisualEditorPlugin (#369) (33ed059b)
- wcag issues (#368) (15cc4c4b)

##### Refactors

- move dm display name fields to dm namespace (#396) (015aaa1b)
- directory improvements (#374) (79c87c8b)
- move components into folders (#376) (d47766f0)
- separate component directories and alias imports (#343) (52f9b177)

#### 0.0.34 (2025-04-13)

##### New Features

- merge new components (#365) (6a7e2391)

##### Bug Fixes

- remove plugin from /starter (#281) (8c06922c)

#### 0.0.33 (2025-03-21)

##### Bug Fixes

- adjust breadcrumbs (#278) (1f0db194)

#### 0.0.32 (2025-03-20)

##### Chores

- update pages components to 1.1.4 (#267) (9b1209c8)
- include local data in starter (#261) (f8433966)

##### New Features

- add yextVisualEditorPlugin() (#252) (b8f55213)
- get googleTagManagerId from visualEditorConfig instead of theme (#259) (20894caf)
- convert select fields to autocomplete combobox (#258) (e1d93afc)
- disable component selection in theme mode (#249) (9c4b7214)
- remove theme left panel, not needed after removing GTM (#255) (8727bdde)
- remove left toggle for theme manager (#254) (00a7e95b)

##### Bug Fixes

- google tag manager id path (#268) (54286cdc)
- add checks for breadcrumbs (#266) (8c4add71)
- adjust plugin on server start (#265) (dbccc919)
- read relativePrefixToRoot from templateProps (#262) (3787d8e6)
- editor returns error 404 when in reseller account (#260) (3ceb9167)
- visual editor fails to build (#257) (e395589d)
- write to localstorage in dev mode (#248) (d3861d8d)
- undefined footer links (#250) (307db820)
- prevent loading bar from going backwards (#247) (1d06d28b)

##### Refactors

- localstorage updates (#251) (f6f28b2b)
- remove entity fields toggle from theme editor (#253) (2f499827)

#### 0.0.31 (2025-02-27)

##### New Features

- add includeHyperlink option to Phone component (#246) (fd1f0190)
- add useTemplateProps (#245) (88c0caca)
- add Directory component (#243) (d7a4c754)

##### Refactors

- update components to use Link (#244) (a4f88b4b)

#### 0.0.30 (2025-02-25)

##### New Features

- prepend prefix to social fields (#241) (221b98a7)
- update Emails to use Link component (#223) (daa3f087)

##### Bug Fixes

- grid columns on mobile (#242) (a83837ce)
- useEntityFields must be used within VisualEditorProvider (#239) (d06dfee7)

##### Refactors

- header changes (#236) (4d4472c2)
- footer adjustments (#237) (d7f747a8)

#### 0.0.29 (2025-02-21)

##### Chores

- update semgrep_check.yml to use ubuntu-latest (#231) (e5c273be)

##### New Features

- add breadcrumbs component (#235) (55423b26)
- add link styling section to theme config (#234) (2e6aba07)
- add undo/redo buttons to theme manager (#232) (41fac97e)

##### Bug Fixes

- editor flickers when saving state (#238) (f4486910)

#### 0.0.28 (2025-02-13)

##### New Features

- add page level fields for Title and Description (#225) (c99be212)

#### 0.0.27 (2025-02-13)

##### Bug Fixes

- small grid and flex changes (#230) (67c12e32)

#### 0.0.26 (2025-02-13)

#### 0.0.25 (2025-02-13)

##### Chores

- update to puck 0.18.2 (#228) (7f954fcd)
- update to puck v0.18.1 (#216) (8edf00da)
- update postcss config to esm (#211) (9e95082c)

##### New Features

- further adjust grid and flex components (#224) (72aabe92)
- add weight to card prop (#206) (556fac14)
- add applyAnalytics (#220) (e3840080)
- add analytics ui to theme editor (#219) (2d3ee099)
- update testing starter's theme.config (#215) (c62176d4)
- adjust labels and values for props (#213) (57925f27)
- add theme mode to localDev mode (#210) (6c83779b)
- **deps:** add lz-compression for local storage (#221) (bb0c23bf)

##### Bug Fixes

- prevent re-renders on entity field tooltip toggle (#229) (79428427)
- format phone numbers correctly (#227) (a9080a85)
- update button font size options (#222) (e286359e)
- links open in new tab (#218) (4b72408a)
- update shadcn component registry (#217) (593b9323)
- editor does not load in firefox (#214) (20ee49ab)
- update component registry paths (#212) (fbb61d20)

##### Code Style Changes

- rename manger -> manager (#226) (b281697c)

#### 0.0.24 (2025-01-23)

##### Chores

- upgrade puck to v0.18.0 (#209) (6fff18c3)

##### New Features

- adjust Grid and Flex (#192) (d3ff492d)
- add link type to CTA (#208) (b828558a)
- add localDev mode (#194) (306db499)

#### 0.0.23 (2025-01-22)

##### New Features

- add localDev mode (fd0423be)

#### 0.0.23 (2025-01-22)

##### Chores

- upgrade puck to 0.17.4 (#203) (6dc417c9)

##### New Features

- set up error boundary and send errors to parent (#207) (d978bf58)
- pressing enter creates new item in list (#205) (0a267288)
- normalizeSlug (#191) (aa9778ff)
- address component updates (#196) (ae900fc9)
- set default field for emails component (#197) (cc88bed6)

##### Bug Fixes

- add entity field to get directions component (#204) (2bcf4bd9)
- resolveData stuck when updating footer props (#200) (3db59a55)
- error in constant text fields (#199) (af2a77f4)
- limit font-size for buttons (#198) (588b003d)
- add entity field tooltips to header and footer (#195) (01ec7a86)
- card component fixes (#189) (32d828a7)
- themeSaveState didn't match data from messenger (#190) (7b44d62a)
- entityField Wrapper (#186) (9056af08)
- reset border radius (#187) (c2ee5d3c)
- clear local changes closes on save state update (#188) (29c35f83)
- adjust wording from "templates" to "page sets" (#185) (dcfc7445)

##### Refactors

- banner component updates (#202) (a6a6be7a)
- remove uuid from Header and Footer (#201) (8cc1f39a)
- update constant value field styling (#193) (9333bfbc)

#### 0.0.22 (2025-01-10)

##### Bug Fixes

- undefined header and footer links (#184) (545c4581)

#### 0.0.21 (2025-01-09)

##### New Features

- add Banner component (#182) (d12ba2b9)

##### Refactors

- move pages-components to external peer to enable analytics (#183) (c12dd35c)

#### 0.0.20 (2025-01-03)

##### New Features

- add footer (#180) (570514e0)
- add card component (#177) (8e97f23f)

##### Bug Fixes

- header links fail build (#179) (d29c582f)
- entity field selection (#178) (c6311712)

##### Refactors

- update props for cta and get directions (#181) (f558b2f2)

#### 0.0.19 (2025-01-02)

##### Chores

- update puck and remove unused deps (#176) (5837c249)
- remove resolveVisualEditorData (#171) (b8e5d865)

##### New Features

- add header component (#175) (c76e89f9)

##### Bug Fixes

- font selector does not work with recent puck canaries (#167) (fe05cea4)

##### Refactors

- rename messengers (#173) (4f5612cb)
- read theme from document.\_\_.theme (#174) (0dfeac0f)
- update save state receivers (#172) (7eae66eb)
- custom twMerge and tailwind cleanup (#170) (d2241c46)

#### 0.0.18 (2024-11-21)

##### New Features

- collapse theme sidebar by default (#169) (1b2840d1)

##### Bug Fixes

- rename HoursTable again (#168) (b0ffbd66)

#### 0.0.17 (2024-11-21)

##### Chores

- upgrade puck (#166) (1ca31d13)

##### New Features

- use select for fontSize (#164) (32138590)
- add Promo component (#157) (69af3f70)
- add collapsible theme (#162) (d9037881)
- add theme body font to all components (#159) (1e0d94a6)
- font family selection (#154) (4d789359)
- add constant value support for CTA (#150) (f674a8fd)
- add additional button tw from theme (#151) (e7c75238)
- add border radius props to button (#146) (53c5bd74)
- hoursCard uses hours entity field (#148) (5dad9e72)
- add all components to registry (#145) (a476e399)
- add shadcn cli registry (#138) (b13f4f78)

##### Bug Fixes

- adjust components' exported names (#142) (938c3e30)
- adjust Get Directions component (#165) (f1943a7f)
- rename HoursCard to HoursTable in registry (#163) (d8935908)
- dev mode previews don't match puck iframe (#161) (6bd8d37c)
- dev mode ui state stuck in theme manager (#160) (a5c19f3c)
- adjust Grid components padding (#158) (b6c697e0)
- theme manager dev mode stuck loading (#155) (78ffbb37)
- make theme sidebar padding more consistent (#156) (7eac8887)
- rename HoursCard to HoursTable (#153) (265d5a51)
- hide constant value option if not defined (#152) (eda95977)
- use constantValue if no entity field is selected (#149) (cba1d17b)
- cannot access before initialization error (#147) (966065ee)
- adjust email padding (#144) (458501d4)
- adjust phone component (#143) (6d37d9d1)

#### 0.0.16 (2024-11-07)

##### Chores

- update Puck (9763e7b4)

##### Bug Fixes

- additional components qa (#139) (c0b4392c)
- constant value in GetDirections component (#141) (b7bb846b)

#### 0.0.15 (2024-11-06)

##### New Features

- add fontSize to getDirections (#140) (29e733b4)
- add NumberOrDefaultField (#133) (e06808ed)
- handle siteId in resolveVisualEditorData (#137) (75cbbb63)
- use localStorage when in dev mode (#134) (e7c3fd3a)
- add GetDirections component (#135) (ce63ff99)

##### Bug Fixes

- layout editor no longer requires themeId (#136) (c71255ce)

#### 0.0.14 (2024-11-04)

##### Chores

- update pnpm version (#132) (831da8fb)
- update Puck (43b4b424)

##### New Features

- add coordinate type EntityFieldTypes (#129) (a1d78a5c)
- pass themeData from content to layoutEditor (#130) (c0da8771)
- add visual editor components (#128) (bcdb0ff6)
- correctly support constant values for text lists (#127) (fea00f2c)
- change entity tooltip to just fieldId (#122) (ff30ff56)
- add generic support for constant value (#120) (a7118d2c)
- support address constant values (#119) (0a7a62f3)
- add support for image constant value (#116) (dbbc40e3)
- update getFilteredEntityFields to return lists (#118) (94abcbe5)
- add body text component (#108) (20935966)
- add header text component (#103) (3ddb00d2)
- add Image component (#102) (14d894a7)

##### Bug Fixes

- props QA for GridSection and HoursStatus (#131) (23de363f)
- entity field tooltips mess up css layout (#121) (d9b6fba9)
- formatting of entity fields when used in devMode (#117) (de7337c2)
- adjust colors in header component (#113) (8322fca5)
- header component (#112) (7ab5ced1)
- add label to ImageWrapperComponent (#109) (9a3e87b6)
- preview doesn't update on layout switch (#107) (d3966ec5)
- theme sidebar padding issue (#104) (784ba96f)

##### Refactors

- new theme.config format (#126) (085c673a)
- type layout data (#125) (9b8bb7bc)
- cleanup components (#110) (7f4e6450)
- setup folders for visual-editor components (#106) (0c7549c1)
- move useDocument, DocumentProvider from pages (#101) (0dd123e6)

#### 0.0.13 (2024-10-22)

##### Chores

- clean up theme manager (#85) (bbe4f51a)

##### Documentation Changes

- themeResolver and applyTheme documentation (#97) (2305fae8)

##### New Features

- add hash to ThemeSaveState (#91) (e1060b72)
- add theme preview support (#92) (dd6b369d)
- add dev mode theme preview (#86) (aac0527a)

##### Bug Fixes

- sidebar loses focus on input (#100) (d2049ec3)
- remove outerHTML vulnerability (#95) (396042c1)
- update puck history with new layout's config in theme mode (#93) (cd002787)

##### Refactors

- switch <AutoFieldPrivate> to <AutoField> (#98) (c5e80f46)
- separate message receivers (#90) (7309a905)
- simplify Editor.tsx and create LayoutEditor and ThemeEditor (#88) (243ef26a)
- always use px for theme number fields (#89) (f186516c)
- separate theme manager and visual editor internal editors (#87) (7049a562)

#### 0.0.12 (2024-10-11)

##### Bug Fixes

- don't load theme data when not in theme mode (ad051c32)

#### 0.0.11 (2024-10-11)

##### New Features

- **dev:** fix themes (#84) (e19ec2e4)
- load themes from content on published pages (#83) (eb01dbb1)
- handle theme data from content and local storage (#82) (ac768866)
- save theme data to YSS (#81) (d2043342)
- remove theme mode toggle (#79) (418bddf5)
- receive isThemeMode from storm (#76) (9e98ae0d)
- **components:** add react-color color picker (#68) (59afa7a8)

##### Bug Fixes

- **components:** fixed history desync after publish (#75) (0d08b035)

##### Refactors

- generate theme variables automatically and merge saved state with themeConfig for UI (#77) (7a8f8055)

#### 0.0.10 (2024-10-04)

##### Chores

- add test with react testing library (#62) (e0d545fc)

##### Documentation Changes

- adjust READMEs and move internal code (#64) (ba784362)

##### New Features

- add toggle for "Use Entity Field" vs "Use Constant Value" (#70) (a5bfe5e1)
- theme editor sidebar (#74) (b6902481)
- toggle theme editing mode (#65) (65d4e610)
- **util:**
  - add buildCssOverridesStyle (#72) (7ea4eebf)
  - add themeResolver (#69) (370ecac0)
  - use built-in fields (#73) (6347bef2)
  - use local stream for entity fields in dev mode (#61) (8a19028e)

##### Bug Fixes

- hide sidebar titles in theme mode via DOM (#71) (95c32294)
- add undefined to return type of resolveYextEntityField (#66) (1b3ab2b8)

##### Refactors

- rename EntityFieldType to YextEntityField (#67) (564933f7)

#### 0.0.9 (2024-09-26)

##### Chores

- pin Puck (a1bfd375)

##### Documentation Changes

- documentation updates for mappable fields (#58) (15e95382)

##### New Features

- hide static value field for complex entity types (#60) (51cc136e)

##### Bug Fixes

- update field filtering logic (#59) (040b919d)
- additional resolveYextEntityField undefined checks (#57) (7c03b721)
- mappable fields filter updates (#56) (a2622fe4)
- fields not returned by type when type was a subfield (1a5c5939)
- selector return type signature (#55) (42c70ce6)
- undefined checks for mappable fields (#54) (dcf4baa6)

#### 0.0.8 (2024-09-25)

##### Chores

- update to latest (official) puck version (54c6083d)
- add .idea to .gitignore (#46) (806e7239)

##### New Features

- constant value for mappable fields (#49) (745fcb1c)
- **util:**
  - add renderEntityFields function (#44) (ef7cc7bb)
  - add resolveProp function (#45) (37ceeff7)

##### Refactors

- mappable fields with static values version 2 (#53) (3dfe0382)

#### 0.0.7 (2024-09-16)

##### Chores

- remove old comment (beb59564)
- update to latest Puck canary (#41) (c7834fbb)

##### Documentation Changes

- update usePlatformBridgeDocument change (#36) (aa23b741)

##### New Features

- add and export schema types for streams (2d036e44)
- add hooks/provider for entityFields (#37) (9f6763ea)

##### Bug Fixes

- wrap EntityField in div (#42) (8f27df55)
- accordions inside EntityField tooltip (#43) (f2770c59)
- css was overriding components not in visual-editor library (#40) (2633e0c0)
- entity fields toggle incorrectly switching off (#39) (2e2d45ee)
- puckInitialHistory not set in time (#38) (5b8c73c2)

#### 0.0.6 (2024-08-29)

##### Chores

- move react and react-dom to peer dependencies (#33) (f60ed657)

##### Bug Fixes

- add css to EntityField (#35) (6a78b57c)
- handle unrecognized origin (#34) (059db804)
- loadPuckInitialHistory is never called (#32) (2b132b0e)
- make \_site object available on documents in dev mode (#31) (3b4f904f)

##### Other Changes

- update useDocumentProvider name to usePlatformBridgeDocument (#30) (9e91f4ad)

#### 0.0.5 (2024-08-27)

##### New Features

- add debug logging with xYextDebug (#28) (209a6b86)

##### Bug Fixes

- add null check to message.data (#29) (36505bb3)

#### 0.0.4 (2024-08-26)

##### New Features

- add devOverride functionality (#26) (237db9af)

##### Bug Fixes

- make quick find keyboard shortcut work (#25) (c4e1fca5)
- redirecting on localhost (#27) (d770a478)
- prevent error in resolveVisualEditorData (#24) (d8b15281)

##### Refactors

- rename puckConfigs parameter to componentRegistry (#23) (3671728f)

#### 0.0.3 (2024-08-21)

##### Bug Fixes

- content data within history object (#22) (5629486e)
- remove tooltip warning (#21) (cef55282)

#### 0.0.2 (2024-08-15)

##### Documentation Changes

- add developer guide (#19) (b2eaf28c)

##### New Features

- remove view page button from header (#16) (ca9bef1c)
- change toggle button to switch (#15) (2369fb21)
- redirect to 404.html if origin is not in storm (#17) (0e86cff1)

##### Bug Fixes

- update Puck after clearing local changes and fix undo state (#18) (3b336316)
