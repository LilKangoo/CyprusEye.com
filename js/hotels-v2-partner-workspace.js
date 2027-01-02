(function attachHotelsV2PartnerWorkspace(root, factory) {
  const api = factory(root.HotelsV2PartnerWorkspaceCore, root.HotelsV2PartnerWorkspaceRepository, root.HotelsV2PartnerMedia, root);
  root.HotelsV2PartnerWorkspace = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function createHotelsV2PartnerWorkspace(Core, Repository, Media, root) {
  'use strict';

  const COPY = Object.freeze({
    en: {
      openWorkspace: 'Manage property', back: 'Back to Hotel bookings', refresh: 'Refresh exact workspace',
      workspace: 'Hotel workspace', loading: 'Loading exact assigned Hotel…', overview: 'Overview',
      property: 'Property', rooms: 'Rooms', pricing: 'Rates & Pricing', availability: 'Calendar',
      bookings: 'Bookings', payments: 'Payments', access: 'Exact access', publicOff: 'Legacy public behavior remains authoritative. Hotels V2 flags remain OFF.',
      adminReview: 'Property changes are saved as a proposal for Admin review. They do not change the public Hotel.',
      noUpload: 'Only existing Admin-managed Hotel media can be selected. Upload is not available in this stage.',
      review: 'Review', reviewTitle: 'Review exact Hotel change', cancel: 'Cancel', save: 'Save reviewed change',
      noChange: 'No semantic change. Nothing can be saved.', saved: 'Reviewed change saved. The exact workspace was refreshed.',
      stale: 'State changed after Review. Reload and review again; nothing was retried.',
      unavailable: 'This capability is not available for the exact assignment.', future: 'This capability is recorded but remains unavailable in this stage.',
      existingFlow: 'Open existing flow', technical: 'Technical diagnostics', reason: 'Reason for Admin/audit',
      content: 'Property content proposal', photos: 'Property photos', editContent: 'Edit content',
      editPhotos: 'Edit photos', editStructure: 'Edit structure', createRoom: 'Create draft Room',
      roomContent: 'Room content', roomPhotos: 'Room photos', roomStructure: 'Room structure',
      basePrice: 'Room base nightly price', sharedTier: 'Shared schedule tier price', directTier: 'Independent occupancy tier price', exactDate: 'Exact-date nightly price',
      customerPrice: 'Customer price', commission: 'CyprusEye commission', partnerNet: 'Partner net', readOnly: 'Read-only server result',
      stayPreview: 'Commercial stay preview', previewStay: 'Preview exact stay', notCalculated: 'Not calculated',
      dailyInventory: 'Daily inventory', set: 'Set', clear: 'Clear', unchanged: 'No change', closed: 'Closed', open: 'Open',
      pendingReview: 'Pending Admin review', blocked: 'Mutation blocked by the server contract',
      language: 'Workspace language', empty: 'Nothing is configured for this section.', impacted: 'Exact affected scope',
      amenities: 'Amenities', latitude: 'Latitude', longitude: 'Longitude', photo: 'Photo', cover: 'Cover', order: 'Order',
      code: 'Code', maximumOccupancy: 'Maximum occupancy', bathrooms: 'Bathrooms', size: 'Size m²', baseInventory: 'Base inventory', inventoryMode: 'Inventory mode',
      capacityAdults: 'Adult capacity', capacityChildren: 'Child capacity', sortOrder: 'Sort order', pooled: 'Pooled', unitized: 'Unitized',
      bedConfiguration: 'Bed configuration', bedType: 'Bed type', quantity: 'Quantity', addBed: 'Add bed', remove: 'Remove',
      notConfirmed: 'Requires review — not confirmed', fieldConfigured: 'Configured', photosCount: 'photos', amenitiesCount: 'amenities',
      splitNotConfirmed: 'Adult/child split requires review', noneConfigured: 'none configured',
      confirmed: 'Confirmed', missingUnknown: 'Missing / unknown',
      singleBed: 'Single', doubleBed: 'Double', sofaBed: 'Sofa bed', bunkBed: 'Bunk bed', kingBed: 'King', queenBed: 'Queen', otherBed: 'Other',
      bedLabelRequired: 'Add at least one localized label for an Other bed.',
      bedConfigurationInvalid: 'Each bed needs a valid type and a whole-number quantity from 1 to 20.',
      priceField: 'Price field', exactProduct: 'Exact product', stayDate: 'Stay date', nightlyPrice: 'Nightly price',
      checkIn: 'Check-in', checkOut: 'Check-out', adults: 'Adults', childAges: 'Child ages', ratePlan: 'Rate Plan', room: 'Room', allocation: 'Allocation', automatic: 'Automatic',
      sellableUnits: 'Sellable units', units: 'Units', closure: 'Closure', expiry: 'Expiry', futureExpiry: 'Future expiry', before: 'Before', after: 'After',
      active: 'Active', inactive: 'Inactive', draft: 'Draft', disabled: 'Disabled', requiresReview: 'Requires review', reviewed: 'Reviewed', guests: 'guests', nights: 'nights',
      authoritativeOnly: 'Base-price editing is available only for products whose base price is authoritative.', coverError: 'The cover image must remain among the selected photos.',
      expiryError: 'Choose a valid expiry strictly in the future.', contractImmutable: 'This Hotel pricing contract is immutable for Partner editing.',
      exactDateExampleRequired: 'Preview and retain a successful exact stay that includes this Room Rate and stay date before creating a new exact-date price.',
      upload: 'Upload selected photos', uploading: 'Uploading optimized WebP photos…', uploadReady: 'Uploaded photos were added. Review and Save to attach them.',
      uploadPartial: 'Only some photos uploaded. Nothing was retried or deleted. The successful photos remain available below; inspect them before Review.',
      uploadOutputTooLarge: 'The optimized WebP photo must be non-empty and no larger than 10 MB.',
      title: 'Name', name: 'Name', description: 'Description', floor: 'Floor', city: 'City', addressLine: 'Address', district: 'District / area', postalCode: 'Postcode', country: 'Country', mapsUrl: 'Google Maps URL',
      bookingChanges: 'Booking changes', stripeOnboarding: 'Stripe onboarding', update: 'Update', create: 'Create', upsert: 'Create or update',
      openStripeConnect: 'Open Stripe Connect', stripeVerificationExpired: 'Platform verification expired',
      commissionBasis: 'Commission basis', exampleBefore: 'Example stay before', exampleAfter: 'Example stay after',
      percentBooking: 'of booking total', perRoomNight: 'per allocated Room per rental night',
      ratePlans: 'Rate Plans', roomRateProducts: 'Room Rate products', commissionPolicy: 'CyprusEye commission policy',
      pricingSource: 'Pricing source', currentNightlyPrice: 'Current customer nightly price', editableBasePrice: 'Base price editable with Review',
      tierOwnedPrice: 'Price is owned by its reviewed schedule or occupancy tier', immutableCommercialRule: 'Immutable commercial rule returned by the server',
      exactStayCustomerTotal: 'Exact stay customer total', customerSellingPrice: 'Customer selling price for the reviewed price unit',
      mediaUnavailable: 'Partner Hotel media upload is unavailable.',
      externalCalendars: 'External calendars', externalCalendarCreate: 'Add provider source', externalCalendarEdit: 'Edit source',
      calendarProvider: 'Provider', bookingCom: 'Booking.com', airbnb: 'Airbnb', genericIcal: 'Generic iCal',
      calendarProviderNote: 'All provider options use an ICS export URL. Provider is saved separately from the source code.',
      wizardTitle: "Connect a calendar — guided setup",
      wizardIntro: "First send a request to Admin. After approval, add the private export URL. This does not turn on synchronization or booking.",
      wizardIntroDirect: "Add a calendar source to your assigned Hotel without individual Admin approval. Next set the private URL, enable the source and sync. Automatic bookings require verified coverage; without it stays remain on request.",
      wizardAirbnbDirect: "Airbnb: Calendar → your listing → Availability → Connect calendars → Connect to another website → copy the export link. Set this private URL on the new source card after saving.",
      wizardNextDirect: "After saving: Set URL → Enable → Run manual sync. A successful import verifies the connection. For automatic availability use the 15-minute interval; coverage must also be verified.",
      wizardSubmitDirect: "3. Review and save calendar source",
      directSaved: "Calendar change saved. Connection is not confirmed until the worker imports availability successfully.",
      wizardProvider: "1. Choose the booking platform",
      wizardRoom: "2. Match the apartment",
      wizardPlaceholder: "Choose the correct apartment",
      wizardAirbnb: "Airbnb: Calendar → your listing → Availability → Connect calendars → Connect to another website → copy the export link. Add the link here only after Admin approval.",
      wizardBooking: "Booking.com Extranet: Calendar & Pricing (or Rates & Availability) → Sync calendars → Export calendar / Copy link. This option is not available for every property.",
      wizardIcal: "Find a private iCal/ICS export or subscription URL in your calendar service. A normal booking-page link is not a calendar feed.",
      wizardLinkAirbnb: "Airbnb help",
      wizardLinkBooking: "Booking.com guide video",
      wizardAdvanced: "Advanced settings — optional",
      wizardCode: "Source code — generated automatically",
      wizardUnitsNote: "One external event blocks one unit by default. If the room contains multiple units, check this mapping before approval.",
      wizardReason: "Add an external calendar source",
      wizardSubmit: "3. Review request for Admin approval",
      wizardNext: "After Admin approves the new source, choose “Add private URL” on its card below. The URL is never displayed again. Activation and successful sync are separate steps.",
      wizardChooseHint: "Select a platform to see the export instructions.",
      wizardWarning: "iCal is a periodically refreshed import, not a live two-way API connection.",
      configured: 'Configured (URL hidden)', notConfigured: 'Not configured', setUrl: 'Set URL', rotateUrl: 'Rotate URL', clearUrl: 'Clear URL',
      enableSource: 'Enable', disableSource: 'Disable', triggerSync: 'Run manual sync', activationOff: 'Enable is unavailable while the global external-calendar flag is OFF.',
      syncUnavailable: 'Manual sync requires an enabled source and global activation.',
      intervalMinutes: 'Sync interval (minutes)', unitsPerEvent: 'Units per event', priority: 'Priority', health: 'Sanitized sync health',
      attempts: 'Last attempt', success: 'Last success', failure: 'Last failure', events: 'Events', activeEvents: 'Active events', blocks: 'Blocks',
      calendarUrl: 'Private HTTPS iCal URL', calendarUrlNeverShown: 'The URL is sent only for this reviewed Save and is never displayed again.',
      never_synced: 'Never synced', healthy: 'Healthy', degraded: 'Degraded', syncing: 'Syncing',
      providerUnavailable: 'Provider controls are read-only until the reviewed provider stage is installed.',
      providerWorkerUnavailable: 'Activation and manual sync remain unavailable until the reviewed worker/scheduler binding is ready.',
      privateUrlRequired: 'A private export URL is required before activation.',
      adminReviewRequired: 'Admin review is required before activation.',
      providerProposalHistory: 'Provider changes awaiting Admin review', providerProposalSubmitted: 'Provider change submitted for Admin review. Live calendar state is unchanged.',
      locationUnknown: 'Location not specified', allOff: 'All capabilities OFF', assignedHotels: 'properties', loadingAssignments: 'Loading exact assigned Hotels…',
      reviewedPricingIntro: 'Propose exact independent Room prices for Admin review. Live prices do not change when this proposal is submitted.',
      reviewedPricingMatrix: 'Reviewed Room pricing matrix', minimumNights: 'Minimum nights', currentPrice: 'Current price', requestedPrice: 'Requested price',
      previewProposal: 'Preview proposal', submitProposal: 'Submit for Admin review', proposalSubmitted: 'Pricing proposal submitted for Admin review. Live pricing is unchanged.',
      proposalStatus: 'Proposal status', proposalId: 'Proposal ID', roomImpact: 'Room price impact', bundleImpact: '5–8 guest bundle impact',
      commissionReadOnly: 'Commission is server-derived and read-only.', noPricingChanges: 'Change at least one exact Room tier before Preview.',
      pricingProposalHistory: 'Reviewed pricing proposals', pricingControlUnavailable: 'Exact reviewed pricing control is unavailable. No proposal can be prepared.',
      acceptedProposal: 'Accepted', rejectedProposal: 'Rejected', consumed: 'Consumed', expires: 'Expires',
      pendingContactPrivate: 'Customer contact is private at the request stage.', pendingPartnerRequests: 'Requests awaiting your confirmation', acceptPartnerRequest: 'Accept dates', declinePartnerRequest: 'Decline request', declinePartnerReason: 'Reason for declining this request (3–500 characters)', partnerRequestDeclined: 'Request declined. No payment or room allocation was created.', partnerDeclineUncertain: 'The result could not be verified. Reload the inbox before another decision.', partnerRequestAccepted: 'Stay confirmed after a fresh availability check.', partnerRequestAwaitingFee: 'Dates accepted. Awaiting the guest’s verified reservation fee payment.', partnerRequestInboxUnavailable: 'Partner request inbox is unavailable. Refresh before proceeding.', partnerAcceptanceUncertain: 'Confirmation could have succeeded. The inbox was refreshed. Check the reservation status; never click Confirm again without verifying.', partnerAcceptanceReview: 'Accept these dates after reviewing guests and the total? Availability will be checked again. The new reservation fee must be verified before confirmation.',
      totalBookings: 'Visible bookings', upcomingBookings: 'Upcoming', currentRecentBookings: 'Current / recent',
      noBookings: 'No matching bookings are currently available.', noPayments: 'No authorized payment summaries are currently available.',
      bookingDates: 'Stay', bookingStatus: 'Booking status', guestCount: 'Guests', roomAllocation: 'Room allocation',
      customerPays: 'Customer pays', amountPaid: 'Paid', amountRemaining: 'Remaining', paymentState: 'Payment state',
      bookingConfirmed: 'Confirmed', bookingPending: 'Pending', bookingCancelled: 'Cancelled', bookingCompleted: 'Completed',
      paymentPaid: 'Paid', paymentPartiallyPaid: 'Partially paid', paymentUnpaid: 'Unpaid', paymentPending: 'Pending',
      partnerReceives: 'Partner receives', unavailableValue: 'Unavailable', openBookingManagement: 'Open complete booking management',
      openPaymentManagement: 'Open secure payment management', bookingPresentationUnavailable: 'Booking details are unavailable from the secure read contract.',
      paymentPresentationUnavailable: 'Payment details are unavailable from the secure read contract.', lifecycleTitle: 'Current workspace state',
      pricingPendingLifecycle: 'A pricing proposal is pending Admin review; live customer prices remain unchanged.',
      providerReadyLifecycle: 'A reviewed calendar source has a private URL and is ready for activation.',
      providerSetupLifecycle: 'Provider controls are ready. Create or review a Room source and configure its private export URL before activation.',
      providerActiveLifecycle: 'An external calendar source is active. Only sanitized synchronization status is shown.',
      providerWarningLifecycle: 'An active calendar source reports a safe synchronization warning.',
    },
    pl: {
      openWorkspace: 'Otwórz panel', back: 'Wróć do rezerwacji hotelowych', refresh: 'Odśwież dokładny panel',
      workspace: 'Panel hotelu', loading: 'Ładowanie przypisanego hotelu…', overview: 'Przegląd',
      property: 'Obiekt', rooms: 'Pokoje', pricing: 'Plany i ceny', availability: 'Kalendarz',
      bookings: 'Rezerwacje', payments: 'Płatności', access: 'Dokładny dostęp', publicOff: 'Publiczne działanie legacy pozostaje nadrzędne. Flagi Hotels V2 są WYŁĄCZONE.',
      adminReview: 'Zmiany obiektu zapisują się jako propozycja do weryfikacji przez Admina. Nie zmieniają publicznego hotelu.',
      noUpload: 'Można wybierać tylko istniejące media zarządzane przez Admina. Wysyłanie plików nie jest dostępne na tym etapie.',
      review: 'Sprawdź', reviewTitle: 'Sprawdź dokładną zmianę hotelu', cancel: 'Anuluj', save: 'Zapisz sprawdzoną zmianę',
      noChange: 'Brak zmiany semantycznej. Nie ma nic do zapisania.', saved: 'Sprawdzona zmiana zapisana. Dokładny panel został odświeżony.',
      stale: 'Stan zmienił się po weryfikacji. Odśwież i sprawdź ponownie; niczego nie ponowiono automatycznie.',
      unavailable: 'Ta możliwość nie jest dostępna dla dokładnego przypisania.', future: 'Ta możliwość jest zapisana, ale pozostaje niedostępna na tym etapie.',
      existingFlow: 'Otwórz istniejący proces', technical: 'Diagnostyka techniczna', reason: 'Powód dla Admina/audytu',
      content: 'Propozycja treści obiektu', photos: 'Zdjęcia obiektu', editContent: 'Edytuj treść',
      editPhotos: 'Edytuj zdjęcia', editStructure: 'Edytuj strukturę', createRoom: 'Utwórz szkic pokoju',
      roomContent: 'Treść pokoju', roomPhotos: 'Zdjęcia pokoju', roomStructure: 'Struktura pokoju',
      basePrice: 'Bazowa cena pokoju za noc', sharedTier: 'Cena progu wspólnego harmonogramu', directTier: 'Cena niezależnego progu obłożenia', exactDate: 'Cena za noc dla dokładnej daty',
      customerPrice: 'Cena klienta', commission: 'Prowizja CyprusEye', partnerNet: 'Kwota Partnera', readOnly: 'Wynik serwera tylko do odczytu',
      stayPreview: 'Podgląd komercyjny pobytu', previewStay: 'Wyświetl dokładny pobyt', notCalculated: 'Nie obliczono',
      dailyInventory: 'Dzienny stan sprzedaży', set: 'Ustaw', clear: 'Wyczyść', unchanged: 'Bez zmiany', closed: 'Zamknięte', open: 'Otwarte',
      pendingReview: 'Oczekuje na Admina', blocked: 'Zmiana zablokowana przez kontrakt serwera',
      language: 'Język panelu', empty: 'Brak konfiguracji w tej sekcji.', impacted: 'Dokładny zakres wpływu',
      amenities: 'Udogodnienia', latitude: 'Szerokość geograficzna', longitude: 'Długość geograficzna', photo: 'Zdjęcie', cover: 'Okładka', order: 'Kolejność',
      code: 'Kod', maximumOccupancy: 'Maksymalna liczba gości', bathrooms: 'Łazienki', size: 'Powierzchnia m²', baseInventory: 'Bazowy stan', inventoryMode: 'Tryb inwentarza',
      capacityAdults: 'Miejsca dla dorosłych', capacityChildren: 'Miejsca dla dzieci', sortOrder: 'Kolejność', pooled: 'Wspólny', unitized: 'Jednostkowy',
      bedConfiguration: 'Konfiguracja łóżek', bedType: 'Rodzaj łóżka', quantity: 'Liczba', addBed: 'Dodaj łóżko', remove: 'Usuń',
      notConfirmed: 'Wymaga weryfikacji — niepotwierdzone', fieldConfigured: 'Skonfigurowano', photosCount: 'zdjęć', amenitiesCount: 'udogodnień',
      splitNotConfirmed: 'Podział dorośli/dzieci wymaga weryfikacji', noneConfigured: 'brak skonfigurowanych',
      confirmed: 'Potwierdzone', missingUnknown: 'Brak / nieznane',
      singleBed: 'Pojedyncze', doubleBed: 'Podwójne', sofaBed: 'Sofa', bunkBed: 'Piętrowe', kingBed: 'King', queenBed: 'Queen', otherBed: 'Inne',
      bedLabelRequired: 'Dodaj co najmniej jedną nazwę językową dla innego łóżka.',
      bedConfigurationInvalid: 'Każde łóżko wymaga prawidłowego typu i pełnej liczby od 1 do 20.',
      priceField: 'Pole ceny', exactProduct: 'Dokładny produkt', stayDate: 'Data pobytu', nightlyPrice: 'Cena za noc',
      checkIn: 'Przyjazd', checkOut: 'Wyjazd', adults: 'Dorośli', childAges: 'Wiek dzieci', ratePlan: 'Plan taryfowy', room: 'Pokój', allocation: 'Reguła przydziału', automatic: 'Automatycznie',
      sellableUnits: 'Jednostki do sprzedaży', units: 'Liczba jednostek', closure: 'Zamknięcie', expiry: 'Wygaśnięcie', futureExpiry: 'Przyszłe wygaśnięcie', before: 'Przed', after: 'Po',
      active: 'Aktywny', inactive: 'Nieaktywny', draft: 'Szkic', disabled: 'Wyłączony', requiresReview: 'Wymaga weryfikacji', reviewed: 'Zweryfikowany', guests: 'gości', nights: 'nocy',
      authoritativeOnly: 'Edycja ceny bazowej jest dostępna tylko dla produktów, dla których cena bazowa jest źródłem nadrzędnym.', coverError: 'Zdjęcie okładkowe musi pozostać wśród wybranych zdjęć.',
      expiryError: 'Wybierz prawidłowe wygaśnięcie ściśle w przyszłości.', contractImmutable: 'Ten kontrakt cenowy hotelu jest niezmienny dla Partnera.',
      exactDateExampleRequired: 'Przed utworzeniem nowej ceny dla dokładnej daty wyświetl i zachowaj udany dokładny pobyt obejmujący ten produkt oraz tę datę.',
      upload: 'Wyślij wybrane zdjęcia', uploading: 'Wysyłanie zoptymalizowanych zdjęć WebP…', uploadReady: 'Wysłane zdjęcia dodano. Sprawdź i zapisz, aby je dołączyć.',
      uploadPartial: 'Wysłano tylko część zdjęć. Niczego nie ponowiono ani nie usunięto. Udane zdjęcia są widoczne poniżej; sprawdź je przed weryfikacją.',
      uploadOutputTooLarge: 'Zoptymalizowane zdjęcie WebP musi być niepuste i nie może przekraczać 10 MB.',
      title: 'Nazwa', name: 'Nazwa', description: 'Opis', floor: 'Piętro', city: 'Miasto', addressLine: 'Adres', district: 'Dzielnica / obszar', postalCode: 'Kod pocztowy', country: 'Kraj', mapsUrl: 'Adres Google Maps',
      bookingChanges: 'Zmiany rezerwacji', stripeOnboarding: 'Konfiguracja Stripe', update: 'Aktualizacja', create: 'Utworzenie', upsert: 'Utworzenie lub aktualizacja',
      openStripeConnect: 'Otwórz Stripe Connect', stripeVerificationExpired: 'Weryfikacja platformy wygasła',
      commissionBasis: 'Podstawa prowizji', exampleBefore: 'Przykładowy pobyt przed zmianą', exampleAfter: 'Przykładowy pobyt po zmianie',
      percentBooking: 'wartości rezerwacji', perRoomNight: 'za przydzielony pokój za noc pobytu',
      ratePlans: 'Plany taryfowe', roomRateProducts: 'Produkty cen pokoi', commissionPolicy: 'Zasada prowizji CyprusEye',
      pricingSource: 'Źródło ceny', currentNightlyPrice: 'Bieżąca cena klienta za noc', editableBasePrice: 'Cena bazowa edytowalna po weryfikacji',
      tierOwnedPrice: 'Ceną zarządza zweryfikowany harmonogram lub próg obłożenia', immutableCommercialRule: 'Niezmienna zasada handlowa zwrócona przez serwer',
      exactStayCustomerTotal: 'Dokładna suma klienta za pobyt', customerSellingPrice: 'Cena sprzedaży dla klienta za sprawdzaną jednostkę ceny',
      mediaUnavailable: 'Wysyłanie mediów hotelowych Partnera jest niedostępne.',
      externalCalendars: 'Kalendarze zewnętrzne', externalCalendarCreate: 'Dodaj źródło dostawcy', externalCalendarEdit: 'Edytuj źródło',
      calendarProvider: 'Dostawca', bookingCom: 'Booking.com', airbnb: 'Airbnb', genericIcal: 'Ogólny iCal',
      calendarProviderNote: 'Wszystkie opcje dostawcy używają adresu eksportu ICS. Dostawca jest zapisywany niezależnie od kodu źródła.',
      wizardTitle: "Połącz kalendarz — prosty kreator",
      wizardIntro: "Najpierw wyślij zgłoszenie do administratora. Po zatwierdzeniu dodasz prywatny link eksportu. To nie włącza automatycznie synchronizacji ani rezerwacji.",
      wizardIntroDirect: "Dodaj kalendarz bezpośrednio do przypisanego hotelu, bez indywidualnej zgody administratora. Następnie ustaw prywatny URL, włącz źródło i wykonaj synchronizację. Automatyczna rezerwacja wymaga potwierdzonego zakresu dostępności; bez niego pobyty pozostają na zapytanie.",
      wizardAirbnbDirect: "Airbnb: Kalendarz → Twoja oferta → Dostępność → Połącz kalendarze → Połącz z inną stroną → skopiuj link eksportu. Ustaw go po zapisaniu źródła.",
      wizardNextDirect: "Po zapisaniu: Ustaw URL → Włącz → Uruchom ręczną synchronizację. Udany import potwierdza połączenie. Dla automatycznej dostępności użyj interwału 15 minut; wymagane jest również potwierdzenie zakresu dat.",
      wizardSubmitDirect: "3. Sprawdź i zapisz źródło",
      directSaved: "Zmiana kalendarza została zapisana. Połączenie będzie potwierdzone dopiero po udanym imporcie dostępności.",
      wizardProvider: "1. Wybierz platformę",
      wizardRoom: "2. Przypisz apartament",
      wizardPlaceholder: "Wybierz właściwy apartament",
      wizardAirbnb: "Airbnb: Kalendarz → Twoja oferta → Dostępność → Połącz kalendarze → Połącz z inną stroną → skopiuj link eksportu. Dodaj go tutaj dopiero po zatwierdzeniu.",
      wizardBooking: "Booking.com Extranet: Kalendarz i ceny (lub Ceny i dostępność) → Synchronizuj kalendarze → Eksportuj kalendarz / Kopiuj link. Ta opcja nie jest dostępna dla każdego obiektu.",
      wizardIcal: "Znajdź prywatny link eksportu/subskrypcji iCal/ICS w swoim kalendarzu. Zwykły link do strony rezerwacji nie wystarczy.",
      wizardLinkAirbnb: "Instrukcja Airbnb",
      wizardLinkBooking: "Film instruktażowy Booking.com",
      wizardAdvanced: "Ustawienia zaawansowane — opcjonalnie",
      wizardCode: "Kod źródła — generowany automatycznie",
      wizardUnitsNote: "Domyślnie jedno wydarzenie blokuje jedną jednostkę. Jeśli typ pokoju obejmuje wiele jednostek, sprawdź to mapowanie przed zatwierdzeniem.",
      wizardReason: "Dodanie kalendarza zewnętrznego",
      wizardSubmit: "3. Sprawdź zgłoszenie do administratora",
      wizardNext: "Po akceptacji administratora wybierz „Dodaj prywatny link” przy nowym źródle poniżej. Link nie będzie później wyświetlany. Aktywacja i synchronizacja wymagają dalszych kroków.",
      wizardChooseHint: "Wybierz platformę, żeby zobaczyć instrukcję eksportu.",
      wizardWarning: "iCal to okresowy import, nie natychmiastowe dwukierunkowe połączenie API.",
      configured: 'Skonfigurowano (URL ukryty)', notConfigured: 'Nie skonfigurowano', setUrl: 'Ustaw URL', rotateUrl: 'Obróć URL', clearUrl: 'Usuń URL',
      enableSource: 'Włącz', disableSource: 'Wyłącz', triggerSync: 'Uruchom ręczną synchronizację', activationOff: 'Włączenie jest niedostępne, gdy globalna flaga kalendarza zewnętrznego jest WYŁĄCZONA.',
      syncUnavailable: 'Ręczna synchronizacja wymaga włączonego źródła i globalnej aktywacji.',
      intervalMinutes: 'Interwał synchronizacji (minuty)', unitsPerEvent: 'Jednostki na zdarzenie', priority: 'Priorytet', health: 'Oczyszczony stan synchronizacji',
      attempts: 'Ostatnia próba', success: 'Ostatni sukces', failure: 'Ostatni błąd', events: 'Zdarzenia', activeEvents: 'Aktywne zdarzenia', blocks: 'Blokady',
      calendarUrl: 'Prywatny adres HTTPS iCal', calendarUrlNeverShown: 'URL jest wysyłany tylko dla tego sprawdzonego zapisu i nigdy nie jest ponownie wyświetlany.',
      never_synced: 'Nigdy nie synchronizowano', healthy: 'Prawidłowy', degraded: 'Pogorszony', syncing: 'Synchronizacja',
      providerUnavailable: 'Kontrolki dostawców są tylko do odczytu do czasu instalacji zweryfikowanego etapu dostawców.',
      providerWorkerUnavailable: 'Aktywacja i synchronizacja ręczna pozostają niedostępne do czasu gotowości zweryfikowanego powiązania worker/harmonogram.',
      privateUrlRequired: 'Przed aktywacją wymagany jest prywatny adres eksportu.',
      adminReviewRequired: 'Przed aktywacją wymagana jest weryfikacja przez Admina.',
      providerProposalHistory: 'Zmiany dostawców oczekujące na Admina', providerProposalSubmitted: 'Zmianę dostawcy wysłano do Admina. Bieżący stan kalendarza nie uległ zmianie.',
      locationUnknown: 'Nie podano lokalizacji', allOff: 'Wszystkie możliwości WYŁĄCZONE', assignedHotels: 'dokładnie przypisanych hoteli', loadingAssignments: 'Ładowanie dokładnie przypisanych hoteli…',
      reviewedPricingIntro: 'Zaproponuj dokładne ceny niezależnych pokoi do weryfikacji przez Admina. Wysłanie propozycji nie zmienia bieżących cen.',
      reviewedPricingMatrix: 'Macierz cen pokoju do weryfikacji', minimumNights: 'Minimalna liczba nocy', currentPrice: 'Bieżąca cena', requestedPrice: 'Proponowana cena',
      previewProposal: 'Wyświetl propozycję', submitProposal: 'Wyślij do Admina', proposalSubmitted: 'Propozycję cen wysłano do weryfikacji przez Admina. Bieżące ceny nie uległy zmianie.',
      proposalStatus: 'Status propozycji', proposalId: 'Identyfikator propozycji', roomImpact: 'Wpływ na cenę pokoju', bundleImpact: 'Wpływ na pakiet dla 5–8 gości',
      commissionReadOnly: 'Prowizja jest wyliczana przez serwer i tylko do odczytu.', noPricingChanges: 'Przed podglądem zmień co najmniej jeden dokładny próg pokoju.',
      pricingProposalHistory: 'Propozycje cen do weryfikacji', pricingControlUnavailable: 'Dokładna kontrola cen do weryfikacji jest niedostępna. Nie można przygotować propozycji.',
      acceptedProposal: 'Zaakceptowana', rejectedProposal: 'Odrzucona', consumed: 'Rozpatrzona', expires: 'Wygasa',
      pendingContactPrivate: 'Dane kontaktowe klienta są ukryte na etapie zapytania.', pendingPartnerRequests: 'Zapytania czekające na Twoje potwierdzenie', acceptPartnerRequest: 'Zaakceptuj termin', declinePartnerRequest: 'Odrzuć zapytanie', declinePartnerReason: 'Powód odrzucenia zapytania (3–500 znaków)', partnerRequestDeclined: 'Zapytanie odrzucono. Nie utworzono płatności ani przydziału apartamentu.', partnerDeclineUncertain: 'Nie udało się potwierdzić wyniku. Odśwież listę przed kolejną decyzją.', partnerRequestAccepted: 'Pobyt potwierdzono po ponownej kontroli dostępności.', partnerRequestAwaitingFee: 'Termin zaakceptowany. Oczekiwanie na zweryfikowaną opłatę rezerwacyjną klienta.', partnerRequestInboxUnavailable: 'Lista zapytań Partnera jest niedostępna. Odśwież przed kolejną operacją.', partnerAcceptanceUncertain: 'Potwierdzenie mogło się udać. Odświeżono listę. Sprawdź status rezerwacji — nie potwierdzaj ponownie bez weryfikacji.', partnerAcceptanceReview: 'Zaakceptować termin po sprawdzeniu gości i końcowej ceny? Dostępność zostanie ponownie sprawdzona. Potwierdzenie pobytu wymaga weryfikacji opłaty rezerwacyjnej.',
      totalBookings: 'Widoczne rezerwacje', upcomingBookings: 'Nadchodzące', currentRecentBookings: 'Bieżące / ostatnie',
      noBookings: 'Obecnie nie ma pasujących rezerwacji.', noPayments: 'Obecnie nie ma dostępnych podsumowań płatności w tym zakresie uprawnień.',
      bookingDates: 'Pobyt', bookingStatus: 'Status rezerwacji', guestCount: 'Goście', roomAllocation: 'Przydział pokoi',
      customerPays: 'Klient płaci', amountPaid: 'Zapłacono', amountRemaining: 'Pozostało', paymentState: 'Stan płatności',
      bookingConfirmed: 'Potwierdzona', bookingPending: 'Oczekująca', bookingCancelled: 'Anulowana', bookingCompleted: 'Zakończona',
      paymentPaid: 'Zapłacono', paymentPartiallyPaid: 'Częściowo zapłacono', paymentUnpaid: 'Niezapłacona', paymentPending: 'Oczekuje',
      partnerReceives: 'Partner otrzymuje', unavailableValue: 'Niedostępne', openBookingManagement: 'Otwórz pełną obsługę rezerwacji',
      openPaymentManagement: 'Otwórz bezpieczną obsługę płatności', bookingPresentationUnavailable: 'Szczegóły rezerwacji są niedostępne w bezpiecznym kontrakcie odczytu.',
      paymentPresentationUnavailable: 'Szczegóły płatności są niedostępne w bezpiecznym kontrakcie odczytu.', lifecycleTitle: 'Bieżący stan panelu',
      pricingPendingLifecycle: 'Propozycja ceny oczekuje na akceptację Admina; aktualne ceny dla klientów nie uległy zmianie.',
      providerReadyLifecycle: 'Zweryfikowane źródło kalendarza ma prywatny URL i jest gotowe do aktywacji.',
      providerSetupLifecycle: 'Kontrolki dostawców są gotowe. Utwórz lub zweryfikuj źródło Pokoju i skonfiguruj jego prywatny adres eksportu przed aktywacją.',
      providerActiveLifecycle: 'Źródło kalendarza zewnętrznego jest aktywne. Widoczny jest wyłącznie bezpieczny stan synchronizacji.',
      providerWarningLifecycle: 'Aktywne źródło kalendarza zgłasza bezpieczne ostrzeżenie synchronizacji.',
    },
    he: {
      openWorkspace: 'פתיחת סביבת העבודה', back: 'חזרה להזמנות המלון', refresh: 'רענון סביבת העבודה המדויקת',
      workspace: 'סביבת עבודה למלון', loading: 'טוען את המלון המשויך המדויק…', overview: 'סקירה',
      property: 'נכס', rooms: 'חדרים', pricing: 'תוכניות ומחירים', availability: 'לוח שנה',
      bookings: 'הזמנות', payments: 'תשלומים', access: 'גישה מדויקת', publicOff: 'ההתנהגות הציבורית הישנה נשארת סמכותית. דגלי Hotels V2 כבויים.',
      adminReview: 'שינויי הנכס נשמרים כהצעה לבדיקת מנהל ואינם משנים את המלון הציבורי.',
      noUpload: 'אפשר לבחור רק מדיה קיימת שמנוהלת בידי Admin. העלאה אינה זמינה בשלב זה.',
      review: 'בדיקה', reviewTitle: 'בדיקת שינוי מדויק במלון', cancel: 'ביטול', save: 'שמירת השינוי שנבדק',
      noChange: 'אין שינוי סמנטי. אין מה לשמור.', saved: 'השינוי שנבדק נשמר וסביבת העבודה המדויקת רועננה.',
      stale: 'המצב השתנה לאחר הבדיקה. יש לרענן ולבדוק מחדש; דבר לא נוסה שוב אוטומטית.',
      unavailable: 'יכולת זו אינה זמינה לשיוך המדויק.', future: 'יכולת זו רשומה אך אינה זמינה בשלב זה.',
      existingFlow: 'פתיחת התהליך הקיים', technical: 'אבחון טכני', reason: 'סיבה עבור Admin/ביקורת',
      content: 'הצעת תוכן לנכס', photos: 'תמונות הנכס', editContent: 'עריכת תוכן',
      editPhotos: 'עריכת תמונות', editStructure: 'עריכת מבנה', createRoom: 'יצירת טיוטת חדר',
      roomContent: 'תוכן החדר', roomPhotos: 'תמונות החדר', roomStructure: 'מבנה החדר',
      basePrice: 'מחיר בסיס ללילה', sharedTier: 'מחיר מדרגה בלוח משותף', directTier: 'מחיר מדרגת תפוסה עצמאית', exactDate: 'מחיר ללילה בתאריך מדויק',
      customerPrice: 'מחיר ללקוח', commission: 'עמלת CyprusEye', partnerNet: 'נטו לשותף', readOnly: 'תוצאת שרת לקריאה בלבד',
      stayPreview: 'תצוגה מסחרית לשהייה', previewStay: 'תצוגת שהייה מדויקת', notCalculated: 'לא חושב',
      dailyInventory: 'מלאי יומי', set: 'הגדרה', clear: 'ניקוי', unchanged: 'ללא שינוי', closed: 'סגור', open: 'פתוח',
      pendingReview: 'ממתין לבדיקת Admin', blocked: 'השינוי נחסם לפי חוזה השרת',
      language: 'שפת סביבת העבודה', empty: 'אין הגדרה בחלק זה.', impacted: 'היקף ההשפעה המדויק',
      amenities: 'מתקנים', latitude: 'קו רוחב', longitude: 'קו אורך', photo: 'תמונה', cover: 'תמונת שער', order: 'סדר',
      code: 'קוד', maximumOccupancy: 'תפוסה מרבית', bathrooms: 'חדרי רחצה', size: 'גודל במ״ר', baseInventory: 'מלאי בסיס', inventoryMode: 'מצב מלאי',
      capacityAdults: 'קיבולת מבוגרים', capacityChildren: 'קיבולת ילדים', sortOrder: 'סדר מיון', pooled: 'מאוגד', unitized: 'לפי יחידות',
      bedConfiguration: 'תצורת מיטות', bedType: 'סוג מיטה', quantity: 'כמות', addBed: 'הוספת מיטה', remove: 'הסרה',
      notConfirmed: 'דורש בדיקה — לא אושר', fieldConfigured: 'מוגדר', photosCount: 'תמונות', amenitiesCount: 'מתקנים',
      splitNotConfirmed: 'חלוקת מבוגרים/ילדים דורשת בדיקה', noneConfigured: 'לא הוגדרו',
      confirmed: 'מאושר', missingUnknown: 'חסר / לא ידוע',
      singleBed: 'יחיד', doubleBed: 'זוגי', sofaBed: 'ספה נפתחת', bunkBed: 'קומתיים', kingBed: 'קינג', queenBed: 'קווין', otherBed: 'אחר',
      bedLabelRequired: 'יש להוסיף לפחות שם מקומי אחד למיטה מסוג אחר.',
      bedConfigurationInvalid: 'כל מיטה דורשת סוג תקין וכמות שלמה מ-1 עד 20.',
      priceField: 'שדה מחיר', exactProduct: 'מוצר מדויק', stayDate: 'תאריך שהייה', nightlyPrice: 'מחיר ללילה',
      checkIn: 'הגעה', checkOut: 'עזיבה', adults: 'מבוגרים', childAges: 'גילי ילדים', ratePlan: 'תוכנית תעריף', room: 'חדר', allocation: 'כלל הקצאה', automatic: 'אוטומטי',
      sellableUnits: 'יחידות למכירה', units: 'יחידות', closure: 'סגירה', expiry: 'תפוגה', futureExpiry: 'תפוגה עתידית', before: 'לפני', after: 'אחרי',
      active: 'פעיל', inactive: 'לא פעיל', draft: 'טיוטה', disabled: 'מושבת', requiresReview: 'דורש בדיקה', reviewed: 'נבדק', guests: 'אורחים', nights: 'לילות',
      authoritativeOnly: 'עריכת מחיר בסיס זמינה רק למוצרים שבהם מחיר הבסיס הוא המקור הסמכותי.', coverError: 'תמונת השער חייבת להישאר בין התמונות שנבחרו.',
      expiryError: 'יש לבחור תאריך תפוגה תקין שנמצא בעתיד.', contractImmutable: 'חוזה התמחור של מלון זה נעול לעריכת שותף.',
      exactDateExampleRequired: 'לפני יצירת מחיר חדש לתאריך מדויק, יש להציג ולשמור שהייה מדויקת ומוצלחת שכוללת את מוצר החדר ואת התאריך הזה.',
      upload: 'העלאת התמונות שנבחרו', uploading: 'מעלה תמונות WebP ממוטבות…', uploadReady: 'התמונות שהועלו נוספו. יש לבדוק ולשמור כדי לצרף אותן.',
      uploadPartial: 'רק חלק מהתמונות הועלו. לא בוצע ניסיון חוזר ולא נמחק דבר. התמונות שהצליחו נשארו למטה; יש לבדוק אותן לפני Review.',
      uploadOutputTooLarge: 'תמונת WebP הממוטבת חייבת להיות לא ריקה ובגודל של עד 10 MB.',
      title: 'שם', name: 'שם', description: 'תיאור', floor: 'קומה', city: 'עיר', addressLine: 'כתובת', district: 'אזור', postalCode: 'מיקוד', country: 'מדינה', mapsUrl: 'כתובת Google Maps',
      bookingChanges: 'שינויים בהזמנה', stripeOnboarding: 'הגדרת Stripe', update: 'עדכון', create: 'יצירה', upsert: 'יצירה או עדכון',
      openStripeConnect: 'פתיחת Stripe Connect', stripeVerificationExpired: 'תוקף אימות הפלטפורמה פג',
      commissionBasis: 'בסיס עמלה', exampleBefore: 'שהייה לדוגמה לפני השינוי', exampleAfter: 'שהייה לדוגמה אחרי השינוי',
      percentBooking: 'מסכום ההזמנה', perRoomNight: 'לכל חדר מוקצה לכל ליל שכירות',
      ratePlans: 'תוכניות מחיר', roomRateProducts: 'מוצרי מחיר לחדר', commissionPolicy: 'מדיניות עמלת CyprusEye',
      pricingSource: 'מקור המחיר', currentNightlyPrice: 'מחיר הלקוח הנוכחי ללילה', editableBasePrice: 'מחיר הבסיס ניתן לעריכה לאחר בדיקה',
      tierOwnedPrice: 'המחיר מנוהל בידי לוח או מדרגת תפוסה שנבדקו', immutableCommercialRule: 'כלל מסחרי בלתי ניתן לשינוי שהוחזר מהשרת',
      exactStayCustomerTotal: 'סכום הלקוח המדויק לשהייה', customerSellingPrice: 'מחיר המכירה ללקוח עבור יחידת המחיר הנבדקת',
      mediaUnavailable: 'העלאת מדיה למלון השותף אינה זמינה.',
      externalCalendars: 'יומנים חיצוניים', externalCalendarCreate: 'הוספת מקור ספק', externalCalendarEdit: 'עריכת מקור',
      calendarProvider: 'ספק', bookingCom: 'Booking.com', airbnb: 'Airbnb', genericIcal: 'iCal כללי',
      calendarProviderNote: 'כל אפשרויות הספק משתמשות בכתובת יצוא ICS. הספק נשמר בנפרד מקוד המקור.',
      wizardTitle: "חיבור יומן — אשף פשוט",
      wizardIntro: "ראשית שולחים בקשה לאישור מנהל. לאחר האישור מוסיפים קישור יצוא פרטי. הפעולה אינה מפעילה אוטומטית סנכרון או הזמנות.",
      wizardIntroDirect: "מוסיפים מקור יומן ישירות למלון המשויך, ללא אישור מנהל נפרד. לאחר מכן מגדירים קישור פרטי, מפעילים ומסנכרנים. הזמנה אוטומטית דורשת טווח זמינות מאומת; בלעדיו ההזמנות נשארות בבקשה.",
      wizardAirbnbDirect: "Airbnb: יומן → הנכס → זמינות → חיבור יומנים → חיבור לאתר אחר → העתקת קישור הייצוא. הגדירו את הקישור בכרטיס המקור לאחר השמירה.",
      wizardNextDirect: "לאחר השמירה: הגדרת קישור → הפעלה → סנכרון ידני. ייבוא מוצלח מאמת את החיבור. לזמינות אוטומטית השתמשו במרווח של 15 דקות; נדרש גם טווח תאריכים מאומת.",
      wizardSubmitDirect: "3. בדיקה ושמירת מקור היומן",
      directSaved: "השינוי ביומן נשמר. החיבור יאושר רק לאחר ייבוא זמינות מוצלח.",
      wizardProvider: "1. בחרו פלטפורמה",
      wizardRoom: "2. התאימו את הדירה",
      wizardPlaceholder: "בחרו את הדירה הנכונה",
      wizardAirbnb: "Airbnb: יומן → הנכס → זמינות → חיבור יומנים → חיבור לאתר אחר → העתיקו קישור יצוא. מוסיפים את הקישור לאחר אישור מנהל.",
      wizardBooking: "באקסטרנט של Booking.com: יומן ותמחור (או תעריפים וזמינות) → סנכרון יומנים → יצוא יומן / העתקת קישור. האפשרות אינה זמינה לכל נכס.",
      wizardIcal: "מצאו במערכת היומן קישור יצוא או מנוי iCal/ICS פרטי. כתובת רגילה של דף הזמנה אינה מספיקה.",
      wizardLinkAirbnb: "עזרה של Airbnb",
      wizardLinkBooking: "סרטון הדרכה של Booking.com",
      wizardAdvanced: "הגדרות מתקדמות — רשות",
      wizardCode: "קוד מקור — נוצר אוטומטית",
      wizardUnitsNote: "כברירת מחדל אירוע אחד חוסם יחידה אחת. אם סוג החדר כולל מספר יחידות, בדקו את המיפוי לפני האישור.",
      wizardReason: "הוספת יומן חיצוני",
      wizardSubmit: "3. בדיקת בקשה לאישור מנהל",
      wizardNext: "לאחר אישור המנהל בחרו הוספת קישור פרטי בכרטיס המקור החדש. הקישור לא יוצג שוב. ההפעלה והסנכרון הם שלבים נפרדים.",
      wizardChooseHint: "בחרו פלטפורמה להצגת הוראות הייצוא.",
      wizardWarning: "iCal הוא יבוא תקופתי, ולא חיבור API דו־כיווני בזמן אמת.",
      configured: 'מוגדר (הכתובת מוסתרת)', notConfigured: 'לא מוגדר', setUrl: 'הגדרת כתובת', rotateUrl: 'החלפת כתובת', clearUrl: 'מחיקת כתובת',
      enableSource: 'הפעלה', disableSource: 'השבתה', triggerSync: 'הפעלת סנכרון ידני', activationOff: 'אי אפשר להפעיל כל עוד הדגל הגלובלי של יומן חיצוני כבוי.',
      syncUnavailable: 'סנכרון ידני דורש מקור פעיל והפעלה גלובלית.',
      intervalMinutes: 'מרווח סנכרון (דקות)', unitsPerEvent: 'יחידות לאירוע', priority: 'עדיפות', health: 'מצב סנכרון מסונן',
      attempts: 'ניסיון אחרון', success: 'הצלחה אחרונה', failure: 'כשל אחרון', events: 'אירועים', activeEvents: 'אירועים פעילים', blocks: 'חסימות',
      calendarUrl: 'כתובת iCal פרטית ב-HTTPS', calendarUrlNeverShown: 'הכתובת נשלחת רק בשמירה שנבדקה ואינה מוצגת שוב.',
      never_synced: 'טרם סונכרן', healthy: 'תקין', degraded: 'פגום', syncing: 'בסנכרון',
      providerUnavailable: 'בקרות הספק הן לקריאה בלבד עד להתקנת שלב הספק שנבדק.',
      providerWorkerUnavailable: 'הפעלה וסנכרון ידני אינם זמינים עד שמוכן חיבור ה-worker/מתזמן שנבדק.',
      privateUrlRequired: 'נדרשת כתובת יצוא פרטית לפני הפעלה.',
      adminReviewRequired: 'נדרשת בדיקת Admin לפני הפעלה.',
      providerProposalHistory: 'שינויי ספק הממתינים לבדיקת Admin', providerProposalSubmitted: 'שינוי הספק נשלח לבדיקת Admin. מצב היומן החי לא השתנה.',
      locationUnknown: 'לא צוין מיקום', allOff: 'כל היכולות כבויות', assignedHotels: 'מלונות משויכים מדויקים', loadingAssignments: 'טוען מלונות משויכים מדויקים…',
      reviewedPricingIntro: 'הצעת מחירים מדויקים לחדרים עצמאיים לבדיקת Admin. השליחה אינה משנה את המחירים החיים.',
      reviewedPricingMatrix: 'מטריצת תמחור חדרים לבדיקה', minimumNights: 'מינימום לילות', currentPrice: 'מחיר נוכחי', requestedPrice: 'מחיר מבוקש',
      previewProposal: 'תצוגה מקדימה להצעה', submitProposal: 'שליחה לבדיקת Admin', proposalSubmitted: 'הצעת התמחור נשלחה לבדיקת Admin. התמחור החי לא השתנה.',
      proposalStatus: 'סטטוס הצעה', proposalId: 'מזהה הצעה', roomImpact: 'השפעה על מחיר החדר', bundleImpact: 'השפעה על חבילה ל־5–8 אורחים',
      commissionReadOnly: 'העמלה מחושבת בשרת ומוצגת לקריאה בלבד.', noPricingChanges: 'יש לשנות לפחות מדרגת חדר מדויקת אחת לפני התצוגה המקדימה.',
      pricingProposalHistory: 'הצעות תמחור לבדיקה', pricingControlUnavailable: 'בקרת התמחור המדויקת אינה זמינה. לא ניתן להכין הצעה.',
      acceptedProposal: 'אושרה', rejectedProposal: 'נדחתה', consumed: 'טופלה', expires: 'תפוגה',
      pendingContactPrivate: 'פרטי הקשר של הלקוח מוסתרים בשלב הבקשה.', pendingPartnerRequests: 'בקשות שממתינות לאישור שלך', acceptPartnerRequest: 'אישור התאריכים', declinePartnerRequest: 'דחיית הבקשה', declinePartnerReason: 'סיבת הדחייה (3–500 תווים)', partnerRequestDeclined: 'הבקשה נדחתה. לא נוצר תשלום או הקצאת חדר.', partnerDeclineUncertain: 'לא ניתן לאמת את התוצאה. יש לרענן את הרשימה לפני החלטה נוספת.', partnerRequestAccepted: 'השהייה אושרה לאחר בדיקת זמינות חוזרת.', partnerRequestAwaitingFee: 'התאריכים אושרו. ממתינים לאימות תשלום דמי ההזמנה של האורח.', partnerRequestInboxUnavailable: 'תיבת הבקשות אינה זמינה. יש לרענן לפני פעולה נוספת.', partnerAcceptanceUncertain: 'ייתכן שהאישור הצליח. הרשימה רועננה. יש לבדוק את מצב ההזמנה ולא לאשר שוב ללא אימות.', partnerAcceptanceReview: 'לאשר את התאריכים לאחר בדיקת האורחים והמחיר? הזמינות תיבדק מחדש. אישור השהייה מחייב אימות תשלום דמי ההזמנה.',
      totalBookings: 'הזמנות מוצגות', upcomingBookings: 'קרובות', currentRecentBookings: 'נוכחיות / אחרונות',
      noBookings: 'אין כרגע הזמנות תואמות.', noPayments: 'אין כרגע סיכומי תשלום מורשים להצגה.',
      bookingDates: 'שהייה', bookingStatus: 'סטטוס הזמנה', guestCount: 'אורחים', roomAllocation: 'הקצאת חדרים',
      customerPays: 'הלקוח משלם', amountPaid: 'שולם', amountRemaining: 'נותר', paymentState: 'מצב תשלום',
      bookingConfirmed: 'מאושרת', bookingPending: 'ממתינה', bookingCancelled: 'בוטלה', bookingCompleted: 'הושלמה',
      paymentPaid: 'שולם', paymentPartiallyPaid: 'שולם חלקית', paymentUnpaid: 'לא שולם', paymentPending: 'ממתין',
      partnerReceives: 'השותף מקבל', unavailableValue: 'לא זמין', openBookingManagement: 'פתיחת ניהול ההזמנה המלא',
      openPaymentManagement: 'פתיחת ניהול התשלום המאובטח', bookingPresentationUnavailable: 'פרטי ההזמנה אינם זמינים מחוזה הקריאה המאובטח.',
      paymentPresentationUnavailable: 'פרטי התשלום אינם זמינים מחוזה הקריאה המאובטח.', lifecycleTitle: 'מצב סביבת העבודה הנוכחי',
      pricingPendingLifecycle: 'הצעת מחיר ממתינה לבדיקת Admin; המחירים החיים ללקוחות לא השתנו.',
      providerReadyLifecycle: 'למקור יומן שנבדק יש כתובת פרטית והוא מוכן להפעלה.',
      providerSetupLifecycle: 'בקרות הספק מוכנות. יש ליצור או לבדוק מקור לחדר ולהגדיר את כתובת היצוא הפרטית שלו לפני הפעלה.',
      providerActiveLifecycle: 'מקור יומן חיצוני פעיל. מוצג רק מצב סנכרון מסונן ובטוח.',
      providerWarningLifecycle: 'מקור יומן פעיל מציג אזהרת סנכרון בטוחה.',
    },
  });

  // Presentation-only copy. Backend permission and review contracts remain in Core/Repository.
  const PORTAL_COPY = {
    en: {
      openCalendar: 'Open calendar', viewBookings: 'View bookings', viewRates: 'Check rates', managePhotos: 'Manage photos',
      accessStatus: 'Status & permissions', updatedAt: 'Updated', confirmedStays: 'Confirmed stays · CyprusEye',
      arriveToday: 'Arrivals today', inHouse: 'Stays tonight', leaveTomorrow: 'Departures tomorrow',
      noArrivals: 'No confirmed arrivals in the next 7 days.', showWeek: 'Show the next 7 days',
      freeUnits: 'Free units per night', stockGuide: '0 means fully booked or closed. A dash means no data. Stay rules still apply.',
      calendarReadFailed: 'Could not verify calendar sync. Check calendars.',
      basicInfo: 'Basic information', locationInfo: 'Location', stayInfo: 'Stay information', proposalHelp: 'Your changes, reviewed', proposalHelpCopy: 'Prepare a proposal here, then review its exact changes before saving. Active property information stays separate until Admin approval.', roomHint: 'Manage room content, photos and structure through the approval workflow.', contentTab: 'Details', photosTab: 'Photos', chooseHotel: 'Choose a property', noHotels: 'No properties assigned yet.', checking: 'Checking…', month: 'Month', unknownDay: 'No availability returned', commercialHint: 'Exact stay and commercial impact are returned by the server when you preview a pricing proposal. No totals are estimated here.', paymentOverview: 'Payment overview', noSources: 'No external calendars configured',
      portalLabel: 'PARTNER PORTAL', permissionsHint: 'The actions available to your assignment',
      approvalNote: 'Some changes need Admin approval before they become active.',
      statusSummary: 'Hotel status summary', overviewSummary: 'Summary of your hotel status and permissions',
      refreshed: 'Workspace refreshed successfully', needHelp: 'Need a hand?', contactSupport: 'Contact support',
      workspaceCard: 'Your hotel management tools.', pricingCard: 'Your current Room pricing.',
      approvalCard: 'Reviewed changes, kept in control.', calendarsCard: 'Your external calendar sources.',
      quickTitle: 'Quick access', menu: 'Open hotel navigation', statusUnavailable: 'Unavailable',
      refresh: 'Refresh workspace', loading: 'Loading your hotel…', access: 'Your permissions',
      workspace: 'Partner workspace', publicOff: 'Partner tools do not publish public booking. Changes follow the available review process.',
      management: 'Hotel management', more: 'More', support: 'Support', close: 'Close',
      publicBooking: 'Public booking', ready: 'Ready', approval: 'Admin approval', required: 'Required',
      quickAccess: 'Your hotel, at a glance', welcome: 'Everything you need to manage your property, in one place.',
      lastRefresh: 'Last workspace refresh', notProvided: 'Not provided', activeData: 'Active data',
      draftProposal: 'Draft proposal', approvalStep: 'Admin decision', activePricing: 'Active pricing',
      localDraft: 'Changes here are a draft. Live prices stay unchanged until Admin approval.',
      sourceCount: 'Calendar sources', searchBookings: 'Search booking ID, status or room', allStatuses: 'All statuses',
      payoutServices: 'Automatic payouts', technical: 'View diagnostics', hotel: 'Hotel',
      supportCopy: 'Contact your CyprusEye administrator through your existing support channel. Do not send passwords or private calendar URLs.',
      overviewHint: 'A clear view of your hotel and the tools available to your assignment.',
      propertyHint: 'Keep property information and photos up to date through review.',
      roomsHint: 'Manage room content, photos and approved room structure.',
      pricingHint: 'View live prices and prepare changes for Admin approval.',
      availabilityHint: 'View availability and manage supported calendar sources.',
      bookingsHint: 'See authorized stays and open existing booking management.',
      paymentsHint: 'Check available payment information and your commission policy.',
      draftTimeline: 'Active data → Draft → Review → Admin decision → Active',
      availabilitySnapshot: 'Availability snapshot', availableUnits: 'Available units',
      noResults: 'No matching results', retry: 'Try refresh again', ratesShort: 'Rates', roomList: 'Room list',
    },
    pl: {
      openCalendar: 'Otwórz kalendarz', viewBookings: 'Zobacz rezerwacje', viewRates: 'Sprawdź ceny', managePhotos: 'Zarządzaj zdjęciami',
      accessStatus: 'Status i uprawnienia', updatedAt: 'Odświeżono', confirmedStays: 'Potwierdzone pobyty · CyprusEye',
      arriveToday: 'Przyjazdy dzisiaj', inHouse: 'Pobyty tej nocy', leaveTomorrow: 'Wyjazdy jutro',
      noArrivals: 'Brak potwierdzonych przyjazdów w najbliższych 7 dniach.', showWeek: 'Pokaż najbliższe 7 dni',
      freeUnits: 'Wolne pokoje na noc', stockGuide: '0 oznacza brak wolnych pokoi, a kreska brak danych. Obowiązują zasady pobytu.',
      calendarReadFailed: 'Nie udało się potwierdzić synchronizacji. Sprawdź kalendarze.',
      basicInfo: 'Podstawowe informacje', locationInfo: 'Lokalizacja', stayInfo: 'Informacje o pobycie', proposalHelp: 'Zmiany pod Twoją kontrolą', proposalHelpCopy: 'Przygotuj propozycję i sprawdź dokładny zakres zmian przed zapisaniem. Aktywne informacje o obiekcie pozostają bez zmian do akceptacji Admina.', roomHint: 'Zarządzaj treścią, zdjęciami i strukturą pokoi w procesie akceptacji.', contentTab: 'Informacje', photosTab: 'Zdjęcia', chooseHotel: 'Wybierz obiekt', noHotels: 'Brak przypisanych obiektów.', checking: 'Sprawdzam…', month: 'Miesiąc', unknownDay: 'Brak danych dostępności', commercialHint: 'Serwer zwraca dokładny pobyt i wpływ finansowy podczas podglądu propozycji cen. Panel nie szacuje kwot.', paymentOverview: 'Przegląd płatności', noSources: 'Nie skonfigurowano kalendarzy zewnętrznych',
      portalLabel: 'PORTAL PARTNERA', permissionsHint: 'Działania dostępne dla Twojego przypisania',
      approvalNote: 'Niektóre zmiany wymagają zgody Admina przed aktywacją.',
      statusSummary: 'Stan hotelu', overviewSummary: 'Podsumowanie stanu hotelu i Twoich uprawnień',
      refreshed: 'Panel został odświeżony', needHelp: 'Potrzebujesz pomocy?', contactSupport: 'Skontaktuj się z pomocą',
      workspaceCard: 'Narzędzia do zarządzania hotelem.', pricingCard: 'Bieżące ceny Twoich pokoi.',
      approvalCard: 'Zmiany pod kontrolą i po weryfikacji.', calendarsCard: 'Twoje zewnętrzne kalendarze.',
      quickTitle: 'Szybki dostęp', menu: 'Otwórz nawigację hotelu', statusUnavailable: 'Niedostępne',
      refresh: 'Odśwież panel', loading: 'Ładowanie hotelu…', access: 'Twoje uprawnienia',
      workspace: 'Panel Partnera', publicOff: 'Panel Partnera nie publikuje rezerwacji publicznych. Zmiany przechodzą dostępny proces weryfikacji.',
      management: 'Zarządzanie hotelem', more: 'Więcej', support: 'Pomoc', close: 'Zamknij',
      publicBooking: 'Rezerwacje publiczne', ready: 'Gotowe', approval: 'Zgoda Admina', required: 'Wymagana',
      quickAccess: 'Twój hotel w skrócie', welcome: 'Wszystko, czego potrzebujesz do zarządzania obiektem, w jednym miejscu.',
      lastRefresh: 'Ostatnie odświeżenie', notProvided: 'Nie podano', activeData: 'Aktywne dane',
      draftProposal: 'Projekt propozycji', approvalStep: 'Decyzja Admina', activePricing: 'Aktywne ceny',
      localDraft: 'Zmiany są projektem. Ceny dla klientów nie zmienią się przed zgodą Admina.',
      sourceCount: 'Źródła kalendarza', searchBookings: 'Szukaj ID rezerwacji, statusu lub pokoju', allStatuses: 'Wszystkie statusy',
      payoutServices: 'Automatyczne wypłaty', technical: 'Zobacz diagnostykę', hotel: 'Hotel',
      supportCopy: 'Skontaktuj się z administratorem CyprusEye przez dotychczasowy kanał pomocy. Nie wysyłaj haseł ani prywatnych adresów kalendarza.',
      overviewHint: 'Stan hotelu i narzędzia dostępne dla Twojego przypisania.',
      propertyHint: 'Aktualizuj dane i zdjęcia obiektu w procesie weryfikacji.',
      roomsHint: 'Zarządzaj opisami, zdjęciami i zatwierdzoną strukturą pokoi.',
      pricingHint: 'Sprawdź aktywne ceny i przygotuj propozycję dla Admina.',
      availabilityHint: 'Sprawdź dostępność i obsługiwane źródła kalendarza.',
      bookingsHint: 'Zobacz dostępne pobyty i otwórz zarządzanie rezerwacjami.',
      paymentsHint: 'Sprawdź dostępne płatności i zasady prowizji.',
      draftTimeline: 'Aktywne dane → Projekt → Weryfikacja → Decyzja Admina → Aktywne',
      availabilitySnapshot: 'Bieżąca dostępność', availableUnits: 'Dostępne jednostki',
      noResults: 'Brak pasujących wyników', retry: 'Spróbuj odświeżyć ponownie', ratesShort: 'Ceny', roomList: 'Lista pokoi',
    },
    he: {
      openCalendar: 'פתיחת היומן', viewBookings: 'הצגת הזמנות', viewRates: 'בדיקת מחירים', managePhotos: 'ניהול תמונות',
      accessStatus: 'מצב והרשאות', updatedAt: 'עודכן', confirmedStays: 'שהיות מאושרות · CyprusEye',
      arriveToday: 'הגעות היום', inHouse: 'שהיות הלילה', leaveTomorrow: 'עזיבות מחר',
      noArrivals: 'אין הגעות מאושרות בשבעת הימים הקרובים.', showWeek: 'הצגת שבעת הימים הקרובים',
      freeUnits: 'יחידות פנויות ללילה', stockGuide: '0 מציין שאין יחידות פנויות. מקף מציין שאין נתונים. תנאי השהייה חלים.',
      calendarReadFailed: 'לא ניתן לאמת את הסנכרון. יש לבדוק את היומנים.',
      basicInfo: 'מידע בסיסי', locationInfo: 'מיקום', stayInfo: 'פרטי השהייה', proposalHelp: 'השינויים שלך, לבדיקה', proposalHelpCopy: 'הכינו הצעה ובדקו את השינויים המדויקים לפני השמירה. המידע הפעיל על הנכס נשאר ללא שינוי עד לאישור מנהל.', roomHint: 'ניהול תוכן, תמונות ומבנה החדרים בתהליך האישור.', contentTab: 'פרטים', photosTab: 'תמונות', chooseHotel: 'בחירת נכס', noHotels: 'עדיין לא הוקצו נכסים.', checking: 'בבדיקה…', month: 'חודש', unknownDay: 'לא הוחזרו נתוני זמינות', commercialHint: 'פרטי השהייה וההשפעה הכספית המדויקים מוחזרים מהשרת בתצוגה המקדימה של הצעת המחיר. אין כאן הערכת סכומים.', paymentOverview: 'סקירת תשלומים', noSources: 'לא הוגדרו לוחות שנה חיצוניים',
      portalLabel: 'פורטל שותפים', permissionsHint: 'הפעולות הזמינות בהתאם להרשאות שלך',
      approvalNote: 'חלק מהשינויים דורשים אישור מנהל לפני הפעלתם.',
      statusSummary: 'סיכום מצב המלון', overviewSummary: 'סיכום מצב המלון וההרשאות שלך',
      refreshed: 'סביבת העבודה רועננה בהצלחה', needHelp: 'צריכים עזרה?', contactSupport: 'יצירת קשר עם התמיכה',
      workspaceCard: 'כלים לניהול המלון שלך.', pricingCard: 'התמחור הנוכחי של החדרים.',
      approvalCard: 'שינויים מבוקרים לאחר בדיקה.', calendarsCard: 'מקורות היומן החיצוניים שלך.',
      quickTitle: 'גישה מהירה', menu: 'פתיחת ניווט המלון', statusUnavailable: 'לא זמין',
      refresh: 'רענון סביבת העבודה', loading: 'טוען את המלון…', access: 'ההרשאות שלך',
      workspace: 'סביבת השותף', publicOff: 'כלי השותף אינם מפעילים הזמנות לציבור. שינויים עוברים את תהליך הבדיקה הזמין.',
      management: 'ניהול המלון', more: 'עוד', support: 'תמיכה', close: 'סגירה',
      publicBooking: 'הזמנות לציבור', ready: 'מוכן', approval: 'אישור מנהל', required: 'נדרש',
      quickAccess: 'המלון שלך במבט אחד', welcome: 'כל מה שצריך לניהול הנכס, במקום אחד.',
      lastRefresh: 'רענון אחרון', notProvided: 'לא נמסר', activeData: 'נתונים פעילים',
      draftProposal: 'טיוטת הצעה', approvalStep: 'החלטת מנהל', activePricing: 'מחירים פעילים',
      localDraft: 'השינויים כאן הם טיוטה. המחירים ללקוחות לא ישתנו עד לאישור מנהל.',
      sourceCount: 'מקורות יומן', searchBookings: 'חיפוש מזהה הזמנה, סטטוס או חדר', allStatuses: 'כל הסטטוסים',
      payoutServices: 'תשלומים אוטומטיים', technical: 'הצגת אבחון', hotel: 'מלון',
      supportCopy: 'אפשר לפנות למנהל CyprusEye בערוץ התמיכה הקיים. אין לשלוח סיסמאות או כתובות יומן פרטיות.',
      overviewHint: 'מצב המלון והכלים הזמינים בהתאם להרשאות שלך.',
      propertyHint: 'עדכון פרטי הנכס והתמונות באמצעות בדיקה.',
      roomsHint: 'ניהול תוכן, תמונות ומבנה מאושר של החדרים.',
      pricingHint: 'הצגת מחירים פעילים והכנת שינויים לאישור מנהל.',
      availabilityHint: 'הצגת זמינות וניהול מקורות יומן נתמכים.',
      bookingsHint: 'הצגת שהיות מורשות ופתיחת ניהול ההזמנות הקיים.',
      paymentsHint: 'הצגת מידע זמין על תשלומים ומדיניות העמלה.',
      draftTimeline: 'נתונים פעילים ← טיוטה ← בדיקה ← החלטת מנהל ← פעיל',
      availabilitySnapshot: 'תמונת זמינות', availableUnits: 'יחידות זמינות',
      noResults: 'אין תוצאות תואמות', retry: 'ניסיון רענון נוסף', ratesShort: 'מחירים', roomList: 'רשימת חדרים',
    },
  };

  const state = {
    root: null, dialog: null, portal: null, partnerId: null, assignment: null, workspace: null,
    language: 'en', section: 'overview', loading: false, generation: 0, pending: null,
    propertyTab: 'content', reads: {}, opener: null, roomEditor: null, commercialPreview: null, commercialRequest: null,
    pricingProposal: null, pricingControl: null, pricingControlError: null,
    mediaDraft: { property: [], rooms: {} }, photoDraft: { property: null, rooms: {} },
    windowFrom: null, requestOnlyCapability: null, bookingHistory: null, externalCalendar: null, externalCalendarError: null, externalCalendarDirect: false,
    presentation: null, presentationError: null, pendingPartnerRequests: [], partnerRequestInboxReady: false, partnerRequestInboxError: null, helpController: null, lastRefresh: null,
  };

  function directNotice() {
    return albumText('Po sprawdzeniu i zapisaniu zmiany obowiązują od razu, bez akceptacji administratora.',
      'After you review and save, changes take effect immediately without admin approval.',
      'לאחר בדיקה ושמירה השינויים ייכנסו לתוקף מיד ללא אישור מנהל.');
  }
  function publishLabel() {
    return albumText('Zapisz i opublikuj','Save and publish','שמירה ופרסום');
  }
  function text(key) {
    if(key==='property')return albumText('Obiekt i pokoje','Property & rooms','נכס וחדרים');
    if(key==='contentTab')return albumText('Dane obiektu','Details','פרטים');
    if(key==='photosTab')return albumText('Zdjęcia','Photos','תמונות');
    if(key==='policies')return albumText('Zasady pobytu','Stay policies','מדיניות אירוח');
    if(key==='propertyHint')return albumText('Wybierz sekcję, uzupełnij dane i sprawdź je przed zapisaniem.','Choose a section, add your details and review before saving.','בחרו נושא, מלאו פרטים ובדקו לפני שמירה.');
    if(key==='availabilityHint')return albumText('Dotknij +, aby zablokować noce. Kłódka otwiera Twoją blokadę. Rezerwacje i iCal są chronione.','Tap + to block nights or a lock to release your dates. Bookings and iCal are protected.','לחצו על + לחסימה או על מנעול לשחרור. הזמנות ויומני iCal מוגנים.');
    if (directRevision()) {
      if (['approvalNote','adminReview','reviewedPricingIntro','localDraft'].includes(key)) return directNotice();
      if (key === 'content') return albumText('Informacje o obiekcie','Property details','פרטי הנכס');
      if (key === 'draftProposal') return albumText('Zmiana cen','Update prices','עדכון מחירים');
      if (key === 'previewProposal') return text('review');
      if (key === 'approvalCard') return albumText('Tylko w zakresie Twoich uprawnień.','Only within your permissions.','במסגרת ההרשאות שלך בלבד.');
    }
    return PORTAL_COPY[state.language]?.[key] || COPY[state.language]?.[key] || COPY.en[key] || key; }
  function html(value) { return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;'); }
  function initialLanguage() {
    let candidate = '';
    try { candidate = new URL(location.href).searchParams.get('lang') || ''; } catch (_error) {}
    candidate = candidate || (typeof root.getCurrentLanguage === 'function' ? root.getCurrentLanguage() : '') || root.appI18n?.language || document.documentElement.lang || 'en';
    candidate = String(candidate).toLowerCase();
    return candidate.startsWith('he') ? 'he' : (candidate.startsWith('pl') ? 'pl' : 'en');
  }
  function todayIso() { return new Date().toISOString().slice(0, 10); }
  function addDays(iso, days) { const date = new Date(`${iso}T12:00:00Z`); date.setUTCDate(date.getUTCDate() + days); return date.toISOString().slice(0, 10); }
  const OPERATIONS_COPY = Object.freeze({
    en: {windowLabel:'Loaded dates', windowPrevious:'Previous 31 days', windowToday:'From today', windowNext:'Next 31 days', bookingScope:'These bookings and totals cover only the loaded availability window; they are not the complete booking history.', pastReadOnly:'Past inventory is read-only.', windowInvalid:'The date range is unavailable.'},
    pl: {windowLabel:'Wczytane terminy', windowPrevious:'Poprzednie 31 dni', windowToday:'Od dziś', windowNext:'Następne 31 dni', bookingScope:'Rezerwacje i podsumowania dotyczą tylko wczytanego zakresu dostępności. To nie jest pełna historia rezerwacji.', pastReadOnly:'Minione terminy są tylko do odczytu.', windowInvalid:'Wybrany zakres dat jest niedostępny.'},
    he: {windowLabel:'תאריכים שנטענו', windowPrevious:'31 הימים הקודמים', windowToday:'מהיום', windowNext:'31 הימים הבאים', bookingScope:'ההזמנות והסיכומים מתייחסים רק לטווח הזמינות שנטען. זו אינה היסטוריית ההזמנות המלאה.', pastReadOnly:'מלאי בתאריכים שעברו הוא לקריאה בלבד.', windowInvalid:'טווח התאריכים אינו זמין.'},
  });
  function operationText(key) { return OPERATIONS_COPY[state.language]?.[key] || OPERATIONS_COPY.en[key]; }
  function loadedWindowMarkup(bookings = false) {
    const range = state.workspace?.availability;
    if (!range) return '';
    return `<section class="partner-hotel-workspace__card" data-phw-date-window><p><strong>${html(operationText('windowLabel'))}:</strong> <bdi data-phw-loaded-dates>${html(range.from)} – ${html(range.to)}</bdi></p>${bookings ? `<p class="partner-hotel-workspace__panel-copy" data-phw-bookings-scope>${html(operationText('bookingScope'))}</p>` : ''}<div class="partner-hotel-workspace__actions"><button class="btn-sm" type="button" data-phw-window="previous">${html(operationText('windowPrevious'))}</button><button class="btn-sm" type="button" data-phw-window="today">${html(operationText('windowToday'))}</button><button class="btn-sm" type="button" data-phw-window="next">${html(operationText('windowNext'))}</button></div></section>`;
  }
  function requestedWindowFrom(action, range) {
    const value = action === 'today' ? todayIso() : action === 'previous' ? addDays(range.from, -31) : action === 'next' ? addDays(range.from, 31) : null;
    if (!value) throw new Error('Invalid date navigation');
    Core.requireIsoDate(value, 'from');
    Core.requireIsoDate(addDays(value, 30), 'to');
    return value;
  }

  function localized(value, fallback = '') { return Core.localized(value, state.language, fallback); }
  function formatMoney(value, currency) {
    if (typeof value !== 'number' || !Number.isFinite(value)) return text('notCalculated');
    try { return new Intl.NumberFormat(state.language === 'he' ? 'he-IL' : (state.language === 'pl' ? 'pl-PL' : 'en-GB'), { style: 'currency', currency }).format(value); }
    catch (_error) { return `${value.toFixed(2)} ${currency}`; }
  }
  function setStatus(message, tone = '') {
    const node = state.root?.querySelector('[data-phw-status]');
    if (!node) return;
    node.textContent = message || '';
    node.dataset.tone = tone;
  }
  function capability(key) { return state.workspace?.assignment?.capabilities?.[key] === true; }
  function icon(key) {
    const paths = {
      lock: 'M5 10h14v11H5zM8 10V7a4 4 0 018 0v3M12 14v3',
      overview: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
      property: 'M3 21V7l9-4 9 4v14M8 21v-5h8v5M7 9h2m6 0h2M7 12h2m6 0h2',
      rooms: 'M3 18V8m18 10V8M3 14h18M5 14V9h14v5M7 6h10',
      pricing: 'M4 20V10m8 10V4m8 16v-7', availability: 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M8 14h2m4 0h2',
      photos: 'M3 4h18v16H3zM3 16l5-5 5 5 3-3 5 5M15 9a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
      bookings: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6m-6 4h6',
      payments: 'M3 6h18v13H3zM3 10h18m-5 5h2', more: 'M5 12h1m5 0h1m5 0h1',
      support: 'M9 8a3 3 0 116 0c0 2-3 2-3 4m0 4h.01M22 12a10 10 0 11-20 0 10 10 0 0120 0',
      check: 'M5 12l4 4L19 6', menu: 'M4 6h16M4 12h16M4 18h16',
      location: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1116 0zM15 10a3 3 0 11-6 0 3 3 0 016 0',
      refresh: 'M3 11a9 9 0 0 1 15-6l3 3m0-5v5h-5m5 5a9 9 0 0 1-15 6l-3-3m0 5v-5h5',
      shield: 'M12 3l8 3v6c0 5-8 9-8 9s-8-4-8-9V6zM8 12l3 3 5-6',
      public: 'M21 12a9 9 0 11-18 0 9 9 0 0118 0M3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18',
    };
    return `<svg class="phw-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key] || paths.overview}"/></svg>`;
  }
  function statusBadge(label, tone = 'info') { return `<span class="phw-badge" data-state="${tone}">${html(label)}</span>`; }
  function refreshTime() {
    return state.lastRefresh ? new Intl.DateTimeFormat(state.language, { hour: '2-digit', minute: '2-digit' }).format(state.lastRefresh) : text('notProvided');
  }
  const RELEASE_STATUS_COPY = Object.freeze({
    en: {requestOnly:'Request-only booking (A)', requestOn:'Accepting requests', requestOff:'Requests disabled', requestUnknown:'Not verified', syncImported:'Enabled sources: last imports succeeded', syncPending:'Awaiting successful import', syncWarning:'Check calendar synchronization', syncConfigured:'Configured — not enabled', syncOff:'Calendar synchronization disabled', pilotNote:'Request-only availability is separate from global instant booking. A successful calendar import is not a guarantee of availability or automatic confirmation.'},
    pl: {requestOnly:'Rezerwacje na zapytanie (A)', requestOn:'Przyjmowanie zapytań', requestOff:'Zapytania wyłączone', requestUnknown:'Niezweryfikowane', syncImported:'Włączone źródła: ostatnie importy udane', syncPending:'Oczekiwanie na udany import', syncWarning:'Sprawdź synchronizację kalendarza', syncConfigured:'Skonfigurowano — niewłączone', syncOff:'Synchronizacja kalendarza wyłączona', pilotNote:'Rezerwacje na zapytanie są niezależne od globalnych rezerwacji natychmiastowych. Udany import kalendarza nie gwarantuje dostępności ani automatycznego potwierdzenia.'},
    he: {requestOnly:'הזמנות לפי בקשה (A)', requestOn:'קבלת בקשות', requestOff:'בקשות כבויות', requestUnknown:'לא אומת', syncImported:'מקורות פעילים: הייבוא האחרון הצליח', syncPending:'ממתין לייבוא מוצלח', syncWarning:'יש לבדוק את סנכרון היומן', syncConfigured:'הוגדר — לא הופעל', syncOff:'סנכרון היומן כבוי', pilotNote:'הזמנה לפי בקשה נפרדת מהזמנה מיידית כללית. ייבוא יומן מוצלח אינו מבטיח זמינות או אישור אוטומטי.'},
  });
  function releaseStatusText(key) { return RELEASE_STATUS_COPY[state.language]?.[key] || RELEASE_STATUS_COPY.en[key] || text(key); }
  // BEGIN LOCAL_OPERATIONAL_IMPORT_STATUS
  function calendarOperationalStatus(control, globallyEnabled) {
    if (!control || !Array.isArray(control.sources)) return {key:'statusUnavailable', tone:'muted'};
    if (globallyEnabled !== true || control.hotel_external_sync_enabled !== true) return {key:'syncOff', tone:'muted'};
    const enabled = control.sources.filter(source => source.is_enabled === true);
    if (!enabled.length) {
      const configured = control.sources.some(source => source.review_status === 'reviewed' && source.secret_configured === true);
      return {key:configured ? 'syncConfigured' : 'notConfigured', tone:'muted'};
    }
    if (control.provider_capability?.stage !== 'provider_types_active' || control.provider_capability?.worker_scheduler_ready !== true) return {key:'syncWarning', tone:'warning'};
    const imported = source => {
      const health = source.health;
      const lastSuccess = Date.parse(health?.last_success_at || '');
      const lastFailure = health?.last_failure_at == null ? null : Date.parse(health.last_failure_at);
      return source.review_status === 'reviewed' && source.secret_configured === true && health?.status === 'healthy'
        && Number.isFinite(lastSuccess) && health.consecutive_failures === 0
        && (lastFailure === null || (Number.isFinite(lastFailure) && lastFailure <= lastSuccess));
    };
    if (enabled.every(imported)) return {key:'syncImported', tone:'success'};
    const warning = enabled.some(source => source.review_status !== 'reviewed' || source.secret_configured !== true
      || !source.health || !['never_synced','healthy'].includes(source.health.status)
      || source.health.consecutive_failures !== 0 || (source.health.status === 'healthy' && !imported(source)));
    return {key:warning ? 'syncWarning' : 'syncPending', tone:'warning'};
  }
  // END LOCAL_OPERATIONAL_IMPORT_STATUS
  function statusGroups() {
    return [...workspaceStatuses(), publicStatusRow()];
  }
  function workspaceStatuses() {
    const pricing = state.workspace.pricing;
    const rates = pricing?.room_rates || [];
    const pricesActive = rates.length > 0 && rates.every((rate) => rate.is_active === true && rate.review_status === 'reviewed');
    const calendar = calendarOperationalStatus(state.externalCalendar, state.workspace.feature_flags.hotel_external_sync_enabled);
    return [
      [text('workspace'), text(state.workspace.sections.overview.available ? 'active' : 'statusUnavailable'), state.workspace.sections.overview.available ? 'success' : 'muted'],
      [text('pricing'), text(!pricing ? 'statusUnavailable' : pricesActive ? 'active' : 'inactive'), pricesActive ? 'success' : 'muted'],
      directRevision() ? [text('approval'), albumText('Niewymagana','Not required','לא נדרש'), 'success']
        : [text('approval'), text(capability('edit_property_content') || capability('edit_property_photos') || state.pricingControl ? 'required' : 'readOnly'), 'warning'],
      state.reads.calendar ? [text('externalCalendars'), text('checking'), 'muted']
        : [text('externalCalendars'), releaseStatusText(calendar.key), calendar.tone],
    ];
  }
  function publicStatusRow() {
    if (state.workspace.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET) {
      if (state.reads.capability) return [releaseStatusText('requestOnly'), text('checking'), 'muted'];
      const can = state.requestOnlyCapability;
      return [releaseStatusText('requestOnly'), releaseStatusText(can === true ? 'requestOn' : can === false ? 'requestOff' : 'requestUnknown'), can === true ? 'success' : 'muted'];
    }
    const flag = state.workspace.capability_lifecycle?.public_booking_enabled ?? state.workspace.feature_flags.hotel_rooms_v2_enabled;
    return [text('publicBooking'), text(flag === true ? 'active' : flag === false ? 'disabled' : 'unavailable'), flag === true ? 'success' : 'muted'];
  }
  function publicStatus() {
    const [label, value, tone] = publicStatusRow();
    return `${html(label)} ${statusBadge(value, tone)}`;
  }
  function publicLifecycleNote() {
    return state.workspace.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET ? releaseStatusText('pilotNote') : text('publicOff');
  }
  function navButton(key, label, mobile = false) {
    return `<button type="button" data-phw-section="${key}" ${state.section === key ? 'aria-current="page"' : ''} class="${state.section === key ? 'is-active' : ''}">${icon(label)}<span>${html(text(mobile && label === 'pricing' ? 'ratesShort' : label))}</span></button>`;
  }
  function proposalTimeline() {
    return `<ol class="phw-timeline" aria-label="${html(text('draftTimeline'))}">${['activeData', 'draftProposal', 'review', 'approvalStep', 'active'].map((key, i) => `<li><span>${i + 1}</span>${html(text(key))}</li>`).join('')}</ol>`;
  }
  function propertyName() {
    return localized(state.workspace?.property?.title_i18n, localized(state.assignment?.name_i18n, state.assignment?.slug || text('workspace')));
  }
  function roomName(id) {
    const room = state.workspace?.rooms?.find((entry) => entry.id === id);
    return localized(room?.name_i18n, room?.code || 'Room');
  }
  function rateName(id) {
    const pricing = state.workspace?.pricing;
    const rate = pricing?.room_rates?.find((entry) => entry.id === id);
    if (!rate) return '';
    const room = roomName(rate.room_type_id);
    const plan = pricing.rate_plans.find((entry) => entry.id === rate.rate_plan_id);
    return `${room} · ${localized(plan?.name_i18n, plan?.code || 'Rate Plan')}`;
  }

  function enumLabel(value) {
    const keys = { active: 'active', inactive: 'inactive', draft: 'draft', disabled: 'disabled', requires_review: 'requiresReview', reviewed: 'reviewed', pooled: 'pooled', unitized: 'unitized', pending_admin_review: 'pendingReview', accepted: 'acceptedProposal', rejected: 'rejectedProposal' };
    return text(keys[value] || value);
  }
  function blockerLabel(value) {
    return value === 'h3_1p_contract_immutable' ? text('contractImmutable') : String(value || '').replaceAll('_', ' ');
  }
  function capabilityLabel(value) {
    const keys = {
      edit_property_content: 'content', edit_property_photos: 'photos', edit_room_content: 'roomContent', edit_room_photos: 'roomPhotos',
      create_rooms: 'createRoom', edit_room_structure: 'roomStructure', manage_prices: 'pricing', manage_availability: 'availability',
      process_bookings: 'bookings', request_booking_changes: 'bookingChanges', view_payment_status: 'payments', initiate_stripe_onboarding: 'stripeOnboarding',
    };
    return text(keys[value] || value);
  }
  function impactLabel(value) {
    return text({ property_content: 'content', property_photos: 'photos', room_content: 'roomContent', room_photos: 'roomPhotos', room_structure: 'roomStructure', room: 'rooms', room_rate_price: 'basePrice', schedule_tier_price: 'sharedTier', room_rate_tier_price: 'directTier', exact_date_price: 'exactDate', daily_inventory: 'dailyInventory', update: 'update', create: 'create', upsert: 'upsert' }[value] || value);
  }
  function propertyLabel(value) {
    return text({ city: 'city', address_line: 'addressLine', district: 'district', postal_code: 'postalCode', country: 'country', google_maps_url: 'mapsUrl', check_in_from: 'checkIn', check_out_until: 'checkOut' }[value] || value);
  }
  function fieldLabel(value) {
    return propertyLabel(value) !== value ? propertyLabel(value) : structureLabel(value) !== value ? structureLabel(value) : text({
      title_i18n: 'title', name_i18n: 'name', description_i18n: 'description', amenities: 'amenities', floor_label_i18n: 'floor',
      cover_image_url: 'cover', photos: 'photos', gallery: 'roomPhotos', nightly_rate: 'nightlyPrice', stay_date: 'stayDate',
      sellable_units: 'sellableUnits', closed: 'closure', expires_at: 'expiry',
    }[value] || value);
  }
  function structureLabel(key) {
    return text({ capacity_adults: 'capacityAdults', capacity_children: 'capacityChildren', max_occupancy: 'maximumOccupancy', bathrooms: 'bathrooms', size_sqm: 'size', base_inventory_count: 'baseInventory', sort_order: 'sortOrder' }[key] || key);
  }
  const BED_TYPES = Object.freeze(['single', 'double', 'sofa', 'bunk', 'king', 'queen', 'other']);
  function bedTypeLabel(type) {
    return text({ single: 'singleBed', double: 'doubleBed', sofa: 'sofaBed', bunk: 'bunkBed', king: 'kingBed', queen: 'queenBed', other: 'otherBed' }[type] || type);
  }
  function bedSummary(room) {
    if (!room.bed_configuration.length) return text('notConfirmed');
    return room.bed_configuration.map((bed) => `${bed.quantity} × ${bed.type === 'other' ? localized(bed.label, bedTypeLabel('other')) : bedTypeLabel(bed.type)}`).join(' · ');
  }
  function bedRow(bed = {}) {
    const type = BED_TYPES.includes(bed.type) ? bed.type : 'single';
    const label = bed.label || {};
    return `<div class="partner-hotel-workspace__bed-row" data-phw-bed-row><label class="partner-hotel-workspace__field">${html(text('bedType'))}<select data-phw-bed-type>${BED_TYPES.map((candidate) => `<option value="${candidate}" ${candidate === type ? 'selected' : ''}>${html(bedTypeLabel(candidate))}</option>`).join('')}</select></label><label class="partner-hotel-workspace__field">${html(text('quantity'))}<input data-phw-bed-quantity type="number" min="1" max="20" step="1" value="${Number.isInteger(bed.quantity) ? bed.quantity : 1}" /></label>${['pl', 'en', 'he'].map((language) => `<label class="partner-hotel-workspace__field">${html(text('otherBed'))} — ${language.toUpperCase()}<input data-phw-bed-label="${language}" maxlength="160" dir="${language === 'he' ? 'rtl' : 'ltr'}" value="${html(label[language] || '')}" /></label>`).join('')}<button class="btn-sm" type="button" data-phw-remove-bed>${html(text('remove'))}</button></div>`;
  }
  function roomFacts(room) {
    const capacity = room.max_occupancy != null
      ? `${structureLabel('max_occupancy')}: ${room.max_occupancy} · ${text('splitNotConfirmed')}`
      : `${structureLabel('capacity_adults')}: ${room.capacity_adults} · ${structureLabel('capacity_children')}: ${room.capacity_children}`;
    return [
      capacity,
      `${text('bedConfiguration')}: ${room.bed_configuration.length ? `${bedSummary(room)} · ${text('confirmed')}` : `${text('missingUnknown')} · ${text('requiresReview')}`}`,
      `${text('bathrooms')}: ${room.bathrooms == null ? `${text('missingUnknown')} · ${text('requiresReview')}` : `${room.bathrooms} · ${text('confirmed')}`}`,
      `${text('size')}: ${room.size_sqm == null ? text('notProvided') : `${room.size_sqm} · ${text('confirmed')}`}`,
      `${text('inventoryMode')}: ${enumLabel(room.inventory_mode)} · ${room.base_inventory_count} · ${text('confirmed')}`,
      `${room.gallery.length} ${text('photosCount')} · ${room.gallery.length ? text('confirmed') : text('missingUnknown')}`,
      `${room.amenities.length} ${text('amenitiesCount')} · ${room.amenities.length ? text('confirmed') : text('missingUnknown')}`,
      `${text('description')}: ${Object.values(room.description_i18n).some((value) => String(value).trim()) ? text('confirmed') : text('missingUnknown')}`,
    ];
  }
  function bedConfigurationFromForm(form) {
    return Array.from(form.querySelectorAll('[data-phw-bed-row]')).map((row) => {
      const type = String(row.querySelector('[data-phw-bed-type]')?.value || '');
      const quantity = Number(row.querySelector('[data-phw-bed-quantity]')?.value);
      if (!BED_TYPES.includes(type) || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) throw new Error(text('bedConfigurationInvalid'));
      const result = { type, quantity };
      if (type === 'other') {
        result.label = Core.compactI18n(Object.fromEntries(['pl', 'en', 'he'].map((language) => [language, String(row.querySelector(`[data-phw-bed-label="${language}"]`)?.value || '')])), 160);
        if (!Object.keys(result.label).length) throw new Error(text('bedLabelRequired'));
      }
      return result;
    });
  }
  function photoChoices(urls, selected, cover, inputName, offset = 0) {
    return urls.map((url, index) => `<div class="partner-hotel-workspace__card" data-phw-photo-card>
      <img src="${html(url)}" alt="" loading="lazy" style="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:8px">
      <label><input type="checkbox" name="${inputName}" value="${html(url)}" ${selected.includes(url) ? 'checked' : ''}/> ${html(text('photo'))} ${offset + index + 1}</label>
      <span>${html(text('order'))}<input type="number" min="1" max="250" value="${offset + index + 1}" data-phw-photo-order /></span>
      ${inputName === 'photo' ? `<label><input type="radio" name="cover" value="${html(url)}" ${url === cover ? 'checked' : ''}/> ${html(text('cover'))}</label>` : ''}
      <button type="button" class="btn-sm" data-phw-remove-photo aria-label="${html(text('remove'))} ${offset + index + 1}">${html(text('remove'))}</button>
    </div>`).join('');
  }
  function galleryCopy(key) {
    const copy = {
      en: {loading: 'Loading photos…', instructions: 'Select all photos that should remain in the Room gallery. Previously uploaded photos can be selected again. Remove saves the exclusion from this room editor. Changes to the public gallery require Admin approval.', pending: 'The current public gallery remains unchanged until Admin accepts this proposal.', rejected: 'The last proposal was rejected. You can submit a corrected gallery.', submit: 'Send to Admin for approval', before: 'Current gallery', after: 'Proposed gallery'},
      pl: {loading: 'Wczytywanie zdjęć…', instructions: 'Zaznacz wszystkie zdjęcia, które mają pozostać w galerii pokoju. Możesz ponownie wybrać wcześniej przesłane zdjęcia. Usuń zapisuje wykluczenie z edytora tego pokoju. Zmiany publicznej galerii wymagają akceptacji Admina.', pending: 'Aktualna galeria pozostaje bez zmian do decyzji Admina.', rejected: 'Ostatnia propozycja została odrzucona. Możesz przesłać poprawioną galerię.', submit: 'Wyślij do akceptacji Admina', before: 'Aktualna galeria', after: 'Proponowana galeria'},
      he: {loading: 'טוען תמונות…', instructions: 'בחרו את כל התמונות שיישארו בגלריית החדר. ניתן לבחור שוב תמונות שהועלו בעבר. הסרה נשמרת בעורך החדר. שינוי בגלריה הציבורית דורש אישור מנהל.', pending: 'הגלריה הנוכחית לא תשתנה עד לאישור המנהל.', rejected: 'ההצעה האחרונה נדחתה. ניתן להגיש גלריה מתוקנת.', submit: 'שליחה לאישור מנהל', before: 'גלריה נוכחית', after: 'גלריה מוצעת'}
    };
    return (copy[state.language] || copy.en)[key];
  }
  function galleryPreview(urls) {
    return `<div class="partner-hotel-workspace__grid">${(urls || []).map(url => `<img src="${html(url)}" alt="" loading="lazy" style="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:8px">`).join('')}</div>`;
  }
  async function openRoomPhotoEditor(roomId) {
    if (roomPhotoRemovalInFlight) return;
    capturePhotoDrafts();
    const editor = { id: roomId, mode: 'photos', inProperty: state.section === 'property_content' && state.propertyTab === 'photos' };
    state.roomEditor = editor;
    state.roomPhotoReview = null; state.roomPhotoReviewError = null;
    if (editor.inProperty) updateAlbumPane();
    else {
      render();
      state.root.querySelector('.phw-room-editor')?.scrollIntoView?.({block:'start'});
    }
    if (state.workspace?.hotel_id !== Core.PUBLISHED_ARCHITECTURE_TARGET) return;
    const generation = state.generation;
    try {
      const review = await Repository.getRoomPhotoReview(state.partnerId, state.workspace.hotel_id, roomId);
      if (generation !== state.generation || state.roomEditor !== editor) return;
      state.roomPhotoReview = review;
    } catch (error) {
      if (generation !== state.generation || state.roomEditor !== editor) return;
      state.roomPhotoReviewError = error.userMessage || error.message;
    }
    if (editor.inProperty) updateAlbumPane();
    else if (state.propertyTab==='rooms') {
      render();
      state.root.querySelector('.phw-room-editor')?.scrollIntoView?.({block:'start'});
    }
  }
  let roomPhotoRemovalInFlight = false;
  async function removePhotoFromDraft(button) {
    const card = button.closest('[data-phw-photo-card]');
    const form = card?.closest('form');
    const input = card?.querySelector('input[type="checkbox"]');
    if (!form || !input) return;
    const url = input.value;
    const roomId = form.dataset.roomId;
    const pilot = roomId && state.workspace?.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET;
    if (pilot) {
      if (roomPhotoRemovalInFlight || roomPhotoReviewInFlight || state.pending || state.roomPhotoReview?.room_id !== roomId || state.roomPhotoReview.pending) return;
      roomPhotoRemovalInFlight = true;
      const generation = state.generation;
      const controls = Array.from(form.querySelectorAll('button')).filter(b => !b.disabled);
      controls.forEach(b => b.disabled = true);
      try {
        await Repository.removeRoomPhoto(state.partnerId, state.workspace.hotel_id, roomId, url);
        if (generation !== state.generation) return;
        // A section/language render can replace the original form during the RPC.
        // Reconcile the room's draft and current editor, not just the detached card.
        capturePhotoDrafts();
        state.mediaDraft.rooms[roomId] = (state.mediaDraft.rooms[roomId] || []).filter(v => v !== url);
        if (state.photoDraft.rooms[roomId]) state.photoDraft.rooms[roomId] = state.photoDraft.rooms[roomId].filter(v => v !== url);
        if (state.roomPhotoReview?.room_id === roomId) {
          state.roomPhotoReview.removed = Array.from(new Set([...(state.roomPhotoReview.removed || []), url]));
          state.roomPhotoReview.uploads = state.roomPhotoReview.uploads.filter(v => v !== url);
        }
        state.root?.querySelectorAll('[data-phw-room-form="photos"]').forEach(current => {
          if (current.dataset.roomId !== roomId) return;
          current.querySelectorAll('[data-phw-photo-card]').forEach(currentCard => {
            if (currentCard.querySelector('input[name="gallery"]')?.value === url) currentCard.remove();
          });
        });
        capturePhotoDrafts();
        return;
      } catch (error) {
        if (generation === state.generation) setStatus(error.userMessage || error.message, 'error');
        return;
      } finally {
        roomPhotoRemovalInFlight = false;
        controls.forEach(b => b.disabled = false);
      }
    }
    input.checked = false;
    const cover = card.querySelector('input[name="cover"]'); if (cover) cover.checked = false;
    if (roomId) {
      state.mediaDraft.rooms[roomId] = (state.mediaDraft.rooms[roomId] || []).filter(v => v !== url);
      if (state.roomPhotoReview?.room_id === roomId) state.roomPhotoReview.uploads = state.roomPhotoReview.uploads.filter(v => v !== url);
    } else state.mediaDraft.property = state.mediaDraft.property.filter(v => v !== url);
    card.remove();
    capturePhotoDrafts();
  }

  const albumEditors = new WeakMap();
  function albumText(pl,en,he) { return state.language==='pl'?pl:state.language==='he'?he:en; }
  function currentAlbum() {
    return state.roomEditor?.inProperty ? state.roomEditor.id : 'property';
  }
  function albumRoom() {
    if (!capability('edit_room_photos') || !state.roomEditor?.inProperty) return null;
    return state.workspace.rooms.find(room => room.id === currentAlbum() && ['active','draft'].includes(room.status));
  }
  // Update just the selected apartment. Leave the property form and its file input intact.
  function updateAlbumPane() {
    const pane = state.root.querySelector('[data-phw-property-pane="photos"]');
    if (!pane) return;
    pane.querySelectorAll('[data-phw-album]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.phwAlbum === currentAlbum()));
    });
    const room = albumRoom();
    pane.querySelector('[data-phw-whole-album]').hidden = !!room;
    pane.querySelector('[data-phw-unit-album]').innerHTML = renderRoomEditor(room);
    bindAlbums();
  }
  function albumShortcuts() {
    if (!root.CEHotelAlbum) return '';
    const button = (key,title) => `<button type="button" data-phw-album="${html(key)}" aria-pressed="${key === currentAlbum()}">${html(title)}</button>`;
    const property = capability('edit_property_photos') ? button('property',albumText('Cały obiekt','Entire property','כל הנכס')) : '';
    const rooms = capability('edit_room_photos') ? (state.workspace.rooms || []).filter(r => ['active','draft'].includes(r.status))
      .map(r => button(r.id,localized(r.name_i18n,r.code))).join('') : '';
    return property || rooms ? `<section class="cea-quick"><div role="group" aria-label="${html(text('photosTab'))}">${property}${rooms}</div></section>` : '';
  }
  function bindAlbums() {
    if (!root.CEHotelAlbum) return;
    state.root.querySelectorAll('[data-phw-property-photos],[data-phw-room-form="photos"]').forEach(form => {
      if (albumEditors.has(form)) return;
      const roomId=form.dataset.roomId;
      const grid=form.querySelector('.partner-hotel-workspace__grid');
      const available=Array.from(grid.querySelectorAll('input[type=checkbox]'),input=>input.value);
      const urls=orderedPhotos(form,roomId?'gallery':'photo');
      const cover=form.querySelector('input[name=cover]:checked')?.value;
      const field=document.createElement('input');
      field.type='hidden';field.name='cover';
      if (!roomId) form.append(field);
      const upload=form.querySelector('[data-phw-upload-property],[data-phw-upload-room]');
      const toolbar=document.createElement('div');
      toolbar.className='cea-toolbar';
      upload.before(toolbar);
      toolbar.append(form.elements.uploads.closest('label'),upload);
      const tip=document.createElement('small');
      tip.textContent=directRevision()?directNotice():albumText('Po przesłaniu ustaw kolejność strzałkami. Zmiany zatwierdzi administrator.','After upload, use the arrows to reorder. An administrator reviews changes before publication.','לאחר ההעלאה סדרו את התמונות בעזרת החצים. הפרסום כפוף לאישור מנהל.');
      toolbar.append(tip);
      grid.className='';grid.dataset.ceaPartner='';
      const reason=form.elements.reason;
      if (reason && !reason.value) reason.value=albumText('Aktualizacja zdjęć','Photo update','עדכון תמונות');
      const editor=root.CEHotelAlbum.mount(grid,{lang:state.language,urls,available,cover,property:!roomId,
        onChange(value){field.value=value.cover||'';}
      });
      albumEditors.set(form,editor);
    });
  }
  function orderedPhotos(form, inputName) {
    if (albumEditors.has(form)) return albumEditors.get(form).get().photos;
    return Array.from(form.querySelectorAll(`input[name="${inputName}"]:checked`))
      .map((input, index) => ({ url: input.value, order: Number(input.closest('[data-phw-photo-card]')?.querySelector('[data-phw-photo-order]')?.value || index + 1), index }))
      .sort((a, b) => a.order - b.order || a.index - b.index)
      .map((entry) => entry.url);
  }
  function capturePhotoDrafts() {
    const propertyForm = state.root?.querySelector('[data-phw-property-photos]');
    if (propertyForm) state.photoDraft.property = { photos: orderedPhotos(propertyForm, 'photo'), cover_image_url: nullableText(new FormData(propertyForm).get('cover')) };
    state.root?.querySelectorAll('[data-phw-room-form="photos"]').forEach((form) => { state.photoDraft.rooms[form.dataset.roomId] = orderedPhotos(form, 'gallery'); });
  }
  function appendUploadedPhotos(form, urls, inputName) {
    if (albumEditors.has(form)) { if(urls.length) albumEditors.get(form).add(urls); return; }
    const grid = form.querySelector('.partner-hotel-workspace__grid');
    if (!grid || !urls.length) return;
    const existing = new Set(Array.from(form.querySelectorAll(`input[name="${inputName}"]`)).map((input) => input.value));
    const fresh = urls.filter((url) => !existing.has(url));
    if (!fresh.length) return;
    const offset = existing.size;
    grid.insertAdjacentHTML('beforeend', photoChoices(fresh, fresh, null, inputName, offset));
  }

  function sectionDefinitions() {
    return [
      ['overview', 'overview'], ['property_content', 'property'],
      ['rates_pricing', 'pricing'], ['calendar_availability', 'availability'],
      ['bookings', 'bookings'], ['payments', 'payments'],
    ].filter(([key]) => key === 'property_content'
      ? state.workspace?.sections?.property_content?.visible || state.workspace?.sections?.property_photos?.visible
        || state.workspace?.sections?.rooms?.visible
      : state.workspace?.sections?.[key]?.visible);
  }

  // Only the already-authorized workspace snapshot feeds this view.
  function hotelDay() {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Nicosia', year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(new Date());
    return ['year', 'month', 'day'].map(key => parts.find(part => part.type === key).value).join('-');
  }
  function deskDate(date, options = { day: 'numeric', month: 'short' }) {
    return new Intl.DateTimeFormat(state.language, { ...options, timeZone: 'UTC' }).format(new Date(date + 'T12:00:00Z'));
  }
  function overviewActions() {
    const visible = new Set(sectionDefinitions().map(([key]) => key));
    const photos = capability('edit_property_photos') || (root.CEHotelAlbum && capability('edit_room_photos')
      && state.workspace.rooms.some(room => ['active', 'draft'].includes(room.status)));
    const links = [
      ['calendar_availability', 'availability', 'openCalendar'],
      ['bookings', 'bookings', 'viewBookings'],
      ['rates_pricing', 'pricing', 'viewRates'],
      ['property_content', photos ? 'photos' : 'property', photos ? 'managePhotos' : 'property'],
      ['payments', 'payments', 'payments'],
    ].filter(([key]) => visible.has(key) && (key === 'property_content' || state.workspace.sections[key].available)).slice(0, 4);
    if (!links.length) return '';
    return `<nav class="phw-desk-actions" aria-label="${html(text('quickTitle'))}">${links.map(([key, symbol, label]) =>
      `<button type="button" data-phw-section="${key}" ${symbol === 'photos' ? 'data-phw-open-photos' : ''}><span>${icon(symbol)}</span>${html(text(label))}<i aria-hidden="true">→</i></button>`
    ).join('')}</nav>`;
  }
  function overviewRequests() {
    if (!historyAllowed() || state.workspace.hotel_id !== Core.PUBLISHED_ARCHITECTURE_TARGET) return '';
    if (state.reads.requests) return `<span>${html(text('bookings'))} · ${html(text('checking'))}</span>`;
    if (state.requestOnlyCapability === false) return '';
    const ready = requestOnlyInboxEnabled() && !state.partnerRequestInboxError;
    if (ready && !state.pendingPartnerRequests.length) return '';
    const label = ready ? `${text('pendingPartnerRequests')} · ${state.pendingPartnerRequests.length}` : text('partnerRequestInboxUnavailable');
    return `<button type="button" data-phw-section="bookings" data-phw-review-requests>${icon('bookings')}${html(label)}<i aria-hidden="true">→</i></button>`;
  }
  function overviewCalendarIssue() {
    if (!capability('manage_availability') || state.reads.calendar) return '';
    const status = calendarOperationalStatus(state.externalCalendar, state.workspace.feature_flags.hotel_external_sync_enabled);
    if (!state.externalCalendarError && status.key !== 'syncWarning') return '';
    return `<button type="button" data-phw-section="calendar_availability">${icon('availability')}${html(state.externalCalendarError ? text('calendarReadFailed') : releaseStatusText('syncWarning'))}<i aria-hidden="true">→</i></button>`;
  }
  function overviewStays(day, last, manual=[]) {
    if (!historyAllowed()) return '';
    const source = state.presentation;
    const heading = `<h3>${html(text('confirmedStays'))}</h3>`;
    if (!source?.capabilities.bookings_visible || !state.workspace.availability) {
      return state.presentationError ? `<article>${heading}<p>${html(text('bookingPresentationUnavailable'))}</p></article>` : '';
    }
    const tomorrow = addDays(day, 1);
    // The first night of a range excludes stays checking out on that date.
    // Tomorrow's departures, unlike today's, are covered by tonight's inventory.
    const stays = source.bookings.filter(row => row.status === 'confirmed' && row.allocation.length
      && row.arrival_date <= last && row.departure_date > day);
    for(const r of manual){
      const room=state.workspace.rooms.find(x=>x.id===r.room);
      stays.push({arrival_date:r.start,departure_date:r.end,allocation:[{room_name_i18n:room?.name_i18n,units:1}]});
    }
    if(manual.length)stays.sort((a,b)=>a.arrival_date.localeCompare(b.arrival_date));
    const counts = [
      ['arriveToday', stays.filter(row => row.arrival_date === day).length],
      ['inHouse', stays.filter(row => row.arrival_date <= day).length],
      ['leaveTomorrow', stays.filter(row => row.departure_date === tomorrow).length],
    ];
    const next = stays.filter(row => row.arrival_date >= day).slice(0, 3);
    return `<article class="phw-stays">${heading}
      <dl>${counts.map(([key, count]) => `<div><dt>${html(text(key))}</dt><dd data-phw-count="${key}">${count}</dd></div>`).join('')}</dl>
      ${next.length ? `<ul>${next.map(row => `<li><bdi>${html(deskDate(row.arrival_date))} – ${html(deskDate(row.departure_date))}</bdi>
        <span>${row.allocation.map(room => html(localized(room.room_name_i18n, text('room'))) + (room.units > 1 ? ' × ' + room.units : '')).join(', ')}</span></li>`).join('')}</ul>`
        : `<p>${html(text('noArrivals'))}</p>`}
    </article>`;
  }
  function overviewWeek(day, last) {
    const range = state.workspace.availability;
    if (!capability('manage_availability') || !state.workspace.sections.calendar_availability.available || !range) return '';
    const rooms = state.workspace.rooms.filter(room => room.status === 'active');
    if (!rooms.length) return '';
    const dates = Array.from({length: 7}, (_, i) => addDays(day, i));
    const cells = new Map();
    const addRange = data => {
      for (const cell of data.cells) {
        if (cell.stay_date >= day && cell.stay_date <= last) cells.set(cell.room_type_id + cell.stay_date, cell);
      }
    };
    addRange(range);
    if (monthRead?.workspace === state.workspace && monthRead.data) addRange(monthRead.data);
    const night = (room, date) => {
      const cell = cells.get(room.id + date);
      const n = !Number.isInteger(cell?.available_units) ? null : cell.operational_closed || cell.safety_closed ? 0 : cell.available_units;
      const label = n === null ? text('unknownDay') : n ? text('freeUnits') + ' · ' + n : text('unavailableValue');
      return `<span data-stock="${n === null ? 'unknown' : n ? 'free' : 'full'}" role="img" aria-label="${html(deskDate(date) + ' · ' + label)}">${n ?? '–'}</span>`;
    };
    return `<article class="phw-week">
      <header><h3>${html(text('freeUnits'))}</h3><bdi>${html(deskDate(day))} – ${html(deskDate(last))}</bdi></header>
      <div class="phw-week-row phw-week-dates" aria-hidden="true">${dates.map(date => `<span>${html(deskDate(date, {weekday:'short'}))}<b>${Number(date.slice(8))}</b></span>`).join('')}</div>
      ${rooms.slice(0, 4).map(room => `<div class="phw-week-room">
        <button type="button" data-phw-section="calendar_availability" data-phw-week-room="${html(room.id)}"><bdi>${html(localized(room.name_i18n, room.code))}</bdi><i aria-hidden="true">→</i></button>
        <div class="phw-week-row">${dates.map(date => night(room, date)).join('')}</div></div>`).join('')}
      ${rooms.length > 4 ? `<button type="button" data-phw-section="calendar_availability">${html(text('rooms'))} · ${rooms.length} →</button>` : ''}
      <p>${html(text('stockGuide'))}</p>
    </article>`;
  }
  function statusStrip() {
    return `<div class="phw-status-strip" data-phw-public-status>${statusGroups().map(([label, value, tone], i) => `<div class="phw-status-cell" data-tone="${tone}">${icon(['overview', 'pricing', 'shield', 'availability', 'public'][i])}<div><span>${html(label)}</span><strong>${html(value)}</strong></div></div>`).join('')}</div>`;
  }
  function renderOverview() {
    const day = hotelDay(), last = addDays(day, 6);
    const range = state.workspace.availability;
    const covered = !range || (range.from <= day && range.to >= last);
    const content = covered ? overviewStays(day, last, state.manualWeek) + overviewWeek(day, last)
      : `<button class="btn-sm" type="button" data-phw-window="today">${html(text('showWeek'))}</button>`;
    const enabled = Core.CAPABILITIES.filter((key) => capability(key));
    const deferred = reservationAccess()?[]:['request_booking_changes'];
    if(!root.CEPartnerPayments || !state.workspace.stripe_connection?.onboarding_authorized)deferred.push('initiate_stripe_onboarding');
    return `<section class="partner-hotel-workspace__panel phw-desk" data-phw-panel="overview">
      <h2>${html(text('overview'))}<time datetime="${day}">${html(deskDate(day, {weekday:'long', day:'numeric', month:'long'}))}</time></h2>
      ${overviewActions()}
      <div class="phw-desk-alerts" aria-live="polite"><div data-phw-desk-inbox>${overviewRequests()}</div><div data-phw-desk-sync>${overviewCalendarIssue()}</div></div>
      ${content ? `<div class="phw-desk-grid">${content}</div>` : ''}
      <details class="phw-workspace-notes phw-access">
        <summary>${html(text('accessStatus'))}<span>${html(text('updatedAt'))} <time>${html(refreshTime())}</time></span></summary>
        ${statusStrip()}
        <h3>${html(text('access'))}</h3>
        <ul class="phw-permission-list">${enabled.filter(key => !deferred.includes(key)).map(key => `<li>${icon('check')}<span>${html(capabilityLabel(key))}</span></li>`).join('') || `<li>${html(text('unavailable'))}</li>`}</ul>
        ${enabled.filter(key => deferred.includes(key)).map(key => `<p>${html(capabilityLabel(key))} · ${html(text('future'))}</p>`).join('')}
        ${lifecycleBannerMarkup()}
      </details>
    </section>`;
  }

  function i18nFields(prefix, value, textarea = false) {
    return ['pl', 'en', 'he'].map((language) => `<label class="partner-hotel-workspace__field">${html(text(prefix))} — ${html(language.toUpperCase())}${textarea
      ? `<textarea name="${html(prefix)}_${language}" dir="${language === 'he' ? 'rtl' : 'ltr'}">${html(value?.[language] || '')}</textarea>`
      : `<input name="${html(prefix)}_${language}" dir="${language === 'he' ? 'rtl' : 'ltr'}" value="${html(value?.[language] || '')}" />`}</label>`).join('');
  }

  function renderProperty() {
    const canonical = state.workspace.property;
    const draft = state.workspace.property_draft || {};
    const source = Object.keys(draft.content || {}).length ? draft.content : canonical;
    const photoSource = state.photoDraft.property || (Object.keys(draft.photos || {}).length ? draft.photos : canonical);
    const contentForm = capability('edit_property_content') ? `<form class="partner-hotel-workspace__form" data-phw-property-content>
      <h3>${html(text('content'))}</h3><p class="partner-hotel-workspace__panel-copy">${html(text('adminReview'))}</p>
      <fieldset class="phw-field-section"><legend>${html(text('basicInfo'))}</legend><div class="partner-hotel-workspace__form-grid phw-language-fields">${i18nFields('title', source.title_i18n)}${i18nFields('description', source.description_i18n, true)}</div></fieldset>
      <fieldset class="phw-field-section"><legend>${html(text('locationInfo'))}</legend><div class="partner-hotel-workspace__form-grid">
        ${['city', 'address_line', 'district', 'postal_code', 'country', 'google_maps_url'].map((key) => `<label class="partner-hotel-workspace__field">${html(propertyLabel(key))}<input name="${key}" value="${html(source[key] || '')}" /></label>`).join('')}
        <label class="partner-hotel-workspace__field">${html(text('latitude'))}<input name="latitude" type="number" step="any" value="${source.latitude ?? ''}" /></label>
        <label class="partner-hotel-workspace__field">${html(text('longitude'))}<input name="longitude" type="number" step="any" value="${source.longitude ?? ''}" /></label>
      </div></fieldset><fieldset class="phw-field-section"><legend>${html(text('stayInfo'))}</legend><div class="partner-hotel-workspace__form-grid">${['check_in_from', 'check_out_until'].map((key) => `<label class="partner-hotel-workspace__field">${html(propertyLabel(key))}<input type="time" step="1" name="${key}" value="${html(source[key] || '')}" /></label>`).join('')}</div></fieldset>
      <fieldset class="phw-field-section"><legend>${html(text('amenities'))}</legend><label class="partner-hotel-workspace__field">${html(text('amenities'))}<input name="amenities" value="${html((source.amenities || []).join(', '))}" /></label></fieldset>
      <label class="partner-hotel-workspace__field">${html(text('reason'))}<input name="reason" maxlength="500" required /></label>
      <div class="partner-hotel-workspace__actions"><button class="btn-sm primary" type="submit">${html(text('review'))}</button></div>
    </form>` : '';
    const selectedPhotos = Array.from(new Set(state.photoDraft.property ? state.photoDraft.property.photos : [...(Array.isArray(photoSource.photos) ? photoSource.photos : []), ...state.mediaDraft.property]));
    const availablePhotos = Array.from(new Set([...selectedPhotos, ...state.mediaDraft.property, ...(canonical.photos || []), canonical.cover_image_url].filter(Boolean)));
    const photosForm = capability('edit_property_photos') ? `<form class="partner-hotel-workspace__form" data-phw-property-photos>
      <h3>${html(text('photos'))}</h3><label class="partner-hotel-workspace__field">${html(text('photo'))}<input type="file" name="uploads" accept="image/jpeg,image/png,image/webp,image/avif,.jpg,.jpeg,.png,.webp,.avif" multiple /></label><button class="btn-sm" type="button" data-phw-upload-property>${html(text('upload'))}</button>
      <div class="partner-hotel-workspace__grid">${photoChoices(availablePhotos, selectedPhotos, photoSource.cover_image_url, 'photo') || `<p>${html(text('empty'))}</p>`}</div>
      <label class="partner-hotel-workspace__field">${html(text('reason'))}<input name="reason" maxlength="500" required /></label>
      <button class="btn-sm primary" type="submit">${html(text('review'))}</button>
    </form>` : '';
    const pending = draft.exists && draft.status === 'pending_admin_review';
    const locked = pending && directRevision();
    const notice = `<p>${html(albumText('Wcześniejsza propozycja wymaga decyzji administratora przed kolejną zmianą.', 'An earlier request needs an admin decision before you can make another change.', 'יש להמתין להחלטת מנהל לגבי הבקשה הקודמת לפני ביצוע שינוי נוסף.'))}</p>`;
    const shortcuts = albumShortcuts();
    const room = albumRoom();
    const albums = photosForm || shortcuts ? `${shortcuts}<div data-phw-whole-album ${room ? 'hidden' : ''}>${locked && photosForm ? notice : photosForm}</div><div data-phw-unit-album>${renderRoomEditor(room)}</div>` : '';
    const tabs = [[contentForm && locked ? notice : contentForm, 'content', 'contentTab'], [state.workspace.sections.rooms?.visible ? renderRooms() : '', 'rooms', 'rooms'], [albums, 'photos', 'photosTab'],
      [capability('edit_property_content') ? '<div data-stay-notes></div>' : '', 'policies', 'policies']].filter(([form]) => form);
    const activeTab = tabs.some(([, key]) => key === state.propertyTab) ? state.propertyTab : tabs[0]?.[1];
    state.propertyTab = activeTab;
    return `<section class="partner-hotel-workspace__panel" data-phw-panel="property_content"><h2>${html(text('property'))}</h2><p class="partner-hotel-workspace__panel-copy">${html(text('propertyHint'))}</p><div class="phw-room-tabs" role="group" aria-label="${html(text('property'))}">${tabs.map(([, key, label], index) => `<button class="btn-sm" type="button" data-phw-property-tab="${key}" aria-pressed="${activeTab === key}">${html(text(label))}</button>`).join('')}</div><div class="phw-module-layout"><div class="phw-module-main">${tabs.map(([form, key], index) => `<div data-phw-property-pane="${key}" ${activeTab !== key ? 'hidden' : ''}>${form}</div>`).join('')}</div><aside class="phw-module-aside">${directRevision() ? '' : `<article class="partner-hotel-workspace__card"><h3>${html(text('proposalStatus'))}</h3><ol class="phw-proposal-stages">${['draftProposal', 'pendingReview', 'approvalStep', 'active'].map((key, index) => `<li data-stage="${index === (pending ? 1 : 0) ? 'current' : index < (pending ? 1 : 0) ? 'complete' : 'future'}" ${index === (pending ? 1 : 0) ? 'aria-current="step"' : ''}><span>${index + 1}</span><strong>${html(text(key))}</strong></li>`).join('')}</ol></article>`}<article class="partner-hotel-workspace__card phw-property-current">${statusBadge(text('activeData'), 'success')}<h3 dir="auto">${html(localized(canonical.title_i18n))}</h3><p>${html([canonical.address_line, canonical.city, canonical.country].filter(Boolean).join(', '))}</p><details><summary>${html(text('description'))}</summary><p>${html(localized(canonical.description_i18n, text('notProvided')))}</p></details></article>${directRevision() ? '' : `<details class="partner-hotel-workspace__card"><summary>${html(text('proposalHelp'))}</summary><p>${html(text('proposalHelpCopy'))}</p></details>`}</aside></div></section>`;
  }

  function renderRoomEditor(room) {
    if (!room) return '';
    const mode = state.roomEditor?.mode;
    if (mode === 'content' && capability('edit_room_content')) return `<form class="partner-hotel-workspace__form" data-phw-room-form="content" data-room-id="${room.id}"><h3>${html(text('roomContent'))}</h3><div class="partner-hotel-workspace__form-grid">${directRevision() && room.status === 'active' ? `<p>${html(localized(room.name_i18n))}<small> · ${html(albumText('Nazwa powiązana z cennikiem','Name linked to pricing','השם משויך למחירון'))}</small></p>` : i18nFields('name', room.name_i18n)}${i18nFields('description', room.description_i18n, true)}<label class="partner-hotel-workspace__field">${html(text('amenities'))}<input name="amenities" value="${html(room.amenities.join(', '))}" /></label>${i18nFields('floor', room.floor_label_i18n)}</div><label class="partner-hotel-workspace__field">${html(text('reason'))}<input name="reason" maxlength="500" required /></label><button class="btn-sm primary">${html(text('review'))}</button></form>`;
    if (mode === 'photos' && capability('edit_room_photos')) {
      const isPilot = state.workspace.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET;
      const roomReview = state.roomPhotoReview?.room_id === room.id ? state.roomPhotoReview : null;
      if (isPilot && !roomReview) {
        if (!state.roomPhotoReviewError) return `<div class="partner-hotel-workspace__card" role="status" aria-busy="true">${html(galleryCopy('loading'))}</div>`;
        return `<div class="partner-hotel-workspace__card" role="alert">${html(state.roomPhotoReviewError)} <button type="button" class="btn-sm" data-phw-room-edit="photos" data-room-id="${html(room.id)}">${html(text('retry'))}</button></div>`;
      }
      if (roomReview?.pending) return `<section class="partner-hotel-workspace__card"><h3>${html(text('pendingReview'))}</h3><p>${html(galleryCopy('pending'))}</p>${galleryPreview(roomReview.pending.gallery)}<p>${html(roomReview.pending.reason)}</p><button class="btn-sm" type="button" data-phw-room-edit="photos" data-room-id="${html(room.id)}">${html(text('refresh'))}</button></section>`;
      const uploaded = state.mediaDraft.rooms[room.id] || [];
      const removed = new Set((roomReview?.removed || []).filter(url => !room.gallery.includes(url)));
      const selected = Array.from(new Set(state.photoDraft.rooms[room.id] || [...room.gallery, ...uploaded])).filter(url => !removed.has(url));
      const proposedPropertyPhotos = isPilot ? [] : (state.workspace.property_draft?.photos?.photos || []);
      const sources = Array.from(new Set([...selected, ...room.gallery, ...uploaded, ...(roomReview?.uploads || []), ...proposedPropertyPhotos, ...(isPilot ? [] : state.mediaDraft.property), ...(state.workspace.property.photos || [])])).filter(url => !removed.has(url));
      return `<form class="partner-hotel-workspace__form" data-phw-room-form="photos" data-room-id="${room.id}"><h3>${html(text('roomPhotos'))}</h3>${isPilot ? `${root.CEHotelAlbum?'':`<p>${html(directRevision() ? directNotice() : galleryCopy('instructions'))}</p>`}${roomReview.latest_status === 'rejected' ? `<p>${html(galleryCopy('rejected'))}</p>` : ''}` : ''}<label class="partner-hotel-workspace__field">${html(text('photo'))}<input type="file" name="uploads" accept="image/jpeg,image/png,image/webp,image/avif,.jpg,.jpeg,.png,.webp,.avif" multiple /></label><button class="btn-sm" type="button" data-phw-upload-room>${html(text('upload'))}</button><div class="partner-hotel-workspace__grid">${photoChoices(sources, selected, null, 'gallery')}</div><label class="partner-hotel-workspace__field">${html(text('reason'))}<input name="reason" maxlength="500" required /></label><button class="btn-sm primary">${html(text('review'))}</button></form>`;
    }
    if (mode === 'structure' && capability('edit_room_structure')) return `<form class="partner-hotel-workspace__form" data-phw-room-form="structure" data-room-id="${room.id}"><h3>${html(text('roomStructure'))}</h3><div class="partner-hotel-workspace__form-grid">${['capacity_adults', 'capacity_children', 'max_occupancy', 'bathrooms', 'size_sqm', 'base_inventory_count', 'sort_order'].map((key) => `<label class="partner-hotel-workspace__field">${html(structureLabel(key))}<input name="${key}" type="number" step="${['bathrooms', 'size_sqm'].includes(key) ? '0.1' : '1'}" value="${room[key] ?? ''}" />${['bathrooms', 'size_sqm'].includes(key) && room[key] == null ? `<small>${html(text('notConfirmed'))}</small>` : ''}</label>`).join('')}<label class="partner-hotel-workspace__field">${html(text('inventoryMode'))}<select name="inventory_mode"><option value="pooled" ${room.inventory_mode === 'pooled' ? 'selected' : ''}>${html(text('pooled'))}</option><option value="unitized" ${room.inventory_mode === 'unitized' ? 'selected' : ''}>${html(text('unitized'))}</option></select></label></div><fieldset><legend>${html(text('bedConfiguration'))}</legend>${room.bed_configuration.length ? '' : `<p>${html(text('notConfirmed'))}</p>`}<div data-phw-bed-rows>${room.bed_configuration.map((bed) => bedRow(bed)).join('')}</div><button class="btn-sm" type="button" data-phw-add-bed>${html(text('addBed'))}</button></fieldset><label class="partner-hotel-workspace__field">${html(text('reason'))}<input name="reason" maxlength="500" required /></label><button class="btn-sm primary">${html(text('review'))}</button></form>`;
    return '';
  }

  function renderRooms() {
    const rooms = state.workspace.rooms || [];
    const selected = state.roomEditor?.inProperty ? null : rooms.find((room) => room.id === state.roomEditor?.id) || null;
    const cards = rooms.map((room) => `<article class="partner-hotel-workspace__card phw-room-card"><div class="phw-room-visual">${room.gallery[0] ? `<img src="${html(room.gallery[0])}" alt="${html(localized(room.name_i18n, room.code))}" loading="lazy">` : icon('rooms')}</div><div class="phw-room-info"><h3 dir="auto">${html(localized(room.name_i18n, room.code))}</h3>${statusBadge(enumLabel(room.status), room.status === 'active' ? 'success' : room.status === 'draft' ? 'info' : 'muted')}<ul class="partner-hotel-workspace__room-facts">${roomFacts(room).map((fact) => `<li>${html(fact)}</li>`).join('')}</ul><p>${html(room.amenities.length ? room.amenities.join(' · ') : text('noneConfigured'))}</p><div class="partner-hotel-workspace__actions">${capability('edit_room_content') && room.status !== 'disabled' ? `<button class="btn-sm" data-phw-room-edit="content" data-room-id="${room.id}">${html(text('editContent'))}</button>` : ''}${capability('edit_room_photos') && room.status !== 'disabled' ? `<button class="btn-sm" data-phw-room-edit="photos" data-room-id="${room.id}">${html(text('editPhotos'))}</button>` : ''}${capability('edit_room_structure') && room.status !== 'disabled' ? `<button class="btn-sm" data-phw-room-edit="structure" data-room-id="${room.id}">${html(text('editStructure'))}</button>` : ''}</div></div></article>`).join('');
    const create = capability('create_rooms') ? `<details class="partner-hotel-workspace__card"><summary>${html(text('createRoom'))}</summary><form class="partner-hotel-workspace__form" data-phw-room-create><div class="partner-hotel-workspace__form-grid"><label class="partner-hotel-workspace__field">${html(text('code'))}<input name="code" required /></label>${i18nFields('name', {})}${i18nFields('description', {}, true)}<label class="partner-hotel-workspace__field">${html(text('maximumOccupancy'))}<input name="max_occupancy" type="number" min="1" max="50" required /></label><label class="partner-hotel-workspace__field">${html(text('bathrooms'))}<input name="bathrooms" type="number" min="0" max="20" step="0.5" value="1" /></label><label class="partner-hotel-workspace__field">${html(text('size'))}<input name="size_sqm" type="number" min="1" step="0.1" /></label><label class="partner-hotel-workspace__field">${html(text('baseInventory'))}<input name="base_inventory_count" type="number" min="0" value="1" /></label><label class="partner-hotel-workspace__field">${html(text('inventoryMode'))}<select name="inventory_mode"><option value="pooled">${html(text('pooled'))}</option><option value="unitized">${html(text('unitized'))}</option></select></label><label class="partner-hotel-workspace__field">${html(text('amenities'))}<input name="amenities" /></label></div><label class="partner-hotel-workspace__field">${html(text('reason'))}<input name="reason" maxlength="500" required /></label><button class="btn-sm primary">${html(text('review'))}</button></form></details>` : '';
    return `<section class="partner-hotel-workspace__panel" data-phw-panel="rooms"><h2>${html(text('rooms'))}</h2><p class="partner-hotel-workspace__panel-copy">${html(text('roomHint'))}</p><div class="phw-room-list">${cards || `<p>${html(text('empty'))}</p>`}</div>${create}${selected ? `<section class="phw-room-editor"><header><span class="phw-quick-icon">${icon('rooms')}</span><h3 dir="auto">${html(localized(selected.name_i18n, selected.code))}</h3></header>${renderRoomEditor(selected)}</section>` : ''}</section>`;
  }

  function pricingTargetOptions(entity) {
    const pricing = state.workspace.pricing;
    if (!pricing) return '';
    if (entity === 'room_rate_price') return pricing.room_rates.filter((row) => row.base_nightly_rate_authoritative).map((row) => `<option value="${row.id}">${html(rateName(row.id))}</option>`).join('');
    if (entity === 'schedule_tier_price') return pricing.schedule_tiers.map((row) => { const schedule = pricing.schedules.find((item) => item.id === row.schedule_id); return `<option value="${row.id}">${html(localized(schedule?.name_i18n, schedule?.code || 'Schedule'))} · ${row.guest_count} ${html(text('guests'))} · ${row.threshold_nights} ${html(text('nights'))}</option>`; }).join('');
    if (entity === 'room_rate_tier_price') return pricing.room_rate_tiers.map((row) => `<option value="${row.id}">${html(rateName(row.room_rate_id))} · ${row.guest_count} ${html(text('guests'))} · ${row.threshold_nights} ${html(text('nights'))}</option>`).join('');
    return pricing.room_rates.map((row) => `<option value="${row.id}">${html(rateName(row.id))}</option>`).join('');
  }

  function renderCommercial(result) {
    if (!result) return '';
    const commercial = result.commercial;
    const blockers = result.blocking_reasons || [];
    return `<div class="partner-hotel-workspace__card"><h3>${html(text('stayPreview'))}</h3>${commercial ? `${commercialColumns(commercial, true)}<p>${html(text('readOnly'))}</p>` : `<p>${html(text('notCalculated'))}</p>`}${blockers.map((reason) => `<p>${html(blockerLabel(reason))}</p>`).join('')}</div>`;
  }

  function commissionRule(policy, quantity = null) {
    if (!policy) return text('notCalculated');
    if (policy.commission_mode === 'percent_booking_total') return `${policy.amount}% ${text('percentBooking')}`;
    const amount = formatMoney(policy.amount, policy.currency);
    return quantity == null ? `${amount} ${text('perRoomNight')}` : `${quantity} × ${amount} ${text('perRoomNight')}`;
  }

  function pricingSourceLabel(row) {
    if (row.base_nightly_rate_authoritative) return text('basePrice');
    if (row.pricing_schedule_id) return text('sharedTier');
    if (String(row.pricing_source || '').includes('tier')) return text('directTier');
    return String(row.pricing_source || text('notCalculated')).replaceAll('_', ' ');
  }

  function renderPricing() {
    if (state.reads.pricing) return `<section class="partner-hotel-workspace__panel" data-phw-panel="rates_pricing" data-phw-await-rates><h2>${html(text('pricing'))}</h2><p role="status">${html(text('checking'))}</p><div class="phw-skeleton"></div></section>`;
    const pricing = state.workspace.pricing;
    if (!pricing) return '';
    const reviewedTargets = Core.sevenArchesReviewedPricingTargets(state.workspace);
    if (reviewedTargets) return renderSevenArchesReviewedPricing(pricing, reviewedTargets);
    if (Core.hasSevenArchesReviewedPricingIdentity(state.workspace)) {
      return `<section class="partner-hotel-workspace__panel" data-phw-panel="rates_pricing"><h2>${html(text('pricing'))}</h2><div class="partner-hotel-workspace__status" data-tone="error">${html(text('pricingControlUnavailable'))}</div></section>`;
    }
    const blocked = pricing.mutation_blocked_reasons || [];
    const plans = pricing.rate_plans.map((row) => `<article class="partner-hotel-workspace__card"><h3>${html(localized(row.name_i18n, row.code))}</h3><p>${html(enumLabel(row.review_status))} · ${html(text(row.is_active ? 'active' : 'inactive'))}</p></article>`).join('');
    const rates = pricing.room_rates.map((row) => `<article class="partner-hotel-workspace__card" data-phw-room-rate-product><h3>${html(rateName(row.id))}</h3><p>${html(enumLabel(row.review_status))} · ${html(text(row.is_active ? 'active' : 'inactive'))}</p><dl><div><dt>${html(text('pricingSource'))}</dt><dd>${html(pricingSourceLabel(row))}</dd></div><div><dt>${html(text('currentNightlyPrice'))}</dt><dd>${html(formatMoney(row.base_nightly_rate, row.currency))}</dd></div></dl><p>${html(text(row.base_nightly_rate_authoritative ? 'editableBasePrice' : 'tierOwnedPrice'))}</p></article>`).join('');
    const policy = pricing.commission_policy;
    const policyCard = policy ? `<article class="partner-hotel-workspace__card" data-phw-commission-policy><h3>${html(text('commissionPolicy'))}</h3><p><strong>${html(commissionRule(policy))}</strong></p><p>${html(text('immutableCommercialRule'))} · ${html(text('readOnly'))}</p><small>${html(policy.code)}</small></article>` : '';
    const hasAuthoritativeBase = pricing.room_rates.some((row) => row.base_nightly_rate_authoritative);
    return `<section class="partner-hotel-workspace__panel" data-phw-panel="rates_pricing"><h2>${html(text('pricing'))}</h2><h3>${html(text('ratePlans'))}</h3><div class="partner-hotel-workspace__grid">${plans || `<p>${html(text('empty'))}</p>`}</div><h3>${html(text('roomRateProducts'))}</h3><div class="partner-hotel-workspace__grid">${rates || `<p>${html(text('empty'))}</p>`}${policyCard}</div>${blocked.length ? `<div class="partner-hotel-workspace__status" data-tone="warning">${html(text('blocked'))}: ${html(blocked.map(blockerLabel).join(', '))}</div>` : ''}
      <form class="partner-hotel-workspace__form" data-phw-pricing ${blocked.length ? 'aria-disabled="true"' : ''}><div class="partner-hotel-workspace__form-grid"><label class="partner-hotel-workspace__field">${html(text('priceField'))}<select name="entity"><option value="room_rate_price" ${hasAuthoritativeBase ? '' : 'disabled'}>${html(text('basePrice'))}</option><option value="schedule_tier_price">${html(text('sharedTier'))}</option><option value="room_rate_tier_price">${html(text('directTier'))}</option><option value="exact_date_price">${html(text('exactDate'))}</option></select></label><label class="partner-hotel-workspace__field">${html(text('exactProduct'))}<select name="target"></select></label><label class="partner-hotel-workspace__field" data-phw-exact-date hidden>${html(text('stayDate'))}<input name="stay_date" type="date" min="${todayIso()}" /></label><label class="partner-hotel-workspace__field">${html(text('nightlyPrice'))}<input name="nightly_rate" type="number" min="0" step="0.01" required /></label></div>${hasAuthoritativeBase ? '' : `<p class="partner-hotel-workspace__panel-copy">${html(text('authoritativeOnly'))}</p>`}<label class="partner-hotel-workspace__field">${html(text('reason'))}<input name="reason" maxlength="500" required /></label><button class="btn-sm primary" ${blocked.length ? 'disabled' : ''}>${html(text('review'))}</button></form>
      <form class="partner-hotel-workspace__form" data-phw-stay><h3>${html(text('stayPreview'))}</h3><div class="partner-hotel-workspace__form-grid"><label class="partner-hotel-workspace__field">${html(text('checkIn'))}<input name="check_in" type="date" min="${todayIso()}" value="${addDays(todayIso(), 1)}" required /></label><label class="partner-hotel-workspace__field">${html(text('checkOut'))}<input name="check_out" type="date" min="${addDays(todayIso(), 1)}" value="${addDays(todayIso(), 3)}" required /></label><label class="partner-hotel-workspace__field">${html(text('adults'))}<input name="adults" type="number" min="1" max="50" value="2" required /></label><label class="partner-hotel-workspace__field">${html(text('childAges'))}<input name="child_ages" placeholder="8, 12" /></label><label class="partner-hotel-workspace__field">${html(text('ratePlan'))}<select name="rate_plan_id"><option value="">${html(text('automatic'))}</option>${pricing.rate_plans.map((row) => `<option value="${row.id}">${html(localized(row.name_i18n, row.code))}</option>`).join('')}</select></label><label class="partner-hotel-workspace__field">${html(text('room'))}<select name="selected_room_type_id"><option value="">${html(text('automatic'))}</option>${state.workspace.rooms.map((room) => `<option value="${room.id}">${html(localized(room.name_i18n, room.code))}</option>`).join('')}</select></label><label class="partner-hotel-workspace__field">${html(text('allocation'))}<select name="allocation_rule_id"><option value="">${html(text('automatic'))}</option>${pricing.allocation_rules.map((row) => `<option value="${row.id}">${html(row.code)}</option>`).join('')}</select></label></div><button class="btn-sm" type="submit">${html(text('previewStay'))}</button></form>${renderCommercial(state.commercialPreview)}
    </section>`;
  }

  // Calendar overrides use the existing reviewed rate for the guest count and
  // whole-stay length. A blank field falls through independently to the next layer.
  async function mountRateCalendar() {
    const host=state.root?.querySelector('[data-rate-desk]');
    if (!host || state.section!=='rates_pricing' || host.dataset.started) return;
    host.dataset.started='1';
    const {partnerId,workspace,generation}=state, revision=directRevision();
    const targets=Core.sevenArchesReviewedPricingTargets(workspace);
    const current=()=>host.isConnected && state.workspace===workspace && state.generation===generation &&
      partnerId===state.partnerId && directRevision()===revision;
    const t=albumText, today=hotelDay();
    const L={
      title:t('Ceny za noc','Nightly rates','מחיר ללילה'),
      season:t('Sezon','Season','עונה'),dates:t('Wybrane daty','Specific dates','תאריכים נבחרים'),
      seasonName:t('Nazwa sezonu','Season name','שם העונה'),
      min:t('Min. nocy','Min. nights','מינ׳ לילות'),
      from:t('Pierwsza noc','First night','לילה ראשון'),until:t('Do dnia wyjazdu (bez tej nocy)','Until checkout (night excluded)','עד העזיבה (לא כולל הלילה)'),
      amount:t('Stała cena za noc (€)','Fixed price per night (€)','מחיר קבוע ללילה (€)'),
      flat:t('Stała cena zastępuje cennik dla wszystkich gości i długości pobytu w tym apartamencie. Zostaw pole puste, aby użyć wartości z sezonu lub cennika bazowego.','A fixed rate replaces all guest and length-of-stay prices for this apartment. Leave a field blank to use the underlying rate or minimum.','מחיר קבוע מחליף את התעריפים לכל מספר אורחים ומשך שהייה בדירה זו. שדה ריק יורש את המחיר או המינימום הקיים.'),
      minNote:t('Minimum dotyczy dnia przyjazdu.','Minimum applies on arrival.','המינימום נקבע ביום ההגעה.'),
      example:t('Podgląd cen','Price preview','תצוגה מקדימה'),
      base:t('Cennik bazowy','Base rates','תעריפי בסיס'),
      active:t('Sezony i wyjątki','Seasons and exceptions','עונות וחריגים'),
      help:t('Wybierz noc w tabeli, aby ustawić cenę lub minimum. Wybrane daty mają pierwszeństwo przed sezonem.','Tap a night to set its price or minimum. Specific dates take priority over a season.','בחרו לילה לשינוי מחיר או מינימום. תאריכים נבחרים קודמים לעונה.'),
      edit:t('Edytuj','Edit','עריכה'),remove:t('Usuń regułę','Remove rule','מחיקת כלל'),back:t('Wróć','Back','חזרה'),
      save:revision?t('Zapisz','Save','שמירה'):t('Wyślij do akceptacji','Submit for approval','שליחה לאישור'),
      success:revision?t('Zapisano ceny i zasady pobytu.','Rates and stay rules saved.','התעריפים והכללים נשמרו.'):t('Wysłano do akceptacji.','Sent for approval.','נשלח לאישור.'),
      inherit:t('Bez nadpisania','Inherit','לפי הכללים'),
      pending:t('Oczekuje na akceptację','Pending approval','ממתין לאישור'),
      retry:t('Wczytaj ponownie','Reload rates','טעינה מחדש'),
      issue:t('Nie udało się potwierdzić danych. Odśwież cennik przed kolejną zmianą.','Could not verify rates. Reload before editing again.','לא ניתן לאמת מחירים. טענו שוב לפני עריכה.'),
      invalid:t('Podaj cenę lub minimalną liczbę nocy.','Enter a price or a minimum stay.','הזינו מחיר או מינימום לילות.'),
      rate_overlap:t('Te daty pokrywają się z inną regułą tego typu. Edytuj istniejącą lub skróć zakres.','Another rule of this type covers these dates. Edit it or shorten the range.','יש חפיפה עם כלל מאותו סוג. ערכו אותו או קצרו את הטווח.'),
      rate_busy:t('Trwa rezerwacja w tym terminie. Spróbuj później.','A booking is in progress for these dates. Try later.','מתבצעת הזמנה בתאריכים אלה. נסו מאוחר יותר.'),
      rate_pending:t('Zmiana dla tego apartamentu czeka na decyzję administratora.','This apartment has a change awaiting approval.','שינוי בדירה זו ממתין לאישור.'),
      today:t('Dziś','Today','היום')
    };
    let month=state.calendarMonth && state.calendarMonth>=localMonth()?state.calendarMonth:localMonth();
    let guests=2,nights=2,model;
    const roomName=id=>{const r=targets.find(a=>a.room.id===id)?.room;return r?localized(r.name_i18n,r.code):'';};
    const money=amount=>new Intl.NumberFormat(state.language,{currency:'EUR',style:'currency',minimumFractionDigits:Number.isInteger(amount)?0:2,maximumFractionDigits:2}).format(amount);
    const when=iso=>new Intl.DateTimeFormat(state.language,{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(iso+'T12:00Z'));
    const matches=(a,room,iso)=>a.room===room && a.start<=iso && a.end>iso;
    const waiting=id=>model.pending.some(q=>q.detail.room===id);
    function rateFor(room,iso,rules=model.rules) {
      const match=k=>rules.find(v=>v.kind===k && matches(v,room,iso));
      const dates=match('dates'),season=match('season');
      const base=targets.find(a=>a.room.id===room).tiers.find(r=>r.guest_count===guests && r.threshold_nights===nights);
      return {amount:dates?.amount??season?.amount??base.nightly_rate,minimum:dates?.minimum??season?.minimum??2,
        source:dates?'dates':season?'season':'base',dates};
    }
    function summary(rule) {
      return (rule.remove?L.remove+' · ':'')+(rule.label||L[rule.kind])+' · '+roomName(rule.room)+'\n'+
        when(rule.start)+' – '+when(addDays(rule.end,-1))+'\n'+
        [rule.amount!=null?money(rule.amount):'',rule.minimum!=null?L.min+' '+rule.minimum:''].filter(Boolean).join(' · ');
    }
    const field=(title,control)=>`<label class="partner-hotel-workspace__field">${html(title)}${control}</label>`;
    const options=(values,current)=>values.map(n=>`<option value="${n}" ${n===current?'selected':''}>${n===10?'10+':n}</option>`).join('');
    function layout(message='') {
      host.innerHTML=`<div role="status">${html(message)}</div>
        <div class="ce-pr-line"><h3>${L.title}</h3>
        <div class="ce-pr-tools"><button class="btn-sm" data-new="season" type="button">+ ${L.season}</button>
        <button class="btn-sm primary" data-new="dates" type="button">+ ${L.dates}</button></div></div>
        <div class="ce-pr-line">
        <div class="ce-pr-tools"><button class="btn-sm" type="button" aria-label="${t('Poprzedni miesiąc','Previous month','חודש קודם')}" data-step="-1">‹</button>
        <input type="month" data-month aria-label="${t('Miesiąc','Month','חודש')}" min="${localMonth()}" max="9998-12" value="${month}">
        <button class="btn-sm" type="button" aria-label="${t('Następny miesiąc','Next month','חודש הבא')}" data-step="1">›</button>
        <button class="btn-sm" type="button" data-step="0">${L.today}</button></div>
        <div class="ce-pr-preview"><small>${L.example}</small>
        ${field(text('guests'),`<select data-guests>${options([2,3,4],guests).replace('>2<','>1–2<')}</select>`)}
        ${field(text('nights'),`<select data-length>${options([2,3,4,5,6,7,8,9,10],nights)}</select>`)}</div></div>
        <div class="ce-night-rail ce-pr-grid" tabindex="0" role="region" aria-label="${L.title}"></div>
        <div class="ce-pr-key">${['base','season','dates'].map(k=>`<span data-kind="${k}">${L[k]}</span>`).join('')}<span>${L.min} ↓</span></div>
        <small>${L.help} ${L.minNote}</small>
        ${model.rules.length+model.pending.length?`<h3>${L.active}</h3>`:''}
        ${model.pending.map(q=>`<div class="ce-pr-rule"><strong>${L.pending}</strong><span>${html(summary(q.detail))}</span></div>`).join('')}
        ${model.rules.map((r,i)=>`<div class="ce-pr-rule" data-kind="${r.kind}"><span>${html(summary(r))}</span><button class="btn-sm" type="button" data-rule="${i}" ${waiting(r.room)?'disabled':''}>${L.edit}</button></div>`).join('')}`;
      draw(true);
    }
    function draw(recenter) {
      const rail=host.querySelector('.ce-pr-grid'),{from,to}=monthRange(month),days=[];
      host.querySelector('[data-month]').value=month;
      host.querySelector('[data-step="0"]').disabled=month===localMonth();
      host.querySelector('[data-step="-1"]').disabled=month<=localMonth();
      host.querySelector('[data-step="1"]').disabled=month>='9998-12';
      const weekday=new Intl.DateTimeFormat(state.language,{weekday:'short',timeZone:'UTC'});
      for(let d=from;d<=to;d=addDays(d,1)) days.push(d);
      rail.innerHTML=`<table><thead><tr><th scope="col">${html(text('room'))}</th>${days.map(d=>`<th scope="col" ${d===today?'aria-current="date"':''}>${weekday.format(new Date(d+'T12:00Z'))}<b>${+d.slice(-2)}</b></th>`).join('')}</tr></thead>
        <tbody>${targets.map(({room})=>`<tr><th scope="row">${html(roomName(room.id))}</th>${days.map(d=>{
          const r=rateFor(room.id,d);
          return `<td><button type="button" data-date="${d}" data-room="${room.id}" data-kind="${r.source}"
            aria-label="${html([roomName(room.id),when(d),money(r.amount),L.min+' '+r.minimum,L[r.source]].join(' · '))}"
            ${d<today||waiting(room.id)?'disabled':''}><b>${d<today?'–':money(r.amount)}</b><small>${d<today?'':('↓ '+r.minimum)}</small></button></td>`;
        }).join('')}</tr>`).join('')}</tbody></table>`;
      if(recenter){
        const todayIndex=days.indexOf(today);
        rail.scrollLeft=(state.language==='he'?-1:1)*Math.max(0,todayIndex)*(rail.querySelector('td')?.offsetWidth||0);
      }
    }
    async function reload(message=''){
      host.innerHTML=`<small role="status">${t('Wczytywanie stawek…','Loading rates…','טוען מחירים…')}</small>`;
      try{
        const result=await Repository.rateCalendar(partnerId,workspace,revision,'list',{});
        if(!current())return;
        if(!Array.isArray(result.rules)||!Array.isArray(result.pending)||!targets.every(x=>result.bases?.[x.room.id]))throw Error();
        model=result;
        layout(message);
      }catch{
        if(current())host.innerHTML=`<small role="alert">${L.issue}</small><button class="btn-sm" data-reload type="button">${L.retry}</button>`;
      }
    }
    host.onchange=e=>{
      if(!current())return;
      const n=e.target;
      if(n.matches('[data-month]')){
        if(/^\d{4}-(0[1-9]|1[0-2])$/.test(n.value)&&n.value>=localMonth()&&n.value<='9998-12')month=n.value;
        draw(true);
      }
      if(n.matches('[data-guests]')){guests=+n.value;draw(false);}
      if(n.matches('[data-length]')){nights=+n.value;draw(false);}
    };
    host.onclick=e=>{
      const btn=e.target.closest('button');
      if(!btn||!current())return;
      const data=btn.dataset;
      if(data.reload!=null)return void reload();
      if(data.step!=null){month=+data.step?shiftMonth(month,+data.step):localMonth();draw(true);return;}
      if(data.rule!=null){const r=model.rules[+data.rule];edit(r.kind,r.room,r.start,r);return;}
      if(data.date){const r=rateFor(data.room,data.date);edit('dates',data.room,data.date,r.dates);return;}
      if(data.new)edit(data.new,(targets.find(a=>!waiting(a.room.id))||targets[0]).room.id,month===localMonth()?today:month+'-01');
    };
    function edit(kind,room,start,old) {
      if(state.loading || state.pending || state.root.querySelector('.ce-stay-dialog'))return;
      const dialog=document.createElement('dialog');
      dialog.className='ce-stay-dialog ce-pr-dialog';
      dialog.setAttribute('aria-labelledby','cePriceTitle');
      dialog.innerHTML=`<form class="partner-hotel-workspace__form">
        <header><h2 id="cePriceTitle">${L[kind]}</h2><button class="btn-sm" data-dismiss type="button" aria-label="${html(text('close'))}">×</button></header>
        <fieldset>
        ${field(text('room'),`<select name="unit" ${old?'disabled':''}>${targets.map(a=>`<option value="${a.room.id}" ${a.room.id===room?'selected':''}>${html(roomName(a.room.id))}</option>`).join('')}</select>`)}
        ${kind==='season'?field(L.seasonName,`<input name="season" maxlength="64" required pattern=".*\\S.*" value="${html(old?.label||'')}">`):''}
        <div class="ce-pr-pair">
        ${field(L.from,`<input name="start" type="date" min="${old?.start<today?old.start:today}" value="${old?.start||start}" required>`)}
        ${field(L.until,`<input name="end" type="date" value="${old?.end||(kind==='dates'?addDays(start,1):addDays(monthRange(month).to,1))}" required>`)}
        </div><div class="ce-pr-pair">
        ${field(L.amount,`<input name="amount" type="number" inputmode="decimal" min="10" max="99999.99" step=".01" placeholder="${L.inherit}" value="${old?.amount??''}">`)}
        ${field(L.min,`<input name="minimum" type="number" inputmode="numeric" min="2" max="365" placeholder="2–365" value="${old?.minimum??''}">`)}
        </div><small>${L.flat} ${L.minNote}</small>
        </fieldset>
        <div data-summary aria-live="polite"></div><small>${revision?t('Zmiana zacznie obowiązywać po zapisie.','Changes take effect on save.','השינויים יחולו בשמירה.'):t('Wymagana akceptacja administratora.','Admin approval required.','נדרש אישור מנהל.')}</small>
        <span role="alert"></span><button type="submit" class="btn-sm primary">${html(text('review'))}</button>
        <button data-back type="button" class="btn-sm" hidden>${L.back}</button>
        ${old?`<button data-remove class="btn-sm" type="button">${L.remove}</button>`:''}</form>`;
      state.root.append(dialog);
      const form=dialog.querySelector('form'),f=form.elements,fieldset=form.querySelector('fieldset');
      const err=form.querySelector('[role=alert]'),out=form.querySelector('[data-summary]');
      const submit=form.querySelector('[type=submit]'),back=form.querySelector('[data-back]'),remove=form.querySelector('[data-remove]');
      let pending=null,busy=false;
      function range(reset=false){
        const s=f.start.value;if(!s)return;
        f.end.min=addDays(s<today?today:s,1);
        f.end.max=addDays(s,730);
        if(reset && f.end.value<=s) f.end.value=kind==='season'?addDays(monthRange(s.slice(0,7)).to,1):f.end.min;
      }
      range();
      f.start.onchange=()=>range(true);
      form.oninput=()=>{err.textContent='';};
      form.querySelector('[data-dismiss]').onclick=()=>dialog.close();
      dialog.oncancel=e=>{if(busy && pending)e.preventDefault();};
      dialog.onclose=()=>dialog.remove();
      function toggle(locked){
        fieldset.hidden=locked;
        fieldset.disabled=locked;
        back.hidden=!locked;
        if(remove)remove.hidden=locked;
        submit.textContent=locked?(pending.detail.remove&&revision?L.remove:L.save):text('review');
      }
      back.onclick=()=>{pending=null;toggle(false);out.textContent='';err.textContent='';};
      function preview(d){
        const updated=model.rules.filter(r=>r.id!==d.id);
        if(!d.remove)updated.push(d);
        const first=d.start<today?today:d.start;
        const groups=[];
        for(let date=first;date<d.end;date=addDays(date,1)){
          const {amount,minimum}=rateFor(d.room,date,updated);
          const last=groups[groups.length-1];
          if(last && last.amount===amount && last.minimum===minimum)last.end=date;
          else groups.push({start:date,end:date,amount,minimum});
        }
        return summary(d)+'\n\n'+L.example+' · '+text('guests')+' '+guests+' · '+text('nights')+' '+(nights===10?'10+':nights)+'\n'+
          groups.map(r=>when(r.start)+(r.start!==r.end?' – '+when(r.end):'')+' · '+money(r.amount)+' · '+L.min+' '+r.minimum).join('\n');
      }
      async function send(deleting) {
        if(busy||!current())return;
        const saving=!!pending;
        const detail=pending?.detail||{id:old?.id||null,room:f.unit.value,kind,start:f.start.value,end:f.end.value,
          label:f.season?.value.trim()||'',amount:f.amount.value?Number(f.amount.value):null,
          minimum:f.minimum.value?Number(f.minimum.value):null,remove:false,base:model.bases[f.unit.value]};
        if(deleting)Object.assign(detail,{id:old.id,start:old.start,end:old.end,label:old.label,amount:old.amount,minimum:old.minimum,remove:true});
        if(waiting(detail.room)){err.textContent=L.rate_pending;return;}
        if(detail.amount==null&&detail.minimum==null){err.textContent=L.invalid;return;}
        err.textContent='';busy=true;
        const buttons=[...form.querySelectorAll('button')];
        buttons.forEach(b=>b.disabled=true);
        fieldset.disabled=true;
        try{
          const reply=await Repository.rateCalendar(partnerId,workspace,revision,saving?'save':'review',pending||{detail});
          if(!current()||!dialog.open)return;
          if(reply?.immediate!==!!revision || (saving?!reply.id:!reply.stamp))throw Error();
          if(!saving){
            out.textContent=preview(detail);
            pending={detail,stamp:reply.stamp};toggle(true);
            dialog.scrollTop=0;
          }else{
            dialog.close();
            month=detail.start<today?localMonth():detail.start.slice(0,7);
            await reload(L.success);
          }
        }catch(e){
          if(!current()||!dialog.open)return;
          const key=['rate_pending','rate_busy','rate_overlap'].find(k=>String(e.message).includes(k));
          err.textContent=L[key]||L.issue;
          if(saving||!key){
            submit.hidden=true;back.hidden=true;if(remove)remove.hidden=true;
            const retry=document.createElement('button');retry.type='button';retry.className='btn-sm';retry.textContent=L.retry;
            retry.onclick=()=>{dialog.close();reload();};form.append(retry);
          }
        }finally{
          buttons.forEach(b=>b.disabled=false);busy=false;fieldset.disabled=!!pending;
        }
      }
      if(remove)remove.onclick=()=>send(true);
      form.onsubmit=e=>{e.preventDefault();e.stopPropagation();send(false);};
      dialog.showModal();
    }
    await reload();
  }

  function renderSevenArchesReviewedPricing(pricing, targets) {
    const policy = pricing.commission_policy;
    const policyCard = policy ? `<article class="partner-hotel-workspace__card" data-phw-commission-policy><h3>${html(text('commissionPolicy'))}</h3><p><strong>${html(commissionRule(policy))}</strong></p><p>${html(text('commissionReadOnly'))}</p><small>${html(policy.code)}</small></article>` : '';
    const proposals = [...(state.pricingControl?.proposals || [])];
    if (state.pricingProposal && !proposals.some((entry) => entry.proposal_id === state.pricingProposal.proposal_id)) {
      proposals.unshift({ ...state.pricingProposal, reason: '', item_count: 0, created_at: null, expires_at: null, consumed_at: null });
    }
    const proposalStatus = (entry) => entry.status === 'pending_admin_review'
      && entry.expires_at && Date.parse(entry.expires_at) <= Date.now()
      ? 'expired'
      : entry.status;
    const proposal = proposals.length ? `<section data-phw-reviewed-pricing-status><h3>${html(text('pricingProposalHistory'))}</h3><div class="partner-hotel-workspace__grid">${proposals.map((entry) => `<article class="partner-hotel-workspace__card"><strong>${html(enumLabel(proposalStatus(entry)))}</strong><p>${entry.reason ? html(entry.reason) : ''}</p>${entry.expires_at ? `<br><small>${html(text('expires'))}: ${html(entry.expires_at)}</small>` : ''}${entry.consumed_at ? `<br><small>${html(text('consumed'))}: ${html(entry.consumed_at)}</small>` : ''}</article>`).join('')}</div></section>` : '';
    const hasPending = proposals.some((entry) => proposalStatus(entry) === 'pending_admin_review');
    const canPropose = capability('manage_prices') && state.pricingControl && !hasPending;
    const matrices = targets.map((target, targetIndex) => {
      const guests = [...new Set(target.tiers.map((tier) => tier.guest_count))].sort((a, b) => a - b);
      const nights = [...new Set(target.tiers.map((tier) => tier.threshold_nights))].sort((a, b) => a - b);
      const guestAttrs = (guest) => `data-phw-guest-cell="${guest}" data-guest-hidden="${guest !== guests[0]}"`;
      const rows = nights.map((night) => `<tr><th scope="row">${night}<small>${html(text('nights'))}</small></th>${guests.map((guest) => {
        const tier = target.tiers.find((row) => row.threshold_nights === night && row.guest_count === guest);
        if (!tier) return `<td ${guestAttrs(guest)}>${html(text('notProvided'))}</td>`;
        return `<td ${guestAttrs(guest)} data-phw-reviewed-tier-row><span class="phw-active-price">${html(formatMoney(tier.nightly_rate, target.schedule.currency))}</span><label class="partner-hotel-workspace__field"><span class="phw-sr-only">${html(text('requestedPrice'))}</span><input data-phw-reviewed-tier name="price_${html(tier.id)}" data-tier-id="${html(tier.id)}" data-before-price="${html(tier.nightly_rate)}" type="number" min="10" max="9999999999.99" step="0.01" value="${html(tier.nightly_rate)}" ${canPropose ? '' : 'disabled'} aria-label="${html(`${localized(target.room.name_i18n, target.room.code)} · ${guest} ${text('guests')} · ${night} ${text('nights')} · ${text('requestedPrice')}`)}"></label></td>`;
      }).join('')}</tr>`).join('');
      return `<article class="partner-hotel-workspace__card phw-pricing-room" data-phw-reviewed-room="${html(target.roomKey)}" ${targetIndex ? 'hidden' : ''}><header><div>${statusBadge(text('activePricing'), 'success')}<h3>${html(localized(target.room.name_i18n, target.room.code))}</h3></div><span class="phw-tier-count">${target.tiers.length} · ${html(target.schedule.currency)}</span></header><p>${html(localized(target.schedule.name_i18n, target.schedule.code))} · ${html(text('reviewedPricingMatrix'))}</p><p>${html(text('localDraft'))}</p><label class="partner-hotel-workspace__field phw-guest-selector">${html(text('guests'))}<select data-phw-guest-filter>${guests.map((guest) => `<option value="${guest}">${guest} ${html(text('guests'))}</option>`).join('')}</select></label><div class="partner-hotel-workspace__table-wrap"><table class="phw-price-matrix"><caption>${html(text('currentPrice'))} / ${html(text('draftProposal'))}</caption><thead><tr><th scope="col">${html(text('minimumNights'))}</th>${guests.map((guest) => `<th scope="col" ${guestAttrs(guest)}>${guest} ${html(text('guests'))}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div></article>`;
    }).join('');
    const unavailable = state.pricingControlError ? `<div class="partner-hotel-workspace__status" data-tone="warning">${html(text('pricingControlUnavailable'))}</div>` : '';
    const selectors = `<div class="phw-pricing-selectors" role="group" aria-label="${html(text('rooms'))}">${targets.map((target, index) => `<button class="phw-pricing-selector" type="button" data-phw-pricing-room="${html(target.roomKey)}" aria-pressed="${index === 0}"><span class="phw-quick-icon">${icon('rooms')}</span><span><strong dir="auto">${html(localized(target.room.name_i18n, target.room.code))}</strong><small>${html(localized(target.schedule.name_i18n, target.schedule.code))}</small></span><span>${statusBadge(text(target.rate.is_active ? 'active' : 'inactive'), target.rate.is_active ? 'success' : 'muted')}<small>${html(target.schedule.currency)} · ${target.tiers.length} ${html(text('reviewed'))}</small></span></button>`).join('')}</div>`;
    const layout = `${selectors}<div class="phw-module-layout phw-pricing-layout"><div class="phw-module-main">${matrices}${canPropose ? `<section class="partner-hotel-workspace__card"><h3>${html(text('draftProposal'))}</h3><label class="partner-hotel-workspace__field">${html(text('reason'))}<input name="reason" minlength="3" maxlength="500" required></label><div class="partner-hotel-workspace__actions"><button class="btn-sm primary" type="submit">${html(text('previewProposal'))}</button></div><p>${html(text('localDraft'))}</p></section>` : ''}</div><aside class="phw-module-aside">${policyCard}<article class="partner-hotel-workspace__card"><span class="phw-quick-icon">${icon('pricing')}</span><h3>${html(text('stayPreview'))}</h3>${statusBadge(text('notCalculated'), 'muted')}<p>${html(text('commercialHint'))}</p></article></aside></div>`;
    const form = canPropose ? `<form class="phw-pricing-form" data-phw-seven-arches-pricing>${layout}</form>` : `${layout}<div class="partner-hotel-workspace__status" data-tone="warning">${html(text(hasPending ? 'pendingReview' : 'pricingControlUnavailable'))}</div>`;
    return `<section class="partner-hotel-workspace__panel" data-phw-panel="rates_pricing"><h2>${html(text('pricing'))}</h2>${capability('manage_prices') && state.pricingControl ? `<section class="partner-hotel-workspace__card ce-price-desk" data-rate-desk></section><h3>${albumText('Cennik bazowy według liczby gości i nocy','Base rates by guests and nights','מחירי בסיס לפי אורחים ולילות')}</h3>` : ''}<p class="partner-hotel-workspace__panel-copy">${html(text('reviewedPricingIntro'))}</p>${proposal}${unavailable}${form}</section>`;
  }

  // Release gate: keep the current Admin-proposal UI until the 114496
  // backend, authenticated DB tests, and worker health are accepted.
  // This flag is intentionally not enabled in production by this change.
  function directExternalCalendarEnabled() {
    return state.externalCalendarDirect === true
      && state.workspace?.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET
      && capability('manage_availability');
  }

  function externalCalendarProviderLabel(sourceType) {
    return text(sourceType === 'booking_com' ? 'bookingCom' : sourceType === 'airbnb' ? 'airbnb' : 'genericIcal');
  }

  function externalCalendarProviderOptions(selected = 'ical') {
    return [
      ['booking_com', 'bookingCom'],
      ['airbnb', 'airbnb'],
      ['ical', 'genericIcal'],
    ].map(([value, label]) => `<option value="${value}" ${selected === value ? 'selected' : ''}>${html(text(label))}</option>`).join('');
  }


  function generatedCalendarCode(provider, room, sources) {
    if (!['booking_com', 'airbnb', 'ical'].includes(provider)
      || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(room)) return '';
    const prefix = provider === 'booking_com' ? 'booking' : provider;
    const base = prefix + '-' + room.replace(/-/g, '').slice(0, 12).toLowerCase();
    const used = new Set(sources.map((entry) => String(entry.code || '').toLowerCase()));
    let code = base;
    for (let n = 2; used.has(code) && n <= 999; n += 1) code = base + '-' + n;
    return used.has(code) ? '' : code;
  }

  function renderCalendarWizard(roomOptions) {
    const providerCard = (key, label) => `<label class="phw-calendar-wizard__provider"><input type="radio" name="source_type" value="${key}" required><strong>${html(text(label))}</strong><small>iCal / ICS</small></label>`;
    const guide = (key, message, href, linkKey) => `<div data-phw-wizard-guide="${key}" class="phw-calendar-wizard__guide" hidden><p>${html(text(message))}</p>${href ? `<a target="_blank" rel="noopener noreferrer" href="${href}">${html(text(linkKey))}</a>` : ''}</div>`;
    return `<details class="partner-hotel-workspace__card phw-calendar-wizard">
      <summary>${html(text('wizardTitle'))}</summary>
      <form class="partner-hotel-workspace__form phw-calendar-wizard__form" data-phw-external-create data-phw-calendar-wizard>
        <p class="partner-hotel-workspace__panel-copy">${html(text(directExternalCalendarEnabled() ? 'wizardIntroDirect' : 'wizardIntro'))}</p>
        <fieldset class="phw-calendar-wizard__providers">
          <legend>${html(text('wizardProvider'))}</legend>
          <div class="phw-calendar-wizard__options">
            ${providerCard('booking_com','bookingCom')}
            ${providerCard('airbnb','airbnb')}
            ${providerCard('ical','genericIcal')}
          </div>
        </fieldset>
        <p data-phw-wizard-hint class="partner-hotel-workspace__panel-copy">${html(text('wizardChooseHint'))}</p>
        ${guide('booking_com','wizardBooking','https://www.youtube.com/watch?v=Smj-WfWpi4o','wizardLinkBooking')}
        ${guide('airbnb',directExternalCalendarEnabled() ? 'wizardAirbnbDirect' : 'wizardAirbnb','https://www.airbnb.com/help/article/99','wizardLinkAirbnb')}
        ${guide('ical','wizardIcal',null,null)}
        <label class="partner-hotel-workspace__field">${html(text('wizardRoom'))}
          <select name="room_type_id" required><option value="" disabled selected>${html(text('wizardPlaceholder'))}</option>${roomOptions}</select>
        </label>
        <div data-ce-preview hidden></div>
        <p class="partner-hotel-workspace__panel-copy">${html(text('wizardWarning'))}</p>
        <details class="phw-calendar-wizard__advanced">
          <summary>${html(text('wizardAdvanced'))}</summary>
          <div class="partner-hotel-workspace__form-grid">
            <label class="partner-hotel-workspace__field">${html(text('wizardCode'))}<input name="code" data-phw-wizard-code maxlength="80" pattern="[a-z0-9][a-z0-9_\\x2d]{0,79}" required></label>
            <label class="partner-hotel-workspace__field">${html(text('intervalMinutes'))}<input name="sync_interval_minutes" type="number" min="15" max="1440" value="${directExternalCalendarEnabled() ? 15 : 60}" required></label>
            <label class="partner-hotel-workspace__field">${html(text('unitsPerEvent'))}<input name="units_per_event" type="number" min="1" max="100" value="1" required></label>
            <label class="partner-hotel-workspace__field">${html(text('priority'))}<input name="priority" type="number" min="-32768" max="32767" value="100" required></label>
          </div>
          <p class="partner-hotel-workspace__panel-copy">${html(text('wizardUnitsNote'))}</p>
          <label class="partner-hotel-workspace__field">${html(text('reason'))}<input name="reason" minlength="3" maxlength="500" value="${html(text('wizardReason'))}" required></label>
        </details>
        <p class="phw-calendar-wizard__next">${html(text(directExternalCalendarEnabled() ? 'wizardNextDirect' : 'wizardNext'))}</p>
        <button type="submit" class="btn-sm primary" ${roomOptions ? '' : 'disabled'}>${html(text(directExternalCalendarEnabled() ? 'wizardSubmitDirect' : 'wizardSubmit'))}</button>
      </form>
    </details>`;
  }

  function renderExternalCalendars() {
    if (state.reads.calendar) return `<section class="partner-hotel-workspace__form"><h3>${html(text('externalCalendars'))}</h3><p role="status">${html(text('checking'))}</p></section>`;
    if (state.externalCalendarError) return `<section class="partner-hotel-workspace__form"><h3>${html(text('externalCalendars'))}</h3><div class="partner-hotel-workspace__status" data-tone="warning">${html(text('unavailable'))}</div></section>`;
    const control = state.externalCalendar;
    if (!control) return `<section class="partner-hotel-workspace__form"><h3>${html(text('externalCalendars'))}</h3><p>${html(text('loading'))}</p></section>`;
    const capability = control.provider_capability;
    const providerActive = capability.stage === 'provider_types_active';
    const roomOptions = control.rooms.filter((room) => room.status === 'active')
      .map((room) => `<option value="${room.id}">${html(localized(room.name_i18n, room.id))}</option>`).join('');
    let cards = control.sources.map((source) => {
      const room = control.rooms.find((entry) => entry.id === source.room_type_id);
      const health = source.health;
      const canReview = providerActive && capability.source_review_available;
      const canManageUrl = canReview && capability.private_url_management_available && !source.is_enabled;
      const canEnable = capability.activation_available && source.secret_configured && source.review_status === 'reviewed';
      const blocker = !source.secret_configured
        ? 'privateUrlRequired'
        : source.review_status !== 'reviewed'
          ? 'adminReviewRequired'
          : !capability.worker_scheduler_ready ? 'providerWorkerUnavailable' : 'activationOff';
      return `<article class="partner-hotel-workspace__card" data-phw-external-source="${source.id}" data-provider-stage="${html(capability.stage)}"><h4>${html(source.code)}</h4><p>${html(externalCalendarProviderLabel(source.source_type))} · ${html(localized(room?.name_i18n, source.room_type_id))} · ${html(source.secret_configured ? text('configured') : text('notConfigured'))} · ${html(source.review_status)}</p><p>${statusBadge(text(health.status), health.status === 'healthy' ? 'success' : 'muted')}</p><div data-ce-export="${source.room_type_id}" data-provider="${html(source.source_type)}"></div><details class="phw-source-health"><summary>${html(text('health'))}</summary><dl><div><dt>${html(text('attempts'))}</dt><dd>${html(health.last_attempt_at || '—')}</dd></div><div><dt>${html(text('success'))}</dt><dd>${html(health.last_success_at || '—')}</dd></div><div><dt>${html(text('failure'))}</dt><dd>${html(health.last_error_code || health.last_error_message || '—')}</dd></div><div><dt>${html(text('events'))}</dt><dd>${health.last_event_count}</dd></div><div><dt>${html(text('activeEvents'))}</dt><dd>${health.last_active_event_count}</dd></div><div><dt>${html(text('blocks'))}</dt><dd>${health.last_block_count}</dd></div></dl></details><details class="phw-source-settings"><summary>${html(text('externalCalendarEdit'))}</summary><form class="partner-hotel-workspace__form" data-phw-external-source-form data-source-id="${source.id}"><h5>${html(text('externalCalendarEdit'))}</h5><fieldset ${canReview ? '' : 'disabled'}><div class="partner-hotel-workspace__form-grid"><label class="partner-hotel-workspace__field">${html(text('calendarProvider'))}<select name="source_type" required>${externalCalendarProviderOptions(source.source_type)}</select></label><label class="partner-hotel-workspace__field">${html(text('room'))}<select name="room_type_id">${roomOptions.replace(`value="${source.room_type_id}"`, `value="${source.room_type_id}" selected`)}</select></label><label class="partner-hotel-workspace__field">${html(text('code'))}<input name="code" value="${html(source.code)}" required maxlength="80"></label><label class="partner-hotel-workspace__field">${html(text('intervalMinutes'))}<input name="sync_interval_minutes" type="number" min="15" max="1440" value="${source.sync_interval_minutes}" required></label><label class="partner-hotel-workspace__field">${html(text('unitsPerEvent'))}<input name="units_per_event" type="number" min="1" max="100" value="${source.units_per_event}" required></label><label class="partner-hotel-workspace__field">${html(text('priority'))}<input name="priority" type="number" min="-32768" max="32767" value="${source.priority}" required></label></div><p class="partner-hotel-workspace__panel-copy">${html(text('calendarProviderNote'))}</p><label class="partner-hotel-workspace__field">${html(text('reason'))}<input name="reason" minlength="3" maxlength="500" required></label><button class="btn-sm" type="submit">${html(text('review'))}</button></fieldset></form></details><div class="partner-hotel-workspace__actions"><button class="btn-sm" type="button" data-phw-external-secret="${source.secret_configured ? 'rotate' : 'set'}" data-source-id="${source.id}" ${canManageUrl ? '' : 'disabled'}>${html(text(source.secret_configured ? 'rotateUrl' : 'setUrl'))}</button>${source.secret_configured && !source.is_enabled ? `<button class="btn-sm" type="button" data-phw-external-secret="clear" data-source-id="${source.id}" ${canManageUrl ? '' : 'disabled'}>${html(text('clearUrl'))}</button>` : ''}${source.is_enabled ? `<button class="btn-sm" type="button" data-phw-external-lifecycle="disable" data-source-id="${source.id}" ${canReview ? '' : 'disabled'}>${html(text('disableSource'))}</button>` : `<button class="btn-sm" type="button" data-phw-external-lifecycle="enable" data-source-id="${source.id}" ${canEnable ? '' : `disabled title="${html(text(blocker))}"`}>${html(text('enableSource'))}</button>`}<button class="btn-sm" type="button" data-phw-external-sync data-source-id="${source.id}" ${source.is_enabled && capability.manual_sync_available ? '' : 'disabled'}>${html(text('triggerSync'))}</button></div>${!source.is_enabled && !canEnable ? `<p class="partner-hotel-workspace__panel-copy">${html(text(blocker))}</p>` : ''}</article>`;
    }).join('');
    cards += control.provider_proposals.map((proposal) => {
      const room = control.rooms.find((entry) => entry.id === proposal.room_type_id);
      const status = proposal.status === 'pending_admin_review'
        ? text('pendingReview') : proposal.status === 'accepted' ? text('acceptedProposal') : text('rejectedProposal');
      return `<article class="partner-hotel-workspace__card" data-phw-external-proposal="${proposal.proposal_id}" data-proposal-status="${proposal.status}"><h4>${html(text('providerProposalHistory'))}</h4><p><strong>${html(status)}</strong> · ${html(externalCalendarProviderLabel(proposal.source_type || 'ical'))} · ${html(localized(room?.name_i18n, proposal.room_type_id || proposal.source_id))}</p><p>${html(proposal.reason)}</p><p>${html(text('expires'))}: ${html(proposal.expires_at)}</p></article>`;
    }).join('');
    return `<section class="partner-hotel-workspace__form" data-phw-external-calendars data-provider-stage="${html(capability.stage)}"><h3>${html(text('externalCalendars'))}</h3><p class="partner-hotel-workspace__panel-copy">${html(text('calendarUrlNeverShown'))}</p>${providerActive ? '' : `<div class="partner-hotel-workspace__status" data-tone="warning">${html(text('providerUnavailable'))}</div>`}<div class="partner-hotel-workspace__grid">${cards || `<p>${html(text('empty'))}</p>`}</div>${providerActive && capability.source_review_available ? renderCalendarWizard(roomOptions) : ''}</section>`;
  }

  const monthLabels = {
    en:['Year','Previous month','Next month','This month','Could not load this month.','Retry','Busy · iCal'],
    pl:['Rok','Poprzedni miesiąc','Następny miesiąc','Bieżący miesiąc','Nie udało się pobrać miesiąca.','Ponów','Zajęte · iCal'],
    he:['שנה','החודש הקודם','החודש הבא','החודש הנוכחי','לא ניתן לטעון את החודש','נסו שוב','תפוס · iCal']
  };
  function localMonth(){
    const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Nicosia',year:'numeric',month:'2-digit'}).formatToParts(new Date());
    return parts.find(v=>v.type==='year').value+'-'+parts.find(v=>v.type==='month').value;
  }
  function shiftMonth(month,step) {
    const d=new Date(month+'-01T12:00:00Z');
    d.setUTCMonth(d.getUTCMonth()+step);
    return d.toISOString().slice(0,7);
  }
  function monthRange(month){
    const from=month+'-01',d=new Date(from+'T12:00:00Z');
    d.setUTCMonth(d.getUTCMonth()+1,0);
    return {from,to:d.toISOString().slice(0,10)};
  }
  let monthRead=null;
  function calendarData(){
    const data=monthRead?.workspace===state.workspace ? monthRead.data : null;
    return data || state.workspace?.availability;
  }
  function calendarControls(rooms,selectedRoom,month) {
    const t=monthLabels[state.language]||monthLabels.en,year=Number(month.slice(0,4));
    const choice=(value,label,current)=>`<option value="${value}" ${value===current?'selected':''}>${html(label)}</option>`;
    const field=(label,attr,options)=>`<label class="partner-hotel-workspace__field">${html(label)}<select ${attr}>${options}</select></label>`;
    const names=Array.from({length:12},(_,i)=>choice(String(i+1).padStart(2,'0'),new Intl.DateTimeFormat(state.language,{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(year,i,1))),month.slice(5))).join('');
    const years=Array.from({length:Math.min(9999,year+10)-Math.max(1000,year-10)+1},(_,i)=>Math.max(1000,year-10)+i).map(y=>choice(y,String(y),year)).join('');
    const nav=(action,label,title)=>`<button type="button" class="btn-sm" data-ce-shift="${action}" aria-label="${html(title)}" style="min-height:40px;min-width:42px">${html(label)}</button>`;
    return `<div class="phw-calendar-filters" style="flex-wrap:wrap;align-items:end">
      ${field(albumText('Wyróżnij pokój','Highlight room','הדגשת חדר'),'data-phw-calendar-room',rooms.map(r=>choice(r.id,localized(r.name_i18n,r.code),selectedRoom)).join(''))}
      ${field(text('month'),'data-phw-calendar-month',names)}
      ${field(t[0],'data-phw-calendar-year',years)}
      </div></header><div class="partner-hotel-workspace__actions" style="margin:0 0 16px;align-items:center;flex-wrap:wrap">
      ${nav('-1','‹',t[1])}${nav('today',t[3],t[3])}${nav('1','›',t[2])}
      <strong>${html(new Intl.DateTimeFormat(state.language,{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(month+'-01T12:00:00Z')))}</strong></div>`;
  }
  async function requestMonth(month,force=false){
    if(!/^\d{4}-(0[1-9]|1[012])$/.test(month)||Number(month.slice(0,4))<1000||state.loading||!state.workspace?.availability||!capability('manage_availability'))return;
    const workspace=state.workspace,partner=state.partnerId,root=state.root;
    if(!force && monthRead?.workspace===workspace && monthRead.month===month && !monthRead.error)return;
    const read=monthRead={workspace,month,loading:true};
    state.calendarMonth=month;
    const current=()=>monthRead===read&&state.workspace===workspace&&state.partnerId===partner&&state.root===root&&!root.hidden;
    const {from,to}=monthRange(month);
    refreshCalendar();
    try{
      const bundle=await Repository.stayDesk(partner,workspace,null,'month',{start:from});
      if(!current())return;
      const data=bundle?.month;
      if(data?.hotel_id!==workspace.hotel_id || data.from!==from || data.to!==to || !Array.isArray(bundle.manual)
        || workspace.rooms.some(room=>room.status==='active' && !Array.isArray(bundle.external?.[room.id]))) throw new Error('Incomplete calendar');
      read.meta=bundle;
      window.HotelsV2WorkspaceCore.normalizeAvailabilityControl(data,workspace.hotel_id);
      read.data=data;
    }catch{read.error=true;}
    if(!current())return;
    read.loading=false;
    if(['bookings','calendar_availability'].includes(state.section))refreshCalendar();
  }
  function refreshCalendar(){
    const panel=state.root.querySelector('[data-phw-panel="calendar_availability"],[data-phw-panel="bookings"]');
    if(!panel)return;
    const preview=panel.querySelector('[data-ce-calendar-content]');
    if(!preview)return;
    preview.innerHTML=calendarContent(state.workspace.rooms.filter(r=>r.status==='active'));
    markMonth(preview);
  }
  function markMonth(panel) {
    const rail = panel.querySelector('[data-stay-scroll]');
    if (!rail) return;
    const focus=state.bookingFocus;
    const target=focus?.workspace===state.workspace.hotel_id && focus.partnerId===state.partnerId &&
      rail.querySelector(`[data-ce-night="${focus.date}"]`)?.closest('td');
    state.bookingFocus=null;
    const today = target || rail.querySelector('[aria-current="date"]');
    if (today) rail.scrollLeft = (state.language === 'he' ? -1 : 1) * Math.max(0, today.cellIndex - 2) * today.offsetWidth;
  }
  function nightLabel(kind) {
    return ({
      open: text('open'), block: albumText('Zablokuj termin','Block dates','חסימת תאריכים'),
      release: albumText('Odblokuj termin','Unblock dates','פתיחת תאריכים'),
      manual: albumText('Twoja blokada','Your block','חסימה שלך'),
      ical: 'iCal', booked: albumText('Rezerwacja','Booked','הוזמן'),
      held: albumText('Wstrzymane','Held','שמור'), closed:text('closed'), unknown:text('unknownDay')
    })[kind];
  }
  // A single, assignment-scoped month powers both Calendar and Bookings.
  function reservationAccess(){
    return state.workspace?.hotel_id===Core.PUBLISHED_ARCHITECTURE_TARGET &&
      historyAllowed() && !!state.workspace.availability && capability('manage_availability');
  }
  function reservationData(){
    const snapshot=monthRead?.workspace===state.workspace && monthRead.data && monthRead.meta?.reservations;
    return reservationAccess() && snapshot?.hotel===state.workspace.hotel_id ? snapshot : null;
  }
  function reservationRows(){
    const data=reservationData();
    return data ? [...data.stays,...data.online].sort((a,b)=>a.start.localeCompare(b.start)) : [];
  }
  function reservationRoom(entry){
    return (entry.rooms||[entry.room]).map(id=>{
      const r=state.workspace.rooms.find(item=>item.id===id);
      return r?localized(r.name_i18n,r.code):text('room');
    }).join(' + ');
  }
  function reservationLabel(row){
    return row.online?'CyprusEye #'+row.id.slice(0,8):row.name;
  }
  function reservationDates(row){
    const fmt=d=>deskDate(d,{day:'numeric',month:'short',year:'numeric'});
    return fmt(row.start)+' – '+fmt(row.end);
  }
  function reservationTitle(action){
    return ({
      add:albumText('Nowa rezerwacja','New booking','הזמנה חדשה'),
      edit:albumText('Edytuj rezerwację','Edit booking','עריכת הזמנה'),
      cancel:albumText('Anuluj rezerwację','Cancel booking','ביטול הזמנה'),
      web_cancel:albumText('Poproś o anulowanie','Request cancellation','בקשת ביטול'),
      web_edit:albumText('Poproś o zmianę','Request change','בקשת שינוי'),
      view:text('bookings')
    })[action];
  }
  function newReservationButton(){
    return reservationData() && capability('request_booking_changes')
      ? `<button type="button" class="btn-sm primary" data-res-new>＋ ${html(reservationTitle('add'))}</button>` : '';
  }
  function reservationList(){
    const data=reservationData();
    if(!data)return '';
    const records=reservationRows();
    const card=row=>{
      const status=!row.active?albumText('Anulowano','Cancelled','בוטל'):row.online?'CyprusEye':albumText('Ręczna','Manual','ידנית');
      return `<button class="ce-res-card" type="button" data-res-id="${html(row.id)}" data-cancelled="${!row.active}">
        <span><strong dir="auto">${html(reservationLabel(row))}</strong><small>${html(reservationRoom(row))}</small></span>
        <span><bdi>${html(reservationDates(row))}</bdi><small>${html(status)} · ${html(text('guestCount'))} ${html(row.guests)}${row.total!=null?' · '+html(formatMoney(row.total,'EUR')):''}</small></span>
        <span aria-hidden="true">›</span></button>`;
    };
    const past=records.filter(r=>!r.active);
    const list=records.filter(r=>r.active);
    return `<section class="partner-hotel-workspace__card ce-res-list" data-res-list>
      <header><h3>${html(albumText('Pobyty w tym miesiącu','Stays this month','שהיות החודש'))} · ${list.length}</h3>${newReservationButton()}</header>
      ${data.pending.map(q=>`<p class="ce-res-pending">${html(albumText('Czeka na akceptację','Awaiting approval','ממתין לאישור'))} · ${html(reservationTitle(q.action))} · ${html(q.name||'#'+q.target.slice(0,8))} · ${html(reservationRoom(q))} · ${html(reservationDates(q))}</p>`).join('')}
      ${list.length>2?`<input type="search" data-res-search placeholder="${html(text('searchBookings'))}" aria-label="${html(text('searchBookings'))}">`:''}
      ${list.map(card).join('')}
      <p data-res-empty ${list.length?'hidden':''}>${html(list.length?text('noResults'):albumText('Brak potwierdzonych pobytów w panelu. Wolne noce oznaczono plusem.','No confirmed stays in this view. Tap a plus to select a free night.','אין שהיות מאושרות בתצוגה. בחרו פלוס ללילה פנוי.'))}</p>
      ${past.length?`<details><summary>${html(albumText('Anulowane','Cancelled','בוטלו'))} · ${past.length}</summary>${past.map(card).join('')}</details>`:''}
      <small>${html(albumText('Rezerwacje z iCal zmienisz w serwisie, z którego pochodzą.','Manage imported iCal dates on the original booking site.','תאריכי iCal מנוהלים באתר המקור.'))}</small>
    </section>`;
  }
  function reservationPanel(){
    if(!reservationAccess())return '';
    return `<div data-ce-calendar-content class="ce-res-calendar">${calendarContent(state.workspace.rooms.filter(r=>r.status==='active'))}</div>
      <h3>${html(albumText('Zapytania i historia CyprusEye','CyprusEye requests and history','בקשות והיסטוריה של CyprusEye'))}</h3>`;
  }
  function reservationError(error,saving){
    const code=String(error?.message||'');
    const nights=code.match(/ce_minimum_stay_(\d+)/);
    if(nights)return albumText('Minimalna liczba nocy','Minimum nights','מינימום לילות')+' · '+nights[1];
    if(code.includes('reservation_conflict'))return albumText('Termin zajęty. Wybierz inny apartament lub daty.','Dates unavailable. Choose another room or change dates.','התאריכים תפוסים. בחרו חדר או תאריכים אחרים.');
    if(code.includes('reservation_dates'))return albumText('Wybierz od 2 do 365 nocy.','Select 2 to 365 nights.','בחרו 2 עד 365 לילות.');
    if(code.includes('reservation_pending'))return albumText('Inna zmiana czeka na akceptację.','Another change is awaiting approval.','שינוי אחר ממתין לאישור.');
    if(code.includes('reservation_changed'))return albumText('Dane się zmieniły. Odśwież kalendarz przed zapisem.','Details changed. Refresh the calendar before saving.','הנתונים השתנו. רעננו את היומן.');
    if(code.includes('reservation_sync'))return albumText('Sprawdź synchronizację kalendarza i spróbuj ponownie.','Check calendar sync and try again.','בדקו את סנכרון היומן ונסו שוב.');
    return deskMessage(error,saving);
  }

  function reservationDialog(opener,row=null){
    if(!reservationData() || state.loading || state.pending || state.root.querySelector('.ce-stay-dialog'))return;
    const {workspace,partnerId,generation}=state, revision=directRevision(), since=hotelDay();
    const inHouse=row && !row.online && row.start<since;
    const pending=reservationData().pending.some(q=>q.target===row?.id);
    const writable=capability('request_booking_changes') && !pending && (!row || row.active && row.end>since);
    if(!writable && !row)return;
    const rooms=workspace.rooms.filter(r=>r.status==='active');
    const defaultRoom=row?.room || opener.dataset.ceRoom || state.calendarRoom || rooms[0]?.id;
    const first=state.calendarMonth+'-01';
    const arrival=row?.start || opener.dataset.ceNight || (first>since?first:since);
    const dialog=document.createElement('dialog');
    dialog.className='ce-stay-dialog ce-res-dialog';
    dialog.setAttribute('aria-labelledby','ceResTitle');
    state.root.append(dialog);
    let busy=false, action=row?'view':'add', preview=null, draft=null;
    const current=()=>dialog.open && dialog.isConnected && state.generation===generation &&
      state.workspace===workspace && partnerId===state.partnerId && revision===directRevision();
    dialog.onclose=()=>{dialog.remove();if(opener.isConnected)opener.focus({preventScroll:true});};
    dialog.oncancel=e=>{if(busy && preview)e.preventDefault();};
    const field=(title,body)=>`<label class="partner-hotel-workspace__field">${html(title)}${body}</label>`;
    const guestLabel=albumText('Imię i nazwisko gościa','Guest name','שם האורח');
    const notes=albumText('Notatki wewnętrzne','Internal notes','הערות פנימיות');
    const custom=albumText('Uzgodniona kwota za pobyt (€)','Agreed total (€)','סכום מוסכם (€)');
    const format=d=>`<div class="ce-res-recap"><strong dir="auto">${html(d.name||reservationLabel(row||d))}</strong>
      <span>${html(reservationRoom(d))}</span><bdi>${html(reservationDates(d))}</bdi>
      <span>${html(text('guestCount'))} · ${html(d.guests)}${d.total!=null?'　'+html(formatMoney(d.total,'EUR')):''}</span>
      ${d.reason?`<span dir="auto">${html(d.reason)}</span>`:''}</div>`;
    const manualHint=albumText('Pobyt ręczny zajmuje noce do dnia wyjazdu. Bez płatności online i wiadomości do gościa.','A manual booking reserves nights up to checkout. No online payment or guest notification.','הזמנה ידנית שומרת לילות עד העזיבה ללא חיוב או הודעה לאורח.');
    const webHint=albumText('Zmiany rezerwacji CyprusEye wymagają obsługi administratora. Wysłanie prośby nie zmienia dat ani płatności.','An admin handles CyprusEye bookings. Sending a request leaves dates and payments unchanged.','הזמנות CyprusEye בטיפול מנהל. שליחת בקשה לא משנה תאריכים או תשלומים.');
    function editor(){
      const val=draft?.detail||row||{};
      const start=val.start||arrival;
      const total=draft?val.total:(row?.custom?row.total:null);
      return `<fieldset>
        ${field(text('room'),`<select required name="room">${rooms.filter(r=>!inHouse||r.id===row.room).map(r=>`<option value="${html(r.id)}" ${(val.room||defaultRoom)===r.id?'selected':''}>${html(localized(r.name_i18n,r.code))}</option>`).join('')}</select>`)}
        <div class="ce-res-pair">
        ${field(albumText('Przyjazd','Check-in','הגעה'),`<input required type="date" name="start" ${inHouse?'readonly':''} min="${inHouse?arrival:since}" max="${addDays(since,1095)}" value="${html(start)}">`)}
        ${field(albumText('Wyjazd','Check-out','עזיבה'),`<input required type="date" name="end" ${inHouse?'readonly':''} min="${addDays(start,2)}" max="${addDays(start,365)}" value="${html(val.end||addDays(start,2))}">`)}</div>
        <small data-night-count></small>
        ${field(guestLabel,`<input required name="name" maxlength="100" pattern=".*\\S.*" autocomplete="off" value="${html(val.name||'')}">`)}
        <div class="ce-res-pair">
        ${field(text('guestCount'),`<select name="guests">${[1,2,3,4].filter(n=>!inHouse||n===row.guests).map(n=>`<option ${(val.guests||2)===n?'selected':''}>${n}</option>`).join('')}</select>`)}
        ${field(albumText('Telefon','Phone','טלפון'),`<input name="phone" type="tel" autocomplete="off" maxlength="36" minlength="5" value="${html(val.phone||'')}">`)}</div>
        ${field('Email',`<input name="email" type="email" autocomplete="off" maxlength="254" value="${html(val.email||'')}">`)}
        ${field(custom,`<input name="total" type="number" inputmode="decimal" min="0" max="999999.99" step="0.01" value="${html(total??'')}" placeholder="${html(albumText('Z cennika','Use room rates','לפי המחירון'))}">`)}
        <small>${html(row?albumText('Puste pole zachowuje cenę pobytu. Po zmianie dat, pokoju lub liczby gości użyjemy cennika.','Leave blank to keep the total. Changing dates, room or guest count recalculates the price.','שדה ריק שומר על המחיר. שינוי תאריכים, חדר או מספר אורחים יחשב מחדש.'):albumText('Zostaw puste, aby wyliczyć cenę w podsumowaniu.','Leave blank to calculate the price at review.','השאירו ריק לחישוב המחיר בסיכום.'))}</small>
        ${field(notes,`<textarea rows="2" name="notes" maxlength="500">${html(val.notes||'')}</textarea>`)}
      </fieldset>`;
    }
    function draw(){
      const viewing=action==='view', cancelling=action.endsWith('cancel'), request=row?.online;
      const edit=request?'web_edit':'edit', cancel=request?'web_cancel':'cancel';
      const reason=action==='web_edit'?albumText('Opisz zmianę','Describe the change','תיאור השינוי'):albumText('Powód anulowania','Cancellation reason','סיבת הביטול');
      const confirm=preview?.immediate?(cancelling?albumText('Potwierdź anulowanie','Confirm cancellation','אישור ביטול'):albumText('Zapisz rezerwację','Save booking','שמירת הזמנה')):albumText('Wyślij do akceptacji','Submit for approval','שליחה לאישור');
      const note=request?webHint:cancelling?albumText('Po anulowaniu noce zostaną zwolnione. Gość nie otrzyma wiadomości.','Cancellation releases these nights. No guest notification will be sent.','הביטול ישחרר את הלילות ללא הודעה לאורח.'):manualHint;
      dialog.innerHTML=`<form class="partner-hotel-workspace__form" autocomplete="off">
        <header><h2 id="ceResTitle">${html(preview?text('review'):reservationTitle(action))}</h2><button class="btn-sm" data-dismiss type="button" aria-label="${html(text('close'))}">×</button></header>
        <div class="ce-res-body">
        ${viewing?format(row)+[row.phone,row.email,row.notes].filter(Boolean).map(s=>`<p dir="auto">${html(s)}</p>`).join('')+
          (pending?`<p>${html(albumText('Zmiana czeka na akceptację','Change awaiting approval','השינוי ממתין לאישור'))}</p>`:
          !row.active?`<p>${html(albumText('Anulowano','Cancelled','בוטל'))}</p>`:'')
          :preview?`<strong>${html(reservationTitle(action))}</strong>${format(preview.summary)}${preview.summary.previous?`<small>${html(albumText('Przed zmianą','Previously','לפני השינוי'))} · ${html(reservationRoom(preview.summary.previous))} · ${html(reservationDates(preview.summary.previous))} · ${html(formatMoney(preview.summary.previous.total,'EUR'))}</small>`:''}`:
          request||cancelling?format(row)+field(reason,`<textarea required minlength="3" maxlength="500" name="reason" rows="3">${html(draft?.detail?.reason||'')}</textarea>`):editor()}
        ${!viewing||request?`<small>${html(note)}</small>`:''}
        ${!viewing && !request && !revision?`<small>${html(albumText('Zmiana wejdzie w życie po akceptacji administratora.','Changes take effect after admin approval.','השינוי יחול לאחר אישור מנהל.'))}</small>`:''}
        </div><span role="alert"></span>
        <footer>${viewing?writable?`<button type="button" class="btn-sm primary" data-res-op="${edit}">${html(reservationTitle(edit))}</button>
          <button type="button" class="btn-sm ce-res-danger" data-res-op="${cancel}">${html(reservationTitle(cancel))}</button>`:''
          :`${preview||row?`<button class="btn-sm" type="button" data-res-back>${html(albumText('Wstecz','Back','חזרה'))}</button>`:''}
          <button type="submit" class="btn-sm ${preview&&cancelling?'ce-res-danger':'primary'}">${html(preview?confirm:text('review'))}</button>`}</footer>
      </form>`;
      const form=dialog.querySelector('form'), warning=form.querySelector('[role=alert]');
      form.querySelector('[data-dismiss]').onclick=()=>{if(!busy||!preview)dialog.close();};
      form.querySelectorAll('[data-res-op]').forEach(b=>b.onclick=()=>{action=b.dataset.resOp;draw();});
      const back=form.querySelector('[data-res-back]');
      if(back)back.onclick=()=>{if(busy)return;if(preview)preview=null;else{action='view';draft=null;}draw();};
      const {start,end}=form.elements;
      if(start){
        const range=()=>{
          if(start.value&&start.validity.valid){
            end.min=addDays(start.value,2);end.max=addDays(start.value,365);
            if(end.value<end.min)end.value=end.min;
          }
          form.querySelector('[data-night-count]').textContent=[albumText('Liczba nocy','Nights','לילות'),start.validity.valid&&end.validity.valid?(Date.parse(end.value)-Date.parse(start.value))/86400000:'–'].join(' · ');
        };
        start.onchange=end.onchange=range;range();
      }
      form.onsubmit=async e=>{
        e.preventDefault();e.stopPropagation();
        if(viewing||busy||!current())return;
        const saving=!!preview;
        if(!saving){
          const fields=Object.fromEntries(new FormData(form));
          const detail=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.trim()]));
          if(row)detail.version=row.version;
          if(!request&&!cancelling){
            detail.total=detail.total===''?null:Number(detail.total);detail.guests=Number(detail.guests);
          }
          draft={action,target:row?.id||null,detail};
        }
        busy=true;
        const button=form.querySelector('[type=submit]');
        warning.textContent='';button.disabled=true;button.textContent=text('loading');
        form.querySelectorAll('fieldset,textarea,[data-res-back]').forEach(el=>el.disabled=true);
        try{
          const data=await Repository.reservations(partnerId,workspace,revision,saving?'save':'review',saving?{...draft,target:preview.target,stamp:preview.stamp}:draft);
          if(!current())return;
          if(!data?.target || data.action!==action || !data.stamp || !data.summary ||
             data.immediate!==Boolean(revision&&!request) || (saving&&(!data.ticket||data.target!==preview.target)))throw Error('reservation_changed');
          if(!saving){preview=data;draw();return;}
          dialog.close();
          monthRead=null;
          state.calendarRoom=data.summary.room||state.calendarRoom;
          state.calendarMonth=data.summary.start.slice(0,7);
          state.bookingFocus={workspace:workspace.hotel_id,partnerId,date:data.summary.start};
          await load();
          if(state.workspace?.hotel_id===workspace.hotel_id&&state.partnerId===partnerId){
            setStatus(data.immediate?albumText('Zapisano zmiany.','Changes saved.','השינויים נשמרו.'):albumText('Wysłano do akceptacji.','Sent for approval.','נשלח לאישור.'),'success');
          }
        }catch(error){
          if(!current())return;
          warning.textContent=reservationError(error,saving);
          if(saving){button.remove();back?.remove();}
          else{form.querySelectorAll('fieldset,textarea,[data-res-back]').forEach(el=>el.disabled=false);button.disabled=false;button.textContent=text('review');}
        }finally{busy=false;}
      };
      if(dialog.open)form.querySelector('[data-dismiss]').focus({preventScroll:true});
    }
    draw();dialog.showModal();
  }


  function availabilityCalendar(availability, rooms) {
    const selectedMonth = state.calendarMonth || localMonth(), today = hotelDay();
    const t = monthLabels[state.language] || monthLabels.en;
    const selectedRoom = rooms.some(r=>r.id===state.calendarRoom) ? state.calendarRoom : rooms[0]?.id;
    const header=`<section class="partner-hotel-workspace__card phw-calendar-surface"><header><div><h3>${html(albumText('Wszystkie pokoje','All rooms','כל החדרים'))}</h3></div>${calendarControls(rooms,selectedRoom,selectedMonth)}`;
    if (!availability) return header + (monthRead?.workspace===state.workspace && monthRead.error
      ? `<p role="alert">${html(t[4])} <button type="button" class="btn-sm" data-ce-shift="retry">${html(t[5])}</button></p>`
      : `<p role="status" aria-busy="true">${html(text('loading'))}</p><div class="phw-skeleton"></div>`) + '</section>';
    if (!rooms.length) return header + `<p>${html(text('empty'))}</p></section>`;
    const dates = Array.from({length:Number(availability.to.slice(-2))},(_,i)=>selectedMonth+'-'+String(i+1).padStart(2,'0'));
    const cells = new Map(availability.cells.map(c=>[c.room_type_id+':'+c.stay_date,c]));
    const stays = reservationRows().filter(row=>row.active);
    const mine = new Set(monthRead.meta.manual.map(([id,d])=>id+':'+d));
    const week = new Intl.DateTimeFormat(state.language,{weekday:'short',timeZone:'UTC'});
    const headings = dates.map(d=>`<th scope="col" ${d===today?'aria-current="date"':''}><time datetime="${d}">${week.format(new Date(d+'T12:00Z'))}<b>${Number(d.slice(-2))}</b></time></th>`).join('');
    const kinds = new Set();
    const rows = rooms.map(room=>{
      const name = localized(room.name_i18n,room.code);
      const external = new Set(monthRead.meta.external[room.id] || []);
      const days = dates.map(date=>{
        const key = room.id+':'+date, c = cells.get(key);
        const linked=stays.find(r=>r.start<=date && r.end>date && (r.rooms||[r.room]).includes(room.id));
        const kind = linked ? 'booked' : !c ? 'unknown' : external.has(date) ? 'ical' : c.booked_units ? 'booked' : c.held_units ? 'held'
          : c.safety_closed || c.blocked_unit_count ? 'closed' : mine.has(key) ? 'manual'
          : c.available_units>0 && !c.operational_closed ? 'open' : 'closed';
        kinds.add(kind);
        const action = date<today ? '' : kind==='manual' ? 'release' : kind==='open' ? 'block' : '';
        const create=action==='block' && state.section==='bookings' && reservationData() && capability('request_booking_changes');
        const attr=linked?`data-res-id="${html(linked.id)}"`:create?'data-res-new':action?`data-stay-action="${action}"`:'disabled';
        const label = [name,linked&&reservationLabel(linked),deskDate(date,{day:'numeric',month:'long',year:'numeric'}),nightLabel(kind),create?reservationTitle("add"):action && nightLabel(action)].filter(Boolean).join(' · ');
        const glyph = {open:c?.available_units>1?c.available_units:'+',ical:'iCal',manual:icon('lock'),booked:icon('bookings'),held:'◷',closed:'×',unknown:'—'}[kind];
        return `<td><button type="button" data-ce-night="${date}" data-ce-room="${html(room.id)}" data-kind="${kind}" data-calendar-state="${!c?'unknown':kind==='open'?'open':'closed'}" ${attr} title="${html(label)}" aria-label="${html(label)}">${glyph}</button></td>`;
      }).join('');
      return `<tr data-phw-calendar-grid data-room-id="${html(room.id)}" data-month="${selectedMonth}" data-focused="${room.id===selectedRoom}"><th scope="row" dir="auto">${html(name)}</th>${days}</tr>`;
    }).join('');
    const legend = ['open','manual','ical','booked','held','closed','unknown'].filter(k=>kinds.has(k)).map(k=>`<span data-kind="${k}">${html(nightLabel(k))}</span>`).join('');
    return header + `<div class="ce-night-rail" data-stay-scroll tabindex="0" role="region" aria-label="${html(text('availability'))}"><table><thead><tr><th scope="col">${html(text('room'))}</th>${headings}</tr></thead><tbody>${rows}</tbody></table></div><footer class="ce-night-key">${legend}</footer></section>`;
  }

  function deskMessage(error, saving) {
    const code = error?.message || '';
    if (code.includes('stay_pending')) return albumText('Ta zmiana czeka już na akceptację.','A change is already awaiting approval.','שינוי כבר ממתין לאישור.');
    if (code.includes('unchanged')) return albumText('Wprowadź zmianę przed zapisem.','Make a change before saving.','יש לבצע שינוי לפני שמירה.');
    if (code.includes('protected_nights')) return albumText('Sprawdź zakres. Wybierz wyłącznie wolne noce lub wyłącznie własne blokady.','Select only free nights or only nights you blocked.','בחרו רק לילות פנויים או רק לילות שחסמתם.');
    return saving ? albumText('Nie udało się potwierdzić zapisu. Odśwież panel i sprawdź wynik.','Save not verified. Refresh to check the result.','השמירה לא אומתה. יש לרענן ולבדוק.')
      : albumText('Sprawdź dane i odśwież, jeśli dostępność lub uprawnienia się zmieniły.','Check your entries. Refresh if access or availability changed.','בדקו את הפרטים ורעננו אם הזמינות או הגישה השתנו.');
  }

  function stayDialog(opener, notes, original) {
    if (state.loading || state.pending || state.root.querySelector('.ce-stay-dialog')) return;
    const {workspace, partnerId, generation} = state;
    const revision = directRevision(), kind = notes ? 'notes' : opener.dataset.stayAction;
    const room = notes ? null : workspace.rooms.find(r=>r.id===opener.dataset.ceRoom && r.status==='active');
    if (!notes && !room) return;
    const start = opener.dataset.ceNight, title = notes ? text('policies') : nightLabel(kind);
    const dialog = document.createElement('dialog');
    dialog.className='ce-stay-dialog';
    dialog.setAttribute('aria-labelledby','ceStayTitle');
    const checkout = albumText('Do dnia wyjazdu (bez tej nocy)','Until checkout (night excluded)','עד העזיבה (לא כולל הלילה)');
    const impact = revision ? albumText('Zmiana wejdzie w życie po zapisaniu.','Changes take effect on save.','השינויים יחולו בשמירה.')
      : albumText('Zmiana wymaga akceptacji administratora.','An administrator must approve this change.','השינוי דורש אישור מנהל.');
    dialog.innerHTML=`<form class="partner-hotel-workspace__form">
      <header><h2 id="ceStayTitle">${html(title)}</h2><button class="btn-sm" data-dismiss type="button" aria-label="${html(text('close'))}">×</button></header>
      ${kind==='block'?newReservationButton():''}
      <strong dir="auto">${html(notes ? propertyName() : localized(room.name_i18n,room.code))}</strong>
      ${notes ? '' : `<fieldset>
        <label class="partner-hotel-workspace__field">${html(albumText('Pierwsza noc','First night','לילה ראשון'))}<input name="start" type="date" min="${hotelDay()}" required value="${start}"></label>
        <label class="partner-hotel-workspace__field">${html(checkout)}<input name="end" type="date" required value="${addDays(start,1)}"></label>
        <label class="partner-hotel-workspace__field">${html(albumText('Notatka wewnętrzna','Internal note','הערה פנימית'))}<input name="reason" maxlength="200" placeholder="${html(title)}"></label>
      </fieldset>`}
      <div data-summary></div><small>${html(impact)}</small>
      <span role="alert"></span><button type="submit" class="btn-sm primary">${html(text('review'))}</button></form>`;
    state.root.append(dialog);
    const form = dialog.querySelector('form'), button = form.querySelector('[type=submit]'), field = form.querySelector('fieldset');
    const warning = form.querySelector('[role=alert]'), summary = form.querySelector('[data-summary]');
    const create=dialog.querySelector('[data-res-new]');
    if(create)create.onclick=e=>{
      e.stopPropagation();
      if(busy)return;
      dialog.close();dialog.remove();reservationDialog(opener);
    };
    const current = ()=>dialog.open && state.generation===generation && state.workspace===workspace && partnerId===state.partnerId && revision===directRevision();
    let pending = null, busy=false;
    dialog.onclose=()=>{dialog.remove();if(opener.isConnected)opener.focus({preventScroll:true});};
    dialog.oncancel=e=>{if(busy && pending)e.preventDefault();};
    dialog.querySelector('[data-dismiss]').onclick=()=>{if(!busy || !pending)dialog.close();};
    if (field) {
      const first=form.elements.start, end=form.elements.end;
      first.onchange=()=>{
        if(!first.value || !first.validity.valid)return;
        end.min=addDays(first.value,1); end.max=addDays(first.value,62);
        if(!end.value || end.value<end.min || end.value>end.max)end.value=end.min;
      };
      first.onchange();
    }
    form.onsubmit=async event=>{
      event.preventDefault();event.stopPropagation();
      if(busy || !current())return;
      busy=true;button.disabled=true;warning.textContent='';
      const data = pending || notes || {kind,detail:{room:room.id,start:form.elements.start.value,end:form.elements.end.value,reason:form.elements.reason.value.trim()||title}};
      const saving=!!pending;
      if(field)field.disabled=true;
      try {
        const receipt=await Repository.stayDesk(partnerId,workspace,revision,saving?'save':'review',data);
        if(!current())return;
        if(receipt?.hotel!==workspace.hotel_id || receipt?.kind!==kind || receipt?.immediate!==!!revision || !(saving?receipt.id:receipt.stamp))throw new Error('receipt');
        if(!saving){
          pending={...data,stamp:receipt.stamp};
          if(field){
            const nights=(Date.parse(data.detail.end)-Date.parse(data.detail.start))/86400000;
            summary.textContent=`${data.detail.start} → ${data.detail.end} · ${albumText('Liczba nocy','Nights','לילות')} ${nights}`;
          }else{
            summary.innerHTML=notesSummary(data.detail,original);
          }
          button.textContent=revision?albumText('Zapisz','Save','שמירה'):albumText('Wyślij do akceptacji','Submit for approval','שליחה לאישור');
        }else{
          dialog.close();
          const msg=revision?albumText('Zapisano zmiany.','Changes saved.','השינויים נשמרו.'):albumText('Wysłano do akceptacji.','Sent for approval.','נשלח לאישור.');
          if(notes) { const pane=opener.closest('[data-stay-notes]'); delete pane.dataset.loaded; await loadStayRules(); }
          else { monthRead=null; await load(); }
          if(state.workspace?.hotel_id===workspace.hotel_id && state.partnerId===partnerId)setStatus(msg,'success');
        }
      } catch(error) {
        if(current()) {
          warning.textContent=deskMessage(error,saving);
          if(saving)button.hidden=true;
          else if(notes)button.hidden=true;
          else field.disabled=false;
        }
      } finally {busy=false;button.disabled=false;}
    };
    dialog.showModal();
    if(notes)void form.requestSubmit();
  }

  function ruleNames() {
    return {
      arrival:albumText('Zameldowanie i odbiór kluczy','Check-in and keys','כניסה ומפתחות'),
      departure:albumText('Wymeldowanie','Check-out','עזיבה'),
      cancellation:albumText('Anulowanie i zmiany pobytu','Cancellation and changes','ביטולים ושינויים'),
      children:albumText('Dzieci i dodatkowe łóżka','Children and extra beds','ילדים ומיטות נוספות'),
      house:albumText('Zasady obiektu, zwierzęta i cisza nocna','House rules, pets and quiet hours','כללי הבית, חיות ושעות שקטות'),
      included:albumText('Co obejmuje cena','What’s included','מה כלול')
    };
  }
  function notesSummary(body, original) {
    return Object.entries(ruleNames()).map(([key,label])=>['en','pl','he'].map(lang=>{
      const value=body[key]?.[lang] || '';
      if(value===(original[key]?.[lang] || ''))return '';
      return `<p><b>${html(label)} · ${lang.toUpperCase()}</b><br><span dir="auto">${html(value || albumText('Usuń tekst','Remove text','מחיקת טקסט'))}</span></p>`;
    }).join('')).join('');
  }
  async function loadStayRules() {
    const pane = state.root.querySelector('[data-phw-property-pane="policies"]:not([hidden]) [data-stay-notes]');
    if (!pane || pane.dataset.loaded || !capability('edit_property_content'))return;
    pane.dataset.loaded='true';
    pane.textContent=text('loading');
    const workspace=state.workspace;
    try {
      const rules = await Repository.stayDesk(state.partnerId,workspace,null,'rules',{});
      if(!pane.isConnected || workspace!==state.workspace)return;
      const body=rules.pending || rules.body;
      const facts = [
        rules.arrival && propertyLabel('check_in_from')+' '+rules.arrival,
        rules.departure && propertyLabel('check_out_until')+' '+rules.departure,
        rules.minimum && albumText('Min. liczba nocy','Minimum nights','מינימום לילות')+' '+rules.minimum,
        rules.children==='minimum_age' && rules.age!=null && albumText('Dzieci','Children','ילדים')+' '+rules.age+'+',
        ...(rules.rates||[]).filter(rate=>rate.type==='non_refundable').map(rate=>localized(rate.name)+' · '+albumText('Bezzwrotna','Non-refundable','ללא החזר'))
      ].filter(Boolean);
      const locales=['en','pl','he'];
      pane.innerHTML=`<form class="partner-hotel-workspace__form">
        <h3>${html(albumText('Informacje dla gości','Guest information','מידע לאורחים'))}</h3>
        <div class="ce-night-key">${facts.map(f=>`<span>${html(f)}</span>`).join('')}</div>
        <p>${html(albumText('Teksty zobaczą goście. Godziny zmienisz w danych obiektu. Zasady zwrotu określa taryfa.','Guests will see these notes. Edit times in Details. The rate determines refunds.','ההערות יוצגו לאורחים. השעות נערכות בפרטי הנכס. ההחזר נקבע לפי התעריף.'))}</p>
        <div class="phw-room-tabs">${locales.map(lang=>`<button type="button" class="btn-sm" data-notes-lang="${lang}">${({en:'English',pl:'Polski',he:'עברית'})[lang]}</button>`).join('')}</div>
        ${locales.map(lang=>`<div class="partner-hotel-workspace__form-grid" data-note-fields="${lang}">${Object.entries(ruleNames()).map(([key,label])=>`<label class="partner-hotel-workspace__field">${html(label)}<textarea maxlength="1000" lang="${lang}" dir="auto" name="${key}_${lang}" ${rules.pending?'readonly':''}>${html(body[key]?.[lang] || '')}</textarea></label>`).join('')}</div>`).join('')}
        ${rules.pending ? `<p role="status">${html(text('pendingReview'))}</p>` : `<button type="submit" class="btn-sm primary">${html(text('review'))}</button>`}</form>`;
      const pick = lang=>{
        pane.querySelectorAll('[data-note-fields]').forEach(item=>{item.hidden=item.dataset.noteFields!==lang;});
        pane.querySelectorAll('[data-notes-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.notesLang===lang)));
      };
      pane.querySelectorAll('[data-notes-lang]').forEach(b=>{b.onclick=()=>pick(b.dataset.notesLang);});
      pick(state.language);
      pane.querySelector('form').onsubmit=e=>{
        e.preventDefault();e.stopPropagation();
        if (rules.pending || workspace!==state.workspace) return;
        const fields=new FormData(e.target),detail={};
        for(const key of Object.keys(ruleNames()))for(const lang of locales){
          const value=String(fields.get(key+'_'+lang)||'').trim();
          if(value)(detail[key]||={})[lang]=value;
        }
        stayDialog(e.target.querySelector('[type=submit]'),{kind:'notes',base:rules.revision,detail},body);
      };
    } catch {
      pane.innerHTML=`<p role="alert">${html(text('unavailable'))} <button type="button" class="btn-sm">${html(monthLabels[state.language][5])}</button></p>`;
      pane.querySelector('button').onclick=()=>{delete pane.dataset.loaded;void loadStayRules();};
    }
  }
  function calendarContent(eligibleRooms){
    const availability=monthRead?.workspace===state.workspace ? monthRead.data : null;
    const calendar=availabilityCalendar(availability,eligibleRooms)+(availability?reservationList():'');
    if(state.section==='bookings')return calendar;
    if(!availability)return calendar;
    const minimumDate=availability.from>hotelDay()?availability.from:hotelDay();
    return calendar+`${availability.to < hotelDay() ? `<p>${html(operationText('pastReadOnly'))}</p>` : ''}<details class="partner-hotel-workspace__card phw-availability-editor" ${availability.to < hotelDay() ? 'hidden' : ''}><summary>${html(text('dailyInventory'))}</summary><form class="partner-hotel-workspace__form" data-phw-availability><h3>${html(text('dailyInventory'))}</h3><div class="partner-hotel-workspace__form-grid"><label class="partner-hotel-workspace__field">${html(text('room'))}<select name="room_type_id" ${eligibleRooms.length ? '' : 'disabled'}>${eligibleRooms.map((room) => `<option value="${room.id}" ${room.id===state.calendarRoom?"selected":""}>${html(localized(room.name_i18n, room.code))}</option>`).join('')}</select></label><label class="partner-hotel-workspace__field">${html(text('stayDate'))}<input name="stay_date" type="date" min="${minimumDate}" max="${availability.to}" value="${minimumDate}" required /></label><label class="partner-hotel-workspace__field">${html(text('sellableUnits'))}<select name="sellable_mode"><option value="no_change">${html(text('unchanged'))}</option><option value="set">${html(text('set'))}</option><option value="clear">${html(text('clear'))}</option></select></label><label class="partner-hotel-workspace__field">${html(text('units'))}<input name="sellable_units" type="number" min="0" max="10000" /></label><label class="partner-hotel-workspace__field">${html(text('closure'))}<select name="closed_mode"><option value="no_change">${html(text('unchanged'))}</option><option value="set_closed">${html(text('closed'))}</option><option value="set_open">${html(text('open'))}</option><option value="clear">${html(text('clear'))}</option></select></label><label class="partner-hotel-workspace__field">${html(text('expiry'))}<select name="expiry_mode"><option value="no_change">${html(text('unchanged'))}</option><option value="set">${html(text('set'))}</option><option value="clear">${html(text('clear'))}</option></select></label><label class="partner-hotel-workspace__field">${html(text('futureExpiry'))}<input name="expires_at" type="datetime-local" /></label></div><label class="partner-hotel-workspace__field">${html(text('reason'))}<input name="reason" maxlength="500" required /></label><button class="btn-sm primary" ${eligibleRooms.length ? '' : 'disabled'}>${html(text('review'))}</button></form></details>`;
  }
  function renderAvailability(){
    if(!state.workspace.availability)return '';
    const eligibleRooms=state.workspace.rooms.filter(room=>room.status==='active');
    return `<section class="partner-hotel-workspace__panel" data-phw-panel="calendar_availability"><h2>${html(text('availability'))}</h2><p class="partner-hotel-workspace__panel-copy">${html(text('availabilityHint'))}</p><div data-ce-calendar-content style="display:grid;gap:16px;min-width:0">${calendarContent(eligibleRooms)}</div><div data-phw-provider-slot>${renderExternalCalendars()}</div></section>`;
  }

  function presentationMoney(value, currency) {
    return typeof value === 'number' ? formatMoney(value, currency) : text('unavailableValue');
  }

  function presentationCount(value) {
    return Number.isInteger(value) && value >= 0 ? String(value) : html(text('unavailableValue'));
  }

  function presentationStatus(value, kind = 'booking') {
    if (typeof value !== 'string' || !value.trim()) return text('unavailableValue');
    const normalized = value.trim().toLowerCase();
    const booking = {
      confirmed: 'bookingConfirmed', pending: 'bookingPending', cancelled: 'bookingCancelled',
      canceled: 'bookingCancelled', completed: 'bookingCompleted',
    };
    const payment = {
      paid: 'paymentPaid', partially_paid: 'paymentPartiallyPaid', unpaid: 'paymentUnpaid', pending: 'paymentPending',
    };
    return text((kind === 'payment' ? payment : booking)[normalized] || normalized.replaceAll('_', ' '));
  }

  function bookingAllocationMarkup(booking) {
    const allocation = Array.isArray(booking.allocation) ? booking.allocation : [];
    if (!allocation.length) return `<span>${html(text('unavailableValue'))}</span>`;
    return `<ul class="partner-hotel-workspace__allocation">${allocation.map((entry) => `<li>${html(localized(entry.room_name_i18n, text('room')))}${entry.units > 1 ? ` × ${entry.units}` : ''}</li>`).join('')}</ul>`;
  }

  function bookingCardMarkup(booking, includePayment = false) {
    const payment = booking.payment;
    const fields = [
      ...(booking.guest_count == null ? [] : [['guestCount', html(booking.guest_count)]]),
      ['roomAllocation', bookingAllocationMarkup(booking)],
      ...(typeof booking.customer_total === 'number' ? [['customerPays', presentationMoney(booking.customer_total, booking.currency)]] : []),
      ...(includePayment ? [
        ...(payment?.state ? [['paymentState', html(presentationStatus(payment.state, 'payment'))]] : []),
        ...[['amountPaid', 'paid'], ['amountRemaining', 'remaining'], ['commission', 'cypruseye_commission'], ['partnerReceives', 'partner_net']].filter(([, key]) => typeof payment?.[key] === 'number').map(([label, key]) => [label, presentationMoney(payment[key], payment.currency || booking.currency)]),
      ] : []),
    ];
    return `<article class="partner-hotel-workspace__card partner-hotel-workspace__booking-card" data-booking-id="${html(booking.booking_id)}">
      <header><div><span class="partner-hotel-workspace__eyebrow">${html(booking.reference || `#${booking.booking_id.slice(0, 8)}`)}</span><h3>${html(text('bookingDates'))}: ${html(booking.arrival_date)} – ${html(booking.departure_date)}</h3></div><span class="partner-hotel-workspace__chip">${html(presentationStatus(booking.status))}</span></header>
      <dl>${fields.map(([label, value]) => `<div><dt>${html(text(label))}</dt><dd>${value}</dd></div>`).join('')}</dl>
    </article>`;
  }

  function requestOnlyInboxEnabled() {
    return state.requestOnlyCapability === true
      && state.partnerRequestInboxReady === true
      && state.workspace?.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET
      && state.workspace?.assignment?.capabilities?.process_bookings === true;
  }

  function renderPartnerRequestInbox() {
    if (state.workspace?.hotel_id!==Core.PUBLISHED_ARCHITECTURE_TARGET
      || state.workspace?.assignment?.capabilities?.process_bookings!==true) return '';
    if (state.reads.requests) return `<section class="partner-hotel-workspace__card" data-phw-request-inbox><h3>${html(text('pendingPartnerRequests'))}</h3><p role="status">${html(text('checking'))}</p></section>`;
    if (state.requestOnlyCapability !== true || state.partnerRequestInboxError) {
      const message = state.requestOnlyCapability === true
        ? text('partnerRequestInboxUnavailable')
        : releaseStatusText(state.requestOnlyCapability === false ? 'requestOff' : 'requestUnknown');
      return `<section class="partner-hotel-workspace__card" data-phw-request-inbox><h3>${html(text('pendingPartnerRequests'))}</h3><p class="partner-hotel-workspace__panel-copy">${html(message)}</p></section>`;
    }
    const rows=state.pendingPartnerRequests || [];
    if (!requestOnlyInboxEnabled()) return '';
    const allocatedRooms = (item) => {
      const entries=Array.isArray(item.room_allocation)?item.room_allocation:[];
      return entries.length ? `<ul class="partner-hotel-workspace__allocation">${entries.map(entry=>{
        const room=state.workspace.rooms.find(row=>row.id===entry.room_type_id);
        return `<li>${html(room?localized(room.name_i18n,room.code):text('room'))}
          · ${html(text('guestCount'))}: ${html(Number.isInteger(entry.allocated_guests)?entry.allocated_guests:text('notProvided'))}</li>`;
      }).join('')}</ul>` : `<p>${html(text('unavailableValue'))}</p>`;
    };
    return `<section class="partner-hotel-workspace__card" data-phw-request-inbox><h3>${html(text('pendingPartnerRequests'))}</h3>
      ${rows.length ? `<div class="partner-hotel-workspace__grid">${rows.map(item=>
        `<article class="partner-hotel-workspace__card" data-phw-request-order="${html(item.order_id)}">
          <strong>${html(item.arrival_date)} – ${html(item.departure_date)}</strong>
          <p><bdi>#${html(item.order_id)}</bdi> · ${html(presentationStatus('pending'))}</p>
          <p>${html(text('pendingContactPrivate'))}</p>
          ${allocatedRooms(item)}
          <p>${html(text('customerPays'))}: ${html(presentationMoney(Number(item.total_price),item.currency || 'EUR'))}</p>
          <button class="btn-sm primary" type="button" data-phw-request-accept="${html(item.order_id)}">${html(text('acceptPartnerRequest'))}</button>
          <button class="btn-sm" type="button" data-phw-request-decline="${html(item.order_id)}">${html(text('declinePartnerRequest'))}</button>
        </article>`).join('')}</div>` : `<p>${html(text('noBookings'))}</p>`}
    </section>`;
  }

  const HISTORY_COPY = Object.freeze({
    en:{title:'Assigned booking history',scope:'Read-only history of bookings assigned to this partner for this Hotel, including bookings without a Room allocation. Not a complete platform-wide history. Up to 1,000 records per date range.',from:'From',to:'To',load:'Load history',loading:'Loading assigned bookings…',invalid:'Select valid dates within a 1,096-day range.',error:'Booking history is unavailable. No old results are displayed. Try loading it again.',initial:'Select a date range and load history.',empty:'No assigned bookings were returned for this range.',limit:'The result reached the 1,000-record limit. Narrow the date range to inspect more bookings.',all:'All statuses',unknown:'Unknown',search:'Search by booking ID, dates or room',count:'Shown / returned',id:'Booking ID'},
    pl:{title:'Historia przypisanych rezerwacji',scope:'Historia tylko do odczytu rezerwacji przypisanych temu partnerowi w tym obiekcie, również bez przydziału pokoju. Nie jest pełną historią platformy. Maksymalnie 1000 rekordów na zakres dat.',from:'Od',to:'Do',load:'Wczytaj historię',loading:'Wczytywanie przypisanych rezerwacji…',invalid:'Wybierz prawidłowe daty w zakresie maksymalnie 1096 dni.',error:'Historia rezerwacji jest niedostępna. Poprzednie wyniki nie są wyświetlane. Spróbuj wczytać ponownie.',initial:'Wybierz zakres dat i wczytaj historię.',empty:'Nie zwrócono przypisanych rezerwacji w tym zakresie.',limit:'Osiągnięto limit 1000 rekordów. Zawęź zakres dat, aby sprawdzić kolejne rezerwacje.',all:'Wszystkie statusy',unknown:'Nieznany',search:'Szukaj po ID rezerwacji, datach lub pokoju',count:'Widoczne / zwrócone',id:'ID rezerwacji'},
    he:{title:'היסטוריית הזמנות משויכות',scope:'היסטוריה לקריאה בלבד של הזמנות המשויכות לשותף במלון זה, גם ללא הקצאת חדר. זו אינה ההיסטוריה של כלל הפלטפורמה. עד 1,000 רשומות לטווח תאריכים.',from:'מתאריך',to:'עד תאריך',load:'טעינת היסטוריה',loading:'טוען הזמנות משויכות…',invalid:'יש לבחור תאריכים תקינים בטווח של עד 1,096 ימים.',error:'היסטוריית ההזמנות אינה זמינה. תוצאות ישנות אינן מוצגות. יש לטעון שוב.',initial:'יש לבחור טווח תאריכים ולטעון היסטוריה.',empty:'לא הוחזרו הזמנות משויכות בטווח זה.',limit:'הגעת למגבלת 1,000 רשומות. יש לצמצם את טווח התאריכים.',all:'כל המצבים',unknown:'לא ידוע',search:'חיפוש לפי מזהה הזמנה, תאריך או חדר',count:'מוצגות / הוחזרו',id:'מזהה הזמנה'},
  });
  function historyText(key) { return HISTORY_COPY[state.language]?.[key] || HISTORY_COPY.en[key]; }
  function historyAllowed() { return state.workspace?.sections?.bookings?.available === true && capability('process_bookings'); }
  function historyStatusLabel(status) { return status === 'unknown' ? historyText('unknown') : presentationStatus(status); }
  function bookingHistoryMarkup() {
    if (!historyAllowed()) return '';
    const history=state.bookingHistory;
    const from=history?.from || addDays(todayIso(),-365), to=history?.to || addDays(todayIso(),365);
    const busy=history?.phase==='loading', ready=history?.phase==='ready';
    const rows=ready?history.rows:[];
    const filter=history?.filter||'all', search=history?.search||'';
    const options=['all','pending','confirmed','completed','cancelled','unknown'];
    const results=ready?`<p data-phw-history-count aria-live="polite">${html(historyText('count'))}: ${rows.length} / ${rows.length}</p>${history.limitReached?`<p role="status" data-phw-history-limit>${html(historyText('limit'))}</p>`:''}${rows.length?`<div class="partner-hotel-workspace__form-grid"><label class="partner-hotel-workspace__field">${html(text('bookingStatus'))}<select data-phw-history-filter>${options.map(value=>`<option value="${value}" ${value===filter?'selected':''}>${html(value==='all'?historyText('all'):historyStatusLabel(value))}</option>`).join('')}</select></label><label class="partner-hotel-workspace__field">${html(historyText('search'))}<input type="search" data-phw-history-search value="${html(search)}" autocomplete="off"></label></div><div class="partner-hotel-workspace__table-wrap"><table class="partner-hotel-workspace__table"><thead><tr>${[historyText('id'),text('bookingDates'),text('room'),text('guestCount'),text('bookingStatus'),text('customerPays')].map(label=>`<th scope="col">${html(label)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>{const room=localized(row.room_name_i18n,text('notProvided'));const status=historyStatusLabel(row.status);return `<tr data-phw-history-row data-history-status="${html(row.status)}" data-history-search="${html([row.booking_id,row.arrival_date,row.departure_date,room,status].join(' '))}"><th scope="row"><bdi>${html(row.booking_id)}</bdi></th><td><bdi>${html(row.arrival_date)} – ${html(row.departure_date)}</bdi></td><td>${html(room)}</td><td>${html(row.guest_count??text('notProvided'))}</td><td>${statusBadge(status,row.status==='confirmed'?'success':'muted')}</td><td>${html(presentationMoney(row.total_price,row.currency))}</td></tr>`;}).join('')}</tbody></table></div><p data-phw-history-no-matches hidden>${html(text('noResults'))}</p>`:`<p data-phw-history-empty>${html(historyText('empty'))}</p>`}`:'';
    return `<details class="partner-hotel-workspace__card" data-phw-booking-history ${history?'open':''}><summary>${html(historyText('title'))}</summary><p class="partner-hotel-workspace__panel-copy">${html(historyText('scope'))}</p><form class="partner-hotel-workspace__form" data-phw-history-form><div class="partner-hotel-workspace__form-grid"><label class="partner-hotel-workspace__field">${html(historyText('from'))}<input type="date" name="from" value="${html(from)}" required ${busy?'disabled':''}></label><label class="partner-hotel-workspace__field">${html(historyText('to'))}<input type="date" name="to" value="${html(to)}" required ${busy?'disabled':''}></label></div><button class="btn-sm primary" type="submit" ${busy?'disabled':''}>${html(historyText('load'))}</button></form><p data-phw-history-feedback role="status" aria-live="polite">${html(historyText(busy?'loading':history?.phase==='invalid'?'invalid':history?.phase==='error'?'error':ready?'':'initial')||'')}</p>${results}</details>`;
  }
  function filterBookingHistory() {
    const panel=state.root?.querySelector('[data-phw-booking-history]');
    if (!panel || state.bookingHistory?.phase!=='ready') return;
    const query=(panel.querySelector('[data-phw-history-search]')?.value||'').trim().toLocaleLowerCase(state.language);
    const filter=panel.querySelector('[data-phw-history-filter]')?.value||'all';
    state.bookingHistory.search=panel.querySelector('[data-phw-history-search]')?.value||'';
    state.bookingHistory.filter=filter;
    const rows=[...panel.querySelectorAll('[data-phw-history-row]')];
    let visible=0;
    for (const row of rows) {
      row.hidden=!(filter==='all'||row.dataset.historyStatus===filter)||!row.dataset.historySearch.toLocaleLowerCase(state.language).includes(query);
      if (!row.hidden) visible++;
    }
    const count=panel.querySelector('[data-phw-history-count]');
    if (count) count.textContent=`${historyText('count')}: ${visible} / ${rows.length}`;
    const empty=panel.querySelector('[data-phw-history-no-matches]');
    if (empty) empty.hidden=visible!==0;
  }
  async function loadBookingHistory(form) {
    if (state.loading || !historyAllowed() || state.bookingHistory?.phase==='loading') return;
    const values=new FormData(form), from=String(values.get('from')||''),to=String(values.get('to')||'');
    const generation=state.generation,workspace=state.workspace,partnerId=state.partnerId;
    const request={from,to,phase:'loading',rows:[]};
    state.bookingHistory=request;
    const current=()=>state.generation===generation && state.workspace===workspace && state.partnerId===partnerId && state.bookingHistory===request && historyAllowed();
    const refresh=()=>{if(state.section==='bookings')render();};
    try {
      Core.requireIsoDate(from,'from');Core.requireIsoDate(to,'to');
      const days=(Date.parse(to+'T00:00:00Z')-Date.parse(from+'T00:00:00Z'))/86400000;
      if(!Number.isInteger(days)||days<0||days>1096)throw new Error('Invalid range');
    } catch (_) {request.phase='invalid';refresh();return;}
    refresh();
    try {
      const result=await Repository.getBookingHistory(partnerId,workspace.hotel_id,from,to);
      if(!current())return;
      Object.assign(request,result,{phase:'ready',filter:'all',search:''});
    } catch (_) {if(!current())return;request.phase='error';request.rows=[];}
    refresh();
  }

  function renderBookings() {
    const presentation = state.presentation;
    const hasTotals = presentation?.bookings?.some((booking) => typeof booking.customer_total === 'number');
    const counts = [['total_bookings', 'totalBookings'], ['upcoming_bookings', 'upcomingBookings'], ['current_recent_bookings', 'currentRecentBookings']].filter(([key]) => Number.isInteger(presentation?.summary?.[key]) && presentation.summary[key] >= 0);
    if (!presentation?.capabilities.bookings_visible) {
      const canOpen = state.workspace?.sections?.bookings?.available === true;
      return `<section class="partner-hotel-workspace__panel" data-phw-panel="bookings"><h2>${html(text('bookings'))}</h2>${reservationPanel()}<p class="partner-hotel-workspace__panel-copy">${html(state.presentationError || text('bookingPresentationUnavailable'))}</p>${loadedWindowMarkup(true)}${renderPartnerRequestInbox()}${bookingHistoryMarkup()}${canOpen ? `<button class="btn-sm primary" type="button" data-phw-existing-flow="bookings">${html(text('openBookingManagement'))}</button>` : ''}</section>`;
    }
    return `<section class="partner-hotel-workspace__panel" data-phw-panel="bookings"><h2>${html(text('bookings'))}</h2>${reservationPanel()}
      <p class="partner-hotel-workspace__panel-copy">${html(text('bookingsHint'))}</p>${loadedWindowMarkup(true)}${renderPartnerRequestInbox()}${bookingHistoryMarkup()}${counts.length ? `<div class="partner-hotel-workspace__summary">${counts.map(([key, label]) => `<span><strong>${presentationCount(presentation.summary[key])}</strong>${html(text(label))}</span>`).join('')}</div>` : ''}
      ${presentation.bookings.length ? `<label class="partner-hotel-workspace__field">${html(text('searchBookings'))}<input type="search" data-phw-booking-search autocomplete="off"></label><div class="partner-hotel-workspace__table-wrap phw-booking-table"><table class="partner-hotel-workspace__table"><thead><tr>${['bookings', 'bookingDates', 'roomAllocation', 'guestCount', 'bookingStatus', ...(hasTotals ? ['customerPays'] : [])].map((key) => `<th scope="col">${html(text(key))}</th>`).join('')}</tr></thead><tbody>${presentation.bookings.map((booking) => `<tr data-phw-booking-search-row="${html([booking.reference, booking.booking_id, booking.arrival_date, booking.departure_date, booking.status, ...(booking.allocation || []).map((row) => localized(row.room_name_i18n))].filter(Boolean).join(' '))}"><th scope="row">${html(booking.reference || `#${booking.booking_id.slice(0, 8)}`)}</th><td>${html(booking.arrival_date)}<br>${html(booking.departure_date)}</td><td>${bookingAllocationMarkup(booking)}</td><td>${html(booking.guest_count ?? text('notProvided'))}</td><td>${statusBadge(presentationStatus(booking.status), booking.status === 'confirmed' ? 'success' : 'muted')}</td>${hasTotals ? `<td>${presentationMoney(booking.customer_total, booking.currency)}</td>` : ''}</tr>`).join('')}</tbody></table></div><div class="partner-hotel-workspace__grid phw-booking-mobile">${presentation.bookings.map((booking) => `<div data-phw-booking-search-row="${html([booking.reference, booking.booking_id, booking.arrival_date, booking.departure_date, booking.status, ...(booking.allocation || []).map((row) => localized(row.room_name_i18n))].filter(Boolean).join(' '))}">${bookingCardMarkup(booking)}</div>`).join('')}</div><p data-phw-no-booking-results hidden>${html(text('noResults'))}</p>` : `<div class="phw-module-empty"><span class="phw-empty-icon">${icon('bookings')}</span><h3>${html(text('noBookings'))}</h3><p>${html(text('bookingsHint'))}</p></div>`}
      ${presentation.capabilities.full_booking_management ? `<button class="btn-sm primary" type="button" data-phw-existing-flow="bookings">${html(text('openBookingManagement'))}</button>` : ''}
    </section>`;
  }

  function renderPayments() {
    // Use the independent, permission-scoped history instead of the calendar projection.
    if(root.CEPartnerPayments && (state.workspace.hotel_id===Core.PUBLISHED_ARCHITECTURE_TARGET ||
        state.workspace.pricing?.commission_policy?.currency==='EUR') &&
        state.workspace.sections.payments.available && capability('view_payment_status')){
      return `<section class="partner-hotel-workspace__panel ce-pay" data-phw-panel="payments">
        <h2>${html(text('payments'))}</h2><div data-pay-body></div></section>`;
    }
    const presentation = state.presentation;
    const connection = state.workspace.stripe_connection;
    const stripeView = Core.stripeConnectionPresentation(connection);
    // Branding stays visible when verification expires; the existing Core gate
    // still decides whether the navigation action is available.
    const showStripeTile = connection?.onboarding_authorized === true && connection.platform_enabled === true;
    const stripeLabel = stripeView.label + (stripeView.readiness === 'STALE' ? ` · ${text('stripeVerificationExpired')}` : '');
    const stripeAction = stripeView.canConnect
      ? `<a class="partner-stripe-tile__action" data-phw-stripe-connection href="/partners/stripe-connect?partner=${encodeURIComponent(state.partnerId)}&amp;hotel=${encodeURIComponent(state.workspace.hotel_id)}&amp;lang=${encodeURIComponent(state.language)}"><span>${html(text('openStripeConnect'))}</span><span class="partner-stripe-tile__arrow" aria-hidden="true">→</span></a>`
      : showStripeTile ? `<button class="partner-stripe-tile__action" data-phw-stripe-connection-disabled type="button" disabled aria-describedby="phw-stripe-readiness">${html(text('openStripeConnect'))}</button>` : '';
    const connectCard = `<article class="partner-hotel-workspace__card partner-stripe-card${showStripeTile ? ' partner-stripe-tile' : ''}" data-phw-stripe-lifecycle data-stripe-state="${html(stripeView.state)}"><header class="partner-stripe-tile__heading">${showStripeTile ? '<img class="partner-stripe-logo" src="/assets/stripe-wordmark.svg" width="78" height="33" alt="Stripe">' : ''}<h3>Stripe Connect</h3></header><p id="phw-stripe-readiness">${html(stripeLabel)}</p>${connection ? `<dl><div><dt>Partner onboarding authorization</dt><dd>${connection.onboarding_authorized ? 'Authorized' : 'Not authorized'}</dd></div><div><dt>Global Stripe capability</dt><dd>${connection.platform_enabled ? 'ON' : 'OFF'}</dd></div><div><dt>Account state</dt><dd>${html(connection.account_status)}</dd></div><div><dt>Platform readiness</dt><dd>${html(stripeView.readiness || 'UNKNOWN')}</dd></div></dl>` : ''}<p>One Partner-owned Standard account serves all assigned Hotels. The current commission policy remains unchanged.</p>${stripeAction}</article>`;
    const visible = presentation?.capabilities.payments_visible === true;
    const rows = visible ? presentation.bookings.filter((booking) => booking.payment !== null) : [];
    const policy = state.workspace.pricing?.commission_policy;
    const details = connectCard + rows.map((booking) => bookingCardMarkup(booking, true)).join('');
    return `<section class="partner-hotel-workspace__panel" data-phw-panel="payments"><h2>${html(text('payments'))}</h2><p class="partner-hotel-workspace__panel-copy">${html(text('paymentsHint'))}</p><div class="phw-module-layout phw-payment-layout"><div class="phw-module-main"><h3>${html(text('paymentOverview'))}</h3>${details}</div><aside class="phw-module-aside"><article class="partner-hotel-workspace__card phw-payment-policy"><span class="phw-quick-icon">${icon('pricing')}</span><h3>${html(text('commissionPolicy'))}</h3><strong>${html(commissionRule(policy))}</strong><p>${html(text('commissionReadOnly'))}</p>${statusBadge(text('readOnly'), 'muted')}</article>${state.workspace.feature_flags.hotel_stripe_connect_enabled === false ? `<article class="partner-hotel-workspace__card"><h3>${html(text('payoutServices'))}</h3>${statusBadge(text('notConfigured'), 'muted')}</article>` : ''}</aside></div></section>`;
  }
  function lifecycleBannerMarkup() {
    const messages = [];
    if (capability('manage_prices') && !state.reads.pricing && !state.pricingControl) messages.push(text('pricingControlUnavailable'));
    if (state.pricingControl?.proposals?.some((proposal) => proposal.status === 'pending_admin_review')) messages.push(text('pricingPendingLifecycle'));
    const control = state.externalCalendar;
    if (capability('manage_availability') && state.externalCalendarError) messages.push(text('providerUnavailable'));
    else if (capability('manage_availability') && control) {
      if (control.provider_capability?.stage !== 'provider_types_active') messages.push(text('providerUnavailable'));
      else {
        if (control.provider_proposals?.some((proposal) => proposal.status === 'pending_admin_review')) messages.push(text('adminReviewRequired'));
        if (control.sources?.some(source => source.is_enabled || (source.review_status === 'reviewed' && source.secret_configured))) {
          if (state.section !== 'overview') messages.push(releaseStatusText(calendarOperationalStatus(control, state.workspace.feature_flags.hotel_external_sync_enabled).key));
        } else if (control.sources?.some(source => !source.secret_configured)) messages.push(text('privateUrlRequired'));
        else if (!control.sources?.length) messages.push(text('providerSetupLifecycle'));
      }
    }
    if (state.section === 'overview') {
      return `<div data-phw-lifecycle>${[...messages, publicLifecycleNote()].map(message => `<p>${html(message)}</p>`).join('')}</div>`;
    }
    if (!messages.length) messages.push(publicLifecycleNote());
    return `<aside class="partner-hotel-workspace__lifecycle" data-phw-lifecycle><strong>${html(text('lifecycleTitle'))}</strong><ul>${messages.map((message) => `<li>${html(message)}</li>`).join('')}</ul></aside>`;
  }

  function decorateHelp(updateOnly = false) {
    const Help = root.HotelsV2WorkspaceHelp;
    if (!Help?.helpButton || !Help?.createController) return;
    const sectionTopics = {
      overview: 'section.overview', property_content: 'section.property', rooms: 'section.rooms',
      rates_pricing: 'section.pricing', calendar_availability: 'section.calendar',
      bookings: 'section.bookings', payments: 'section.payments',
    };
    Object.entries(sectionTopics).forEach(([section, topic]) => {
      const heading = state.root.querySelector(`[data-phw-panel="${section}"] > h2`);
      if (section==='payments' && heading?.closest('.ce-pay')) return;
      if (heading && !heading.querySelector('[data-hv2-section-help]')) heading.insertAdjacentHTML('beforeend', Help.helpButton(topic, { section: true }));
    });
    const controls = [
      ['property_content', '[data-phw-property-content] > h3', 'controls.property'],
      ['rooms', '.phw-room-card h3', 'controls.rooms'],
      ['rates_pricing', '[data-phw-seven-arches-pricing] h3', 'controls.pricing'],
      ['calendar_availability', '[data-phw-external-calendars] > h3', 'controls.calendar'],
      ['bookings', '[data-phw-panel="bookings"] .phw-module-empty h3', 'controls.bookings'],
      ['payments', '.phw-payment-layout .phw-module-main > h3', 'controls.payments'],
    ];
    controls.forEach(([section, selector, topic]) => {
      if (state.root.querySelector(`[data-hv2-help-topic="${topic}"]:not([data-hv2-section-help])`)) return;
      const panel = state.root.querySelector(`[data-phw-panel="${section}"]`);
      const target = state.root.querySelector(selector) || panel?.querySelector('h2');
      if (target && target.tagName !== 'H2') target.insertAdjacentHTML('beforeend', Help.helpButton(topic));
    });
    if (updateOnly) return;
    state.helpController?.destroy?.();
    state.helpController = Help.createController({ root: state.root, language: state.language });
  }

  function render() {
    if (!state.root || !state.workspace) return;
    const definitions = sectionDefinitions();
    if (!definitions.some(([key]) => key === state.section)) state.section = definitions[0]?.[0] || 'overview';
    // Navigation re-renders from state. Mounting hidden sections also starts their
    // image downloads and builds every room editor and calendar on each click.
    const overview = state.section === 'overview';
    const renderPanel = {
      overview: renderOverview,
      property_content: renderProperty,
      rates_pricing: renderPricing,
      calendar_availability: renderAvailability,
      bookings: renderBookings,
      payments: renderPayments,
    }[state.section];
    state.root.dir = state.language === 'he' ? 'rtl' : 'ltr';
    state.root.lang = state.language;
    const primary = definitions.filter(([key]) => ['overview', 'property_content', 'calendar_availability', 'rates_pricing'].includes(key));
    state.root.innerHTML = `
      <div class="phw-shell">
        <aside class="phw-sidebar">
          ${brand()}
          <span class="partner-hotel-workspace__eyebrow">${html(text('management'))}</span>
          <nav class="partner-hotel-workspace__nav" aria-label="${html(text('workspace'))}">${definitions.map(([key, label]) => navButton(key, label)).join('')}</nav>
          <div class="phw-sidebar-footer"><div class="phw-sidebar-support">${icon('support')}<strong>${html(text('needHelp'))}</strong><button type="button" data-phw-support>${html(text('contactSupport'))}<span aria-hidden="true">↗</span></button></div></div>
        </aside>
        <div class="phw-main">
          <div class="phw-mobile-header"><button type="button" data-phw-menu aria-label="${html(text('menu'))}" aria-haspopup="dialog">${icon('menu')}</button>${brand(true)}<button type="button" data-phw-support aria-label="${html(text('support'))}">${icon('support')}</button></div>
          <header class="partner-hotel-workspace__header">
            <div class="partner-hotel-workspace__identity"><div class="partner-hotel-workspace__eyebrow">${html(text('hotel'))}</div><div class="phw-hotel-heading"><h1 id="partnerHotelWorkspaceTitle" dir="auto">${html(propertyName())}</h1></div><div class="partner-hotel-workspace__meta">${icon('location')}${html([state.workspace.property.city, state.workspace.property.country].filter(Boolean).join(', '))}</div></div>
            <div class="partner-hotel-workspace__header-actions"><label class="partner-hotel-workspace__field">${html(text('language'))}<select data-phw-language><option value="en" ${state.language === 'en' ? 'selected' : ''}>English</option><option value="pl" ${state.language === 'pl' ? 'selected' : ''}>Polski</option><option value="he" ${state.language === 'he' ? 'selected' : ''}>עברית</option></select></label><button type="button" class="btn-sm" data-phw-refresh>${html(text('refresh'))}</button><button type="button" class="btn-sm phw-back" data-phw-close aria-label="${html(text('back'))}" title="${html(text('back'))}"><span>${html(text('back'))}</span></button></div>
          </header>
          <div class="partner-hotel-workspace__status" data-phw-status role="status" aria-live="polite"></div>
          <div class="partner-hotel-workspace__body">${renderPanel()}</div>
          ${overview ? '' : `<details class="phw-workspace-notes"><summary>${html(text('lifecycleTitle'))}</summary>${statusStrip()}${lifecycleBannerMarkup()}</details>`}

        </div>
      </div>
      <nav class="phw-mobile-nav" aria-label="${html(text('workspace'))}">${primary.map(([key, label]) => navButton(key, label, true)).join('')}<button type="button" data-phw-more aria-haspopup="dialog">${icon('more')}<span>${html(text('more'))}</span></button></nav>
      <dialog class="phw-drawer" data-phw-drawer aria-labelledby="phwDrawerTitle"></dialog>`;
    state.root.querySelectorAll('[data-phw-panel] > h2').forEach((heading) => { heading.tabIndex = -1; });
    if((state.section==='calendar_availability' && state.workspace.availability && capability('manage_availability')) ||
       (state.section==='bookings' && reservationAccess())){
      if(state.section==='calendar_availability')window.CEHotelIcal?.bind(state.root,state.workspace.hotel_id,state.partnerId,state.language);
      if(monthRead?.workspace!==state.workspace)void requestMonth(state.calendarMonth||localMonth());
      else markMonth(state.root);
    }
    if (state.section === 'property_content') { bindAlbums(); void loadStayRules(); }
    if (state.section === 'rates_pricing') syncPricingTargets();
    decorateHelp();
    if (state.section === 'bookings') filterBookingHistory();
    const payments=state.root.querySelector('.ce-pay[data-phw-panel="payments"]');
    if(payments){
      const {workspace,generation}=state;
      root.CEPartnerPayments.mount(payments,{workspace,language:state.language,html,formatMoney,roomName,commissionRule,icon,
        current:()=>state.generation===generation && state.workspace===workspace && state.section==='payments'});
    }
  }

  function openUtilityDrawer(kind, opener) {
    const drawer = state.root.querySelector('[data-phw-drawer]');
    if (!drawer) return;
    const title = text(kind === 'menu' ? 'management' : kind === 'more' ? 'more' : 'support');
    const content = kind === 'more' || kind === 'menu'
      ? `<nav class="partner-hotel-workspace__nav">${sectionDefinitions().filter(([key]) => kind === 'menu' || ['bookings', 'payments'].includes(key)).map(([key, label]) => navButton(key, label)).join('')}<button type="button" data-phw-support>${html(text('support'))}</button><button type="button" data-phw-close>${html(text('back'))}</button></nav>`
      : `<p>${html(text('supportCopy'))}</p>`;
    drawer.innerHTML = `<header><h2 id="phwDrawerTitle">${html(title)}</h2><button class="btn-sm" type="button" data-phw-drawer-close>${html(text('close'))}</button></header>${content}`;
    drawer.onclose = () => (opener?.isConnected ? opener : state.root.querySelector('[data-phw-more]'))?.focus();
    if (!drawer.open) drawer.showModal();
    drawer.querySelector('[data-phw-drawer-close]').focus();
  }

  function formI18n(data, prefix) { return Core.compactI18n(Object.fromEntries(['pl', 'en', 'he'].map((lang) => [lang, String(data.get(`${prefix}_${lang}`) || '')]))); }
  function nullableText(value) { const clean = String(value || '').trim(); return clean || null; }
  function nullableNumber(value) { const clean = String(value ?? '').trim(); return clean === '' ? null : Number(clean); }
  function list(value) { return Array.from(new Set(String(value || '').split(',').map((entry) => entry.trim()).filter(Boolean))); }
  function contentDraft(intent) { return { contract_version: Core.CONTRACTS.contentDraft, partner_id: state.partnerId, hotel_id: state.workspace.hotel_id, access_snapshot_token: state.workspace.assignment.access_snapshot_token, content_snapshot_token: state.workspace.content_snapshot_token, intent }; }
  function pricingDraft(intent, exampleStay = null) { return { contract_version: Core.CONTRACTS.pricingDraft, partner_id: state.partnerId, hotel_id: state.workspace.hotel_id, access_snapshot_token: state.workspace.assignment.access_snapshot_token, pricing_snapshot_token: state.workspace.pricing.snapshot_token, intent, example_stay: exampleStay }; }
  function exactDateExampleSupports(roomRateId, stayDate) {
    const request = state.commercialRequest;
    const response = state.commercialPreview;
    return Boolean(request && response?.ok
      && request.pricing_snapshot_token === state.workspace.pricing.snapshot_token
      && request.check_in <= stayDate && request.check_out > stayDate
      && Array.isArray(response.pricing?.nightly_breakdown)
      && response.pricing.nightly_breakdown.some((night) => night.room_rate_id === roomRateId && night.stay_date === stayDate));
  }
  function availabilityDraft(intent) { return { contract_version: Core.CONTRACTS.availabilityDraft, partner_id: state.partnerId, hotel_id: state.workspace.hotel_id, access_snapshot_token: state.workspace.assignment.access_snapshot_token, from: calendarData().from, to: calendarData().to, availability_snapshot_token: calendarData().snapshot_token, intent }; }
  function externalCalendarDraft(intent) { return Core.buildExternalCalendarDraft(state.externalCalendar, intent); }

  let roomPhotoReviewInFlight = false;
  function directRevision() {
    return state.workspace?.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET &&
      state.workspace?.assignment?.id === state.approval?.assignment ? state.approval?.revision || null : null;
  }

  async function review(domain, draft, opener) {
    const isPilotRoomPhoto = domain === 'content' && draft.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET && draft.intent?.entity === 'room_photos';
    if (isPilotRoomPhoto && (roomPhotoReviewInFlight || roomPhotoRemovalInFlight || state.pending)) return;
    if (isPilotRoomPhoto) { roomPhotoReviewInFlight = true; if (opener) opener.disabled = true; }
    const generation = state.generation;
    const revision = ['content','availability','seven_arches_pricing'].includes(domain) ? directRevision() : null;
    const directCalendar = domain === 'external_calendar' && directExternalCalendarEnabled();
    setStatus(text('loading'));
    try {
      const preview = domain === 'content' ? await Repository.previewContentPlan(draft, revision)
        : domain === 'pricing' ? await Repository.previewPricingPlan(draft)
          : domain === 'seven_arches_pricing' ? await Repository.previewSevenArchesPricingProposal(draft)
          : domain === 'availability' ? await Repository.previewAvailabilityPlan(draft, revision)
            : await Repository.previewExternalCalendarPlan(draft, state.externalCalendar);
      if (generation !== state.generation) return;
      if (!preview.changed) { setStatus(text('noChange'), 'success'); return; }
      state.pending = { domain, preview, opener, directCalendar, revision };
      openReview();
    } catch (error) { if (!isPilotRoomPhoto || generation === state.generation) setStatus(error.userMessage || error.message, error.isStale ? 'warning' : 'error'); }
    finally { if (isPilotRoomPhoto) { roomPhotoReviewInFlight = false; if (opener) opener.disabled = false; } }
  }

  function commercialColumns(value, exactStay = false) {
    if (!value) return `<p>${html(text('notCalculated'))}</p>`;
    const policy = commissionRule(value.policy, value.policy.commission_mode === 'per_allocated_room_per_night' ? value.calculation_basis.quantity : null);
    return `<div class="partner-hotel-workspace-review__commercial"><div><small>${html(text(exactStay ? 'exactStayCustomerTotal' : 'customerSellingPrice'))}</small><strong>${html(formatMoney(value.customer_price, value.currency))}</strong></div><div><small>${html(text('commission'))}</small><strong>${html(formatMoney(value.cypruseye_commission, value.currency))}</strong></div><div><small>${html(text('partnerNet'))}</small><strong>${html(formatMoney(value.partner_net, value.currency))}</strong></div></div><p><small>${html(text('commissionBasis'))}: ${html(policy)}</small></p>`;
  }
  function exampleCommercial(result) { return result?.commercial ? commercialColumns(result.commercial, true) : `<p>${html(text('notCalculated'))}</p>`; }
  function reviewedPricingImpact(impact) {
    const roomScope = impact.scope === 'single_room';
    const title = roomScope ? `${text('roomImpact')} · ${impact.room_key}` : `${text('bundleImpact')} · ${impact.requested_guest_count} ${text('guests')}`;
    return `<article class="partner-hotel-workspace__card" data-phw-reviewed-commercial-impact><h3>${html(title)}</h3><p>${impact.minimum_nights} ${html(text('nights'))}</p><div class="partner-hotel-workspace-review__commercial"><div><small>${html(text('before'))}</small><strong>${html(formatMoney(impact.customer_before, impact.currency))}</strong></div><div><small>${html(text('after'))}</small><strong>${html(formatMoney(impact.customer_after, impact.currency))}</strong></div><div><small>${html(text('commission'))}</small><strong>${html(formatMoney(impact.cypruseye_commission, impact.currency))}</strong></div><div><small>${html(text('partnerNet'))}</small><strong>${html(formatMoney(impact.partner_net_after, impact.currency))}</strong></div></div></article>`;
  }
  function focusables(node) { return Array.from(node.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])')); }
  function openReview() {
    const { preview, domain, revision } = state.pending;
    if (domain === 'seven_arches_pricing') {
      const policy = preview.reviewed_plan.commission_policy;
      state.dialog.dir = state.language === 'he' ? 'rtl' : 'ltr';
      state.dialog.innerHTML = `<div class="partner-hotel-workspace-review__shell"><header class="partner-hotel-workspace-review__header"><h2 id="partnerHotelWorkspaceReviewTitle">${html(text('reviewTitle'))}</h2><button class="btn-sm" type="button" data-phw-review-cancel aria-label="${html(text('cancel'))}">×</button></header><div class="partner-hotel-workspace-review__body"><p>${html(text('reviewedPricingIntro'))}</p><div class="partner-hotel-workspace__grid">${preview.commercial_impacts.map(reviewedPricingImpact).join('')}</div><article class="partner-hotel-workspace__card"><h3>${html(text('commissionPolicy'))}</h3><strong>${html(commissionRule(policy))}</strong><p>${html(text('commissionReadOnly'))}</p></article><p>${html(text('readOnly'))}</p></div><footer class="partner-hotel-workspace-review__footer"><button class="btn-sm" type="button" data-phw-review-cancel>${html(text('cancel'))}</button><button class="btn-sm primary" type="button" data-phw-review-save>${html(revision ? publishLabel() : text('submitProposal'))}</button></footer></div>`;
      state.dialog.showModal();
      focusables(state.dialog)[0]?.focus();
      return;
    }
    const impact = preview.impacts[0];
    const isRoomPhotoProposal = domain === 'content' && preview.reviewed_plan.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET && preview.reviewed_plan.operations?.[0]?.entity === 'room_photos';
    const roomOperation = isRoomPhotoProposal ? preview.reviewed_plan.operations[0] : null;
    const roomGalleryComparison = roomOperation ? `<p>${html(revision ? directNotice() : galleryCopy('pending'))}</p><h3>${html(galleryCopy('before'))}</h3>${galleryPreview(roomOperation.expected_original.gallery)}<h3>${html(galleryCopy('after'))}</h3>${galleryPreview(roomOperation.payload.gallery)}` : '';
    state.dialog.dir = state.language === 'he' ? 'rtl' : 'ltr';
    const affectedRooms = impact.affected_room_type_ids || [];
    const affectedRates = impact.affected_room_rate_ids || [];
    state.dialog.innerHTML = `<div class="partner-hotel-workspace-review__shell"><header class="partner-hotel-workspace-review__header"><h2 id="partnerHotelWorkspaceReviewTitle">${html(text('reviewTitle'))}</h2><button class="btn-sm" type="button" data-phw-review-cancel aria-label="${html(text('cancel'))}">×</button></header><div class="partner-hotel-workspace-review__body"><div class="partner-hotel-workspace-review__impact"><strong>${html(text('impacted'))}</strong><p>${html(impactLabel(impact.entity))} · ${html(impactLabel(impact.action))}</p><p>${html(impact.fields.map(fieldLabel).join(', '))}</p>${affectedRooms.map((id) => html(roomName(id))).join(', ')} ${affectedRates.map((id) => html(rateName(id))).join(', ')}</div>${roomGalleryComparison}${domain === 'pricing' ? `<h3>${html(text('before'))}</h3>${commercialColumns(preview.commercial_before)}<h3>${html(text('after'))}</h3>${commercialColumns(preview.commercial_after)}${preview.example_before ? `<h3>${html(text('exampleBefore'))}</h3>${exampleCommercial(preview.example_before)}` : ''}${preview.example_after ? `<h3>${html(text('exampleAfter'))}</h3>${exampleCommercial(preview.example_after)}` : ''}<p>${html(text('readOnly'))}</p>` : ''}${domain === 'external_calendar' ? `<p>${html(text('calendarUrlNeverShown'))}</p>` : ''}${preview.blocking_reasons.map((reason) => `<div class="partner-hotel-workspace__status" data-tone="warning">${html(blockerLabel(reason))}</div>`).join('')}</div><footer class="partner-hotel-workspace-review__footer"><button class="btn-sm" type="button" data-phw-review-cancel>${html(text('cancel'))}</button><button class="btn-sm primary" type="button" data-phw-review-save ${preview.blocking_reasons.length ? 'disabled' : ''}>${html(revision && (roomOperation || ['property_content','property_photos'].includes(impact.entity)) ? publishLabel() : isRoomPhotoProposal ? galleryCopy('submit') : text(domain === 'external_calendar' && !state.pending.directCalendar ? 'submitProposal' : 'save'))}</button></footer></div>`;
    state.dialog.showModal();
    focusables(state.dialog)[0]?.focus();
  }
  function closeReview() { if (state.dialog?.open) state.dialog.close(); const opener = state.pending?.opener; if (['external_calendar', 'seven_arches_pricing'].includes(state.pending?.domain)) Repository.clearReviewedPlans(); if (state.dialog) state.dialog.innerHTML = ''; state.pending = null; opener?.focus?.(); }

  async function saveReview(button) {
    if (!state.pending) return;
    button.disabled = true;
    const pending = state.pending;
    const { domain, preview, directCalendar, revision } = pending;
    const generation = state.generation;
    try {
      if (domain === 'external_calendar' && directCalendar !== directExternalCalendarEnabled()) {
        throw new Error(text('retry'));
      }
      const correlation = Core.newUuid(); const idempotency = Core.newUuid();
      const result = domain === 'content'
        ? await Repository.applyContentPlan(preview.reviewed_plan, correlation, idempotency, revision)
        : domain === 'pricing'
          ? await Repository.applyPricingPlan(preview.reviewed_plan, correlation, idempotency)
          : domain === 'seven_arches_pricing'
            ? await Repository.submitSevenArchesPricingProposal(preview.reviewed_plan, correlation, idempotency, revision)
          : domain === 'availability'
            ? await Repository.applyAvailabilityPlan(preview.reviewed_plan, correlation, idempotency, revision)
            : directCalendar
              ? await Repository.applyExternalCalendarDirect114496(preview.reviewed_plan, correlation, idempotency, pending.secretUrl || null)
              : await Repository.submitExternalCalendarProposal(preview.reviewed_plan, correlation, idempotency, pending.secretUrl || null);
      if (generation !== state.generation || state.pending !== pending) return;
      if (result.workspace && state.workspace !== result.workspace) {
        state.workspace = result.workspace;
        // A successful write can replace the validated workspace while secondary reads are pending.
        if (Object.values(state.reads).some(Boolean)) void loadControls(state.workspace);
      }
      if (domain === 'external_calendar') state.externalCalendar = result.control;
      const roomPhotoSubmission = domain === 'content' && preview.reviewed_plan.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET && preview.reviewed_plan.operations?.[0]?.entity === 'room_photos';
      if (domain === 'content') {
        if (roomPhotoSubmission) {
          const roomId = preview.reviewed_plan.operations[0].id;
          delete state.mediaDraft.rooms[roomId]; delete state.photoDraft.rooms[roomId]; state.roomPhotoReview = null;
        } else if (['property_content', 'property_photos'].includes(preview.reviewed_plan.operations?.[0]?.entity)) {
          state.mediaDraft.property = []; state.photoDraft.property = null;
        }
      }
      if (domain === 'pricing') { state.commercialPreview = null; state.commercialRequest = null; }
      if (domain === 'seven_arches_pricing') {
        if (revision) {
          state.pricingProposal = null;
          closeReview();
          await load();
          if (state.generation === generation + 1 && state.workspace) setStatus(text('saved'), 'success');
          return;
        }
        state.pricingProposal = result;
        try {
          state.pricingControl = await Repository.getSevenArchesPricingControl(state.partnerId, state.workspace.hotel_id);
          state.pricingControlError = null;
        } catch (error) {
          state.pricingControl = null;
          // Never expose raw response bodies, tokens or backend errors in the normal Partner UI.
          state.pricingControlError = /^[A-Z0-9_]{1,48}$/.test(String(error.code || '')) ? error.code : 'CONTROL_UNAVAILABLE';
        }
      }
      closeReview();
      if (roomPhotoSubmission) { render(); await openRoomPhotoEditor(preview.reviewed_plan.operations[0].id); }
      else render();
      setStatus(text(roomPhotoSubmission && !revision ? 'pendingReview' : domain === 'seven_arches_pricing'
        ? 'proposalSubmitted' : domain === 'external_calendar' ? (directCalendar ? 'directSaved' : 'providerProposalSubmitted') : 'saved'), 'success');
    } catch (error) {
      if (generation !== state.generation || state.pending !== pending) return;
      closeReview();
      if (revision && ['PT409','42501'].includes(error.code)) {
        setStatus(albumText('Dane lub uprawnienia się zmieniły. Odśwież panel przed kolejną zmianą.',
          'Data or permissions changed. Refresh the workspace before making another change.',
          'הנתונים או ההרשאות השתנו. רעננו את הלוח לפני ביצוע שינוי נוסף.'), 'warning');
        return;
      }
      setStatus(error.userMessage || error.message, error.isStale || error.saveSucceeded ? 'warning' : 'error');
    }
  }

  function openExternalCalendarAction(sourceId, entity, action, opener) {
    const source = state.externalCalendar?.sources.find((row) => row.id === sourceId);
    if (!source) return;
    const secret = entity === 'ical_secret';
    const secretInput = secret && action !== 'clear';
    state.dialog.dir = state.language === 'he' ? 'rtl' : 'ltr';
    state.dialog.innerHTML = `<form class="partner-hotel-workspace-review__shell" data-phw-external-action><header class="partner-hotel-workspace-review__header"><h2>${html(text(secret ? (action === 'rotate' ? 'rotateUrl' : action === 'clear' ? 'clearUrl' : 'setUrl') : action === 'trigger' ? 'triggerSync' : action === 'enable' ? 'enableSource' : 'disableSource'))}</h2><button class="btn-sm" type="button" data-phw-review-cancel>×</button></header><div class="partner-hotel-workspace-review__body">${secretInput ? `<label class="partner-hotel-workspace__field">${html(text('calendarUrl'))}<input name="ical_url" type="password" inputmode="url" autocomplete="new-password" required minlength="1" maxlength="4096"></label><p>${html(text('calendarUrlNeverShown'))}</p>` : ''}<label class="partner-hotel-workspace__field">${html(text('reason'))}<input name="reason" minlength="3" maxlength="500" required autofocus></label></div><footer class="partner-hotel-workspace-review__footer"><button class="btn-sm" type="button" data-phw-review-cancel>${html(text('cancel'))}</button><button class="btn-sm primary" type="submit">${html(text('review'))}</button></footer></form>`;
    state.dialog.showModal();
    focusables(state.dialog)[0]?.focus();
    state.dialog.querySelector('[data-phw-external-action]')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const payload = secret ? (action === 'clear' ? { source_id: source.id } : { source_id: source.id, ical_url: String(data.get('ical_url') || '') }) : entity === 'calendar_sync' ? { source_id: source.id } : {};
      const transientUrl = secretInput ? payload.ical_url : null;
      const urlInput = event.currentTarget.elements?.ical_url;
      if (urlInput) urlInput.value = '';
      const expectedVersion = secret ? (source.binding_version || 0) : entity === 'calendar_sync' ? source.health.state_version : source.version;
      const draft = externalCalendarDraft({ entity, action, id: source.id, expected_version: expectedVersion, payload, reason: String(data.get('reason') || '').trim() });
      state.dialog.close();
      await review('external_calendar', draft, opener);
      if (state.pending?.domain === 'external_calendar') state.pending.secretUrl = transientUrl;
      else { Repository.clearReviewedPlans(); if (!state.dialog.open) state.dialog.innerHTML = ''; }
    });
  }

  function syncPricingTargets() {
    void mountRateCalendar();
    const form = state.root?.querySelector('[data-phw-pricing]'); if (!form) return;
    const entity = form.elements.entity.value;
    form.elements.target.innerHTML = pricingTargetOptions(entity);
    form.querySelector('[data-phw-exact-date]').hidden = entity !== 'exact_date_price';
    const submit = form.querySelector('button[type="submit"],button:not([type])');
    if (submit) submit.disabled = Boolean(state.workspace.pricing.mutation_blocked_reasons.length) || !form.elements.target.value;
  }

  async function uploadPhotos(form, roomId, button) {
    if (!Media) { setStatus(text('mediaUnavailable'), 'error'); return; }
    const files = form.elements.uploads?.files;
    if (!files?.length) { form.elements.uploads?.focus(); return; }
    if (button.disabled) return;
    const workspace=state.workspace,generation=state.generation;
    const submit=form.querySelector('button[type=submit],button:not([type])');
    if(submit)submit.disabled=true;
    button.disabled = true;
    form.elements.uploads.disabled=true;
    setStatus(text('uploading'));
    try {
      const options = { slug: state.workspace.property.slug, assignmentId: state.workspace.assignment.id, files };
      const urls = roomId ? await Media.uploadRoom({ ...options, roomId }) : await Media.uploadProperty(options);
      if (workspace!==state.workspace || generation!==state.generation) return;
      if (roomId) state.mediaDraft.rooms[roomId] = Array.from(new Set([...(state.mediaDraft.rooms[roomId] || []), ...urls]));
      else state.mediaDraft.property = Array.from(new Set([...state.mediaDraft.property, ...urls]));
      appendUploadedPhotos(form, urls, roomId ? 'gallery' : 'photo');
      capturePhotoDrafts();
      form.elements.uploads.value = '';
      setStatus(text('uploadReady'), 'success');
    } catch (error) {
      if (workspace!==state.workspace || generation!==state.generation) return;
      if (roomId) state.mediaDraft.rooms[roomId] = Array.from(new Set([...(state.mediaDraft.rooms[roomId] || []), ...(error.uploadedUrls || [])]));
      else state.mediaDraft.property = Array.from(new Set([...state.mediaDraft.property, ...(error.uploadedUrls || [])]));
      appendUploadedPhotos(form, error.uploadedUrls || [], roomId ? 'gallery' : 'photo');
      capturePhotoDrafts();
      const definitiveMessage = error.code === 'partner_media_webp_size' ? text('uploadOutputTooLarge') : (error.message || String(error));
      setStatus(error.partialUpload ? text('uploadPartial') : definitiveMessage, error.partialUpload ? 'warning' : 'error');
    } finally {
      button.disabled = false;
      form.elements.uploads.disabled=false;
      if(submit)submit.disabled=false;
    }
  }

  function brand(mobile = false) {
    return `<div class="${mobile ? 'phw-mobile-wordmark' : 'phw-brand'}"><img class="phw-brand-mark" src="/assets/cyprus_logo-128.png" width="40" height="40" alt=""><div>Cyprus<span>Eye</span>${mobile ? '' : `<small>${html(text('portalLabel'))}</small>`}</div></div>`;
  }
  function loadingShell() {
    state.root.lang = state.language;
    state.root.dir = state.language === 'he' ? 'rtl' : 'ltr';
    state.root.innerHTML = `<div class="phw-welcome">
      <header>${brand()}<button type="button" class="btn-sm" data-phw-close>${html(text('back'))}</button></header>
      <section role="status" aria-busy="true"><h2 id="partnerHotelWorkspaceTitle">${html(text('loading'))}</h2>
      <div class="phw-skeleton"></div><div class="phw-skeleton"></div></section></div>`;
  }
  function begin() {
    if (!Core || !Repository || !state.root) return null;
    state.language = initialLanguage();
    state.opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    state.loading = true;
    document.body.classList.add('phw-open');
    if (state.portal) state.portal.hidden = true;
    state.root.hidden = false;
    loadingShell();
    state.root.focus?.({preventScroll:true});
    root.scrollTo?.(0, 0);
    return ++state.generation;
  }

  // Never replace an unrelated form, reset focus, or discard a file selection when a read completes.
  function refreshIndicators() {
    const cells = state.root.querySelectorAll('[data-phw-public-status] .phw-status-cell');
    statusGroups().forEach(([,value,tone], index) => {
      const cell = cells[index];
      if (cell) { cell.dataset.tone = tone; cell.querySelector('strong').textContent = value; }
    });
    const issue = state.root.querySelector('[data-phw-desk-sync]');
    if (issue && !issue.firstElementChild) issue.innerHTML = overviewCalendarIssue();
    const lifecycle = state.root.querySelector('[data-phw-lifecycle]');
    if (lifecycle) lifecycle.outerHTML = lifecycleBannerMarkup();
  }
  async function loadControls(workspace) {
    const { partnerId, generation, reads } = state;
    const current = () => generation === state.generation && state.workspace === workspace && state.reads === reads;
    async function readRequests() {
      if (!reads.capability && !reads.requests) return;
      if (reads.capability) {
        let canSubmit = null;
        try { canSubmit = await Repository.getRequestOnlyCapability114497(workspace.hotel_id); } catch (_) { /* Optional read; unknown is not enabled. */ }
        if (!current()) return;
        state.requestOnlyCapability = typeof canSubmit === 'boolean' ? canSubmit : null;
        reads.capability = false;
        refreshIndicators();
      }
      if (state.requestOnlyCapability === true
        && workspace.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET
        && workspace.assignment.capabilities.process_bookings === true) {
        try {
          const requests=await Repository.listPendingRequests114497(
            partnerId,workspace.hotel_id
          );
          // Never render a previous Partner/Hotel's in-flight private customer rows.
          if (generation!==state.generation || state.workspace!==workspace) return;
          state.pendingPartnerRequests=requests;
          state.partnerRequestInboxReady = true;
        } catch (_error) {
          if (generation!==state.generation || state.workspace!==workspace) return;
          state.pendingPartnerRequests=[];
          state.partnerRequestInboxError='INBOX_UNAVAILABLE';
        }
      }
      if (!current()) return;
      reads.requests = false;
      const notice = state.root.querySelector('[data-phw-desk-inbox]');
      if (notice) notice.innerHTML = overviewRequests();
      const slot = state.root.querySelector('[data-phw-request-inbox]');
      if (slot) slot.outerHTML = renderPartnerRequestInbox();
    }
    async function readPricing() {
      if (!reads.pricing) return;
      if (Core.isSevenArchesReviewedPricingWorkspace(workspace)) {
        try {
          const pricingControl = await Repository.getSevenArchesPricingControl(partnerId, workspace.hotel_id);
          if (!current()) return;
          state.pricingControl = pricingControl;
        } catch (error) {
          if (!current()) return;
          state.pricingControlError = /^[A-Z0-9_]{1,48}$/.test(String(error.code || '')) ? error.code : 'CONTROL_UNAVAILABLE';
        }
      }
      if (!current()) return;
      reads.pricing = false;
      const slot = state.root.querySelector('[data-phw-await-rates]');
      if (slot) {
        const template = document.createElement('template');
        template.innerHTML = renderPricing();
        const panel = template.content.firstElementChild;
        if (panel) {
          panel.hidden = state.section !== 'rates_pricing';
          const title = panel.querySelector('h2');
          if (title) title.tabIndex = -1;
          const focused = slot.contains(document.activeElement);
          slot.replaceWith(panel);
          syncPricingTargets();
          decorateHelp(true);
          if (focused) title?.focus({preventScroll:true});
        } else slot.remove();
      }
      refreshIndicators();
    }
    async function readCalendar() {
      if (!reads.calendar) return;
      if (workspace.assignment.capabilities.manage_availability === true) {
        try {
          const control = await Repository.getExternalCalendarControl(partnerId, workspace.hotel_id);
          if (!current()) return;
          state.externalCalendar = control;
          if (workspace.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET) {
            // Missing/denied/invalid capability leaves the explicit legacy proposal path intact.
            let enabled = false;
            try { enabled = await Repository.getExternalCalendarDirectCapability114496(partnerId, workspace.hotel_id); }
            catch (_) { enabled = false; }
            if (!current()) return;
            state.externalCalendarDirect = enabled === true;
          }
        } catch (error) {
          if (!current()) return;
          state.externalCalendarError = /^[A-Z0-9_]{1,48}$/.test(String(error.code || '')) ? error.code : 'CONTROL_UNAVAILABLE';
        }
      }
      if (!current()) return;
      reads.calendar = false;
      const slot = state.root.querySelector('[data-phw-provider-slot]');
      if (slot) {
        slot.innerHTML = renderExternalCalendars();
        if (state.section === 'calendar_availability' && state.workspace.availability && capability('manage_availability')) {
          window.CEHotelIcal?.bind(slot, state.workspace.hotel_id, state.partnerId, state.language);
        }
        decorateHelp(true);
      }
      refreshIndicators();
    }
    async function readManualWeek(){
      if(!reservationAccess()||!Repository.reservations)return;
      const start=hotelDay(),end=addDays(start,6);
      try{
        const data=await Repository.reservations(partnerId,workspace,null,'week',{start,end});
        if(!current()||!Array.isArray(data.stays))return;
        state.manualWeek=data.stays;
        const block=state.root.querySelector('.phw-stays');
        if(block && data.stays.length)block.outerHTML=overviewStays(start,end,data.stays);
      }catch{ /* Keep the verified CyprusEye snapshot if the optional count is unavailable. */ }
    }
    void readManualWeek();
    await Promise.all([readRequests(), readPricing(), readCalendar()]);
  }

  async function load(pagingHistory=false) {
    // Paging the separate 31-day website history does not change the calendar month.
    // Reuse only a completed month after verifying the same subject and access snapshot.
    const prior=pagingHistory===true && monthRead?.data && monthRead.workspace===state.workspace ? monthRead : null;
    state.approval = null;
    state.manualWeek = [];
    state.reads = {};
    state.roomEditor = null;
    const generation = ++state.generation; state.roomPhotoReview = null; state.roomPhotoReviewError = null; state.bookingHistory = null; state.loading = true; state.externalCalendarDirect = false; state.requestOnlyCapability = null;
    const partnerId = state.partnerId, hotelId = state.assignment.hotel_id;
    state.pendingPartnerRequests = []; state.partnerRequestInboxReady = false; state.partnerRequestInboxError = null;
    const current = () => generation === state.generation && state.partnerId === partnerId && state.assignment?.hotel_id === hotelId;
    loadingShell();
    try {
      const from = state.windowFrom || todayIso(); const to = addDays(from, 30);
      // Only overlap the approval read for an assignment with an explicit grant
      // from the scoped hotel list. Direct entries must validate the workspace first.
      const combined = hotelId === Core.PUBLISHED_ARCHITECTURE_TARGET
        && state.assignment.permission?.exists === true
        && typeof Repository.getWorkspaceAndApproval === 'function';
      const { workspace, revision: approval } = combined
        ? await Repository.getWorkspaceAndApproval(partnerId, hotelId, from, to)
        : { workspace: await Repository.getWorkspace(partnerId, hotelId, from, to) };
      if (generation !== state.generation) return;
      if (workspace.assignment.id !== state.assignment.assignment_id) throw new Error(text('unavailable'));
      if(prior && prior===monthRead && prior.workspace.hotel_id===workspace.hotel_id &&
          prior.workspace.assignment.id===workspace.assignment.id && prior.workspace.assignment.access_snapshot_token &&
          prior.workspace.assignment.access_snapshot_token===workspace.assignment.access_snapshot_token &&
          prior.workspace.partner.id===workspace.partner.id && workspace.partner.id===partnerId &&
          prior.month===state.calendarMonth) monthRead={...prior,workspace};
      state.workspace = workspace;
      state.externalCalendar = null; state.externalCalendarError = null; state.externalCalendarDirect = false; state.pricingControl = null; state.pricingControlError = null;
      state.presentation = null; state.presentationError = null;
      state.pendingPartnerRequests = []; state.partnerRequestInboxReady = false; state.partnerRequestInboxError = null;
      if (workspace.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET && Repository.getApproval) {
        const revision = combined ? approval : await Repository.getApproval(partnerId, workspace.hotel_id).catch(() => null);
        if (!current()) return;
        if (revision) state.approval = { assignment: workspace.assignment.id, revision };
      }
      try {
        const presentation = await Repository.getBookingsPaymentsPresentation(
          partnerId,
          workspace.hotel_id,
          {
            limit: 100,
            bookingsVisible: workspace.sections.bookings.available === true,
            fullBookingManagement: workspace.sections.bookings.available === true,
            fullPaymentManagement: false,
            availability: workspace.availability,
            rooms: workspace.rooms,
            currency: workspace.pricing?.currency || workspace.availability?.property?.currency || null,
          },
        );
        if (!current()) return;
        state.presentation = presentation;
      } catch (error) {
        if (!current()) return;
        state.presentationError = error.userMessage || error.message;
      }
      const pilot = workspace.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET;
      state.reads = {
        capability: pilot, requests: pilot && workspace.assignment.capabilities.process_bookings === true,
        pricing: !!Core.isSevenArchesReviewedPricingWorkspace(workspace),
        calendar: workspace.assignment.capabilities.manage_availability === true,
      };
      if (generation !== state.generation) return;
      if (state.commercialRequest?.pricing_snapshot_token !== workspace.pricing?.snapshot_token) { state.commercialRequest = null; state.commercialPreview = null; }
      state.lastRefresh = new Date(); state.loading = false; render();
      // Controls are independent of property editing. Their placeholders remain read-only.
      await loadControls(workspace);
    } catch (error) {
      if (generation !== state.generation) return;
      state.loading = false; state.workspace = null; state.root.innerHTML = `<div class="phw-empty" role="alert"><h2>${html(text('unavailable'))}</h2><p>${html(error.userMessage || error.message)}</p><div class="partner-hotel-workspace__actions"><button class="btn-sm primary" data-phw-refresh>${html(text('retry'))}</button><button class="btn-sm" data-phw-close>${html(text('back'))}</button></div></div>`;
    }
  }

  async function open(options = {}) {
    if (!Core || !Repository || !state.root) return;
    monthRead=null; state.bookingFocus=null; state.calendarRoom=null; state.calendarMonth=null; state.windowFrom = null; state.requestOnlyCapability = null; Repository.resetWorkspaceSession?.();
    state.partnerId = Core.requireCanonicalUuid(options.partnerId, 'partner_id');
    Core.requireCanonicalUuid(options.assignment?.assignment_id, 'assignment_id'); Core.requireCanonicalUuid(options.assignment?.hotel_id, 'hotel_id');
    if (state.root.hidden) begin();
    state.assignment = options.assignment;
    state.roomEditor = null;
    state.propertyTab = 'content';
    state.language = initialLanguage(); state.section = root.location?.hash==='#payments'?'payments':'overview'; state.workspace = null; state.commercialPreview = null; state.commercialRequest = null; state.pricingProposal = null; state.pricingControl = null; state.pricingControlError = null; state.externalCalendar = null; state.externalCalendarError = null; state.externalCalendarDirect = false; state.presentation = null; state.presentationError = null; state.mediaDraft = { property: [], rooms: {} }; state.photoDraft = { property: null, rooms: {} };
    await load();
  }
  function close(options = {}) {
    document.body.classList.remove('phw-open');
    state.loading = false; state.roomEditor = null; state.reads = {};
    monthRead=null; state.bookingFocus=null; state.manualWeek=[]; state.generation += 1; state.bookingHistory = null; state.windowFrom = null; state.requestOnlyCapability = null; Repository?.resetWorkspaceSession?.(); closeReview(); state.helpController?.destroy?.(); state.helpController = null; state.workspace = null; state.assignment = null; state.partnerId = null; state.commercialRequest = null; state.commercialPreview = null; state.pricingProposal = null; state.pricingControl = null; state.pricingControlError = null; state.externalCalendar = null; state.externalCalendarError = null; state.externalCalendarDirect = false; state.presentation = null; state.presentationError = null; state.mediaDraft = { property: [], rooms: {} }; state.photoDraft = { property: null, rooms: {} };
    if (state.root) { state.root.hidden = true; state.root.innerHTML = ''; }
    if (options.restorePortal !== false && state.portal) state.portal.hidden = false;
    state.opener?.focus?.(); state.opener = null;
  }

  function bindRootEvents() {
    state.root.addEventListener('change', (event) => {
      if (!event.target.matches('[data-phw-calendar-room], [data-phw-calendar-month], [data-phw-calendar-year]')) return;
      const calendar=event.target.closest('.phw-calendar-surface');
      const room=calendar.querySelector('[data-phw-calendar-room]').value;
      state.calendarRoom=room;
      if(event.target.matches('[data-phw-calendar-room]')){
        const month=state.calendarMonth||localMonth();
        calendar.querySelectorAll('[data-phw-calendar-grid]').forEach(grid=>{
          grid.dataset.focused = String(grid.dataset.roomId === room);
        });
        const editor=state.root.querySelector('[data-phw-availability] select[name="room_type_id"]');
        if(editor)editor.value=room;
        return;
      }
      void requestMonth(calendar.querySelector('[data-phw-calendar-year]').value+'-'+calendar.querySelector('[data-phw-calendar-month]').value);
    });
    state.root.addEventListener('input', (event) => {
      if(event.target.matches('[data-res-search]')){
        const list=event.target.closest('[data-res-list]');
        const query=event.target.value.trim().toLocaleLowerCase(state.language);
        let count=0;
        list.querySelectorAll('[data-cancelled=false]').forEach(card=>{
          card.hidden=!card.textContent.toLocaleLowerCase(state.language).includes(query);
          if(!card.hidden)count++;
        });
        list.querySelector('[data-res-empty]').hidden=count>0;
        return;
      }
      if (event.target.matches('[data-phw-history-search]')) { filterBookingHistory(); return; }
      if (!event.target.matches('[data-phw-booking-search]')) return;
      const query = event.target.value.trim().toLocaleLowerCase(state.language);
      let visible = 0;
      state.root.querySelectorAll('[data-phw-booking-search-row]').forEach((row) => {
        row.hidden = !row.dataset.phwBookingSearchRow.toLocaleLowerCase(state.language).includes(query);
        if (!row.hidden) visible += 1;
      });
      const empty = state.root.querySelector('[data-phw-no-booking-results]');
      if (empty) empty.hidden = visible > 0;
    });
    state.root.addEventListener('click', (event) => {
      const button = event.target.closest('button'); if (!button) return;
      if(button.matches('[data-res-new]')){reservationDialog(button);return;}
      if(button.matches('[data-res-id]')){
        const row=reservationRows().find(r=>r.id===button.dataset.resId);
        if(row)reservationDialog(button,row);
        return;
      }
      if(button.matches('[data-stay-action]')){stayDialog(button);return;}
      if(button.matches('[data-ce-shift]')){
        const action=button.dataset.ceShift,current=state.calendarMonth||localMonth();
        void requestMonth(action==='today'?localMonth():action==='retry'?current:shiftMonth(current,Number(action)),action==='retry'||action==='today');
        return;
      }
      if (button.matches('[data-phw-close]')) {
        close({ restorePortal: true });
        root.dispatchEvent(new CustomEvent('ce:partner-hotel-bookings', { detail: { destination: 'bookings' } }));
        return;
      }
      if (button.matches('[data-phw-refresh]')) { if (state.loading) return; Repository.clearReviewedPlans(); void load(); return; }
      if (button.matches('[data-phw-window]')) {
        if (state.loading || !state.workspace?.availability) return;
        let from;
        try { from = requestedWindowFrom(button.dataset.phwWindow, state.workspace.availability); }
        catch (_) { setStatus(operationText('windowInvalid'), 'warning'); return; }
        if (from === state.workspace.availability.from) return;
        state.windowFrom = from;
        closeReview(); Repository.clearReviewedPlans(); void load(true); return;
      }
      if (button.matches('[data-phw-request-decline]')) {
        if (!requestOnlyInboxEnabled() || button.disabled || state.loading) return;
        const orderId=button.dataset.phwRequestDecline;
        const request=state.pendingPartnerRequests.find(item=>item.order_id===orderId);
        if (!request || typeof root.prompt!=='function') return;
        const reason=root.prompt(text('declinePartnerReason'));
        if (reason===null) return;
        const clean=reason.trim();
        if(clean.length<3||clean.length>500){setStatus(text('declinePartnerReason'),'warning');return;}
        const generation=state.generation;
        const partnerId=state.partnerId;
        const hotelId=state.workspace.hotel_id;
        button.closest('[data-phw-request-order]')?.querySelectorAll('button').forEach(el=>{el.disabled=true;});
        void (async()=>{
          let succeeded=false;
          try {
            await Repository.declineRequest114497(partnerId,hotelId,orderId,clean);
            succeeded=true;
          } catch(_) { /* Reconcile by read, never automatically retry. */ }
          if(generation!==state.generation)return;
          state.section='bookings';
          const loading=load();
          const refreshGeneration=state.generation;
          try{await loading;}catch(_){}
          if(refreshGeneration!==state.generation)return;
          setStatus(text(succeeded?'partnerRequestDeclined':'partnerDeclineUncertain'),succeeded?'success':'warning');
        })();
        return;
      }
      if (button.matches('[data-phw-request-accept]')) {
        if (!requestOnlyInboxEnabled() || button.disabled || state.loading) return;
        const orderId=button.dataset.phwRequestAccept;
        const request=state.pendingPartnerRequests.find(item=>item.order_id===orderId);
        if (!request) return;
        // Review the exact request reference, dates and server price without contact data.
        const summary=[
          text('partnerAcceptanceReview'),
          '#'+request.order_id,
          request.arrival_date+' – '+request.departure_date,
          presentationMoney(Number(request.total_price),request.currency||'EUR')
        ].join('\n');
        if (typeof root.confirm!=='function' || !root.confirm(summary)) return;
        button.closest('[data-phw-request-order]')?.querySelectorAll('button').forEach(el=>{el.disabled=true;});
        const generation=state.generation;
        void (async ()=>{
          let attempted=false;
          try {
            attempted=true;
            const receipt=await Repository.acceptRequest114497(
              state.partnerId,state.workspace.hotel_id,orderId
            );
            if(generation!==state.generation)return;
            state.section='bookings';
            const loading=load();
            const refreshGeneration=state.generation;
            await loading;
            if(refreshGeneration===state.generation)setStatus(text(receipt.status==='payment_pending'?'partnerRequestAwaitingFee':'partnerRequestAccepted'),'success');
          } catch (_error) {
            // An ambiguous server response may already have confirmed inventory.
            // Refresh the authorized inbox only; never replay Confirm automatically.
            if(generation!==state.generation)return;
            state.section='bookings';
            if (attempted) {
              const refreshing = load();
              const refreshGeneration = state.generation;
              try { await refreshing; } catch (_) {}
              if (refreshGeneration !== state.generation) return;
            }
            setStatus(text(attempted?'partnerAcceptanceUncertain':'partnerRequestInboxUnavailable'),'warning');
          }
        })();
        return;
      }
      if (button.matches('[data-phw-more]')) { openUtilityDrawer('more', button); return; }
      if (button.matches('[data-phw-menu]')) { openUtilityDrawer('menu', button); return; }

      if (button.matches('[data-phw-support]')) { openUtilityDrawer('support', button); return; }
      if (button.matches('[data-phw-drawer-close]')) { button.closest('dialog').close(); return; }
      if (button.matches('[data-phw-album]')) {
        const id=button.dataset.phwAlbum;
        if (state.section !== 'property_content' || roomPhotoRemovalInFlight || state.pending) return;
        if (id === currentAlbum()) return;
        const uploads = state.root.querySelector('[data-phw-unit-album] input[type=file]');
        if (uploads && (uploads.disabled || uploads.files?.length)) {
          uploads.focus();
          setStatus(uploads.disabled ? text('uploading') : albumText(
            'Prześlij wybrane pliki lub wyczyść wybór przed zmianą albumu.',
            'Upload or clear the selected files before switching albums.',
            'יש להעלות את הקבצים או לנקות את הבחירה לפני מעבר לאלבום אחר.'), 'warning');
          return;
        }
        capturePhotoDrafts();
        state.propertyTab = 'photos';
        if (id==='property' && capability('edit_property_photos')) {
          state.roomEditor=null;
          updateAlbumPane();
        } else if (capability('edit_room_photos') && state.workspace.rooms.some(r=>r.id===id && ['active','draft'].includes(r.status))) {
          void openRoomPhotoEditor(id);
        }
        return;
      }
      if (button.matches('[data-phw-section]')) {
        state.root.querySelector('[data-phw-drawer]')?.close();
        capturePhotoDrafts();
        if (button.hasAttribute('data-phw-open-photos')) state.propertyTab = 'photos';
        if (button.dataset.phwWeekRoom && capability('manage_availability')
          && state.workspace.rooms.some(room => room.id === button.dataset.phwWeekRoom && room.status === 'active')) {
          state.calendarRoom = button.dataset.phwWeekRoom;
          state.calendarMonth = localMonth();
          if (monthRead?.month !== state.calendarMonth) monthRead = null;
        }
        state.section = button.dataset.phwSection;
        render();
        const inbox = button.hasAttribute('data-phw-review-requests') && state.root.querySelector('[data-phw-request-inbox]');
        if (inbox) { inbox.tabIndex = -1; inbox.focus(); }
        else state.root.querySelector(`[data-phw-panel="${state.section}"] h2`)?.focus();
        return;
      }
      if (button.matches('[data-phw-existing-flow]')) {
        const destination = button.dataset.phwExistingFlow || 'bookings';
        close({ restorePortal: true });
        root.dispatchEvent(new CustomEvent('ce:partner-hotel-bookings', { detail: { destination } }));
        return;
      }
      if (button.matches('[data-phw-property-tab]')) {
        const panel = button.closest('[data-phw-panel]');
        state.propertyTab = button.dataset.phwPropertyTab;
        panel.querySelectorAll('[data-phw-property-tab]').forEach((tab) => tab.setAttribute('aria-pressed', String(tab === button)));
        panel.querySelectorAll('[data-phw-property-pane]').forEach((pane) => { pane.hidden = pane.dataset.phwPropertyPane !== button.dataset.phwPropertyTab; });
        void loadStayRules();
        return;
      }
      if (button.matches('[data-phw-pricing-room]')) {
        const panel = button.closest('[data-phw-panel]');
        panel.querySelectorAll('[data-phw-pricing-room]').forEach((tab) => tab.setAttribute('aria-pressed', String(tab === button)));
        panel.querySelectorAll('[data-phw-reviewed-room]').forEach((matrix) => { matrix.hidden = matrix.dataset.phwReviewedRoom !== button.dataset.phwPricingRoom; });
        return;
      }
      if (button.matches('[data-phw-remove-photo]')) { void removePhotoFromDraft(button); return; }
      if (button.matches('[data-phw-room-edit]')) {
        if (button.dataset.phwRoomEdit === 'photos') {
          if(root.CEHotelAlbum){
            const tab=state.root.querySelector('[data-phw-property-tab="photos"]');
            tab?.click();
            state.root.querySelector(`[data-phw-album="${button.dataset.roomId}"]`)?.click();
            tab?.scrollIntoView({block:'center'});
          }else void openRoomPhotoEditor(button.dataset.roomId);
          return;
        }
        capturePhotoDrafts();
        const room=state.workspace.rooms.find(r=>r.id===button.dataset.roomId);
        if(!room)return;
        state.roomEditor={id:room.id,mode:button.dataset.phwRoomEdit};
        const panel=button.closest('[data-phw-panel]');
        panel.querySelector('.phw-room-editor')?.remove();
        button.closest('article').insertAdjacentHTML('afterend',`<section class="phw-room-editor"><header><h3 dir="auto">${html(localized(room.name_i18n,room.code))}</h3></header>${renderRoomEditor(room)}</section>`);
        panel.querySelector('.phw-room-editor').scrollIntoView({block:'start'});
        return;
      }
      if (button.matches('[data-phw-add-bed]')) { button.closest('form')?.querySelector('[data-phw-bed-rows]')?.insertAdjacentHTML('beforeend', bedRow()); return; }
      if (button.matches('[data-phw-remove-bed]')) { button.closest('[data-phw-bed-row]')?.remove(); return; }
      if (button.matches('[data-phw-upload-property]')) { void uploadPhotos(button.closest('form'), null, button); return; }
      if (button.matches('[data-phw-upload-room]')) { void uploadPhotos(button.closest('form'), button.closest('form')?.dataset.roomId || null, button); }
      if (button.matches('[data-phw-external-secret]')) { openExternalCalendarAction(button.dataset.sourceId, 'ical_secret', button.dataset.phwExternalSecret, button); return; }
      if (button.matches('[data-phw-external-lifecycle]')) { openExternalCalendarAction(button.dataset.sourceId, 'calendar_source', button.dataset.phwExternalLifecycle, button); return; }
      if (button.matches('[data-phw-external-sync]')) { openExternalCalendarAction(button.dataset.sourceId, 'calendar_sync', 'trigger', button); }
    });
    state.root.addEventListener('input', (event) => {
      if (event.target.matches('[data-phw-wizard-code]')) event.target.dataset.manual = 'true';
    });
    state.root.addEventListener('change', (event) => {
      const wizard = event.target.closest('[data-phw-calendar-wizard]');
      if (wizard && (event.target.name === 'source_type' || event.target.name === 'room_type_id')) {
        const provider = wizard.querySelector('input[name="source_type"]:checked')?.value || '';
        const room = wizard.elements.room_type_id?.value || '';
        const code = wizard.elements.code;
        if (code && code.dataset.manual !== 'true') code.value = generatedCalendarCode(provider, room, state.externalCalendar?.sources || []);
        wizard.querySelectorAll('[data-phw-wizard-guide]').forEach((item) => {
          item.hidden = item.dataset.phwWizardGuide !== provider;
        });
        const hint = wizard.querySelector('[data-phw-wizard-hint]');
        if (hint) hint.hidden = Boolean(provider);
        return;
      }
      if (event.target.matches('[data-phw-guest-filter]')) {
        const card = event.target.closest('[data-phw-reviewed-room]');
        card.dataset.mobileGuest = event.target.value;
        card.querySelectorAll('[data-phw-guest-cell]').forEach((cell) => { cell.dataset.guestHidden = String(cell.dataset.phwGuestCell !== event.target.value); });
        return;
      }
      if (event.target.matches('[data-phw-history-filter]')) { filterBookingHistory(); return; }
      if (event.target.matches('[data-phw-language]')) { capturePhotoDrafts(); state.language = event.target.value; render(); return; }
      if (event.target.closest('[data-phw-pricing]') && event.target.name === 'entity') syncPricingTargets();
    });
    state.root.addEventListener('submit', async (event) => {
      event.preventDefault(); const form = event.target; const data = new FormData(form); const opener = form.querySelector('button[type="submit"],button:not([type])');
      if (albumEditors.has(form) && (form.elements.uploads.disabled || form.elements.uploads.files?.length)) {
        const upload=form.querySelector('[data-phw-upload-property],[data-phw-upload-room]');
        if(!upload.disabled) await uploadPhotos(form,form.dataset.roomId||null,upload);
        return;
      }
      if (form.matches('[data-phw-history-form]')) { await loadBookingHistory(form); return; }
      if (form.matches('[data-phw-property-content]')) {
        const payload = { title_i18n: formI18n(data, 'title'), description_i18n: formI18n(data, 'description'), city: nullableText(data.get('city')), address_line: nullableText(data.get('address_line')), district: nullableText(data.get('district')), postal_code: nullableText(data.get('postal_code')), country: nullableText(data.get('country')), latitude: nullableNumber(data.get('latitude')), longitude: nullableNumber(data.get('longitude')), google_maps_url: nullableText(data.get('google_maps_url')), amenities: list(data.get('amenities')), check_in_from: nullableText(data.get('check_in_from')), check_out_until: nullableText(data.get('check_out_until')) };
        await review('content', contentDraft({ entity: 'property_content', action: 'update', id: state.workspace.hotel_id, payload, reason: String(data.get('reason') || '').trim() }), opener); return;
      }
      if (form.matches('[data-phw-property-photos]')) {
        const photos = orderedPhotos(form, 'photo'); const cover = nullableText(data.get('cover')); if (cover && !photos.includes(cover)) { setStatus(text('coverError'), 'error'); return; }
        await review('content', contentDraft({ entity: 'property_photos', action: 'update', id: state.workspace.hotel_id, payload: { cover_image_url: cover, photos }, reason: String(data.get('reason') || '').trim() }), opener); return;
      }
      if (form.matches('[data-phw-room-form]')) {
        const mode = form.dataset.phwRoomForm; const id = form.dataset.roomId; let payload;
        if (mode === 'photos' && state.workspace.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET && (state.roomPhotoReview?.room_id !== id || state.roomPhotoReview.pending)) { setStatus(text('pendingReview'), 'warning'); return; }
        if (mode === 'content') payload = { ...(directRevision() && !data.has('name_en') ? {} : { name_i18n: formI18n(data, 'name') }), description_i18n: formI18n(data, 'description'), amenities: list(data.get('amenities')), floor_label_i18n: formI18n(data, 'floor') };
        else if (mode === 'photos') payload = { gallery: orderedPhotos(form, 'gallery') };
        else {
          let beds;
          try { beds = bedConfigurationFromForm(form); } catch (error) { setStatus(error.message, 'error'); return; }
          payload = { capacity_adults: nullableNumber(data.get('capacity_adults')), capacity_children: nullableNumber(data.get('capacity_children')), max_occupancy: nullableNumber(data.get('max_occupancy')), bed_configuration: beds, bathrooms: nullableNumber(data.get('bathrooms')), size_sqm: nullableNumber(data.get('size_sqm')), inventory_mode: String(data.get('inventory_mode')), base_inventory_count: Number(data.get('base_inventory_count')), sort_order: Number(data.get('sort_order')) };
        }
        await review('content', contentDraft({ entity: `room_${mode}`, action: 'update', id, payload, reason: String(data.get('reason') || '').trim() }), opener); return;
      }
      if (form.matches('[data-phw-room-create]')) {
        const payload = { code: String(data.get('code') || '').trim(), name_i18n: formI18n(data, 'name'), description_i18n: formI18n(data, 'description'), gallery: [], capacity_adults: null, capacity_children: null, max_occupancy: Number(data.get('max_occupancy')), bed_configuration: [], bathrooms: Number(data.get('bathrooms')), size_sqm: nullableNumber(data.get('size_sqm')), amenities: list(data.get('amenities')), inventory_mode: String(data.get('inventory_mode')), base_inventory_count: Number(data.get('base_inventory_count')), sort_order: 0, floor_label_i18n: {} };
        await review('content', contentDraft({ entity: 'room', action: 'create', id: null, payload, reason: String(data.get('reason') || '').trim() }), opener); return;
      }
      if (form.matches('[data-phw-pricing]')) {
        const entity = String(data.get('entity')); const target = Core.requirePricingTargetUuid(entity, String(data.get('target')), 'pricing target'); const nightly = Number(data.get('nightly_rate'));
        const stayDate = String(data.get('stay_date'));
        if (entity === 'exact_date_price') {
          const existing = state.workspace.pricing.exact_date_prices.some((row) => row.room_rate_id === target && row.stay_date === stayDate);
          if (!existing && !exactDateExampleSupports(target, stayDate)) { setStatus(text('exactDateExampleRequired'), 'error'); return; }
        }
        const intent = entity === 'exact_date_price' ? { entity, action: 'upsert', id: null, payload: { room_rate_id: target, stay_date: stayDate, nightly_rate_mode: 'set', nightly_rate: nightly }, reason: String(data.get('reason') || '').trim() } : { entity, action: 'update', id: target, payload: { nightly_rate: nightly }, reason: String(data.get('reason') || '').trim() };
        const example = state.commercialRequest?.pricing_snapshot_token === state.workspace.pricing.snapshot_token ? state.commercialRequest : null;
        await review('pricing', pricingDraft(intent, example), opener); return;
      }
      if (form.matches('[data-phw-seven-arches-pricing]')) {
        const requestedItems = Array.from(form.querySelectorAll('[data-phw-reviewed-tier]')).filter((input) => {
          const requested = Number(input.value);
          const before = Number(input.dataset.beforePrice);
          return Number.isFinite(requested) && requested !== before;
        }).map((input) => ({ schedule_tier_id: input.dataset.tierId, requested_price: Number(input.value) }));
        if (!requestedItems.length) { setStatus(text('noPricingChanges'), 'warning'); return; }
        try {
          const draft = Core.buildSevenArchesReviewedPricingDraft(state.workspace, requestedItems, String(data.get('reason') || '').trim());
          await review('seven_arches_pricing', draft, opener);
        } catch (error) { setStatus(error.message || String(error), 'error'); }
        return;
      }
      if (form.matches('[data-phw-stay]')) {
        const request = { contract_version: Core.CONTRACTS.commercialRequest, partner_id: state.partnerId, hotel_id: state.workspace.hotel_id, pricing_snapshot_token: state.workspace.pricing.snapshot_token, rate_plan_id: nullableText(data.get('rate_plan_id')), allocation_rule_id: nullableText(data.get('allocation_rule_id')), selected_room_type_id: nullableText(data.get('selected_room_type_id')), check_in: String(data.get('check_in')), check_out: String(data.get('check_out')), adults: Number(data.get('adults')), child_ages: String(data.get('child_ages') || '').trim() ? String(data.get('child_ages')).split(',').map((age) => Number(age.trim())) : [] };
        try { state.commercialPreview = await Repository.previewCommercialStay(request); state.commercialRequest = request; render(); setStatus(state.commercialPreview.ok ? text('readOnly') : text('blocked'), state.commercialPreview.ok ? 'success' : 'warning'); } catch (error) { setStatus(error.userMessage || error.message, 'error'); } return;
      }
      if (form.matches('[data-phw-availability]')) {
        if (!state.workspace?.availability || calendarData().to < hotelDay() || String(data.get('stay_date')) < hotelDay()) { setStatus(operationText('pastReadOnly'), 'warning'); return; }
        const payload = { room_type_id: String(data.get('room_type_id')), stay_date: String(data.get('stay_date')) };
        const meta = monthRead?.workspace===state.workspace ? monthRead.meta : null;
        const day=calendarData()?.cells?.find(c=>c.room_type_id===payload.room_type_id && c.stay_date===payload.stay_date);
        if (!day || !meta || day.committed_units || day.safety_closed || day.blocked_unit_count
          || reservationRows().some(r=>r.active&&(r.rooms||[r.room]).includes(payload.room_type_id)&&r.start<=payload.stay_date&&r.end>payload.stay_date)
          || meta.external[payload.room_type_id]?.includes(payload.stay_date)
          || meta.manual.some(([id,date])=>id===payload.room_type_id && date===payload.stay_date)) {
          setStatus(albumText('Noc chroniona. Własne blokady zmienisz, klikając kłódkę w kalendarzu.','Protected night. Use the calendar lock to release your own block.','לילה מוגן. שחררו את החסימה שלכם דרך המנעול בלוח.'),'warning');
          return;
        }
        const sellableMode = String(data.get('sellable_mode')); if (sellableMode !== 'no_change') { payload.sellable_units_mode = sellableMode; payload.sellable_units = sellableMode === 'clear' ? null : Number(data.get('sellable_units')); }
        const closedMode = String(data.get('closed_mode')); if (closedMode !== 'no_change') { payload.closed_mode = closedMode === 'clear' ? 'clear' : 'set'; payload.closed = closedMode === 'clear' ? null : closedMode === 'set_closed'; }
        const expiryMode = String(data.get('expiry_mode'));
        if (expiryMode !== 'no_change') {
          if (expiryMode === 'clear') payload.expires_at = null;
          else {
            const instant = Date.parse(String(data.get('expires_at') || ''));
            if (!Number.isFinite(instant) || instant <= Date.now()) { setStatus(text('expiryError'), 'error'); return; }
            payload.expires_at = new Date(instant).toISOString();
          }
        }
        await review('availability', availabilityDraft({ entity: 'daily_inventory', action: 'upsert', id: null, payload, reason: String(data.get('reason') || '').trim() }), opener); return;
      }
      if (form.matches('[data-phw-external-create], [data-phw-external-source-form]')) {
        const sourceId = form.dataset.sourceId || null;
        const source = sourceId ? state.externalCalendar.sources.find((row) => row.id === sourceId) : null;
        const payload = {
          room_type_id: String(data.get('room_type_id') || ''),
          code: String(data.get('code') || '').trim(),
          source_type: String(data.get('source_type') || ''),
          sync_interval_minutes: Number(data.get('sync_interval_minutes')),
          units_per_event: Number(data.get('units_per_event')),
          priority: Number(data.get('priority')),
        };
        const draft = externalCalendarDraft({
          entity: 'calendar_source', action: source ? 'update' : 'create', id: source?.id || null,
          expected_version: source?.version || 0, payload, reason: String(data.get('reason') || '').trim(),
        });
        await review('external_calendar', draft, opener);
      }
    });
  }

  function init() {
    state.root = document.getElementById('partnerHotelWorkspaceView'); state.dialog = document.getElementById('partnerHotelWorkspaceReview'); state.portal = document.getElementById('partnerPortalView'); state.language = initialLanguage();
    if (!state.root || !state.dialog || !Core || !Repository) return;
    state.root.tabIndex = -1; bindRootEvents();
    state.dialog.addEventListener('click', (event) => { const button = event.target.closest('button'); if (button?.matches('[data-phw-review-cancel]')) closeReview(); if (button?.matches('[data-phw-review-save]')) void saveReview(button); });
    state.dialog.addEventListener('cancel', (event) => { event.preventDefault(); closeReview(); });
    state.dialog.addEventListener('keydown', (event) => { if (event.key !== 'Tab') return; const items = focusables(state.dialog); if (!items.length) return; const first = items[0]; const last = items[items.length - 1]; if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  return Object.freeze({
    begin,
    isEntering: ticket => state.generation === ticket && !state.root?.hidden,
    open,
    close,
    text: (key) => PORTAL_COPY[initialLanguage()]?.[key] || COPY[initialLanguage()]?.[key] || COPY.en[key] || key,
    capabilityText: (key) => {
      const language = initialLanguage();
      const copyKey = { edit_property_content: 'content', edit_property_photos: 'photos', edit_room_content: 'roomContent', edit_room_photos: 'roomPhotos', create_rooms: 'createRoom', edit_room_structure: 'roomStructure', manage_prices: 'pricing', manage_availability: 'availability', process_bookings: 'bookings', request_booking_changes: 'bookingChanges', view_payment_status: 'payments', initiate_stripe_onboarding: 'stripeOnboarding' }[key];
      return COPY[language]?.[copyKey] || COPY.en[copyKey] || key;
    },
  });
});
