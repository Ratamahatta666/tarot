# Tarot – učím se vykládat

Učební aplikace na tarot do mobilu (PWA), celá v češtině: katalog 78 karet, karta dne, lekce, kvíz, výklady a deník.
Všechna data zůstávají jen v zařízení (localStorage), aplikace funguje i bez internetu.

- Aplikace je ve složce `docs` (čisté HTML/CSS/JS, žádný build).
- Náhled na počítači: `node serve.js` a otevřít http://localhost:8124

## Zdroje a licence

- **Obrázky karet** – sada Rider-Waite-Smith, Pamela Colman Smith, 1909 (volné dílo). Skeny z Wikimedia Commons,
  kategorie „Rider-Waite-Smith tarot deck (Geldard)“ (Public domain), převzaté z repozitáře
  [mixvlad/TarotCards](https://github.com/mixvlad/TarotCards) (MIT). Rub karet: „Roses and Lilies“, 1909, Wikimedia Commons.
  Úpravy: ořez, zmenšení na 360 px, převod do WebP, anglické popisky nahrazeny českými názvy.
- **Významy karet** – české texty napsané nově pro tuto aplikaci. Ke kontrole klíčových slov posloužil
  [dariusk/corpora](https://github.com/dariusk/corpora) (`data/divination/tarot_interpretations.json`, CC0).

Pozn.: repozitář metabismuth/tarot-json nebyl použit – jeho obrázky nesou označení „© 1971 U.S. Games“.
