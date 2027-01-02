(function attachHotelsV2Workspace(root, factory) {
  const api = factory(root.HotelsV2WorkspaceCore, root.HotelsV2WorkspaceRepository, root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.HotelsV2Workspace = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function createHotelsV2Workspace(Core, Repository, root) {
  'use strict';

  if (!Core || !Repository) throw new Error('Hotels V2 Workspace dependencies are missing.');

  const state = {
    initialized: false,
    loading: false,
    properties: [],
    workspace: null,
    bookingRuntime: null,
    capabilityLifecycle: null,
    capabilityLifecycleError: null,
    capabilityLifecycleBusy: false,
    shadowPreparation: null,
    shadowPreparationError: null,
    contentControl: null,
    contentControlError: null,
    partnerPropertyProposals: null,
    partnerPropertyProposalsError: null,
    h3Configuration: null,
    h3ConfigurationError: null,
    pricingPromotionPreview: null,
    pricingPromotionError: null,
    pricingActivation: null,
    pricingActivationError: null,
    partnerPermissions: null,
    partnerPermissionsError: null,
    pricingControl: null,
    pricingControlError: null,
    pricingControlLoading: false,
    reviewedPricingControl: null,
    reviewedPricingError: null,
    reviewedPricingLoading: false,
    presentation: null,
    presentationError: null,
    helpController: null,
    pricingSelection: {
      room_rate_id: null,
      section: null,
    },
    activeTab: 'overview',
    modal: null,
    pendingReview: null,
    lastFocused: null,
    calendar: {
      loading: false,
      error: null,
      anchor_date: null,
      view: 'month',
      data: null,
      selected_product_ids: [],
      mobile_product_id: null,
      selection_start: null,
      selection_end: null,
      selection_anchor: null,
      drag_active: false,
      external_calendar: null,
      external_calendar_error: null,
      external_calendar_provider_reviews: null,
      external_calendar_provider_reviews_error: null,
    },
  };

  const WORKSPACE_TABS = Object.freeze([
    ['overview', 'Overview'],
    ['rooms', 'Rooms & Rates'],
    ['pricing', 'Rates & Pricing'],
    ['calendar', 'Calendar'],
    ['booking_setup', 'Booking setup'],
    ['bookings', 'Bookings'],
    ['payments', 'Payments'],
    ['content', 'Content & Media'],
    ['partner', 'Partner & Access'],
    ['distribution', 'Distribution & Sync'],
    ['activity', 'Activity'],
  ]);
  const PRICING_UI_TEXT = Object.freeze({
    en: Object.freeze({}),
    pl: Object.freeze({
      'Rates & Pricing': 'Ceny i plany taryfowe',
      'Products': 'Produkty',
      'Schedules': 'Harmonogramy',
      'Rate Plans': 'Plany taryfowe',
      'Calendar prices': 'Ceny kalendarzowe',
      'Allocation': 'Przydział',
      'Activity': 'Aktywność',
      'Preview stay': 'Podgląd pobytu',
      '+ Schedule': '+ Harmonogram',
      '+ Rate Plan': '+ Plan taryfowy',
      '+ Room Rate product': '+ Produkt stawki pokoju',
      '+ Exact date': '+ Konkretna data',
      '+ Range rule': '+ Reguła zakresu',
      '+ Allocation rule': '+ Reguła przydziału',
      'Rates and pricing sections': 'Sekcje cen i planów taryfowych',
      'Rates & Pricing control plane': 'Panel sterowania cenami i planami taryfowymi',
      'Configure Rate Plans, Room products, occupancy / LOS schedules, seasonal prices, exact dates and allocation. The server remains authoritative.': 'Konfiguruj plany taryfowe, produkty pokoi, harmonogramy obłożenia / długości pobytu, ceny sezonowe, konkretne daty i przydział. Serwer pozostaje źródłem prawdy.',
      'Loading the exact server pricing snapshot…': 'Ładowanie dokładnego serwerowego obrazu cen…',
      'Loading pricing control…': 'Ładowanie panelu cen…',
      'Pricing fails closed without the dedicated reviewed control plane.': 'Bez dedykowanego, sprawdzonego panelu sterowania ceny są bezpiecznie blokowane.',
      'Pricing control unavailable': 'Panel cen jest niedostępny',
      'Retry secure load': 'Ponów bezpieczne ładowanie',
      'Shadow pricing safety': 'Bezpieczeństwo cen w konfiguracji równoległej',
      'Legacy public pricing remains authoritative': 'Publiczne ceny legacy pozostają wiążące',
      'Rooms V2 property remains inert and unpublished': 'Obiekt Rooms V2 pozostaje nieaktywny i nieopublikowany',
      'Every change below stays inside the normalized shadow graph. Public Hotels V2 remains OFF and no existing booking, payment, commission, coupon or referral is changed.': 'Każda poniższa zmiana pozostaje w znormalizowanym grafie równoległym. Publiczne Hotels V2 pozostaje WYŁĄCZONE, a istniejące rezerwacje, płatności, prowizje, kupony i polecenia nie są zmieniane.',
      'Accepted H3.1P boundary': 'Zatwierdzona granica H3.1P',
      '7 Kamares pricing control is read-only': 'Panel cen 7 Kamares jest tylko do odczytu',
      'Room Rate products': 'Produkty stawek pokoi',
      'Reusable pricing schedules': 'Harmonogramy cen wielokrotnego użytku',
      'Seasonal, weekday and exact-date prices': 'Ceny sezonowe, według dni tygodnia i dla konkretnych dat',
      'Seasonal / weekday rules': 'Reguły sezonowe / dni tygodnia',
      'Exact-date prices': 'Ceny dla konkretnych dat',
      'Guest allocation': 'Przydział gości',
      'Recent pricing activity': 'Ostatnia aktywność cenowa',
      'Pricing source actually used': 'Rzeczywiście używane źródło ceny',
      'Customer selling price': 'Cena sprzedaży dla klienta',
      'Currency': 'Waluta',
      'Review': 'Weryfikacja',
      'Shared schedule authoritative': 'Wiążący harmonogram współdzielony',
      'Independent schedule authoritative': 'Wiążący harmonogram niezależny',
      'Independent tiers authoritative': 'Wiążące niezależne progi',
      'Base nightly rate authoritative': 'Wiążąca bazowa stawka nocna',
      'Property fallback authoritative': 'Wiążąca cena zapasowa obiektu',
      'No authoritative price': 'Brak wiążącej ceny',
      'Occupancy / LOS schedule': 'Harmonogram obłożenia / długości pobytu',
      'Product tier schedule': 'Progi cenowe produktu',
      'Fails closed': 'Bezpiecznie zablokowane',
      'Edit product': 'Edytuj produkt',
      'View protected product': 'Wyświetl chroniony produkt',
      'Duplicate product': 'Duplikuj produkt',
      'Occupancy / LOS tiers': 'Progi obłożenia / długości pobytu',
      'View protected tiers': 'Wyświetl chronione progi',
      'Clone schedule for this product': 'Sklonuj harmonogram dla tego produktu',
      'Edit schedule': 'Edytuj harmonogram',
      'View protected schedule': 'Wyświetl chroniony harmonogram',
      'View read-only source': 'Wyświetl źródło tylko do odczytu',
      'Clone as new manual draft': 'Sklonuj jako nową wersję roboczą',
      'Edit': 'Edytuj',
      'Duplicate': 'Duplikuj',
      'View protected plan': 'Wyświetl chroniony plan',
      'View protected': 'Wyświetl chronione',
      'Add pricing safely': 'Dodaj cenę bezpiecznie',
      'Edit allocation': 'Edytuj przydział',
      'View protected allocation': 'Wyświetl chroniony przydział',
      'Configure reviewed fallback': 'Skonfiguruj sprawdzoną cenę zapasową',
      'Edit fallback': 'Edytuj cenę zapasową',
      'View protected fallback': 'Wyświetl chronioną cenę zapasową',
      'Precedence layer 5': 'Warstwa pierwszeństwa 5',
      'Precedence layer 5 · property fallback': 'Warstwa pierwszeństwa 5 · cena zapasowa obiektu',
      'No property fallback selling price': 'Brak zapasowej ceny sprzedaży obiektu',
      'Preview server pricing': 'Podgląd cen obliczanych przez serwer',
      'Check-in': 'Zameldowanie',
      'Check-out': 'Wymeldowanie',
      'Adults': 'Dorośli',
      'Rate Plan': 'Plan taryfowy',
      'Allocation rule': 'Reguła przydziału',
      'Room choice': 'Wybór pokoju',
      'Children': 'Dzieci',
      '+ Child age': '+ Wiek dziecka',
      'Child age': 'Wiek dziecka',
      'Remove': 'Usuń',
      'Close': 'Zamknij',
      'Cancel': 'Anuluj',
      'Back': 'Wstecz',
      'Calculate shadow quote': 'Oblicz ofertę równoległą',
      'Calculating…': 'Obliczanie…',
      'Resolving exact server pricing…': 'Wyznaczanie dokładnej ceny na serwerze…',
      'Server-authoritative shadow quote': 'Serwerowa oferta cenowa konfiguracji równoległej',
      'Price not requestable': 'Cena niedostępna do zamówienia',
      'CALCULATED': 'OBLICZONO',
      'BLOCKED': 'ZABLOKOWANO',
      'Public request': 'Żądanie publiczne',
      'Architecture authority': 'Wiążąca architektura',
      'Pricing order · highest precedence → fallback': 'Kolejność cen · od najwyższego priorytetu do wartości zapasowej',
      'Quote blockers and safety notices': 'Blokady oferty i komunikaty bezpieczeństwa',
      'Physical and pricing allocation': 'Przydział fizyczny i cenowy',
      'Room products': 'Produkty pokoi',
      'Nightly calculation': 'Kalkulacja nocna',
      'Date': 'Data',
      'Product': 'Produkt',
      'Source': 'Źródło',
      'Stay bounds': 'Zakres pobytu',
      'Price': 'Cena',
      'Preview stopped safely': 'Podgląd bezpiecznie zatrzymany',
      'Review Rate Plan': 'Sprawdź plan taryfowy',
      'Review product': 'Sprawdź produkt',
      'Review schedule': 'Sprawdź harmonogram',
      'Review complete tier set': 'Sprawdź pełny zestaw progów',
      'Review clone': 'Sprawdź klon',
      'Review atomic clone': 'Sprawdź klon atomowy',
      'Review rule': 'Sprawdź regułę',
      'Review exact date': 'Sprawdź konkretną datę',
      'Review allocation': 'Sprawdź przydział',
      'Review fallback price': 'Sprawdź cenę zapasową',
      'Review new Rate Plan': 'Sprawdź nowy plan taryfowy',
      'Review Rate Plan changes': 'Sprawdź zmiany planu taryfowego',
      'Save reviewed changes': 'Zapisz sprawdzone zmiany',
      'Saving…': 'Zapisywanie…',
      'Checking…': 'Sprawdzanie…',
      'Check current state': 'Sprawdź aktualny stan',
      'Property': 'Obiekt',
      'Entity': 'Element',
      'Changes': 'Zmiany',
      'Field': 'Pole',
      'Before': 'Przed',
      'After': 'Po',
      'There are no changes to review.': 'Brak zmian do sprawdzenia.',
      'The current database state already matches the reviewed target. No mutation was retried.': 'Aktualny stan bazy już odpowiada sprawdzonemu celowi. Nie ponowiono żadnej mutacji.',
      'Technical diagnostics': 'Diagnostyka techniczna',
      'Draft': 'Wersja robocza',
      'Inactive': 'Nieaktywny',
      'Active': 'Aktywny',
      'Disabled': 'Wyłączony',
      'Required': 'Wymagane',
      'No pricing activity yet': 'Brak aktywności cenowej',
      'No Room Rate products': 'Brak produktów stawek pokoi',
      'No reusable schedule': 'Brak harmonogramu wielokrotnego użytku',
      'No Rate Plans': 'Brak planów taryfowych',
      'No range rules': 'Brak reguł zakresu',
      'No exact-date price': 'Brak ceny dla konkretnej daty',
      'No allocation rules': 'Brak reguł przydziału',
      'Choose exact Room Type': 'Wybierz dokładny typ pokoju',
      'Choose exact Rate Plan': 'Wybierz dokładny plan taryfowy',
      'Choose an allocation rule first': 'Najpierw wybierz regułę przydziału',
      'Select an exact Room Type': 'Wybierz dokładny typ pokoju',
      'Enter adults': 'Podaj liczbę dorosłych',
      'Age': 'Wiek',
      'Edit property fallback price': 'Edytuj zapasową cenę obiektu',
      'Configure property fallback price': 'Skonfiguruj zapasową cenę obiektu',
      'Positive nightly selling price': 'Dodatnia nocna cena sprzedaży',
      'Lifecycle': 'Cykl życia',
      'Activation blockers': 'Blokady aktywacji',
      'I explicitly reviewed activation.': 'Wyraźnie sprawdzono aktywację.',
      'Edit Rate Plan': 'Edytuj plan taryfowy',
      'Create Rate Plan draft': 'Utwórz wersję roboczą planu taryfowego',
      'Internal code': 'Kod wewnętrzny',
      'Meal plan code': 'Kod wyżywienia',
      'Optional': 'Opcjonalne',
      'Rate Plan name · Polish': 'Nazwa planu taryfowego · polski',
      'Rate Plan name · English': 'Nazwa planu taryfowego · angielski',
      'Rate Plan name · Hebrew': 'Nazwa planu taryfowego · hebrajski',
      'Rate Plan description · Polish': 'Opis planu taryfowego · polski',
      'Rate Plan description · English': 'Opis planu taryfowego · angielski',
      'Rate Plan description · Hebrew': 'Opis planu taryfowego · hebrajski',
      'Rate Plan name': 'Nazwa planu taryfowego',
      'Rate Plan description': 'Opis planu taryfowego',
      'Cancellation': 'Anulowanie',
      'Policy': 'Zasady',
      'Cancellation deadline (hours)': 'Termin anulowania (godziny)',
      'Enter reviewed hours': 'Podaj sprawdzoną liczbę godzin',
      'Penalty': 'Kara',
      'Choose reviewed penalty': 'Wybierz sprawdzoną karę',
      'None': 'Brak',
      'Why terms are unresolved': 'Dlaczego warunki nie są rozstrzygnięte',
      'Required before Review': 'Wymagane przed sprawdzeniem',
      'Cancellation policy': 'Zasady anulowania',
      'Flexible': 'Elastyczne',
      'Non-refundable': 'Bezzwrotne',
      'Custom': 'Niestandardowe',
      'Requires review': 'Wymaga sprawdzenia',
      'Deadline hours': 'Termin w godzinach',
      'Penalty mode': 'Sposób kary',
      'No penalty': 'Bez kary',
      'Fixed amount': 'Stała kwota',
      'Percentage': 'Procent',
      'Penalty value': 'Wartość kary',
      'Review reason': 'Powód wymagający sprawdzenia',
      'Price inclusions': 'Składniki ceny',
      'Taxes included': 'Podatki wliczone',
      'Cleaning included': 'Sprzątanie wliczone',
      'Reviewed inclusion code': 'Sprawdzony kod składnika',
      'For example breakfast': 'Na przykład śniadanie',
      '+ Reviewed inclusion': '+ Sprawdzony składnik',
      'Taxes': 'Podatki',
      'Cleaning': 'Sprzątanie',
      'Custom inclusion code': 'Kod dodatkowego składnika',
      'Add inclusion': 'Dodaj składnik',
      'Booking-mode override': 'Nadpisanie trybu rezerwacji',
      'Use property mode': 'Użyj trybu obiektu',
      'Sort order': 'Kolejność sortowania',
      'Connect Room Type to Rate Plan': 'Połącz typ pokoju z planem taryfowym',
      'Edit Room Rate product': 'Edytuj produkt stawki pokoju',
      'Room Type': 'Typ pokoju',
      'Reusable pricing schedule': 'Harmonogram cen wielokrotnego użytku',
      'No linked schedule': 'Brak połączonego harmonogramu',
      'Stored base nightly rate': 'Zapisana bazowa stawka nocna',
      'Customer currency': 'Waluta klienta',
      'External HTTPS redirect': 'Zewnętrzne przekierowanie HTTPS',
      'Shared schedule impact': 'Wpływ współdzielonego harmonogramu',
      'I reviewed the exact schedule link impact.': 'Sprawdzono dokładny wpływ połączenia harmonogramu.',
      'Duplicate Room Rate product': 'Duplikuj produkt stawki pokoju',
      'Source product': 'Produkt źródłowy',
      'Unused Room Type / Rate Plan pair': 'Nieużywana para typu pokoju i planu taryfowego',
      'Choose exact unused pair': 'Wybierz dokładną nieużywaną parę',
      'Edit pricing schedule': 'Edytuj harmonogram cen',
      'Create pricing schedule draft': 'Utwórz wersję roboczą harmonogramu cen',
      'Schedule name': 'Nazwa harmonogramu',
      'Application scope': 'Zakres zastosowania',
      'Room occupancy': 'Obłożenie pokoju',
      'Maximum party size': 'Maksymalna liczba gości',
      'Minimum billable occupancy': 'Minimalne rozliczane obłożenie',
      'Schedule ownership': 'Własność harmonogramu',
      'Shared · reusable by several products': 'Współdzielony · używany przez kilka produktów',
      'Independent · one product only': 'Niezależny · tylko jeden produkt',
      'Complete occupancy / LOS tiers': 'Pełne progi obłożenia / długości pobytu',
      'Guest count': 'Liczba gości',
      'Threshold nights': 'Próg liczby nocy',
      'Nightly selling price': 'Nocna cena sprzedaży',
      '+ Tier': '+ Próg',
      'Independent occupancy / LOS tiers': 'Niezależne progi obłożenia / długości pobytu',
      'Clone pricing schedule as draft': 'Sklonuj harmonogram cen jako wersję roboczą',
      'Source schedule': 'Harmonogram źródłowy',
      'New internal code': 'Nowy kod wewnętrzny',
      'New schedule name': 'Nowa nazwa harmonogramu',
      'New schedule ownership': 'Własność nowego harmonogramu',
      'Choose shared or independent': 'Wybierz współdzielony lub niezależny',
      'Selected Room Rate': 'Wybrana stawka pokoju',
      'Source impact': 'Wpływ na źródło',
      'Edit seasonal / weekday price': 'Edytuj cenę sezonową / dnia tygodnia',
      'Add seasonal / weekday price': 'Dodaj cenę sezonową / dnia tygodnia',
      'Exact Room Rate product': 'Dokładny produkt stawki pokoju',
      'Choose exact Room Rate product': 'Wybierz dokładny produkt stawki pokoju',
      'Valid from': 'Ważne od',
      'Valid to': 'Ważne do',
      'Priority': 'Priorytet',
      'Minimum stay': 'Minimalny pobyt',
      'Maximum stay': 'Maksymalny pobyt',
      'Weekdays': 'Dni tygodnia',
      'Enabled shadow rule': 'Włączona reguła równoległa',
      'Calendar-owned restriction': 'Ograniczenie zarządzane przez Kalendarz',
      'Edit exact-date price': 'Edytuj cenę dla konkretnej daty',
      'Add exact-date price': 'Dodaj cenę dla konkretnej daty',
      'Stay date': 'Data pobytu',
      'No change': 'Bez zmiany',
      'Set': 'Ustaw',
      'Clear': 'Wyczyść',
      'Audit reason': 'Powód audytowy',
      'Pricing expiry': 'Wygaśnięcie ceny',
      'Review clearing all price/stay overrides': 'Sprawdź wyczyszczenie wszystkich nadpisań ceny i pobytu',
      'Edit guest allocation rule': 'Edytuj regułę przydziału gości',
      'Create guest allocation rule': 'Utwórz regułę przydziału gości',
      'Allocation behavior': 'Sposób przydziału',
      'Choose allocation behavior': 'Wybierz sposób przydziału',
      'Customer choice': 'Wybór klienta',
      'Required bundle': 'Wymagany pakiet',
      'Minimum guests': 'Minimalna liczba gości',
      'Maximum guests': 'Maksymalna liczba gości',
      'Allocation items': 'Elementy przydziału',
      '+ Room allocation': '+ Przydział pokoju',
      'Units required': 'Wymagane jednostki',
      'Physical guests per unit': 'Fizyczni goście na jednostkę',
      'Pricing guests per unit': 'Goście cenowi na jednostkę',
      'Pricing conflict needs review': 'Konflikt cen wymaga sprawdzenia',
      'Controlled stale conflict': 'Kontrolowany konflikt nieaktualnych danych',
      'The same pricing field changed in two different ways': 'To samo pole cenowe zmieniono na dwa różne sposoby',
      'At Review': 'W chwili sprawdzenia',
      'Current': 'Aktualnie',
      'Requested': 'Żądane',
      'Return to fresh pricing': 'Wróć do aktualnych cen',
      'Unavailable': 'Niedostępne',
      'Blocked': 'Zablokowane',
      'Not resolved': 'Nierozstrzygnięte',
      'No exact allocation could be resolved.': 'Nie udało się wyznaczyć dokładnego przydziału.',
      'No Room Rate product could be resolved.': 'Nie udało się wyznaczyć produktu stawki pokoju.',
      'Nightly server pricing breakdown': 'Nocne zestawienie cen obliczonych przez serwer',
      'The highlighted source is the price actually used. A linked schedule always outranks independent tiers; active independent tiers outrank the stored base rate.': 'Wyróżnione źródło to cena rzeczywiście używana. Połączony harmonogram ma zawsze pierwszeństwo przed niezależnymi progami, a aktywne niezależne progi przed zapisaną stawką bazową.',
      'Shared schedules disclose every affected Room product before Save. Independent schedules can link to one product only.': 'Harmonogram współdzielony ujawnia przed zapisem każdy produkt pokoju, którego dotyczy. Harmonogram niezależny może łączyć się tylko z jednym produktem.',
      'Names, inclusions, cancellation policy and booking-mode behavior are reviewed here.': 'Tutaj sprawdzane są nazwy, składniki ceny, zasady anulowania i zachowanie trybu rezerwacji.',
      'Pricing edits live here. Calendar keeps only operational inventory and closure controls.': 'Edycja cen odbywa się tutaj. Kalendarz zachowuje wyłącznie operacyjne sterowanie dostępnością i zamknięciami.',
      'Physical occupancy and pricing occupancy remain explicit and separate for multi-room bookings.': 'Fizyczne obłożenie i obłożenie cenowe pozostają jawne i rozdzielone przy rezerwacjach wielu pokoi.',
      'Reviewed pricing actions only. Technical identities stay inside diagnostics.': 'Tylko sprawdzone działania cenowe. Identyfikatory techniczne pozostają w diagnostyce.',
      'One atomic exact-property operation will be applied only after all version and relationship checks pass.': 'Jedna atomowa operacja dla dokładnego obiektu zostanie zastosowana dopiero po przejściu wszystkich kontroli wersji i relacji.',
      'The exact reviewed operation has no semantic field diff.': 'Dokładnie sprawdzona operacja nie ma semantycznych różnic pól.',
      'Public Hotels V2 remains disabled. This save does not publish, convert, book or alter historical rows.': 'Publiczne Hotels V2 pozostaje wyłączone. Ten zapis niczego nie publikuje, nie konwertuje, nie rezerwuje ani nie zmienia rekordów historycznych.',
      'The interrupted save did not reach the reviewed target. Fresh values are ready for one explicit Save; nothing was retried automatically.': 'Przerwany zapis nie osiągnął sprawdzonego celu. Aktualne wartości są gotowe do jednego jawnego zapisu; niczego nie ponowiono automatycznie.',
      'Save stopped because this workspace changed. Fresh values are ready for review; nothing was retried automatically.': 'Zapis zatrzymano, ponieważ obszar roboczy się zmienił. Aktualne wartości są gotowe do sprawdzenia; niczego nie ponowiono automatycznie.',
      'The database already matches the reviewed pricing target. No mutation was retried.': 'Baza danych już odpowiada sprawdzonemu celowi cenowemu. Nie ponowiono żadnej mutacji.',
      'A valid exact-property pricing preview request is required.': 'Wymagane jest prawidłowe żądanie podglądu cen dla dokładnego obiektu.',
      'Enter a positive selling price with no more than two decimal places.': 'Wprowadź dodatnią cenę sprzedaży z maksymalnie dwoma miejscami po przecinku.',
      'Review the custom cancellation deadline and penalty.': 'Sprawdź niestandardowy termin anulowania i karę.',
      'Explain why cancellation terms still require review.': 'Wyjaśnij, dlaczego warunki anulowania nadal wymagają sprawdzenia.',
      'Custom inclusion codes may use lowercase letters, numbers, hyphen and underscore.': 'Niestandardowe kody składników mogą zawierać małe litery, cyfry, łącznik i podkreślenie.',
      'Review the property currency before creating a Room Rate product.': 'Sprawdź walutę obiektu przed utworzeniem produktu stawki pokoju.',
      'Detach and Save this product before attaching another schedule.': 'Odłącz i zapisz ten produkt przed podłączeniem innego harmonogramu.',
      'Review and acknowledge the exact schedule link impact.': 'Sprawdź i potwierdź dokładny wpływ połączenia harmonogramu.',
      'Review the stored base rate, currency, HTTPS redirect and sort order.': 'Sprawdź zapisaną stawkę bazową, walutę, przekierowanie HTTPS i kolejność sortowania.',
      'Choose shared or independent schedule ownership.': 'Wybierz współdzieloną lub niezależną własność harmonogramu.',
      'Review and acknowledge every linked Room Rate affected by this schedule edit.': 'Sprawdź i potwierdź każdą połączoną stawkę pokoju, której dotyczy edycja harmonogramu.',
      'Review the English name, currency, party size, minimum billable occupancy and tier coverage.': 'Sprawdź nazwę angielską, walutę, liczbę gości, minimalne rozliczane obłożenie i pokrycie progów.',
      'Choose an editable exact Room Rate product.': 'Wybierz edytowalny, dokładny produkt stawki pokoju.',
      'Review the date range, weekdays, selling price, priority and stay limits.': 'Sprawdź zakres dat, dni tygodnia, cenę sprzedaży, priorytet i limity pobytu.',
      'Configure at least one exact-date price or stay field before Review.': 'Przed sprawdzeniem skonfiguruj co najmniej jedno pole ceny lub pobytu dla konkretnej daty.',
      'Maximum stay cannot be below minimum stay.': 'Maksymalny pobyt nie może być krótszy niż minimalny.',
      'Pricing expiry must be a valid future date and time.': 'Wygaśnięcie ceny musi być prawidłową przyszłą datą i godziną.',
      'Stay date, a concise audit reason and any future pricing expiry are required.': 'Wymagane są data pobytu, zwięzły powód audytowy i ewentualny przyszły termin wygaśnięcia ceny.',
      'Choose an explicit allocation behavior.': 'Wybierz jawny sposób przydziału.',
      'Review the guest range and sort order.': 'Sprawdź zakres liczby gości i kolejność sortowania.',
      'Cancellation and inclusions affect this exact normalized Rate Plan only. Payment and commission policies are separate and unchanged.': 'Zasady anulowania i składniki ceny dotyczą wyłącznie tego dokładnego znormalizowanego planu taryfowego. Zasady płatności i prowizji pozostają oddzielne i bez zmian.',
      'Rate Plan created as reviewed shadow configuration.': 'Plan taryfowy utworzono jako sprawdzoną konfigurację równoległą.',
      'Rate Plan updated.': 'Plan taryfowy zaktualizowano.',
      'Choose the exact stay and guest party. The server resolves physical allocation, pricing occupancy, precedence and totals from the current reviewed shadow snapshot.': 'Wybierz dokładny pobyt i skład gości. Serwer wyznacza fizyczny przydział, obłożenie cenowe, kolejność pierwszeństwa i sumy z aktualnego sprawdzonego obrazu konfiguracji równoległej.',
      'Technical preview horizon: 365 nights. Hotel business min/max stay is evaluated separately and returned as a quote blocker.': 'Techniczny zakres podglądu wynosi 365 nocy. Biznesowe minimum i maksimum pobytu obiektu są oceniane oddzielnie i zwracane jako blokada oferty.',
      'Auto only when exactly one active reviewed Plan exists': 'Automatycznie tylko wtedy, gdy istnieje dokładnie jeden aktywny sprawdzony plan',
      'Auto only when exactly one active reviewed rule covers the party': 'Automatycznie tylko wtedy, gdy dokładnie jedna aktywna sprawdzona reguła obejmuje grupę',
      'Required only for a customer-choice allocation. Bundles are server allocated.': 'Wymagane tylko dla przydziału wybieranego przez klienta. Pakiety przydziela serwer.',
      'Add each exact age. No child age is inferred.': 'Dodaj dokładny wiek każdego dziecka. Wiek nie jest domyślany.',
      'This is a read-only calculation. It cannot activate pricing, change legacy rules, check inventory, create a booking, calculate commission or collect payment.': 'To obliczenie jest tylko do odczytu. Nie może aktywować cen, zmieniać reguł legacy, sprawdzać zapasów, tworzyć rezerwacji, obliczać prowizji ani pobierać płatności.',
      'This preview cannot create or price a public booking.': 'Ten podgląd nie może utworzyć ani wycenić publicznej rezerwacji.',
      'Legacy': 'Legacy',
      'Rooms V2 shadow': 'Konfiguracja równoległa Rooms V2',
      'No public change.': 'Brak zmiany publicznej.',
      'Server-derived only.': 'Wyłącznie dane wyznaczone przez serwer.',
      'Physical / priced guests': 'Goście fizyczni / cenowi',
      'Resolved pricing guests': 'Wyznaczona liczba gości cenowych',
      'Base source': 'Źródło bazowe',
      'Effective stay': 'Obowiązujący pobyt',
      'Booking mode': 'Tryb rezerwacji',
      'Includes': 'Obejmuje',
      'No reviewed inclusions': 'Brak sprawdzonych składników ceny',
      'No nightly rows were calculated. Resolve the blockers above; no fallback price was invented.': 'Nie obliczono wierszy nocnych. Rozwiąż powyższe blokady; nie wymyślono ceny zapasowej.',
      'night': 'noc',
      'nights': 'nocy',
      'guest': 'gość',
      'guests': 'gości',
      'unit': 'jednostka',
      'units': 'jednostki',
      'physical': 'fizycznie',
      'priced': 'cenowo',
      'Min': 'Min.',
      'Max': 'Maks.',
      'exact date price': 'cena dla konkretnej daty',
      'seasonal range rule': 'reguła zakresu sezonowego',
      'weekday rule': 'reguła dnia tygodnia',
      'pricing schedule tier': 'próg harmonogramu cen',
      'independent occupancy tier': 'niezależny próg obłożenia',
      'room rate base nightly rate': 'bazowa stawka nocna pokoju',
      'property default': 'cena zapasowa obiektu',
      'request confirmation': 'potwierdzenie na żądanie',
      'No reviewed Room Rate pricing source is configured.': 'Nie skonfigurowano sprawdzonego źródła ceny produktu pokoju.',
      'The property fallback exists but is not active and reviewed.': 'Cena zapasowa obiektu istnieje, ale nie jest aktywna i sprawdzona.',
      'The property fallback currency does not match this Room product.': 'Waluta ceny zapasowej obiektu nie odpowiada walucie tego produktu pokoju.',
      'A positive Room Rate pricing source is required.': 'Wymagane jest dodatnie źródło ceny produktu pokoju.',
      'Legacy public pricing remains authoritative.': 'Publiczne ceny legacy pozostają wiążące.',
      'Public Hotels V2 remains off.': 'Publiczne Hotels V2 pozostaje wyłączone.',
      'The requested stay is below the effective business minimum.': 'Żądany pobyt jest krótszy niż obowiązujące minimum biznesowe.',
      'The requested stay exceeds the effective business maximum.': 'Żądany pobyt przekracza obowiązujące maksimum biznesowe.',
      'The linked schedule does not cover this occupancy and stay length.': 'Połączony harmonogram nie obejmuje tego obłożenia i długości pobytu.',
      'The independent Room Rate tiers do not cover this occupancy and stay length.': 'Niezależne progi produktu pokoju nie obejmują tego obłożenia i długości pobytu.',
    }),
    he: Object.freeze({
      'Rates & Pricing': 'תמחור ותוכניות מחיר',
      'Products': 'מוצרים',
      'Schedules': 'לוחות תמחור',
      'Rate Plans': 'תוכניות מחיר',
      'Calendar prices': 'מחירי לוח שנה',
      'Allocation': 'הקצאה',
      'Activity': 'פעילות',
      'Preview stay': 'תצוגה מקדימה לשהייה',
      '+ Schedule': '+ לוח תמחור',
      '+ Rate Plan': '+ תוכנית מחיר',
      '+ Room Rate product': '+ מוצר מחיר לחדר',
      '+ Exact date': '+ תאריך מדויק',
      '+ Range rule': '+ כלל טווח',
      '+ Allocation rule': '+ כלל הקצאה',
      'Rates and pricing sections': 'קטעי תמחור ותוכניות מחיר',
      'Rates & Pricing control plane': 'מרכז הבקרה לתמחור ולתוכניות מחיר',
      'Configure Rate Plans, Room products, occupancy / LOS schedules, seasonal prices, exact dates and allocation. The server remains authoritative.': 'הגדירו תוכניות מחיר, מוצרי חדר, לוחות תפוסה / משך שהייה, מחירים עונתיים, תאריכים מדויקים והקצאה. השרת נשאר מקור הסמכות.',
      'Loading the exact server pricing snapshot…': 'טוען תמונת תמחור מדויקת מהשרת…',
      'Loading pricing control…': 'טוען את בקרת התמחור…',
      'Pricing fails closed without the dedicated reviewed control plane.': 'ללא מרכז הבקרה הייעודי והמאושר התמחור נחסם באופן בטוח.',
      'Pricing control unavailable': 'בקרת התמחור אינה זמינה',
      'Retry secure load': 'נסה טעינה מאובטחת שוב',
      'Shadow pricing safety': 'בטיחות תמחור במבנה הצל',
      'Legacy public pricing remains authoritative': 'התמחור הציבורי הישן נשאר מקור הסמכות',
      'Rooms V2 property remains inert and unpublished': 'נכס Rooms V2 נשאר לא פעיל ולא מפורסם',
      'Every change below stays inside the normalized shadow graph. Public Hotels V2 remains OFF and no existing booking, payment, commission, coupon or referral is changed.': 'כל שינוי להלן נשאר בגרף הצל המנורמל. Hotels V2 הציבורי נשאר כבוי, ושום הזמנה, תשלום, עמלה, קופון או הפניה קיימים אינם משתנים.',
      'Accepted H3.1P boundary': 'גבול H3.1P המאושר',
      '7 Kamares pricing control is read-only': 'בקרת התמחור של 7 Kamares היא לקריאה בלבד',
      'Room Rate products': 'מוצרי מחיר לחדר',
      'Reusable pricing schedules': 'לוחות תמחור לשימוש חוזר',
      'Seasonal, weekday and exact-date prices': 'מחירים עונתיים, לפי יום בשבוע ולתאריך מדויק',
      'Seasonal / weekday rules': 'כללים עונתיים / לפי יום בשבוע',
      'Exact-date prices': 'מחירים לתאריך מדויק',
      'Guest allocation': 'הקצאת אורחים',
      'Recent pricing activity': 'פעילות תמחור אחרונה',
      'Pricing source actually used': 'מקור המחיר שבשימוש בפועל',
      'Customer selling price': 'מחיר המכירה ללקוח',
      'Currency': 'מטבע',
      'Review': 'בדיקה',
      'Shared schedule authoritative': 'לוח משותף הוא מקור הסמכות',
      'Independent schedule authoritative': 'לוח עצמאי הוא מקור הסמכות',
      'Independent tiers authoritative': 'מדרגות עצמאיות הן מקור הסמכות',
      'Base nightly rate authoritative': 'מחיר הלילה הבסיסי הוא מקור הסמכות',
      'Property fallback authoritative': 'מחיר ברירת המחדל של הנכס הוא מקור הסמכות',
      'No authoritative price': 'אין מחיר מוסמך',
      'Occupancy / LOS schedule': 'לוח תפוסה / משך שהייה',
      'Product tier schedule': 'מדרגות מחיר למוצר',
      'Fails closed': 'נחסם באופן בטוח',
      'Edit product': 'ערוך מוצר',
      'View protected product': 'הצג מוצר מוגן',
      'Duplicate product': 'שכפל מוצר',
      'Occupancy / LOS tiers': 'מדרגות תפוסה / משך שהייה',
      'View protected tiers': 'הצג מדרגות מוגנות',
      'Clone schedule for this product': 'שכפל לוח עבור מוצר זה',
      'Edit schedule': 'ערוך לוח',
      'View protected schedule': 'הצג לוח מוגן',
      'View read-only source': 'הצג מקור לקריאה בלבד',
      'Clone as new manual draft': 'שכפל כטיוטה ידנית חדשה',
      'Edit': 'ערוך',
      'Duplicate': 'שכפל',
      'View protected plan': 'הצג תוכנית מוגנת',
      'View protected': 'הצג מוגן',
      'Add pricing safely': 'הוסף תמחור בבטחה',
      'Edit allocation': 'ערוך הקצאה',
      'View protected allocation': 'הצג הקצאה מוגנת',
      'Configure reviewed fallback': 'הגדר מחיר ברירת מחדל מאושר',
      'Edit fallback': 'ערוך מחיר ברירת מחדל',
      'View protected fallback': 'הצג מחיר ברירת מחדל מוגן',
      'Precedence layer 5': 'שכבת קדימות 5',
      'Precedence layer 5 · property fallback': 'שכבת קדימות 5 · ברירת מחדל של הנכס',
      'No property fallback selling price': 'אין מחיר מכירה כברירת מחדל לנכס',
      'Preview server pricing': 'תצוגה מקדימה לתמחור השרת',
      'Check-in': 'צ׳ק-אין',
      'Check-out': 'צ׳ק-אאוט',
      'Adults': 'מבוגרים',
      'Rate Plan': 'תוכנית מחיר',
      'Allocation rule': 'כלל הקצאה',
      'Room choice': 'בחירת חדר',
      'Children': 'ילדים',
      '+ Child age': '+ גיל ילד',
      'Child age': 'גיל ילד',
      'Remove': 'הסר',
      'Close': 'סגור',
      'Cancel': 'ביטול',
      'Back': 'חזרה',
      'Calculate shadow quote': 'חשב הצעת מחיר במבנה הצל',
      'Calculating…': 'מחשב…',
      'Resolving exact server pricing…': 'מחשב תמחור מדויק בשרת…',
      'Server-authoritative shadow quote': 'הצעת מחיר מוסמכת מהשרת במבנה הצל',
      'Price not requestable': 'לא ניתן לבקש מחיר',
      'CALCULATED': 'חושב',
      'BLOCKED': 'חסום',
      'Public request': 'בקשה ציבורית',
      'Architecture authority': 'סמכות הארכיטקטורה',
      'Pricing order · highest precedence → fallback': 'סדר תמחור · מהקדימות הגבוהה לברירת המחדל',
      'Quote blockers and safety notices': 'חסמי הצעה והודעות בטיחות',
      'Physical and pricing allocation': 'הקצאה פיזית והקצאת תמחור',
      'Room products': 'מוצרי חדר',
      'Nightly calculation': 'חישוב לפי לילה',
      'Date': 'תאריך',
      'Product': 'מוצר',
      'Source': 'מקור',
      'Stay bounds': 'גבולות שהייה',
      'Price': 'מחיר',
      'Preview stopped safely': 'התצוגה המקדימה נעצרה בבטחה',
      'Review Rate Plan': 'בדוק תוכנית מחיר',
      'Review product': 'בדוק מוצר',
      'Review schedule': 'בדוק לוח',
      'Review complete tier set': 'בדוק את כל המדרגות',
      'Review clone': 'בדוק שכפול',
      'Review atomic clone': 'בדוק שכפול אטומי',
      'Review rule': 'בדוק כלל',
      'Review exact date': 'בדוק תאריך מדויק',
      'Review allocation': 'בדוק הקצאה',
      'Review fallback price': 'בדוק מחיר ברירת מחדל',
      'Review new Rate Plan': 'בדוק תוכנית מחיר חדשה',
      'Review Rate Plan changes': 'בדוק שינויים בתוכנית המחיר',
      'Save reviewed changes': 'שמור שינויים שנבדקו',
      'Saving…': 'שומר…',
      'Checking…': 'בודק…',
      'Check current state': 'בדוק מצב נוכחי',
      'Property': 'נכס',
      'Entity': 'ישות',
      'Changes': 'שינויים',
      'Field': 'שדה',
      'Before': 'לפני',
      'After': 'אחרי',
      'There are no changes to review.': 'אין שינויים לבדיקה.',
      'The current database state already matches the reviewed target. No mutation was retried.': 'מצב מסד הנתונים כבר תואם ליעד שנבדק. לא בוצעה שוב שום מוטציה.',
      'Technical diagnostics': 'אבחון טכני',
      'Draft': 'טיוטה',
      'Inactive': 'לא פעיל',
      'Active': 'פעיל',
      'Disabled': 'מושבת',
      'Required': 'נדרש',
      'No pricing activity yet': 'אין עדיין פעילות תמחור',
      'No Room Rate products': 'אין מוצרי מחיר לחדר',
      'No reusable schedule': 'אין לוח לשימוש חוזר',
      'No Rate Plans': 'אין תוכניות מחיר',
      'No range rules': 'אין כללי טווח',
      'No exact-date price': 'אין מחיר לתאריך מדויק',
      'No allocation rules': 'אין כללי הקצאה',
      'Choose exact Room Type': 'בחר סוג חדר מדויק',
      'Choose exact Rate Plan': 'בחר תוכנית מחיר מדויקת',
      'Choose an allocation rule first': 'בחר תחילה כלל הקצאה',
      'Select an exact Room Type': 'בחר סוג חדר מדויק',
      'Enter adults': 'הזן מספר מבוגרים',
      'Age': 'גיל',
      'Edit property fallback price': 'ערוך מחיר ברירת מחדל של הנכס',
      'Configure property fallback price': 'הגדר מחיר ברירת מחדל של הנכס',
      'Positive nightly selling price': 'מחיר מכירה חיובי ללילה',
      'Lifecycle': 'מחזור חיים',
      'Activation blockers': 'חסמי הפעלה',
      'I explicitly reviewed activation.': 'בדקתי במפורש את ההפעלה.',
      'Edit Rate Plan': 'ערוך תוכנית מחיר',
      'Create Rate Plan draft': 'צור טיוטת תוכנית מחיר',
      'Internal code': 'קוד פנימי',
      'Meal plan code': 'קוד תוכנית ארוחות',
      'Optional': 'אופציונלי',
      'Rate Plan name · Polish': 'שם תוכנית מחיר · פולנית',
      'Rate Plan name · English': 'שם תוכנית מחיר · אנגלית',
      'Rate Plan name · Hebrew': 'שם תוכנית מחיר · עברית',
      'Rate Plan description · Polish': 'תיאור תוכנית מחיר · פולנית',
      'Rate Plan description · English': 'תיאור תוכנית מחיר · אנגלית',
      'Rate Plan description · Hebrew': 'תיאור תוכנית מחיר · עברית',
      'Rate Plan name': 'שם תוכנית מחיר',
      'Rate Plan description': 'תיאור תוכנית מחיר',
      'Cancellation': 'ביטול',
      'Policy': 'מדיניות',
      'Cancellation deadline (hours)': 'מועד אחרון לביטול (שעות)',
      'Enter reviewed hours': 'הזן מספר שעות שנבדק',
      'Penalty': 'קנס',
      'Choose reviewed penalty': 'בחר קנס שנבדק',
      'None': 'ללא',
      'Why terms are unresolved': 'מדוע התנאים אינם פתורים',
      'Required before Review': 'נדרש לפני הבדיקה',
      'Cancellation policy': 'מדיניות ביטול',
      'Flexible': 'גמישה',
      'Non-refundable': 'ללא החזר',
      'Custom': 'מותאמת אישית',
      'Requires review': 'דורש בדיקה',
      'Deadline hours': 'מועד אחרון בשעות',
      'Penalty mode': 'סוג קנס',
      'No penalty': 'ללא קנס',
      'Fixed amount': 'סכום קבוע',
      'Percentage': 'אחוז',
      'Penalty value': 'ערך הקנס',
      'Review reason': 'סיבה לבדיקה',
      'Price inclusions': 'כלול במחיר',
      'Taxes included': 'מסים כלולים',
      'Cleaning included': 'ניקיון כלול',
      'Reviewed inclusion code': 'קוד פריט כלול שנבדק',
      'For example breakfast': 'למשל ארוחת בוקר',
      '+ Reviewed inclusion': '+ פריט כלול שנבדק',
      'Taxes': 'מסים',
      'Cleaning': 'ניקיון',
      'Custom inclusion code': 'קוד פריט כלול מותאם',
      'Add inclusion': 'הוסף פריט כלול',
      'Booking-mode override': 'עקיפת מצב הזמנה',
      'Use property mode': 'השתמש במצב הנכס',
      'Sort order': 'סדר מיון',
      'Connect Room Type to Rate Plan': 'חבר סוג חדר לתוכנית מחיר',
      'Edit Room Rate product': 'ערוך מוצר מחיר לחדר',
      'Room Type': 'סוג חדר',
      'Reusable pricing schedule': 'לוח תמחור לשימוש חוזר',
      'No linked schedule': 'אין לוח מקושר',
      'Stored base nightly rate': 'מחיר לילה בסיסי שמור',
      'Customer currency': 'מטבע הלקוח',
      'External HTTPS redirect': 'הפניית HTTPS חיצונית',
      'Shared schedule impact': 'השפעת לוח משותף',
      'I reviewed the exact schedule link impact.': 'בדקתי את ההשפעה המדויקת של קישור הלוח.',
      'Duplicate Room Rate product': 'שכפל מוצר מחיר לחדר',
      'Source product': 'מוצר מקור',
      'Unused Room Type / Rate Plan pair': 'צמד סוג חדר ותוכנית מחיר שאינו בשימוש',
      'Choose exact unused pair': 'בחר צמד מדויק שאינו בשימוש',
      'Edit pricing schedule': 'ערוך לוח תמחור',
      'Create pricing schedule draft': 'צור טיוטת לוח תמחור',
      'Schedule name': 'שם הלוח',
      'Application scope': 'תחום יישום',
      'Room occupancy': 'תפוסת חדר',
      'Maximum party size': 'מספר אורחים מרבי',
      'Minimum billable occupancy': 'תפוסה מינימלית לחיוב',
      'Schedule ownership': 'בעלות הלוח',
      'Shared · reusable by several products': 'משותף · לשימוש במספר מוצרים',
      'Independent · one product only': 'עצמאי · מוצר אחד בלבד',
      'Complete occupancy / LOS tiers': 'כל מדרגות התפוסה / משך השהייה',
      'Guest count': 'מספר אורחים',
      'Threshold nights': 'סף לילות',
      'Nightly selling price': 'מחיר מכירה ללילה',
      '+ Tier': '+ מדרגה',
      'Independent occupancy / LOS tiers': 'מדרגות תפוסה / משך שהייה עצמאיות',
      'Clone pricing schedule as draft': 'שכפל לוח תמחור כטיוטה',
      'Source schedule': 'לוח מקור',
      'New internal code': 'קוד פנימי חדש',
      'New schedule name': 'שם לוח חדש',
      'New schedule ownership': 'בעלות הלוח החדש',
      'Choose shared or independent': 'בחר משותף או עצמאי',
      'Selected Room Rate': 'מחיר החדר שנבחר',
      'Source impact': 'השפעה על המקור',
      'Edit seasonal / weekday price': 'ערוך מחיר עונתי / לפי יום בשבוע',
      'Add seasonal / weekday price': 'הוסף מחיר עונתי / לפי יום בשבוע',
      'Exact Room Rate product': 'מוצר מחיר חדר מדויק',
      'Choose exact Room Rate product': 'בחר מוצר מחיר חדר מדויק',
      'Valid from': 'בתוקף מ־',
      'Valid to': 'בתוקף עד',
      'Priority': 'קדימות',
      'Minimum stay': 'שהייה מינימלית',
      'Maximum stay': 'שהייה מרבית',
      'Weekdays': 'ימי השבוע',
      'Enabled shadow rule': 'כלל צל פעיל',
      'Calendar-owned restriction': 'הגבלה בניהול לוח השנה',
      'Edit exact-date price': 'ערוך מחיר לתאריך מדויק',
      'Add exact-date price': 'הוסף מחיר לתאריך מדויק',
      'Stay date': 'תאריך שהייה',
      'No change': 'ללא שינוי',
      'Set': 'הגדר',
      'Clear': 'נקה',
      'Audit reason': 'סיבת ביקורת',
      'Pricing expiry': 'תפוגת מחיר',
      'Review clearing all price/stay overrides': 'בדוק ניקוי כל עקיפות המחיר והשהייה',
      'Edit guest allocation rule': 'ערוך כלל הקצאת אורחים',
      'Create guest allocation rule': 'צור כלל הקצאת אורחים',
      'Allocation behavior': 'אופן ההקצאה',
      'Choose allocation behavior': 'בחר אופן הקצאה',
      'Customer choice': 'בחירת הלקוח',
      'Required bundle': 'חבילה נדרשת',
      'Minimum guests': 'מספר אורחים מינימלי',
      'Maximum guests': 'מספר אורחים מרבי',
      'Allocation items': 'פריטי הקצאה',
      '+ Room allocation': '+ הקצאת חדר',
      'Units required': 'יחידות נדרשות',
      'Physical guests per unit': 'אורחים פיזיים ליחידה',
      'Pricing guests per unit': 'אורחי תמחור ליחידה',
      'Pricing conflict needs review': 'קונפליקט תמחור דורש בדיקה',
      'Controlled stale conflict': 'קונפליקט נתונים מיושנים מבוקר',
      'The same pricing field changed in two different ways': 'אותו שדה תמחור השתנה בשתי דרכים שונות',
      'At Review': 'בעת הבדיקה',
      'Current': 'נוכחי',
      'Requested': 'מבוקש',
      'Return to fresh pricing': 'חזור לתמחור העדכני',
      'Unavailable': 'לא זמין',
      'Blocked': 'חסום',
      'Not resolved': 'לא נפתר',
      'No exact allocation could be resolved.': 'לא ניתן היה לפתור הקצאה מדויקת.',
      'No Room Rate product could be resolved.': 'לא ניתן היה לפתור מוצר מחיר חדר.',
      'Nightly server pricing breakdown': 'פירוט תמחור שרת לפי לילה',
      'The highlighted source is the price actually used. A linked schedule always outranks independent tiers; active independent tiers outrank the stored base rate.': 'המקור המודגש הוא המחיר שבשימוש בפועל. לוח מקושר תמיד קודם למדרגות עצמאיות, ומדרגות עצמאיות פעילות קודמות למחיר הבסיס השמור.',
      'Shared schedules disclose every affected Room product before Save. Independent schedules can link to one product only.': 'לוח משותף מציג לפני השמירה כל מוצר חדר שמושפע. לוח עצמאי יכול להיות מקושר למוצר אחד בלבד.',
      'Names, inclusions, cancellation policy and booking-mode behavior are reviewed here.': 'כאן נבדקים שמות, פריטים כלולים, מדיניות ביטול והתנהגות מצב ההזמנה.',
      'Pricing edits live here. Calendar keeps only operational inventory and closure controls.': 'עריכת המחירים מתבצעת כאן. לוח השנה שומר רק בקרות תפעוליות של מלאי וסגירות.',
      'Physical occupancy and pricing occupancy remain explicit and separate for multi-room bookings.': 'תפוסה פיזית ותפוסת תמחור נשארות מפורשות ונפרדות בהזמנות מרובות חדרים.',
      'Reviewed pricing actions only. Technical identities stay inside diagnostics.': 'מוצגות רק פעולות תמחור שנבדקו. מזהים טכניים נשארים בתוך האבחון.',
      'One atomic exact-property operation will be applied only after all version and relationship checks pass.': 'פעולה אטומית אחת לנכס המדויק תוחל רק לאחר שכל בדיקות הגרסה והקשרים יעברו.',
      'The exact reviewed operation has no semantic field diff.': 'לפעולה המדויקת שנבדקה אין הבדל סמנטי בשדות.',
      'Public Hotels V2 remains disabled. This save does not publish, convert, book or alter historical rows.': 'Hotels V2 הציבורי נשאר מושבת. שמירה זו אינה מפרסמת, ממירה, מזמינה או משנה רשומות היסטוריות.',
      'The interrupted save did not reach the reviewed target. Fresh values are ready for one explicit Save; nothing was retried automatically.': 'השמירה שנקטעה לא הגיעה ליעד שנבדק. ערכים עדכניים מוכנים לשמירה מפורשת אחת; דבר לא נוסה שוב אוטומטית.',
      'Save stopped because this workspace changed. Fresh values are ready for review; nothing was retried automatically.': 'השמירה נעצרה כי סביבת העבודה השתנתה. ערכים עדכניים מוכנים לבדיקה; דבר לא נוסה שוב אוטומטית.',
      'The database already matches the reviewed pricing target. No mutation was retried.': 'מסד הנתונים כבר תואם ליעד התמחור שנבדק. שום מוטציה לא נוסתה שוב.',
      'A valid exact-property pricing preview request is required.': 'נדרשת בקשת תצוגת תמחור תקפה לנכס המדויק.',
      'Enter a positive selling price with no more than two decimal places.': 'הזן מחיר מכירה חיובי עם עד שתי ספרות אחרי הנקודה.',
      'Review the custom cancellation deadline and penalty.': 'בדוק את מועד הביטול והקנס המותאמים.',
      'Explain why cancellation terms still require review.': 'הסבר מדוע תנאי הביטול עדיין דורשים בדיקה.',
      'Custom inclusion codes may use lowercase letters, numbers, hyphen and underscore.': 'קודי פריטים מותאמים יכולים לכלול אותיות לטיניות קטנות, מספרים, מקף וקו תחתון.',
      'Review the property currency before creating a Room Rate product.': 'בדוק את מטבע הנכס לפני יצירת מוצר מחיר לחדר.',
      'Detach and Save this product before attaching another schedule.': 'נתק ושמור מוצר זה לפני חיבור לוח אחר.',
      'Review and acknowledge the exact schedule link impact.': 'בדוק ואשר את ההשפעה המדויקת של קישור הלוח.',
      'Review the stored base rate, currency, HTTPS redirect and sort order.': 'בדוק את מחיר הבסיס השמור, המטבע, הפניית HTTPS וסדר המיון.',
      'Choose shared or independent schedule ownership.': 'בחר בעלות משותפת או עצמאית ללוח.',
      'Review and acknowledge every linked Room Rate affected by this schedule edit.': 'בדוק ואשר כל מחיר חדר מקושר שמושפע מעריכת הלוח.',
      'Review the English name, currency, party size, minimum billable occupancy and tier coverage.': 'בדוק את השם באנגלית, המטבע, מספר האורחים, התפוסה המינימלית לחיוב וכיסוי המדרגות.',
      'Choose an editable exact Room Rate product.': 'בחר מוצר מחיר חדר מדויק שניתן לעריכה.',
      'Review the date range, weekdays, selling price, priority and stay limits.': 'בדוק את טווח התאריכים, ימי השבוע, מחיר המכירה, הקדימות ומגבלות השהייה.',
      'Configure at least one exact-date price or stay field before Review.': 'הגדר לפחות שדה מחיר או שהייה אחד לתאריך מדויק לפני הבדיקה.',
      'Maximum stay cannot be below minimum stay.': 'השהייה המרבית אינה יכולה להיות קצרה מהשהייה המינימלית.',
      'Pricing expiry must be a valid future date and time.': 'תפוגת המחיר חייבת להיות תאריך ושעה עתידיים תקפים.',
      'Stay date, a concise audit reason and any future pricing expiry are required.': 'נדרשים תאריך שהייה, סיבת ביקורת קצרה וכל מועד תפוגת מחיר עתידי.',
      'Choose an explicit allocation behavior.': 'בחר אופן הקצאה מפורש.',
      'Review the guest range and sort order.': 'בדוק את טווח האורחים ואת סדר המיון.',
      'Cancellation and inclusions affect this exact normalized Rate Plan only. Payment and commission policies are separate and unchanged.': 'מדיניות הביטול והפריטים הכלולים חלים רק על תוכנית המחיר המנורמלת המדויקת הזאת. מדיניות התשלום והעמלה נפרדות וללא שינוי.',
      'Rate Plan created as reviewed shadow configuration.': 'תוכנית המחיר נוצרה כתצורת צל שנבדקה.',
      'Rate Plan updated.': 'תוכנית המחיר עודכנה.',
      'Choose the exact stay and guest party. The server resolves physical allocation, pricing occupancy, precedence and totals from the current reviewed shadow snapshot.': 'בחר את השהייה המדויקת ואת הרכב האורחים. השרת מחשב הקצאה פיזית, תפוסת תמחור, קדימות וסכומים מתמונת הצל הנוכחית שנבדקה.',
      'Technical preview horizon: 365 nights. Hotel business min/max stay is evaluated separately and returned as a quote blocker.': 'אופק התצוגה הטכנית הוא 365 לילות. מינימום ומקסימום השהייה העסקיים של הנכס נבדקים בנפרד ומוחזרים כחסם הצעה.',
      'Auto only when exactly one active reviewed Plan exists': 'אוטומטי רק כשקיימת תוכנית אחת פעילה ומאושרת',
      'Auto only when exactly one active reviewed rule covers the party': 'אוטומטי רק כשכלל פעיל ומאושר אחד מכסה את הקבוצה',
      'Required only for a customer-choice allocation. Bundles are server allocated.': 'נדרש רק בהקצאה של בחירת לקוח. חבילות מוקצות על ידי השרת.',
      'Add each exact age. No child age is inferred.': 'הוסף את הגיל המדויק של כל ילד. אין הסקת גילים.',
      'This is a read-only calculation. It cannot activate pricing, change legacy rules, check inventory, create a booking, calculate commission or collect payment.': 'זהו חישוב לקריאה בלבד. הוא אינו יכול להפעיל תמחור, לשנות כללי legacy, לבדוק מלאי, ליצור הזמנה, לחשב עמלה או לגבות תשלום.',
      'This preview cannot create or price a public booking.': 'תצוגה זו אינה יכולה ליצור או לתמחר הזמנה ציבורית.',
      'Legacy': 'Legacy',
      'Rooms V2 shadow': 'מבנה הצל של Rooms V2',
      'No public change.': 'אין שינוי ציבורי.',
      'Server-derived only.': 'מחושב רק על ידי השרת.',
      'Physical / priced guests': 'אורחים פיזיים / מתומחרים',
      'Resolved pricing guests': 'מספר אורחי תמחור שנפתר',
      'Base source': 'מקור בסיס',
      'Effective stay': 'שהייה אפקטיבית',
      'Booking mode': 'מצב הזמנה',
      'Includes': 'כולל',
      'No reviewed inclusions': 'אין פריטים כלולים שנבדקו',
      'No nightly rows were calculated. Resolve the blockers above; no fallback price was invented.': 'לא חושבו שורות לילה. פתור את החסמים לעיל; לא הומצא מחיר ברירת מחדל.',
      'night': 'לילה',
      'nights': 'לילות',
      'guest': 'אורח',
      'guests': 'אורחים',
      'unit': 'יחידה',
      'units': 'יחידות',
      'physical': 'פיזית',
      'priced': 'לתמחור',
      'Min': 'מינ׳',
      'Max': 'מקס׳',
      'exact date price': 'מחיר לתאריך מדויק',
      'seasonal range rule': 'כלל טווח עונתי',
      'weekday rule': 'כלל יום בשבוע',
      'pricing schedule tier': 'מדרגת לוח תמחור',
      'independent occupancy tier': 'מדרגת תפוסה עצמאית',
      'room rate base nightly rate': 'מחיר לילה בסיסי לחדר',
      'property default': 'ברירת מחדל של הנכס',
      'request confirmation': 'אישור לפי בקשה',
      'No reviewed Room Rate pricing source is configured.': 'לא הוגדר מקור תמחור שנבדק למוצר החדר.',
      'The property fallback exists but is not active and reviewed.': 'ברירת המחדל של הנכס קיימת אך אינה פעילה ומאושרת.',
      'The property fallback currency does not match this Room product.': 'מטבע ברירת המחדל של הנכס אינו תואם למוצר חדר זה.',
      'A positive Room Rate pricing source is required.': 'נדרש מקור תמחור חיובי למוצר החדר.',
      'Legacy public pricing remains authoritative.': 'התמחור הציבורי הישן נשאר מקור הסמכות.',
      'Public Hotels V2 remains off.': 'Hotels V2 הציבורי נשאר כבוי.',
      'The requested stay is below the effective business minimum.': 'השהייה המבוקשת קצרה מהמינימום העסקי התקף.',
      'The requested stay exceeds the effective business maximum.': 'השהייה המבוקשת חורגת מהמקסימום העסקי התקף.',
      'The linked schedule does not cover this occupancy and stay length.': 'הלוח המקושר אינו מכסה את התפוסה ומשך השהייה האלה.',
      'The independent Room Rate tiers do not cover this occupancy and stay length.': 'מדרגות מוצר החדר העצמאיות אינן מכסות את התפוסה ומשך השהייה האלה.',
    }),
  });

  // Interpolated and editor-specific ADMIN-C copy is kept in a second, explicit
  // dictionary so it is translated before markup is inserted. The DOM walker
  // below remains a compatibility boundary for older static nodes; primary
  // pricing workflow copy must not depend on matching a completed English
  // sentence after values such as counts, product names or dates are inserted.
  const PRICING_UI_WORKFLOW_TEXT = Object.freeze({
    pl: Object.freeze({
      'Select all': 'Zaznacz wszystkie',
      'Clear all': 'Odznacz wszystkie',
      'Select changed': 'Zaznacz zmienione',
      '{count} rows': '{count} wiersze',
      '{count} selected': '{count} zaznaczonych',
      '{count} changed': '{count} zmienionych',
      'Only changed selected prices will be sent for Review.': 'Do Review zostaną wysłane tylko zmienione, zaznaczone ceny.',
      'Select at least one price.': 'Zaznacz co najmniej jedną cenę.',
      'Change at least one selected price before building the Review.': 'Zmień co najmniej jedną zaznaczoną cenę przed przygotowaniem Review.',
      'Enter a reason of 3–500 characters on one line.': 'Podaj powód w jednym wierszu, od 3 do 500 znaków.',
      'Enter valid selected prices from EUR 10 to EUR 9999999999.99, with at most two decimal places.': 'Podaj poprawne zaznaczone ceny od 10 do 9999999999,99 EUR, z najwyżej dwoma miejscami po przecinku.',
      'Building the Review…': 'Przygotowywanie Review…',
      'The Review response could not be confirmed. No Apply was called and nothing was retried. Check the request status before preparing another Review; the server may have stored it.': 'Nie udało się potwierdzić odpowiedzi Review. Nie wywołano Apply ani nie ponowiono żądania. Sprawdź status żądania przed przygotowaniem kolejnego Review; serwer mógł je zapisać.',
      'The server rejected this Review. No Apply was called. Check your access and reload pricing before preparing another Review.': 'Serwer odrzucił to Review. Nie wywołano Apply. Sprawdź uprawnienia i odśwież cennik przed przygotowaniem kolejnego Review.',
      'Guests': 'Goście',
      'From nights': 'Od liczby nocy',
      'Enabled tier': 'Włączony próg',
      'Remove occupancy tier': 'Usuń próg obłożenia',
      'No active occupancy / stay tiers.': 'Brak aktywnych progów obłożenia / pobytu.',
      'Occupancy and length-of-stay pricing matrix': 'Macierz cen według obłożenia i długości pobytu',
      '{count}+ night': '{count}+ noc',
      '{count}+ nights': '{count}+ nocy',
      'Not configured': 'Nie skonfigurowano',
      'For a stay length, the highest configured threshold not exceeding the stay applies to the complete stay. Missing guest or threshold coverage fails closed; the base rate is not a fallback.': 'Dla danej długości pobytu do całego pobytu stosuje się najwyższy skonfigurowany próg, który jej nie przekracza. Brak pokrycia liczby gości lub progu bezpiecznie blokuje cenę; stawka bazowa nie jest wartością zapasową.',
      'Shared': 'Współdzielony',
      'Independent': 'Niezależny',
      'tiers': 'progi',
      'occupancy / LOS tier': 'próg obłożenia / długości pobytu',
      'occupancy / LOS tiers': 'progi obłożenia / długości pobytu',
      'No active schedule or independent tier set': 'Brak aktywnego harmonogramu lub niezależnego zestawu progów',
      'No linked schedule, active independent tier or positive Room base price': 'Brak połączonego harmonogramu, aktywnego niezależnego progu lub dodatniej bazowej ceny pokoju',
      'Configure a positive Room source or reviewed active property fallback': 'Skonfiguruj dodatnie źródło ceny pokoju albo sprawdzoną aktywną cenę zapasową obiektu',
      'Stored base rate: {price} · not authoritative while this pricing source is linked.': 'Zapisana stawka bazowa: {price} · niewiążąca, gdy to źródło ceny jest połączone.',
      'Schedule provenance: {source}.': 'Pochodzenie harmonogramu: {source}.',
      'Tier provenance: {source}.': 'Pochodzenie progów: {source}.',
      '{count} minimum billable guest': '{count} minimalnie rozliczany gość',
      '{count} minimum billable guests': '{count} minimalnie rozliczanych gości',
      'up to {count}': 'maksymalnie {count}',
      'manual clone': 'ręczny klon',
      'reviewed legacy preview': 'sprawdzony podgląd legacy',
      'system source': 'źródło systemowe',
      'manual': 'ręczne',
      '{count} linked product': '{count} połączony produkt',
      '{count} linked products': '{count} połączonych produktów',
      'Not linked': 'Niepołączony',
      'This provider-derived source is read-only. A clone creates a separate manual draft without mutating the source.': 'To źródło pochodzące od dostawcy jest tylko do odczytu. Klon tworzy oddzielną ręczną wersję roboczą bez modyfikowania źródła.',
      'This accepted legacy-parity schedule is immutable. Its exact reviewed tier graph remains inactive while legacy pricing is authoritative.': 'Ten zatwierdzony harmonogram zgodności legacy jest niezmienny. Jego dokładny sprawdzony graf progów pozostaje nieaktywny, gdy ceny legacy są wiążące.',
      '{count} Room product': '{count} produkt pokoju',
      '{count} Room products': '{count} produktów pokoi',
      'No price inclusions configured': 'Nie skonfigurowano składników ceny',
      'Every day': 'Codziennie',
      'priority': 'priorytet',
      'protected legacy price': 'chroniona cena legacy',
      'manual source': 'źródło ręczne',
      'read-only': 'tylko do odczytu',
      'No price / stay override yet': 'Brak nadpisania ceny / pobytu',
      'Clear price override': 'Wyczyść nadpisanie ceny',
      'Price inherited': 'Cena dziedziczona',
      'Clear minimum stay': 'Wyczyść minimalny pobyt',
      'Clear maximum stay': 'Wyczyść maksymalny pobyt',
      'No stay override': 'Brak nadpisania pobytu',
      'No pricing author yet': 'Brak autora ceny',
      '{minimum}–{maximum} guests': '{minimum}–{maximum} gości',
      'shared operational Calendar row': 'współdzielony operacyjny wiersz Kalendarza',
      'customer choice': 'wybór klienta',
      'requested occupancy': 'żądane obłożenie',
      '{count} active physical unit': '{count} aktywna jednostka fizyczna',
      '{count} active physical units': '{count} aktywnych jednostek fizycznych',
      '{count} pooled unit': '{count} jednostka współdzielona',
      '{count} pooled units': '{count} jednostek współdzielonych',
      'child policy inherited': 'zasady dotyczące dzieci dziedziczone',
      'children from age {age}': 'dzieci od {age}. roku życia',
      'capacity {count}': 'pojemność {count}',
      'capacity not reviewed': 'pojemność niesprawdzona',
      'Room operating basis unavailable': 'Brak danych o podstawie operacyjnej pokoju',
      'If a Room product has no linked schedule, active independent tiers or positive base rate, preview fails closed. Legacy party pricing is never guessed as this fallback.': 'Jeśli produkt pokoju nie ma połączonego harmonogramu, aktywnych niezależnych progów ani dodatniej stawki bazowej, podgląd zostaje bezpiecznie zablokowany. Ceny legacy dla grupy nigdy nie są uznawane za tę cenę zapasową.',
      'Used only after no schedule tier, independent tier or positive Room base price resolves. This normalized shadow value never reads or modifies legacy party pricing.': 'Używana tylko wtedy, gdy nie można wyznaczyć progu harmonogramu, niezależnego progu ani dodatniej bazowej ceny pokoju. Ta znormalizowana wartość równoległa nigdy nie odczytuje ani nie zmienia cen legacy dla grupy.',
      'Server pricing precedence · layer 5': 'Pierwszeństwo cen serwera · warstwa 5',
      'Last normalized selling-price fallback': 'Ostatnia znormalizowana zapasowa cena sprzedaży',
      'This price is used only when the exact Room Rate has no linked schedule tier, active independent tier or positive base nightly rate. It never derives from or replaces legacy party pricing.': 'Ta cena jest używana tylko wtedy, gdy dokładna stawka pokoju nie ma połączonego progu harmonogramu, aktywnego niezależnego progu ani dodatniej bazowej stawki nocnej. Nigdy nie jest wyprowadzana z cen legacy ani ich nie zastępuje.',
      'Fallback nightly selling price': 'Zapasowa nocna cena sprzedaży',
      'Enter reviewed positive price': 'Podaj sprawdzoną dodatnią cenę',
      'Locked to the reviewed property currency.': 'Zablokowana na sprawdzonej walucie obiektu.',
      'Review fallback price': 'Sprawdź cenę zapasową',
      'Review property fallback disable': 'Sprawdź wyłączenie ceny zapasowej obiektu',
      'Review new property fallback price': 'Sprawdź nową cenę zapasową obiektu',
      'Property fallback price disabled.': 'Zapasowa cena obiektu została wyłączona.',
      'Property fallback price updated.': 'Zapasowa cena obiektu została zaktualizowana.',
      'Property fallback price created as a shadow draft.': 'Zapasowa cena obiektu została utworzona jako równoległa wersja robocza.',
      'The server uses this only as normalized precedence layer 5. Legacy pricing, public flags, commission and payment behavior remain unchanged.': 'Serwer używa tej wartości tylko jako znormalizowanej warstwy pierwszeństwa 5. Ceny legacy, flagi publiczne, prowizje i obsługa płatności pozostają bez zmian.',
      'Activation blockers': 'Blokady aktywacji',
      'resolve blockers first': 'najpierw usuń blokady',
      'Active is allowed only when the exact server readiness checks pass. This does not switch public Hotels V2 on.': 'Stan aktywny jest dozwolony dopiero po przejściu dokładnych serwerowych kontroli gotowości. Nie włącza to publicznego Hotels V2.',
      'Resolve activation blockers first: {blockers}.': 'Najpierw usuń blokady aktywacji: {blockers}.',
      'Explicitly acknowledge this active pricing state before Review.': 'Przed sprawdzeniem wyraźnie potwierdź ten aktywny stan cen.',
      'Protected accepted contract': 'Chroniony zatwierdzony kontrakt',
      'This exact accepted legacy-parity Hotel pricing graph is read-only in ADMIN-C. No clone, draft, rule, exact-date or allocation mutation is available here.': 'Dokładny, zatwierdzony graf cen Hotelu zgodny z legacy jest w ADMIN-C tylko do odczytu. Nie można tu wykonać klonowania ani zmiany wersji roboczej, reguły, konkretnej daty lub przydziału.',
      'This exact protected object cannot be edited or activated through ADMIN-C. Clone a supported schedule or create a separate draft contract when the server readiness rules allow it.': 'Tego dokładnego chronionego obiektu nie można edytować ani aktywować w ADMIN-C. Gdy pozwolą na to kontrole gotowości serwera, sklonuj obsługiwany harmonogram lub utwórz oddzielny kontrakt roboczy.',
      '7 Kamares generic ADMIN-C pricing is protected. Use the reviewed independent Room pricing editor.': 'Ogólny edytor cen ADMIN-C dla 7 Kamares jest chroniony. Użyj edytora zatwierdzanych niezależnych cen pokoi.',
      'Only same-currency manual room-occupancy schedules are newly attachable. Existing nonmanual links may be retained or detached, and their source can be cloned into a separate manual draft. A direct schedule-to-schedule switch is prohibited.': 'Nowo połączyć można tylko ręczne harmonogramy obłożenia pokoju w tej samej walucie. Istniejące połączenia nieręczne można zachować lub odłączyć, a ich źródło sklonować do oddzielnej ręcznej wersji roboczej. Bezpośrednia zmiana harmonogramu na inny jest zabroniona.',
      'reference only': 'tylko odniesienie',
      'other currency': 'inna waluta',
      'clone to manual before attaching': 'przed połączeniem sklonuj jako ręczny',
      'already linked': 'już połączony',
      'A linked schedule or active independent tiers makes this value non-authoritative.': 'Połączony harmonogram lub aktywne niezależne progi sprawiają, że ta wartość nie jest wiążąca.',
      'I reviewed every affected Room Rate link.': 'Sprawdzono każde połączenie stawki pokoju, którego dotyczy zmiana.',
      'This acknowledgement protects shared and independent schedule ownership.': 'To potwierdzenie chroni własność harmonogramu współdzielonego i niezależnego.',
      'Attach to {schedule}': 'Połącz z {schedule}',
      'Detach from {schedule}': 'Odłącz od {schedule}',
      'Current affected products: {products}. This exact product will {action} that link set.': 'Produkty, których obecnie dotyczy zmiana: {products}. Ten dokładny produkt {action} ten zestaw połączeń.',
      'join': 'dołączy do',
      'leave': 'opuści',
      'none': 'brak',
      'No pricing schedule link change.': 'Brak zmiany połączenia harmonogramu cen.',
      'Schedule link impact reviewed: {products}. The exact link fingerprint is protected.': 'Sprawdzono wpływ połączenia harmonogramu: {products}. Dokładny odcisk zestawu połączeń jest chroniony.',
      'currently no linked products': 'obecnie brak połączonych produktów',
      'The authoritative source is calculated on the server; browser totals and source labels are never trusted.': 'Wiążące źródło jest obliczane na serwerze; sumy ani etykiety źródła z przeglądarki nie są uznawane za wiążące.',
      'Only the stored base price and currency are copied. The new product starts draft and inactive with no schedule link, independent tiers, external redirect, inventory, bookings or activation.': 'Kopiowane są tylko zapisana cena bazowa i waluta. Nowy produkt rozpoczyna jako nieaktywna wersja robocza bez połączenia harmonogramu, niezależnych progów, przekierowania zewnętrznego, zapasów, rezerwacji ani aktywacji.',
      'Review duplicate': 'Sprawdź duplikat',
      'The exact target pair is unused. Schedule links, independent tiers, activation, inventory, bookings, rates beyond the stored base and external redirects are not copied.': 'Dokładna para docelowa jest nieużywana. Połączenia harmonogramu, niezależne progi, aktywacja, zapasy, rezerwacje, stawki poza zapisaną bazową i przekierowania zewnętrzne nie są kopiowane.',
      'Retained but dormant while a reusable schedule is linked.': 'Zachowane, ale uśpione, gdy połączony jest harmonogram wielokrotnego użytku.',
      'Every occupancy / stay tier needs a unique positive guest count and threshold with a non-negative price.': 'Każdy próg obłożenia / pobytu wymaga unikalnej dodatniej liczby gości i progu oraz nieujemnej ceny.',
      'Application': 'Zastosowanie',
      'Property booking-party schedules remain read-only parity/reference data.': 'Harmonogramy grupy rezerwacyjnej obiektu pozostają danymi zgodności / referencyjnymi tylko do odczytu.',
      'Sharing': 'Współdzielenie',
      'Choose schedule ownership': 'Wybierz własność harmonogramu',
      'Independent · one Room product maximum': 'Niezależny · maksymalnie jeden produkt pokoju',
      'Shared · multiple products': 'Współdzielony · wiele produktów',
      'Enter reviewed maximum': 'Podaj sprawdzone maksimum',
      'Enter reviewed minimum': 'Podaj sprawdzone minimum',
      'Occupancy / length-of-stay tiers': 'Progi obłożenia / długości pobytu',
      'The selected price applies to the complete stay. Configure a 1-night threshold only when the commercial contract explicitly supports one night.': 'Wybrana cena obowiązuje przez cały pobyt. Próg jednej nocy konfiguruj tylko wtedy, gdy kontrakt handlowy wyraźnie dopuszcza jedną noc.',
      'Shared edit impact': 'Wpływ edycji współdzielonej',
      'I reviewed all {count} linked product.': 'Sprawdzono {count} połączony produkt.',
      'I reviewed all {count} linked products.': 'Sprawdzono wszystkie {count} połączone produkty.',
      'The exact link fingerprint must remain unchanged through Save.': 'Dokładny odcisk zestawu połączeń musi pozostać bez zmian podczas zapisu.',
      'Review schedule': 'Sprawdź harmonogram',
      'Retained but dormant': 'Zachowane, ale uśpione',
      'Independent tiers authoritative when enabled': 'Niezależne progi są wiążące po włączeniu',
      'A reusable schedule is currently linked and remains authoritative. These tiers are retained for a future reviewed detach; editing them does not change the current source.': 'Obecnie połączony harmonogram wielokrotnego użytku pozostaje wiążący. Te progi są zachowane do przyszłego sprawdzonego odłączenia; ich edycja nie zmienia bieżącego źródła.',
      'If at least one tier is enabled, missing guest / threshold coverage fails closed and the base rate is not a fallback.': 'Jeśli co najmniej jeden próg jest włączony, brak pokrycia gościa / progu bezpiecznie blokuje cenę, a stawka bazowa nie jest wartością zapasową.',
      '{count} exact tier will be copied into a new unlinked draft. Room Rate links, activation and legacy-protection identity are not copied.': '{count} dokładny próg zostanie skopiowany do nowej niepołączonej wersji roboczej. Połączenia stawek pokoi, aktywacja i tożsamość ochrony legacy nie są kopiowane.',
      '{count} exact tiers will be copied into a new unlinked draft. Room Rate links, activation and legacy-protection identity are not copied.': '{count} dokładnych progów zostanie skopiowanych do nowej niepołączonej wersji roboczej. Połączenia stawek pokoi, aktywacja i tożsamość ochrony legacy nie są kopiowane.',
      '{count} source-linked product': '{count} produkt połączony ze źródłem',
      '{count} source-linked products': '{count} produktów połączonych ze źródłem',
      'Shared · reusable by multiple products': 'Współdzielony · wielokrotnego użytku przez wiele produktów',
      'The clone starts draft and unlinked. This choice does not activate or attach it.': 'Klon rozpoczyna jako niepołączona wersja robocza. Ten wybór go nie aktywuje ani nie łączy.',
      'I reviewed the exact source link impact.': 'Sprawdzono dokładny wpływ połączeń źródłowych.',
      'The linked products above remain on the unchanged source schedule; the new clone starts unlinked.': 'Powyższe połączone produkty pozostają w niezmienionym harmonogramie źródłowym; nowy klon rozpoczyna bez połączeń.',
      'Pricing schedule cloned as an unlinked {mode} draft.': 'Harmonogram cen sklonowano jako niepołączoną wersję roboczą ({mode}).',
      'Source version {version}, its complete tier set and exact linked-product fingerprint are rechecked by the server. Existing Room Rate links remain untouched.': 'Serwer ponownie sprawdza wersję źródła {version}, pełny zestaw progów i dokładny odcisk połączonych produktów. Istniejące połączenia stawek pokoi pozostają bez zmian.',
      'moves to clone': 'przechodzi do klonu',
      'remains on source': 'pozostaje w źródle',
      'One atomic transaction creates an independent inactive clone and relinks only the selected product, which is forced inactive. {impact}.': 'Jedna atomowa transakcja tworzy niezależny nieaktywny klon i ponownie łączy tylko wybrany produkt, który zostaje wymuszony jako nieaktywny. {impact}.',
      'The source or selected product changed after Review. This is a fresh explicit Review; nothing was retried.': 'Źródło lub wybrany produkt zmienił się po sprawdzeniu. To nowa jawna weryfikacja; niczego nie ponowiono.',
      'This product moves to a new independent inactive clone in the same atomic Save.': 'Ten produkt przechodzi do nowego niezależnego nieaktywnego klonu w tym samym atomowym zapisie.',
      '{products} remain linked to the unchanged source.': '{products} pozostają połączone z niezmienionym źródłem.',
      'No sibling product remains on the source after this exact relink.': 'Po tym dokładnym ponownym połączeniu żaden produkt równorzędny nie pozostaje w źródle.',
      'I reviewed the selected product and every source-linked sibling.': 'Sprawdzono wybrany produkt i każdy produkt równorzędny połączony ze źródłem.',
      'The target starts independent and draft; the selected product is forced inactive. No intermediate detach or second network mutation occurs.': 'Cel rozpoczyna jako niezależna wersja robocza; wybrany produkt zostaje wymuszony jako nieaktywny. Nie występuje pośrednie odłączenie ani druga mutacja sieciowa.',
      'Choose every exact weekday this selling-price rule should cover.': 'Wybierz każdy dokładny dzień tygodnia objęty tą regułą ceny sprzedaży.',
      'This row contains closed-to-arrival or closed-to-departure semantics. ADMIN-C preserves them byte-for-byte and cannot disable the complete row. ADMIN-D owns that operational decision.': 'Ten wiersz zawiera semantykę zamknięcia przyjazdu lub wyjazdu. ADMIN-C zachowuje ją bajt w bajt i nie może wyłączyć całego wiersza. Ta decyzja operacyjna należy do ADMIN-D.',
      'Arrival/departure closure fields are read-only and preserved exactly. They are not evaluated by this pricing preview. Equal-priority pricing overlap is rejected by the server.': 'Pola zamknięcia przyjazdu / wyjazdu są tylko do odczytu i dokładnie zachowywane. Ten podgląd cen ich nie uwzględnia. Serwer odrzuca nakładające się ceny o równym priorytecie.',
      'protected legacy price': 'chroniona cena legacy',
      'No price/stay change': 'Brak zmiany ceny / pobytu',
      'Set exact value': 'Ustaw dokładną wartość',
      'Clear configured override / inherit': 'Wyczyść skonfigurowane nadpisanie / dziedzicz',
      'Value': 'Wartość',
      'Exact pricing provenance': 'Pochodzenie dokładnej ceny',
      'No pricing override author yet': 'Brak autora nadpisania ceny',
      'This may be an operational Calendar row. Calendar provenance is intentionally separate and is not presented as the source of a price.': 'To może być operacyjny wiersz Kalendarza. Jego pochodzenie jest celowo oddzielone i nie jest przedstawiane jako źródło ceny.',
      'Pricing audit context': 'Kontekst audytu ceny',
      'Reason for this price/stay configuration': 'Powód tej konfiguracji ceny / pobytu',
      'Required for every exact-date price/stay Review, including explicit CLEAR. Operational Calendar reasons remain separate.': 'Wymagany przy każdej weryfikacji ceny / pobytu dla konkretnej daty, także przy jawnym WYCZYŚĆ. Powody operacyjne Kalendarza pozostają oddzielne.',
      'Pricing override expires': 'Nadpisanie ceny wygasa',
      'Optional. If set, it must be a future instant and applies only to price/stay resolution.': 'Opcjonalne. Jeśli ustawione, musi wskazywać przyszły moment i dotyczy wyłącznie wyznaczania ceny / pobytu.',
      'This row also contains Calendar availability semantics. Pricing Save preserves closure, arrival/departure and availability fields byte-for-byte; this editor cannot disable or erase them.': 'Ten wiersz zawiera także semantykę dostępności Kalendarza. Zapis ceny zachowuje bajt w bajt pola zamknięcia, przyjazdu / wyjazdu i dostępności; ten edytor nie może ich wyłączyć ani usunąć.',
      'No price/stay change preserves an unconfigured field as null. CLEAR is an explicit reviewed instruction and is never inferred.': 'Brak zmiany ceny / pobytu zachowuje nieskonfigurowane pole jako null. WYCZYŚĆ jest jawną sprawdzoną instrukcją i nigdy nie jest domyślne.',
      '{field} is invalid.': 'Pole {field} jest nieprawidłowe.',
      'Price/stay overrides cleared; the operational Calendar row remains.': 'Nadpisania ceny / pobytu wyczyszczono; operacyjny wiersz Kalendarza pozostaje.',
      'Price-only exact-date row removed.': 'Usunięto wiersz konkretnej daty zawierający wyłącznie cenę.',
      'All six price/stay fields are cleared in one reviewed action. Closure, CTA, CTD and inventory semantics remain byte-for-byte on the same exact Calendar row.': 'Wszystkie sześć pól ceny / pobytu jest czyszczonych w jednym sprawdzonym działaniu. Semantyka zamknięcia, CTA, CTD i zapasów pozostaje bajt w bajt w tym samym dokładnym wierszu Kalendarza.',
      'This exact row contains price/stay configuration only. The server may remove it after binding its full reviewed original state.': 'Ten dokładny wiersz zawiera wyłącznie konfigurację ceny / pobytu. Serwer może go usunąć po powiązaniu pełnego sprawdzonego stanu pierwotnego.',
      'The existing exact Room/date row was reused. Only price and stay SET/CLEAR fields change; Calendar closure, CTA, CTD and availability semantics are preserved byte-for-byte.': 'Ponownie użyto istniejącego dokładnego wiersza pokoju / daty. Zmieniają się tylko pola ceny i pobytu USTAW / WYCZYŚĆ; semantyka zamknięcia, CTA, CTD i dostępności Kalendarza jest zachowana bajt w bajt.',
      'This price-only editor writes no Calendar closure, CTA, CTD or inventory state.': 'Ten edytor wyłącznie cenowy nie zapisuje zamknięcia Kalendarza, CTA, CTD ani stanu zapasów.',
      'Enter units': 'Podaj jednostki',
      'For example 3, 2': 'Na przykład 3, 2',
      'For example 2, 2': 'Na przykład 2, 2',
      'Comma-separated exact per-unit counts. Leave blank only for customer choice.': 'Dokładne liczby na jednostkę oddziel przecinkami. Pozostaw puste tylko dla wyboru klienta.',
      'May differ from physical allocation only under an explicitly reviewed commercial contract.': 'Może różnić się od przydziału fizycznego tylko na podstawie jawnie sprawdzonego kontraktu handlowego.',
      'Customer chooses one Room Type': 'Klient wybiera jeden typ pokoju',
      'Required multi-room bundle': 'Wymagany pakiet wielu pokoi',
      'Guests from': 'Goście od',
      'Guests to': 'Goście do',
      'Exact Room Type allocation': 'Dokładny przydział typów pokoi',
      '+ Room Type': '+ Typ pokoju',
      'Add each exact Room Type explicitly. No Room, unit count or guest allocation is inferred.': 'Dodaj każdy dokładny typ pokoju jawnie. Żaden pokój, liczba jednostek ani przydział gości nie są domyślne.',
      'Per-unit guest counts must be comma-separated positive whole numbers.': 'Liczby gości na jednostkę muszą być dodatnimi liczbami całkowitymi oddzielonymi przecinkami.',
      'Units required must be a whole number from 1 to 50.': 'Liczba wymaganych jednostek musi być liczbą całkowitą od 1 do 50.',
      'Required bundles need exact physical and pricing guests per unit.': 'Wymagane pakiety potrzebują dokładnej liczby gości fizycznych i cenowych na jednostkę.',
      'Customer-choice options use one unit and requested occupancy; leave both per-unit guest fields blank.': 'Opcje wyboru klienta używają jednej jednostki i żądanego obłożenia; oba pola gości na jednostkę pozostaw puste.',
      'Per-unit guest-count entries must match Units required exactly.': 'Liczba wpisów gości na jednostkę musi dokładnie odpowiadać liczbie wymaganych jednostek.',
      'Add at least one exact Room Type allocation item.': 'Dodaj co najmniej jeden dokładny element przydziału typu pokoju.',
      'Each Room Type may appear once inside an allocation rule.': 'Każdy typ pokoju może wystąpić w regule przydziału tylko raz.',
      'Every allocation item needs an exact Room Type and valid sort order.': 'Każdy element przydziału wymaga dokładnego typu pokoju i prawidłowej kolejności sortowania.',
      'Physical guest counts and pricing occupancy are displayed separately. The complete item set is protected by its exact fingerprint.': 'Liczby gości fizycznych i obłożenie cenowe są wyświetlane oddzielnie. Pełny zestaw elementów jest chroniony dokładnym odciskiem.',
      'Public request': 'Żądanie publiczne',
      'Architecture authority': 'Wiążąca architektura',
      'OFF': 'WYŁ.',
      'No reviewed inclusions': 'Brak sprawdzonych składników',
      'Unavailable': 'Niedostępne',
      'Blocked': 'Zablokowane',
      'Not resolved': 'Nierozstrzygnięte',
      'Pricing conflict needs review': 'Konflikt cen wymaga sprawdzenia',
      'Nothing was overwritten or retried. Compare the exact original, current and requested values, then reopen the editor from the fresh snapshot.': 'Niczego nie nadpisano ani nie ponowiono. Porównaj dokładne wartości pierwotne, bieżące i żądane, a następnie otwórz edytor ponownie z aktualnego obrazu.',
      'The fresh pricing snapshot is now loaded. This conflict screen performs no mutation.': 'Aktualny obraz cen został załadowany. Ten ekran konfliktu nie wykonuje żadnej mutacji.',
      'Review the property currency before configuring a fallback price.': 'Sprawdź walutę obiektu przed konfiguracją ceny zapasowej.',
      'Review the property currency before creating a pricing schedule.': 'Sprawdź walutę obiektu przed utworzeniem harmonogramu cen.',
      'Choose a same-currency room-occupancy schedule that is available for this exact product.': 'Wybierz dostępny dla tego dokładnego produktu harmonogram obłożenia pokoju w tej samej walucie.',
      'An active external-redirect product requires its exact reviewed HTTPS redirect URL.': 'Aktywny produkt z przekierowaniem zewnętrznym wymaga dokładnego sprawdzonego adresu przekierowania HTTPS.',
      'Choose an unused exact pair and a valid stored base rate.': 'Wybierz nieużywaną dokładną parę i prawidłową zapisaną stawkę bazową.',
      'Detach this shared schedule until at most one product remains before changing it to independent.': 'Przed zmianą harmonogramu na niezależny odłączaj go, aż pozostanie najwyżej jeden produkt.',
      'Review and acknowledge every linked Room Rate affected by this schedule edit.': 'Sprawdź i potwierdź każdą połączoną stawkę pokoju objętą edycją harmonogramu.',
      'Review and acknowledge every exact source-linked Room Rate before cloning.': 'Przed klonowaniem sprawdź i potwierdź każdą dokładną stawkę pokoju połączoną ze źródłem.',
      'No editable Room Rate product is available. Accepted legacy products are protected.': 'Brak edytowalnego produktu stawki pokoju. Zatwierdzone produkty legacy są chronione.',
      'No editable exact Room Rate product is available.': 'Brak edytowalnego dokładnego produktu stawki pokoju.',
      'Accepted Rate Plan': 'Zatwierdzony plan taryfowy',
      'Accepted Room Rate product': 'Zatwierdzony produkt stawki pokoju',
      'Accepted allocation rule': 'Zatwierdzona reguła przydziału',
      'Accepted exact-date pricing': 'Zatwierdzone ceny dla konkretnej daty',
      'Accepted occupancy / LOS tiers': 'Zatwierdzone progi obłożenia / długości pobytu',
      'Accepted pricing schedule': 'Zatwierdzony harmonogram cen',
      'Accepted property pricing fallback': 'Zatwierdzona zapasowa cena obiektu',
      'Accepted seasonal / weekday rule': 'Zatwierdzona reguła sezonowa / dnia tygodnia',
      'Protected Rate Plan': 'Chroniony plan taryfowy',
      'Protected Room Rate': 'Chroniona stawka pokoju',
      'Protected allocation rule': 'Chroniona reguła przydziału',
      'Protected exact-date price': 'Chroniona cena dla konkretnej daty',
      'Protected pricing schedule': 'Chroniony harmonogram cen',
      'Protected property pricing fallback': 'Chroniona zapasowa cena obiektu',
      'Protected seasonal rule': 'Chroniona reguła sezonowa',
      'Reference pricing schedule': 'Referencyjny harmonogram cen',
      'Read-only occupancy / LOS tiers': 'Progi obłożenia / długości pobytu tylko do odczytu',
      'Active Rate Plans require reviewed names and descriptions in PL, EN and HE. Save incomplete content as draft or inactive.': 'Aktywne plany taryfowe wymagają sprawdzonych nazw i opisów w PL, EN i HE. Niepełną treść zapisz jako wersję roboczą lub nieaktywną.',
      'Add a date range, weekdays and selling price.': 'Dodaj zakres dat, dni tygodnia i cenę sprzedaży.',
      'Create a Rate Plan, then connect it to an exact Room Type.': 'Utwórz plan taryfowy, a następnie połącz go z dokładnym typem pokoju.',
      'Create a Room Type before adding allocation rules.': 'Utwórz typ pokoju przed dodaniem reguł przydziału.',
      'Create a draft occupancy / length-of-stay schedule or use independent product tiers.': 'Utwórz roboczy harmonogram obłożenia / długości pobytu albo użyj niezależnych progów produktu.',
      'Create an inactive draft before connecting Room products.': 'Utwórz nieaktywną wersję roboczą przed połączeniem produktów pokoi.',
      'Create at least one Room Type and Rate Plan before connecting a Room Rate product.': 'Przed połączeniem produktu stawki pokoju utwórz co najmniej jeden typ pokoju i plan taryfowy.',
      'Create draft rules before activation and preview.': 'Przed aktywacją i podglądem utwórz reguły robocze.',
      'Deploy and verify the ADMIN-C pricing foundation before editing normalized prices.': 'Wdróż i zweryfikuj fundament cen ADMIN-C przed edycją znormalizowanych cen.',
      'Enter explicit priority': 'Podaj jawny priorytet',
      'Enter reviewed selling price': 'Podaj sprawdzoną cenę sprzedaży',
      'Optional HTTPS URL': 'Opcjonalny adres HTTPS',
      'No override': 'Brak nadpisania',
      'Not used for an exact bundle': 'Nieużywane dla dokładnego pakietu',
      'Only a room-occupancy schedule can be cloned into the Room pricing control plane.': 'Do panelu cen pokoi można sklonować tylko harmonogram obłożenia pokoju.',
      'Only the Rate Plan business content is copied. No Room Rate product, activation, booking, payment or commission relationship is copied.': 'Kopiowana jest tylko treść biznesowa planu taryfowego. Nie są kopiowane produkty stawek pokoi ani relacje aktywacji, rezerwacji, płatności lub prowizji.',
      'Every Room Type / Rate Plan pair already has a product. Create another Room Type or Rate Plan first.': 'Każda para typu pokoju i planu taryfowego ma już produkt. Najpierw utwórz kolejny typ pokoju lub plan taryfowy.',
      'Rate Plan duplicated as a separate draft.': 'Plan taryfowy zduplikowano jako oddzielną wersję roboczą.',
      'Rate Plan name in English is required.': 'Nazwa planu taryfowego w języku angielskim jest wymagana.',
      'Pricing schedule code': 'Kod harmonogramu cen',
      'Pricing schedule created as a shadow draft.': 'Harmonogram cen utworzono jako równoległą wersję roboczą.',
      'Pricing schedule updated.': 'Harmonogram cen został zaktualizowany.',
      'Schedule name in English is required.': 'Nazwa harmonogramu w języku angielskim jest wymagana.',
      'Choose shared or independent ownership for the new schedule.': 'Wybierz współdzieloną lub niezależną własność nowego harmonogramu.',
      'Independent Room Rate tiers updated atomically.': 'Niezależne progi stawki pokoju zaktualizowano atomowo.',
      'Independent pricing schedule cloned and linked to the selected inactive product.': 'Niezależny harmonogram cen sklonowano i połączono z wybranym nieaktywnym produktem.',
      'Room Rate product created as a shadow draft.': 'Produkt stawki pokoju utworzono jako równoległą wersję roboczą.',
      'Room Rate product duplicated as an inert draft.': 'Produkt stawki pokoju zduplikowano jako nieaktywną wersję roboczą.',
      'Room Rate product updated.': 'Produkt stawki pokoju został zaktualizowany.',
      'Exact-date price created.': 'Cena dla konkretnej daty została utworzona.',
      'Exact-date price updated.': 'Cena dla konkretnej daty została zaktualizowana.',
      'Seasonal / weekday price created.': 'Cena sezonowa / dnia tygodnia została utworzona.',
      'Seasonal / weekday price updated.': 'Cena sezonowa / dnia tygodnia została zaktualizowana.',
      'Seasonal / weekday rule disabled.': 'Reguła sezonowa / dnia tygodnia została wyłączona.',
      'Guest allocation created as a shadow draft.': 'Przydział gości utworzono jako równoległą wersję roboczą.',
      'Guest allocation updated.': 'Przydział gości został zaktualizowany.',
      'Review Room Rate product': 'Sprawdź produkt stawki pokoju',
      'Review duplicated Rate Plan': 'Sprawdź zduplikowany plan taryfowy',
      'Review duplicated Room Rate product': 'Sprawdź zduplikowany produkt stawki pokoju',
      'Review complete independent tier set': 'Sprawdź pełny niezależny zestaw progów',
      'Review pricing schedule': 'Sprawdź harmonogram cen',
      'Review new pricing schedule': 'Sprawdź nowy harmonogram cen',
      'Review schedule clone': 'Sprawdź klon harmonogramu',
      'Review clone for this product': 'Sprawdź klon dla tego produktu',
      'Review fresh clone for this product': 'Sprawdź aktualny klon dla tego produktu',
      'Review seasonal / weekday rule': 'Sprawdź regułę sezonową / dnia tygodnia',
      'Review new seasonal / weekday rule': 'Sprawdź nową regułę sezonową / dnia tygodnia',
      'Review seasonal-rule disable': 'Sprawdź wyłączenie reguły sezonowej',
      'Review exact-date price': 'Sprawdź cenę dla konkretnej daty',
      'Review new exact-date price': 'Sprawdź nową cenę dla konkretnej daty',
      'Review exact-date price on fresh Calendar row': 'Sprawdź cenę dla konkretnej daty w aktualnym wierszu Kalendarza',
      'Review clearing exact-date pricing': 'Sprawdź wyczyszczenie ceny dla konkretnej daty',
      'Review guest allocation': 'Sprawdź przydział gości',
      'Review new guest allocation': 'Sprawdź nowy przydział gości',
      'Review and acknowledge the exact source-link impact.': 'Sprawdź i potwierdź dokładny wpływ połączenia źródłowego.',
      'Save content, relationship or tier edits first, then disable this pricing object in a separate explicit Review.': 'Najpierw zapisz zmiany treści, relacji lub progów, a następnie wyłącz ten obiekt cenowy w oddzielnej jawnej weryfikacji.',
      'Save seasonal-price edits first, then disable this rule in a separate explicit Review.': 'Najpierw zapisz zmiany ceny sezonowej, a następnie wyłącz tę regułę w oddzielnej jawnej weryfikacji.',
      'No pricing fields changed. Nothing needs Review or Save.': 'Żadne pole cenowe nie zostało zmienione. Nie trzeba niczego sprawdzać ani zapisywać.',
      'Fresh non-overlapping values were preserved. Review this rebuilt plan and explicitly Save once.': 'Zachowano aktualne, nienakładające się wartości. Sprawdź odbudowany plan i jawnie zapisz go raz.',
      'The complete set is protected by its exact child fingerprint. No missing occupancy can silently fall back to the base rate.': 'Pełny zestaw jest chroniony dokładnym odciskiem elementów podrzędnych. Brakujące obłożenie nie może po cichu przejść na stawkę bazową.',
      'The linked reusable schedule remains authoritative. This exact full-set update only changes dormant retained tiers.': 'Połączony harmonogram wielokrotnego użytku pozostaje wiążący. Ta dokładna aktualizacja pełnego zestawu zmienia tylko zachowane uśpione progi.',
      'This complete rule is reviewed in the Pricing control plane. Calendar has no second price-rule writer.': 'Pełna reguła jest sprawdzana w panelu cen. Kalendarz nie ma drugiego mechanizmu zapisu reguł cenowych.',
      'This status-only disable binds the complete price, stay and Calendar restriction state. No Calendar-owned CTA/CTD restriction is present.': 'Wyłączenie obejmujące tylko status wiąże pełny stan ceny, pobytu i ograniczeń Kalendarza. Nie ma ograniczenia CTA/CTD zarządzanego przez Kalendarz.',
      'The first reviewed pricing mutation will appear here.': 'Tutaj pojawi się pierwsza sprawdzona mutacja cen.',
      'Load the exact Pricing control before requesting a preview.': 'Przed żądaniem podglądu załaduj dokładny panel cen.',
      'The server preview could not be confirmed.': 'Nie udało się potwierdzić podglądu serwera.',
      'Fresh pricing has a genuine conflict.': 'Aktualne ceny zawierają rzeczywisty konflikt.',
      'Fresh pricing has a genuine conflict. Nothing was overwritten or retried.': 'Aktualne ceny zawierają rzeczywisty konflikt. Niczego nie nadpisano ani nie ponowiono.',
      'The same pricing field changed after Review.': 'To samo pole cenowe zmieniło się po sprawdzeniu.',
      'The same pricing field changed after Review. Nothing was overwritten or retried.': 'To samo pole cenowe zmieniło się po sprawdzeniu. Niczego nie nadpisano ani nie ponowiono.',
      'The atomic clone and exact product relink are already committed. No mutation was retried.': 'Atomowy klon i dokładne ponowne połączenie produktu są już zatwierdzone. Nie ponowiono żadnej mutacji.',
      'The atomic clone result is only partially present or differs from the reviewed target.': 'Wynik atomowego klonowania jest obecny tylko częściowo albo różni się od sprawdzonego celu.',
      'The selected product is no longer linked to the exact source schedule.': 'Wybrany produkt nie jest już połączony z dokładnym harmonogramem źródłowym.',
      'This exact Room Rate no longer has a reusable schedule to clone.': 'Ta dokładna stawka pokoju nie ma już harmonogramu wielokrotnego użytku do sklonowania.',
      'The source pricing schedule is no longer available.': 'Źródłowy harmonogram cen nie jest już dostępny.',
      'This Room Rate tier set is not editable.': 'Tego zestawu progów stawki pokoju nie można edytować.',
      'Admin': 'Administrator',
      'Partner': 'Partner',
      'Calendar sync': 'Synchronizacja Kalendarza',
      'System': 'System',
      'create': 'utworzono',
      'update': 'zaktualizowano',
      'disable': 'wyłączono',
      'duplicate': 'zduplikowano',
      'delete': 'usunięto',
      'Pricing schedule': 'Harmonogram cen',
      'Exact-date price': 'Cena dla konkretnej daty',
      'Seasonal / weekday rule': 'Reguła sezonowa / dnia tygodnia',
      'Property fallback price': 'Zapasowa cena obiektu',
      'Room Rate product': 'Produkt stawki pokoju',
      'Unresolved requirement': 'Nierozstrzygnięte wymaganie',
      'Mon': 'Pon.',
      'Tue': 'Wt.',
      'Wed': 'Śr.',
      'Thu': 'Czw.',
      'Fri': 'Pt.',
      'Sat': 'Sob.',
      'Sun': 'Niedz.',
      'pricing': 'cena',
      'Property booking mode: {mode}. A Rate Plan override is explicit and server-validated.': 'Tryb rezerwacji obiektu: {mode}. Nadpisanie planu taryfowego jest jawne i sprawdzane przez serwer.',
      'A Calendar row for the exact Room/date appeared after Review. Its operational fields and any unrequested price/stay fields are preserved. Inspect this fresh explicit UPDATE Review; nothing was retried.': 'Po sprawdzeniu pojawił się wiersz Kalendarza dla dokładnego pokoju / daty. Zachowano jego pola operacyjne oraz nieżądane pola ceny / pobytu. Sprawdź nową jawną weryfikację AKTUALIZACJI; niczego nie ponowiono.',
      'The source schedule changed; inspect this fresh clone Review. Nothing was retried.': 'Harmonogram źródłowy się zmienił; sprawdź nową weryfikację klonu. Niczego nie ponowiono.',
      '{entity} changed after Review. The overlapping fields were not overwritten.': 'Element {entity} zmienił się po sprawdzeniu. Nakładające się pola nie zostały nadpisane.',
      'This complete tier-set replacement affects: {products}. The exact child and link fingerprints are protected.': 'Ta pełna wymiana zestawu progów dotyczy: {products}. Dokładne odciski elementów podrzędnych i połączeń są chronione.',
      'This is a complete atomic tier-set Review. Missing tier coverage fails closed; base pricing is not used as a fallback.': 'To kompletna atomowa weryfikacja zestawu progów. Brak pokrycia progu bezpiecznie blokuje cenę; cena bazowa nie jest używana jako zapasowa.',
      'Unchanged for sibling products': 'Bez zmian dla produktów równorzędnych',
      'New independent schedule name': 'Nazwa nowego niezależnego harmonogramu',
      'PROTECTED': 'CHRONIONE',
      'schedule': 'harmonogram',
      '{name} tier matrix': 'Macierz progów: {name}',
    }),
    he: Object.freeze({
      'Select all': 'בחר הכול',
      'Clear all': 'נקה בחירה',
      'Select changed': 'בחר שורות ששונו',
      '{count} rows': '{count} שורות',
      '{count} selected': '{count} נבחרו',
      '{count} changed': '{count} שונו',
      'Only changed selected prices will be sent for Review.': 'רק מחירים שנבחרו ושונו יישלחו לבדיקה.',
      'Select at least one price.': 'יש לבחור מחיר אחד לפחות.',
      'Change at least one selected price before building the Review.': 'יש לשנות לפחות מחיר נבחר אחד לפני הכנת הבדיקה.',
      'Enter a reason of 3–500 characters on one line.': 'יש להזין סיבה בשורה אחת, באורך 3–500 תווים.',
      'Enter valid selected prices from EUR 10 to EUR 9999999999.99, with at most two decimal places.': 'יש להזין מחירים נבחרים תקינים בין 10 ל־9999999999.99 אירו, עם עד שתי ספרות אחרי הנקודה.',
      'Building the Review…': 'מכין את הבדיקה…',
      'The Review response could not be confirmed. No Apply was called and nothing was retried. Check the request status before preparing another Review; the server may have stored it.': 'לא ניתן היה לאמת את התשובה לבדיקה. לא בוצעה החלה ולא נשלחה בקשה חוזרת. יש לבדוק את מצב הבקשה לפני הכנת בדיקה נוספת; ייתכן שהשרת שמר אותה.',
      'The server rejected this Review. No Apply was called. Check your access and reload pricing before preparing another Review.': 'השרת דחה את הבדיקה. לא בוצעה החלה. יש לבדוק את ההרשאות ולטעון מחדש את התמחור לפני הכנת בדיקה נוספת.',
      'Guests': 'אורחים',
      'From nights': 'החל ממספר לילות',
      'Enabled tier': 'מדרגה פעילה',
      'Remove occupancy tier': 'הסר מדרגת תפוסה',
      'No active occupancy / stay tiers.': 'אין מדרגות תפוסה / שהייה פעילות.',
      'Occupancy and length-of-stay pricing matrix': 'מטריצת תמחור לפי תפוסה ומשך שהייה',
      '{count}+ night': '{count}+ לילה',
      '{count}+ nights': '{count}+ לילות',
      'Not configured': 'לא הוגדר',
      'For a stay length, the highest configured threshold not exceeding the stay applies to the complete stay. Missing guest or threshold coverage fails closed; the base rate is not a fallback.': 'למשך שהייה נתון, הסף המוגדר הגבוה ביותר שאינו עולה על משך השהייה חל על כל השהייה. היעדר כיסוי לאורחים או לסף נחסם בבטחה; מחיר הבסיס אינו ברירת מחדל.',
      'Shared': 'משותף',
      'Independent': 'עצמאי',
      'tiers': 'מדרגות',
      'occupancy / LOS tier': 'מדרגת תפוסה / משך שהייה',
      'occupancy / LOS tiers': 'מדרגות תפוסה / משך שהייה',
      'No active schedule or independent tier set': 'אין לוח פעיל או קבוצת מדרגות עצמאית',
      'No linked schedule, active independent tier or positive Room base price': 'אין לוח מקושר, מדרגה עצמאית פעילה או מחיר בסיס חיובי לחדר',
      'Configure a positive Room source or reviewed active property fallback': 'הגדר מקור חיובי לחדר או ברירת מחדל פעילה ומאושרת לנכס',
      'Stored base rate: {price} · not authoritative while this pricing source is linked.': 'מחיר בסיס שמור: {price} · אינו מקור הסמכות כל עוד מקור תמחור זה מקושר.',
      'Schedule provenance: {source}.': 'מקור הלוח: {source}.',
      'Tier provenance: {source}.': 'מקור המדרגות: {source}.',
      '{count} minimum billable guest': '{count} אורח מינימלי לחיוב',
      '{count} minimum billable guests': '{count} אורחים מינימליים לחיוב',
      'up to {count}': 'עד {count}',
      'manual clone': 'עותק ידני',
      'reviewed legacy preview': 'תצוגת legacy מאושרת',
      'system source': 'מקור מערכת',
      'manual': 'ידני',
      '{count} linked product': '{count} מוצר מקושר',
      '{count} linked products': '{count} מוצרים מקושרים',
      'Not linked': 'לא מקושר',
      'This provider-derived source is read-only. A clone creates a separate manual draft without mutating the source.': 'מקור זה שמגיע מספק הוא לקריאה בלבד. שכפול יוצר טיוטה ידנית נפרדת בלי לשנות את המקור.',
      'This accepted legacy-parity schedule is immutable. Its exact reviewed tier graph remains inactive while legacy pricing is authoritative.': 'לוח תאימות legacy מאושר זה אינו ניתן לשינוי. גרף המדרגות המדויק שנבדק נשאר לא פעיל כל עוד תמחור legacy הוא מקור הסמכות.',
      '{count} Room product': '{count} מוצר חדר',
      '{count} Room products': '{count} מוצרי חדר',
      'No price inclusions configured': 'לא הוגדרו פריטים כלולים במחיר',
      'Every day': 'כל יום',
      'priority': 'קדימות',
      'protected legacy price': 'מחיר legacy מוגן',
      'manual source': 'מקור ידני',
      'read-only': 'לקריאה בלבד',
      'No price / stay override yet': 'אין עדיין עקיפת מחיר / שהייה',
      'Clear price override': 'נקה עקיפת מחיר',
      'Price inherited': 'מחיר בירושה',
      'Clear minimum stay': 'נקה שהייה מינימלית',
      'Clear maximum stay': 'נקה שהייה מרבית',
      'No stay override': 'אין עקיפת שהייה',
      'No pricing author yet': 'אין עדיין מחבר תמחור',
      '{minimum}–{maximum} guests': '{minimum}–{maximum} אורחים',
      'shared operational Calendar row': 'שורת לוח שנה תפעולית משותפת',
      'customer choice': 'בחירת לקוח',
      'requested occupancy': 'תפוסה מבוקשת',
      '{count} active physical unit': '{count} יחידה פיזית פעילה',
      '{count} active physical units': '{count} יחידות פיזיות פעילות',
      '{count} pooled unit': '{count} יחידה מאוגדת',
      '{count} pooled units': '{count} יחידות מאוגדות',
      'child policy inherited': 'מדיניות ילדים עוברת בירושה',
      'children from age {age}': 'ילדים מגיל {age}',
      'capacity {count}': 'קיבולת {count}',
      'capacity not reviewed': 'הקיבולת לא נבדקה',
      'Room operating basis unavailable': 'בסיס התפעול של החדר אינו זמין',
      'If a Room product has no linked schedule, active independent tiers or positive base rate, preview fails closed. Legacy party pricing is never guessed as this fallback.': 'אם למוצר חדר אין לוח מקושר, מדרגות עצמאיות פעילות או מחיר בסיס חיובי, התצוגה נחסמת בבטחה. תמחור legacy לקבוצה לעולם אינו מוסק כברירת מחדל זו.',
      'Used only after no schedule tier, independent tier or positive Room base price resolves. This normalized shadow value never reads or modifies legacy party pricing.': 'משמש רק כאשר אין מדרגת לוח, מדרגה עצמאית או מחיר בסיס חיובי לחדר שנפתרו. ערך הצל המנורמל הזה לעולם אינו קורא או משנה תמחור legacy לקבוצה.',
      'Server pricing precedence · layer 5': 'קדימות תמחור השרת · שכבה 5',
      'Last normalized selling-price fallback': 'ברירת המחדל המנורמלת האחרונה למחיר מכירה',
      'This price is used only when the exact Room Rate has no linked schedule tier, active independent tier or positive base nightly rate. It never derives from or replaces legacy party pricing.': 'מחיר זה משמש רק כאשר למחיר החדר המדויק אין מדרגת לוח מקושרת, מדרגה עצמאית פעילה או מחיר בסיס חיובי ללילה. הוא לעולם אינו נגזר מתמחור legacy ואינו מחליף אותו.',
      'Fallback nightly selling price': 'מחיר מכירה חלופי ללילה',
      'Enter reviewed positive price': 'הזן מחיר חיובי שנבדק',
      'Locked to the reviewed property currency.': 'נעול למטבע הנכס שנבדק.',
      'Review fallback price': 'בדוק מחיר חלופי',
      'Review property fallback disable': 'בדוק השבתת מחיר ברירת המחדל של הנכס',
      'Review new property fallback price': 'בדוק מחיר ברירת מחדל חדש לנכס',
      'Property fallback price disabled.': 'מחיר ברירת המחדל של הנכס הושבת.',
      'Property fallback price updated.': 'מחיר ברירת המחדל של הנכס עודכן.',
      'Property fallback price created as a shadow draft.': 'מחיר ברירת המחדל של הנכס נוצר כטיוטת צל.',
      'The server uses this only as normalized precedence layer 5. Legacy pricing, public flags, commission and payment behavior remain unchanged.': 'השרת משתמש בערך זה רק כשכבת קדימות מנורמלת 5. תמחור legacy, דגלים ציבוריים, עמלות והתנהגות תשלום נשארים ללא שינוי.',
      'Activation blockers': 'חסמי הפעלה',
      'resolve blockers first': 'פתור תחילה את החסמים',
      'Active is allowed only when the exact server readiness checks pass. This does not switch public Hotels V2 on.': 'מצב פעיל מותר רק לאחר שבדיקות המוכנות המדויקות בשרת עוברות. פעולה זו אינה מפעילה את Hotels V2 הציבורי.',
      'Resolve activation blockers first: {blockers}.': 'פתור תחילה את חסמי ההפעלה: {blockers}.',
      'Explicitly acknowledge this active pricing state before Review.': 'אשר במפורש את מצב התמחור הפעיל לפני הבדיקה.',
      'Protected accepted contract': 'חוזה מאושר ומוגן',
      'This exact accepted legacy-parity Hotel pricing graph is read-only in ADMIN-C. No clone, draft, rule, exact-date or allocation mutation is available here.': 'גרף תמחור המלון המדויק והמאושר לתאימות legacy הוא לקריאה בלבד ב־ADMIN-C. אין כאן שינוי של שכפול, טיוטה, כלל, תאריך מדויק או הקצאה.',
      'This exact protected object cannot be edited or activated through ADMIN-C. Clone a supported schedule or create a separate draft contract when the server readiness rules allow it.': 'אי אפשר לערוך או להפעיל אובייקט מוגן מדויק זה דרך ADMIN-C. שכפל לוח נתמך או צור חוזה טיוטה נפרד כאשר כללי המוכנות בשרת מאפשרים זאת.',
      '7 Kamares generic ADMIN-C pricing is protected. Use the reviewed independent Room pricing editor.': 'התמחור הכללי של 7 Kamares ב־ADMIN-C מוגן. השתמש בעורך התמחור העצמאי המאושר של החדרים.',
      'Only same-currency manual room-occupancy schedules are newly attachable. Existing nonmanual links may be retained or detached, and their source can be cloned into a separate manual draft. A direct schedule-to-schedule switch is prohibited.': 'אפשר לקשר מחדש רק לוחות ידניים לתפוסת חדר באותו מטבע. אפשר להשאיר או לנתק קישורים קיימים שאינם ידניים, ולשכפל את המקור שלהם לטיוטה ידנית נפרדת. מעבר ישיר מלוח ללוח אסור.',
      'reference only': 'לעיון בלבד',
      'other currency': 'מטבע אחר',
      'clone to manual before attaching': 'שכפל לידני לפני הקישור',
      'already linked': 'כבר מקושר',
      'A linked schedule or active independent tiers makes this value non-authoritative.': 'לוח מקושר או מדרגות עצמאיות פעילות הופכים ערך זה ללא סמכותי.',
      'I reviewed every affected Room Rate link.': 'בדקתי כל קישור למחיר חדר שמושפע.',
      'This acknowledgement protects shared and independent schedule ownership.': 'אישור זה מגן על בעלות לוח משותפת ועצמאית.',
      'Attach to {schedule}': 'קשר אל {schedule}',
      'Detach from {schedule}': 'נתק מ־{schedule}',
      'Current affected products: {products}. This exact product will {action} that link set.': 'המוצרים שמושפעים כעת: {products}. המוצר המדויק הזה {action} את קבוצת הקישורים.',
      'join': 'יצטרף אל',
      'leave': 'יעזוב',
      'none': 'אין',
      'No pricing schedule link change.': 'אין שינוי בקישור לוח התמחור.',
      'Schedule link impact reviewed: {products}. The exact link fingerprint is protected.': 'השפעת קישור הלוח נבדקה: {products}. טביעת האצבע המדויקת של הקישורים מוגנת.',
      'currently no linked products': 'אין כעת מוצרים מקושרים',
      'The authoritative source is calculated on the server; browser totals and source labels are never trusted.': 'מקור הסמכות מחושב בשרת; סכומים ותוויות מקור מהדפדפן לעולם אינם נחשבים מהימנים.',
      'Only the stored base price and currency are copied. The new product starts draft and inactive with no schedule link, independent tiers, external redirect, inventory, bookings or activation.': 'רק מחיר הבסיס השמור והמטבע מועתקים. המוצר החדש מתחיל כטיוטה לא פעילה ללא קישור לוח, מדרגות עצמאיות, הפניה חיצונית, מלאי, הזמנות או הפעלה.',
      'Review duplicate': 'בדוק שכפול',
      'The exact target pair is unused. Schedule links, independent tiers, activation, inventory, bookings, rates beyond the stored base and external redirects are not copied.': 'צמד היעד המדויק אינו בשימוש. קישורי לוח, מדרגות עצמאיות, הפעלה, מלאי, הזמנות, מחירים מעבר לבסיס השמור והפניות חיצוניות אינם מועתקים.',
      'Retained but dormant while a reusable schedule is linked.': 'נשמר אך רדום כל עוד לוח לשימוש חוזר מקושר.',
      'Every occupancy / stay tier needs a unique positive guest count and threshold with a non-negative price.': 'כל מדרגת תפוסה / שהייה דורשת מספר אורחים וסף חיוביים וייחודיים עם מחיר שאינו שלילי.',
      'Application': 'יישום',
      'Property booking-party schedules remain read-only parity/reference data.': 'לוחות קבוצת ההזמנה של הנכס נשארים נתוני תאימות / ייחוס לקריאה בלבד.',
      'Sharing': 'שיתוף',
      'Choose schedule ownership': 'בחר בעלות על הלוח',
      'Independent · one Room product maximum': 'עצמאי · מוצר חדר אחד לכל היותר',
      'Shared · multiple products': 'משותף · מספר מוצרים',
      'Enter reviewed maximum': 'הזן מקסימום שנבדק',
      'Enter reviewed minimum': 'הזן מינימום שנבדק',
      'Occupancy / length-of-stay tiers': 'מדרגות תפוסה / משך שהייה',
      'The selected price applies to the complete stay. Configure a 1-night threshold only when the commercial contract explicitly supports one night.': 'המחיר שנבחר חל על כל השהייה. הגדר סף של לילה אחד רק כאשר החוזה המסחרי תומך בכך במפורש.',
      'Shared edit impact': 'השפעת עריכה משותפת',
      'I reviewed all {count} linked product.': 'בדקתי את המוצר המקושר האחד ({count}).',
      'I reviewed all {count} linked products.': 'בדקתי את כל {count} המוצרים המקושרים.',
      'The exact link fingerprint must remain unchanged through Save.': 'טביעת האצבע המדויקת של הקישורים חייבת להישאר ללא שינוי במהלך השמירה.',
      'Review schedule': 'בדוק לוח',
      'Retained but dormant': 'נשמר אך רדום',
      'Independent tiers authoritative when enabled': 'מדרגות עצמאיות הן מקור הסמכות כשהן פעילות',
      'A reusable schedule is currently linked and remains authoritative. These tiers are retained for a future reviewed detach; editing them does not change the current source.': 'לוח לשימוש חוזר מקושר כעת ונשאר מקור הסמכות. מדרגות אלה נשמרות לניתוק עתידי שנבדק; עריכתן אינה משנה את המקור הנוכחי.',
      'If at least one tier is enabled, missing guest / threshold coverage fails closed and the base rate is not a fallback.': 'אם לפחות מדרגה אחת פעילה, היעדר כיסוי לאורח / סף נחסם בבטחה ומחיר הבסיס אינו ברירת מחדל.',
      '{count} exact tier will be copied into a new unlinked draft. Room Rate links, activation and legacy-protection identity are not copied.': 'מדרגה מדויקת אחת ({count}) תועתק לטיוטה חדשה ולא מקושרת. קישורי מחירי חדר, הפעלה וזהות הגנת legacy אינם מועתקים.',
      '{count} exact tiers will be copied into a new unlinked draft. Room Rate links, activation and legacy-protection identity are not copied.': '{count} מדרגות מדויקות יועתקו לטיוטה חדשה ולא מקושרת. קישורי מחירי חדר, הפעלה וזהות הגנת legacy אינם מועתקים.',
      '{count} source-linked product': '{count} מוצר המקושר למקור',
      '{count} source-linked products': '{count} מוצרים המקושרים למקור',
      'Shared · reusable by multiple products': 'משותף · לשימוש חוזר במספר מוצרים',
      'The clone starts draft and unlinked. This choice does not activate or attach it.': 'השכפול מתחיל כטיוטה לא מקושרת. בחירה זו אינה מפעילה או מקשרת אותו.',
      'I reviewed the exact source link impact.': 'בדקתי את השפעת קישור המקור המדויקת.',
      'The linked products above remain on the unchanged source schedule; the new clone starts unlinked.': 'המוצרים המקושרים לעיל נשארים בלוח המקור ללא שינוי; השכפול החדש מתחיל ללא קישורים.',
      'Pricing schedule cloned as an unlinked {mode} draft.': 'לוח התמחור שוכפל כטיוטה {mode} לא מקושרת.',
      'Source version {version}, its complete tier set and exact linked-product fingerprint are rechecked by the server. Existing Room Rate links remain untouched.': 'השרת בודק מחדש את גרסת המקור {version}, את קבוצת המדרגות המלאה ואת טביעת האצבע המדויקת של המוצרים המקושרים. קישורי מחירי החדר הקיימים נשארים ללא שינוי.',
      'moves to clone': 'עובר לשכפול',
      'remains on source': 'נשאר במקור',
      'One atomic transaction creates an independent inactive clone and relinks only the selected product, which is forced inactive. {impact}.': 'עסקה אטומית אחת יוצרת שכפול עצמאי ולא פעיל ומקשרת מחדש רק את המוצר שנבחר, שנכפה כלא פעיל. {impact}.',
      'The source or selected product changed after Review. This is a fresh explicit Review; nothing was retried.': 'המקור או המוצר שנבחר השתנו לאחר הבדיקה. זוהי בדיקה מפורשת חדשה; שום דבר לא נוסה שוב.',
      'This product moves to a new independent inactive clone in the same atomic Save.': 'מוצר זה עובר לשכפול עצמאי ולא פעיל חדש באותה שמירה אטומית.',
      '{products} remain linked to the unchanged source.': '{products} נשארים מקושרים למקור ללא שינוי.',
      'No sibling product remains on the source after this exact relink.': 'אף מוצר אח לא נשאר במקור לאחר הקישור מחדש המדויק הזה.',
      'I reviewed the selected product and every source-linked sibling.': 'בדקתי את המוצר שנבחר ואת כל המוצרים האחים המקושרים למקור.',
      'The target starts independent and draft; the selected product is forced inactive. No intermediate detach or second network mutation occurs.': 'היעד מתחיל כעצמאי ובמצב טיוטה; המוצר שנבחר נכפה כלא פעיל. אין ניתוק ביניים או שינוי רשת שני.',
      'Choose every exact weekday this selling-price rule should cover.': 'בחר כל יום מדויק בשבוע שכלל מחיר המכירה צריך לכסות.',
      'This row contains closed-to-arrival or closed-to-departure semantics. ADMIN-C preserves them byte-for-byte and cannot disable the complete row. ADMIN-D owns that operational decision.': 'שורה זו מכילה משמעות של סגירה להגעה או לעזיבה. ADMIN-C שומר עליה בדיוק ואינו יכול להשבית את כל השורה. ההחלטה התפעולית שייכת ל־ADMIN-D.',
      'Arrival/departure closure fields are read-only and preserved exactly. They are not evaluated by this pricing preview. Equal-priority pricing overlap is rejected by the server.': 'שדות סגירת הגעה / עזיבה הם לקריאה בלבד ונשמרים בדיוק. תצוגת התמחור אינה מחשבת אותם. השרת דוחה חפיפת מחירים באותה קדימות.',
      'protected legacy price': 'מחיר legacy מוגן',
      'No price/stay change': 'אין שינוי במחיר / שהייה',
      'Set exact value': 'הגדר ערך מדויק',
      'Clear configured override / inherit': 'נקה עקיפה מוגדרת / קבל בירושה',
      'Value': 'ערך',
      'Exact pricing provenance': 'מקור התמחור המדויק',
      'No pricing override author yet': 'אין עדיין מחבר לעקיפת התמחור',
      'This may be an operational Calendar row. Calendar provenance is intentionally separate and is not presented as the source of a price.': 'ייתכן שזו שורת לוח שנה תפעולית. מקור לוח השנה מופרד בכוונה ואינו מוצג כמקור למחיר.',
      'Pricing audit context': 'הקשר ביקורת תמחור',
      'Reason for this price/stay configuration': 'הסיבה לתצורת מחיר / שהייה זו',
      'Required for every exact-date price/stay Review, including explicit CLEAR. Operational Calendar reasons remain separate.': 'נדרש לכל בדיקת מחיר / שהייה בתאריך מדויק, כולל ניקוי מפורש. סיבות תפעוליות של לוח השנה נשארות נפרדות.',
      'Pricing override expires': 'עקיפת התמחור פגה',
      'Optional. If set, it must be a future instant and applies only to price/stay resolution.': 'אופציונלי. אם מוגדר, חייב להיות מועד עתידי וחל רק על פתרון מחיר / שהייה.',
      'This row also contains Calendar availability semantics. Pricing Save preserves closure, arrival/departure and availability fields byte-for-byte; this editor cannot disable or erase them.': 'שורה זו מכילה גם משמעות של זמינות בלוח השנה. שמירת התמחור שומרת בדיוק על שדות סגירה, הגעה / עזיבה וזמינות; עורך זה אינו יכול להשבית או למחוק אותם.',
      'No price/stay change preserves an unconfigured field as null. CLEAR is an explicit reviewed instruction and is never inferred.': 'אין שינוי במחיר / שהייה שומר שדה לא מוגדר כ־null. ניקוי הוא הוראה מפורשת שנבדקה ולעולם אינו מוסק.',
      '{field} is invalid.': 'השדה {field} אינו תקין.',
      'Price/stay overrides cleared; the operational Calendar row remains.': 'עקיפות המחיר / שהייה נוקו; שורת לוח השנה התפעולית נשארת.',
      'Price-only exact-date row removed.': 'שורת התאריך המדויק שמכילה מחיר בלבד הוסרה.',
      'All six price/stay fields are cleared in one reviewed action. Closure, CTA, CTD and inventory semantics remain byte-for-byte on the same exact Calendar row.': 'כל ששת שדות המחיר / שהייה מנוקים בפעולה אחת שנבדקה. משמעות הסגירה, CTA, CTD והמלאי נשארת בדיוק באותה שורת לוח שנה.',
      'This exact row contains price/stay configuration only. The server may remove it after binding its full reviewed original state.': 'שורה מדויקת זו מכילה תצורת מחיר / שהייה בלבד. השרת רשאי להסיר אותה לאחר קישור מצבה המקורי המלא שנבדק.',
      'The existing exact Room/date row was reused. Only price and stay SET/CLEAR fields change; Calendar closure, CTA, CTD and availability semantics are preserved byte-for-byte.': 'נעשה שימוש חוזר בשורת החדר / תאריך המדויקת. רק שדות הגדרה / ניקוי של מחיר ושהייה משתנים; משמעות הסגירה, CTA, CTD והזמינות של לוח השנה נשמרת בדיוק.',
      'This price-only editor writes no Calendar closure, CTA, CTD or inventory state.': 'עורך המחיר בלבד אינו כותב סגירת לוח שנה, CTA, CTD או מצב מלאי.',
      'Enter units': 'הזן יחידות',
      'For example 3, 2': 'לדוגמה 3, 2',
      'For example 2, 2': 'לדוגמה 2, 2',
      'Comma-separated exact per-unit counts. Leave blank only for customer choice.': 'מספרים מדויקים לכל יחידה, מופרדים בפסיקים. השאר ריק רק לבחירת לקוח.',
      'May differ from physical allocation only under an explicitly reviewed commercial contract.': 'יכול להיות שונה מההקצאה הפיזית רק לפי חוזה מסחרי שנבדק במפורש.',
      'Customer chooses one Room Type': 'הלקוח בוחר סוג חדר אחד',
      'Required multi-room bundle': 'חבילת מספר חדרים נדרשת',
      'Guests from': 'אורחים מ־',
      'Guests to': 'אורחים עד',
      'Exact Room Type allocation': 'הקצאה מדויקת של סוג חדר',
      '+ Room Type': '+ סוג חדר',
      'Add each exact Room Type explicitly. No Room, unit count or guest allocation is inferred.': 'הוסף במפורש כל סוג חדר מדויק. אין הסקה של חדר, מספר יחידות או הקצאת אורחים.',
      'Per-unit guest counts must be comma-separated positive whole numbers.': 'מספרי אורחים ליחידה חייבים להיות מספרים שלמים חיוביים המופרדים בפסיקים.',
      'Units required must be a whole number from 1 to 50.': 'מספר היחידות הנדרש חייב להיות מספר שלם בין 1 ל־50.',
      'Required bundles need exact physical and pricing guests per unit.': 'חבילות נדרשות צריכות מספר מדויק של אורחים פיזיים ואורחי תמחור לכל יחידה.',
      'Customer-choice options use one unit and requested occupancy; leave both per-unit guest fields blank.': 'אפשרויות בחירת לקוח משתמשות ביחידה אחת ובתפוסה המבוקשת; השאר את שני שדות האורחים ליחידה ריקים.',
      'Per-unit guest-count entries must match Units required exactly.': 'מספר רשומות האורחים ליחידה חייב להתאים בדיוק למספר היחידות הנדרש.',
      'Add at least one exact Room Type allocation item.': 'הוסף לפחות פריט הקצאה מדויק אחד של סוג חדר.',
      'Each Room Type may appear once inside an allocation rule.': 'כל סוג חדר יכול להופיע פעם אחת בכלל הקצאה.',
      'Every allocation item needs an exact Room Type and valid sort order.': 'כל פריט הקצאה דורש סוג חדר מדויק וסדר מיון תקין.',
      'Physical guest counts and pricing occupancy are displayed separately. The complete item set is protected by its exact fingerprint.': 'מספרי האורחים הפיזיים ותפוסת התמחור מוצגים בנפרד. קבוצת הפריטים המלאה מוגנת בטביעת האצבע המדויקת שלה.',
      'Public request': 'בקשה ציבורית',
      'Architecture authority': 'ארכיטקטורה סמכותית',
      'OFF': 'כבוי',
      'No reviewed inclusions': 'אין פריטים כלולים שנבדקו',
      'Unavailable': 'לא זמין',
      'Blocked': 'חסום',
      'Not resolved': 'לא נפתר',
      'Pricing conflict needs review': 'קונפליקט תמחור דורש בדיקה',
      'Nothing was overwritten or retried. Compare the exact original, current and requested values, then reopen the editor from the fresh snapshot.': 'דבר לא נדרס ולא נוסה שוב. השווה את הערכים המקוריים, הנוכחיים והמבוקשים המדויקים ואז פתח מחדש את העורך מתמונת המצב העדכנית.',
      'The fresh pricing snapshot is now loaded. This conflict screen performs no mutation.': 'תמונת התמחור העדכנית נטענה. מסך הקונפליקט אינו מבצע שינוי.',
      'Review the property currency before configuring a fallback price.': 'בדוק את מטבע הנכס לפני הגדרת מחיר ברירת מחדל.',
      'Review the property currency before creating a pricing schedule.': 'בדוק את מטבע הנכס לפני יצירת לוח תמחור.',
      'Choose a same-currency room-occupancy schedule that is available for this exact product.': 'בחר לוח תפוסת חדר באותו מטבע שזמין למוצר המדויק הזה.',
      'An active external-redirect product requires its exact reviewed HTTPS redirect URL.': 'מוצר פעיל עם הפניה חיצונית דורש את כתובת ההפניה המדויקת ב־HTTPS שנבדקה.',
      'Choose an unused exact pair and a valid stored base rate.': 'בחר צמד מדויק שאינו בשימוש ומחיר בסיס שמור תקין.',
      'Detach this shared schedule until at most one product remains before changing it to independent.': 'נתק את הלוח המשותף עד שיישאר מוצר אחד לכל היותר לפני שינויו לעצמאי.',
      'Review and acknowledge every linked Room Rate affected by this schedule edit.': 'בדוק ואשר כל מחיר חדר מקושר שמושפע מעריכת הלוח.',
      'Review and acknowledge every exact source-linked Room Rate before cloning.': 'בדוק ואשר כל מחיר חדר מדויק המקושר למקור לפני השכפול.',
      'No editable Room Rate product is available. Accepted legacy products are protected.': 'אין מוצר מחיר חדר שניתן לעריכה. מוצרי legacy מאושרים מוגנים.',
      'No editable exact Room Rate product is available.': 'אין מוצר מחיר חדר מדויק שניתן לעריכה.',
      'Accepted Rate Plan': 'תוכנית מחיר מאושרת',
      'Accepted Room Rate product': 'מוצר מחיר חדר מאושר',
      'Accepted allocation rule': 'כלל הקצאה מאושר',
      'Accepted exact-date pricing': 'תמחור מאושר לתאריך מדויק',
      'Accepted occupancy / LOS tiers': 'מדרגות תפוסה / משך שהייה מאושרות',
      'Accepted pricing schedule': 'לוח תמחור מאושר',
      'Accepted property pricing fallback': 'ברירת מחדל מאושרת לתמחור הנכס',
      'Accepted seasonal / weekday rule': 'כלל עונתי / יום בשבוע מאושר',
      'Protected Rate Plan': 'תוכנית מחיר מוגנת',
      'Protected Room Rate': 'מחיר חדר מוגן',
      'Protected allocation rule': 'כלל הקצאה מוגן',
      'Protected exact-date price': 'מחיר מוגן לתאריך מדויק',
      'Protected pricing schedule': 'לוח תמחור מוגן',
      'Protected property pricing fallback': 'ברירת מחדל מוגנת לתמחור הנכס',
      'Protected seasonal rule': 'כלל עונתי מוגן',
      'Reference pricing schedule': 'לוח תמחור לייחוס',
      'Read-only occupancy / LOS tiers': 'מדרגות תפוסה / משך שהייה לקריאה בלבד',
      'Active Rate Plans require reviewed names and descriptions in PL, EN and HE. Save incomplete content as draft or inactive.': 'תוכניות מחיר פעילות דורשות שמות ותיאורים שנבדקו בפולנית, אנגלית ועברית. שמור תוכן חלקי כטיוטה או כלא פעיל.',
      'Add a date range, weekdays and selling price.': 'הוסף טווח תאריכים, ימים בשבוע ומחיר מכירה.',
      'Create a Rate Plan, then connect it to an exact Room Type.': 'צור תוכנית מחיר ולאחר מכן קשר אותה לסוג חדר מדויק.',
      'Create a Room Type before adding allocation rules.': 'צור סוג חדר לפני הוספת כללי הקצאה.',
      'Create a draft occupancy / length-of-stay schedule or use independent product tiers.': 'צור טיוטת לוח תפוסה / משך שהייה או השתמש במדרגות מוצר עצמאיות.',
      'Create an inactive draft before connecting Room products.': 'צור טיוטה לא פעילה לפני קישור מוצרי חדר.',
      'Create at least one Room Type and Rate Plan before connecting a Room Rate product.': 'צור לפחות סוג חדר אחד ותוכנית מחיר אחת לפני קישור מוצר מחיר חדר.',
      'Create draft rules before activation and preview.': 'צור כללי טיוטה לפני הפעלה ותצוגה מקדימה.',
      'Deploy and verify the ADMIN-C pricing foundation before editing normalized prices.': 'פרוס ואמת את תשתית התמחור ADMIN-C לפני עריכת מחירים מנורמלים.',
      'Enter explicit priority': 'הזן קדימות מפורשת',
      'Enter reviewed selling price': 'הזן מחיר מכירה שנבדק',
      'Optional HTTPS URL': 'כתובת HTTPS אופציונלית',
      'No override': 'ללא עקיפה',
      'Not used for an exact bundle': 'לא בשימוש לחבילה מדויקת',
      'Only a room-occupancy schedule can be cloned into the Room pricing control plane.': 'רק לוח תפוסת חדר יכול להשתכפל ללוח הבקרה של תמחור החדר.',
      'Only the Rate Plan business content is copied. No Room Rate product, activation, booking, payment or commission relationship is copied.': 'רק התוכן העסקי של תוכנית המחיר מועתק. מוצרי מחיר חדר וקשרי הפעלה, הזמנה, תשלום או עמלה אינם מועתקים.',
      'Every Room Type / Rate Plan pair already has a product. Create another Room Type or Rate Plan first.': 'לכל צמד של סוג חדר ותוכנית מחיר כבר יש מוצר. צור תחילה סוג חדר או תוכנית מחיר נוספים.',
      'Rate Plan duplicated as a separate draft.': 'תוכנית המחיר שוכפלה כטיוטה נפרדת.',
      'Rate Plan name in English is required.': 'נדרש שם תוכנית מחיר באנגלית.',
      'Pricing schedule code': 'קוד לוח תמחור',
      'Pricing schedule created as a shadow draft.': 'לוח התמחור נוצר כטיוטת צל.',
      'Pricing schedule updated.': 'לוח התמחור עודכן.',
      'Schedule name in English is required.': 'נדרש שם לוח באנגלית.',
      'Choose shared or independent ownership for the new schedule.': 'בחר בעלות משותפת או עצמאית ללוח החדש.',
      'Independent Room Rate tiers updated atomically.': 'מדרגות מחיר החדר העצמאיות עודכנו באופן אטומי.',
      'Independent pricing schedule cloned and linked to the selected inactive product.': 'לוח התמחור העצמאי שוכפל וקושר למוצר הלא פעיל שנבחר.',
      'Room Rate product created as a shadow draft.': 'מוצר מחיר החדר נוצר כטיוטת צל.',
      'Room Rate product duplicated as an inert draft.': 'מוצר מחיר החדר שוכפל כטיוטה לא פעילה.',
      'Room Rate product updated.': 'מוצר מחיר החדר עודכן.',
      'Exact-date price created.': 'המחיר לתאריך המדויק נוצר.',
      'Exact-date price updated.': 'המחיר לתאריך המדויק עודכן.',
      'Seasonal / weekday price created.': 'המחיר העונתי / לפי יום בשבוע נוצר.',
      'Seasonal / weekday price updated.': 'המחיר העונתי / לפי יום בשבוע עודכן.',
      'Seasonal / weekday rule disabled.': 'הכלל העונתי / לפי יום בשבוע הושבת.',
      'Guest allocation created as a shadow draft.': 'הקצאת האורחים נוצרה כטיוטת צל.',
      'Guest allocation updated.': 'הקצאת האורחים עודכנה.',
      'Review Room Rate product': 'בדוק מוצר מחיר חדר',
      'Review duplicated Rate Plan': 'בדוק תוכנית מחיר משוכפלת',
      'Review duplicated Room Rate product': 'בדוק מוצר מחיר חדר משוכפל',
      'Review complete independent tier set': 'בדוק קבוצת מדרגות עצמאית מלאה',
      'Review pricing schedule': 'בדוק לוח תמחור',
      'Review new pricing schedule': 'בדוק לוח תמחור חדש',
      'Review schedule clone': 'בדוק שכפול לוח',
      'Review clone for this product': 'בדוק שכפול למוצר זה',
      'Review fresh clone for this product': 'בדוק שכפול עדכני למוצר זה',
      'Review seasonal / weekday rule': 'בדוק כלל עונתי / לפי יום בשבוע',
      'Review new seasonal / weekday rule': 'בדוק כלל חדש עונתי / לפי יום בשבוע',
      'Review seasonal-rule disable': 'בדוק השבתת כלל עונתי',
      'Review exact-date price': 'בדוק מחיר לתאריך מדויק',
      'Review new exact-date price': 'בדוק מחיר חדש לתאריך מדויק',
      'Review exact-date price on fresh Calendar row': 'בדוק מחיר לתאריך מדויק בשורת לוח שנה עדכנית',
      'Review clearing exact-date pricing': 'בדוק ניקוי תמחור לתאריך מדויק',
      'Review guest allocation': 'בדוק הקצאת אורחים',
      'Review new guest allocation': 'בדוק הקצאת אורחים חדשה',
      'Review and acknowledge the exact source-link impact.': 'בדוק ואשר את השפעת קישור המקור המדויקת.',
      'Save content, relationship or tier edits first, then disable this pricing object in a separate explicit Review.': 'שמור תחילה עריכות תוכן, קשרים או מדרגות, ואז השבת את אובייקט התמחור בבדיקה מפורשת נפרדת.',
      'Save seasonal-price edits first, then disable this rule in a separate explicit Review.': 'שמור תחילה עריכות מחיר עונתי, ואז השבת את הכלל בבדיקה מפורשת נפרדת.',
      'No pricing fields changed. Nothing needs Review or Save.': 'לא השתנו שדות תמחור. אין צורך בבדיקה או שמירה.',
      'Fresh non-overlapping values were preserved. Review this rebuilt plan and explicitly Save once.': 'ערכים עדכניים שאינם חופפים נשמרו. בדוק את התוכנית שנבנתה מחדש ושמור פעם אחת במפורש.',
      'The complete set is protected by its exact child fingerprint. No missing occupancy can silently fall back to the base rate.': 'הקבוצה המלאה מוגנת בטביעת האצבע המדויקת של ילדיה. תפוסה חסרה אינה יכולה לעבור בשקט למחיר הבסיס.',
      'The linked reusable schedule remains authoritative. This exact full-set update only changes dormant retained tiers.': 'הלוח המקושר לשימוש חוזר נשאר מקור הסמכות. עדכון הקבוצה המלאה המדויק משנה רק מדרגות רדומות שנשמרו.',
      'This complete rule is reviewed in the Pricing control plane. Calendar has no second price-rule writer.': 'הכלל המלא נבדק בלוח בקרת התמחור. ללוח השנה אין כותב שני לכללי מחיר.',
      'This status-only disable binds the complete price, stay and Calendar restriction state. No Calendar-owned CTA/CTD restriction is present.': 'השבתה של סטטוס בלבד קושרת את מלוא מצב המחיר, השהייה והגבלות לוח השנה. אין הגבלת CTA/CTD שבבעלות לוח השנה.',
      'The first reviewed pricing mutation will appear here.': 'שינוי התמחור הראשון שנבדק יופיע כאן.',
      'Load the exact Pricing control before requesting a preview.': 'טען את בקרת התמחור המדויקת לפני בקשת תצוגה מקדימה.',
      'The server preview could not be confirmed.': 'לא ניתן היה לאשר את תצוגת השרת.',
      'Fresh pricing has a genuine conflict.': 'בתמחור העדכני יש קונפליקט אמיתי.',
      'Fresh pricing has a genuine conflict. Nothing was overwritten or retried.': 'בתמחור העדכני יש קונפליקט אמיתי. דבר לא נדרס ולא נוסה שוב.',
      'The same pricing field changed after Review.': 'אותו שדה תמחור השתנה לאחר הבדיקה.',
      'The same pricing field changed after Review. Nothing was overwritten or retried.': 'אותו שדה תמחור השתנה לאחר הבדיקה. דבר לא נדרס ולא נוסה שוב.',
      'The atomic clone and exact product relink are already committed. No mutation was retried.': 'השכפול האטומי והקישור מחדש של המוצר המדויק כבר נשמרו. שום שינוי לא נוסה שוב.',
      'The atomic clone result is only partially present or differs from the reviewed target.': 'תוצאת השכפול האטומי קיימת רק חלקית או שונה מהיעד שנבדק.',
      'The selected product is no longer linked to the exact source schedule.': 'המוצר שנבחר אינו מקושר עוד ללוח המקור המדויק.',
      'This exact Room Rate no longer has a reusable schedule to clone.': 'למחיר החדר המדויק אין עוד לוח לשימוש חוזר לשכפול.',
      'The source pricing schedule is no longer available.': 'לוח התמחור המקורי אינו זמין עוד.',
      'This Room Rate tier set is not editable.': 'קבוצת מדרגות מחיר החדר אינה ניתנת לעריכה.',
      'Admin': 'מנהל',
      'Partner': 'שותף',
      'Calendar sync': 'סנכרון לוח שנה',
      'System': 'מערכת',
      'create': 'נוצר',
      'update': 'עודכן',
      'disable': 'הושבת',
      'duplicate': 'שוכפל',
      'delete': 'נמחק',
      'Pricing schedule': 'לוח תמחור',
      'Exact-date price': 'מחיר לתאריך מדויק',
      'Seasonal / weekday rule': 'כלל עונתי / לפי יום בשבוע',
      'Property fallback price': 'מחיר ברירת מחדל של הנכס',
      'Room Rate product': 'מוצר מחיר חדר',
      'Unresolved requirement': 'דרישה שלא נפתרה',
      'Mon': 'ב׳',
      'Tue': 'ג׳',
      'Wed': 'ד׳',
      'Thu': 'ה׳',
      'Fri': 'ו׳',
      'Sat': 'ש׳',
      'Sun': 'א׳',
      'pricing': 'תמחור',
      'Property booking mode: {mode}. A Rate Plan override is explicit and server-validated.': 'מצב ההזמנה של הנכס: {mode}. עקיפת תוכנית המחיר מפורשת ומאומתת בשרת.',
      'A Calendar row for the exact Room/date appeared after Review. Its operational fields and any unrequested price/stay fields are preserved. Inspect this fresh explicit UPDATE Review; nothing was retried.': 'שורת לוח שנה לחדר / תאריך המדויקים הופיעה לאחר הבדיקה. השדות התפעוליים וכל שדות מחיר / שהייה שלא התבקשו נשמרו. בדוק את בדיקת העדכון המפורשת והעדכנית; דבר לא נוסה שוב.',
      'The source schedule changed; inspect this fresh clone Review. Nothing was retried.': 'לוח המקור השתנה; בדוק את בדיקת השכפול העדכנית. דבר לא נוסה שוב.',
      '{entity} changed after Review. The overlapping fields were not overwritten.': '{entity} השתנה לאחר הבדיקה. השדות החופפים לא נדרסו.',
      'This complete tier-set replacement affects: {products}. The exact child and link fingerprints are protected.': 'החלפת קבוצת המדרגות המלאה משפיעה על: {products}. טביעות האצבע המדויקות של הילדים והקישורים מוגנות.',
      'This is a complete atomic tier-set Review. Missing tier coverage fails closed; base pricing is not used as a fallback.': 'זוהי בדיקה אטומית מלאה של קבוצת המדרגות. כיסוי מדרגות חסר נחסם בבטחה; מחיר הבסיס אינו משמש כברירת מחדל.',
      'Unchanged for sibling products': 'ללא שינוי למוצרים אחים',
      'New independent schedule name': 'שם הלוח העצמאי החדש',
      'PROTECTED': 'מוגן',
      'schedule': 'לוח',
      '{name} tier matrix': 'מטריצת מדרגות: {name}',
    }),
  });

  function pricingUiLanguage() {
    const language = String(typeof document === 'undefined' ? 'en' : (document.documentElement?.lang || 'en')).toLowerCase().slice(0, 2);
    return Object.hasOwn(PRICING_UI_TEXT, language) ? language : 'en';
  }

  function pricingUiText(source, replacements = {}) {
    const canonical = String(source == null ? '' : source);
    let translated = PRICING_UI_WORKFLOW_TEXT[pricingUiLanguage()]?.[canonical]
      || PRICING_UI_TEXT[pricingUiLanguage()][canonical]
      || canonical;
    Object.entries(replacements).forEach(([key, value]) => {
      translated = translated.replaceAll(`{${key}}`, String(value));
    });
    return translated;
  }

  function pricingUiHtml(source, replacements = {}) {
    return escapeHtml(pricingUiText(source, replacements));
  }

  function pricingUiAttr(source, replacements = {}) {
    return escapeAttr(pricingUiText(source, replacements));
  }

  const WORKSPACE_PRESENTATION_COPY = Object.freeze({
    en: Object.freeze({
      lifecycle: 'Current workspace state', pricingUnavailable: 'Reviewed pricing is read-only until the exact server control is available.',
      pricingPending: 'A pricing proposal is pending Admin review; live customer prices remain unchanged.',
      providerUnavailable: 'External provider controls are unavailable until the reviewed provider stage is installed.',
      providerUrlMissing: 'A reviewed calendar source still needs its private export URL before activation.',
      providerReady: 'A reviewed calendar source has a private URL and is ready for activation.', providerActive: 'An external calendar source is active.',
      providerSetup: 'Provider controls are ready. Create or review a Room source and configure its private export URL before activation.',
      providerReviewPending: 'A provider source change is pending Admin review; the live source remains unchanged.',
      providerWarning: 'An active calendar source reports a sanitized synchronization warning.',
      visibleBookings: 'Visible bookings', upcoming: 'Upcoming', recent: 'Current / recent', noBookings: 'No matching bookings are currently available.',
      noPayments: 'No authorized payment summaries are currently available.', stay: 'Stay', guests: 'Guests', allocation: 'Room allocation',
      customerPays: 'Customer pays', paid: 'Paid', remaining: 'Remaining', commission: 'CyprusEye commission', partnerReceives: 'Partner receives',
      paymentState: 'Payment state', unavailable: 'Unavailable', openBookings: 'Open complete Hotel booking management', openPayments: 'Open secure payment management',
      bookingConfirmed: 'Confirmed', bookingPending: 'Pending', bookingCancelled: 'Cancelled', bookingCompleted: 'Completed',
      paymentPaid: 'Paid', paymentPartiallyPaid: 'Partially paid', paymentUnpaid: 'Unpaid', paymentPending: 'Pending',
      bookingUnavailable: 'Booking details are unavailable from the secure read contract.', paymentUnavailable: 'Payment details are unavailable from the secure read contract.',
      bookingsTitle: 'Bookings', bookingsDescription: 'Hotel-scoped booking dates, status, guests, exact Room allocation and authoritative customer total.',
      paymentsTitle: 'Payments', paymentsDescription: 'Read-only Hotel-scoped customer, deposit, commission and Partner-receives presentation from server-derived values.',
      legacyPaymentDue: 'Current legacy payment due', noOnlinePaymentRequired: 'No online payment is required by this rule.',
      percentBookingTotal: '{amount}% of booking total', perDay: '{amount} per day', perHour: '{amount} per hour', perPerson: '{amount} per person', flatAmount: '{amount} flat', configuredCentralRule: 'Configured central payment rule',
      exactPropertyOverrideSource: 'Exact Property override from the existing central Deposit Settings.', defaultHotelRuleSource: 'Hotels default rule from the existing central Deposit Settings.',
      manageDepositSettings: 'Manage in Deposit Settings', shadowPaymentTerms: 'H3 shadow payment terms', reviewedStep: '{count} reviewed step', reviewedSteps: '{count} reviewed steps', notConfigured: 'Not configured',
      shadowTermsInert: 'These request-confirmation terms are inert and do not replace the current central deposit rule.', openBookingSetup: 'Open Booking setup',
      platformCommission: 'Platform commission', commissionSeparate: 'Commission is a separate commercial calculation; it is never treated as customer prepayment or Partner payout.',
      partnerPayoutStripe: 'Partner payout / Stripe Connect', capabilityDisabled: 'Capability disabled', capabilityEnabled: 'Capability enabled', capabilityUnavailable: 'Capability state unavailable',
      stripeConnectionSeparate: 'Account connection does not by itself enable payment routing, payouts, settlement or public booking.',
      stripePartnerAuthorization: 'Partner authorization', stripeAuthorized: 'Authorized', stripeNotAuthorized: 'Not authorized', stripeAuthorizationVersion: 'Authorization version',
      stripeAccount: 'Account', stripeNotConnected: 'Not connected', stripePublicBooking: 'Public booking', stripeOn: 'ON', stripeOff: 'OFF',
      stripeStateLoading: 'Loading verified Partner account state…', stripeStateUnavailable: 'Partner authorization and account state are unavailable or inconsistent. No change was attempted.', stripeNoAssignment: 'No verified operational Partner assignment is available.',
    }),
    pl: Object.freeze({
      lifecycle: 'Bieżący stan panelu', pricingUnavailable: 'Ceny pozostają tylko do odczytu, dopóki dokładny serwerowy panel weryfikacji nie jest dostępny.',
      pricingPending: 'Propozycja ceny oczekuje na akceptację Admina; aktualne ceny dla klientów nie uległy zmianie.',
      providerUnavailable: 'Kontrolki dostawców są niedostępne do czasu instalacji zweryfikowanego etapu dostawców.',
      providerUrlMissing: 'Zweryfikowane źródło kalendarza nadal wymaga prywatnego adresu eksportu przed aktywacją.',
      providerReady: 'Zweryfikowane źródło kalendarza ma prywatny adres i jest gotowe do aktywacji.', providerActive: 'Źródło kalendarza zewnętrznego jest aktywne.',
      providerSetup: 'Kontrolki dostawców są gotowe. Utwórz lub zweryfikuj źródło Pokoju i skonfiguruj jego prywatny adres eksportu przed aktywacją.',
      providerReviewPending: 'Zmiana źródła dostawcy oczekuje na akceptację Admina; aktywne źródło pozostaje bez zmian.',
      providerWarning: 'Aktywne źródło kalendarza zgłasza bezpieczne ostrzeżenie synchronizacji.',
      visibleBookings: 'Widoczne rezerwacje', upcoming: 'Nadchodzące', recent: 'Bieżące / ostatnie', noBookings: 'Obecnie nie ma pasujących rezerwacji.',
      noPayments: 'Obecnie nie ma dostępnych podsumowań płatności w tym zakresie uprawnień.', stay: 'Pobyt', guests: 'Goście', allocation: 'Przydział pokoi',
      customerPays: 'Klient płaci', paid: 'Zapłacono', remaining: 'Pozostało', commission: 'Prowizja CyprusEye', partnerReceives: 'Partner otrzymuje',
      paymentState: 'Stan płatności', unavailable: 'Niedostępne', openBookings: 'Otwórz pełną obsługę rezerwacji hotelowych', openPayments: 'Otwórz bezpieczną obsługę płatności',
      bookingConfirmed: 'Potwierdzona', bookingPending: 'Oczekująca', bookingCancelled: 'Anulowana', bookingCompleted: 'Zakończona',
      paymentPaid: 'Zapłacono', paymentPartiallyPaid: 'Częściowo zapłacono', paymentUnpaid: 'Niezapłacona', paymentPending: 'Oczekuje',
      bookingUnavailable: 'Szczegóły rezerwacji są niedostępne w bezpiecznym kontrakcie odczytu.', paymentUnavailable: 'Szczegóły płatności są niedostępne w bezpiecznym kontrakcie odczytu.',
      bookingsTitle: 'Rezerwacje', bookingsDescription: 'Daty, status, goście, dokładny przydział Pokoi i autorytatywna kwota „Klient płaci” dla tego Hotelu.',
      paymentsTitle: 'Płatności', paymentsDescription: 'Podsumowanie tylko do odczytu dla tego Hotelu: kwoty klienta, depozyt, prowizja i kwota „Partner otrzymuje”, wyliczone przez serwer.',
      legacyPaymentDue: 'Bieżąca należność według starszej reguły', noOnlinePaymentRequired: 'Ta reguła nie wymaga płatności online.',
      percentBookingTotal: '{amount}% wartości rezerwacji', perDay: '{amount} za dzień', perHour: '{amount} za godzinę', perPerson: '{amount} za osobę', flatAmount: '{amount} ryczałtem', configuredCentralRule: 'Skonfigurowana centralna reguła płatności',
      exactPropertyOverrideSource: 'Dokładne ustawienie tego obiektu z istniejącej centralnej sekcji Ustawienia depozytu.', defaultHotelRuleSource: 'Domyślna reguła Hoteli z istniejącej centralnej sekcji Ustawienia depozytu.',
      manageDepositSettings: 'Zarządzaj w Ustawieniach depozytu', shadowPaymentTerms: 'Testowe warunki płatności H3', reviewedStep: '{count} zatwierdzony etap', reviewedSteps: '{count} zatwierdzone etapy', notConfigured: 'Nie skonfigurowano',
      shadowTermsInert: 'Te warunki procesu „prośba–potwierdzenie” są nieaktywne i nie zastępują bieżącej centralnej reguły depozytu.', openBookingSetup: 'Otwórz ustawienia rezerwacji',
      platformCommission: 'Prowizja platformy', commissionSeparate: 'Prowizja jest oddzielnym wyliczeniem handlowym; nigdy nie jest traktowana jako przedpłata klienta ani wypłata dla Partnera.',
      partnerPayoutStripe: 'Wypłata dla Partnera / Stripe Connect', capabilityDisabled: 'Funkcja wyłączona', capabilityEnabled: 'Funkcja włączona', capabilityUnavailable: 'Stan funkcji niedostępny',
      stripeConnectionSeparate: 'Samo połączenie konta nie włącza kierowania płatności, wypłat, rozliczeń ani rezerwacji publicznych.',
      stripePartnerAuthorization: 'Autoryzacja Partnera', stripeAuthorized: 'Autoryzowany', stripeNotAuthorized: 'Nieautoryzowany', stripeAuthorizationVersion: 'Wersja autoryzacji',
      stripeAccount: 'Konto', stripeNotConnected: 'Niepołączone', stripePublicBooking: 'Rezerwacje publiczne', stripeOn: 'WŁ.', stripeOff: 'WYŁ.',
      stripeStateLoading: 'Wczytywanie zweryfikowanego stanu konta Partnera…', stripeStateUnavailable: 'Stan autoryzacji i konta Partnera jest niedostępny lub niespójny. Nie podjęto żadnej zmiany.', stripeNoAssignment: 'Brak zweryfikowanego przypisania operacyjnego Partnera.',
    }),
    he: Object.freeze({
      lifecycle: 'מצב סביבת העבודה הנוכחי', pricingUnavailable: 'התמחור נשאר לקריאה בלבד עד שבקרת השרת המדויקת זמינה.',
      pricingPending: 'הצעת מחיר ממתינה לבדיקת האדמין; המחירים החיים ללקוחות לא השתנו.',
      providerUnavailable: 'בקרות הספק אינן זמינות עד להתקנת שלב הספק שנבדק.',
      providerUrlMissing: 'מקור יומן שנבדק עדיין דורש כתובת יצוא פרטית לפני הפעלה.',
      providerReady: 'למקור יומן שנבדק יש כתובת פרטית והוא מוכן להפעלה.', providerActive: 'מקור יומן חיצוני פעיל.',
      providerSetup: 'בקרות הספק מוכנות. יש ליצור או לבדוק מקור לחדר ולהגדיר את כתובת היצוא הפרטית שלו לפני הפעלה.',
      providerReviewPending: 'שינוי במקור ספק ממתין לבדיקת האדמין; המקור החי נשאר ללא שינוי.',
      providerWarning: 'מקור יומן פעיל מציג אזהרת סנכרון בטוחה.',
      visibleBookings: 'הזמנות מוצגות', upcoming: 'קרובות', recent: 'נוכחיות / אחרונות', noBookings: 'אין כרגע הזמנות תואמות.',
      noPayments: 'אין כרגע סיכומי תשלום מורשים להצגה.', stay: 'שהייה', guests: 'אורחים', allocation: 'הקצאת חדרים',
      customerPays: 'הלקוח משלם', paid: 'שולם', remaining: 'נותר', commission: 'עמלת CyprusEye', partnerReceives: 'השותף מקבל',
      paymentState: 'מצב תשלום', unavailable: 'לא זמין', openBookings: 'פתיחת ניהול הזמנות המלון המלא', openPayments: 'פתיחת ניהול התשלום המאובטח',
      bookingConfirmed: 'מאושרת', bookingPending: 'ממתינה', bookingCancelled: 'בוטלה', bookingCompleted: 'הושלמה',
      paymentPaid: 'שולם', paymentPartiallyPaid: 'שולם חלקית', paymentUnpaid: 'לא שולם', paymentPending: 'ממתין',
      bookingUnavailable: 'פרטי ההזמנה אינם זמינים מחוזה הקריאה המאובטח.', paymentUnavailable: 'פרטי התשלום אינם זמינים מחוזה הקריאה המאובטח.',
      bookingsTitle: 'הזמנות', bookingsDescription: 'תאריכים, סטטוס, אורחים, הקצאת חדרים מדויקת והסכום המוסמך שהלקוח משלם, בהיקף המלון הזה.',
      paymentsTitle: 'תשלומים', paymentsDescription: 'תצוגה לקריאה בלבד, בהיקף המלון, של סכומי הלקוח, הפיקדון, העמלה והסכום שהשותף מקבל, כפי שנגזרו מהשרת.',
      legacyPaymentDue: 'הסכום הנוכחי לתשלום לפי הכלל הקודם', noOnlinePaymentRequired: 'כלל זה אינו דורש תשלום מקוון.',
      percentBookingTotal: '{amount}% מסכום ההזמנה', perDay: '{amount} ליום', perHour: '{amount} לשעה', perPerson: '{amount} לאדם', flatAmount: '{amount} בסכום קבוע', configuredCentralRule: 'כלל התשלום המרכזי שהוגדר',
      exactPropertyOverrideSource: 'הגדרה מדויקת של הנכס מתוך הגדרות הפיקדון המרכזיות הקיימות.', defaultHotelRuleSource: 'כלל ברירת המחדל של המלונות מתוך הגדרות הפיקדון המרכזיות הקיימות.',
      manageDepositSettings: 'ניהול בהגדרות הפיקדון', shadowPaymentTerms: 'תנאי התשלום הניסיוניים של H3', reviewedStep: 'שלב אחד שנבדק', reviewedSteps: '{count} שלבים שנבדקו', notConfigured: 'לא הוגדר',
      shadowTermsInert: 'תנאי הבקשה והאישור האלה אינם פעילים ואינם מחליפים את כלל הפיקדון המרכזי הנוכחי.', openBookingSetup: 'פתיחת הגדרות ההזמנה',
      platformCommission: 'עמלת הפלטפורמה', commissionSeparate: 'העמלה היא חישוב מסחרי נפרד; היא לעולם אינה נחשבת למקדמת לקוח או להעברה לשותף.',
      partnerPayoutStripe: 'העברה לשותף / Stripe Connect', capabilityDisabled: 'היכולת מושבתת', capabilityEnabled: 'היכולת מופעלת', capabilityUnavailable: 'מצב היכולת אינו זמין',
      stripeConnectionSeparate: 'חיבור החשבון כשלעצמו אינו מפעיל ניתוב תשלומים, העברות כספים, סליקה או הזמנות ציבוריות.',
      stripePartnerAuthorization: 'הרשאת השותף', stripeAuthorized: 'מורשה', stripeNotAuthorized: 'לא מורשה', stripeAuthorizationVersion: 'גרסת ההרשאה',
      stripeAccount: 'חשבון', stripeNotConnected: 'לא מחובר', stripePublicBooking: 'הזמנות ציבוריות', stripeOn: 'פעיל', stripeOff: 'כבוי',
      stripeStateLoading: 'טוען מצב חשבון שותף מאומת…', stripeStateUnavailable: 'מצב הרשאת השותף והחשבון אינו זמין או אינו עקבי. לא נעשה ניסיון לשינוי.', stripeNoAssignment: 'אין שיוך תפעולי מאומת לשותף.',
    }),
  });

  function workspacePresentationText(key, replacements = {}) {
    let translated = WORKSPACE_PRESENTATION_COPY[pricingUiLanguage()]?.[key]
      || WORKSPACE_PRESENTATION_COPY.en[key]
      || key;
    Object.entries(replacements).forEach(([name, value]) => {
      translated = translated.replaceAll(`{${name}}`, String(value));
    });
    return translated;
  }

  function localizePricingUi(rootNode) {
    if (!rootNode || pricingUiLanguage() === 'en') return;
    // Pricing content is a reviewed business contract. Never walk the whole
    // subtree: a Room, Plan, schedule, audit reason or server blocker may
    // legitimately equal an Admin chrome dictionary key. Only these explicit
    // code-owned chrome slots are eligible for post-render localization.
    const chromeSelector = [
      '[data-hotel-workspace-tab="pricing"]',
      '.hotel-workspace-panel-header h3',
      '.hotel-workspace-panel-header p',
      '.hotel-workspace-panel-actions button',
      '.hotel-pricing-jump-nav a',
      '.hotel-pricing-safety-banner .hotel-workspace-eyebrow',
      '.hotel-pricing-safety-banner > div > p',
      '.hotel-pricing-activation-blockers > .hotel-workspace-eyebrow',
      '.hotel-pricing-activation-blockers > h4',
      '.hotel-pricing-activation-blockers > p',
      '.hotel-workspace-section-title h4',
      '.hotel-workspace-section-title p',
      '.hotel-pricing-rule-columns > div > h5',
      '.hotel-pricing-authority > span',
      '.hotel-pricing-section > button',
      '.hotel-rate-plan-card button',
      '.hotel-pricing-product-card button',
      '.hotel-pricing-schedule-card button',
      '.hotel-pricing-rule-row button',
      '.hotel-pricing-allocation-card button',
      '.hotel-pricing-property-default button',
      '.hotel-workspace-empty > strong',
      '.hotel-workspace-empty > span',
      '.hotel-workspace-form label > span',
      '.hotel-workspace-form label > small',
      '.hotel-workspace-form fieldset > legend',
      '.hotel-workspace-form fieldset > small',
      '.hotel-workspace-form button',
      '.hotel-workspace-modal__dialog > header .hotel-workspace-eyebrow',
      '.hotel-workspace-modal__dialog > header h3',
      '.hotel-workspace-modal__dialog > header button',
      '.hotel-workspace-modal__dialog > footer button',
      '.hotel-workspace-modal .hotel-workspace-safety-note',
      '.hotel-workspace-modal .hotel-pricing-activation-blockers > strong',
    ].join(',');
    rootNode.querySelectorAll?.(chromeSelector).forEach((element) => {
      Array.from(element.childNodes).forEach((node) => {
        if (node.nodeType !== 3) return;
        const raw = String(node.nodeValue || '');
        const value = raw.trim();
        if (!value) return;
        const translated = pricingUiText(value);
        if (translated !== value) node.nodeValue = `${raw.match(/^\s*/u)?.[0] || ''}${translated}${raw.match(/\s*$/u)?.[0] || ''}`;
      });
    });
    rootNode.querySelectorAll?.('input[placeholder], textarea[placeholder], button[aria-label], button[title]').forEach((element) => {
      ['placeholder', 'aria-label', 'title'].forEach((attribute) => {
        if (!element.hasAttribute(attribute)) return;
        element.setAttribute(attribute, pricingUiText(element.getAttribute(attribute)));
      });
    });
  }

  const PARTNER_CAPABILITY_DETAILS = Object.freeze({
    edit_property_content: ['Property content', 'Edit property names, descriptions and structured content.'],
    edit_property_photos: ['Property photos', 'Manage the property gallery without changing publication.'],
    edit_room_content: ['Room content', 'Edit assigned Hotel room names and descriptions.'],
    edit_room_photos: ['Room photos', 'Manage Room Type galleries.'],
    create_rooms: ['Create rooms', 'Create new Room Types inside this exact property.'],
    edit_room_structure: ['Room structure', 'Change room capacity, inventory model and structural fields.'],
    manage_prices: ['Prices and rate rules', 'Manage reviewed Room Rate pricing and restrictions.'],
    manage_availability: ['Availability', 'Manage exact Room Type calendar availability.'],
    process_bookings: ['Process booking requests', 'Accept or reject exact assigned Hotel requests only after a later reviewed booking stage enables that workflow.'],
    request_booking_changes: ['Request booking changes', 'Request reviewed changes to an assigned Hotel booking.'],
    view_payment_status: ['View payment status', 'See status only; no payment details or payout settings are exposed by this capability.'],
    initiate_stripe_onboarding: ['Start Stripe onboarding', 'Future capability only. Stripe Connect remains disabled.'],
  });

  function byId(id) {
    return document.getElementById(id);
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function escapeAttr(value) {
    return escapeHtml(value).replace(/`/g, '&#096;');
  }

  function toast(message, type = 'info') {
    const rawMessage = String(message || '');
    const localizedMessage = state.activeTab === 'calendar'
      ? availabilityUiText(rawMessage)
      : (state.activeTab === 'pricing' || state.modal?.dataset?.pricingUi === 'true'
        ? pricingUiText(rawMessage)
        : rawMessage);
    if (typeof window.showToast === 'function') window.showToast(localizedMessage, type);
    else if (type === 'error') console.error(localizedMessage);
  }

  function formatMoney(value, currency = 'EUR') {
    const amount = Number(value);
    if (!Number.isFinite(amount)) return 'Not configured';
    try {
      return new Intl.NumberFormat('en-IE', { style: 'currency', currency: String(currency || 'EUR') }).format(amount);
    } catch (_error) {
      return `${String(currency || 'EUR')} ${amount.toFixed(2)}`;
    }
  }

  function isoDateFromUtc(date) {
    return new Date(date).toISOString().slice(0, 10);
  }

  function parseIsoDate(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
    if (!match) return null;
    const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function todayIsoDate() {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: state.workspace?.property?.timezone || 'Europe/Nicosia',
      year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return `${values.year}-${values.month}-${values.day}`;
  }

  function addCalendarDays(value, days) {
    const date = parseIsoDate(value);
    if (!date) return '';
    date.setUTCDate(date.getUTCDate() + Number(days || 0));
    return isoDateFromUtc(date);
  }

  function calendarMonthRange(anchor) {
    const date = parseIsoDate(anchor) || parseIsoDate(todayIsoDate());
    const first = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
    const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0));
    return { start: isoDateFromUtc(first), end: isoDateFromUtc(last) };
  }

  function calendarWeekRange(anchor) {
    const date = parseIsoDate(anchor) || parseIsoDate(todayIsoDate());
    const isoWeekday = date.getUTCDay() || 7;
    date.setUTCDate(date.getUTCDate() - (isoWeekday - 1));
    const start = isoDateFromUtc(date);
    return { start, end: addCalendarDays(start, 6) };
  }

  function calendarTwoMonthRange(anchor) {
    const date = parseIsoDate(anchor) || parseIsoDate(todayIsoDate());
    const first = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
    const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 2, 0));
    return { start: isoDateFromUtc(first), end: isoDateFromUtc(last) };
  }

  function activeCalendarRange() {
    const anchor = state.calendar.anchor_date || todayIsoDate();
    if (state.calendar.view === 'week') return calendarWeekRange(anchor);
    if (state.calendar.view === 'two_months') return calendarTwoMonthRange(anchor);
    return calendarMonthRange(anchor);
  }

  function enumerateCalendarDates(start, end) {
    const dates = [];
    for (let value = start; value && value <= end; value = addCalendarDays(value, 1)) dates.push(value);
    return dates;
  }

  function calendarDateLabel(value, options = {}) {
    const date = parseIsoDate(value);
    if (!date) return value;
    return new Intl.DateTimeFormat('en-GB', options.long
      ? { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }
      : { weekday: 'short', day: 'numeric', timeZone: 'UTC' }).format(date);
  }

  function propertyTitle(property) {
    return Core.i18nText(property?.name_i18n || property?.title_i18n || property?.title, 'en', property?.slug || 'Untitled property');
  }

  function statusTone(status) {
    const normalized = String(status || '').toUpperCase();
    if (normalized.includes('READY') || normalized === 'LIVE') return 'success';
    if (normalized === 'BLOCKED') return 'danger';
    if (normalized === 'LEGACY') return 'neutral';
    return 'warning';
  }

  function architectureLabel(value) {
    return value === 'rooms_v2' ? 'Rooms V2' : 'Legacy';
  }

  function bookingModeLabel(value) {
    const labels = {
      request_confirmation: 'Request confirmation',
      instant_booking: 'Instant booking',
      external_redirect: 'External redirect',
    };
    return labels[value] || 'Request confirmation';
  }

  function legacyPricingModelLabel(value) {
    const labels = {
      per_person_per_night: 'Per-person legacy pricing',
      category_per_night: 'Category-based legacy pricing',
      tiered_by_nights: 'Tiered legacy pricing',
      flat_per_night: 'Flat legacy nightly pricing',
    };
    return labels[String(value || '').trim()] || 'Legacy pricing';
  }

  function legacyConfiguration(value) {
    const source = Core.asObject(value);
    const embedded = Core.asObject(source.legacy_configuration);
    return Object.keys(embedded).length ? embedded : source;
  }

  function legacyPricingSummary(value) {
    const source = legacyConfiguration(value);
    const pricingEngine = window.CE_HOTEL_PRICING;
    const rawRooms = Core.asArray(source.room_types);
    const normalizedRooms = typeof pricingEngine?.normalizeHotelRoomTypes === 'function'
      ? pricingEngine.normalizeHotelRoomTypes(rawRooms, source)
      : rawRooms;
    const propertyRuleCount = Core.asArray(Core.asObject(source.pricing_tiers).rules).length;
    const roomRuleCount = normalizedRooms.reduce((count, room) => (
      count + Core.asArray(Core.asObject(room?.pricing_tiers).rules).length
    ), 0);
    const propertyPhotos = Core.normalizeGallery(source.photos);
    const propertyLevelProduct = normalizedRooms.length === 0 && propertyRuleCount > 0;
    let minNightlyRate = null;
    if (typeof pricingEngine?.getHotelMinPricePerNight === 'function') {
      try {
        const calculated = pricingEngine.getHotelMinPricePerNight(source, { preferredPersons: 2 });
        if (calculated != null && Number.isFinite(Number(calculated))) minNightlyRate = Number(calculated);
      } catch (_error) {
        minNightlyRate = null;
      }
    }
    return {
      source,
      pricing_model: String(source.pricing_model || '').trim(),
      pricing_model_label: legacyPricingModelLabel(source.pricing_model),
      property_rule_count: propertyRuleCount,
      room_rule_count: roomRuleCount,
      pricing_rule_count: propertyRuleCount + roomRuleCount,
      room_count: normalizedRooms.length,
      rooms: normalizedRooms,
      configured_product_count: normalizedRooms.length || (propertyLevelProduct ? 1 : 0),
      product_kind: propertyLevelProduct ? 'property_level_accommodation' : 'structured_legacy_rooms',
      property_gallery_count: propertyPhotos.length,
      max_persons: Number(source.max_persons) > 0 ? Number(source.max_persons) : null,
      min_nightly_rate: minNightlyRate,
      currency: String(source.currency || Core.asObject(source.pricing_tiers).currency || 'EUR').toUpperCase(),
    };
  }

  function legacyPublicPriceMarkup(summary, options = {}) {
    if (summary.min_nightly_rate != null) {
      return `${options.compact ? '' : 'From '}${escapeHtml(formatMoney(summary.min_nightly_rate, summary.currency))}${options.compact ? '/night' : ' / night'}`;
    }
    return escapeHtml(summary.pricing_model_label);
  }

  function renderLegacyRoomSummary(summary) {
    if (!summary.rooms.length) {
      return '<p class="hotel-legacy-live__empty">Property-level legacy pricing is active. No structured legacy room rows are configured.</p>';
    }
    return `<div class="hotel-legacy-room-summary"><span class="hotel-workspace-eyebrow">Current legacy rooms / pricing</span><ul>${summary.rooms.map((room) => {
      const roomId = String(room.id || '').trim();
      let roomPrice = null;
      if (roomId && typeof window.CE_HOTEL_PRICING?.getHotelMinPricePerNight === 'function') {
        try {
          roomPrice = window.CE_HOTEL_PRICING.getHotelMinPricePerNight(summary.source, {
            preferredPersons: 2,
            selectedRoomTypeId: roomId,
          });
        } catch (_error) {
          roomPrice = null;
        }
      }
      const label = Core.i18nText(room.name, 'en', room.id || 'Legacy room');
      const capacity = Number(room.max_persons) > 0 ? `${Number(room.max_persons)} guests` : 'Capacity not specified';
      const inventory = Number(room.inventory_units) > 0 ? `${Number(room.inventory_units)} units` : 'Inventory not specified';
      const plans = Core.asArray(room.rate_plans).length;
      return `<li><span><strong>${escapeHtml(label)}</strong><small>${escapeHtml(capacity)} · ${escapeHtml(inventory)} · ${plans} rate plan${plans === 1 ? '' : 's'}</small></span><b>${roomPrice == null ? 'Pricing inherited' : legacyPublicPriceMarkup({ ...summary, min_nightly_rate: Number(roomPrice) }, { compact: true })}</b></li>`;
    }).join('')}</ul></div>`;
  }

  function migrationClassificationLabel(value) {
    return String(value || '').replaceAll('_', ' ');
  }

  function renderMigrationFieldClassifications(preview) {
    const fields = Core.asArray(preview?.legacy_product?.field_classifications);
    if (!fields.length) return '';
    return `<div class="hotel-legacy-migration-fields">
      <span class="hotel-workspace-eyebrow">Source → proposed Room Type</span>
      <ul>${fields.map((item) => {
        const classification = String(item.classification || 'UNKNOWN');
        return `<li>
          <div><strong>${escapeHtml(item.field)}</strong><small>${escapeHtml(item.source_summary || 'Not specified')}</small></div>
          <span class="hotel-migration-classification hotel-migration-classification--${escapeAttr(classification.toLowerCase().replaceAll('_', '-'))}">${escapeHtml(migrationClassificationLabel(classification))}</span>
          <p>${escapeHtml(item.note || '')}</p>
        </li>`;
      }).join('')}</ul>
    </div>`;
  }

  function renderLegacyProductPreview(preview, legacySummary) {
    const product = Core.asObject(preview?.legacy_product);
    const pricingPreview = Core.asObject(preview?.pricing_preview);
    if (!Object.keys(product).length) return '';
    const sevenArches = preview.property_id === Core.SEVEN_ARCHES_PROPERTY_ID
      ? Core.sevenArchesShadowPreparation(state.workspace)
      : null;
    return `<div class="hotel-legacy-product-preview">
      <div class="hotel-legacy-product-preview__columns">
        <section>
          <span class="hotel-workspace-eyebrow">Current live product</span>
          <h5>${escapeHtml(product.label || 'Legacy property-level accommodation')}</h5>
          <p><strong>${preview.legacy_live_product_count}</strong> configured accommodation product${preview.legacy_live_product_count === 1 ? '' : 's'}</p>
          <ul>
            <li>${legacyPublicPriceMarkup(legacySummary)}</li>
            <li>${preview.legacy_pricing_rule_count} legacy pricing rule${preview.legacy_pricing_rule_count === 1 ? '' : 's'}</li>
            <li>${preview.property_gallery_count} property gallery photo${preview.property_gallery_count === 1 ? '' : 's'}</li>
          </ul>
        </section>
        <section>
          <span class="hotel-workspace-eyebrow">Proposed V2 shadow</span>
          ${sevenArches ? `<h5>2 confirmed apartments</h5>${shadowPreparationMarkup()}` : '<h5>Room Type #1</h5><p><strong>Awaiting Admin confirmation</strong></p><small>No Room Type, Rate Plan, Room Rate or Calendar row has been created.</small>'}
        </section>
      </div>
      ${renderMigrationFieldClassifications(preview)}
      ${pricingPreview.requires_occupancy_los_model ? `<div class="hotel-legacy-pricing-blocker" data-pricing-oracle-status="${escapeAttr(pricingPreview.oracle_status || 'REVIEW_REQUIRED')}">
        <strong>${pricingPreview.oracle_status === 'VERIFIED' ? 'H3.1P pricing parity verified' : pricingPreview.oracle_status === 'MISMATCH' ? 'Pricing parity mismatch requires review' : 'Pricing activation remains separate'}</strong>
        <p>${pricingPreview.oracle_status === 'VERIFIED'
          ? `${pricingPreview.verified_case_count} authoritative H3.1P cases returned ${pricingPreview.verified_mismatch_count} mismatches. The reviewed shared schedule remains inactive until a separate activation Review passes.`
          : pricingPreview.oracle_status === 'MISMATCH'
            ? `The authoritative server evidence returned ${pricingPreview.verified_mismatch_count} nonzero mismatches. Activation remains blocked; the accepted baseline was not refreshed.`
            : `${pricingPreview.rule_count} rules combine ${Core.asArray(pricingPreview.guest_counts).length} guest counts with ${Core.asArray(pricingPreview.stay_thresholds).length} stay thresholds. UUID and 63-rule shape alone do not prove a mismatch or parity; authoritative server Review is still required.`}</p>
        <code>${escapeHtml(pricingPreview.oracle)}</code>
      </div>` : ''}
      ${preview.can_prepare_existing_accommodation && !sevenArches
          ? '<button class="btn-primary" type="button" data-prepare-legacy-accommodation>Prepare existing accommodation as Room Type</button>'
        : ''}
      ${sevenArches && !sevenArches.eligible ? `<p class="hotel-property-card__blocker">${escapeHtml(sevenArches.blocker)}</p>` : ''}
      <p class="hotel-workspace-safety-note">Pricing migration is separate and remains blocked until the full legacy price oracle can be reproduced.</p>
    </div>`;
  }

  function isPublishedPilot(row) {
    return row?.id === Core.SEVEN_ARCHES_PROPERTY_ID && row.architecture_version === 'rooms_v2' && row.is_published === true;
  }

  function getPropertyReadiness(row) {
    const source = Core.asObject(row?.readiness);
    if (isPublishedPilot(row)) {
      const runtime = row.booking_runtime;
      const blockers = Core.asArray(source.preparation_blockers ?? source.blockers);
      // H2B1 preparation is not the published 114497 booking contract.
      // Preserve every unrelated blocker and never infer LIVE from publication alone.
      const currentBlockers = blockers.filter(code => code !== 'h2b1_schedule_product_not_executable');
      const verified = runtime?.hotel_id === row.id && ['request_enabled','auto_enabled','paid_enabled'].every(key => typeof runtime[key] === 'boolean');
      const active = verified && (runtime.request_enabled || runtime.auto_enabled || runtime.paid_enabled);
      const status = currentBlockers.length ? 'BLOCKED' : !verified ? 'UNVERIFIED' : active ? 'LIVE' : 'BLOCKED';
      return { ...source, state: status, preparation_state: status, blockers: currentBlockers.length ? currentBlockers : !verified ? ['Published booking runtime could not be verified'] : active ? [] : ['All scoped booking routes are disabled'], historical_preparation: source };
    }
    if (source.state) return source;
    return {
      state: row?.architecture_version === 'legacy' ? 'LEGACY' : (row?.readiness_state || 'DRAFT'),
      preparation_state: row?.preparation_state || row?.readiness_state || 'DRAFT',
      blockers: Core.asArray(row?.readiness_blockers),
      warnings: Core.asArray(row?.readiness_warnings),
    };
  }

  function init() {
    if (state.initialized) return;
    state.initialized = true;
    byId('hotelPropertySearch')?.addEventListener('input', renderPropertyList);
    byId('hotelPropertyArchitectureFilter')?.addEventListener('change', renderPropertyList);
    byId('hotelPropertyReadinessFilter')?.addEventListener('change', renderPropertyList);
    byId('btnAddHotel')?.addEventListener('click', openNewPropertyDialog);
    document.addEventListener('keydown', handleGlobalKeydown);
  }

  function handleGlobalKeydown(event) {
    if (state.modal) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeModal();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = Array.from(state.modal.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )).filter((element) => !element.hidden && element.getAttribute('aria-hidden') !== 'true');
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
      return;
    }
    if (event.key !== 'Escape') return;
    if (state.workspace) closeWorkspace();
  }

  let directoryLoadGeneration = 0;
  async function loadPropertyList() {
    init();
    if (state.loading) return;
    const generation = ++directoryLoadGeneration;
    state.loading = true;
    const list = byId('hotelPropertyList');
    if (list) list.innerHTML = '<div class="hotel-property-empty"><span class="hotel-workspace-spinner" aria-hidden="true"></span> Loading properties…</div>';
    try {
      const properties = await Repository.listProperties();
      // Directory metadata is independently authorized. Do not block its
      // display on the much more expensive public booking-context proof.
      const snapshot = properties.map(property => isPublishedPilot(property)
        ? { ...property, booking_runtime: null } : property);
      state.properties = snapshot;
      renderPropertyList();
      updateDirectoryStats();
      // Until the separate exact-property read succeeds, readiness remains
      // UNVERIFIED (or BLOCKED). Publication alone never implies LIVE.
      if (snapshot.some(isPublishedPilot)) {
        void Promise.all(snapshot.map(async property => {
          if (!isPublishedPilot(property)) return property;
          try {
            const runtime = await Repository.getPublishedBookingRuntime(property.id);
            return { ...property, booking_runtime: runtime };
          } catch (_) { return property; }
        })).then(enriched => {
          // A newer refresh supersedes this snapshot, even if an old RPC
          // finishes later. Never overwrite the newer directory.
          if (generation !== directoryLoadGeneration || state.properties !== snapshot) return;
          state.properties = enriched;
          renderPropertyList();
        }).catch(() => { /* Keep the already rendered, unverified directory. */ });
      }
      await openReviewFromLocation();
    } catch (error) {
      const message = error?.isFoundationMissing
        ? 'Hotels H2A Admin foundation is not deployed. Run the approved H2A SQL before deploying this UI.'
        : (error?.message || 'Failed to load properties.');
      if (list) list.innerHTML = `<div class="hotel-property-empty hotel-property-empty--error">${escapeHtml(message)}</div>`;
      toast(message, 'error');
      throw error;
    } finally {
      state.loading = false;
    }
  }

  // Both the notification handler and the directory loader can call this.
  // Never consume a link before the exact workspace has actually opened.
  let reviewRouteInFlight = null;
  function openReviewFromLocation() {
    const params = typeof root.location?.search === 'string' && typeof URLSearchParams === 'function'
      ? new URLSearchParams(root.location.search) : null;
    const hotel = params?.get('hotel_review');
    if (hotel !== Core.SEVEN_ARCHES_PROPERTY_ID || root.location.hash !== '#hotels'
      || !byId('viewHotels')?.classList.contains('active') || byId('hotelsTabHotels')?.hidden) return Promise.resolve(false);
    const rawProposal = params.get('hotel_proposal');
    const proposalId = Core.normalizeUuid(rawProposal);
    const kind = params.get('hotel_review_kind');
    if ((rawProposal || kind) && (!proposalId || !['room','property'].includes(kind))) return Promise.resolve(false);
    if (reviewRouteInFlight) return reviewRouteInFlight;
    const search = root.location.search;
    reviewRouteInFlight = Promise.resolve().then(async () => {
      const opened = await openWorkspace(hotel, { tab: 'overview', reviewProposalId: proposalId, reviewKind: kind, reviewNavigation: true });
      if (opened && root.location.search === search && root.location.hash === '#hotels') {
        const cleanUrl = new URL(root.location.href);
        ['hotel_review','hotel_proposal','hotel_review_kind'].forEach(key => cleanUrl.searchParams.delete(key));
        root.history.replaceState(null, '', cleanUrl.toString());
      }
      return opened === true;
    }).finally(() => { reviewRouteInFlight = null; });
    return reviewRouteInFlight;
  }

  function updateDirectoryStats() {
    const total = state.properties.length;
    const published = state.properties.filter((property) => property.is_published === true).length;
    if (byId('hotelsStatTotal')) byId('hotelsStatTotal').textContent = String(total);
    if (byId('hotelsStatPublished')) byId('hotelsStatPublished').textContent = String(published);
    if (byId('hotelsStatSubtitle')) {
      const v2 = state.properties.filter((property) => property.architecture_version === 'rooms_v2').length;
      byId('hotelsStatSubtitle').textContent = `${total - v2} legacy · ${v2} Rooms V2`;
    }
  }

  function filteredProperties() {
    const search = String(byId('hotelPropertySearch')?.value || '').trim().toLowerCase();
    const architecture = String(byId('hotelPropertyArchitectureFilter')?.value || 'all');
    const readiness = String(byId('hotelPropertyReadinessFilter')?.value || 'all');
    return state.properties.filter((property) => {
      const ready = getPropertyReadiness(property);
      const haystack = [
        propertyTitle(property),
        property.city,
        property.owner_partner_name || property.owner_partner?.name,
        property.slug,
      ].map((value) => String(value || '').toLowerCase()).join(' ');
      if (search && !haystack.includes(search)) return false;
      if (architecture !== 'all' && property.architecture_version !== architecture) return false;
      const effectiveReady = property.architecture_version === 'legacy' && readiness === 'LEGACY'
        ? 'LEGACY'
        : (ready.preparation_state || ready.state);
      if (readiness !== 'all' && effectiveReady !== readiness && ready.state !== readiness) return false;
      return true;
    });
  }

  function renderPropertyList() {
    const container = byId('hotelPropertyList');
    if (!container) return;
    const rows = filteredProperties();
    if (!rows.length) {
      container.innerHTML = '<div class="hotel-property-empty">No properties match the current filters.</div>';
      return;
    }
    container.innerHTML = rows.map(renderPropertyCard).join('');
    container.querySelectorAll('[data-hotel-open-workspace]').forEach((button) => {
      button.addEventListener('click', () => void openWorkspace(button.dataset.hotelOpenWorkspace));
    });
    container.querySelectorAll('[data-hotel-edit-basic]').forEach((button) => {
      button.addEventListener('click', () => void openWorkspace(button.dataset.hotelEditBasic, { tab: 'overview' }));
    });
    container.querySelectorAll('[data-hotel-advanced]').forEach((button) => {
      button.addEventListener('click', () => window.editHotel?.(button.dataset.hotelAdvanced));
    });
    container.querySelectorAll('[data-hotel-toggle-legacy-publication]').forEach((button) => {
      button.addEventListener('click', () => {
        const row = state.properties.find((property) => property.id === button.dataset.hotelToggleLegacyPublication);
        if (!row || row.architecture_version !== 'legacy') return;
        window.toggleHotelPublish?.(row.id, row.is_published !== true);
      });
    });
  }

  function renderPropertyCard(property) {
    const readiness = getPropertyReadiness(property);
    const preparation = readiness.preparation_state || readiness.state || 'DRAFT';
    const roomCount = Number(property.room_type_count || 0);
    const inventory = Number(property.total_inventory ?? property.configured_inventory ?? 0);
    const ratePlans = Number(property.rate_plan_count || 0);
    const hasPreparation = roomCount > 0 || ratePlans > 0 || Number(property.room_rate_count || readiness.room_rate_count || 0) > 0;
    const upcoming = Number(property.upcoming_booking_count || 0);
    const price = property.price_from == null ? null : Number(property.price_from);
    const title = propertyTitle(property);
    const image = String(property.cover_image_url || Core.asArray(property.photos)[0] || '').trim();
    const architecture = property.architecture_version || 'legacy';
    const legacySummary = architecture === 'legacy' ? legacyPricingSummary(property) : null;
    const owner = property.owner_partner_name || property.owner_partner?.name || 'Not assigned';
    const publicLabel = property.is_published ? (architecture === 'rooms_v2' ? 'Published Rooms V2' : 'Published legacy page') : 'Not published';
    const readinessLabel = architecture === 'legacy' && !hasPreparation
      ? 'LEGACY'
      : preparation.replaceAll('_', ' ');
    return `
      <article class="hotel-property-card" data-property-id="${escapeAttr(property.id)}">
        <div class="hotel-property-card__media">
          ${image
            ? `<img src="${escapeAttr(image)}" alt="" loading="lazy" />`
            : '<div class="hotel-property-card__placeholder" aria-hidden="true">⌂</div>'}
        </div>
        <div class="hotel-property-card__body">
          <div class="hotel-property-card__heading">
            <div>
              <span class="hotel-workspace-eyebrow">${escapeHtml(architectureLabel(architecture))}</span>
              <h3>${escapeHtml(title)}</h3>
              <p>${escapeHtml(property.city || 'Location not specified')} · ${escapeHtml(owner)}</p>
            </div>
            <span class="hotel-workspace-status hotel-workspace-status--${statusTone(readinessLabel)}">${escapeHtml(readinessLabel)}</span>
          </div>
          ${architecture === 'legacy' ? `
            <div class="hotel-property-card__configuration-split">
              <section class="hotel-property-card__legacy-pricing">
                <span class="hotel-workspace-eyebrow">Current public pricing</span>
                <strong>${legacyPublicPriceMarkup(legacySummary)}</strong>
                <small>${escapeHtml(legacySummary.pricing_model_label)} · ${legacySummary.pricing_rule_count} legacy pricing rule${legacySummary.pricing_rule_count === 1 ? '' : 's'}</small>
                <small>${legacySummary.configured_product_count} configured accommodation product${legacySummary.configured_product_count === 1 ? '' : 's'} · ${legacySummary.product_kind === 'property_level_accommodation' ? 'property-level legacy product' : 'structured legacy rooms'}</small>
              </section>
              <section class="hotel-property-card__v2-preparation">
                <span class="hotel-workspace-eyebrow">Rooms V2 preparation</span>
                <div class="hotel-property-card__metrics hotel-property-card__metrics--preparation">
                  <span><strong>${roomCount}</strong> normalized room types</span>
                  <span><strong>${inventory}</strong> inventory</span>
                  <span><strong>${ratePlans}</strong> rate plans</span>
                  <span><strong>${price == null ? 'Not configured' : escapeHtml(formatMoney(price, property.currency))}</strong> ${price == null ? 'shadow setup' : 'configured from'}</span>
                </div>
              </section>
            </div>` : `
            <div class="hotel-property-card__metrics">
              <span><strong>${roomCount}</strong> room types</span>
              <span><strong>${inventory}</strong> inventory</span>
              <span><strong>${ratePlans}</strong> rate plans</span>
              <span><strong>${price == null ? 'Not configured' : escapeHtml(formatMoney(price, property.currency))}</strong> configured from</span>
              <span><strong>${upcoming}</strong> upcoming</span>
            </div>`}
          <div class="hotel-property-card__meta">
            <span>${escapeHtml(publicLabel)}</span>
            <span>${escapeHtml(isPublishedPilot(property)
              ? ({en:'Booking by date · Check stay',pl:'Zależnie od terminu · Sprawdź pobyt',he:'לפי תאריך · בדיקת שהייה'}[pricingUiLanguage()] || 'Check stay')
              : bookingModeLabel(property.booking_mode))}</span>
            ${architecture === 'legacy' ? `<span>${upcoming} upcoming</span>` : ''}
            ${Core.asArray(readiness.blockers).length ? `<span class="hotel-property-card__blocker">${escapeHtml(Core.asArray(readiness.blockers)[0])}</span>` : ''}
          </div>
          <div class="hotel-property-card__actions">
            <button class="btn-primary" type="button" data-hotel-open-workspace="${escapeAttr(property.id)}">Open workspace</button>
            <button class="btn-secondary" type="button" data-hotel-edit-basic="${escapeAttr(property.id)}">Edit basic property</button>
            <button class="btn-secondary" type="button" disabled title="Property duplication is deferred until rooms, rates and media copy semantics are reviewed">Duplicate</button>
            ${architecture === 'legacy'
              ? `<button class="btn-secondary" type="button" data-hotel-toggle-legacy-publication="${escapeAttr(property.id)}">${property.is_published ? 'Unpublish' : 'Publish'}</button>`
              : isPublishedPilot(property) ? '' : '<button class="btn-secondary" type="button" disabled title="Requires a reviewed publication contract">Publish unavailable</button>'}
            ${architecture === 'legacy'
              ? `<button class="btn-secondary" type="button" data-hotel-advanced="${escapeAttr(property.id)}">Advanced / legacy</button>`
              : isPublishedPilot(property) ? '' : '<button class="btn-secondary" type="button" disabled title="Legacy JSON pricing controls do not apply to Rooms V2">Legacy editor unavailable</button>'}
          </div>
        </div>
      </article>`;
  }

  async function openWorkspace(hotelId, options = {}) {
    init();
    const id = Core.normalizeUuid(hotelId);
    if (!id) return;
    const directory = byId('hotelPropertyDirectory');
    const workspaceElement = byId('hotelPropertyWorkspace');
    if (!workspaceElement) return;
    state.lastFocused = document.activeElement?.shadowRoot?.activeElement || document.activeElement;
    if (directory) directory.hidden = true;
    workspaceElement.hidden = false;
    workspaceElement.innerHTML = '<div class="hotel-property-empty"><span class="hotel-workspace-spinner" aria-hidden="true"></span> Loading Property Workspace…</div>';
    try {
      Repository.setPostConversionWorkspace(false);
      state.workspace = await Repository.getWorkspace(id);
      state.bookingRuntime = null;
      if (isPublishedPilot(state.workspace.property)) {
        try { state.bookingRuntime = await Repository.getPublishedBookingRuntime(id); } catch (_) { /* Readiness stays unverified. */ }
      }
      Repository.setPostConversionWorkspace(
        state.workspace?.property?.architecture_version === 'rooms_v2',
      );
      state.shadowPreparation = null;
      state.shadowPreparationError = null;
      if (id === Core.SEVEN_ARCHES_PROPERTY_ID) {
        try { state.shadowPreparation = await Repository.getShadowPreparationState(id); }
        catch (error) { state.shadowPreparationError = error; }
      }
      state.capabilityLifecycle = null;
      state.capabilityLifecycleError = null;
      try { state.capabilityLifecycle = await Repository.getCapabilityLifecycle(); }
      catch (error) { state.capabilityLifecycleError = error; }
      state.h3Configuration = null;
      state.h3ConfigurationError = null;
      state.contentControl = null;
      state.contentControlError = null;
      state.partnerPropertyProposals = null;
      state.partnerPropertyProposalsError = null;
      state.roomPhotoProposals = null;
      state.roomPhotoProposalsError = null;
      state.pricingPromotionPreview = null;
      state.pricingPromotionError = null;
      state.pricingActivation = null;
      state.pricingActivationError = null;
      state.partnerPermissions = null;
      state.partnerPermissionsError = null;
      state.pricingControl = null;
      state.pricingControlError = null;
      state.pricingControlLoading = false;
      state.reviewedPricingControl = null;
      state.reviewedPricingError = null;
      state.reviewedPricingLoading = false;
      state.presentation = null;
      state.presentationError = null;
      state.pricingSelection = { room_rate_id: null, section: null };
      try {
        state.h3Configuration = await Repository.getH3Configuration(id);
      } catch (error) {
        state.h3ConfigurationError = error;
      }
      try {
        state.contentControl = await Repository.getContentControl(id);
      } catch (error) {
        state.contentControlError = error;
      }
      if (id === Core.SEVEN_ARCHES_PROPERTY_ID) {
        try {
          state.partnerPropertyProposals = await Repository.getPartnerPropertyProposals(id);
        } catch (error) {
          state.partnerPropertyProposalsError = error;
        }
        try { state.roomPhotoProposals = await Repository.getRoomPhotoProposals(id); }
        catch (error) { state.roomPhotoProposalsError = error; }
      }
      if (id === Core.SEVEN_ARCHES_PROPERTY_ID) {
        try {
          state.pricingActivation = await Repository.getSevenArchesPricingActivation();
        } catch (error) {
          state.pricingActivationError = error;
        }
        if (!['ready', 'active'].includes(state.pricingActivation?.status)) {
          try {
            state.pricingPromotionPreview = await Repository.getLegacyPricingPromotionPreview(id);
          } catch (error) {
            state.pricingPromotionError = error;
          }
        }
      }
      try {
        // Published Rooms V2 already has a verified post-Stripe content read.
        // Never feed that lifecycle into the legacy permission writer contract.
        state.partnerPermissions = isPublishedPilot(state.workspace.property)
          ? publishedPartnerPermissionSnapshot(state.contentControl, id)
          : await Repository.getPartnerHotelPermissions(id);
      } catch (error) {
        state.partnerPermissionsError = error;
      }
      try {
        let bookingAvailability = null;
        try {
          if (!isPublishedPilot(state.workspace.property)) {
            const presentationFrom = todayIsoDate();
            bookingAvailability = await Repository.getAvailabilityControl(id, presentationFrom, addCalendarDays(presentationFrom, 30));
          }
        } catch (_error) {
          bookingAvailability = null;
        }
        state.historyLimit = Core.normalizeUuid(options.bookingId) ? 200 : 100;
        state.presentation = await Repository.getBookingsPaymentsPresentation(id, {
          publishedRoomsV2: isPublishedPilot(state.workspace.property),
          limit: state.historyLimit,
          fullBookingManagement: true,
          fullPaymentManagement: true,
          upcomingBookings: Number.isInteger(state.workspace.counts?.upcoming_bookings)
            ? state.workspace.counts.upcoming_bookings
            : null,
          availability: bookingAvailability,
          rooms: state.workspace.room_types,
          currency: state.workspace.property.currency,
        });
      } catch (error) {
        state.presentationError = error;
      }
      try {
        state.pricingControl = await Repository.getPricingControl(id);
      } catch (error) {
        state.pricingControlError = error;
      }
      if (id === Core.SEVEN_ARCHES_PROPERTY_ID) {
        try {
          state.reviewedPricingControl = await Repository.getSevenArchesReviewedPricing(id);
        } catch (error) {
          state.reviewedPricingError = error;
        }
      }
      state.calendar = {
        loading: false,
        error: null,
        anchor_date: todayIsoDate(),
        view: 'month',
        data: null,
        selected_product_ids: [],
        mobile_product_id: null,
        selection_start: null,
        selection_end: null,
        selection_anchor: null,
        drag_active: false,
        external_calendar: null,
        external_calendar_error: null,
        external_calendar_provider_reviews: null,
        external_calendar_provider_reviews_error: null,
      };
      try {
        state.calendar.external_calendar = await Repository.getExternalCalendarControl(id);
        state.calendar.deskSyncAt = Date.now();
      } catch (error) {
        state.calendar.external_calendar_error = error;
      }
      const defaultDesk = root.CEHotelDesk && isPublishedPilot(state.workspace.property)
        && !options.tab && !options.reviewNavigation && !options.bookingId;
      state.activeTab = defaultDesk ? 'desk' : (options.tab || 'overview');
      renderWorkspace();
      workspaceElement.scrollIntoView({ block: 'start' });
      if (options.reviewNavigation) focusHotelReview(workspaceElement, options);
      return true;
    } catch (error) {
      workspaceElement.innerHTML = `
        <div class="hotel-property-empty hotel-property-empty--error">
          <p>${escapeHtml(error?.message || 'Failed to load Property Workspace.')}</p>
          <button class="btn-secondary" type="button" data-hotel-workspace-back>Back to properties</button>
        </div>`;
      workspaceElement.querySelector('[data-hotel-workspace-back]')?.addEventListener('click', closeWorkspace);
      toast(error?.message || 'Failed to load Property Workspace.', 'error');
      return false;
    }
  }

  function focusHotelReview(container, options) {
    const id = Core.normalizeUuid(options.reviewProposalId);
    const kind = options.reviewKind;
    const exact = id && (kind === 'room' || kind === 'property')
      ? Array.from(container.querySelectorAll(kind === 'room' ? '[data-room-photo-proposal]' : '[data-partner-property-proposal]')).find(el => (kind === 'room' ? el.dataset.roomPhotoProposal : el.dataset.partnerPropertyProposal) === id)
      : null;
    // A terminal or missing exact proposal must not silently focus another proposal.
    const target = exact || (id ? null : container.querySelector('[data-room-photo-proposal], [data-partner-property-proposal]')) || container.querySelector('#hotelRoomPhotoReviews');
    if (target) {
      target.setAttribute('tabindex', '-1');
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'start'});
    }
    if (id && !exact) toast('This proposal is no longer pending. The current review list is shown.', 'info');
  }

  function closeWorkspace() {
    Repository.setPostConversionWorkspace(false);
    const directory = byId('hotelPropertyDirectory');
    const workspaceElement = byId('hotelPropertyWorkspace');
    state.workspace = null;
    state.bookingRuntime = null;
    state.h3Configuration = null;
    state.h3ConfigurationError = null;
    state.contentControl = null;
    state.contentControlError = null;
    state.partnerPropertyProposals = null;
    state.partnerPropertyProposalsError = null;
    state.pricingPromotionPreview = null;
    state.pricingPromotionError = null;
    state.pricingActivation = null;
    state.pricingActivationError = null;
    state.partnerPermissions = null;
    state.partnerPermissionsError = null;
    state.pricingControl = null;
    state.pricingControlError = null;
    state.pricingControlLoading = false;
    state.reviewedPricingControl = null;
    state.reviewedPricingError = null;
    state.reviewedPricingLoading = false;
    state.presentation = null;
    state.presentationError = null;
    state.helpController?.destroy?.();
    state.helpController = null;
    state.pricingSelection = { room_rate_id: null, section: null };
    state.calendar.data = null;
    if (workspaceElement) {
      workspaceElement.hidden = true;
      workspaceElement.innerHTML = '';
    }
    if (directory) directory.hidden = false;
    state.lastFocused?.focus?.();
  }

  const PUBLISHED_WORKSPACE_GROUPS = Object.freeze([
    ['Daily operations', ['overview', 'bookings', 'payments', 'calendar']],
    ['Property & prices', ['rooms', 'pricing', 'content', 'booking_setup']],
    ['Connections & audit', ['partner', 'distribution', 'activity']],
  ]);

  function showHotelDesk() {
    state.activeTab = 'desk';
    renderWorkspace();
  }

  function renderHotelDesk(container, property) {
    container.editHotelAlbum = root.CEHotelDesk.mount(container, {
      state, Repository, Core, lang: pricingUiLanguage(), esc: escapeHtml, attr: escapeAttr,
      today: todayIsoDate, title: propertyTitle(property), closeWorkspace, openModal, closeModal,
      room: openRoomEditor, rules: openH3ConfigurationEditor, media: openPropertyMediaEditor,
      validateSelectedImages, setModalSaving, toast, reload: () => openWorkspace(property.id, { tab: 'desk' }),
      tiers: sevenArchesReviewedPricingTierRows, editRates: openSevenArchesReviewedPricingEditor,
      partnerName: p => operationalAssignmentPartner(p.partner_id, p)?.name,
      sync: sourceId => openExternalCalendarAction(sourceId, 'calendar_sync', 'trigger'),
      stripePaymentsView, previewDraft: previewAvailabilityDraft,
      card: adminBookingPresentationCard, rerender: showHotelDesk,
      bindCancel(overlay) {
        overlay.querySelectorAll('[data-review-booking-cancellation]').forEach(button => {
          button.addEventListener('click', () => {
            const id = button.dataset.reviewBookingCancellation;
            closeModal();
            state.activeTab = 'bookings';
            renderWorkspace();
            Array.from(container.querySelectorAll('[data-review-booking-cancellation]'))
              .find(item => item.dataset.reviewBookingCancellation === id)?.click();
          });
        });
      },
      section(key) {
        if (!WORKSPACE_TABS.some(([id]) => id === key)) return;
        state.activeTab = key;
        if (key === 'calendar') {
          state.calendar.data = null;
          state.calendar.error = null;
          state.calendar.view = state.calendar.deskView === 60 ? 'two_months' : 'month';
        }
        renderWorkspace();
      },
    });
  }

  function renderWorkspace() {
    const container = byId('hotelPropertyWorkspace');
    if (!container || !state.workspace) return;
    const property = state.workspace.property;
    const hasDesk = isPublishedPilot(property);
    if (hasDesk) {
      // Keep every route, review link and post-save refresh in the same workspace.
      // Slot the live form nodes so all document-level bindings and ACLs keep working.
      try {
        if (state.activeTab !== 'desk' && !WORKSPACE_TABS.some(([id]) => id === state.activeTab)) state.activeTab = 'desk';
        renderHotelDesk(container, property);
        if (state.activeTab !== 'desk') {
          const controls = document.createElement('div');
          controls.slot = 'hotel-controls';
          controls.className = 'cehd-controls';
          controls.dataset.tool = state.activeTab;
          const technical = ['overview','payments','partner','distribution'].includes(state.activeTab) ? capabilityLifecycleMarkup() : '';
          controls.innerHTML = `${adminLifecycleBannerMarkup()}
            <div class="hotel-workspace-panel" id="hotelWorkspaceActivePanel"></div>${technical}`;
          container.querySelector('.cehd-host').appendChild(controls);
          bindCapabilityLifecycle(controls);
          renderActivePanel();
        }
      } catch (error) {
        console.error('Hotel controls unavailable', error);
        container.innerHTML = '<div class="cehd-controls"><p role="alert">Unable to load this section. No changes were made by opening it.</p><button type="button" class="btn-primary" data-retry-desk>Stay calendar</button> <button type="button" class="btn-secondary" data-retry-property>Reload property</button></div>';
        container.querySelector('[data-retry-desk]').onclick = showHotelDesk;
        container.querySelector('[data-retry-property]').onclick = () => openWorkspace(property.id);
      }
      return;
    }
    const readiness = isPublishedPilot(property)
      ? getPropertyReadiness({ ...property, readiness: state.workspace.readiness, booking_runtime: state.bookingRuntime })
      : Core.deriveWorkspaceReadiness(state.workspace);
    const preparationLabel = readiness.preparation_label || readiness.preparation_state;
    const published = isPublishedPilot(property);
    const tabs = published
      ? PUBLISHED_WORKSPACE_GROUPS.flatMap(([, keys]) => keys.map(key => WORKSPACE_TABS.find(([id]) => id === key)))
      : WORKSPACE_TABS;
    const tabMarkup = ([key, label]) => `
          <button type="button" role="tab" id="hotelWorkspaceTab-${key}" data-hotel-workspace-tab="${key}" aria-controls="hotelWorkspaceActivePanel" aria-selected="${state.activeTab === key}" tabindex="${state.activeTab === key ? '0' : '-1'}" class="${state.activeTab === key ? 'is-active' : ''}">${escapeHtml(key === 'pricing' ? pricingUiText(label) : label)}</button>
        `;
    container.innerHTML = `
      <header class="hotel-workspace-header">
        <button class="hotel-workspace-back" type="button" data-hotel-workspace-back aria-label="Back to property list">←</button>
        <div class="hotel-workspace-header__title">
          <span class="hotel-workspace-eyebrow">Property Workspace · ${escapeHtml(architectureLabel(property.architecture_version))}</span>
          <h2>${escapeHtml(propertyTitle(property))}</h2>
          <p>${escapeHtml(property.city || 'Location not specified')} · ${escapeHtml(bookingModeLabel(property.booking_mode))}</p>
        </div>
        <div class="hotel-workspace-header__status">
          <span class="hotel-workspace-status hotel-workspace-status--${statusTone(property.architecture_version === 'legacy' ? 'LEGACY' : preparationLabel)}">
            ${escapeHtml(property.architecture_version === 'legacy' ? 'LEGACY PROPERTY' : preparationLabel.replaceAll('_', ' '))}
          </span>
          ${property.architecture_version === 'legacy' && readiness.has_configuration
            ? `<span class="hotel-workspace-status hotel-workspace-status--${statusTone(preparationLabel)}">V2 ${escapeHtml(preparationLabel.replaceAll('_', ' '))}</span>`
            : ''}
        </div>
      </header>
      ${adminLifecycleBannerMarkup()}
      ${published ? '' : capabilityLifecycleMarkup()}
      <nav class="hotel-workspace-tabs${published ? ' hotel-workspace-tabs--grouped' : ''}" role="tablist" aria-label="Property Workspace sections">
        ${published ? PUBLISHED_WORKSPACE_GROUPS.map(([label, keys]) => `<div class="hotel-workspace-tab-group" role="group" aria-label="${escapeAttr(label)}"><span aria-hidden="true">${escapeHtml(label)}</span><div>${keys.map(key => tabMarkup(tabs.find(([id]) => id === key))).join('')}</div></div>`).join('') : tabs.map(tabMarkup).join('')}
      </nav>
      <div class="hotel-workspace-panel" id="hotelWorkspaceActivePanel" role="tabpanel" aria-labelledby="hotelWorkspaceTab-${escapeAttr(state.activeTab)}" tabindex="0"></div>
      ${published ? capabilityLifecycleMarkup() : ''}`;
    container.querySelector('[data-hotel-workspace-back]')?.addEventListener('click', closeWorkspace);
    bindCapabilityLifecycle(container);
    const activateTab = (key, options = {}) => {
      state.activeTab = key;
      renderWorkspace();
      if (options.focus === true) {
        byId(`hotelWorkspaceTab-${key}`)?.focus();
      }
    };
    container.querySelectorAll('[data-hotel-workspace-tab]').forEach((button) => {
      button.addEventListener('click', () => activateTab(button.dataset.hotelWorkspaceTab));
      button.addEventListener('keydown', (event) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        const keys = tabs.map(([key]) => key);
        const currentIndex = keys.indexOf(button.dataset.hotelWorkspaceTab);
        const rtl = document.documentElement?.dir === 'rtl' || button.closest('[dir="rtl"]');
        let nextIndex = currentIndex;
        if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = keys.length - 1;
        else {
          const visualStep = event.key === 'ArrowRight' ? 1 : -1;
          const step = rtl ? -visualStep : visualStep;
          nextIndex = (currentIndex + step + keys.length) % keys.length;
        }
        event.preventDefault();
        activateTab(keys[nextIndex], { focus: true });
      });
    });
    renderActivePanel();
  }

  function renderActivePanel() {
    if (state.activeTab === 'desk' && state.workspace) { renderWorkspace(); return; }
    const panel = byId('hotelWorkspaceActivePanel');
    if (!panel || !state.workspace) return;
    const renderers = {
      overview: renderOverviewPanel,
      rooms: renderRoomsPanel,
      pricing: renderPricingPanel,
      calendar: renderCalendarPanel,
      booking_setup: renderBookingSetupPanel,
      bookings: renderBookingsPanel,
      payments: renderPaymentsPanel,
      content: renderContentPanel,
      partner: renderPartnerPanel,
      distribution: renderDistributionPanel,
      activity: renderActivityPanel,
    };
    (renderers[state.activeTab] || renderOverviewPanel)(panel);
    activateWorkspaceHelp();
  }

  function workspacePanelHeader(title, description, actions = '') {
    const normalized = String(title || '').toLowerCase();
    const topic = normalized.startsWith('overview') ? 'section.overview'
      : normalized.startsWith('rooms') ? 'section.rooms'
        : normalized.startsWith('rates') ? 'section.pricing'
          : normalized.startsWith('calendar') ? 'section.calendar'
            : normalized.startsWith('bookings') ? 'section.bookings'
              : normalized.startsWith('payments') ? 'section.payments' : null;
    const controlTopic = topic === 'section.rooms' ? 'controls.rooms'
      : topic === 'section.pricing' ? 'controls.pricing'
        : topic === 'section.calendar' ? 'controls.calendar'
          : topic === 'section.bookings' ? 'controls.bookings'
            : topic === 'section.payments' ? 'controls.payments' : null;
    return `<header class="hotel-workspace-panel-header"><div><div class="hotel-workspace-help-heading"><h3>${escapeHtml(title)}</h3>${topic ? workspaceHelpButton(topic, true) : ''}${controlTopic ? workspaceHelpButton(controlTopic) : ''}</div><p>${escapeHtml(description)}</p></div>${actions}</header>`;
  }

  function workspaceHelpButton(topic, section = false) {
    return root.HotelsV2WorkspaceHelp?.helpButton?.(topic, { section }) || '';
  }

  function activateWorkspaceHelp() {
    if (!root.HotelsV2WorkspaceHelp?.createController) return;
    state.helpController?.destroy?.();
    state.helpController = root.HotelsV2WorkspaceHelp.createController({
      root: byId('hotelPropertyWorkspace'), language: pricingUiLanguage(), role: 'admin',
    });
  }

  function capabilityLifecycleMarkup() {
    const lifecycle = state.capabilityLifecycle;
    if (!lifecycle) return '<section class="hotel-workspace-card" data-capability-lifecycle><h3>Hotels capability lifecycle unavailable</h3><p>The audited activation stage must be installed and verified. No capability changes are available.</p></section>';
    const labels = { rooms: 'Rooms V2 backend capability', external: 'External calendar capability',
      stripe: 'Stripe Connect platform capability', instant: 'Instant booking capability', public_booking: 'Public booking capability' };
    const descriptions = { rooms: 'Enables the backend capability, not public customer booking.',
      external: 'Existing reviewed source and worker activation remains a separate contract.',
      stripe: 'Does not grant Partner onboarding permission, connect an account or change payment routing.',
      instant: 'Requires a separately approved instant-booking contract.', public_booking: 'Historical platform-wide public switch. Scoped published booking routes are verified separately.' };
    return `<details class="hotel-workspace-card" data-capability-lifecycle><summary>Audited global Hotels capabilities</summary><p>Historical platform-wide capability ledger. Its legacy public switch is not the published How guests book 7 Kamares. Each permitted change requires explicit review and confirmation.</p><p data-capability-audit>Audit version ${lifecycle.version}</p>${state.capabilityLifecycleError ? `<p role="alert">${escapeHtml(state.capabilityLifecycleError.message || 'Decision could not be verified. Do not retry automatically; inspect current state.')}</p>` : ''}<div class="hotel-workspace-grid">${lifecycle.capabilities.map((row) => `<article class="hotel-workspace-card" data-capability="${row.key}"><h4>${labels[row.key]}</h4><strong>${row.enabled ? 'ON' : 'OFF'}</strong><p>${descriptions[row.key]}</p>${row.blocked_reasons.length ? `<p data-capability-blocked>${row.blocked_reasons.map(escapeHtml).join(', ')}</p>` : '<p>Prerequisites satisfied; explicit human confirmation required.</p>'}<button class="btn-secondary" type="button" data-capability-request="${row.key}" ${state.capabilityLifecycleBusy || !['rooms', 'stripe'].includes(row.key) || (!row.enabled && row.blocked_reasons.length) ? 'disabled' : ''}>Review ${row.enabled ? 'disable' : 'enable'}</button><div data-capability-form-slot></div></article>`).join('')}</div></details>`;
  }

  function bindCapabilityLifecycle(container) {
    container.querySelectorAll('[data-capability-request]').forEach((button) => button.addEventListener('click', () => {
      if (state.capabilityLifecycleBusy) return;
      const capability = button.dataset.capabilityRequest;
      const row = state.capabilityLifecycle?.capabilities.find((entry) => entry.key === capability);
      if (!row || !['rooms', 'stripe'].includes(capability)) return;
      const expectedVersion = state.capabilityLifecycle.version;
      const slot = button.parentElement.querySelector('[data-capability-form-slot]');
      slot.innerHTML = `<form data-capability-decision><p>Target: ${escapeHtml(capability)} ${row.enabled ? 'OFF' : 'ON'}. This is not pricing activation or a public launch.</p><label>Reason<textarea name="reason" required minlength="10" maxlength="1000"></textarea></label><label><input type="checkbox" name="confirmation" required> I explicitly authorize this global capability change.</label><button class="btn-primary" type="submit">Confirm capability decision</button></form>`;
      slot.querySelector('form').addEventListener('submit', async (event) => {
        event.preventDefault();
        if (state.capabilityLifecycleBusy) return;
        const form = event.currentTarget;
        if (!form.reportValidity()) return;
        const draft = { capability, enabled: !row.enabled, expectedVersion,
          reason: form.elements.reason.value.trim(), confirmed: form.elements.confirmation.checked };
        state.capabilityLifecycleBusy = true; state.capabilityLifecycleError = null;
        slot.replaceChildren(); container.querySelectorAll('[data-capability-request]').forEach((control) => { control.disabled = true; });
        try {
          const result = await Repository.setCapabilityLifecycle(draft);
          state.capabilityLifecycle = result.current;
          // Read refresh only. Never repeat the decision if a refreshed DTO fails.
          await refreshPricingControl();
        } catch (error) { state.capabilityLifecycleError = error; }
        finally { state.capabilityLifecycleBusy = false; renderWorkspace(); }
      });
    }));
  }

  function adminLifecycleBannerMarkup() {
    const messages = [];
    if (state.workspace?.property?.id === Core.SEVEN_ARCHES_PROPERTY_ID && !state.reviewedPricingControl) {
      messages.push(isPublishedPilot(state.workspace.property) ? 'Reviewed live pricing could not be loaded. Open Rates & Pricing and retry the secure read.' : workspacePresentationText('pricingUnavailable'));
    }
    const pendingPricing = Core.asArray(state.reviewedPricingControl?.proposals).filter(proposal => proposal.status === 'pending_admin_review');
    if (pendingPricing.some(proposal => !isPublishedPilot(state.workspace?.property) || proposal.fresh === true)) messages.push(workspacePresentationText('pricingPending'));
    // Expired published pricing proposals are audit history, not a task requiring action.
    const external = state.calendar?.external_calendar;
    if (state.calendar?.external_calendar_error) messages.push(workspacePresentationText('providerUnavailable'));
    else if (external) {
      const capability = external.provider_capability;
      const sources = Core.asArray(external.sources);
      if (capability?.stage !== 'provider_types_active') messages.push(workspacePresentationText('providerUnavailable'));
      else {
        if (Core.asArray(external.provider_proposals).some((proposal) => proposal.status === 'pending_admin_review')) {
          messages.push(workspacePresentationText('providerReviewPending'));
        }
        if (sources.some((source) => source.is_enabled && source.health?.status === 'degraded')) messages.push(workspacePresentationText('providerWarning'));
        else if (sources.some((source) => source.is_enabled)) {
          if (!isPublishedPilot(state.workspace?.property)) messages.push(workspacePresentationText('providerActive'));
        }
        else if (sources.some((source) => source.review_status === 'reviewed' && source.secret_configured)) messages.push(workspacePresentationText('providerReady'));
        else if (sources.some((source) => !source.secret_configured)) messages.push(workspacePresentationText('providerUrlMissing'));
        else if (!sources.length) messages.push(workspacePresentationText('providerSetup'));
      }
    }
    if (!messages.length) return '';
    return `<aside class="hotel-workspace-lifecycle" data-hotel-workspace-lifecycle><strong>${escapeHtml(workspacePresentationText('lifecycle'))}</strong><ul>${messages.map((message) => `<li>${escapeHtml(message)}</li>`).join('')}</ul></aside>`;
  }

  function refreshAdminLifecycleBanner() {
    const container = byId('hotelPropertyWorkspace');
    const header = container?.querySelector('.hotel-workspace-header');
    container?.querySelector('[data-hotel-workspace-lifecycle]')?.remove();
    const markup = adminLifecycleBannerMarkup();
    if (header && markup) header.insertAdjacentHTML('afterend', markup);
  }

  function i18nFields(prefix, label, values, type = 'input', maxLength = null) {
    const normalized = Core.normalizeI18n(values);
    const maxLengthAttribute = Number.isInteger(Number(maxLength)) && Number(maxLength) > 0
      ? ` maxlength="${Number(maxLength)}"`
      : '';
    return `<fieldset class="hotel-workspace-i18n"><legend>${escapeHtml(label)}</legend><div class="hotel-workspace-i18n-grid">
      ${Core.LANGUAGES.map((language) => `<label class="admin-form-field"><span>${escapeHtml(language.toUpperCase())}</span>${type === 'textarea'
        ? `<textarea name="${escapeAttr(prefix)}_${language}" rows="3" dir="${language === 'he' ? 'rtl' : 'ltr'}"${maxLengthAttribute}>${escapeHtml(normalized[language] || '')}</textarea>`
        : `<input name="${escapeAttr(prefix)}_${language}" type="text" value="${escapeAttr(normalized[language] || '')}" dir="${language === 'he' ? 'rtl' : 'ltr'}"${maxLengthAttribute} />`}</label>`).join('')}
    </div></fieldset>`;
  }

  function readI18n(formData, prefix) {
    return Core.normalizeI18n(Object.fromEntries(Core.LANGUAGES.map((language) => [language, formData.get(`${prefix}_${language}`)])));
  }

  function childPolicyText(policy, minimumAge, options = {}) {
    if (!policy) return options.inherit ? 'Use property policy' : 'Not reviewed';
    try { return Core.childrenPolicyLabel(policy, minimumAge); }
    catch (_error) { return 'Invalid policy'; }
  }

  function childPolicyOptions(policy, options = {}) {
    const current = String(policy || '');
    return `${options.allowInherit ? `<option value="" ${!current ? 'selected' : ''}>Use property policy</option>` : `<option value="" ${!current ? 'selected' : ''} disabled>Choose policy</option>`}
      <option value="allowed" ${current === 'allowed' ? 'selected' : ''}>Children allowed</option>
      <option value="not_allowed" ${current === 'not_allowed' ? 'selected' : ''}>Adults only / No children</option>
      <option value="minimum_age" ${current === 'minimum_age' ? 'selected' : ''}>Children allowed from minimum age</option>`;
  }

  function bindChildPolicyAge(form, policyName, ageName) {
    const policy = form.elements[policyName];
    const age = form.elements[ageName];
    const sync = () => {
      const enabled = policy.value === 'minimum_age';
      age.closest('label').hidden = !enabled;
      age.disabled = !enabled;
      age.required = enabled;
      if (!enabled) age.value = '';
    };
    policy.addEventListener('change', sync);
    sync();
  }

  function renderPropertyGuestPolicyCard(property) {
    const reviewed = Boolean(property.children_policy);
    return `<section class="hotel-workspace-card hotel-guest-policy-card${reviewed ? '' : ' is-unreviewed'}">
      <span class="hotel-workspace-eyebrow">Guest policy · Rooms V2 metadata</span>
      <h4>${escapeHtml(childPolicyText(property.children_policy, property.minimum_child_age))}</h4>
      <p>${property.architecture_version === 'legacy'
        ? 'Shadow metadata only. Current legacy public booking remains unchanged until an exact future migration.'
        : isPublishedPilot(property) ? 'The published Rooms V2 booking contract uses this reviewed guest policy.' : 'Guest policy is checked by the property publication contract.'}</p>
      <button class="btn-secondary" type="button" data-edit-property-child-policy>${reviewed ? 'Edit children policy' : 'Review children policy'}</button>
    </section>`;
  }

  function openPropertyChildrenPolicyEditor() {
    const property = state.workspace.property;
    const overriddenRooms = state.workspace.room_types.filter((room) => (
      Boolean(room.children_policy_override) || room.minimum_child_age_override != null
    ));
    openModal({
      title: 'Children policy',
      body: `<form id="hotelPropertyChildPolicyForm" class="hotel-workspace-form">
        <p class="hotel-workspace-intro">Choose how this property accepts guests classified as children. This does not define a legal age category.</p>
        <div class="hotel-child-policy-options" role="group" aria-label="Children policy">
          <label class="admin-form-field"><span>Children</span><select name="children_policy" required>${childPolicyOptions(property.children_policy)}</select></label>
          <label class="admin-form-field"><span>Minimum child age</span><input name="minimum_child_age" type="number" min="${Core.CHILD_AGE_MIN}" max="${Core.CHILD_AGE_MAX}" step="1" value="${escapeAttr(property.minimum_child_age ?? '')}" /></label>
        </div>
        <label class="hotel-workspace-card hotel-guest-policy-inheritance">
          <input type="checkbox" name="clear_room_policy_overrides" value="true" ${overriddenRooms.length ? '' : 'disabled'} />
          <span><strong>Use this property policy for every Room Type</strong><small>${overriddenRooms.length
            ? `Clear ${overriddenRooms.length} exact Room Type override${overriddenRooms.length === 1 ? '' : 's'} in the same atomic reviewed save.`
            : 'Every Room Type already uses the property policy.'}</small></span>
        </label>
        <p class="hotel-workspace-safety-note">For a legacy property this remains Rooms V2 Admin/shadow metadata. The current public guest selection is unchanged.</p>
      </form>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="hotelPropertyChildPolicyForm">Review policy</button>',
      onReady(overlay) {
        const form = overlay.querySelector('#hotelPropertyChildPolicyForm');
        bindChildPolicyAge(form, 'children_policy', 'minimum_child_age');
        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          const fd = new FormData(form);
          let policy;
          try { policy = Core.normalizeChildrenPolicy(fd.get('children_policy'), fd.get('minimum_child_age')); }
          catch (error) { toast(error.message, 'error'); return; }
          const policyPayload = { children_policy: policy.policy, minimum_child_age: policy.minimum_age };
          const clearRoomOverrides = fd.get('clear_room_policy_overrides') === 'true';
          const submitButton = overlay.querySelector('button[form="hotelPropertyChildPolicyForm"]');
          if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = 'Loading fresh values…';
          }
          setModalSaving(overlay, true);
          try {
            const freshWorkspace = await Repository.getWorkspace(property.id);
            state.workspace = freshWorkspace;
            const freshProperty = freshWorkspace.property;
            const exactOverrides = clearRoomOverrides
              ? freshWorkspace.room_types.filter((room) => (
                Boolean(room.children_policy_override) || room.minimum_child_age_override != null
              ))
              : [];
            if (exactOverrides.length > 100) {
              throw new Error('More than 100 Room Type overrides need review. Narrow the property configuration before applying one atomic policy change.');
            }
            const roomPolicies = exactOverrides.map((room) => ({
              room_type_id: room.id,
              expected_version: room.version,
              // Explicit JSON null means clear. Omitting either field would
              // preserve the existing exact-room value in the Admin RPC.
              children_policy_override: null,
              minimum_child_age_override: null,
            }));
            const roomBefore = exactOverrides.map((room) => ({
              id: room.id,
              room: Core.i18nText(room.name_i18n, 'en', room.code),
              version: room.version,
              children_policy_override: room.children_policy_override,
              minimum_child_age_override: room.minimum_child_age_override,
            }));
            const roomAfter = exactOverrides.map((room) => ({
              id: room.id,
              room: Core.i18nText(room.name_i18n, 'en', room.code),
              children_policy_override: null,
              minimum_child_age_override: null,
              effective_policy: childPolicyText(policyPayload.children_policy, policyPayload.minimum_child_age),
              effective_source: 'Property policy',
            }));
            const before = {
              id: freshProperty.id,
              children_policy: freshProperty.children_policy,
              minimum_child_age: freshProperty.minimum_child_age,
              ...(clearRoomOverrides ? { room_type_overrides: roomBefore } : {}),
            };
            const after = {
              id: freshProperty.id,
              ...policyPayload,
              ...(clearRoomOverrides ? { room_type_overrides: roomAfter } : {}),
            };
            const plan = {
              hotel_id: freshProperty.id,
              expected_property_updated_at: freshProperty.updated_at || null,
              reviewed_at: new Date().toISOString(),
              property_policy: policyPayload,
              room_policies: roomPolicies,
            };
            closeModal({ restoreFocus: false, skipCleanup: true, force: true });
            await openReview({
              title: clearRoomOverrides
                ? 'Review property policy and Room Type inheritance'
                : 'Review property children policy',
              entity: 'children_policy',
              before,
              after,
              onConfirm: () => Repository.applyGuestPolicyPlan(plan),
              contextMessage: clearRoomOverrides
                ? `${roomPolicies.length} exact Room Type override${roomPolicies.length === 1 ? '' : 's'} will be cleared. The property policy becomes effective for those rooms in one atomic, version-checked operation. No public booking form, legacy price, property architecture, feature flag or historical row is changed.`
                : 'No public booking form, legacy price, property architecture, feature flag or historical row is changed.',
              successMessage: clearRoomOverrides
                ? 'Property children policy saved and exact Room Types now inherit it.'
                : 'Property children policy saved as Rooms V2 Admin metadata.',
            });
          } catch (error) {
            setModalSaving(overlay, false);
            if (submitButton) {
              submitButton.disabled = false;
              submitButton.textContent = 'Review policy';
            }
            toast(error?.userMessage || error?.message || 'Fresh children-policy values could not be loaded.', 'error');
          }
        });
      },
    });
  }

  function openRoomChildrenPolicyEditor(roomId) {
    const room = state.workspace.room_types.find((candidate) => candidate.id === roomId);
    if (!room) return;
    openModal({
      title: `Children policy · ${Core.i18nText(room.name_i18n, 'en', room.code)}`,
      body: `<form id="hotelRoomChildPolicyForm" class="hotel-workspace-form">
        <p class="hotel-workspace-intro">Use the property policy by default, or configure an exact Room Type override.</p>
        <div class="hotel-child-policy-options">
          <label class="admin-form-field"><span>Room policy</span><select name="children_policy_override">${childPolicyOptions(room.children_policy_override, { allowInherit: true })}</select></label>
          <label class="admin-form-field"><span>Minimum child age</span><input name="minimum_child_age_override" type="number" min="${Core.CHILD_AGE_MIN}" max="${Core.CHILD_AGE_MAX}" step="1" value="${escapeAttr(room.minimum_child_age_override ?? '')}" /></label>
        </div>
        <div class="hotel-workspace-locked-fields"><div><span>Property default</span><strong>${escapeHtml(childPolicyText(state.workspace.property.children_policy, state.workspace.property.minimum_child_age))}</strong></div></div>
        <details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary><code>${escapeHtml(room.id)}</code></details>
      </form>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="hotelRoomChildPolicyForm">Review override</button>',
      onReady(overlay) {
        const form = overlay.querySelector('#hotelRoomChildPolicyForm');
        bindChildPolicyAge(form, 'children_policy_override', 'minimum_child_age_override');
        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          const fd = new FormData(form);
          let policy;
          try { policy = Core.normalizeChildrenPolicy(fd.get('children_policy_override'), fd.get('minimum_child_age_override'), { allowInherit: true }); }
          catch (error) { toast(error.message, 'error'); return; }
          const before = { id: room.id, children_policy_override: room.children_policy_override, minimum_child_age_override: room.minimum_child_age_override };
          const after = { id: room.id, children_policy_override: policy.policy, minimum_child_age_override: policy.minimum_age };
          const plan = {
            hotel_id: state.workspace.property.id,
            expected_property_updated_at: state.workspace.property.updated_at || null,
            reviewed_at: new Date().toISOString(),
            room_policies: [{ room_type_id: room.id, expected_version: room.version, children_policy_override: policy.policy, minimum_child_age_override: policy.minimum_age }],
          };
          closeModal({ restoreFocus: false });
          await openReview({
            title: 'Review Room Type children policy', entity: 'room_children_policy', before, after,
            onConfirm: () => Repository.applyGuestPolicyPlan(plan),
            contextMessage: `${Core.i18nText(room.name_i18n, 'en', room.code)} receives this exact override. It does not alter pricing, inventory, publication or the property default.`,
            diagnostics: [{ label: 'Room Type ID', value: room.id }],
            successMessage: 'Room Type children-policy override saved.',
          });
        });
      },
    });
  }

  function propertyControlViewFor(workspace, contentControl) {
    const property = Core.clone(workspace?.property || {});
    const profile = Core.asObject(contentControl?.operational_profile);
    if (!contentControl || !Object.keys(profile).length) return property;
    return {
      ...property,
      maximum_stay_nights: profile.maximum_stay_nights == null ? null : Number(profile.maximum_stay_nights),
      guest_instructions_i18n: Core.normalizeI18n(profile.guest_instructions_i18n),
      check_in_instructions_i18n: Core.normalizeI18n(profile.check_in_instructions_i18n),
      check_out_instructions_i18n: Core.normalizeI18n(profile.check_out_instructions_i18n),
      internal_operational_notes: Core.asNullableText(profile.internal_operational_notes),
      operational_profile_version: Number(profile.version || 0),
    };
  }

  function propertyControlView() {
    return propertyControlViewFor(state.workspace, state.contentControl);
  }

  function propertyControlReviewOptions(currentWorkspace, currentContentControl, requestedProperty, options = {}) {
    const currentProperty = propertyControlViewFor(currentWorkspace, currentContentControl);
    // Compare the same canonical business values used by the save plan.
    // In particular, PostgreSQL returns HH:MM:SS while time inputs use HH:MM.
    const currentState = Core.propertyControlBusinessState(currentProperty);
    const requestedState = Core.propertyControlBusinessState(requestedProperty);
    const validated = { ...Core.clone(currentProperty), ...requestedState };
    const profileVersion = Number(currentContentControl?.operational_profile?.version);
    const buildPlan = () => Core.buildPropertyControlPlan(currentWorkspace, validated, {
      currentProperty,
      expectedOperationalProfileVersion: profileVersion,
    });
    const correlationId = Core.newUuid();
    const reviewedPropertyFields = Core.PROPERTY_CONTROL_BUSINESS_FIELDS.filter((field) => (
      JSON.stringify(currentState[field]) !== JSON.stringify(requestedState[field])
    ));
    const reconcileFreshProperty = async ({ acceptMatchingTarget = false } = {}) => {
      const propertyId = currentWorkspace.property.id;
      const [freshWorkspace, freshContentControl] = await Promise.all([
        Repository.getWorkspace(propertyId),
        Repository.getContentControl(propertyId),
      ]);
      const freshProperty = propertyControlViewFor(freshWorkspace, freshContentControl);
      state.workspace = freshWorkspace;
      state.contentControl = freshContentControl;
      state.contentControlError = null;
      const freshBusinessState = Core.propertyControlBusinessState(freshProperty);
      const targetBusinessState = Core.propertyControlBusinessState(validated);
      if (acceptMatchingTarget && reviewedPropertyFields.every((field) => (
        JSON.stringify(freshBusinessState[field]) === JSON.stringify(targetBusinessState[field])
      ))) {
        return {
          matched: true,
          workspace: freshWorkspace,
          content_control: freshContentControl,
          message: 'The database now matches the reviewed property changes. The interrupted response was reconciled without retrying the mutation.',
        };
      }
      const reconciliation = Core.reconcilePropertyControl(currentProperty, freshProperty, validated);
      if (!reconciliation.safe) {
        const conflict = new Error(`Property fields changed concurrently: ${reconciliation.conflicts.map((item) => reviewFieldLabel(item.field)).join(', ')}.`);
        conflict.userMessage = 'A genuine property conflict was stopped. Compare the original, current and requested values; nothing was saved or retried.';
        conflict.closeReviewAfterStale = true;
        conflict.openPropertyControlConflict = {
          freshWorkspace,
          freshContentControl,
          currentProperty: freshProperty,
          requestedProperty: validated,
          originalProperty: currentProperty,
          reconciliation,
          onCancel: options.onCancel || null,
          onApplyError: options.onApplyError || null,
          closeOnApplyError: options.closeOnApplyError === true,
          successMessage: options.successMessage || 'Property controls updated.',
        };
        throw conflict;
      }
      return {
        review: propertyControlReviewOptions(freshWorkspace, freshContentControl, reconciliation.merged, {
          ...options,
          afterStale: true,
        }),
      };
    };
    return {
      title: options.afterStale ? 'Review fresh property changes' : (options.title || 'Review property changes'),
      entity: 'property',
      before: { ...currentProperty, ...currentState },
      after: validated,
      operation: Core.operationForEntity('property', validated, currentProperty),
      onCancel: options.onCancel || null,
      onApplyError: options.onApplyError || null,
      onAmbiguousReview: () => reconcileFreshProperty({ acceptMatchingTarget: true }),
      closeOnApplyError: options.closeOnApplyError === true,
      contextMessage: options.afterStale
        ? 'The previous save was stopped. This fresh explicit Review combines the current public property timestamp and private operational-profile version. Nothing was retried automatically.'
        : (options.contextMessage || 'Taxes and cleaning remain Rate Plan inclusions. Operational assignment and historical fulfillment routing are not changed by this property-content save.'),
      reReviewMessage: 'A stale property save was stopped. Non-overlapping values were rebased onto the fresh public and private property snapshots; inspect this Review and explicitly Save again.',
      successMessage: options.successMessage || 'Property controls updated.',
      async onConfirm() {
        const result = await Repository.applyPropertyControlPlan(buildPlan(), correlationId);
        state.workspace = result.workspace;
        state.contentControl = result.content_control;
        state.contentControlError = null;
        return result;
      },
      async onStaleReview() { return (await reconcileFreshProperty()).review; },
    };
  }

  function openPropertyControlConflict(conflictState) {
    const {
      freshWorkspace, freshContentControl, currentProperty, requestedProperty, originalProperty,
      reconciliation, onCancel, onApplyError, closeOnApplyError, successMessage,
    } = conflictState;
    state.workspace = freshWorkspace;
    state.contentControl = freshContentControl;
    state.contentControlError = null;
    const rows = reconciliation.conflicts.map((conflict) => `<article class="hotel-room-control-conflict">
      <header><strong>${escapeHtml(reviewFieldLabel(conflict.field))}</strong><span>Concurrent edit</span></header>
      <div><section><small>Originally reviewed</small>${reviewValueMarkup(conflict.original, conflict.field)}</section><section><small>Current database value</small>${reviewValueMarkup(conflict.current, conflict.field)}</section><section><small>Your reviewed value</small>${reviewValueMarkup(conflict.requested, conflict.field)}</section></div>
    </article>`).join('');
    openModal({
      title: 'Resolve property conflict',
      className: 'hotel-workspace-modal--wide hotel-workspace-modal--review',
      body: `<section class="hotel-room-control-conflicts"><div class="hotel-review-summary"><p>A real overlapping property edit occurred after Review. No mutation was retried.</p><dl><div><dt>Property</dt><dd>${escapeHtml(propertyTitle(currentProperty))}</dd></div><div><dt>Conflicting fields</dt><dd>${reconciliation.conflicts.length}</dd></div></dl></div>${rows}<p class="hotel-workspace-safety-note">Keep current discards this pending edit. “Use my reviewed values” only builds another Review against the fresh public and private versions; it does not save automatically.</p></section>`,
      footer: '<button class="btn-secondary" type="button" data-property-conflict-keep>Keep current</button><button class="btn-primary" type="button" data-property-conflict-use-reviewed>Use my reviewed values</button>',
      onClose: onCancel,
      onReady(overlay) {
        overlay.querySelector('[data-property-conflict-keep]')?.addEventListener('click', async () => {
          try { await onCancel?.(); } catch (error) { console.error('Failed to clean pending property media:', error); }
          closeModal({ skipCleanup: true, force: true });
          renderWorkspace();
          toast('Current property values kept. The pending edit was not saved.', 'info');
        });
        overlay.querySelector('[data-property-conflict-use-reviewed]')?.addEventListener('click', async () => {
          const requestedState = Core.propertyControlBusinessState(requestedProperty);
          const originalState = Core.propertyControlBusinessState(originalProperty);
          const resolved = { ...Core.clone(currentProperty) };
          Core.PROPERTY_CONTROL_BUSINESS_FIELDS.forEach((field) => {
            if (JSON.stringify(requestedState[field]) !== JSON.stringify(originalState[field])) {
              resolved[field] = Core.clone(requestedState[field]);
            }
          });
          closeModal({ restoreFocus: false, skipCleanup: true, force: true });
          await openReview(propertyControlReviewOptions(freshWorkspace, freshContentControl, resolved, {
            afterStale: true,
            onCancel,
            onApplyError,
            closeOnApplyError,
            successMessage,
          }));
        });
      },
    });
  }

  function canonicalReviewValue(value) {
    if (Array.isArray(value)) return `[${value.map(canonicalReviewValue).join(',')}]`;
    if (value && typeof value === 'object') {
      return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonicalReviewValue(value[key])}`).join(',')}}`;
    }
    return JSON.stringify(value);
  }

  function partnerPropertyProposalPatch(proposal) {
    return { ...Core.clone(proposal.content), ...Core.clone(proposal.photos) };
  }

  function partnerPropertyProposalDiff(proposal, property = state.workspace?.property) {
    const patch = partnerPropertyProposalPatch(proposal);
    // Amenities are an unordered code set. Normalize only comparison copies;
    // retain the exact canonical/proposed arrays for display and reviewed plans.
    const comparisonValue = (field, value) => canonicalReviewValue(
      field === 'amenities' && Array.isArray(value) ? [...new Set(value)].sort() : value,
    );
    return Object.keys(patch).sort().filter((field) => (
      comparisonValue(field, property?.[field] ?? null) !== comparisonValue(field, patch[field])
    )).map((field) => ({ field, before: Core.clone(property?.[field] ?? null), after: Core.clone(patch[field]) }));
  }

  function renderRoomPhotoProposalPanel(property) {
    if (property.id !== Core.SEVEN_ARCHES_PROPERTY_ID) return '';
    const rows = state.roomPhotoProposals || [];
    if (state.roomPhotoProposalsError) return '<section class="hotel-workspace-card"><h4>Room gallery reviews unavailable</h4><p>Refresh the workspace to load pending changes.</p></section>';
    const images = gallery => `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:8px">${gallery.map(url => `<img src="${escapeAttr(url)}" alt="" loading="lazy" style="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:8px">`).join('')}</div>`;
    return `<section class="hotel-workspace-card" id="hotelRoomPhotoReviews"><span class="hotel-workspace-eyebrow">Room gallery proposals</span><h4>${rows.length} pending Admin review</h4>${rows.map(proposal => `<article class="hotel-workspace-card" data-room-photo-proposal="${escapeAttr(proposal.id)}"><h4>${escapeHtml(Core.i18nText(proposal.room_name, 'en', proposal.room_code))}</h4><p>${escapeHtml(proposal.reason)}</p><h5>Current gallery (${proposal.before_gallery.length})</h5>${images(proposal.before_gallery)}<h5>Proposed gallery (${proposal.after_gallery.length})</h5>${images(proposal.after_gallery)}${proposal.stale ? '<p class="hotel-workspace-safety-note">The room changed after submission. Reject and ask the Partner to submit again.</p>' : ''}<label class="admin-form-field"><span>Decision note (optional)</span><input data-room-photo-reason maxlength="500" placeholder="Add a note"/></label><div class="hotel-workspace-panel-actions"><button type="button" class="btn-primary" data-room-photo-decision="accept" ${proposal.stale ? 'disabled' : ''}>Accept gallery</button><button type="button" class="btn-secondary" data-room-photo-decision="reject">Reject</button></div></article>`).join('') || '<p>No room gallery proposals awaiting review.</p>'}</section>`;
  }
  function bindRoomPhotoProposalPanel(panel) {
    panel.querySelectorAll('[data-room-photo-decision]').forEach(button => button.addEventListener('click', async () => {
      const card = button.closest('[data-room-photo-proposal]');
      const proposal = (state.roomPhotoProposals || []).find(p => p.id === card.dataset.roomPhotoProposal);
      const action = button.dataset.roomPhotoDecision;
      if (!proposal || (action === 'accept' && proposal.stale)) return;
      const note = String(card.querySelector('[data-room-photo-reason]')?.value || '').trim() || (action === 'accept' ? 'Gallery reviewed and accepted' : 'Gallery reviewed and rejected');
      if (note.length < 3) { toast('Enter at least 3 characters in the decision note.', 'error'); return; }
      const buttons = Array.from(card.querySelectorAll('[data-room-photo-decision]'));
      buttons.forEach(b => b.disabled = true);
      const hotelId = state.workspace.property.id;
      try {
        await Repository.decideRoomPhotoProposal(proposal, action, note);
        toast(action === 'accept' ? 'Room gallery accepted' : 'Room gallery rejected', 'success');
        await openWorkspace(hotelId, { tab: 'overview' });
      } catch (error) {
        toast(error.userMessage || error.message || 'Decision could not be verified. Reload the workspace.', 'error');
        try { await openWorkspace(hotelId, { tab: 'overview' }); } catch (_) {}
      }
    }));
  }

  function renderPartnerPropertyProposalPanel(property) {
    if (property.id !== Core.SEVEN_ARCHES_PROPERTY_ID) return '';
    if (state.partnerPropertyProposalsError) return `<section class="hotel-workspace-card hotel-property-empty--error"><span class="hotel-workspace-eyebrow">Partner property proposals</span><h4>Pending proposals unavailable</h4><p>${escapeHtml(state.partnerPropertyProposalsError.userMessage || state.partnerPropertyProposalsError.message)}</p></section>`;
    const proposals = Core.asArray(state.partnerPropertyProposals?.proposals);
    if (!proposals.length) return `<section class="hotel-workspace-card"><span class="hotel-workspace-eyebrow">Partner property proposals</span><h4>No pending Admin review</h4><p>Partner property proposals do not alter the canonical Hotel until Admin explicitly accepts one.</p></section>`;
    return `<section class="hotel-workspace-card"><span class="hotel-workspace-eyebrow">Partner property proposals</span><h4>${proposals.length} pending Admin review</h4><p>Compare the exact canonical Hotel with the Partner proposal. Accept uses the existing ADMIN-B property control; Reject records a terminal decision without changing the Hotel.</p><div class="hotel-workspace-side-stack">${proposals.map((proposal) => {
      const rows = partnerPropertyProposalDiff(proposal, property);
      const stale = proposal.source_property_updated_at !== state.partnerPropertyProposals.property_updated_at;
      return `<article class="hotel-workspace-card" data-partner-property-proposal="${escapeAttr(proposal.id)}"><header><strong>${stale ? 'Stale proposal · acceptance requires a fresh Partner submission' : 'Pending Admin review'}</strong><span>Version ${proposal.version}</span></header><div class="hotel-review-table-wrap"><table class="hotel-review-table"><thead><tr><th>Field</th><th>Canonical Hotel</th><th>Partner proposal</th></tr></thead><tbody>${rows.length ? rows.map((row) => `<tr><th>${escapeHtml(reviewFieldLabel(row.field))}</th><td>${reviewValueMarkup(row.before, row.field)}</td><td>${reviewValueMarkup(row.after, row.field)}</td></tr>`).join('') : '<tr><td colspan="3">No semantic difference from the current canonical Hotel.</td></tr>'}</tbody></table></div>${stale ? '<p class="hotel-workspace-safety-note">The canonical Hotel changed after this proposal was prepared. Accept is disabled. Reject remains available to terminalize this obsolete exact-version proposal without changing the canonical Hotel.</p>' : ''}<div class="hotel-workspace-panel-actions"><button class="btn-primary" type="button" data-partner-proposal-action="accept" data-proposal-id="${escapeAttr(proposal.id)}" ${stale ? 'disabled' : ''}>Review Accept</button><button class="btn-secondary" type="button" data-partner-proposal-action="reject" data-proposal-id="${escapeAttr(proposal.id)}">Review Reject</button></div><details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary><dl><div><dt>Proposal</dt><dd><code>${escapeHtml(proposal.id)}</code></dd></div><div><dt>Partner</dt><dd><code>${escapeHtml(proposal.partner_id)}</code></dd></div><div><dt>Assignment</dt><dd><code>${escapeHtml(proposal.assignment_id)}</code></dd></div><div><dt>Source property timestamp</dt><dd>${escapeHtml(proposal.source_property_updated_at)}</dd></div></dl></details></article>`;
    }).join('')}</div></section>`;
  }

  function openPartnerPropertyProposalAction(proposalId, action, opener) {
    const control = state.partnerPropertyProposals;
    const proposal = Core.asArray(control?.proposals).find((row) => row.id === proposalId);
    if (!proposal || !['accept', 'reject'].includes(action)) {
      toast('The exact pending Partner property proposal is no longer available.', 'error');
      return;
    }
    openModal({
      title: action === 'accept' ? 'Review Partner property proposal acceptance' : 'Review Partner property proposal rejection',
      body: `<p class="hotel-workspace-intro">${action === 'accept' ? 'Acceptance applies only the exact proposed property fields through the existing ADMIN-B property control.' : 'Rejection records a terminal reviewed decision and leaves the canonical Hotel unchanged.'}</p><form id="partnerPropertyProposalReasonForm" class="hotel-workspace-form"><label class="admin-form-field"><span>Review reason</span><input name="reason" minlength="3" maxlength="500" required /><small>Required single-line Admin audit reason.</small></label><details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary><code>${escapeHtml(proposal.id)}</code></details></form>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="partnerPropertyProposalReasonForm">Prepare Review</button>',
      onReady(overlay) {
        const form = overlay.querySelector('#partnerPropertyProposalReasonForm');
        form?.addEventListener('submit', async (event) => {
          event.preventDefault();
          const button = form.querySelector('button[type="submit"]') || overlay.querySelector('button[form="partnerPropertyProposalReasonForm"]');
          const reason = String(new FormData(form).get('reason') || '').trim();
          const request = {
            contract_version: Core.PARTNER_PROPERTY_PROPOSAL_REQUEST_CONTRACT,
            hotel_id: state.workspace.property.id,
            proposal_id: proposal.id,
            proposal_version: proposal.version,
            action,
            reason,
          };
          button && (button.disabled = true);
          try {
            const preview = await Repository.previewPartnerPropertyProposalPlan(request, control);
            const patch = partnerPropertyProposalPatch(proposal);
            const diffs = partnerPropertyProposalDiff(proposal);
            const before = action === 'accept'
              ? Object.fromEntries(diffs.map((row) => [row.field, row.before]))
              : { status: 'pending_admin_review' };
            const after = action === 'accept'
              ? Object.fromEntries(diffs.map((row) => [row.field, patch[row.field]]))
              : { status: 'rejected' };
            const correlationId = Core.newUuid();
            closeModal({ restoreFocus: false, force: true });
            await openReview({
              title: action === 'accept' ? 'Review Partner proposal acceptance' : 'Review Partner proposal rejection',
              entity: 'property_proposal', before, after, operation: preview.reviewed_plan,
              contextMessage: action === 'accept'
                ? 'The canonical Hotel changes only after this explicit Save. Architecture, flags, pricing, assignments and historical records remain outside the proposal.'
                : 'The canonical Hotel remains byte-unchanged. Only this pending proposal becomes terminally rejected.',
              diagnostics: [{ label: 'Proposal ID', value: proposal.id }, { label: 'Review ID', value: preview.reviewed_plan.review_id }],
              successMessage: action === 'accept' ? 'Partner property proposal accepted through ADMIN-B.' : 'Partner property proposal rejected; canonical Hotel unchanged.',
              async onConfirm() {
                const result = await Repository.applyPartnerPropertyProposalPlan(preview.reviewed_plan, correlationId);
                state.workspace = result.workspace;
                state.contentControl = result.content_control;
                state.contentControlError = null;
                state.partnerPropertyProposals = result.proposals;
                state.partnerPropertyProposalsError = null;
                return result;
              },
              async onStaleReview() {
                const [workspace, contentControl, proposals] = await Promise.all([
                  Repository.getWorkspace(request.hotel_id),
                  Repository.getContentControl(request.hotel_id),
                  Repository.getPartnerPropertyProposals(request.hotel_id),
                ]);
                state.workspace = workspace; state.contentControl = contentControl;
                state.contentControlError = null; state.partnerPropertyProposals = proposals;
                state.partnerPropertyProposalsError = null;
                const stale = new Error('The proposal or canonical Hotel changed after Review. Fresh values were loaded; prepare a new explicit Review.');
                stale.userMessage = stale.message; stale.closeReviewAfterStale = true;
                throw stale;
              },
            });
          } catch (error) {
            button && (button.disabled = false);
            toast(error.userMessage || error.message, error.isStale ? 'warning' : 'error');
          }
        });
      },
    });
    state.modal?.querySelector('input[name="reason"]')?.focus();
    state.lastFocused = opener || state.lastFocused;
  }

  function renderOverviewPanel(panel) {
    const property = propertyControlView();
    const hasContentControl = Boolean(state.contentControl?.operational_profile);
    const readiness = Core.deriveWorkspaceReadiness(state.workspace);
    const preview = Core.migrationPreview(state.workspace, { pricingPromotionPreview: state.pricingPromotionPreview, pricingActivation: state.pricingActivation });
    const legacySummary = property.architecture_version === 'legacy' ? legacyPricingSummary(property) : null;
    const normalizedH3 = state.h3Configuration ? Core.normalizeH3Configuration(state.h3Configuration) : null;
    const ratePlansWithInclusions = normalizedH3?.rate_plans || [];
    const taxesIncluded = ratePlansWithInclusions.length > 0 && ratePlansWithInclusions.every((plan) => plan.price_inclusions.includes('taxes'));
    const cleaningIncluded = ratePlansWithInclusions.length > 0 && ratePlansWithInclusions.every((plan) => plan.price_inclusions.includes('cleaning'));
    const eligibleOwnerPartners = state.workspace.partners.filter((partner) => (
      String(partner.status || '').toLowerCase() === 'active' && partner.can_manage_hotels === true
    ));
    const currentOwner = Core.asObject(property.owner_partner);
    const grandfatheredOwnerOption = property.owner_partner_id
      && !eligibleOwnerPartners.some((partner) => partner.id === property.owner_partner_id)
      ? `<option value="${escapeAttr(property.owner_partner_id)}" selected disabled>${escapeHtml(currentOwner.name || property.owner_partner_id)} · current ineligible owner (retain only)</option>`
      : '';
    const partnerOptions = eligibleOwnerPartners.map((partner) => `
      <option value="${escapeAttr(partner.id)}" ${partner.id === property.owner_partner_id ? 'selected' : ''}>${escapeHtml(partner.name || partner.company_name || partner.id)}</option>
    `).join('');
    panel.innerHTML = `
      ${workspacePanelHeader('Overview', 'Property identity, location and operating configuration. Rooms and prices remain independent.', '<button class="btn-primary" type="submit" form="hotelWorkspaceOverviewForm">Review changes</button>')}
      ${renderPartnerPropertyProposalPanel(property)}
      ${renderRoomPhotoProposalPanel(property)}
      <div class="hotel-workspace-overview-grid">
        <form id="hotelWorkspaceOverviewForm" class="hotel-workspace-card hotel-workspace-form">
          <div class="hotel-workspace-help-heading"><h3>${escapeHtml(propertyTitle(property))}</h3>${workspaceHelpButton('section.property', true)}${workspaceHelpButton('controls.property')}</div>
          <input type="hidden" name="property_id" value="${escapeAttr(property.id)}" />
          ${i18nFields('title', 'Property name', property.title_i18n || property.title, 'input', 240)}
          ${i18nFields('description', 'Property description', property.description_i18n || property.description, 'textarea', 12000)}
          <div class="hotel-workspace-form-grid">
            <label class="admin-form-field"><span>Address</span><input name="address_line" maxlength="500" value="${escapeAttr(property.address_line || '')}" /></label>
            <label class="admin-form-field"><span>City</span><input name="city" maxlength="200" value="${escapeAttr(property.city || '')}" required /></label>
            <label class="admin-form-field"><span>District / area</span><input name="district" maxlength="200" value="${escapeAttr(property.district || '')}" /></label>
            <label class="admin-form-field"><span>Postcode</span><input name="postal_code" maxlength="40" value="${escapeAttr(property.postal_code || '')}" /></label>
            <label class="admin-form-field"><span>Country</span><input name="country" maxlength="100" value="${escapeAttr(property.country || '')}" placeholder="Enter reviewed country" /></label>
            <label class="admin-form-field"><span>Latitude</span><input name="latitude" type="number" step="any" value="${escapeAttr(property.latitude ?? '')}" /></label>
            <label class="admin-form-field"><span>Longitude</span><input name="longitude" type="number" step="any" value="${escapeAttr(property.longitude ?? '')}" /></label>
            <label class="admin-form-field"><span>Google Maps URL</span><input name="google_maps_url" type="url" maxlength="2048" value="${escapeAttr(property.google_maps_url || '')}" /></label>
            <label class="admin-form-field"><span>Check-in from</span><input name="check_in_from" type="time" value="${escapeAttr(String(property.check_in_from || '').slice(0, 5))}" /></label>
            <label class="admin-form-field"><span>Check-out until</span><input name="check_out_until" type="time" value="${escapeAttr(String(property.check_out_until || '').slice(0, 5))}" /></label>
            <label class="admin-form-field"><span>Minimum stay (nights)</span><input name="minimum_stay_nights" type="number" min="1" max="365" step="1" value="${escapeAttr(property.minimum_stay_nights ?? '')}" /></label>
            <label class="admin-form-field"><span>Maximum stay (nights)</span><input name="maximum_stay_nights" type="number" min="1" max="365" step="1" value="${escapeAttr(property.maximum_stay_nights ?? '')}" ${hasContentControl ? '' : 'disabled'} /><small>${hasContentControl ? 'Leave empty when there is no property-wide maximum.' : 'Apply the reviewed ADMIN-B content-control foundation to configure this private field.'}</small></label>
            <label class="admin-form-field"><span>Timezone</span><input name="timezone" maxlength="100" value="${escapeAttr(property.timezone || '')}" placeholder="Europe/Nicosia" /></label>
            <label class="admin-form-field"><span>Currency</span><input name="currency" maxlength="3" value="${escapeAttr(property.currency || '')}" placeholder="EUR" required /></label>
            <label class="admin-form-field"><span>Booking mode</span><select name="booking_mode">
              <option value="" ${property.booking_mode ? '' : 'selected'}>Choose reviewed booking mode</option>${Core.BOOKING_MODES.map((mode) => `<option value="${mode}" ${property.booking_mode === mode ? 'selected' : ''}>${escapeHtml(bookingModeLabel(mode))}</option>`).join('')}
            </select></label>
            <label class="admin-form-field"><span>Commercial owner</span><select name="owner_partner_id"><option value="">Not assigned</option>${grandfatheredOwnerOption}${partnerOptions}</select><small>Only active Partners allowed to manage Hotels may be selected. The current ineligible owner can be retained but not reselected.</small></label>
          </div>
          ${hasContentControl ? `${i18nFields('guest_instructions', 'Guest information', property.guest_instructions_i18n, 'textarea', 8000)}
          ${i18nFields('check_in_instructions', 'Check-in instructions', property.check_in_instructions_i18n, 'textarea', 8000)}
          ${i18nFields('check_out_instructions', 'Check-out instructions', property.check_out_instructions_i18n, 'textarea', 8000)}
          <label class="admin-form-field"><span>Internal operational notes</span><textarea name="internal_operational_notes" rows="4" maxlength="5000">${escapeHtml(property.internal_operational_notes || '')}</textarea><small>Admin-only operational context. Never shown on the public Hotel page or returned by Partner/customer APIs.</small></label>` : `<section class="hotel-workspace-card hotel-property-empty--error"><strong>Private content control unavailable</strong><p>${escapeHtml(state.contentControlError?.message || 'The reviewed ADMIN-B SQL foundation is required before instructions or internal notes can be edited.')}</p></section>`}
          <fieldset><legend>Property amenities</legend>${amenitiesMarkup(property.amenities, 'property_amenity')}</fieldset>
          <div class="hotel-workspace-locked-fields">
            <div><span>Architecture</span><strong>${escapeHtml(architectureLabel(property.architecture_version))}</strong><small>Changes only through a future reviewed activation.</small></div>
            <div><span>Public state</span><strong>${property.is_published ? 'Published legacy page' : 'Not published'}</strong><small>Rooms V2 publishing is disabled in H2A.</small></div>
          </div>
          <details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary><code>${escapeHtml(property.id)}</code></details>
        </form>
        <aside class="hotel-workspace-side-stack">
          ${renderPropertyGuestPolicyCard(property)}
          <section class="hotel-workspace-card"><span class="hotel-workspace-eyebrow">Price inclusions · per Rate Plan</span><h4>${ratePlansWithInclusions.length ? `${ratePlansWithInclusions.length} reviewed Rate Plan${ratePlansWithInclusions.length === 1 ? '' : 's'}` : 'Not reviewed'}</h4><dl><div><dt>Taxes included</dt><dd>${taxesIncluded ? 'Yes' : 'No / mixed'}</dd></div><div><dt>Cleaning included</dt><dd>${cleaningIncluded ? 'Yes' : 'No / mixed'}</dd></div></dl><p>These commercial inclusions belong to each normalized Rate Plan and are not duplicated as property booleans.</p><button class="btn-secondary" type="button" data-open-rate-inclusions>Configure Rate Plan inclusions</button></section>
          ${legacySummary ? `<section class="hotel-workspace-card hotel-legacy-live">
            <span class="hotel-workspace-eyebrow">Current live legacy product</span>
            <h4>${legacyPublicPriceMarkup(legacySummary)}</h4>
            <dl>
              <div><dt>Pricing model</dt><dd>${escapeHtml(legacySummary.pricing_model_label)}</dd></div>
              <div><dt>Existing public price</dt><dd>${legacyPublicPriceMarkup(legacySummary)}</dd></div>
              <div><dt>Legacy pricing rules</dt><dd>${legacySummary.pricing_rule_count}</dd></div>
              <div><dt>Configured accommodation products</dt><dd>${legacySummary.configured_product_count}</dd></div>
              <div><dt>Normalized room types</dt><dd>${state.workspace.room_types.length}</dd></div>
              <div><dt>Legacy room rows</dt><dd>${legacySummary.room_count}</dd></div>
              <div><dt>Existing property gallery</dt><dd>${legacySummary.property_gallery_count} photo${legacySummary.property_gallery_count === 1 ? '' : 's'}</dd></div>
              <div><dt>Publication</dt><dd>${property.is_published ? 'Published' : 'Not published'}</dd></div>
              <div><dt>Booking mode</dt><dd>${escapeHtml(bookingModeLabel(property.booking_mode))}</dd></div>
            </dl>
            ${renderLegacyRoomSummary(legacySummary)}
            <p class="hotel-workspace-safety-note">This is the current legacy configuration. Rooms V2 preparation below is separate and cannot overwrite it.</p>
          </section>` : ''}
          ${property.id === '9b6d99a0-923a-4fbc-be54-c066e856e6ca' ? renderPublishedConversionCard() : renderReadinessCard(readiness)}
          ${property.architecture_version === 'legacy' ? `<section class="hotel-workspace-card hotel-migration-preview">
            <span class="hotel-workspace-eyebrow">Migration preview · read only</span>
            <h4>${escapeHtml(preview.property_name)}</h4>
            <dl><div><dt>Live accommodation products</dt><dd>${preview.legacy_live_product_count}</dd></div><div><dt>Legacy room rows</dt><dd>${preview.legacy_room_count}</dd></div><div><dt>Legacy pricing rules</dt><dd>${preview.legacy_pricing_rule_count}</dd></div><div><dt>Status</dt><dd>Not migrated</dd></div></dl>
            <p>${escapeHtml(preview.messages[0])}</p>
            ${preview.suggestions.length ? `<ul>${preview.suggestions.map((item) => `<li>${escapeHtml(Core.i18nText(item.proposed_name, 'en', item.proposed_code))} → draft Room Type</li>`).join('')}</ul>` : ''}
            ${legacySummary ? renderLegacyProductPreview(preview, legacySummary) : ''}
          </section>` : ''}
        </aside>
      </div>`;
    const overviewForm = byId('hotelWorkspaceOverviewForm');
    overviewForm?.addEventListener('submit', handleOverviewReview);
    bindPublishedConversionCard(panel, property.id);
    overviewForm?.querySelector('[data-amenity-search]')?.addEventListener('input', (event) => {
      const term = event.currentTarget.value.trim().toLowerCase();
      overviewForm.querySelectorAll('.hotel-amenity-group').forEach((group) => { group.hidden = term && !group.textContent.toLowerCase().includes(term); });
    });
    panel.querySelector('[data-prepare-legacy-accommodation]')?.addEventListener('click', () => openLegacyAccommodationPreparation(preview));
    panel.querySelector('[data-prepare-seven-arches-apartments]')?.addEventListener('click', openSevenArchesPreparation);
    panel.querySelector('[data-edit-property-child-policy]')?.addEventListener('click', openPropertyChildrenPolicyEditor);
    panel.querySelector('[data-open-rate-inclusions]')?.addEventListener('click', () => { state.activeTab = 'booking_setup'; renderWorkspace(); });
    bindRoomPhotoProposalPanel(panel);
    panel.querySelectorAll('[data-partner-proposal-action]').forEach((button) => button.addEventListener('click', () => {
      openPartnerPropertyProposalAction(button.dataset.proposalId, button.dataset.partnerProposalAction, button);
    }));
  }

  function renderPublishedRuntimeCard() {
    const property = state.workspace.property;
    const runtime = state.bookingRuntime;
    const readiness = getPropertyReadiness({ ...property, readiness: state.workspace.readiness, booking_runtime: runtime });
    return `<section class="hotel-workspace-card" data-published-runtime>
      <div class="hotel-workspace-card-heading"><div><span class="hotel-workspace-eyebrow">Published Rooms V2</span><h4>How guests book 7 Kamares</h4></div><span class="hotel-workspace-status hotel-workspace-status--${statusTone(readiness.state)}">${escapeHtml(readiness.state)}</span></div>
      <p>Use Automatic bookings above to switch between manual review and immediate payment. Check stay shows the exact split before booking.</p>
      <dl><div><dt>Partner approval</dt><dd>${runtime ? (runtime.request_enabled ? 'Enabled · payment after acceptance (24 hours)' : 'Disabled') : 'Unverified'}</dd></div>
      <div><dt>Online booking fee</dt><dd>${runtime ? (runtime.auto_enabled ? 'Booking fee online when automation and verified dates are available' : 'Disabled') : 'Unverified'}</dd></div>
      <div><dt>Full payment online</dt><dd>${runtime ? (runtime.paid_enabled ? 'Enabled when verified calendar and Stripe account are available' : 'Disabled') : 'Unverified'}</dd></div></dl>
      ${readiness.blockers.length ? `<ul class="hotel-readiness-list hotel-readiness-list--blockers">${readiness.blockers.map(code => `<li>${escapeHtml(code)}</li>`).join('')}</ul>` : ''}
      <p>A booking is confirmed after verified payment. If calendar data is missing or out of date, the partner reviews the request first.</p>
      <details class="hotel-review-diagnostics"><summary>Historical preparation diagnostics</summary><p>H2B1 preparation diagnostics are retained for audit only; the live route is verified by the published booking contract.</p><code>${escapeHtml(Core.asArray(readiness.historical_preparation?.preparation_blockers).join(', ') || 'None')}</code></details>
    </section>`;
  }

  function renderPublishedConversionCard() {
    if (isPublishedPilot(state.workspace.property)) return renderPublishedRuntimeCard();
    return `<section class="hotel-workspace-card" data-published-conversion>
      <span class="hotel-workspace-eyebrow">Published Rooms V2 successor</span>
      <h4>7 Kamares architecture</h4>
      <p>Publication stays ON. Public booking and instant booking stay OFF. Existing independent prices and room allocation are preserved.</p>
      <p data-conversion-status role="status">Load authoritative conversion readiness. Local configuration is not conversion authorization.</p>
      <button type="button" class="btn-secondary" data-conversion-read>Read current readiness</button>
      <button type="button" class="btn-primary" data-conversion-apply hidden>Confirm published architecture conversion</button>
    </section>`;
  }

  function bindPublishedConversionCard(panel, hotelId) {
    const card = panel.querySelector('[data-published-conversion]');
    if (!card) return;
    const read = card.querySelector('[data-conversion-read]');
    const apply = card.querySelector('[data-conversion-apply]');
    const status = card.querySelector('[data-conversion-status]');
    let reviewed = null;
    read.addEventListener('click', async () => {
      reviewed = null; apply.hidden = true; read.disabled = true;
      try {
        const result = await Repository.getPublishedArchitectureConversion(hotelId);
        status.textContent = result.status === 'READY'
          ? 'READY · one explicit conversion confirmation is available. Publication remains ON.'
          : result.status === 'ALREADY_CONVERTED' ? 'ALREADY CONVERTED · Rooms V2; public booking remains OFF.'
            : 'BLOCKED · ' + result.blocking_reasons.join(', ');
        reviewed = result.plan; apply.hidden = result.status !== 'READY';
      } catch (error) { status.textContent = error.userMessage || error.message; }
      finally { read.disabled = false; }
    });
    apply.addEventListener('click', async () => {
      if (!reviewed || apply.disabled) return;
      const confirmation = window.prompt('This converts only the published 7 Kamares architecture. Type CONVERT 7 KAMARES TO ROOMS_V2 to confirm.');
      if (confirmation !== 'CONVERT 7 KAMARES TO ROOMS_V2') return;
      const plan = reviewed; reviewed = null; apply.disabled = true; read.disabled = true;
      try {
        await Repository.applyPublishedArchitectureConversion(plan, Core.newUuid(), confirmation);
        status.textContent = 'Converted · publication remains ON; public booking remains OFF. Refresh the workspace to read current state.';
      } catch (error) {
        status.textContent = (error.userMessage || error.message) + ' This plan will not be retried. Read current state before any further action.';
      } finally { apply.hidden = true; read.disabled = false; }
    });
  }

  function renderReadinessCard(readiness) {
    const preparation = readiness.preparation_label || readiness.preparation_state;
    return `<section class="hotel-workspace-card hotel-readiness-card">
      <div class="hotel-readiness-card__header"><div><span class="hotel-workspace-eyebrow">Rooms V2 preparation</span><h4>${escapeHtml(preparation.replaceAll('_', ' '))}</h4></div><span class="hotel-workspace-status hotel-workspace-status--${statusTone(preparation)}">${escapeHtml(preparation.replaceAll('_', ' '))}</span></div>
      <div class="hotel-readiness-progress"><span style="width:${readiness.ready_for_calendar ? '100' : readiness.has_configuration ? '55' : '12'}%"></span></div>
      ${readiness.blockers.length
        ? `<ul class="hotel-readiness-list hotel-readiness-list--blockers">${readiness.blockers.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
        : '<p class="hotel-readiness-success">Configuration is structurally ready for the future Calendar stage.</p>'}
      ${readiness.warnings.length ? `<ul class="hotel-readiness-list">${readiness.warnings.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` : ''}
      <small>This is Admin readiness only. It never means the property is publicly live.</small>
    </section>`;
  }

  async function handleOverviewReview(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fd = new FormData(form);
    const before = propertyControlView();
    const hasContentControl = Boolean(state.contentControl?.operational_profile);
    if (!hasContentControl) return toast('Secure ADMIN-B content control is unavailable. Nothing was prepared for save.', 'error');
    const after = {
      ...before,
      title_i18n: readI18n(fd, 'title'),
      description_i18n: readI18n(fd, 'description'),
      address_line: Core.asNullableText ? Core.asNullableText(fd.get('address_line')) : String(fd.get('address_line') || '').trim() || null,
      city: String(fd.get('city') || '').trim(),
      district: String(fd.get('district') || '').trim() || null,
      postal_code: String(fd.get('postal_code') || '').trim() || null,
      country: String(fd.get('country') || '').trim() || null,
      latitude: Core.asNumber(fd.get('latitude'), null),
      longitude: Core.asNumber(fd.get('longitude'), null),
      google_maps_url: String(fd.get('google_maps_url') || '').trim() || null,
      check_in_from: String(fd.get('check_in_from') || '').trim() || null,
      check_out_until: String(fd.get('check_out_until') || '').trim() || null,
      minimum_stay_nights: fd.get('minimum_stay_nights') === '' ? null : Number(fd.get('minimum_stay_nights')),
      ...(hasContentControl ? {
        maximum_stay_nights: fd.get('maximum_stay_nights') === '' ? null : Number(fd.get('maximum_stay_nights')),
      } : {}),
      timezone: String(fd.get('timezone') || '').trim(),
      currency: String(fd.get('currency') || '').trim().toUpperCase(),
      booking_mode: String(fd.get('booking_mode') || '').trim(),
      owner_partner_id: Core.normalizeUuid(form.elements.owner_partner_id?.value) || null,
      ...(hasContentControl ? {
        guest_instructions_i18n: readI18n(fd, 'guest_instructions'),
        check_in_instructions_i18n: readI18n(fd, 'check_in_instructions'),
        check_out_instructions_i18n: readI18n(fd, 'check_out_instructions'),
        internal_operational_notes: String(fd.get('internal_operational_notes') || '').trim() || null,
      } : {}),
      amenities: fd.getAll('property_amenity'),
    };
    if (!Core.i18nText(after.title_i18n, 'en')) return toast('English property name is required.', 'error');
    if (!after.city) return toast('City is required.', 'error');
    if (after.country !== before.country && !after.country) return toast('Country cannot be cleared without a reviewed replacement.', 'error');
    if (!/^[A-Z]{3}$/.test(after.currency)) return toast('Currency must be a three-letter code.', 'error');
    if (!Core.BOOKING_MODES.includes(after.booking_mode)) return toast('Booking mode is invalid.', 'error');
    if (after.latitude != null && (after.latitude < -90 || after.latitude > 90)) return toast('Latitude must be between -90 and 90.', 'error');
    if (after.longitude != null && (after.longitude < -180 || after.longitude > 180)) return toast('Longitude must be between -180 and 180.', 'error');
    if (after.google_maps_url && after.google_maps_url !== before.google_maps_url) {
      try {
        const mapsUrl = new URL(after.google_maps_url);
        const host = mapsUrl.hostname.toLowerCase().replace(/^www\./, '');
        const googleHost = host.replace(/^maps\./, '');
        const supported = mapsUrl.protocol === 'https:' && !mapsUrl.username && !mapsUrl.password && !mapsUrl.port && (
          (host === 'maps.app.goo.gl' && mapsUrl.pathname !== '/')
          || (host === 'goo.gl' && /^\/maps(?:\/|$)/.test(mapsUrl.pathname))
          || (/^google\.(?:com|[a-z]{2}|com\.[a-z]{2}|co\.[a-z]{2})$/.test(googleHost)
            && (host.startsWith('maps.google.') || /^\/maps(?:\/|$)/.test(mapsUrl.pathname)))
        );
        if (!supported) throw new Error('Unsupported Google Maps host');
      } catch (_error) { return toast('Google Maps URL must use a supported Google Maps domain.', 'error'); }
    }
    if (after.timezone !== before.timezone) {
      if (!after.timezone) return toast('Timezone cannot be cleared without a reviewed replacement.', 'error');
      try { new Intl.DateTimeFormat('en', { timeZone: after.timezone }).format(); }
      catch (_error) { return toast('Timezone must be a valid IANA timezone such as Europe/Nicosia.', 'error'); }
    }
    if (after.minimum_stay_nights != null && (!Number.isInteger(after.minimum_stay_nights) || after.minimum_stay_nights < 1 || after.minimum_stay_nights > 365)) return toast('Minimum stay must be a whole number from 1 to 365.', 'error');
    if (after.maximum_stay_nights != null && (!Number.isInteger(after.maximum_stay_nights) || after.maximum_stay_nights < 1 || after.maximum_stay_nights > 365)) return toast('Maximum stay must be a whole number from 1 to 365.', 'error');
    if (after.minimum_stay_nights != null && after.maximum_stay_nights != null && after.maximum_stay_nights < after.minimum_stay_nights) return toast('Maximum stay cannot be shorter than minimum stay.', 'error');
    try {
      await openReview(propertyControlReviewOptions(state.workspace, state.contentControl, after));
    } catch (error) {
      toast(error?.userMessage || error?.message || 'Property changes could not be prepared for Review.', 'error');
    }
  }

  function pricingPromotionRoomLabel(preview, roomTypeId) {
    const room = Core.asArray(preview?.target?.rooms).find((entry) => (
      Core.normalizeUuid(entry?.id || entry?.room_type_id) === Core.normalizeUuid(roomTypeId)
    ));
    if (room) return Core.i18nText(room.name_i18n || room.name, 'en', room.code || roomTypeId);
    const workspaceRoom = state.workspace?.room_types?.find((entry) => entry.id === Core.normalizeUuid(roomTypeId));
    return Core.i18nText(workspaceRoom?.name_i18n, 'en', workspaceRoom?.code || roomTypeId);
  }

  function pricingPromotionFingerprint(label, value) {
    return `<div><dt>${escapeHtml(label)}</dt><dd><code>${escapeHtml(value || 'Missing')}</code></dd></div>`;
  }

  function pricingPromotionTierRows(tiers, currency) {
    return Core.asArray(tiers).map((tier) => `<tr>
      <td>${Number(tier.guest_count)}</td><td>${Number(tier.threshold_nights)}</td>
      <td>${escapeHtml(formatMoney(tier.nightly_rate, currency))}</td>
    </tr>`).join('');
  }

  function pricingPromotionAllocationRows(preview) {
    return preview.allocation_previews.flatMap((entry) => entry.options.map((option, optionIndex) => {
      const resolved = option.nightly_comparisons[0] || {};
      const allocation = option.allocation.map((item) => {
        const room = pricingPromotionRoomLabel(preview, item.room_type_id);
        const physical = item.allocated_guest_count == null ? resolved.requested_guest_count : item.allocated_guest_count;
        const pricing = item.pricing_guest_count == null ? resolved.priced_occupancy : item.pricing_guest_count;
        return `${room}: ${physical} physical → ${pricing} pricing`;
      }).join(' + ');
      return `<tr><td>${entry.guest_count}</td><td>${escapeHtml(entry.allocation_mode === 'customer_choice' ? `Customer choice ${optionIndex + 1}` : 'Required bundle')}</td><td>${escapeHtml(allocation)}</td></tr>`;
    })).join('');
  }

  function pricingPromotionComparisonRows(preview) {
    return preview.allocation_previews.flatMap((entry) => entry.options.flatMap((option, optionIndex) => (
      option.nightly_comparisons.map((comparison) => {
        const roomRates = comparison.room_nightly_rates.map((rate) => formatMoney(
          rate && typeof rate === 'object' ? rate.nightly_rate : rate,
          comparison.currency,
        )).join(' + ');
        const delta = Number(comparison.room_rate_sum) - Number(comparison.legacy_nightly_rate);
        return `<tr><td>${entry.guest_count}</td><td>${entry.allocation_mode === 'customer_choice' ? optionIndex + 1 : 'Bundle'}</td><td>${comparison.nights}</td><td>${escapeHtml(roomRates)}</td><td>${escapeHtml(formatMoney(comparison.room_rate_sum, comparison.currency))}</td><td>${escapeHtml(formatMoney(comparison.legacy_nightly_rate, comparison.currency))}</td><td class="${Math.abs(delta) < 0.000001 ? 'is-zero' : 'is-mismatch'}">${escapeHtml(formatMoney(delta, comparison.currency))}</td></tr>`;
      })
    ))).join('');
  }

  function pricingPromotionTargetSummary(preview) {
    const plan = Core.asObject(preview.target.rate_plan);
    const schedule = preview.target.room_schedule;
    const planName = Core.i18nText(plan.name_i18n || plan.name, 'en', plan.code || 'Standard');
    return `<div class="hotel-pricing-promotion-target">
      <section><span>Rate Plan</span><strong>${escapeHtml(planName)}</strong><small>${plan.is_active === true ? 'ACTIVE — unsafe for this checkpoint' : 'Inactive shadow product'}</small></section>
      ${preview.target.room_rates.map((rate) => `<section><span>Room Rate</span><strong>${escapeHtml(pricingPromotionRoomLabel(preview, rate.room_type_id))} · ${escapeHtml(planName)}</strong><small>${rate.is_active === true ? 'ACTIVE — unsafe for this checkpoint' : 'Inactive shadow product'}</small></section>`).join('')}
      <section><span>Shared Room schedule</span><strong>${schedule.tier_count} occupancy × LOS tiers</strong><small>${escapeHtml(schedule.review_status)} · ${schedule.is_active ? 'active' : 'inactive'}</small></section>
    </div><details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary><code>${escapeHtml(plan.id || '')}</code>${preview.target.room_rates.map((rate) => `<code>${escapeHtml(rate.id || '')}</code>`).join('')}<code>${escapeHtml(schedule.id || '')}</code></details>`;
  }

  function pricingPromotionDetailsMarkup(preview, options = {}) {
    const schedule = preview.target.room_schedule;
    const flags = ['hotel_rooms_v2_enabled', 'hotel_external_sync_enabled', 'hotel_instant_booking_enabled', 'hotel_stripe_connect_enabled'];
    const statusBefore = Core.asText(schedule.review_status) || 'requires_review';
    const notice = options.notice
      ? `<p class="hotel-pricing-promotion-notice" role="status">${escapeHtml(options.notice)}</p>`
      : '';
    return `<div class="hotel-pricing-promotion-review" data-legacy-pricing-promotion-preview>
      ${notice}
      <section class="hotel-review-summary hotel-pricing-promotion-summary">
        <p>This Admin-only preparation reviews the exact legacy source and its inert normalized pricing representation. It does not copy browser-supplied prices or change public Hotel behavior.</p>
        <dl><div><dt>Property</dt><dd>Exact reviewed Hotel</dd></div><div><dt>Legacy rules</dt><dd data-pricing-source-rule-count="${preview.source.rule_count}">${preview.source.rule_count}</dd></div><div><dt>Room tiers</dt><dd data-pricing-target-tier-count="${schedule.tier_count}">${schedule.tier_count}</dd></div><div><dt>Parity cases</dt><dd>${preview.parity.total_case_count}</dd></div><div><dt>Parity mismatches</dt><dd data-pricing-parity-mismatch-count="${preview.parity.total_mismatch_count}">${preview.parity.total_mismatch_count}</dd></div><div><dt>Public change</dt><dd>${preview.public_change ? 'YES — BLOCKED' : 'No'}</dd></div></dl><details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary><code>${escapeHtml(preview.hotel_id)}</code></details>
      </section>
      <section class="hotel-pricing-promotion-section"><header><div><span class="hotel-workspace-eyebrow">Current authoritative source</span><h4>Legacy property pricing · ${preview.source.rule_count} rules</h4></div><span class="hotel-workspace-status hotel-workspace-status--warning">UNCHANGED</span></header>
        <p>Pricing model: <strong>${escapeHtml(preview.source.pricing_model || 'legacy tiers')}</strong> · currency ${escapeHtml(preview.source.currency)}. The source remains authoritative while architecture is legacy.</p>
        <dl class="hotel-pricing-promotion-fingerprints">${pricingPromotionFingerprint('Legacy pricing fingerprint', preview.source.pricing_fingerprint)}${pricingPromotionFingerprint('Legacy tier fingerprint', preview.source.tier_fingerprint)}${pricingPromotionFingerprint('63-tier property-party preview', preview.source.property_party_preview.tier_fingerprint)}</dl>
        <details><summary>Inspect all ${preview.source.rule_count} legacy rules</summary><div class="hotel-pricing-promotion-table-wrap"><table><thead><tr><th>Guests</th><th>From nights</th><th>Nightly rate</th></tr></thead><tbody>${pricingPromotionTierRows(preview.source.tiers, preview.source.currency)}</tbody></table></div></details>
      </section>
      <section class="hotel-pricing-promotion-section"><header><div><span class="hotel-workspace-eyebrow">Prepared normalized target</span><h4>Standard plan · two Room Rates · ${schedule.tier_count} shared tiers</h4></div><span class="hotel-workspace-status hotel-workspace-status--warning">INACTIVE</span></header>
        ${pricingPromotionTargetSummary(preview)}
        <dl class="hotel-pricing-promotion-fingerprints">${pricingPromotionFingerprint('Room tier fingerprint', schedule.tier_fingerprint)}${pricingPromotionFingerprint('Allocation fingerprint', preview.target.allocation_fingerprint)}${pricingPromotionFingerprint('Pricing occupancy mapping', preview.pricing_occupancy_mapping_fingerprint)}${pricingPromotionFingerprint('70-case parity replay', preview.parity.fingerprint)}${pricingPromotionFingerprint('Target fingerprint', preview.target.target_fingerprint)}</dl>
        <details><summary>Inspect all ${schedule.tier_count} shared Room tiers</summary><div class="hotel-pricing-promotion-table-wrap"><table><thead><tr><th>Pricing occupancy</th><th>From nights</th><th>Nightly rate</th></tr></thead><tbody>${pricingPromotionTierRows(schedule.tiers, schedule.currency)}</tbody></table></div></details>
      </section>
      <section class="hotel-pricing-promotion-section" data-pricing-allocation-preview><header><div><span class="hotel-workspace-eyebrow">Physical allocation ≠ pricing occupancy</span><h4>Reviewed guest mapping</h4></div><span class="hotel-workspace-status hotel-workspace-status--success">ZERO MISMATCH</span></header>
        <p>Physical guests describe who sleeps in each apartment. Pricing occupancy selects an existing 2–4 guest Room tier. One guest uses the real two-guest tier; no one-person price is fabricated.</p>
        <div class="hotel-pricing-promotion-table-wrap"><table><thead><tr><th>Party</th><th>Allocation</th><th>Exact reviewed mapping</th></tr></thead><tbody>${pricingPromotionAllocationRows(preview)}</tbody></table></div>
        <details><summary>Inspect authoritative nightly replay</summary><div class="hotel-pricing-promotion-table-wrap"><table><thead><tr><th>Party</th><th>Option</th><th>Nights</th><th>Room rates</th><th>Room sum</th><th>Legacy</th><th>Delta</th></tr></thead><tbody>${pricingPromotionComparisonRows(preview)}</tbody></table></div></details>
      </section>
      <section class="hotel-pricing-promotion-section"><header><div><span class="hotel-workspace-eyebrow">Before → after</span><h4>Reviewed normalized fields only</h4></div></header><div class="hotel-review-table-wrap"><table class="hotel-review-table"><thead><tr><th>Field</th><th>Before</th><th>After</th></tr></thead><tbody>
        <tr><th>5 guests · physical 3+2</th><td>Pricing occupancy: NULL / current exact snapshot</td><td>Pricing occupancy: 2+2</td></tr><tr><th>6 guests · physical 3+3</th><td>Pricing occupancy: NULL / current exact snapshot</td><td>Pricing occupancy: 3+3</td></tr><tr><th>7 guests · physical 4+3</th><td>Pricing occupancy: NULL / current exact snapshot</td><td>Pricing occupancy: 4+4</td></tr><tr><th>8 guests · physical 4+4</th><td>Pricing occupancy: NULL / current exact snapshot</td><td>Pricing occupancy: 4+4</td></tr><tr><th>Physical guest allocation</th><td>5: 3+2 · 6: 3+3 · 7: 4+3 · 8: 4+4</td><td>Unchanged</td></tr><tr><th>Room schedule review status</th><td>${escapeHtml(statusBefore)}</td><td>reviewed</td></tr><tr><th>Room schedule active</th><td>${schedule.is_active ? 'Yes' : 'No'}</td><td>${schedule.is_active ? 'Yes' : 'No'} · unchanged</td></tr><tr><th>Rate Plan active</th><td>No</td><td>No · unchanged</td></tr><tr><th>Two Room Rates active</th><td>No</td><td>No · unchanged</td></tr><tr><th>Legacy pricing</th><td>Authoritative</td><td>Authoritative · unchanged</td></tr><tr><th>Architecture</th><td>${escapeHtml(preview.property.architecture_version)}</td><td>${escapeHtml(preview.property.architecture_version)} · unchanged</td></tr><tr><th>Public change</th><td>No</td><td>No</td></tr>
      </tbody></table></div></section>
      <section class="hotel-pricing-promotion-section hotel-pricing-promotion-safety"><header><div><span class="hotel-workspace-eyebrow">Safety guard</span><h4>Public runtime remains inert</h4></div></header><ul>${flags.map((flag) => `<li><span>${escapeHtml(flag)}</span><strong>${preview.flags[flag] === false ? 'OFF' : 'NOT OFF — BLOCKED'}</strong></li>`).join('')}</ul><p>Legacy pricing, public pages, booking payloads, bookings and fulfillments are not mutation targets.</p></section>
    </div>`;
  }

  async function refreshLegacyPricingPromotionPreview() {
    const preview = await Repository.getLegacyPricingPromotionPreview(state.workspace.property.id);
    state.pricingPromotionPreview = preview;
    state.pricingPromotionError = null;
    return preview;
  }

  function pricingPromotionConflictMessage(conflicts) {
    const labels = Core.asArray(conflicts).map((field) => String(field).replaceAll('_', ' '));
    return `The exact legacy source or prepared pricing mapping changed after this review opened: ${labels.join(', ')}. Fresh values are shown; acknowledge and review them again.`;
  }

  async function openLegacyPricingPromotionPreparation(options = {}) {
    if (state.workspace?.property?.id !== Core.SEVEN_ARCHES_PROPERTY_ID) {
      toast('This reviewed pricing preparation is restricted to the exact 7 Kamares property.', 'error');
      return;
    }
    let preview;
    try {
      preview = options.preview
        ? Core.validateLegacyPricingPromotionPreview(options.preview)
        : await refreshLegacyPricingPromotionPreview();
    } catch (error) {
      state.pricingPromotionError = error;
      toast(error?.userMessage || error?.message || 'Legacy pricing preparation could not be loaded.', 'error');
      return;
    }
    const alreadyReviewed = preview.target.room_schedule.review_status === 'reviewed';
    openModal({
      title: alreadyReviewed ? 'Reviewed legacy → H3 pricing mapping' : 'Prepare legacy → H3 pricing Review',
      className: 'hotel-workspace-modal--wide hotel-pricing-promotion-modal',
      body: `${pricingPromotionDetailsMarkup(preview, { notice: options.notice })}${alreadyReviewed ? '' : `<label class="hotel-pricing-promotion-ack"><input type="checkbox" data-pricing-occupancy-ack /><span><strong>I reviewed the physical allocation and Pricing occupancy mapping.</strong><small>I understand that pricing occupancy can differ from physical guests only to select existing tiers and preserve the accepted legacy total.</small></span></label>`}`,
      footer: alreadyReviewed
        ? '<button class="btn-secondary" type="button" data-hotel-modal-close>Close</button>'
        : '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="button" data-pricing-promotion-review disabled>Build final Review</button>',
      onReady(overlay) {
        if (alreadyReviewed) return;
        const acknowledge = overlay.querySelector('[data-pricing-occupancy-ack]');
        const reviewButton = overlay.querySelector('[data-pricing-promotion-review]');
        acknowledge?.addEventListener('change', () => { reviewButton.disabled = !acknowledge.checked; });
        reviewButton?.addEventListener('click', async () => {
          if (!acknowledge.checked) return;
          reviewButton.disabled = true;
          reviewButton.textContent = 'Refreshing exact fingerprints…';
          try {
            const fresh = await refreshLegacyPricingPromotionPreview();
            const reconciliation = Core.reconcileLegacyPricingPromotion(preview, fresh);
            closeModal({ restoreFocus: false, skipCleanup: true });
            if (!reconciliation.safe) {
              await openLegacyPricingPromotionPreparation({
                preview: fresh,
                notice: pricingPromotionConflictMessage(reconciliation.conflicts),
              });
              return;
            }
            openLegacyPricingPromotionFinalReview(fresh, { acknowledged: true });
          } catch (error) {
            reviewButton.disabled = false;
            reviewButton.textContent = 'Build final Review';
            toast(error?.userMessage || error?.message || 'Fresh pricing Review could not be prepared.', 'error');
          }
        });
      },
    });
  }

  function openLegacyPricingPromotionFinalReview(previewValue, options = {}) {
    const preview = Core.validateLegacyPricingPromotionPreview(previewValue);
    if (preview.target.room_schedule.review_status === 'reviewed') {
      void openLegacyPricingPromotionPreparation({ preview, notice: options.notice });
      return;
    }
    const plan = Core.buildLegacyPricingPromotionPlan(preview, options.acknowledged === true);
    openModal({
      title: options.notice ? 'Review fresh 7 Kamares pricing values' : 'Final Review · legacy → H3 pricing',
      className: 'hotel-workspace-modal--wide hotel-pricing-promotion-modal',
      body: `${pricingPromotionDetailsMarkup(preview, { notice: options.notice })}<label class="hotel-pricing-promotion-ack"><input type="checkbox" data-pricing-occupancy-ack ${options.acknowledged ? 'checked' : ''} /><span><strong>I confirm this exact physical-allocation and Pricing occupancy mapping.</strong><small>Save stores the reviewed bundle pricing occupancies and marks the inactive Room schedule reviewed. No mutation is retried automatically after a stale response.</small></span></label>`,
      footer: '<button class="btn-secondary" type="button" data-pricing-promotion-back>Back</button><button class="btn-primary" type="button" data-pricing-promotion-save>Save reviewed pricing preparation</button>',
      onReady(overlay) {
        const acknowledge = overlay.querySelector('[data-pricing-occupancy-ack]');
        const saveButton = overlay.querySelector('[data-pricing-promotion-save]');
        saveButton.disabled = !acknowledge.checked;
        acknowledge.addEventListener('change', () => { saveButton.disabled = !acknowledge.checked; });
        overlay.querySelector('[data-pricing-promotion-back]')?.addEventListener('click', () => {
          closeModal({ restoreFocus: false, skipCleanup: true });
          void openLegacyPricingPromotionPreparation({ preview });
        });
        saveButton.addEventListener('click', async () => {
          if (!acknowledge.checked) return;
          saveButton.disabled = true;
          saveButton.textContent = 'Saving reviewed preparation…';
          setModalSaving(overlay, true);
          try {
            await Repository.applyLegacyPricingPromotion(plan);
            const [workspace, configuration, savedPreview] = await Promise.all([
              Repository.getWorkspace(preview.hotel_id),
              Repository.getH3Configuration(preview.hotel_id),
              Repository.getLegacyPricingPromotionPreview(preview.hotel_id),
            ]);
            state.workspace = workspace;
            state.h3Configuration = configuration;
            state.h3ConfigurationError = null;
            state.pricingPromotionPreview = savedPreview;
            state.pricingPromotionError = null;
            closeModal({ restoreFocus: false, skipCleanup: true, force: true });
            renderWorkspace();
            toast('Legacy pricing preparation reviewed. All pricing products remain inactive and public behavior is unchanged.', 'success');
          } catch (error) {
            if (error?.isStale) {
              try {
                const fresh = await refreshLegacyPricingPromotionPreview();
                const reconciliation = Core.reconcileLegacyPricingPromotion(preview, fresh);
                setModalSaving(overlay, false);
                closeModal({ restoreFocus: false, skipCleanup: true, force: true });
                if (reconciliation.safe) {
                  openLegacyPricingPromotionFinalReview(fresh, {
                    acknowledged: true,
                    notice: 'The stale Save was stopped. Fresh exact versions and fingerprints are shown. Nothing was retried; inspect this Review and click Save explicitly again.',
                  });
                } else {
                  void openLegacyPricingPromotionPreparation({
                    preview: fresh,
                    notice: pricingPromotionConflictMessage(reconciliation.conflicts),
                  });
                }
                toast('Stale pricing Save stopped safely. Fresh values require an explicit new Review and Save.', 'warning');
                return;
              } catch (refreshError) {
                error = refreshError;
              }
            }
            setModalSaving(overlay, false);
            saveButton.disabled = false;
            saveButton.textContent = 'Save reviewed pricing preparation';
            toast(error?.userMessage || error?.message || 'Reviewed pricing preparation was rejected. No partial save was kept.', error?.isAmbiguousOutcome ? 'warning' : 'error');
          }
        });
      },
    });
  }

  function pricingPromotionWorkspaceState() {
    if (state.workspace?.property?.id !== Core.SEVEN_ARCHES_PROPERTY_ID) return null;
    if (['ready', 'active'].includes(state.pricingActivation?.status)) return {
      available: true,
      schedule: state.workspace.pricing_schedules.find((entry) => (
        Core.normalizeUuid(entry?.id) === Core.SEVEN_ARCHES_SHADOW_IDS.pricing_schedule
      )),
      reviewStatus: 'reviewed', reviewed: true,
      activated: state.pricingActivation.status === 'active',
      independent: state.pricingActivation.pricing_authority === 'independent_room_schedules',
      lifecycleEvidence: true,
      tierCount: state.pricingActivation.shared_schedule.active_tier_count,
    };
    if (!state.pricingPromotionPreview) return {
      available: false,
      error: state.pricingPromotionError,
      schedule: null,
      reviewStatus: 'unavailable',
      reviewed: false,
      tierCount: 0,
    };
    const previewSchedule = state.pricingPromotionPreview.target.room_schedule;
    const schedule = state.workspace.pricing_schedules.find((entry) => (
      Core.normalizeUuid(entry?.id) === Core.SEVEN_ARCHES_SHADOW_IDS.pricing_schedule
    ));
    const reviewStatus = Core.asText(previewSchedule?.review_status || schedule?.review_status) || 'requires_review';
    return {
      available: true,
      schedule,
      reviewStatus,
      reviewed: reviewStatus === 'reviewed',
      tierCount: Number(previewSchedule?.tier_count || 0),
    };
  }

  function pricingPromotionCardMarkup() {
    if (state.workspace?.property?.architecture_version === 'rooms_v2') return '';
    const pricingState = pricingPromotionWorkspaceState();
    if (!pricingState) return '';
    if (!pricingState.available) {
      return `<section class="hotel-workspace-card hotel-pricing-promotion-card" data-seven-kamares-pricing-promotion-card>
        <header><div><span class="hotel-workspace-eyebrow">H3.1 pricing preparation</span><h4>Legacy pricing Review unavailable</h4></div><span class="hotel-workspace-status hotel-workspace-status--warning">FAIL CLOSED</span></header>
        <p>${escapeHtml(pricingState.error?.isFoundationMissing ? 'Apply and verify the approved pricing-promotion database contract before exposing this Admin action.' : (pricingState.error?.userMessage || pricingState.error?.message || 'The exact server preview could not be validated.'))}</p>
      </section>`;
    }
    const status = pricingState.activated ? 'ACTIVATED' : pricingState.reviewed ? 'REVIEWED' : 'REVIEW REQUIRED';
    const tone = pricingState.reviewed ? 'success' : 'warning';
    const action = pricingState.reviewed ? 'View pricing mapping' : 'Review legacy → H3 pricing';
    return `<section class="hotel-workspace-card hotel-pricing-promotion-card" data-seven-kamares-pricing-promotion-card>
      <header><div><span class="hotel-workspace-eyebrow">Legacy → H3 pricing preparation</span><h4>63 legacy rules → 27 shared Room tiers</h4></div><span class="hotel-workspace-status hotel-workspace-status--${tone}">${status}</span></header>
      <p>${pricingState.activated ? 'Historical pricing preparation is complete and immutable. No preparation action is available.' : 'Review the exact Standard plan, two inactive Room Rates, physical room allocation and separate pricing occupancy used to preserve all accepted 7 Kamares totals.'}</p>
      <dl><div><dt>Legacy source</dt><dd>63 rules · authoritative</dd></div><div><dt>Room schedule</dt><dd>${pricingState.tierCount || 27} tiers · ${pricingState.activated ? 'active' : 'inactive'}</dd></div><div><dt>Public change</dt><dd>No</dd></div></dl>
      ${pricingState.activated ? '<p class="hotel-workspace-safety-note">The accepted 70/0 mapping is now pinned by the immutable activation receipt.</p>' : pricingState.lifecycleEvidence ? '<p class="hotel-workspace-safety-note">The completed 70/0 H3.1P Review is pinned by the exact activation snapshot. Historical preparation is read-only and is not rerun.</p>' : `<button class="${pricingState.reviewed ? 'btn-secondary' : 'btn-primary'}" type="button" data-review-seven-kamares-pricing>${action}</button>`}
      ${pricingState.independent ? '<p>Current Room pricing uses the two independent schedules. The shared schedule is preserved historical evidence.</p>' : ''}
    </section>`;
  }

  function requiredActivationI18nFields(prefix, label, values, type, maximum) {
    return i18nFields(prefix, label, values, type, maximum)
      .replaceAll('<input ', '<input required ')
      .replaceAll('<textarea ', '<textarea required ');
  }

  function sevenArchesPricingActivationCardMarkup() {
    if (state.workspace?.property?.architecture_version === 'rooms_v2') return '';
    if (state.workspace?.property?.id !== Core.SEVEN_ARCHES_PROPERTY_ID) return '';
    if (state.pricingActivationError || !state.pricingActivation) {
      return `<section class="hotel-workspace-card hotel-pricing-activation-blockers" data-seven-arches-pricing-activation><span class="hotel-workspace-eyebrow">7 Arches pricing activation</span><h4>Activation control unavailable</h4><p>${escapeHtml(state.pricingActivationError?.userMessage || state.pricingActivationError?.message || 'The exact server activation snapshot could not be loaded.')}</p></section>`;
    }
    const control = state.pricingActivation;
    const upper = control.room_rates[0];
    const ground = control.room_rates[1];
    if (control.status === 'blocked') {
      return `<section class="hotel-workspace-card hotel-pricing-activation-blockers" data-seven-arches-pricing-activation><span class="hotel-workspace-eyebrow">7 Arches pricing activation</span><h4>Activation blocked by exact server state</h4><ul>${control.blocking_reasons.map((reason) => `<li>${escapeHtml(reason.replaceAll('_', ' '))}</li>`).join('')}</ul><p>No activation request is available and nothing is retried.</p></section>`;
    }
    const active = control.status === 'active';
    const independent = control.pricing_authority === 'independent_room_schedules';
    return `<section class="hotel-workspace-card hotel-pricing-activation-blockers" data-seven-arches-pricing-activation>
      <header><div><span class="hotel-workspace-eyebrow">7 Arches pricing activation</span><h4>${active ? 'Reviewed normalized pricing is active' : 'Ready for one explicit activation Review'}</h4></div><span class="hotel-workspace-status hotel-workspace-status--${active ? 'success' : 'warning'}">${active ? 'ACTIVE' : 'READY'}</span></header>
      <p><strong>${independent ? 'Independent Room schedules are active: Upper 27 tiers and Ground 27 tiers. The shared schedule is preserved, not the current Room pricing authority.' : 'Customer-price authority remains the reviewed 27-tier shared occupancy × LOS schedule.'}</strong> Positive Room base rates are required readiness values; they do not override the linked schedule.</p>
      <dl><div><dt>H3.1P parity</dt><dd>${control.h3_1p.parity.total_case_count} cases · ${control.h3_1p.parity.total_mismatch_count} mismatches</dd></div><div><dt>Upper base</dt><dd>${escapeHtml(formatMoney(upper.base_nightly_rate, upper.currency))}</dd></div><div><dt>Ground base</dt><dd>${escapeHtml(formatMoney(ground.base_nightly_rate, ground.currency))}</dd></div><div><dt>Public behavior</dt><dd>Legacy public architecture · public flags OFF · external sync ${control.feature_flags.hotel_external_sync_enabled ? 'ON' : 'OFF'}</dd></div></dl>
      ${active ? '<p class="hotel-workspace-safety-note">Activation is immutable. Partner cannot activate pricing, edit commission, or change this lifecycle.</p>' : '<button class="btn-primary" type="button" data-open-seven-arches-pricing-activation>Prepare activation Review</button>'}
    </section>`;
  }

  function openSevenArchesPricingActivation(opener) {
    const control = state.pricingActivation;
    if (!control || control.status !== 'ready') {
      toast('Load an exact ready activation snapshot before preparing Review.', 'error');
      return;
    }
    const upper = control.room_rates[0];
    const ground = control.room_rates[1];
    openPricingModal({
      title: 'Prepare 7 Arches pricing activation',
      className: 'hotel-workspace-modal--wide',
      body: `<form id="sevenArchesPricingActivationForm" class="hotel-workspace-form">
        <p class="hotel-workspace-intro">Enter reviewed PL/EN/HE commercial labels and two exact positive readiness base rates. No translation or price is inferred.</p>
        ${requiredActivationI18nFields('rate_plan_name', 'Standard Rate Plan name', control.rate_plan.name_i18n, 'input', 240)}
        ${requiredActivationI18nFields('rate_plan_description', 'Standard Rate Plan description', control.rate_plan.description_i18n, 'textarea', 5000)}
        ${requiredActivationI18nFields('schedule_name', 'Shared schedule name', control.shared_schedule.name_i18n, 'input', 240)}
        <div class="hotel-workspace-form-grid"><label class="admin-form-field"><span>Upper Floor Apartment base nightly rate</span><input name="upper_base_nightly_rate" type="number" min="0.01" max="1000000" step="0.01" value="${upper.base_nightly_rate > 0 ? escapeAttr(upper.base_nightly_rate) : ''}" required /></label><label class="admin-form-field"><span>Ground Floor Apartment base nightly rate</span><input name="ground_base_nightly_rate" type="number" min="0.01" max="1000000" step="0.01" value="${ground.base_nightly_rate > 0 ? escapeAttr(ground.base_nightly_rate) : ''}" required /></label></div>
        <label class="admin-form-field"><span>Activation reason</span><input name="reason" minlength="3" maxlength="500" required /><small>Required single-line Admin audit reason.</small></label>
        <p class="hotel-workspace-safety-note">The shared 27-tier schedule remains customer-price authoritative. This activation cannot change the legacy 63-rule public source, H3.1P mapping, allocation, payment, €10 commission rule, architecture or feature flags.</p>
      </form>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="sevenArchesPricingActivationForm">Build server Review</button>',
      onReady(overlay) {
        const form = overlay.querySelector('#sevenArchesPricingActivationForm');
        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          const submit = overlay.querySelector('button[form="sevenArchesPricingActivationForm"]');
          submit.disabled = true; setModalSaving(overlay, true);
          try {
            const data = new FormData(form);
            const fresh = await Repository.getSevenArchesPricingActivation();
            state.pricingActivation = fresh; state.pricingActivationError = null;
            const draft = Core.validateSevenArchesPricingActivationDraft({
              contract_version: Core.SEVEN_ARCHES_PRICING_ACTIVATION_DRAFT_CONTRACT,
              hotel_id: Core.SEVEN_ARCHES_PROPERTY_ID, snapshot_token: fresh.snapshot_token,
              upper_base_nightly_rate: Number(data.get('upper_base_nightly_rate')),
              ground_base_nightly_rate: Number(data.get('ground_base_nightly_rate')),
              rate_plan_name_i18n: readI18n(data, 'rate_plan_name'),
              rate_plan_description_i18n: readI18n(data, 'rate_plan_description'),
              schedule_name_i18n: readI18n(data, 'schedule_name'),
              reason: String(data.get('reason') || '').trim(),
            }, fresh);
            const preview = await Repository.previewSevenArchesPricingActivation(draft, fresh);
            if (!preview.changed) {
              closeModal({ restoreFocus: true, force: true }); renderWorkspace();
              toast(preview.blocking_reasons.length ? `Activation blocked: ${preview.blocking_reasons.join(', ')}` : 'Pricing is already active. Nothing was saved.', preview.blocking_reasons.length ? 'warning' : 'info');
              return;
            }
            closeModal({ restoreFocus: false, skipCleanup: true, force: true });
            await openReview({
              title: 'Review 7 Arches pricing activation', entity: 'pricing_activation',
              before: preview.impact.before, after: preview.impact.after,
              diagnostics: [preview.reviewed_plan.review_id, preview.reviewed_plan.plan_fingerprint],
              pricingUi: true,
              contextMessage: 'The server rechecks the exact H3.1P 70/0 parity, protected graph, payment and €10 commission policy. The shared schedule remains authoritative; no public behavior changes.',
              onConfirm: async () => {
                if (state.pricingControlError || !state.pricingControl) {
                  const error = new Error('Activation Apply remains unavailable until the exact current pricing control passes client validation. Refresh the pricing control; Preview is never applied automatically.');
                  error.userMessage = error.message;
                  throw error;
                }
                const result = await Repository.applySevenArchesPricingActivation(
                  preview.reviewed_plan, Core.newUuid(), Core.newUuid(),
                );
                state.pricingActivation = result.activation; state.pricingActivationError = null;
                state.pricingControl = result.pricing_control; state.pricingControlError = null;
                return result;
              },
              successMessage: '7 Arches normalized pricing activated through the exact reviewed server plan. Legacy public pricing and flags remain unchanged.',
            });
          } catch (error) {
            submit.disabled = false; setModalSaving(overlay, false);
            toast(error.userMessage || error.message, error.isStale ? 'warning' : 'error');
          }
        });
        form.querySelector('input, textarea')?.focus();
      },
    });
    state.lastFocused = opener || state.lastFocused;
  }

  function shadowPreparationMarkup() {
    if (state.workspace?.property?.architecture_version === 'rooms_v2') return '';
    const preparation = state.shadowPreparation;
    if (preparation?.status === 'SUCCESSOR_ALREADY_COMPLETE') {
      return '<div data-shadow-preparation-complete><strong>2 apartments prepared</strong><p>Successor configuration verified</p><details><summary>Read-only preparation details</summary><p>Upper Floor Apartment · Ground Floor Apartment</p><p>Exact Room Type and Room Rate links · independent schedules · 27 tiers each · 54 authority rows. Current pricing is preserved; no preparation is submitted.</p></details></div>';
    }
    if (preparation?.status === 'PRE_H2B1_READY') {
      return '<button class="btn-primary" type="button" data-prepare-seven-arches-apartments>Prepare 2 existing apartments</button>';
    }
    const reason = state.shadowPreparationError
      ? 'The server preparation check is unavailable. No preparation can be submitted.'
      : preparation?.reasons?.join(', ') || 'Server preparation verification is required.';
    return `<div data-shadow-preparation-blocked role="status"><strong>Apartment preparation blocked</strong><p>${escapeHtml(reason)}</p></div>`;
  }

  function renderRoomsPanel(panel) {
    const workspace = state.workspace;
    const migration = Core.migrationPreview(workspace, { pricingPromotionPreview: state.pricingPromotionPreview, pricingActivation: state.pricingActivation });
    const sevenArches = workspace.property.id === Core.SEVEN_ARCHES_PROPERTY_ID
      ? Core.sevenArchesShadowPreparation(workspace)
      : null;
    const rooms = workspace.room_types.slice().sort((a, b) => a.sort_order - b.sort_order || a.code.localeCompare(b.code));
    panel.innerHTML = `
      ${workspacePanelHeader('Rooms & Rates', 'Manage Room Types and physical inventory. Pricing products are reviewed in the dedicated Rates & Pricing control plane.', `
        <div class="hotel-workspace-panel-actions"><button class="btn-secondary" type="button" data-open-pricing>Rates & Pricing</button><button class="btn-primary" type="button" data-add-room>${rooms.length ? '+ Another Room Type' : '+ Room Type'}</button></div>`)}
      ${sevenArches ? `<section class="hotel-workspace-card">${shadowPreparationMarkup()}</section>` : ''}
      ${migration.legacy_product ? `<section class="hotel-workspace-card hotel-legacy-product-banner">
        <div><span class="hotel-workspace-eyebrow">Current live legacy product</span><h4>${migration.legacy_live_product_count} configured accommodation product${migration.legacy_live_product_count === 1 ? '' : 's'}</h4><p>${migration.legacy_pricing_rule_count} legacy pricing rules remain live. Below are ${rooms.length} normalized Room Types in inert V2 preparation.</p></div>
        ${sevenArches
          ? ''
          : migration.can_prepare_existing_accommodation && !sevenArches
            ? '<button class="btn-primary" type="button" data-prepare-legacy-accommodation>Prepare existing accommodation as Room Type</button>'
            : '<span class="hotel-workspace-status hotel-workspace-status--warning">Not migrated</span>'}
      </section>` : ''}
      <div class="hotel-rooms-layout hotel-rooms-layout--room-control">
        <section>
          <div class="hotel-workspace-section-title"><div><h4>Normalized Room Types</h4><p>One Room Type may use several Rate Plans.</p></div><span>${rooms.length}</span></div>
          <div class="hotel-room-grid">${rooms.length ? rooms.map(renderRoomCard).join('') : renderEmptyState('No Room Types yet', 'Create the first draft room without changing the current public Hotel.')}</div>
        </section>
      </div>`;
    panel.querySelector('[data-add-room]')?.addEventListener('click', () => openRoomEditor());
    panel.querySelector('[data-open-pricing]')?.addEventListener('click', () => {
      state.activeTab = 'pricing';
      renderWorkspace();
    });
    panel.querySelector('[data-prepare-legacy-accommodation]')?.addEventListener('click', () => openLegacyAccommodationPreparation(migration));
    panel.querySelector('[data-prepare-seven-arches-apartments]')?.addEventListener('click', openSevenArchesPreparation);
    panel.querySelector('[data-review-seven-kamares-pricing]')?.addEventListener('click', openLegacyPricingPromotionPreparation);
    bindRoomPanelActions(panel);
  }

  function renderEmptyState(title, message) {
    return `<div class="hotel-workspace-empty"><strong>${escapeHtml(title)}</strong><span>${escapeHtml(message)}</span></div>`;
  }

  function renderRoomCard(room) {
    const units = state.workspace.units.filter((unit) => unit.room_type_id === room.id);
    const activeUnits = units.filter((unit) => unit.status === 'active').length;
    const roomRates = state.workspace.room_rates.filter((rate) => rate.room_type_id === room.id);
    const inventoryLabel = room.inventory_mode === 'pooled'
      ? `${room.base_inventory_count} pooled units`
      : `${activeUnits} active physical units`;
    const capacityLabel = room.max_occupancy != null
      ? `Max ${room.max_occupancy} guests · CONFIRMED · adult/child split REQUIRES REVIEW`
      : `${room.capacity_adults} adults · ${room.capacity_children} children · CONFIRMED`;
    const floorLabel = Core.i18nText(room.floor_label_i18n, 'en', 'Floor not specified');
    const outdoorLabels = [
      room.amenities.includes('balcony') ? 'Balcony' : '',
      room.amenities.includes('terrace') ? 'Terrace' : '',
    ].filter(Boolean);
    let childPolicy;
    try {
      const resolved = Core.resolveChildrenPolicy(state.workspace.property, room);
      childPolicy = `${childPolicyText(resolved.policy, resolved.minimum_age)} · ${resolved.source === 'property' ? 'property default' : 'room override'}`;
    } catch (_error) {
      childPolicy = 'Children policy not reviewed';
    }
    return `<article class="hotel-room-card" data-room-id="${escapeAttr(room.id)}">
      <header><div><span class="hotel-workspace-eyebrow">${escapeHtml(room.code)}</span><h4>${escapeHtml(Core.i18nText(room.name_i18n, 'en', room.code))}</h4><p>${escapeHtml(capacityLabel)} · ${escapeHtml(inventoryLabel)}</p></div><span class="hotel-workspace-status hotel-workspace-status--${statusTone(room.status === 'active' ? 'READY' : room.status === 'disabled' ? 'BLOCKED' : 'DRAFT')}">${escapeHtml(room.status.toUpperCase())}</span></header>
      <div class="hotel-room-card__details"><span>${room.bed_configuration.length ? `Beds · ${escapeHtml(Core.formatBedConfiguration(room.bed_configuration))} · CONFIRMED` : 'Beds · MISSING / UNKNOWN · REQUIRES REVIEW'}</span><span>${room.bathrooms == null ? 'Bathrooms · MISSING / UNKNOWN · REQUIRES REVIEW' : `Bathrooms · ${room.bathrooms} · CONFIRMED`}</span><span>${room.size_sqm == null ? 'Size · MISSING / UNKNOWN · REQUIRES REVIEW' : `Size · ${room.size_sqm} m² · CONFIRMED`}</span><span>${escapeHtml(floorLabel)}</span><span>${escapeHtml(`Outdoor amenities · ${outdoorLabels.join(' · ') || 'none configured'} · ${outdoorLabels.length ? 'CONFIRMED' : 'MISSING / UNKNOWN'}`)}</span><span>Gallery · ${room.gallery.length} photo${room.gallery.length === 1 ? '' : 's'} · ${room.gallery.length ? 'CONFIRMED' : 'MISSING / UNKNOWN'}</span><span>Amenities · ${escapeHtml(room.amenities.join(' · ') || 'none configured')} · ${room.amenities.length ? 'CONFIRMED' : 'MISSING / UNKNOWN'}</span><span>Description · ${Object.values(room.description_i18n).some((value) => String(value).trim()) ? 'CONFIRMED' : 'MISSING / UNKNOWN'}</span></div>
      <div class="hotel-room-card__guest-policy"><span>Children</span><strong>${escapeHtml(childPolicy)}</strong><button class="btn-secondary" type="button" data-edit-room-child-policy="${escapeAttr(room.id)}">Edit</button></div>
      <div class="hotel-room-card__rates">${roomRates.length ? roomRates.map(renderRoomRateLine).join('') : '<p>No Rate Plans connected.</p>'}</div>
      ${room.inventory_mode === 'unitized' ? `<details class="hotel-room-card__units"><summary>${units.length} physical units</summary>${units.length ? units.map(renderUnitLine).join('') : '<p>No units configured.</p>'}<button class="btn-secondary" type="button" data-add-unit="${escapeAttr(room.id)}">Add unit</button></details>` : ''}
      <footer>${isPublishedPilot(state.workspace.property) && root.CEHotelAlbum && ['draft','active'].includes(room.status) ? `<button class="btn-secondary" type="button" data-edit-album="${escapeAttr(room.id)}">${({pl:'Zdjęcia',he:'תמונות'})[pricingUiLanguage()] || 'Photos'}</button>` : ''}<button class="btn-secondary" type="button" data-edit-room="${escapeAttr(room.id)}">Edit</button><button class="btn-secondary" type="button" data-connect-room-rate="${escapeAttr(room.id)}">Rates</button><button class="btn-secondary" type="button" data-duplicate-room="${escapeAttr(room.id)}">Duplicate</button>${room.status !== 'disabled' ? `<button class="btn-secondary hotel-danger-action" type="button" data-disable-room="${escapeAttr(room.id)}">Disable</button>` : ''}</footer>
    </article>`;
  }

  function renderRoomRateLine(rate) {
    const controlledRate = state.pricingControl?.room_rates.find((candidate) => candidate.id === rate.id) || rate;
    const plan = state.workspace.rate_plans.find((candidate) => candidate.id === rate.rate_plan_id);
    const schedule = controlledRate.pricing_schedule_id
      ? (state.pricingControl?.pricing_schedules.find((candidate) => candidate.id === controlledRate.pricing_schedule_id)
        || state.workspace.pricing_schedules.find((candidate) => candidate.id === controlledRate.pricing_schedule_id))
      : null;
    const tierCount = schedule
      ? (Array.isArray(schedule.tiers)
        ? schedule.tiers.filter((tier) => tier.is_active !== false).length
        : state.workspace.pricing_schedule_tiers.filter((tier) => tier.schedule_id === schedule.id && tier.is_active !== false).length)
      : 0;
    const independentTierCount = Core.asArray(controlledRate.independent_tiers).filter((tier) => tier.is_active !== false).length;
    const scheduleMode = schedule?.sharing_mode === 'shared'
      ? 'Shared'
      : schedule?.sharing_mode === 'independent' ? 'Independent' : 'Reusable';
    const source = String(controlledRate.pricing_source || 'missing');
    const fallback = state.pricingControl?.property_pricing_default;
    const detail = source === 'pricing_schedule' && schedule
      ? `${scheduleMode} schedule authoritative · ${tierCount} tiers`
      : source === 'independent_tiers'
        ? `Independent occupancy / LOS tiers authoritative · ${independentTierCount} tiers`
        : source === 'base_nightly_rate' && controlledRate.base_nightly_rate_authoritative === true
          ? 'Room Rate base nightly price authoritative'
          : source === 'property_default'
            ? 'Property fallback selling price authoritative'
            : 'Pricing source missing · configure Rates & Pricing';
    const price = source === 'pricing_schedule' && schedule
      ? 'Schedule pricing'
      : source === 'independent_tiers'
        ? 'Tier pricing'
        : source === 'base_nightly_rate' && controlledRate.base_nightly_rate_authoritative === true
          ? formatMoney(controlledRate.base_nightly_rate, controlledRate.currency)
          : source === 'property_default' && fallback
            ? formatMoney(fallback.nightly_rate, fallback.currency)
            : 'Not configured';
    return `<button type="button" class="hotel-room-rate-line" data-edit-room-rate="${escapeAttr(rate.id)}"><span><strong>${escapeHtml(Core.i18nText(plan?.name_i18n, 'en', 'Rate Plan'))}</strong><small>${escapeHtml(detail)}</small></span><b>${escapeHtml(price)}</b></button>`;
  }

  function renderUnitLine(unit) {
    return `<button type="button" class="hotel-unit-line" data-edit-unit="${escapeAttr(unit.id)}"><span>${escapeHtml(Core.i18nText(unit.name_i18n, 'en', unit.code))}</span><small>${escapeHtml(unit.status)}</small></button>`;
  }

  function bindRoomPanelActions(panel) {
    panel.querySelectorAll('[data-edit-album]').forEach(button => button.addEventListener('click', () => {
      const room = state.workspace.room_types.find(r => r.id === button.dataset.editAlbum);
      if (room) byId('hotelPropertyWorkspace').editHotelAlbum?.(room);
    }));
    panel.querySelectorAll('[data-edit-room]').forEach((button) => button.addEventListener('click', () => openRoomEditor(button.dataset.editRoom)));
    panel.querySelectorAll('[data-duplicate-room]').forEach((button) => button.addEventListener('click', () => duplicateRoom(button.dataset.duplicateRoom)));
    panel.querySelectorAll('[data-disable-room]').forEach((button) => button.addEventListener('click', () => disableRoom(button.dataset.disableRoom)));
    panel.querySelectorAll('[data-add-unit]').forEach((button) => button.addEventListener('click', () => openUnitEditor(null, button.dataset.addUnit)));
    panel.querySelectorAll('[data-edit-unit]').forEach((button) => button.addEventListener('click', () => openUnitEditor(button.dataset.editUnit)));
    panel.querySelectorAll('[data-connect-room-rate]').forEach((button) => button.addEventListener('click', () => {
      state.pricingSelection = { room_rate_id: null, room_type_id: button.dataset.connectRoomRate, section: 'products' };
      state.activeTab = 'pricing';
      renderWorkspace();
    }));
    panel.querySelectorAll('[data-edit-room-rate]').forEach((button) => button.addEventListener('click', () => {
      state.pricingSelection = { room_rate_id: button.dataset.editRoomRate, room_type_id: null, section: 'products' };
      state.activeTab = 'pricing';
      renderWorkspace();
    }));
    panel.querySelectorAll('[data-edit-room-child-policy]').forEach((button) => button.addEventListener('click', () => openRoomChildrenPolicyEditor(button.dataset.editRoomChildPolicy)));
  }

  function pricingLifecycleTone(status) {
    if (status === 'active') return 'success';
    if (status === 'disabled') return 'danger';
    return 'warning';
  }

  function pricingLifecycleLabel(status) {
    const value = String(status || 'draft').trim().toLowerCase();
    const canonical = value === 'active' ? 'Active' : value === 'disabled' ? 'Disabled' : value === 'inactive' ? 'Inactive' : 'Draft';
    return pricingUiLanguage() === 'en' ? canonical.toUpperCase() : pricingUiText(canonical);
  }

  function pricingEntryImmutable(entry) {
    const contract = entry?.immutable_contract;
    if (contract === true || typeof contract === 'string') return Boolean(contract);
    return Boolean(contract && typeof contract === 'object' && Object.keys(contract).length);
  }

  function pricingEntryImmutableReason(entry) {
    return typeof entry?.immutable_contract?.reason === 'string'
      ? entry.immutable_contract.reason
      : '';
  }

  function pricingEntryIsNonmanualSource(entry) {
    return pricingEntryImmutableReason(entry) === 'nonmanual_source_read_only';
  }

  function pricingTierSetIsNonmanual(rate) {
    return Core.asArray(rate?.independent_tiers).some((tier) => (
      tier.source !== 'manual' || pricingEntryIsNonmanualSource(tier)
    ));
  }

  function pricingCloneCode(baseCode, suffix) {
    const reviewedSuffix = String(suffix || '').toLowerCase();
    const prefixLength = Math.max(1, 80 - reviewedSuffix.length);
    return `${String(baseCode || '').slice(0, prefixLength)}${reviewedSuffix}`;
  }

  function pricingCloneLabel(baseLabel, suffix) {
    const reviewedSuffix = String(suffix || '');
    return `${String(baseLabel || '').slice(0, Math.max(0, 240 - reviewedSuffix.length))}${reviewedSuffix}`;
  }

  function pricingHotelMutationLocked(control = state.pricingControl) {
    return Core.normalizeUuid(control?.hotel_id) === Core.SEVEN_ARCHES_PROPERTY_ID;
  }

  function requirePricingHotelMutationAccess() {
    if (!pricingHotelMutationLocked()) return true;
    toast('7 Kamares generic ADMIN-C pricing is protected. Use the reviewed independent Room pricing editor.', 'warning');
    return false;
  }

  function pricingBlockerLabel(value) {
    const source = typeof value === 'string' ? { code: value } : Core.asObject(value);
    return pricingUiText(String(source.label || source.message || source.code || source.reason || 'Unresolved requirement').replaceAll('_', ' '));
  }

  function pricingRoomLabel(roomId) {
    const room = state.pricingControl?.room_types.find((entry) => entry.id === roomId);
    return Core.i18nText(room?.name_i18n, pricingUiLanguage(), room?.code || pricingUiText('Room Type'));
  }

  function pricingRoomOperationalLabel(roomId) {
    const room = state.pricingControl?.room_types.find((entry) => entry.id === roomId);
    if (!room) return pricingUiText('Room operating basis unavailable');
    const inventory = room.inventory_mode === 'unitized'
      ? pricingUiText(Number(room.active_unit_count) === 1 ? '{count} active physical unit' : '{count} active physical units', { count: Number(room.active_unit_count) })
      : pricingUiText(Number(room.base_inventory_count) === 1 ? '{count} pooled unit' : '{count} pooled units', { count: Number(room.base_inventory_count) });
    const childPolicy = room.children_policy_override === null
      ? pricingUiText('child policy inherited')
      : room.children_policy_override === 'minimum_age'
        ? pricingUiText('children from age {age}', { age: Number(room.minimum_child_age_override) })
        : pricingUiEnumLabel(room.children_policy_override);
    const capacity = room.max_occupancy == null
      ? pricingUiText('capacity not reviewed')
      : pricingUiText('capacity {count}', { count: Number(room.max_occupancy) });
    return `${capacity} · ${inventory} · ${childPolicy}`;
  }

  function pricingPlanLabel(planId) {
    const plan = state.pricingControl?.rate_plans.find((entry) => entry.id === planId);
    return Core.i18nText(plan?.name_i18n, pricingUiLanguage(), plan?.code || pricingUiText('Rate Plan'));
  }

  function pricingProductLabel(roomRateId) {
    const rate = state.pricingControl?.room_rates.find((entry) => entry.id === roomRateId);
    if (!rate) return pricingUiText('Room Rate product');
    return `${pricingRoomLabel(rate.room_type_id)} · ${pricingPlanLabel(rate.rate_plan_id)}`;
  }

  function pricingProductIsImmutable(roomRateId) {
    return pricingEntryImmutable(state.pricingControl?.room_rates.find((entry) => entry.id === roomRateId));
  }

  function pricingTierMatrixMarkup(tiers, currency, options = {}) {
    const active = Core.asArray(tiers).filter((tier) => tier.is_active !== false);
    if (!active.length) return `<div class="hotel-pricing-empty-inline">${pricingUiHtml('No active occupancy / stay tiers.')}</div>`;
    const guestCounts = Array.from(new Set(active.map((tier) => Number(tier.guest_count)))).sort((a, b) => a - b);
    const thresholds = Array.from(new Set(active.map((tier) => Number(tier.threshold_nights)))).sort((a, b) => a - b);
    const byCell = new Map(active.map((tier) => [`${tier.guest_count}:${tier.threshold_nights}`, tier]));
    const matrixLabel = options.label
      ? pricingUiText('{name} tier matrix', { name: options.label })
      : pricingUiText('Occupancy and length-of-stay pricing matrix');
    return `<div class="hotel-pricing-tier-table-wrap" role="region" aria-label="${escapeAttr(matrixLabel)}" tabindex="0"><table class="hotel-pricing-tier-table"><thead><tr><th scope="col">${pricingUiHtml('Guests')}</th>${thresholds.map((threshold) => `<th scope="col">${pricingUiHtml(threshold === 1 ? '{count}+ night' : '{count}+ nights', { count: threshold })}</th>`).join('')}</tr></thead><tbody>${guestCounts.map((guestCount) => `<tr><th scope="row">${guestCount}</th>${thresholds.map((threshold) => { const tier = byCell.get(`${guestCount}:${threshold}`); return `<td>${tier ? escapeHtml(formatMoney(tier.nightly_rate, currency)) : `<span aria-label="${pricingUiAttr('Not configured')}">—</span>`}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div><p class="hotel-pricing-continuation-note">${pricingUiHtml('For a stay length, the highest configured threshold not exceeding the stay applies to the complete stay. Missing guest or threshold coverage fails closed; the base rate is not a fallback.')}</p>`;
  }

  function pricingSourceCardMarkup(rate) {
    const control = state.pricingControl;
    const authoritativeSource = String(rate.pricing_source || 'missing');
    const schedule = rate.pricing_schedule_id
      ? control.pricing_schedules.find((entry) => entry.id === rate.pricing_schedule_id)
      : null;
    const activeIndependentTiers = Core.asArray(rate.independent_tiers).filter((tier) => tier.is_active !== false);
    let sourceTitle;
    let sourceDetail;
    let sourcePrice;
    if (authoritativeSource === 'pricing_schedule' && schedule) {
      sourceTitle = pricingUiText(`${schedule.sharing_mode === 'shared' ? 'Shared' : 'Independent'} schedule authoritative`);
      sourceDetail = `${Core.i18nText(schedule.name_i18n, pricingUiLanguage(), schedule.code)} · ${pricingUiCount(schedule.tiers.filter((tier) => tier.is_active !== false).length, 'tier', 'tiers')}`;
      sourcePrice = pricingUiText('Occupancy / LOS schedule');
    } else if (authoritativeSource === 'independent_tiers') {
      sourceTitle = pricingUiText('Independent tiers authoritative');
      sourceDetail = pricingUiCount(activeIndependentTiers.length, 'occupancy / LOS tier', 'occupancy / LOS tiers');
      sourcePrice = pricingUiText('Product tier schedule');
    } else if (authoritativeSource === 'base_nightly_rate' && rate.base_nightly_rate_authoritative === true) {
      sourceTitle = pricingUiText('Base nightly rate authoritative');
      sourceDetail = pricingUiText('No active schedule or independent tier set');
      sourcePrice = formatMoney(rate.base_nightly_rate, rate.currency);
    } else if (authoritativeSource === 'property_default'
        && control.property_pricing_default?.is_active === true
        && control.property_pricing_default.review_status === 'reviewed'
        && control.property_pricing_default.currency === rate.currency) {
      sourceTitle = pricingUiText('Property fallback authoritative');
      sourceDetail = pricingUiText('No linked schedule, active independent tier or positive Room base price');
      sourcePrice = formatMoney(
        control.property_pricing_default.nightly_rate,
        control.property_pricing_default.currency,
      );
    } else {
      sourceTitle = pricingUiText('No authoritative price');
      sourceDetail = pricingUiText('Configure a positive Room source or reviewed active property fallback');
      sourcePrice = pricingUiText('Fails closed');
    }
    const selected = state.pricingSelection.room_rate_id === rate.id;
    const productProtected = pricingHotelMutationLocked() || pricingEntryImmutable(rate);
    const tierSetProtected = productProtected || pricingTierSetIsNonmanual(rate);
    const scheduleCanClone = schedule && !pricingHotelMutationLocked()
      && !pricingEntryImmutable(rate)
      && (!pricingEntryImmutable(schedule) || pricingEntryIsNonmanualSource(schedule));
    const independentSources = Array.from(new Set(activeIndependentTiers.map((tier) => tier.source)));
    return `<article class="hotel-pricing-product-card${selected ? ' is-selected' : ''}" data-pricing-product-card="${escapeAttr(rate.id)}">
      <header><div><span class="hotel-workspace-eyebrow">${escapeHtml(pricingRoomLabel(rate.room_type_id))}</span><h4>${escapeHtml(pricingPlanLabel(rate.rate_plan_id))}</h4></div><span class="hotel-workspace-status hotel-workspace-status--${pricingLifecycleTone(rate.lifecycle_status)}">${pricingLifecycleLabel(rate.lifecycle_status)}</span></header>
      <div class="hotel-pricing-authority"><span>Pricing source actually used</span><strong>${escapeHtml(sourceTitle)}</strong><small>${escapeHtml(sourceDetail)}</small></div>
      <dl><div><dt>${pricingUiHtml('Customer selling price')}</dt><dd>${escapeHtml(sourcePrice)}</dd></div><div><dt>${pricingUiHtml('Currency')}</dt><dd>${escapeHtml(rate.currency)}</dd></div><div><dt>${pricingUiHtml('Review')}</dt><dd>${escapeHtml(String(rate.review_status || 'requires review').replaceAll('_', ' '))}</dd></div></dl>
      ${schedule || activeIndependentTiers.length ? `<p class="hotel-workspace-safety-note">${pricingUiHtml('Stored base rate: {price} · not authoritative while this pricing source is linked.', { price: formatMoney(rate.base_nightly_rate, rate.currency) })}${schedule ? ` ${pricingUiHtml('Schedule provenance: {source}.', { source: pricingUiEnumLabel(schedule.source) })}` : independentSources.length ? ` ${pricingUiHtml('Tier provenance: {source}.', { source: independentSources.map(pricingUiEnumLabel).join(' · ') })}` : ''}</p>` : ''}
      ${Core.asArray(rate.activation_blockers).length ? `<ul class="hotel-pricing-blockers">${rate.activation_blockers.map((item) => `<li>${escapeHtml(pricingBlockerLabel(item))}</li>`).join('')}</ul>` : ''}
      <footer><button class="btn-secondary" type="button" data-edit-pricing-product="${escapeAttr(rate.id)}">${pricingUiHtml(productProtected ? 'View protected product' : 'Edit product')}</button>${productProtected ? '' : `<button class="btn-secondary" type="button" data-duplicate-pricing-product="${escapeAttr(rate.id)}">${pricingUiHtml('Duplicate product')}</button><button class="btn-secondary" type="button" data-edit-product-tiers="${escapeAttr(rate.id)}">${pricingUiHtml(tierSetProtected ? 'View protected tiers' : 'Occupancy / LOS tiers')}</button>${scheduleCanClone ? `<button class="btn-secondary" type="button" data-clone-schedule-for-product="${escapeAttr(rate.id)}">${pricingUiHtml('Clone schedule for this product')}</button>` : ''}`}</footer>
      <details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary><code>${escapeHtml(rate.id)}</code>${schedule ? `<code>${escapeHtml(schedule.id)}</code>` : ''}</details>
    </article>`;
  }

  function pricingScheduleCardMarkup(schedule) {
    const immutable = pricingEntryImmutable(schedule) || pricingHotelMutationLocked()
      || schedule.application_scope !== 'room_occupancy';
    const nonmanual = pricingEntryIsNonmanualSource(schedule);
    const cloneAllowed = !pricingHotelMutationLocked()
      && schedule.application_scope === 'room_occupancy'
      && (!pricingEntryImmutable(schedule) || nonmanual);
    const linkedProducts = schedule.linked_room_rate_ids.map(pricingProductLabel);
    const publishedHistory = isPublishedPilot(state.workspace?.property);
    const provenance = schedule.source_reference?.cloned_from_schedule_id
      ? pricingUiText('manual clone')
      : schedule.source === 'legacy_preview' ? pricingUiText('reviewed legacy preview')
        : schedule.source === 'system' ? pricingUiText('system source') : pricingUiText('manual');
    const minimumBillable = pricingUiText(
      Number(schedule.minimum_billable_occupancy) === 1
        ? '{count} minimum billable guest'
        : '{count} minimum billable guests',
      { count: Number(schedule.minimum_billable_occupancy) },
    );
    const linkedCount = pricingUiText(
      linkedProducts.length === 1 ? '{count} linked product' : '{count} linked products',
      { count: linkedProducts.length },
    );
    return `<article class="hotel-pricing-schedule-card">
      <header><div><span class="hotel-workspace-eyebrow">${escapeHtml(schedule.code)} · ${pricingUiHtml(schedule.sharing_mode === 'shared' ? 'Shared' : 'Independent')}</span><h4>${escapeHtml(publishedHistory && linkedProducts.length ? linkedProducts.join(' · ') : Core.i18nText(schedule.name_i18n, pricingUiLanguage(), schedule.code))}</h4><p>${escapeHtml(minimumBillable)} · ${pricingUiHtml('up to {count}', { count: Number(schedule.maximum_party_size) })} · ${escapeHtml(provenance)}</p></div><span class="hotel-workspace-status hotel-workspace-status--${pricingLifecycleTone(schedule.lifecycle_status)}">${pricingLifecycleLabel(schedule.lifecycle_status)}</span></header>
      <div class="hotel-pricing-link-impact"><strong>${escapeHtml(linkedCount)}</strong><span>${escapeHtml(linkedProducts.length ? linkedProducts.join(' · ') : pricingUiText('Not linked'))}</span></div>
      ${pricingTierMatrixMarkup(schedule.tiers, schedule.currency, { label: Core.i18nText(schedule.name_i18n, pricingUiLanguage(), schedule.code) })}
      ${immutable ? `<p class="hotel-workspace-safety-note">${publishedHistory ? escapeHtml(linkedProducts.length ? 'Linked selling schedule. Change its prices using the reviewed Room pricing editor above.' : 'Historical or unlinked schedule. It does not set the linked Room selling price.') : pricingUiHtml(nonmanual ? 'This provider-derived source is read-only. A clone creates a separate manual draft without mutating the source.' : 'This accepted legacy-parity schedule is immutable. Its exact reviewed tier graph remains inactive while legacy pricing is authoritative.')}</p>` : ''}
      <footer><button class="btn-secondary" type="button" data-edit-pricing-schedule="${escapeAttr(schedule.id)}">${pricingUiHtml(immutable ? nonmanual ? 'View read-only source' : 'View protected schedule' : 'Edit schedule')}</button>${cloneAllowed ? `<button class="btn-secondary" type="button" data-clone-pricing-schedule="${escapeAttr(schedule.id)}">${pricingUiHtml('Clone as new manual draft')}</button>` : ''}</footer>
      <details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary><code>${escapeHtml(schedule.id)}</code><code>${escapeHtml(schedule.tiers_fingerprint || 'No tier fingerprint')}</code><code>${escapeHtml(schedule.link_fingerprint || 'No link fingerprint')}</code>${schedule.source_reference?.cloned_from_schedule_id ? `<code>Cloned from ${escapeHtml(schedule.source_reference.cloned_from_schedule_id)}</code>` : ''}${schedule.source_reference?.pricing_fingerprint ? `<code>Source fingerprint ${escapeHtml(schedule.source_reference.pricing_fingerprint)}</code>` : ''}</details>
    </article>`;
  }

  function pricingRatePlanCardMarkup(plan) {
    const linked = state.pricingControl.room_rates.filter((rate) => rate.rate_plan_id === plan.id);
    const immutable = pricingEntryImmutable(plan) || pricingHotelMutationLocked();
    const linkedCount = pricingUiText(linked.length === 1 ? '{count} Room product' : '{count} Room products', { count: linked.length });
    const cancellation = pricingUiEnumLabel(Core.cancellationPolicyLabel(plan.cancellation_policy));
    return `<article class="hotel-rate-plan-card"><div><span class="hotel-workspace-eyebrow">${escapeHtml(plan.code)}</span><h5>${escapeHtml(Core.i18nText(plan.name_i18n, pricingUiLanguage(), plan.code))}</h5><p>${escapeHtml(cancellation)} · ${escapeHtml(linkedCount)}</p><small>${plan.price_inclusions.length ? `${pricingUiHtml('Includes')} ${escapeHtml(plan.price_inclusions.join(' · '))}` : pricingUiHtml('No price inclusions configured')}</small></div><div><span class="hotel-workspace-status hotel-workspace-status--${pricingLifecycleTone(plan.lifecycle_status)}">${pricingLifecycleLabel(plan.lifecycle_status)}</span><button class="btn-secondary" type="button" data-edit-pricing-plan="${escapeAttr(plan.id)}">${pricingUiHtml(immutable ? 'View protected plan' : 'Edit')}</button>${immutable ? '' : `<button class="btn-secondary" type="button" data-duplicate-pricing-plan="${escapeAttr(plan.id)}">${pricingUiHtml('Duplicate')}</button>`}</div></article>`;
  }

  function pricingRuleCardMarkup(rule) {
    const immutable = pricingHotelMutationLocked() || pricingEntryImmutable(rule) || pricingProductIsImmutable(rule.room_rate_id);
    const protection = pricingEntryIsNonmanualSource(rule)
      ? ` · ${pricingUiEnumLabel(rule.source)} · ${pricingUiText('read-only')}`
      : immutable ? ` · ${pricingUiText('protected legacy price')}` : ` · ${pricingUiText('manual source')}`;
    const weekdayLabel = Core.asArray(rule.weekdays).length === 7
      ? pricingUiText('Every day')
      : Core.asArray(rule.weekdays).map((day) => pricingUiText(['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][day])).join(', ');
    return `<article class="hotel-pricing-rule-row"><div><strong>${escapeHtml(pricingProductLabel(rule.room_rate_id))}</strong><span>${escapeHtml(rule.valid_from)} → ${escapeHtml(rule.valid_to)} · ${escapeHtml(weekdayLabel)}</span><small>${escapeHtml(formatMoney(rule.nightly_rate, state.pricingControl.room_rates.find((rate) => rate.id === rule.room_rate_id)?.currency))} · ${pricingUiHtml('priority')} ${Number(rule.priority || 0)}${rule.minimum_stay ? ` · ${pricingUiHtml('Min')} ${Number(rule.minimum_stay)} ${pricingUiHtml('nights')}` : ''}${rule.maximum_stay ? ` · ${pricingUiHtml('Max')} ${Number(rule.maximum_stay)} ${pricingUiHtml('nights')}` : ''}${escapeHtml(protection)}</small></div><button class="btn-secondary" type="button" data-edit-pricing-rule="${escapeAttr(rule.id)}">${pricingUiHtml(immutable ? pricingEntryIsNonmanualSource(rule) ? 'View read-only source' : 'View protected' : 'Edit')}</button></article>`;
  }

  function pricingExactDateCardMarkup(row) {
    const currency = state.pricingControl.room_rates.find((rate) => rate.id === row.room_rate_id)?.currency;
    const rateLabel = row.pricing_configured === false
      ? pricingUiText('No price / stay override yet')
      : row.nightly_rate_mode === 'clear' ? pricingUiText('Clear price override')
        : row.nightly_rate_mode === 'set' ? formatMoney(row.nightly_rate, currency) : pricingUiText('Price inherited');
    const restrictions = [
      row.minimum_stay_mode === 'clear' ? pricingUiText('Clear minimum stay') : row.minimum_stay_mode === 'set' ? `${pricingUiText('Min')} ${row.minimum_stay}` : '',
      row.maximum_stay_mode === 'clear' ? pricingUiText('Clear maximum stay') : row.maximum_stay_mode === 'set' ? `${pricingUiText('Max')} ${row.maximum_stay}` : '',
    ].filter(Boolean);
    const immutable = pricingHotelMutationLocked() || pricingEntryImmutable(row) || pricingProductIsImmutable(row.room_rate_id);
    const pricingProvenance = row.pricing_configured
      ? `${pricingUiEnumLabel(row.pricing_source || 'unknown')} ${pricingUiText('pricing')} · ${pricingUiEnumLabel(row.pricing_actor_type || 'unknown')}`
      : pricingUiText('No pricing author yet');
    return `<article class="hotel-pricing-rule-row"><div><strong>${escapeHtml(pricingProductLabel(row.room_rate_id))}</strong><span>${escapeHtml(row.stay_date)} · ${escapeHtml(rateLabel)}</span><small>${escapeHtml(restrictions.join(' · ') || pricingUiText('No stay override'))} · ${escapeHtml(pricingProvenance)}${row.shared_with_calendar ? ` · ${pricingUiHtml('shared operational Calendar row')}` : ''}${immutable ? ` · ${pricingUiHtml('protected legacy price')}` : ''}</small></div><button class="btn-secondary" type="button" data-edit-exact-price="${escapeAttr(row.id)}">${pricingUiHtml(immutable ? 'View protected' : row.pricing_configured === false ? 'Add pricing safely' : 'Edit')}</button></article>`;
  }

  function pricingAllocationCardMarkup(rule) {
    const items = Core.asArray(rule.items);
    const itemText = items.map((item) => {
      const room = pricingRoomLabel(item.room_type_id);
      const physical = Core.asArray(item.allocated_guest_counts).length
        ? Core.asArray(item.allocated_guest_counts).join(' + ')
        : item.allocated_guest_count;
      const priced = Core.asArray(item.pricing_guest_counts).length
        ? Core.asArray(item.pricing_guest_counts).join(' + ')
        : item.pricing_guest_count;
      return `${room}: ${pricingUiCount(item.units_required, 'unit', 'units')} · ${pricingUiText('physical')} ${physical ?? pricingUiText('customer choice')} · ${pricingUiText('priced')} ${priced ?? pricingUiText('requested occupancy')} · ${pricingRoomOperationalLabel(item.room_type_id)}`;
    });
    return `<article class="hotel-pricing-allocation-card"><header><div><span class="hotel-workspace-eyebrow">${escapeHtml(rule.code)}</span><h4>${Number(rule.min_guest_count)}–${Number(rule.max_guest_count)} ${pricingUiHtml('guests')} · ${pricingUiHtml(String(rule.allocation_mode).replaceAll('_', ' '))}</h4></div><span class="hotel-workspace-status hotel-workspace-status--${pricingLifecycleTone(rule.lifecycle_status)}">${pricingLifecycleLabel(rule.lifecycle_status)}</span></header><ul>${itemText.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul><button class="btn-secondary" type="button" data-edit-allocation-rule="${escapeAttr(rule.id)}">${pricingUiHtml(pricingEntryImmutable(rule) || pricingHotelMutationLocked() ? 'View protected allocation' : 'Edit allocation')}</button><details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary><code>${escapeHtml(rule.id)}</code><code>${escapeHtml(rule.items_fingerprint || 'No item fingerprint')}</code></details></article>`;
  }

  function pricingPropertyDefaultMarkup(control) {
    const fallback = control.property_pricing_default;
    if (!fallback) {
      return `<section class="hotel-pricing-property-default hotel-workspace-card"><div><span class="hotel-workspace-eyebrow">${pricingUiHtml('Precedence layer 5')}</span><h4>${pricingUiHtml('No property fallback selling price')}</h4><p>${pricingUiHtml('If a Room product has no linked schedule, active independent tiers or positive base rate, preview fails closed. Legacy party pricing is never guessed as this fallback.')}</p></div>${pricingHotelMutationLocked(control) ? `<span class="hotel-workspace-status hotel-workspace-status--warning">${pricingUiHtml('PROTECTED')}</span>` : `<button class="btn-secondary" type="button" data-edit-property-pricing-default>${pricingUiHtml('Configure reviewed fallback')}</button>`}</section>`;
    }
    return `<section class="hotel-pricing-property-default hotel-workspace-card"><div><span class="hotel-workspace-eyebrow">${pricingUiHtml('Precedence layer 5 · property fallback')}</span><h4>${escapeHtml(formatMoney(fallback.nightly_rate, fallback.currency))}</h4><p>${pricingUiHtml('Used only after no schedule tier, independent tier or positive Room base price resolves. This normalized shadow value never reads or modifies legacy party pricing.')}</p>${Core.asArray(fallback.activation_blockers).length ? `<ul class="hotel-pricing-blockers">${fallback.activation_blockers.map((item) => `<li>${escapeHtml(pricingBlockerLabel(item))}</li>`).join('')}</ul>` : ''}</div><div><span class="hotel-workspace-status hotel-workspace-status--${pricingLifecycleTone(fallback.lifecycle_status)}">${pricingLifecycleLabel(fallback.lifecycle_status)}</span><button class="btn-secondary" type="button" data-edit-property-pricing-default>${pricingUiHtml(pricingHotelMutationLocked(control) || pricingEntryImmutable(fallback) ? 'View protected fallback' : 'Edit fallback')}</button><details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary><code>${escapeHtml(fallback.id)}</code></details></div></section>`;
  }

  function pricingActivityMarkup(activity) {
    const entityLabels = {
      rate_plan: 'Rate Plan',
      room_rate: 'Room Rate product',
      pricing_schedule: 'Pricing schedule',
      occupancy_tier: 'Occupancy / LOS tiers',
      rate_rule: 'Seasonal / weekday rule',
      calendar_override: 'Exact-date price',
      allocation_rule: 'Allocation rule',
      property_pricing_default: 'Property fallback price',
    };
    const actorLabels = {
      admin: 'Admin',
      partner: 'Partner',
      sync: 'Calendar sync',
      system: 'System',
    };
    const timestamp = new Date(activity.created_at);
    const formatted = Number.isFinite(timestamp.getTime())
      ? timestamp.toLocaleString(document.documentElement.lang || 'en')
      : activity.created_at;
    const action = pricingUiEnumLabel(activity.action);
    const entity = pricingUiText(entityLabels[activity.entity_type] || String(activity.entity_type).replaceAll('_', ' '));
    const actor = pricingUiText(actorLabels[activity.actor_type] || String(activity.actor_type).replaceAll('_', ' '));
    return `<li class="hotel-pricing-activity-row"><div><strong>${escapeHtml(action)} · ${escapeHtml(entity)}</strong><span>${escapeHtml(actor)} · ${escapeHtml(formatted)}</span></div><details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary><code>${escapeHtml(activity.entity_id)}</code><code>${escapeHtml(activity.correlation_id)}</code>${activity.actor_id ? `<code>${escapeHtml(activity.actor_id)}</code>` : '<span>No human actor ID recorded</span>'}</details></li>`;
  }

  function sevenArchesReviewedPricingTierRows() {
    if (state.workspace?.property?.id !== Core.SEVEN_ARCHES_PROPERTY_ID) return [];
    const definitions = [
      {
        room_key: 'upper', label: 'Upper Floor Apartment',
        room_type_id: Core.SEVEN_ARCHES_SHADOW_IDS.upper_room_type,
        room_rate_id: Core.SEVEN_ARCHES_SHADOW_IDS.upper_room_rate,
        pricing_schedule_id: Core.SEVEN_ARCHES_INDEPENDENT_PRICING_IDS.upper_schedule,
      },
      {
        room_key: 'ground', label: 'Ground Floor Apartment',
        room_type_id: Core.SEVEN_ARCHES_SHADOW_IDS.ground_room_type,
        room_rate_id: Core.SEVEN_ARCHES_SHADOW_IDS.ground_room_rate,
        pricing_schedule_id: Core.SEVEN_ARCHES_INDEPENDENT_PRICING_IDS.ground_schedule,
      },
    ];
    return definitions.flatMap((definition) => {
      const schedule = Core.asArray(state.pricingControl?.pricing_schedules)
        .find((row) => row.id === definition.pricing_schedule_id);
      return Core.asArray(schedule?.tiers).map((tier) => ({
        ...definition,
        schedule_tier_id: tier.id,
        guest_count: Number(tier.guest_count),
        minimum_nights: Number(tier.threshold_nights),
        currency: String(schedule.currency || 'EUR'),
        before_price: Number(tier.nightly_rate),
      }));
    }).sort((left, right) => left.room_key.localeCompare(right.room_key)
      || left.guest_count - right.guest_count
      || left.minimum_nights - right.minimum_nights);
  }

  function sevenArchesCommercialImpactsMarkup(impacts) {
    const rows = Core.asArray(impacts);
    return `<div class="hotel-review-table-wrap hotel-reviewed-pricing-impact"><table class="hotel-review-table"><thead><tr><th>Scope</th><th>Guests / minimum nights</th><th>Customer</th><th>CyprusEye commission</th><th>Partner net</th></tr></thead><tbody>${rows.map((impact) => {
      const scope = impact.scope === 'single_room'
        ? `${impact.room_key === 'upper' ? 'Upper' : 'Ground'} Room`
        : 'Upper + Ground bundle';
      const guests = impact.scope === 'single_room' ? impact.guest_count : impact.requested_guest_count;
      return `<tr><th>${escapeHtml(scope)}</th><td>${escapeHtml(guests)} guests · ${escapeHtml(impact.minimum_nights)}+ nights</td><td>${escapeHtml(formatMoney(impact.customer_before, impact.currency))} → <strong>${escapeHtml(formatMoney(impact.customer_after, impact.currency))}</strong></td><td>${escapeHtml(formatMoney(impact.cypruseye_commission, impact.currency))}</td><td>${escapeHtml(formatMoney(impact.partner_net_before, impact.currency))} → <strong>${escapeHtml(formatMoney(impact.partner_net_after, impact.currency))}</strong></td></tr>`;
    }).join('')}</tbody></table></div>`;
  }

  function sevenArchesReviewedPricingProposalMarkup(proposal) {
    const partner = proposal.initiator_type === 'partner';
    const stale = proposal.fresh !== true;
    const historical = stale && isPublishedPilot(state.workspace?.property);
    const expired = historical && Number.isFinite(Date.parse(proposal.expires_at)) && Date.parse(proposal.expires_at) <= Date.now();
    return `<article class="hotel-reviewed-pricing-proposal" data-reviewed-pricing-proposal="${escapeAttr(proposal.id)}"><header><div><span class="hotel-workspace-eyebrow">${partner ? 'Partner proposal' : 'Admin-initiated proposal'}</span><h5>${historical ? (expired ? 'Expired — history only' : 'Stale — history only') : stale ? 'Stale — acceptance disabled' : 'Pending Admin review'}</h5></div><span class="hotel-workspace-status hotel-workspace-status--${stale ? 'warning' : 'success'}">${historical ? (expired ? 'EXPIRED' : 'STALE') : escapeHtml(proposal.status.replaceAll('_', ' ').toUpperCase())}</span></header><p>${escapeHtml(proposal.reason)}</p><div class="hotel-review-table-wrap"><table class="hotel-review-table"><thead><tr><th>Room</th><th>Guests</th><th>Minimum nights</th><th>Requested nightly price</th></tr></thead><tbody>${proposal.items.map((item) => `<tr><th>${item.room_key === 'upper' ? 'Upper Floor Apartment' : 'Ground Floor Apartment'}</th><td>${escapeHtml(item.guest_count)}</td><td>${escapeHtml(item.minimum_nights)}+</td><td>${escapeHtml(formatMoney(item.before_price, item.currency))} → <strong>${escapeHtml(formatMoney(item.requested_price, item.currency))}</strong></td></tr>`).join('')}</tbody></table></div><div class="hotel-workspace-panel-actions">${historical ? '<p>No longer actionable under the current reviewed pricing contract. Start a new review using current prices.</p>' : `<button class="${stale ? 'btn-secondary' : 'btn-primary'}" type="button" data-reviewed-pricing-action="accept" data-reviewed-pricing-proposal-id="${escapeAttr(proposal.id)}" ${stale ? 'disabled aria-disabled="true" title="Reject this stale proposal and start a fresh review"' : ''}>Review Accept</button><button class="btn-secondary" type="button" data-reviewed-pricing-action="reject" data-reviewed-pricing-proposal-id="${escapeAttr(proposal.id)}">Review Reject</button>`}</div><details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary><code>${escapeHtml(proposal.id)}</code>${proposal.partner_id ? `<code>${escapeHtml(proposal.partner_id)}</code>` : ''}${proposal.assignment_id ? `<code>${escapeHtml(proposal.assignment_id)}</code>` : ''}<span>Version ${escapeHtml(proposal.version)} · expires ${escapeHtml(proposal.expires_at)}</span></details></article>`;
  }

  function renderSevenArchesReviewedPricingPanel() {
    if (state.workspace?.property?.id !== Core.SEVEN_ARCHES_PROPERTY_ID) return '';
    if (state.reviewedPricingLoading) return '<section class="hotel-workspace-card hotel-reviewed-pricing-control"><span class="hotel-workspace-spinner" aria-hidden="true"></span> Loading reviewed independent pricing…</section>';
    if (state.reviewedPricingError || !state.reviewedPricingControl) {
      if (state.reviewedPricingError?.classification === 'FUTURE_STAGE_NOT_INSTALLED') {
        return '<section class="hotel-workspace-card hotel-reviewed-pricing-control"><span class="hotel-workspace-eyebrow">Independent Room pricing</span><h4>Reviewed pricing control unavailable</h4><p>Independent reviewed Room pricing becomes available after the 114415 stage.</p><span class="hotel-workspace-status hotel-workspace-status--warning">FUTURE STAGE</span></section>';
      }
      return `<section class="hotel-workspace-card hotel-property-empty--error hotel-reviewed-pricing-control"><span class="hotel-workspace-eyebrow">Independent Room pricing</span><h4>Reviewed pricing control unavailable</h4><p>${escapeHtml(state.reviewedPricingError?.userMessage || state.reviewedPricingError?.message || 'The reviewed pricing control could not be loaded.')}</p><button class="btn-secondary" type="button" data-retry-reviewed-pricing>Retry secure load</button></section>`;
    }
    const control = state.reviewedPricingControl;
    const proposals = Core.asArray(control.proposals);
    const publishedHistory = isPublishedPilot(state.workspace?.property);
    const actionable = publishedHistory ? proposals.filter(proposal => proposal.fresh === true) : proposals;
    const staleProposals = publishedHistory ? proposals.filter(proposal => proposal.fresh !== true) : [];
    const pricingEditorReady = !state.pricingControlLoading && !state.pricingControlError
      && sevenArchesReviewedPricingTierRows().length === 54;
    return `<section class="hotel-workspace-card hotel-reviewed-pricing-control"><div class="hotel-workspace-card-heading"><div><span class="hotel-workspace-eyebrow">Reviewed independent Room pricing</span><h4>Upper and Ground pricing changes</h4><p>Partner proposals and Admin-initiated changes use the same server planner. Only explicitly selected tiers change; commission and payment policy remain protected.</p></div><div class="hotel-workspace-panel-actions">${publishedHistory ? '<button class="btn-secondary" type="button" data-refresh-reviewed-pricing>Refresh prices</button>' : ''}<button class="btn-primary" type="button" data-start-reviewed-pricing ${pricingEditorReady ? '' : 'disabled aria-disabled="true" aria-describedby="hotelReviewedPricingBlocked"'}>Start Admin pricing Review</button></div></div>${pricingEditorReady ? '' : '<p id="hotelReviewedPricingBlocked" role="status" class="hotel-workspace-safety-note">The exact current 54-tier price snapshot is not verified. Refresh prices or Retry secure load before starting a new Review.</p>'}<dl class="hotel-reviewed-pricing-summary"><div><dt>${publishedHistory ? 'Ready for review' : 'Pending proposals'}</dt><dd>${actionable.length}</dd></div><div><dt>Receipt chain</dt><dd>${control.current_state.receipt_count}</dd></div><div><dt>Parity</dt><dd>${control.current_state.oracle.core_case_count} / ${control.current_state.oracle.core_mismatch_count} mismatches</dd></div><div><dt>Commission</dt><dd>${escapeHtml(formatMoney(control.commission_policy.amount, control.commission_policy.currency))} per allocated Room/night</dd></div></dl>${actionable.length ? `<div class="hotel-reviewed-pricing-proposals">${actionable.map(sevenArchesReviewedPricingProposalMarkup).join('')}</div>` : '<div class="hotel-property-empty"><p>No Partner or Admin pricing proposal is awaiting review.</p></div>'}${staleProposals.length ? `<details class="hotel-workspace-card" data-stale-pricing-proposals><summary>Previous proposals (${staleProposals.length}) — history only</summary><div class="hotel-reviewed-pricing-proposals">${staleProposals.map(sevenArchesReviewedPricingProposalMarkup).join('')}</div></details>` : ''}<p class="hotel-workspace-safety-note">The generic ADMIN-C editor remains locked for this protected Hotel. This dedicated flow sends exact independent schedule-tier identities to the reviewed server contract for the current architecture.</p></section>`;
  }

  async function refreshSevenArchesReviewedPricing() {
    if (state.workspace?.property?.id !== Core.SEVEN_ARCHES_PROPERTY_ID
        || state.reviewedPricingLoading) return;
    const hotelId = state.workspace.property.id;
    state.reviewedPricingLoading = true;
    state.reviewedPricingError = null;
    if (state.activeTab === 'pricing') renderActivePanel();
    try {
      state.reviewedPricingControl = await Repository.getSevenArchesReviewedPricing(hotelId);
    } catch (error) {
      state.reviewedPricingError = error;
    } finally {
      state.reviewedPricingLoading = false;
      if (state.workspace?.property?.id === hotelId && state.activeTab === 'pricing') renderActivePanel();
    }
  }

  function openSevenArchesReviewedPricingFinalReview(preview, opener) {
    const plan = preview.reviewed_plan;
    const correlationId = Core.newUuid();
    const idempotencyKey = Core.newUuid();
    const accepting = plan.action === 'accept';
    openPricingModal({
      title: accepting ? 'Review independent Room price changes' : 'Review proposal rejection',
      className: 'hotel-workspace-modal--wide hotel-workspace-modal--review',
      body: `<section class="hotel-review-summary"><p>${accepting ? 'The server derived every customer, commission and Partner-net impact from the exact current topology.' : 'Rejection is terminal for this proposal and performs no pricing mutation.'}</p><dl><div><dt>Initiator</dt><dd>${escapeHtml(plan.initiator_type)}</dd></div><div><dt>Action</dt><dd>${escapeHtml(plan.action)}</dd></div><div><dt>Changed tiers</dt><dd>${accepting ? plan.canonical_items.length : 0}</dd></div><div><dt>Proposal fresh</dt><dd>${preview.proposal_fresh ? 'Yes' : 'No'}</dd></div></dl></section><p class="hotel-workspace-safety-note"><strong>Partner reason:</strong> ${escapeHtml(plan.proposal_reason)}<br/><strong>Admin reason:</strong> ${escapeHtml(plan.admin_reason)}</p>${sevenArchesCommercialImpactsMarkup(preview.commercial_impacts)}<details class="hotel-review-diagnostics"><summary>Exact reviewed lineage</summary><code>${escapeHtml(plan.proposal_id)}</code><code>${escapeHtml(plan.review_id)}</code><code>${escapeHtml(plan.plan_fingerprint)}</code><span>Expires ${escapeHtml(plan.expires_at)}</span></details>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Back</button><button class="btn-primary" type="button" data-apply-reviewed-pricing>Apply exact server Review</button>',
      onReady(overlay) {
        overlay.querySelector('[data-apply-reviewed-pricing]')?.addEventListener('click', async (event) => {
          const button = event.currentTarget;
          button.disabled = true;
          button.textContent = 'Saving…';
          setModalSaving(overlay, true);
          try {
            const result = await Repository.applySevenArchesReviewedPricing(
              plan, correlationId, idempotencyKey,
            );
            state.reviewedPricingControl = result.control;
            state.reviewedPricingError = null;
            state.pricingControl = result.pricing_control;
            state.pricingControlError = null;
            syncWorkspacePricing(result.pricing_control);
            closeModal({ restoreFocus: false, skipCleanup: true, force: true });
            renderWorkspace();
            void loadPropertyList().catch(() => {});
            toast(accepting
              ? `Reviewed pricing applied with receipt #${result.receipt_sequence}.`
              : 'Reviewed pricing proposal rejected; live prices are unchanged.', 'success');
          } catch (error) {
            setModalSaving(overlay, false);
            closeModal({ restoreFocus: false, skipCleanup: true, force: true });
            await Promise.all([refreshSevenArchesReviewedPricing(), refreshPricingControl()]);
            toast(error.userMessage || error.message, error?.isAmbiguousOutcome || error?.isStale ? 'warning' : 'error');
          }
        });
      },
    });
    state.lastFocused = opener || state.lastFocused;
  }

  // A conflict invalidates the displayed snapshot. Refresh only on explicit
  // request; never replay a Review or Apply using old prices or identities.
  function offerReviewedPricingConflictRefresh(overlay, submit, feedback) {
    submit.disabled = true;
    const message = 'Pricing changed or the review expired. No Apply was called. Refresh current pricing before starting a new review.';
    if (feedback) feedback.textContent = message;
    else {
      const notice = document.createElement('p');
      notice.setAttribute('role', 'alert');
      notice.textContent = message;
      overlay.querySelector('form')?.append(notice);
    }
    if (!overlay.querySelector('[data-refresh-pricing-conflict]')) {
      const refresh = document.createElement('button');
      refresh.type = 'button';
      refresh.className = 'btn-secondary';
      refresh.dataset.refreshPricingConflict = '';
      refresh.textContent = 'Close and refresh prices';
      submit.before(refresh);
      refresh.addEventListener('click', () => {
        if (!overlay.isConnected) return;
        closeModal({ restoreFocus: false, skipCleanup: true, force: true });
        void Promise.all([refreshSevenArchesReviewedPricing(), refreshPricingControl()]);
      });
    }
  }

  function openSevenArchesReviewedPricingProposalAction(proposalId, action, opener) {
    const control = state.reviewedPricingControl;
    const proposal = Core.asArray(control?.proposals).find((row) => row.id === proposalId);
    if (!proposal || !['accept', 'reject'].includes(action) || (proposal.fresh !== true && (action === 'accept' || isPublishedPilot(state.workspace?.property)))) {
      toast('This proposal is no longer actionable. Refresh current pricing and prepare a fresh review.', 'warning');
      return;
    }
    openPricingModal({
      title: action === 'accept' ? 'Prepare proposal acceptance' : 'Prepare proposal rejection',
      body: `<form id="sevenArchesReviewedPricingReasonForm" class="hotel-workspace-form"><p>${action === 'accept' ? 'The server will recalculate every customer, commission and Partner-net impact before Save.' : 'Reject records a terminal decision without mutating live prices.'}</p><label class="admin-form-field"><span>Admin review reason</span><textarea name="reason" minlength="3" maxlength="500" rows="3" required></textarea><small>Required, trimmed Admin audit reason.</small></label></form>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="sevenArchesReviewedPricingReasonForm">Build server Review</button>',
      onReady(overlay) {
        const form = overlay.querySelector('#sevenArchesReviewedPricingReasonForm');
        form?.addEventListener('submit', async (event) => {
          event.preventDefault();
          const submit = overlay.querySelector('button[form="sevenArchesReviewedPricingReasonForm"]');
          if (submit.disabled) return;
          submit.disabled = true;
          try {
            const preview = await Repository.previewSevenArchesReviewedPricing({
              contract_version: Core.SEVEN_ARCHES_REVIEWED_PRICING_ADMIN_REQUEST_CONTRACT,
              hotel_id: Core.SEVEN_ARCHES_PROPERTY_ID,
              proposal_id: proposal.id,
              proposal_version: proposal.version,
              action,
              reason: String(new FormData(form).get('reason') || '').trim(),
            }, control);
            closeModal({ restoreFocus: false, skipCleanup: true, force: true });
            openSevenArchesReviewedPricingFinalReview(preview, opener);
          } catch (error) {
            if (isPublishedPilot(state.workspace?.property) && error?.isStale === true) {
              offerReviewedPricingConflictRefresh(overlay, submit);
              return;
            }
            submit.disabled = false;
            toast(error.userMessage || error.message, error?.isStale ? 'warning' : 'error');
          }
        });
      },
    });
  }

  function openSevenArchesReviewedPricingEditor(opener) {
    const rows = sevenArchesReviewedPricingTierRows();
    if (rows.length !== 54) {
      toast('The exact 54-row independent pricing topology is unavailable. Refresh before preparing a Review.', 'error');
      return;
    }
    openPricingModal({
      title: 'Start Admin independent pricing Review',
      className: 'hotel-workspace-modal--wide hotel-reviewed-pricing-editor-modal',
      body: `<form id="sevenArchesReviewedPricingAdminForm" class="hotel-workspace-form"><p class="hotel-workspace-safety-note">1. Select the prices you want to edit. 2. Enter a different amount in New nightly price. 3. Enter a reason and build the Review. Only selected, changed prices are sent. Review and Save remain separate.</p><label class="admin-form-field"><span>Reason</span><textarea name="reason" minlength="3" maxlength="500" rows="3" required></textarea></label>${[["upper","Upper Floor Apartment"],["ground","Ground Floor Apartment"]].map(([roomKey,label]) => `<section class="hotel-workspace-card" data-reviewed-pricing-room="${roomKey}"><div class="hotel-workspace-card-heading"><h4>${escapeHtml(label)}</h4><div class="hotel-workspace-panel-actions"><button type="button" class="btn-secondary" data-reviewed-room-select="${roomKey}">Select room</button><button type="button" class="btn-secondary" data-reviewed-room-clear="${roomKey}">Clear room</button></div></div><div class="hotel-review-table-wrap"><table class="hotel-review-table hotel-reviewed-pricing-tier-editor" aria-label="${escapeAttr(label)}"><thead><tr><th>Change</th><th>Guests</th><th>Minimum nights</th><th>Current</th><th>New nightly price</th></tr></thead><tbody>${rows.filter(row => row.room_key === roomKey).map((row) => `<tr data-reviewed-pricing-tier="${escapeAttr(row.schedule_tier_id)}" data-room-key="${escapeAttr(row.room_key)}" data-room-type-id="${escapeAttr(row.room_type_id)}" data-room-rate-id="${escapeAttr(row.room_rate_id)}" data-schedule-id="${escapeAttr(row.pricing_schedule_id)}" data-guest-count="${escapeAttr(row.guest_count)}" data-minimum-nights="${escapeAttr(row.minimum_nights)}" data-currency="${escapeAttr(row.currency)}" data-before-price="${escapeAttr(row.before_price)}"><td><input type="checkbox" data-reviewed-pricing-select aria-label="Change ${escapeAttr(row.label)}, ${escapeAttr(row.guest_count)} guests, ${escapeAttr(row.minimum_nights)} nights" /></td><td>${escapeHtml(row.guest_count)}</td><td>${escapeHtml(row.minimum_nights)}+</td><td>${escapeHtml(formatMoney(row.before_price, row.currency))}</td><td><input type="number" min="10" max="9999999999.99" step="0.01" value="${escapeAttr(row.before_price)}" data-reviewed-pricing-price disabled /></td></tr>`).join('')}</tbody></table></div></section>`).join('')}</form>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="sevenArchesReviewedPricingAdminForm" disabled>Build server Review</button>',
      onReady(overlay) {
        const form = overlay.querySelector('#sevenArchesReviewedPricingAdminForm');
        const tierRows = Array.from(form.querySelectorAll('[data-reviewed-pricing-tier]'));
        const submit = overlay.querySelector('button[form="sevenArchesReviewedPricingAdminForm"]');
        form.querySelector('[data-reviewed-pricing-room]').insertAdjacentHTML('beforebegin', `
          <div class="hotel-workspace-panel-actions" role="group" aria-label="${pricingUiAttr('Change')}">
            <button type="button" class="btn-secondary" data-reviewed-room-jump="upper">Upper Floor</button>
            <button type="button" class="btn-secondary" data-reviewed-room-jump="ground">Ground Floor</button>
            <button type="button" class="btn-secondary" data-reviewed-pricing-select-all>${pricingUiHtml('Select all')}</button>
            <button type="button" class="btn-secondary" data-reviewed-pricing-clear-all>${pricingUiHtml('Clear all')}</button>
            <button type="button" class="btn-secondary" data-reviewed-pricing-select-changed>${pricingUiHtml('Select changed')}</button>
          </div>
          <p data-reviewed-pricing-counts aria-live="polite"></p>
          <p>${pricingUiHtml('Only changed selected prices will be sent for Review.')}</p>
          <p id="sevenArchesReviewedPricingEditorFeedback" data-reviewed-pricing-feedback role="status" aria-live="polite" aria-atomic="true"></p>`);
        const feedback = form.querySelector('[data-reviewed-pricing-feedback]');
        submit.setAttribute('aria-describedby', feedback.id);
        let buildInFlight = false;
        let reviewNeedsRefresh = false;
        // Use the editor's Number normalization, never rounding a changed price
        // into a valid one. Core and the server still validate the exact items.
        const priceInput = (row) => row.querySelector('[data-reviewed-pricing-price]');
        const isChanged = (row) => Number(priceInput(row).value) !== Number(row.dataset.beforePrice);
        const isSelected = (row) => row.querySelector('[data-reviewed-pricing-select]').checked;
        const editorState = () => {
          const selected = tierRows.filter(isSelected);
          const changed = selected.filter(isChanged);
          const reason = String(new FormData(form).get('reason') || '').trim();
          let message = '';
          if (reason.length < 3 || reason.length > 500 || /[\u0000-\u001f\u007f-\u009f]/u.test(reason)) {
            message = 'Enter a reason of 3–500 characters on one line.';
          } else if (!selected.length) {
            message = 'Select at least one price.';
          } else if (selected.some((row) => !priceInput(row).value || !priceInput(row).validity.valid
            || !Core.isExactMoney(Number(priceInput(row).value), 10))) {
            message = 'Enter valid selected prices from EUR 10 to EUR 9999999999.99, with at most two decimal places.';
          } else if (!changed.length) {
            message = 'Change at least one selected price before building the Review.';
          }
          return { selected, changed, reason, message };
        };
        const showState = () => {
          const current = editorState();
          form.querySelector('[data-reviewed-pricing-counts]').textContent = [
            pricingUiText('{count} rows', { count: tierRows.length }),
            pricingUiText('{count} selected', { count: current.selected.length }),
            pricingUiText('{count} changed', { count: tierRows.filter(isChanged).length }),
          ].join(' · ');
          submit.disabled = buildInFlight || reviewNeedsRefresh || Boolean(current.message);
          if (reviewNeedsRefresh) return current;
          feedback.textContent = pricingUiText(buildInFlight ? 'Building the Review…'
            : current.message || 'Only changed selected prices will be sent for Review.');
          return current;
        };
        tierRows.forEach((row) => {
          priceInput(row).required = true;
          row.querySelector('[data-reviewed-pricing-select]').addEventListener('change', () => {
            priceInput(row).disabled = !isSelected(row);
          });
        });
        for (const [selector, predicate] of [
          ['[data-reviewed-pricing-select-all]', () => true],
          ['[data-reviewed-pricing-clear-all]', () => false],
          ['[data-reviewed-pricing-select-changed]', isChanged],
        ]) {
          form.querySelector(selector).addEventListener('click', () => {
            tierRows.forEach((row) => {
              row.querySelector('[data-reviewed-pricing-select]').checked = predicate(row);
              priceInput(row).disabled = !isSelected(row);
            });
            showState();
          });
        }
        form.querySelectorAll('[data-reviewed-room-select],[data-reviewed-room-clear]').forEach(button => {
          button.addEventListener('click', () => {
            const selected = button.hasAttribute('data-reviewed-room-select');
            const room = selected ? button.dataset.reviewedRoomSelect : button.dataset.reviewedRoomClear;
            tierRows.filter(row => row.dataset.roomKey === room).forEach(row => {
              row.querySelector('[data-reviewed-pricing-select]').checked = selected;
              priceInput(row).disabled = !selected;
            });
            showState();
          });
        });
        form.querySelectorAll('[data-reviewed-room-jump]').forEach(button => {
          button.addEventListener('click', () => {
            const section = form.querySelector(`[data-reviewed-pricing-room="${button.dataset.reviewedRoomJump}"]`);
            section?.scrollIntoView?.({ block: 'start' });
            section?.querySelector('button')?.focus({ preventScroll: true });
          });
        });
        form.addEventListener('input', showState);
        form.addEventListener('change', showState);
        // Native invalid inputs can prevent submit entirely: still explain the
        // gate inside this modal, not only in a toast behind it.
        form.addEventListener('invalid', showState, true);
        showState();
        form?.addEventListener('submit', async (event) => {
          event.preventDefault();
          if (buildInFlight || reviewNeedsRefresh) return;
          const current = showState();
          if (current.message) return;
          buildInFlight = true;
          submit.disabled = true;
          showState();
          try {
            // 114415 rejects unchanged_item: bulk selection is not a full
            // snapshot submission and cannot add unchanged tiers to the plan.
            const items = current.changed.map((row) => ({
              hotel_id: Core.SEVEN_ARCHES_PROPERTY_ID,
              room_type_id: row.dataset.roomTypeId,
              room_rate_id: row.dataset.roomRateId,
              pricing_schedule_id: row.dataset.scheduleId,
              schedule_tier_id: row.dataset.reviewedPricingTier,
              guest_count: Number(row.dataset.guestCount),
              minimum_nights: Number(row.dataset.minimumNights),
              currency: row.dataset.currency,
              before_price: Number(row.dataset.beforePrice),
              requested_price: Number(row.querySelector('[data-reviewed-pricing-price]')?.value),
            }));
            const preview = await Repository.previewSevenArchesReviewedPricing({
              contract_version: Core.SEVEN_ARCHES_REVIEWED_PRICING_ADMIN_REQUEST_CONTRACT,
              hotel_id: Core.SEVEN_ARCHES_PROPERTY_ID,
              action: 'accept',
              reason: current.reason,
              items,
            }, state.reviewedPricingControl);
            closeModal({ restoreFocus: false, skipCleanup: true, force: true });
            openSevenArchesReviewedPricingFinalReview(preview, opener);
          } catch (error) {
            buildInFlight = false;
            if (isPublishedPilot(state.workspace?.property) && error?.isStale === true) {
              reviewNeedsRefresh = true;
              offerReviewedPricingConflictRefresh(overlay, submit, feedback);
              return;
            }
            showState();
            // This editor owns its feedback; no newer Repository patch is
            // required. Unknown/transport outcomes must not imply no Review
            // was stored or reveal a raw exception behind the modal.
            const message = error?.isDefinitiveFailure === true
              ? error.userMessage || 'The server rejected this Review. No Apply was called. Check your access and reload pricing before preparing another Review.'
              : 'The Review response could not be confirmed. No Apply was called and nothing was retried. Check the request status before preparing another Review; the server may have stored it.';
            feedback.textContent = pricingUiText(message);
            toast(pricingUiText(message), error?.isStale ? 'warning' : 'error');
          }
        });
      },
    });
    state.lastFocused = opener || state.lastFocused;
  }

  async function refreshPricingControl() {
    if (!state.workspace || state.pricingControlLoading) return;
    const hotelId = state.workspace.property.id;
    state.pricingControlLoading = true;
    state.pricingControlError = null;
    if (state.activeTab === 'pricing') renderActivePanel();
    try {
      const control = await Repository.getPricingControl(hotelId);
      if (!state.workspace || state.workspace.property.id !== hotelId) return;
      state.pricingControl = control;
    } catch (error) {
      state.pricingControlError = error;
    } finally {
      state.pricingControlLoading = false;
      if (state.workspace?.property.id === hotelId && state.activeTab === 'pricing') renderActivePanel();
    }
  }

  function renderPricingPanel(panel) {
    const lifecycleMarkup = `${sevenArchesPricingActivationCardMarkup()}
      ${pricingPromotionCardMarkup()}
      ${renderSevenArchesReviewedPricingPanel()}`;
    if (state.pricingControlLoading) {
      panel.innerHTML = `${workspacePanelHeader('Rates & Pricing', 'Loading the exact server pricing snapshot…')}${lifecycleMarkup}<div class="hotel-property-empty"><span class="hotel-workspace-spinner" aria-hidden="true"></span> Loading pricing control…</div>`;
      localizePricingUi(panel);
      bindPricingPanel(panel);
      return;
    }
    if (state.pricingControlError || !state.pricingControl) {
      panel.innerHTML = `${workspacePanelHeader('Rates & Pricing', 'Pricing fails closed without the dedicated reviewed control plane.')}${lifecycleMarkup}<section class="hotel-workspace-card hotel-property-empty--error"><h4>Pricing control unavailable</h4><p>${escapeHtml(state.pricingControlError?.userMessage || state.pricingControlError?.message || 'Deploy and verify the ADMIN-C pricing foundation before editing normalized prices.')}</p><button class="btn-secondary" type="button" data-retry-pricing-control>Retry secure load</button></section>`;
      localizePricingUi(panel);
      bindPricingPanel(panel);
      panel.querySelector('[data-retry-pricing-control]')?.addEventListener('click', () => void refreshPricingControl());
      return;
    }
    const control = state.pricingControl;
    const flagsCompatible = !!control.capability_lifecycle || Core.hotelLifecycleFeatureFlagsAreCompatible(control.feature_flags);
    const flagStatus = control.capability_lifecycle ? `PUBLIC BOOKING OFF · ROOMS ${control.feature_flags.hotel_rooms_v2_enabled ? 'ON' : 'OFF'} · STRIPE CAPABILITY ${control.feature_flags.hotel_stripe_connect_enabled ? 'ON' : 'OFF'}` : flagsCompatible
      ? `PUBLIC FLAGS OFF · EXTERNAL SYNC ${control.feature_flags.hotel_external_sync_enabled ? 'ON' : 'OFF'}`
      : 'FLAGS DRIFT';
    const architecture = String(control.property.architecture_version || 'unknown');
    const legacyArchitecture = architecture === 'legacy';
    const mutationsLocked = pricingHotelMutationLocked(control);
    const publishedPilot = isPublishedPilot(state.workspace.property);
    const sellingSchedules = publishedPilot ? control.pricing_schedules.filter(schedule => schedule.linked_room_rate_ids.some(id => control.room_rates.some(rate => rate.id === id && rate.is_active === true))) : control.pricing_schedules;
    const referenceSchedules = publishedPilot ? control.pricing_schedules.filter(schedule => !sellingSchedules.includes(schedule)) : [];
    const headerActions = `<div class="hotel-workspace-panel-actions"><button class="btn-secondary" type="button" data-preview-pricing>Preview stay</button>${mutationsLocked ? '' : '<button class="btn-secondary" type="button" data-add-pricing-schedule>+ Schedule</button><button class="btn-primary" type="button" data-add-pricing-plan>+ Rate Plan</button>'}</div>`;
    panel.innerHTML = `${workspacePanelHeader('Rates & Pricing', 'Configure Rate Plans, Room products, occupancy / LOS schedules, seasonal prices, exact dates and allocation. The server remains authoritative.', headerActions)}
      ${publishedPilot ? `<section class="hotel-pricing-safety-banner"><div><span class="hotel-workspace-eyebrow">Published pricing authority</span><h4>Rooms V2 prices are authoritative</h4><p>Reviewed independent apartment schedules are used by the live booking engine. Existing booking receipts remain immutable. Review and Save are required for changes.</p></div><div><span class="hotel-workspace-status hotel-workspace-status--${state.bookingRuntime && (state.bookingRuntime.request_enabled || state.bookingRuntime.auto_enabled || state.bookingRuntime.paid_enabled) ? 'success' : 'warning'}">${state.bookingRuntime ? 'Scoped booking routes verified' : 'Runtime unverified'}</span></div></section>` : `<section class="hotel-pricing-safety-banner"><div><span class="hotel-workspace-eyebrow">Shadow pricing safety</span><h4>${pricingUiHtml(legacyArchitecture ? 'Legacy public pricing remains authoritative' : 'Rooms V2 property remains inert and unpublished')}</h4><p>Every change below stays inside the normalized shadow graph. Public Hotels V2 remains OFF and no existing booking, payment, commission, coupon or referral is changed.</p><small>${pricingUiHtml('Property booking mode: {mode}. A Rate Plan override is explicit and server-validated.', { mode: bookingModeLabel(control.property.booking_mode) })}</small></div><div><span class="hotel-workspace-status hotel-workspace-status--${flagsCompatible ? 'success' : 'danger'}">${pricingUiHtml(flagStatus)}</span><span class="hotel-workspace-status hotel-workspace-status--success">${escapeHtml(architecture.replaceAll('_', ' ').toUpperCase())} · INERT</span></div></section>`}
      ${mutationsLocked ? '<section class="hotel-workspace-card hotel-pricing-activation-blockers"><span class="hotel-workspace-eyebrow">Protected 7 Arches boundary</span><h4>The generic ADMIN-C pricing editor remains read-only</h4><p>Use the dedicated reviewed independent Room pricing control below. It is the only Admin path allowed to evolve the protected Upper/Ground schedule tiers while preserving topology, parity, commission, payment and receipt lineage.</p></section>' : ''}
      ${lifecycleMarkup}
      ${pricingPropertyDefaultMarkup(control)}
      <nav class="hotel-pricing-jump-nav" aria-label="Rates and pricing sections"><a href="#hotelPricingProducts">Products</a><a href="#hotelPricingSchedules">Schedules</a><a href="#hotelPricingPlans">Rate Plans</a><a href="#hotelPricingRules">Calendar prices</a><a href="#hotelPricingAllocation">Allocation</a><a href="#hotelPricingActivity">Activity</a></nav>
      <section id="hotelPricingProducts" class="hotel-pricing-section"><div class="hotel-workspace-section-title"><div><h4>Room Rate products</h4><p>The highlighted source is the price actually used. A linked schedule always outranks independent tiers; active independent tiers outrank the stored base rate.</p></div><span>${control.room_rates.length}</span></div><div class="hotel-pricing-product-grid">${control.room_rates.length ? control.room_rates.map(pricingSourceCardMarkup).join('') : renderEmptyState('No Room Rate products', 'Create a Rate Plan, then connect it to an exact Room Type.')}</div>${mutationsLocked ? '' : '<button class="btn-secondary" type="button" data-add-pricing-product>+ Room Rate product</button>'}</section>
      <section id="hotelPricingSchedules" class="hotel-pricing-section"><div class="hotel-workspace-section-title"><div><h4>${publishedPilot ? 'Current linked Room prices' : 'Reusable pricing schedules'}</h4><p>${publishedPilot ? 'Prices linked to active Room products. To change them, use Start Admin pricing Review.' : 'Shared schedules disclose every affected Room product before Save. Independent schedules can link to one product only.'}</p></div><span>${sellingSchedules.length}</span></div><div class="hotel-pricing-schedule-grid">${sellingSchedules.length ? sellingSchedules.map(pricingScheduleCardMarkup).join('') : renderEmptyState('No reusable schedule', 'Create a draft occupancy / length-of-stay schedule or use independent product tiers.')}</div>${referenceSchedules.length ? `<details class="hotel-workspace-card" data-historical-pricing-schedules><summary>Historical and unlinked schedules (${referenceSchedules.length})</summary><p>Reference only — not linked to active Room products.</p><div class="hotel-pricing-schedule-grid">${referenceSchedules.map(pricingScheduleCardMarkup).join('')}</div></details>` : ''}</section>
      <section id="hotelPricingPlans" class="hotel-pricing-section"><div class="hotel-workspace-section-title"><div><h4>Rate Plans</h4><p>Names, inclusions, cancellation policy and booking-mode behavior are reviewed here.</p></div><span>${control.rate_plans.length}</span></div><div class="hotel-rate-plan-list">${control.rate_plans.length ? control.rate_plans.map(pricingRatePlanCardMarkup).join('') : renderEmptyState('No Rate Plans', 'Create an inactive draft before connecting Room products.')}</div></section>
      <section id="hotelPricingRules" class="hotel-pricing-section"><div class="hotel-workspace-section-title"><div><h4>Seasonal, weekday and exact-date prices</h4><p>Pricing edits live here. Calendar keeps only operational inventory and closure controls.</p></div>${mutationsLocked ? '' : '<div class="hotel-workspace-panel-actions"><button class="btn-secondary" type="button" data-add-exact-price>+ Exact date</button><button class="btn-secondary" type="button" data-add-pricing-rule>+ Range rule</button></div>'}</div><div class="hotel-pricing-rule-columns"><div><h5>Seasonal / weekday rules</h5>${control.rate_rules.length ? control.rate_rules.map(pricingRuleCardMarkup).join('') : renderEmptyState('No range rules', 'Add a date range, weekdays and selling price.')}</div><div><h5>Exact-date prices</h5>${control.exact_date_prices.length ? control.exact_date_prices.map(pricingExactDateCardMarkup).join('') : renderEmptyState('No exact-date price', 'Use exact dates for reviewed selling-price and stay overrides.')}</div></div></section>
      <section id="hotelPricingAllocation" class="hotel-pricing-section"><div class="hotel-workspace-section-title"><div><h4>Guest allocation</h4><p>Physical occupancy and pricing occupancy remain explicit and separate for multi-room bookings.</p></div><span>${control.allocation_rules.length}</span></div><div class="hotel-pricing-allocation-grid">${control.allocation_rules.length ? control.allocation_rules.map(pricingAllocationCardMarkup).join('') : renderEmptyState('No allocation rules', 'Create draft rules before activation and preview.')}</div>${mutationsLocked ? '' : '<button class="btn-secondary" type="button" data-add-allocation-rule>+ Allocation rule</button>'}</section>
      <section id="hotelPricingActivity" class="hotel-pricing-section"><div class="hotel-workspace-section-title"><div><h4>Recent pricing activity</h4><p>Reviewed pricing actions only. Technical identities stay inside diagnostics.</p></div><span>${control.recent_activity.length}</span></div>${control.recent_activity.length ? `<ol class="hotel-pricing-activity-list">${control.recent_activity.map(pricingActivityMarkup).join('')}</ol>` : renderEmptyState('No pricing activity yet', 'The first reviewed pricing mutation will appear here.')}</section>`;
    if (publishedPilot) {
      const schedules = panel.querySelector('#hotelPricingSchedules');
      const products = panel.querySelector('#hotelPricingProducts');
      const review = panel.querySelector('.hotel-reviewed-pricing-control');
      const safety = panel.querySelector('.hotel-pricing-activation-blockers');
      const jumpNav = panel.querySelector('.hotel-pricing-jump-nav');
      if (review && schedules) review.after(schedules);
      if (products) {
        const advanced = document.createElement('details');
        advanced.className = 'hotel-workspace-card hotel-published-pricing-advanced';
        advanced.id = 'hotelPublishedPricingAdvanced';
        const summary = document.createElement('summary');
        summary.textContent = 'Advanced pricing configuration & audit';
        products.before(advanced);
        advanced.append(summary);
        if (state.pricingSelection.room_rate_id || ['#hotelPricingProducts', '#hotelPricingPlans', '#hotelPricingRules', '#hotelPricingAllocation', '#hotelPricingActivity'].includes(root.location?.hash)) advanced.open = true;
        if (safety) advanced.append(safety);
        if (jumpNav) advanced.append(jumpNav);
        for (const id of ['hotelPricingProducts', 'hotelPricingPlans', 'hotelPricingRules', 'hotelPricingAllocation', 'hotelPricingActivity']) {
          const section = panel.querySelector('#' + id);
          if (section) advanced.append(section);
        }
      }
      const activity = panel.querySelector('#hotelPricingActivity');
      if (activity) {
        const details = document.createElement('details');
        details.className = 'hotel-workspace-card';
        details.id = 'hotelPricingActivityDetails';
        const summary = document.createElement('summary');
        summary.textContent = 'Recent pricing activity (' + control.recent_activity.length + ')';
        activity.before(details);
        details.append(summary, activity);
        if (root.location?.hash === '#hotelPricingActivity') details.open = true;
        panel.querySelector('a[href="#hotelPricingActivity"]')?.addEventListener('click', () => { details.open = true; });
      }
    }
    localizePricingUi(panel);
    bindPricingPanel(panel);
  }

  function bindPricingPanel(panel) {
    panel.querySelector('[data-retry-reviewed-pricing]')?.addEventListener('click', () => void refreshSevenArchesReviewedPricing());
    panel.querySelector('[data-refresh-reviewed-pricing]')?.addEventListener('click', () => void Promise.all([refreshSevenArchesReviewedPricing(), refreshPricingControl()]));
    panel.querySelector('[data-start-reviewed-pricing]')?.addEventListener('click', (event) => openSevenArchesReviewedPricingEditor(event.currentTarget));
    panel.querySelectorAll('[data-reviewed-pricing-action]').forEach((button) => {
      button.addEventListener('click', () => openSevenArchesReviewedPricingProposalAction(
        button.dataset.reviewedPricingProposalId, button.dataset.reviewedPricingAction, button,
      ));
    });
    panel.querySelector('[data-open-seven-arches-pricing-activation]')?.addEventListener('click', (event) => openSevenArchesPricingActivation(event.currentTarget));
    panel.querySelector('[data-preview-pricing]')?.addEventListener('click', openPricingPreview);
    panel.querySelector('[data-add-pricing-plan]')?.addEventListener('click', () => openPricingPlanEditor());
    panel.querySelector('[data-add-pricing-product]')?.addEventListener('click', () => openPricingProductEditor());
    panel.querySelector('[data-add-pricing-schedule]')?.addEventListener('click', () => openPricingScheduleEditor());
    panel.querySelector('[data-add-pricing-rule]')?.addEventListener('click', () => openPricingRuleEditor());
    panel.querySelector('[data-add-exact-price]')?.addEventListener('click', () => openExactDatePriceEditor());
    panel.querySelector('[data-add-allocation-rule]')?.addEventListener('click', () => openPricingAllocationEditor());
    panel.querySelector('[data-edit-property-pricing-default]')?.addEventListener('click', openPropertyPricingDefaultEditor);
    panel.querySelectorAll('[data-edit-pricing-plan]').forEach((button) => button.addEventListener('click', () => openPricingPlanEditor(button.dataset.editPricingPlan)));
    panel.querySelectorAll('[data-duplicate-pricing-plan]').forEach((button) => button.addEventListener('click', () => duplicatePricingPlan(button.dataset.duplicatePricingPlan)));
    panel.querySelectorAll('[data-edit-pricing-product]').forEach((button) => button.addEventListener('click', () => openPricingProductEditor(button.dataset.editPricingProduct)));
    panel.querySelectorAll('[data-duplicate-pricing-product]').forEach((button) => button.addEventListener('click', () => duplicatePricingProduct(button.dataset.duplicatePricingProduct)));
    panel.querySelectorAll('[data-edit-product-tiers]').forEach((button) => button.addEventListener('click', () => openProductTierEditor(button.dataset.editProductTiers)));
    panel.querySelectorAll('[data-clone-schedule-for-product]').forEach((button) => button.addEventListener('click', () => openPricingScheduleCloneForProduct(button.dataset.cloneScheduleForProduct)));
    panel.querySelectorAll('[data-edit-pricing-schedule]').forEach((button) => button.addEventListener('click', () => openPricingScheduleEditor(button.dataset.editPricingSchedule)));
    panel.querySelectorAll('[data-clone-pricing-schedule]').forEach((button) => button.addEventListener('click', () => openPricingScheduleClone(button.dataset.clonePricingSchedule)));
    panel.querySelectorAll('[data-edit-pricing-rule]').forEach((button) => button.addEventListener('click', () => openPricingRuleEditor(button.dataset.editPricingRule)));
    panel.querySelectorAll('[data-edit-exact-price]').forEach((button) => button.addEventListener('click', () => openExactDatePriceEditor(button.dataset.editExactPrice)));
    panel.querySelectorAll('[data-edit-allocation-rule]').forEach((button) => button.addEventListener('click', () => openPricingAllocationEditor(button.dataset.editAllocationRule)));
    const selected = state.pricingSelection.room_rate_id
      ? panel.querySelector(`[data-pricing-product-card="${state.pricingSelection.room_rate_id}"]`)
      : null;
    selected?.scrollIntoView?.({ block: 'center' });
  }

  function pricingPreviewBlockerMarkup(blocker) {
    const source = Core.asObject(blocker);
    const labels = {
      property_default_pricing_missing: 'No reviewed Room Rate pricing source is configured.',
      property_pricing_default_inactive_or_unreviewed: 'The property fallback exists but is not active and reviewed.',
      property_pricing_default_currency_mismatch: 'The property fallback currency does not match this Room product.',
      positive_pricing_source_required: 'A positive Room Rate pricing source is required.',
      legacy_architecture_authoritative: 'Legacy public pricing remains authoritative.',
      public_hotels_v2_off: 'Public Hotels V2 remains off.',
      below_minimum_stay: 'The requested stay is below the effective business minimum.',
      above_maximum_stay: 'The requested stay exceeds the effective business maximum.',
      missing_schedule_occupancy_los_tier: 'The linked schedule does not cover this occupancy and stay length.',
      missing_independent_occupancy_los_tier: 'The independent Room Rate tiers do not cover this occupancy and stay length.',
    };
    const label = pricingUiText(labels[source.code] || pricingBlockerLabel(source.code));
    return `<li><strong>${escapeHtml(label)}</strong>${source.stay_date ? `<span>${escapeHtml(source.stay_date)}</span>` : ''}${source.entity ? `<small>${escapeHtml(String(source.entity).replaceAll('_', ' '))}</small>` : ''}</li>`;
  }

  function pricingUiEnumLabel(value) {
    return pricingUiText(String(value || '').replaceAll('_', ' '));
  }

  function pricingUiCount(value, singular, plural) {
    const count = Number(value);
    return `${count} ${pricingUiText(count === 1 ? singular : plural)}`;
  }

  function pricingPreviewResultMarkup(result) {
    const blockers = Core.asArray(result.blocking_reasons);
    const productByKey = new Map(Core.asArray(result.products).map((product) => [
      `${product.room_rate_id}:${product.unit_sequence}`, product,
    ]));
    const nights = Core.asArray(result.nightly_breakdown);
    return `<section class="hotel-pricing-preview-result" aria-live="polite">
      <header><div><span class="hotel-workspace-eyebrow">${pricingUiHtml('Server-authoritative shadow quote')}</span><h4 tabindex="-1">${result.ok ? escapeHtml(formatMoney(result.customer_total, result.currency)) : pricingUiHtml('Price not requestable')}</h4><p>${escapeHtml(result.check_in)} → ${escapeHtml(result.check_out)} · ${escapeHtml(pricingUiCount(result.nights, 'night', 'nights'))} · ${escapeHtml(pricingUiCount(result.guest_count, 'guest', 'guests'))}</p></div><span class="hotel-workspace-status hotel-workspace-status--${result.ok ? 'success' : 'danger'}">${pricingUiHtml(result.ok ? 'CALCULATED' : 'BLOCKED')}</span></header>
      <div class="hotel-workspace-locked-fields"><div><span>${pricingUiHtml('Public request')}</span><strong>${pricingUiHtml('OFF')}</strong><small>${pricingUiHtml('This preview cannot create or price a public booking.')}</small></div><div><span>${pricingUiHtml('Architecture authority')}</span><strong>${pricingUiHtml(result.legacy_authoritative ? 'Legacy' : 'Rooms V2 shadow')}</strong><small>${pricingUiHtml('No public change.')}</small></div><div><span>${pricingUiHtml('Pricing order · highest precedence → fallback')}</span><strong>${escapeHtml(result.pricing_precedence.map(pricingUiEnumLabel).join(' → '))}</strong><small>${pricingUiHtml('Server-derived only.')}</small></div></div>
      ${blockers.length ? `<section class="hotel-pricing-preview-blockers"><strong>${pricingUiHtml('Quote blockers and safety notices')}</strong><ul>${blockers.map(pricingPreviewBlockerMarkup).join('')}</ul></section>` : ''}
      <section><h5>${pricingUiHtml('Physical and pricing allocation')}</h5>${result.allocation.length ? `<div class="hotel-pricing-preview-allocation">${result.allocation.map((row) => `<article><strong>${escapeHtml(pricingRoomLabel(row.room_type_id))}</strong><span>${escapeHtml(pricingUiCount(row.units_required, 'unit', 'units'))} · ${pricingUiHtml('physical')} ${escapeHtml(row.allocated_guest_counts.join(' + '))} · ${pricingUiHtml('priced')} ${escapeHtml(row.pricing_guest_counts.join(' + '))}</span></article>`).join('')}</div>` : `<p>${pricingUiHtml('No exact allocation could be resolved.')}</p>`}</section>
      <section><h5>${pricingUiHtml('Room products')}</h5>${result.products.length ? `<div class="hotel-pricing-preview-products">${result.products.map((product) => `<article><header><strong>${escapeHtml(pricingProductLabel(product.room_rate_id))} · ${pricingUiHtml('unit')} ${Number(product.unit_sequence)}</strong><b>${product.subtotal == null ? pricingUiHtml('Unavailable') : escapeHtml(formatMoney(product.subtotal, product.currency))}</b></header><dl><div><dt>${pricingUiHtml('Physical / priced guests')}</dt><dd>${Number(product.allocated_guest_count)} / ${Number(product.requested_pricing_guest_count)}</dd></div><div><dt>${pricingUiHtml('Resolved pricing guests')}</dt><dd>${product.resolved_pricing_guest_count ?? pricingUiHtml('Blocked')}</dd></div><div><dt>${pricingUiHtml('Base source')}</dt><dd>${escapeHtml(product.base_pricing_source ? pricingUiEnumLabel(product.base_pricing_source) : pricingUiText('Not resolved'))}</dd></div><div><dt>${pricingUiHtml('Effective stay')}</dt><dd>${pricingUiHtml('Min')} ${product.effective_minimum_stay ?? '—'} · ${pricingUiHtml('Max')} ${product.effective_maximum_stay ?? '—'}</dd></div><div><dt>${pricingUiHtml('Booking mode')}</dt><dd>${escapeHtml(product.booking_mode ? pricingUiEnumLabel(product.booking_mode) : pricingUiText('Not resolved'))}</dd></div><div><dt>${pricingUiHtml('Cancellation')}</dt><dd>${product.cancellation_policy ? escapeHtml(pricingUiEnumLabel(Core.cancellationPolicyLabel(product.cancellation_policy))) : pricingUiHtml('Not resolved')}</dd></div></dl><small>${product.price_inclusions?.length ? `${pricingUiHtml('Includes')} ${escapeHtml(product.price_inclusions.join(' · '))}` : pricingUiHtml('No reviewed inclusions')}</small></article>`).join('')}</div>` : `<p>${pricingUiHtml('No Room Rate product could be resolved.')}</p>`}</section>
      <section><h5>${pricingUiHtml('Nightly calculation')}</h5>${nights.length ? `<div class="hotel-pricing-preview-table-wrap" role="region" aria-label="${pricingUiAttr('Nightly server pricing breakdown')}" tabindex="0"><table class="hotel-review-table"><thead><tr><th>${pricingUiHtml('Date')}</th><th>${pricingUiHtml('Product')}</th><th>${pricingUiHtml('Source')}</th><th>${pricingUiHtml('Stay bounds')}</th><th>${pricingUiHtml('Price')}</th></tr></thead><tbody>${nights.map((night) => { const product = productByKey.get(`${night.room_rate_id}:${night.unit_sequence}`); return `<tr><td>${escapeHtml(night.stay_date)}</td><td>${escapeHtml(product ? pricingProductLabel(product.room_rate_id) : pricingProductLabel(night.room_rate_id))} · ${pricingUiHtml('unit')} ${Number(night.unit_sequence)}</td><td>${escapeHtml(pricingUiEnumLabel(night.final_pricing_source))}</td><td>${pricingUiHtml('Min')} ${night.effective_minimum_stay ?? '—'} · ${pricingUiHtml('Max')} ${night.effective_maximum_stay ?? '—'}</td><td>${escapeHtml(formatMoney(night.nightly_rate, night.currency))}</td></tr>`; }).join('')}</tbody></table></div>` : `<p>${pricingUiHtml('No nightly rows were calculated. Resolve the blockers above; no fallback price was invented.')}</p>`}</section>
      <details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary><code>${escapeHtml(result.snapshot_token)}</code><code>${escapeHtml(result.hotel_id)}</code></details>
    </section>`;
  }

  function openPricingPreview() {
    const control = state.pricingControl;
    if (!control) {
      toast('Load the exact Pricing control before requesting a preview.', 'error');
      return;
    }
    const planOptions = control.rate_plans.map((plan) => `<option value="${escapeAttr(plan.id)}">${escapeHtml(Core.i18nText(plan.name_i18n, pricingUiLanguage(), plan.code))} · ${pricingLifecycleLabel(plan.lifecycle_status)}</option>`).join('');
    const allocationOptions = control.allocation_rules.map((rule) => `<option value="${escapeAttr(rule.id)}">${escapeHtml(rule.code)} · ${pricingUiHtml('{minimum}–{maximum} guests', { minimum: Number(rule.min_guest_count), maximum: Number(rule.max_guest_count) })} · ${pricingLifecycleLabel(rule.lifecycle_status)}</option>`).join('');
    openPricingModal({
      title: 'Preview server pricing',
      className: 'hotel-workspace-modal--wide hotel-pricing-preview-modal',
      body: `<form id="hotelPricingPreviewForm" class="hotel-workspace-form">
        <p class="hotel-workspace-intro">Choose the exact stay and guest party. The server resolves physical allocation, pricing occupancy, precedence and totals from the current reviewed shadow snapshot.</p>
        <div class="hotel-workspace-form-grid">
          <label class="admin-form-field"><span>Check-in</span><input type="date" name="check_in" required /></label>
          <label class="admin-form-field"><span>Check-out</span><input type="date" name="check_out" required /><small>Technical preview horizon: 365 nights. Hotel business min/max stay is evaluated separately and returned as a quote blocker.</small></label>
          <label class="admin-form-field"><span>Adults</span><input type="number" name="adults" min="1" max="50" step="1" required placeholder="Enter adults" /></label>
          <label class="admin-form-field"><span>Rate Plan</span><select name="rate_plan_id"><option value="">${pricingUiHtml('Auto only when exactly one active reviewed Plan exists')}</option>${planOptions}</select></label>
          <label class="admin-form-field"><span>Allocation rule</span><select name="allocation_rule_id"><option value="">${pricingUiHtml('Auto only when exactly one active reviewed rule covers the party')}</option>${allocationOptions}</select></label>
          <label class="admin-form-field"><span>Room choice</span><select name="selected_room_type_id" disabled><option value="">${pricingUiHtml('Choose an allocation rule first')}</option></select><small>Required only for a customer-choice allocation. Bundles are server allocated.</small></label>
        </div>
        <fieldset><legend>Children</legend><div data-pricing-preview-children></div><button class="btn-secondary" type="button" data-add-preview-child>+ Child age</button><small>Add each exact age. No child age is inferred.</small></fieldset>
        <p class="hotel-workspace-safety-note">This is a read-only calculation. It cannot activate pricing, change legacy rules, check inventory, create a booking, calculate commission or collect payment.</p>
      </form><div data-pricing-preview-result></div>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Close</button><button class="btn-primary" type="submit" form="hotelPricingPreviewForm">Calculate shadow quote</button>',
      onReady(overlay) {
        const form = overlay.querySelector('#hotelPricingPreviewForm');
        const resultHost = overlay.querySelector('[data-pricing-preview-result]');
        const childrenHost = form.querySelector('[data-pricing-preview-children]');
        const addChild = () => {
          const row = document.createElement('label');
          row.className = 'admin-form-field hotel-pricing-preview-child';
          row.innerHTML = '<span>Child age</span><span><input type="number" name="child_age" min="0" max="17" step="1" required placeholder="Age" /><button class="btn-secondary" type="button" data-remove-preview-child aria-label="Remove child age">Remove</button></span>';
          row.querySelector('[data-remove-preview-child]')?.addEventListener('click', () => row.remove());
          childrenHost.append(row);
          localizePricingUi(row);
          row.querySelector('input')?.focus();
        };
        form.querySelector('[data-add-preview-child]')?.addEventListener('click', addChild);
        const roomSelect = form.elements.selected_room_type_id;
        const updateRoomChoices = () => {
          const rule = control.allocation_rules.find((entry) => entry.id === Core.normalizeUuid(form.elements.allocation_rule_id.value));
          if (!rule || rule.allocation_mode !== 'customer_choice') {
          roomSelect.innerHTML = `<option value="">${pricingUiHtml(rule ? 'Not used for an exact bundle' : 'Choose an allocation rule first')}</option>`;
            roomSelect.value = '';
            roomSelect.disabled = true;
            roomSelect.required = false;
            return;
          }
          roomSelect.innerHTML = `<option value="">${pricingUiHtml('Select an exact Room Type')}</option>${rule.items.map((item) => `<option value="${escapeAttr(item.room_type_id)}">${escapeHtml(`${pricingRoomLabel(item.room_type_id)} · ${pricingRoomOperationalLabel(item.room_type_id)}`)}</option>`).join('')}`;
          roomSelect.disabled = false;
          roomSelect.required = true;
          localizePricingUi(roomSelect);
        };
        form.elements.allocation_rule_id.addEventListener('change', updateRoomChoices);
        updateRoomChoices();
        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          const submit = overlay.querySelector('button[form="hotelPricingPreviewForm"]');
          const fd = new FormData(form);
          const request = {
            contract_version: Core.PRICING_PREVIEW_CONTRACT,
            hotel_id: control.hotel_id,
            snapshot_token: control.snapshot_token,
            rate_plan_id: Core.normalizeUuid(fd.get('rate_plan_id')) || null,
            allocation_rule_id: Core.normalizeUuid(fd.get('allocation_rule_id')) || null,
            selected_room_type_id: Core.normalizeUuid(fd.get('selected_room_type_id')) || null,
            check_in: String(fd.get('check_in') || ''),
            check_out: String(fd.get('check_out') || ''),
            adults: Number(fd.get('adults')),
            child_ages: fd.getAll('child_age').map(Number),
          };
          try {
            Core.validatePricingPreviewRequest(request);
          } catch (error) {
            toast(error.message, 'error');
            return;
          }
          submit.disabled = true;
          submit.textContent = pricingUiText('Calculating…');
          resultHost.innerHTML = '<div class="hotel-property-empty"><span class="hotel-workspace-spinner" aria-hidden="true"></span> Resolving exact server pricing…</div>';
          try {
            const result = await Repository.previewPricingQuote(request);
            resultHost.innerHTML = pricingPreviewResultMarkup(result);
            localizePricingUi(resultHost);
            resultHost.querySelector('h4')?.focus?.();
          } catch (error) {
            resultHost.innerHTML = `<section class="hotel-workspace-card hotel-property-empty--error"><h4>Preview stopped safely</h4><p>${escapeHtml(error?.userMessage || error?.message || 'The server preview could not be confirmed.')}</p>${error?.isStale ? '<p>Pricing changed after this form opened. Close this dialog, refresh Rates & Pricing, then make a new explicit preview request. Nothing was retried.</p>' : ''}</section>`;
            localizePricingUi(resultHost);
          } finally {
            submit.disabled = false;
            submit.textContent = pricingUiText('Calculate shadow quote');
          }
        });
      },
    });
  }

  function syncWorkspacePricing(control = state.pricingControl) {
    if (!state.workspace || !control) return;
    state.workspace.rate_plans = Core.clone(control.rate_plans);
    state.workspace.room_rates = Core.clone(control.room_rates);
    state.workspace.pricing_schedules = Core.clone(control.pricing_schedules);
    state.workspace.pricing_schedule_tiers = control.pricing_schedules.flatMap((schedule) => Core.clone(schedule.tiers));
    if (Array.isArray(control.recent_activity)) state.workspace.activity = Core.clone(control.recent_activity);
    state.calendar.data = null;
  }

  function pricingCollectionFor(entity, control = state.pricingControl) {
    if (!control) return [];
    const key = {
      rate_plan: 'rate_plans', room_rate: 'room_rates', pricing_schedule: 'pricing_schedules',
      room_rate_tier_set: 'room_rates', rate_rule: 'rate_rules',
      exact_date_price: 'exact_date_prices', allocation_rule: 'allocation_rules',
    }[entity];
    if (entity === 'property_pricing_default') {
      return control.property_pricing_default ? [control.property_pricing_default] : [];
    }
    return key ? Core.asArray(control[key]) : [];
  }

  function pricingEntityById(entity, id, control = state.pricingControl) {
    const exactId = Core.normalizeUuid(id);
    return pricingCollectionFor(entity, control).find((entry) => entry.id === exactId) || null;
  }

  function pricingStateForReview(entity, value, options = {}) {
    if (entity === 'room_rate_tier_set') {
      return { id: value?.id, tiers: Core.clone(value?.tiers || value?.independent_tiers || []) };
    }
    return { id: value?.id, ...Core.pricingBusinessState(entity, value, options) };
  }

  function pricingAppliedStateForComparison(entity, value, options = {}) {
    return JSON.parse(JSON.stringify(pricingStateForReview(entity, value, options), (key, nested) => (
      key === 'version' ? undefined : nested
    )));
  }

  function pricingOperationForTarget(control, entity, before, target, options = {}) {
    if (pricingHotelMutationLocked(control)) {
      throw new Error('The accepted 7 Kamares H3.1P pricing graph is read-only in ADMIN-C.');
    }
    const operationOptions = { ...options };
    if (before) {
      const beforeState = Core.pricingBusinessState(entity, before, {
        id: before.id, hotelId: control.hotel_id, create: false,
      });
      const targetState = Core.pricingBusinessState(entity, target, {
        id: before.id, hotelId: control.hotel_id, create: false,
      });
      const lifecycleEntities = [
        'rate_plan', 'room_rate', 'pricing_schedule', 'allocation_rule',
        'property_pricing_default',
      ];
      if (lifecycleEntities.includes(entity)
          && beforeState.lifecycle_status !== 'disabled'
          && targetState.lifecycle_status === 'disabled') {
        const statusOnlyTarget = Core.clone(targetState);
        statusOnlyTarget.lifecycle_status = beforeState.lifecycle_status;
        if (JSON.stringify(statusOnlyTarget) !== JSON.stringify(beforeState)) {
          throw new Error('Save content, relationship or tier edits first, then disable this pricing object in a separate explicit Review.');
        }
        operationOptions.action = 'disable';
      } else if (entity === 'rate_rule'
          && beforeState.is_active === true && targetState.is_active === false) {
        if (beforeState.closed_to_arrival || beforeState.closed_to_departure) {
          throw new Error('This rule contains Calendar-owned arrival/departure restrictions. ADMIN-C cannot disable it; review that operational restriction in Calendar during ADMIN-D.');
        }
        const activeOnlyTarget = Core.clone(targetState);
        activeOnlyTarget.is_active = true;
        if (JSON.stringify(activeOnlyTarget) !== JSON.stringify(beforeState)) {
          throw new Error('Save seasonal-price edits first, then disable this rule in a separate explicit Review.');
        }
        operationOptions.action = 'disable';
      }
      if (JSON.stringify(beforeState) === JSON.stringify(targetState)
          && operationOptions.action !== 'disable') {
        throw new Error('No pricing fields changed. Nothing needs Review or Save.');
      }
    }
    return Core.buildPricingControlOperation(control, entity, target, before, {
      action: operationOptions.action,
      activationAcknowledged: operationOptions.activationAcknowledged,
      sharedImpactAcknowledged: operationOptions.sharedImpactAcknowledged,
    });
  }

  function pricingConflictModal(entity, conflicts, freshControl) {
    state.pricingControl = freshControl;
    syncWorkspacePricing(freshControl);
    openPricingModal({
      title: 'Pricing conflict needs review',
      className: 'hotel-workspace-modal--review hotel-workspace-modal--wide',
      body: `<section class="hotel-workspace-card hotel-property-empty--error"><span class="hotel-workspace-eyebrow">${pricingUiHtml('Controlled stale conflict')}</span><h4>${pricingUiHtml('The same pricing field changed in two different ways')}</h4><p>${pricingUiHtml('Nothing was overwritten or retried. Compare the exact original, current and requested values, then reopen the editor from the fresh snapshot.')}</p></section><div class="hotel-review-table-wrap"><table class="hotel-review-table"><thead><tr><th>${pricingUiHtml('Field')}</th><th>${pricingUiHtml('At Review')}</th><th>${pricingUiHtml('Current')}</th><th>${pricingUiHtml('Requested')}</th></tr></thead><tbody>${conflicts.map((entry) => `<tr><th>${escapeHtml(reviewFieldLabel(entry.field))}</th><td>${reviewValueMarkup(entry.original, entry.field)}</td><td>${reviewValueMarkup(entry.current, entry.field)}</td><td>${reviewValueMarkup(entry.requested, entry.field)}</td></tr>`).join('')}</tbody></table></div><p class="hotel-workspace-safety-note">${pricingUiHtml('The fresh pricing snapshot is now loaded. This conflict screen performs no mutation.')}</p>`,
      footer: '<button class="btn-primary" type="button" data-pricing-conflict-close>Return to fresh pricing</button>',
      onReady(overlay) {
        overlay.querySelector('[data-pricing-conflict-close]')?.addEventListener('click', () => {
          closeModal({ restoreFocus: false, force: true, skipCleanup: true });
          renderWorkspace();
        });
      },
    });
    toast(pricingUiText('{entity} changed after Review. The overlapping fields were not overwritten.', {
      entity: pricingUiEnumLabel(entity),
    }), 'warning');
  }

  function pricingReviewOptions({ title, entity, before, after, operation, operationOptions = {}, successMessage, contextMessage = '' }) {
    const originalControl = state.pricingControl;
    const target = Core.clone(after);
    const original = before ? Core.clone(before) : null;
    const plan = Core.buildPricingControlPlan(originalControl, [operation]);
    const correlationId = Core.newUuid();
    const idempotencyKey = Core.newUuid();
    const buildFreshReview = async (freshControl) => {
      let fresh = pricingEntityById(entity, operation.id, freshControl);
      if (!original) {
        if (!fresh && entity === 'exact_date_price' && operation.action === 'create') {
          const tupleRow = freshControl.exact_date_prices.find((candidate) => (
            candidate.room_rate_id === target.room_rate_id
            && candidate.stay_date === target.stay_date
          )) || null;
          if (tupleRow) {
            const fields = ['nightly_rate', 'minimum_stay', 'maximum_stay'];
            const conflicts = [];
            const mergedTarget = Core.clone(tupleRow);
            fields.forEach((field) => {
              const requestedMode = target[`${field}_mode`];
              const currentMode = tupleRow[`${field}_mode`];
              if (requestedMode === null) return;
              const requestedPair = JSON.stringify([requestedMode, target[field]]);
              const currentPair = JSON.stringify([currentMode, tupleRow[field]]);
              if (currentMode !== null && currentPair !== requestedPair) {
                conflicts.push({
                  field,
                  original: 'No row existed at Review',
                  current: { mode: currentMode, value: tupleRow[field] },
                  requested: { mode: requestedMode, value: target[field] },
                });
                return;
              }
              mergedTarget[`${field}_mode`] = requestedMode;
              mergedTarget[field] = target[field];
            });
            if (tupleRow.pricing_configured && (
              tupleRow.pricing_reason !== target.reason
              || tupleRow.pricing_expires_at !== target.expires_at
            )) {
              conflicts.push({
                field: 'pricing provenance',
                original: 'No pricing row existed at Review',
                current: { reason: tupleRow.pricing_reason, expires_at: tupleRow.pricing_expires_at },
                requested: { reason: target.reason, expires_at: target.expires_at },
              });
            }
            if (conflicts.length) return { conflicts };
            mergedTarget.reason = target.reason;
            mergedTarget.expires_at = target.expires_at;
            const currentState = pricingAppliedStateForComparison(
              entity, tupleRow, { id: tupleRow.id, hotelId: freshControl.hotel_id },
            );
            const mergedState = pricingAppliedStateForComparison(
              entity, mergedTarget, { id: tupleRow.id, hotelId: freshControl.hotel_id },
            );
            if (JSON.stringify(currentState) === JSON.stringify(mergedState)) {
              return { matched: true, fresh: tupleRow };
            }
            const freshOperation = pricingOperationForTarget(
              freshControl, entity, tupleRow, mergedTarget, {},
            );
            return {
              review: pricingReviewOptions({
                title: 'Review exact-date price on fresh Calendar row', entity,
                before: tupleRow, after: mergedTarget, operation: freshOperation,
                operationOptions: {}, successMessage,
                contextMessage: [contextMessage, pricingUiText('A Calendar row for the exact Room/date appeared after Review. Its operational fields and any unrequested price/stay fields are preserved. Inspect this fresh explicit UPDATE Review; nothing was retried.')].filter(Boolean).join(' '),
              }),
            };
          }
        }
        if (fresh) {
          if (operation.action === 'clone') {
            const cloneMatches = JSON.stringify(pricingAppliedStateForComparison('pricing_schedule', fresh, {
              id: operation.id, hotelId: freshControl.hotel_id,
            })) === JSON.stringify(pricingAppliedStateForComparison('pricing_schedule', target, {
              id: operation.id, hotelId: freshControl.hotel_id,
            }));
            if (cloneMatches) return { matched: true, fresh };
          }
          const currentState = pricingAppliedStateForComparison(entity, fresh, { id: operation.id, hotelId: freshControl.hotel_id });
          const targetState = pricingAppliedStateForComparison(entity, target, { id: operation.id, hotelId: freshControl.hotel_id });
          if (JSON.stringify(currentState) === JSON.stringify(targetState)) return { matched: true, fresh };
          return { conflicts: [{ field: 'exact identity', original: 'Did not exist', current: currentState, requested: targetState }] };
        }
        if (operation.action === 'clone') {
          const freshSource = pricingEntityById('pricing_schedule', operation.payload.source_schedule_id, freshControl);
          if (!freshSource) return { conflicts: [{ field: 'source schedule', original: operation.payload.source_schedule_id, current: 'Missing', requested: 'Clone exact source' }] };
          const targetTiersByKey = new Map(Core.asArray(target.tiers).map((tier) => [`${tier.guest_count}:${tier.threshold_nights}`, tier]));
          const freshTarget = {
            ...Core.clone(freshSource), id: operation.id, code: operation.payload.code,
            name_i18n: Core.clone(operation.payload.name_i18n), sharing_mode: operation.payload.sharing_mode,
            lifecycle_status: 'draft', linked_room_rate_ids: [], link_fingerprint: null,
            tiers: freshSource.tiers.map((tier) => ({
              ...Core.clone(tier),
              id: targetTiersByKey.get(`${tier.guest_count}:${tier.threshold_nights}`)?.id || Core.newUuid(),
              schedule_id: operation.id, version: 0,
            })),
            version: 0,
          };
          const freshOperation = Core.buildPricingScheduleCloneOperation(freshControl, freshSource, {
            id: operation.id, code: operation.payload.code, name_i18n: operation.payload.name_i18n,
            sharing_mode: operation.payload.sharing_mode,
            tiers: freshTarget.tiers,
          }, { sharedImpactAcknowledged: operation.shared_impact_acknowledged });
          return {
            review: pricingReviewOptions({ title, entity, before: null, after: freshTarget, operation: freshOperation, operationOptions, successMessage, contextMessage: [contextMessage, pricingUiText('The source schedule changed; inspect this fresh clone Review. Nothing was retried.')].filter(Boolean).join(' ') }),
          };
        }
        const freshOperation = pricingOperationForTarget(freshControl, entity, null, target, operationOptions);
        return {
          review: pricingReviewOptions({ title, entity, before: null, after: target, operation: freshOperation, operationOptions, successMessage, contextMessage }),
        };
      }
      if (!fresh && entity === 'exact_date_price' && operation.action === 'disable') {
        return { matched: true, fresh: null };
      }
      if (!fresh) return { conflicts: [{ field: 'exact identity', original: pricingStateForReview(entity, original), current: 'Missing', requested: pricingStateForReview(entity, target) }] };
      const freshState = pricingAppliedStateForComparison(entity, fresh, { id: operation.id, hotelId: freshControl.hotel_id });
      const targetState = pricingAppliedStateForComparison(entity, target, { id: operation.id, hotelId: freshControl.hotel_id });
      if (JSON.stringify(freshState) === JSON.stringify(targetState)) return { matched: true, fresh };
      const reconciliation = Core.reconcilePricingBusinessState(entity, original, fresh, target, {
        id: operation.id, hotelId: freshControl.hotel_id,
      });
      if (!reconciliation.safe) return { conflicts: reconciliation.conflicts };
      const mergedTarget = { ...Core.clone(fresh), ...Core.clone(reconciliation.merged), id: operation.id };
      const freshOperation = pricingOperationForTarget(freshControl, entity, fresh, mergedTarget, operationOptions);
      return {
        review: pricingReviewOptions({
          title, entity, before: fresh, after: mergedTarget, operation: freshOperation,
          operationOptions, successMessage,
          contextMessage: [contextMessage, pricingUiText('Fresh non-overlapping values were preserved. Review this rebuilt plan and explicitly Save once.')].filter(Boolean).join(' '),
        }),
      };
    };
    return {
      title: pricingUiText(title),
      pricingUi: true,
      entity,
      before: before
        ? pricingStateForReview(entity, before, { id: operation.id, hotelId: originalControl.hotel_id })
        : null,
      after: pricingStateForReview(entity, after, { id: operation.id, hotelId: originalControl.hotel_id }),
      operation,
      contextMessage: pricingUiText(contextMessage),
      diagnostics: [
        { label: 'Entity ID', value: operation.id },
        { label: 'Snapshot', value: originalControl.snapshot_token },
        ...(operation.expected_children_fingerprint ? [{ label: 'Child set', value: operation.expected_children_fingerprint }] : []),
        ...(operation.expected_link_fingerprint ? [{ label: 'Link set', value: operation.expected_link_fingerprint }] : []),
      ],
      successMessage: pricingUiText(successMessage),
      async onConfirm() {
        const result = await Repository.applyPricingControlPlan(plan, correlationId, idempotencyKey);
        state.pricingControl = result.pricing_control;
        state.pricingControlError = null;
        syncWorkspacePricing(result.pricing_control);
        return result;
      },
      async onStaleReview() {
        const freshControl = await Repository.getPricingControl(originalControl.hotel_id);
        state.pricingControl = freshControl;
        syncWorkspacePricing(freshControl);
        const rebuilt = await buildFreshReview(freshControl);
        if (rebuilt.conflicts) {
          const conflict = new Error('The same pricing field changed after Review.');
          conflict.closeReviewAfterStale = true;
          conflict.userMessage = 'The same pricing field changed after Review. Nothing was overwritten or retried.';
          conflict.openPricingConflict = { entity, conflicts: rebuilt.conflicts, freshControl };
          throw conflict;
        }
        if (rebuilt.matched) {
          return {
            matched: true,
            message: 'The database already matches the reviewed pricing target. No mutation was retried.',
          };
        }
        return rebuilt.review || null;
      },
      async onAmbiguousReview() {
        const freshControl = await Repository.getPricingControl(originalControl.hotel_id);
        state.pricingControl = freshControl;
        syncWorkspacePricing(freshControl);
        const rebuilt = await buildFreshReview(freshControl);
        if (rebuilt.matched) {
          return {
            matched: true,
            message: 'The database already matches the reviewed pricing target. No mutation was retried.',
          };
        }
        if (rebuilt.conflicts) {
          const conflict = new Error('Fresh pricing has a genuine conflict.');
          conflict.closeReviewAfterStale = true;
          conflict.userMessage = 'Fresh pricing has a genuine conflict. Nothing was overwritten or retried.';
          conflict.openPricingConflict = { entity, conflicts: rebuilt.conflicts, freshControl };
          throw conflict;
        }
        return rebuilt;
      },
    };
  }

  function pricingLifecycleOptions(value, entry = null) {
    const current = String(value || 'draft');
    const blockers = Core.asArray(entry?.activation_blockers);
    return Core.PRICING_LIFECYCLE_STATUSES.map((status) => {
      const activeBlocked = status === 'active' && blockers.length > 0 && current !== 'active';
      return `<option value="${status}" ${status === current ? 'selected' : ''} ${activeBlocked ? 'disabled' : ''}>${pricingLifecycleLabel(status)}${activeBlocked ? ` · ${pricingUiHtml('resolve blockers first')}` : ''}</option>`;
    }).join('');
  }

  function pricingActivationMarkup(entry = null) {
    const blockers = Core.asArray(entry?.activation_blockers);
    return `${blockers.length ? `<section class="hotel-pricing-activation-blockers"><strong>${pricingUiHtml('Activation blockers')}</strong><ul>${blockers.map((item) => `<li>${escapeHtml(pricingBlockerLabel(item))}</li>`).join('')}</ul></section>` : ''}<label class="hotel-pricing-activation-ack"><input type="checkbox" name="activation_acknowledged" /><span><strong>${pricingUiHtml('I explicitly reviewed activation.')}</strong><small>${pricingUiHtml('Active is allowed only when the exact server readiness checks pass. This does not switch public Hotels V2 on.')}</small></span></label>`;
  }

  function pricingActivationAcknowledged(fd, lifecycle, entry = null) {
    if (lifecycle !== 'active') return false;
    const blockers = Core.asArray(entry?.activation_blockers);
    if (blockers.length && entry?.lifecycle_status !== 'active') {
      throw new Error(pricingUiText('Resolve activation blockers first: {blockers}.', { blockers: blockers.map(pricingBlockerLabel).join('; ') }));
    }
    if (!fd.has('activation_acknowledged')) throw new Error('Explicitly acknowledge this active pricing state before Review.');
    return true;
  }

  function openImmutablePricingView(title, entry, description, body) {
    const guidance = pricingHotelMutationLocked()
      ? 'This exact accepted legacy-parity Hotel pricing graph is read-only in ADMIN-C. No clone, draft, rule, exact-date or allocation mutation is available here.'
      : 'This exact protected object cannot be edited or activated through ADMIN-C. Clone a supported schedule or create a separate draft contract when the server readiness rules allow it.';
    openPricingModal({
      title,
      className: 'hotel-workspace-modal--wide',
      body: `<section class="hotel-workspace-card"><span class="hotel-workspace-eyebrow">${pricingUiHtml('Protected accepted contract')}</span><h4>${escapeHtml(description)}</h4><p>${pricingUiHtml(guidance)}</p></section>${body || ''}<details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary><code>${escapeHtml(entry.id)}</code></details>`,
      footer: '<button class="btn-primary" type="button" data-hotel-modal-close>Close</button>',
    });
  }

  function blockAcceptedHotelPricingEditor(title, entry, description, body = '') {
    if (!pricingHotelMutationLocked()) return false;
    if (entry) openImmutablePricingView(title, entry, description, body);
    else requirePricingHotelMutationAccess();
    return true;
  }

  function openPropertyPricingDefaultEditor() {
    const existing = state.pricingControl?.property_pricing_default || null;
    if (blockAcceptedHotelPricingEditor(
      'Accepted property pricing fallback', existing,
      existing ? formatMoney(existing.nightly_rate, existing.currency) : 'Property fallback',
    )) return;
    if (existing && pricingEntryImmutable(existing)) {
      openImmutablePricingView(
        'Protected property pricing fallback', existing,
        formatMoney(existing.nightly_rate, existing.currency),
        '<section class="hotel-workspace-card"><p>This exact fallback is protected by the accepted server contract.</p></section>',
      );
      return;
    }
    const currency = String(state.pricingControl.property.currency || '').trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency)) {
      toast('Review the property currency before configuring a fallback price.', 'error');
      return;
    }
    const fallback = existing || {
      id: Core.newUuid(), hotel_id: state.pricingControl.hotel_id,
      nightly_rate: null, currency, lifecycle_status: 'draft', version: 0,
    };
    openPricingModal({
      title: existing ? 'Edit property fallback price' : 'Configure property fallback price',
      className: 'hotel-workspace-modal--wide',
      body: `<form id="hotelPropertyPricingDefaultForm" class="hotel-workspace-form"><section class="hotel-workspace-card"><span class="hotel-workspace-eyebrow">${pricingUiHtml('Server pricing precedence · layer 5')}</span><h4>${pricingUiHtml('Last normalized selling-price fallback')}</h4><p>${pricingUiHtml('This price is used only when the exact Room Rate has no linked schedule tier, active independent tier or positive base nightly rate. It never derives from or replaces legacy party pricing.')}</p></section><div class="hotel-workspace-form-grid"><label class="admin-form-field"><span>${pricingUiHtml('Fallback nightly selling price')}</span><input name="nightly_rate" type="number" min="0.01" max="9999999999.99" step="0.01" value="${escapeAttr(fallback.nightly_rate ?? '')}" required placeholder="${pricingUiAttr('Enter reviewed positive price')}" /></label><div class="admin-form-field"><span>${pricingUiHtml('Currency')}</span><strong>${escapeHtml(currency)}</strong><small>${pricingUiHtml('Locked to the reviewed property currency.')}</small></div><label class="admin-form-field"><span>${pricingUiHtml('Lifecycle')}</span><select name="lifecycle_status">${pricingLifecycleOptions(fallback.lifecycle_status, fallback)}</select></label></div>${pricingActivationMarkup(fallback)}</form>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="hotelPropertyPricingDefaultForm">Review fallback price</button>',
      onReady(overlay) {
        overlay.querySelector('#hotelPropertyPricingDefaultForm')?.addEventListener('submit', async (event) => {
          event.preventDefault();
          const fd = new FormData(event.currentTarget);
          const priceRaw = String(fd.get('nightly_rate') || '').trim();
          const lifecycle = String(fd.get('lifecycle_status') || '');
          let activationAcknowledged;
          try { activationAcknowledged = pricingActivationAcknowledged(fd, lifecycle, fallback); }
          catch (error) { toast(error.message, 'error'); return; }
          const target = {
            ...fallback,
            nightly_rate: priceRaw === '' ? Number.NaN : Number(priceRaw),
            currency,
            lifecycle_status: lifecycle,
          };
          if (!Core.isExactMoney(target.nightly_rate, 0.01)) {
            toast('Enter a positive selling price with no more than two decimal places.', 'error');
            return;
          }
          const operationOptions = { activationAcknowledged };
          try {
            const operation = pricingOperationForTarget(
              state.pricingControl, 'property_pricing_default', existing, target, operationOptions,
            );
            closeModal({ restoreFocus: false });
            await openReview(pricingReviewOptions({
              title: operation.action === 'disable'
                ? 'Review property fallback disable'
                : existing ? 'Review property fallback price' : 'Review new property fallback price',
              entity: 'property_pricing_default', before: existing, after: target,
              operation, operationOptions,
              successMessage: operation.action === 'disable'
                ? 'Property fallback price disabled.'
                : existing ? 'Property fallback price updated.' : 'Property fallback price created as a shadow draft.',
              contextMessage: 'The server uses this only as normalized precedence layer 5. Legacy pricing, public flags, commission and payment behavior remain unchanged.',
            }));
          } catch (error) { toast(error.message, 'error'); }
        });
      },
    });
  }

  function openPricingPlanEditor(planId = null) {
    const existing = planId ? pricingEntityById('rate_plan', planId) : null;
    if (blockAcceptedHotelPricingEditor('Accepted Rate Plan', existing, Core.i18nText(existing?.name_i18n, 'en', existing?.code || 'Rate Plan'))) return;
    if (existing && pricingEntryImmutable(existing)) {
      openImmutablePricingView('Protected Rate Plan', existing, Core.i18nText(existing.name_i18n, 'en', existing.code), `<section class="hotel-workspace-card"><dl><div><dt>Lifecycle</dt><dd>${escapeHtml(pricingLifecycleLabel(existing.lifecycle_status))}</dd></div><div><dt>Cancellation</dt><dd>${escapeHtml(Core.cancellationPolicyLabel(existing.cancellation_policy))}</dd></div><div><dt>Inclusions</dt><dd>${escapeHtml(existing.price_inclusions.join(' · ') || 'None')}</dd></div></dl></section>`);
      return;
    }
    const plan = existing || {
      id: Core.newUuid(), hotel_id: state.pricingControl.hotel_id, code: '', name_i18n: {}, description_i18n: {},
      meal_plan_code: null, cancellation_policy: { type: 'requires_review', reason: '' }, booking_mode_override: null,
      price_inclusions: [], lifecycle_status: 'draft', sort_order: 1000, version: 0,
    };
    const cancellation = Core.normalizeCancellationPolicy(plan.cancellation_policy);
    const customInclusions = Core.normalizeStringSet(plan.price_inclusions).filter((value) => !Core.HOTEL_PRICE_INCLUSIONS.includes(value));
    const customInclusionRow = (value = '') => `<div class="hotel-pricing-inclusion-row" data-pricing-inclusion-row><label class="admin-form-field"><span>Reviewed inclusion code</span><input name="custom_inclusion" pattern="[a-z0-9](?:[a-z0-9_]|-)*" maxlength="80" value="${escapeAttr(value)}" placeholder="For example breakfast" required /></label><button class="btn-secondary hotel-danger-action" type="button" data-remove-pricing-inclusion>Remove</button></div>`;
    openPricingModal({
      title: existing ? 'Edit Rate Plan' : 'Create Rate Plan draft',
      className: 'hotel-workspace-modal--wide',
      body: `<form id="hotelPricingPlanForm" class="hotel-workspace-form">
        <div class="hotel-workspace-form-grid"><label class="admin-form-field"><span>Internal code</span><input name="code" pattern="[a-z0-9](?:[a-z0-9_]|-)*" maxlength="80" value="${escapeAttr(plan.code)}" required /></label><label class="admin-form-field"><span>Meal plan code</span><input name="meal_plan_code" pattern="[a-z0-9](?:[a-z0-9_]|-)*" maxlength="80" value="${escapeAttr(plan.meal_plan_code || '')}" placeholder="Optional" /></label></div>
        ${i18nFields('name', 'Rate Plan name', plan.name_i18n, 'input', 240)}
        ${i18nFields('description', 'Rate Plan description', plan.description_i18n, 'textarea', 5000)}
        <fieldset><legend>${pricingUiHtml('Cancellation')}</legend><div class="hotel-workspace-form-grid"><label class="admin-form-field"><span>${pricingUiHtml('Policy')}</span><select name="cancellation_type"><option value="flexible" ${cancellation.type === 'flexible' ? 'selected' : ''}>${pricingUiHtml('Flexible')}</option><option value="non_refundable" ${cancellation.type === 'non_refundable' ? 'selected' : ''}>${pricingUiHtml('Non-refundable')}</option><option value="custom" ${cancellation.type === 'custom' ? 'selected' : ''}>${pricingUiHtml('Custom')}</option><option value="requires_review" ${cancellation.type === 'requires_review' ? 'selected' : ''}>${pricingUiHtml('Requires review')}</option></select></label><label class="admin-form-field" data-cancellation-custom><span>${pricingUiHtml('Cancellation deadline (hours)')}</span><input name="deadline_hours" type="number" min="0" max="87600" step="1" value="${escapeAttr(cancellation.deadline_hours ?? '')}" placeholder="${pricingUiAttr('Enter reviewed hours')}" /></label><label class="admin-form-field" data-cancellation-custom><span>${pricingUiHtml('Penalty')}</span><select name="penalty_mode"><option value="">${pricingUiHtml('Choose reviewed penalty')}</option><option value="none" ${cancellation.penalty_mode === 'none' ? 'selected' : ''}>${pricingUiHtml('None')}</option><option value="flat" ${cancellation.penalty_mode === 'flat' ? 'selected' : ''}>${pricingUiHtml('Fixed amount')}</option><option value="percent" ${cancellation.penalty_mode === 'percent' ? 'selected' : ''}>${pricingUiHtml('Percentage')}</option></select></label><label class="admin-form-field" data-cancellation-custom><span>${pricingUiHtml('Penalty value')}</span><input name="penalty_value" type="number" min="0" step="0.01" value="${escapeAttr(cancellation.penalty_value ?? '')}" /></label><label class="admin-form-field" data-cancellation-review><span>${pricingUiHtml('Why terms are unresolved')}</span><input name="cancellation_reason" maxlength="160" value="${escapeAttr(cancellation.reason || '')}" placeholder="${pricingUiAttr('Required before Review')}" /></label></div></fieldset>
        <fieldset><legend>Price inclusions</legend><div class="hotel-h3-method-grid">${Core.HOTEL_PRICE_INCLUSIONS.map((value) => `<label class="admin-checkbox-field"><input type="checkbox" name="price_inclusion" value="${value}" ${plan.price_inclusions.includes(value) ? 'checked' : ''} /><span>${value === 'taxes' ? 'Taxes included' : 'Cleaning included'}</span></label>`).join('')}</div><div class="hotel-pricing-inclusion-list" data-pricing-inclusion-list>${customInclusions.map(customInclusionRow).join('')}</div><button class="btn-secondary" type="button" data-add-pricing-inclusion>+ Reviewed inclusion</button><small>Add each normalized inclusion as a separate code. These labels do not change payment or commission policy.</small></fieldset>
        <div class="hotel-workspace-form-grid"><label class="admin-form-field"><span>${pricingUiHtml('Booking-mode override')}</span><select name="booking_mode_override"><option value="">${pricingUiHtml('Use property mode')}</option>${Core.BOOKING_MODES.map((mode) => `<option value="${mode}" ${plan.booking_mode_override === mode ? 'selected' : ''}>${escapeHtml(pricingUiEnumLabel(mode))}</option>`).join('')}</select></label><label class="admin-form-field"><span>${pricingUiHtml('Lifecycle')}</span><select name="lifecycle_status">${pricingLifecycleOptions(plan.lifecycle_status, plan)}</select></label><label class="admin-form-field"><span>${pricingUiHtml('Sort order')}</span><input name="sort_order" type="number" min="0" max="1000000" step="1" value="${escapeAttr(plan.sort_order)}" required /></label></div>
        ${pricingActivationMarkup(plan)}
      </form>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="hotelPricingPlanForm">Review Rate Plan</button>',
      onReady(overlay) {
        const form = overlay.querySelector('#hotelPricingPlanForm');
        const syncCancellation = () => {
          const type = form.elements.cancellation_type.value;
          form.querySelectorAll('[data-cancellation-custom]').forEach((field) => { field.hidden = type !== 'custom'; });
          form.querySelectorAll('[data-cancellation-review]').forEach((field) => { field.hidden = type !== 'requires_review'; });
        };
        form.elements.cancellation_type.addEventListener('change', syncCancellation);
        syncCancellation();
        const inclusionList = form.querySelector('[data-pricing-inclusion-list]');
        form.querySelector('[data-add-pricing-inclusion]')?.addEventListener('click', () => {
          inclusionList.insertAdjacentHTML('beforeend', customInclusionRow());
          inclusionList.querySelector('[data-pricing-inclusion-row]:last-child input')?.focus();
        });
        inclusionList.addEventListener('click', (event) => {
          const remove = event.target.closest('[data-remove-pricing-inclusion]');
          if (!remove) return;
          remove.closest('[data-pricing-inclusion-row]')?.remove();
        });
        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          const fd = new FormData(form);
          const cancellationType = String(fd.get('cancellation_type'));
          let cancellationPolicy;
          if (cancellationType === 'custom') {
            const deadlineRaw = String(fd.get('deadline_hours') || '').trim();
            const deadline = deadlineRaw === '' ? Number.NaN : Number(deadlineRaw);
            const penaltyMode = String(fd.get('penalty_mode'));
            const penaltyValue = fd.get('penalty_value') === '' ? null : Number(fd.get('penalty_value'));
            if (!Number.isInteger(deadline) || deadline < 0 || !Core.PENALTY_MODES?.includes?.(penaltyMode)
                || (['flat', 'percent'].includes(penaltyMode)
                  && (!Core.isExactMoney(penaltyValue, 0, penaltyMode === 'percent' ? 100 : 9999999999.99)))) {
              toast('Review the custom cancellation deadline and penalty.', 'error'); return;
            }
            cancellationPolicy = { type: 'custom', deadline_hours: deadline, penalty_mode: penaltyMode, ...(['flat', 'percent'].includes(penaltyMode) ? { penalty_value: penaltyValue } : {}) };
          } else if (cancellationType === 'requires_review') {
            const reason = String(fd.get('cancellation_reason') || '').trim();
            if (!reason) { toast('Explain why cancellation terms still require review.', 'error'); return; }
            cancellationPolicy = { type: 'requires_review', reason };
          } else cancellationPolicy = { type: cancellationType };
          const customCodes = fd.getAll('custom_inclusion').map((value) => String(value).trim().toLowerCase()).filter(Boolean);
          if (customCodes.some((value) => !/^[a-z0-9][a-z0-9_-]*$/.test(value))) { toast('Custom inclusion codes may use lowercase letters, numbers, hyphen and underscore.', 'error'); return; }
          const lifecycle = String(fd.get('lifecycle_status'));
          let activationAcknowledged;
          try { activationAcknowledged = pricingActivationAcknowledged(fd, lifecycle, plan); }
          catch (error) { toast(error.message, 'error'); return; }
          const target = {
            ...plan,
            code: String(fd.get('code') || '').trim().toLowerCase(),
            name_i18n: readI18n(fd, 'name'), description_i18n: readI18n(fd, 'description'),
            meal_plan_code: String(fd.get('meal_plan_code') || '').trim().toLowerCase() || null,
            cancellation_policy: cancellationPolicy,
            booking_mode_override: String(fd.get('booking_mode_override') || '') || null,
            price_inclusions: Core.normalizeStringSet([...fd.getAll('price_inclusion'), ...customCodes]),
            lifecycle_status: lifecycle, sort_order: Number(fd.get('sort_order')),
          };
          try {
            target.code = Core.validateCode(target.code, 'Rate Plan code');
            if (!Core.i18nText(target.name_i18n, 'en')) throw new Error('Rate Plan name in English is required.');
            if (lifecycle === 'active' && Core.LANGUAGES.some((language) => (
              !String(target.name_i18n[language] || '').trim() || !String(target.description_i18n[language] || '').trim()
            ))) throw new Error('Active Rate Plans require reviewed names and descriptions in PL, EN and HE. Save incomplete content as draft or inactive.');
            if (!Number.isInteger(target.sort_order) || target.sort_order < 0 || target.sort_order > 1000000) throw new Error('Sort order must be a whole number from 0 to 1000000.');
            const operationOptions = { activationAcknowledged };
            const operation = pricingOperationForTarget(state.pricingControl, 'rate_plan', existing, target, operationOptions);
            closeModal({ restoreFocus: false });
            await openReview(pricingReviewOptions({ title: existing ? 'Review Rate Plan changes' : 'Review new Rate Plan', entity: 'rate_plan', before: existing, after: target, operation, operationOptions, successMessage: existing ? 'Rate Plan updated.' : 'Rate Plan created as reviewed shadow configuration.', contextMessage: 'Cancellation and inclusions affect this exact normalized Rate Plan only. Payment and commission policies are separate and unchanged.' }));
          } catch (error) { toast(error.message, 'error'); }
        });
      },
    });
  }

  async function duplicatePricingPlan(planId) {
    const source = pricingEntityById('rate_plan', planId);
    if (!source || pricingHotelMutationLocked() || pricingEntryImmutable(source)) {
      requirePricingHotelMutationAccess();
      return;
    }
    const codeSuffix = `-copy-${source.id.slice(0, 6)}`;
    const nameSuffix = ' copy';
    const target = {
      ...Core.clone(source),
      id: Core.newUuid(),
      code: `${source.code.slice(0, 80 - codeSuffix.length)}${codeSuffix}`,
      name_i18n: Object.fromEntries(Object.entries(source.name_i18n).map(([language, value]) => (
        [language, `${String(value).slice(0, 240 - nameSuffix.length)}${nameSuffix}`]
      ))),
      lifecycle_status: 'draft',
      is_active: false,
      review_status: 'requires_review',
      sort_order: Math.min(1000000, Number(source.sort_order || 0) + 100),
      version: 0,
      immutable_contract: null,
      activation_blockers: [],
    };
    try {
      const operation = pricingOperationForTarget(state.pricingControl, 'rate_plan', null, target);
      await openReview(pricingReviewOptions({
        title: 'Review duplicated Rate Plan', entity: 'rate_plan', before: null, after: target,
        operation, successMessage: 'Rate Plan duplicated as a separate draft.',
        contextMessage: 'Only the Rate Plan business content is copied. No Room Rate product, activation, booking, payment or commission relationship is copied.',
      }));
    } catch (error) { toast(error.message, 'error'); }
  }

  function openPricingProductEditor(roomRateId = null) {
    const existing = roomRateId ? pricingEntityById('room_rate', roomRateId) : null;
    if (blockAcceptedHotelPricingEditor('Accepted Room Rate product', existing, existing ? pricingProductLabel(existing.id) : 'Room Rate product')) return;
    if (existing && pricingEntryImmutable(existing)) {
      openImmutablePricingView('Protected Room Rate', existing, pricingProductLabel(existing.id), `<section class="hotel-workspace-card"><p>${escapeHtml(existing.pricing_source.replaceAll('_', ' '))} is authoritative. Stored base: ${escapeHtml(formatMoney(existing.base_nightly_rate, existing.currency))}.</p></section>`);
      return;
    }
    const propertyCurrency = String(state.pricingControl.property.currency || '').trim().toUpperCase();
    if (!existing && !/^[A-Z]{3}$/.test(propertyCurrency)) {
      toast('Review the property currency before creating a Room Rate product.', 'error'); return;
    }
    const preferredRoomId = Core.normalizeUuid(state.pricingSelection.room_type_id);
    const rate = existing || {
      id: Core.newUuid(), hotel_id: state.pricingControl.hotel_id,
      room_type_id: preferredRoomId || null,
      rate_plan_id: null, pricing_schedule_id: null,
      base_nightly_rate: null, currency: propertyCurrency,
      external_redirect_url: null, lifecycle_status: 'draft', sort_order: 1000, version: 0,
    };
    if (!state.pricingControl.room_types.length || !state.pricingControl.rate_plans.length) {
      toast('Create at least one Room Type and Rate Plan before connecting a Room Rate product.', 'error'); return;
    }
    const scheduleOptions = state.pricingControl.pricing_schedules
      .filter((schedule) => schedule.application_scope === 'room_occupancy'
        || schedule.id === rate.pricing_schedule_id)
      .map((schedule) => {
        const nonmanual = pricingEntryIsNonmanualSource(schedule);
        const unavailable = schedule.application_scope !== 'room_occupancy'
          || schedule.currency !== rate.currency
          || nonmanual
          || (schedule.sharing_mode === 'independent'
            && schedule.linked_room_rate_ids.some((id) => id !== rate.id));
        const suffix = schedule.application_scope !== 'room_occupancy'
          ? 'reference only'
          : schedule.currency !== rate.currency
            ? 'other currency'
            : nonmanual
              ? 'clone to manual before attaching'
              : unavailable ? 'already linked' : '';
        return `<option value="${escapeAttr(schedule.id)}" ${schedule.id === rate.pricing_schedule_id ? 'selected' : ''} ${unavailable && schedule.id !== rate.pricing_schedule_id ? 'disabled' : ''}>${escapeHtml(Core.i18nText(schedule.name_i18n, pricingUiLanguage(), schedule.code))} · ${escapeHtml(pricingUiEnumLabel(schedule.sharing_mode))}${suffix ? ` · ${pricingUiHtml(suffix)}` : ''}</option>`;
      }).join('');
    openPricingModal({
      title: existing ? 'Edit Room Rate product' : 'Connect Room Type to Rate Plan',
      className: 'hotel-workspace-modal--wide',
      body: `<form id="hotelPricingProductForm" class="hotel-workspace-form">
        <div class="hotel-workspace-form-grid"><label class="admin-form-field"><span>Room Type</span><select name="room_type_id" ${existing ? 'disabled' : 'required'}><option value="" ${rate.room_type_id ? '' : 'selected'} disabled>${pricingUiHtml('Choose exact Room Type')}</option>${state.pricingControl.room_types.map((room) => `<option value="${escapeAttr(room.id)}" ${room.id === rate.room_type_id ? 'selected' : ''}>${escapeHtml(Core.i18nText(room.name_i18n, pricingUiLanguage(), room.code))}</option>`).join('')}</select>${!existing && preferredRoomId ? '<small>Preselected from the exact Room Type action you opened.</small>' : ''}</label><label class="admin-form-field"><span>Rate Plan</span><select name="rate_plan_id" ${existing ? 'disabled' : 'required'}><option value="" ${rate.rate_plan_id ? '' : 'selected'} disabled>${pricingUiHtml('Choose exact Rate Plan')}</option>${state.pricingControl.rate_plans.map((plan) => `<option value="${escapeAttr(plan.id)}" ${plan.id === rate.rate_plan_id ? 'selected' : ''}>${escapeHtml(Core.i18nText(plan.name_i18n, pricingUiLanguage(), plan.code))}</option>`).join('')}</select></label>
        <label class="admin-form-field"><span>Reusable pricing schedule</span><select name="pricing_schedule_id"><option value="">${pricingUiHtml('No linked schedule')}</option>${scheduleOptions}</select><small>${pricingUiHtml('Only same-currency manual room-occupancy schedules are newly attachable. Existing nonmanual links may be retained or detached, and their source can be cloned into a separate manual draft. A direct schedule-to-schedule switch is prohibited.')}</small></label>
        <label class="admin-form-field"><span>Stored base nightly rate</span><input name="base_nightly_rate" type="number" min="0" max="9999999999.99" step="0.01" value="${escapeAttr(rate.base_nightly_rate ?? '')}" required placeholder="Enter reviewed selling price" /><small>A linked schedule or active independent tiers makes this value non-authoritative.</small></label><label class="admin-form-field"><span>Currency</span><input name="currency" maxlength="3" value="${escapeAttr(rate.currency)}" required /></label><label class="admin-form-field"><span>External redirect URL</span><input name="external_redirect_url" type="url" maxlength="2048" value="${escapeAttr(rate.external_redirect_url || '')}" placeholder="Optional HTTPS URL" /></label><label class="admin-form-field"><span>Lifecycle</span><select name="lifecycle_status">${pricingLifecycleOptions(rate.lifecycle_status, rate)}</select></label><label class="admin-form-field"><span>Sort order</span><input name="sort_order" type="number" min="0" max="1000000" step="1" value="${escapeAttr(rate.sort_order)}" required /></label></div>
        <section class="hotel-pricing-link-review" data-pricing-link-impact aria-live="polite"></section>
        <label class="hotel-pricing-activation-ack" data-schedule-impact-ack hidden><input type="checkbox" name="shared_impact_acknowledged" /><span><strong>I reviewed every affected Room Rate link.</strong><small>This acknowledgement protects shared and independent schedule ownership.</small></span></label>
        ${pricingActivationMarkup(rate)}
      </form>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="hotelPricingProductForm">Review product</button>',
      onReady(overlay) {
        const form = overlay.querySelector('#hotelPricingProductForm');
        const scheduleInput = form.elements.pricing_schedule_id;
        const renderLinkImpact = () => {
          const beforeId = existing?.pricing_schedule_id || null;
          const afterId = Core.normalizeUuid(scheduleInput.value) || null;
          const changed = beforeId !== afterId;
          const schedule = state.pricingControl.pricing_schedules.find((entry) => entry.id === (afterId || beforeId));
          const labels = schedule?.linked_room_rate_ids.map(pricingProductLabel) || [];
          form.querySelector('[data-schedule-impact-ack]').hidden = !changed;
          const scheduleLabel = Core.i18nText(schedule?.name_i18n, pricingUiLanguage(), schedule?.code || pricingUiText('schedule'));
          const action = pricingUiText(afterId ? 'join' : 'leave');
          form.querySelector('[data-pricing-link-impact]').innerHTML = changed
            ? `<strong>${pricingUiHtml(beforeId ? 'Detach from {schedule}' : 'Attach to {schedule}', { schedule: scheduleLabel })}</strong><p>${pricingUiHtml('Current affected products: {products}. This exact product will {action} that link set.', { products: labels.join(' · ') || pricingUiText('none'), action })}</p>`
            : `<p>${pricingUiHtml('No pricing schedule link change.')}</p>`;
        };
        scheduleInput.addEventListener('change', renderLinkImpact);
        renderLinkImpact();
        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          const fd = new FormData(form);
          const beforeSchedule = existing?.pricing_schedule_id || null;
          const nextSchedule = Core.normalizeUuid(fd.get('pricing_schedule_id')) || null;
          if (beforeSchedule && nextSchedule && beforeSchedule !== nextSchedule) { toast('Detach and Save this product before attaching another schedule.', 'error'); return; }
          const lifecycle = String(fd.get('lifecycle_status'));
          let activationAcknowledged;
          try { activationAcknowledged = pricingActivationAcknowledged(fd, lifecycle, rate); }
          catch (error) { toast(error.message, 'error'); return; }
          const linkChanged = beforeSchedule !== nextSchedule;
          if (linkChanged && !fd.has('shared_impact_acknowledged')) { toast('Review and acknowledge the exact schedule link impact.', 'error'); return; }
          const baseRateRaw = String(fd.get('base_nightly_rate') || '').trim();
          const target = {
            ...rate,
            room_type_id: existing?.room_type_id || Core.normalizeUuid(fd.get('room_type_id')),
            rate_plan_id: existing?.rate_plan_id || Core.normalizeUuid(fd.get('rate_plan_id')),
            pricing_schedule_id: nextSchedule,
            base_nightly_rate: baseRateRaw === '' ? Number.NaN : Number(baseRateRaw),
            currency: String(fd.get('currency') || '').trim().toUpperCase(),
            external_redirect_url: String(fd.get('external_redirect_url') || '').trim() || null,
            lifecycle_status: lifecycle, sort_order: Number(fd.get('sort_order')),
          };
          if (!target.room_type_id || !target.rate_plan_id
              || !Core.isExactMoney(target.base_nightly_rate) || !/^[A-Z]{3}$/.test(target.currency)
              || !Number.isInteger(target.sort_order) || target.sort_order < 0
              || (target.external_redirect_url && !Core.isExactHttpsUrl(target.external_redirect_url))) {
            toast('Review the stored base rate, currency, HTTPS redirect and sort order.', 'error'); return;
          }
          const operationOptions = { activationAcknowledged, sharedImpactAcknowledged: fd.has('shared_impact_acknowledged') };
          try {
            const selectedSchedule = nextSchedule
              ? state.pricingControl.pricing_schedules.find((schedule) => schedule.id === nextSchedule)
              : null;
            if (selectedSchedule && (selectedSchedule.application_scope !== 'room_occupancy'
              || selectedSchedule.currency !== target.currency
              || (pricingEntryIsNonmanualSource(selectedSchedule)
                && selectedSchedule.id !== beforeSchedule)
              || (selectedSchedule.sharing_mode === 'independent'
                && selectedSchedule.linked_room_rate_ids.some((id) => id !== rate.id)))) {
              throw new Error('Choose a same-currency room-occupancy schedule that is available for this exact product.');
            }
            const selectedPlan = state.pricingControl.rate_plans.find((plan) => plan.id === target.rate_plan_id);
            const effectiveBookingMode = selectedPlan?.booking_mode_override || state.pricingControl.property.booking_mode;
            if (target.lifecycle_status === 'active' && effectiveBookingMode === 'external_redirect' && !target.external_redirect_url) {
              throw new Error('An active external-redirect product requires its exact reviewed HTTPS redirect URL.');
            }
            const operation = pricingOperationForTarget(state.pricingControl, 'room_rate', existing, target, operationOptions);
            const affectedSchedule = state.pricingControl.pricing_schedules.find((schedule) => schedule.id === (nextSchedule || beforeSchedule));
            const affectedLabels = affectedSchedule?.linked_room_rate_ids.map(pricingProductLabel) || [];
            closeModal({ restoreFocus: false });
            await openReview(pricingReviewOptions({ title: existing ? 'Review Room Rate product' : 'Review new Room Rate product', entity: 'room_rate', before: existing, after: target, operation, operationOptions, successMessage: existing ? 'Room Rate product updated.' : 'Room Rate product created as a shadow draft.', contextMessage: linkChanged ? pricingUiText('Schedule link impact reviewed: {products}. The exact link fingerprint is protected.', { products: affectedLabels.join(' · ') || pricingUiText('currently no linked products') }) : pricingUiText('The authoritative source is calculated on the server; browser totals and source labels are never trusted.') }));
          } catch (error) { toast(error.message, 'error'); }
        });
      },
    });
  }

  function duplicatePricingProduct(roomRateId) {
    const source = pricingEntityById('room_rate', roomRateId);
    if (!source || pricingHotelMutationLocked() || pricingEntryImmutable(source)) {
      requirePricingHotelMutationAccess();
      return;
    }
    const usedPairs = new Set(state.pricingControl.room_rates.map((rate) => `${rate.room_type_id}:${rate.rate_plan_id}`));
    const choices = [];
    state.pricingControl.room_types.forEach((room) => state.pricingControl.rate_plans.forEach((plan) => {
      if (!usedPairs.has(`${room.id}:${plan.id}`)) choices.push({ room, plan });
    }));
    if (!choices.length) { toast('Every Room Type / Rate Plan pair already has a product. Create another Room Type or Rate Plan first.', 'info'); return; }
    openPricingModal({
      title: 'Duplicate Room Rate product',
      body: `<form id="hotelDuplicatePricingProductForm" class="hotel-workspace-form"><section class="hotel-workspace-card"><span class="hotel-workspace-eyebrow">${pricingUiHtml('Source product')}</span><h4>${escapeHtml(pricingProductLabel(source.id))}</h4><p>${pricingUiHtml('Only the stored base price and currency are copied. The new product starts draft and inactive with no schedule link, independent tiers, external redirect, inventory, bookings or activation.')}</p></section><label class="admin-form-field"><span>${pricingUiHtml('Unused Room Type / Rate Plan pair')}</span><select name="pair" required><option value="" selected disabled>${pricingUiHtml('Choose exact unused pair')}</option>${choices.map(({ room, plan }) => `<option value="${escapeAttr(`${room.id}:${plan.id}`)}">${escapeHtml(Core.i18nText(room.name_i18n, pricingUiLanguage(), room.code))} · ${escapeHtml(Core.i18nText(plan.name_i18n, pricingUiLanguage(), plan.code))}</option>`).join('')}</select></label><label class="admin-form-field"><span>${pricingUiHtml('Stored base nightly rate')}</span><input name="base_nightly_rate" type="number" min="0" max="9999999999.99" step="0.01" value="${escapeAttr(source.base_nightly_rate)}" required /></label></form>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="hotelDuplicatePricingProductForm">Review duplicate</button>',
      onReady(overlay) {
        const form = overlay.querySelector('#hotelDuplicatePricingProductForm');
        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          const fd = new FormData(form);
          const [roomTypeId, ratePlanId] = String(fd.get('pair') || '').split(':');
          const baseRateRaw = String(fd.get('base_nightly_rate') || '').trim();
          const target = {
            ...Core.clone(source), id: Core.newUuid(), room_type_id: Core.normalizeUuid(roomTypeId),
            rate_plan_id: Core.normalizeUuid(ratePlanId), pricing_schedule_id: null,
            base_nightly_rate: baseRateRaw === '' ? Number.NaN : Number(baseRateRaw), external_redirect_url: null,
            lifecycle_status: 'draft', is_active: false, review_status: 'requires_review',
            independent_tiers: [], independent_tiers_fingerprint: null,
            sort_order: Math.min(1000000, Number(source.sort_order || 0) + 100),
            version: 0, immutable_contract: null, activation_blockers: [],
          };
          if (!target.room_type_id || !target.rate_plan_id || usedPairs.has(`${target.room_type_id}:${target.rate_plan_id}`)
              || !Core.isExactMoney(target.base_nightly_rate)) {
            toast('Choose an unused exact pair and a valid stored base rate.', 'error'); return;
          }
          try {
            const operation = pricingOperationForTarget(state.pricingControl, 'room_rate', null, target);
            closeModal({ restoreFocus: false });
            await openReview(pricingReviewOptions({
              title: 'Review duplicated Room Rate product', entity: 'room_rate', before: null, after: target,
              operation, successMessage: 'Room Rate product duplicated as an inert draft.',
              contextMessage: 'The exact target pair is unused. Schedule links, independent tiers, activation, inventory, bookings, rates beyond the stored base and external redirects are not copied.',
            }));
          } catch (error) { toast(error.message, 'error'); }
        });
      },
    });
  }

  function pricingTierEditorRow(tier = {}, options = {}) {
    const id = Core.normalizeUuid(tier.id) || Core.newUuid();
    const version = Number.isInteger(Number(tier.version)) ? Number(tier.version) : 0;
    return `<div class="hotel-pricing-tier-editor-row" data-pricing-tier-row data-tier-id="${escapeAttr(id)}" data-tier-version="${version}"><label class="admin-form-field"><span>${pricingUiHtml('Guests')}</span><input data-tier-guest type="number" min="1" max="50" step="1" value="${escapeAttr(tier.guest_count ?? '')}" required /></label><label class="admin-form-field"><span>${pricingUiHtml('From nights')}</span><input data-tier-threshold type="number" min="1" max="3650" step="1" value="${escapeAttr(tier.threshold_nights ?? '')}" required /></label><label class="admin-form-field"><span>${pricingUiHtml('Nightly selling price')}</span><input data-tier-rate type="number" min="0" max="9999999999.99" step="0.01" value="${escapeAttr(tier.nightly_rate ?? '')}" required /></label><label class="admin-checkbox-field"><input data-tier-active type="checkbox" ${tier.is_active === false ? '' : 'checked'} /><span>${pricingUiHtml('Enabled tier')}</span></label><button class="btn-secondary hotel-danger-action" type="button" data-remove-pricing-tier aria-label="${pricingUiAttr('Remove occupancy tier')}">${pricingUiHtml('Remove')}</button>${options.dormant ? `<small class="hotel-workspace-safety-note">${pricingUiHtml('Retained but dormant while a reusable schedule is linked.')}</small>` : ''}</div>`;
  }

  function bindPricingTierRows(form, options = {}) {
    const list = form.querySelector('[data-pricing-tier-list]');
    const bindRemove = (row) => row.querySelector('[data-remove-pricing-tier]')?.addEventListener('click', () => row.remove());
    list?.querySelectorAll('[data-pricing-tier-row]').forEach(bindRemove);
    form.querySelector('[data-add-pricing-tier]')?.addEventListener('click', () => {
      const holder = document.createElement('div');
      holder.innerHTML = pricingTierEditorRow({}, options);
      const row = holder.firstElementChild;
      list.append(row);
      bindRemove(row);
      row.querySelector('input')?.focus();
    });
  }

  function pricingTiersFromForm(form, parentKey, parentId, options = {}) {
    const tiers = Array.from(form.querySelectorAll('[data-pricing-tier-row]')).map((row) => ({
      id: Core.normalizeUuid(row.dataset.tierId),
      ...(options.hotelId ? { hotel_id: options.hotelId } : {}),
      [parentKey]: parentId,
      guest_count: Number(row.querySelector('[data-tier-guest]').value),
      threshold_nights: Number(row.querySelector('[data-tier-threshold]').value),
      nightly_rate: Number(row.querySelector('[data-tier-rate]').value),
      is_active: row.querySelector('[data-tier-active]').checked,
      version: Number(row.dataset.tierVersion || 0),
    }));
    const keys = new Set();
    for (const tier of tiers) {
      const key = `${tier.guest_count}:${tier.threshold_nights}`;
      if (!tier.id || !Number.isInteger(tier.guest_count) || tier.guest_count < 1
          || !Number.isInteger(tier.threshold_nights) || tier.threshold_nights < 1
          || !Core.isExactMoney(tier.nightly_rate)
          || keys.has(key)) throw new Error('Every occupancy / stay tier needs a unique positive guest count and threshold with a non-negative price.');
      keys.add(key);
    }
    return tiers.sort((a, b) => a.guest_count - b.guest_count || a.threshold_nights - b.threshold_nights || a.id.localeCompare(b.id));
  }

  function openPricingScheduleEditor(scheduleId = null) {
    const existing = scheduleId ? pricingEntityById('pricing_schedule', scheduleId) : null;
    if (blockAcceptedHotelPricingEditor('Accepted pricing schedule', existing, Core.i18nText(existing?.name_i18n, 'en', existing?.code || 'Pricing schedule'), existing ? pricingTierMatrixMarkup(existing.tiers, existing.currency) : '')) return;
    if (existing && existing.application_scope !== 'room_occupancy') {
      openImmutablePricingView('Reference pricing schedule', existing, Core.i18nText(existing.name_i18n, 'en', existing.code), '<section class="hotel-workspace-card"><p>Property booking-party schedules are parity/reference data and are not attachable or mutable in the Room pricing control plane.</p></section>');
      return;
    }
    if (existing && pricingEntryImmutable(existing)) {
      openImmutablePricingView('Protected pricing schedule', existing, Core.i18nText(existing.name_i18n, 'en', existing.code), pricingTierMatrixMarkup(existing.tiers, existing.currency));
      return;
    }
    const propertyCurrency = String(state.pricingControl.property.currency || '').trim().toUpperCase();
    if (!existing && !/^[A-Z]{3}$/.test(propertyCurrency)) {
      toast('Review the property currency before creating a pricing schedule.', 'error'); return;
    }
    const schedule = existing || {
      id: Core.newUuid(), hotel_id: state.pricingControl.hotel_id, code: '', name_i18n: {},
      application_scope: 'room_occupancy', currency: propertyCurrency,
      maximum_party_size: null, minimum_billable_occupancy: null, sharing_mode: null,
      lifecycle_status: 'draft', tiers: [], linked_room_rate_ids: [], version: 0,
    };
    const linkedLabels = schedule.linked_room_rate_ids.map(pricingProductLabel);
    openPricingModal({
      title: existing ? 'Edit pricing schedule' : 'Create pricing schedule draft',
      className: 'hotel-workspace-modal--wide',
      body: `<form id="hotelPricingScheduleForm" class="hotel-workspace-form">
        <input type="hidden" name="application_scope" value="room_occupancy" /><div class="hotel-workspace-form-grid"><label class="admin-form-field"><span>Internal code</span><input name="code" pattern="[a-z0-9](?:[a-z0-9_]|-)*" maxlength="80" value="${escapeAttr(schedule.code)}" required /></label><div class="admin-form-field"><span>${pricingUiHtml('Application')}</span><strong>${pricingUiHtml('Room occupancy')}</strong><small>${pricingUiHtml('Property booking-party schedules remain read-only parity/reference data.')}</small></div><label class="admin-form-field"><span>${pricingUiHtml('Sharing')}</span><select name="sharing_mode" required><option value="" ${schedule.sharing_mode ? '' : 'selected'} disabled>${pricingUiHtml('Choose schedule ownership')}</option><option value="independent" ${schedule.sharing_mode === 'independent' ? 'selected' : ''}>${pricingUiHtml('Independent · one Room product maximum')}</option><option value="shared" ${schedule.sharing_mode === 'shared' ? 'selected' : ''}>${pricingUiHtml('Shared · multiple products')}</option></select></label><label class="admin-form-field"><span>Currency</span><input name="currency" maxlength="3" value="${escapeAttr(schedule.currency)}" required /></label><label class="admin-form-field"><span>Maximum party size</span><input name="maximum_party_size" type="number" min="1" max="50" step="1" value="${escapeAttr(schedule.maximum_party_size ?? '')}" required placeholder="Enter reviewed maximum" /></label><label class="admin-form-field"><span>Minimum billable occupancy</span><input name="minimum_billable_occupancy" type="number" min="1" max="50" step="1" value="${escapeAttr(schedule.minimum_billable_occupancy ?? '')}" required placeholder="Enter reviewed minimum" /></label><label class="admin-form-field"><span>Lifecycle</span><select name="lifecycle_status">${pricingLifecycleOptions(schedule.lifecycle_status, schedule)}</select></label></div>
        ${i18nFields('name', 'Schedule name', schedule.name_i18n, 'input', 240)}
        <fieldset><legend>${pricingUiHtml('Occupancy / length-of-stay tiers')}</legend><p>${pricingUiHtml('The selected price applies to the complete stay. Configure a 1-night threshold only when the commercial contract explicitly supports one night.')}</p><div class="hotel-pricing-tier-editor" data-pricing-tier-list>${schedule.tiers.map((tier) => pricingTierEditorRow(tier)).join('')}</div><button class="btn-secondary" type="button" data-add-pricing-tier>${pricingUiHtml('+ Tier')}</button></fieldset>
        ${linkedLabels.length ? `<section class="hotel-pricing-link-review"><strong>${pricingUiHtml('Shared edit impact')}</strong><p>${escapeHtml(linkedLabels.join(' · '))}</p></section><label class="hotel-pricing-activation-ack"><input type="checkbox" name="shared_impact_acknowledged" /><span><strong>${pricingUiHtml(linkedLabels.length === 1 ? 'I reviewed all {count} linked product.' : 'I reviewed all {count} linked products.', { count: linkedLabels.length })}</strong><small>${pricingUiHtml('The exact link fingerprint must remain unchanged through Save.')}</small></span></label>` : ''}
        ${pricingActivationMarkup(schedule)}
      </form>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="hotelPricingScheduleForm">Review schedule</button>',
      onReady(overlay) {
        const form = overlay.querySelector('#hotelPricingScheduleForm');
        bindPricingTierRows(form);
        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          const fd = new FormData(form);
          const sharingMode = String(fd.get('sharing_mode'));
          if (!Core.PRICING_SCHEDULE_SHARING_MODES.includes(sharingMode)) { toast('Choose shared or independent schedule ownership.', 'error'); return; }
          if (sharingMode === 'independent' && schedule.linked_room_rate_ids.length > 1) { toast('Detach this shared schedule until at most one product remains before changing it to independent.', 'error'); return; }
          const lifecycle = String(fd.get('lifecycle_status'));
          let activationAcknowledged;
          try { activationAcknowledged = pricingActivationAcknowledged(fd, lifecycle, schedule); }
          catch (error) { toast(error.message, 'error'); return; }
          if (schedule.linked_room_rate_ids.length && !fd.has('shared_impact_acknowledged')) { toast('Review and acknowledge every linked Room Rate affected by this schedule edit.', 'error'); return; }
          let tiers;
          try { tiers = pricingTiersFromForm(form, 'schedule_id', schedule.id); }
          catch (error) { toast(error.message, 'error'); return; }
          const maximumPartyRaw = String(fd.get('maximum_party_size') || '').trim();
          const minimumBillableRaw = String(fd.get('minimum_billable_occupancy') || '').trim();
          const target = {
            ...schedule, code: String(fd.get('code') || '').trim().toLowerCase(), name_i18n: readI18n(fd, 'name'),
            application_scope: String(fd.get('application_scope')), sharing_mode: sharingMode,
            currency: String(fd.get('currency') || '').trim().toUpperCase(),
            maximum_party_size: maximumPartyRaw === '' ? Number.NaN : Number(maximumPartyRaw),
            minimum_billable_occupancy: minimumBillableRaw === '' ? Number.NaN : Number(minimumBillableRaw),
            lifecycle_status: lifecycle, tiers,
          };
          if (!/^[A-Z]{3}$/.test(target.currency) || !Core.i18nText(target.name_i18n, 'en')
              || !Number.isInteger(target.maximum_party_size) || target.maximum_party_size < 1 || target.maximum_party_size > 50
              || !Number.isInteger(target.minimum_billable_occupancy) || target.minimum_billable_occupancy < 1
              || target.minimum_billable_occupancy > target.maximum_party_size
              || tiers.some((tier) => tier.guest_count > target.maximum_party_size)) {
            toast('Review the English name, currency, party size, minimum billable occupancy and tier coverage.', 'error'); return;
          }
          try { target.code = Core.validateCode(target.code, 'Pricing schedule code'); }
          catch (error) { toast(error.message, 'error'); return; }
          const operationOptions = { activationAcknowledged, sharedImpactAcknowledged: fd.has('shared_impact_acknowledged') };
          try {
            const operation = pricingOperationForTarget(state.pricingControl, 'pricing_schedule', existing, target, operationOptions);
            closeModal({ restoreFocus: false });
            await openReview(pricingReviewOptions({ title: existing ? 'Review pricing schedule' : 'Review new pricing schedule', entity: 'pricing_schedule', before: existing, after: target, operation, operationOptions, successMessage: existing ? 'Pricing schedule updated.' : 'Pricing schedule created as a shadow draft.', contextMessage: linkedLabels.length ? pricingUiText('This complete tier-set replacement affects: {products}. The exact child and link fingerprints are protected.', { products: linkedLabels.join(' · ') }) : pricingUiText('This is a complete atomic tier-set Review. Missing tier coverage fails closed; base pricing is not used as a fallback.') }));
          } catch (error) { toast(error.message, 'error'); }
        });
      },
    });
  }

  function openProductTierEditor(roomRateId) {
    const rate = pricingEntityById('room_rate_tier_set', roomRateId);
    if (blockAcceptedHotelPricingEditor('Accepted occupancy / LOS tiers', rate, rate ? pricingProductLabel(rate.id) : 'Room Rate tiers', rate ? pricingTierMatrixMarkup(rate.independent_tiers, rate.currency) : '')) return;
    if (!rate || pricingEntryImmutable(rate)) { toast('This Room Rate tier set is not editable.', 'error'); return; }
    if (pricingTierSetIsNonmanual(rate)) {
      const sources = Array.from(new Set(Core.asArray(rate.independent_tiers).map((tier) => tier.source)));
      openImmutablePricingView(
        'Read-only occupancy / LOS tiers',
        rate,
        pricingProductLabel(rate.id),
        `<section class="hotel-workspace-card"><p>These exact tiers come from ${escapeHtml(sources.join(' · ').replaceAll('_', ' '))}. ADMIN-C cannot relabel or mutate provider-derived price rows.</p></section>${pricingTierMatrixMarkup(rate.independent_tiers, rate.currency)}`,
      );
      return;
    }
    const linked = Boolean(rate.pricing_schedule_id);
    openPricingModal({
      title: 'Independent occupancy / LOS tiers',
      className: 'hotel-workspace-modal--wide',
      body: `<form id="hotelProductTierForm" class="hotel-workspace-form"><section class="hotel-workspace-card"><span class="hotel-workspace-eyebrow">${escapeHtml(pricingProductLabel(rate.id))}</span><h4>${pricingUiHtml(linked ? 'Retained but dormant' : 'Independent tiers authoritative when enabled')}</h4><p>${pricingUiHtml(linked ? 'A reusable schedule is currently linked and remains authoritative. These tiers are retained for a future reviewed detach; editing them does not change the current source.' : 'If at least one tier is enabled, missing guest / threshold coverage fails closed and the base rate is not a fallback.')}</p></section><div class="hotel-pricing-tier-editor" data-pricing-tier-list>${rate.independent_tiers.map((tier) => pricingTierEditorRow(tier, { dormant: linked })).join('')}</div><button class="btn-secondary" type="button" data-add-pricing-tier>${pricingUiHtml('+ Tier')}</button></form>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="hotelProductTierForm">Review complete tier set</button>',
      onReady(overlay) {
        const form = overlay.querySelector('#hotelProductTierForm');
        bindPricingTierRows(form, { dormant: linked });
        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          let tiers;
          try { tiers = pricingTiersFromForm(form, 'room_rate_id', rate.id, { hotelId: state.pricingControl.hotel_id }); }
          catch (error) { toast(error.message, 'error'); return; }
          const target = { ...rate, tiers, independent_tiers: tiers };
          const operationOptions = {};
          try {
            const operation = pricingOperationForTarget(state.pricingControl, 'room_rate_tier_set', rate, target, operationOptions);
            closeModal({ restoreFocus: false });
            await openReview(pricingReviewOptions({ title: 'Review complete independent tier set', entity: 'room_rate_tier_set', before: rate, after: target, operation, operationOptions, successMessage: 'Independent Room Rate tiers updated atomically.', contextMessage: linked ? 'The linked reusable schedule remains authoritative. This exact full-set update only changes dormant retained tiers.' : 'The complete set is protected by its exact child fingerprint. No missing occupancy can silently fall back to the base rate.' }));
          } catch (error) { toast(error.message, 'error'); }
        });
      },
    });
  }

  function openPricingScheduleClone(scheduleId) {
    const source = pricingEntityById('pricing_schedule', scheduleId);
    if (!source) { toast('The source pricing schedule is no longer available.', 'error'); return; }
    if (blockAcceptedHotelPricingEditor('Accepted pricing schedule', source, Core.i18nText(source.name_i18n, 'en', source.code), pricingTierMatrixMarkup(source.tiers, source.currency))) return;
    if (source.application_scope !== 'room_occupancy') { toast('Only a room-occupancy schedule can be cloned into the Room pricing control plane.', 'error'); return; }
    const targetId = Core.newUuid();
    const targetTiers = source.tiers.map((tier) => ({
      ...Core.clone(tier), id: Core.newUuid(), schedule_id: targetId, version: 0,
    }));
    const linkedProducts = Core.asArray(source.linked_room_rate_ids).map(pricingProductLabel);
    const cloneSuffix = `-copy-${targetId.slice(0, 6)}`;
    const suggestedCode = pricingCloneCode(source.code, cloneSuffix);
    const suggestedNames = Object.fromEntries(Object.entries(source.name_i18n).map(
      ([language, label]) => [language, pricingCloneLabel(label, ' copy')],
    ));
    openPricingModal({
      title: 'Clone pricing schedule as draft',
      body: `<form id="hotelPricingScheduleCloneForm" class="hotel-workspace-form"><section class="hotel-workspace-card"><span class="hotel-workspace-eyebrow">${pricingUiHtml('Source schedule')}</span><h4>${escapeHtml(Core.i18nText(source.name_i18n, pricingUiLanguage(), source.code))}</h4><p>${pricingUiHtml(source.tiers.length === 1 ? '{count} exact tier will be copied into a new unlinked draft. Room Rate links, activation and legacy-protection identity are not copied.' : '{count} exact tiers will be copied into a new unlinked draft. Room Rate links, activation and legacy-protection identity are not copied.', { count: source.tiers.length })}</p>${linkedProducts.length ? `<div class="hotel-pricing-link-impact"><strong>${pricingUiHtml(linkedProducts.length === 1 ? '{count} source-linked product' : '{count} source-linked products', { count: linkedProducts.length })}</strong><span>${escapeHtml(linkedProducts.join(' · '))}</span></div>` : ''}</section><label class="admin-form-field"><span>${pricingUiHtml('New internal code')}</span><input name="code" pattern="[a-z0-9](?:[a-z0-9_]|-)*" maxlength="80" value="${escapeAttr(suggestedCode)}" required /></label>${i18nFields('name', pricingUiText('New schedule name'), suggestedNames, 'input', 240)}<label class="admin-form-field"><span>${pricingUiHtml('New schedule ownership')}</span><select name="sharing_mode" required><option value="" selected disabled>${pricingUiHtml('Choose shared or independent')}</option><option value="independent">${pricingUiHtml('Independent · one Room product maximum')}</option><option value="shared">${pricingUiHtml('Shared · reusable by multiple products')}</option></select><small>${pricingUiHtml('The clone starts draft and unlinked. This choice does not activate or attach it.')}</small></label>${linkedProducts.length ? `<label class="hotel-pricing-activation-ack"><input type="checkbox" name="shared_impact_acknowledged" /><span><strong>${pricingUiHtml('I reviewed the exact source link impact.')}</strong><small>${pricingUiHtml('The linked products above remain on the unchanged source schedule; the new clone starts unlinked.')}</small></span></label>` : ''}</form>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="hotelPricingScheduleCloneForm">Review clone</button>',
      onReady(overlay) {
        const form = overlay.querySelector('#hotelPricingScheduleCloneForm');
        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          const fd = new FormData(form);
          const values = {
            id: targetId, code: String(fd.get('code') || '').trim().toLowerCase(),
            name_i18n: readI18n(fd, 'name'), sharing_mode: String(fd.get('sharing_mode') || ''),
            tiers: Core.clone(targetTiers),
          };
          try {
            values.code = Core.validateCode(values.code, 'Pricing schedule code');
            if (!Core.i18nText(values.name_i18n, 'en')) throw new Error('Schedule name in English is required.');
            if (!Core.PRICING_SCHEDULE_SHARING_MODES.includes(values.sharing_mode)) throw new Error('Choose shared or independent ownership for the new schedule.');
            const sharedImpactAcknowledged = linkedProducts.length ? fd.has('shared_impact_acknowledged') : false;
            if (linkedProducts.length && !sharedImpactAcknowledged) throw new Error('Review and acknowledge every exact source-linked Room Rate before cloning.');
            const operation = Core.buildPricingScheduleCloneOperation(state.pricingControl, source, values, { sharedImpactAcknowledged });
            const target = {
              ...Core.clone(source), ...values, hotel_id: state.pricingControl.hotel_id,
              lifecycle_status: 'draft', linked_room_rate_ids: [], link_fingerprint: null,
              tiers: Core.clone(targetTiers),
              version: 0, immutable_contract: null, activation_blockers: [],
            };
            closeModal({ restoreFocus: false });
            await openReview(pricingReviewOptions({ title: 'Review schedule clone', entity: 'pricing_schedule', before: null, after: target, operation, operationOptions: { cloneSourceId: source.id, sharedImpactAcknowledged }, successMessage: pricingUiText('Pricing schedule cloned as an unlinked {mode} draft.', { mode: pricingUiEnumLabel(values.sharing_mode) }), contextMessage: pricingUiText('Source version {version}, its complete tier set and exact linked-product fingerprint are rechecked by the server. Existing Room Rate links remain untouched.', { version: source.version }) }));
          } catch (error) { toast(error.message, 'error'); }
        });
      },
    });
  }

  function pricingCloneForProductReviewOptions(control, source, rate, target, operations, options = {}) {
    const plan = Core.buildPricingControlPlan(control, operations);
    const correlationId = Core.newUuid();
    const idempotencyKey = Core.newUuid();
    const targetRate = { ...Core.clone(rate), pricing_schedule_id: target.id, lifecycle_status: 'inactive' };
    const sourceLinkedLabels = Core.asArray(source.linked_room_rate_ids).map((id) => (
      id === rate.id
        ? `${pricingProductLabel(id)} · ${pricingUiText('moves to clone')}`
        : `${pricingProductLabel(id)} · ${pricingUiText('remains on source')}`
    ));
    const rebuild = async (freshControl, allowMatch) => {
      const freshTarget = pricingEntityById('pricing_schedule', target.id, freshControl);
      const freshRate = pricingEntityById('room_rate', rate.id, freshControl);
      if (freshTarget || freshRate?.pricing_schedule_id === target.id) {
        const targetMatches = freshTarget && freshRate?.pricing_schedule_id === target.id
          && freshRate.lifecycle_status === 'inactive'
          && JSON.stringify(pricingAppliedStateForComparison('pricing_schedule', freshTarget, {
            id: target.id, hotelId: freshControl.hotel_id,
          })) === JSON.stringify(pricingAppliedStateForComparison('pricing_schedule', target, {
            id: target.id, hotelId: freshControl.hotel_id,
          }));
        if (allowMatch && targetMatches) return { matched: true };
        return { conflict: 'The atomic clone result is only partially present or differs from the reviewed target.' };
      }
      const freshSource = pricingEntityById('pricing_schedule', source.id, freshControl);
      if (!freshSource || !freshRate || freshRate.pricing_schedule_id !== freshSource.id
          || !freshSource.linked_room_rate_ids.includes(freshRate.id)) {
        return { conflict: 'The selected product is no longer linked to the exact source schedule.' };
      }
      const tierIdsByKey = new Map(Core.asArray(target.tiers).map((tier) => [`${tier.guest_count}:${tier.threshold_nights}`, tier.id]));
      const freshTiers = freshSource.tiers.map((tier) => ({
        ...Core.clone(tier),
        id: tierIdsByKey.get(`${tier.guest_count}:${tier.threshold_nights}`) || Core.newUuid(),
        schedule_id: target.id,
        version: 0,
      }));
      const freshTargetDraft = {
        ...Core.clone(freshSource), id: target.id, code: target.code,
        name_i18n: Core.clone(target.name_i18n), sharing_mode: 'independent',
        lifecycle_status: 'draft', is_active: false, review_status: 'requires_review',
        linked_room_rate_ids: [], link_fingerprint: null, tiers: freshTiers,
        version: 0, immutable_contract: null, activation_blockers: [],
      };
      const freshOperations = Core.buildPricingScheduleCloneForRoomRateOperations(
        freshControl, freshSource, freshRate, freshTargetDraft,
      );
      return {
        review: pricingCloneForProductReviewOptions(
          freshControl, freshSource, freshRate, freshTargetDraft, freshOperations,
          { afterStale: true },
        ),
      };
    };
    return {
      title: pricingUiText(options.afterStale ? 'Review fresh clone for this product' : 'Review clone for this product'),
      entity: 'schedule clone for product',
      before: {
        source_schedule: pricingStateForReview('pricing_schedule', source, { id: source.id, hotelId: control.hotel_id }),
        selected_product: pricingStateForReview('room_rate', rate, { id: rate.id, hotelId: control.hotel_id }),
      },
      after: {
        source_schedule: pricingUiText('Unchanged for sibling products'),
        cloned_schedule: pricingStateForReview('pricing_schedule', target, { id: target.id, hotelId: control.hotel_id }),
        selected_product: pricingStateForReview('room_rate', targetRate, { id: rate.id, hotelId: control.hotel_id }),
      },
      operations,
      contextMessage: [
        options.afterStale ? pricingUiText('The source or selected product changed after Review. This is a fresh explicit Review; nothing was retried.') : '',
        pricingUiText('One atomic transaction creates an independent inactive clone and relinks only the selected product, which is forced inactive. {impact}.', { impact: sourceLinkedLabels.join(' · ') }),
      ].filter(Boolean).join(' '),
      diagnostics: [
        { label: 'Source schedule', value: source.id },
        { label: 'Target schedule', value: target.id },
        { label: 'Selected Room Rate', value: rate.id },
        { label: 'Source tier set', value: source.tiers_fingerprint },
        { label: 'Source links', value: source.link_fingerprint },
      ],
      successMessage: pricingUiText('Independent pricing schedule cloned and linked to the selected inactive product.'),
      async onConfirm() {
        const result = await Repository.applyPricingControlPlan(plan, correlationId, idempotencyKey);
        state.pricingControl = result.pricing_control;
        state.pricingControlError = null;
        syncWorkspacePricing(result.pricing_control);
        return result;
      },
      async onStaleReview() {
        const freshControl = await Repository.getPricingControl(control.hotel_id);
        const result = await rebuild(freshControl, false);
        state.pricingControl = freshControl;
        syncWorkspacePricing(freshControl);
        if (result.conflict) {
          const error = new Error(result.conflict);
          error.userMessage = `${result.conflict} Nothing was overwritten or retried.`;
          throw error;
        }
        return result.review;
      },
      async onAmbiguousReview() {
        const freshControl = await Repository.getPricingControl(control.hotel_id);
        const result = await rebuild(freshControl, true);
        state.pricingControl = freshControl;
        syncWorkspacePricing(freshControl);
        if (result.matched) return { matched: true, message: 'The atomic clone and exact product relink are already committed. No mutation was retried.' };
        if (result.conflict) {
          const error = new Error(result.conflict);
          error.userMessage = `${result.conflict} No mutation was retried.`;
          throw error;
        }
        return result;
      },
    };
  }

  function openPricingScheduleCloneForProduct(roomRateId) {
    const rate = pricingEntityById('room_rate', roomRateId);
    const source = rate?.pricing_schedule_id
      ? pricingEntityById('pricing_schedule', rate.pricing_schedule_id)
      : null;
    if (!rate || !source) { toast('This exact Room Rate no longer has a reusable schedule to clone.', 'error'); return; }
    if (pricingHotelMutationLocked() || pricingEntryImmutable(rate)
        || (pricingEntryImmutable(source) && !pricingEntryIsNonmanualSource(source))) {
      requirePricingHotelMutationAccess();
      return;
    }
    const targetId = Core.newUuid();
    const targetTiers = source.tiers.map((tier) => ({
      ...Core.clone(tier), id: Core.newUuid(), schedule_id: targetId, version: 0,
    }));
    const siblings = source.linked_room_rate_ids.filter((id) => id !== rate.id).map(pricingProductLabel);
    const cloneSuffix = `-${rate.id.slice(0, 8)}-${targetId.slice(0, 6)}`;
    const suggestedCode = pricingCloneCode(source.code, cloneSuffix);
    const roomLabel = ` · ${pricingRoomLabel(rate.room_type_id)}`;
    const suggestedNames = Object.fromEntries(Object.entries(source.name_i18n).map(
      ([language, label]) => [language, pricingCloneLabel(label, roomLabel)],
    ));
    openPricingModal({
      title: 'Clone schedule for this product',
      className: 'hotel-workspace-modal--wide',
      body: `<form id="hotelPricingCloneForProductForm" class="hotel-workspace-form"><section class="hotel-workspace-card"><span class="hotel-workspace-eyebrow">${pricingUiHtml('Selected Room Rate')}</span><h4>${escapeHtml(pricingProductLabel(rate.id))}</h4><p>${pricingUiHtml('This product moves to a new independent inactive clone in the same atomic Save.')}</p></section><section class="hotel-workspace-card"><span class="hotel-workspace-eyebrow">${pricingUiHtml('Source impact')}</span><h4>${escapeHtml(Core.i18nText(source.name_i18n, pricingUiLanguage(), source.code))}</h4><p>${siblings.length ? pricingUiHtml('{products} remain linked to the unchanged source.', { products: siblings.join(' · ') }) : pricingUiHtml('No sibling product remains on the source after this exact relink.')}</p></section><label class="admin-form-field"><span>${pricingUiHtml('New internal code')}</span><input name="code" pattern="[a-z0-9](?:[a-z0-9_]|-)*" maxlength="80" value="${escapeAttr(suggestedCode)}" required /></label>${i18nFields('name', pricingUiText('New independent schedule name'), suggestedNames, 'input', 240)}<label class="hotel-pricing-activation-ack"><input type="checkbox" name="shared_impact_acknowledged" /><span><strong>${pricingUiHtml('I reviewed the selected product and every source-linked sibling.')}</strong><small>${pricingUiHtml('The target starts independent and draft; the selected product is forced inactive. No intermediate detach or second network mutation occurs.')}</small></span></label></form>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="hotelPricingCloneForProductForm">Review atomic clone</button>',
      onReady(overlay) {
        const form = overlay.querySelector('#hotelPricingCloneForProductForm');
        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          const fd = new FormData(form);
          if (!fd.has('shared_impact_acknowledged')) { toast('Review and acknowledge the exact source-link impact.', 'error'); return; }
          try {
            const target = {
              ...Core.clone(source), id: targetId,
              code: Core.validateCode(String(fd.get('code') || '').trim().toLowerCase(), 'Pricing schedule code'),
              name_i18n: readI18n(fd, 'name'), sharing_mode: 'independent',
              lifecycle_status: 'draft', is_active: false, review_status: 'requires_review',
              linked_room_rate_ids: [], link_fingerprint: null, tiers: Core.clone(targetTiers),
              version: 0, immutable_contract: null, activation_blockers: [],
            };
            if (!Core.i18nText(target.name_i18n, 'en')) throw new Error('Schedule name in English is required.');
            const operations = Core.buildPricingScheduleCloneForRoomRateOperations(
              state.pricingControl, source, rate, target,
            );
            closeModal({ restoreFocus: false });
            await openReview(pricingCloneForProductReviewOptions(
              state.pricingControl, source, rate, target, operations,
            ));
          } catch (error) { toast(error.message, 'error'); }
        });
      },
    });
  }

  function openPricingRuleEditor(ruleId = null) {
    const existing = ruleId ? pricingEntityById('rate_rule', ruleId) : null;
    if (blockAcceptedHotelPricingEditor('Accepted seasonal / weekday rule', existing, existing ? pricingProductLabel(existing.room_rate_id) : 'Seasonal / weekday rule')) return;
    if (existing && (pricingEntryImmutable(existing) || pricingProductIsImmutable(existing.room_rate_id))) {
      openImmutablePricingView('Protected seasonal rule', existing, pricingProductLabel(existing.room_rate_id), `<section class="hotel-workspace-card"><p>${escapeHtml(existing.valid_from)} → ${escapeHtml(existing.valid_to)} · ${escapeHtml(formatMoney(existing.nightly_rate, state.pricingControl.room_rates.find((rate) => rate.id === existing.room_rate_id)?.currency))}</p></section>`);
      return;
    }
    const editableProducts = state.pricingControl.room_rates.filter((rate) => !pricingEntryImmutable(rate));
    if (!editableProducts.length) { toast('No editable Room Rate product is available. Accepted legacy products are protected.', 'error'); return; }
    const rule = existing || {
      id: Core.newUuid(), hotel_id: state.pricingControl.hotel_id,
      room_rate_id: editableProducts.some((rate) => rate.id === state.pricingSelection.room_rate_id)
        ? state.pricingSelection.room_rate_id : null,
      valid_from: '', valid_to: '', weekdays: [],
      nightly_rate: null, minimum_stay: null, maximum_stay: null,
      closed_to_arrival: false, closed_to_departure: false, priority: null,
      is_active: false, version: 0,
    };
    const calendarRestrictions = rule.closed_to_arrival === true || rule.closed_to_departure === true;
    openPricingModal({
      title: existing ? 'Edit seasonal / weekday price' : 'Add seasonal / weekday price',
      className: 'hotel-workspace-modal--wide',
      body: `<form id="hotelPricingRuleForm" class="hotel-workspace-form"><label class="admin-form-field"><span>Exact Room Rate product</span><select name="room_rate_id" ${existing ? 'disabled' : 'required'}><option value="" ${rule.room_rate_id ? '' : 'selected'} disabled>${pricingUiHtml('Choose exact Room Rate product')}</option>${state.pricingControl.room_rates.map((rate) => `<option value="${escapeAttr(rate.id)}" ${rate.id === rule.room_rate_id ? 'selected' : ''}>${escapeHtml(pricingProductLabel(rate.id))}</option>`).join('')}</select>${!existing && rule.room_rate_id ? '<small>Preselected from the exact product context you opened.</small>' : ''}</label><div class="hotel-workspace-form-grid"><label class="admin-form-field"><span>Valid from</span><input name="valid_from" type="date" value="${escapeAttr(rule.valid_from)}" required /></label><label class="admin-form-field"><span>Valid to</span><input name="valid_to" type="date" value="${escapeAttr(rule.valid_to)}" required /></label><label class="admin-form-field"><span>Nightly selling price</span><input name="nightly_rate" type="number" min="0" max="9999999999.99" step="0.01" value="${escapeAttr(rule.nightly_rate ?? '')}" required placeholder="Enter reviewed selling price" /></label><label class="admin-form-field"><span>Priority</span><input name="priority" type="number" min="-32768" max="32767" step="1" value="${escapeAttr(rule.priority ?? '')}" required placeholder="Enter explicit priority" /></label><label class="admin-form-field"><span>Minimum stay</span><input name="minimum_stay" type="number" min="1" max="3650" step="1" value="${escapeAttr(rule.minimum_stay ?? '')}" placeholder="No override" /></label><label class="admin-form-field"><span>Maximum stay</span><input name="maximum_stay" type="number" min="1" max="3650" step="1" value="${escapeAttr(rule.maximum_stay ?? '')}" placeholder="No override" /></label></div><fieldset><legend>${pricingUiHtml('Weekdays')}</legend><div class="hotel-calendar-weekdays">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label, index) => `<label><input type="checkbox" name="weekday" value="${index + 1}" ${rule.weekdays.includes(index + 1) ? 'checked' : ''} /> ${pricingUiHtml(label)}</label>`).join('')}</div><small>Choose every exact weekday this selling-price rule should cover.</small></fieldset><label class="admin-checkbox-field"><input type="checkbox" name="is_active" ${rule.is_active ? 'checked' : ''} ${calendarRestrictions ? 'disabled' : ''} /><span>Enabled shadow rule</span></label>${calendarRestrictions ? '<section class="hotel-pricing-activation-blockers"><strong>Calendar-owned restriction</strong><p>This row contains closed-to-arrival or closed-to-departure semantics. ADMIN-C preserves them byte-for-byte and cannot disable the complete row. ADMIN-D owns that operational decision.</p></section>' : ''}<p class="hotel-workspace-safety-note">Arrival/departure closure fields are read-only and preserved exactly. They are not evaluated by this pricing preview. Equal-priority pricing overlap is rejected by the server.</p></form>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="hotelPricingRuleForm">Review rule</button>',
      onReady(overlay) {
        const form = overlay.querySelector('#hotelPricingRuleForm');
        Array.from(form.elements.room_rate_id.options).forEach((option) => {
          if (pricingProductIsImmutable(option.value)) {
            option.disabled = true;
            option.textContent = `${option.textContent} · ${pricingUiText('protected legacy price')}`;
          }
        });
        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          const fd = new FormData(form);
          const nightlyRateRaw = String(fd.get('nightly_rate') || '').trim();
          const priorityRaw = String(fd.get('priority') || '').trim();
          const target = {
            ...rule,
            room_rate_id: existing?.room_rate_id || Core.normalizeUuid(fd.get('room_rate_id')),
            valid_from: String(fd.get('valid_from')), valid_to: String(fd.get('valid_to')),
            weekdays: fd.getAll('weekday').map(Number).sort((a, b) => a - b),
            nightly_rate: nightlyRateRaw === '' ? Number.NaN : Number(nightlyRateRaw),
            minimum_stay: fd.get('minimum_stay') === '' ? null : Number(fd.get('minimum_stay')),
            maximum_stay: fd.get('maximum_stay') === '' ? null : Number(fd.get('maximum_stay')),
            closed_to_arrival: rule.closed_to_arrival === true,
            closed_to_departure: rule.closed_to_departure === true,
            priority: priorityRaw === '' ? Number.NaN : Number(priorityRaw),
            is_active: calendarRestrictions ? rule.is_active === true : fd.has('is_active'),
          };
          if (!target.room_rate_id || pricingProductIsImmutable(target.room_rate_id)) { toast('Choose an editable exact Room Rate product.', 'error'); return; }
          if (!/^\d{4}-\d{2}-\d{2}$/.test(target.valid_from) || !/^\d{4}-\d{2}-\d{2}$/.test(target.valid_to)
              || target.valid_to < target.valid_from || !target.weekdays.length
              || !Core.isExactMoney(target.nightly_rate)
              || !Number.isInteger(target.priority) || target.priority < -32768 || target.priority > 32767
              || (target.minimum_stay != null && (!Number.isInteger(target.minimum_stay) || target.minimum_stay < 1))
              || (target.maximum_stay != null && (!Number.isInteger(target.maximum_stay) || target.maximum_stay < 1))
              || (target.minimum_stay != null && target.maximum_stay != null && target.maximum_stay < target.minimum_stay)) {
            toast('Review the date range, weekdays, selling price, priority and stay limits.', 'error'); return;
          }
          try {
            const operation = pricingOperationForTarget(state.pricingControl, 'rate_rule', existing, target);
            closeModal({ restoreFocus: false });
            await openReview(pricingReviewOptions({ title: operation.action === 'disable' ? 'Review seasonal-rule disable' : existing ? 'Review seasonal / weekday rule' : 'Review new seasonal / weekday rule', entity: 'rate_rule', before: existing, after: target, operation, successMessage: operation.action === 'disable' ? 'Seasonal / weekday rule disabled.' : existing ? 'Seasonal / weekday price updated.' : 'Seasonal / weekday price created.', contextMessage: operation.action === 'disable' ? 'This status-only disable binds the complete price, stay and Calendar restriction state. No Calendar-owned CTA/CTD restriction is present.' : 'This complete rule is reviewed in the Pricing control plane. Calendar has no second price-rule writer.' }));
          } catch (error) { toast(error.message, 'error'); }
        });
      },
    });
  }

  function pricingSetClearField(name, label, row, options = {}) {
    const mode = row?.[`${name}_mode`] == null ? '' : String(row[`${name}_mode`]);
    return `<div class="hotel-pricing-set-clear"><label class="admin-form-field"><span>${pricingUiHtml(label)}</span><select name="${name}_mode" data-pricing-mode-for="${name}"><option value="" ${mode === '' ? 'selected' : ''}>${pricingUiHtml('No price/stay change')}</option><option value="set" ${mode === 'set' ? 'selected' : ''}>${pricingUiHtml('Set exact value')}</option><option value="clear" ${mode === 'clear' ? 'selected' : ''}>${pricingUiHtml('Clear configured override / inherit')}</option></select></label><label class="admin-form-field" data-pricing-value-for="${name}"><span>${pricingUiHtml(options.valueLabel || 'Value')}</span><input name="${name}" type="number" min="${options.min ?? 0}" max="${options.max ?? 9999999999.99}" step="${options.step || (options.integer ? 1 : 0.01)}" value="${escapeAttr(row?.[name] ?? '')}" /></label></div>`;
  }

  function bindPricingSetClearFields(form) {
    form.querySelectorAll('[data-pricing-mode-for]').forEach((select) => {
      const sync = () => {
        const input = form.elements[select.dataset.pricingModeFor];
        const wrapper = form.querySelector(`[data-pricing-value-for="${select.dataset.pricingModeFor}"]`);
        const set = select.value === 'set';
        input.disabled = !set;
        input.required = set;
        wrapper.classList.toggle('is-cleared', !set);
      };
      select.addEventListener('change', sync);
      sync();
    });
  }

  function openExactDatePriceEditor(exactDateId = null) {
    const existing = exactDateId ? pricingEntityById('exact_date_price', exactDateId) : null;
    if (blockAcceptedHotelPricingEditor('Accepted exact-date pricing', existing, existing ? `${pricingProductLabel(existing.room_rate_id)} · ${existing.stay_date}` : 'Exact-date pricing')) return;
    if (existing && (pricingEntryImmutable(existing) || pricingProductIsImmutable(existing.room_rate_id))) {
      openImmutablePricingView('Protected exact-date price', existing, `${pricingProductLabel(existing.room_rate_id)} · ${existing.stay_date}`, '<section class="hotel-workspace-card"><p>The accepted legacy pricing product and all effective price children remain frozen while legacy pricing is authoritative.</p></section>');
      return;
    }
    const editableProducts = state.pricingControl.room_rates.filter((rate) => !pricingEntryImmutable(rate));
    if (!editableProducts.length) { toast('No editable Room Rate product is available. Accepted legacy products are protected.', 'error'); return; }
    const row = existing || {
      id: Core.newUuid(), hotel_id: state.pricingControl.hotel_id,
      room_rate_id: editableProducts.some((rate) => rate.id === state.pricingSelection.room_rate_id)
        ? state.pricingSelection.room_rate_id : null,
      stay_date: '', nightly_rate_mode: null, nightly_rate: null,
      minimum_stay_mode: null, minimum_stay: null,
      maximum_stay_mode: null, maximum_stay: null,
      reason: '', expires_at: null, version: 0,
    };
    const existingPricingReason = existing?.pricing_reason || '';
    const existingPricingExpiry = existing?.pricing_expires_at
      ? new Date(existing.pricing_expires_at).toISOString().slice(0, 16)
      : '';
    const pricingProvenanceMarkup = existing
      ? `<section class="hotel-workspace-card"><span class="hotel-workspace-eyebrow">${pricingUiHtml('Exact pricing provenance')}</span><h4>${existing.pricing_configured ? pricingUiHtml(String(existing.pricing_source).replaceAll('_', ' ')) : pricingUiHtml('No pricing override author yet')}</h4><p>${existing.pricing_configured ? `${pricingUiHtml(String(existing.pricing_actor_type).replaceAll('_', ' '))} · ${escapeHtml(new Date(existing.pricing_updated_at).toLocaleString(document.documentElement.lang || 'en'))}` : pricingUiHtml('This may be an operational Calendar row. Calendar provenance is intentionally separate and is not presented as the source of a price.')}</p>${existing.pricing_reason ? `<small>${escapeHtml(existing.pricing_reason)}</small>` : ''}${existing.pricing_actor_id || existing.pricing_correlation_id ? `<details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary>${existing.pricing_actor_id ? `<code>${escapeHtml(existing.pricing_actor_id)}</code>` : ''}${existing.pricing_correlation_id ? `<code>${escapeHtml(existing.pricing_correlation_id)}</code>` : ''}</details>` : ''}</section>`
      : '';
    openPricingModal({
      title: existing ? 'Edit exact-date price' : 'Add exact-date price',
      className: 'hotel-workspace-modal--wide',
      body: `<form id="hotelExactDatePriceForm" class="hotel-workspace-form"><div class="hotel-workspace-form-grid"><label class="admin-form-field"><span>Exact Room Rate product</span><select name="room_rate_id" ${existing ? 'disabled' : 'required'}><option value="" ${row.room_rate_id ? '' : 'selected'} disabled>${pricingUiHtml('Choose exact Room Rate product')}</option>${state.pricingControl.room_rates.map((rate) => `<option value="${escapeAttr(rate.id)}" ${rate.id === row.room_rate_id ? 'selected' : ''}>${escapeHtml(pricingProductLabel(rate.id))}</option>`).join('')}</select>${!existing && row.room_rate_id ? '<small>Preselected from the exact product context you opened.</small>' : ''}</label><label class="admin-form-field"><span>Stay date</span><input name="stay_date" type="date" value="${escapeAttr(row.stay_date)}" ${existing ? 'disabled' : ''} required /></label></div>${pricingSetClearField('nightly_rate', 'Nightly selling price', row)}${pricingSetClearField('minimum_stay', 'Minimum stay', row, { min: 1, max: 3650, integer: true })}${pricingSetClearField('maximum_stay', 'Maximum stay', row, { min: 1, max: 3650, integer: true })}${pricingProvenanceMarkup}<fieldset><legend>Pricing audit context</legend><div class="hotel-workspace-form-grid"><label class="admin-form-field"><span>Reason for this price/stay configuration</span><textarea name="reason" maxlength="500" rows="3" required>${escapeHtml(existingPricingReason)}</textarea><small>Required for every exact-date price/stay Review, including explicit CLEAR. Operational Calendar reasons remain separate.</small></label><label class="admin-form-field"><span>Pricing override expires</span><input name="expires_at" type="datetime-local" value="${escapeAttr(existingPricingExpiry)}" /><small>Optional. If set, it must be a future instant and applies only to price/stay resolution.</small></label></div></fieldset>${existing?.shared_with_calendar ? '<p class="hotel-workspace-safety-note">This row also contains Calendar availability semantics. Pricing Save preserves closure, arrival/departure and availability fields byte-for-byte; this editor cannot disable or erase them.</p>' : ''}<p class="hotel-workspace-safety-note">No price/stay change preserves an unconfigured field as null. CLEAR is an explicit reviewed instruction and is never inferred.</p></form>`,
      footer: `${existing?.pricing_configured ? '<button class="btn-secondary hotel-danger-action" type="button" data-disable-exact-price>Review clearing all price/stay overrides</button>' : ''}<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="hotelExactDatePriceForm">Review exact date</button>`,
      onReady(overlay) {
        const form = overlay.querySelector('#hotelExactDatePriceForm');
        Array.from(form.elements.room_rate_id.options).forEach((option) => {
          if (pricingProductIsImmutable(option.value)) {
            option.disabled = true;
            option.textContent = `${option.textContent} · ${pricingUiText('protected legacy price')}`;
          }
        });
        bindPricingSetClearFields(form);
        overlay.querySelector('[data-disable-exact-price]')?.addEventListener('click', async () => {
          const target = {
            ...Core.clone(existing),
            nightly_rate_mode: null, nightly_rate: null,
            minimum_stay_mode: null, minimum_stay: null,
            maximum_stay_mode: null, maximum_stay: null,
            pricing_configured: false,
          };
          try {
            const operationOptions = { action: 'disable' };
            const operation = pricingOperationForTarget(
              state.pricingControl, 'exact_date_price', existing, target, operationOptions,
            );
            closeModal({ restoreFocus: false });
            await openReview(pricingReviewOptions({
              title: 'Review clearing exact-date pricing', entity: 'exact_date_price',
              before: existing, after: target, operation, operationOptions,
              successMessage: existing.shared_with_calendar
                ? 'Price/stay overrides cleared; the operational Calendar row remains.'
                : 'Price-only exact-date row removed.',
              contextMessage: existing.shared_with_calendar
                ? 'All six price/stay fields are cleared in one reviewed action. Closure, CTA, CTD and inventory semantics remain byte-for-byte on the same exact Calendar row.'
                : 'This exact row contains price/stay configuration only. The server may remove it after binding its full reviewed original state.',
            }));
          } catch (error) { toast(error.message, 'error'); }
        });
        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          const fd = new FormData(form);
          const fieldValue = (name, integer = false) => {
            const mode = String(fd.get(`${name}_mode`));
            if (mode === '') return { mode: null, value: null };
            if (mode === 'clear') return { mode, value: null };
            const rawValue = String(fd.get(name) || '').trim();
            const value = rawValue === '' ? Number.NaN : Number(rawValue);
            if (mode !== 'set' || (integer ? (!Number.isInteger(value) || value < 1) : !Core.isExactMoney(value))) throw new Error(pricingUiText('{field} is invalid.', { field: pricingUiEnumLabel(name) }));
            return { mode, value };
          };
          let nightly;
          let minimum;
          let maximum;
          try { nightly = fieldValue('nightly_rate'); minimum = fieldValue('minimum_stay', true); maximum = fieldValue('maximum_stay', true); }
          catch (error) { toast(error.message, 'error'); return; }
          if (![nightly.mode, minimum.mode, maximum.mode].some((mode) => mode !== null)) { toast('Configure at least one exact-date price or stay field before Review.', 'error'); return; }
          if (minimum.mode === 'set' && maximum.mode === 'set' && maximum.value < minimum.value) { toast('Maximum stay cannot be below minimum stay.', 'error'); return; }
          const requestedRoomRateId = existing?.room_rate_id || Core.normalizeUuid(fd.get('room_rate_id'));
          const requestedStayDate = existing?.stay_date || String(fd.get('stay_date'));
          const expiryRaw = String(fd.get('expires_at') || '').trim();
          const expiryMillis = expiryRaw ? Date.parse(expiryRaw) : Number.NaN;
          if (expiryRaw && !Number.isFinite(expiryMillis)) {
            toast('Pricing expiry must be a valid future date and time.', 'error'); return;
          }
          const exactExisting = existing || state.pricingControl.exact_date_prices.find((candidate) => (
            candidate.room_rate_id === requestedRoomRateId && candidate.stay_date === requestedStayDate
          )) || null;
          const target = {
            ...(exactExisting || row),
            id: exactExisting?.id || row.id,
            room_rate_id: requestedRoomRateId,
            stay_date: requestedStayDate,
            nightly_rate_mode: nightly.mode, nightly_rate: nightly.value,
            minimum_stay_mode: minimum.mode, minimum_stay: minimum.value,
            maximum_stay_mode: maximum.mode, maximum_stay: maximum.value,
            reason: String(fd.get('reason') || '').trim(),
            expires_at: expiryRaw ? new Date(expiryMillis).toISOString() : null,
          };
          if (!target.room_rate_id || pricingProductIsImmutable(target.room_rate_id)) { toast('Choose an editable exact Room Rate product.', 'error'); return; }
          if (!/^\d{4}-\d{2}-\d{2}$/.test(target.stay_date) || !target.reason
              || target.reason.length > 500
              || (target.expires_at && Date.parse(target.expires_at) <= Date.now())) {
            toast('Stay date, a concise audit reason and any future pricing expiry are required.', 'error'); return;
          }
          try {
            const operation = pricingOperationForTarget(state.pricingControl, 'exact_date_price', exactExisting, target);
            closeModal({ restoreFocus: false });
            await openReview(pricingReviewOptions({ title: exactExisting ? 'Review exact-date price' : 'Review new exact-date price', entity: 'exact_date_price', before: exactExisting, after: target, operation, successMessage: exactExisting ? 'Exact-date price updated.' : 'Exact-date price created.', contextMessage: exactExisting?.shared_with_calendar ? 'The existing exact Room/date row was reused. Only price and stay SET/CLEAR fields change; Calendar closure, CTA, CTD and availability semantics are preserved byte-for-byte.' : 'This price-only editor writes no Calendar closure, CTA, CTD or inventory state.' }));
          } catch (error) { toast(error.message, 'error'); }
        });
      },
    });
  }

  function pricingAllocationItemEditor(item = {}) {
    const id = Core.normalizeUuid(item.id) || Core.newUuid();
    const physical = Core.asArray(item.allocated_guest_counts).length
      ? Core.asArray(item.allocated_guest_counts).join(', ')
      : item.allocated_guest_count == null ? '' : String(item.allocated_guest_count);
    const priced = Core.asArray(item.pricing_guest_counts).length
      ? Core.asArray(item.pricing_guest_counts).join(', ')
      : item.pricing_guest_count == null ? '' : String(item.pricing_guest_count);
    return `<div class="hotel-pricing-allocation-item-editor" data-pricing-allocation-item data-item-id="${escapeAttr(id)}"><label class="admin-form-field"><span>${pricingUiHtml('Room Type')}</span><select data-allocation-room required><option value="" ${item.room_type_id ? '' : 'selected'} disabled>${pricingUiHtml('Choose exact Room Type')}</option>${state.pricingControl.room_types.map((room) => `<option value="${escapeAttr(room.id)}" ${room.id === item.room_type_id ? 'selected' : ''}>${escapeHtml(`${Core.i18nText(room.name_i18n, pricingUiLanguage(), room.code)} · ${pricingRoomOperationalLabel(room.id)}`)}</option>`).join('')}</select></label><label class="admin-form-field"><span>${pricingUiHtml('Units required')}</span><input data-allocation-units type="number" min="1" max="50" step="1" value="${escapeAttr(item.units_required ?? '')}" required placeholder="${pricingUiAttr('Enter units')}" /></label><label class="admin-form-field"><span>${pricingUiHtml('Physical guests per unit')}</span><input data-allocation-physical value="${escapeAttr(physical)}" placeholder="${pricingUiAttr('For example 3, 2')}" /><small>${pricingUiHtml('Comma-separated exact per-unit counts. Leave blank only for customer choice.')}</small></label><label class="admin-form-field"><span>${pricingUiHtml('Pricing guests per unit')}</span><input data-allocation-priced value="${escapeAttr(priced)}" placeholder="${pricingUiAttr('For example 2, 2')}" /><small>${pricingUiHtml('May differ from physical allocation only under an explicitly reviewed commercial contract.')}</small></label><label class="admin-form-field"><span>${pricingUiHtml('Sort order')}</span><input data-allocation-sort type="number" min="0" max="1000000" step="1" value="${escapeAttr(item.sort_order ?? 100)}" required /></label><button class="btn-secondary hotel-danger-action" type="button" data-remove-allocation-item>${pricingUiHtml('Remove')}</button></div>`;
  }

  function bindPricingAllocationItems(form) {
    const list = form.querySelector('[data-pricing-allocation-items]');
    const bind = (row) => row.querySelector('[data-remove-allocation-item]')?.addEventListener('click', () => row.remove());
    list.querySelectorAll('[data-pricing-allocation-item]').forEach(bind);
    form.querySelector('[data-add-allocation-item]')?.addEventListener('click', () => {
      const holder = document.createElement('div');
      holder.innerHTML = pricingAllocationItemEditor({ sort_order: (list.children.length + 1) * 100 });
      const row = holder.firstElementChild;
      list.append(row); bind(row); row.querySelector('select')?.focus();
    });
  }

  function pricingAllocationItemsFromForm(form, ruleId, mode) {
    const parseCounts = (value) => {
      const text = String(value || '').trim();
      if (!text) return null;
      const values = text.split(',').map((entry) => Number(entry.trim()));
      if (values.some((entry) => !Number.isInteger(entry) || entry < 1)) throw new Error('Per-unit guest counts must be comma-separated positive whole numbers.');
      return values;
    };
    const items = Array.from(form.querySelectorAll('[data-pricing-allocation-item]')).map((row) => {
      const units = Number(row.querySelector('[data-allocation-units]').value);
      const physical = parseCounts(row.querySelector('[data-allocation-physical]').value);
      const priced = parseCounts(row.querySelector('[data-allocation-priced]').value);
      if (!Number.isInteger(units) || units < 1 || units > 50) throw new Error('Units required must be a whole number from 1 to 50.');
      if (mode === 'required_bundle' && (!physical || !priced)) throw new Error('Required bundles need exact physical and pricing guests per unit.');
      if (mode === 'customer_choice' && (units !== 1 || physical || priced)) throw new Error('Customer-choice options use one unit and requested occupancy; leave both per-unit guest fields blank.');
      if ((physical && physical.length !== units) || (priced && priced.length !== units)) throw new Error('Per-unit guest-count entries must match Units required exactly.');
      return {
        id: Core.normalizeUuid(row.dataset.itemId), hotel_id: state.pricingControl.hotel_id,
        allocation_rule_id: ruleId,
        room_type_id: Core.normalizeUuid(row.querySelector('[data-allocation-room]').value),
        units_required: units,
        allocated_guest_count: physical ? physical.reduce((sum, value) => sum + value, 0) : null,
        pricing_guest_count: priced ? priced.reduce((sum, value) => sum + value, 0) : null,
        allocated_guest_counts: physical,
        pricing_guest_counts: priced,
        sort_order: Number(row.querySelector('[data-allocation-sort]').value),
      };
    });
    if (!items.length) throw new Error('Add at least one exact Room Type allocation item.');
    if (new Set(items.map((item) => item.room_type_id)).size !== items.length) throw new Error('Each Room Type may appear once inside an allocation rule.');
    if (items.some((item) => !item.id || !item.room_type_id || !Number.isInteger(item.sort_order) || item.sort_order < 0)) throw new Error('Every allocation item needs an exact Room Type and valid sort order.');
    return items;
  }

  function openPricingAllocationEditor(ruleId = null) {
    const existing = ruleId ? pricingEntityById('allocation_rule', ruleId) : null;
    if (blockAcceptedHotelPricingEditor('Accepted allocation rule', existing, existing ? `${existing.min_guest_count}–${existing.max_guest_count} guests` : 'Allocation rule')) return;
    if (existing && pricingEntryImmutable(existing)) {
      openImmutablePricingView('Protected allocation rule', existing, `${existing.min_guest_count}–${existing.max_guest_count} guests`, `<section class="hotel-workspace-card"><ul>${Core.asArray(existing.items).map((item) => `<li>${escapeHtml(pricingRoomLabel(item.room_type_id))} · ${Number(item.units_required)} unit(s) · physical ${escapeHtml(Core.asArray(item.allocated_guest_counts).join(' + ') || item.allocated_guest_count || 'customer choice')} · priced ${escapeHtml(Core.asArray(item.pricing_guest_counts).join(' + ') || item.pricing_guest_count || 'requested occupancy')}</li>`).join('')}</ul></section>`);
      return;
    }
    if (!state.pricingControl.room_types.length) { toast('Create a Room Type before adding allocation rules.', 'error'); return; }
    const rule = existing || {
      id: Core.newUuid(), hotel_id: state.pricingControl.hotel_id,
      code: '', allocation_mode: null, min_guest_count: null, max_guest_count: null,
      lifecycle_status: 'draft', sort_order: 1000, items: [], version: 0,
    };
    openPricingModal({
      title: existing ? 'Edit guest allocation rule' : 'Create guest allocation rule',
      className: 'hotel-workspace-modal--wide',
      body: `<form id="hotelPricingAllocationForm" class="hotel-workspace-form"><div class="hotel-workspace-form-grid"><label class="admin-form-field"><span>Internal code</span><input name="code" pattern="[a-z0-9](?:[a-z0-9_]|-)*" maxlength="80" value="${escapeAttr(rule.code)}" required /></label><label class="admin-form-field"><span>${pricingUiHtml('Allocation behavior')}</span><select name="allocation_mode" required><option value="" ${rule.allocation_mode ? '' : 'selected'} disabled>${pricingUiHtml('Choose allocation behavior')}</option><option value="customer_choice" ${rule.allocation_mode === 'customer_choice' ? 'selected' : ''}>${pricingUiHtml('Customer chooses one Room Type')}</option><option value="required_bundle" ${rule.allocation_mode === 'required_bundle' ? 'selected' : ''}>${pricingUiHtml('Required multi-room bundle')}</option></select></label><label class="admin-form-field"><span>Guests from</span><input name="min_guest_count" type="number" min="1" max="50" step="1" value="${escapeAttr(rule.min_guest_count ?? '')}" required placeholder="Enter reviewed minimum" /></label><label class="admin-form-field"><span>Guests to</span><input name="max_guest_count" type="number" min="1" max="50" step="1" value="${escapeAttr(rule.max_guest_count ?? '')}" required placeholder="Enter reviewed maximum" /></label><label class="admin-form-field"><span>Lifecycle</span><select name="lifecycle_status">${pricingLifecycleOptions(rule.lifecycle_status, rule)}</select></label><label class="admin-form-field"><span>Sort order</span><input name="sort_order" type="number" min="0" max="1000000" step="1" value="${escapeAttr(rule.sort_order)}" required /></label></div><fieldset><legend>Exact Room Type allocation</legend><div class="hotel-pricing-allocation-item-list" data-pricing-allocation-items>${rule.items.map(pricingAllocationItemEditor).join('')}</div><button class="btn-secondary" type="button" data-add-allocation-item>+ Room Type</button><small>Add each exact Room Type explicitly. No Room, unit count or guest allocation is inferred.</small></fieldset>${pricingActivationMarkup(rule)}</form>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="hotelPricingAllocationForm">Review allocation</button>',
      onReady(overlay) {
        const form = overlay.querySelector('#hotelPricingAllocationForm');
        bindPricingAllocationItems(form);
        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          const fd = new FormData(form);
          const lifecycle = String(fd.get('lifecycle_status'));
          let activationAcknowledged;
          try { activationAcknowledged = pricingActivationAcknowledged(fd, lifecycle, rule); }
          catch (error) { toast(error.message, 'error'); return; }
          const mode = String(fd.get('allocation_mode'));
          if (!Core.ROOM_ALLOCATION_MODES.includes(mode)) { toast('Choose an explicit allocation behavior.', 'error'); return; }
          let items;
          try { items = pricingAllocationItemsFromForm(form, rule.id, mode); }
          catch (error) { toast(error.message, 'error'); return; }
          const minimumGuestsRaw = String(fd.get('min_guest_count') || '').trim();
          const maximumGuestsRaw = String(fd.get('max_guest_count') || '').trim();
          const target = {
            ...rule, code: String(fd.get('code') || '').trim().toLowerCase(), allocation_mode: mode,
            min_guest_count: minimumGuestsRaw === '' ? Number.NaN : Number(minimumGuestsRaw),
            max_guest_count: maximumGuestsRaw === '' ? Number.NaN : Number(maximumGuestsRaw),
            lifecycle_status: lifecycle, sort_order: Number(fd.get('sort_order')), items,
          };
          if (!Number.isInteger(target.min_guest_count) || !Number.isInteger(target.max_guest_count)
              || target.min_guest_count < 1 || target.max_guest_count > 50 || target.max_guest_count < target.min_guest_count
              || !Number.isInteger(target.sort_order) || target.sort_order < 0) {
            toast('Review the guest range and sort order.', 'error'); return;
          }
          try { target.code = Core.validateCode(target.code, 'Allocation rule code'); }
          catch (error) { toast(error.message, 'error'); return; }
          const operationOptions = { activationAcknowledged };
          try {
            const operation = pricingOperationForTarget(state.pricingControl, 'allocation_rule', existing, target, operationOptions);
            closeModal({ restoreFocus: false });
            await openReview(pricingReviewOptions({ title: existing ? 'Review guest allocation' : 'Review new guest allocation', entity: 'allocation_rule', before: existing, after: target, operation, operationOptions, successMessage: existing ? 'Guest allocation updated.' : 'Guest allocation created as a shadow draft.', contextMessage: 'Physical guest counts and pricing occupancy are displayed separately. The complete item set is protected by its exact fingerprint.' }));
          } catch (error) { toast(error.message, 'error'); }
        });
      },
    });
  }

  function modalMarkup(title, body, footer = '') {
    return `<div class="hotel-workspace-modal__backdrop" data-hotel-modal-close></div>
      <section class="hotel-workspace-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="hotelWorkspaceModalTitle">
        <header><div><span class="hotel-workspace-eyebrow">Hotels 2.0 Admin</span><h3 id="hotelWorkspaceModalTitle">${escapeHtml(title)}</h3></div><button type="button" class="hotel-workspace-modal__close" data-hotel-modal-close aria-label="Close">×</button></header>
        <div class="hotel-workspace-modal__body">${body}</div>
        <footer>${footer || '<button class="btn-secondary" type="button" data-hotel-modal-close>Close</button>'}</footer>
      </section>`;
  }

  function openModal({ title, body, footer = '', onReady = null, onClose = null, className = '' }) {
    closeModal({ restoreFocus: false });
    state.lastFocused = document.activeElement;
    const overlay = document.createElement('div');
    overlay.className = `hotel-workspace-modal ${className}`.trim();
    if (root.CEHotelDesk && isPublishedPilot(state.workspace?.property)) overlay.classList.add('cehd-native');
    if (overlay.classList.contains('cehd-native')) {
      const language = pricingUiLanguage();
      const names = new Map([
        [pricingUiText('Start Admin independent pricing Review'), {pl:'Edytuj ceny za noc', en:'Edit nightly rates', he:'עריכת מחירים ללילה'}],
        ['Edit Room Type', {pl:'Edytuj apartament', en:'Edit apartment', he:'עריכת דירה'}],
        ['Add Room Type', {pl:'Dodaj apartament', en:'Add apartment', he:'הוספת דירה'}],
      ]);
      const simple = names.get(title);
      if (simple) title = simple[language] || simple.en;
    }
    overlay.innerHTML = modalMarkup(title, body, footer);
    if (overlay.classList.contains('cehd-native')) {
      const titleArea = overlay.querySelector('.hotel-workspace-eyebrow');
      titleArea.textContent = propertyTitle(state.workspace.property);
      const closeLabel = ({pl:'Zamknij',he:'סגירה'})[pricingUiLanguage()] || 'Close';
      overlay.querySelector('.hotel-workspace-modal__close').setAttribute('aria-label',closeLabel);
      if (!footer) overlay.querySelector('footer button').textContent=closeLabel;
    }
    document.body.appendChild(overlay);
    overlay.hotelWorkspaceOnClose = typeof onClose === 'function' ? onClose : null;
    document.body.classList.add('hotel-workspace-modal-open');
    state.modal = overlay;
    overlay.querySelectorAll('[data-hotel-modal-close]').forEach((button) => button.addEventListener('click', (event) => {
      if (event.currentTarget.classList.contains('hotel-workspace-modal__backdrop') && event.target !== event.currentTarget) return;
      closeModal();
    }));
    onReady?.(overlay);
    requestAnimationFrame(() => {
      if (state.modal !== overlay) return;
      const focusTarget = overlay.querySelector('[autofocus]') || overlay.querySelector('.hotel-workspace-modal__close');
      focusTarget?.focus?.();
    });
    return overlay;
  }

  function openPricingModal(options) {
    const onReady = options?.onReady;
    return openModal({
      ...options,
      title: pricingUiText(options?.title),
      onReady(overlay) {
        overlay.dataset.pricingUi = 'true';
        localizePricingUi(overlay);
        onReady?.(overlay);
        localizePricingUi(overlay);
      },
    });
  }

  function setModalSaving(overlay, saving) {
    if (!overlay) return;
    overlay.dataset.saving = saving ? 'true' : 'false';
    overlay.querySelectorAll('[data-hotel-modal-close]').forEach((control) => {
      control.setAttribute('aria-disabled', saving ? 'true' : 'false');
      if ('disabled' in control) control.disabled = Boolean(saving);
    });
  }

  function closeModal(options = {}) {
    const overlay = state.modal;
    if (!overlay) return;
    if (overlay.dataset.saving === 'true' && options.force !== true) return;
    const onClose = overlay.hotelWorkspaceOnClose;
    overlay.remove();
    state.modal = null;
    state.pendingReview = null;
    document.body.classList.remove('hotel-workspace-modal-open');
    if (!options.skipCleanup && typeof onClose === 'function') {
      Promise.resolve(onClose()).catch((error) => console.error('Failed to clean pending Hotel workspace media:', error));
    }
    if (options.restoreFocus !== false) state.lastFocused?.focus?.();
  }

  function reviewFieldLabel(value) {
    return String(value || 'value').replaceAll('_', ' ').replace(/\bi18n\b/gi, '').replace(/\s+/g, ' ').trim();
  }

  function reviewValueMarkup(value, field = '', depth = 0) {
    if (value == null || value === '') return '<span class="hotel-review-empty">Not specified</span>';
    if (typeof value === 'boolean') return `<span>${value ? 'Yes' : 'No'}</span>`;
    if (typeof value === 'number') return `<span>${escapeHtml(value)}</span>`;
    if (typeof value === 'string') {
      if (/^https?:\/\//i.test(value) && /(gallery|photo|image|cover)/i.test(field)) {
        return `<span class="hotel-review-media-value"><img src="${escapeAttr(value)}" alt="" loading="lazy" /><span>${escapeHtml(mediaFileLabel(value))}</span></span>`;
      }
      return `<span dir="auto">${escapeHtml(value)}</span>`;
    }
    if (Array.isArray(value)) {
      if (!value.length) return '<span class="hotel-review-empty">None</span>';
      if (value.every((entry) => typeof entry === 'string' && /^https?:\/\//i.test(entry))) {
        return `<div class="hotel-review-media-list">${value.map((url, index) => `<figure><img src="${escapeAttr(url)}" alt="Reviewed image ${index + 1}" loading="lazy" /><figcaption>${index + 1}. ${escapeHtml(mediaFileLabel(url))}</figcaption></figure>`).join('')}</div>`;
      }
      return `<ol class="hotel-review-value-list">${value.map((entry) => `<li>${reviewValueMarkup(entry, field, depth + 1)}</li>`).join('')}</ol>`;
    }
    const entries = Object.entries(Core.asObject(value)).filter(([key]) => !['created_at', 'updated_at', 'version'].includes(key));
    if (!entries.length) return '<span class="hotel-review-empty">None</span>';
    return `<dl class="hotel-review-value-map">${entries.map(([key, item]) => `<div><dt>${escapeHtml(reviewFieldLabel(key).toUpperCase())}</dt><dd>${reviewValueMarkup(item, `${field}.${key}`, depth + 1)}</dd></div>`).join('')}</dl>`;
  }

  function reviewDiagnosticsMarkup(entries) {
    return Core.asArray(entries).map((entry) => {
      const raw = entry?.values ?? entry?.value;
      const values = Array.isArray(raw) ? raw : (raw == null ? [] : [raw]);
      return `<div><span>${escapeHtml(entry?.label || 'Value')}</span>${values.map((value) => `<code>${escapeHtml(value)}</code>`).join('') || '<code>None</code>'}</div>`;
    }).join('');
  }

  async function applyReviewedOperations(operations, options = {}) {
    const reviewedOperations = Core.asArray(operations);
    const isExactRoomTypeSave = reviewedOperations.length === 1 && reviewedOperations[0]?.entity === 'room_type';
    const isPropertyControlSave = reviewedOperations.length === 1 && reviewedOperations[0]?.entity === 'property';
    const plan = isExactRoomTypeSave
      ? Core.buildRoomTypePlan(state.workspace, reviewedOperations[0])
      : isPropertyControlSave
        ? Core.buildPropertyControlPlan(state.workspace, {
          ...propertyControlView(),
          ...Core.asObject(reviewedOperations[0]?.payload),
        }, {
          currentProperty: propertyControlView(),
          expectedOperationalProfileVersion: Number(state.contentControl?.operational_profile?.version),
        })
        : Core.buildWorkspacePlan(state.workspace, reviewedOperations);
    const result = isExactRoomTypeSave
      ? await Repository.applyRoomControlPlan(plan)
      : isPropertyControlSave
        ? await Repository.applyPropertyControlPlan(plan)
        : await Repository.applyWorkspacePlan(plan);
    state.workspace = result.workspace;
    if (isPropertyControlSave) {
      state.contentControl = result.content_control;
      state.contentControlError = null;
    }
    closeModal({ restoreFocus: false, skipCleanup: true, force: true });
    renderWorkspace();
    void loadPropertyList().catch(() => {});
    toast(options.successMessage || 'Reviewed Property Workspace changes saved.', 'success');
    return result;
  }

  async function openReview({ title, entity, before, after, operation, operations, onConfirm, onCancel, onApplyError, onStaleReview, onAmbiguousReview, closeOnApplyError = false, successMessage, contextMessage = '', diagnostics = [], pricingUi = false }) {
    const reviewedOperations = Array.isArray(operations) ? operations : [operation];
    const rows = Core.buildReviewRows(entity, before, after);
    const reviewChromeHtml = (value) => (pricingUi ? pricingUiHtml(value) : escapeHtml(value));
    if (!rows.length) {
      toast(pricingUi ? pricingUiText('There are no changes to review.') : 'There are no changes to review.', 'info');
      return false;
    }
    state.pendingReview = { reviewedOperations };
    const reviewModal = pricingUi ? openPricingModal : openModal;
    reviewModal({
      title,
      className: 'hotel-workspace-modal--review',
      body: `<div class="hotel-review-summary"><p>${reviewChromeHtml('One atomic exact-property operation will be applied only after all version and relationship checks pass.')}</p><dl><div><dt>${reviewChromeHtml('Property')}</dt><dd>${escapeHtml(propertyTitle(state.workspace.property))}</dd></div><div><dt>${reviewChromeHtml('Entity')}</dt><dd>${escapeHtml(entity.replaceAll('_', ' '))}</dd></div><div><dt>${reviewChromeHtml('Changes')}</dt><dd>${rows.length}</dd></div></dl><details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary><code>${escapeHtml(state.workspace.property.id)}</code>${reviewDiagnosticsMarkup(diagnostics)}</details></div>
        ${contextMessage ? `<p class="hotel-workspace-safety-note">${escapeHtml(contextMessage)}</p>` : ''}
        <div class="hotel-review-table-wrap"><table class="hotel-review-table"><thead><tr><th>${reviewChromeHtml('Field')}</th><th>${reviewChromeHtml('Before')}</th><th>${reviewChromeHtml('After')}</th></tr></thead><tbody>${rows.map((row) => `<tr><th>${escapeHtml(reviewFieldLabel(row.field))}</th><td>${reviewValueMarkup(row.before, row.field)}</td><td>${reviewValueMarkup(row.after, row.field)}</td></tr>`).join('') || `<tr><td colspan="3">${reviewChromeHtml('The exact reviewed operation has no semantic field diff.')}</td></tr>`}</tbody></table></div>
        <p class="hotel-workspace-safety-note">${reviewChromeHtml('Public Hotels V2 remains disabled. This save does not publish, convert, book or alter historical rows.')}</p>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Back</button><button class="btn-primary" type="button" data-hotel-review-confirm>Save reviewed changes</button>',
      onClose: onCancel,
      onReady(overlay) {
        let ambiguousPending = false;
        const reconcileAmbiguousOutcome = async (button) => {
          if (typeof onAmbiguousReview !== 'function') return false;
          try {
            const resolution = await onAmbiguousReview();
            if (resolution?.matched) {
              if (resolution.workspace) state.workspace = resolution.workspace;
              if (resolution.content_control) {
                state.contentControl = resolution.content_control;
                state.contentControlError = null;
              }
              closeModal({ restoreFocus: false, skipCleanup: true, force: true });
              renderWorkspace();
              void loadPropertyList().catch(() => {});
              toast(resolution.message || 'The current database state matches the reviewed changes. No mutation was retried.', 'success');
              return true;
            }
            if (resolution?.review) {
              closeModal({ restoreFocus: false, skipCleanup: true, force: true });
              await openReview(resolution.review);
              toast('The interrupted save did not reach the reviewed target. Fresh values are ready for one explicit Save; nothing was retried automatically.', 'warning');
              return true;
            }
          } catch (recoveryError) {
            if (recoveryError?.closeReviewAfterStale === true) throw recoveryError;
            ambiguousPending = true;
            overlay.hotelWorkspaceOnClose = null;
            // The original write outcome is still unknown. Keep the Review
            // non-dismissible so its closure remains the only recoverable
            // reference to newly uploaded objects. The sole enabled action is
            // a read-only reconciliation check; it never resends the plan.
            setModalSaving(overlay, true);
            button.disabled = false;
            button.textContent = pricingUi ? pricingUiText('Check current state') : 'Check current state';
            toast('The save result and current database state could not yet be confirmed. Uploaded media remains preserved. Use “Check current state”; no mutation will be retried.', 'warning');
            return true;
          }
          return false;
        };
        overlay.querySelector('[data-hotel-review-confirm]')?.addEventListener('click', async (event) => {
          const button = event.currentTarget;
          overlay.querySelector('[data-property-save-error]')?.remove();
          button.disabled = true;
          button.textContent = pricingUi
            ? pricingUiText(ambiguousPending ? 'Checking…' : 'Saving…')
            : ambiguousPending ? 'Checking…' : 'Saving…';
          setModalSaving(overlay, true);
          try {
            if (ambiguousPending) {
              await reconcileAmbiguousOutcome(button);
              return;
            }
            if (typeof onConfirm === 'function') {
              const result = await onConfirm();
              if (result?.workspace) state.workspace = result.workspace;
              closeModal({ restoreFocus: false, skipCleanup: true, force: true });
              renderWorkspace();
              void loadPropertyList().catch(() => {});
              toast(successMessage || 'Reviewed Property Workspace changes saved.', 'success');
            } else {
              await applyReviewedOperations(reviewedOperations, { successMessage });
            }
          } catch (error) {
            let failure = error;
            if (failure?.preparationState) state.shadowPreparation = failure.preparationState;
            if (failure?.preparationComplete) {
              setModalSaving(overlay, false);
              closeModal({ restoreFocus: false, skipCleanup: true, force: true });
              renderWorkspace();
              toast(failure.userMessage, 'info');
              return;
            }
            if (error?.isStale && typeof onStaleReview === 'function') {
              try {
                const freshReview = await onStaleReview(error);
                if (freshReview?.matched) {
                  setModalSaving(overlay, false);
                  closeModal({ restoreFocus: false, skipCleanup: true, force: true });
                  renderWorkspace();
                  toast(freshReview.message
                    || 'The current database state already matches the reviewed target. No mutation was retried.', 'success');
                  return;
                }
                if (freshReview) {
                  setModalSaving(overlay, false);
                  closeModal({ restoreFocus: false, skipCleanup: true, force: true });
                  await openReview(freshReview);
                  toast(freshReview.reReviewMessage
                    || 'Save stopped because this workspace changed. Fresh values are ready for review; nothing was retried automatically.', 'warning');
                  return;
                }
              } catch (refreshError) {
                failure = refreshError;
                if (!failure.userMessage) {
                  failure.userMessage = 'The stale save was stopped safely, but fresh values could not be prepared for review. Refresh the workspace and try again.';
                }
              }
            }
            if (failure?.isAmbiguousOutcome && typeof onAmbiguousReview === 'function') {
              try {
                if (await reconcileAmbiguousOutcome(button)) return;
              } catch (recoveryConflict) {
                failure = recoveryConflict;
              }
            }
            // A controlled Room conflict hands the same reviewed media draft
            // to an explicit conflict-resolution screen. Cleanup happens only
            // if Admin keeps current/cancels or a later terminal save rejects;
            // deleting now would leave the fresh Review pointing at removed
            // objects.
            if (!failure?.isAmbiguousOutcome && !failure?.openRoomControlConflict && !failure?.openPropertyControlConflict) {
              try { await onApplyError?.(failure); } catch (cleanupError) { console.error('Failed to clean up reviewed Hotel media upload:', cleanupError); }
            }
            if (failure?.diagnosticContext) {
              console.error('Reviewed Hotel save rejected.', {
                code: failure.code || null,
                reason: failure.diagnosticReason || null,
                diagnosticContext: failure.diagnosticContext,
              });
            }
            if (failure?.closeReviewAfterStale === true) {
              setModalSaving(overlay, false);
              closeModal({ restoreFocus: false, skipCleanup: true, force: true });
              renderWorkspace();
              if (failure.openSevenArchesConflictReview) {
                openSevenArchesConflictReview(failure.openSevenArchesConflictReview);
              } else if (failure.openRoomControlConflict) {
                openRoomControlConflict(failure.openRoomControlConflict);
              } else if (failure.openPropertyControlConflict) {
                openPropertyControlConflict(failure.openPropertyControlConflict);
              } else if (failure.openOperationalAssignmentConflict) {
                operationalAssignmentConflict(failure.openOperationalAssignmentConflict);
              } else if (failure.openPricingConflict) {
                pricingConflictModal(
                  failure.openPricingConflict.entity,
                  failure.openPricingConflict.conflicts,
                  failure.openPricingConflict.freshControl,
                );
              } else if (failure.reopenSevenArchesPreparation) {
                openSevenArchesPreparation(failure.reopenSevenArchesPreparation);
              }
              toast(failure.userMessage || failure.message, failure.openSevenArchesConflictReview ? 'warning' : 'error');
              return;
            }
            setModalSaving(overlay, false);
            if (closeOnApplyError && !failure?.isAmbiguousOutcome) closeModal({ restoreFocus: false, skipCleanup: true, force: true });
            button.disabled = false;
            button.textContent = pricingUi ? pricingUiText('Save reviewed changes') : 'Save reviewed changes';
            const message = failure?.userMessage
              || (failure?.isStale
                ? 'Save stopped: this configuration changed after Review. Refresh and review the fresh values.'
              : failure?.isAmbiguousOutcome
                ? 'The save result could not be confirmed because the connection was interrupted. Uploaded media was preserved. Refresh Property Workspace before retrying; do not upload the same files again.'
                : failure?.isDefinitiveFailure
                  ? 'The reviewed save was rejected safely. Refresh the workspace and review the current configuration; no partial save was kept.'
                  : (failure?.message || 'Reviewed save failed. No database changes were kept.'));
            toast(message, failure?.isAmbiguousOutcome ? 'warning' : 'error');
            if (entity === 'property' && overlay.isConnected) {
              const inlineError = document.createElement('p');
              inlineError.dataset.propertySaveError = '';
              inlineError.className = 'hotel-property-empty--error';
              inlineError.setAttribute('role', 'alert');
              inlineError.textContent = message;
              button.parentElement?.prepend(inlineError);
            }
            if (entity === 'seven_arches_shadow_package') {
              let inlineError = overlay.querySelector('[data-shadow-save-error]');
              if (!inlineError) {
                inlineError = document.createElement('p');
                inlineError.dataset.shadowSaveError = '';
                inlineError.setAttribute('role', 'alert');
                button.parentElement?.prepend(inlineError);
              }
              inlineError.textContent = message;
            }
          }
        });
      },
    });
    return true;
  }

  function slugify(value) {
    return String(value || '').trim().toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);
  }

  function openNewPropertyDialog() {
    const exactId = Core.newUuid();
    openModal({
      title: 'Create Rooms V2 property draft',
      body: `<p class="hotel-workspace-intro">Create one unpublished top-level property. Rooms, rates and calendar are configured inside its workspace.</p>
        <form id="hotelNewPropertyForm" class="hotel-workspace-form">
          <div class="hotel-workspace-form-grid"><label class="admin-form-field"><span>Internal slug</span><input name="slug" pattern="[a-z0-9](?:[a-z0-9]|-)*" required /></label></div>
          <details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary><code>${escapeHtml(exactId)}</code></details>
          ${i18nFields('title', 'Property name', {}, 'input', 240)}
          ${i18nFields('description', 'Property description', {}, 'textarea', 12000)}
          <div class="hotel-workspace-form-grid">
            <label class="admin-form-field"><span>City</span><input name="city" maxlength="200" required /></label>
            <label class="admin-form-field"><span>Country</span><input name="country" maxlength="100" placeholder="Enter reviewed country" required /></label>
            <label class="admin-form-field"><span>Address</span><input name="address_line" maxlength="500" /></label>
            <label class="admin-form-field"><span>Timezone</span><input name="timezone" maxlength="100" placeholder="IANA timezone, for example Europe/Nicosia" required /></label>
            <label class="admin-form-field"><span>Currency</span><input name="currency" maxlength="3" placeholder="ISO code, for example EUR" required /></label>
          </div>
          <div class="hotel-workspace-locked-fields"><div><span>Architecture</span><strong>Rooms V2 draft</strong></div><div><span>Booking mode</span><strong>Request confirmation</strong></div><div><span>Public state</span><strong>Unpublished</strong></div></div>
        </form>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="hotelNewPropertyForm">Review draft</button>',
      onReady(overlay) {
        const form = overlay.querySelector('#hotelNewPropertyForm');
        const englishName = form?.elements?.title_en;
        const slugInput = form?.elements?.slug;
        englishName?.addEventListener('input', () => {
          if (!slugInput.dataset.edited) slugInput.value = slugify(englishName.value);
        });
        slugInput?.addEventListener('input', () => { slugInput.dataset.edited = 'true'; });
        form?.addEventListener('submit', (event) => {
          event.preventDefault();
          const fd = new FormData(form);
          const payload = {
            slug: slugify(fd.get('slug')),
            title_i18n: readI18n(fd, 'title'),
            description_i18n: readI18n(fd, 'description'),
            city: String(fd.get('city') || '').trim(),
            country: String(fd.get('country') || '').trim(),
            address_line: String(fd.get('address_line') || '').trim() || null,
            timezone: String(fd.get('timezone') || '').trim(),
            currency: String(fd.get('currency') || '').trim().toUpperCase(),
          };
          let timezoneValid = false;
          try { new Intl.DateTimeFormat('en', { timeZone: payload.timezone }).format(); timezoneValid = true; } catch (_error) {}
          if (!payload.slug || !Core.i18nText(payload.title_i18n, 'en') || !payload.city || !payload.country
              || !timezoneValid || !/^[A-Z]{3}$/.test(payload.currency)) {
            toast('Slug, English name, city, country, valid IANA timezone and currency are required.', 'error');
            return;
          }
          closeModal({ restoreFocus: false });
          const before = { id: exactId, architecture_version: null, is_published: null };
          const after = { id: exactId, ...payload, architecture_version: 'rooms_v2', booking_mode: 'request_confirmation', is_published: false, status: 'draft' };
          const rows = Core.buildReviewRows('property', before, after);
          openModal({
            title: 'Review new property draft',
            body: `<div class="hotel-review-summary"><p>The property will be created as an inert Rooms V2 draft. No feature flag or public page is enabled.</p><details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary><code>${escapeHtml(exactId)}</code></details></div><div class="hotel-review-table-wrap"><table class="hotel-review-table"><tbody>${rows.map((row) => `<tr><th>${escapeHtml(reviewFieldLabel(row.field))}</th><td>${reviewValueMarkup(row.after, row.field)}</td></tr>`).join('')}</tbody></table></div>`,
            footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="button" data-create-property-confirm>Create draft</button>',
            onReady(reviewOverlay) {
              reviewOverlay.querySelector('[data-create-property-confirm]')?.addEventListener('click', async (confirmEvent) => {
                const button = confirmEvent.currentTarget;
                button.disabled = true;
                button.textContent = 'Creating…';
                setModalSaving(reviewOverlay, true);
                let result;
                try {
                  result = await Repository.createPropertyDraft(exactId, payload);
                } catch (error) {
                  setModalSaving(reviewOverlay, false);
                  button.disabled = false;
                  button.textContent = 'Create draft';
                  toast(error?.message || 'Property draft creation failed.', 'error');
                  return;
                }

                state.workspace = result.workspace;
                closeModal({ restoreFocus: false, skipCleanup: true, force: true });
                toast('Rooms V2 property draft created. Public behavior remains disabled.', 'success');
                try {
                  await loadPropertyList();
                  await openWorkspace(exactId, { tab: 'overview' });
                } catch (error) {
                  toast('Property draft was created, but the workspace refresh failed. Reload Hotels to continue.', 'error');
                }
              });
            },
          });
        });
      },
    });
  }

  function bedRowMarkup(bed = {}) {
    const type = Core.BED_TYPES.includes(bed.type) ? bed.type : 'double';
    return `<div class="hotel-bed-row">
      <label class="admin-form-field"><span>Bed type</span><select data-bed-type>${Core.BED_TYPES.map((candidate) => `<option value="${candidate}" ${candidate === type ? 'selected' : ''}>${escapeHtml(Core.BED_LABELS[candidate])}</option>`).join('')}</select></label>
      <label class="admin-form-field"><span>Quantity</span><input data-bed-quantity type="number" min="1" max="20" step="1" value="${escapeAttr(bed.quantity || 1)}" /></label>
      <label class="admin-form-field hotel-bed-other" ${type === 'other' ? '' : 'hidden'}><span>Other bed label (EN)</span><input data-bed-label value="${escapeAttr(Core.i18nText(bed.label, 'en'))}" ${type === 'other' ? '' : 'disabled'} /></label>
      <button class="btn-secondary" type="button" data-remove-bed aria-label="Remove bed row">Remove</button>
    </div>`;
  }

  function amenitiesMarkup(selectedValues, inputName = 'room_amenity') {
    const selected = new Set(Core.normalizeAmenities(selectedValues));
    const catalog = state.workspace.amenities_catalog;
    const known = new Set(catalog.map((amenity) => String(amenity.code || '').trim()).filter(Boolean));
    const groups = new Map();
    catalog.forEach((amenity) => {
      const category = String(amenity.category || 'Other');
      if (!groups.has(category)) groups.set(category, []);
      groups.get(category).push(amenity);
    });
    const groupHtml = Array.from(groups.entries()).map(([category, amenities]) => `<section class="hotel-amenity-group" data-amenity-category="${escapeAttr(category.toLowerCase())}"><h5>${escapeHtml(category)}</h5><div>${amenities.map((amenity) => {
      const code = String(amenity.code || '').trim();
      const label = amenity.name_en || amenity.name_pl || code;
      return `<label><input type="checkbox" name="${escapeAttr(inputName)}" value="${escapeAttr(code)}" ${selected.has(code) ? 'checked' : ''} /><span>${escapeHtml(label)}</span></label>`;
    }).join('')}</div></section>`).join('');
    const custom = Array.from(selected).filter((code) => !known.has(code));
    return `<div class="hotel-amenity-picker"><label class="admin-form-field"><span>Search amenities</span><input type="search" data-amenity-search placeholder="Search by name or category" /></label><div class="hotel-amenity-groups">${groupHtml || '<p>No active amenity catalogue entries.</p>'}</div>${custom.length ? `<section class="hotel-amenity-group"><h5>Preserved custom values</h5><div>${custom.map((code) => `<label><input type="checkbox" name="${escapeAttr(inputName)}" value="${escapeAttr(code)}" checked /><span>${escapeHtml(code)}</span></label>`).join('')}</div></section>` : ''}</div>`;
  }

  const HOTEL_ADMIN_IMAGE_TYPES = Object.freeze(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
  const HOTEL_ADMIN_IMAGE_MAX_BYTES = 20 * 1024 * 1024;

  function mediaFileLabel(url, fallback = 'Hotel image') {
    try {
      const pathname = decodeURIComponent(new URL(String(url || '')).pathname);
      return pathname.split('/').filter(Boolean).pop() || fallback;
    } catch (_error) {
      return fallback;
    }
  }

  function validateSelectedImages(files, options = {}) {
    const rows = Array.from(files || []);
    const maximum = Number(options.maximum || 30);
    if (rows.length > maximum) throw new Error(`Select no more than ${maximum} images in one reviewed save.`);
    rows.forEach((file) => {
      if (!HOTEL_ADMIN_IMAGE_TYPES.includes(String(file?.type || '').toLowerCase())) {
        throw new Error(`${file?.name || 'A selected file'} is not a supported JPEG, PNG, WebP or AVIF image.`);
      }
      if (!Number.isFinite(Number(file?.size)) || Number(file.size) <= 0 || Number(file.size) > HOTEL_ADMIN_IMAGE_MAX_BYTES) {
        throw new Error(`${file?.name || 'A selected file'} must be a non-empty image no larger than 20 MB.`);
      }
    });
    return rows;
  }

  function galleryItemMarkup(url, inputName, index) {
    return `<article class="hotel-gallery-editor__item" data-gallery-item data-gallery-url="${escapeAttr(url)}">
      <img src="${escapeAttr(url)}" alt="${escapeAttr(mediaFileLabel(url, `Hotel image ${index + 1}`))}" loading="lazy" />
      <input type="hidden" name="${escapeAttr(inputName)}" value="${escapeAttr(url)}" />
      <div class="hotel-gallery-editor__meta"><strong data-gallery-position>Image ${index + 1}</strong><small>${escapeHtml(mediaFileLabel(url))}</small></div>
      <div class="hotel-gallery-editor__actions">
        <button class="btn-secondary" type="button" data-gallery-move="-1" aria-label="Move image ${index + 1} earlier">↑</button>
        <button class="btn-secondary" type="button" data-gallery-move="1" aria-label="Move image ${index + 1} later">↓</button>
        <button class="btn-secondary hotel-danger-action" type="button" data-gallery-remove aria-pressed="false">Remove</button>
      </div>
    </article>`;
  }

  function orderedGalleryMarkup(galleryValue, inputName) {
    const gallery = Core.normalizeGallery(galleryValue);
    return `<div class="hotel-gallery-editor__ordered" data-gallery-editor>
      <div class="hotel-gallery-editor__grid" data-gallery-list>${gallery.map((url, index) => galleryItemMarkup(url, inputName, index)).join('')}</div>
      <p class="hotel-gallery-editor__empty" data-gallery-empty ${gallery.length ? 'hidden' : ''}>No images are currently attached.</p>
      <p class="hotel-gallery-editor__status" data-gallery-status role="status" aria-live="polite"></p>
    </div>`;
  }

  function bindOrderedGalleryEditor(form) {
    form.querySelectorAll('[data-gallery-editor]').forEach((editor) => {
      const list = editor.querySelector('[data-gallery-list]');
      const empty = editor.querySelector('[data-gallery-empty]');
      const status = editor.querySelector('[data-gallery-status]');
      const refresh = (message = '') => {
        const items = Array.from(list.querySelectorAll('[data-gallery-item]'));
        const retained = items.filter((item) => item.dataset.removed !== 'true');
        items.forEach((item) => {
          const retainedIndex = retained.indexOf(item);
          const removed = item.dataset.removed === 'true';
          const position = item.querySelector('[data-gallery-position]');
          if (position) position.textContent = removed ? 'Removed in this Review' : `Image ${retainedIndex + 1}`;
          item.querySelectorAll('[data-gallery-move]').forEach((button) => { button.disabled = removed; });
        });
        empty.hidden = retained.length > 0;
        status.textContent = message;
      };
      list.addEventListener('click', (event) => {
        const item = event.target.closest('[data-gallery-item]');
        if (!item) return;
        const remove = event.target.closest('[data-gallery-remove]');
        if (remove) {
          const removed = item.dataset.removed !== 'true';
          item.dataset.removed = removed ? 'true' : 'false';
          item.classList.toggle('is-removed', removed);
          item.querySelector('input[type="hidden"]').disabled = removed;
          remove.textContent = removed ? 'Restore' : 'Remove';
          remove.setAttribute('aria-pressed', removed ? 'true' : 'false');
          refresh(removed ? 'Image removed from the reviewed gallery. You can restore it before Review.' : 'Image restored.');
          return;
        }
        const move = event.target.closest('[data-gallery-move]');
        if (!move || item.dataset.removed === 'true') return;
        const direction = Number(move.dataset.galleryMove);
        const retained = Array.from(list.querySelectorAll('[data-gallery-item]')).filter((candidate) => candidate.dataset.removed !== 'true');
        const currentIndex = retained.indexOf(item);
        const target = retained[currentIndex + direction];
        if (!target) return;
        if (direction < 0) list.insertBefore(item, target);
        else list.insertBefore(target, item);
        refresh(`Image moved to position ${currentIndex + direction + 1}.`);
      });
      refresh();
    });
  }

  function bindImagePreview(form, inputName) {
    const input = form.elements[inputName];
    const preview = form.querySelector(`[data-file-preview="${inputName}"]`);
    if (!input || !preview) return () => {};
    let objectUrls = [];
    const clear = () => {
      objectUrls.forEach((url) => URL.revokeObjectURL?.(url));
      objectUrls = [];
      preview.innerHTML = '';
    };
    input.addEventListener('change', () => {
      clear();
      try {
        const files = validateSelectedImages(input.files);
        preview.innerHTML = files.map((file, index) => {
          const objectUrl = URL.createObjectURL(file);
          objectUrls.push(objectUrl);
          return `<figure><img src="${escapeAttr(objectUrl)}" alt="Preview of ${escapeAttr(file.name)}" /><figcaption>${escapeHtml(file.name)} · ${Math.ceil(file.size / 1024)} KB</figcaption></figure>`;
        }).join('');
      } catch (error) {
        input.value = '';
        toast(error.message, 'error');
      }
    });
    return clear;
  }

  function roomPropertyPhotoPicker(room) {
    const roomGallery = new Set(Core.normalizeGallery(room.gallery));
    const photos = Core.normalizeGallery(state.workspace?.property?.photos);
    if (!photos.length) return '<p class="hotel-gallery-editor__empty">This property has no shared photos to select.</p>';
    return `<details class="hotel-property-photo-picker"><summary>Select existing property photos</summary>
      <p>Only select a shared property image when it genuinely shows this exact Room Type. The property gallery remains unchanged.</p>
      <div class="hotel-legacy-photo-picker__grid">${photos.map((url, index) => `<label class="${roomGallery.has(url) ? 'is-selected' : ''}"><img src="${escapeAttr(url)}" alt="Property image ${index + 1}" loading="lazy" /><span><input type="checkbox" name="property_gallery_photo" value="${escapeAttr(url)}" ${roomGallery.has(url) ? 'checked disabled' : ''} /> ${roomGallery.has(url) ? 'Already in room gallery' : 'Add to room gallery'}</span></label>`).join('')}</div>
    </details>`;
  }

  function galleryEditorMarkup(room) {
    return `<fieldset class="hotel-gallery-editor"><legend>Room gallery</legend>
      <p>Reorder or detach exact Room Type media here. Nothing changes until the reviewed save succeeds.</p>
      ${orderedGalleryMarkup(room.gallery, 'room_gallery_url')}
      ${roomPropertyPhotoPicker(room)}
      <label class="admin-form-field"><span>Add room photos</span><input type="file" name="room_gallery_files" accept="image/jpeg,image/png,image/webp,image/avif,.jpg,.jpeg,.png,.webp,.avif" multiple ${room.created_at ? '' : 'disabled'} /></label>
      <div class="hotel-gallery-file-preview" data-file-preview="room_gallery_files"></div>
      <small>${room.created_at ? 'JPEG, PNG, WebP or AVIF · 20 MB maximum each. Images are optimized to WebP and stored under this exact Room Type ID.' : 'Create the Room Type first, then edit it to upload files to its exact ID.'}</small>
    </fieldset>`;
  }

  function legacyPropertyPhotoSelectionMarkup(preview) {
    const photos = Core.normalizeGallery(state.workspace?.property?.photos);
    if (!photos.length) {
      return '<fieldset class="hotel-legacy-photo-picker"><legend>Property photos requiring review</legend><p>No property gallery photos are available. No Room Type photo will be copied.</p></fieldset>';
    }
    return `<fieldset class="hotel-legacy-photo-picker"><legend>Property photos requiring review</legend>
      <p>These remain property-level media. Select a photo only after confirming that it belongs to this exact accommodation. Nothing is selected automatically.</p>
      <div class="hotel-legacy-photo-picker__grid">${photos.map((url, index) => `<label><img src="${escapeAttr(url)}" alt="Property photo candidate ${index + 1}" loading="lazy" /><span><input type="checkbox" name="legacy_property_photo" value="${escapeAttr(url)}" /> Use for this Room Type</span><small>REQUIRES REVIEW</small></label>`).join('')}</div>
      <small>${preview.property_gallery_count} source photo${preview.property_gallery_count === 1 ? '' : 's'} · the property gallery is not moved or changed.</small>
    </fieldset>`;
  }

  function sevenArchesPhotoChecklist(room, index, propertyPhotos) {
    const selected = new Set(Core.normalizeGallery(room.gallery));
    const inputName = `seven_arches_room_${index}_photo`;
    return `<fieldset class="hotel-seven-arches-photos"><legend>Select room photos · required</legend>
      <p>Every source image remains in the Property gallery. Checking an image adds a safe reference to this exact Room Type.</p>
      <div class="hotel-legacy-photo-picker__grid">${propertyPhotos.map((url, photoIndex) => `<label>
        <img src="${escapeAttr(url)}" alt="7 Arches property photo ${photoIndex + 1}" loading="lazy" />
        <span><input type="checkbox" name="${inputName}" value="${escapeAttr(url)}" ${selected.has(url) ? 'checked' : ''} /> Use for ${escapeHtml(Core.i18nText(room.name_i18n, 'en', room.code))}</span>
      </label>`).join('')}</div>
      <small>No photo is selected automatically. Shared photos may be selected for both apartments only when they genuinely apply to both.</small>
    </fieldset>`;
  }

  function retainedSevenArchesRoomReviews(roomReviews, workspace) {
    const allowedPhotos = new Set(Core.normalizeGallery(workspace?.property?.photos));
    let removedPhotoCount = 0;
    const reviews = Core.asArray(roomReviews).map((review) => {
      const gallery = Core.normalizeGallery(review?.gallery);
      const retainedGallery = gallery.filter((url) => allowedPhotos.has(url));
      removedPhotoCount += gallery.length - retainedGallery.length;
      return { ...Core.clone(review), gallery: retainedGallery };
    });
    return { reviews, removedPhotoCount };
  }

  function sevenArchesConflictValue(value) {
    if (value == null) return 'Not specified';
    if (Array.isArray(value)) return value.length ? value.join(', ') : 'None';
    if (typeof value === 'object') return JSON.stringify(value, null, 2);
    return String(value);
  }

  function openSevenArchesConflictReview({ workspace, roomReviews, reconciliation }) {
    const conflicts = Core.asArray(reconciliation?.conflicts);
    const immutableConflict = conflicts.some((conflict) => (
      conflict?.identity_conflict === true
      || conflict?.field === 'legacy_pricing_fingerprint'
      || conflict?.field === 'room_type'
    ));
    const conflictRows = conflicts.map((conflict) => `<article class="hotel-seven-arches-conflict">
      <header><strong>${escapeHtml(conflict.scope || '7 Arches')}</strong><span>${escapeHtml(conflict.label || conflict.field || 'Reviewed field')}</span></header>
      <div><section><small>Originally reviewed</small><pre>${escapeHtml(sevenArchesConflictValue(conflict.original))}</pre></section><section><small>Current</small><pre>${escapeHtml(sevenArchesConflictValue(conflict.current))}</pre></section><section><small>Requested</small><pre>${escapeHtml(sevenArchesConflictValue(conflict.target))}</pre></section></div>
    </article>`).join('');
    const returnToPreparation = (notice) => {
      closeModal({ restoreFocus: false, skipCleanup: true, force: true });
      state.workspace = workspace;
      openSevenArchesPreparation({ draftReviews: roomReviews, notice });
    };

    openModal({
      title: 'Review changed 7 Arches values',
      className: 'hotel-workspace-modal--wide hotel-workspace-modal--review',
      body: `<section>
        <div class="hotel-review-summary"><p>This configuration changed after the apartment preparation was opened. No database change has been submitted.</p></div>
        <p class="hotel-workspace-safety-note">Compare the original, current and requested values. Keeping the current value leaves this shadow package unsaved. Using the reviewed value creates a new Review with the fresh exact versions; it never submits automatically.</p>
        <div class="hotel-seven-arches-conflict-list">${conflictRows}</div>
        ${immutableConflict ? '<p class="hotel-workspace-card hotel-property-empty--error">An identity, existence or legacy-pricing conflict cannot be replaced by this preparation. Keep the current value or cancel and investigate it separately.</p>' : ''}
      </section>`,
      footer: `<button class="btn-secondary" type="button" data-seven-arches-conflict-cancel>Cancel</button><button class="btn-secondary" type="button" data-seven-arches-keep-current>Keep current</button>${immutableConflict ? '' : '<button class="btn-primary" type="button" data-seven-arches-use-reviewed>Use reviewed value</button>'}`,
      onReady(overlay) {
        overlay.setAttribute('data-seven-arches-conflict-review', '');
        overlay.querySelector('[data-seven-arches-conflict-cancel]')?.addEventListener('click', () => {
          returnToPreparation('Conflict review cancelled. Your selected room photos were preserved; nothing was saved.');
        });
        overlay.querySelector('[data-seven-arches-keep-current]')?.addEventListener('click', () => {
          returnToPreparation('Current structural values were kept. Your selected room photos were preserved, but the canonical two-apartment shadow package remains unsaved.');
        });
        overlay.querySelector('[data-seven-arches-use-reviewed]')?.addEventListener('click', async (event) => {
          const button = event.currentTarget;
          button.disabled = true;
          button.textContent = 'Preparing fresh Review…';
          try {
            // Explicit resolution only: the current snapshot becomes the
            // reviewed original. Saving still uses exact versions and the
            // expected_original snapshot; this action never submits itself.
            const review = sevenArchesReviewConfiguration(workspace, roomReviews, {
              originalWorkspace: workspace,
              afterStaleConflict: true,
            });
            closeModal({ restoreFocus: false, skipCleanup: true, force: true });
            await openReview(review);
          } catch (error) {
            button.disabled = false;
            button.textContent = 'Use reviewed value';
            toast(error?.userMessage || error?.message || 'The fresh conflict Review could not be prepared.', 'error');
          }
        });
      },
    });
  }

  function sevenArchesReviewConfiguration(workspace, roomReviews, options = {}) {
    const preparation = Core.sevenArchesShadowPreparation(workspace);
    const retained = retainedSevenArchesRoomReviews(roomReviews, workspace);
    if (retained.removedPhotoCount) {
      const error = new Error('The property gallery changed while this preparation was open.');
      error.userMessage = `${retained.removedPhotoCount} selected room photo reference${retained.removedPhotoCount === 1 ? ' is' : 's are'} no longer present in the property gallery. Remaining selections were preserved; review the current gallery and select replacements before continuing.`;
      error.closeReviewAfterStale = true;
      error.reopenSevenArchesPreparation = {
        draftReviews: retained.reviews,
        notice: error.userMessage,
      };
      throw error;
    }
    const reconciliation = Core.sevenArchesShadowReconciliation(options.originalWorkspace || workspace, workspace, {
      roomReviews: retained.reviews,
    });
    if (!reconciliation.eligible) {
      const error = new Error(reconciliation.blockers.join(' '));
      error.userMessage = preparation.eligible && reconciliation.conflicts?.length
        ? 'This preparation has a real concurrent value conflict. Compare the current and requested values before deciding; nothing was saved.'
        : `Fresh workspace values cannot be safely applied: ${reconciliation.blockers.join(' ')} The old review was closed because this property is no longer eligible for the two-apartment preparation.`;
      error.closeReviewAfterStale = true;
      if (preparation.eligible && reconciliation.conflicts?.length) {
        error.openSevenArchesConflictReview = {
          workspace,
          roomReviews: retained.reviews,
          reconciliation,
        };
      } else if (preparation.eligible) {
        error.reopenSevenArchesPreparation = {
          draftReviews: retained.reviews,
          notice: error.userMessage,
        };
      }
      throw error;
    }
    const reviewedBusinessValues = Core.clone(retained.reviews);
    const plan = Core.buildSevenArchesShadowPlan(workspace, reviewedBusinessValues);
    const normalizedWorkspace = Core.normalizeWorkspace(workspace);
    const before = {
      id: preparation.hotel_id,
      architecture_version: workspace.property.architecture_version,
      property_children_policy: workspace.property.children_policy,
      property_minimum_child_age: workspace.property.minimum_child_age,
      room_types: preparation.rooms.map((preparedRoom) => {
        const room = normalizedWorkspace.room_types.find((candidate) => candidate.id === preparedRoom.id);
        if (!room) return { id: preparedRoom.id, status: 'Not created' };
        return {
          id: room.id,
          version: room.version,
          code: room.code,
          name_i18n: room.name_i18n,
          gallery: room.gallery,
          status: room.status,
          max_occupancy: room.max_occupancy,
          capacity_adults: room.capacity_adults,
          capacity_children: room.capacity_children,
          inventory_mode: room.inventory_mode,
          base_inventory_count: room.base_inventory_count,
          amenities: room.amenities,
        };
      }),
      pricing: 'Legacy 63-rule matrix remains authoritative',
      ...(reconciliation.changes.length
        ? { business_values_changed_since_preparation: 'None in the original preparation snapshot' }
        : {}),
    };
    const after = {
      id: preparation.hotel_id,
      architecture_version: 'legacy (unchanged)',
      property_children_policy: preparation.property_policy.children_policy,
      property_minimum_child_age: preparation.property_policy.minimum_child_age,
      rooms: plan.rooms.map((room) => ({
        id: room.id,
        source_key: room.source_key,
        name_i18n: room.name_i18n,
        max_occupancy: room.max_occupancy,
        inventory: 'pooled · 1',
        amenities: room.amenities,
        selected_photo_count: room.gallery.length,
        status: preparation.rooms.find((candidate) => candidate.id === room.id)?.status || 'draft',
      })),
      pricing: 'Dormant shared Standard schedule preview; cancellation/payment blocked',
      public_change: false,
      ...(reconciliation.changes.length
        ? { business_values_changed_since_preparation: reconciliation.changes }
        : {}),
      ...(reconciliation.safe_rebases?.length
        ? { safe_three_way_rebases: reconciliation.safe_rebases }
        : {}),
    };
    const isConflictReview = options.afterStaleConflict === true;
    return {
      title: isConflictReview
        ? 'Review fresh 7 Arches two-apartment values'
        : 'Review 7 Arches two-apartment shadow package',
      entity: 'seven_arches_shadow_package',
      before,
      after,
      onConfirm: () => Repository.prepareShadowRoomsSuccessor(plan),
      onStaleReview: async () => {
        const freshWorkspace = await Repository.getWorkspace(plan.hotel_id);
        state.workspace = freshWorkspace;
        try {
          return sevenArchesReviewConfiguration(freshWorkspace, reviewedBusinessValues, {
            afterStaleConflict: true,
            originalWorkspace: workspace,
          });
        } catch (error) {
          error.closeReviewAfterStale = true;
          throw error;
        }
      },
      contextMessage: isConflictReview
        ? 'The stale save was stopped. Fresh workspace values are shown with your reviewed names and photo selections preserved. Nothing was retried automatically; review these values and click Save reviewed changes again to submit.'
        : 'Fresh workspace values were loaded immediately before this Review. One atomic exact-property RPC creates or updates only the deterministic shadow IDs. The separately reviewed property children policy, legacy pricing, property gallery, public state, architecture, bookings and feature flags remain unchanged.',
      reReviewMessage: 'This room was updated after this review was prepared. Current data has been refreshed and your selected photos were preserved. Please review the changes again before saving; nothing was retried automatically.',
      successMessage: 'Two reviewed 7 Arches apartments prepared in Rooms V2 shadow configuration.',
    };
  }

  async function openSevenArchesPreparation(options = {}) {
    try {
      state.shadowPreparation = await Repository.getShadowPreparationState(state.workspace.property.id);
      state.shadowPreparationError = null;
    } catch (error) {
      state.shadowPreparation = null;
      state.shadowPreparationError = error;
    }
    if (state.shadowPreparation?.status !== 'PRE_H2B1_READY') {
      renderWorkspace();
      return;
    }
    const preparationWorkspace = Core.clone(state.workspace);
    const preparation = Core.sevenArchesShadowPreparation(preparationWorkspace);
    if (!preparation.eligible) {
      toast(preparation.blocker || 'The two-apartment preparation is not available.', 'error');
      return;
    }
    const draftByRoom = new Map(Core.asArray(options.draftReviews).map((review) => [Core.normalizeUuid(review?.id), review]));
    const currentPropertyPhotos = new Set(preparation.property_gallery);
    const preparedRooms = preparation.rooms.map((room) => {
      const draft = draftByRoom.get(room.id);
      if (!draft) return room;
      return {
        ...room,
        name_i18n: Core.normalizeI18n(draft.name_i18n || room.name_i18n),
        gallery: Core.normalizeGallery(draft.gallery).filter((url) => currentPropertyPhotos.has(url)),
      };
    });
    const [upper, ground] = preparedRooms;
    const roomMarkup = (room, index, locationFacts) => `<section class="hotel-seven-arches-room" data-seven-arches-room="${escapeAttr(room.id)}">
      <header><div><span class="hotel-workspace-eyebrow">Room ${index + 1} · exact shadow Room Type</span><h4>${escapeHtml(Core.i18nText(room.name_i18n, 'en', room.code))}</h4></div></header>
      <details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary><code>${escapeHtml(room.id)}</code></details>
      ${i18nFields(`seven_room_${index}_name`, 'Editable room name', room.name_i18n)}
      <div class="hotel-seven-arches-facts">
        <div><span>Floor</span><strong>${escapeHtml(locationFacts.floor)}</strong></div>
        <div><span>Terrace</span><strong>Yes</strong></div>
        <div><span>Balcony</span><strong>${locationFacts.balcony ? 'Yes' : 'No'}</strong></div>
        <div><span>Capacity</span><strong>Max 4 guests</strong><small>Adult/child split not confirmed</small></div>
        <div><span>Inventory</span><strong>1 pooled apartment</strong></div>
        <div><span>Beds · bathrooms · size</span><strong>Not confirmed</strong></div>
      </div>
      <div class="hotel-seven-arches-amenities"><span>Confirmed room amenities</span>${room.amenities.map((code) => `<b>${escapeHtml(code.replaceAll('_', ' '))}</b>`).join('')}</div>
      ${sevenArchesPhotoChecklist(room, index, preparation.property_gallery)}
    </section>`;
    openModal({
      title: 'Prepare 2 existing apartments',
      className: 'hotel-workspace-modal--wide hotel-workspace-modal--seven-arches',
      body: `<form id="hotelSevenArchesPreparationForm" class="hotel-workspace-form">
        ${options.notice ? `<section class="hotel-workspace-card hotel-property-empty--error"><strong>Fresh review required</strong><p>${escapeHtml(options.notice)}</p></section>` : ''}
        <section class="hotel-legacy-source-review">
          <span class="hotel-workspace-eyebrow">7 Arches · reviewed source contract</span>
          <h4>Two real accommodation units</h4>
          <div><span>Legacy pricing remains live</span><span>Property gallery: ${preparation.property_gallery.length} photos</span><span>Public: no change</span></div>
          <p>The two normalized Room Types and dormant shared Standard pricing structure remain Rooms V2 shadow configuration. The separately reviewed age policy is preserved. No architecture or feature flag is changed.</p>
        </section>
        <section class="hotel-workspace-card hotel-guest-policy-card"><span class="hotel-workspace-eyebrow">Children policy · separately reviewed</span><h4>${escapeHtml(childPolicyText(preparation.property_policy.children_policy, preparation.property_policy.minimum_child_age))}</h4><p>Preserved unchanged by this room/photo preparation. The current legacy booking form remains unchanged.</p></section>
        <div class="hotel-seven-arches-room-grid">
          ${roomMarkup(upper, 0, { floor: 'Upper floor', balcony: true })}
          ${roomMarkup(ground, 1, { floor: 'Ground floor', balcony: false })}
        </div>
        <section class="hotel-workspace-card hotel-legacy-pricing-blocker">
          <strong>Shared pricing preparation · inactive</strong>
          <p>One reusable Standard Rate Plan structure is prepared for both apartments. The server copies the 27 confirmed 2–4 guest tiers into their dormant shared room schedule and preserves the complete 63-rule matrix as a separate inactive property-party preview for future multi-room allocation. Cancellation and payment terms remain BLOCKED for Review.</p>
          <small>No public price, legacy pricing JSON, booking, deposit or coupon is changed.</small>
        </section>
      </form>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="hotelSevenArchesPreparationForm">Review 2 apartments</button>',
      onReady(overlay) {
        const form = overlay.querySelector('#hotelSevenArchesPreparationForm');
        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          const submitButton = overlay.querySelector('button[form="hotelSevenArchesPreparationForm"]');
          const fd = new FormData(form);
          const reviews = preparedRooms.map((room, index) => ({
            id: room.id,
            name_i18n: readI18n(fd, `seven_room_${index}_name`),
            gallery: fd.getAll(`seven_arches_room_${index}_photo`),
          }));
          if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = 'Loading fresh values…';
          }
          setModalSaving(overlay, true);
          try {
            state.shadowPreparation = await Repository.getShadowPreparationState(preparation.hotel_id);
            if (state.shadowPreparation.status !== 'PRE_H2B1_READY') {
              setModalSaving(overlay, false);
              closeModal({ restoreFocus: false, skipCleanup: true, force: true });
              renderWorkspace();
              return;
            }
            const freshWorkspace = await Repository.getWorkspace(preparation.hotel_id);
            // Make recovery paths use the same fresh snapshot being reconciled.
            // Otherwise a removed photo or structural blocker would reopen the
            // preparation against the cached gallery that caused the conflict.
            state.workspace = freshWorkspace;
            const review = sevenArchesReviewConfiguration(freshWorkspace, reviews, { originalWorkspace: preparationWorkspace });
            closeModal({ restoreFocus: false, skipCleanup: true, force: true });
            await openReview(review);
          } catch (error) {
            setModalSaving(overlay, false);
            if (error?.openSevenArchesConflictReview) {
              closeModal({ restoreFocus: false, skipCleanup: true, force: true });
              openSevenArchesConflictReview(error.openSevenArchesConflictReview);
              toast(error.userMessage || error.message, 'warning');
              return;
            }
            if (error?.reopenSevenArchesPreparation) {
              closeModal({ restoreFocus: false, skipCleanup: true, force: true });
              openSevenArchesPreparation(error.reopenSevenArchesPreparation);
              toast(error.userMessage || error.message, 'error');
              return;
            }
            if (error?.closeReviewAfterStale === true) {
              closeModal({ restoreFocus: false, skipCleanup: true, force: true });
              renderWorkspace();
              toast(error.userMessage || error.message, 'error');
              return;
            }
            if (submitButton) {
              submitButton.disabled = false;
              submitButton.textContent = 'Review 2 apartments';
            }
            toast(error?.userMessage || error?.message || 'Fresh workspace values could not be prepared for review.', 'error');
          }
        });
      },
    });
  }

  function openLegacyAccommodationPreparation(preview = null) {
    const freshPreview = Core.migrationPreview(state.workspace);
    if (!freshPreview.can_prepare_existing_accommodation || !freshPreview.legacy_product) {
      toast('The current legacy product is no longer eligible for one-room shadow preparation. Refresh and review the latest workspace.', 'error');
      return;
    }
    if (preview?.property_id && preview.property_id !== freshPreview.property_id) {
      toast('The reviewed legacy source no longer matches this property.', 'error');
      return;
    }
    openRoomEditor(null, { legacyPreparation: freshPreview });
  }

  function roomControlReviewOptions(currentRoom, requestedRoom, options = {}) {
    const validated = Core.validateRoomType(requestedRoom, state.workspace);
    const operation = Core.operationForEntity('room_type', validated, currentRoom, options.operationType || null);
    const reviewWorkspace = Core.clone(state.workspace);
    const buildPlan = () => Core.buildRoomTypePlan(reviewWorkspace, operation);
    const correlationId = Core.newUuid();
    const reviewedRoomFields = Core.ROOM_CONTROL_BUSINESS_FIELDS.filter((field) => (
      JSON.stringify(Core.roomControlBusinessState(currentRoom)[field])
        !== JSON.stringify(Core.roomControlBusinessState(validated)[field])
    ));
    const reconcileFreshRoom = async ({ acceptMatchingTarget = false } = {}) => {
      const freshWorkspace = await Repository.getWorkspace(reviewWorkspace.property.id);
      const freshRoom = freshWorkspace.room_types.find((room) => room.id === currentRoom.id);
      state.workspace = freshWorkspace;
      if (!freshRoom) {
        const missing = new Error('The exact Room Type no longer exists in this property.');
        missing.closeReviewAfterStale = true;
        missing.isDefinitiveFailure = true;
        throw missing;
      }
      const freshBusinessState = Core.roomControlBusinessState(freshRoom);
      const targetBusinessState = Core.roomControlBusinessState(validated);
      if (acceptMatchingTarget && reviewedRoomFields.every((field) => (
        JSON.stringify(freshBusinessState[field]) === JSON.stringify(targetBusinessState[field])
      ))) {
        return {
          matched: true,
          workspace: freshWorkspace,
          message: 'The database now matches the reviewed Room Type changes. The interrupted response was reconciled without retrying the mutation.',
        };
      }
      const reconciliation = Core.reconcileRoomControl(currentRoom, freshRoom, validated);
      if (!reconciliation.safe) {
        const conflict = new Error(`Room Type fields changed concurrently: ${reconciliation.conflicts.map((item) => reviewFieldLabel(item.field)).join(', ')}.`);
        conflict.userMessage = 'A genuine Room Type conflict was stopped. Compare the original, current and requested values; nothing was saved or retried.';
        conflict.closeReviewAfterStale = true;
        conflict.openRoomControlConflict = {
          freshWorkspace,
          currentRoom: freshRoom,
          requestedRoom: validated,
          originalRoom: currentRoom,
          reconciliation,
          onCancel: options.onCancel || null,
          onApplyError: options.onApplyError || null,
          reviewOptions: {
            operationType: options.operationType || null,
            contextMessage: options.contextMessage || '',
            successMessage: options.successMessage || '',
          },
        };
        throw conflict;
      }
      return {
        review: roomControlReviewOptions(freshRoom, reconciliation.merged, {
          ...options,
          afterStale: true,
        }),
      };
    };
    return {
      title: options.afterStale ? 'Review fresh Room Type changes' : 'Review Room Type changes',
      entity: 'room_type',
      before: currentRoom,
      after: validated,
      operation,
      onCancel: options.onCancel || null,
      onApplyError: options.onApplyError || null,
      onAmbiguousReview: () => reconcileFreshRoom({ acceptMatchingTarget: true }),
      closeOnApplyError: options.closeOnApplyError === true,
      contextMessage: options.afterStale
        ? 'The previous save was stopped. This is a fresh explicit Review built from the current property and Room Type versions. Nothing was retried automatically.'
        : (options.contextMessage || 'This exact normalized Room Type changes independently from the legacy preparation wizard and public Hotel data.'),
      reReviewMessage: 'A stale Room Type save was stopped. Non-overlapping values were rebased onto the fresh exact Room Type; inspect this Review and explicitly Save again.',
      successMessage: options.successMessage || 'Room Type updated.',
      async onConfirm() {
        const result = await Repository.applyRoomControlPlan(buildPlan(), correlationId);
        state.workspace = result.workspace;
        return result;
      },
      onStaleReview: async () => (await reconcileFreshRoom()).review,
    };
  }

  function openRoomControlConflict(conflictState) {
    const {
      freshWorkspace, currentRoom, requestedRoom, originalRoom, reconciliation, onCancel, onApplyError, reviewOptions,
    } = conflictState;
    state.workspace = freshWorkspace;
    const rows = reconciliation.conflicts.map((conflict) => `<article class="hotel-room-control-conflict">
      <header><strong>${escapeHtml(reviewFieldLabel(conflict.field))}</strong><span>Concurrent edit</span></header>
      <div><section><small>Originally reviewed</small>${reviewValueMarkup(conflict.original, conflict.field)}</section><section><small>Current database value</small>${reviewValueMarkup(conflict.current, conflict.field)}</section><section><small>Your reviewed value</small>${reviewValueMarkup(conflict.requested, conflict.field)}</section></div>
    </article>`).join('');
    openModal({
      title: 'Resolve Room Type conflict',
      className: 'hotel-workspace-modal--wide hotel-workspace-modal--review',
      body: `<section class="hotel-room-control-conflicts"><div class="hotel-review-summary"><p>A real overlapping Room Type edit occurred after Review. No mutation was retried.</p><dl><div><dt>Room Type</dt><dd>${escapeHtml(Core.i18nText(currentRoom.name_i18n, 'en', currentRoom.code))}</dd></div><div><dt>Conflicting fields</dt><dd>${reconciliation.conflicts.length}</dd></div></dl></div>${rows}<p class="hotel-workspace-safety-note">Keep current discards this pending edit. “Use my reviewed values” only builds another Review against the fresh version; it does not save automatically.</p></section>`,
      footer: '<button class="btn-secondary" type="button" data-room-conflict-keep>Keep current</button><button class="btn-primary" type="button" data-room-conflict-use-reviewed>Use my reviewed values</button>',
      onClose: onCancel,
      onReady(overlay) {
        overlay.querySelector('[data-room-conflict-keep]')?.addEventListener('click', async () => {
          try { await onCancel?.(); } catch (error) { console.error('Failed to clean pending Room Type media:', error); }
          closeModal({ skipCleanup: true, force: true });
          renderWorkspace();
          toast('Current Room Type values kept. The pending edit was not saved.', 'info');
        });
        overlay.querySelector('[data-room-conflict-use-reviewed]')?.addEventListener('click', async () => {
          const requestedState = Core.roomControlBusinessState(requestedRoom);
          const originalState = Core.roomControlBusinessState(originalRoom);
          const resolved = { ...Core.clone(currentRoom) };
          Core.ROOM_CONTROL_BUSINESS_FIELDS.forEach((field) => {
            if (JSON.stringify(requestedState[field]) !== JSON.stringify(originalState[field])) {
              resolved[field] = Core.clone(requestedState[field]);
            }
          });
          closeModal({ restoreFocus: false, skipCleanup: true, force: true });
          await openReview(roomControlReviewOptions(currentRoom, resolved, {
            afterStale: true,
            onCancel,
            onApplyError,
            closeOnApplyError: Boolean(onApplyError),
            ...Core.asObject(reviewOptions),
          }));
        });
      },
    });
  }

  function openRoomEditor(roomId = null, options = {}) {
    const separateAlbum = roomId && isPublishedPilot(state.workspace.property) && root.CEHotelAlbum;
    const existing = roomId ? state.workspace.room_types.find((room) => room.id === roomId) : null;
    const legacyPreparation = !existing ? Core.asObject(options.legacyPreparation) : {};
    const isLegacyPreparation = legacyPreparation.legacy_product?.kind === 'property_level_accommodation';
    const room = existing || (isLegacyPreparation
      ? Core.buildLegacyShadowRoomSeed(state.workspace, Core.newUuid())
      : Core.normalizeRoomType({
      id: Core.newUuid(), hotel_id: state.workspace.property.id, code: '', name_i18n: {}, description_i18n: {},
      gallery: [], capacity_adults: 2, capacity_children: 0, max_occupancy: null, bed_configuration: [], amenities: [],
      floor_label_i18n: {},
      inventory_mode: 'pooled', base_inventory_count: 1, status: 'draft', sort_order: 1000, version: 1,
    }));
    const adultsValue = isLegacyPreparation ? '' : (room.capacity_adults ?? '');
    const childrenValue = isLegacyPreparation ? '' : (room.capacity_children ?? '');
    const totalValue = isLegacyPreparation ? '' : (room.max_occupancy ?? '');
    const capacityContract = room.max_occupancy != null ? 'total_only' : 'split';
    const inventoryValue = isLegacyPreparation ? '' : room.base_inventory_count;
    openModal({
      title: existing ? 'Edit Room Type' : isLegacyPreparation ? 'Prepare existing accommodation as Room Type' : 'Add Room Type',
      className: 'hotel-workspace-modal--wide',
      body: `<form id="hotelRoomEditorForm" class="hotel-workspace-form">
        ${isLegacyPreparation ? `<section class="hotel-legacy-source-review">
          <span class="hotel-workspace-eyebrow">Legacy source · read only</span>
          <h4>${escapeHtml(legacyPreparation.legacy_product.label)}</h4>
          <div><span>${legacyPreparation.legacy_pricing_rule_count} legacy pricing rules</span><span>Legacy booking maximum ${legacyPreparation.legacy_product.max_persons || 'not specified'}</span><span>${legacyPreparation.property_gallery_count} property photos</span></div>
          <p>The source is a property-level accommodation product, not a normalized Room Type. Enter and confirm every room-specific value below. Pricing is not copied in this operation.</p>
        </section>` : ''}
        <div class="hotel-workspace-form-grid"><label class="admin-form-field"><span>Internal code</span><input name="code" maxlength="80" value="${escapeAttr(room.code)}" required pattern="[a-z0-9](?:[a-z0-9_]|-)*" /></label></div>
        <details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary><code>${escapeHtml(room.id)}</code></details>
        ${i18nFields('name', 'Room name', room.name_i18n, 'input', 240)}
        ${i18nFields('description', 'Room description', room.description_i18n, 'textarea', 12000)}
        ${i18nFields('floor_label', 'Floor / location label', room.floor_label_i18n, 'input', 160)}
        <fieldset><legend>Capacity & inventory</legend><div class="hotel-workspace-form-grid">
          <label class="admin-form-field"><span>Capacity detail</span><select name="capacity_contract"><option value="split" ${capacityContract === 'split' ? 'selected' : ''}>Adults and children confirmed</option><option value="total_only" ${capacityContract === 'total_only' ? 'selected' : ''}>Maximum total only · split not confirmed</option></select></label>
          <label class="admin-form-field" data-capacity-split><span>Adults</span><input name="capacity_adults" type="number" min="1" max="50" step="1" value="${adultsValue}" /></label>
          <label class="admin-form-field" data-capacity-split><span>Children</span><input name="capacity_children" type="number" min="0" max="50" step="1" value="${childrenValue}" /></label>
          <label class="admin-form-field" data-capacity-total><span>Maximum total guests</span><input name="max_occupancy" type="number" min="1" max="50" step="1" value="${totalValue}" /><small>Use only when the adult/child split is genuinely not confirmed.</small></label>
          <label class="admin-form-field"><span>Inventory model</span><select name="inventory_mode" required>${isLegacyPreparation ? '<option value="" selected disabled>Select after confirmation</option>' : ''}<option value="pooled" ${!isLegacyPreparation && room.inventory_mode === 'pooled' ? 'selected' : ''}>Pooled inventory</option><option value="unitized" ${!isLegacyPreparation && room.inventory_mode === 'unitized' ? 'selected' : ''}>Individual units</option></select></label>
          <label class="admin-form-field"><span>Base inventory count</span><input name="base_inventory_count" type="number" min="${isLegacyPreparation ? '1' : '0'}" max="10000" step="1" value="${inventoryValue}" ${isLegacyPreparation ? 'required' : ''} /></label>
          <label class="admin-form-field"><span>Bathrooms</span><input name="bathrooms" type="number" min="0" max="100" step="0.5" value="${escapeAttr(room.bathrooms ?? '')}" />${room.bathrooms == null ? '<small>Requires review — no exact bathroom count is confirmed.</small>' : '<small>Configured exact Room value.</small>'}</label>
          <label class="admin-form-field"><span>Size m²</span><input name="size_sqm" type="number" min="0.01" max="100000" step="0.01" value="${escapeAttr(room.size_sqm ?? '')}" />${room.size_sqm == null ? '<small>Requires review — no exact room size is confirmed.</small>' : '<small>Configured exact Room value.</small>'}</label>
          ${!existing
            ? '<label class="admin-form-field"><span>Status</span><input name="status" value="draft" readonly /><small>Shadow preparation is always inert.</small></label>'
            : `<label class="admin-form-field"><span>Status</span><select name="status" required>${room.status === 'disabled' ? '<option value="" selected disabled>Disabled · choose a reviewed reactivation state</option>' : ''}${Core.ROOM_STATUSES.filter((status) => status !== 'disabled').map((status) => `<option value="${status}" ${status === room.status ? 'selected' : ''}>${escapeHtml(status)}</option>`).join('')}</select><small>${room.status === 'disabled' ? 'Choose draft or active explicitly. Keeping disabled while editing is blocked; disabling always uses the dependency-aware action.' : 'Use the separate Disable action for dependency-aware removal from operation.'}</small></label>`}
          <label class="admin-form-field"><span>Admin sort order</span><input name="sort_order" type="number" min="0" max="1000000" step="1" value="${room.sort_order}" /></label>
        </div><p class="hotel-inventory-mode-note" data-inventory-note></p></fieldset>
        <fieldset><legend>Bed configuration</legend>${room.bed_configuration.length ? '<p>Configured exact Room value. Review every change before Save.</p>' : '<p class="hotel-workspace-safety-note">Requires review — no exact bed configuration is confirmed. Do not infer it from marketing text or photos.</p>'}<div data-bed-rows>${room.bed_configuration.map(bedRowMarkup).join('')}</div><button class="btn-secondary" type="button" data-add-bed>+ Add bed</button></fieldset>
        <fieldset><legend>Room amenities</legend>${isLegacyPreparation ? '<p>Property amenities are not copied. Select only amenities confirmed for this exact accommodation.</p>' : ''}<p>Balcony and terrace are exact Room amenity capabilities; they are not inferred from photos or duplicated as separate flags.</p>${amenitiesMarkup(room.amenities)}</fieldset>
        ${separateAlbum ? '' : galleryEditorMarkup(room)}
        ${isLegacyPreparation ? legacyPropertyPhotoSelectionMarkup(legacyPreparation) : ''}
        ${isLegacyPreparation ? '<p class="hotel-workspace-safety-note">This operation creates one draft Room Type only. It does not create a Rate Plan, Room Rate, Calendar row, booking, or pricing conversion.</p>' : ''}
      </form>`,
      footer: `<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="hotelRoomEditorForm">Review ${existing ? 'changes' : isLegacyPreparation ? 'shadow Room Type' : 'new Room Type'}</button>`,
      onReady(overlay) {
        const form = overlay.querySelector('#hotelRoomEditorForm');
        bindOrderedGalleryEditor(form);
        const clearRoomFilePreview = bindImagePreview(form, 'room_gallery_files');
        const previousRoomEditorClose = overlay.hotelWorkspaceOnClose;
        overlay.hotelWorkspaceOnClose = async () => {
          clearRoomFilePreview();
          await previousRoomEditorClose?.();
        };
        const beds = form.querySelector('[data-bed-rows]');
        const syncBedRows = () => beds.querySelectorAll('.hotel-bed-row').forEach((row) => {
          const isOther = row.querySelector('[data-bed-type]')?.value === 'other';
          const label = row.querySelector('.hotel-bed-other');
          const input = row.querySelector('[data-bed-label]');
          row.classList.toggle('is-other', isOther);
          if (label) label.hidden = !isOther;
          if (input) input.disabled = !isOther;
        });
        beds.addEventListener('change', syncBedRows);
        beds.addEventListener('click', (event) => {
          const remove = event.target.closest('[data-remove-bed]');
          if (remove) remove.closest('.hotel-bed-row')?.remove();
        });
        form.querySelector('[data-add-bed]')?.addEventListener('click', () => {
          beds.insertAdjacentHTML('beforeend', bedRowMarkup({ type: 'double', quantity: 1 }));
          syncBedRows();
        });
        const inventoryMode = form.elements.inventory_mode;
        const inventoryCount = form.elements.base_inventory_count;
        const inventoryNote = form.querySelector('[data-inventory-note]');
        const syncInventory = () => {
          if (!inventoryMode.value) {
            inventoryCount.disabled = false;
            inventoryNote.textContent = 'Select and confirm the inventory model. No legacy inventory value is assumed.';
            return;
          }
          const unitized = inventoryMode.value === 'unitized';
          inventoryCount.disabled = unitized;
          inventoryNote.textContent = unitized
            ? 'Inventory is derived from active physical units. This switch never creates or deletes units.'
            : 'Pooled inventory uses the configured base count; physical units are optional and not required.';
        };
        inventoryMode.addEventListener('change', syncInventory);
        syncInventory();
        const capacityContractInput = form.elements.capacity_contract;
        const syncCapacityContract = () => {
          const totalOnly = capacityContractInput.value === 'total_only';
          form.querySelectorAll('[data-capacity-split]').forEach((label) => { label.hidden = totalOnly; });
          form.querySelector('[data-capacity-total]').hidden = !totalOnly;
          form.elements.capacity_adults.disabled = totalOnly;
          form.elements.capacity_children.disabled = totalOnly;
          form.elements.max_occupancy.disabled = !totalOnly;
          form.elements.capacity_adults.required = !totalOnly;
          form.elements.capacity_children.required = !totalOnly;
          form.elements.max_occupancy.required = totalOnly;
        };
        capacityContractInput.addEventListener('change', syncCapacityContract);
        syncCapacityContract();
        const search = form.querySelector('[data-amenity-search]');
        search?.addEventListener('input', () => {
          const term = search.value.trim().toLowerCase();
          form.querySelectorAll('.hotel-amenity-group').forEach((group) => {
            group.hidden = term && !group.textContent.toLowerCase().includes(term);
          });
        });
        syncBedRows();
        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          const fd = new FormData(form);
          const bedConfiguration = Array.from(form.querySelectorAll('.hotel-bed-row')).map((row) => {
            const type = row.querySelector('[data-bed-type]').value;
            const quantity = Number(row.querySelector('[data-bed-quantity]').value);
            const label = row.querySelector('[data-bed-label]').value.trim();
            return { type, quantity, ...(type === 'other' && label ? { label: { en: label } } : {}) };
          });
          const candidate = {
            ...room,
            code: String(fd.get('code') || '').trim().toLowerCase(),
            name_i18n: readI18n(fd, 'name'),
            description_i18n: readI18n(fd, 'description'),
            floor_label_i18n: readI18n(fd, 'floor_label'),
            capacity_adults: fd.get('capacity_contract') === 'total_only' ? null : Number(fd.get('capacity_adults')),
            capacity_children: fd.get('capacity_contract') === 'total_only' ? null : Number(fd.get('capacity_children')),
            max_occupancy: fd.get('capacity_contract') === 'total_only' ? Number(fd.get('max_occupancy')) : null,
            inventory_mode: String(fd.get('inventory_mode')),
            base_inventory_count: fd.get('inventory_mode') === 'unitized' ? 0 : Number(fd.get('base_inventory_count')),
            bathrooms: fd.get('bathrooms') === '' ? null : Number(fd.get('bathrooms')),
            size_sqm: fd.get('size_sqm') === '' ? null : Number(fd.get('size_sqm')),
            status: existing ? String(fd.get('status')) : 'draft',
            sort_order: Number(fd.get('sort_order')),
            bed_configuration: bedConfiguration,
            amenities: fd.getAll('room_amenity'),
            gallery: separateAlbum ? room.gallery.slice() : Core.normalizeGallery([
              ...fd.getAll('room_gallery_url'),
              ...fd.getAll('property_gallery_photo'),
              ...(isLegacyPreparation ? fd.getAll('legacy_property_photo') : []),
            ]),
          };
          let validated;
          try { validated = Core.validateRoomType(candidate, state.workspace); }
          catch (error) { toast(error.message, 'error'); return; }
          let files;
          try { files = validateSelectedImages(form.elements.room_gallery_files?.files || []); }
          catch (error) { toast(error.message, 'error'); return; }
          const roomUploader = window.HotelsV2AdminMedia?.uploadRoomGallery;
          if (files.length && typeof roomUploader !== 'function') {
            toast('Optimized room-image uploader is unavailable. Your editor values remain open.', 'error');
            return;
          }
          const allowedPropertyPhotos = new Set(Core.normalizeGallery(state.workspace.property.photos));
          if (fd.getAll('property_gallery_photo').some((url) => !allowedPropertyPhotos.has(String(url)))) {
            toast('A selected shared photo is no longer in this exact property gallery. Refresh before Review.', 'error');
            return;
          }
          const propertySlug = state.workspace.property.slug;
          const roomSubmit = overlay.querySelector('button[form="hotelRoomEditorForm"]');
          let uploadedUrls = [];
          if (files.length) {
            roomSubmit.disabled = true;
            roomSubmit.textContent = 'Optimizing photos…';
            setModalSaving(overlay, true);
            try {
              uploadedUrls = await roomUploader(propertySlug, validated.id, files);
              validated = {
                ...validated,
                gallery: Core.normalizeGallery([...validated.gallery, ...uploadedUrls]),
              };
            } catch (error) {
              setModalSaving(overlay, false);
              roomSubmit.disabled = false;
              roomSubmit.textContent = `Review ${existing ? 'changes' : isLegacyPreparation ? 'shadow Room Type' : 'new Room Type'}`;
              toast(error?.message || 'Room gallery upload failed before Review.', 'error');
              return;
            }
          }
          clearRoomFilePreview();
          setModalSaving(overlay, false);
          closeModal({ restoreFocus: false });
          const cleanupUploaded = async () => {
            if (!uploadedUrls.length) return;
            await window.HotelsV2AdminMedia?.removeRoomGalleryUploads?.(propertySlug, validated.id, uploadedUrls);
            uploadedUrls = [];
          };
          const cleanupRejectedUpload = async (error) => {
            if (error?.isDefinitiveFailure) await cleanupUploaded();
          };
          try {
            const reviewOpened = existing
              ? await openReview(roomControlReviewOptions(existing, validated, {
                onCancel: files.length ? cleanupUploaded : null,
                onApplyError: files.length ? cleanupRejectedUpload : null,
                closeOnApplyError: files.length > 0,
              }))
              : await openReview({
                title: isLegacyPreparation ? 'Review legacy → shadow Room Type' : 'Review new Room Type',
                entity: 'room_type', before: existing, after: validated,
                operation: Core.operationForEntity('room_type', validated, existing),
                onCancel: files.length ? cleanupUploaded : null,
                onApplyError: files.length ? cleanupRejectedUpload : null,
                closeOnApplyError: files.length > 0,
                contextMessage: isLegacyPreparation
                  ? 'The exact legacy property remains live and unchanged. This reviewed operation creates one draft Room Type only; pricing migration stays separate.'
                  : 'A new Room Type is always created as draft unless an Admin explicitly reviewed another inert configuration status.',
                successMessage: isLegacyPreparation ? 'Existing accommodation prepared as one inert draft Room Type.' : 'Room Type created as an inert configuration.',
              });
            if (reviewOpened === false) await cleanupUploaded();
          } catch (error) {
            try { await cleanupUploaded(); } catch (cleanupError) { console.error('Failed to clean Room media after Review preparation was rejected:', cleanupError); }
            toast(error?.userMessage || error?.message || 'Room changes could not be prepared for Review. Pending uploads were removed.', 'error');
          }
        });
      },
    });
  }

  function openUnitEditor(unitId = null, roomTypeId = null) {
    const existing = unitId ? state.workspace.units.find((unit) => unit.id === unitId) : null;
    const parentId = existing?.room_type_id || Core.normalizeUuid(roomTypeId);
    const room = state.workspace.room_types.find((candidate) => candidate.id === parentId);
    if (!room || room.inventory_mode !== 'unitized') {
      toast('Physical units can be managed only for a unitized Room Type.', 'error');
      return;
    }
    const unit = existing || Core.normalizeUnit({ id: Core.newUuid(), room_type_id: room.id, code: '', name_i18n: {}, status: 'active', version: 1 });
    openModal({
      title: existing ? 'Edit physical unit' : `Add unit to ${Core.i18nText(room.name_i18n, 'en', room.code)}`,
      body: `<form id="hotelUnitEditorForm" class="hotel-workspace-form">
        <div class="hotel-workspace-form-grid"><label class="admin-form-field"><span>Unit code</span><input name="code" value="${escapeAttr(unit.code)}" required pattern="[a-z0-9](?:[a-z0-9_]|-)*" /></label><label class="admin-form-field"><span>Status</span><select name="status">${Core.UNIT_STATUSES.map((status) => `<option value="${status}" ${unit.status === status ? 'selected' : ''}>${escapeHtml(status)}</option>`).join('')}</select></label></div>
        ${i18nFields('name', 'Optional display name', unit.name_i18n)}
        <div class="hotel-workspace-locked-fields"><div><span>Room Type</span><strong>${escapeHtml(Core.i18nText(room.name_i18n, 'en', room.code))}</strong></div></div>
        <details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary><code>${escapeHtml(unit.id)}</code></details>
      </form>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="hotelUnitEditorForm">Review unit</button>',
      onReady(overlay) {
        overlay.querySelector('#hotelUnitEditorForm')?.addEventListener('submit', async (event) => {
          event.preventDefault();
          const fd = new FormData(event.currentTarget);
          let validated;
          try {
            validated = Core.validateUnit({
              ...unit,
              code: String(fd.get('code') || '').trim().toLowerCase(),
              name_i18n: readI18n(fd, 'name'),
              status: String(fd.get('status')),
            }, state.workspace);
          } catch (error) { toast(error.message, 'error'); return; }
          closeModal({ restoreFocus: false });
          await openReview({
            title: existing ? 'Review unit changes' : 'Review new physical unit',
            entity: 'unit', before: existing, after: validated,
            operation: Core.operationForEntity('unit', validated, existing),
            successMessage: existing ? 'Physical unit updated.' : 'Physical unit created.',
          });
        });
      },
    });
  }

  async function duplicateRoom(roomId) {
    const source = state.workspace.room_types.find((room) => room.id === roomId);
    if (!source) return;
    const duplicate = Core.buildDuplicateRoom(source, state.workspace);
    const operation = Core.operationForEntity('room_type', { ...duplicate, source_id: source.id }, source, 'duplicate');
    operation.id = duplicate.id;
    operation.expected_version = source.version;
    closeModal({ restoreFocus: false });
    await openReview({
      title: 'Review Room Type duplicate', entity: 'room_type', before: source, after: duplicate, operation,
      contextMessage: 'The duplicate is always an inert draft with pooled inventory set to 0. Exact source-Room uploads, units, daily inventory, bookings and Room Rate products are not copied; only photos also present in this exact property gallery may be retained.',
      successMessage: 'Room Type duplicated as an inert draft. Exact Room media, inventory, units, bookings and Rate products were not copied.',
    });
  }

  async function disableRoom(roomId) {
    const room = state.workspace.room_types.find((candidate) => candidate.id === roomId);
    if (!room) return;
    const linkedRates = state.workspace.room_rates.filter((rate) => rate.room_type_id === room.id);
    const activeRates = linkedRates.filter((rate) => rate.is_active === true);
    const activeUnits = state.workspace.units.filter((unit) => unit.room_type_id === room.id && unit.status === 'active');
    const allocationRules = Core.asArray(state.h3Configuration?.allocation_rules).filter((rule) => (
      (rule.is_active === true || String(rule.review_status || '').toLowerCase() === 'reviewed')
      && Core.asArray(rule.items).some((item) => Core.normalizeUuid(item.room_type_id) === room.id)
    ));
    const exactInventoryRows = Math.max(0, Number(state.workspace.counts?.daily_inventory_by_room?.[room.id] || 0));
    const blockers = [
      ...(activeRates.length ? [`${activeRates.length} active linked Room Rate product${activeRates.length === 1 ? '' : 's'}`] : []),
      ...(activeUnits.length ? [`${activeUnits.length} active physical unit${activeUnits.length === 1 ? '' : 's'}`] : []),
      ...(allocationRules.length ? [`${allocationRules.length} active/reviewed allocation rule${allocationRules.length === 1 ? '' : 's'}`] : []),
      ...(exactInventoryRows ? [`${exactInventoryRows} exact-date inventory row${exactInventoryRows === 1 ? '' : 's'}`] : []),
    ];
    if (blockers.length) {
      openModal({
        title: 'Room Type cannot be disabled yet',
        body: `<section class="hotel-workspace-card hotel-property-empty--error"><span class="hotel-workspace-eyebrow">Dependency-safe lifecycle</span><h4>Resolve linked operational state first</h4><ul class="hotel-readiness-list hotel-readiness-list--blockers">${blockers.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul><p>Disable or detach these exact dependencies through their own reviewed workflows, then reopen this Room Type. Nothing was changed.</p><details class="hotel-review-diagnostics"><summary>Exact Room diagnostics</summary><code>${escapeHtml(room.id)}</code>${linkedRates.map((rate) => `<code>${escapeHtml(rate.id)}</code>`).join('')}</details></section>`,
      });
      return;
    }
    const after = { ...room, status: 'disabled' };
    await openReview(roomControlReviewOptions(room, after, {
      operationType: 'disable',
      contextMessage: `${linkedRates.length} inactive linked Room Rate product${linkedRates.length === 1 ? '' : 's'} will remain unchanged and inert. The server will recheck exact allocations, units, inventory, calendars and future booking dependencies before disabling; no row is deleted or cascaded.`,
      successMessage: 'Room Type disabled. No linked rows were deleted or changed.',
    }));
  }

  function calendarProducts(calendar = state.calendar.data) {
    const data = Core.asObject(calendar);
    const roomById = new Map(state.workspace.room_types.map((room) => [room.id, room]));
    const planById = new Map(state.workspace.rate_plans.map((plan) => [plan.id, plan]));
    const pricingRateById = new Map(Core.asArray(state.pricingControl?.room_rates)
      .map((rate) => [Core.normalizeUuid(rate.id), rate]));
    const pricingScheduleById = new Map(Core.asArray(state.pricingControl?.pricing_schedules)
      .map((schedule) => [Core.normalizePricingScheduleId(schedule.id), schedule]));
    const propertyPricingDefault = Core.asObject(state.pricingControl?.property_pricing_default);
    return Core.asArray(data.room_rates).map((raw) => {
      const rate = Core.asObject(raw);
      const exactPricingRate = pricingRateById.get(Core.normalizeUuid(rate.id)) || rate;
      const room = roomById.get(rate.room_type_id) || Core.asObject(rate.room_type);
      const plan = planById.get(rate.rate_plan_id) || Core.asObject(rate.rate_plan);
      const schedule = exactPricingRate.pricing_schedule_id
        ? pricingScheduleById.get(Core.normalizePricingScheduleId(exactPricingRate.pricing_schedule_id))
          || state.workspace.pricing_schedules.find((candidate) => candidate.id === exactPricingRate.pricing_schedule_id)
        : null;
      const scheduleTierCount = schedule
        ? Core.asArray(schedule.tiers).filter((tier) => tier.is_active !== false).length
          || state.workspace.pricing_schedule_tiers.filter((tier) => tier.schedule_id === schedule.id && tier.is_active !== false).length
        : 0;
      const pricingSource = String(exactPricingRate.pricing_source || '').trim();
      const pricingLabel = (() => {
        if (pricingSource === 'pricing_schedule' && schedule) {
          const ownership = schedule.sharing_mode === 'shared' ? 'Shared' : 'Independent';
          return `${ownership} ${scheduleTierCount}-tier schedule authoritative`;
        }
        if (pricingSource === 'independent_tiers') {
          const tierCount = Core.asArray(exactPricingRate.independent_tiers)
            .filter((tier) => tier.is_active !== false).length;
          return `Independent ${tierCount}-tier occupancy pricing authoritative`;
        }
        if (pricingSource === 'base_nightly_rate'
            && exactPricingRate.base_nightly_rate_authoritative === true) {
          return `${formatMoney(exactPricingRate.base_nightly_rate, exactPricingRate.currency)} Room Rate base authoritative`;
        }
        if (pricingSource === 'property_default') {
          return propertyPricingDefault.id
            ? `${formatMoney(propertyPricingDefault.nightly_rate, propertyPricingDefault.currency)} Property fallback authoritative`
            : 'Property fallback authoritative';
        }
        if (pricingSource === 'missing') return 'Pricing source missing · configure Rates & Pricing';
        return schedule
          ? `${scheduleTierCount}-tier linked shadow schedule · confirm authority in Rates & Pricing`
          : 'Pricing authority not loaded · open Rates & Pricing';
      })();
      return {
        ...rate,
        id: Core.normalizeUuid(rate.id),
        room_type_id: Core.normalizeUuid(rate.room_type_id || room.id),
        room_name: Core.i18nText(rate.room_name_i18n || room.name_i18n, 'en', room.code || 'Room Type'),
        room_code: String(room.code || rate.room_code || '').trim(),
        room_version: Number(room.version || rate.room_version || 0) || null,
        base_inventory_count: Number(room.base_inventory_count ?? rate.base_inventory_count ?? 0),
        rate_plan_name: Core.i18nText(rate.rate_plan_name_i18n || plan.name_i18n, 'en', plan.code || 'Rate Plan'),
        rate_plan_code: String(plan.code || rate.rate_plan_code || '').trim(),
        currency: String(exactPricingRate.currency || state.pricingControl?.property?.currency || state.workspace.property.currency || ''),
        pricing_label: pricingLabel,
      };
    }).filter((rate) => rate.id && rate.room_type_id);
  }

  function calendarRecordMaps(calendar = state.calendar.data) {
    const data = Core.asObject(calendar);
    const dailyRates = new Map();
    const inventory = new Map();
    const overrides = new Map();
    const effective = new Map();
    Core.asArray(data.daily_rates).forEach((row) => dailyRates.set(`${row.room_rate_id}:${row.stay_date}`, row));
    Core.asArray(data.daily_inventory).forEach((row) => inventory.set(`${row.room_type_id}:${row.stay_date}`, row));
    Core.asArray(data.calendar_overrides).forEach((row) => overrides.set(`${row.room_rate_id}:${row.stay_date}`, row));
    Core.asArray(data.effective_cells).forEach((row) => {
      const productId = row.room_rate_id || row.product_id;
      const date = row.stay_date || row.date;
      if (productId && date) effective.set(`${productId}:${date}`, row);
    });
    return { dailyRates, inventory, overrides, effective };
  }

  function calendarCell(product, date, maps) {
    const rateRow = maps.dailyRates.get(`${product.id}:${date}`) || null;
    const inventoryRow = maps.inventory.get(`${product.room_type_id}:${date}`) || null;
    const overrideRow = maps.overrides.get(`${product.id}:${date}`) || null;
    const serverCell = maps.effective.get(`${product.id}:${date}`) || null;
    const sharedSchedule = Core.sharedScheduleCalendarDisplayState(product, date, overrideRow, inventoryRow);
    if (sharedSchedule) {
      return {
        rate: null,
        inventory: sharedSchedule.configured_inventory,
        closed: sharedSchedule.explicitly_closed,
        minimumStay: sharedSchedule.minimum_stay.mode === 'set' ? sharedSchedule.minimum_stay.value : null,
        maximumStay: sharedSchedule.maximum_stay.mode === 'set' ? sharedSchedule.maximum_stay.value : null,
        cta: sharedSchedule.closed_to_arrival.mode === 'set' && sharedSchedule.closed_to_arrival.value === true,
        ctd: sharedSchedule.closed_to_departure.mode === 'set' && sharedSchedule.closed_to_departure.value === true,
        source: 'Shadow only · H3 occupancy/allocation pending',
        requestable: false,
        blockingReasons: [sharedSchedule.blocker],
        rateRow,
        inventoryRow,
        overrideRow,
        serverCell,
        unresolved: true,
        sharedSchedule,
      };
    }
    if (!serverCell) {
      return {
        rate: null,
        inventory: null,
        closed: true,
        minimumStay: null,
        maximumStay: null,
        cta: false,
        ctd: false,
        source: 'Unresolved — reload required',
        requestable: null,
        blockingReasons: [],
        rateRow,
        inventoryRow,
        overrideRow,
        serverCell: null,
        unresolved: true,
      };
    }
    const resolved = Core.asObject(serverCell?.resolved);
    const resolvedNight = Core.asObject(Core.asArray(resolved.nightly_breakdown)[0]);
    const rate = resolvedNight.nightly_rate ?? serverCell.nightly_rate ?? serverCell.effective_nightly_rate ?? null;
    const inventory = resolvedNight.sellable_units ?? serverCell.sellable_units ?? serverCell.effective_sellable_units ?? null;
    const closed = Boolean(resolvedNight.closed ?? serverCell.closed ?? serverCell.effective_closed ?? true);
    const minimumStay = resolvedNight.minimum_stay ?? serverCell.minimum_stay ?? null;
    const maximumStay = resolvedNight.maximum_stay ?? serverCell.maximum_stay ?? null;
    const cta = Boolean(resolvedNight.closed_to_arrival ?? serverCell.closed_to_arrival ?? false);
    const ctd = Boolean(resolvedNight.closed_to_departure ?? serverCell.closed_to_departure ?? false);
    const provenance = Core.asObject(resolvedNight.provenance || serverCell.provenance);
    const blockingReasons = Core.asArray(serverCell.blocking_reasons || resolved.blocking_reasons);
    const requestableValue = serverCell.requestable ?? resolved.requestable ?? resolved.bookable;
    const requestable = typeof requestableValue === 'boolean'
      ? requestableValue
      : (blockingReasons.length ? false : null);
    const source = String(resolvedNight.source || serverCell.source_label || serverCell.source || provenance.source
      || blockingReasons[0]?.code || blockingReasons[0] || 'Resolved');
    return {
      rate,
      inventory,
      closed,
      minimumStay,
      maximumStay,
      cta,
      ctd,
      source,
      requestable,
      blockingReasons,
      rateRow,
      inventoryRow,
      overrideRow,
      serverCell,
      unresolved: rate == null || inventory == null,
    };
  }

  function calendarBlockingReasonLabel(reason) {
    const source = typeof reason === 'string' ? { code: reason } : Core.asObject(reason);
    const code = String(source.code || source.reason || 'not_requestable').trim();
    const labels = {
      closed_to_departure: source.stay_date
        ? `Checkout ${source.stay_date}: closed to departure`
        : 'Closed to departure on checkout date',
      closed_to_arrival: 'Closed to arrival',
      insufficient_or_closed_inventory: 'Inventory unavailable or closed',
      missing_occupancy_los_tier: 'No matching occupancy / stay tier',
      ambiguous_range_rules: 'Ambiguous seasonal rules',
      ambiguous_weekday_rules: 'Ambiguous weekday rules',
      invalid_resolved_stay_restriction: 'Invalid stay restriction',
      shared_room_pricing_schedule_requires_h3_resolution: 'H3 occupancy/allocation resolution required',
    };
    return labels[code] || code.replaceAll('_', ' ');
  }

  function isCalendarDateSelected(date) {
    return Boolean(state.calendar.selection_start && state.calendar.selection_end
      && date >= state.calendar.selection_start && date <= state.calendar.selection_end);
  }

  function calendarCellMarkup(product, date, maps) {
    const cell = calendarCell(product, date, maps);
    const restrictions = [
      cell.minimumStay ? `Min ${cell.minimumStay}` : '',
      cell.maximumStay ? `Max ${cell.maximumStay}` : '',
      cell.cta ? 'CTA' : '',
      cell.ctd ? 'CTD' : '',
    ].filter(Boolean);
    const selected = isCalendarDateSelected(date) && state.calendar.selected_product_ids.includes(product.id);
    if (cell.sharedSchedule) {
      const shadow = cell.sharedSchedule;
      const nightlyRate = shadow.nightly_rate.mode === 'set'
        ? `Exact date draft rate: ${formatMoney(shadow.nightly_rate.value, product.currency)}`
        : shadow.nightly_rate.mode === 'clear'
          ? 'Exact date rate cleared · shared schedule inherited'
          : 'No exact date price override';
      const inventory = shadow.inventory_source === 'exact_room_date'
        ? `Exact room inventory: ${shadow.configured_inventory} room${Number(shadow.configured_inventory) === 1 ? '' : 's'}`
        : `${shadow.sellable_units.mode === 'clear' ? 'Daily inventory cleared · ' : ''}Base room inventory: ${shadow.configured_inventory}`;
      const shadowRestrictions = [
        shadow.explicitly_closed ? 'Closed' : '',
        ...restrictions,
      ].filter(Boolean);
      return `<button type="button" class="hotel-calendar-cell is-shadow-schedule${selected ? ' is-selected' : ''}${shadow.explicitly_closed ? ' is-closed' : ''} is-not-requestable" data-calendar-cell data-product-id="${escapeAttr(product.id)}" data-date="${escapeAttr(date)}" aria-pressed="${selected}" title="${escapeAttr(`${product.room_name} · ${product.rate_plan_name} · ${date}`)}">
        <strong>Shared schedule · H3 pending</strong>
        <span>${escapeHtml(nightlyRate)}</span>
        <span>${escapeHtml(inventory)}</span>
        <small>${shadowRestrictions.length ? escapeHtml(shadowRestrictions.join(' · ')) : 'No exact restrictions'}</small>
        <em class="hotel-calendar-cell__blocker">Shadow only · not requestable until occupancy/allocation is resolved</em>
        <i>Exact room configuration</i>
      </button>`;
    }
    const blockerLabels = cell.blockingReasons.map(calendarBlockingReasonLabel);
    const requestability = !cell.unresolved && cell.requestable === false
      ? `<em class="hotel-calendar-cell__blocker">Not requestable${blockerLabels.length ? ` · ${escapeHtml(blockerLabels.join(' · '))}` : ''}</em>`
      : '';
    return `<button type="button" class="hotel-calendar-cell${selected ? ' is-selected' : ''}${cell.closed ? ' is-closed' : ''}${cell.requestable === false ? ' is-not-requestable' : ''}" data-calendar-cell data-product-id="${escapeAttr(product.id)}" data-date="${escapeAttr(date)}" aria-pressed="${selected}" title="${escapeAttr(`${product.room_name} · ${product.rate_plan_name} · ${date}`)}">
      <strong>${cell.unresolved ? 'Not resolved' : cell.closed ? 'Closed' : escapeHtml(formatMoney(cell.rate, product.currency))}</strong>
      <span>${cell.inventory == null ? 'Inventory unavailable' : `${cell.inventory} room${Number(cell.inventory) === 1 ? '' : 's'}`}</span>
      ${restrictions.length ? `<small>${escapeHtml(restrictions.join(' · '))}</small>` : '<small>No restrictions</small>'}
      ${requestability}
      <i>${escapeHtml(cell.source)}</i>
    </button>`;
  }

  function calendarMonthTitle(range) {
    const start = parseIsoDate(range.start);
    const end = parseIsoDate(range.end);
    if (!start || !end) return `${range.start} – ${range.end}`;
    if (state.calendar.view === 'week') {
      return `${calendarDateLabel(range.start, { long: true })} – ${calendarDateLabel(range.end, { long: true })}`;
    }
    if (state.calendar.view === 'two_months') {
      const format = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
      return `${format.format(start)} – ${format.format(end)}`;
    }
    return new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(start);
  }

  function renderCalendarDesktop(products, dates, maps) {
    return `<div class="hotel-calendar-grid-shell" tabindex="0" aria-label="Monthly room rate and inventory calendar">
      <table class="hotel-calendar-grid">
        <thead><tr><th class="hotel-calendar-grid__product"><span>Room × Rate Plan</span><small>Choose products to edit</small></th>${dates.map((date) => `<th class="${date === todayIsoDate() ? 'is-today' : ''}"><span>${escapeHtml(calendarDateLabel(date))}</span><small>${escapeHtml(date.slice(5))}</small></th>`).join('')}</tr></thead>
        <tbody>${products.map((product) => `<tr data-calendar-product-row="${escapeAttr(product.id)}"><th class="hotel-calendar-grid__product"><label><input type="checkbox" data-calendar-product-check value="${escapeAttr(product.id)}" ${state.calendar.selected_product_ids.includes(product.id) ? 'checked' : ''} /><span><strong>${escapeHtml(product.room_name)}</strong><small>${escapeHtml(product.rate_plan_name)} · ${escapeHtml(product.pricing_label)}</small></span></label></th>${dates.map((date) => `<td>${calendarCellMarkup(product, date, maps)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>`;
  }

  function renderCalendarMobile(products, dates, maps) {
    const selectedProduct = products.find((product) => product.id === state.calendar.mobile_product_id) || products[0];
    if (!selectedProduct) return '';
    return `<div class="hotel-calendar-mobile">
      <label class="admin-form-field"><span>Room and Rate Plan</span><select data-calendar-mobile-product>${products.map((product) => `<option value="${escapeAttr(product.id)}" ${product.id === selectedProduct.id ? 'selected' : ''}>${escapeHtml(product.room_name)} · ${escapeHtml(product.rate_plan_name)}</option>`).join('')}</select></label>
      <label class="hotel-calendar-mobile__select"><input type="checkbox" data-calendar-product-check value="${escapeAttr(selectedProduct.id)}" ${state.calendar.selected_product_ids.includes(selectedProduct.id) ? 'checked' : ''} /> Include this product in the next edit</label>
      <div class="hotel-calendar-mobile__days">${dates.map((date) => `<article class="${date === todayIsoDate() ? 'is-today' : ''}"><header><strong>${escapeHtml(calendarDateLabel(date, { long: true }))}</strong><small>${escapeHtml(date)}</small></header>${calendarCellMarkup(selectedProduct, date, maps)}</article>`).join('')}</div>
    </div>`;
  }

  function renderCalendarRuleLists(products) {
    const selected = new Set(state.calendar.selected_product_ids);
    const rules = Core.asArray(state.calendar.data?.rate_rules).filter((rule) => !selected.size || selected.has(rule.room_rate_id));
    const tiers = Core.asArray(state.calendar.data?.occupancy_tiers).filter((tier) => !selected.size || selected.has(tier.room_rate_id));
    const productById = new Map(products.map((product) => [product.id, product]));
    return `<aside class="hotel-calendar-rules">
      <section class="hotel-workspace-card">
        <div class="hotel-calendar-rules__heading"><div><span class="hotel-workspace-eyebrow">Pricing summary · read only here</span><h4>${rules.length} seasonal / weekday rule${rules.length === 1 ? '' : 's'}</h4></div></div>
        ${rules.length ? `<ul>${rules.slice(0, 20).map((rule) => { const product = productById.get(rule.room_rate_id); return `<li><span><strong>${escapeHtml(product?.room_name || 'Rate product')} · ${escapeHtml(formatMoney(rule.nightly_rate, product?.currency))}</strong><small>${escapeHtml(rule.valid_from)} → ${escapeHtml(rule.valid_to)} · priority ${Number(rule.priority || 0)}${rule.is_active === false ? ' · inactive' : ''}</small></span></li>`; }).join('')}</ul>` : '<p>No seasonal / weekday rules in this loaded Calendar range.</p>'}
      </section>
      <section class="hotel-workspace-card">
        <div class="hotel-calendar-rules__heading"><div><span class="hotel-workspace-eyebrow">Pricing source · read only here</span><h4>${tiers.length} independent occupancy / LOS tier${tiers.length === 1 ? '' : 's'}</h4></div></div>
        ${tiers.length ? `<ul>${tiers.slice(0, 30).map((tier) => { const product = productById.get(tier.room_rate_id); return `<li><span><strong>${Number(tier.guest_count)} guests · ${Number(tier.threshold_nights)}+ nights</strong><small>${escapeHtml(product?.room_name || 'Rate product')} · ${escapeHtml(formatMoney(tier.nightly_rate, product?.currency))}${tier.is_active === false ? ' · inactive' : ''}</small></span></li>`; }).join('')}</ul>` : '<p>No independent product tiers in this loaded Calendar range.</p>'}
        <button class="btn-primary" type="button" data-calendar-open-pricing>Open Rates & Pricing</button>
      </section>
    </aside>`;
  }

  function renderCalendarLoaded(panel, range, data) {
    const products = calendarProducts(data);
    const dates = enumerateCalendarDates(range.start, range.end);
    const maps = calendarRecordMaps(data);
    const selectedCount = state.calendar.selected_product_ids.length;
    const selectionLabel = state.calendar.selection_start
      ? `${state.calendar.selection_start}${state.calendar.selection_end !== state.calendar.selection_start ? ` → ${state.calendar.selection_end}` : ''}`
      : 'Select one date or a range';
    if (!products.length) {
      panel.innerHTML = `${workspacePanelHeader('Calendar & Availability', 'Manual inventory and operational restrictions for normalized Room × Rate Plan products.')}
        <section class="hotel-workspace-card hotel-placeholder-card"><span class="hotel-workspace-eyebrow">Rooms V2 shadow</span><h4>No Room Rate products to calendar yet</h4><p>The current legacy property and its public prices remain unchanged. Prepare a normalized Room Type, Rate Plan and Room Rate product first.</p><button class="btn-primary" type="button" data-calendar-open-rooms>Open Rooms & Rates</button></section>`;
      panel.querySelector('[data-calendar-open-rooms]')?.addEventListener('click', () => { state.activeTab = 'rooms'; renderWorkspace(); });
      return;
    }
    if (!state.calendar.mobile_product_id || !products.some((product) => product.id === state.calendar.mobile_product_id)) {
      state.calendar.mobile_product_id = products[0].id;
    }
    panel.innerHTML = `${workspacePanelHeader('Calendar & Availability', 'Select exact products and dates, then Review one transactional inventory / closure update. Prices remain read-only here.')}
      <section class="hotel-calendar-toolbar hotel-workspace-card">
        <div class="hotel-calendar-toolbar__navigation"><button class="btn-secondary" type="button" data-calendar-shift="-1" aria-label="Previous ${state.calendar.view}">←</button><button class="btn-secondary" type="button" data-calendar-today>Today</button><button class="btn-secondary" type="button" data-calendar-shift="1" aria-label="Next ${state.calendar.view}">→</button><strong>${escapeHtml(calendarMonthTitle(range))}</strong></div>
        <div class="hotel-calendar-toolbar__actions"><label><span>View</span><select data-calendar-view><option value="month" ${state.calendar.view === 'month' ? 'selected' : ''}>Month</option><option value="two_months" ${state.calendar.view === 'two_months' ? 'selected' : ''}>2 months</option><option value="week" ${state.calendar.view === 'week' ? 'selected' : ''}>Week</option></select></label><button class="btn-secondary" type="button" data-calendar-select-all>${selectedCount === products.length ? 'Clear products' : 'Select all products'}</button><button class="btn-primary" type="button" data-calendar-edit-range ${selectedCount && state.calendar.selection_start ? '' : 'disabled'}>Edit selected range</button></div>
        <div class="hotel-calendar-selection" aria-live="polite"><strong>${selectedCount} product${selectedCount === 1 ? '' : 's'} selected</strong><span>${escapeHtml(selectionLabel)}</span><button type="button" data-calendar-clear-selection ${state.calendar.selection_start ? '' : 'disabled'}>Clear dates</button></div>
      </section>
      <div class="hotel-calendar-layout"><section class="hotel-calendar-board">${renderCalendarDesktop(products, dates, maps)}${renderCalendarMobile(products, dates, maps)}</section>${renderCalendarRuleLists(products)}</div>
      <section class="hotel-calendar-legend"><span><i class="is-base"></i> Base</span><span><i class="is-manual"></i> Manual / resolved override</span><span><i class="is-closed"></i> Closed</span><small>Displayed cells use server-resolved effective values and provenance whenever supplied. Raw rows remain in the reviewed concurrency snapshot.</small></section>`;
    bindCalendarPanel(panel, products, range);
  }

  async function loadCalendarRange() {
    if (!state.workspace || state.calendar.loading) return;
    const propertyId = state.workspace.property.id;
    const range = activeCalendarRange();
    state.calendar.loading = true;
    state.calendar.error = null;
    renderActivePanel();
    try {
      const [data, externalResult] = await Promise.all([
        Repository.getAvailabilityControl(propertyId, range.start, range.end),
        Repository.getExternalCalendarControl(propertyId)
          // 114450's review-list Get expires pending proposals. Loading a
          // calendar/range must never initiate that lifecycle mutation.
          .then((control) => ({ control, error: null, reviews: null, reviewsError: null }))
          .catch((error) => ({ control: null, error, reviews: null, reviewsError: null })),
      ]);
      if (!state.workspace || state.workspace.property.id !== propertyId) return;
      state.calendar.data = data;
      state.calendar.external_calendar = externalResult.control;
      state.calendar.external_calendar_error = externalResult.error;
      state.calendar.external_calendar_provider_reviews = externalResult.reviews;
      state.calendar.external_calendar_provider_reviews_error = externalResult.reviewsError;
      refreshAdminLifecycleBanner();
      const targetIds = new Set([...data.room_types.map((room) => room.id), ...data.room_rates.map((rate) => rate.id)]);
      state.calendar.selected_product_ids = state.calendar.selected_product_ids.filter((id) => targetIds.has(id));
    } catch (error) {
      state.calendar.error = error;
    } finally {
      state.calendar.loading = false;
      if (state.workspace?.property.id === propertyId && state.activeTab === 'calendar') renderActivePanel();
    }
  }

  function shiftCalendar(periods) {
    const anchor = parseIsoDate(state.calendar.anchor_date || todayIsoDate());
    if (!anchor) return;
    if (state.calendar.view === 'week') anchor.setUTCDate(anchor.getUTCDate() + Number(periods) * 7);
    else anchor.setUTCMonth(anchor.getUTCMonth() + Number(periods) * (state.calendar.view === 'two_months' ? 2 : 1), 1);
    state.calendar.anchor_date = isoDateFromUtc(anchor);
    state.calendar.data = null;
    state.calendar.error = null;
    state.calendar.selection_start = null;
    state.calendar.selection_end = null;
    state.calendar.selection_anchor = null;
    renderActivePanel();
  }

  function chooseCalendarDate(productId, date, extend = false) {
    if (!state.calendar.selected_product_ids.includes(productId)) state.calendar.selected_product_ids.push(productId);
    const existingAnchor = state.calendar.selection_anchor || (extend ? state.calendar.selection_start : null);
    if (existingAnchor) {
      state.calendar.selection_start = existingAnchor < date ? existingAnchor : date;
      state.calendar.selection_end = existingAnchor > date ? existingAnchor : date;
      state.calendar.selection_anchor = null;
    } else {
      state.calendar.selection_start = date;
      state.calendar.selection_end = date;
      state.calendar.selection_anchor = date;
    }
    renderActivePanel();
  }

  function bindCalendarPanel(panel, products, range) {
    panel.querySelectorAll('[data-calendar-cell]').forEach((button) => button.addEventListener('click', (event) => {
      chooseCalendarDate(button.dataset.productId, button.dataset.date, event.shiftKey);
    }));
    panel.querySelectorAll('[data-calendar-product-check]').forEach((checkbox) => checkbox.addEventListener('change', () => {
      const id = checkbox.value;
      state.calendar.selected_product_ids = checkbox.checked
        ? Array.from(new Set([...state.calendar.selected_product_ids, id]))
        : state.calendar.selected_product_ids.filter((value) => value !== id);
      renderActivePanel();
    }));
    panel.querySelector('[data-calendar-mobile-product]')?.addEventListener('change', (event) => {
      state.calendar.mobile_product_id = event.currentTarget.value;
      renderActivePanel();
    });
    panel.querySelectorAll('[data-calendar-shift]').forEach((button) => button.addEventListener('click', () => shiftCalendar(Number(button.dataset.calendarShift))));
    panel.querySelector('[data-calendar-today]')?.addEventListener('click', () => {
      state.calendar.anchor_date = todayIsoDate(); state.calendar.data = null; state.calendar.error = null; renderActivePanel();
    });
    panel.querySelector('[data-calendar-view]')?.addEventListener('change', (event) => {
      state.calendar.view = ['week', 'two_months'].includes(event.currentTarget.value) ? event.currentTarget.value : 'month';
      state.calendar.data = null; state.calendar.error = null; renderActivePanel();
    });
    panel.querySelector('[data-calendar-select-all]')?.addEventListener('click', () => {
      state.calendar.selected_product_ids = state.calendar.selected_product_ids.length === products.length ? [] : products.map((product) => product.id);
      renderActivePanel();
    });
    panel.querySelector('[data-calendar-clear-selection]')?.addEventListener('click', () => {
      state.calendar.selection_start = null; state.calendar.selection_end = null; state.calendar.selection_anchor = null; renderActivePanel();
    });
    panel.querySelector('[data-calendar-edit-range]')?.addEventListener('click', openCalendarRangeEditor);
    panel.querySelector('[data-calendar-open-pricing]')?.addEventListener('click', () => {
      state.activeTab = 'pricing';
      renderWorkspace();
    });
    void range;
  }

  function renderCalendarPanel(panel) {
    const range = activeCalendarRange();
    const data = state.calendar.data;
    const rangeMatches = data?.hotel_id === state.workspace.property.id
      && data?.from === range.start && data?.to === range.end;
    if (state.calendar.loading) {
      panel.innerHTML = `${workspacePanelHeader('Calendar & Availability', 'Loading authoritative room rates, inventory and restrictions…')}<div class="hotel-property-empty"><span class="hotel-workspace-spinner" aria-hidden="true"></span> Loading ${escapeHtml(calendarMonthTitle(range))}…</div>`;
      return;
    }
    if (state.calendar.error) {
      panel.innerHTML = `${workspacePanelHeader('Calendar & Availability', 'The calendar failed closed; no raw-table fallback is used.')}<div class="hotel-property-empty hotel-property-empty--error"><p>${escapeHtml(state.calendar.error.message || 'Calendar could not be loaded.')}</p><button class="btn-secondary" type="button" data-calendar-retry>Retry exact range</button></div>`;
      panel.querySelector('[data-calendar-retry]')?.addEventListener('click', () => { state.calendar.error = null; void loadCalendarRange(); });
      return;
    }
    if (!rangeMatches) {
      panel.innerHTML = `${workspacePanelHeader('Calendar & Availability', 'Loading authoritative room rates, inventory and restrictions…')}<div class="hotel-property-empty"><span class="hotel-workspace-spinner" aria-hidden="true"></span> Loading ${escapeHtml(calendarMonthTitle(range))}…</div>`;
      void loadCalendarRange();
      return;
    }
    renderCalendarLoaded(panel, range, data);
  }

  function selectedCalendarProducts() {
    const selected = new Set(state.calendar.selected_product_ids);
    return calendarProducts().filter((product) => selected.has(product.id));
  }

  function buildCalendarPlan(operations) {
    const range = activeCalendarRange();
    const snapshotStart = state.calendar.data?.start_date;
    const snapshotEnd = state.calendar.data?.end_date;
    const plan = {
      hotel_id: state.workspace.property.id,
      // The concurrency token is bound to the complete loaded window. Exact
      // selected dates remain in operation payloads and in the Review rows.
      from: snapshotStart || range.start,
      to: snapshotEnd || range.end,
      reviewed_at: new Date().toISOString(),
      operations: Core.clone(operations),
    };
    if (state.calendar.data?.snapshot_token) plan.snapshot_token = state.calendar.data.snapshot_token;
    return plan;
  }

  function calendarReviewRows(rows) {
    return Core.asArray(rows).map((row) => `<tr><th>${escapeHtml(reviewFieldLabel(row.field))}</th><td>${reviewValueMarkup(row.before, row.field)}</td><td>${reviewValueMarkup(row.after, row.field)}</td></tr>`).join('');
  }

  function calendarReviewState(entity, row) {
    const source = Core.asObject(row);
    if (entity === 'daily_inventory') return {
      sellable_units: source.sellable_units ?? null,
      sellable_units_mode: source.sellable_units_mode ?? null,
      closed: source.closed ?? null,
      closed_mode: source.closed_mode ?? null,
      expires_at: source.expires_at ?? null,
    };
    return {
      nightly_rate: source.nightly_rate ?? null,
      nightly_rate_mode: source.nightly_rate_mode ?? null,
      minimum_stay: source.minimum_stay ?? null,
      minimum_stay_mode: source.minimum_stay_mode ?? null,
      maximum_stay: source.maximum_stay ?? null,
      maximum_stay_mode: source.maximum_stay_mode ?? null,
      closed_to_arrival: source.closed_to_arrival ?? null,
      closed_to_arrival_mode: source.closed_to_arrival_mode ?? null,
      closed_to_departure: source.closed_to_departure ?? null,
      closed_to_departure_mode: source.closed_to_departure_mode ?? null,
      expires_at: source.expires_at ?? null,
    };
  }

  function calendarExactReviewRows(operations) {
    const overrideById = new Map(Core.asArray(state.calendar.data?.calendar_overrides).map((row) => [row.id, row]));
    const inventoryByKey = new Map(Core.asArray(state.calendar.data?.daily_inventory).map((row) => [`${row.room_type_id}:${row.stay_date}`, row]));
    const productById = new Map(calendarProducts().map((product) => [product.id, product]));
    const roomById = new Map(state.workspace.room_types.map((room) => [room.id, room]));
    const rows = operations.slice(0, 200).map((operation) => {
      const payload = Core.asObject(operation.payload);
      const existing = operation.entity === 'daily_inventory'
        ? inventoryByKey.get(`${payload.room_type_id}:${payload.stay_date}`)
        : overrideById.get(operation.id);
      const after = operation.type === 'delete' ? null : { ...Core.asObject(existing), ...payload };
      const product = productById.get(payload.room_rate_id || existing?.room_rate_id);
      const room = roomById.get(payload.room_type_id || existing?.room_type_id || product?.room_type_id);
      const label = operation.entity === 'daily_inventory'
        ? `${Core.i18nText(room?.name_i18n, 'en', room?.code || 'Room Type')} inventory · ${payload.stay_date}`
        : `${product?.room_name || 'Rate product'} · ${product?.rate_plan_name || ''} · ${payload.stay_date || existing?.stay_date}`;
      return {
        field: label,
        before: existing ? calendarReviewState(operation.entity, existing) : 'Inherited / base value',
        after: after ? calendarReviewState(operation.entity, after) : 'Inherited / base value',
      };
    });
    if (operations.length > rows.length) rows.push({ field: 'Additional exact rows', before: 0, after: operations.length - rows.length });
    return rows;
  }

  async function openCalendarReview({ title, plan, rows, successMessage }) {
    if (!plan?.operations?.length) {
      toast('There are no Calendar changes to review.', 'info');
      return;
    }
    state.pendingReview = { calendarPlan: Core.clone(plan) };
    openModal({
      title,
      className: 'hotel-workspace-modal--review hotel-workspace-modal--wide',
      body: `<div class="hotel-review-summary"><p>One exact-property Calendar transaction will apply only if every reviewed version still matches.</p><dl><div><dt>Property</dt><dd>${escapeHtml(propertyTitle(state.workspace.property))}</dd></div><div><dt>Operations</dt><dd>${plan.operations.length}</dd></div><div><dt>Range</dt><dd>${escapeHtml(plan.from)} → ${escapeHtml(plan.to)}</dd></div><div><dt>Concurrency</dt><dd>Exact row versions</dd></div></dl><details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary><code>${escapeHtml(plan.hotel_id)}</code></details></div>
        <div class="hotel-review-table-wrap"><table class="hotel-review-table"><thead><tr><th>Change</th><th>Before</th><th>After</th></tr></thead><tbody>${calendarReviewRows(rows)}</tbody></table></div>
        <p class="hotel-workspace-safety-note">This remains inert V2 configuration. It does not publish the property, alter legacy prices, migrate bookings or enable a Hotels feature flag.</p>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Back</button><button class="btn-primary" type="button" data-calendar-review-confirm>Save reviewed Calendar changes</button>',
      onReady(overlay) {
        overlay.querySelector('[data-calendar-review-confirm]')?.addEventListener('click', async (event) => {
          const button = event.currentTarget;
          button.disabled = true;
          button.textContent = 'Saving…';
          setModalSaving(overlay, true);
          try {
            throw new Error('The retired H2B Calendar mutation path is disabled. Prepare a fresh ADMIN-D Review.');
            closeModal({ restoreFocus: false, skipCleanup: true, force: true });
            const activeRange = activeCalendarRange();
            if (result.calendar?.hotel_id === state.workspace.property.id
                && result.calendar.start_date === activeRange.start && result.calendar.end_date === activeRange.end) {
              state.calendar.data = result.calendar;
              if (Array.isArray(result.calendar.activity)) {
                state.workspace.activity = Core.clone(result.calendar.activity);
              }
              renderActivePanel();
            } else {
              state.calendar.data = null;
              await loadCalendarRange();
            }
            toast(successMessage || 'Reviewed Calendar changes saved.', 'success');
          } catch (error) {
            setModalSaving(overlay, false);
            button.disabled = false;
            button.textContent = 'Save reviewed Calendar changes';
            const message = error?.isStale
              ? 'Save stopped: Calendar data changed after Review. Reload the exact range and review again.'
              : error?.isAmbiguousOutcome
                ? 'The Calendar save result could not be confirmed. Reload before retrying; never submit the reviewed plan blindly.'
                : (error?.message || 'Calendar save failed. No partial change was kept.');
            toast(message, error?.isAmbiguousOutcome ? 'warning' : 'error');
          }
        });
      },
    });
  }

  function calendarPatchField(fd, field, options = {}) {
    const mode = String(fd.get(`${field}_mode`) || 'no_change');
    if (mode === 'no_change') return null;
    if (mode === 'clear') return { mode: 'clear' };
    if (options.boolean) return { mode: 'set', value: mode === 'true' };
    const raw = fd.get(field);
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 0 || (options.integer && !Number.isInteger(value)) || (options.positive && value <= 0)) {
      throw new Error(`${options.label || field} is invalid.`);
    }
    return { mode: 'set', value };
  }

  function rangePatchControl(name, label, type, options = {}) {
    const setLabel = options.setLabel || 'Set value';
    const clearLabel = options.clearLabel || 'Clear override';
    return `<label class="admin-form-field hotel-calendar-patch-field"><span>${escapeHtml(label)}</span><select name="${escapeAttr(name)}_mode" data-calendar-patch-mode><option value="no_change">No change</option><option value="set">${escapeHtml(setLabel)}</option><option value="clear">${escapeHtml(clearLabel)}</option></select><input name="${escapeAttr(name)}" type="${type}" min="${options.min ?? 0}" step="${options.step || 1}" placeholder="${escapeAttr(options.placeholder || '')}" disabled /></label>`;
  }

  function applyCalendarFieldPatch(source, patch) {
    const next = { ...source };
    Object.entries(patch).forEach(([field, change]) => {
      next[`${field}_mode`] = change.mode;
      if (change.mode === 'set') next[field] = change.value;
      else if (change.mode === 'clear') next[field] = null;
    });
    return next;
  }

  function calendarOverrideOperations(products, dates, patch, provenance) {
    if (!Object.keys(patch).length) return [];
    const operationalFields = new Set(['closed_to_arrival', 'closed_to_departure']);
    if (Object.keys(patch).some((field) => !operationalFields.has(field))) {
      throw new Error('Calendar may write only operational arrival/departure closures. Use Rates & Pricing for price or stay rules.');
    }
    const existingByKey = new Map(Core.asArray(state.calendar.data?.calendar_overrides)
      .map((row) => [`${row.room_rate_id}:${row.stay_date}`, row]));
    const valueFields = ['closed_to_arrival', 'closed_to_departure'];
    const operations = [];
    products.forEach((product) => dates.forEach((stayDate) => {
      const existing = existingByKey.get(`${product.id}:${stayDate}`) || null;
      const next = applyCalendarFieldPatch(existing || {}, patch);
      const hasValue = valueFields.some((field) => next[`${field}_mode`] != null);
      if (!hasValue) return;
      const payload = {};
      Object.entries(patch).forEach(([field, change]) => {
        payload[field] = change.mode === 'clear' ? null : change.value;
        payload[`${field}_mode`] = change.mode;
      });
      payload.provenance = { ...Core.asObject(existing?.provenance), ...provenance, source: 'manual' };
      payload.reason = provenance.reason;
      payload.expires_at = provenance.expires_at;
      payload.source = 'manual';
      payload.is_active = true;
      if (!existing) {
        payload.room_rate_id = product.id;
        payload.stay_date = stayDate;
      }
      operations.push({
        entity: 'calendar_override', type: existing ? 'update' : 'create',
        id: existing?.id || Core.newUuid(), expected_version: existing ? Number(existing.version) : 0, payload,
      });
    }));
    return operations;
  }

  function dailyInventoryOperations(products, dates, patch, provenance) {
    if (!Object.keys(patch).length) return [];
    const roomById = new Map();
    products.forEach((product) => { if (!roomById.has(product.room_type_id)) roomById.set(product.room_type_id, product); });
    const existingByKey = new Map(Core.asArray(state.calendar.data?.daily_inventory)
      .map((row) => [`${row.room_type_id}:${row.stay_date}`, row]));
    const operations = [];
    roomById.forEach((product, roomTypeId) => dates.forEach((stayDate) => {
      const existing = existingByKey.get(`${roomTypeId}:${stayDate}`) || null;
      const next = applyCalendarFieldPatch(existing || {}, patch);
      const sellableMode = next.sellable_units_mode ?? null;
      const closedMode = next.closed_mode ?? null;
      const noRemainingOverride = (!sellableMode || sellableMode === 'clear') && (!closedMode || closedMode === 'clear');
      if (existing && noRemainingOverride) {
        operations.push({ entity: 'daily_inventory', type: 'delete', expected_version: Number(existing.version), payload: { room_type_id: roomTypeId, stay_date: stayDate } });
        return;
      }
      if (!existing && noRemainingOverride) return;
      const payload = {
        room_type_id: roomTypeId,
        stay_date: stayDate,
        source: 'manual',
        reason: provenance.reason,
        expires_at: provenance.expires_at,
        provenance: { ...Core.asObject(existing?.provenance), ...provenance, source: 'manual' },
      };
      Object.entries(patch).forEach(([field, change]) => {
        payload[field] = change.mode === 'clear' ? null : change.value;
        payload[`${field}_mode`] = change.mode;
      });
      // The physical storage columns are NOT NULL, while the companion modes
      // decide whether a value is authoritative or inherited. New rows still
      // need harmless storage values for the direction the Admin did not edit.
      if (!existing && !Object.hasOwn(payload, 'sellable_units')) {
        payload.sellable_units = Number(product.base_inventory_count ?? 0);
        payload.sellable_units_mode = 'clear';
      }
      if (!existing && !Object.hasOwn(payload, 'closed')) {
        payload.closed = false;
        payload.closed_mode = 'clear';
      }
      operations.push({ entity: 'daily_inventory', type: 'upsert', expected_version: existing ? Number(existing.version) : 0, payload });
    }));
    return operations;
  }

  function openCalendarRangeEditor() {
    const products = selectedCalendarProducts();
    const startDate = state.calendar.selection_start;
    const endDate = state.calendar.selection_end;
    if (!products.length || !startDate || !endDate) {
      toast('Select at least one Room × Rate Plan product and a date range.', 'error');
      return;
    }
    openModal({
      title: 'Edit selected Calendar range',
      className: 'hotel-workspace-modal--wide',
      body: `<form id="hotelCalendarRangeForm" class="hotel-workspace-form">
        <div class="hotel-calendar-edit-context"><div><span>Products</span><strong>${products.length}</strong><small>${products.map((product) => `${product.room_name} · ${product.rate_plan_name}`).join(', ')}</small></div><div><span>Date range</span><strong>${escapeHtml(startDate)} → ${escapeHtml(endDate)}</strong><small>${enumerateCalendarDates(startDate, endDate).length} calendar days</small></div></div>
        <fieldset><legend>Apply on weekdays</legend><div class="hotel-calendar-weekdays">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((label, index) => `<label><input type="checkbox" name="weekday" value="${index + 1}" checked /> ${label}</label>`).join('')}</div></fieldset>
        <fieldset><legend>Room inventory</legend><div class="hotel-workspace-form-grid">${rangePatchControl('sellable_units', 'Sellable rooms', 'number', { integer: true, clearLabel: 'Use base inventory' })}</div><p>Nightly prices and stay limits are edited only in Rates & Pricing.</p></fieldset>
        <fieldset><legend>Availability & restrictions</legend><div class="hotel-workspace-form-grid">
          <label class="admin-form-field"><span>Room safety closure</span><select name="closed_mode"><option value="no_change">No change</option><option value="false">Set open</option><option value="true">Set closed</option><option value="clear">Clear override / inherit</option></select></label>
          <label class="admin-form-field"><span>Arrival</span><select name="closed_to_arrival_mode"><option value="no_change">No change</option><option value="false">Allow arrival</option><option value="true">Close to arrival</option><option value="clear">Clear override / inherit</option></select></label>
          <label class="admin-form-field"><span>Departure</span><select name="closed_to_departure_mode"><option value="no_change">No change</option><option value="false">Allow departure</option><option value="true">Close to departure</option><option value="clear">Clear override / inherit</option></select></label>
        </div></fieldset>
        <fieldset><legend>Audit context</legend><div class="hotel-workspace-form-grid"><label class="admin-form-field"><span>Reason</span><input name="reason" maxlength="500" required placeholder="Why is this override needed?" /></label><label class="admin-form-field"><span>Temporary override expires</span><input name="expires_at" type="datetime-local" /><small>Optional. Leave empty for a reviewed persistent override.</small></label></div></fieldset>
        <p class="hotel-workspace-safety-note">No change preserves every selected product's current value. Clear removes only the selected override field and reveals the next lower precedence.</p>
      </form>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="hotelCalendarRangeForm">Review range changes</button>',
      onReady(overlay) {
        const form = overlay.querySelector('#hotelCalendarRangeForm');
        form.querySelectorAll('[data-calendar-patch-mode]').forEach((select) => select.addEventListener('change', () => {
          const input = select.parentElement.querySelector('input');
          input.disabled = select.value !== 'set';
          if (!input.disabled) input.focus();
        }));
        form.addEventListener('submit', (event) => {
          event.preventDefault();
          const fd = new FormData(form);
          let closurePatch;
          let inventoryPatch;
          try {
            closurePatch = {
              closed_to_arrival: calendarPatchField(fd, 'closed_to_arrival', { boolean: true }),
              closed_to_departure: calendarPatchField(fd, 'closed_to_departure', { boolean: true }),
            };
            inventoryPatch = {
              sellable_units: calendarPatchField(fd, 'sellable_units', { label: 'Sellable rooms', integer: true }),
              closed: calendarPatchField(fd, 'closed', { boolean: true }),
            };
          } catch (error) {
            toast(error.message, 'error');
            return;
          }
          closurePatch = Object.fromEntries(Object.entries(closurePatch).filter(([_key, value]) => value));
          inventoryPatch = Object.fromEntries(Object.entries(inventoryPatch).filter(([_key, value]) => value));
          if (!Object.keys(closurePatch).length && !Object.keys(inventoryPatch).length) {
            toast('Choose at least one explicit Calendar change.', 'error');
            return;
          }
          const weekdays = fd.getAll('weekday').map(Number).sort((a, b) => a - b);
          if (!weekdays.length) { toast('Select at least one weekday.', 'error'); return; }
          const reason = String(fd.get('reason') || '').trim();
          const expiresAtRaw = String(fd.get('expires_at') || '').trim();
          const expiresDate = expiresAtRaw ? new Date(expiresAtRaw) : null;
          const expiresAt = expiresDate && !Number.isNaN(expiresDate.getTime()) ? expiresDate.toISOString() : null;
          if (!reason) { toast('A concise audit reason is required.', 'error'); return; }
          if (expiresAtRaw && !expiresAt) { toast('Temporary override expiry is invalid.', 'error'); return; }
          const dates = enumerateCalendarDates(startDate, endDate).filter((date) => weekdays.includes((parseIsoDate(date).getUTCDay() || 7)));
          const provenance = { reason, expires_at: expiresAt, reviewed_range: { from: startDate, to: endDate, weekdays } };
          const operations = [
            ...calendarOverrideOperations(products, dates, closurePatch, provenance),
            ...dailyInventoryOperations(products, dates, inventoryPatch, provenance),
          ];
          if (!operations.length) { toast('The reviewed range produces no database changes.', 'info'); return; }
          const plan = buildCalendarPlan(operations, { start_date: startDate, end_date: endDate, product_ids: products.map((product) => product.id), reason, expires_at: expiresAt });
          closeModal({ restoreFocus: false });
          void openCalendarReview({
            title: 'Review Calendar range update', plan,
            rows: [
              { field: 'Room × Rate Plan products', before: 'No change', after: products.map((product) => `${product.room_name} · ${product.rate_plan_name}`) },
              { field: 'Dates / weekdays', before: 'Current exact rows', after: { start_date: startDate, end_date: endDate, weekdays } },
              { field: 'Audit context', before: 'Not supplied', after: { reason, expires_at: expiresAt } },
              ...calendarExactReviewRows(operations),
            ],
            successMessage: 'Calendar range updated atomically.',
          });
        });
      },
    });
  }

  const AVAILABILITY_UI_TEXT = Object.freeze({
    pl: Object.freeze({
      'Calendar & Availability': 'Kalendarz i dostępność', 'Today': 'Dzisiaj', 'Week': 'Tydzień',
      'Month': 'Miesiąc', '2 months': '2 miesiące', 'Review changes': 'Sprawdź zmiany',
      'Inventory': 'Dostępność pokoi', 'Available': 'Dostępne', 'Held': 'Wstrzymane',
      'Booked': 'Zarezerwowane', 'Blocked': 'Zablokowane', 'Physical units': 'Jednostki fizyczne',
      'Room Rate restrictions': 'Ograniczenia stawek pokoju', 'Active holds': 'Aktywne blokady',
      'Release hold': 'Zwolnij blokadę', 'Bookings requiring mapping': 'Rezerwacje wymagające przypisania',
      'Map booking': 'Przypisz rezerwację', 'Recent activity': 'Ostatnia aktywność',
      'No active holds in this range.': 'Brak aktywnych blokad w tym zakresie.',
      'No booking mapping blockers.': 'Brak blokad przypisania rezerwacji.',
      'No availability activity yet.': 'Brak aktywności dostępności.',
      'Edit selected range': 'Edytuj wybrany zakres', 'Select a Room or Room Rate and dates first.': 'Najpierw wybierz pokój lub stawkę pokoju oraz daty.',
      'Reason': 'Powód', 'Cancel': 'Anuluj', 'Review': 'Sprawdź', 'Save reviewed changes': 'Zapisz sprawdzone zmiany',
      'Technical diagnostics': 'Diagnostyka techniczna', 'Operations': 'Operacje', 'Impacts': 'Skutki',
      'View': 'Widok', 'Clear dates': 'Wyczyść daty', 'Active booking allocations': 'Aktywne przypisania rezerwacji',
      'No active booking allocations.': 'Brak aktywnych przypisań rezerwacji.', 'Mapped booking': 'Przypisana rezerwacja',
      'Release allocation': 'Zwolnij przypisanie', 'adults': 'dorosłych', 'children': 'dzieci',
      'commitment': 'zobowiązanie', 'commitments': 'zobowiązania', 'Expires': 'Wygasa',
      'Server stay preview': 'Serwerowy podgląd pobytu', 'Checks pricing and availability without creating a booking or hold.': 'Sprawdza ceny i dostępność bez tworzenia rezerwacji ani blokady.',
      'Arrival': 'Przyjazd', 'Departure': 'Wyjazd', 'Adults': 'Dorośli', 'Child ages': 'Wiek dzieci',
      'Room Type (optional)': 'Typ pokoju (opcjonalnie)', 'Room Rate (optional)': 'Stawka pokoju (opcjonalnie)',
      'Rate Plan (optional)': 'Plan taryfowy (opcjonalnie)', 'Allocation rule ID (optional)': 'Identyfikator reguły przydziału (opcjonalnie)',
      'Automatic': 'Automatycznie', 'Preview stay': 'Podgląd pobytu', 'Total': 'Suma', 'Requested units': 'Żądane jednostki',
      'Available for stay': 'Dostępne na pobyt', 'Yes': 'Tak', 'No': 'Nie', 'Room': 'Pokój',
      'Nightly availability': 'Dostępność nocna', 'Departure boundary': 'Granica wyjazdu', 'Open': 'Otwarte', 'Close': 'Zamknij',
      'Configuration is complete for this stay.': 'Konfiguracja tego pobytu jest kompletna.',
      'This stay is blocked by the current reviewed configuration.': 'Ten pobyt jest zablokowany przez aktualną sprawdzoną konfigurację.',
      'Preview only: no booking, inventory hold or public activation is created.': 'Tylko podgląd: nie powstaje rezerwacja, blokada zapasu ani aktywacja publiczna.',
      'Exact allocation': 'Dokładny przydział', 'Room Rate': 'Stawka pokoju', 'Units required': 'Wymagane jednostki',
      'Physical guest counts': 'Fizyczna liczba gości', 'Pricing guest counts': 'Liczba gości do wyceny',
      'Physical Units': 'Jednostki fizyczne', 'Remove allocation': 'Usuń przydział', 'Allocation': 'Przydział',
      'Select exact active Units for this Room.': 'Wybierz dokładne aktywne jednostki tego pokoju.',
      'Pooled inventory uses no physical Unit IDs.': 'Wspólna pula nie używa identyfikatorów jednostek fizycznych.',
      'Map exact booking allocation': 'Przypisz dokładny przydział rezerwacji', 'Review booking allocation': 'Sprawdź przydział rezerwacji',
      'Review booking allocation release': 'Sprawdź zwolnienie przydziału rezerwacji',
      'Server-authoritative Room inventory, product restrictions, physical Units, holds and exact booking allocation. Prices are read-only.': 'Serwerowy zapas pokoi, ograniczenia produktów, jednostki fizyczne, blokady i dokładne przypisanie rezerwacji. Ceny są tylko do odczytu.',
      'selected': 'wybrano', 'active': 'aktywne', 'inactive': 'nieaktywne', 'No Room Rate products.': 'Brak produktów stawek pokoju.',
      'Room Type': 'Typ pokoju', 'base': 'bazowo', 'Block dates': 'Zablokuj daty', 'Edit': 'Edytuj', 'Disable': 'Wyłącz',
      'sellable': 'do sprzedaży', 'blocked': 'zablokowane', 'Closed': 'Zamknięte',
      'Exact-date operational overrides': 'Dokładne ograniczenia dat', 'No exact operational override rows in this range.': 'Brak dokładnych ograniczeń w tym zakresie.',
      'Disable availability fields': 'Wyłącz pola dostępności', 'Shared Rate Rule restrictions': 'Wspólne ograniczenia reguł stawek',
      'Only CTA / CTD availability fields are editable here. Pricing, dates, weekdays and row lifecycle remain ADMIN-C-owned.': 'Tutaj można edytować wyłącznie pola dostępności CTA / CTD. Ceny, daty, dni tygodnia i cykl życia wiersza pozostają pod kontrolą ADMIN-C.',
      'No shared Rate Rule availability fields in this range.': 'Brak pól dostępności wspólnych reguł stawek w tym zakresie.',
      'Edit CTA / CTD': 'Edytuj CTA / CTD', 'Clear': 'Wyczyść', 'The server built the only plan eligible for Save.': 'Serwer utworzył jedyny plan dopuszczony do zapisu.',
      'No semantic change. No database mutation will be sent.': 'Brak zmiany semantycznej. Żadna mutacja bazy nie zostanie wysłana.',
      'Entity': 'Encja', 'Action': 'Działanie', 'Affected Rooms / Rates': 'Objęte pokoje / stawki',
      'No prices, payments, Partner assignment, architecture, flags or public behavior are part of this plan.': 'Ten plan nie obejmuje cen, płatności, przypisania Partnera, architektury, flag ani zachowania publicznego.',
      'Rooms': 'Pokoje', 'Room Rates': 'Stawki pokoi', 'Date range': 'Zakres dat', 'Sellable units': 'Jednostki do sprzedaży',
      'No change': 'Bez zmian', 'Set': 'Ustaw', 'Clear / inherit': 'Wyczyść / dziedzicz', 'Room closure': 'Zamknięcie pokoju',
      'Set closed': 'Ustaw zamknięte', 'Set open': 'Ustaw otwarte', 'Exact-date closure': 'Zamknięcie dokładnej daty',
      'Closed to arrival': 'Zamknięte na przyjazd', 'Closed to departure': 'Zamknięte na wyjazd', 'Allow': 'Zezwól',
      'Temporary expiry': 'Tymczasowe wygaśnięcie', 'Inventory expiry': 'Wygaśnięcie zapasu', 'Restriction expiry': 'Wygaśnięcie ograniczenia',
      'No change omits the field. CLEAR sends null only after this explicit Review. The server expands weekdays into exact-date reviewed operations and shows every affected product before Save.': 'Bez zmian pomija pole. WYCZYŚĆ wysyła null dopiero po tej jawnej weryfikacji. Serwer rozwija dni tygodnia do sprawdzonych operacji na dokładnych datach i pokazuje każdy objęty produkt przed zapisem.',
      'Edit physical Unit block': 'Edytuj blokadę jednostki fizycznej', 'Review physical Unit block': 'Sprawdź blokadę jednostki fizycznej',
      'From': 'Od', 'To': 'Do', 'Expiry': 'Wygaśnięcie', 'Edit shared Rate Rule availability fields': 'Edytuj dostępność wspólnej reguły stawek',
      'Price, stay limits, dates, weekdays, priority and lifecycle are locked.': 'Cena, limity pobytu, daty, dni tygodnia, priorytet i cykl życia są zablokowane.',
      'Review hold release': 'Sprawdź zwolnienie blokady', 'Review exact override disable': 'Sprawdź wyłączenie dokładnego ograniczenia',
      'Review physical Unit block disable': 'Sprawdź wyłączenie blokady jednostki fizycznej',
      'Not calculated': 'Nie obliczono', 'Reactivate': 'Aktywuj ponownie', 'Missing': 'Brak',
      'Review physical Unit block update': 'Sprawdź aktualizację blokady jednostki fizycznej',
      'Review shared Rate Rule availability update': 'Sprawdź aktualizację dostępności wspólnej reguły stawek',
      'Allocation rule (optional)': 'Reguła przydziału (opcjonalnie)',
      'No Room Types.': 'Brak typów pokoi.', 'create': 'utworzono', 'update': 'zaktualizowano', 'disable': 'wyłączono',
      'delete': 'usunięto', 'daily inventory': 'dzienny zapas', 'calendar override': 'ograniczenie kalendarza',
      'unit calendar block': 'blokada jednostki', 'booking allocation': 'przypisanie rezerwacji', 'inventory hold': 'blokada zapasu',
      'pooled': 'wspólna pula', 'unitized': 'jednostki fizyczne', 'reviewed': 'sprawdzone', 'requires review': 'wymaga sprawdzenia',
      'pending': 'oczekująca', 'confirmed': 'potwierdzona', 'released': 'zwolnione', 'expired': 'wygasłe', 'consumed': 'wykorzystane',
      'maintenance': 'konserwacja', 'disabled': 'wyłączone', 'draft': 'wersja robocza',
      'operational closed': 'zamknięte operacyjnie', 'safety closed': 'zamknięte bezpieczeństwa', 'inventory exhausted': 'brak dostępnego zapasu',
      'room rate inactive': 'nieaktywna stawka pokoju', 'insufficient availability': 'niewystarczająca dostępność',
      'public activation off': 'aktywacja publiczna wyłączona', 'unmapped bookings require allocation': 'rezerwacje wymagają przypisania',
      'product restriction blocked': 'blokada ograniczenia produktu', 'pricing configuration blocked': 'zablokowana konfiguracja cen',
      'exact booking allocation required': 'wymagane dokładne przypisanie rezerwacji', 'stale booking allocation': 'nieaktualne przypisanie rezerwacji',
      'operational override': 'dokładne ograniczenie', 'rate rule operational restriction': 'ograniczenie reguły stawek',
      'hold': 'blokada zapasu', 'map': 'przypisz', 'release': 'zwolnij', 'clear': 'wyczyść', 'upsert': 'zapisz',
      'The reviewed result was already saved.': 'Sprawdzony wynik został już zapisany.', 'Availability changes saved.': 'Zmiany dostępności zapisano.',
      'Save result is ambiguous. Reload; this plan will not be retried.': 'Wynik zapisu jest niejednoznaczny. Przeładuj; ten plan nie zostanie ponowiony.',
      'A valid explicit expiry is required for SET.': 'Dla USTAW wymagane jest prawidłowe jawne wygaśnięcie.',
      'A valid explicit expiry is required.': 'Wymagane jest prawidłowe jawne wygaśnięcie.',
      'Sellable units must be a whole number.': 'Liczba jednostek do sprzedaży musi być całkowita.',
      'Choose at least one structured change.': 'Wybierz co najmniej jedną uporządkowaną zmianę.',
      'Choose an exact Room Rate.': 'Wybierz dokładną stawkę pokoju.',
      'Expiry must be a valid future instant.': 'Wygaśnięcie musi być prawidłowym terminem w przyszłości.',
      'Daily inventory overrides': 'Dzienne nadpisania zapasu', 'Delete override': 'Usuń nadpisanie',
      'Review daily inventory override delete': 'Sprawdź usunięcie dziennego nadpisania zapasu',
    }),
    he: Object.freeze({
      'Calendar & Availability': 'לוח שנה וזמינות', 'Today': 'היום', 'Week': 'שבוע',
      'Month': 'חודש', '2 months': 'חודשיים', 'Review changes': 'בדיקת שינויים',
      'Inventory': 'מלאי', 'Available': 'זמין', 'Held': 'מוחזק', 'Booked': 'מוזמן',
      'Blocked': 'חסום', 'Physical units': 'יחידות פיזיות', 'Room Rate restrictions': 'הגבלות תעריף חדר',
      'Active holds': 'החזקות פעילות', 'Release hold': 'שחרור החזקה',
      'Bookings requiring mapping': 'הזמנות הדורשות שיוך', 'Map booking': 'שיוך הזמנה',
      'Recent activity': 'פעילות אחרונה', 'No active holds in this range.': 'אין החזקות פעילות בטווח זה.',
      'No booking mapping blockers.': 'אין חסימות שיוך להזמנה.', 'No availability activity yet.': 'אין עדיין פעילות זמינות.',
      'Edit selected range': 'עריכת הטווח שנבחר', 'Select a Room or Room Rate and dates first.': 'יש לבחור תחילה חדר או תעריף חדר ותאריכים.',
      'Reason': 'סיבה', 'Cancel': 'ביטול', 'Review': 'בדיקה', 'Save reviewed changes': 'שמירת שינויים שנבדקו',
      'Technical diagnostics': 'אבחון טכני', 'Operations': 'פעולות', 'Impacts': 'השפעות',
      'View': 'תצוגה', 'Clear dates': 'ניקוי תאריכים', 'Active booking allocations': 'שיוכי הזמנות פעילים',
      'No active booking allocations.': 'אין שיוכי הזמנות פעילים.', 'Mapped booking': 'הזמנה משויכת',
      'Release allocation': 'שחרור שיוך', 'adults': 'מבוגרים', 'children': 'ילדים',
      'commitment': 'התחייבות', 'commitments': 'התחייבויות', 'Expires': 'תפוגה',
      'Server stay preview': 'תצוגת שהייה מהשרת', 'Checks pricing and availability without creating a booking or hold.': 'בדיקת מחיר וזמינות ללא יצירת הזמנה או החזקה.',
      'Arrival': 'הגעה', 'Departure': 'עזיבה', 'Adults': 'מבוגרים', 'Child ages': 'גילי ילדים',
      'Room Type (optional)': 'סוג חדר (אופציונלי)', 'Room Rate (optional)': 'תעריף חדר (אופציונלי)',
      'Rate Plan (optional)': 'תוכנית תעריף (אופציונלי)', 'Allocation rule ID (optional)': 'מזהה כלל שיוך (אופציונלי)',
      'Automatic': 'אוטומטי', 'Preview stay': 'תצוגת שהייה', 'Total': 'סה״כ', 'Requested units': 'יחידות מבוקשות',
      'Available for stay': 'זמין לשהייה', 'Yes': 'כן', 'No': 'לא', 'Room': 'חדר',
      'Nightly availability': 'זמינות לילית', 'Departure boundary': 'גבול עזיבה', 'Open': 'פתוח', 'Close': 'סגירה',
      'Configuration is complete for this stay.': 'התצורה מלאה עבור שהייה זו.',
      'This stay is blocked by the current reviewed configuration.': 'השהייה חסומה לפי התצורה שנבדקה.',
      'Preview only: no booking, inventory hold or public activation is created.': 'תצוגה בלבד: לא נוצרת הזמנה, החזקת מלאי או הפעלה ציבורית.',
      'Exact allocation': 'שיוך מדויק', 'Room Rate': 'תעריף חדר', 'Units required': 'יחידות נדרשות',
      'Physical guest counts': 'ספירת אורחים פיזית', 'Pricing guest counts': 'ספירת אורחים לתמחור',
      'Physical Units': 'יחידות פיזיות', 'Remove allocation': 'הסרת שיוך', 'Allocation': 'שיוך',
      'Select exact active Units for this Room.': 'יש לבחור יחידות פעילות מדויקות לחדר זה.',
      'Pooled inventory uses no physical Unit IDs.': 'מלאי מאוחד אינו משתמש במזהי יחידות פיזיות.',
      'Map exact booking allocation': 'שיוך מדויק של הזמנה', 'Review booking allocation': 'בדיקת שיוך הזמנה',
      'Review booking allocation release': 'בדיקת שחרור שיוך הזמנה',
      'Server-authoritative Room inventory, product restrictions, physical Units, holds and exact booking allocation. Prices are read-only.': 'מלאי חדרים מהשרת, הגבלות מוצרים, יחידות פיזיות, החזקות ושיוך הזמנות מדויק. המחירים לקריאה בלבד.',
      'selected': 'נבחרו', 'active': 'פעיל', 'inactive': 'לא פעיל', 'No Room Rate products.': 'אין מוצרי תעריף חדר.',
      'Room Type': 'סוג חדר', 'base': 'בסיס', 'Block dates': 'חסימת תאריכים', 'Edit': 'עריכה', 'Disable': 'השבתה',
      'sellable': 'למכירה', 'blocked': 'חסום', 'Closed': 'סגור',
      'Exact-date operational overrides': 'הגבלות תפעוליות לתאריך מדויק', 'No exact operational override rows in this range.': 'אין הגבלות מדויקות בטווח זה.',
      'Disable availability fields': 'השבתת שדות זמינות', 'Shared Rate Rule restrictions': 'הגבלות כלל תעריף משותף',
      'Only CTA / CTD availability fields are editable here. Pricing, dates, weekdays and row lifecycle remain ADMIN-C-owned.': 'רק שדות הזמינות CTA / CTD ניתנים לעריכה כאן. מחיר, תאריכים, ימי שבוע ומחזור חיי השורה נשארים בבעלות ADMIN-C.',
      'No shared Rate Rule availability fields in this range.': 'אין שדות זמינות של כללי תעריף משותפים בטווח זה.',
      'Edit CTA / CTD': 'עריכת CTA / CTD', 'Clear': 'ניקוי', 'The server built the only plan eligible for Save.': 'השרת בנה את התוכנית היחידה המותרת לשמירה.',
      'No semantic change. No database mutation will be sent.': 'אין שינוי סמנטי. לא תישלח פעולת שינוי למסד הנתונים.',
      'Entity': 'ישות', 'Action': 'פעולה', 'Affected Rooms / Rates': 'חדרים / תעריפים מושפעים',
      'No prices, payments, Partner assignment, architecture, flags or public behavior are part of this plan.': 'התוכנית אינה כוללת מחירים, תשלומים, שיוך שותף, ארכיטקטורה, דגלים או התנהגות ציבורית.',
      'Rooms': 'חדרים', 'Room Rates': 'תעריפי חדר', 'Date range': 'טווח תאריכים', 'Sellable units': 'יחידות למכירה',
      'No change': 'ללא שינוי', 'Set': 'הגדרה', 'Clear / inherit': 'ניקוי / ירושה', 'Room closure': 'סגירת חדר',
      'Set closed': 'הגדרה כסגור', 'Set open': 'הגדרה כפתוח', 'Exact-date closure': 'סגירת תאריך מדויק',
      'Closed to arrival': 'סגור להגעה', 'Closed to departure': 'סגור לעזיבה', 'Allow': 'אפשר',
      'Temporary expiry': 'תפוגה זמנית', 'Inventory expiry': 'תפוגת מלאי', 'Restriction expiry': 'תפוגת הגבלה',
      'No change omits the field. CLEAR sends null only after this explicit Review. The server expands weekdays into exact-date reviewed operations and shows every affected product before Save.': 'ללא שינוי משמיט את השדה. ניקוי שולח null רק לאחר הבדיקה המפורשת. השרת מרחיב ימי שבוע לפעולות מדויקות לפי תאריך ומציג כל מוצר מושפע לפני שמירה.',
      'Edit physical Unit block': 'עריכת חסימת יחידה פיזית', 'Review physical Unit block': 'בדיקת חסימת יחידה פיזית',
      'From': 'מתאריך', 'To': 'עד תאריך', 'Expiry': 'תפוגה', 'Edit shared Rate Rule availability fields': 'עריכת זמינות של כלל תעריף משותף',
      'Price, stay limits, dates, weekdays, priority and lifecycle are locked.': 'מחיר, מגבלות שהייה, תאריכים, ימי שבוע, עדיפות ומחזור חיים נעולים.',
      'Review hold release': 'בדיקת שחרור החזקה', 'Review exact override disable': 'בדיקת השבתת הגבלה מדויקת',
      'Review physical Unit block disable': 'בדיקת השבתת חסימת יחידה פיזית',
      'Not calculated': 'לא חושב', 'Reactivate': 'הפעלה מחדש', 'Missing': 'חסר',
      'Review physical Unit block update': 'בדיקת עדכון חסימת יחידה פיזית',
      'Review shared Rate Rule availability update': 'בדיקת עדכון זמינות של כלל תעריף משותף',
      'Allocation rule (optional)': 'כלל שיוך (אופציונלי)',
      'No Room Types.': 'אין סוגי חדרים.', 'create': 'נוצר', 'update': 'עודכן', 'disable': 'הושבת',
      'delete': 'נמחק', 'daily inventory': 'מלאי יומי', 'calendar override': 'הגבלת לוח שנה',
      'unit calendar block': 'חסימת יחידה', 'booking allocation': 'שיוך הזמנה', 'inventory hold': 'החזקת מלאי',
      'pooled': 'מלאי מאוחד', 'unitized': 'יחידות פיזיות', 'reviewed': 'נבדק', 'requires review': 'דורש בדיקה',
      'pending': 'ממתינה', 'confirmed': 'מאושרת', 'released': 'שוחרר', 'expired': 'פג תוקף', 'consumed': 'נצרך',
      'maintenance': 'תחזוקה', 'disabled': 'מושבת', 'draft': 'טיוטה',
      'operational closed': 'סגור תפעולית', 'safety closed': 'סגור מטעמי בטיחות', 'inventory exhausted': 'המלאי אזל',
      'room rate inactive': 'תעריף החדר לא פעיל', 'insufficient availability': 'אין מספיק זמינות',
      'public activation off': 'ההפעלה הציבורית כבויה', 'unmapped bookings require allocation': 'הזמנות דורשות שיוך',
      'product restriction blocked': 'הגבלת מוצר חוסמת', 'pricing configuration blocked': 'תצורת התמחור חסומה',
      'exact booking allocation required': 'נדרש שיוך הזמנה מדויק', 'stale booking allocation': 'שיוך הזמנה לא עדכני',
      'operational override': 'הגבלה מדויקת', 'rate rule operational restriction': 'הגבלת כלל תעריף',
      'hold': 'החזקת מלאי', 'map': 'שיוך', 'release': 'שחרור', 'clear': 'ניקוי', 'upsert': 'שמירה',
      'The reviewed result was already saved.': 'התוצאה שנבדקה כבר נשמרה.', 'Availability changes saved.': 'שינויי הזמינות נשמרו.',
      'Save result is ambiguous. Reload; this plan will not be retried.': 'תוצאת השמירה אינה חד-משמעית. יש לטעון מחדש; התוכנית לא תישלח שוב.',
      'A valid explicit expiry is required for SET.': 'נדרש מועד תפוגה מפורש ותקין עבור הגדרה.',
      'A valid explicit expiry is required.': 'נדרש מועד תפוגה מפורש ותקין.',
      'Sellable units must be a whole number.': 'מספר היחידות למכירה חייב להיות שלם.',
      'Choose at least one structured change.': 'יש לבחור לפחות שינוי מובנה אחד.',
      'Choose an exact Room Rate.': 'יש לבחור תעריף חדר מדויק.',
      'Expiry must be a valid future instant.': 'מועד התפוגה חייב להיות זמן עתידי תקין.',
      'Daily inventory overrides': 'חריגות מלאי יומיות', 'Delete override': 'מחיקת חריגה',
      'Review daily inventory override delete': 'בדיקת מחיקת חריגת מלאי יומית',
    }),
  });

  function availabilityUiText(value) {
    const source = String(value == null ? '' : value);
    return AVAILABILITY_UI_TEXT[pricingUiLanguage()]?.[source] || pricingUiText(source);
  }

  function availabilityUiHtml(value) { return escapeHtml(availabilityUiText(value)); }

  function availabilityCodeText(value) {
    return availabilityUiText(String(value == null ? '' : value).replaceAll('_', ' '));
  }

  function availabilityBusinessName(row, fallback) {
    return Core.i18nText(row?.name_i18n, pricingUiLanguage(), '')
      || Core.i18nText(row?.name_i18n, 'en', '') || String(row?.code || fallback);
  }

  function availabilityRateLabel(control, rate) {
    const room = control.room_types.find((entry) => entry.id === rate.room_type_id);
    const plan = state.workspace.rate_plans.find((entry) => entry.id === rate.rate_plan_id);
    const roomName = availabilityBusinessName(room, room?.code || 'Room');
    const planName = plan ? availabilityBusinessName(plan, plan.code || 'Rate Plan') : 'Rate Plan';
    return `${roomName} · ${planName}`;
  }

  function availabilityUnitBlockCanReactivate(control, block) {
    const unit = control.units.find((entry) => entry.id === block.unit_id);
    const room = control.room_types.find((entry) => entry.id === block.room_type_id);
    return block.is_active === false && unit?.status === 'active'
      && room?.status === 'active' && room.inventory_mode === 'unitized';
  }

  function availabilityActiveBookingMarkup(control) {
    const active = control.booking_allocations.filter((row) => row.status === 'active');
    const bookings = [...new Set(active.map((row) => row.booking_id))];
    if (!bookings.length) return `<p>${availabilityUiHtml('No active booking allocations.')}</p>`;
    return bookings.map((bookingId) => {
      const rows = active.filter((row) => row.booking_id === bookingId);
      const summary = rows.map((row) => `${availabilityRateLabel(control, control.room_rates.find((rate) => rate.id === row.room_rate_id))} × ${row.units_required}`).join(' · ');
      return `<article class="hotel-availability-row"><span><strong>${availabilityUiHtml('Mapped booking')}</strong><small>${escapeHtml(summary)}</small></span><button class="btn-secondary" type="button" data-availability-release-booking="${escapeAttr(bookingId)}">${availabilityUiHtml('Release allocation')}</button></article>`;
    }).join('');
  }

  function availabilityStayPreviewMarkup(control, range) {
    const nextDate = new Date(`${range.start}T00:00:00Z`);
    nextDate.setUTCDate(nextDate.getUTCDate() + 1);
    const departure = nextDate.toISOString().slice(0, 10);
    const rateOptions = control.room_rates.map((rate) => `<option value="${escapeAttr(rate.id)}">${escapeHtml(availabilityRateLabel(control, rate))}</option>`).join('');
    const roomOptions = control.room_types.map((room) => `<option value="${escapeAttr(room.id)}">${escapeHtml(availabilityBusinessName(room, room.code))}</option>`).join('');
    const planOptions = state.workspace.rate_plans.map((plan) => `<option value="${escapeAttr(plan.id)}">${escapeHtml(availabilityBusinessName(plan, plan.code || 'Rate Plan'))}</option>`).join('');
    const allocationRules = Core.asArray(state.pricingControl?.allocation_rules || state.h3Configuration?.allocation_rules);
    const allocationOptions = allocationRules.map((rule) => `<option value="${escapeAttr(rule.id)}">${escapeHtml(rule.code || `${rule.min_guest_count}–${rule.max_guest_count}`)}</option>`).join('');
    return `<section class="hotel-workspace-card hotel-availability-stay-preview"><div class="hotel-workspace-section-title"><div><h4>${availabilityUiHtml('Server stay preview')}</h4><p>${availabilityUiHtml('Checks pricing and availability without creating a booking or hold.')}</p></div></div><form data-availability-stay-form class="hotel-workspace-form"><div class="hotel-workspace-form-grid"><label class="admin-form-field"><span>${availabilityUiHtml('Arrival')}</span><input name="arrival_date" type="date" value="${escapeAttr(range.start)}" required/></label><label class="admin-form-field"><span>${availabilityUiHtml('Departure')}</span><input name="departure_date" type="date" value="${escapeAttr(departure)}" required/></label><label class="admin-form-field"><span>${availabilityUiHtml('Adults')}</span><input name="adults" type="number" min="1" max="50" value="2" required/></label><label class="admin-form-field"><span>${availabilityUiHtml('Child ages')}</span><input name="child_ages" inputmode="numeric" placeholder="15, 17"/></label><label class="admin-form-field"><span>${availabilityUiHtml('Room Type (optional)')}</span><select name="room_type_id"><option value="">${availabilityUiHtml('Automatic')}</option>${roomOptions}</select></label><label class="admin-form-field"><span>${availabilityUiHtml('Room Rate (optional)')}</span><select name="room_rate_id"><option value="">${availabilityUiHtml('Automatic')}</option>${rateOptions}</select></label><label class="admin-form-field"><span>${availabilityUiHtml('Rate Plan (optional)')}</span><select name="rate_plan_id"><option value="">${availabilityUiHtml('Automatic')}</option>${planOptions}</select></label><label class="admin-form-field"><span>${availabilityUiHtml('Allocation rule (optional)')}</span><select name="allocation_rule_id"><option value="">${availabilityUiHtml('Automatic')}</option>${allocationOptions}</select></label></div><button class="btn-primary" type="submit">${availabilityUiHtml('Preview stay')}</button></form></section>`;
  }

  function availabilityCellD(control, roomId, date) {
    return control.cells.find((cell) => cell.room_type_id === roomId && cell.stay_date === date);
  }

  function availabilityProductCellD(control, rateId, date) {
    return control.product_cells.find((cell) => cell.room_rate_id === rateId && cell.stay_date === date);
  }

  function availabilityCellMarkupD(cell, targetId, date, product = false, inventoryEmpty = false) {
    if (!cell) return `<span class="hotel-workspace-status hotel-workspace-status--danger">${availabilityUiHtml('Missing')}</span>`;
    const closed = cell.operational_closed || cell.safety_closed || inventoryEmpty || (!product && cell.available_units===0) || (product && (cell.closed_to_arrival || cell.closed_to_departure));
    const label = product
      ? `${cell.closed_to_arrival ? 'CTA ' : ''}${cell.closed_to_departure ? 'CTD ' : ''}${availabilityUiText(closed ? 'Closed' : 'Open')}`
      : `${cell.available_units} ${availabilityUiText('Available')} · ${cell.held_units} ${availabilityUiText('Held')} · ${cell.booked_units} ${availabilityUiText('Booked')}`;
    return `<button class="hotel-calendar-cell ${closed ? 'is-closed' : ''}" type="button" data-availability-cell data-ce-night="${escapeAttr(date)}" data-ce-room="${escapeAttr(cell.room_type_id)}" data-ce-zero="${product ? inventoryEmpty : cell.available_units===0}" data-target-id="${escapeAttr(targetId)}" data-date="${escapeAttr(date)}" aria-label="${escapeAttr(label)}"><strong>${escapeHtml(label)}</strong>${!product ? `<small>${cell.configured_sellable_units} ${availabilityUiHtml('sellable')} · ${cell.blocked_unit_count} ${availabilityUiHtml('blocked')}</small>` : `<small>${cell.blocking_reasons.map((reason) => escapeHtml(availabilityCodeText(reason))).join(' · ')}</small>`}</button>`;
  }

  function renderAvailabilityRoomD(control, room, dates) {
    const rates = control.room_rates.filter((rate) => rate.room_type_id === room.id);
    const units = control.units.filter((unit) => unit.room_type_id === room.id);
    const dailyRows = control.daily_inventory.filter((row) => row.room_type_id === room.id);
    return `<section class="hotel-workspace-card hotel-availability-room" data-room-id="${escapeAttr(room.id)}">
      <header><label class="hotel-calendar-mobile__select"><input type="checkbox" data-availability-target value="${escapeAttr(room.id)}" ${state.calendar.selected_product_ids.includes(room.id) ? 'checked' : ''}/><span><strong>${escapeHtml(availabilityBusinessName(room, availabilityUiText('Room Type')))}</strong><small>${escapeHtml(room.code)} · ${escapeHtml(availabilityCodeText(room.inventory_mode))} · ${availabilityUiHtml('base')} ${room.base_inventory_count}</small></span></label><span class="hotel-workspace-status">${escapeHtml(availabilityCodeText(room.status))}</span></header>
      <div class="hotel-calendar-grid-shell"><table class="hotel-calendar-grid"><thead><tr><th>${availabilityUiHtml('Inventory')}</th>${dates.map((date) => `<th><span>${escapeHtml(calendarDateLabel(date))}</span><small>${escapeHtml(date.slice(5))}</small></th>`).join('')}</tr></thead><tbody><tr><th><span>${availabilityUiHtml('Available')}</span><small>${availabilityUiHtml('Held')} / ${availabilityUiHtml('Booked')} / ${availabilityUiHtml('Blocked')}</small></th>${dates.map((date) => `<td>${availabilityCellMarkupD(availabilityCellD(control, room.id, date), room.id, date)}</td>`).join('')}</tr></tbody></table></div>
      ${dailyRows.length ? `<details><summary>${dailyRows.length} ${availabilityUiHtml('Daily inventory overrides')}</summary>${dailyRows.map((row) => `<article class="hotel-availability-row"><span><strong>${escapeHtml(row.stay_date)}</strong><small>${row.sellable_units} ${availabilityUiHtml('sellable')} · ${availabilityUiHtml(row.closed ? 'Closed' : 'Open')}${row.expires_at ? ` · ${availabilityUiHtml('Expires')} ${escapeHtml(row.expires_at)}` : ''}</small></span><button class="btn-secondary" type="button" data-availability-delete-daily data-room-type-id="${escapeAttr(row.room_type_id)}" data-stay-date="${escapeAttr(row.stay_date)}">${availabilityUiHtml('Delete override')}</button></article>`).join('')}</details>` : ''}
      <details class="hotel-availability-room__products"><summary>${rates.length} ${availabilityUiHtml('Room Rate restrictions')}</summary>${rates.map((rate) => `<div class="hotel-availability-product"><label><input type="checkbox" data-availability-target value="${escapeAttr(rate.id)}" ${state.calendar.selected_product_ids.includes(rate.id) ? 'checked' : ''}/><span><strong>${escapeHtml(availabilityRateLabel(control, rate))}</strong><small>${escapeHtml(availabilityCodeText(rate.review_status))} · ${rate.is_active ? availabilityUiHtml('active') : availabilityUiHtml('inactive')}</small></span></label><div class="hotel-calendar-mobile__days">${dates.map((date) => `<article><header><small>${escapeHtml(date)}</small></header>${availabilityCellMarkupD(availabilityProductCellD(control, rate.id, date), rate.id, date, true,availabilityCellD(control,room.id,date)?.available_units===0)}</article>`).join('')}</div></div>`).join('') || `<p>${availabilityUiHtml('No Room Rate products.')}</p>`}</details>
      <details><summary>${units.length} ${availabilityUiHtml('Physical units')}</summary>${units.length ? `<ul>${units.map((unit) => `<li><code>${escapeHtml(unit.code)}</code> · ${escapeHtml(availabilityBusinessName(unit, unit.code))} · ${escapeHtml(availabilityCodeText(unit.status))} ${unit.status === 'active' ? `<button class="btn-secondary" type="button" data-availability-block-unit="${escapeAttr(unit.id)}">${availabilityUiHtml('Block dates')}</button>` : ''}</li>`).join('')}</ul>` : `<p>${availabilityUiHtml('Pooled inventory uses no physical Unit IDs.')}</p>`}${control.unit_calendar_blocks.filter((block) => block.room_type_id === room.id).map((block) => `<article class="hotel-availability-row"><span><strong>${escapeHtml(block.from_date)} → ${escapeHtml(block.to_date)}</strong><small>${escapeHtml(control.units.find((unit) => unit.id === block.unit_id)?.code || block.unit_id)} · ${availabilityUiHtml(block.is_active ? 'active' : 'inactive')}${block.expires_at ? ` · ${availabilityUiHtml('Expires')} ${escapeHtml(block.expires_at)}` : ''}</small></span><span>${block.is_active ? `<button class="btn-secondary" type="button" data-availability-edit-unit-block="${escapeAttr(block.id)}">${availabilityUiHtml('Edit')}</button><button class="btn-secondary" type="button" data-availability-disable-unit-block="${escapeAttr(block.id)}">${availabilityUiHtml('Disable')}</button>` : (availabilityUnitBlockCanReactivate(control, block) ? `<button class="btn-secondary" type="button" data-availability-reactivate-unit-block="${escapeAttr(block.id)}">${availabilityUiHtml('Reactivate')}</button>` : '')}</span></article>`).join('')}</details>
    </section>`;
  }

  const EXTERNAL_CALENDAR_TEXT = Object.freeze({
    pl: Object.freeze({
      'Refresh provider reviews': 'Odśwież przeglądy dostawców',
      'Refreshing provider reviews can expire old proposals. It does not run calendar sync.': 'Odświeżenie przeglądów dostawców może wygasić stare propozycje. Nie uruchamia synchronizacji kalendarza.',
      'Provider review refresh failed. Nothing was retried automatically.': 'Odświeżenie przeglądów dostawców nie powiodło się. Niczego nie ponowiono automatycznie.',
      'External calendars': 'Kalendarze zewnętrzne', 'Add provider source': 'Dodaj źródło dostawcy', 'Edit source': 'Edytuj źródło',
      'Configured (URL hidden)': 'Skonfigurowano (URL ukryty)', 'Not configured': 'Nie skonfigurowano',
      'Set URL': 'Ustaw URL', 'Rotate URL': 'Obróć URL', 'Clear URL': 'Usuń URL', 'Enable': 'Włącz', 'Disable': 'Wyłącz',
      'Run manual sync': 'Uruchom ręczną synchronizację', 'Sync health': 'Stan synchronizacji', 'Last attempt': 'Ostatnia próba',
      'Last success': 'Ostatni sukces', 'Last failure': 'Ostatni błąd', 'Events': 'Zdarzenia', 'Active events': 'Aktywne zdarzenia', 'Blocks': 'Blokady',
      'Enable is unavailable while the global external-calendar flag is OFF.': 'Włączenie jest niedostępne, gdy globalna flaga kalendarza zewnętrznego jest WYŁĄCZONA.',
      'Manual sync requires an enabled source and global activation.': 'Ręczna synchronizacja wymaga włączonego źródła i globalnej aktywacji.',
      'Provider controls are unavailable until the reviewed provider stage is installed.': 'Kontrolki dostawców są niedostępne do czasu instalacji zweryfikowanego etapu dostawców.',
      'Activation and manual sync require the reviewed worker/scheduler binding.': 'Aktywacja i ręczna synchronizacja wymagają zweryfikowanego powiązania worker/harmonogram.',
      'A private export URL is required before activation.': 'Przed aktywacją wymagany jest prywatny adres eksportu.',
      'Admin review is required before activation.': 'Przed aktywacją wymagana jest weryfikacja przez Admina.',
      'The private HTTPS iCal URL is used only for this reviewed Save and is never displayed again.': 'Prywatny adres HTTPS iCal jest używany tylko dla tego sprawdzonego zapisu i nigdy nie jest ponownie wyświetlany.',
      'Private HTTPS iCal URL': 'Prywatny adres HTTPS iCal', 'Sync interval (minutes)': 'Interwał synchronizacji (minuty)',
      'Provider': 'Dostawca', 'Generic iCal': 'Ogólny iCal', 'Code': 'Kod',
      'All providers use an ICS export URL. Provider is saved separately from the source code.': 'Wszyscy dostawcy używają adresu eksportu ICS. Dostawca jest zapisywany niezależnie od kodu źródła.',
      'Units per event': 'Jednostki na zdarzenie', 'Priority': 'Priorytet', 'External calendar saved.': 'Kalendarz zewnętrzny zapisano.',
      'never_synced': 'Nigdy nie synchronizowano', 'healthy': 'Prawidłowy', 'degraded': 'Pogorszony', 'syncing': 'Synchronizacja',
    }),
    he: Object.freeze({
      'Refresh provider reviews': 'רענון בדיקות ספקים',
      'Refreshing provider reviews can expire old proposals. It does not run calendar sync.': 'רענון בדיקות ספקים עשוי לפוגג הצעות ישנות. הוא אינו מפעיל סנכרון יומן.',
      'Provider review refresh failed. Nothing was retried automatically.': 'רענון בדיקות הספקים נכשל. לא בוצע ניסיון חוזר אוטומטי.',
      'External calendars': 'יומנים חיצוניים', 'Add provider source': 'הוספת מקור ספק', 'Edit source': 'עריכת מקור',
      'Configured (URL hidden)': 'מוגדר (הכתובת מוסתרת)', 'Not configured': 'לא מוגדר',
      'Set URL': 'הגדרת כתובת', 'Rotate URL': 'החלפת כתובת', 'Clear URL': 'מחיקת כתובת', 'Enable': 'הפעלה', 'Disable': 'השבתה',
      'Run manual sync': 'הפעלת סנכרון ידני', 'Sync health': 'מצב סנכרון', 'Last attempt': 'ניסיון אחרון',
      'Last success': 'הצלחה אחרונה', 'Last failure': 'כשל אחרון', 'Events': 'אירועים', 'Active events': 'אירועים פעילים', 'Blocks': 'חסימות',
      'Enable is unavailable while the global external-calendar flag is OFF.': 'אי אפשר להפעיל כל עוד הדגל הגלובלי של יומן חיצוני כבוי.',
      'Manual sync requires an enabled source and global activation.': 'סנכרון ידני דורש מקור פעיל והפעלה גלובלית.',
      'Provider controls are unavailable until the reviewed provider stage is installed.': 'בקרות הספק אינן זמינות עד להתקנת שלב הספק שנבדק.',
      'Activation and manual sync require the reviewed worker/scheduler binding.': 'הפעלה וסנכרון ידני דורשים חיבור worker/מתזמן שנבדק.',
      'A private export URL is required before activation.': 'נדרשת כתובת יצוא פרטית לפני הפעלה.',
      'Admin review is required before activation.': 'נדרשת בדיקת Admin לפני הפעלה.',
      'The private HTTPS iCal URL is used only for this reviewed Save and is never displayed again.': 'כתובת ה-iCal הפרטית ב-HTTPS משמשת רק לשמירה שנבדקה ואינה מוצגת שוב.',
      'Private HTTPS iCal URL': 'כתובת iCal פרטית ב-HTTPS', 'Sync interval (minutes)': 'מרווח סנכרון (דקות)',
      'Provider': 'ספק', 'Generic iCal': 'iCal כללי', 'Code': 'קוד',
      'All providers use an ICS export URL. Provider is saved separately from the source code.': 'כל הספקים משתמשים בכתובת יצוא ICS. הספק נשמר בנפרד מקוד המקור.',
      'Units per event': 'יחידות לאירוע', 'Priority': 'עדיפות', 'External calendar saved.': 'היומן החיצוני נשמר.',
      'never_synced': 'טרם סונכרן', 'healthy': 'תקין', 'degraded': 'פגום', 'syncing': 'בסנכרון',
    }),
  });

  function externalCalendarText(value) {
    if (value === 'Add iCal source') value = 'Add provider source';
    const language = String(document.documentElement.lang || 'en').toLowerCase();
    const key = language.startsWith('he') ? 'he' : language.startsWith('pl') ? 'pl' : 'en';
    return EXTERNAL_CALENDAR_TEXT[key]?.[value] || value;
  }

  function externalCalendarProviderLabel(sourceType) {
    return externalCalendarText(sourceType === 'booking_com' ? 'Booking.com' : sourceType === 'airbnb' ? 'Airbnb' : 'Generic iCal');
  }

  function externalCalendarProviderOptions(selected = 'ical') {
    return [
      ['booking_com', 'Booking.com'],
      ['airbnb', 'Airbnb'],
      ['ical', 'Generic iCal'],
    ].map(([value, label]) => `<option value="${value}" ${selected === value ? 'selected' : ''}>${escapeHtml(externalCalendarText(label))}</option>`).join('');
  }

  function renderExternalCalendarControl() {
    if (state.calendar.external_calendar_error) return `<section class="hotel-workspace-card"><h4>${escapeHtml(externalCalendarText('External calendars'))}</h4><p class="hotel-property-empty--error">${escapeHtml(state.calendar.external_calendar_error.userMessage || state.calendar.external_calendar_error.message)}</p></section>`;
    const control = state.calendar.external_calendar;
    if (!control) return '';
    const capability = control.provider_capability;
    const providerActive = capability.stage === 'provider_types_active';
    const roomName = (id) => availabilityBusinessName(control.rooms.find((room) => room.id === id), id);
    let sources = control.sources.map((source) => {
      const canReview = providerActive && capability.source_review_available;
      const canManageUrl = canReview && capability.private_url_management_available && !source.is_enabled;
      const canEnable = capability.activation_available && source.secret_configured && source.review_status === 'reviewed';
      const activationReason = !source.secret_configured
        ? 'A private export URL is required before activation.'
        : source.review_status !== 'reviewed'
          ? 'Admin review is required before activation.'
          : !capability.worker_scheduler_ready
            ? 'Activation and manual sync require the reviewed worker/scheduler binding.'
            : 'Enable is unavailable while the global external-calendar flag is OFF.';
      return `<article class="hotel-availability-row hotel-external-calendar-source" data-provider-stage="${escapeAttr(capability.stage)}"><span><span style="display:block" data-ce-export="${escapeAttr(source.room_type_id)}" data-provider="${escapeAttr(source.source_type)}"></span><strong>${escapeHtml(source.code)} · ${escapeHtml(externalCalendarProviderLabel(source.source_type))} · ${escapeHtml(roomName(source.room_type_id))}</strong><small>${escapeHtml(externalCalendarText(source.secret_configured ? 'Configured (URL hidden)' : 'Not configured'))} · ${escapeHtml(source.review_status)} · ${escapeHtml(externalCalendarText(source.health.status))}</small><small>${escapeHtml(externalCalendarText('Last attempt'))}: ${escapeHtml(source.health.last_attempt_at || '—')} · ${escapeHtml(externalCalendarText('Last success'))}: ${escapeHtml(source.health.last_success_at || '—')} · ${escapeHtml(externalCalendarText('Last failure'))}: ${escapeHtml(source.health.last_error_code || source.health.last_error_message || '—')}</small><small>${escapeHtml(externalCalendarText('Events'))}: ${source.health.last_event_count} · ${escapeHtml(externalCalendarText('Active events'))}: ${source.health.last_active_event_count} · ${escapeHtml(externalCalendarText('Blocks'))}: ${source.health.last_block_count}</small></span><span><button class="btn-secondary" type="button" data-external-calendar-edit="${escapeAttr(source.id)}" ${canReview ? '' : 'disabled'}>${escapeHtml(externalCalendarText('Edit source'))}</button><button class="btn-secondary" type="button" data-external-calendar-secret="${source.secret_configured ? 'rotate' : 'set'}" data-source-id="${escapeAttr(source.id)}" ${canManageUrl ? '' : 'disabled'}>${escapeHtml(externalCalendarText(source.secret_configured ? 'Rotate URL' : 'Set URL'))}</button>${source.secret_configured && !source.is_enabled ? `<button class="btn-secondary" type="button" data-external-calendar-secret="clear" data-source-id="${escapeAttr(source.id)}" ${canManageUrl ? '' : 'disabled'}>${escapeHtml(externalCalendarText('Clear URL'))}</button>` : ''}${source.is_enabled ? `<button class="btn-secondary" type="button" data-external-calendar-lifecycle="disable" data-source-id="${escapeAttr(source.id)}" ${canReview ? '' : 'disabled'}>${escapeHtml(externalCalendarText('Disable'))}</button>` : `<button class="btn-secondary" type="button" data-external-calendar-lifecycle="enable" data-source-id="${escapeAttr(source.id)}" ${canEnable ? '' : `disabled title="${escapeAttr(externalCalendarText(activationReason))}"`}>${escapeHtml(externalCalendarText('Enable'))}</button>`}${control.hotel_id==='9b6d99a0-923a-4fbc-be54-c066e856e6ca'? `<button class="btn-secondary" type="button" data-external-calendar-coverage="${escapeAttr(source.id)}">Booking coverage</button>`:''}<button class="btn-secondary" type="button" data-external-calendar-sync="${escapeAttr(source.id)}" ${source.is_enabled && capability.manual_sync_available ? '' : 'disabled'}>${escapeHtml(externalCalendarText('Run manual sync'))}</button></span>${!source.is_enabled && !canEnable ? `<p class="hotel-workspace-safety-note">${escapeHtml(externalCalendarText(activationReason))}</p>` : ''}<details class="hotel-review-diagnostics"><summary>${availabilityUiHtml('Technical diagnostics')}</summary><code>${escapeHtml(source.id)}</code><code>${escapeHtml(control.snapshot_token)}</code></details></article>`;
    }).join('');
    const reviewList = state.calendar.external_calendar_provider_reviews;
    if (providerActive) {
      sources += `<p class="hotel-workspace-safety-note">${escapeHtml(externalCalendarText('Refreshing provider reviews can expire old proposals. It does not run calendar sync.'))}</p><button class="btn-secondary" type="button" data-external-calendar-refresh-reviews>${escapeHtml(externalCalendarText('Refresh provider reviews'))}</button>`;
    }
    if (state.calendar.external_calendar_provider_reviews_error) {
      sources += `<p class="hotel-property-empty--error">${escapeHtml(state.calendar.external_calendar_provider_reviews_error.userMessage || state.calendar.external_calendar_provider_reviews_error.message)}</p>`;
    } else if (reviewList) {
      sources += reviewList.proposals.map((proposal) => {
        const pending = proposal.status === 'pending_admin_review';
        const room = proposal.room_type_id ? roomName(proposal.room_type_id) : proposal.source_id;
        return `<article class="hotel-availability-row hotel-external-calendar-proposal" data-external-calendar-proposal="${escapeAttr(proposal.proposal_id)}" data-proposal-status="${escapeAttr(proposal.status)}"><span><strong>${escapeHtml(externalCalendarText('Partner provider proposal'))} · ${escapeHtml(externalCalendarProviderLabel(proposal.source_type || 'ical'))} · ${escapeHtml(room)}</strong><small>${escapeHtml(proposal.reason)}</small><small>${escapeHtml(proposal.status)} · ${escapeHtml(proposal.is_fresh ? externalCalendarText('Fresh') : externalCalendarText('Stale or expired'))} · ${escapeHtml(proposal.submitted_at)}</small><small>${escapeHtml(externalCalendarText('Partner'))}: ${escapeHtml(proposal.partner_id)}</small></span>${pending ? `<span><button class="btn-primary" type="button" data-external-calendar-proposal-preview="${escapeAttr(proposal.proposal_id)}" ${proposal.is_fresh ? '' : 'disabled'}>${escapeHtml(externalCalendarText('Preview'))}</button><button class="btn-secondary" type="button" data-external-calendar-proposal-reject="${escapeAttr(proposal.proposal_id)}">${escapeHtml(externalCalendarText('Reject'))}</button></span>` : ''}<details class="hotel-review-diagnostics"><summary>${availabilityUiHtml('Technical diagnostics')}</summary><code>${escapeHtml(proposal.proposal_id)}</code></details></article>`;
      }).join('');
    }
    return `<section class="hotel-workspace-card" data-external-calendar-control data-provider-stage="${escapeAttr(capability.stage)}"><header><h4>${escapeHtml(externalCalendarText('External calendars'))}</h4><button class="btn-primary" type="button" data-external-calendar-create ${providerActive && capability.source_review_available ? '' : 'disabled'}>${escapeHtml(externalCalendarText('Add provider source'))}</button></header>${providerActive ? '' : `<p class="hotel-workspace-safety-note">${escapeHtml(externalCalendarText('Provider controls are unavailable until the reviewed provider stage is installed.'))}</p>`}${providerActive && !control.hotel_external_sync_enabled ? `<p class="hotel-workspace-safety-note">${escapeHtml(externalCalendarText('Enable is unavailable while the global external-calendar flag is OFF.'))}</p>` : ''}${sources || '<p>—</p>'}</section>`;
  }

  async function previewExternalCalendarIntent(intent, title, secretUrl = null) {
    let transientSecretUrl = secretUrl;
    try {
      const draft = Core.buildExternalCalendarDraft(state.calendar.external_calendar, intent);
      const preview = await Repository.previewExternalCalendarPlan(draft, state.calendar.external_calendar);
      if (!preview.changed) { toast(availabilityUiText('No semantic change. No database mutation will be sent.'), 'info'); return; }
      const canSave = !preview.blocking_reasons.length && preview.reviewed_plan;
      openModal({
        title, className: 'hotel-workspace-modal--review hotel-workspace-modal--wide',
        onClose: () => { transientSecretUrl = null; Repository.clearExternalCalendarReviewedPlan(); },
        body: `<section class="hotel-review-summary"><p>${availabilityUiHtml('The server built the only plan eligible for Save.')}</p>${preview.blocking_reasons.map((reason) => `<p class="hotel-property-empty--error">${escapeHtml(reason.replaceAll('_', ' '))}</p>`).join('')}<p>${escapeHtml(externalCalendarText('The private HTTPS iCal URL is used only for this reviewed Save and is never displayed again.'))}</p><details class="hotel-review-diagnostics"><summary>${availabilityUiHtml('Technical diagnostics')}</summary><code>${escapeHtml(preview.reviewed_plan?.plan_fingerprint || '')}</code></details></section>`,
        footer: `<button class="btn-secondary" type="button" data-hotel-modal-close>${availabilityUiHtml('Cancel')}</button>${canSave ? `<button class="btn-primary" type="button" data-external-calendar-confirm>${availabilityUiHtml('Save reviewed changes')}</button>` : ''}`,
        onReady(overlay) {
          overlay.querySelector('[data-external-calendar-confirm]')?.addEventListener('click', async (event) => {
            const button = event.currentTarget; button.disabled = true; setModalSaving(overlay, true);
            const correlation = Core.newUuid(); const idempotency = Core.newUuid();
            try {
              const result = await Repository.applyExternalCalendarPlan(preview.reviewed_plan, correlation, idempotency, transientSecretUrl);
              transientSecretUrl = null;
              state.calendar.external_calendar = result.control;
              closeModal({ restoreFocus: false, skipCleanup: true, force: true }); renderActivePanel();
              toast(externalCalendarText('External calendar saved.'), 'success');
            } catch (error) {
              transientSecretUrl = null;
              Repository.clearExternalCalendarReviewedPlan();
              closeModal({ restoreFocus: true, force: true });
              toast(error.userMessage || error.message, error.isAmbiguousOutcome ? 'warning' : 'error');
            }
          });
        },
      });
    } catch (error) {
      transientSecretUrl = null;
      Repository.clearExternalCalendarReviewedPlan();
      toast(error.userMessage || error.message, 'error');
    }
  }

  function openExternalCalendarEditor(sourceId = null) {
    const control = state.calendar.external_calendar;
    const source = sourceId ? control.sources.find((row) => row.id === sourceId) : null;
    const options = control.rooms.filter((room) => room.status === 'active').map((room) => `<option value="${escapeAttr(room.id)}" ${source?.room_type_id === room.id ? 'selected' : ''}>${escapeHtml(availabilityBusinessName(room, room.id))}</option>`).join('');
    openModal({ title: externalCalendarText(source ? 'Edit source' : 'Add iCal source'), body: `<form id="externalCalendarSourceForm" class="hotel-workspace-form"><div class="hotel-workspace-form-grid"><label class="admin-form-field"><span>${escapeHtml(externalCalendarText('Provider'))}</span><select name="source_type" required>${externalCalendarProviderOptions(source?.source_type)}</select></label><label class="admin-form-field"><span>${availabilityUiHtml('Room')}</span><select name="room_type_id" required>${options}</select></label><label class="admin-form-field"><span>${escapeHtml(externalCalendarText('Code'))}</span><input name="code" value="${escapeAttr(source?.code || '')}" maxlength="80" required></label><label class="admin-form-field"><span>${escapeHtml(externalCalendarText('Sync interval (minutes)'))}</span><input name="sync_interval_minutes" type="number" min="15" max="1440" value="${source?.sync_interval_minutes || 60}" required></label><label class="admin-form-field"><span>${escapeHtml(externalCalendarText('Units per event'))}</span><input name="units_per_event" type="number" min="1" max="100" value="${source?.units_per_event || 1}" required></label><label class="admin-form-field"><span>${escapeHtml(externalCalendarText('Priority'))}</span><input name="priority" type="number" min="-32768" max="32767" value="${source?.priority ?? 100}" required></label></div><p>${escapeHtml(externalCalendarText('All providers use an ICS export URL. Provider is saved separately from the source code.'))}</p><label class="admin-form-field"><span>${availabilityUiHtml('Reason')}</span><input name="reason" minlength="3" maxlength="500" required></label></form>`, footer: `<button class="btn-secondary" type="button" data-hotel-modal-close>${availabilityUiHtml('Cancel')}</button><button class="btn-primary" type="submit" form="externalCalendarSourceForm">${availabilityUiHtml('Review')}</button>`, onReady(overlay) { overlay.querySelector('#externalCalendarSourceForm')?.addEventListener('submit', (event) => { event.preventDefault(); const fd = new FormData(event.currentTarget); const payload = { room_type_id: String(fd.get('room_type_id')), code: String(fd.get('code') || '').trim(), source_type: String(fd.get('source_type') || ''), sync_interval_minutes: Number(fd.get('sync_interval_minutes')), units_per_event: Number(fd.get('units_per_event')), priority: Number(fd.get('priority')) }; closeModal({ restoreFocus: false }); void previewExternalCalendarIntent({ entity: 'calendar_source', action: source ? 'update' : 'create', id: source?.id || null, expected_version: source?.version || 0, payload, reason: String(fd.get('reason') || '').trim() }, externalCalendarText(source ? 'Edit source' : 'Add iCal source')); }); } });
  }

  async function openCalendarCoverageStage42(sourceId,button) {
    if(button.disabled)return;
    const hotelId=state.workspace?.property?.id;
    const source=state.calendar.external_calendar?.sources.find(row=>row.id===sourceId);
    if(hotelId!=='9b6d99a0-923a-4fbc-be54-c066e856e6ca'||!source)return;
    button.disabled=true;
    try{
      const v=await Repository.getCalendarCoverageStage42(sourceId);
      if(state.workspace?.property?.id!==hotelId||!button.isConnected)return;
      openModal({title:'Automatic booking coverage',
        body:`<form id="hotelCoverageForm" class="hotel-workspace-form"><p>${escapeHtml(source.code)} · ${v.current?'Current approved coverage':'No current manual approval'}</p><p>A current, reconciled Booking.com import may qualify automatically. Manual decisions override this default. Approve only dates for which the provider supplies complete availability. End date is exclusive.</p>${v.can_approve?'':'<p class="hotel-workspace-safety-note">Approval requires a current successful import of the exact source.</p>'}
        <label class="admin-form-field">From<input name="from" type="date" value="${escapeAttr(v.coverage_from||'')}"></label><label class="admin-form-field">Until<input name="until" type="date" value="${escapeAttr(v.coverage_until||'')}"></label>
        <label class="admin-form-field">Verified basis / reason<textarea name="basis" maxlength="1000" required></textarea></label>
        <label><input type="checkbox" name="ack" required> I reviewed the dates and source. Approval does not itself switch on automatic bookings.</label><p role="status" data-coverage-feedback></p></form>`,
        footer:`<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button>${v.can_revoke?'<button class="btn-secondary" type="button" data-coverage-revoke>Revoke coverage</button>':''}${v.can_approve?'<button class="btn-primary" type="submit" form="hotelCoverageForm">Approve coverage</button>':''}`,
        onReady(overlay){
          const form=overlay.querySelector('#hotelCoverageForm');let busy=false;
          const save=async revoke=>{
            if(busy)return;
            if(!form.reportValidity())return;
            const fd=new FormData(form),from=revoke?null:String(fd.get('from')||''),until=revoke?null:String(fd.get('until')||'');
            if(!revoke&&(!from||!until||from>=until)){form.querySelector('[data-coverage-feedback]').textContent='Enter a valid coverage period.';return;}
            busy=true;overlay.querySelectorAll('button').forEach(b=>b.disabled=true);setModalSaving(overlay,true);
            try{await Repository.saveCalendarCoverageStage42(v,from,until,String(fd.get('basis')||''),revoke);
              closeModal({force:true,restoreFocus:false});toast(revoke?'Calendar coverage revoked.':'Calendar coverage approved.','success');
            }catch(_){closeModal({force:true,restoreFocus:true});toast('Coverage result not verified. Open coverage again to read the current state; no automatic retry.','error');}
          };
          form.addEventListener('submit',e=>{e.preventDefault();void save(false);});
          overlay.querySelector('[data-coverage-revoke]')?.addEventListener('click',()=>void save(true));
        }
      });
    }catch(_){toast('Calendar coverage unavailable.','error');}
    finally{button.disabled=false;}
  }

  function openExternalCalendarAction(sourceId, entity, action) {
    const source = state.calendar.external_calendar.sources.find((row) => row.id === sourceId);
    if (!source) return;
    const secretInput = entity === 'ical_secret' && action !== 'clear';
    openModal({ title: externalCalendarText(action === 'trigger' ? 'Run manual sync' : action === 'rotate' ? 'Rotate URL' : action === 'set' ? 'Set URL' : action === 'clear' ? 'Clear URL' : action === 'enable' ? 'Enable' : 'Disable'), body: `<form id="externalCalendarActionForm" class="hotel-workspace-form">${secretInput ? `<label class="admin-form-field"><span>${escapeHtml(externalCalendarText('Private HTTPS iCal URL'))}</span><input name="ical_url" type="password" inputmode="url" autocomplete="new-password" maxlength="4096" required></label><p>${escapeHtml(externalCalendarText('The private HTTPS iCal URL is used only for this reviewed Save and is never displayed again.'))}</p>` : ''}<label class="admin-form-field"><span>${availabilityUiHtml('Reason')}</span><input name="reason" minlength="3" maxlength="500" required></label></form>`, footer: `<button class="btn-secondary" type="button" data-hotel-modal-close>${availabilityUiHtml('Cancel')}</button><button class="btn-primary" type="submit" form="externalCalendarActionForm">${availabilityUiHtml('Review')}</button>`, onReady(overlay) { overlay.querySelector('#externalCalendarActionForm')?.addEventListener('submit', (event) => { event.preventDefault(); const fd = new FormData(event.currentTarget); const secretUrl = secretInput ? String(fd.get('ical_url') || '') : null; const payload = entity === 'ical_secret' ? (action === 'clear' ? { source_id: source.id } : { source_id: source.id, ical_url: secretUrl }) : entity === 'calendar_sync' ? { source_id: source.id } : {}; const expectedVersion = entity === 'ical_secret' ? (source.binding_version || 0) : entity === 'calendar_sync' ? source.health.state_version : source.version; closeModal({ restoreFocus: false }); void previewExternalCalendarIntent({ entity, action, id: source.id, expected_version: expectedVersion, payload, reason: String(fd.get('reason') || '').trim() }, externalCalendarText(action === 'trigger' ? 'Run manual sync' : action), secretUrl); }); } });
  }

  let providerReviewsRefreshInFlight = false;
  async function refreshExternalCalendarProviderControl() {
    const hotelId = state.workspace?.property?.id;
    if (!hotelId || providerReviewsRefreshInFlight) return;
    providerReviewsRefreshInFlight = true;
    try {
      const [control, reviews] = await Promise.all([
        Repository.getExternalCalendarControl(hotelId),
        Repository.getExternalCalendarProviderReviews(hotelId),
      ]);
      if (state.workspace?.property?.id !== hotelId) return;
      state.calendar.external_calendar = control;
      state.calendar.external_calendar_error = null;
      state.calendar.external_calendar_provider_reviews = reviews;
      state.calendar.external_calendar_provider_reviews_error = null;
      renderActivePanel();
    } finally {
      providerReviewsRefreshInFlight = false;
    }
  }

  function openExternalCalendarPartnerProposalReview(proposalId) {
    const proposal = state.calendar.external_calendar_provider_reviews?.proposals
      .find((row) => row.proposal_id === proposalId);
    if (!proposal || proposal.status !== 'pending_admin_review' || !proposal.is_fresh) return;
    openModal({
      title: externalCalendarText('Review Partner provider proposal'),
      body: `<form id="externalCalendarProviderReviewForm" class="hotel-workspace-form"><p>${escapeHtml(proposal.reason)}</p><label class="admin-form-field"><span>${availabilityUiHtml('Admin reason')}</span><input name="admin_reason" minlength="3" maxlength="500" required></label></form>`,
      footer: `<button class="btn-secondary" type="button" data-hotel-modal-close>${availabilityUiHtml('Cancel')}</button><button class="btn-primary" type="submit" form="externalCalendarProviderReviewForm">${escapeHtml(externalCalendarText('Preview'))}</button>`,
      onReady(overlay) {
        overlay.querySelector('#externalCalendarProviderReviewForm')?.addEventListener('submit', async (event) => {
          event.preventDefault();
          const button = overlay.querySelector('button[type="submit"]'); if (button) button.disabled = true;
          const adminReason = String(new FormData(event.currentTarget).get('admin_reason') || '').trim();
          try {
            const preview = await Repository.previewExternalCalendarPartnerProposal(
              proposal, adminReason,
            );
            closeModal({ restoreFocus: false, skipCleanup: true, force: true });
            const impact = preview.preview.impacts[0];
            openModal({
              title: externalCalendarText('Accept Partner provider proposal'),
              className: 'hotel-workspace-modal--review hotel-workspace-modal--wide',
              onClose: () => Repository.clearExternalCalendarReviewedPlan(),
              body: `<section class="hotel-review-summary"><p>${escapeHtml(proposal.reason)}</p><p><strong>${escapeHtml(externalCalendarProviderLabel(preview.proposal.source_type || 'ical'))}</strong> · ${escapeHtml(preview.proposal.room_type_id || preview.proposal.source_id)}</p><p>${escapeHtml(impact.entity)} · ${escapeHtml(impact.action)} · ${impact.fields.map((field) => escapeHtml(field)).join(', ')}</p><p>${escapeHtml(externalCalendarText('No private URL is exposed to Admin. The server applies only the exact reviewed proposal.'))}</p><details class="hotel-review-diagnostics"><summary>${availabilityUiHtml('Technical diagnostics')}</summary><code>${escapeHtml(preview.proposal.proposal_id)}</code><code>${escapeHtml(preview.preview.reviewed_plan.plan_fingerprint)}</code></details></section>`,
              footer: `<button class="btn-secondary" type="button" data-hotel-modal-close>${availabilityUiHtml('Cancel')}</button><button class="btn-primary" type="button" data-external-calendar-proposal-accept>${escapeHtml(externalCalendarText('Accept'))}</button>`,
              onReady(reviewOverlay) {
                reviewOverlay.querySelector('[data-external-calendar-proposal-accept]')?.addEventListener('click', async (acceptEvent) => {
                  acceptEvent.currentTarget.disabled = true; setModalSaving(reviewOverlay, true);
                  try {
                    await Repository.applyExternalCalendarPartnerProposal(preview, Core.newUuid(), Core.newUuid());
                    closeModal({ restoreFocus: false, skipCleanup: true, force: true });
                    await refreshExternalCalendarProviderControl();
                    toast(externalCalendarText('Partner provider proposal accepted.'), 'success');
                  } catch (error) {
                    Repository.clearExternalCalendarReviewedPlan();
                    closeModal({ restoreFocus: true, force: true });
                    toast(error.userMessage || error.message, error.isAmbiguousOutcome ? 'warning' : 'error');
                  }
                });
              },
            });
          } catch (error) {
            Repository.clearExternalCalendarReviewedPlan();
            closeModal({ restoreFocus: true, force: true });
            toast(error.userMessage || error.message, 'error');
          }
        });
      },
    });
  }

  function openExternalCalendarPartnerProposalReject(proposalId) {
    const proposal = state.calendar.external_calendar_provider_reviews?.proposals
      .find((row) => row.proposal_id === proposalId);
    if (!proposal || proposal.status !== 'pending_admin_review') return;
    openModal({
      title: externalCalendarText('Reject Partner provider proposal'),
      body: `<form id="externalCalendarProviderRejectForm" class="hotel-workspace-form"><p>${escapeHtml(proposal.reason)}</p><label class="admin-form-field"><span>${availabilityUiHtml('Admin reason')}</span><input name="admin_reason" minlength="3" maxlength="500" required></label></form>`,
      footer: `<button class="btn-secondary" type="button" data-hotel-modal-close>${availabilityUiHtml('Cancel')}</button><button class="btn-primary" type="submit" form="externalCalendarProviderRejectForm">${escapeHtml(externalCalendarText('Reject'))}</button>`,
      onReady(overlay) {
        overlay.querySelector('#externalCalendarProviderRejectForm')?.addEventListener('submit', async (event) => {
          event.preventDefault();
          const button = overlay.querySelector('button[type="submit"]'); if (button) button.disabled = true;
          try {
            const reason = String(new FormData(event.currentTarget).get('admin_reason') || '').trim();
            await Repository.rejectExternalCalendarPartnerProposal(
              proposal, reason, Core.newUuid(), Core.newUuid(),
            );
            closeModal({ restoreFocus: false, skipCleanup: true, force: true });
            await refreshExternalCalendarProviderControl();
            toast(externalCalendarText('Partner provider proposal rejected.'), 'success');
          } catch (error) {
            closeModal({ restoreFocus: true, force: true });
            toast(error.userMessage || error.message, error.isAmbiguousOutcome ? 'warning' : 'error');
          }
        });
      },
    });
  }

  function renderCalendarLoaded(panel, range, control) {
    const dates = enumerateCalendarDates(range.start, range.end);
    const selectedCount = state.calendar.selected_product_ids.length;
    const selection = state.calendar.selection_start
      ? `${state.calendar.selection_start} → ${state.calendar.selection_end || state.calendar.selection_start}` : availabilityUiText('Select a Room or Room Rate and dates first.');
    panel.innerHTML = `${workspacePanelHeader(availabilityUiText('Calendar & Availability'), availabilityUiText('Server-authoritative Room inventory, product restrictions, physical Units, holds and exact booking allocation. Prices are read-only.'))}
      <section class="hotel-calendar-toolbar hotel-workspace-card"><div class="hotel-calendar-toolbar__navigation"><button class="btn-secondary" type="button" data-calendar-shift="-1">←</button><button class="btn-secondary" type="button" data-calendar-today>${availabilityUiHtml('Today')}</button><button class="btn-secondary" type="button" data-calendar-shift="1">→</button><strong>${escapeHtml(calendarMonthTitle(range))}</strong></div><div class="hotel-calendar-toolbar__actions"><label><span>${availabilityUiHtml('View')}</span><select data-calendar-view><option value="week" ${state.calendar.view === 'week' ? 'selected' : ''}>${availabilityUiHtml('Week')}</option><option value="month" ${state.calendar.view === 'month' ? 'selected' : ''}>${availabilityUiHtml('Month')}</option><option value="two_months" ${state.calendar.view === 'two_months' ? 'selected' : ''}>${availabilityUiHtml('2 months')}</option></select></label><button class="btn-primary" type="button" data-calendar-edit-range ${selectedCount && state.calendar.selection_start ? '' : 'disabled'}>${availabilityUiHtml('Edit selected range')}</button></div><div class="hotel-calendar-selection" aria-live="polite"><strong>${selectedCount} ${availabilityUiHtml('selected')}</strong><span>${escapeHtml(selection)}</span><button type="button" data-calendar-clear-selection>${availabilityUiHtml('Clear dates')}</button></div></section>
      <div data-ce-alert role="status"></div><div class="hotel-availability-control">${control.room_types.map((room) => renderAvailabilityRoomD(control, room, dates)).join('') || `<section class="hotel-workspace-card"><p>${availabilityUiHtml('No Room Types.')}</p></section>`}</div>
      <div class="hotel-calendar-layout"><section class="hotel-workspace-card"><h4>${availabilityUiHtml('Exact-date operational overrides')}</h4>${control.operational_overrides.length ? control.operational_overrides.map((row) => { const rate = control.room_rates.find((entry) => entry.id === row.room_rate_id); return `<article class="hotel-availability-row"><span><strong>${escapeHtml(row.stay_date)} · ${escapeHtml(rate ? availabilityRateLabel(control, rate) : row.room_rate_id)}</strong><small>${row.closed ? `${availabilityUiHtml('Closed')} · ` : ''}${row.closed_to_arrival ? 'CTA · ' : ''}${row.closed_to_departure ? 'CTD · ' : ''}${availabilityUiHtml(row.availability_active ? 'active' : 'inactive')}</small></span>${row.availability_active ? `<button class="btn-secondary" type="button" data-availability-disable-override="${escapeAttr(row.id)}">${availabilityUiHtml('Disable availability fields')}</button>` : ''}</article>`; }).join('') : `<p>${availabilityUiHtml('No exact operational override rows in this range.')}</p>`}</section><section class="hotel-workspace-card"><h4>${availabilityUiHtml('Shared Rate Rule restrictions')}</h4><p>${availabilityUiHtml('Only CTA / CTD availability fields are editable here. Pricing, dates, weekdays and row lifecycle remain ADMIN-C-owned.')}</p>${control.rate_rule_operational_restrictions.length ? control.rate_rule_operational_restrictions.map((row) => { const rate = control.room_rates.find((entry) => entry.id === row.room_rate_id); return `<article class="hotel-availability-row"><span><strong>${escapeHtml(rate ? availabilityRateLabel(control, rate) : row.room_rate_id)}</strong><small>${escapeHtml(row.valid_from)} → ${escapeHtml(row.valid_to)} · ${row.closed_to_arrival ? 'CTA · ' : ''}${row.closed_to_departure ? 'CTD · ' : ''}v${row.availability_version}</small></span><span><button class="btn-secondary" type="button" data-availability-edit-rule="${escapeAttr(row.id)}">${availabilityUiHtml('Edit CTA / CTD')}</button><button class="btn-secondary" type="button" data-availability-clear-rule="${escapeAttr(row.id)}">${availabilityUiHtml('Clear')}</button></span></article>`; }).join('') : `<p>${availabilityUiHtml('No shared Rate Rule availability fields in this range.')}</p>`}</section></div>
      <div class="hotel-calendar-layout"><section class="hotel-workspace-card"><h4>${availabilityUiHtml('Active booking allocations')}</h4>${availabilityActiveBookingMarkup(control)}<h4>${availabilityUiHtml('Bookings requiring mapping')}</h4>${control.unmapped_booking_blockers.length ? control.unmapped_booking_blockers.map((blocker) => `<article class="hotel-availability-row"><span><strong>${escapeHtml(blocker.arrival_date)} → ${escapeHtml(blocker.departure_date)}</strong><small>${blocker.num_adults} ${availabilityUiHtml('adults')} · ${blocker.num_children} ${availabilityUiHtml('children')} · ${escapeHtml(availabilityCodeText(blocker.status))} · ${escapeHtml(availabilityCodeText(blocker.reason))}</small></span><button class="btn-primary" type="button" data-availability-map-booking="${escapeAttr(blocker.booking_id)}">${availabilityUiHtml('Map booking')}</button></article>`).join('') : `<p>${availabilityUiHtml('No booking mapping blockers.')}</p>`}</section><section class="hotel-workspace-card"><h4>${availabilityUiHtml('Active holds')}</h4>${control.holds.filter((hold) => hold.status === 'active').length ? control.holds.filter((hold) => hold.status === 'active').map((hold) => `<article class="hotel-availability-row"><span><strong>${hold.commitments.length} ${availabilityUiHtml(hold.commitments.length === 1 ? 'commitment' : 'commitments')}</strong><small>${availabilityUiHtml('Expires')} ${escapeHtml(new Date(hold.expires_at).toLocaleString(document.documentElement.lang || 'en'))}</small></span><button class="btn-secondary" type="button" data-availability-release-hold="${escapeAttr(hold.id)}">${availabilityUiHtml('Release hold')}</button></article>`).join('') : `<p>${availabilityUiHtml('No active holds in this range.')}</p>`}</section></div>
      ${availabilityStayPreviewMarkup(control, range)}
      ${isPublishedPilot(state.workspace.property) ? '<section class="hotel-workspace-card"><h4>External calendars</h4><p>Connect or review provider feeds in Distribution & Sync.</p><button class="btn-secondary" type="button" data-calendar-open-distribution>Manage external calendars</button></section>' : renderExternalCalendarControl()}
      <section class="hotel-workspace-card"><h4>${availabilityUiHtml('Recent activity')}</h4>${control.recent_activity.length ? `<ul>${control.recent_activity.map((activity) => `<li><strong>${availabilityUiHtml(activity.action)}</strong> · ${availabilityUiHtml(activity.entity_type.replaceAll('_', ' '))} <small>${escapeHtml(new Date(activity.created_at).toLocaleString(document.documentElement.lang || 'en'))}</small></li>`).join('')}</ul>` : `<p>${availabilityUiHtml('No availability activity yet.')}</p>`}<details class="hotel-review-diagnostics"><summary>${availabilityUiHtml('Technical diagnostics')}</summary><code>${escapeHtml(control.snapshot_token)}</code><code>${escapeHtml(control.snapshot_as_of)}</code></details></section>`;
    bindCalendarPanel(panel, control.room_rates, range);
  }

  function bindCalendarPanel(panel, _products, _range) {
    window.CEHotelIcal?.mark(panel,state.workspace.property.id,null,pricingUiLanguage(),_range.start,_range.end);
    panel.querySelectorAll('[data-availability-target]').forEach((checkbox) => checkbox.addEventListener('change', () => {
      state.calendar.selected_product_ids = checkbox.checked
        ? [...new Set([...state.calendar.selected_product_ids, checkbox.value])]
        : state.calendar.selected_product_ids.filter((id) => id !== checkbox.value);
      renderActivePanel();
    }));
    panel.querySelectorAll('[data-availability-cell]').forEach((button) => button.addEventListener('click', (event) => chooseCalendarDate(button.dataset.targetId, button.dataset.date, event.shiftKey)));
    panel.querySelectorAll('[data-calendar-shift]').forEach((button) => button.addEventListener('click', () => shiftCalendar(Number(button.dataset.calendarShift))));
    panel.querySelector('[data-calendar-today]')?.addEventListener('click', () => { state.calendar.anchor_date = todayIsoDate(); state.calendar.data = null; renderActivePanel(); });
    panel.querySelector('[data-calendar-view]')?.addEventListener('change', (event) => { state.calendar.view = event.currentTarget.value; state.calendar.data = null; renderActivePanel(); });
    panel.querySelector('[data-calendar-clear-selection]')?.addEventListener('click', () => { state.calendar.selection_start = null; state.calendar.selection_end = null; state.calendar.selection_anchor = null; renderActivePanel(); });
    panel.querySelector('[data-calendar-edit-range]')?.addEventListener('click', openCalendarRangeEditor);
    panel.querySelectorAll('[data-availability-release-hold]').forEach((button) => button.addEventListener('click', () => { void openAvailabilityHoldRelease(button.dataset.availabilityReleaseHold); }));
    panel.querySelectorAll('[data-availability-map-booking]').forEach((button) => button.addEventListener('click', () => openAvailabilityBookingMap(button.dataset.availabilityMapBooking)));
    panel.querySelectorAll('[data-availability-release-booking]').forEach((button) => button.addEventListener('click', () => { void openAvailabilityBookingRelease(button.dataset.availabilityReleaseBooking); }));
    panel.querySelectorAll('[data-availability-block-unit]').forEach((button) => button.addEventListener('click', () => openAvailabilityUnitBlock(button.dataset.availabilityBlockUnit)));
    panel.querySelectorAll('[data-availability-edit-unit-block]').forEach((button) => button.addEventListener('click', () => openAvailabilityUnitBlock(null, button.dataset.availabilityEditUnitBlock)));
    panel.querySelectorAll('[data-availability-reactivate-unit-block]').forEach((button) => button.addEventListener('click', () => openAvailabilityUnitBlock(null, button.dataset.availabilityReactivateUnitBlock)));
    panel.querySelectorAll('[data-availability-disable-unit-block]').forEach((button) => button.addEventListener('click', () => openAvailabilityReasonIntent('unit_calendar_block', 'disable', button.dataset.availabilityDisableUnitBlock, 'Review physical Unit block disable')));
    panel.querySelectorAll('[data-availability-delete-daily]').forEach((button) => button.addEventListener('click', () => openAvailabilityReasonIntent('daily_inventory', 'delete', null, 'Review daily inventory override delete', { room_type_id: button.dataset.roomTypeId, stay_date: button.dataset.stayDate })));
    panel.querySelectorAll('[data-availability-disable-override]').forEach((button) => button.addEventListener('click', () => openAvailabilityReasonIntent('operational_override', 'disable', button.dataset.availabilityDisableOverride, 'Review exact override disable')));
    panel.querySelectorAll('[data-availability-edit-rule]').forEach((button) => button.addEventListener('click', () => openAvailabilityRateRule(button.dataset.availabilityEditRule, false)));
    panel.querySelectorAll('[data-availability-clear-rule]').forEach((button) => button.addEventListener('click', () => openAvailabilityRateRule(button.dataset.availabilityClearRule, true)));
    panel.querySelector('[data-availability-stay-form]')?.addEventListener('submit', previewAvailabilityStayFromForm);
    panel.querySelector('[data-calendar-open-distribution]')?.addEventListener('click', () => { state.activeTab = 'distribution'; renderWorkspace(); });
    bindExternalCalendarControls(panel);
  }

  function bindExternalCalendarControls(panel) {
    window.CEHotelIcal?.bind(panel,state.workspace.property.id,null,pricingUiLanguage());
    panel.querySelector('[data-external-calendar-create]')?.addEventListener('click', () => openExternalCalendarEditor());
    panel.querySelector('[data-external-calendar-refresh-reviews]')?.addEventListener('click', async (event) => {
      const hotelId = state.workspace?.property?.id;
      const button = event.currentTarget;
      button.disabled = true;
      try {
        await refreshExternalCalendarProviderControl();
      } catch (error) {
        if (state.workspace?.property?.id === hotelId) {
          state.calendar.external_calendar_provider_reviews = null;
          state.calendar.external_calendar_provider_reviews_error = {
            userMessage: externalCalendarText('Provider review refresh failed. Nothing was retried automatically.'),
          };
          renderActivePanel();
        }
      } finally {
        button.disabled = false;
      }
    });
    panel.querySelectorAll('[data-external-calendar-coverage]').forEach(button=>button.addEventListener('click',()=>void openCalendarCoverageStage42(button.dataset.externalCalendarCoverage,button)));
    panel.querySelectorAll('[data-external-calendar-edit]').forEach((button) => button.addEventListener('click', () => openExternalCalendarEditor(button.dataset.externalCalendarEdit)));
    panel.querySelectorAll('[data-external-calendar-secret]').forEach((button) => button.addEventListener('click', () => openExternalCalendarAction(button.dataset.sourceId, 'ical_secret', button.dataset.externalCalendarSecret)));
    panel.querySelectorAll('[data-external-calendar-lifecycle]').forEach((button) => button.addEventListener('click', () => openExternalCalendarAction(button.dataset.sourceId, 'calendar_source', button.dataset.externalCalendarLifecycle)));
    panel.querySelectorAll('[data-external-calendar-sync]').forEach((button) => button.addEventListener('click', () => openExternalCalendarAction(button.dataset.externalCalendarSync, 'calendar_sync', 'trigger')));
    panel.querySelectorAll('[data-external-calendar-proposal-preview]').forEach((button) => button.addEventListener('click', () => openExternalCalendarPartnerProposalReview(button.dataset.externalCalendarProposalPreview)));
    panel.querySelectorAll('[data-external-calendar-proposal-reject]').forEach((button) => button.addEventListener('click', () => openExternalCalendarPartnerProposalReject(button.dataset.externalCalendarProposalReject)));
  }

  async function previewAvailabilityDraft(intents, title, options = {}) {
    let preview;
    try {
      const draft = Core.buildAvailabilityDraft(options.control || state.calendar.data, intents);
      preview = await Repository.previewAvailabilityPlan(draft);
    } catch (error) {
      toast(error.userMessage || error.message, 'error');
      return;
    }
    if (options.deskOwner && options.deskOwner !== state.modal) return;
    openAvailabilityReview(title, preview, options);
  }

  function openAvailabilityReview(title, preview, options = {}) {
    const blockers = preview.blocking_reasons;
    const canSave = preview.changed && !blockers.length && preview.reviewed_plan.operations.length > 0;
    state.pendingReview = { availabilityPreview: Core.clone(preview) };
    openModal({
      title,
      className: 'hotel-workspace-modal--review hotel-workspace-modal--wide',
      body: `<section class="hotel-review-summary"><p>${availabilityUiHtml(preview.changed ? 'The server built the only plan eligible for Save.' : 'No semantic change. No database mutation will be sent.')}</p><dl><div><dt>${availabilityUiHtml('Operations')}</dt><dd>${preview.reviewed_plan.operations.length}</dd></div><div><dt>${availabilityUiHtml('Impacts')}</dt><dd>${preview.impacts.length}</dd></div></dl>${blockers.length ? `<ul class="hotel-readiness-list hotel-readiness-list--blockers">${blockers.map((reason) => `<li>${escapeHtml(availabilityCodeText(reason))}</li>`).join('')}</ul>` : ''}<details class="hotel-review-diagnostics"><summary>${availabilityUiHtml('Technical diagnostics')}</summary><code>${escapeHtml(preview.plan_fingerprint)}</code><code>${escapeHtml(preview.current_control.snapshot_token)}</code></details></section><div class="hotel-review-table-wrap"><table class="hotel-review-table"><thead><tr><th>${availabilityUiHtml('Entity')}</th><th>${availabilityUiHtml('Action')}</th><th>${availabilityUiHtml('Affected Rooms / Rates')}</th></tr></thead><tbody>${preview.impacts.map((impact) => { const roomNames = impact.affected_room_type_ids.map((id) => availabilityBusinessName(preview.current_control.room_types.find((room) => room.id === id), id)); const rateNames = impact.affected_room_rate_ids.map((id) => { const rate = preview.current_control.room_rates.find((entry) => entry.id === id); return rate ? availabilityRateLabel(preview.current_control, rate) : id; }); return `<tr><td>${escapeHtml(availabilityCodeText(impact.entity))}</td><td>${escapeHtml(availabilityCodeText(impact.action))}</td><td>${[...roomNames, ...rateNames].map(escapeHtml).join('<br/>')}<small>${escapeHtml(impact.from)} → ${escapeHtml(impact.to)}</small><details class="hotel-review-diagnostics"><summary>${availabilityUiHtml('Technical diagnostics')}</summary>${[...impact.affected_room_type_ids, ...impact.affected_room_rate_ids].map((id) => `<code>${escapeHtml(id)}</code>`).join('')}</details></td></tr>`; }).join('')}</tbody></table></div><p class="hotel-workspace-safety-note">${availabilityUiHtml('No prices, payments, Partner assignment, architecture, flags or public behavior are part of this plan.')}</p>`,
      footer: `<button class="btn-secondary" type="button" data-hotel-modal-close>${availabilityUiHtml('Cancel')}</button>${canSave ? `<button class="btn-primary" type="button" data-availability-confirm>${availabilityUiHtml('Save reviewed changes')}</button>` : ''}`,
      onReady(overlay) {
        overlay.querySelector('[data-availability-confirm]')?.addEventListener('click', async (event) => {
          const button = event.currentTarget; button.disabled = true; setModalSaving(overlay, true);
          const correlation = Core.newUuid();
          try {
            const result = await Repository.applyAvailabilityControlPlan(preview.reviewed_plan, correlation, `availability:${correlation}`);
            state.calendar.data = options.restoreViewport ? null : result.availability_control;
            closeModal({ restoreFocus: false, skipCleanup: true, force: true });
            renderActivePanel();
            toast(availabilityUiText(result.replayed ? 'The reviewed result was already saved.' : 'Availability changes saved.'), 'success');
          } catch (error) {
            setModalSaving(overlay, false); button.disabled = false;
            toast(error.userMessage || (error.isAmbiguousOutcome ? availabilityUiText('Save result is ambiguous. Reload; this plan will not be retried.') : error.message), error.isAmbiguousOutcome ? 'warning' : 'error');
          }
        });
      },
    });
  }

  async function previewAvailabilityStayFromForm(event, deskForm, deskOwner) {
    event?.preventDefault();
    const form = deskForm || event.currentTarget;
    const button = (deskOwner || form).querySelector('button[type="submit"]');
    const fd = new FormData(form);
    const childText = String(fd.get('child_ages') || '').trim();
    const childAges = childText ? childText.split(',').map((value) => Number(value.trim())) : [];
    const optionalId = (name) => String(fd.get(name) || '').trim() || null;
    const request = {
      contract_version: 'hotels_v2_admin_d_stay_preview_request_v1',
      hotel_id: state.calendar.data.hotel_id,
      arrival_date: String(fd.get('arrival_date') || ''),
      departure_date: String(fd.get('departure_date') || ''),
      adults: Number(fd.get('adults')),
      child_ages: childAges,
      room_type_id: optionalId('room_type_id'),
      room_rate_id: optionalId('room_rate_id'),
      rate_plan_id: optionalId('rate_plan_id'),
      allocation_rule_id: optionalId('allocation_rule_id'),
      availability_snapshot_token: '',
    };
    button.disabled = true;
    try {
      const stayControl = await Repository.getAvailabilityControl(request.hotel_id, request.arrival_date, request.departure_date);
      request.availability_snapshot_token = stayControl.snapshot_token;
      const result = await Repository.previewAvailabilityStay(request);
      if (deskOwner) return deskOwner === state.modal ? result : null;
      const currency = result.pricing.currency || state.calendar.data.property.currency;
      openModal({
        title: availabilityUiText('Server stay preview'),
        className: 'hotel-workspace-modal--review hotel-workspace-modal--wide',
        body: `<section class="hotel-review-summary"><p>${result.ok ? availabilityUiHtml('Configuration is complete for this stay.') : availabilityUiHtml('This stay is blocked by the current reviewed configuration.')}</p><dl><div><dt>${availabilityUiHtml('Total')}</dt><dd>${result.pricing.customer_total === null ? availabilityUiHtml('Not calculated') : escapeHtml(formatMoney(result.pricing.customer_total, currency))}</dd></div><div><dt>${availabilityUiHtml('Requested units')}</dt><dd>${result.availability.requested_units}</dd></div><div><dt>${availabilityUiHtml('Available for stay')}</dt><dd>${result.availability.available_for_stay ? availabilityUiHtml('Yes') : availabilityUiHtml('No')}</dd></div></dl>${result.blocking_reasons.length ? `<ul class="hotel-readiness-list hotel-readiness-list--blockers">${result.blocking_reasons.map((reason) => `<li>${escapeHtml(availabilityCodeText(reason))}</li>`).join('')}</ul>` : ''}</section><div class="hotel-review-table-wrap"><table class="hotel-review-table"><thead><tr><th>${availabilityUiHtml('Room')}</th><th>${availabilityUiHtml('Nightly availability')}</th><th>${availabilityUiHtml('Departure boundary')}</th></tr></thead><tbody>${result.availability.rooms.map((room) => { const rate = state.calendar.data.room_rates.find((entry) => entry.id === room.room_rate_id); return `<tr><td>${escapeHtml(rate ? availabilityRateLabel(state.calendar.data, rate) : room.room_type_id)}<small>#${room.unit_sequence}</small></td><td>${room.nights.map((night) => `${escapeHtml(night.stay_date)}: ${night.available_units}`).join('<br/>')}</td><td>${room.departure_boundary_product.closed_to_departure ? 'CTD' : availabilityUiHtml('Open')}</td></tr>`; }).join('')}</tbody></table></div><details class="hotel-review-diagnostics"><summary>${availabilityUiHtml('Technical diagnostics')}</summary><code>${escapeHtml(result.configuration_fingerprint)}</code><code>${escapeHtml(result.availability.snapshot_token)}</code><pre>${escapeHtml(JSON.stringify(result.pricing.nightly_breakdown, null, 2))}</pre></details><p class="hotel-workspace-safety-note">${availabilityUiHtml('Preview only: no booking, inventory hold or public activation is created.')}</p>`,
        footer: `<button class="btn-primary" type="button" data-hotel-modal-close>${availabilityUiHtml('Close')}</button>`,
      });
    } catch (error) {
      if (deskOwner) throw error;
      toast(error.userMessage || error.message, 'error');
    } finally {
      button.disabled = false;
    }
  }

  function openCalendarRangeEditor() {
    const control = state.calendar.data;
    const selected = new Set(state.calendar.selected_product_ids);
    const rooms = control.room_types.filter((room) => selected.has(room.id));
    const rates = control.room_rates.filter((rate) => selected.has(rate.id));
    const from = state.calendar.selection_start;
    const to = state.calendar.selection_end || from;
    if ((!rooms.length && !rates.length) || !from || !to) { toast(availabilityUiText('Select a Room or Room Rate and dates first.'), 'error'); return; }
    openModal({
      title: availabilityUiText('Edit selected range'), className: 'hotel-workspace-modal--wide',
      body: `<form id="hotelAvailabilityRangeForm" class="hotel-workspace-form"><div class="hotel-calendar-edit-context"><div><span>${availabilityUiHtml('Rooms')}</span><strong>${rooms.length}</strong></div><div><span>${availabilityUiHtml('Room Rates')}</span><strong>${rates.length}</strong></div><div><span>${availabilityUiHtml('Date range')}</span><strong>${escapeHtml(from)} → ${escapeHtml(to)}</strong></div></div><fieldset><legend>${availabilityUiHtml('Inventory')}</legend><div class="hotel-workspace-form-grid"><label class="admin-form-field"><span>${availabilityUiHtml('Sellable units')}</span><select name="sellable_units_mode"><option value="no_change">${availabilityUiHtml('No change')}</option><option value="set">${availabilityUiHtml('Set')}</option><option value="clear">${availabilityUiHtml('Clear / inherit')}</option></select><input name="sellable_units" type="number" min="0" step="1" value="0"/></label><label class="admin-form-field"><span>${availabilityUiHtml('Room closure')}</span><select name="closed_mode"><option value="no_change">${availabilityUiHtml('No change')}</option><option value="set_true">${availabilityUiHtml('Set closed')}</option><option value="set_false">${availabilityUiHtml('Set open')}</option><option value="clear">${availabilityUiHtml('Clear / inherit')}</option></select></label></div></fieldset><fieldset><legend>${availabilityUiHtml('Room Rate restrictions')}</legend><div class="hotel-workspace-form-grid"><label class="admin-form-field"><span>${availabilityUiHtml('Exact-date closure')}</span><select name="rate_closed_mode"><option value="no_change">${availabilityUiHtml('No change')}</option><option value="set_true">${availabilityUiHtml('Set closed')}</option><option value="set_false">${availabilityUiHtml('Set open')}</option><option value="clear">${availabilityUiHtml('Clear / inherit')}</option></select></label><label class="admin-form-field"><span>${availabilityUiHtml('Closed to arrival')}</span><select name="cta_mode"><option value="no_change">${availabilityUiHtml('No change')}</option><option value="set_true">${availabilityUiHtml('Close')}</option><option value="set_false">${availabilityUiHtml('Allow')}</option><option value="clear">${availabilityUiHtml('Clear')}</option></select></label><label class="admin-form-field"><span>${availabilityUiHtml('Closed to departure')}</span><select name="ctd_mode"><option value="no_change">${availabilityUiHtml('No change')}</option><option value="set_true">${availabilityUiHtml('Close')}</option><option value="set_false">${availabilityUiHtml('Allow')}</option><option value="clear">${availabilityUiHtml('Clear')}</option></select></label></div></fieldset><fieldset><legend>${availabilityUiHtml('Temporary expiry')}</legend><div class="hotel-workspace-form-grid"><label class="admin-form-field"><span>${availabilityUiHtml('Inventory expiry')}</span><select name="inventory_expiry_mode"><option value="no_change">${availabilityUiHtml('No change')}</option><option value="set">${availabilityUiHtml('Set')}</option><option value="clear">${availabilityUiHtml('Clear')}</option></select><input name="inventory_expiry" type="datetime-local"/></label><label class="admin-form-field"><span>${availabilityUiHtml('Restriction expiry')}</span><select name="restriction_expiry_mode"><option value="no_change">${availabilityUiHtml('No change')}</option><option value="set">${availabilityUiHtml('Set')}</option><option value="clear">${availabilityUiHtml('Clear')}</option></select><input name="restriction_expiry" type="datetime-local"/></label></div></fieldset><label class="admin-form-field"><span>${availabilityUiHtml('Reason')}</span><input name="reason" type="text" maxlength="500" required/></label><p class="hotel-workspace-safety-note">${availabilityUiHtml('No change omits the field. CLEAR sends null only after this explicit Review. The server expands weekdays into exact-date reviewed operations and shows every affected product before Save.')}</p></form>`,
      footer: `<button class="btn-secondary" type="button" data-hotel-modal-close>${availabilityUiHtml('Cancel')}</button><button class="btn-primary" type="submit" form="hotelAvailabilityRangeForm">${availabilityUiHtml('Review')}</button>`,
      onReady(overlay) {
        overlay.querySelector('#hotelAvailabilityRangeForm')?.addEventListener('submit', (event) => {
          event.preventDefault(); const fd = new FormData(event.currentTarget); const reason = String(fd.get('reason') || '');
          const mode = (name) => String(fd.get(name) || 'no_change');
          const booleanPatch = (name) => mode(name) === 'clear' ? [null, 'clear'] : [mode(name) === 'set_true', 'set'];
          const expiryPatch = (modeName, valueName) => {
            if (mode(modeName) === 'no_change') return { present: false, value: undefined };
            if (mode(modeName) === 'clear') return { present: true, value: null };
            const parsed = new Date(String(fd.get(valueName) || ''));
            if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) throw new Error(availabilityUiText('Expiry must be a valid future instant.'));
            return { present: true, value: parsed.toISOString() };
          };
          const intents = [];
          let inventoryExpiry; let restrictionExpiry;
          try { inventoryExpiry = expiryPatch('inventory_expiry_mode', 'inventory_expiry'); restrictionExpiry = expiryPatch('restriction_expiry_mode', 'restriction_expiry'); }
          catch (error) { toast(error.message, 'error'); return; }
          if (mode('sellable_units_mode') !== 'no_change' || mode('closed_mode') !== 'no_change' || inventoryExpiry.present) {
            const sellable = Number(fd.get('sellable_units'));
            if (mode('sellable_units_mode') === 'set' && (!Number.isInteger(sellable) || sellable < 0)) { toast(availabilityUiText('Sellable units must be a whole number.'), 'error'); return; }
            rooms.forEach((room) => enumerateCalendarDates(from, to).forEach((stayDate) => {
              const closed = booleanPatch('closed_mode');
              const payload = { room_type_id: room.id, stay_date: stayDate, reason };
              if (inventoryExpiry.present) payload.expires_at = inventoryExpiry.value;
              if (mode('sellable_units_mode') !== 'no_change') Object.assign(payload, { sellable_units: mode('sellable_units_mode') === 'clear' ? null : sellable, sellable_units_mode: mode('sellable_units_mode') === 'clear' ? 'clear' : 'set' });
              if (mode('closed_mode') !== 'no_change') Object.assign(payload, { closed: closed[1] === 'clear' ? null : closed[0], closed_mode: closed[1] });
              intents.push({ entity: 'daily_inventory', action: 'upsert', id: null, payload });
            }));
          }
          if (['rate_closed_mode', 'cta_mode', 'ctd_mode'].some((name) => mode(name) !== 'no_change') || restrictionExpiry.present) {
            const closed = booleanPatch('rate_closed_mode'); const cta = booleanPatch('cta_mode'); const ctd = booleanPatch('ctd_mode');
            rates.forEach((rate) => {
              const payload = { room_rate_id: rate.id, valid_from: from, valid_to: to, weekdays: [1, 2, 3, 4, 5, 6, 7], reason };
              if (restrictionExpiry.present) payload.availability_expires_at = restrictionExpiry.value;
              if (mode('rate_closed_mode') !== 'no_change') Object.assign(payload, { closed: closed[0], closed_mode: closed[1] });
              if (mode('cta_mode') !== 'no_change') Object.assign(payload, { closed_to_arrival: cta[0], closed_to_arrival_mode: cta[1] });
              if (mode('ctd_mode') !== 'no_change') Object.assign(payload, { closed_to_departure: ctd[0], closed_to_departure_mode: ctd[1] });
              intents.push({ entity: 'operational_override_range', action: 'expand', id: null, payload });
            });
          }
          if (!intents.length) { toast(availabilityUiText('Choose at least one structured change.'), 'error'); return; }
          closeModal({ restoreFocus: false }); void previewAvailabilityDraft(intents, availabilityUiText('Review changes'));
        });
      },
    });
  }

  async function openAvailabilityHoldRelease(holdId) {
    const viewportControl = state.calendar.data;
    const viewportHold = viewportControl.holds.find((hold) => hold.id === holdId && hold.status === 'active');
    if (!viewportHold?.active_commitment_from || !viewportHold.active_commitment_to) return;
    let control;
    try {
      control = await Repository.getAvailabilityControl(
        viewportControl.hotel_id, viewportHold.active_commitment_from, viewportHold.active_commitment_to,
      );
    } catch (error) {
      toast(error.userMessage || error.message, 'error');
      return;
    }
    const currentHold = control.holds.find((hold) => hold.id === holdId && hold.status === 'active');
    if (!currentHold) { toast(availabilityUiText('No active holds in this range.'), 'error'); return; }
    openAvailabilityReasonIntent('hold', 'release', holdId, 'Review hold release', {}, { control, restoreViewport: true });
  }

  function openAvailabilityUnitBlock(unitId, blockId = null) {
    const existing = blockId ? state.calendar.data.unit_calendar_blocks.find((row) => row.id === blockId) : null;
    const unit = state.calendar.data.units.find((row) => row.id === (existing?.unit_id || unitId));
    if (!unit) return;
    const id = existing?.id || Core.newUuid(); const range = activeCalendarRange();
    openModal({ title: availabilityUiText(existing ? 'Edit physical Unit block' : 'Review physical Unit block'), body: `<form id="hotelAvailabilityUnitBlockForm" class="hotel-workspace-form"><label class="admin-form-field"><span>${availabilityUiHtml('From')}</span><input name="from" type="date" value="${escapeAttr(existing?.from_date || range.start)}" required/></label><label class="admin-form-field"><span>${availabilityUiHtml('To')}</span><input name="to" type="date" value="${escapeAttr(existing?.to_date || range.end)}" required/></label><label class="admin-form-field"><span>${availabilityUiHtml('Expiry')}</span><select name="expiry_mode"><option value="no_change">${availabilityUiHtml('No change')}</option><option value="set">${availabilityUiHtml('Set')}</option><option value="clear">${availabilityUiHtml('Clear')}</option></select><input name="expiry" type="datetime-local"/></label><label class="admin-form-field"><span>${availabilityUiHtml('Reason')}</span><input name="reason" type="text" maxlength="500" required value="${escapeAttr(existing?.reason || '')}"/></label></form>`, footer: `<button class="btn-secondary" type="button" data-hotel-modal-close>${availabilityUiHtml('Cancel')}</button><button class="btn-primary" type="submit" form="hotelAvailabilityUnitBlockForm">${availabilityUiHtml('Review')}</button>`, onReady(overlay) { overlay.querySelector('form')?.addEventListener('submit', (event) => { event.preventDefault(); const fd = new FormData(event.currentTarget); const expiryMode = String(fd.get('expiry_mode')); let expiresAt = existing?.expires_at || null; if (expiryMode === 'clear') expiresAt = null; if (expiryMode === 'set') { const parsed = new Date(String(fd.get('expiry') || '')); if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) { toast(availabilityUiText('Expiry must be a valid future instant.'), 'error'); return; } expiresAt = parsed.toISOString(); } const intent = { entity: 'unit_calendar_block', action: existing ? 'update' : 'create', id, payload: { unit_id: unit.id, room_type_id: unit.room_type_id, from_date: String(fd.get('from')), to_date: String(fd.get('to')), blocked: true, reason: String(fd.get('reason') || ''), expires_at: expiresAt, is_active: true } }; closeModal({ restoreFocus: false }); void previewAvailabilityDraft([intent], availabilityUiText(existing ? 'Review physical Unit block update' : 'Review physical Unit block')); }); } });
  }

  function openAvailabilityReasonIntent(entity, action, id, title, payloadBase = {}, previewOptions = {}) {
    openModal({ title: availabilityUiText(title), body: `<form id="hotelAvailabilityReasonForm" class="hotel-workspace-form"><label class="admin-form-field"><span>${availabilityUiHtml('Reason')}</span><input name="reason" type="text" maxlength="500" required/></label></form>`, footer: `<button class="btn-secondary" type="button" data-hotel-modal-close>${availabilityUiHtml('Cancel')}</button><button class="btn-primary" type="submit" form="hotelAvailabilityReasonForm">${availabilityUiHtml('Review')}</button>`, onReady(overlay) { overlay.querySelector('form')?.addEventListener('submit', (event) => { event.preventDefault(); const reason = String(new FormData(event.currentTarget).get('reason') || ''); closeModal({ restoreFocus: false }); void previewAvailabilityDraft([{ entity, action, id, payload: { ...payloadBase, reason } }], availabilityUiText(title), previewOptions); }); } });
  }

  async function openAvailabilityBookingRelease(bookingId) {
    const viewportControl = state.calendar.data;
    const viewportRows = viewportControl.booking_allocations
      .filter((row) => row.booking_id === bookingId && row.status === 'active');
    const booking = viewportRows[0];
    if (!booking) return;
    const lastNight = new Date(`${booking.departure_date}T00:00:00Z`);
    lastNight.setUTCDate(lastNight.getUTCDate() - 1);
    const from = [booking.arrival_date, ...viewportRows.map((row) => row.active_commitment_from).filter(Boolean)].sort()[0];
    const to = [lastNight.toISOString().slice(0, 10), ...viewportRows.map((row) => row.active_commitment_to).filter(Boolean)].sort().slice(-1)[0];
    let control;
    try {
      control = await Repository.getAvailabilityControl(
        viewportControl.hotel_id, from, to,
      );
    } catch (error) {
      toast(error.userMessage || error.message, 'error');
      return;
    }
    const currentRows = control.booking_allocations
      .filter((row) => row.booking_id === bookingId && row.status === 'active');
    if (!currentRows.length) {
      toast(availabilityUiText('No active booking allocations.'), 'error');
      return;
    }
    openAvailabilityReasonIntent('booking_allocation', 'release', bookingId,
      'Review booking allocation release', { booking_id: bookingId }, { control, restoreViewport: true });
  }

  function openAvailabilityRateRule(ruleId, clear) {
    const rule = state.calendar.data.rate_rule_operational_restrictions.find((row) => row.id === ruleId);
    if (!rule) return;
    if (clear) { openAvailabilityReasonIntent('rate_rule_operational_restriction', 'clear', rule.id, 'Review shared Rate Rule restriction clear'); return; }
    openModal({ title: availabilityUiText('Edit shared Rate Rule availability fields'), body: `<form id="hotelAvailabilityRateRuleForm" class="hotel-workspace-form"><p>${escapeHtml(rule.valid_from)} → ${escapeHtml(rule.valid_to)}. ${availabilityUiHtml('Price, stay limits, dates, weekdays, priority and lifecycle are locked.')}</p><label class="admin-checkbox-field"><input name="cta" type="checkbox" ${rule.closed_to_arrival ? 'checked' : ''}/><span>${availabilityUiHtml('Closed to arrival')}</span></label><label class="admin-checkbox-field"><input name="ctd" type="checkbox" ${rule.closed_to_departure ? 'checked' : ''}/><span>${availabilityUiHtml('Closed to departure')}</span></label><label class="admin-form-field"><span>${availabilityUiHtml('Reason')}</span><input name="reason" type="text" maxlength="500" required/></label></form>`, footer: `<button class="btn-secondary" type="button" data-hotel-modal-close>${availabilityUiHtml('Cancel')}</button><button class="btn-primary" type="submit" form="hotelAvailabilityRateRuleForm">${availabilityUiHtml('Review')}</button>`, onReady(overlay) { overlay.querySelector('form')?.addEventListener('submit', (event) => { event.preventDefault(); const fd = new FormData(event.currentTarget); const intent = { entity: 'rate_rule_operational_restriction', action: 'update', id: rule.id, payload: { closed_to_arrival: fd.has('cta'), closed_to_departure: fd.has('ctd'), reason: String(fd.get('reason') || '') } }; closeModal({ restoreFocus: false }); void previewAvailabilityDraft([intent], availabilityUiText('Review shared Rate Rule availability update')); }); } });
  }

  async function openAvailabilityBookingMap(bookingId) {
    const viewportControl = state.calendar.data;
    const viewportBlocker = viewportControl.unmapped_booking_blockers.find((row) => row.booking_id === bookingId);
    if (!viewportBlocker) return;
    const viewportRows = viewportControl.booking_allocations
      .filter((row) => row.booking_id === bookingId && row.status === 'active');
    const lastNight = new Date(`${viewportBlocker.departure_date}T00:00:00Z`);
    lastNight.setUTCDate(lastNight.getUTCDate() - 1);
    const from = [viewportBlocker.arrival_date, ...viewportRows.map((row) => row.active_commitment_from).filter(Boolean)].sort()[0];
    const to = [lastNight.toISOString().slice(0, 10), ...viewportRows.map((row) => row.active_commitment_to).filter(Boolean)].sort().slice(-1)[0];
    let control;
    try {
      control = await Repository.getAvailabilityControl(viewportControl.hotel_id, from, to);
    } catch (error) {
      toast(error.userMessage || error.message, 'error');
      return;
    }
    const blocker = control.unmapped_booking_blockers.find((row) => row.booking_id === bookingId);
    if (!blocker) return;
    const allocationRow = () => `<fieldset class="hotel-availability-allocation-row"><legend>${availabilityUiHtml('Exact allocation')}</legend><label class="admin-form-field"><span>${availabilityUiHtml('Room Rate')}</span><select name="room_rate_id" required>${control.room_rates.map((rate) => `<option value="${escapeAttr(rate.id)}" data-room-type-id="${escapeAttr(rate.room_type_id)}">${escapeHtml(availabilityRateLabel(control, rate))}</option>`).join('')}</select></label><label class="admin-form-field"><span>${availabilityUiHtml('Units required')}</span><input name="units_required" type="number" min="1" max="100" value="1" required/></label><label class="admin-form-field"><span>${availabilityUiHtml('Physical guest counts')}</span><input name="allocated_guest_counts" placeholder="3, 2" required/></label><label class="admin-form-field"><span>${availabilityUiHtml('Pricing guest counts')}</span><input name="pricing_guest_counts" placeholder="2, 2" required/></label><label class="admin-form-field"><span>${availabilityUiHtml('Physical Units')}</span><select name="unit_ids" multiple>${control.units.filter((unit) => unit.status === 'active').map((unit) => `<option value="${escapeAttr(unit.id)}" data-room-type-id="${escapeAttr(unit.room_type_id)}">${escapeHtml(availabilityBusinessName(unit, unit.code))}</option>`).join('')}</select><small data-unit-guidance></small></label><button class="btn-secondary" type="button" data-remove-allocation>${availabilityUiHtml('Remove allocation')}</button></fieldset>`;
    const bindAllocationRows = (overlay) => {
      overlay.querySelectorAll('.hotel-availability-allocation-row').forEach((row) => {
        const rateSelect = row.querySelector('[name="room_rate_id"]');
        const unitSelect = row.querySelector('[name="unit_ids"]');
        const syncUnits = () => {
          const rate = control.room_rates.find((entry) => entry.id === rateSelect.value);
          const room = control.room_types.find((entry) => entry.id === rate?.room_type_id);
          [...unitSelect.options].forEach((option) => { const related = room?.inventory_mode === 'unitized' && option.dataset.roomTypeId === room.id; option.hidden = !related; option.disabled = !related; if (!related) option.selected = false; });
          unitSelect.disabled = room?.inventory_mode !== 'unitized';
          row.querySelector('[data-unit-guidance]').textContent = room?.inventory_mode === 'unitized' ? availabilityUiText('Select exact active Units for this Room.') : availabilityUiText('Pooled inventory uses no physical Unit IDs.');
        };
        rateSelect.onchange = syncUnits; syncUnits();
        row.querySelector('[data-remove-allocation]').onclick = () => row.remove();
      });
    };
    openModal({ title: availabilityUiText('Map exact booking allocation'), className: 'hotel-workspace-modal--wide', body: `<form id="hotelAvailabilityBookingMapForm" class="hotel-workspace-form"><p>${blocker.num_adults} ${availabilityUiHtml('adults')} · ${blocker.num_children} ${availabilityUiHtml('children')} · ${escapeHtml(blocker.arrival_date)} → ${escapeHtml(blocker.departure_date)}</p><div data-allocation-rows>${allocationRow()}</div><button class="btn-secondary" type="button" data-add-allocation>+ ${availabilityUiHtml('Allocation')}</button></form>`, footer: `<button class="btn-secondary" type="button" data-hotel-modal-close>${availabilityUiHtml('Cancel')}</button><button class="btn-primary" type="submit" form="hotelAvailabilityBookingMapForm">${availabilityUiHtml('Review')}</button>`, onReady(overlay) { const rows = overlay.querySelector('[data-allocation-rows]'); bindAllocationRows(overlay); overlay.querySelector('[data-add-allocation]')?.addEventListener('click', () => { rows.insertAdjacentHTML('beforeend', allocationRow()); bindAllocationRows(overlay); }); overlay.querySelector('form')?.addEventListener('submit', (event) => { event.preventDefault(); try { const allocations = [...rows.querySelectorAll('.hotel-availability-allocation-row')].map((row) => { const rate = control.room_rates.find((entry) => entry.id === row.querySelector('[name="room_rate_id"]').value); if (!rate) throw new Error(availabilityUiText('Choose an exact Room Rate.')); const counts = (name) => row.querySelector(`[name="${name}"]`).value.split(',').map((value) => Number(value.trim())); return { id: Core.newUuid(), room_type_id: rate.room_type_id, rate_plan_id: rate.rate_plan_id, room_rate_id: rate.id, unit_ids: [...row.querySelector('[name="unit_ids"]').selectedOptions].map((option) => option.value), units_required: Number(row.querySelector('[name="units_required"]').value), allocated_guest_counts: counts('allocated_guest_counts'), pricing_guest_counts: counts('pricing_guest_counts') }; }); const intent = { entity: 'booking_allocation', action: 'map', id: null, payload: { booking_id: blocker.booking_id, booking_updated_at: blocker.booking_updated_at, allocations } }; closeModal({ restoreFocus: false }); void previewAvailabilityDraft([intent], availabilityUiText('Review booking allocation'), { control, restoreViewport: true }); } catch (error) { toast(error.message, 'error'); } }); } });
  }

  function h3ExactId(existing) {
    return Core.normalizeUuid(existing?.id) || Core.newUuid();
  }

  function h3RoomName(room) {
    return Core.i18nText(room?.name_i18n, 'en', room?.code || 'Room Type');
  }

  function h3CommissionLabel(policy) {
    if (!policy) return 'Not configured';
    if (policy.commission_mode === 'percent_booking_total') return `${Number(policy.amount || 0)}% of booking total`;
    return `${formatMoney(policy.amount, policy.currency)} / allocated room / night`;
  }

  function sevenKamaresH3Template(configuration, options = {}) {
    const base = Core.normalizeH3Configuration(configuration);
    void options;
    const paymentCode = 'seven-kamares-request-confirmation';
    const payment = base.payment_policies.find((entry) => entry.code === paymentCode);
    const currentTerms = new Map(Core.asArray(payment?.terms).map((term) => [term.sequence, term]));
    const commissionCode = 'seven-kamares-platform-commission';
    const commission = base.commission_policies.find((entry) => entry.code === commissionCode);
    const manual = base.calendar_sources.find((entry) => entry.source_type === 'manual');
    const reviewedCurrency = base.property.currency || state.workspace.property.currency;
    if (!/^[A-Z]{3}$/.test(String(reviewedCurrency || ''))) {
      throw new Error('A reviewed property currency is required before preparing payment or commission terms.');
    }
    return Core.normalizeH3Configuration({
      ...base,
      // ADMIN-C is the sole pricing/allocation mutation plane. This older
      // setup template preserves those exact rows byte-for-byte.
      property: Core.clone(base.property),
      pricing_schedules: Core.clone(base.pricing_schedules),
      rate_plans: Core.clone(base.rate_plans),
      allocation_rules: Core.clone(base.allocation_rules),
      payment_policies: [{
        ...(payment || {}), id: h3ExactId(payment), hotel_id: base.hotel_id, code: paymentCode,
        name_i18n: { pl: 'Płatność po akceptacji partnera', en: 'Payment after partner acceptance', he: 'תשלום לאחר אישור השותף' },
        currency: reviewedCurrency,
        is_active: true, review_status: 'reviewed', version: payment?.version || 1,
        terms_fingerprint: payment?.terms_fingerprint || null,
        terms: [
          {
            ...(currentTerms.get(1) || {}), id: h3ExactId(currentTerms.get(1)), sequence: 1,
            due_event: 'after_partner_acceptance', amount_mode: 'percent_total', amount_value: 50,
            recipient: 'partner', payment_methods: ['bank_transfer'], instructions_i18n: {},
          },
          {
            ...(currentTerms.get(2) || {}), id: h3ExactId(currentTerms.get(2)), sequence: 2,
            due_event: 'on_arrival', amount_mode: 'remaining_balance', amount_value: null,
            recipient: 'partner', payment_methods: ['card', 'cash'], instructions_i18n: {},
          },
        ],
      }],
      commission_policies: [{
        ...(commission || {}), id: h3ExactId(commission), hotel_id: base.hotel_id, code: commissionCode,
        commission_mode: 'per_allocated_room_per_night', amount: 10,
        currency: reviewedCurrency,
        is_active: true, review_status: 'reviewed', version: commission?.version || 1,
      }],
      calendar_sources: [{
        ...(manual || {}), id: h3ExactId(manual), hotel_id: base.hotel_id, code: manual?.code || 'manual-primary',
        source_type: 'manual', room_type_id: null, external_reference: null,
        is_enabled: true, review_status: 'reviewed', priority: manual?.priority || 100,
        configuration: Core.asObject(manual?.configuration), version: manual?.version || 1,
      }, ...base.calendar_sources.filter((entry) => entry.source_type !== 'manual').map((entry) => ({ ...entry, is_enabled: false }))],
    });
  }

  function h3ConfigurationHasReviewedRows(configuration) {
    const normalized = Core.normalizeH3Configuration(configuration);
    return normalized.allocation_rules.length > 0 || normalized.payment_policies.length > 0
      || normalized.commission_policies.length > 0 || normalized.calendar_sources.length > 0;
  }

  function h3WorkingConfiguration(configuration, options = {}) {
    const normalized = Core.normalizeH3Configuration(configuration);
    const useTemplate = state.workspace.property.id === Core.SEVEN_ARCHES_PROPERTY_ID
      && (options.forceTemplate === true || !h3ConfigurationHasReviewedRows(normalized));
    return useTemplate ? sevenKamaresH3Template(normalized) : normalized;
  }

  function h3AllocationRuleEditorMarkup(rule) {
    const items = Core.asArray(rule.items).map((item) => {
      const room = state.workspace.room_types.find((candidate) => candidate.id === item.room_type_id);
      return `<li><strong>${escapeHtml(h3RoomName(room))}</strong><span>${Number(item.units_required)} unit${Number(item.units_required) === 1 ? '' : 's'} · physical ${escapeHtml(Core.asArray(item.allocated_guest_counts).join(' + ') || item.allocated_guest_count || 'customer choice')} · priced ${escapeHtml(Core.asArray(item.pricing_guest_counts).join(' + ') || item.pricing_guest_count || 'requested occupancy')}</span></li>`;
    });
    return `<article class="hotel-workspace-card hotel-h3-allocation-rule" data-h3-allocation-summary>
      <header><div><span class="hotel-workspace-eyebrow">${escapeHtml(rule.code)}</span><strong>${Number(rule.min_guest_count)}–${Number(rule.max_guest_count)} guests · ${escapeHtml(String(rule.allocation_mode).replaceAll('_', ' '))}</strong></div><span class="hotel-workspace-status hotel-workspace-status--${rule.is_active ? 'success' : 'warning'}">${rule.is_active ? 'ENABLED SHADOW' : 'INACTIVE'}</span></header>
      <ul>${items.join('') || '<li>No exact Room Type items</li>'}</ul>
    </article>`;
  }
  function h3PaymentTermMarkup(term) {
    const dueLabels = { at_booking: 'At booking', after_partner_acceptance: 'After partner acceptance', before_arrival: 'Before arrival', on_arrival: 'On arrival' };
    const amountLabels = { percent_total: 'Percent of total', flat: 'Flat amount', remaining_balance: 'Remaining balance' };
    return `<section class="hotel-h3-payment-term" data-h3-payment-term data-term-id="${escapeAttr(term.id)}">
      <header><strong>Payment step <span data-h3-term-number>${term.sequence}</span></strong><button class="btn-secondary hotel-danger-action" type="button" data-remove-h3-term>Remove</button></header>
      <div class="hotel-workspace-form-grid">
        <label class="admin-form-field"><span>When due</span><select data-h3-term-due>${Core.HOTEL_PAYMENT_DUE_EVENTS.map((value) => `<option value="${value}" ${term.due_event === value ? 'selected' : ''}>${escapeHtml(dueLabels[value])}</option>`).join('')}</select></label>
        <label class="admin-form-field"><span>Amount</span><select data-h3-term-mode>${Core.HOTEL_PAYMENT_AMOUNT_MODES.map((value) => `<option value="${value}" ${term.amount_mode === value ? 'selected' : ''}>${escapeHtml(amountLabels[value])}</option>`).join('')}</select></label>
        <label class="admin-form-field" data-h3-term-amount-field><span>Value</span><input data-h3-term-amount type="number" min="0" step="0.01" value="${escapeAttr(term.amount_value ?? '')}" /></label>
        <label class="admin-form-field"><span>Paid to</span><select data-h3-term-recipient>${Core.HOTEL_PAYMENT_RECIPIENTS.map((value) => `<option value="${value}" ${term.recipient === value ? 'selected' : ''}>${value === 'partner' ? 'Partner' : 'CyprusEye platform'}</option>`).join('')}</select></label>
      </div>
      <fieldset><legend>Accepted methods</legend><div class="hotel-h3-method-grid">${Core.HOTEL_PAYMENT_METHODS.map((method) => `<label class="admin-checkbox-field"><input data-h3-term-method type="checkbox" value="${method}" ${term.payment_methods.includes(method) ? 'checked' : ''} /><span>${escapeHtml(method.replaceAll('_', ' '))}</span></label>`).join('')}</div></fieldset>
      <fieldset><legend>Customer instructions</legend><div class="hotel-workspace-i18n-grid">${Core.LANGUAGES.map((language) => `<label class="admin-form-field"><span>${language.toUpperCase()}</span><textarea data-h3-term-instruction="${language}" rows="2" dir="${language === 'he' ? 'rtl' : 'ltr'}">${escapeHtml(Core.asObject(term.instructions_i18n)[language] || '')}</textarea></label>`).join('')}</div></fieldset>
    </section>`;
  }

  function bindH3DynamicEditor(form) {
    const renumberTerms = () => form.querySelectorAll('[data-h3-payment-term]').forEach((term, index) => {
      const label = term.querySelector('[data-h3-term-number]'); if (label) label.textContent = String(index + 1);
    });
    const updateTermMode = (term) => {
      const remaining = term.querySelector('[data-h3-term-mode]')?.value === 'remaining_balance';
      const field = term.querySelector('[data-h3-term-amount-field]');
      if (field) field.hidden = remaining;
    };
    form.querySelectorAll('[data-h3-payment-term]').forEach((term) => {
      if (term.dataset.h3Bound === '1') return;
      term.dataset.h3Bound = '1'; updateTermMode(term);
      term.querySelector('[data-h3-term-mode]')?.addEventListener('change', () => updateTermMode(term));
      term.querySelector('[data-remove-h3-term]')?.addEventListener('click', () => { term.remove(); renumberTerms(); });
    });
    renumberTerms();
  }

  function readH3ConfigurationForm(form, draft) {
    const next = Core.clone(draft);
    const persisted = Core.normalizeH3Configuration(state.h3Configuration);
    // ADMIN-C owns every pricing and allocation writer. The older H3.1 setup
    // editor preserves those exact persisted rows byte-for-byte and can only
    // update its remaining payment/commission/manual-source fields.
    next.property = Core.clone(persisted.property);
    next.pricing_schedules = Core.clone(persisted.pricing_schedules);
    next.rate_plans = Core.clone(persisted.rate_plans);
    next.allocation_rules = Core.clone(persisted.allocation_rules);
    const policyElement = form.querySelector('[data-h3-payment-policy]');
    const currentPolicy = next.payment_policies.find((entry) => entry.id === policyElement.dataset.policyId);
    const persistedPolicy = persisted.payment_policies.find((entry) => entry.id === policyElement.dataset.policyId);
    const terms = Array.from(policyElement.querySelectorAll('[data-h3-payment-term]')).map((term, index) => {
      const mode = term.querySelector('[data-h3-term-mode]').value;
      return {
        id: Core.normalizeUuid(term.dataset.termId) || Core.newUuid(), sequence: index + 1,
        due_event: term.querySelector('[data-h3-term-due]').value, amount_mode: mode,
        amount_value: mode === 'remaining_balance' ? null : Number(term.querySelector('[data-h3-term-amount]').value),
        recipient: term.querySelector('[data-h3-term-recipient]').value,
        payment_methods: Array.from(term.querySelectorAll('[data-h3-term-method]:checked')).map((input) => input.value),
        instructions_i18n: Core.normalizeI18n(Object.fromEntries(Core.LANGUAGES.map((language) => [language, term.querySelector(`[data-h3-term-instruction="${language}"]`)?.value]))),
      };
    });
    const reviewedPayment = {
      ...(currentPolicy || {}), id: Core.normalizeUuid(policyElement.dataset.policyId) || Core.newUuid(), hotel_id: next.hotel_id,
      code: policyElement.dataset.policyCode || 'request-confirmation-payment',
      name_i18n: readI18n(new FormData(form), 'h3_payment_policy_name'),
      currency: state.workspace.property.currency, is_active: form.elements.payment_policy_active.checked,
      review_status: form.elements.payment_policy_active.checked || persistedPolicy?.review_status === 'reviewed'
        ? 'reviewed' : 'requires_review', terms,
    };
    next.payment_policies = [reviewedPayment, ...next.payment_policies.filter((entry) => entry.id !== reviewedPayment.id)];
    const currentCommission = next.commission_policies.find((entry) => entry.is_active) || next.commission_policies[0];
    const persistedCommission = persisted.commission_policies.find((entry) => entry.id === currentCommission?.id);
    const reviewedCommission = {
      ...(currentCommission || {}), id: h3ExactId(currentCommission), hotel_id: next.hotel_id,
      code: currentCommission?.code || 'platform-commission', commission_mode: form.elements.commission_mode.value,
      amount: Number(form.elements.commission_amount.value), currency: state.workspace.property.currency,
      is_active: form.elements.commission_active.checked,
      review_status: form.elements.commission_active.checked || persistedCommission?.review_status === 'reviewed'
        ? 'reviewed' : 'requires_review',
    };
    next.commission_policies = [reviewedCommission, ...next.commission_policies.filter((entry) => entry.id !== reviewedCommission.id)];
    const manual = next.calendar_sources.find((entry) => entry.source_type === 'manual');
    next.calendar_sources = [{
      ...(manual || {}), id: h3ExactId(manual), hotel_id: next.hotel_id, code: manual?.code || 'manual-primary',
      source_type: 'manual', room_type_id: null, external_reference: null, is_enabled: true,
      review_status: 'reviewed', priority: manual?.priority || 100, configuration: Core.asObject(manual?.configuration),
    }, ...next.calendar_sources.filter((entry) => entry.source_type !== 'manual').map((entry) => ({ ...entry, is_enabled: false }))];
    return Core.normalizeH3Configuration(next);
  }

  async function refreshH3Configuration() {
    const hotelId = state.workspace.property.id;
    const [workspace, configuration] = await Promise.all([
      Repository.getWorkspace(hotelId), Repository.getH3Configuration(hotelId),
    ]);
    state.workspace = workspace; state.h3Configuration = configuration; state.h3ConfigurationError = null;
    return { workspace, configuration };
  }

  function h3ConflictError(conflicts) {
    const fields = conflicts.map((item) => item.field.replaceAll('_', ' ')).join(', ');
    const error = new Error(`The following booking setup changed after the editor opened: ${fields}.`);
    error.userMessage = `${error.message} Fresh values are shown; review them before preparing a new save.`;
    return error;
  }

  async function buildFreshH3Review(original, target) {
    const { workspace, configuration: fresh } = await refreshH3Configuration();
    const reconciliation = Core.reconcileH3Configuration(original, fresh, target);
    if (!reconciliation.safe) throw h3ConflictError(reconciliation.conflicts);
    const plan = Core.buildH3ConfigurationPlan(fresh, target, workspace);
    const sevenKamaresPrerequisite = workspace.property.id === Core.SEVEN_ARCHES_PROPERTY_ID
      ? ` Future customer pricing will sum the exact allocated Room Rates using the room_occupancy schedule; the inactive property_booking_party schedule is legacy preview only and never customer pricing. This generic plan cannot promote or change the legacy pricing-occupancy mapping; only the dedicated 70-case pricing Review may do that. Separately review ${Core.SEVEN_ARCHES_CHECK_IN_FROM} check-in and ${Core.SEVEN_ARCHES_CHECK_OUT_UNTIL} check-out in Overview; add real partner bank-transfer instructions before operational readiness. Those prerequisites are not part of this plan.`
      : '';
    return {
      title: 'Review Hotel booking setup', entity: 'h3_booking_configuration',
      before: Core.h3BusinessState(fresh), after: Core.h3BusinessState(target),
      contextMessage: `One atomic, version-checked plan updates only this exact property's H3.1 Admin configuration. Architecture remains ${workspace.property.architecture_version}; all Hotels V2 flags and current public booking remain unchanged.${sevenKamaresPrerequisite}`,
      diagnostics: [{ label: 'Property ID', value: workspace.property.id }],
      onConfirm: async () => {
        await Repository.applyH3ConfigurationPlan(plan);
        const saved = await refreshH3Configuration();
        return { workspace: saved.workspace, configuration: saved.configuration };
      },
      onStaleReview: async () => ({
        ...(await buildFreshH3Review(fresh, target)),
        reReviewMessage: 'The stale booking setup save was stopped. Fresh exact versions are ready for explicit Review; nothing was retried automatically.',
      }),
      successMessage: 'Reviewed Hotel booking setup saved in shadow mode.',
    };
  }

  function openH3ConfigurationEditor(options = {}) {
    const original = Core.normalizeH3Configuration(state.h3Configuration);
    const draft = h3WorkingConfiguration(original, options);
    const proposedTemplate = state.workspace.property.id === Core.SEVEN_ARCHES_PROPERTY_ID
      && (options.forceTemplate === true || !h3ConfigurationHasReviewedRows(original));
    const isSevenKamares = state.workspace.property.id === Core.SEVEN_ARCHES_PROPERTY_ID;
    const pricingPromotionReviewed = state.pricingPromotionPreview?.promotion?.status === 'reviewed';
    const currentCheckIn = String(state.workspace.property.check_in_from || 'Not configured').slice(0, 5);
    const currentCheckOut = String(state.workspace.property.check_out_until || 'Not configured').slice(0, 5);
    const payment = draft.payment_policies.find((entry) => entry.is_active) || draft.payment_policies[0] || {
      id: Core.newUuid(), code: 'request-confirmation-payment', name_i18n: { en: 'Reviewed payment terms' },
      is_active: false, terms: [{
        id: Core.newUuid(), sequence: 1, due_event: 'after_partner_acceptance', amount_mode: 'percent_total',
        amount_value: 50, recipient: 'partner', payment_methods: ['bank_transfer'], instructions_i18n: {},
      }],
    };
    const commission = draft.commission_policies.find((entry) => entry.is_active) || draft.commission_policies[0] || { amount: 0, is_active: false };
    openModal({
      title: 'Configure booking setup',
      className: 'hotel-workspace-modal--wide hotel-h3-configuration-modal',
      body: `<form id="hotelH3ConfigurationForm" class="hotel-workspace-form">
        ${proposedTemplate ? `<section class="hotel-h3-template-banner"><span class="hotel-workspace-eyebrow">Reviewed 7 Kamares template</span><h4>Proposed only · no automatic write</h4><p>2-night minimum; one guest billed at the 2-person tier; choice for 1–4 guests; exact apartment bundles for 5–8; taxes and cleaning included; 50% after acceptance; balance on arrival; €10 commission per allocated apartment per night; manual Calendar.</p><p><strong>Pricing occupancy:</strong> ${pricingPromotionReviewed ? 'the exact reviewed mapping is preserved.' : 'left pending here. Only the dedicated 70-case legacy pricing Review may write it.'}</p><p><strong>Separate readiness step:</strong> Review ${Core.SEVEN_ARCHES_CHECK_IN_FROM} check-in and ${Core.SEVEN_ARCHES_CHECK_OUT_UNTIL} check-out in Overview. Add confirmed partner bank-transfer instructions below; the template does not invent account details.</p></section>` : ''}
        <section class="hotel-h3-editor-section"><header><div><span class="hotel-workspace-eyebrow">Stay rules</span><h4>Minimums and inclusions</h4></div></header>
          ${isSevenKamares ? '<p class="hotel-workspace-safety-note"><strong>Pricing provenance:</strong> Future customer pricing is the sum of exact allocated Room Rates using the room_occupancy schedule. The inactive 63-tier property_booking_party schedule remains a legacy parity preview only and is never customer pricing.</p>' : ''}
          <div class="hotel-workspace-form-grid">
            <label class="admin-form-field"><span>Minimum stay (nights) · read only here</span><input name="minimum_stay_nights" type="number" value="${draft.property.minimum_stay_nights ?? ''}" disabled /><small>Manage property stay bounds in Overview and pricing overrides in Rates & Pricing.</small></label>
            <div class="hotel-h3-overview-link"><span>${isSevenKamares ? '7 Kamares arrival and departure' : 'Arrival and departure'}</span><strong>Current: ${escapeHtml(currentCheckIn)} → ${escapeHtml(currentCheckOut)}</strong>${isSevenKamares ? `<small>Required for H3 readiness: check-in ${Core.SEVEN_ARCHES_CHECK_IN_FROM} · check-out ${Core.SEVEN_ARCHES_CHECK_OUT_UNTIL}. Saved separately with Review in Overview.</small>` : ''}<button class="btn-secondary" type="button" data-h3-open-overview>${isSevenKamares ? 'Review times in Overview' : 'Manage in Overview'}</button></div>
          </div>
          <div class="hotel-h3-config-list">${draft.pricing_schedules.map((schedule) => `<div class="admin-form-field"><span>Minimum billable occupancy · ${escapeHtml(schedule.name || schedule.code || 'Pricing schedule')}</span><strong>${Number(schedule.minimum_billable_occupancy ?? 1)}</strong><small>${schedule.application_scope === 'property_booking_party' ? 'Legacy property-party parity preview only; never customer pricing.' : 'Edit this schedule only in Rates & Pricing.'}</small></div>`).join('') || '<p class="hotel-property-card__blocker">No pricing schedule is configured.</p>'}</div>
          <div class="hotel-h3-config-list">${draft.rate_plans.map((plan) => {
            const preserved = plan.price_inclusions.filter((value) => !Core.HOTEL_PRICE_INCLUSIONS.includes(value));
            return `<section class="hotel-workspace-card"><strong>${escapeHtml(Core.i18nText(plan.name_i18n, 'en', plan.code || 'Rate Plan'))}</strong><p>${escapeHtml(plan.price_inclusions.join(' · ') || 'No inclusions configured')}</p>${preserved.length ? `<small>Preserved custom inclusions: ${escapeHtml(preserved.join(', '))}</small>` : ''}</section>`;
          }).join('')}</div>
          <button class="btn-primary" type="button" data-h3-open-pricing>Open Rates & Pricing</button>
        </section>
        <section class="hotel-h3-editor-section"><header><div><span class="hotel-workspace-eyebrow">Guest → Room Type · read only here</span><h4>Allocation rules</h4></div></header><p>Physical and pricing occupancy are shown here for context. All allocation edits now use the dedicated Rates & Pricing Review.</p>${isSevenKamares ? `<p class="hotel-workspace-safety-note"><strong>Pricing occupancy is ${pricingPromotionReviewed ? 'reviewed and locked' : 'pending and locked'}.</strong> The accepted H3.1P graph remains unchanged.</p>` : ''}<div data-h3-allocation-rules inert aria-disabled="true">${draft.allocation_rules.filter((rule) => rule.review_status !== 'disabled').map(h3AllocationRuleEditorMarkup).join('')}</div><button class="btn-primary" type="button" data-h3-open-pricing>Open Rates & Pricing</button></section>
        <section class="hotel-h3-editor-section" data-h3-payment-policy data-policy-id="${escapeAttr(payment.id)}" data-policy-code="${escapeAttr(payment.code)}"><header><div><span class="hotel-workspace-eyebrow">Customer payment</span><h4>Reviewed payment terms</h4></div><button class="btn-secondary" type="button" data-add-h3-term>+ Payment step</button></header>
          ${i18nFields('h3_payment_policy_name', 'Policy label', payment.name_i18n)}<label class="admin-checkbox-field"><input name="payment_policy_active" type="checkbox" ${payment.is_active ? 'checked' : ''} /><span>Use these terms in future shadow quotes</span></label><div data-h3-payment-terms>${payment.terms.map(h3PaymentTermMarkup).join('')}</div>
          <p class="hotel-workspace-safety-note">These terms do not collect money, accept a booking, change central Deposit Settings or create a payout.</p>
        </section>
        <section class="hotel-h3-editor-section"><header><div><span class="hotel-workspace-eyebrow">CyprusEye commission</span><h4>Separate commercial rule</h4></div></header><div class="hotel-workspace-form-grid"><label class="admin-form-field"><span>Calculation</span><select name="commission_mode"><option value="per_allocated_room_per_night" ${commission.commission_mode !== 'percent_booking_total' ? 'selected' : ''}>Amount per allocated room / night</option><option value="percent_booking_total" ${commission.commission_mode === 'percent_booking_total' ? 'selected' : ''}>Percent of booking total</option></select></label><label class="admin-form-field"><span>Amount or percent</span><input name="commission_amount" type="number" min="0" step="0.01" value="${escapeAttr(commission.amount ?? 0)}" required /></label><label class="admin-checkbox-field"><input name="commission_active" type="checkbox" ${commission.is_active ? 'checked' : ''} /><span>Commission reviewed for shadow calculations</span></label></div><p>Commission remains separate from the customer total, payment due and partner payout.</p></section>
        <section class="hotel-h3-editor-section"><header><div><span class="hotel-workspace-eyebrow">Availability adapter</span><h4>Manual Calendar source</h4></div><span class="hotel-workspace-status hotel-workspace-status--success">MANUAL</span></header><div class="hotel-h3-provider-grid">${Core.HOTEL_CALENDAR_SOURCES.map((source) => `<div class="${source === 'manual' ? 'is-enabled' : ''}"><strong>${escapeHtml(source.replaceAll('_', ' '))}</strong><small>${source === 'manual' ? 'Enabled for H3.1 shadow configuration' : 'Future provider · disabled'}</small></div>`).join('')}</div></section>
        <div class="hotel-workspace-locked-fields"><div><span>Architecture</span><strong>${escapeHtml(state.workspace.property.architecture_version)}</strong><small>Not included in this save.</small></div><div><span>Public: no change</span><strong>Legacy stays authoritative</strong><small>No public runtime reads this plan.</small></div><div><span>Hotels V2 flags</span><strong>OFF required</strong><small>Not included in this save.</small></div></div>
      </form>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="hotelH3ConfigurationForm">Review booking setup</button>',
      onReady(overlay) {
        const form = overlay.querySelector('#hotelH3ConfigurationForm');
        bindH3DynamicEditor(form);
        const commissionMode = form.elements.commission_mode;
        const commissionAmount = form.elements.commission_amount;
        const updateCommissionAmount = () => {
          if (commissionMode.value === 'percent_booking_total') commissionAmount.setAttribute('max', '100');
          else commissionAmount.removeAttribute('max');
        };
        commissionMode.addEventListener('change', updateCommissionAmount);
        updateCommissionAmount();
        form.querySelector('[data-h3-open-overview]')?.addEventListener('click', () => {
          closeModal({ restoreFocus: false }); state.activeTab = 'overview'; renderWorkspace();
        });
        form.querySelectorAll('[data-h3-open-pricing]').forEach((button) => button.addEventListener('click', () => {
          closeModal({ restoreFocus: false }); state.activeTab = 'pricing'; renderWorkspace();
        }));
        form.querySelector('[data-add-h3-term]')?.addEventListener('click', () => {
          const sequence = form.querySelectorAll('[data-h3-payment-term]').length + 1;
          const holder = document.createElement('div'); holder.innerHTML = h3PaymentTermMarkup({ id: Core.newUuid(), sequence, due_event: 'after_partner_acceptance', amount_mode: 'percent_total', amount_value: 50, recipient: 'partner', payment_methods: ['bank_transfer'], instructions_i18n: {} });
          form.querySelector('[data-h3-payment-terms]').append(holder.firstElementChild); bindH3DynamicEditor(form);
        });
        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          const submit = overlay.querySelector('[type="submit"]'); submit.disabled = true; submit.textContent = 'Refreshing exact values…';
          try {
            const target = readH3ConfigurationForm(form, draft);
            Core.validateH3Configuration(target, state.workspace);
            closeModal({ restoreFocus: false });
            await openReview(await buildFreshH3Review(original, target));
          } catch (error) {
            submit.disabled = false; submit.textContent = 'Review booking setup';
            toast(error?.userMessage || error?.message || 'Booking setup could not be prepared for Review.', 'error');
          }
        });
      },
    });
  }

  function renderH3Readiness(readiness) {
    return `<section class="hotel-workspace-card hotel-h3-readiness"><div class="hotel-readiness-card__header"><div><span class="hotel-workspace-eyebrow">H3 shadow readiness</span><h4>${escapeHtml(readiness.state.replaceAll('_', ' '))}</h4></div><span class="hotel-workspace-status hotel-workspace-status--${readiness.blockers.length ? 'danger' : 'success'}">${readiness.blockers.length ? `${readiness.blockers.length} blocker${readiness.blockers.length === 1 ? '' : 's'}` : 'STRUCTURALLY READY'}</span></div>${readiness.blockers.length ? `<ul class="hotel-readiness-list hotel-readiness-list--blockers">${readiness.blockers.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` : '<p class="hotel-readiness-success">Structurally ready for shadow quote/booking implementation.</p>'}${readiness.warnings.length ? `<ul class="hotel-readiness-list">${readiness.warnings.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` : ''}<small>Readiness never activates Rooms V2 or accepts a partner booking.</small></section>`;
  }

  function renderBookingSetupPanel(panel) {
    if (!state.h3Configuration) {
      const error = state.h3ConfigurationError;
      panel.innerHTML = `${workspacePanelHeader('Booking setup', 'Stay, allocation, payment and commission configuration for future shadow request-confirmation flows.')}<section class="hotel-workspace-card hotel-placeholder-card"><span class="hotel-workspace-eyebrow">H3.1 foundation unavailable</span><h4>Booking setup is fail-closed</h4><p>${escapeHtml(error?.isFoundationMissing ? 'Apply the approved H3.1 SQL foundation before enabling this editor.' : (error?.message || 'Configuration could not be loaded.'))}</p><button class="btn-secondary" type="button" data-retry-h3-config>Retry secure configuration load</button></section>`;
      panel.querySelector('[data-retry-h3-config]')?.addEventListener('click', async () => { try { await refreshH3Configuration(); renderWorkspace(); } catch (loadError) { toast(loadError.message, 'error'); } });
      return;
    }
    const configuration = Core.normalizeH3Configuration(state.h3Configuration);
    const roomsV2Authoritative = state.workspace.property.architecture_version === 'rooms_v2';
    const readiness = roomsV2Authoritative
      ? null
      : Core.deriveH3Readiness(configuration, state.workspace);
    const activeRules = configuration.allocation_rules.filter((rule) => rule.is_active);
    const payment = configuration.payment_policies.find((entry) => entry.is_active);
    const commission = configuration.commission_policies.find((entry) => entry.is_active);
    const manual = configuration.calendar_sources.find((entry) => entry.source_type === 'manual' && entry.is_enabled);
    const publishedPilot = isPublishedPilot(state.workspace.property);
    const templateReady = !roomsV2Authoritative && state.workspace.property.id === Core.SEVEN_ARCHES_PROPERTY_ID && !h3ConfigurationHasReviewedRows(configuration);
    const setupActions = `<div class="hotel-workspace-panel-actions">${!roomsV2Authoritative && state.workspace.property.id === Core.SEVEN_ARCHES_PROPERTY_ID ? '<button class="btn-secondary" type="button" data-apply-seven-kamares-h3-template>Review 7 Kamares template</button>' : ''}<button class="btn-primary" type="button" data-edit-h3-configuration>Configure & Review</button></div>`;
    panel.innerHTML = `${workspacePanelHeader('Booking setup', 'Review exact stay rules, room allocation, customer payment terms, commission and availability source.', setupActions)}
      ${publishedPilot ? renderPublishedRuntimeCard() : pricingPromotionCardMarkup()}
      ${templateReady ? `<section class="hotel-h3-template-banner"><span class="hotel-workspace-eyebrow">7 Kamares reviewed business template</span><h4>Ready to prepare — not saved</h4><p>The editor prefills the approved 1–8 guest allocation, 2-night stay, minimum 2-person billing, inclusions, payment, commission and manual Calendar. Admin must inspect Review and explicitly Save.</p><p>Operational readiness also requires separately reviewed ${Core.SEVEN_ARCHES_CHECK_IN_FROM} check-in, ${Core.SEVEN_ARCHES_CHECK_OUT_UNTIL} check-out and confirmed partner bank-transfer instructions.</p></section>` : ''}
      <div class="hotel-h3-dashboard">
        <section class="hotel-workspace-card"><span class="hotel-workspace-eyebrow">Stay & price basis</span><h4>${configuration.property.minimum_stay_nights || '—'} night minimum</h4><dl><div><dt>Pricing schedules</dt><dd>${configuration.pricing_schedules.length}</dd></div><div><dt>Minimum billable guests</dt><dd>${configuration.pricing_schedules.map((entry) => entry.minimum_billable_occupancy || '—').join(', ') || 'Not configured'}</dd></div><div><dt>Rate inclusions</dt><dd>${Array.from(new Set(configuration.rate_plans.flatMap((entry) => entry.price_inclusions))).join(', ') || 'Not reviewed'}</dd></div></dl>${state.workspace.property.id === Core.SEVEN_ARCHES_PROPERTY_ID ? `<p><strong>${roomsV2Authoritative ? 'Current price' : 'Future price'}:</strong> sum of exact allocated Room Rates · room_occupancy schedule. The 63-tier property_booking_party schedule remains legacy preview only.</p>` : ''}</section>
        <section class="hotel-workspace-card"><span class="hotel-workspace-eyebrow">Guest allocation</span><h4>${activeRules.length} active rule${activeRules.length === 1 ? '' : 's'}</h4>${activeRules.length ? `<ul class="hotel-simple-list">${activeRules.map((rule) => `<li><span>${rule.min_guest_count}${rule.max_guest_count === rule.min_guest_count ? '' : `–${rule.max_guest_count}`} guests</span><strong>${rule.allocation_mode === 'customer_choice' ? 'Customer choice' : 'Exact bundle'}</strong></li>`).join('')}</ul>` : '<p>No reviewed allocation rules.</p>'}</section>
        <section class="hotel-workspace-card" data-booking-stored-terms><span class="hotel-workspace-eyebrow">${publishedPilot ? 'Stored commercial terms · reference' : 'Payment terms'}</span><h4>${payment ? `${payment.terms.length} reviewed step${payment.terms.length === 1 ? '' : 's'}` : 'Not configured'}</h4>${payment ? `<ul class="hotel-simple-list">${payment.terms.map((term) => `<li><span>${escapeHtml(term.due_event.replaceAll('_', ' '))}</span><strong>${term.amount_mode === 'remaining_balance' ? 'Remaining balance' : term.amount_mode === 'percent_total' ? `${term.amount_value}%` : formatMoney(term.amount_value, payment.currency)}</strong></li>`).join('')}</ul>` : '<p>Customer payment and partner settlement remain separate.</p>'}</section>
        <section class="hotel-workspace-card"><span class="hotel-workspace-eyebrow">Platform commission</span><h4>${escapeHtml(h3CommissionLabel(commission))}</h4><p>Calculated separately from customer payment due and partner payout.</p></section>
        <section class="hotel-workspace-card"><span class="hotel-workspace-eyebrow">Availability source</span><h4>${manual ? 'Manual Calendar' : 'Not configured'}</h4><p>${isPublishedPilot(state.workspace.property) ? 'External calendar sources can be configured in Distribution & Sync. Automatic booking needs verified coverage for the requested dates.' : 'External calendars require a reviewed source and activation.'}</p></section>
        ${readiness
          ? renderH3Readiness(readiness)
          : `<section class="hotel-workspace-card hotel-h3-readiness">
              <div class="hotel-readiness-card__header">
                <div><span class="hotel-workspace-eyebrow">Rooms V2 active</span><h4>Post-conversion configuration</h4></div>
                <span class="hotel-workspace-status hotel-workspace-status--success">ACTIVE</span>
              </div>
              <p>Pre-activation H3 shadow readiness no longer applies to this converted property.</p>
            </section>`}
      </div>
      ${roomsV2Authoritative
        ? `<section class="hotel-workspace-card hotel-workspace-safety-note"><strong>Rooms V2 authoritative</strong><p>Architecture is ${escapeHtml(state.workspace.property.architecture_version)}. The old H3 shadow activation gate is retired for this converted property. Configuration changes still require their normal Review and Save flow.</p></section>`
        : `<section class="hotel-workspace-card hotel-workspace-safety-note"><strong>Shadow/request-confirmation only</strong><p>Architecture is ${escapeHtml(state.workspace.property.architecture_version)}. Public Hotels V2 flags stay OFF. This cannot publish, change legacy prices, create a booking, collect payment or accept for a partner.</p></section>`}`;
    if (publishedPilot) {
      const stored = panel.querySelector('[data-booking-stored-terms]');
      if (stored) {
        const details = document.createElement('details');
        details.className = 'hotel-workspace-card';
        const summary = document.createElement('summary');
        summary.textContent = 'Stored payment policy (reference only)';
        stored.before(details);
        details.append(summary, stored);
      }
    }
    panel.querySelector('[data-edit-h3-configuration]')?.addEventListener('click', () => openH3ConfigurationEditor());
    panel.querySelector('[data-apply-seven-kamares-h3-template]')?.addEventListener('click', () => openH3ConfigurationEditor({ forceTemplate: true }));
    panel.querySelector('[data-review-seven-kamares-pricing]')?.addEventListener('click', openLegacyPricingPromotionPreparation);
  }

  function bindPublishedHistoryRefresh(panel) {
    panel.querySelector('[data-refresh-published-history]')?.addEventListener('click', async (event) => {
      const button = event.currentTarget;
      const workspace = state.workspace;
      const hotelId = workspace?.property?.id;
      if (!isPublishedPilot(workspace?.property) || button.disabled) return;
      button.disabled = true;
      button.textContent = 'Refreshing…';
      try {
        const next = await Repository.getBookingsPaymentsPresentation(hotelId, { publishedRoomsV2: true, limit: state.historyLimit || 100 });
        if (state.workspace !== workspace) return;
        state.presentation = next;
        state.presentationError = null;
      } catch (error) {
        if (state.workspace !== workspace) return;
        state.presentation = null;
        state.presentationError = error;
      }
      if (state.workspace === workspace && ['bookings','payments'].includes(state.activeTab)) renderActivePanel();
    });
  }

  function publishedHistoryAction() {
    return isPublishedPilot(state.workspace?.property) ? '<button class="btn-secondary" type="button" data-refresh-published-history>Refresh history</button>' : '';
  }

  function renderBookingsPanel(panel) {
    const presentation = state.presentation;
    const legacyBookingActions = state.workspace?.property?.architecture_version === 'legacy';
    if (!presentation?.capabilities.bookings_visible) {
      const exactUpcoming = Number.isInteger(state.workspace?.counts?.upcoming_bookings)
        ? `<section class="hotel-workspace-card"><span class="hotel-workspace-eyebrow">${escapeHtml(workspacePresentationText('upcoming'))}</span><h4>${escapeHtml(state.workspace.counts.upcoming_bookings)}</h4></section>`
        : '';
      panel.innerHTML = `${workspacePanelHeader(workspacePresentationText('bookingsTitle'), workspacePresentationText('bookingsDescription'), publishedHistoryAction())}
        ${exactUpcoming}<section class="hotel-workspace-card hotel-placeholder-card"><p>${escapeHtml(state.presentationError?.message || workspacePresentationText('bookingUnavailable'))}</p></section>
        ${legacyBookingActions ? `<button class="btn-primary" type="button" data-open-current-hotel-bookings>${escapeHtml(workspacePresentationText('openBookings'))}</button>` : ''}`;
      panel.querySelector('[data-open-current-hotel-bookings]')?.addEventListener('click', () => {
        closeWorkspace();
        document.querySelector('.hotels-tab-button[data-tab="bookings"]')?.click?.();
      });
      bindCancellationV1(panel);
      bindPublishedHistoryRefresh(panel);
      return;
    }
    panel.innerHTML = `${workspacePanelHeader(workspacePresentationText('bookingsTitle'), workspacePresentationText('bookingsDescription'), publishedHistoryAction())}
      <div class="hotel-workspace-summary-grid hotel-workspace-booking-summary">
        <section class="hotel-workspace-card"><span class="hotel-workspace-eyebrow">${escapeHtml(isPublishedPilot(state.workspace.property) ? 'Total bookings' : workspacePresentationText('visibleBookings'))}</span><h4>${adminPresentationCount(presentation.summary.total_bookings)}</h4></section>
        <section class="hotel-workspace-card"><span class="hotel-workspace-eyebrow">${escapeHtml(workspacePresentationText('upcoming'))}</span><h4>${adminPresentationCount(presentation.summary.upcoming_bookings)}</h4></section>
        <section class="hotel-workspace-card"><span class="hotel-workspace-eyebrow">${escapeHtml(isPublishedPilot(state.workspace.property) ? 'Current / last 30 days' : workspacePresentationText('recent'))}</span><h4>${adminPresentationCount(presentation.summary.current_recent_bookings)}</h4></section>
      </div>
      ${isPublishedPilot(state.workspace.property) ? '<p class="hotel-workspace-intro">Latest ' + (state.historyLimit || 100) + ' bookings, including historical and cancelled stays. Summary counts cover the entire property. Room allocation shows recorded, unreleased allocations only.</p>' : ''}
      <div class="hotel-workspace-presentation-grid">${presentation.bookings.length ? presentation.bookings.map((booking) => adminBookingPresentationCard(booking, false)).join('') : `<section class="hotel-workspace-card"><p>${escapeHtml(workspacePresentationText('noBookings'))}</p></section>`}</div>
      ${legacyBookingActions && presentation.capabilities.full_booking_management ? `<button class="btn-primary" type="button" data-open-current-hotel-bookings>${escapeHtml(workspacePresentationText('openBookings'))}</button>` : ''}`;
    panel.querySelector('[data-open-current-hotel-bookings]')?.addEventListener('click', () => {
      closeWorkspace();
      document.querySelector('.hotels-tab-button[data-tab="bookings"]')?.click?.();
    });
    bindCancellationV1(panel);
    bindPublishedHistoryRefresh(panel);
  }

  function adminPresentationMoney(value, currency) {
    return typeof value === 'number' && Number.isFinite(value)
      ? formatMoney(value, currency)
      : workspacePresentationText('unavailable');
  }

  function adminPresentationCount(value) {
    return Number.isInteger(value) && value >= 0
      ? String(value)
      : escapeHtml(workspacePresentationText('unavailable'));
  }

  function adminPresentationStatus(value, kind = 'booking') {
    if (typeof value !== 'string' || !value.trim()) return workspacePresentationText('unavailable');
    const normalized = value.trim().toLowerCase();
    const booking = {
      confirmed: 'bookingConfirmed', pending: 'bookingPending', cancelled: 'bookingCancelled',
      canceled: 'bookingCancelled', completed: 'bookingCompleted',
    };
    const payment = {
      paid: 'paymentPaid', partially_paid: 'paymentPartiallyPaid', unpaid: 'paymentUnpaid', pending: 'paymentPending',
      recorded_online_payment: 'Recorded online payment', no_verified_online_amount: 'No verified online amount', payment_review_required: 'Payment review required',
    };
    return workspacePresentationText((kind === 'payment' ? payment : booking)[normalized] || normalized.replaceAll('_', ' '));
  }

  function adminAllocationMarkup(booking) {
    if (!Core.asArray(booking.allocation).length) return escapeHtml(workspacePresentationText('unavailable'));
    return `<ul class="hotel-workspace-allocation-list">${booking.allocation.map((entry) => `<li>${escapeHtml(Core.i18nText(entry.room_name_i18n, pricingUiLanguage(), 'Room'))}${entry.units > 1 ? ` × ${entry.units}` : ''}</li>`).join('')}</ul>`;
  }

  function adminBookingPresentationCard(booking, includePayment) {
    const payment = booking.payment;
    const publishedHistory = isPublishedPilot(state.workspace?.property);
    // The history contract uses the native order UUID when one exists, otherwise the booking UUID.
    const nativeOrder = publishedHistory && Core.normalizeUuid(booking.reference) === booking.reference && booking.reference !== booking.booking_id;
    const reviewCancellation = !includePayment && nativeOrder && booking.status === 'confirmed';
    return `<article class="hotel-workspace-card hotel-workspace-booking-card" data-booking-id="${escapeAttr(booking.booking_id)}">
      <header><div><span class="hotel-workspace-eyebrow">${escapeHtml(booking.reference || workspacePresentationText('visibleBookings'))}</span><h4>${escapeHtml(workspacePresentationText('stay'))}: ${escapeHtml(booking.arrival_date)} – ${escapeHtml(booking.departure_date)}</h4></div><span class="hotel-workspace-status hotel-workspace-status--${statusTone(booking.status)}">${escapeHtml(adminPresentationStatus(booking.status))}</span></header>
      <dl><div><dt>${escapeHtml(workspacePresentationText('guests'))}</dt><dd>${booking.guest_count == null ? escapeHtml(workspacePresentationText('unavailable')) : escapeHtml(booking.guest_count)}</dd></div><div><dt>${escapeHtml(workspacePresentationText('allocation'))}</dt><dd>${adminAllocationMarkup(booking)}</dd></div><div><dt>${escapeHtml(workspacePresentationText('customerPays'))}</dt><dd>${escapeHtml(adminPresentationMoney(booking.customer_total, booking.currency))}</dd></div>${includePayment ? `<div><dt>${escapeHtml(workspacePresentationText('paymentState'))}</dt><dd>${escapeHtml(adminPresentationStatus(payment?.state, 'payment'))}</dd></div><div><dt>${escapeHtml(publishedHistory ? 'Recorded online amount' : workspacePresentationText('paid'))}</dt><dd>${escapeHtml(adminPresentationMoney(payment?.paid, payment?.currency || booking.currency))}</dd></div><div><dt>${escapeHtml(publishedHistory ? 'Verified outstanding balance' : workspacePresentationText('remaining'))}</dt><dd>${escapeHtml(adminPresentationMoney(payment?.remaining, payment?.currency || booking.currency))}</dd></div><div><dt>${escapeHtml(publishedHistory ? 'Quoted commission' : workspacePresentationText('commission'))}</dt><dd>${escapeHtml(adminPresentationMoney(payment?.cypruseye_commission, payment?.currency || booking.currency))}</dd></div><div><dt>${escapeHtml(publishedHistory ? 'Quoted partner share' : workspacePresentationText('partnerReceives'))}</dt><dd>${escapeHtml(adminPresentationMoney(payment?.partner_net, payment?.currency || booking.currency))}</dd></div>` : ''}</dl>
      ${reviewCancellation ? `<button class="btn-secondary" type="button" data-review-booking-cancellation="${escapeAttr(booking.booking_id)}">Review cancellation</button>` : ''}
    </article>`;
  }

  function depositRuleLabel(rule) {
    const source = Core.asObject(rule);
    if (!source.enabled) return workspacePresentationText('noOnlinePaymentRequired');
    const amount = Number(source.amount || 0);
    const currency = String(source.currency || state.workspace.property.currency || 'EUR');
    const labels = {
      percent_total: workspacePresentationText('percentBookingTotal', { amount }),
      per_day: workspacePresentationText('perDay', { amount: formatMoney(amount, currency) }),
      per_hour: workspacePresentationText('perHour', { amount: formatMoney(amount, currency) }),
      per_person: workspacePresentationText('perPerson', { amount: formatMoney(amount, currency) }),
      flat: workspacePresentationText('flatAmount', { amount: formatMoney(amount, currency) }),
    };
    return labels[source.mode] || workspacePresentationText('configuredCentralRule');
  }

  function openCentralHotelDepositSettings() {
    const propertyId = state.workspace?.property?.id;
    closeWorkspace();
    if (typeof window.openHotelDepositSettings === 'function') {
      window.openHotelDepositSettings(propertyId);
      return;
    }
    toast('Deposit Settings handoff is unavailable. Reload Admin and try again.', 'error');
  }

  function stripePlatformReadinessCard() {
    return `<section class="hotel-workspace-card" data-stripe-platform-readiness><h4>Platform server readiness</h4><div data-stripe-platform-state aria-live="polite">Loading authoritative readiness…</div><p>This verifies server configuration only, not live Stripe credentials. Attestations last 15 minutes. Stripe capability activation and Partner authorization require separate confirmed decisions.</p><button type="button" class="btn-secondary" data-stripe-platform-reload>Reload readiness</button> <button type="button" class="btn-primary" data-stripe-platform-verify disabled>Verify platform configuration</button></section>`;
  }

  function bindStripePlatformReadiness(panel) {
    const card = panel.querySelector('[data-stripe-platform-readiness]');
    if (!card) return;
    const slot = card.querySelector('[data-stripe-platform-state]');
    const verify = card.querySelector('[data-stripe-platform-verify]');
    const reload = card.querySelector('[data-stripe-platform-reload]');
    let busy = false;
    const show = (dto) => {
      slot.innerHTML = `<strong>${escapeHtml(dto.state)}</strong><dl class="hotel-workspace-key-values"><div><dt>Observed at</dt><dd>${escapeHtml(dto.observed_at)}</dd></div>${dto.checked_at ? `<div><dt>Checked at</dt><dd>${escapeHtml(dto.checked_at)}</dd></div><div><dt>Expires at</dt><dd>${escapeHtml(dto.expires_at)}</dd></div>` : ''}</dl><p>No account connection, capability grant or payment change is performed here.</p>`;
    };
    const run = async (mutation) => {
      if (busy) return;
      busy = true; verify.disabled = true; reload.disabled = true;
      slot.textContent = mutation ? 'Verifying server configuration once…' : 'Loading authoritative readiness…';
      let valid = false;
      try {
        const result = mutation ? await Repository.verifyStripePlatformConfiguration() : { readiness: await Repository.getStripePlatformReadiness() };
        if (!card.isConnected) return;
        show(result.readiness);
        valid = true;
      } catch (_) {
        if (card.isConnected) slot.textContent = 'Platform readiness unavailable or verification failed. No automatic retry. Reload authoritative state; no capability or Partner permission was changed by this control.';
      } finally { busy = false; reload.disabled = false; verify.disabled = !valid; }
    };
    reload.addEventListener('click', () => run(false));
    verify.addEventListener('click', () => run(true));
    run(false);
  }

  function stripePaymentsView() {
    let lifecycle = null;
    let assignments = null;
    try {
      if (!state.capabilityLifecycleError) lifecycle = Core.validateCapabilityLifecycle(state.capabilityLifecycle, null, true);
    } catch (_) { /* Missing evidence is unknown, not capability OFF. */ }
    try {
      if (state.contentControl && !state.contentControlError) {
        assignments = Core.normalizeOperationalAssignmentSnapshot(state.contentControl, state.workspace.property.id).assignments;
      }
    } catch (_) { /* Never infer operational routing from commercial ownership. */ }
    const partners = [...new Map((assignments || []).map((entry) => [entry.partner_id, entry])).values()];
    return { lifecycle, partners };
  }

  function stripePaymentsCard(view) {
    const lifecycle = view.lifecycle;
    const capability = lifecycle ? (lifecycle.feature_flags.hotel_stripe_connect_enabled ? 'capabilityEnabled' : 'capabilityDisabled') : 'capabilityUnavailable';
    return `<section class="hotel-workspace-card" data-payments-stripe><span class="hotel-workspace-eyebrow">${escapeHtml(workspacePresentationText('partnerPayoutStripe'))}</span>
      <h4 data-payments-stripe-capability>${escapeHtml(workspacePresentationText(capability))}</h4>
      <dl><div><dt>${isPublishedPilot(state.workspace.property) ? 'Scoped Mode C release' : escapeHtml(workspacePresentationText('stripePublicBooking'))}</dt><dd data-payments-public-booking>${isPublishedPilot(state.workspace.property) ? (state.bookingRuntime ? (state.bookingRuntime.paid_enabled ? 'Enabled · requires eligible calendar and Stripe account' : 'Disabled') : 'Unverified') : escapeHtml(workspacePresentationText(lifecycle ? (lifecycle.public_booking_enabled ? 'stripeOn' : 'stripeOff') : 'unavailable'))}</dd></div></dl>
      ${view.partners.map((entry) => `<div data-payments-stripe-partner="${escapeAttr(entry.partner_id)}"><strong>${escapeHtml(entry.partner?.name || entry.partner_id)}</strong><div data-payments-stripe-state aria-live="polite">${escapeHtml(workspacePresentationText(lifecycle ? 'stripeStateLoading' : 'stripeStateUnavailable'))}</div></div>`).join('') || `<p>${escapeHtml(workspacePresentationText('stripeNoAssignment'))}</p>`}
      <p>${escapeHtml(workspacePresentationText('stripeConnectionSeparate'))}</p></section>`;
  }

  function bindStripePaymentsState(panel, view) {
    if (!view.lifecycle) return;
    // Presentation reads only. Authorization decisions remain in Partner & Access;
    // account actions remain in the existing Partner Stripe flow.
    panel.querySelectorAll('[data-payments-stripe-partner]').forEach(async (card) => {
      const slot = card.querySelector('[data-payments-stripe-state]');
      try {
        const authorization = await Repository.getPartnerStripeAuthorization(card.dataset.paymentsStripePartner);
        if (!card.isConnected) return;
        if (authorization.platform_enabled !== view.lifecycle.feature_flags.hotel_stripe_connect_enabled) throw new Error('Inconsistent platform state');
        const account = authorization.account_status === 'NOT_CONNECTED'
          ? workspacePresentationText('stripeNotConnected')
          : authorization.account_status || workspacePresentationText('unavailable');
        slot.innerHTML = `<dl><div><dt>${escapeHtml(workspacePresentationText('stripePartnerAuthorization'))}</dt><dd data-payments-stripe-authorization>${escapeHtml(workspacePresentationText(authorization.enabled ? 'stripeAuthorized' : 'stripeNotAuthorized'))}</dd></div><div><dt>${escapeHtml(workspacePresentationText('stripeAuthorizationVersion'))}</dt><dd>${authorization.version}</dd></div><div><dt>${escapeHtml(workspacePresentationText('stripeAccount'))}</dt><dd data-payments-stripe-account>${escapeHtml(account)}</dd></div></dl>`;
      } catch (_) {
        if (card.isConnected) slot.textContent = workspacePresentationText('stripeStateUnavailable');
      }
    });
  }

  // The backend owns every cancellation decision and inventory transition.
  function cancellationCopyV1(lang){
    const texts={
      en:{title:'Cancel a confirmed stay',desc:'7 Kamares native bookings only. Review cancellation terms before proceeding. This cancels the stay, not the payment. Any refund must be handled manually in the relevant Stripe Dashboard. Notify the guest and partner separately.',ref:'Booking or order UUID',preview:'Review booking',reason:'Reason',customer_request:'Customer request',property_request:'Property request',operational_issue:'Operational issue',review:'I reviewed the cancellation terms. Any refund will be handled in Stripe, outside CyprusEye.',apply:'Cancel stay and release room nights',confirm:'Cancel this stay? Room nights will be released. No refund is issued by this action.',unavailable:'Unable to verify this booking. No cancellation was submitted.',uncertain:'Result not verified. Do not retry automatically. Review the same reference again.',success:'Stay cancelled. Any refund must be handled manually in Stripe. Notify the guest and partner separately.',dates:'Stay dates',gross:'Original total',online:'Original online amount (not refund amount)',nights:'Room nights',alloc:'Allocations',mode:'Booking mode',status:'Status',confirmed:'Confirmed',cancelled:'Cancelled',blocked:'Not eligible for cancellation',gate_off:'Cancellation release is disabled',global_booking_on:'Global release state incompatible',not_confirmed:'Not a confirmed stay',not_future:'Stay has started or is today',quote_mismatch:'Booking and quote differ',allocation_mismatch:'Allocation needs review',fulfillment_mismatch:'Partner fulfillment needs review',confirmation_mail_unresolved:'Confirmation email delivery unresolved',payment_mismatch:'Payment or outstanding jobs require review'},
      pl:{title:'Anuluj potwierdzony pobyt',desc:'Tylko natywne rezerwacje 7 Kamares. Sprawdź warunki anulowania. Operacja anuluje pobyt, nie płatność. Ewentualny zwrot wykonaj ręcznie w odpowiednim panelu Stripe. Osobno poinformuj gościa i partnera.',ref:'UUID rezerwacji lub zamówienia',preview:'Sprawdź rezerwację',reason:'Powód',customer_request:'Prośba klienta',property_request:'Prośba obiektu',operational_issue:'Problem operacyjny',review:'Sprawdziłem warunki anulowania. Ewentualny zwrot zostanie obsłużony w Stripe, poza CyprusEye.',apply:'Anuluj pobyt i zwolnij terminy',confirm:'Anulować pobyt? Terminy zostaną zwolnione. Ta operacja nie zwraca środków.',unavailable:'Nie udało się zweryfikować rezerwacji. Nie wysłano anulowania.',uncertain:'Wynik niepotwierdzony. Nie ponawiaj automatycznie. Sprawdź ponownie ten sam numer.',success:'Pobyt anulowany. Ewentualny zwrot wykonaj ręcznie w Stripe. Osobno poinformuj gościa i partnera.',dates:'Termin pobytu',gross:'Pierwotna cena',online:'Pierwotna kwota online (nie kwota zwrotu)',nights:'Pokojonoce',alloc:'Przydziały',mode:'Tryb rezerwacji',status:'Status',confirmed:'Potwierdzona',cancelled:'Anulowana',blocked:'Anulowanie niedostępne',gate_off:'Funkcja anulowania wyłączona',global_booking_on:'Niezgodny stan globalnych rezerwacji',not_confirmed:'Pobyt niepotwierdzony',not_future:'Pobyt rozpoczęty lub dzisiejszy',quote_mismatch:'Niezgodność rezerwacji i wyceny',allocation_mismatch:'Przydział wymaga weryfikacji',fulfillment_mismatch:'Obsługa partnera wymaga weryfikacji',confirmation_mail_unresolved:'Niepotwierdzony stan e-maila potwierdzającego',payment_mismatch:'Płatność lub zadania wymagają weryfikacji'},
      he:{title:'ביטול שהייה מאושרת',desc:'הזמנות מקוריות של 7 Kamares בלבד. יש לבדוק את תנאי הביטול. פעולה זו מבטלת את השהייה, לא את התשלום. כל החזר יטופל ידנית בלוח הבקרה המתאים של Stripe. יש להודיע לאורח ולשותף בנפרד.',ref:'מזהה הזמנה מלא',preview:'בדיקת הזמנה',reason:'סיבה',customer_request:'בקשת הלקוח',property_request:'בקשת המלון',operational_issue:'בעיה תפעולית',review:'בדקתי את תנאי הביטול. כל החזר יטופל ב-Stripe, מחוץ ל-CyprusEye.',apply:'ביטול שהייה ושחרור לילות',confirm:'לבטל את השהייה ולשחרר את הלילות? פעולה זו אינה מבצעת החזר כספי.',unavailable:'לא ניתן לאמת את ההזמנה. לא נשלח ביטול.',uncertain:'התוצאה לא אומתה. אין לנסות שוב אוטומטית. יש לבדוק את אותו מספר.',success:'השהייה בוטלה. כל החזר יטופל ידנית ב-Stripe. יש להודיע לאורח ולשותף בנפרד.',dates:'תאריכי שהייה',gross:'מחיר מקורי',online:'סכום מקוון מקורי (לא החזר)',nights:'לילות חדר',alloc:'הקצאות',mode:'סוג הזמנה',status:'מצב',confirmed:'מאושר',cancelled:'בוטל',blocked:'לא ניתן לבטל',gate_off:'אפשרות הביטול כבויה',global_booking_on:'מצב הזמנות כללי לא מתאים',not_confirmed:'השהייה לא מאושרת',not_future:'השהייה התחילה או מתחילה היום',quote_mismatch:'אי התאמה להצעה',allocation_mismatch:'הקצאה דורשת בדיקה',fulfillment_mismatch:'טיפול שותף דורש בדיקה',confirmation_mail_unresolved:'מסירת אישור לא הוכרעה',payment_mismatch:'תשלום או משימות דורשים בדיקה'}
    };return texts[lang]||texts.en;
  }
  function cancellationCardV1(){
    const lang=pricingUiLanguage(),c=cancellationCopyV1(lang),h=escapeHtml;
    return `<section class="hotel-workspace-card" data-hotel-cancellation-v1 ${lang==='he'?'dir="rtl"':''}><h4>${h(c.title)}</h4><p>${h(c.desc)}</p><label>${h(c.ref)}<input data-cancel-v1-ref maxlength="36" autocomplete="off" dir="ltr"></label><button class="btn-secondary" type="button" data-cancel-v1-preview>${h(c.preview)}</button><p role="status" aria-live="polite" data-cancel-v1-feedback></p><div data-cancel-v1-summary hidden></div><div data-cancel-v1-controls hidden><label>${h(c.reason)}<select data-cancel-v1-reason>${['customer_request','property_request','operational_issue'].map(k=>`<option value="${k}">${h(c[k])}</option>`).join('')}</select></label><label><input type="checkbox" data-cancel-v1-reviewed> ${h(c.review)}</label><button class="btn-primary" type="button" data-cancel-v1-apply disabled>${h(c.apply)}</button></div></section>`;
  }
  function bindCancellationV1(panel){
    if(state.workspace?.property?.id!=='9b6d99a0-923a-4fbc-be54-c066e856e6ca')return;
    panel.insertAdjacentHTML('beforeend',cancellationCardV1());
    const card=panel.querySelector('[data-hotel-cancellation-v1]');if(!card)return;
    const c=cancellationCopyV1(pricingUiLanguage()),get=k=>card.querySelector('[data-cancel-v1-'+k+']');
    const ref=get('ref'),preview=get('preview'),feedback=get('feedback'),summary=get('summary'),controls=get('controls'),reason=get('reason'),reviewed=get('reviewed'),apply=get('apply');
    let generation=0,review=null,busy=false;
    const active=()=>card.isConnected&&state.activeTab==='bookings'&&state.workspace?.property?.id==='9b6d99a0-923a-4fbc-be54-c066e856e6ca';
    const sync=()=>{apply.disabled=busy||!review?.can_cancel||!reviewed.checked;};
    function invalidate(){generation++;review=null;reviewed.checked=false;controls.hidden=true;summary.hidden=true;summary.textContent='';feedback.textContent='';sync();}
    function render(r){
      review=r;summary.hidden=false;summary.textContent=`${c.status}: ${c[r.status]||r.status} · ${c.mode}: ${r.mode} · ${c.dates}: ${r.arrival_date} – ${r.departure_date} · ${c.gross}: €${r.gross.toFixed(2)} · ${c.alloc}: ${r.allocations} · ${c.nights}: ${r.room_nights} · ${c.ref}: ${r.order_id}`;
      controls.hidden=!r.can_cancel;reviewed.checked=false;
      feedback.textContent=r.status==='cancelled'?c.success:r.can_cancel?'':c.blocked+': '+r.blockers.map(k=>c[k]||k).join(' · ');sync();
    }
    ref.addEventListener('input',()=>{if(!busy)invalidate();});reviewed.addEventListener('change',sync);reason.addEventListener('change',()=>{reviewed.checked=false;sync();});
    panel.querySelectorAll('[data-review-booking-cancellation]').forEach(button => {
      button.addEventListener('click', () => {
        if (busy || !active()) return;
        const bookingId = button.dataset.reviewBookingCancellation;
        const row = state.presentation?.bookings.find(booking => booking.booking_id === bookingId);
        if (!row || row.status !== 'confirmed' || Core.normalizeUuid(row.reference) !== row.reference || row.reference === row.booking_id) return;
        ref.value = row.booking_id;
        invalidate();
        card.scrollIntoView?.({block:'start'});
        preview.focus({preventScroll:true});
        preview.click();
      });
    });
    preview.addEventListener('click',async()=>{
      if(busy||!active())return;invalidate();const seq=generation;busy=true;ref.disabled=true;preview.disabled=true;
      try{const r=await Repository.previewCancellationV1(ref.value.trim().toLowerCase());if(active()&&seq===generation)render(r);}
      catch(_){if(active()&&seq===generation)feedback.textContent=c.unavailable;}
      finally{busy=false;if(active()&&seq===generation){ref.disabled=false;preview.disabled=false;sync();}}
    });
    apply.addEventListener('click',async()=>{
      if(busy||!active()||!review?.can_cancel||!reviewed.checked||!root.confirm(c.confirm))return;
      const reviewedOrder=review,selected=reason.value;busy=true;invalidate();const seq=generation;ref.disabled=true;preview.disabled=true;reason.disabled=true;reviewed.disabled=true;
      try{const result=await Repository.cancelConfirmedV1(reviewedOrder,selected,true);if(active()&&seq===generation)render(result);}
      catch(_){if(active()&&seq===generation)feedback.textContent=c.uncertain;}
      finally{busy=false;if(active()&&seq===generation){ref.disabled=false;preview.disabled=false;reason.disabled=false;reviewed.disabled=false;sync();}}
    });
  }

  // Admin-only, read-only reconciliation inbox. The source RPC is global to 114494,
  // not a per-property list. Never provide a payment/refund/retry action here.
  function paymentEscalationCopy114494(lang) {
    const copy = {
      en:{title:'Payment issues requiring review',desc:'All Hotels 114494 escalations (not limited to the selected property). Read-only: verify provider records before any intervention.',load:'Load payment issues',refresh:'Refresh',loading:'Checking payment issues…',empty:'No urgent payment jobs returned by the server.',error:'Unable to verify payment issues. Refresh to try again.',order:'Order reference',job:'Job reference',kind:'Operation',status:'Status',attempts:'Attempts',filter:'Search by order or job reference',count:'Matching issues',prev:'Previous',next:'Next',checkout:'Checkout',expire_session:'Close checkout',refund:'Refund',reversal:'Reverse transfer',pending:'Pending',processing:'Processing',failed:'Failed',uncertain:'Needs review',succeeded:'Succeeded'},
      pl:{title:'Płatności wymagające weryfikacji',desc:'Wszystkie eskalacje Hotels 114494 (nie tylko wybrany obiekt). Widok tylko do odczytu: przed interwencją sprawdź dane operatora płatności.',load:'Wczytaj problemy płatnicze',refresh:'Odśwież',loading:'Sprawdzanie płatności…',empty:'Serwer nie zwrócił pilnych zadań płatniczych.',error:'Nie udało się zweryfikować płatności. Odśwież widok.',order:'Numer rezerwacji',job:'Numer zadania',kind:'Operacja',status:'Status',attempts:'Próby',filter:'Szukaj numeru rezerwacji lub zadania',count:'Pasujące problemy',prev:'Poprzednia',next:'Następna',checkout:'Sesja płatności',expire_session:'Zamknięcie sesji',refund:'Zwrot',reversal:'Cofnięcie transferu',pending:'Oczekujące',processing:'Przetwarzanie',failed:'Niepowodzenie',uncertain:'Do weryfikacji',succeeded:'Zakończone'},
      he:{title:'תשלומים הדורשים בדיקה',desc:'כל החריגות של Hotels 114494, לא רק הנכס הנבחר. לקריאה בלבד: יש לבדוק את רשומות ספק התשלום לפני פעולה.',load:'טעינת חריגות תשלום',refresh:'רענון',loading:'בדיקת תשלומים…',empty:'השרת לא החזיר משימות תשלום דחופות.',error:'לא ניתן לאמת את מצב התשלומים. יש לרענן.',order:'מספר הזמנה',job:'מספר משימה',kind:'פעולה',status:'מצב',attempts:'ניסיונות',filter:'חיפוש לפי מספר הזמנה או משימה',count:'חריגות תואמות',prev:'הקודם',next:'הבא',checkout:'תשלום',expire_session:'סגירת תשלום',refund:'החזר',reversal:'ביטול העברה',pending:'ממתין',processing:'בטיפול',failed:'נכשל',uncertain:'דורש בדיקה',succeeded:'הושלם'}
    };
    return copy[lang] || copy.en;
  }
  function paymentEscalationCard114494() {
    const lang=pricingUiLanguage(), c=paymentEscalationCopy114494(lang);
    return `<section class="hotel-workspace-card" data-hotel-payment-escalations ${lang==='he'?'dir="rtl"':''}><h4>${escapeHtml(c.title)}</h4><p>${escapeHtml(c.desc)}</p><button class="btn-secondary" type="button" data-payment-escalation-load>${escapeHtml(c.load)}</button><div role="status" aria-live="polite" data-payment-escalation-status></div><div data-payment-escalation-results hidden><label>${escapeHtml(c.filter)}<input type="search" maxlength="36" data-payment-escalation-search></label><p data-payment-escalation-count></p><div data-payment-escalation-list></div><div><button class="btn-secondary" type="button" data-payment-escalation-prev>${escapeHtml(c.prev)}</button> <button class="btn-secondary" type="button" data-payment-escalation-next>${escapeHtml(c.next)}</button></div></div></section>`;
  }
  function paymentEscalationPage114494(rows,query,page) {
    const q=String(query||'').trim().toLowerCase();
    const filtered=rows.filter(r=>r.order_id.includes(q)||r.job_id.includes(q));
    const pages=Math.max(1,Math.ceil(filtered.length/50));
    const current=Math.max(0,Math.min(pages-1,Number.isInteger(page)?page:0));
    return {rows:filtered.slice(current*50,current*50+50),total:filtered.length,pages,page:current};
  }
  function bindPaymentEscalations114494(panel) {
    const card=panel.querySelector('[data-hotel-payment-escalations]');
    if (!card) return;
    const c=paymentEscalationCopy114494(pricingUiLanguage());
    const property=state.workspace?.property?.id;
    const get=key=>card.querySelector('[data-payment-escalation-'+key+']');
    const load=get('load'),feedback=get('status'),results=get('results'),search=get('search'),count=get('count'),list=get('list'),prev=get('prev'),next=get('next');
    let rows=[],page=0,generation=0;
    const active=()=>card.isConnected && state.activeTab==='payments' && state.workspace?.property?.id===property;
    function draw(){
      if(!active()||results.hidden)return;
      const p=paymentEscalationPage114494(rows,search.value,page);page=p.page;
      count.textContent=c.count+': '+p.total+' · '+(page+1)+'/'+p.pages;
      list.innerHTML=p.rows.length?`<ul class="hotel-simple-list">${p.rows.map(r=>`<li><div><strong>${escapeHtml(c[r.kind])} · ${escapeHtml(c[r.status])}</strong><p>${escapeHtml(c.order)}: <code>${escapeHtml(r.order_id)}</code></p><small>${escapeHtml(c.job)}: <code>${escapeHtml(r.job_id)}</code> · ${escapeHtml(c.attempts)}: ${r.attempts}</small></div></li>`).join('')}</ul>`:'';
      prev.disabled=page===0;next.disabled=page+1>=p.pages;
    }
    search.addEventListener('input',()=>{page=0;draw();});
    prev.addEventListener('click',()=>{page--;draw();});next.addEventListener('click',()=>{page++;draw();});
    load.addEventListener('click',async()=>{
      if(!active()||load.disabled)return;
      const current=++generation;load.disabled=true;rows=[];page=0;results.hidden=true;list.replaceChildren();count.textContent='';feedback.textContent=c.loading;
      try {
        const value=await Repository.getPaymentEscalations114494();
        if(!active()||current!==generation)return;
        rows=value;results.hidden=false;feedback.textContent=rows.length?'':c.empty;draw();
      } catch(_) {if(active()&&current===generation)feedback.textContent=c.error;}
      finally {if(active()&&current===generation){load.disabled=false;load.textContent=c.refresh;}}
    });
  }

  function renderPaymentsPanel(panel) {
    const payment = Core.asObject(state.workspace.payment_due);
    const exact = Core.asObject(payment.exact_override);
    const fallback = Core.asObject(payment.default_rule);
    const effective = Object.keys(exact).length ? exact : fallback;
    const h3 = state.h3Configuration ? Core.normalizeH3Configuration(state.h3Configuration) : null;
    const h3Payment = h3?.payment_policies.find((entry) => entry.is_active);
    const h3Commission = h3?.commission_policies.find((entry) => entry.is_active);
    const presentation = state.presentation;
    const stripeView = stripePaymentsView();
    const paymentRows = presentation?.capabilities.payments_visible
      ? presentation.bookings.filter((booking) => booking.payment !== null)
      : [];
    panel.innerHTML = `${workspacePanelHeader(workspacePresentationText('paymentsTitle'), workspacePresentationText('paymentsDescription'), publishedHistoryAction())}
      ${isPublishedPilot(state.workspace.property) ? '<p class="hotel-workspace-intro">Recorded online amounts are historical payment evidence, not proof of current settlement. Outstanding balances and refunds are not inferred. Quoted commission and partner share are not transfers.</p>' : ''}
      ${presentation?.capabilities.payments_visible ? `<div class="hotel-workspace-presentation-grid">${paymentRows.length ? paymentRows.map((booking) => adminBookingPresentationCard(booking, true)).join('') : `<section class="hotel-workspace-card"><p>${escapeHtml(workspacePresentationText('noPayments'))}</p></section>`}</div>` : `<section class="hotel-workspace-card hotel-placeholder-card"><p>${escapeHtml(state.presentationError?.message || workspacePresentationText('paymentUnavailable'))}</p></section>`}
      <div class="hotel-workspace-summary-grid"><section class="hotel-workspace-card" data-legacy-payment-reference><span class="hotel-workspace-eyebrow">${isPublishedPilot(state.workspace.property) ? 'Legacy central rule · not the scoped booking charge' : escapeHtml(workspacePresentationText('legacyPaymentDue'))}</span><h4>${escapeHtml(depositRuleLabel(effective))}</h4><p>${escapeHtml(workspacePresentationText(Object.keys(exact).length ? 'exactPropertyOverrideSource' : 'defaultHotelRuleSource'))}</p>${state.workspace.property.architecture_version === 'legacy' ? `<button class="btn-primary" type="button" data-open-hotel-deposit>${escapeHtml(workspacePresentationText('manageDepositSettings'))}</button>` : '<p>Reference only — the Rooms V2 booking engine determines the charge.</p>'}</section>
      <section class="hotel-workspace-card"><span class="hotel-workspace-eyebrow">${escapeHtml(workspacePresentationText('shadowPaymentTerms'))}</span><h4>${h3Payment ? escapeHtml(workspacePresentationText(h3Payment.terms.length === 1 ? 'reviewedStep' : 'reviewedSteps', { count: h3Payment.terms.length })) : escapeHtml(workspacePresentationText('notConfigured'))}</h4><p>${isPublishedPilot(state.workspace.property) ? 'Stored commercial terms are shown for reference. The scoped booking engine determines actual online amounts and the payment route; see the verified runtime above.' : escapeHtml(workspacePresentationText('shadowTermsInert'))}</p><button class="btn-secondary" type="button" data-open-h3-payment-setup>${escapeHtml(workspacePresentationText('openBookingSetup'))}</button></section>
      <section class="hotel-workspace-card"><span class="hotel-workspace-eyebrow">${escapeHtml(workspacePresentationText('platformCommission'))}</span><h4>${escapeHtml(h3CommissionLabel(h3Commission))}</h4><p>${escapeHtml(workspacePresentationText('commissionSeparate'))}</p></section>
      ${stripePaymentsCard(stripeView)}</div>
      ${isPublishedPilot(state.workspace.property) ? `<details class="hotel-workspace-card"><summary>Booking payment routes</summary>${renderPublishedRuntimeCard()}</details>` : ''}`;
    if (isPublishedPilot(state.workspace.property)) {
      const legacy = panel.querySelector('[data-legacy-payment-reference]');
      const stored = panel.querySelector('[data-open-h3-payment-setup]')?.closest('section');
      if (legacy && stored) {
        const details = document.createElement('details');
        details.className = 'hotel-workspace-card';
        const summary = document.createElement('summary');
        summary.textContent = 'Legacy and stored payment configuration (reference)';
        legacy.parentElement.after(details);
        details.append(summary, legacy, stored);
      }
    }
    bindPublishedHistoryRefresh(panel);
    bindStripePaymentsState(panel, stripeView);
    panel.insertAdjacentHTML('beforeend', stripePlatformReadinessCard());
    bindStripePlatformReadiness(panel);
    if (state.workspace.property.id === '9b6d99a0-923a-4fbc-be54-c066e856e6ca') {
      panel.insertAdjacentHTML('beforeend', paymentEscalationCard114494());
      bindPaymentEscalations114494(panel);
    }
    panel.querySelector('[data-open-hotel-deposit]')?.addEventListener('click', openCentralHotelDepositSettings);
    panel.querySelector('[data-open-h3-payment-setup]')?.addEventListener('click', () => { state.activeTab = 'booking_setup'; renderWorkspace(); });
  }

  function openPropertyMediaEditor() {
    const property = propertyControlView();
    if (!state.contentControl?.operational_profile) {
      toast('Secure ADMIN-B content control is unavailable. Property media cannot be reviewed safely.', 'error');
      return;
    }
    const photos = Core.normalizeGallery(property.photos);
    openModal({
      title: 'Edit property gallery',
      className: 'hotel-workspace-modal--wide',
      body: `<form id="hotelPropertyMediaForm" class="hotel-workspace-form">
        <p class="hotel-workspace-intro">Reorder or detach shared property photos here. Existing Room Type references are not silently removed. Room-specific photos stay in each exact Room editor.</p>
        ${orderedGalleryMarkup(photos, 'property_gallery_url')}
        ${photos.length ? `<fieldset><legend>Cover image</legend><div class="hotel-property-cover-options">${photos.map((url, index) => `<label><img src="${escapeAttr(url)}" alt="Property image ${index + 1}" loading="lazy" /><span><input type="radio" name="property_cover_url" value="${escapeAttr(url)}" ${url === property.cover_image_url ? 'checked' : ''} /> Use as cover</span></label>`).join('')}</div>${property.cover_image_url && !photos.includes(property.cover_image_url) ? `<p class="hotel-workspace-safety-note">The current grandfathered legacy cover is outside the structured gallery. It will be preserved unless you explicitly select a gallery image. Its technical URL is available in diagnostics only.</p><details class="hotel-review-diagnostics"><summary>Current legacy cover diagnostics</summary><code>${escapeHtml(property.cover_image_url)}</code></details>` : ''}</fieldset>` : ''}
        <label class="admin-form-field"><span>Add property photos</span><input type="file" name="property_gallery_files" accept="image/jpeg,image/png,image/webp,image/avif,.jpg,.jpeg,.png,.webp,.avif" multiple /></label>
        <div class="hotel-gallery-file-preview" data-file-preview="property_gallery_files"></div>
        <small>JPEG, PNG, WebP or AVIF · 20 MB maximum each. New files are optimized before the final Review.</small>
      </form>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="hotelPropertyMediaForm">Review media changes</button>',
      onReady(overlay) {
        const form = overlay.querySelector('#hotelPropertyMediaForm');
        bindOrderedGalleryEditor(form);
        const clearPropertyFilePreview = bindImagePreview(form, 'property_gallery_files');
        const previousPropertyMediaClose = overlay.hotelWorkspaceOnClose;
        overlay.hotelWorkspaceOnClose = async () => {
          clearPropertyFilePreview();
          await previousPropertyMediaClose?.();
        };
        form?.addEventListener('submit', async (event) => {
          event.preventDefault();
          const fd = new FormData(form);
          const retained = fd.getAll('property_gallery_url').map(String);
          const removed = photos.filter((url) => !retained.includes(url));
          let files;
          try { files = validateSelectedImages(form.elements.property_gallery_files?.files || []); }
          catch (error) { toast(error.message, 'error'); return; }
          const propertyUploader = window.HotelsV2AdminMedia?.uploadPropertyGallery;
          if (files.length && typeof propertyUploader !== 'function') {
            toast('Optimized property-image uploader is unavailable. Your editor values remain open.', 'error');
            return;
          }
          const propertySlug = property.slug;
          const propertySubmit = overlay.querySelector('button[form="hotelPropertyMediaForm"]');
          let uploadedUrls = [];
          if (files.length) {
            propertySubmit.disabled = true;
            propertySubmit.textContent = 'Optimizing photos…';
            setModalSaving(overlay, true);
            try {
              uploadedUrls = await propertyUploader(propertySlug, files);
            } catch (error) {
              setModalSaving(overlay, false);
              propertySubmit.disabled = false;
              propertySubmit.textContent = 'Review media changes';
              toast(error?.message || 'Property gallery upload failed before Review.', 'error');
              return;
            }
          }
          clearPropertyFilePreview();
          setModalSaving(overlay, false);
          closeModal({ restoreFocus: false });
          const nextPhotos = Core.normalizeGallery([...retained, ...uploadedUrls]);
          let coverImageUrl = String(fd.get('property_cover_url') || '').trim() || property.cover_image_url || null;
          if (coverImageUrl && removed.includes(coverImageUrl)) coverImageUrl = nextPhotos[0] || null;
          if (!coverImageUrl && nextPhotos.length) coverImageUrl = nextPhotos[0];
          const next = { ...property, photos: nextPhotos, cover_image_url: coverImageUrl };
          const cleanupUploaded = async () => {
            if (!uploadedUrls.length) return;
            await window.HotelsV2AdminMedia?.removePropertyGalleryUploads?.(propertySlug, uploadedUrls);
            uploadedUrls = [];
          };
          const cleanupRejectedUpload = async (error) => {
            if (error?.isDefinitiveFailure) await cleanupUploaded();
          };
          try {
            const reviewOpened = await openReview(propertyControlReviewOptions(state.workspace, state.contentControl, next, {
              title: 'Review property media changes',
              onCancel: files.length ? cleanupUploaded : null,
              onApplyError: files.length ? cleanupRejectedUpload : null,
              closeOnApplyError: files.length > 0,
              successMessage: 'Property gallery updated without changing publication.',
            }));
            if (reviewOpened === false) await cleanupUploaded();
          } catch (error) {
            try { await cleanupUploaded(); } catch (cleanupError) { console.error('Failed to clean property media after Review preparation was rejected:', cleanupError); }
            toast(error?.userMessage || error?.message || 'Property media could not be prepared for Review. Pending uploads were removed.', 'error');
          }
        });
      },
    });
  }

  function renderContentPanel(panel) {
    const property = state.workspace.property;
    const photos = Core.normalizeGallery(property.photos);
    const roomPhotoCount = state.workspace.room_types.reduce((count, room) => count + room.gallery.length, 0);
    panel.innerHTML = `${workspacePanelHeader('Content & Media', 'Property media stays shared; Room Type galleries contain only room-specific images.')}
      <div class="hotel-workspace-summary-grid"><section class="hotel-workspace-card"><span class="hotel-workspace-eyebrow">Property gallery</span><h4>${photos.length} image${photos.length === 1 ? '' : 's'}</h4>${photos.length ? `<div class="hotel-content-preview">${photos.slice(0, 6).map((url) => `<img src="${escapeAttr(url)}" alt="" loading="lazy" />`).join('')}</div>` : '<p>No property gallery images.</p>'}<button class="btn-primary" type="button" data-edit-property-media>Edit property gallery</button></section>
      <section class="hotel-workspace-card"><span class="hotel-workspace-eyebrow">Room galleries</span><h4>${roomPhotoCount} room image${roomPhotoCount === 1 ? '' : 's'}</h4><p>Edit a Room Type to upload images to its exact normalized gallery. Property photos are not duplicated automatically.</p><button class="btn-secondary" type="button" data-open-rooms-media>Open Rooms & Rates</button></section></div>
      ${property.architecture_version === 'legacy' ? `<section class="hotel-workspace-card hotel-legacy-advanced"><details><summary>Advanced / legacy content</summary><p>The current editor remains available for legacy JSON room information and public-page compatibility. It never writes normalized Room Types.</p><button class="btn-secondary" type="button" data-edit-legacy-content>Open legacy editor</button><code>${escapeHtml(property.id)}</code></details></section>` : ''}`;
    panel.querySelector('[data-edit-property-media]')?.addEventListener('click', () => {
      if (isPublishedPilot(property) && root.CEHotelAlbum) byId('hotelPropertyWorkspace').editHotelAlbum?.();
      else openPropertyMediaEditor();
    });
    panel.querySelector('[data-edit-legacy-content]')?.addEventListener('click', () => window.editHotel?.(property.id));
    panel.querySelector('[data-open-rooms-media]')?.addEventListener('click', () => { state.activeTab = 'rooms'; renderWorkspace(); });
  }

  function partnerCapabilityLabel(key) {
    return PARTNER_CAPABILITY_DETAILS[key]?.[0] || String(key || '').replaceAll('_', ' ');
  }

  function enabledPartnerCapabilities(capabilities) {
    const normalized = Core.normalizeHotelPartnerCapabilities(capabilities);
    return Core.HOTEL_PARTNER_CAPABILITIES.filter((key) => normalized[key]);
  }

  function partnerPermissionReviewState(assignment, capabilities = null) {
    const selected = Core.normalizeHotelPartnerCapabilities(capabilities || assignment?.permission?.capabilities);
    return {
      exact_assignment_id: assignment?.assignment_id || null,
      exact_partner_id: assignment?.partner_id || null,
      partner: assignment?.partner?.name || 'Unnamed partner',
      permission_version: assignment?.permission?.version || 0,
      enabled_capabilities: enabledPartnerCapabilities(selected).map(partnerCapabilityLabel),
      capabilities: selected,
    };
  }

  function publishedPartnerPermissionSnapshot(contentControl, hotelId) {
    if (!contentControl || contentControl.hotel_id !== hotelId
        || contentControl.architecture_version !== 'rooms_v2') {
      throw new Error('Verified published Hotel permission snapshot unavailable.');
    }
    const snapshot = Core.validatePartnerHotelPermissions(contentControl.assignment_snapshot, hotelId,
      { postStripeContentReadOnly: true });
    if (snapshot.property.architecture_version !== 'rooms_v2' || snapshot.property.is_published !== true
        || Object.keys(snapshot.feature_flags).some(key => snapshot.feature_flags[key] !== contentControl.feature_flags?.[key])) {
      throw new Error('Published Hotel permission snapshot does not match the property or lifecycle.');
    }
    Core.normalizeOperationalAssignmentSnapshot(contentControl, hotelId);
    return snapshot;
  }

  async function refreshPartnerPermissions(options = {}) {
    const hotelId = state.workspace?.property?.id;
    if (!hotelId) return null;
    if (isPublishedPilot(state.workspace?.property)) {
      const workspace = state.workspace;
      try {
        const fresh = await Repository.getContentControl(hotelId);
        if (state.workspace !== workspace) return null;
        const snapshot = publishedPartnerPermissionSnapshot(fresh, hotelId);
        state.contentControl = fresh;
        state.contentControlError = null;
        state.partnerPermissions = snapshot;
        state.partnerPermissionsError = null;
        if (options.render !== false && state.activeTab === 'partner') renderWorkspace();
        return snapshot;
      } catch (error) {
        if (state.workspace === workspace) {
          state.contentControlError = error;
          state.partnerPermissions = null;
          state.partnerPermissionsError = error;
          if (options.render !== false && state.activeTab === 'partner') renderWorkspace();
        }
        throw error;
      }
    }
    try {
      state.partnerPermissions = await Repository.getPartnerHotelPermissions(hotelId);
      state.partnerPermissionsError = null;
      if (options.render !== false && state.activeTab === 'partner') renderWorkspace();
      return state.partnerPermissions;
    } catch (error) {
      state.partnerPermissions = null;
      state.partnerPermissionsError = error;
      if (options.render !== false && state.activeTab === 'partner') renderWorkspace();
      throw error;
    }
  }

  function showPartnerPermissionConflict(assignment, target, conflicts) {
    const rows = Core.asArray(conflicts);
    openModal({
      title: 'Partner access changed before Review',
      body: `<p class="hotel-workspace-safety-note">This exact assignment changed in a different way after the editor opened. Nothing was saved. Compare the fresh values and reopen the editor before preparing another Review.</p>
        <dl class="hotel-workspace-key-values"><div><dt>Partner</dt><dd>${escapeHtml(assignment?.partner?.name || 'Assigned partner')}</dd></div><div><dt>Status</dt><dd>${escapeHtml(assignment?.partner?.status || 'unknown')}</dd></div></dl>
        <details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary><code>${escapeHtml(assignment?.assignment_id || '')}</code><code>${escapeHtml(assignment?.partner_id || '')}</code></details>
        <div class="hotel-review-table-wrap"><table class="hotel-review-table"><thead><tr><th>Field</th><th>Originally loaded</th><th>Current</th><th>Requested</th></tr></thead><tbody>${rows.map((row) => `<tr><th>${escapeHtml(reviewFieldLabel(row.field))}</th><td>${reviewValueMarkup(row.original, row.field)}</td><td>${reviewValueMarkup(row.current, row.field)}</td><td>${reviewValueMarkup(row.target, row.field)}</td></tr>`).join('')}</tbody></table></div>`,
      footer: '<button class="btn-primary" type="button" data-hotel-modal-close>Close and use fresh values</button>',
    });
  }

  function partnerPermissionReviewOptions(snapshot, assignmentId, targetCapabilities) {
    const assignment = snapshot.assignments.find((entry) => entry.assignment_id === assignmentId);
    if (!assignment) throw new Error('The exact operational assignment no longer exists.');
    const target = Core.normalizeHotelPartnerCapabilities(targetCapabilities);
    const plan = Core.buildPartnerHotelPermissionsPlan(snapshot, assignmentId, target, {
      hotelId: state.workspace.property.id,
    });
    const correlationId = Core.newUuid();
    const idempotencyKey = Core.newUuid();
    return {
      title: 'Review exact Partner & Access permissions',
      entity: 'partner_assignment_permission',
      before: partnerPermissionReviewState(assignment),
      after: partnerPermissionReviewState(assignment, target),
      operation: { entity: 'partner_assignment_permission', type: 'review', id: assignmentId },
      contextMessage: 'Only the permission row for this exact existing Hotel assignment changes. Commercial owner, operational routing, public behavior, feature flags, bookings, prices and payment rules remain unchanged.',
      successMessage: 'Reviewed exact-assignment Partner permissions saved.',
      async onConfirm() {
        const result = await Repository.applyPartnerHotelPermissionsPlan(plan, correlationId, idempotencyKey);
        state.partnerPermissions = result.snapshot;
        state.partnerPermissionsError = null;
        return result;
      },
      async onStaleReview() {
        const fresh = await Repository.getPartnerHotelPermissions(state.workspace.property.id);
        const current = fresh.assignments.find((entry) => entry.assignment_id === assignmentId);
        state.partnerPermissions = fresh;
        state.partnerPermissionsError = null;
        if (!current) {
          const error = new Error('The exact operational assignment was removed after Review. Nothing was saved.');
          error.userMessage = error.message;
          throw error;
        }
        const reconciliation = Core.reconcilePartnerHotelPermission(assignment, current, target);
        if (!reconciliation.safe) {
          const fields = reconciliation.conflicts.map((entry) => entry.field).join(', ');
          const error = new Error(`The fresh assignment differs in reviewed fields: ${fields}.`);
          error.userMessage = `The stale save was stopped. Fresh Partner & Access values differ in ${fields}; reopen the permission editor and review the exact current values.`;
          throw error;
        }
        return {
          ...partnerPermissionReviewOptions(fresh, assignmentId, target),
          reReviewMessage: 'The stale save was stopped. Fresh exact assignment values are shown; review them and click Save again. Nothing was retried automatically.',
        };
      },
    };
  }

  function openPartnerPermissionEditor(assignmentId) {
    if (isPublishedPilot(state.workspace?.property)) {
      toast('Published Hotel permissions are read-only in this legacy editor.', 'error');
      return;
    }
    const snapshot = state.partnerPermissions;
    const assignment = snapshot?.assignments?.find((entry) => entry.assignment_id === assignmentId);
    if (!assignment) {
      toast('Refresh Partner & Access before editing this exact assignment.', 'error');
      return;
    }
    const current = Core.normalizeHotelPartnerCapabilities(assignment.permission.capabilities);
    const otherWriter = snapshot.assignments.find((entry) => (
      entry.assignment_id !== assignmentId && entry.permission.has_mutation_capability
    ));
    const assignmentCannotReceiveCapability = assignment.assignment_active !== true
      || assignment.partner.can_manage_hotels !== true
      || String(assignment.partner.status || '').toLowerCase() !== 'active';
    openModal({
      title: `Access for ${assignment.partner.name || 'Hotel partner'}`,
      className: 'hotel-workspace-modal--wide',
      body: `<p class="hotel-workspace-intro">Choose explicit capabilities for this exact existing operational assignment. A missing permission row starts with every capability OFF.</p>
        <dl class="hotel-workspace-key-values"><div><dt>Current version</dt><dd>${assignment.permission.version}</dd></div></dl>
        <details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary><code>${escapeHtml(assignment.assignment_id)}</code><code>${escapeHtml(assignment.partner_id)}</code></details>
        ${otherWriter ? `<p class="hotel-workspace-safety-note">${escapeHtml(otherWriter.partner.name || 'Another assignment')} currently holds mutation access. This assignment may keep status-only access, but mutation access must first be disabled through a separate reviewed save.</p>` : ''}
        ${assignmentCannotReceiveCapability ? '<p class="hotel-workspace-safety-note">This assignment or partner is inactive, suspended, or no longer allowed to manage Hotels. Existing capabilities may be removed, but no capability can be granted or restored.</p>' : ''}
        <form id="hotelPartnerPermissionForm" class="hotel-workspace-form">
          <div class="hotel-partner-capability-grid">${Core.HOTEL_PARTNER_CAPABILITIES.map((key) => {
            const detail = PARTNER_CAPABILITY_DETAILS[key] || [key, ''];
            const isMutation = Core.HOTEL_PARTNER_MUTATION_CAPABILITIES.includes(key);
            const grantBlocked = assignmentCannotReceiveCapability || (Boolean(otherWriter) && isMutation);
            return `<label class="hotel-partner-capability"><input type="checkbox" name="${escapeAttr(key)}" ${current[key] ? 'checked' : ''} ${grantBlocked ? 'data-capability-grant-blocked="true"' : ''}/><span><strong>${escapeHtml(detail[0])}</strong><small>${escapeHtml(detail[1])}</small>${!isMutation ? '<em>Status-only access</em>' : ''}</span></label>`;
          }).join('')}</div>
        </form>
        <p class="hotel-workspace-safety-note">Foundation only: granting a capability does not enable a feature, publish Rooms V2, reveal booking PII or create a Partner workspace. All Hotels V2 flags remain OFF.</p>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="hotelPartnerPermissionForm">Review access</button>',
      onReady(overlay) {
        overlay.querySelectorAll('[data-capability-grant-blocked="true"]').forEach((checkbox) => {
          checkbox.addEventListener('change', () => {
            if (!checkbox.checked) {
              checkbox.dataset.revocationSelected = 'true';
              return;
            }
            if (!current[checkbox.name] || checkbox.dataset.revocationSelected === 'true') {
              checkbox.checked = false;
              toast('This capability cannot be granted to the assignment. Existing access may only be removed.', 'warning');
            }
          });
        });
        overlay.querySelector('#hotelPartnerPermissionForm')?.addEventListener('submit', async (event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const target = Object.fromEntries(Core.HOTEL_PARTNER_CAPABILITIES.map((key) => [key, form.elements[key]?.checked === true]));
          const submit = overlay.querySelector('[type="submit"]');
          submit.disabled = true;
          submit.textContent = 'Refreshing…';
          try {
            const fresh = await Repository.getPartnerHotelPermissions(state.workspace.property.id);
            const freshAssignment = fresh.assignments.find((entry) => entry.assignment_id === assignmentId);
            if (!freshAssignment) throw new Error('The exact operational assignment no longer exists.');
            const reconciliation = Core.reconcilePartnerHotelPermission(assignment, freshAssignment, target);
            state.partnerPermissions = fresh;
            state.partnerPermissionsError = null;
            if (!reconciliation.safe) {
              showPartnerPermissionConflict(freshAssignment, target, reconciliation.conflicts);
              return;
            }
            if (JSON.stringify(freshAssignment.permission.capabilities) === JSON.stringify(Core.normalizeHotelPartnerCapabilities(target))) {
              toast('No Partner & Access changes were selected.', 'info');
              submit.disabled = false;
              submit.textContent = 'Review access';
              return;
            }
            await openReview(partnerPermissionReviewOptions(fresh, assignmentId, target));
          } catch (error) {
            toast(error?.userMessage || error?.message || 'Could not prepare fresh Partner & Access Review.', 'error');
            if (state.modal === overlay) {
              submit.disabled = false;
              submit.textContent = 'Review access';
            }
          }
        });
      },
    });
  }

  function operationalAssignmentPartner(partnerId, assignment = null) {
    const exactId = Core.normalizeUuid(partnerId);
    const workspacePartner = Core.asArray(state.workspace?.partners).find((partner) => Core.normalizeUuid(partner.id) === exactId);
    const embedded = Core.asObject(assignment?.partner);
    return {
      id: exactId,
      name: workspacePartner?.name || workspacePartner?.company_name || embedded.name
        || assignment?.partner_name || assignment?.name || exactId,
      status: workspacePartner?.status || embedded.status || assignment?.partner_status || assignment?.status || 'unknown',
      can_manage_hotels: workspacePartner?.can_manage_hotels ?? embedded.can_manage_hotels
        ?? assignment?.can_manage_hotels ?? false,
    };
  }

  function operationalAssignmentReviewState(type, assignmentId, partner, staffScopeCount = 0, permissionExists = false, capabilities = {}) {
    const enabledCapabilities = enabledPartnerCapabilities(capabilities).map(partnerCapabilityLabel);
    return {
      action: type === 'assign' ? 'Assign operational Partner' : 'Remove operational Partner',
      partner: partner.name,
      assignment_status: type === 'assign' ? 'Will be assigned' : 'Will be removed',
      staff_hotel_scopes: type === 'assign' ? 'No scope granted automatically' : `${staffScopeCount} exact Hotel staff scope${staffScopeCount === 1 ? '' : 's'} will be revoked`,
      capability_permission: type === 'assign'
        ? 'No capability row or capability is granted automatically'
        : (permissionExists
          ? `The exact H3.2A permission row will be removed · ${enabledCapabilities.length ? enabledCapabilities.join(', ') : 'all capabilities currently OFF'}`
          : 'No H3.2A permission row exists'),
      historical_fulfillment_routing: 'Unchanged',
      exact_assignment_id: assignmentId,
      exact_partner_id: partner.id,
    };
  }

  function operationalAssignmentConflict(errorState) {
    const { type, operation, current, partner, freshContentControl, reviewedCapabilities } = errorState;
    state.contentControl = freshContentControl;
    state.contentControlError = null;
    const canReviewFreshRemoval = type === 'remove' && current?.partner_id === operation.partner_id;
    openModal({
      title: 'Operational assignment changed before Save',
      className: 'hotel-workspace-modal--wide hotel-workspace-modal--review',
      body: `<div class="hotel-review-summary"><p>A real assignment or cascade-scope change occurred after Review. Nothing was removed, assigned or retried.</p><dl><div><dt>Partner</dt><dd>${escapeHtml(partner.name)}</dd></div><div><dt>Status</dt><dd>${escapeHtml(partner.status || 'unknown')}</dd></div></dl></div>
        <div class="hotel-review-table-wrap"><table class="hotel-review-table"><thead><tr><th>Field</th><th>Originally reviewed</th><th>Current</th></tr></thead><tbody>
          <tr><th>Staff Hotel scopes</th><td>${Number(operation.expected_staff_scope_count)}</td><td>${current ? Number(current.staff_scope_count || 0) : 'Assignment removed'}</td></tr>
          <tr><th>H3.2A permission row</th><td>${operation.expected_permission_exists ? 'Present · removal reviewed' : 'Absent'}</td><td>${current ? (current.permission_exists ? 'Present' : 'Absent') : 'Assignment removed'}</td></tr>
          <tr><th>Enabled capabilities</th><td>${enabledPartnerCapabilities(reviewedCapabilities).map(partnerCapabilityLabel).map(escapeHtml).join(', ') || 'None'}</td><td>${current ? (enabledPartnerCapabilities(current.permission?.capabilities).map(partnerCapabilityLabel).map(escapeHtml).join(', ') || 'None') : 'Assignment removed'}</td></tr>
        </tbody></table></div><details class="hotel-review-diagnostics"><summary>Exact cascade diagnostics</summary><div><span>Assignment and Partner IDs</span><code>${escapeHtml(operation.assignment_id)}</code><code>${escapeHtml(operation.partner_id)}</code></div><div><span>Originally reviewed staff scope IDs</span>${Core.asArray(operation.expected_staff_scope_ids).map((id) => `<code>${escapeHtml(id)}</code>`).join('') || '<code>None</code>'}</div><div><span>Current staff scope IDs</span>${Core.asArray(current?.staff_scope_ids).map((id) => `<code>${escapeHtml(id)}</code>`).join('') || '<code>None</code>'}</div></details>
        <p class="hotel-workspace-safety-note">Historical fulfillment routing is not rewritten. ${canReviewFreshRemoval ? 'Review current cascade builds a new explicit Review with the fresh staff-scope count; it does not save automatically.' : 'Close and use the fresh Partner & Access state.'}</p>`,
      footer: `<button class="btn-secondary" type="button" data-assignment-conflict-keep>Keep current</button>${canReviewFreshRemoval ? '<button class="btn-primary" type="button" data-assignment-conflict-review>Review current cascade</button>' : ''}`,
      onReady(overlay) {
        overlay.querySelector('[data-assignment-conflict-keep]')?.addEventListener('click', () => {
          closeModal({ force: true });
          renderWorkspace();
        });
        overlay.querySelector('[data-assignment-conflict-review]')?.addEventListener('click', async () => {
          closeModal({ restoreFocus: false, skipCleanup: true, force: true });
          await openReview(operationalAssignmentReviewOptions(freshContentControl, {
            type: 'remove',
            assignment_id: current.assignment_id,
            partner_id: current.partner_id,
          }, { afterStale: true }));
        });
      },
    });
  }

  function operationalAssignmentReviewOptions(contentControl, operationValue, options = {}) {
    const snapshot = Core.normalizeOperationalAssignmentSnapshot(contentControl, state.workspace.property.id);
    const operation = {
      type: String(operationValue.type || ''),
      assignment_id: Core.normalizeUuid(operationValue.assignment_id),
      partner_id: Core.normalizeUuid(operationValue.partner_id),
    };
    const current = snapshot.assignments.find((assignment) => assignment.assignment_id === operation.assignment_id);
    const partner = operationalAssignmentPartner(operation.partner_id, current);
    const plan = Core.buildOperationalAssignmentPlan(contentControl, operation, {
      hotelId: state.workspace.property.id,
    });
    const correlationId = Core.newUuid();
    const staffScopeCount = Number(plan.operation.expected_staff_scope_count || 0);
    const permissionExists = plan.operation.expected_permission_exists === true;
    const capabilities = current?.permission?.capabilities || {};
    const enabledCapabilities = enabledPartnerCapabilities(capabilities).map(partnerCapabilityLabel);
    const neutral = operationalAssignmentReviewState(operation.type, operation.assignment_id, partner, 0, false);
    const changed = operationalAssignmentReviewState(operation.type, operation.assignment_id, partner, staffScopeCount, permissionExists, capabilities);
    const beforeState = operation.type === 'assign'
      ? {
        ...neutral,
        assignment_status: 'Not assigned',
        staff_hotel_scopes: 'No operational assignment',
        capability_permission: 'No operational assignment',
      }
      : {
        ...changed,
        assignment_status: 'Currently assigned',
        staff_hotel_scopes: `${staffScopeCount} exact Hotel staff scope${staffScopeCount === 1 ? '' : 's'} currently attached`,
        capability_permission: permissionExists
          ? `Current enabled capabilities: ${enabledCapabilities.length ? enabledCapabilities.join(', ') : 'None (row exists with all capabilities OFF)'}`
          : 'No H3.2A permission row exists',
      };
    return {
      title: options.afterStale ? 'Review fresh operational assignment' : 'Review operational Partner assignment',
      entity: 'operational_assignment',
      before: beforeState,
      after: changed,
      operation: { entity: 'operational_assignment', type: 'review', id: operation.assignment_id },
      contextMessage: operation.type === 'remove'
        ? `Removal revokes exactly ${staffScopeCount} staff Hotel scope${staffScopeCount === 1 ? '' : 's'}${permissionExists ? ` and the assignment capability row (${enabledCapabilities.length ? enabledCapabilities.join(', ') : 'all capabilities OFF'})` : ''}. Historical bookings and fulfillment routing are never rewritten.`
        : 'This creates only the exact operational assignment. Staff scope remains deny-by-default and every H3.2A capability remains OFF until separately reviewed.',
      diagnostics: [
        { label: 'Exact assignment ID', value: operation.assignment_id },
        { label: 'Exact Partner ID', value: operation.partner_id },
        { label: 'Exact staff scope IDs', values: plan.operation.expected_staff_scope_ids },
        ...(current?.permission?.version ? [{ label: 'Capability permission version', value: current.permission.version }] : []),
      ],
      reReviewMessage: 'The stale assignment save was stopped. Fresh assignment scope is shown; inspect it and explicitly Save again. Nothing was retried automatically.',
      successMessage: operation.type === 'assign' ? 'Operational Partner assigned with zero automatic capabilities.' : 'Operational Partner assignment removed without rewriting historical fulfillment routing.',
      async onConfirm() {
        const result = await Repository.applyOperationalAssignmentPlan(plan, correlationId);
        state.contentControl = result.content_control;
        state.contentControlError = null;
        state.partnerPermissions = null;
        state.partnerPermissionsError = null;
        const refreshed = await Promise.allSettled([
          Repository.getWorkspace(state.workspace.property.id),
          isPublishedPilot(state.workspace.property)
            ? refreshPartnerPermissions({ render: false })
            : Repository.getPartnerHotelPermissions(state.workspace.property.id),
        ]);
        if (refreshed[0].status === 'fulfilled') state.workspace = refreshed[0].value;
        else console.warn('Operational assignment saved; Property Workspace refresh will be retried when reopened.', refreshed[0].reason);
        if (refreshed[1].status === 'fulfilled') state.partnerPermissions = refreshed[1].value;
        else {
          state.partnerPermissionsError = refreshed[1].reason;
          console.warn('Operational assignment saved; Partner permission snapshot refresh will be retried.', refreshed[1].reason);
        }
        return result;
      },
      async onStaleReview() {
        const fresh = await Repository.getContentControl(state.workspace.property.id);
        state.contentControl = fresh;
        state.contentControlError = null;
        const freshSnapshot = Core.normalizeOperationalAssignmentSnapshot(fresh, state.workspace.property.id);
        const freshAssignment = freshSnapshot.assignments.find((assignment) => assignment.assignment_id === operation.assignment_id);
        if (operation.type === 'assign') {
          const partnerAssignment = freshSnapshot.assignments.find((assignment) => assignment.partner_id === operation.partner_id);
          if (freshAssignment || partnerAssignment) {
            const conflict = new Error('The selected Partner was assigned after Review.');
            conflict.userMessage = 'A genuine operational-assignment conflict was stopped. Fresh assignments are shown; nothing was saved or retried.';
            conflict.closeReviewAfterStale = true;
            conflict.openOperationalAssignmentConflict = {
              type: operation.type, operation: plan.operation, current: freshAssignment || partnerAssignment,
              partner, freshContentControl: fresh, reviewedCapabilities: current?.permission?.capabilities || {},
            };
            throw conflict;
          }
        } else {
          if (!freshAssignment) {
            const removed = new Error('The exact operational assignment was already removed after Review. No retry was attempted.');
            removed.userMessage = removed.message;
            removed.closeReviewAfterStale = true;
            throw removed;
          }
          const expectedScopeIds = Core.asArray(plan.operation.expected_staff_scope_ids).slice().sort();
          const freshScopeIds = Core.asArray(freshAssignment.staff_scope_ids).slice().sort();
          const originalCapabilities = Core.normalizeHotelPartnerCapabilities(current?.permission?.capabilities);
          const freshCapabilities = Core.normalizeHotelPartnerCapabilities(freshAssignment.permission?.capabilities);
          if (freshAssignment.partner_id !== operation.partner_id
              || Number(freshAssignment.staff_scope_count || 0) !== staffScopeCount
              || JSON.stringify(freshScopeIds) !== JSON.stringify(expectedScopeIds)
              || (freshAssignment.permission_exists === true) !== permissionExists
              || JSON.stringify(freshCapabilities) !== JSON.stringify(originalCapabilities)) {
            const conflict = new Error('The exact assignment cascade changed after Review.');
            conflict.userMessage = 'A genuine operational-assignment cascade conflict was stopped. Compare the fresh staff scopes and capability row before preparing another Save.';
            conflict.closeReviewAfterStale = true;
            conflict.openOperationalAssignmentConflict = {
              type: operation.type, operation: plan.operation, current: freshAssignment,
              partner: operationalAssignmentPartner(operation.partner_id, freshAssignment), freshContentControl: fresh,
              reviewedCapabilities: current?.permission?.capabilities || {},
            };
            throw conflict;
          }
        }
        return operationalAssignmentReviewOptions(fresh, operation, { afterStale: true });
      },
    };
  }

  function openOperationalAssignmentEditor() {
    if (!state.contentControl?.assignment_snapshot) {
      toast('Secure operational-assignment snapshot is unavailable.', 'error');
      return;
    }
    const snapshot = Core.normalizeOperationalAssignmentSnapshot(state.contentControl, state.workspace.property.id);
    const assignedPartners = new Set(snapshot.assignments.map((assignment) => assignment.partner_id));
    const candidates = state.workspace.partners.filter((partner) => (
      !assignedPartners.has(Core.normalizeUuid(partner.id))
      && String(partner.status || '').toLowerCase() === 'active'
      && partner.can_manage_hotels === true
    ));
    if (!candidates.length) {
      toast('Every eligible Hotel Partner is already assigned, or no active Hotel Partner is available.', 'info');
      return;
    }
    openModal({
      title: 'Assign operational Partner',
      body: `<form id="hotelOperationalAssignmentForm" class="hotel-workspace-form"><p class="hotel-workspace-intro">Choose one exact active Hotel Partner. Commercial ownership stays unchanged. No staff scope or capability is granted automatically.</p><label class="admin-form-field"><span>Operational Partner</span><select name="partner_id" required><option value="">Choose Partner</option>${candidates.map((partner) => `<option value="${escapeAttr(partner.id)}">${escapeHtml(partner.name || partner.company_name || partner.id)}</option>`).join('')}</select></label></form>`,
      footer: '<button class="btn-secondary" type="button" data-hotel-modal-close>Cancel</button><button class="btn-primary" type="submit" form="hotelOperationalAssignmentForm">Review assignment</button>',
      onReady(overlay) {
        overlay.querySelector('#hotelOperationalAssignmentForm')?.addEventListener('submit', async (event) => {
          event.preventDefault();
          const partnerId = Core.normalizeUuid(new FormData(event.currentTarget).get('partner_id'));
          if (!partnerId) return toast('Choose an exact operational Partner.', 'error');
          closeModal({ restoreFocus: false });
          try {
            await openReview(operationalAssignmentReviewOptions(state.contentControl, {
              type: 'assign', assignment_id: Core.newUuid(), partner_id: partnerId,
            }));
          } catch (error) {
            toast(error?.userMessage || error?.message || 'Operational assignment could not be prepared for Review.', 'error');
          }
        });
      },
    });
  }

  async function reviewOperationalAssignmentRemoval(assignmentId) {
    try {
      const fresh = await Repository.getContentControl(state.workspace.property.id);
      state.contentControl = fresh;
      state.contentControlError = null;
      const snapshot = Core.normalizeOperationalAssignmentSnapshot(fresh, state.workspace.property.id);
      const assignment = snapshot.assignments.find((entry) => entry.assignment_id === Core.normalizeUuid(assignmentId));
      if (!assignment) throw new Error('The exact operational assignment no longer exists.');
      await openReview(operationalAssignmentReviewOptions(fresh, {
        type: 'remove', assignment_id: assignment.assignment_id, partner_id: assignment.partner_id,
      }));
    } catch (error) {
      toast(error?.userMessage || error?.message || 'Operational assignment could not be prepared for Review.', 'error');
    }
  }

  function stripePartnerCards(assignments) {
    const published = isPublishedPilot(state.workspace?.property);
    const entries = [...new Map(assignments.filter(entry => Core.normalizeUuid(entry.partner_id) === entry.partner_id).map(entry => [entry.partner_id, entry])).values()];
    return `<section class="hotel-workspace-card hotel-workspace-card--wide" data-stripe-authorization><h4>Partner Stripe connection</h4><p>Check permission to connect, account status and platform readiness separately. One Partner-owned account serves its assigned Hotels.</p>${entries.map((entry) => `<article class="hotel-workspace-card" data-stripe-partner="${escapeAttr(entry.partner_id)}"><strong>${escapeHtml(operationalAssignmentPartner(entry.partner_id, entry).name || 'Assigned partner')}</strong><details class="hotel-review-diagnostics"><summary>Partner identifier</summary><code>${escapeHtml(entry.partner_id)}</code></details><p><button type="button" class="btn-secondary" data-stripe-authorization-load>${published ? 'Check Stripe connection' : 'Load current Stripe authorization'}</button></p><div data-stripe-authorization-state aria-live="polite"></div></article>`).join('') || '<p>No verified Partner assignment is available.</p>'}</section>`;
  }

  function bindStripePartnerCards(panel) {
    panel.querySelectorAll('[data-stripe-authorization-load]').forEach((button) => button.addEventListener('click', async () => {
      const card = button.closest('[data-stripe-partner]');
      const partnerId = card.dataset.stripePartner;
      const slot = card.querySelector('[data-stripe-authorization-state]');
      if (button.disabled) return;
      button.disabled = true;
      slot.textContent = 'Loading authoritative Partner and platform state…';
      try {
        const [authorization, lifecycle] = await Promise.all([
          Repository.getPartnerStripeAuthorization(partnerId), Repository.getCapabilityLifecycle(),
        ]);
        if (!card.isConnected) return;
        if (authorization.platform_enabled !== lifecycle.feature_flags.hotel_stripe_connect_enabled) throw new Error('Platform state changed during load. Reload read-only state.');
        const stripe = lifecycle.capabilities.find((entry) => entry.key === 'stripe');
        const ready = stripe.blocked_reasons.length === 0;
        slot.innerHTML = `<dl class="hotel-workspace-key-values"><div><dt>Partner onboarding authorization</dt><dd>${authorization.enabled ? 'AUTHORIZED' : 'NOT AUTHORIZED'}</dd></div><div><dt>Authorization version</dt><dd>${authorization.version}</dd></div><div><dt>Global Stripe capability</dt><dd>${authorization.platform_enabled ? 'ON' : 'OFF'}</dd></div><div><dt>Platform readiness at this read</dt><dd>${ready ? 'Server attestation accepted' : 'Not ready / fresh server verification required'}</dd></div><div><dt>Connected account exists</dt><dd>${typeof authorization.account_exists === 'boolean' ? (authorization.account_exists ? 'YES' : 'NO') : 'UNKNOWN — DTO extension unavailable'}</dd></div><div><dt>Account status</dt><dd>${escapeHtml(authorization.account_status || 'UNKNOWN')}</dd></div></dl><p>Readiness can expire. This decision changes only this Partner’s onboarding authorization. It does not connect an account, enable Stripe/public booking, change prices, EUR10 commission or payment routing.</p>${isPublishedPilot(state.workspace?.property) ? '<details class="hotel-review-diagnostics"><summary>Change onboarding authorization</summary>' : ''}<form data-stripe-authorization-decision><p>Target: ${authorization.enabled ? 'REVOKE' : 'GRANT'} onboarding authorization for Partner ${escapeHtml(partnerId)} across its assigned Hotels.</p><label>Reason<textarea name="reason" required minlength="10" maxlength="1000"></textarea></label><label><input type="checkbox" name="confirmation" required> I explicitly confirm this separate Partner authorization decision.</label><button class="btn-primary" type="submit">Confirm ${authorization.enabled ? 'revocation' : 'authorization'}</button></form>${isPublishedPilot(state.workspace?.property) ? '</details>' : ''}`;
        slot.querySelector('form').addEventListener('submit', async (event) => {
          event.preventDefault();
          const form = event.currentTarget;
          if (form.dataset.submitted || !form.reportValidity()) return;
          const draft = { partnerId, enabled: !authorization.enabled, expectedVersion: authorization.version,
            reason: form.elements.reason.value.trim(), confirmed: form.elements.confirmation.checked };
          if (draft.reason.length < 10 || draft.reason.length > 1000) return;
          form.dataset.submitted = 'true';
          button.disabled = true;
          slot.textContent = 'Submitting one explicit Partner authorization decision…';
          try {
            const result = await Repository.setPartnerStripeAuthorization(draft);
            if (card.isConnected) slot.textContent = `Audited Partner authorization ${result.enabled ? 'granted' : 'revoked'} at version ${result.version}. No platform or account activation was performed. Load current state to inspect.`;
          } catch (_) {
            if (card.isConnected) slot.textContent = 'Decision not confirmed. It may have been rejected or its response lost. Do not retry; load fresh read-only state and inspect the audit.';
          } finally { button.disabled = false; }
        });
      } catch (_) {
        if (card.isConnected) slot.textContent = 'Stripe authorization unavailable or inconsistent. No grant form is available. Reload verified state; no mutation was attempted.';
      } finally { button.disabled = false; }
    }));
  }

  function lockedPartnerPermissionsMarkup(snapshot, error) {
    const rows = Core.asArray(snapshot?.assignments);
    return `<section class="hotel-workspace-card hotel-workspace-card--wide" data-partner-permissions-locked>
      <div class="hotel-workspace-card-heading"><div><span class="hotel-workspace-eyebrow">Partner access</span><h4>Current Hotel permissions</h4></div><button class="btn-secondary" type="button" data-retry-partner-permissions>Refresh access</button></div>
      <p>These are the saved permissions for each assignment. Changes through the legacy editor are locked after Stripe platform activation.</p>
      ${error || !snapshot ? '<p class="hotel-property-empty--error">Verified permission snapshot unavailable. Refresh access before relying on it.</p>' : rows.length ? rows.map(assignment => {
        const enabled = enabledPartnerCapabilities(assignment.permission.capabilities);
        return `<article class="hotel-partner-permission-card" data-saved-partner-permissions><div><strong>${escapeHtml(assignment.partner.name || 'Assigned partner')}</strong><small>${assignment.assignment_active ? 'Active assignment' : 'Inactive assignment — no active access'} · ${enabled.length}/${Core.HOTEL_PARTNER_CAPABILITIES.length} saved permissions</small></div><ul class="hotel-simple-list">${Core.HOTEL_PARTNER_CAPABILITIES.map(key => `<li><span>${escapeHtml(partnerCapabilityLabel(key))}</span><strong>${enabled.includes(key) ? 'ON' : 'OFF'}</strong></li>`).join('')}</ul></article>`;
      }).join('') : '<p>No verified assignments.</p>'}
    </section>`;
  }

  function renderPartnerPanel(panel) {
    const property = state.workspace.property;
    const owner = Core.asObject(property.owner_partner);
    let assignmentControl = null;
    try {
      assignmentControl = state.contentControl
        ? Core.normalizeOperationalAssignmentSnapshot(state.contentControl, property.id)
        : null;
    } catch (error) {
      state.contentControlError = error;
    }
    const assignments = assignmentControl?.assignments || [];
    // The verified content snapshot is authoritative for published Hotels,
    // including after other content/assignment refreshes. Do not retain stale
    // permissions or use the legacy read error to mask a valid current read.
    if (isPublishedPilot(property)) {
      try {
        if (state.contentControlError) throw state.contentControlError;
        state.partnerPermissions = publishedPartnerPermissionSnapshot(state.contentControl, property.id);
        state.partnerPermissionsError = null;
      } catch (error) {
        state.partnerPermissions = null;
        state.partnerPermissionsError = error;
      }
    }
    const permissionSnapshot = state.partnerPermissions;
    const permissionsError = state.partnerPermissionsError;
    let postStripePermissionsLocked = false;
    try {
      if (assignmentControl && !state.capabilityLifecycleError) {
        const lifecycle = Core.validateCapabilityLifecycle(state.capabilityLifecycle, state.contentControl.feature_flags, true);
        postStripePermissionsLocked = lifecycle.feature_flags.hotel_rooms_v2_enabled === true
          && lifecycle.feature_flags.hotel_external_sync_enabled === true
          && lifecycle.feature_flags.hotel_stripe_connect_enabled === true;
      }
    } catch (_) { /* Unverified lifecycle evidence must not hide a load error. */ }
    // Published permissions are read-only even when the optional lifecycle
    // diagnostic is unavailable. Never fall through to the legacy editor.
    const permissionSection = isPublishedPilot(property)
      ? lockedPartnerPermissionsMarkup(permissionSnapshot, permissionsError || state.contentControlError)
      : postStripePermissionsLocked
      ? '<section class="hotel-workspace-card" data-partner-permissions-locked><span class="hotel-workspace-eyebrow">Partner capabilities</span><h4>Partner capabilities locked after Stripe platform activation.</h4><p>Existing permissions remain unchanged. This legacy permission editor is not available in the active Stripe lifecycle.</p></section>'
      : permissionsError
      ? `<section class="hotel-workspace-card hotel-placeholder-card hotel-property-empty--error"><span class="hotel-workspace-eyebrow">Partner capabilities</span><h4>Secure permission snapshot unavailable</h4><p>${escapeHtml(permissionsError.userMessage || permissionsError.message || 'Partner permissions could not be loaded.')}</p><button class="btn-secondary" type="button" data-retry-partner-permissions>Retry secure load</button></section>`
      : permissionSnapshot
        ? `<section class="hotel-workspace-card hotel-workspace-card--wide"><span class="hotel-workspace-eyebrow">Reviewed exact-assignment capabilities</span><h4>${permissionSnapshot.assignments.length} exact assignment${permissionSnapshot.assignments.length === 1 ? '' : 's'}</h4><p>Capabilities are denied by default and attach only to the selected existing assignment. They never create or reroute an assignment.</p>${permissionSnapshot.assignments.length ? `<div class="hotel-partner-permission-list">${permissionSnapshot.assignments.map((assignment) => {
          const enabled = enabledPartnerCapabilities(assignment.permission.capabilities);
          return `<article class="hotel-partner-permission-card"><div><strong>${escapeHtml(assignment.partner.name || 'Assigned partner')}</strong><small>${escapeHtml(assignment.partner.status)} · ${assignment.assignment_active ? 'Active assignment' : 'Inactive assignment'} · Permission v${assignment.permission.version}</small></div><div class="hotel-partner-capability-chips">${enabled.length ? enabled.map((key) => `<span>${escapeHtml(partnerCapabilityLabel(key))}</span>`).join('') : '<span class="is-empty">All capabilities OFF</span>'}</div><button class="btn-secondary" type="button" data-edit-partner-permission="${escapeAttr(assignment.assignment_id)}">Review access</button><details class="hotel-review-diagnostics"><summary>Assignment diagnostics</summary><code>${escapeHtml(assignment.assignment_id)}</code><code>${escapeHtml(assignment.partner_id)}</code></details></article>`;
        }).join('')}</div>` : '<div class="hotel-property-empty"><p>No active exact Hotel assignment is available for capability review.</p></div>'}<p class="hotel-workspace-safety-note">Saved permissions apply to this assignment. Booking routes and Stripe account readiness are verified separately.</p></section>`
        : '<section class="hotel-workspace-card hotel-placeholder-card"><span class="hotel-workspace-eyebrow">Partner capabilities</span><h4>Loading secure snapshot…</h4><p>No capability editor is available until the exact assignment snapshot is verified.</p></section>';
    panel.innerHTML = `${workspacePanelHeader('Partner & Access', 'Commercial ownership, operational routing and reviewed exact-assignment capabilities remain separate.')}
      <div class="hotel-workspace-summary-grid"><section class="hotel-workspace-card"><span class="hotel-workspace-eyebrow">Commercial owner</span><h4>${escapeHtml(owner.name || 'Not assigned')}</h4><p>${owner.id ? `Status: ${escapeHtml(owner.status || 'unknown')}` : 'Assign an active commercial owner from Overview if required.'}</p>${owner.id ? `<details class="hotel-review-diagnostics"><summary>Technical diagnostics</summary><code>${escapeHtml(owner.id)}</code></details>` : ''}</section>
      <section class="hotel-workspace-card hotel-workspace-card--wide"><div class="hotel-workspace-card-heading"><div><span class="hotel-workspace-eyebrow">Operational assignments</span><h4>${assignmentControl ? `${assignments.length} assignment${assignments.length === 1 ? '' : 's'}` : 'Secure snapshot unavailable'}</h4></div>${assignmentControl ? '<button class="btn-primary" type="button" data-add-operational-assignment>Assign Partner</button>' : ''}</div>${assignmentControl ? (assignments.length ? `<div class="hotel-operational-assignment-list">${assignments.map((entry) => {
        const partner = operationalAssignmentPartner(entry.partner_id, entry);
        return `<article><div><strong>${escapeHtml(partner.name)}</strong><small>${escapeHtml(partner.status)} · ${Number(entry.staff_scope_count || 0)} staff Hotel scope${Number(entry.staff_scope_count || 0) === 1 ? '' : 's'} · ${entry.permission_exists ? 'Capability row present' : 'All capabilities default OFF'}</small></div><button class="btn-secondary" type="button" data-remove-operational-assignment="${escapeAttr(entry.assignment_id)}">Review removal</button><details class="hotel-review-diagnostics"><summary>Assignment diagnostics</summary><code>${escapeHtml(entry.assignment_id)}</code><code>${escapeHtml(entry.partner_id)}</code></details></article>`;
      }).join('')}</div>` : '<div class="hotel-property-empty"><p>No operational Partner assignment.</p></div>') : `<p class="hotel-workspace-safety-note">${escapeHtml(state.contentControlError?.message || 'Apply the reviewed ADMIN-B content-control foundation before assignments can be managed.')}</p>`}<small>Commercial ownership is separate. Assignment saves are future-routing only and never rewrite historical fulfillment rows.</small></section>
      ${permissionSection}${stripePartnerCards(assignmentControl?.assignments || [])}</div>`;
    bindStripePartnerCards(panel);
    panel.querySelector('[data-retry-partner-permissions]')?.addEventListener('click', () => {
      void refreshPartnerPermissions().catch((error) => toast(error?.userMessage || error?.message, 'error'));
    });
    panel.querySelectorAll('[data-edit-partner-permission]').forEach((button) => {
      button.addEventListener('click', () => openPartnerPermissionEditor(button.dataset.editPartnerPermission));
    });
    panel.querySelector('[data-add-operational-assignment]')?.addEventListener('click', openOperationalAssignmentEditor);
    panel.querySelectorAll('[data-remove-operational-assignment]').forEach((button) => {
      button.addEventListener('click', () => void reviewOperationalAssignmentRemoval(button.dataset.removeOperationalAssignment));
    });
  }

  function renderDistributionPanel(panel) {
    const flags = Core.asObject(state.workspace?.flags);
    let lifecycle = null;
    try {
      if (!state.capabilityLifecycleError) lifecycle = Core.validateCapabilityLifecycle(state.capabilityLifecycle, flags, true);
    } catch (_) { /* Missing/inconsistent evidence is not an OFF state. */ }
    const flagRows = [
      ['hotel_rooms_v2_enabled', 'Rooms V2 backend capability'],
      ['hotel_external_sync_enabled', 'External Calendar capability'],
      ['hotel_instant_booking_enabled', 'Instant booking'],
      ['hotel_stripe_connect_enabled', 'Stripe Connect'],
    ];
    const status = (value) => value === true ? 'ON' : value === false ? 'OFF' : 'UNKNOWN';
    const control = state.calendar?.external_calendar;
    const providerAvailable = !state.calendar?.external_calendar_error
      && control?.hotel_id === state.workspace?.property?.id
      && control?.provider_capability?.stage === 'provider_types_active';
    const sources = providerAvailable ? Core.asArray(control.sources) : [];
    const configured = sources.filter((source) => source.secret_configured === true).length;
    const enabled = sources.filter((source) => source.is_enabled === true).length;
    const ready = sources.filter((source) => !source.is_enabled && source.secret_configured === true && source.review_status === 'reviewed').length;
    const providerMessage = !providerAvailable
      ? 'Provider source state is unavailable here. Open Calendar to load the current reviewed control.'
      : !sources.length ? 'No external provider source configured.'
        : enabled ? 'An external calendar source is enabled. Check Calendar for its latest sync health.'
          : ready && control.provider_capability.activation_available === true && control.hotel_external_sync_enabled === true
            ? workspacePresentationText('providerReady')
            : configured < sources.length ? workspacePresentationText('providerUrlMissing')
              : 'Sources are disabled. Activation still requires current server readiness and a separate Review.';
    const published = isPublishedPilot(state.workspace.property);
    panel.innerHTML = `${workspacePanelHeader('Distribution & Sync', 'Connect and review Room calendar sources. Published booking routes are separate from historical global switches.', published ? '<button class="btn-secondary" type="button" data-refresh-distribution-control>Refresh calendar status</button>' : '')}
      ${isPublishedPilot(state.workspace.property) ? renderPublishedRuntimeCard() : ''}
      <div class="hotel-workspace-summary-grid"><section class="hotel-workspace-card" data-distribution-providers><span class="hotel-workspace-eyebrow">External calendars</span><h4>${escapeHtml(providerMessage)}</h4>${providerAvailable ? `<p>Source rows: ${sources.length} · Private URL bindings configured: ${configured} · Enabled sources: ${enabled}</p>` : ''}<p>1. Add one source per Room. 2. Set its private export URL. 3. Enable and sync. 4. Review booking coverage. Every change requires Review / Save. URLs are never displayed.</p>${published ? '<button class="btn-secondary" type="button" data-open-distribution-calendar>View room availability</button>' : '<button class="btn-secondary" type="button" data-open-distribution-calendar>Open Calendar provider controls</button>'}</section>
      <section class="hotel-workspace-card" data-distribution-capabilities><span class="hotel-workspace-eyebrow">${lifecycle ? 'Audited global capabilities' : 'Observed workspace flags · audited lifecycle unavailable'}</span><ul class="hotel-simple-list">${flagRows.map(([key, label]) => `<li><span>${escapeHtml(label)}</span><strong>${status(lifecycle?.feature_flags[key] ?? flags[key])}</strong></li>`).join('')}<li><span>${isPublishedPilot(state.workspace.property) ? 'Historical global public switch' : 'Public booking'}</span><strong>${status(lifecycle?.public_booking_enabled)}</strong></li></ul><p>Rooms and External Calendar being ON does not publish public booking or configure a provider feed.</p></section></div>
      ${published ? renderExternalCalendarControl() || '<section class="hotel-workspace-card"><p>Calendar source data unavailable. Refresh calendar status to load it.</p></section>' : ''}`;
    if (published) {
      bindExternalCalendarControls(panel);
      panel.querySelector('[data-refresh-distribution-control]')?.addEventListener('click', async (event) => {
        const button = event.currentTarget;
        const workspace = state.workspace;
        if (button.disabled) return;
        button.disabled = true;
        try {
          const control = await Repository.getExternalCalendarControl(workspace.property.id);
          if (state.workspace !== workspace) return;
          state.calendar.external_calendar = control;
          state.calendar.external_calendar_error = null;
        } catch (error) {
          if (state.workspace !== workspace) return;
          state.calendar.external_calendar = null;
          state.calendar.external_calendar_error = error;
        } finally {
          if (state.workspace === workspace && state.activeTab === 'distribution') renderActivePanel();
        }
      });
      const capabilities = panel.querySelector('[data-distribution-capabilities]');
      if (capabilities) {
        const details = document.createElement('details');
        details.className = 'hotel-workspace-card';
        const summary = document.createElement('summary');
        summary.textContent = 'Advanced global capability diagnostics';
        capabilities.before(details);
        details.append(summary, capabilities);
      }
    }
    panel.querySelector('[data-open-distribution-calendar]')?.addEventListener('click', () => { state.activeTab = 'calendar'; renderWorkspace(); });
  }

  function renderActivityPanel(panel) {
    const activity = state.workspace.activity;
    panel.innerHTML = `${workspacePanelHeader('Activity', 'Immutable reviewed changes written through the Hotel Admin control plane.')}
      <section class="hotel-workspace-card">${activity.length ? `<ol class="hotel-activity-list">${activity.map((entry) => `<li><span><strong>${escapeHtml(String(entry.action || '').replaceAll('_', ' '))}</strong><small>${escapeHtml(entry.entity_type || 'entity')} · ${escapeHtml(entry.source || 'admin')}</small></span><time datetime="${escapeAttr(entry.created_at)}">${escapeHtml(new Date(entry.created_at).toLocaleString())}</time></li>`).join('')}</ol>` : renderEmptyState('No reviewed Hotel activity yet', 'Reviewed normalized saves will appear here.')}</section>`;
  }

  return Object.freeze({
    state,
    init,
    loadPropertyList,
    openReviewFromLocation,
    renderPropertyList,
    openWorkspace,
    closeWorkspace,
    renderWorkspace,
  });
});
