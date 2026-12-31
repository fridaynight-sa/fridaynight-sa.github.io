# leonida/

«خريطتي»: صفحة خاصة لصاحب الموقع. تسجّل دخول مرة وحدة من الصفحة الرئيسية، وبعدها تفتح بدون نت وبدون تسجيل.

- `bundle.enc`: the page, encrypted. `lock.js` opens it (how, is written there). `sw.js` keeps it on the phone.
- `photos-N.bin`: the pictures of places, each encrypted by itself; their key is inside `bundle.enc`. The map saves them after the tiles.
- `../fnmap.js`: the card on the home page and in Mind Games.
- `tiles-N.bin`: map images, joined and re-encoded as WebP. "GTA VI Map Tiles" by gtadb.org and contributors,
  https://map.gtadb.org, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
