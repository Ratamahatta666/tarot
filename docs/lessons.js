// Tarot – lekce pro začátečnice. Každá lekce má části (nadpis, text, ukázkové karty) a krátký test.
const LESSONS = [
  {
    id: 'l1', emoji: '🃏', title: 'Co je tarot a jak vypadá balíček',
    intro: 'Než začneš vykládat, podívej se, z čeho se balíček skládá. Je to jednodušší, než to vypadá.',
    parts: [
      { h: 'Tarot je obrázková kniha', t: 'Tarot je balíček 78 karet. Každá karta je obrázek, který vypráví kousek příběhu. Při výkladu se nedíváš do budoucnosti jako do jízdního řádu – karty ti spíš nastaví zrcadlo a pomohou podívat se na situaci z nového úhlu.' },
      { h: 'Dvě části balíčku', t: 'Balíček má dvě části. <b>Velká arkána</b> je 22 karet s velkými životními tématy (Blázen, Smrt, Slunce…). <b>Malá arkána</b> je 56 karet o běžných každodenních věcech. Slovo „arkánum“ znamená tajemství.', c: ['m00', 'w03'] },
      { h: 'Malá arkána má čtyři barvy', t: 'Malá arkána se dělí na čtyři barvy: <b>hole, poháry, meče a pentakly</b>. V každé barvě je 14 karet: čísla od esa do desítky a čtyři dvorní karty – páže, rytíř, královna a král. Je to podobné jako u obyčejných hracích karet.', c: ['w01', 'c01', 's01', 'p01'] },
      { h: 'Sada, kterou se učíš', t: 'V aplikaci je nejznámější sada na světě, které se říká Rider-Waite-Smith. Nakreslila ji roku 1909 malířka Pamela Colman Smith. Většina dnešních sad z ní vychází, takže co se naučíš tady, použiješ i na své vlastní karty.' },
      { h: 'Jak se učit', t: 'Neuč se významy nazpaměť jako básničku. U každé karty se nejdřív <b>podívej na obrázek</b> a řekni si, co se na něm děje a jak na tebe působí. Teprve potom si přečti význam. Obrázek ti ho příště sám připomene.' },
    ],
    quiz: [
      { q: 'Kolik karet má tarotový balíček?', o: ['52', '78', '22', '100'], a: 1 },
      { q: 'Kolik karet má velká arkána?', o: ['22', '14', '56', '10'], a: 0 },
      { q: 'Které čtyři barvy má malá arkána?', o: ['Srdce, kříže, piky, kára', 'Hole, poháry, meče, pentakly', 'Oheň, voda, vzduch, země', 'Blázen, Mág, Císař, Svět'], a: 1 },
    ],
  },
  {
    id: 'l2', emoji: '🔥', title: 'Čtyři barvy a čtyři živly',
    intro: 'Každá barva patří k jednomu živlu a k jedné oblasti života. Když znáš barvu, znáš polovinu významu karty.',
    parts: [
      { h: 'Hole – oheň', t: 'Hole jsou <b>oheň</b>: energie, nadšení, tvořivost, odvaha a chuť něco dělat. Mluví o tvých plánech, práci, která tě baví, a o tom, co tě „zapaluje“.', c: ['w01', 'w06'] },
      { h: 'Poháry – voda', t: 'Poháry jsou <b>voda</b>: city, láska, přátelství, rodina, sny a intuice. Když ve výkladu převažují poháry, jde hlavně o srdce a vztahy.', c: ['c01', 'c10'] },
      { h: 'Meče – vzduch', t: 'Meče jsou <b>vzduch</b>: myšlenky, slova, rozhodnutí a pravda. Meč je ostrý, proto jsou tu i starosti, hádky a bolest. Neboj se jich – ukazují, co se odehrává v hlavě.', c: ['s01', 's06'] },
      { h: 'Pentakly – země', t: 'Pentakly jsou <b>země</b>: práce, peníze, tělo, zdraví a domov – všechno, na co si můžeš sáhnout. V některých sadách se jim říká mince nebo disky. V nastavení si můžeš zvolit název podle své sady.', c: ['p01', 'p10'] },
      { h: 'Pomůcka', t: 'Zeptej se sama sebe: <b>Co dělám?</b> (hole) · <b>Co cítím?</b> (poháry) · <b>Co si myslím?</b> (meče) · <b>Co mám?</b> (pentakly).' },
    ],
    quiz: [
      { q: 'Ke kterému živlu patří poháry?', o: ['Oheň', 'Voda', 'Vzduch', 'Země'], a: 1 },
      { q: 'Která barva mluví hlavně o penězích, práci a domově?', o: ['Hole', 'Poháry', 'Meče', 'Pentakly'], a: 3 },
      { q: 'Meče jsou živel vzduchu. O čem mluví?', o: ['O citech a lásce', 'O myšlenkách a rozhodnutích', 'O penězích', 'O nadšení a tvoření'], a: 1 },
      { q: 'Která barva odpovídá na otázku „Co dělám, co mě zapaluje“?', o: ['Hole', 'Poháry', 'Meče', 'Pentakly'], a: 0 },
    ],
  },
  {
    id: 'l3', emoji: '🔢', title: 'Čísla od esa do desítky',
    intro: 'Čísla vyprávějí příběh od začátku do konce. Spoj číslo s barvou a význam karty si odvodíš sama.',
    parts: [
      { h: 'Příběh v deseti krocích', t: 'Karty 1–10 jsou jako cesta: <b>eso</b> je semínko, <b>desítka</b> je sklizeň (nebo taky „už je toho moc“). Stejné číslo má ve všech barvách podobnou náladu.' },
      { h: '1, 2, 3 – začínáme', t: '<b>Eso (1)</b> – nový začátek, dar, čistá síla barvy.<br><b>Dvojka</b> – dvojice, volba, hledání rovnováhy.<br><b>Trojka</b> – první výsledky, růst, spolupráce.', c: ['c01', 'c02', 'c03'] },
      { h: '4, 5, 6 – střed cesty', t: '<b>Čtyřka</b> – stabilita, klid, pevný základ (někdy až stojatá voda).<br><b>Pětka</b> – otřes, konflikt nebo ztráta. Pětky bývají nejtěžší.<br><b>Šestka</b> – úleva, pomoc a návrat souladu.', c: ['p04', 'p05', 'p06'] },
      { h: '7, 8, 9, 10 – ke konci', t: '<b>Sedmička</b> – zkouška, zamyšlení, hodnocení.<br><b>Osmička</b> – pohyb, úsilí, změna.<br><b>Devítka</b> – vrchol, téměř hotovo.<br><b>Desítka</b> – dovršení: plnost, nebo přetížení. Jedno kolo končí.', c: ['w07', 'w08', 'w09', 'w10'] },
      { h: 'Jak to spojit', t: 'Zkus to: <b>Eso pohárů</b> = začátek (1) + city (poháry) → nová láska nebo radost. <b>Pětka mečů</b> = konflikt (5) + slova a myšlenky (meče) → hádka. Takhle si odvodíš význam i u karty, kterou si nepamatuješ.' },
    ],
    quiz: [
      { q: 'Co mají společného všechna esa?', o: ['Konec', 'Nový začátek', 'Konflikt', 'Odpočinek'], a: 1 },
      { q: 'Které číslo obvykle přináší otřes nebo konflikt?', o: ['Dvojka', 'Čtyřka', 'Pětka', 'Šestka'], a: 2 },
      { q: 'Co znamenají desítky?', o: ['Dovršení, konec jednoho kola', 'Úplný začátek', 'Volbu ze dvou možností', 'Zprávu od přítele'], a: 0 },
      { q: 'Odvoď si: začátek + city. Která je to karta?', o: ['Eso mečů', 'Desítka pohárů', 'Eso pohárů', 'Pětka holí'], a: 2 },
    ],
  },
  {
    id: 'l4', emoji: '👑', title: 'Dvorní karty: páže, rytíř, královna, král',
    intro: 'Šestnáct karet s postavami. Mohou znamenat skutečného člověka, tvoji vlastní vlastnost, nebo způsob, jak se zachovat.',
    parts: [
      { h: 'Rodina v každé barvě', t: 'Každá barva má čtyři dvorní karty. Představ si je jako rodinu, kde každý zachází se živlem své barvy trochu jinak – od nejmladšího po nejzkušenějšího.' },
      { h: 'Páže – žák', t: '<b>Páže</b> je zvědavý začátečník. Přináší zprávy a chuť něco nového zkoušet. Často znamená dítě, mladého člověka nebo tebe, když se něco učíš.', c: ['w11', 'c11', 's11', 'p11'] },
      { h: 'Rytíř – jezdec', t: '<b>Rytíř</b> je pohyb a akce. Podívej se na koně: rytíř holí se vzpíná, rytíř mečů letí tryskem, rytíř pohárů jede klidně a rytíř pentaklů stojí. Tak rychle se věci v dané oblasti hýbou.', c: ['w12', 'c12', 's12', 'p12'] },
      { h: 'Královna – zralost dovnitř', t: '<b>Královna</b> svůj živel hluboce prožívá a pečuje o něj. Královna pohárů je citlivá a chápavá, královna mečů bystrá a upřímná, královna holí sebevědomá a vřelá, královna pentaklů praktická a pečující.', c: ['w13', 'c13', 's13', 'p13'] },
      { h: 'Král – zralost navenek', t: '<b>Král</b> svůj živel ovládá a vede druhé. Rozhoduje, nese zodpovědnost a je vidět. Dvorní karty nejsou jen muži a ženy – král může být i žena, která něco pevně řídí.', c: ['w14', 'c14', 's14', 'p14'] },
      { h: 'Jak je číst', t: 'Když ti vyjde dvorní karta, zeptej se: <b>Je to někdo, koho znám?</b> Pokud ne: <b>Je to moje vlastnost, kterou teď mám, nebo potřebuju?</b> Obojí je správný výklad.' },
    ],
    quiz: [
      { q: 'Která dvorní karta je zvědavý začátečník a nosí zprávy?', o: ['Král', 'Královna', 'Rytíř', 'Páže'], a: 3 },
      { q: 'Který rytíř stojí s koněm na místě a je nejspolehlivější?', o: ['Rytíř holí', 'Rytíř pohárů', 'Rytíř mečů', 'Rytíř pentaklů'], a: 3 },
      { q: 'Co může znamenat dvorní karta ve výkladu?', o: ['Jen muže nebo ženu podle obrázku', 'Skutečného člověka, nebo tvoji vlastnost', 'Vždy špatnou zprávu', 'Nic, přeskakuje se'], a: 1 },
      { q: 'Kdo je citlivý, chápavý a naslouchá srdcem?', o: ['Královna pohárů', 'Král mečů', 'Rytíř holí', 'Páže pentaklů'], a: 0 },
    ],
  },
  {
    id: 'l5', emoji: '🌟', title: 'Velká arkána I: cesta Blázna (0–10)',
    intro: 'Velká arkána je příběh. Blázen vyráží do světa a cestou potkává učitele a zkoušky. První půlka cesty je o tom, jak se učí žít mezi lidmi.',
    parts: [
      { h: 'Když vyjde velká arkána', t: 'Karta velké arkány ve výkladu říká: <b>tohle je důležité</b>. Jde o velké téma nebo životní lekci, ne o drobnost všedního dne.' },
      { h: 'Začátek a první učitelé', t: '<b>Blázen (0)</b> vykročí s důvěrou. <b>Mág (I)</b> ho naučí jednat a tvořit, <b>Velekněžka (II)</b> naslouchat intuici.', c: ['m00', 'm01', 'm02'] },
      { h: 'Matka, otec a škola', t: '<b>Císařovna (III)</b> je péče a hojnost, <b>Císař (IV)</b> řád a pravidla. <b>Velekněz (V)</b> je tradice a učení – to, co nám předávají druzí.', c: ['m03', 'm04', 'm05'] },
      { h: 'Vlastní rozhodnutí', t: '<b>Milenci (VI)</b> přinášejí lásku a první velkou volbu podle srdce. <b>Vůz (VII)</b> je odhodlání jít za svým cílem.', c: ['m06', 'm07'] },
      { h: 'Vnitřní síla', t: '<b>Síla (VIII)</b> učí krotit divokost laskavostí. <b>Poustevník (IX)</b> hledá odpovědi v tichu. <b>Kolo štěstí (X)</b> připomíná, že všechno se mění.', c: ['m08', 'm09', 'm10'] },
    ],
    quiz: [
      { q: 'Co znamená, když ve výkladu vyjde karta velké arkány?', o: ['Jde o důležité životní téma', 'Výklad je neplatný', 'Jde o drobnost', 'Musíš míchat znovu'], a: 0 },
      { q: 'Která karta znamená nový začátek a krok do neznáma?', o: ['Císař', 'Blázen', 'Poustevník', 'Vůz'], a: 1 },
      { q: 'Kdo učí naslouchat intuici a vnitřnímu hlasu?', o: ['Mág', 'Císař', 'Velekněžka', 'Vůz'], a: 2 },
      { q: 'Která karta mluví o řádu, pravidlech a zodpovědnosti?', o: ['Císařovna', 'Císař', 'Milenci', 'Kolo štěstí'], a: 1 },
    ],
  },
  {
    id: 'l6', emoji: '🌙', title: 'Velká arkána II: zkoušky a světlo (11–21)',
    intro: 'Druhá půlka cesty vede dovnitř. Jsou tu karty, které vypadají strašidelně – a uvidíš, že se jich bát nemusíš.',
    parts: [
      { h: 'Zastavení a proměna', t: '<b>Spravedlnost (XI)</b> – sklidíš, co jsi zasela. <b>Viselec (XII)</b> – zastav se a podívej se na věc jinak. <b>Smrt (XIII)</b> – něco končí, aby mohlo začít nové. Neznamená skutečnou smrt!', c: ['m11', 'm12', 'm13'] },
      { h: 'Rovnováha a stín', t: '<b>Mírnost (XIV)</b> je zlatá střední cesta. <b>Ďábel (XV)</b> ukazuje, co nás svazuje – zlozvyky a závislosti. <b>Věž (XVI)</b> boří to, co stálo na špatných základech.', c: ['m14', 'm15', 'm16'] },
      { h: 'Tři světla', t: 'Po bouři přichází světlo: <b>Hvězda (XVII)</b> je naděje, <b>Měsíc (XVIII)</b> cesta šerem mezi sny a obavami, <b>Slunce (XIX)</b> čistá radost a úspěch.', c: ['m17', 'm18', 'm19'] },
      { h: 'Konec cesty', t: '<b>Soud (XX)</b> je probuzení a odpuštění. <b>Svět (XXI)</b> znamená úspěšné dovršení – a pak může Blázen vyrazit znovu.', c: ['m20', 'm21'] },
      { h: '„Strašidelné“ karty', t: 'Smrt, Ďábel a Věž lekají hlavně ve filmech. Ve skutečnosti říkají: <b>něco se má změnit</b>. Při výkladu nikdy nestraš sebe ani druhé – hledej, co karta radí.' },
    ],
    quiz: [
      { q: 'Co nejčastěji znamená karta Smrt?', o: ['Skutečnou smrt', 'Konec jedné kapitoly a proměnu', 'Nemoc', 'Smůlu na celý rok'], a: 1 },
      { q: 'Která karta je nejšťastnější v balíčku – radost a úspěch?', o: ['Měsíc', 'Věž', 'Slunce', 'Viselec'], a: 2 },
      { q: 'Co ukazuje Ďábel?', o: ['Co nás svazuje – závislosti a zlozvyky', 'Že je někdo zlý', 'Výhru v loterii', 'Novou lásku'], a: 0 },
      { q: 'Která karta znamená naději po těžkém období?', o: ['Věž', 'Hvězda', 'Císař', 'Ďábel'], a: 1 },
    ],
  },
  {
    id: 'l7', emoji: '🔄', title: 'Obrácené karty',
    intro: 'Někdy karta vyjde vzhůru nohama. Co s tím? Jako začátečnice si můžeš vybrat.',
    parts: [
      { h: 'Nemusíš je používat', t: 'Spousta vykladaček obrácené karty vůbec nečte a všechny karty si otáčí hlavou nahoru. Je to úplně v pořádku. V aplikaci si obrácené karty můžeš zapnout u výkladu, až budeš chtít.' },
      { h: 'Co obrácená karta říká', t: 'Obrácená karta <b>neznamená opak</b> ani automaticky něco špatného. Nejčastěji říká, že energie karty je <b>oslabená, zablokovaná, nebo přehnaná</b> – anebo se odehrává uvnitř tebe a navenek není vidět.' },
      { h: 'Tři otázky', t: 'U obrácené karty se zeptej:<br>1. Je toho <b>málo</b>? (Obrácené Slunce – radost je přitlumená.)<br>2. Je toho <b>moc</b>? (Obrácený Císař – příliš kontroly.)<br>3. <b>Odchází</b> to? (Obrácený Ďábel, obrácená Osmička mečů – osvobození.)', c: ['m19', 'm15'] },
      { h: 'Těžké karty obráceně', t: 'U těžkých karet bývá obrácená poloha dobrá zpráva: to nejhorší je za tebou. Obrácená Pětka pentaklů = pomoc přichází, obrácená Trojka mečů = bolest se hojí.', c: ['p05', 's03'] },
    ],
    quiz: [
      { q: 'Musíš při výkladu číst obrácené karty?', o: ['Ano, vždy', 'Ne, je to tvoje volba', 'Jen v pátek', 'Jen u velké arkány'], a: 1 },
      { q: 'Co obrácená karta nejčastěji znamená?', o: ['Přesný opak', 'Vždy neštěstí', 'Oslabenou, zablokovanou nebo přehnanou energii karty', 'Nic'], a: 2 },
      { q: 'Co může znamenat obrácená těžká karta, třeba Osmička mečů?', o: ['Ještě větší potíže', 'Osvobození – to nejhorší odchází', 'Výhru peněz', 'Cestu do zahraničí'], a: 1 },
    ],
  },
  {
    id: 'l8', emoji: '☝️', title: 'První výklad: jedna karta',
    intro: 'Nejjednodušší a nejlepší způsob, jak se učit. Jedna otázka, jedna karta.',
    parts: [
      { h: 'Jak se ptát', t: 'Dobrá otázka je <b>otevřená</b>. Místo „Dostanu tu práci?“ (ano/ne) se zeptej: „Co mi pomůže při hledání práce?“ nebo „Na co si mám dnes dát pozor?“ Karty neodpovídají ano/ne, ale radí.' },
      { h: 'Postup', t: '1. Na chvíli se zklidni a mysli na otázku.<br>2. Zamíchej karty a jednu vytáhni.<br>3. <b>Nejdřív se dívej na obrázek.</b> Co se tam děje? Jakou má náladu?<br>4. Vzpomeň si na barvu a číslo.<br>5. Teprve potom si přečti význam.<br>6. Spoj kartu se svou otázkou jednou větou.' },
      { h: 'Příklad', t: 'Otázka: „Na co se mám dnes zaměřit?“ Vyšla <b>Osmička pentaklů</b>. Na obrázku řemeslník trpělivě tepe mince. Odpověď: „Dnes se soustřeď na poctivou práci krok za krokem.“', c: ['p08'] },
      { h: 'Karta dne', t: 'Vytáhni si každé ráno kartu dne (najdeš ji na úvodní obrazovce). Večer si vzpomeň, kde se během dne objevila. Za pár týdnů budeš znát většinu balíčku – bez biflování.' },
      { h: 'Deník', t: 'Zapisuj si výklady do deníku: otázku, kartu a co tě napadlo. Když se k nim po čase vrátíš, uvidíš, jak se učíš kartám rozumět.' },
    ],
    quiz: [
      { q: 'Která otázka je pro tarot nejlepší?', o: ['Vyhraju v loterii?', 'Co mi pomůže zlepšit vztah se sestrou?', 'Kolik je hodin?', 'Ano, nebo ne?'], a: 1 },
      { q: 'Co udělat jako první, když otočíš kartu?', o: ['Hned si přečíst význam', 'Podívat se na obrázek a jak na tebe působí', 'Vytáhnout další kartu', 'Kartu vrátit'], a: 1 },
      { q: 'K čemu je dobrý deník výkladů?', o: ['K ničemu', 'Abys viděla, jak se učíš, a mohla se k výkladům vracet', 'Jen na ozdobu', 'Aby karty fungovaly'], a: 1 },
    ],
  },
  {
    id: 'l9', emoji: '✨', title: 'Výklad na tři karty',
    intro: 'Tři karty už vyprávějí příběh. Nauč se je číst dohromady, ne každou zvlášť.',
    parts: [
      { h: 'Minulost – přítomnost – budoucnost', t: 'Vyložíš tři karty zleva doprava. <b>První</b> ukazuje, co k situaci vedlo. <b>Druhá</b>, kde stojíš teď. <b>Třetí</b>, kam věci míří, pokud půjdou stejným směrem. Budoucnost není daná – je to směr, ne rozsudek.' },
      { h: 'Čti je jako příběh', t: 'Polož si otázku: <b>Jak se z první karty stala druhá a z druhé třetí?</b> Jde nálada nahoru, nebo dolů? Zkus celý výklad říct jednou větou, jako bys vyprávěla pohádku: „Nejdřív… teď… a potom…“' },
      { h: 'Příklad', t: 'Pětka pohárů → Poustevník → Hvězda. „Po zklamání (Pětka pohárů) jsem se stáhla do sebe a přemýšlím (Poustevník). Čeká mě nová naděje a klid (Hvězda).“', c: ['c05', 'm09', 'm17'] },
      { h: 'Čeho si všímat', t: '• <b>Velká arkána</b> – čím víc jich je, tím důležitější téma.<br>• <b>Převaha jedné barvy</b> – hodně pohárů = jde o city, hodně mečů = hodně přemýšlení.<br>• <b>Stejná čísla</b> – dvě esa = silný nový začátek.<br>• <b>Kam se postavy dívají</b> – k sobě, nebo od sebe?' },
      { h: 'Dobré zvyky', t: 'Vykládej v klidu a nevykládej na stejnou otázku pořád dokola. Karty jsou pomůcka k zamyšlení – rozhodnutí je vždy na tobě. O zdraví, právu a penězích se raď s odborníky.' },
    ],
    quiz: [
      { q: 'Co ukazuje prostřední karta ve výkladu minulost – přítomnost – budoucnost?', o: ['Minulost', 'Přítomnost', 'Budoucnost', 'Radu'], a: 1 },
      { q: 'Ve výkladu máš dvě karty pohárů a jednu velkou arkánu. Čeho se výklad asi týká?', o: ['Peněz', 'Důležitého tématu kolem citů a vztahů', 'Cestování', 'Ničeho'], a: 1 },
      { q: 'Jak číst tři karty?', o: ['Každou zvlášť, nesouvisí spolu', 'Jako jeden příběh, který na sebe navazuje', 'Jen tu prostřední', 'Odzadu'], a: 1 },
      { q: 'Je karta budoucnosti definitivní?', o: ['Ano, nic se nedá změnit', 'Ne, ukazuje směr, kterým věci teď míří', 'Jen o víkendu', 'Jen když je obrácená'], a: 1 },
    ],
  },
];
