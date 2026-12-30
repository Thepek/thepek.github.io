const copy = new Map(`
Główne lotniska|Major airports
Lotniska regionalne i mniejsze|Regional and smaller airports
08 / Rozgłośnie radiowe FM|08 / FM Broadcasting
Zaznacz dowolną liczbę miast. Każde miasto tworzy osobną strefę, np. London Radio.|Select any number of cities. Each city creates its own zone, e.g. London Radio.
Znajdź miasto|Find a city
Ładowanie miast…|Loading cities…
Wybór miast jest niezależny od promienia. Zasięg szacowany jest z pozycji, mocy ERP i wysokości anteny, a w UK także kierunku emisji. Odbiór nie jest gwarantowany. Wszystkie kanały 87,5–108 MHz: WFM, RX-only. Długie nazwy są skracane, a strefy powyżej 80 kanałów dzielone na banki.|City selection is independent of the radius. Coverage is estimated from transmitter location, ERP and antenna height, and in the UK also radiation direction. Reception is not guaranteed. All 87.5–108 MHz channels: WFM, RX-only. Long names are shortened and zones with over 80 channels are split into banks.
Radiofonia FM: dane Ofcom z 16.11.2026 i rezerwacje UKE z 13.12.2026, współdzielone z generatorem Ferrite. Polskie rezerwacje mogą obejmować pozycje nieczynne.|FM broadcasting: Ofcom data dated 16 November 2026 and UKE reservations dated 13 December 2026, shared with the Ferrite generator. Polish reservations may include stations not yet on air.
W radiu RX to wyjście przemiennika, TX to jego wejście. Shift = TX − RX. CTCSS dostępu ustawiam tylko na TX; filtr tonu RX pozostaje wyłączony.|Radio RX is the repeater output; radio TX is the repeater input. Shift = TX − RX. Access CTCSS is set on TX only; the RX tone filter stays off.
Przejdź do generatora|Skip to the generator
Gotowe pliki|Ready-made files
Codeplug G0MMM do DM‑32UV oraz lista kanałów do importu.|G0MMM codeplug for the DM‑32UV and a channel list for import.
Pobierz gotowy BIN|Download the ready-made BIN
Pobierz gotowy CSV|Download the ready-made CSV
Kuźnia codeplugów do DM‑32UV · by G0MMM|The DM‑32UV codeplug forge · by G0MMM
Wybierz bazę i tryby, przejrzyj kanały, pobierz gotowy BIN. Znak, DMR ID i ustawienia hotspota zostają w Twojej przeglądarce.|Choose your data sources and modes, preview the channels and download a ready-to-use BIN. Your callsign, DMR ID and hotspot settings stay in your browser.
RadioFoundry (główna gałąź)|RadioFoundry (main branch)
Znak wywoławczy|Callsign
(opcjonalnie)|(optional)
np. G0ABC|e.g. G0ABC
(opcjonalnie bez hotspota)|(optional without a hotspot)
np. 2340000|e.g. 2340000
02 / Miejsce i promień|02 / Location and radius
Kraj częstotliwości|Country
Tylko UK|UK only
Tylko Polska|Poland only
Polska i UK|Poland and UK
Wielka Brytania|United Kingdom
Przemienniki UK|UK repeaters
Wybierz lotniska z listy|Choose airports from the list
Archiwum|Historical
Zaznacz dowolne lotniska z listy. Dodam wszystkie dostępne kanały wybranych portów, niezależnie od lokalizacji i promienia.|Select any airports from the list. All available channels for those airports are added irrespective of location or radius.
Kontrola obszaru UK · ACC|UK area control · ACC
Lokalizacja w UK|UK location
np. Doncaster albo 53.522, -1.129|e.g. Doncaster or 53.522, -1.129
Promień w UK|UK radius
Promień dotyczy przemienników i sektorów ACC w UK.|The radius applies to UK repeaters and ACC sectors.
Polska|Poland
Plik sektorów ACC Polski|Polish ACC sector file
Załaduj własny plik GeoJSON z poligonami oraz polami name i rx (Hz), maks. 2 MB. Plik pozostaje w przeglądarce. Zestaw sektorów Polski nie jest dołączony; rozpowszechnianie danych PANSA wymaga zgody.|Load your own GeoJSON file (up to 2 MB) with polygons and name and rx (Hz) fields. The file stays in your browser. No Polish sectors are bundled; redistributing PANSA data requires permission.
(sektory UK, 26.11.2026);|(UK sectors, 26 November 2026);
(lotniska PL, 28.12.2026; dane społecznościowe, nie oficjalny AIP).|(Polish airports, 28 December 2026; community data, not the official AIP).
Przemienniki w Polsce|Polish repeaters
Kontrola obszaru PL · ACC|Polish area control · ACC
Miasto w Polsce|Polish town or city
np. Warszawa, Łomianki albo 52.23, 21.01|e.g. Warszawa, Łomianki or 52.23, 21.01
Promień w Polsce|Polish radius
Promień dotyczy przemienników i sektorów ACC w Polsce. FM Poland, SQ Link i FM-LINK można dodać niezależnie od promienia.|The radius applies to Polish repeaters and ACC sectors. You can add FM Poland, SQ Link and FM-LINK regardless of radius.
Airband jest tylko do odbioru. Lotniska wybierasz z listy, niezależnie od promienia. Dla ACC liczę dystans do granicy sektora (0 km wewnątrz). To nie jest mapa zasięgu nadajników ani wykaz częstotliwości aktywnych w danej chwili.|Airband is receive-only. Select airports from the list, independent of radius. ACC uses distance to the sector boundary (0 km when inside). This is not a transmitter coverage map or a list of currently active frequencies.
Przykład: Doncaster + Warszawa|Example: Doncaster + Warsaw
03 / Tryby przemienników|03 / Repeater modes
Dodaję tylko tryby udokumentowane dla danej stacji i obsługiwane przez wybrany format. Lotnictwo i radiofonia FM są tylko do odbioru; pozostałe kanały zapisuję wyłącznie z RX/TX. Wpisy bez potwierdzonych parametrów TX pokazuję jako pominięte. TETRA i dPMR nie są uwzględniane.|Only modes documented for the station and supported by the selected format are included. Airband and FM broadcasting are receive-only; other exported channels are RX/TX. Entries with unverified TX settings are listed as omitted. TETRA and dPMR are not included.
04 / Hotspot WPSD|04 / WPSD hotspot
Dodaj hotspot simplex|Add a simplex hotspot
Częstotliwość w MHz|Frequency in MHz
Ten sam DMR ID, co w sekcji Radio.|Uses the DMR ID from the Radio section.
Ustawienia nadawania DMR i YSF|DMR and YSF transmit settings
Talkgroup DMR|DMR talkgroup
Włącz TX dla wybranych DMR/YSF po sprawdzeniu parametrów|Enable TX for selected DMR/YSF modes after checking these settings
YSF: DN, DG-ID 00. Pozostałe tryby hotspota nie trafiają do plików, dopóki generator nie ma wymaganych parametrów TX. Włącz nadawanie tylko na uprawnionej częstotliwości.|YSF: DN, DG-ID 00. Other hotspot modes are omitted until the required TX parameters are available. Enable TX only on a frequency you are authorised to use.
05 / Stałe strefy|05 / Preset zones
PMR446 · 16 analogowych · RX|PMR446 · 16 analogue channels · RX/TX
UK/INT · głosowe, profil statku · RX/TX|Marine UK/INT · ship-station voice channels · RX/TX
PMR446 na DM‑32UV: nie używaj do nadawania; tryb bez licencji wymaga|Do not use the DM‑32UV to transmit on PMR446; licence-exempt operation requires
zgodnego urządzenia PMR446|compliant PMR446 equipment
. Sam codeplug nie daje też uprawnień do korzystania z|. This codeplug does not authorise you to use
pasma morskiego|marine radio frequencies
. Obie strefy eksportują kanały RX/TX; Marine stosuje kierunek od strony jednostki pływającej.|. Both zones export RX/TX; Marine uses ship-station frequency direction.
W nagłym zagrożeniu użyj dostępnego, skutecznego sposobu wezwania pomocy. W UK nad morzem zadzwoń pod 999 i poproś o Coastguard; na morzu|In an emergency, use the safest effective way to call for help. On the UK coast, call 999 and ask for the Coastguard; at sea,
HM Coastguard zaleca alarm Mayday przez morskie VHF na kanale 16|HM Coastguard recommends sending a Mayday on marine VHF channel 16
. Nie traktuj DM‑32UV ani PMR446 jako zamiennika radia ratunkowego.|. Do not rely on a DM‑32UV or PMR446 as a substitute for an emergency radio.
Nie dodawaj|Do not include
RX/TX na VHF i UHF · mam uprawnienia i zgodny sprzęt|RX/TX on VHF and UHF · I am authorised and have compliant equipment
TX tylko na VHF · mam uprawnienia i zgodny sprzęt|TX on VHF only · I am authorised and have compliant equipment
TX tylko na UHF · mam uprawnienia i zgodny sprzęt|TX on UHF only · I am authorised and have compliant equipment
Tylko RX|RX only
Wybierając TX potwierdzasz, że możesz nadawać w imieniu licencjobiorcy i masz zgodne radio z anteną (IR 2044, maks. 5 W ERP i obsługa wybranych pasm TX). Pięć wpisów 77–86 MHz jest pomijanych, bo są poza pasmami TX DM-32UV.|Selecting TX confirms that you are authorised to transmit on behalf of the licensee and have a compliant radio and antenna (IR 2044, max. 5 W ERP, with support for the selected TX bands). The five 77–86 MHz entries fall outside DM-32UV TX bands and are omitted.
06 / Sieci analogowe FM|06 / Analogue FM networks
06B / Sieci DMR|06B / DMR networks
BrandMeister · przemienniki DMR w UK|BrandMeister · UK DMR repeaters
Osobna strefa z listą potwierdzoną przez operatorów, niezależnie od promienia. Zastępuje ogólne kanały DMR z UK, ale nie wyłącza innych trybów. TX działa po wpisaniu własnego 7-cyfrowego DMR ID; slot i grupę biorę z zaleceń operatora. To niepełny wykaz, nie lista połączeń na żywo.|Separate zone based on repeater operator lists, independent of radius. It replaces generic UK DMR channels without changing other modes. TX requires your own 7-digit DMR ID; talkgroups and slots follow each operator's guidance. This is a partial list, not a live connection list.
 i strony operatorów podlinkowane przy kanałach.|and repeater operator pages linked next to the channels.
FM Poland · Polska|FM Poland · Poland
SQ Link · Polska|SQ Link · Poland
FM-LINK · Polska|FM-LINK · Poland
FM261 · Wielka Brytania|FM261 · United Kingdom
UK Wide SvxLink · przemienniki i bramki FM|UK Wide SvxLink · FM repeaters and gateways
HUBNet · przemienniki i bramki FM|HUBNet · FM repeaters and gateways
HUBNet: zweryfikowane kanały FM 2 m i 70 cm. Wpisy ze sprzecznymi parametrami nie trafiają do plików.|HUBNet: verified FM channels on 2 m and 70 cm. Entries with conflicting settings are not exported.
UK Wide: bramki simplex mają oznaczenie GW i tę samą częstotliwość RX/TX. GB3HF i MB7ITN są dostępne przez mosty FM261 (odpowiednio TG 23530 i TG 235).|UK Wide: simplex gateways are marked GW and share the same RX/TX frequency. GB3HF and MB7ITN are accessible through FM261 bridges (TG 23530 and TG 235 respectively).
Niezależnie od promienia i listy trybów. Sprawdzone kanały FM mają RX i TX (wymagane uprawnienia krótkofalarskie). Wpisy nieczynne lub ze sprzecznymi danymi są pomijane, z podaniem powodu.|Included regardless of radius and selected modes. Verified FM channels have RX and TX (an amateur radio licence is required). Inactive entries and entries with conflicting data are omitted, with a reason.
Utwórz podgląd|Generate preview
07 / TWÓJ WYNIK|07 / YOUR RESULTS
Podgląd kanałów|Channel preview
↓ Pobierz BIN|↓ Download BIN
↓ Pobierz CSV|↓ Download CSV
Przed zapisem zrób kopię ustawień radia. BIN to codeplug, nie plik firmware’u. CSV może wymagać przypisania kolumn w innym CPS.|Back up your radio settings before writing. The BIN is a codeplug, not a firmware file. Other CPS software may require you to map the CSV columns.
Rozwiń pełną listę kanałów|Expand the full channel list
Strefa|Zone
Nazwa|Name
Tryb|Mode
Miejsce|Location
Źródła i zakres danych|Sources and data coverage
(rejestr UK pobierany na żądanie);|(UK register fetched on demand);
skrypt danych|data build script
(lotniska i kontrola obszaru, nie do nawigacji);|(airports and area control, not for navigation);
, nazwy miejscowości w UK i Polsce);|, UK and Polish place names);
Ofcom: zasady używania radia|Ofcom: radio spectrum rules
. Wpis w rejestrze nie gwarantuje zasięgu ani aktualnej emisji.|. A listing does not guarantee coverage or current activity.
Sieci FM:|FM networks:
i|and
. Nadawanie:|. Transmitting:
Kod zapisu pliku:|Codeplug export code:
. Generator jest niezależny od tych projektów.|. The generator is independent of these projects.
Tło:|Background:
, pomniejszone i przyciemnione.|, resized and darkened.
Gotowe BIN / CSV ↗|Ready-made BIN / CSV ↗
01 / Wybierz swoją wersję firmware|01 / Choose your firmware version
02 / Twoja lokalizacja|02 / Your location
03 / Przemienniki amatorskie|03 / Amateur repeaters
05 / Hotspot cyfrowy|05 / Digital hotspot
07 / Stałe strefy|07 / Fixed zones
Wygeneruj Codeplug|Generate Codeplug
09 / TWÓJ WYNIK|09 / YOUR RESULT
Dodaj cyfrowy hotspot simplex|Add a digital simplex hotspot
Dla DMR użyj swojego DMR ID z sekcji 01.|For DMR, use your DMR ID from section 01.
(wymagany dla hotspota DMR)|(required for a DMR hotspot)
06 / Hotspot analogowy|06 / Analogue hotspot
Dodaj analogowy hotspot simplex (FM)|Add an analogue FM simplex hotspot
Częstotliwość w MHz|Frequency in MHz
Ton CTCSS nadawania w Hz (opcjonalnie)|Transmit CTCSS tone in Hz (optional)
Włącz TX na częstotliwości, na której masz prawo nadawać|Enable TX on a frequency you are authorised to use
Wybierz modulacje i skonfiguruj każdą niezależnie. Każda tworzy własną strefę.|Select each digital mode and configure it independently. Each creates its own zone.
+ Dodaj kolejny hotspot|+ Add another hotspot
Każdy hotspot tworzy kanał w strefie HOTSPOT FM. Nadawanie i odbiór, opcjonalny ton CTCSS.|Each hotspot creates a channel in the HOTSPOT FM zone. Transmit and receive, optional CTCSS tone.
04 / Sieci radiowe FM i DMR|04 / FM and DMR radio networks
Polska (PL)|Poland (PL)
Sieci są niezależne od promienia i wybranych trybów przemienników.|Networks are independent of the radius and selected repeater modes.
AllStarLink: wybrane publiczne przemienniki i bramki FM z potwierdzonymi ustawieniami. To nie jest pełna lista węzłów.|AllStarLink: selected public FM repeaters and gateways with confirmed settings. This is not a complete node list.
BrandMeister zastępuje ogólne kanały DMR z UK. Ten wykaz jest niepełny; TX jest dostępny po wpisaniu własnego 7-cyfrowego DMR ID.|BrandMeister replaces the general UK DMR channels. This is a partial list; TX is available after entering your own seven-digit DMR ID.
Podsumowanie codepluga|Codeplug summary
Kanały w strefach|Channels per zone
16 kanałów analogowych · RX/TX|16 analogue channels · RX/TX
UK/INT · głosowe, profil statku · RX/TX|UK/INT · ship-station voice channels · RX/TX
· Ofcom|· Ofcom
Po pobraniu BIN: wgraj codeplug do radia|After downloading the BIN: write your codeplug to the radio
Otwórz edytor zgodny z firmware’em zainstalowanym w radiu. Zrób kopię obecnego codepluga, otwórz pobrany plik BIN w edytorze, sprawdź kanały i wybierz Write to Radio.|Open the editor for the firmware installed on your radio. Back up your current codeplug, open the downloaded BIN in the editor, review the channels and choose Write to Radio.
Użyj kabla programującego i przeglądarki Chrome lub Edge na komputerze. Każdy przycisk otwiera edytor w nowej karcie.|Use a programming cable and Chrome or Edge on a computer. Each button opens the editor in a new tab.
BIN to codeplug, nie plik firmware’u. CSV może wymagać przypisania kolumn w innym CPS.|The BIN is a codeplug, not a firmware file. The CSV may require column mapping in other programming software.
Jak użyć generatora?|How to use the generator
Wybierz firmware zainstalowany w radiu.|Select the firmware installed on your radio.
Wybierz Polskę, UK lub oba kraje. Podaj miejscowość i promień wyszukiwania dla każdego wybranego kraju.|Select Poland, the UK or both. Enter a town and search radius for each selected country.
Zaznacz potrzebne tryby, sieci i strefy. Jeśli dodajesz hotspot, podaj jego częstotliwość. Dla DMR wpisz też swój DMR ID w sekcji 01.|Select the modes, networks and zones you need. If adding a hotspot, enter its frequency. For DMR, also enter your DMR ID in section 01.
Kliknij „Wygeneruj Codeplug”. Sprawdź liczbę stref, kanały i ich ustawienia w podsumowaniu.|Click “Generate Codeplug”. Review the zone count, channels and their settings in the summary.
Pobierz BIN do radia lub CSV do dalszej edycji. Przed zapisaniem BIN przez edytor swojego firmware’u zrób kopię obecnego codepluga.|Download the BIN for your radio or the CSV for further editing. Back up your current codeplug before writing the BIN with your firmware’s editor.
Grupy DMR / BrandMeister|DMR / BrandMeister talkgroups
Grupy rozmów (Talk Groups)|Talkgroups
Wpisz po jednej grupie w wierszu: numer i opcjonalnie nazwę, np. 260 Polska. Możesz też wkleić same numery oddzielone przecinkami. Maks. 76 różnych grup.|Enter one talkgroup per line: the number followed by an optional name, e.g. 260 Poland. You can also paste comma-separated numbers. Up to 76 unique groups.
Dodaj zestaw: Polska, UK, Worldwide|Add preset: Poland, UK, Worldwide
Ustaw Colour Code zgodny z hotspotem. WPSD simplex używa TS2. Kanały w radiu nie dodają subskrypcji statycznych na BrandMeisterze.|Match the hotspot’s Colour Code. WPSD simplex uses TS2. These radio channels do not add static subscriptions on BrandMeister.
Ustawienia nadawania DMR i YSF|DMR and YSF transmit settings
Generator jest przeznaczony do użytku amatorskiego. Autor nie ponosi odpowiedzialności za błędy popełnione podczas programowania radia. Używasz go na własne ryzyko.|This generator is for amateur use. The author is not responsible for errors made while programming your radio. Use it at your own risk.
Pozdrawiam, 73!|Best wishes, 73!
BrandMeister UK tworzy osobną strefę zamiast ogólnej UK DMR. Bez tego wyboru generator dodaje potwierdzone grupy lokalnych przemienników do UK DMR, a pozostałe pomija. TX wymaga własnego 7-cyfrowego DMR ID.|BrandMeister UK creates a separate zone instead of general UK DMR. When not selected, verified local repeater talkgroups go into UK DMR and the remaining channels are omitted. TX requires your own seven-digit DMR ID.

Radioamatorstwo|Ham radio
Przemienniki, sieci, hotspoty i zakresy amatorskie.|Amateur repeaters, networks, hotspots and bands.
Pełne zestawy M1HAX zgodne z DM‑32UV, niezależne od lokalizacji i promienia.|Complete M1HAX sets compatible with the DM‑32UV, independent of location and radius.
EMCOMM · Łączność kryzysowa|EMCOMM · Emergency communications
17 kanałów · TX/RX|17 channels · TX/RX
Częstotliwości aktywności amatorskiej|Amateur activity
9 kanałów · TX/RX|9 channels · TX/RX
07 / Dodatkowe strefy amatorskie|07 / Additional amateur zones
Lotnictwo / Airband|Aviation / Airband
Lotniska, kontrola obszaru oraz cywilne i wojskowe pasma nasłuchowe.|Airports, area control, civil and military receive-only bands.
08 / Lotniska i kontrola obszaru|08 / Airports and area control
Pełne zestawy M1HAX zgodne z DM‑32UV, niezależne od lokalizacji i promienia.|Complete M1HAX sets compatible with the DM‑32UV, independent of location and radius.
Ogólne kanały lotnicze|Common aviation channels
24 kanały · RX only|24 channels · RX only
Swanwick Military – VHF|Swanwick Military – VHF
8 kanałów · RX only|8 channels · RX only
09 / Dodatkowe strefy lotnicze|09 / Additional aviation zones
Łączność morska|Marine radio
Kanały VHF.|VHF channels.
10 / Marine|10 / Marine
Łączność osobista|Personal radio
Kanały PMR446.|PMR446 channels.
Nadawanie bez licencji wymaga zgodnego urządzenia PMR446. DM‑32UV nie spełnia tych wymagań.|Licence-exempt transmission requires compliant PMR446 equipment. The DM‑32UV does not meet those requirements.
11 / PMR446|11 / PMR446
Łączność specjalistyczna|Specialist radio
Kanały użytkowe, dane, służby i ratownictwo.|Business radio, data, services and rescue.
12 / UK Simple Light|12 / UK Simple Light
Pełne zestawy M1HAX zgodne z DM‑32UV, niezależne od lokalizacji i promienia.|Complete M1HAX sets compatible with the DM‑32UV, independent of location and radius.
Business Radio Suppliers|Business Radio Suppliers
46 kanałów · RX only|46 channels · RX only
Sygnały i transmisje danych|Signals and data transmissions
8 kanałów · RX only|8 channels · RX only
Przywoływanie (Paging)|Paging
24 kanały · RX only|24 channels · RX only
Poszukiwanie i ratownictwo|Search and rescue
19 kanałów · RX only|19 channels · RX only
Łączność strażacka|Fireground
8 kanałów · RX only|8 channels · RX only
Odbiór sygnałów nie gwarantuje dekodowania danych (AIS, DSC, ACARS, Paging).|Signal reception does not guarantee data decoding (AIS, DSC, ACARS, Paging).
13 / Dodatkowe strefy specjalistyczne|13 / Additional specialist zones
Radiofonia|Broadcast radio
Rozgłośnie FM według wybranych miast.|FM stations by selected city.
14 / Rozgłośnie radiowe FM|14 / FM Broadcasting
15 / TWÓJ WYNIK|15 / YOUR RESULT
Podziękowania dla Richarda M1HAX|Acknowledgements to Richard M1HAX
Dziewięć dodatkowych stref (163 kanały) pochodzi z codepluga Richarda M1HAX dla Ferrite. To jego praca przy opracowaniu zestawów; dostosowaliśmy je do pasm i formatu DM‑32UV. Dziękujemy za wkład w społeczność krótkofalarską! 73, Richard!|Nine additional zones (163 channels) originate from Richard M1HAX’s Ferrite codeplug. Richard compiled the original channel sets; we adapted them to the DM‑32UV frequency ranges and codeplug format. Thank you for your contribution to the amateur radio community! 73, Richard!
EMCOMM – Łączność kryzysowa (17)|EMCOMM – Emergency communications (17)
Częstotliwości aktywności amatorskiej (9)|Amateur activity (9)
Ogólne kanały lotnicze (24)|Common aviation channels (24)
Swanwick Military – VHF (8)|Swanwick Military – VHF (8)
Business Radio Suppliers (46)|Business Radio Suppliers (46)
Sygnały i transmisje danych (8)|Signals and data transmissions (8)
Przywoływanie (Paging) (24)|Paging (24)
Poszukiwanie i ratownictwo (19)|Search and rescue (19)
Łączność strażacka (8)|Fireground (8)
Źródło: wersja z 23.12.2026; aktualność emisji wymaga sprawdzenia.|Source snapshot 23 Dec 2026; current activity must be checked.
Oryginalny projekt na GitHubie ↗|Original project on GitHub ↗
Dodaję tylko tryby udokumentowane dla danej stacji i obsługiwane przez wybrany format. Przemienniki amatorskie z potwierdzonymi parametrami są zapisywane z RX/TX; pozostałe pomijam. Lotnictwo, radiofonia FM i dodatkowe strefy specjalistyczne M1HAX są tylko do odbioru. TETRA i dPMR nie są uwzględniane.|Only modes documented for a station and supported by the selected format are included. Amateur repeaters with verified settings are saved with TX/RX; the rest are omitted. Aviation, FM broadcasting and additional M1HAX specialist zones are receive-only. TETRA and dPMR are not included.
Wybierz modulacje i skonfiguruj każdą niezależnie. Każda tworzy własną strefę.|Select each digital mode and configure it independently. Each creates its own zone.
+ Dodaj kolejny hotspot|+ Add another hotspot
Każdy hotspot tworzy kanał w strefie HOTSPOT FM. Nadawanie i odbiór, opcjonalny ton CTCSS.|Each hotspot creates a channel in the HOTSPOT FM zone. Transmit and receive, optional CTCSS tone.

Sam codeplug nie daje uprawnień do korzystania z|A codeplug does not authorise use of
. Marine stosuje kierunek od strony jednostki pływającej, a nadawanie wymaga stosownej licencji.|. Marine channels use the ship-station direction and transmission requires the appropriate licence.
Wybierz swoją wersję firmware|Choose your firmware version
Twoja lokalizacja|Your location
Przemienniki amatorskie|Amateur repeaters
Parametry startowe cyfrowych przemienników|Digital repeater starting profiles
Ustawienia stosowane tylko tam, gdzie rejestr nie podaje parametrów dostępu. Sprawdź profil u opiekuna przed nadawaniem.|Settings used only where the directory does not specify access parameters. Verify the profile with the keeper before transmitting.
NXDN prędkość|NXDN rate
Każdy zaznaczony tryb tworzy osobną strefę UK lub PL. FM i cyfrowe kanały z prawidłową parą RX/TX są zapisywane z nadawaniem. Parametry cyfrowe z rejestru mają pierwszeństwo; brakujące ustawienia otrzymują opisany profil startowy do sprawdzenia u opiekuna. Lotnictwo, radiofonia FM i dodatkowe strefy specjalistyczne M1HAX są tylko do odbioru. TETRA i dPMR nie są uwzględniane.|Each selected mode creates its own UK or PL zone. FM and digital channels with a valid RX/TX pair are transmit-enabled. Registered digital settings take precedence; missing settings use a labelled starting profile to verify with the keeper. Aviation, FM broadcasting and M1HAX specialist zones are receive-only. TETRA and dPMR are not included.
BrandMeister UK tworzy dodatkową strefę ogólnokrajową. Lokalna UK DMR pozostaje niezależna. TX wymaga własnego 7-cyfrowego DMR ID.|BrandMeister UK creates an additional nationwide zone. Local UK DMR remains independent. TX requires your own seven-digit DMR ID.
Sieci radiowe FM i DMR|FM and DMR radio networks
Hotspot cyfrowy|Digital hotspot
Hotspot analogowy|Analogue hotspot
Dodatkowe strefy amatorskie|Additional amateur zones
Lotniska i kontrola obszaru|Airports and area control
Dodatkowe strefy lotnicze|Additional aviation zones
Marine|Marine
PMR446|PMR446
UK Simple Light|UK Simple Light
Dodatkowe strefy specjalistyczne|Additional specialist zones
Rozgłośnie radiowe FM|FM Broadcasting
Kolej / PKP (PL)|Railway / PKP (PL)
Kolej / PKP|Railway / PKP
PKP – ogólnopolskie · 8 kanałów · RX only|PKP – nationwide · 8 channels · RX only
PKP – regionalne · według promienia · RX only|PKP – regional · by radius · RX only
Ogólnopolskie: 8 kanałów, w tym R1–R7, niezależnie od promienia. Regionalne: wybór z 185 częstotliwości według lokalizacji i promienia w sekcji 02 (przybliżenie siatką 0,1°). Źródło: UKE, 29.12.2026. Wszystko FM RX-only. Pozwolenie nie potwierdza emisji analogowej ani aktywności; GSM-R i sieci danych pominięto.|Nationwide: 8 channels, including R1–R7, independent of radius. Regional: 185 candidate frequencies filtered by location and radius in section 02 (approximate 0.1° grid). Source: UKE, 29 Dec 2026. FM receive only. A licence does not confirm analogue emission or activity; GSM-R and data networks are excluded.
UKE · klasyczne sieci RRL ↗|UKE · land mobile radio register ↗
`.trim().split('\n').map(line => line.split('|')));
const key = 'codeplugfoundry-language';
let current = 'pl';
try { if (localStorage.getItem(key) === 'en') current = 'en'; } catch {}
export const t = (pl, en) => current === 'en' ? en : pl;
export function languageControls(refresh) {
 const nodes = [];
 const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
 for (let node; (node = walker.nextNode());) {
  const pl = node.data.trim(), en = copy.get(pl);
  if (en && !node.parentElement.closest('script, style, noscript'))
   nodes.push([node, node.data, node.data.replace(pl, en)]);
 }
 const placeholders = [...document.querySelectorAll('[placeholder]')].map(node => [node, node.placeholder, copy.get(node.placeholder) || node.placeholder]);
 const buttons = document.querySelectorAll('button[data-ui-lang]');
 function apply() {
  document.documentElement.lang = current;
  for (const [node, pl, en] of nodes) node.data = t(pl,en);
  for (const [node, pl, en] of placeholders) node.placeholder = t(pl,en);
  for (const button of buttons) button.setAttribute('aria-pressed',String(button.dataset.uiLang === current));
  refresh();
 }
 for (const button of buttons) button.addEventListener('click',() => {
  current = button.dataset.uiLang;
  try { localStorage.setItem(key,current); } catch {}
  apply();
 });
 apply();
}


