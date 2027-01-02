(async () => {
  const DB = await fetch('dane/outgo.json?v=18').then(r => r.json());
  const PROGI = [30, 60, 90, 120];
  let LA = 50.0614, LO = 19.9372, KX = 71.46, SRED = {30: 16, 60: 40, 90: 65, 120: 94}, SCIEZKA = {};
  const pamiec = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  const STRONA = {pl: new URL('./', document.baseURI).pathname, en: new URL('en/', document.baseURI).pathname};
  let jez = document.documentElement.lang === 'en' || pamiec('outgo-jezyk') === 'en' ? 'en' : 'pl';
  const spokoj = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const bez = s => s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const odm = (n, a, b, c) => n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c;
  const miejsc = n => jez === 'en' ? `${n} ${n === 1 ? 'place' : 'places'}` : `${n} ${odm(n, 'miejsce', 'miejsca', 'miejsc')}`;
  const svg = (d, k = '') => `<svg class="ik ${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

  const KAT = {
    akt: ['Aktywnie i sportowo', '<circle cx="14.5" cy="4.5" r="1.8"/><path d="m8 21 3-6-2-3 2-4.5 3.5 3H18M9 12l-3-1 1.5-3.5L11 7.5M11 15l3 2 .5 4"/>'],
    kul: ['Kultura i sztuka', '<path d="M3 9.5 12 4l9 5.5M4.5 20h15M6.5 10v7M12 10v7M17.5 10v7"/>'],
    mia: ['Miasta i miasteczka', '<path d="M3 20h18M5 20v-8l4-3.5 4 3.5v8M13 20V6l3-3 3 3v14M8 20v-4h2v4M16 9v1M16 13v1"/>'],
    nat: ['Natura i krajobrazy', '<path d="m2.5 19 6.5-12 4 7 2.5-4 6 9ZM7 10.8l2 1.7 2-1.7"/>'],
    rel: ['Relaks i wellness', '<path d="M3 15c1.5 0 1.500 1.500 3 1.500S7.500 15 9 15s1.500 1.500 3 1.500 1.500-1.500 3-1.500 1.500 1.500 3 1.500 1.500-1.500 3-1.500M3 19.500c1.500 0 1.500 1.500 3 1.500s1.500-1.500 3-1.500 1.500 1.500 3 1.500 1.500-1.500 3-1.500 1.500 1.500 3 1.500 1.500-1.500 3-1.500M8 11c-1.500-2 1.500-3 0-5M12 11c-1.500-2 1.500-4 0-7M16 11c-1.500-2 1.500-3 0-5"/>'],
    rod: ['Rodzinne atrakcje', '<circle cx="12" cy="10" r="7"/><circle cx="12" cy="10" r="1.500"/><path d="M12 3v14M5 10h14M7 5l10 10M17 5 7 15M9.500 17 7.500 21M14.500 17l2 4M6 21h12"/>'],
    roz: ['Rozrywka i wydarzenia', '<path d="M3 8a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v2.500a1.700 1.700 0 0 0 0 3.300V16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2.200a1.700 1.700 0 0 0 0-3.300ZM14.500 7v2M14.500 11.200v1.800M14.500 15v2"/>'],
    sma: ['Smaki i kulinaria', '<path d="M7 3v18M4.500 3v4.500a2.500 2.500 0 0 0 5 0V3M17 21v-7M17 14c-2 0-3-2-3-5.500S15.500 3 17 3Z"/>'],
    zab: ['Zabytki i historia', '<path d="M4 21V9.500M20 21V9.500M4 9.500V5h2.500v2h3V5h5v2h3V5H20v4.500ZM3 21h18M10 21v-4a2 2 0 0 1 4 0v4"/>'],
    zak: ['Zakupy', '<path d="M5 8h14l1 13H4ZM8.500 10.500V7a3.500 3.500 0 0 1 7 0v3.500"/>']
  };
  const POG = {
    w: ['Wszystkie', '<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>'],
    s: ['Sucho', '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400"/>'],
    d: ['Deszcz', '<path d="M7 15a4 4 0 0 1-.3-8 5.500 5.500 0 0 1 10.500 1.200A3.500 3.500 0 0 1 17 15M8.500 18l-1 2.500M12.500 18l-1 2.500M16.500 18l-1 2.500"/>'],
    u: ['Upał', '<path d="M14 14V5.500a2.500 2.500 0 0 0-5 0V14a4.500 4.500 0 1 0 5 0ZM11.500 9v8M17.500 5H20M17.500 9H20"/>'],
    z: ['Zima', '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500 12 7l2.500-2.500M9.500 19.500 12 17l2.500 2.500"/>']
  };
  const DROGA = '<path d="M6 18 18 6M9 6h9v9"/>', UDO = '<path d="M12 14.500V3.500M8 7.300l4-3.800 4 3.800M8.500 10.500H6v10h12v-10h-2.500"/>', PTAK = '<path d="m5 12.500 4.500 4.500L19 7.500"/>', LUPA = '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>', UST = '<path d="M4 7h9.200M17.800 7H20M4 17h2.700M11.300 17H20"/><circle cx="15.500" cy="7" r="2.300"/><circle cx="9" cy="17" r="2.300"/>', GPS = '<path class="st" d="M20 4 4 11l7 2 2 7Z"/><path class="cut" d="m4 4 16 16"/>', LEWO = '<path d="m14.500 6-6 6 6 6"/>', PRAWO = '<path d="m9.500 6 6 6-6 6"/>', X = '<path d="M6 6l12 12M18 6 6 18"/>', V = '<path d="m6 9.500 6 6 6-6"/>', LOS = '<path d="M20 12a8 8 0 1 1-2.500-5.800M20 3.500V8h-4.500"/>';
  const MIESIACE = {
    pl: ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'],
    od: ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'],
    w: ['styczniu', 'lutym', 'marcu', 'kwietniu', 'maju', 'czerwcu', 'lipcu', 'sierpniu', 'wrześniu', 'październiku', 'listopadzie', 'grudniu'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  };
  const TAGI = {
    'Baseny': 'Swimming pools', 'Browary': 'Breweries', 'Centra nauki': 'Science centres', 'Ciekawe dzielnice': 'Interesting districts', 'Deptaki': 'Promenades', 'Doliny i wąwozy': 'Valleys and gorges',
    'Galerie handlowe': 'Shopping centres', 'Góry i szczyty': 'Mountains and peaks', 'Jaskinie': 'Caves', 'Jeziora': 'Lakes', 'Klimatyczne miasteczka': 'Charming towns', 'Kolejki turystyczne': 'Tourist railways',
    'Kopalnie': 'Mines', 'Lasy i puszcze': 'Forests', 'Lokalne atrakcje': 'Local sights', 'Muzea': 'Museums', 'Narty i snowboard': 'Skiing, snowboarding', 'Obiekty UNESCO': 'UNESCO sites',
    'Ogrody botaniczne': 'Botanic gardens', 'Outlety': 'Outlets', 'Parki dinozaurów': 'Dinosaur parks', 'Parki miniatur': 'Miniature parks', 'Parki narodowe': 'National parks', 'Parki rozrywki': 'Amusement parks',
    'Parki tematyczne': 'Theme parks', 'Pałace': 'Palaces', 'Plaże i kąpieliska': 'Beaches and swimming spots', 'Podziemia': 'Underground routes', 'Punkty widokowe': 'Viewpoints', 'Ruiny': 'Ruins',
    'Rzeki i wodospady': 'Rivers and waterfalls', 'Skanseny': 'Open-air museums', 'Skałki i formacje skalne': 'Rock formations', 'Sklepy z rękodziełem': 'Craft shops', 'Sporty wodne': 'Water sports',
    'Starówki': 'Old towns', 'Szlaki piesze': 'Hiking trails', 'Targi i bazary': 'Markets', 'Termy': 'Thermal baths', 'Trasy rowerowe': 'Cycling routes', 'Uzdrowiska': 'Spa towns', 'Warsztaty': 'Workshops',
    'Winnice': 'Vineyards', 'Zabytki sakralne': 'Religious sites', 'Zabytki techniki': 'Technical heritage', 'Zamki': 'Castles', 'Zoo': 'Zoos',
    'Agroturystyka': 'Farm stays', 'Akwaria': 'Aquariums', 'Arboreta': 'Arboretums', 'Architektura': 'Architecture', 'Degustacje': 'Tastings', 'Escape roomy': 'Escape rooms', 'Farmy edukacyjne': 'Educational farms', 'Festiwale': 'Festivals', 'Filharmonie': 'Philharmonic halls', 'Galerie sztuki': 'Art galleries', 'Glamping': 'Glamping', 'Gospodarstwa i farmy': 'Farms', 'Imprezy lokalne': 'Local celebrations', 'Jazda konna': 'Horse riding', 'Kawiarnie z klimatem': 'Atmospheric cafés', 'Kina studyjne': 'Arthouse cinemas', 'Koncerty': 'Concerts', 'Kręgielnie': 'Bowling alleys', 'Lokalne manufaktury': 'Local makers', 'Lokalne produkty': 'Local produce', 'Manufaktury spożywcze': 'Food makers', 'Miejsca filmowe': 'Film locations', 'Miejsca historyczne': 'Historic places', 'Miejsca na piknik': 'Picnic spots', 'Miejsca z legendami': 'Places of legend', 'Murale i street art': 'Murals and street art', 'Muzea interaktywne': 'Interactive museums', 'Parki krajobrazowe': 'Landscape parks', 'Parki linowe': 'Rope courses', 'Place zabaw': 'Playgrounds', 'Restauracje regionalne': 'Regional restaurants', 'Rezerwaty przyrody': 'Nature reserves', 'SPA i wellness': 'Spa and wellness', 'Sauny': 'Saunas', 'Sklepy rzemieślnicze': 'Artisan shops', 'Sklepy z produktami regionalnymi': 'Regional food shops', 'Spływy kajakowe': 'Kayaking trips', 'Teatry': 'Theatres', 'Trasy biegowe': 'Running routes', 'Twierdze i fortyfikacje': 'Forts and fortifications', 'Via ferraty': 'Via ferratas', 'Warsztaty i rękodzieło': 'Handicraft workshops', 'Wspinaczka': 'Climbing', 'Wydarzenia sezonowe': 'Seasonal events', 'Wystawy': 'Exhibitions', 'Zagrody ze zwierzętami': 'Animal parks'
  };
  const CZAS = {'2–3 godz.': '2–3 hours', 'Pół dnia': 'Half a day', 'Cały dzień': 'Full day', '1–2 dni': '1–2 days'};
  const SLOWA = {
    pl: {
      haslo: 'Wyjedź. Odkrywaj.', reset: 'Out&Go, zacznij od nowa', szukaj: 'Szukaj', ustaw: 'Ustawienia', zasieg: 'Zasięg dojazdu', panel: 'Zmień wysokość panelu', pogoda: 'Pogoda', trzy: 'Odjazdowe pomysły', zKrakowa: 'Wyjazd z Krakowa', zMiejsca: 'Wyjazd z Twojej lokalizacji', kategorie: 'Wszystkie kategorie',
      trasy: 'Weekendowe trasy z Krakowa', trasa: 'Trasa weekendowa', razem: (n, d) => `<b>ok. ${n} km</b> autem ${d === 1 ? 'w jeden dzień' : 'przez dwa dni'}, od środka Krakowa`, ileDni: d => d === 1 ? '1 dzień' : '2 dni', dowolny: 'Sobota lub niedziela', sob: 'Sobota', nd: 'Niedziela', potem: 'potem', lub: 'lub',
      gps: 'Odśwież moją lokalizację', gpsBrak: 'Brak lokalizacji, spróbuj ponownie', gpsSzuka: 'Ustalam lokalizację', wszystkie: 'Wszystkie', sucho: 'Sucho', deszcz: 'Deszcz', upal: 'Upał', zima: 'Zima',
      do: (m, n) => `do ${m} minut, ${n}`, minut: 'minut', brakKart: 'Przy tych ustawieniach nie ma tu jeszcze miejsc. Rozciągnij okrąg albo zmień pogodę.', daleko: 'W zasięgu 120 minut od Ciebie nie ma jeszcze miejsc z naszej bazy. Na razie obejmuje ona Kraków i okolice.',
      poprz: 'Poprzednie losowanie', nast: 'Następne losowanie', krok: (n, z) => `Losowanie ${n} z ${z}`, losuj: 'Losuj inne', dwa: 'Jeszcze 2 losowania dziś', jeden: 'Ostatnie losowanie na dziś', koniec: 'Następne losowanie za 24h.<br>Wybierz z propozycji lub szukaj po swojemu.', obok: 'Miejsca w tym punkcie', posw: 'Szukaj po swojemu', brak: 'brak', zamknij: 'Zamknij', czysc: 'Wyczyść pole', pokazWsz: 'Pokaż wszystkie', wybierz: 'Wybierz lub wpisz szukaną frazę', wroc: 'Wróć', litery: 'Litery', doLit: z => z === '#' ? 'Przejdź do cyfr' : `Przejdź do litery ${z}`, cyfry: 'Cyfry', glowna: 'Kategoria główna',
      autem: 'autem w jedną stronę, bez korków', odKrakowa: m => `<b>${m}</b> autem z Krakowa, bez korków`, odPunktu: (m, n) => m ? `<b>${m}</b> autem od poprzedniego punktu: ${n}` : `<b>Tuż obok</b> poprzedniego punktu: ${n}`, odSoboty: (m, n) => `<b>${m}</b> autem od ostatniego punktu w sobotę: ${n}`, naMiejscu: 'Na miejscu', dobre: 'Dobre na', w: {s: 'sucho', d: 'deszcz', u: 'upał', z: 'zimę'}, wOkolicy: n => `W ${n ? 'niedzielę' : 'sobotę'} w okolicy`, kraj: 'Kraj', kraje: {cz: 'Czechy', sk: 'Słowacja'}, zabierz: 'Zabierz', bierz: {cz: 'dowód lub paszport, korony', sk: 'dowód lub paszport, euro'}, winieta: 'Winieta', gdzieWin: 'na płatnych autostradach', godziny: 'Przed wyjazdem sprawdź godziny otwarcia na stronie miejsca.', nawiguj: 'Nawiguj', strona: 'Strona WWW', udo: 'Udostępnij', skop: 'Skopiowano link',
      sezon: 'Sezon', kiedy: 'Termin', sezonOd: m => `Sezon od ${MIESIACE.od[m - 1]}`, impreza: (a, b) => a === b ? `Impreza w ${MIESIACE.w[a - 1]}` : `Impreza od ${MIESIACE.od[a - 1]}`, okres: (a, b) => a === b ? MIESIACE.pl[a - 1] : `${MIESIACE.pl[a - 1]}–${MIESIACE.pl[b - 1]}`,
      np: 'Np. zamek, termy, jaskinia', wyszukiwarka: 'Wyszukiwarka', ile: (n, m) => `${n} do ${m} minut`, nic: m => `Nic nie pasuje w zasięgu ${m} minut. Spróbuj krótszego albo innego słowa.`,
      msg0: 'Dostosuj swoje plany do pogody.', aura: {burze: 'burze', sucho: 'sucho', snieg: 'śnieg', mozliwy: 'możliwy deszcz', deszcz: 'deszcz'},
      jezyk: 'Język', polski: 'Polski', wyglad: 'Wygląd', auto: 'Automatyczny', light: 'Jasny', dark: 'Ciemny', dostep: 'Dostęp do lokalizacji', podczas: 'Podczas używania', bezDostepu: 'Brak', wIos: 'W Ustawieniach iOS', otworz: 'Otwórz Ustawienia iOS', otworzOpis: 'W aplikacji na iPhonie ten wiersz otworzy Ustawienia systemu.',
      stan: {
        szuka: ['Ustalam, gdzie jesteś', 'Od tego miejsca policzymy czas dojazdu.'],
        liczy: ['Liczę czas dojazdu', 'Sprawdzam drogi wokół Twojej lokalizacji.'],
        odmowa: ['Włącz lokalizację', 'Zezwól na nią w przeglądarce.'],
        brak: ['Nie widzę Twojej lokalizacji', 'Sprawdź, czy GPS jest włączony.'],
        blad: ['Nie udało się policzyć dojazdu', 'Sprawdź połączenie z internetem i spróbuj ponownie.']
      },
      zapas: 'Na razie liczymy dojazd od środka Krakowa.', ponowKr: 'Ponów', ponow: 'Spróbuj ponownie'
    },
    en: {
      haslo: 'Head out. Explore.', reset: 'Out&Go, start over', szukaj: 'Search', ustaw: 'Settings', zasieg: 'Driving range', panel: 'Change panel height', pogoda: 'Weather', trzy: 'Getaway Ideas', zKrakowa: 'Leaving from Kraków', zMiejsca: 'Leaving from your location', kategorie: 'All Categories',
      trasy: 'Weekend Routes from Kraków', trasa: 'Weekend route', razem: (n, d) => `<b>about ${n} km</b> by car ${d === 1 ? 'in one day' : 'over two days'}, from central Kraków`, ileDni: d => d === 1 ? '1 day' : '2 days', dowolny: 'Saturday or Sunday', sob: 'Saturday', nd: 'Sunday', potem: 'then', lub: 'or',
      gps: 'Refresh my location', gpsBrak: 'No location, try again', gpsSzuka: 'Finding your location', wszystkie: 'All', sucho: 'Dry', deszcz: 'Rain', upal: 'Heat', zima: 'Winter',
      do: (m, n) => `up to ${m} minutes, ${n}`, minut: 'minutes', brakKart: 'No places match these settings yet. Stretch the circle or change the weather.', daleko: 'There are no places from our list within 120 minutes of you yet. For now it covers Kraków and the area around it.',
      poprz: 'Previous draw', nast: 'Next draw', krok: (n, z) => `Draw ${n} of ${z}`, losuj: 'Draw Again', dwa: '2 more draws today', jeden: 'Last draw for today', koniec: 'Next draw in 24h.<br>Pick one of these or search your way.', obok: 'Places Here', posw: 'Search Your Way', brak: 'none', zamknij: 'Close', czysc: 'Clear search', pokazWsz: 'Show all', wybierz: 'Pick a tag or type your search', wroc: 'Back', litery: 'Letters', doLit: z => z === '#' ? 'Go to numbers' : `Go to letter ${z}`, cyfry: 'Numbers', glowna: 'Main category',
      autem: 'by car one way, without traffic', odKrakowa: m => `<b>${m}</b> by car from Kraków, without traffic`, odPunktu: (m, n) => m ? `<b>${m}</b> by car from the previous stop: ${n}` : `<b>Right next to</b> the previous stop: ${n}`, odSoboty: (m, n) => `<b>${m}</b> by car from the last stop on Saturday: ${n}`, naMiejscu: 'Time there', dobre: 'Good for', w: {s: 'dry days', d: 'rain', u: 'heat', z: 'winter'}, wOkolicy: n => `${n ? 'Sunday' : 'Saturday'} weather`, kraj: 'Country', kraje: {cz: 'Czechia', sk: 'Slovakia'}, zabierz: 'Bring', bierz: {cz: 'ID card or passport, koruna', sk: 'ID card or passport, euros'}, winieta: 'Vignette', gdzieWin: 'on toll motorways', godziny: 'Check the opening hours on the place website before you go.', nawiguj: 'Navigate', strona: 'Website', udo: 'Share', skop: 'Link copied',
      sezon: 'Season', kiedy: 'When', sezonOd: m => `Season from ${MIESIACE.en[m - 1]}`, impreza: (a, b) => a === b ? `Event in ${MIESIACE.en[a - 1]}` : `Event from ${MIESIACE.en[a - 1]}`, okres: (a, b) => a === b ? MIESIACE.en[a - 1] : `${MIESIACE.en[a - 1]}–${MIESIACE.en[b - 1]}`,
      np: 'E.g. castle, thermal baths, cave', wyszukiwarka: 'Search', ile: (n, m) => `${n} within ${m} minutes`, nic: m => `Nothing matches within ${m} minutes. Try a shorter or different word.`,
      msg0: 'Match your plans to the weather.', aura: {burze: 'storms', sucho: 'dry', snieg: 'snow', mozliwy: 'possible rain', deszcz: 'rain'},
      jezyk: 'Language', polski: 'English', wyglad: 'Appearance', auto: 'Automatic', light: 'Light', dark: 'Dark', dostep: 'Location Access', podczas: 'While Using', bezDostepu: 'None', wIos: 'In iOS Settings', otworz: 'Open iOS Settings', otworzOpis: 'In the iPhone app this row will open the system Settings.',
      stan: {
        szuka: ['Finding Where You Are', 'We measure driving times from there.'],
        liczy: ['Working Out Driving Times', 'Checking the roads around your location.'],
        odmowa: ['Turn On Location', 'Allow it in your browser.'],
        brak: ['Can’t Find Your Location', 'Check that GPS is on.'],
        blad: ['Couldn’t Work Out Driving Times', 'Check your internet connection and try again.']
      },
      zapas: 'For now, driving times start from central Kraków.', ponowKr: 'Retry', ponow: 'Try Again'
    }
  };
  const KATEN = {akt: 'Sports and Activities', kul: 'Culture and Art', mia: 'Cities and Towns', nat: 'Nature and Landscapes', rel: 'Relaxation and Wellness', rod: 'Family Attractions', roz: 'Entertainment and Events', sma: 'Food and Drink', zab: 'Heritage and History', zak: 'Shopping'};
  const s = k => SLOWA[jez][k], kat = id => jez === 'en' ? KATEN[id] : KAT[id][0];
  const P = DB.poi.map((p, i) => ({...p, i, m: 999, rodz: bez(p.t), pl: bez(p.n)}));
  const napisy = () => P.forEach((p, i) => {
    const z = DB.poi[i], en = jez === 'en';
    Object.assign(p, {n: en ? z.e[0] : z.n, k: en ? z.e[1] : z.k, o: en ? z.e[2] : z.o, t: en ? TAGI[z.t] : z.t, d: (en ? CZAS[z.d] : z.d).replace(' ', '\u00a0')});
    p.tk = p.t + (p.kr ? ', ' + s('kraje')[p.kr] : '');
    p.tag = bez(p.t);
    p.kraj = p.kr ? bez(s('kraje')[p.kr]) : '';
    p.naz = bez(p.n);
  });
  napisy();

  const TRASY = [
    {
      km: 120, ik: KAT.mia[1], sk: ['Miasteczka', 'Small towns'],
      pl: ['Miasteczka i kremówki', 'UNESCO, rynki i kawiarnie', 'Dla osób, które lubią spokojne spacery i dobrą kawę. Dróżki w Kalwarii prowadzą przez wzgórza, więc weź wygodne buty.', 'wyjazd o 9:00'],
      en: ['Small Towns and Cream Cakes', 'UNESCO, market squares and cafés', 'For people who like calm walks and good coffee. The paths in Kalwaria cross the hills, so wear comfortable shoes.', 'leave at 9:00'],
      dni: [[['9:45', 'Kalwaria Zebrzydowska', 46], ['12:30', 'Lanckorona', 13], ['potem', 'Arka Cafe w Lanckoronie', 0], ['15:00', 'Wadowice', 29]]]
    },
    {
      km: 130, ik: '<path d="M12 2.500v4M10.300 4.200h3.400M5 21v-9l7-5.500 7 5.500v9ZM10 21v-4a2 2 0 0 1 4 0v4"/>', sk: ['Pogórze', 'Foothills'],
      pl: ['Pogórze na jeden dzień', 'Zalew, skały i UNESCO', 'Dla spacerowiczów i fanów drewnianych kościołów. Zamek w Dobczycach zwiedzisz od kwietnia do października.', 'wyjazd o 9:00'],
      en: ['Foothills in a Day', 'Lake, rocks and UNESCO', 'For walkers and fans of wooden churches. Dobczyce Castle is open to visitors from April to October.', 'leave at 9:00'],
      dni: [[['9:45', 'Dobczyce', 42], ['12:30', 'Kamienie Brodzińskiego', 42], ['14:30', 'Lipnica Murowana', 7]]]
    },
    {
      km: 210, ik: KAT.zab[1], sk: ['Jura', 'Jura'],
      pl: ['Jurajska przygoda', 'Natura, zamki i podziemia', 'Dla rodzin ze starszymi dziećmi, spacerowiczów i fanów fotografii. Najlepiej od kwietnia do października.', 'wyjazd o 8:30', 'wyjazd o 9:00'],
      en: ['Jura Adventure', 'Nature, castles and caves', 'For families with older children, walkers and photography fans. Best from April to October.', 'leave at 8:30', 'leave at 9:00'],
      dni: [[['9:15', 'Ojców', 42], ['potem', 'Zamek Pieskowa Skała', 13], ['12:30', 'Pstrąg Ojcowski', 22], ['14:30', 'Jaskinia Wierzchowska', 29]], [['9:40', 'Zamek Tenczyn', 36], ['13:30', 'Pustynia Błędowska', 55], ['potem', 'Róża Wiatrów', 13]]]
    },
    {
      km: 220, ik: KAT.rod[1], sk: ['Parki rozrywki', 'Theme parks'],
      pl: ['Rodzinny świat emocji', 'Parki rozrywki i miniatury', 'Dla rodzin z dziećmi w każdym wieku. Bilety kup wcześniej przez internet.', 'wyjazd o 8:15', 'wyjazd o 9:15'],
      en: ['Family Thrills', 'Amusement and miniature parks', 'For families with children of any age. Buy tickets online in advance.', 'leave at 8:15', 'leave at 9:15'],
      dni: [[['9:30', 'Energylandia', 58], ['lub', 'Zatorland', 61]], [['10:30', 'Park Miniatur w Inwałdzie', 69], ['potem', 'Baśniowa Warownia', 0], ['potem', 'Dinolandia', 0]]]
    },
    {
      km: 300, nocleg: true, ik: KAT.nat[1], sk: ['Podhale i termy', 'Tatras and spas'],
      pl: ['Górskie krajobrazy i podhalański relaks', 'Pieniny, Tatry i termy', 'Dla osób, które lubią ruch, widoki i ciepłą wodę. Nocleg na Podhalu, bilety na spływ i termy kup wcześniej.', 'wyjazd o 7:30', 'start z noclegu'],
      en: ['Mountain Views and Highland Spas', 'Pieniny, Tatras and thermal baths', 'For people who like moving, views and warm water. Stay overnight in Podhale and book the rafting and baths in advance.', 'leave at 7:30', 'start from your stay'],
      dni: [[['9:30', 'Spływ przełomem Dunajca', 111], ['14:30', 'Zamek w Niedzicy', 5], ['potem', 'Rejsy w Niedzicy', 9], ['potem', 'Zamek w Czorsztynie', 18]], [['9:00', 'Dolina Kościeliska', 70], ['lub', 'Dolina Chochołowska', 80], ['14:30', 'Chochołowskie Termy', 13], ['lub', 'Terma Bania', 45]]]
    },
    {
      km: 320, ik: '<path d="M8 4.500c6 0 11.500 5 11.500 11.500C17.500 11.500 13 6.500 8 4.500ZM14.500 9.500 4.500 19.500"/>', sk: ['Kopalnia i skały', 'Mine and rocks'],
      pl: ['Podziemne skarby i skalne miasta', 'UNESCO i historia', 'Dla miłośników zabytków, geologii i spokojnych wycieczek. Bilety do kopalni kup wcześniej.', 'wyjazd o 8:30', 'wyjazd o 8:15'],
      en: ['Underground Treasures and Rock Towns', 'UNESCO and history', 'For fans of heritage, geology and quiet trips. Book mine tickets in advance.', 'leave at 8:30', 'leave at 8:15'],
      dni: [[['9:30', 'Kopalnia Soli Bochnia', 39], ['14:30', 'Zamek w Nowym Wiśniczu', 13]], [['10:00', 'Skamieniałe Miasto', 103], ['potem', 'Ścieżka w Koronach Drzew', 8], ['14:30', 'Muzeum Przyrodnicze w Ciężkowicach', 6]]]
    },
    {
      km: 60, ik: '<path d="m10.400 3.500 7.900 4.400v8.800l-7.900 4.400-7.900-4.400V7.900ZM2.500 7.900l7.900 4.400 7.900-4.400M10.400 12.300v8.800"/>', sk: ['Sól i zamek', 'Salt and castle'],
      pl: ['Sól i królewski zamek', 'Podziemia, tężnia i Niepołomice', 'Dla rodzin i na każdą pogodę, przez cały rok. Bilety do kopalni kup wcześniej.', 'wyjazd o 9:00'],
      en: ['Salt and a Royal Castle', 'Underground halls, salt tower and Niepołomice', 'For families, in any weather and all year round. Book mine tickets in advance.', 'leave at 9:00'],
      dni: [[['9:30', 'Kopalnia Soli Wieliczka', 21], ['potem', 'Karczma Halit', 3], ['potem', 'Tężnia w Wieliczce', 2], ['15:00', 'Zamek w Niepołomicach', 21]]]
    },
    {
      km: 70, ik: KAT.akt[1], sk: ['Dolinki i Tyniec', 'Valleys and Tyniec'],
      pl: ['Dolinki i klasztor nad Wisłą', 'Skały, łatwe spacery i zabytki', 'Dla spacerowiczów, którzy nie chcą długo jechać. Po deszczu na ścieżkach bywa błoto, weź pełne buty.', 'wyjazd o 9:15'],
      en: ['Valleys and a Riverside Abbey', 'Rocks, easy walks and heritage', 'For walkers who prefer a short drive. Paths get muddy after rain, so wear closed shoes.', 'leave at 9:15'],
      dni: [[['10:00', 'Dolina Będkowska', 38], ['12:30', 'Dolina Kobylańska', 13], ['15:00', 'Opactwo w Tyńcu', 25]]]
    },
    {
      km: 140, ik: '<path d="M4 17V9h9v8M13 12h5.500a1.500 1.500 0 0 1 1.500 1.500V17M3 9h11M16.500 12V7.500M5 5h7v4M2.500 17h19"/><circle cx="7" cy="18.500" r="2"/><circle cx="16" cy="18.500" r="2"/>', sk: ['Rabka i parowozy', 'Rabka and trains'],
      pl: ['Parowozy i wesołe miasteczko', 'Kolej, park rozrywki i uzdrowisko', 'Dla rodzin z młodszymi dziećmi. Rabkoland działa od kwietnia do października, przed wyjazdem sprawdź jego kalendarz.', 'wyjazd o 8:45'],
      en: ['Steam Engines and Funfair Rides', 'Railway, amusement park and spa town', 'For families with younger children. Rabkoland is open from April to October, so check its calendar before you go.', 'leave at 8:45'],
      dni: [[['10:00', 'Skansen w Chabówce', 63], ['11:30', 'Rabkoland', 9], ['potem', 'Park Zdrojowy w Rabce', 4]]]
    },
    {
      km: 160, ik: '<path d="M3 5h5v4M21 5h-5v4M8 5c0 5-1 7-1 11M12 5v11M16 5c0 5 1 7 1 11M3 19.500c1.500 0 1.500 1.500 3 1.500s1.500-1.500 3-1.500 1.500 1.500 3 1.500 1.500-1.500 3-1.500 1.500 1.500 3 1.500 1.500-1.500 3-1.500"/>', sk: ['Zamek i wodospad', 'Castle and falls'],
      pl: ['Mały Wawel i wodospad', 'Zamek, karczma i Beskidy', 'Dla osób, które lubią zabytki, dobrą kuchnię i krótki spacer w lesie. Zimą przy wodospadzie bywa ślisko.', 'wyjazd o 9:00'],
      en: ['Little Wawel and a Waterfall', 'Castle, inn and the Beskids', 'For people who like heritage, good food and a short forest walk. It can be slippery by the waterfall in winter.', 'leave at 9:00'],
      dni: [[['10:15', 'Zamek w Suchej Beskidzkiej', 66], ['potem', 'Karczma Rzym', 2], ['14:00', 'Wodospad na Mosornym Potoku', 38]]]
    },
    {
      km: 160, ik: '<path d="M7 21V10H5.500V6H8v2h2.500V6h3v2H16V6h2.500v4H17v11ZM12 6V2.500l4 1.250L12 5M10 21v-4a2 2 0 0 1 4 0v4"/>', sk: ['Orle Gniazda', 'Eagles’ Nests'],
      pl: ['Szlakiem Orlich Gniazd', 'Ruiny zamków i wapienne skały', 'Dla rodzin i fanów średniowiecza. Najlepiej od kwietnia do października, bo wtedy działa też park miniatur.', 'wyjazd o 8:30'],
      en: ['On the Eagles’ Nests Trail', 'Castle ruins and limestone rocks', 'For families and fans of the Middle Ages. Best from April to October, when the miniature park is open too.', 'leave at 8:30'],
      dni: [[['10:00', 'Zamek Ogrodzieniec', 85], ['potem', 'Miniatury w Ogrodzieńcu', 1], ['13:00', 'Okiennik Wielki', 16], ['15:00', 'Zamek Rabsztyn', 55]]]
    },
    {
      km: 160, ik: '<path d="M8 21 11 7h2l3 14M9.500 14h5M8.800 18h6.400M13 9l7 12M4 21h17"/><circle cx="12" cy="5" r="2.500"/>', sk: ['Katowice', 'Katowice'],
      pl: ['Czerwona cegła i nowe Katowice', 'Nikiszowiec, sztuka i architektura', 'Dla osób, które lubią miasta, zdjęcia i dobrą kawę. Dobra trasa na cały rok, także na deszcz.', 'wyjazd o 8:45'],
      en: ['Red Brick and New Katowice', 'Nikiszowiec, art and architecture', 'For people who like cities, photos and good coffee. A good route all year, also in the rain.', 'leave at 8:45'],
      dni: [[['10:00', 'Nikiszowiec', 59], ['potem', 'Cafe Byfyj', 0], ['12:30', 'Muzeum Śląskie', 8], ['potem', 'Strefa Kultury', 4]]]
    },
    {
      km: 220, ik: '<path d="M12 21v-8M12 13c-4 0-6.500-2.500-6.500-5.500S8 2.500 12 2.500s6.500 2 6.500 5-2.500 5.500-6.500 5.500ZM12 16.500l3-2M5 21h14"/>', sk: ['Pszczyna i ogrody', 'Pszczyna, gardens'],
      pl: ['Pałac, żubry i ogrody', 'Pszczyna i Goczałkowice', 'Dla rodzin i miłośników ogrodów. Zamek ma przerwę od grudnia do połowy stycznia, żubry są czynne cały rok.', 'wyjazd o 8:45'],
      en: ['Palace, Bison and Gardens', 'Pszczyna and Goczałkowice', 'For families and garden lovers. The castle closes from December to mid-January, the bison park is open all year.', 'leave at 8:45'],
      dni: [[['10:15', 'Zamek w Pszczynie', 81], ['potem', 'Pokazowa Zagroda Żubrów', 3], ['14:30', 'Ogrody Kapias', 11]]]
    },
    {
      km: 230, ik: '<circle cx="12" cy="9" r="2"/><path d="M12 7c-2-3 0-4.500 0-4.500S14 4 12 7M14 9c3-2 4.500 0 4.500 0S17 11 14 9M12 11c2 3 0 4.500 0 4.500S10 14 12 11M10 9c-3 2-4.500 0-4.500 0S7 7 10 9M12 15.500V21M12 20c3 0 4.500-1.500 5-3.500"/>', sk: ['Malowana wieś', 'Painted village'],
      pl: ['Malowana wieś i renesansowy rynek', 'Zalipie i Tarnów', 'Dla fanów folkloru, zdjęć i spokojnych starówek. Kwiaty na domach najładniej wyglądają od maja do września.', 'wyjazd o 8:45'],
      en: ['Painted Village and Renaissance Square', 'Zalipie and Tarnów', 'For fans of folk art, photos and quiet old towns. The painted houses look best from May to September.', 'leave at 8:45'],
      dni: [[['10:30', 'Zalipie', 88], ['13:30', 'Tarnów', 44]]]
    },
    {
      km: 250, nocleg: true, ik: KAT.mia[1], sk: ['Sądecczyzna', 'Sącz region'],
      pl: ['Sądeckie miasteczka i jezioro', 'Skansen, stare rynki i widoki', 'Dla rodzin i spacerowiczów. Nocleg w Nowym Sączu. Wnętrza chat w skansenie obejrzysz od maja do połowy października.', 'wyjazd o 8:30', 'start z noclegu'],
      en: ['Sącz Towns and a Lake', 'Open-air museum, old squares and views', 'For families and walkers. Stay overnight in Nowy Sącz. Cottage interiors in the museum are open from May to mid-October.', 'leave at 8:30', 'start from your stay'],
      dni: [[['10:30', 'Sądecki Park Etnograficzny', 105], ['potem', 'Miasteczko Galicyjskie', 4], ['15:00', 'Nowy Sącz', 7]], [['9:30', 'Stary Sącz', 14], ['13:00', 'Jezioro Rożnowskie', 39]]]
    },
    {
      km: 300, nocleg: true, ik: '<path d="M9.500 21 10.500 11h3l1 10ZM12 10 5 3M12 10l7-7M12 10l-6 6M12 10l6 6M5 3 3.500 5.500M19 3l1.500 2.500M6 16l-2-1.500M18 16l2-1.500M7 21h10"/>', sk: ['Świętokrzyskie', 'Świętokrzyskie'],
      pl: ['Zamek, jaskinia i wiatraki', 'Chęciny, Kielce i Ponidzie', 'Dla rodzin i fanów geologii. Nocleg w Kielcach. Jaskinię Raj zarezerwuj wcześniej, w grudniu i styczniu jest nieczynna.', 'wyjazd o 8:30', 'start z noclegu'],
      en: ['Castle, Cave and Windmills', 'Chęciny, Kielce and Ponidzie', 'For families and geology fans. Stay overnight in Kielce. Book Raj Cave in advance, it closes in December and January.', 'leave at 8:30', 'start from your stay'],
      dni: [[['10:00', 'Zamek w Chęcinach', 80], ['potem', 'Chęciny', 9], ['13:00', 'Jaskinia Raj', 10], ['15:30', 'Kielce', 24]], [['10:00', 'Skansen w Tokarni', 30], ['14:00', 'Busko-Zdrój', 63]]]
    },
    {
      km: 330, nocleg: true, ik: '<path d="M2.500 6.500 21.500 3.500M12 5v4M6 9h12a1 1 0 0 1 1 1v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-6a1 1 0 0 1 1-1ZM5 14h14M12 9v5"/>', sk: ['Beskid Śląski', 'Silesian Beskids'],
      pl: ['Beskidy bez zadyszki', 'Kolej górska, Wisła i koronki', 'Dla osób, które chcą widoków bez długiego podejścia. Nocleg w Wiśle. Przed wyjazdem sprawdź, czy kolej na Czantorię działa.', 'wyjazd o 8:00', 'start z noclegu'],
      en: ['The Beskids Without the Climb', 'Chairlift, Wisła and lace', 'For people who want views without a long climb. Stay overnight in Wisła. Check that the Czantoria chairlift is running before you go.', 'leave at 8:00', 'start from your stay'],
      dni: [[['10:15', 'Kolej na Czantorię', 118], ['potem', 'Leśny Park Niespodzianek', 9], ['15:30', 'Centrum Wisły', 18]], [['10:30', 'Centrum Koronki w Koniakowie', 29], ['13:00', 'Żywiec', 30], ['potem', 'Jezioro Żywieckie', 9]]]
    },
    {
      km: 360, nocleg: true, ik: '<path d="M3 21V11l5 3.500V11l5 3.500V11h2l.500-8h3l.500 8h2v10ZM7 18h2M12 18h2"/>', sk: ['Cieszyn i Ostrawa', 'Cieszyn, Ostrava'],
      pl: ['Dwa Cieszyny i Ostrawa', 'Granica na rzece, dawna huta i zoo', 'Dla ciekawych Czech. Nocleg w Cieszynie. Weź dowód osobisty i sprawdź, czy na Twojej drodze potrzebna jest czeska winieta.', 'wyjazd o 8:00', 'start z noclegu'],
      en: ['Two Cieszyns and Ostrava', 'A river border, old ironworks and a zoo', 'For people curious about Czechia. Stay overnight in Cieszyn. Take your ID and check if your road needs a Czech vignette.', 'leave at 8:00', 'start from your stay'],
      dni: [[['10:15', 'Cieszyn', 118], ['potem', 'Czeski Cieszyn', 5]], [['10:00', 'Dolní Vítkovice, Ostrawa', 36], ['13:30', 'Zoo Ostrawa', 15]]]
    }
  ];
  TRASY.forEach(t => { t.dni = t.dni.map(d => d.map(([g, n, m]) => [g, DB.poi.findIndex(p => p.n === n), m]).filter(([, i]) => i >= 0)); });
  let naDzis = [];
  const losujTrasy = () => {
    const nr = TRASY.map((_, i) => i);
    for (let i = nr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [nr[i], nr[j]] = [nr[j], nr[i]]; }
    let dwa = 0;
    naDzis = nr.filter(n => TRASY[n].dni.length < 2 || ++dwa <= 3).slice(0, 6).sort((a, b) => TRASY[a].km - TRASY[b].km);
  };
  losujTrasy();

  const TERAZ = new Date();
  const sobota = new Date(TERAZ);
  sobota.setDate(TERAZ.getDate() + (TERAZ.getDay() === 0 ? 0 : 6 - TERAZ.getDay()));
  const NIEDZ = TERAZ.getDay() === 0;
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const STACJE = [[50.06, 19.94], [49.29, 19.95], [49.61, 19.96], [49.62, 19.55], [50.26, 19.02], [50.45, 19.55], [50.01, 20.99], [49.82, 19.04], [49.43, 20.31], [49.83, 18.29]];
  let prognoza = null;

  const MIES = TERAZ.getMonth() + 1;
  const okresy = p => p.s ? p.s.flatMap((a, i) => i % 2 ? [] : [[a, p.s[i + 1]]]) : [];
  const sezon = p => !p.s || okresy(p).some(([a, b]) => a <= b ? MIES >= a && MIES <= b : MIES >= a || MIES <= b);
  const st = {prog: 120, pog: 'w', trzy: [], byly: new Set(), zostaly: 2, nr: 0, losowania: [], widok: {}, kat: null, stan: 'szuka', gps: false, zapas: ''};
  const termin = p => /^(festiwale|imprezy lokalne|wydarzenia sezonowe)$/.test(p.rodz);
  const ZIMA = [12, 1, 2].includes(MIES), naTeraz = p => sezon(p) && (!ZIMA || p.w.includes('z'));
  const wZasiegu = (p, m) => p.m <= (m === 120 ? 130 : m);
  const widac = p => wZasiegu(p, st.prog) && (st.pog === 'w' || p.w.includes(st.pog));
  const pasuje = p => widac(p) && !termin(p) && sezon(p);
  const blisko = p => STACJE.reduce((n, s, i) => Math.hypot(s[0] - p.la, (s[1] - p.lo) * .64) < Math.hypot(STACJE[n][0] - p.la, (STACJE[n][1] - p.lo) * .64) ? i : n, 0);
  const burza = p => prognoza && prognoza[blisko(p)].kod >= 95 && /szczyty|ferraty|kapieliska|piesze|splywy|linowe/.test(p.rodz);
  const daleko = p => p.m >= (st.prog === 30 ? 8 : 20);
  function losuj(ile, zostaja = []) {
    const wyn = [...zostaja];
    const proby = [
      p => daleko(p) && !st.byly.has(p.i) && !wyn.some(q => q.c === p.c),
      p => daleko(p) && !st.byly.has(p.i),
      p => !st.byly.has(p.i) && !wyn.some(q => q.c === p.c),
      p => !st.byly.has(p.i),
      () => true
    ];
    while (wyn.length < ile) {
      let pula = [];
      for (const f of proby) {
        pula = P.filter(p => pasuje(p) && !burza(p) && !wyn.includes(p) && f(p));
        if (pula.length) break;
      }
      if (!pula.length) break;
      const kat = [...new Set(pula.map(p => p.c))], k = kat[Math.floor(Math.random() * kat.length)];
      const z = pula.filter(p => p.c === k), p = z[Math.floor(Math.random() * z.length)];
      st.byly.add(p.i);
      wyn.push(p);
    }
    return wyn;
  }
  function dopasuj(baza = st.trzy) {
    const k = [st.nr, st.prog, st.pog].join();
    if (st.widok[k]) { st.trzy = st.widok[k]; return; }
    const nowe = losuj(3, baza.filter(pasuje)), wolne = nowe.filter(p => !baza.includes(p));
    st.trzy = baza.map(p => pasuje(p) ? p : wolne.shift()).filter(Boolean).concat(wolne).slice(0, 3);
    if (!st.trzy.length) st.trzy = nowe;
    if (st.trzy.length) { st.widok[k] = st.trzy; st.losowania[st.nr] = st.losowania[st.nr] || st.trzy; }
  }

  const merc = la => Math.asinh(Math.tan(la * Math.PI / 180));
  const KIER = 36, ODL = [6, 14, 26, 42, 62, 88, 120, 160];
  let M0, KM;
  const xy = (la, lo) => [(lo - LO) * KX, -(merc(la) - M0) * KM];
  function ustawStart(la, lo) {
    LA = la;
    LO = lo;
    KX = 111.32 * Math.cos(la * Math.PI / 180);
    KM = KX * 180 / Math.PI;
    M0 = merc(la);
    P.forEach(p => { [p.x, p.y] = xy(p.la, p.lo); });
  }
  ustawStart(LA, LO);
  const osrm = pkt => fetch(`https://router.project-osrm.org/table/v1/driving/${[[LA, LO], ...pkt].map(p => p[1].toFixed(3) + ',' + p[0].toFixed(3)).join(';')}?sources=0&annotations=duration`, {signal: AbortSignal.timeout(15000)})
    .then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => j.durations[0].slice(1).map(t => t === null ? 999 : t / 60));
  async function dojazdy(aktualne) {
    const promienie = [];
    for (let a = 0; a < KIER; a++) for (const d of ODL) {
      const k = a * 2 * Math.PI / KIER;
      promienie.push([LA + d * Math.cos(k) / 111.2, LO + d * Math.sin(k) / KX]);
    }
    const klucz = LA.toFixed(3) + ',' + LO.toFixed(3) + ',' + P.length, pkt = [...P.map(p => [p.la, p.lo]), ...promienie];
    let t = null;
    try { t = JSON.parse(sessionStorage.getItem('outgo-dojazd')); } catch (e) { t = null; }
    if (!t || t.klucz !== klucz) {
      t = {klucz, c: []};
      for (let i = 0; i < pkt.length; i += 95) t.c.push(...(await osrm(pkt.slice(i, i + 95))).map(x => Math.round(x * 10) / 10));
      try { sessionStorage.setItem('outgo-dojazd', JSON.stringify(t)); } catch (e) { t.c.length; }
    }
    if (!aktualne()) return;
    P.forEach((p, i) => { p.m = Math.max(1, Math.round(t.c[i])); });
    const surowe = (a, k) => Math.min(240, t.c[P.length + (a + KIER) % KIER * ODL.length + k]);
    const pole = (a, k) => (surowe(a - 1, k) + 2 * surowe(a, k) + surowe(a + 1, k)) / 4;
    for (const prog of PROGI) {
      const R = Array.from({length: KIER}, (_, a) => {
        let d0 = 0, t0 = 0;
        for (let k = 0; k < ODL.length; k++) {
          const t1 = pole(a, k);
          if (t1 >= prog) return d0 + (ODL[k] - d0) * (prog - t0) / (t1 - t0);
          d0 = ODL[k];
          t0 = t1;
        }
        return d0;
      });
      SRED[prog] = R.reduce((x, y) => x + y) / KIER;
      const q = R.map((d, a) => xy(LA + d * Math.cos(a * 2 * Math.PI / KIER) / 111.2, LO + d * Math.sin(a * 2 * Math.PI / KIER) / KX));
      const w = i => q[(i + KIER) % KIER], f = (x, y) => x.toFixed(1) + ' ' + y.toFixed(1);
      SCIEZKA[prog] = 'M' + f(...q[0]) + q.map((_, i) => {
        const [A, B, C, D] = [w(i - 1), w(i), w(i + 1), w(i + 2)];
        return `C${f(B[0] + (C[0] - A[0]) / 6, B[1] + (C[1] - A[1]) / 6)} ${f(C[0] - (D[0] - B[0]) / 6, C[1] - (D[1] - B[1]) / 6)} ${f(...C)}`;
      }).join('') + 'Z';
    }
  }

  const MAPA = {
    light: {tlo: '#EEF4F1', las: '#A9DDB2', woda: '#7FAEF2', droga: '#FFFFFF', tekst: '#4B4F5E', halo: '#EEF4F1'},
    dark: {tlo: '#18201C', las: '#28472F', woda: '#3A5F9C', droga: '#3F4843', tekst: '#AEAEB2', halo: '#18201C'}
  };
  const TEL = document.querySelector('#tel'), KOD = document.documentElement;
  const DOTYK = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
  const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const S = {W: 393, H: 852, wys: 386, R: 108, Rmax: 152, cy: 250, GORA: 104, min: 227, duzy: 62, maly: 160};
  const stylMapy = ({tlo, las, woda, droga, tekst, halo}) => ({
    version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {omt: {type: 'vector', url: 'https://tiles.openfreemap.org/planet'}},
    layers: [
      {id: 'tlo', type: 'background', paint: {'background-color': tlo}},
      {id: 'las', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'wood'], paint: {'fill-color': las}},
      {id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', paint: {'fill-color': las, 'fill-opacity': .6}},
      {id: 'woda', type: 'fill', source: 'omt', 'source-layer': 'water', paint: {'fill-color': woda}},
      {id: 'rzeka', type: 'line', source: 'omt', 'source-layer': 'waterway', filter: ['==', ['get', 'class'], 'river'], paint: {'line-color': woda, 'line-width': 1.2}},
      {id: 'droga', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['match', ['get', 'class'], ['motorway', 'trunk'], true, false], paint: {'line-color': droga, 'line-width': 1.1}},
      {id: 'granica', type: 'line', source: 'omt', 'source-layer': 'boundary', filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]], paint: {'line-color': tekst, 'line-width': 1, 'line-dasharray': [4, 3], 'line-opacity': .55}},
      {id: 'miasta', type: 'symbol', source: 'omt', 'source-layer': 'place', filter: ['match', ['get', 'name'], ['Katowice', 'Tarnów', 'Zakopane', 'Bielsko-Biała', 'Kielce', 'Nowy Sącz', 'Częstochowa'], true, false], layout: {'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-padding': 6}, paint: {'text-color': tekst, 'text-halo-color': halo, 'text-halo-width': 1.4}}
    ]
  });

  const godz = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + m % 60 + ' min' : ''}`;
  let ekran;

  class Ekran {
    constructor() {
      this.R = S.R;
      this.dy = 0;
      this.r = this.rp(st.prog);
      this.sk = this.r / SRED[st.prog];
      this.odk = 1;
      this.el = this.tel = TEL;
      TEL.innerHTML = `<div class="przewin">
          <div class="mapa">
            <div class="swiat">
            <div class="kafle"></div>
            <svg class="nad" width="393" height="852" aria-hidden="true"><defs><clipPath id="cp"><circle cx="196.5" cy="${S.cy}" r="0"/></clipPath></defs>
              <g clip-path="url(#cp)"><g class="ob"><path class="ob0"/><path class="ob1"/></g></g>
              <circle class="okr" cx="196.5" cy="${S.cy}"/><g class="pkt"></g></svg>
            <div class="znaki"></div>
            <div class="wybrane"></div>
            <svg class="nad" width="393" height="852" aria-hidden="true"><g class="dom" transform="translate(196.5 ${S.cy})"><circle r="11"/><circle class="s" r="8"/></g></svg>
            <div class="minuty" aria-hidden="true"><span></span></div>
            <button class="uchwyt" role="slider" aria-valuemin="30" aria-valuemax="120">${svg('<path d="m9 7-5 5 5 5M15 7l5 5-5 5"/>')}</button>
            </div>
            <div class="gora"><button class="logo" data-e="reset">Out<i>&amp;</i>Go</button><p class="haslo" data-s="haslo"></p><button class="szukaj" data-e="szukaj">${svg(LUPA)}</button><button class="ustaw" data-e="ustaw">${svg(UST)}</button></div>
          </div>
          <div class="panel">
            <p class="zrodla"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>, <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a>, <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>, OSRM</p>
            <button class="gps">${svg(GPS)}</button>
            <button class="chwyt" data-e="panel"><i></i></button>
            <div class="start" aria-live="polite"></div>
            <div class="tyt"><h2 aria-live="polite"><span></span></h2></div>
            <p class="msg" aria-live="polite"></p>
            <div class="pogoda" role="radiogroup" data-e="pogoda">${Object.entries(POG).map(([k, v]) => `<button role="radio" data-w="${k}"><span>${svg(v[1])}<em data-s="${{w: 'wszystkie', s: 'sucho', d: 'deszcz', u: 'upal', z: 'zima'}[k]}"></em></span></button>`).join('')}</div>
            <div class="podpowiedz"></div>
            <div class="skad"><p></p><div class="kroki"></div></div>
            <div class="trzy"></div>
            <div class="losowanie"></div>
            <h2 class="tyt" data-s="trasy"></h2>
            <div class="trasy"></div>
            <h2 class="tyt" data-s="kategorie"></h2>
            <div class="kategorie"></div>
          </div>
        </div>
        <div class="pasek" aria-hidden="true"><b>9:41</b><svg viewBox="0 0 78 14" width="78" height="14" fill="currentColor"><rect x="0" y="8.500" width="3.200" height="4.500" rx="1"/><rect x="5" y="6" width="3.200" height="7" rx="1"/><rect x="10" y="3.500" width="3.200" height="9.500" rx="1"/><rect x="15" y="1" width="3.200" height="12" rx="1"/><path d="M26 5a10 10 0 0 1 14 0M28.500 7.700a6.400 6.400 0 0 1 9 0M31 10.300a2.900 2.900 0 0 1 4 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="48.500" y="1.500" width="24" height="11.500" rx="3.500" fill="none" stroke="currentColor" opacity=".4"/><rect x="50.500" y="3.500" width="20" height="7.500" rx="2"/><path d="M74.500 5.500v3.500c1-.3 1.500-1 1.500-1.750S75.500 5.800 74.500 5.500Z" opacity=".5"/></svg></div>
        <div class="dol" aria-hidden="true"></div>
        <div class="cien" hidden></div>
        <div class="arkusz" role="dialog" aria-modal="true" hidden></div>
        <div class="dom-pasek" aria-hidden="true"></div>`;
      const $ = q => TEL.querySelector(q);
      this.$ = $;
      this.klip = $('clipPath circle');
      this.mapa();
      this.uchwyt();
      this.panel();
      this.przesun();
      TEL.addEventListener('click', e => this.klik(e));
      $('.arkusz').addEventListener('input', e => { if (e.target.matches('input')) { this.pisze = true; this.q = e.target.value; this.wyniki(); } });
      TEL.addEventListener('keydown', e => { if (e.key === 'Escape') this.zamknij(); });
      const m = $('.mapa');
      m.addEventListener('click', e => {
        const b = e.target.closest('button'), l = this.podPalcem(e);
        if (b) {
          const o = b.getBoundingClientRect(), k = o.width / 32;
          if (!b.matches('.wybrane button') || !e.detail || !l.length || Math.hypot(e.clientX - o.left - o.width / 2, e.clientY - o.top - o.height / 2) <= 18 * k || l[0].i === +b.dataset.p) return;
          e.stopPropagation();
        }
        if (l.length === 1) this.miejsce(l[0]);
        else if (l.length) this.obok(l);
      });
      m.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') m.style.cursor = this.podPalcem(e).length ? 'pointer' : ''; });
      this.teksty();
      this.rys();
    }
    podPalcem(e) {
      if (st.stan !== 'jest' || TEL.classList.contains('odkryta')) return [];
      const b = TEL.getBoundingClientRect(), k = b.width / TEL.offsetWidth, x = (e.clientX - b.left) / k - 196.5, y = (e.clientY - b.top) / k - S.cy - this.dy;
      const l = this.pkt.map(([p]) => [p, Math.hypot(p.x * this.sk - x, p.y * this.sk - y)]).filter(([, o]) => o <= 22).sort((a, b) => a[1] - b[1]);
      const blisko = l.filter(([, o]) => o <= 12);
      return (blisko.length ? blisko : l.slice(0, 1)).map(([p]) => p);
    }
    obok(l) {
      const w = [...l].sort((a, b) => pasuje(b) - pasuje(a) || a.m - b.m);
      this.otworz(`<h2>${s('obok')}</h2><p class="ile">${miejsc(l.length)}</p><ul>${w.map(p => poz(p)).join('')}</ul>`, 's o', s('obok'));
    }
    teksty() {
      KOD.lang = jez;
      this.el.querySelectorAll('[data-s]').forEach(x => { x.textContent = s(x.dataset.s); });
      this.el.querySelectorAll('[data-e]').forEach(x => x.setAttribute('aria-label', s(x.dataset.e)));
      this.$('.uchwyt').setAttribute('aria-label', s('zasieg'));
    }
    get stopnie() { return [0, S.H - S.maly - S.wys, S.H - S.maly - S.duzy]; }
    naStopien(n, plynnie = true) {
      this.stopien = n;
      this.$('.przewin').scrollTo({top: this.stopnie[n], behavior: plynnie && !spokoj ? 'smooth' : 'instant'});
    }
    odNowa() {
      if (st.stan !== 'jest') { znajdz(); return; }
      Object.assign(st, {prog: 120, pog: 'w', trzy: [], zostaly: 2, nr: 0, losowania: [], widok: {}, kat: null});
      st.byly.clear();
      losujTrasy();
      this.q = '';
      this.trzy = [];
      dopasuj();
      this.pokaz();
      this.naStopien(1);
      this.r = this.rp(PROGI[0]);
      this.sk = this.r / SRED[PROGI[0]];
      this.doProgu();
    }
    doLosowania(n, dx = 0) {
      this.wpadnij(n > st.nr ? -1 : 1, dx, () => { st.nr = n; dopasuj(st.losowania[n]); });
    }
    losujInne() {
      st.zostaly--;
      st.nr++;
      st.trzy = losuj(3);
      st.losowania[st.nr] = st.widok[[st.nr, st.prog, st.pog].join()] = st.trzy;
    }
    wpadnij(kier, dx, zmien) {
      const el = this.$('.trzy'), stare = document.createElement('div'), droga = el.offsetWidth + 12;
      stare.className = 'stare';
      stare.inert = true;
      stare.append(...[...el.children].filter(x => !x.matches('.stare')));
      zmien();
      this.trzy = [...st.trzy];
      this.pokaz();
      el.style.transform = '';
      if (spokoj) return;
      el.append(stare);
      stare.animate([{transform: `translateX(${dx}px)`}, {transform: `translateX(${kier * droga}px)`}], {duration: 300, easing: 'cubic-bezier(.35, .3, .7, 1)', fill: 'forwards'}).finished.then(() => stare.remove(), () => {});
      el.querySelectorAll(':scope > .karta').forEach((k, i, w) => {
        k.animate([{translate: `${-kier * droga}px 0`, rotate: `${-kier * 8}deg`}, {translate: '0 0', rotate: '0deg'}], {duration: 360, delay: (kier > 0 ? w.length - 1 - i : i) * 130, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'backwards'});
        k.animate({rotate: ['0deg', '-1.8deg', '1.5deg', '-.9deg', '.5deg', '0deg']}, {duration: 340, delay: 600, easing: 'ease-in-out'});
      });
    }
    przesun() {
      const el = this.$('.trzy');
      let d = null, ruch = false;
      const jest = dx => st.zostaly ? dx < 0 && st.trzy.length : st.losowania[st.nr + (dx < 0 ? 1 : -1)];
      const wroc = z => {
        el.style.transform = '';
        if (!spokoj) el.animate([{transform: `translateX(${z}px)`}, {transform: 'none'}], {duration: 260, easing: 'cubic-bezier(.2, .8, .2, 1)'});
      };
      el.addEventListener('pointerdown', e => {
        ruch = false;
        if (!e.isPrimary || e.button) return;
        d = {x: e.clientX, y: e.clientY, t: e.timeStamp, k: el.getBoundingClientRect().width / el.offsetWidth, dx: 0};
      });
      el.addEventListener('pointermove', e => {
        if (!d) return;
        const x = (e.clientX - d.x) / d.k, y = (e.clientY - d.y) / d.k;
        if (!ruch) {
          if (Math.hypot(x, y) < 8) return;
          if (Math.abs(x) <= Math.abs(y)) { d = null; return; }
          ruch = true;
          el.setPointerCapture(e.pointerId);
          el.classList.add('ciag');
        }
        d.dx = jest(x) ? x : x * .25;
        el.style.transform = `translateX(${d.dx}px)`;
      });
      const koniec = e => {
        if (!d) return;
        const {dx, t} = d;
        d = null;
        if (!ruch) return;
        el.classList.remove('ciag');
        const szybko = Math.abs(dx) > 24 && Math.abs(dx) / (e.timeStamp - t) > .4;
        if (e.type === 'pointercancel' || !jest(dx) || !(szybko || Math.abs(dx) > 90)) { wroc(dx); return; }
        if (st.zostaly) this.wpadnij(-1, dx, () => this.losujInne());
        else this.doLosowania(st.nr + (dx < 0 ? 1 : -1), dx);
      };
      el.addEventListener('pointerup', koniec);
      el.addEventListener('pointercancel', koniec);
      el.addEventListener('click', e => { if (ruch) { ruch = false; e.stopPropagation(); } }, true);
      el.addEventListener('dragstart', e => e.preventDefault());
    }
    panel() {
      const p = this.$('.przewin'), u = this.$('.chwyt');
      let t, d = null, ruch = false;
      const skala = () => p.getBoundingClientRect().width / p.offsetWidth;
      const osiadz = () => {
        if (d || p.scrollTop >= this.stopnie[2]) { if (!d) this.stopien = 2; return; }
        const n = this.stopnie.reduce((a, y, i) => Math.abs(y - p.scrollTop) < Math.abs(this.stopnie[a] - p.scrollTop) ? i : a, 0);
        if (Math.abs(this.stopnie[n] - p.scrollTop) > 1) this.naStopien(n); else this.stopien = n;
      };
      p.addEventListener('scroll', () => {
        TEL.classList.toggle('wysoko', p.scrollTop > this.stopnie[2] + 4);
        TEL.classList.toggle('nakryte', p.scrollTop > S.H - S.maly - S.GORA - 20);
        this.srodkuj();
        clearTimeout(t);
        t = setTimeout(osiadz, 160);
      }, {passive: true});
      u.addEventListener('pointerdown', e => { d = {y: e.clientY, s: p.scrollTop, k: skala()}; ruch = false; u.setPointerCapture(e.pointerId); });
      u.addEventListener('pointermove', e => {
        if (!d) return;
        const dy = (e.clientY - d.y) / d.k;
        if (Math.abs(dy) > 4) ruch = true;
        if (ruch) p.scrollTop = Math.min(d.s, this.stopnie[2]) - dy;
      });
      const koniec = () => { if (d) { d = null; if (ruch) osiadz(); } };
      u.addEventListener('pointerup', koniec);
      u.addEventListener('pointercancel', koniec);
      u.addEventListener('click', e => { e.stopPropagation(); if (!ruch) this.naStopien(this.stopien === 1 ? 2 : 1); });
    }
    srodkuj() {
      const y = S.H - S.maly - this.$('.przewin').scrollTop;
      this.dy = Math.max(S.min, (S.GORA + y) / 2) - S.cy;
      const R = Math.max(S.R, Math.min(S.Rmax, (y - S.GORA) / 2 - 38)), duza = y > S.wys + 60;
      this.$('.swiat').style.transform = `translateY(${this.dy}px)`;
      this.tlo();
      this.tag();
      TEL.classList.toggle('ciasno', y < Math.min(S.GORA + 190, S.wys - 40));
      if (this.wRuchu && !this.petla || R === this.R && duza === TEL.classList.contains('odkryta')) return;
      TEL.classList.toggle('odkryta', duza);
      this.R = R;
      this.r = this.rp(st.prog);
      this.sk = this.r / SRED[st.prog];
      this.rys();
      this.znaki();
    }
    znaki() {
      const el = this.$('.znaki');
      this.grupy = [];
      if (!TEL.classList.contains('odkryta') || st.stan !== 'jest') { el.innerHTML = ''; return; }
      const na = p => [p.x * this.sk, p.y * this.sk];
      const g = [];
      P.filter(p => widac(p) && !st.trzy.includes(p)).sort((a, b) => a.m - b.m).forEach(p => {
        const [x, y] = na(p), z = g.map(q => [q, Math.hypot(q.x - x, q.y - y)]).filter(([, o]) => o < 34).sort((a, b) => a[1] - b[1])[0];
        if (!z) { g.push({x, y, l: [p]}); return; }
        const q = z[0], n = q.l.push(p);
        q.x += (x - q.x) / n;
        q.y += (y - q.y) / n;
      });
      const r = this.r, stale = [[0, 0, 33], [r, 0, 42], [-26, -r, 38], [0, -r, 38], [26, -r, 38]];
      const odsun = (q, x, y, d, ile) => {
        const dx = q.x - x || .1, dy = q.y - y || .1, o = Math.hypot(dx, dy);
        if (o < d) { q.x += dx / o * (d - o) * ile; q.y += dy / o * (d - o) * ile; }
      };
      const w = this.wyb.map(([p, b]) => { const [x, y] = na(p); return {x, y, b}; });
      for (let i = 0; i < 80; i++) {
        w.forEach((a, n) => w.slice(n + 1).forEach(b => { const {x, y} = a; odsun(a, b.x, b.y, 40, .5); odsun(b, x, y, 40, .5); }));
        w.forEach(q => { stale.forEach(([x, y, d]) => odsun(q, x, y, d, 1)); q.x = Math.max(-174, Math.min(174, q.x)); });
      }
      w.forEach(({x, y, b}) => { b.style.transform = `translate(${196.5 + x - 16}px, ${S.cy + y - 16}px)`; stale.push([x, y, 38]); });
      for (let i = 0; i < 80; i++) {
        g.forEach((a, n) => g.slice(n + 1).forEach(b => { const {x, y} = a; odsun(a, b.x, b.y, 40, .5); odsun(b, x, y, 40, .5); }));
        g.forEach(q => { stale.forEach(([x, y, d]) => odsun(q, x, y, d, 1)); odsun(q, 0, 0, 33, 1); q.x = Math.max(-174, Math.min(174, q.x)); });
      }
      const wolne = (q, x, y, z) => Math.abs(x) <= 174 && stale.every(([a, b, d]) => Math.hypot(a - x, b - y) >= d - z) && g.every(b => b === q || Math.hypot(b.x - x, b.y - y) >= 36 - z);
      g.forEach(q => {
        if (wolne(q, q.x, q.y, 4)) return;
        for (let o = 4; o <= 120; o += 4) for (let i = 0; i < 24; i++) {
          const x = q.x + o * Math.cos(i * Math.PI / 12), y = q.y + o * Math.sin(i * Math.PI / 12);
          if (wolne(q, x, y, 1)) { q.x = x; q.y = y; return; }
        }
      });
      this.grupy = g.map(q => q.l);
      el.innerHTML = g.map(({x, y, l}, i) => `<button ${l.length > 1 ? `data-q="${i}" aria-label="${miejsc(l.length)}"` : `data-p="${l[0].i}" aria-label="${esc(l[0].n)}"`} style="transform: translate(${(196.5 + x - 14).toFixed(1)}px, ${(S.cy + y - 14).toFixed(1)}px)">${l.length > 1 ? l.length : svg(KAT[l[0].c][1])}</button>`).join('');
    }
    rp(m) {
      const [a, b] = {30: [.4, .68], 60: [.6, .79], 90: [.8, .9], 120: [1, 1]}[m];
      return this.R * (a + (b - a) * (this.R - S.R) / (S.Rmax - S.R));
    }
    mapa() {
      const h = 2 * (S.H - 227), k = this.$('.kafle');
      k.style.height = h + 'px';
      k.style.top = S.cy - h / 2 + 'px';
      if (!window.maplibregl) return;
      try {
        this.map = new maplibregl.Map({container: k, style: stylMapy(MAPA[KOD.dataset.theme]), interactive: false, attributionControl: false, fadeDuration: 0, center: [LO, LA], zoom: 7});
        this.map.on('load', () => { this.gotowa = true; this.rys(); if (!this.wRuchu) this.znaki(); });
      } catch (e) { this.map = null; }
    }
    tlo() {
      if (!this.gotowa) return;
      const tel = document.body.classList.contains('phone');
      document.body.classList.toggle('mapped', !tel && !!this.tloGotowe);
      if (tel) return;
      const h = KOD.clientHeight, zoom = Math.log2(this.sk * S.k * 360 * KX / 512), y = (h - S.H * S.k) / 2 + (S.cy + this.dy) * S.k;
      const m = Math.asinh(Math.tan(LA * Math.PI / 180)) + (y - h / 2) / (512 * 2 ** zoom) * 2 * Math.PI;
      const widok = {center: [LO, Math.atan(Math.sinh(m)) * 180 / Math.PI], zoom}, klucz = [LO, m, zoom, h, KOD.clientWidth].join();
      if (klucz === this.tloKlucz) return;
      this.tloKlucz = klucz;
      if (this.mapaTla) { this.mapaTla.jumpTo(widok); return; }
      try {
        this.mapaTla = new maplibregl.Map({container: document.querySelector('#tlo div'), style: stylMapy(MAPA[KOD.dataset.theme]), interactive: false, attributionControl: false, pixelRatio: Math.min(2, devicePixelRatio), fadeDuration: 0, ...widok});
        this.mapaTla.once('load', () => { this.tloGotowe = true; this.tlo(); });
      } catch (e) { this.gotowa = false; }
    }
    rys() {
      const {r, sk, odk} = this, $ = this.$, sr = `translate(196.5 ${S.cy}) scale(${sk})`;
      if (this.map) this.map.jumpTo({center: [LO, LA], zoom: Math.log2(sk * 360 * KX / 512)});
      this.tlo();
      $('.ob').setAttribute('transform', sr);
      this.klip.setAttribute('r', odk <= 0 ? 0 : r + (340 - r) * odk);
      $('.okr').setAttribute('r', r);
      $('.okr').style.fillOpacity = 1 - odk;
      this.tel.classList.toggle('ciagnie', odk < .5);
      $('.uchwyt').style.transform = `translate(${196.5 + r - 22}px, ${S.cy - 22}px)`;
      this.tag();
      this.pkt.forEach(([p, c]) => { c.setAttribute('cx', 196.5 + p.x * sk); c.setAttribute('cy', S.cy + p.y * sk); });
      this.wyb.forEach(([p, b]) => { b.style.transform = `translate(${196.5 + p.x * sk - 16}px, ${S.cy + p.y * sk - 16}px)`; });
    }
    tag() {
      const pod = S.GORA + (TEL.classList.contains('niski') ? 25 : 44);
      this.$('.minuty').style.transform = `translate(196.5px, ${Math.max(S.cy - this.r, pod - (this.dy || 0))}px)`;
    }
    get pkt() { return this._pkt || []; }
    get wyb() { return this._wyb || []; }
    anim(cel, ms, po) {
      cancelAnimationFrame(this.raf);
      this.wRuchu = true;
      if (spokoj) ms = 1;
      const a = {r: this.r, sk: this.sk, odk: this.odk}, t0 = performance.now();
      const krok = t => {
        const u = Math.min(1, Math.max(0, (t - t0) / ms)), e = 1 - (1 - u) ** 3;
        for (const k in cel) this[k] = a[k] + (cel[k] - a[k]) * e;
        this.rys();
        if (u < 1) this.raf = requestAnimationFrame(krok);
        else {
          this.wRuchu = false;
          if (po) po();
          else { this.srodkuj(); this.znaki(); }
        }
      };
      this.raf = requestAnimationFrame(krok);
    }
    szukanie() {
      if (this.petla) return;
      cancelAnimationFrame(this.raf);
      this.odk = 0;
      const sr = {...SRED}, mn = this.$('.minuty span');
      const na = m => {
        const h = Math.max(1, PROGI.findIndex(p => p >= m - .001)), p0 = PROGI[h - 1], p1 = PROGI[h], u = (m - p0) / (p1 - p0);
        const r0 = this.rp(p0), r1 = this.rp(p1), s0 = r0 / sr[p0], s1 = r1 / sr[p1];
        const t = PROGI.reduce((a, p) => Math.abs(p - m) < Math.abs(a - m) ? p : a) + ' min';
        this.r = r0 + (r1 - r0) * u;
        this.sk = s0 * (s1 / s0) ** u;
        if (mn.textContent !== t) {
          mn.textContent = t;
          if (!spokoj) mn.animate([{transform: 'scale(1)'}, {transform: 'scale(1.1)'}, {transform: 'scale(1)'}], 180);
        }
        this.rys();
      };
      if (spokoj) { na(st.prog); return; }
      this.petla = this.wRuchu = true;
      const ruchy = [[120, 1100, 250], [90, 750, 350], [30, 650, 200]], calosc = ruchy.reduce((a, [, ms, stop]) => a + ms + stop, 0), t0 = performance.now();
      const krok = now => {
        let t = Math.max(0, now - t0) % calosc, z = 30;
        for (const [cel, ms, stop] of ruchy) {
          if (t < ms + stop) {
            const u = Math.min(1, t / ms);
            na(z + (cel - z) * (u < .5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2));
            break;
          }
          t -= ms + stop;
          z = cel;
        }
        this.raf = requestAnimationFrame(krok);
      };
      krok(t0);
    }
    dosc() {
      if (!this.petla) return;
      cancelAnimationFrame(this.raf);
      this.petla = this.wRuchu = false;
    }
    doProgu() {
      const r = this.rp(st.prog);
      this.odk = 0;
      this.anim({r, sk: r / SRED[st.prog]}, 380, () => this.anim({odk: 1}, 620));
    }
    uchwyt() {
      const u = this.$('.uchwyt');
      let d = null;
      u.addEventListener('pointerdown', e => {
        e.preventDefault();
        u.classList.add('palcem');
        u.focus({preventScroll: true});
        u.setPointerCapture(e.pointerId);
        const b = this.tel.getBoundingClientRect();
        cancelAnimationFrame(this.raf);
        d = {x: e.clientX, r: this.r, k: b.width / this.tel.offsetWidth};
        this.odk = 0;
        this.wRuchu = true;
        this.rys();
      });
      u.addEventListener('pointermove', e => {
        if (!d) return;
        const chce = d.r + (e.clientX - d.x) / d.k, lo = this.rp(PROGI[0]), hi = this.rp(120);
        this.r = Math.max(lo, Math.min(hi, chce));
        const n = PROGI.reduce((a, m) => Math.abs(this.rp(m) - this.r) < Math.abs(this.rp(a) - this.r) ? m : a);
        const g = PROGI.findIndex(m => this.rp(m) >= this.r - .01), h = Math.max(1, g), p0 = PROGI[h - 1], p1 = PROGI[h];
        const u0 = (this.r - this.rp(p0)) / (this.rp(p1) - this.rp(p0)), s0 = this.rp(p0) / SRED[p0], s1 = this.rp(p1) / SRED[p1];
        this.sk = s0 * (s1 / s0) ** u0;
        const o = chce - this.r, luz = o > 0 ? S.W / 2 - 20 - hi : Math.min(20, lo - 28);
        if (o && !spokoj) this.r += luz * Math.tanh(o / luz);
        this.rys();
        if (n !== st.prog) { st.prog = n; dopasuj(); this.pokaz(); }
      });
      const koniec = () => { if (d) { d = null; this.doProgu(); } };
      u.addEventListener('pointerup', koniec);
      u.addEventListener('pointercancel', koniec);
      u.addEventListener('blur', () => u.classList.remove('palcem'));
      u.addEventListener('keydown', e => {
        u.classList.remove('palcem');
        const k = {ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1}[e.key];
        if (!k) return;
        e.preventDefault();
        ustawProg(PROGI[Math.max(0, Math.min(PROGI.length - 1, PROGI.indexOf(st.prog) + k))]);
      });
    }
    pokaz() {
      const $ = this.$, w = P.filter(widac);
      const czeka = st.stan === 'szuka' || st.stan === 'liczy';
      TEL.classList.toggle('bez', st.stan !== 'jest');
      TEL.classList.toggle('szukam', czeka);
      TEL.classList.toggle('nieznane', czeka && !st.gps);
      if (!czeka) this.dosc();
      const zapas = st.stan === 'jest' && !!st.zapas;
      if (TEL.classList.contains('zapas') !== zapas) { TEL.classList.toggle('zapas', zapas); skala(); }
      const g = $('.gps');
      g.className = 'gps' + (czeka ? ' szuka' : st.gps ? '' : ' brak');
      g.setAttribute('aria-label', s(czeka ? 'gpsSzuka' : st.gps ? 'gps' : 'gpsBrak'));
      if (st.stan !== 'jest') {
        const [t, o] = s('stan')[st.stan];
        this.info = null;
        $('.start').innerHTML = `<h2>${t}</h2><p>${o}</p>${czeka ? '' : `<button class="los" data-g="1">${s('ponow')}</button>`}`;
        if (czeka) this.szukanie();
        else this.rys();
        return;
      }
      const info = st.zapas ? `<h2>${s('stan')[st.zapas][0]}</h2><p>${s('stan')[st.zapas][1]} ${s('zapas')}</p><button data-g="1" aria-label="${s('ponow')}">${s('ponowKr')}</button>` : '';
      if (this.info !== info) $('.start').innerHTML = this.info = info;
      const mn = $('.minuty span'), nowe = st.prog + ' min';
      if (mn.textContent !== nowe) {
        mn.textContent = nowe;
        if (!spokoj) mn.animate([{transform: 'scale(1)'}, {transform: 'scale(1.1)'}, {transform: 'scale(1)'}], 180);
      }
      this.el.querySelectorAll('.pogoda button').forEach(b => b.setAttribute('aria-checked', b.dataset.w === st.pog));
      $('.uchwyt').setAttribute('aria-valuenow', st.prog);
      $('.uchwyt').setAttribute('aria-valuetext', s('do')(st.prog, miejsc(w.length)));
      this.el.querySelectorAll('.ob path').forEach(p => p.setAttribute('d', SCIEZKA[st.prog] || ''));
      $('.msg').textContent = s('msg0');
      $('.pkt').innerHTML = P.map(p => `<circle r="${widac(p) ? 2.6 : 1.6}" class="${widac(p) ? 'tak' : 'nie'}"/>`).join('');
      this._pkt = [...$('.pkt').children].map((c, i) => [P[i], c]);
      $('.wybrane').innerHTML = st.trzy.map(p => `<button data-p="${p.i}" aria-label="${esc(p.n)}">${svg(KAT[p.c][1])}</button>`).join('');
      this._wyb = [...$('.wybrane').children].map((b, i) => [st.trzy[i], b]);
      const stare = this.trzy || [];
      $('.trzy').innerHTML = st.trzy.map((p, i) => `<button class="karta${stare.includes(p) ? '' : ' nowy'}" data-p="${p.i}" style="--i:${i}" aria-label="${esc(p.n)}, ${esc(p.tk)}, ${p.m} ${s('minut')}"><span class="wn">${svg(KAT[p.c][1], 'duza')}<span class="cz"><b>${p.m}</b> min</span><b class="nz">${esc(p.k)}</b><span class="tg">${esc(p.tk)}</span></span></button>`).join('') || `<p class="pusto">${s(P.some(p => p.m <= 120) ? 'brakKart' : 'daleko')}</p>`;
      this.trzy = [...st.trzy];
      const po = !st.zostaly;
      TEL.classList.toggle('po', po);
      $('.podpowiedz').innerHTML = po ? `<p>${s('koniec')}</p><button class="los szukaj">${svg(LUPA)}<span>${s('posw')}</span></button>` : '';
      $('.kroki').innerHTML = po ? [[-1, 'poprz', LEWO], [1, 'nast', PRAWO]].map(([o, e, ik]) => `<button data-l="${st.nr + o}" aria-label="${s(e)}" title="${s('krok')(st.nr + 1, st.losowania.length)}" ${st.losowania[st.nr + o] ? '' : 'disabled'}>${svg(ik)}</button>`).join('') : '';
      $('.tyt span').textContent = s('trzy');
      $('.skad p').textContent = s(Math.hypot((LA - KRAKOW.latitude) * 111.2, (LO - KRAKOW.longitude) * KX) < 12 ? 'zKrakowa' : 'zMiejsca');
      $('.losowanie').innerHTML = !st.trzy.length || po ? '' : `<small>${s(st.zostaly === 2 ? 'dwa' : 'jeden')}</small><button class="los">${svg(LOS)}<span>${s('losuj')}</span></button>`;
      $('.trasy').innerHTML = naDzis.map((nr, i) => [TRASY[nr], nr, i]).map(([t, nr, i]) => `<button class="karta" data-r="${nr}" style="--i:${i % 3}" aria-label="${t[jez][0]}, ${t.km} km, ${s('ileDni')(t.dni.length)}"><span class="wn">${svg(t.ik, 'duza')}<span class="cz"><b>${t.km}</b> km</span><b class="nz">${t.sk[+(jez === 'en')]}</b><span class="tg">${s('ileDni')(t.dni.length)}</span></span></button>`).join('');
      this.kategorie(w);
      this.rys();
      if (!this.wRuchu) this.znaki();
    }
    kategorie(w) {
      const g = Object.entries(KAT).sort(([a], [b]) => kat(a).localeCompare(kat(b), jez)).map(([id, k]) => ({id, k, l: w.filter(p => p.c === id).sort((a, b) => sezon(b) - sezon(a) || a.m - b.m)}));
      this.$('.kategorie').innerHTML = g.map(({id, k, l}) => {
        const o = st.kat === id && l.length;
        return `<div class="kat${o ? ' otw' : ''}${l.length ? '' : ' zero'}"><button data-k="${id}" aria-expanded="${!!o}" ${l.length ? '' : 'disabled'}>${svg(k[1])}<span class="n">${kat(id)}</span><span class="il">${l.length ? l.length : s('brak')}</span>${l.length ? svg(V, 'v') : ''}</button>${o ? `<ul>${l.map(p => poz(p)).join('')}</ul>` : ''}</div>`;
      }).join('');
    }
    otworz(html, klasa, etykieta) {
      const a = this.$('.arkusz');
      this.wroc = document.activeElement;
      this.powrot = null;
      a.className = 'arkusz ' + klasa;
      a.setAttribute('aria-label', etykieta);
      a.innerHTML = `<div class="chwyt2"><i></i></div><button class="zam" aria-label="${s('zamknij')}"><span>${svg(X)}</span></button>` + html;
      a.style.transform = a.style.animation = '';
      this.ciagnij(a);
      a.hidden = this.$('.cien').hidden = false;
      this.$('.przewin').inert = true;
      a.querySelector('.zam').focus({preventScroll: true});
    }
    ciagnij(a) {
      const u = a.querySelector('.chwyt2');
      let y = null, dy = 0;
      u.addEventListener('pointerdown', e => { y = e.clientY; dy = 0; u.setPointerCapture(e.pointerId); });
      u.addEventListener('pointermove', e => { if (y !== null) { dy = Math.max(0, e.clientY - y); a.style.transform = `translateY(${dy}px)`; } });
      const koniec = () => { if (y === null) return; y = null; if (dy > 90) this.zamknij(); else a.style.transform = ''; };
      u.addEventListener('pointerup', koniec);
      u.addEventListener('pointercancel', koniec);
    }
    zamknij() {
      if (this.$('.arkusz').hidden) return;
      if (this.powrot) return this.powrot();
      this.$('.arkusz').hidden = this.$('.cien').hidden = true;
      this.$('.przewin').inert = false;
      if (this.wroc && this.wroc.isConnected) this.wroc.focus({preventScroll: true});
    }
    trasa(nr) {
      const t = TRASY[nr], [n, o, dla, ...start] = t[jez];
      this.otworz(`<p class="a-t">${svg(t.ik)}${o}</p><h2>${n}</h2><p class="a-cz">${s('razem')(t.km, t.dni.length)}</p><p class="a-o">${dla}</p>
        ${t.dni.map((d, i) => `<h3>${s(i ? 'nd' : t.dni[1] ? 'sob' : 'dowolny')} <small>${start[i]}</small></h3><ul>${d.map(([g, i]) => poz(P[i], s(g) ? `<em>${s(g)}</em>` : `<b>${g}</b>`)).join('')}</ul>`).join('')}`, 't', `${s('trasa')}, ${n}`);
      this.nr = nr;
      this.$('.arkusz').scrollTop = 0;
    }
    zTrasy(p) {
      const w = this.wroc, nr = this.nr, gora = this.$('.arkusz').scrollTop;
      this.miejsce(p, this.odcinek(p));
      this.wroc = w;
      this.powrot = () => {
        this.trasa(nr);
        this.wroc = w;
        this.$('.arkusz').style.animation = 'none';
        this.$('.arkusz').scrollTop = gora;
      };
    }
    odcinek(p) {
      let przed = null, od = null;
      for (const [d, dzien] of TRASY[this.nr].dni.entries()) for (const [j, [g, i, m]] of dzien.entries()) {
        if (d && !j && !TRASY[this.nr].nocleg) przed = null;
        if (g !== 'lub') { od = przed; przed = i; }
        if (i !== p.i) continue;
        const ile = m && godz(m);
        return od === null ? s('odKrakowa')(ile) : s(d && (!j || (j === 1 && g === 'lub')) ? 'odSoboty' : 'odPunktu')(ile, esc(P[od].n));
      }
    }
    miejsce(p, dojazd) {
      const f = prognoza && prognoza[blisko(p)];
      this.otworz(`<p class="a-t">${svg(KAT[p.c][1])}${esc(p.t)}</p><h2>${esc(p.n)}</h2>
        <p class="a-cz">${dojazd || `<b>${godz(p.m)}</b> ${s('autem')}`}</p>
        <p class="a-o">${esc(p.o)}</p>${p.g ? `<p class="a-o a-g">${s('godziny')}</p>` : ''}
        <dl>${p.kr ? `<div><dt>${s('kraj')}</dt><dd>${s('kraje')[p.kr]}</dd></div><div><dt>${s('zabierz')}</dt><dd>${s('bierz')[p.kr]}</dd></div><div><dt>${s('winieta')}</dt><dd>${s('gdzieWin')}</dd></div>` : ''}${p.s ? `<div><dt>${s(termin(p) ? 'kiedy' : 'sezon')}</dt><dd>${okresy(p).map(([a, b]) => s('okres')(a, b)).join(',<br>')}</dd></div>` : ''}<div><dt>${s('naMiejscu')}</dt><dd>${p.d}</dd></div><div><dt>${s('dobre')}</dt><dd>${p.w.map(x => s('w')[x]).join(', ')}</dd></div>${f ? `<div><dt>${s('wOkolicy')(NIEDZ)}</dt><dd>${f.t}°C, ${s('aura')[f.slowo]}</dd></div>` : ''}</dl>
        <div class="a-b"><a class="glowny" target="_blank" rel="noopener" href="${IOS ? `https://maps.apple.com/?daddr=${p.la},${p.lo}&dirflg=d` : `https://www.google.com/maps/dir/?api=1&destination=${p.la},${p.lo}&travelmode=driving`}">${s('nawiguj')}</a><div class="a-r">${p.u ? `<a target="_blank" rel="noopener" href="${esc(p.u)}">${s('strona')}${svg(DROGA)}</a><button class="kolo" data-udo="${p.i}" aria-label="${s('udo')}">${svg(UDO)}</button>` : `<button data-udo="${p.i}"><span>${s('udo')}</span>${svg(UDO)}</button>`}</div><p class="ukryte" role="status"></p></div>`, 'm', p.n);
    }
    wyszukaj(q = '', az = false) {
      this.q = q;
      this.az = az;
      if (!az) this.azGora = 0;
      this.otworz(`<h2>${s('posw')}</h2><label class="pole">${svg(LUPA)}<input type="search" autocomplete="off" placeholder="${s('np')}" aria-label="${s('posw')}"><button class="czysc" aria-label="${s('czysc')}" hidden><span>${svg(X)}</span></button></label>
        <div class="wyniki" aria-live="polite"></div>`, 's szuk', s('wyszukiwarka'));
      this.$('.arkusz input').value = q;
      this.wyniki();
    }
    trafienia(q, pula) {
      const slowa = q.split(/[\s-]+/).filter(Boolean), traf = s => { const a = s.split(/[\s-]+/); return slowa.every(x => a.some(y => y.startsWith(x))); };
      const kats = q.length < 3 ? [] : Object.keys(KAT).filter(id => traf(bez(kat(id))));
      return {kats, traf, l: pula.filter(p => kats.includes(p.c) || traf(p.tag) || traf(p.naz) || traf(p.pl) || (p.kr && traf(p.kraj)) || (p.rodz === 'termy' && traf(jez === 'en' ? 'hot springs' : 'gorace zrodla')))};
    }
    wyniki() {
      const q = bez(this.q.trim()), pula = P.filter(p => wZasiegu(p, 120));
      let h = '';
      const a = this.$('.arkusz'), lista = this.az && q.length < 2;
      this.$('.czysc').hidden = q.length < 2;
      this.$('.wyniki').setAttribute('aria-live', q.length < 2 ? 'off' : 'polite');
      a.classList.toggle('az', lista);
      a.classList.toggle('cofa', this.az);
      if (this.az && !this.$('.wstecz')) this.$('.zam').insertAdjacentHTML('beforebegin', WSTECZ());
      if (!this.az && this.$('.wstecz')) this.$('.wstecz').remove();
      if (lista) return this.alfabet(pula);
      if (q.length < 2) return this.tagiNaStart(pula);
      if (q.length >= 2) {
        const {kats, traf, l} = this.trafienia(q, pula);
        const tagi = [...new Set(pula.filter(p => traf(p.tag)).map(p => p.t))].sort((a, b) => a.localeCompare(b, jez));
        l.sort((a, b) => a.m - b.m);
        const pod = [...kats.map(id => [kat(id), pula.filter(p => p.c === id).length]), ...tagi.map(t => [t, pula.filter(p => p.t === t).length])].filter(([, n]) => n);
        h = (pod.length ? `<div class="tagi">${pod.map(([t, n]) => `<button data-t="${esc(t)}">${esc(t)} <small>${n}</small></button>`).join('')}</div>` : '')
          + (l.length ? `<p class="ile">${s('ile')(miejsc(l.length), 120)}</p><ul>${l.map(p => poz(p)).join('')}</ul>` : `<p class="pusto">${s('nic')(120)}</p>`);
      }
      this.$('.wyniki').innerHTML = h;
    }
    tagiNaStart(pula) {
      const w = this.$('.wyniki'), a = this.$('.arkusz'), ile = new Map(), teraz = new Map(), kolej = [], reszta = [];
      pula.forEach(p => { if (!ile.has(p.t)) { const l = pula.filter(x => x.t === p.t), n = l.filter(naTeraz).length; ile.set(p.t, this.trafienia(bez(p.t), pula).l.length); teraz.set(p.t, n * 2 >= l.length ? n : 0); } });
      const wg = Object.keys(KAT).map(id => [...new Set(pula.filter(p => p.c === id).map(p => p.t))].sort((x, y) => teraz.get(y) - teraz.get(x) || ile.get(y) - ile.get(x) || x.localeCompare(y, jez)));
      const miej = t => { for (const l of wg) { const i = l.indexOf(jez === 'en' ? TAGI[t] : t); if (i >= 0) return [l, i]; } };
      for (const [id, t] of [['zak', 'Galerie handlowe'], ['rod'], ['akt', 'Browary'], ['nat', 'Escape roomy']]) {
        const z = kat(id), l = pula.filter(p => p.c === id), m = t && miej(t);
        if (m) m[0].splice(m[1], 1);
        if (!l.length) continue;
        if (m && id !== 'zak') m[0].splice(m[1], 0, z);
        else wg[Object.keys(KAT).indexOf(id)].unshift(z);
        ile.set(z, this.trafienia(bez(z), pula).l.length);
        teraz.set(z, l.filter(naTeraz).length);
      }
      for (let i = 0; wg.some(l => l[i]); i++) wg.forEach(l => { const t = l[i], k = teraz.get(t) ? kolej : reszta; if (t && !k.includes(t)) k.push(t); });
      kolej.push(...reszta);
      const pewne = [...['akt', 'nat', 'rod', 'zak'].map(kat), ...(jez === 'pl' ? ['Zoo'] : [])];
      kolej.sort((x, y) => pewne.includes(y) - pewne.includes(x));
      const kraje = Object.keys(FLAGI).map(k => [k, s('kraje')[k], pula.filter(p => p.kr === k).length]).filter(([, , n]) => n).map(([k, t, n]) => `<button data-t="${esc(t)}">${flaga(k)}${esc(t)} <small>${n}</small></button>`).join('');
      w.innerHTML = '';
      a.scrollTop = 0;
      for (let n = Math.min(kolej.length, 48); n > 0; n--) {
        w.innerHTML = `<p class="ile">${s('wybierz')}</p>${kraje && `<div class="tagi">${kraje}</div>`}<div class="tagi">${kolej.slice(0, n).sort((x, y) => x.localeCompare(y, jez)).map(t => `<button data-t="${esc(t)}">${esc(t)} <small>${ile.get(t)}</small></button>`).join('')}</div><button class="wszystkie">${s('pokazWsz')}</button>`;
        if (n <= 6 || a.scrollHeight <= a.clientHeight + 1) break;
      }
    }
    alfabet(pula) {
      const ile = new Map(), g = new Map(), w = this.$('.wyniki');
      pula.forEach(p => { if (!ile.has(p.t)) ile.set(p.t, [this.trafienia(bez(p.t), pula).l.length, kat(p.c)]); });
      const wiersz = (n, pod, l) => `<li><button data-t="${esc(n)}"><span>${esc(n)}<small>${esc(pod)}</small></span><em>${miejsc(l)}</em></button></li>`;
      const l = [...Object.keys(KAT).map(id => [kat(id), this.trafienia(bez(kat(id)), pula).l.length]).filter(([, n]) => n).map(([n, i]) => [n, wiersz(n, s('glowna'), i)]),
        ...[...ile].map(([t, [i, k]]) => [t, wiersz(t, k, i)]), ...pula.map(p => [p.n, poz(p)])].sort((x, y) => x[0].localeCompare(y[0], jez));
      l.forEach(([n, h]) => { const c = bez(n)[0].toUpperCase(), z = /[A-Z]/.test(c) ? c : '#'; g.set(z, (g.get(z) || '') + h); });
      const lit = [...g.keys()].sort((x, y) => (x === '#') - (y === '#') || (x < y ? -1 : 1));
      w.innerHTML = `<div class="litery" role="group" aria-label="${s('litery')}">${lit.map(z => `<button data-lit="${z}" aria-label="${s('doLit')(z)}">${z}</button>`).join('')}</div><div class="az-l">${lit.map(z => `<section data-z="${z}"><h3 tabindex="-1"${z === '#' ? ` aria-label="${s('cyfry')}"` : ''}>${z}</h3><ul>${g.get(z)}</ul></section>`).join('')}</div>`;
      const lista = w.querySelector('.az-l'), szyna = w.querySelector('.litery');
      lista.scrollTop = this.azGora;
      lista.addEventListener('scroll', () => { this.azGora = lista.scrollTop; }, {passive: true});
      let ost = '';
      const tu = e => { const b = szyna.getRootNode().elementFromPoint(e.clientX, e.clientY); if (b && b.dataset && b.dataset.lit) this.doLitery(ost = b.dataset.lit); };
      szyna.addEventListener('pointerdown', e => { szyna.setPointerCapture(e.pointerId); tu(e); });
      szyna.addEventListener('pointermove', e => { if (szyna.hasPointerCapture(e.pointerId)) tu(e); });
      szyna.addEventListener('click', e => {
        const z = e.detail && ost || e.target.dataset.lit;
        if (!z) return;
        e.stopPropagation();
        ost = '';
        this.doLitery(z);
        lista.querySelector(`[data-z="${z}"] h3`).focus({preventScroll: true});
      });
    }
    doLitery(z) {
      const l = this.$('.az-l');
      l.scrollTop = l.querySelector(`[data-z="${z}"]`).offsetTop;
    }
    zSzukania(p) {
      const w = this.wroc, z = {q: this.q, az: this.az, gora: this.$('.arkusz').scrollTop, w};
      this.miejsce(p);
      this.wroc = w;
      this.powrot = () => this.doSzukania(z);
    }
    doSzukania({q, az, gora, w}) {
      this.wyszukaj(q, az);
      this.wroc = w;
      const a = this.$('.arkusz');
      a.style.animation = 'none';
      a.scrollTop = gora;
    }
    wstecz() {
      if (this.q.trim().length < 2) this.az = false;
      this.q = this.$('.arkusz input').value = '';
      this.wyniki();
      this.$('.zam').focus({preventScroll: true});
    }
    ustawienia() {
      this.otworz(`<h2>${s('ustaw')}</h2><p class="ile">${s('wIos')}</p><div class="wiersze">
        <button data-u="jezyk"><span>${s('jezyk')}</span><b>${s('polski')}</b></button>
        <button data-u="wyglad"><span>${s('wyglad')}</span><b>${s(wymus || wyglad)}</b></button>
        <div><span>${s('dostep')}</span><em>${s(st.gps ? 'podczas' : 'bezDostepu')}</em></div>
        <button data-u="ios"><strong>${s('otworz')}</strong>${svg(PRAWO)}</button></div><p class="ile uwaga" aria-live="polite"></p>`, 's u', s('ustaw'));
    }
    async udostepnij(p, b) {
      const url = `https://www.google.com/maps/search/?api=1&query=${p.la},${p.lo}`;
      if (navigator.share) return navigator.share({title: p.n, text: `${p.n}. ${p.o}`, url}).catch(() => {});
      try { await navigator.clipboard.writeText(`${p.n}\n${url}`); } catch (e) { return; }
      const n = b.querySelector('span'), ust = (ik, t) => { b.querySelector('.ik').outerHTML = svg(ik); if (n) n.textContent = t; else b.setAttribute('aria-label', t); };
      ust(PTAK, s('skop'));
      b.closest('.a-b').querySelector('[role=status]').textContent = s('skop');
      clearTimeout(b.czas);
      b.czas = setTimeout(() => { ust(UDO, s('udo')); }, 2000);
    }
    klik(e) {
      const b = e.target.closest('button, .cien');
      if (!b || b.matches('.uchwyt')) return;
      const d = b.dataset;
      if (d.r) this.trasa(+d.r);
      else if (b.matches('.wstecz')) this.wstecz();
      else if (d.udo) this.udostepnij(P[d.udo], b);
      else if (b.matches('.cien, .zam')) this.zamknij();
      else if (b.matches('.wszystkie')) { this.az = true; this.azGora = 0; this.wyniki(); this.$('.wstecz').focus({preventScroll: true}); }
      else if (b.matches('.czysc')) { this.q = this.$('input').value = ''; this.wyniki(); this.$(this.pisze ? 'input' : '.zam').focus({preventScroll: true}); }
      else if (b.matches('.logo')) this.odNowa();
      else if (b.matches('.szukaj')) this.wyszukaj();
      else if (b.matches('.ustaw')) this.ustawienia();
      else if (b.matches('.gps') || d.g) znajdz();
      else if (d.u === 'ios') this.$('.uwaga').textContent = s('otworzOpis');
      else if (d.u) {
        if (d.u === 'jezyk') { jez = jez === 'pl' ? 'en' : 'pl'; pamiec('outgo-jezyk', jez); history.replaceState(null, '', STRONA[jez] + location.search); napisy(); this.teksty(); this.trzy = [...st.trzy]; this.pokaz(); }
        else { if (wymus) wyglad = wymus; wymus = null; wyglad = {auto: 'light', light: 'dark', dark: 'auto'}[wyglad]; pamiec('outgo-wyglad', wyglad); motyw(); }
        const w = this.wroc;
        this.ustawienia();
        this.wroc = w;
        this.$('.arkusz').style.animation = 'none';
        this.$(`[data-u="${d.u}"]`).focus({preventScroll: true});
      }
      else if (d.w) { st.pog = d.w; dopasuj(); this.pokaz(); }
      else if (d.q) this.obok(this.grupy[d.q]);
      else if (d.p && b.closest('.arkusz.t')) this.zTrasy(P[d.p]);
      else if (d.p && b.closest('.arkusz.szuk')) this.zSzukania(P[d.p]);
      else if (d.p) this.miejsce(P[d.p]);
      else if (d.k) { st.kat = st.kat === d.k ? null : d.k; this.kategorie(P.filter(widac)); this.$(`[data-k="${d.k}"]`).focus({preventScroll: true}); }
      else if (d.t) { this.pisze = false; this.q = d.t; this.$('input').value = d.t; this.wyniki(); this.$('.arkusz').scrollTop = 0; }
      else if (b.matches('.los') && st.zostaly) { this.losujInne(); this.pokaz(); this.$('.los').focus({preventScroll: true}); }
      else if (d.l) { this.doLosowania(+d.l); (this.$(`.kroki [aria-label="${b.getAttribute('aria-label')}"]:not(:disabled)`) || this.$('.kroki button:not(:disabled)')).focus({preventScroll: true}); }
    }
  }
  const dopisek = p => {
    if (!p.s || (sezon(p) && !termin(p))) return '';
    const o = okresy(p), m = o.map(x => x[0]).sort((a, b) => (a - MIES + 12) % 12 - (b - MIES + 12) % 12)[0];
    return termin(p) ? s('impreza')(...o[0]) : s('sezonOd')(m);
  };
  const WSTECZ = () => `<button class="zam wstecz" aria-label="${s('wroc')}"><span>${svg(LEWO)}</span></button>`;
  const FLAGI = {
    cz: '<path fill="#fff" d="M0 0h21v7H0z"/><path fill="#d7141a" d="M0 7h21v7H0z"/><path fill="#11457e" d="m0 0 10.500 7L0 14z"/>',
    sk: '<path fill="#fff" d="M0 0h21v4.670H0z"/><path fill="#0b4ea2" d="M0 4.670h21v4.660H0z"/><path fill="#ee1c25" d="M0 9.330h21V14H0z"/><path fill="#ee1c25" stroke="#fff" stroke-width=".8" d="M3 3h7v4.300c0 2-1.300 3.200-3.500 4.200C4.300 10.500 3 9.300 3 7.300z"/><path fill="#0b4ea2" d="M4 8.600c.7-.8 1.600-.8 2.500 0 .9-.8 1.800-.8 2.500 0-.5.9-1.300 1.600-2.500 2.200C5.300 10.200 4.500 9.500 4 8.600z"/><path fill="none" stroke="#fff" stroke-width=".9" d="M6.500 4v4.600M5.300 5.300h2.400M4.800 6.700h3.400"/>'
  };
  const flaga = k => `<svg class="flaga" viewBox="0 0 21 14" aria-hidden="true">${FLAGI[k]}</svg>`;
  const poz = (p, g) => `<li><button data-p="${p.i}"><span>${esc(p.n)}<small>${esc(p.tk)}</small>${dopisek(p) ? `<small class="sez">${dopisek(p)}</small>` : ''}</span>${g || `<b>${p.m} min</b>`}</button></li>`;
  function ustawProg(m) {
    if (m === st.prog) return;
    st.prog = m;
    dopasuj();
    ekran.pokaz();
    ekran.doProgu();
  }
  async function pogoda() {
    STACJE[0] = [+LA.toFixed(2), +LO.toFixed(2)];
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${STACJE.map(s => s[0])}&longitude=${STACJE.map(s => s[1])}&daily=weather_code,temperature_2m_max,precipitation_probability_max,snowfall_sum&timezone=Europe%2FWarsaw&forecast_days=7`;
    const j = await fetch(u, {signal: AbortSignal.timeout(4000)}).then(r => { if (!r.ok) throw 0; return r.json(); });
    prognoza = j.map(({daily: d}) => {
      const i = d.time.indexOf(iso(sobota)), kod = d.weather_code[i], op = d.precipitation_probability_max[i], sn = d.snowfall_sum[i];
      const slowo = kod >= 95 ? 'burze' : op < 40 ? 'sucho' : sn > .5 ? 'snieg' : op < 60 ? 'mozliwy' : 'deszcz';
      return {t: Math.round(d.temperature_2m_max[i]), kod, slowo};
    });
  }
  const KRAKOW = {latitude: 50.0614, longitude: 19.9372};
  let proba = 0, bieg = 0, kiedy = 0;
  const pozycja = opcje => new Promise((ok, nie) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(q => ok(q.coords), nie, opcje) : nie({code: 1}));
  const PROBA = (new URLSearchParams(location.search).get('start') || '').split(',').map(Number);
  async function policz(c) {
    const nr = ++bieg, stan = x => { if (nr !== bieg) return; st.stan = x; ekran.pokaz(); };
    ustawStart(c.latitude, c.longitude);
    st.widok = {};
    stan('liczy');
    try {
      await Promise.all([dojazdy(() => nr === bieg), pogoda().catch(() => { prognoza = null; })]);
    } catch (e) {
      stan('blad');
      return;
    }
    if (nr !== bieg) return;
    dopasuj();
    const {r, sk} = ekran;
    stan('jest');
    Object.assign(ekran, {r, sk});
    ekran.doProgu();
  }
  function bezLokalizacji(powod) {
    const jest = st.stan === 'jest', moja = jest && !st.zapas;
    st.gps = false;
    kiedy = Date.now();
    if (moja && powod === 'brak') { ekran.pokaz(); return; }
    st.zapas = powod;
    if (jest && !moja) ekran.pokaz();
    else if (st.stan !== 'liczy') policz(KRAKOW);
  }
  async function znajdz(cicho) {
    const nr = ++proba;
    if (!cicho) ekran.$('.gps').classList.add('szuka');
    if (st.stan !== 'jest') { bieg++; st.stan = 'szuka'; ekran.pokaz(); }
    const czekaj = setTimeout(() => { if (nr === proba && st.stan === 'szuka') bezLokalizacji('brak'); }, 6000);
    let c;
    try {
      if (PROBA.length === 2 && PROBA.every(x => x)) c = {latitude: PROBA[0], longitude: PROBA[1]};
      else c = await pozycja({enableHighAccuracy: true, timeout: 12000, maximumAge: 60000}).catch(e => e.code === 1 ? Promise.reject(e) : pozycja({enableHighAccuracy: false, timeout: 10000, maximumAge: 300000}));
    } catch (e) {
      clearTimeout(czekaj);
      if (nr === proba) bezLokalizacji(e.code === 1 ? 'odmowa' : 'brak');
      return;
    }
    clearTimeout(czekaj);
    if (nr !== proba) return;
    st.gps = true;
    st.zapas = '';
    kiedy = Date.now();
    if (st.stan === 'jest' && Math.hypot((c.latitude - LA) * 111.2, (c.longitude - LO) * KX) < .5) { ekran.pokaz(); return; }
    policz(c);
  }
  const skala = () => {
    const w = KOD.clientWidth, h = KOD.clientHeight, tel = DOTYK || w < 480;
    document.body.classList.toggle('phone', tel);
    const k = tel ? w / S.W : Math.min(1, (h - 48) / 852);
    S.k = k;
    S.H = tel ? Math.round(h / k) : 852;
    const niski = S.H < 640 || (S.H < 760 && TEL.classList.contains('duzy-tekst')), pasek = tel ? 42 : 0;
    TEL.classList.toggle('niski', niski);
    S.wys = Math.max(316 - pasek, S.H - Math.min(447, Math.round(S.H * .525)));
    S.min = (niski ? 227 : 247) - pasek;
    S.GORA = 104 - pasek;
    S.duzy = 62 - pasek;
    KOD.style.setProperty('--k', k);
    KOD.style.setProperty('--h', S.H + 'px');
    if (ekran) { if (ekran.map) ekran.map.resize(); if (ekran.mapaTla) ekran.mapaTla.resize(); ekran.naStopien(ekran.stopien, false); ekran.srodkuj(); }
  };
  const tekst = () => {
    const p = document.createElement('span');
    p.style.cssText = 'font:-apple-system-body;position:absolute';
    document.body.append(p);
    const px = IOS ? parseFloat(getComputedStyle(p).fontSize) : 17;
    p.remove();
    const ts = Math.max(.9, Math.min(1.6, px / 17));
    KOD.style.setProperty('--ts', ts);
    TEL.classList.toggle('duzy-tekst', ts > 1.15);
  };
  const ciemny = matchMedia('(prefers-color-scheme: dark)');
  let wymus = new URLSearchParams(location.search).get('theme');
  let wyglad = ['light', 'dark'].includes(pamiec('outgo-wyglad')) ? pamiec('outgo-wyglad') : 'auto';
  const motyw = () => {
    const t = wymus || (wyglad === 'auto' ? ciemny.matches ? 'dark' : 'light' : wyglad);
    if (KOD.dataset.theme === t && ekran) return;
    KOD.dataset.theme = t;
    if (ekran) for (const m of [ekran.map, ekran.mapaTla]) if (m) m.setStyle(stylMapy(MAPA[t]));
  };
  tekst();
  skala();
  motyw();
  ciemny.addEventListener('change', motyw);
  ekran = new Ekran();
  ekran.pokaz();
  ekran.naStopien(1, false);
  addEventListener('resize', skala);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    tekst();
    skala();
    if (st.stan !== 'szuka' && st.stan !== 'liczy' && Date.now() - kiedy > 60000) znajdz(true);
  });
  znajdz();
})();
