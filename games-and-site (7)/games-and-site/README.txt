ԶԱՏԻԿԻ ԽԱՂԵՐ + MY-SITE (մեկ Node.js սերվեր)
============================================

Գործարկում:
  1) Տեղադրիր Node.js (https://nodejs.org)
  2) Windows-ում՝ կրկնակի սեղմիր START.bat
     Կամ տերմինալում՝  node server.js   (կամ՝ npm start)
  3) Բացիր տպված հասցեները (սովորաբար):
       http://localhost:3000        - Զատիկի խաղեր
       http://localhost:3000/fluffy/index.html - խաղը բացվում է միայն անունով (/<խաղի-անուն>/)
       http://localhost:3000/games/ - խաղերի ավտոմատ ցուցակ (կարդում է games/ թղթապանակը)
       http://localhost:3000/site/games - my-site-ի «Խաղեր» էջը՝ բոլոր խաղերը իմ կայքում
       http://localhost:3000/site/  - my-site (/site/about, /site/contact, /site/gallery)

Եթե 3000 պորտը զբաղված է, սերվերը ինքնուրույն կանցնի 3001, 3002 և այլն։
Կանգնեցնելու համար՝ Ctrl+C։

Կառուցվածք:
  server.js, package.json, START.bat
  fluffy/, space-fighter/, neon-toxic/, number-path/,
  diamond-sort/, unhooked/, fill-bottle/   - խաղերը (սերվերի թղթապանակում)
  public/            - Զատիկի գլխավոր էջը (index.html, css/, js/) և public/site/ (my-site css, images)
  pages/             - my-site-ի HTML էջերը

Խաղը բացվում է միայն անունով՝ http://localhost:3000/fluffy/
Սերվերը ինքը կարդում է թղթապանակը։

Նոր խաղ ավելացնել:
  Սերվերի թղթապանակում (server.js-ի կողքին) ստեղծիր նոր թղթապանակ՝ index.html-ով
  (և <title>-ով)։ Թարմացրու էջը՝ խաղը ավտոմատ կհայտնվի՝ /<անուն>/ հասցեով,
  գլխավոր էջում և /games/ ու /site/games ցուցակներում։ Սերվերը վերագործարկել պետք չէ։
  (Չի կարելի օգտագործել public, pages, node_modules, games, site, api, css, js անունները։)
