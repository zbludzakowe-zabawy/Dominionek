# Symulacje balansu kart

Narzędzie: `scripts/balance.ts` (partie trudnych botów, bez UI). Uruchamianie przez `vite-node`:

```bash
B="node_modules/.bin/vite-node scripts/balance.ts --"
$B bm keep 2000 0          # każda karta pakietu: „X + pieniądze” kontra same pieniądze (1–4 egzemplarze X)
$B vs siren:1 forgemaster:1 1500   # pojedynek dwóch planów
$B vs "E:inn/forgemaster/hedgewitch" "" 600   # plan silnika (wioska/dobieranie/palenie[/pokrycie]) kontra pieniądze
$B pick keep 80 1          # jak często trudny bot wybiera kartę, gdy leży w Królestwie (dopisz --silnik, by liczył też silniki)
$B planner keep 60 20      # trudny bot z planami silnika kontra bez nich
```

Plan: `""` = same pieniądze (Srebro/Złoto/punkty), `"a:1+b:2"` = karty z planu i liczba egzemplarzy,
`"E:wioska/dobieranie/palenie/pokrycie"` = silnik (`Plan.engine` w `bot.ts`).

## Trzy miary (używać razem)

1. **X + pieniądze kontra same pieniądze** (`bm`). 50% = karta mniej więcej tyle warta co Srebro/Złoto za tę cenę.
   Odniesienie z Twierdzy: Mistrz Kuźni (+3 karty, 4) ≈ 70%, Tkaczka Uroków ≈ 90%.
2. **Pojedynki** (`vs`) – karty o podobnej roli i koszcie przeciw sobie, ataki przeciw kartom dobierania, obrona przeciw atakom.
3. **Wybór przez trudnego bota** (`pick`) – 240 losowych Królestw (3 ziarna × 80). Karta wybierana w >50% Królestw
   jest podejrzanie mocna; 0% przy kartach do kombinacji nic nie znaczy (patrz niżej).

## Dobre praktyki

- **Luz = 0 w teście `bm`.** Kartę X kupujemy tylko przy monetach równych jej kosztowi. Inaczej tania karta zastępuje Srebro
  przy 3–5 monetach i wychodzi gorzej, niż jest (Runa Ochronna: 49% przy luzie 0, 35% przy kupowaniu zamiast Srebra).
- **2000 gier na pomiar** (błąd ok. ±2 pkt proc.), gracze na zmianę zaczynają (robi to `match`). 600 gier wystarczy do
  zgrubnego porównania (±4 pkt).
- Czas: ok. 0,7 ms na partię; pełna tabela `bm` pakietu (25 kart × 4 × 2000) to ok. 2 min – puszczać w tle
  i dzielić na części, a niezależne pomiary uruchamiać równolegle (`&` + `wait`).
- **Boty nie umieją dobrze grać silnikiem** (wioski + dobieranie). Wioski, Róg Echa, Trubadur itp. wychodzą w symulacjach
  martwe – to ograniczenie botów, nie dowód, że karta jest słaba. Oceniać je rozumowaniem i porównaniem z podobnymi kartami.
- Ataki i obronę sprawdzać pojedynkami (np. „Runa + Kuźnia” kontra „Tkaczka”), nie samym testem `bm`
  (w `bm` przeciwnik nie atakuje).
- Kart punktowych zależnych od talii (Dziki Sad) symulacja nie oceni – policzyć ręcznie, ile PZ dają w typowej talii
  w porównaniu z Dworem (3 PZ za 5).
- Po zmianie karty powtórzyć jej wiersz `bm` i pojedynki z kartami, z którymi rywalizuje.
- Skrypty tymczasowe trzymać w katalogu roboczym sesji (scratchpad), nie w `src/` – albo dopisać tryb do `scripts/balance.ts`.

## Silnik w botach (eksperyment, 30.11)

`Plan.engine` (`bot.ts`, `engineBuy`): na start karta palenia, potem dobieranie i wioski, aż tura dobiera część talii
(`cover`, domyślnie 0,6), a pieniędzy w talii jest ≥ 8; w trybie silnika bot śmielej pali Grosze (do 8. tury).
Wyniki kontra same pieniądze (600 gier): Karczma/Mistrz Kuźni/Zielarka 48%, Karczma/Sala Rady/Zielarka 49%,
Trubadur/Sala Rady/Zielarka 47%, Karczma/Tkaczka/Zielarka 83%; „pieniądze + Mistrz Kuźni” – 72%.
W 120 losowych Królestwach planista ani razu nie wybrał silnika, dlatego w grze `makePlan` ich nie sprawdza
(`withEngines = false`). Możliwe przyczyny: słabość zakupów silnika albo karty (mocne pieniądze, brak tanich +zakupów).

## Wyniki: Twierdza na Rozstajach (30.11, przed zmianami kart)

`bm`, luz 0, 2000 gier (1/2/3/4 egzemplarze):

| karta | % | | karta | % |
|---|---|---|---|---|
| Tkaczka Uroków | 87 90 90 90 | | Poborca Dziesięciny | 59 55 53 52 |
| Syrena | 69 74 75 74 | | Skryptorium | 54 57 59 60 |
| Mistrz Kuźni | 71 71 69 67 | | Wielki Bazar | 53 58 60 61 |
| Sala Rady | 71 70 67 66 | | Rzezimieszek | 58 56 55 54 |
| Wieża Mędrca | 68 71 70 70 | | Huta | 59 55 51 49 |
| Herszt Bandytów | 63 67 66 65 | | Najemny Strażnik | 54 53 52 52 |
| Mistrz Rzemiosła | 50 50 50 50 | | Pielgrzym | 53 54 53 53 |
| Runa / Gnom / Zielarka | 45–49 | | Zwiadowca / Herold | 39–43 |
| Druciarz | 43 27 17 9 | | Karczma / Latarnik / Trubadur | 17–33 |
| Róg Echa | 15 7 4 4 | | | |

Wybór przez trudnego bota: Tkaczka 96%, Syrena 57%, Mistrz Kuźni 52%, Sala Rady 32%, Wieża Mędrca 31%, reszta ≤14%.
Pojedynki: Tkaczka×2 kontra Syrena 86%, kontra Sala Rady 90%, kontra Rzezimieszek 93%; Runy nie bronią przed Tkaczką
(Kuźnia kontra Tkaczka 27%, z 1–2 Runami 27%).

## Zmiany w Twierdzy (1.12) i wyniki po nich

Zmiany: Tkaczka Uroków 5 → 6 monet, Syrena 4 → 5, Trubadur +1 → +2 monety, Przydrożna Karczma +1 zakup,
Dziki Sad 1 PZ za 3 Akcje (było 4). Odrzucone warianty: Tkaczka z +1 kartą lub bez bonusu (Urok i tak daje 72–86%),
Syrena „odrzuć do 4” albo +1 moneta (spada do poziomu Najemnego Strażnika), Karczma +2 karty (lepsza od Skryptorium),
Mistrz Kuźni z +1 zakupem (wzmacnia głównie grę na pieniądze).

- Tkaczka (6): 2 Tkaczki kontra same pieniądze 81% (było 94%), kontra „Kuźnia + pieniądze” 62% (było 88%).
  W teście `bm` z luzem 0 karty za 6 wychodzą 50%, bo bot kupuje je tylko przy dokładnie 6 monetach zamiast Złota –
  dla kart za 6 patrzeć na pojedynki.
- Syrena (5): `bm` 66–71%, kontra Kuźnia 34% – na poziomie Herszta Bandytów.
- Trubadur: `bm` 52–55%; silniki z Trubadurem kontra same pieniądze 49–63% (było 46–47%).
- Wybór przez trudnego bota (240 Królestw): Tkaczka 71% (było 96%), Mistrz Kuźni 70%, Trubadur 47% (było 0%),
  Sala Rady 40%, Wieża Mędrca 37%, Syrena 30% (było 57%); plan silnika wybrany w 4 z 240 Królestw.

## Wyniki: Skarbiec Smoka (03.12, po przeglądzie kart ze szmaragdami)

`bm`, luz 0, 2000 gier (1/2/3/4 egzemplarze); karty za 6–7 – `vs` kontra same pieniądze, 1500 gier:

| karta | % | | karta | % |
|---|---|---|---|---|
| Smoczątko (5) | 84 88 87 87 | | Danina (4) | 66 66 64 62 |
| Smocza Mama (5) | 77 86 87 87 | | Pradawna Moneta (5) | 57 61 63 64 |
| Szlifierz (4) | 77 79 81 80 | | Rachmistrz (2) | 55 56 55 55 |
| Skrytka (5) | 78 80 80 80 | | Szczur (2) / Klucz (5) | 46–49 |
| Smocza Grota (4) | 74 78 78 78 | | Kantor (3) / Złota Łuska (3) | 22–37 |
| Smokowij (6, vs ×1/×2) | 74 / 78 | | Mennica (5) | 36 27 22 22 |
| Mapa Skarbu (4) | 62 67 70 70 | | Złotnik (6, vs ×1/×2) | 37 / 19 |
| | | | Smocza Sakwa (7, vs ×2) / Prastary Smok (7, vs ×1) | 27 / 19 |

Wybór przez trudnego bota (`pick hoard 80 1`): Smoczątko 82%, Smocza Mama 82%, Szlifierz 53%, Grota 45%, Smokowij 40%,
Mapa 33%, Skrytka i Danina 18%, Mennica 3%, reszta 0%.
Pojedynki (1500 gier): Smoczątko×2 kontra Szlifierz×2 60%, kontra Danina×2 77%, kontra Smokowij 80%;
Smokowij kontra Smocza Mama + Skrytka 41%; Grota×2 kontra Rachmistrz×2 85%; Szlifierz×2 kontra Kantor 93%.
Uwaga: Prastary Smok i Złotnik wychodzą słabo także przez boty (palą tylko śmieci, potem zdobywają tanie karty).

Zmiany (03.12, po pomiarach): Smoczątko +1 moneta (było +2), Smocza Mama +1 zakup (było +2), Złotnik: za spalony Grosz
+1 karta, Złota Łuska za 2, Kantor za 4 – pali dowolne Skarby, monety = ich wartość + 1 za każdą kartę.
Wyniki: Smoczątko 77 78 76 76 (vs ×1/×2: 79/79, wybierane 43%; kontra Szlifierz×2 33%, Danina×2 59%, Smokowij 62%);
Smocza Mama bez zmian 77 86 87 87 (wybierana 89% – zakupy w symulacji prawie nic nie znaczą); Złotnik vs ×1/×2 49/35;
Złota Łuska 49 50 49 49; Kantor 47 27 20 19 (bot pali same Grosze; więcej niż 1 Kantor przerzedza talię za bardzo).
Smocza Mama +1 moneta (było +2): vs ×1/×2/×3 61/65/62% (było 74/88), wybierana 16% (było 89%); kontra Skrytka×2 37%,
Grota×2 32%, Szlifierz×2 23%, Smoczątko×2 29%. Po tej zmianie najczęściej wybierany jest Szlifierz (89%), dalej
Smoczątko 64%, Smokowij 60%, Grota 57%, Mapa 54%.
Szlifierz – warianty (03.12): tylko +1 szmaragd: vs ×1/×2/×3 69/65/60%, wybierany 21%, kontra Smoczątko 37%, Grota 32%,
Smocza Mama 48%, Skrytka 34%; tylko +1 moneta: 56/46/34%, pojedynki 18–30%. Wybrany wariant: tylko +1 szmaragd.
Czołówka wyboru po zmianie: Smokowij 74%, Smoczątko 70%, Grota 67%, Mapa 57%.

## Wyniki: Wieża Alchemika (17.12)

Karty z Eliksirem w koszcie mierzone planem `"elixir:1+X:k"` kontra same pieniądze (`vs`, 1500 gier). Sam Eliksir to martwa
karta: „elixir:1” kontra same pieniądze 13% (zamiana jednego wczesnego Srebra na Grosz daje ok. 26%, na nic – 12%; w lustrzanym
pojedynku botów każda strata pieniędzy bardzo kosztuje). Karta z Eliksirem musi ten koszt odrobić.

Przed przeglądem: Alembik (5, +2 karty +1 akcja, palenie dowolnej karty) wybierany 99%, Trujące Opary (4) 88%; Warzelnik 23%;
reszta kart z Eliksirem 20–36% (Golem, Retorta, Wielkie Dzieło) albo 0–3% (Krąg, Homunkulus, Ogród); Moździerz 18–28%, Kula 27–35%.

Zmiany (17.12): Moździerz za 2; Kryształowa Kula – 5 kart, odrzuć 1, weź 1, resztę ułóż; Trujące Opary 2+E, +3 monety;
Alembik 3+E, pali kartę Zwycięstwa → +E i +1 szmaragd; Kipiący Kocioł 2+E, +1 karta z Eliksirem na ręce; Krąg Transmutacji
Akcja–Zwycięstwo (1 PZ), premia za typ spalonej karty; Ogród Ziół liczy też Eliksiry; Homunkulus 0+E, +1 karta, spal i zdobądź
droższą maks. o 1; Golem +1 zakup; Wielkie Dzieło 5+E.

Po zmianach (`vs` ×1/×2/×3): Kula 51/56/56, Opary 40/55/59, Alembik 40/50/53, Warzelnik 34/51/57, Golem 29/39/41,
Wielkie Dzieło 31/35, Krąg 20/16/13, Homunkulus 17/11/7, Kocioł 11/8/6. Wybór przez trudnego bota: Warzelnik 58%, Kula 46%,
Alembik 44%, Czeladnik 28%, Opary 27%, Wielkie Dzieło 18%, Golem 11%, reszta ≤ 6%.
