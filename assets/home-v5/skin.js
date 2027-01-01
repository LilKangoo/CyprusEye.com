// Render the supplied V5 shell without prototype data or simulated account handlers.
(()=>{
'use strict';
const layout="<header><div class=\"wrap\"><button class=\"logo\" data-do=\"home()\"><img id=\"brand\" alt=\"\"><span>Cyprus<span>Eye</span></span></button><nav id=\"nav\"><button type=\"button\" class=\"on\" data-do=\"home()\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"compass\" class=\"lucide lucide-compass\"><path d=\"m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z\"></path><circle cx=\"12\" cy=\"12\" r=\"10\"></circle></svg>Odkrywaj</button><button type=\"button\" class=\"\" data-do=\"choose()\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"calendar-days\" class=\"lucide lucide-calendar-days\"><path d=\"M8 2v4\"></path><path d=\"M16 2v4\"></path><rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\"></rect><path d=\"M3 10h18\"></path><path d=\"M8 14h.01\"></path><path d=\"M12 14h.01\"></path><path d=\"M16 14h.01\"></path><path d=\"M8 18h.01\"></path><path d=\"M12 18h.01\"></path><path d=\"M16 18h.01\"></path></svg>Rezerwuj</button><button type=\"button\" class=\"\" data-do=\"myPlan()\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"map\" class=\"lucide lucide-map\"><path d=\"M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z\"></path><path d=\"M15 5.764v15\"></path><path d=\"M9 3.236v15\"></path></svg>Plan podróży</button></nav><div class=\"actions flex\" id=\"actions\"><button type=\"button\" class=\"sos\" data-do=\"sos()\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"life-buoy\" class=\"lucide lucide-life-buoy\"><circle cx=\"12\" cy=\"12\" r=\"10\"></circle><path d=\"m4.93 4.93 4.24 4.24\"></path><path d=\"m14.83 9.17 4.24-4.24\"></path><path d=\"m14.83 14.83 4.24 4.24\"></path><path d=\"m9.17 14.83-4.24 4.24\"></path><circle cx=\"12\" cy=\"12\" r=\"4\"></circle></svg>SOS</button><button type=\"button\" class=\"round desk\" aria-label=\"Zapisane\" title=\"Zapisane\" data-do=\"favorites()\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"heart\" class=\"lucide lucide-heart\"><path d=\"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z\"></path></svg></button><button class=\"round\" aria-label=\"Koszyk\" data-do=\"showCart()\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"shopping-bag\" class=\"lucide lucide-shopping-bag\"><path d=\"M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z\"></path><path d=\"M3 6h18\"></path><path d=\"M16 10a4 4 0 0 1-8 0\"></path></svg><span class=\"badge\" id=\"count\"></span></button><button type=\"button\" class=\"round ava\" aria-label=\"Konto\" title=\"Konto\" data-do=\"account()\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"user-round\" class=\"lucide lucide-user-round\"><circle cx=\"12\" cy=\"8\" r=\"5\"></circle><path d=\"M20 21a8 8 0 0 0-16 0\"></path></svg></button></div></div></header><main class=\"wrap\"><section class=\"hero\" id=\"hero\"><div id=\"full5\"><button type=\"button\" class=\"chip on\" data-do=\"browse(cat,currentQuery)\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"sliders-horizontal\" class=\"lucide lucide-sliders-horizontal\"><line x1=\"21\" x2=\"14\" y1=\"4\" y2=\"4\"></line><line x1=\"10\" x2=\"3\" y1=\"4\" y2=\"4\"></line><line x1=\"21\" x2=\"12\" y1=\"12\" y2=\"12\"></line><line x1=\"8\" x2=\"3\" y1=\"12\" y2=\"12\"></line><line x1=\"21\" x2=\"16\" y1=\"20\" y2=\"20\"></line><line x1=\"12\" x2=\"3\" y1=\"20\" y2=\"20\"></line><line x1=\"14\" x2=\"14\" y1=\"2\" y2=\"6\"></line><line x1=\"8\" x2=\"8\" y1=\"10\" y2=\"14\"></line><line x1=\"16\" x2=\"16\" y1=\"18\" y2=\"22\"></line></svg>Kategorie</button><button type=\"button\" class=\"round\" aria-label=\"Szukaj miejsca\" title=\"Szukaj miejsca\" data-do=\"browse(cat,currentQuery)\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"search\" class=\"lucide lucide-search\"><circle cx=\"11\" cy=\"11\" r=\"8\"></circle><path d=\"m21 21-4.3-4.3\"></path></svg></button><button type=\"button\" class=\"round\" aria-label=\"Lista miejsc\" title=\"Lista miejsc\" data-do=\"browse(cat,currentQuery)\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"list\" class=\"lucide lucide-list\"><path d=\"M3 12h.01\"></path><path d=\"M3 18h.01\"></path><path d=\"M3 6h.01\"></path><path d=\"M8 12h13\"></path><path d=\"M8 18h13\"></path><path d=\"M8 6h13\"></path></svg></button></div><div id=\"map\"><slot></slot></div>\n<div class=\"intro\"><h1>Odkryj Cypr <svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"sun\" class=\"lucide lucide-sun\"><circle cx=\"12\" cy=\"12\" r=\"4\"></circle><path d=\"M12 2v2\"></path><path d=\"M12 20v2\"></path><path d=\"m4.93 4.93 1.41 1.41\"></path><path d=\"m17.66 17.66 1.41 1.41\"></path><path d=\"M2 12h2\"></path><path d=\"M20 12h2\"></path><path d=\"m6.34 17.66-1.41 1.41\"></path><path d=\"m19.07 4.93-1.41 1.41\"></path></svg></h1><p>Znajdź miejsca, które warto zobaczyć.</p>\n<button class=\"search\" data-do=\"browse()\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"search\" class=\"lucide lucide-search\"><circle cx=\"11\" cy=\"11\" r=\"8\"></circle><path d=\"m21 21-4.3-4.3\"></path></svg>Szukaj miejsca lub miasta<span><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"sliders-horizontal\" class=\"lucide lucide-sliders-horizontal\"><line x1=\"21\" x2=\"14\" y1=\"4\" y2=\"4\"></line><line x1=\"10\" x2=\"3\" y1=\"4\" y2=\"4\"></line><line x1=\"21\" x2=\"12\" y1=\"12\" y2=\"12\"></line><line x1=\"8\" x2=\"3\" y1=\"12\" y2=\"12\"></line><line x1=\"21\" x2=\"16\" y1=\"20\" y2=\"20\"></line><line x1=\"12\" x2=\"3\" y1=\"20\" y2=\"20\"></line><line x1=\"14\" x2=\"14\" y1=\"2\" y2=\"6\"></line><line x1=\"8\" x2=\"8\" y1=\"10\" y2=\"14\"></line><line x1=\"16\" x2=\"16\" y1=\"18\" y2=\"22\"></line></svg>Kategorie</span></button>\n<div class=\"chips\" id=\"cats\"><button class=\"chip places17\" data-do=\"browse()\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"list\" class=\"lucide lucide-list\"><path d=\"M3 12h.01\"></path><path d=\"M3 18h.01\"></path><path d=\"M3 6h.01\"></path><path d=\"M8 12h13\"></path><path d=\"M8 18h13\"></path><path d=\"M8 6h13\"></path></svg><span id=\"amount\">Lista miejsc</span></button><button type=\"button\" class=\"chip on\" data-do=\"setCat('')\">Wszystko</button><button type=\"button\" class=\"chip \" data-do=\"setCat('recommended')\">Polecane</button><button type=\"button\" class=\"chip \" data-do=\"setCat('promo')\">Kupony</button></div><div class=\"featured\" id=\"spot\"><div class=\"cover3\"><img alt=\"\" class=\"\"><button type=\"button\" class=\"heart save-current\" aria-label=\"Zapisz lub usuń z zapisanych\" title=\"Zapisz lub usuń z zapisanych\" data-do=\"toggleSave('current',this)\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"heart\" class=\"lucide lucide-heart\"><path d=\"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z\"></path></svg></button></div><div class=\"grow\"><div class=\"eyebrow\"></div><h2>…</h2><div class=\"actions17\"><button type=\"button\" class=\"link\" data-do=\"detail('current')\">Zobacz miejsce</button><span class=\"check5\" aria-live=\"polite\"></span></div></div><div class=\"turn\"><button type=\"button\" class=\"step\" aria-label=\"Poprzednie miejsce\" title=\"Poprzednie miejsce\" data-do=\"turn(-1,false)\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"chevron-left\" class=\"lucide lucide-chevron-left\"><path d=\"m15 18-6-6 6-6\"></path></svg></button><button type=\"button\" class=\"step\" aria-label=\"Następne miejsce\" title=\"Następne miejsce\" data-do=\"turn(1,false)\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"chevron-right\" class=\"lucide lucide-chevron-right\"><path d=\"m9 18 6-6-6-6\"></path></svg></button></div></div>\n</div>\n<div class=\"tools\" id=\"tools\"><button type=\"button\" class=\"round\" aria-label=\"Pełny ekran\" title=\"Pełny ekran\" data-do=\"expandMap()\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"maximize\" class=\"lucide lucide-maximize\"><path d=\"M8 3H5a2 2 0 0 0-2 2v3\"></path><path d=\"M21 8V5a2 2 0 0 0-2-2h-3\"></path><path d=\"M3 16v3a2 2 0 0 0 2 2h3\"></path><path d=\"M16 21h3a2 2 0 0 0 2-2v-3\"></path></svg></button><button type=\"button\" class=\"round\" aria-label=\"Przybliż\" title=\"Przybliż\" data-do=\"map.zoomIn()\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"plus\" class=\"lucide lucide-plus\"><path d=\"M5 12h14\"></path><path d=\"M12 5v14\"></path></svg></button><button type=\"button\" class=\"round\" aria-label=\"Oddal\" title=\"Oddal\" data-do=\"map.zoomOut()\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"minus\" class=\"lucide lucide-minus\"><path d=\"M5 12h14\"></path></svg></button><button type=\"button\" class=\"round\" aria-label=\"Moja lokalizacja\" title=\"Moja lokalizacja\" data-do=\"locate()\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"locate-fixed\" class=\"lucide lucide-locate-fixed\"><line x1=\"2\" x2=\"5\" y1=\"12\" y2=\"12\"></line><line x1=\"19\" x2=\"22\" y1=\"12\" y2=\"12\"></line><line x1=\"12\" x2=\"12\" y1=\"2\" y2=\"5\"></line><line x1=\"12\" x2=\"12\" y1=\"19\" y2=\"22\"></line><circle cx=\"12\" cy=\"12\" r=\"7\"></circle><circle cx=\"12\" cy=\"12\" r=\"3\"></circle></svg></button><button type=\"button\" class=\"round\" aria-label=\"Zmień styl mapy\" title=\"Zmień styl mapy\" data-do=\"styleMap()\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"layers\" class=\"lucide lucide-layers\"><path d=\"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z\"></path><path d=\"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12\"></path><path d=\"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17\"></path></svg></button></div><button class=\"maplist\" data-do=\"fit()\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"scan\" class=\"lucide lucide-scan\"><path d=\"M3 7V5a2 2 0 0 1 2-2h2\"></path><path d=\"M17 3h2a2 2 0 0 1 2 2v2\"></path><path d=\"M21 17v2a2 2 0 0 1-2 2h-2\"></path><path d=\"M7 21H5a2 2 0 0 1-2-2v-2\"></path></svg>Cała wyspa</button></section><section class=\"section\" id=\"book\"><div class=\"bar\"><h2>Co chcesz zarezerwować?</h2><button class=\"link desk\" data-do=\"showCart()\">Moje rezerwacje <svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"arrow-right\" class=\"lucide lucide-arrow-right\"><path d=\"M5 12h14\"></path><path d=\"m12 5 7 7-7 7\"></path></svg></button></div><div class=\"grid\" id=\"services\"><button class=\"service\" data-do=\"service('trips')\"><img alt=\"\" class=\"\"><span class=\"ic\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"sailboat\" class=\"lucide lucide-sailboat\"><path d=\"M22 18H2a4 4 0 0 0 4 4h12a4 4 0 0 0 4-4Z\"></path><path d=\"M21 14 10 2 3 14h18Z\"></path><path d=\"M10 2v16\"></path></svg></span><span><b>Wycieczki</b><small>Rejsy i wyprawy</small></span><span class=\"arr\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"arrow-up-right\" class=\"lucide lucide-arrow-up-right\"><path d=\"M7 7h10v10\"></path><path d=\"M7 17 17 7\"></path></svg></span></button><button class=\"service\" data-do=\"service('cars')\"><img alt=\"\" class=\"\"><span class=\"ic\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"car-front\" class=\"lucide lucide-car-front\"><path d=\"m21 8-2 2-1.5-3.7A2 2 0 0 0 15.646 5H8.4a2 2 0 0 0-1.903 1.257L5 10 3 8\"></path><path d=\"M7 14h.01\"></path><path d=\"M17 14h.01\"></path><rect width=\"18\" height=\"8\" x=\"3\" y=\"10\" rx=\"2\"></rect><path d=\"M5 18v2\"></path><path d=\"M19 18v2\"></path></svg></span><span><b>Wynajem aut</b><small>Porównaj pojazdy</small></span><span class=\"arr\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"arrow-up-right\" class=\"lucide lucide-arrow-up-right\"><path d=\"M7 7h10v10\"></path><path d=\"M7 17 17 7\"></path></svg></span></button><button class=\"service\" data-do=\"service('ride')\"><img alt=\"\" class=\"\"><span class=\"ic\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"plane-takeoff\" class=\"lucide lucide-plane-takeoff\"><path d=\"M2 22h20\"></path><path d=\"M6.36 17.4 4 17l-2-4 1.1-.55a2 2 0 0 1 1.8 0l.17.1a2 2 0 0 0 1.8 0L8 12 5 6l.9-.45a2 2 0 0 1 2.09.2l4.02 3a2 2 0 0 0 2.1.2l4.19-2.06a2.41 2.41 0 0 1 1.73-.17L21 7a1.4 1.4 0 0 1 .87 1.99l-.38.76c-.23.46-.6.84-1.07 1.08L7.58 17.2a2 2 0 0 1-1.22.18Z\"></path></svg></span><span><b>Transfery</b><small>Z lotniska i między miastami</small></span><span class=\"arr\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"arrow-up-right\" class=\"lucide lucide-arrow-up-right\"><path d=\"M7 7h10v10\"></path><path d=\"M7 17 17 7\"></path></svg></span></button><button class=\"service\" data-do=\"service('stay')\"><img alt=\"\" class=\"\"><span class=\"ic\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"bed-double\" class=\"lucide lucide-bed-double\"><path d=\"M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8\"></path><path d=\"M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4\"></path><path d=\"M12 4v6\"></path><path d=\"M2 18h20\"></path></svg></span><span><b>Noclegi</b><small>Apartamenty i hotele</small></span><span class=\"arr\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"arrow-up-right\" class=\"lucide lucide-arrow-up-right\"><path d=\"M7 7h10v10\"></path><path d=\"M7 17 17 7\"></path></svg></span></button></div></section><div id=\"sections\"></div></main><div class=\"bottom mobile\" id=\"bottom\"><button type=\"button\" class=\"\" data-do=\"home()\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"map\" class=\"lucide lucide-map\"><path d=\"M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z\"></path><path d=\"M15 5.764v15\"></path><path d=\"M9 3.236v15\"></path></svg>Mapa</button><button type=\"button\" class=\"\" data-do=\"choose()\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"calendar-days\" class=\"lucide lucide-calendar-days\"><path d=\"M8 2v4\"></path><path d=\"M16 2v4\"></path><rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\"></rect><path d=\"M3 10h18\"></path><path d=\"M8 14h.01\"></path><path d=\"M12 14h.01\"></path><path d=\"M16 14h.01\"></path><path d=\"M8 18h.01\"></path><path d=\"M12 18h.01\"></path><path d=\"M16 18h.01\"></path></svg>Rezerwuj</button><button type=\"button\" class=\"\" data-do=\"favorites()\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"heart\" class=\"lucide lucide-heart\"><path d=\"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z\"></path></svg>Zapisane</button><button type=\"button\" class=\"\" data-do=\"myPlan()\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-lucide=\"route\" class=\"lucide lucide-route\"><circle cx=\"6\" cy=\"19\" r=\"3\"></circle><path d=\"M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15\"></path><circle cx=\"18\" cy=\"5\" r=\"3\"></circle></svg>Plan</button></div><dialog id=\"modal\"></dialog>";
const logo="data:image/png;base64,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";
const photos=["/assets/home-v5/trips7.webp","/assets/home-v5/blog4.webp","/assets/home-v5/blog3.webp","/assets/home-v5/hotels0.webp"];
const $=q=>document.querySelector(q);
const native=$('#current-objective');
if(!native||!$('#tripsHomeSection')||!$('.v5-hub'))return;
const host=document.createElement('div');
host.id='cyprus-v5';
const root=host.attachShadow({mode:'open'});
root.innerHTML=layout;
const q=s=>root.querySelector(s), qa=s=>Array.from(root.querySelectorAll(s));
// Some mobile browsers leave fixed-bottom elements at the old toolbar position.
// Track the visible lower edge from a fixed top origin, including changes while scrolling.
const bar16=q('#bottom');
const viewport16=window.visualViewport;
const narrow16=matchMedia('(max-width:900px)');
let frame16=0,settle16;
function pin16(){
 frame16=0;
 if(!narrow16.matches)return;
 const top=viewport16?.offsetTop||0;
 const height=viewport16?.height||window.innerHeight;
 const edge=top+height;
 if(height>0){
  document.body.style.setProperty('--ce-screen-top',top+'px');
  document.body.style.setProperty('--ce-screen-height',height+'px');
 }
 if(edge>0)bar16.style.setProperty('--visible-end',Math.round(edge)+'px');
}
function follow16(){
 if(!frame16)frame16=requestAnimationFrame(pin16);
 clearTimeout(settle16);
 settle16=setTimeout(pin16,180);
}
bar16.style.inset='0 0 auto';
bar16.style.transform='translate3d(0,calc(var(--visible-end, 100dvh) - 100%),0)';
bar16.style.transition='none';
for(const source of [window,viewport16]){
 source?.addEventListener('resize',follow16,{passive:true});
 source?.addEventListener('scroll',follow16,{passive:true});
}
window.addEventListener('pageshow',follow16);
window.addEventListener('orientationchange',follow16);
narrow16.addEventListener('change',follow16);
pin16();

const map=window.CE_HOME_MAP?.v5;
if(!map)return;
const lang=()=>document.documentElement.lang.slice(0,2);
const tr=(pl,en,he)=>lang()==='he'?he:lang()==='en'?en:pl;
const make=(tag,cls,txt)=>{const a=document.createElement(tag);a.className=cls;if(txt!=null)a.textContent=txt;return a};
const button=(txt,fn,cls='row')=>{const b=make('button',cls,txt);b.type='button';b.onclick=fn;return b};
const img=src=>{const i=make('img','');i.alt='';i.loading='lazy';i.src=src||logo;i.onerror=()=>{i.onerror=null;i.src=logo};return i};
// Keep offscreen article artwork out of the initial map and booking requests.
const articleObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
 for(const entry of entries)if(entry.isIntersecting){
  const node=entry.target;
  articleObserver.unobserve(node);
  node.src=node.dataset.preview;
 }
},{rootMargin:'320px 180px'}):null;
function articlePhoto(src){
 const prefix='https://daoohnbnnowmmcizgvrq.supabase.co/storage/v1/object/public/poi-photos/blog/';
 if(!src?.startsWith(prefix)||src.includes('?'))return img(src);
 const node=make('img','');
 node.alt='';node.decoding='async';node.fetchPriority='low';
 node.dataset.preview=src.split('#')[0].replace('/object/public/','/render/image/public/')+'?width=600&height=360&quality=72&resize=cover';
 node.onerror=()=>{node.onerror=null;node.src=src};
 if(articleObserver)articleObserver.observe(node);else node.src=node.dataset.preview;
 return node;
}
const css=document.createElement('link');
css.rel='stylesheet';css.href='/assets/home-v5/skin.css?v=20';
css.onerror=()=>window.dispatchEvent(new Event('ce:load-failed'));
css.onload=async()=>{
 const base=document.getElementById('ce-base-style');
 if(base?.media==='print')await new Promise(resolve=>{
   base.addEventListener('load',resolve,{once:true});
   base.addEventListener('error',resolve,{once:true});
   setTimeout(resolve,2400);
 });
 host.append(native);
 document.body.classList.add('v8-live');
 host.style.removeProperty('display');
 $('#ce-start')?.remove();
 window.dispatchEvent(new Event('resize'));
 requestAnimationFrame(()=>{if(window.CE_HOME_MAP.ready&&!location.search.includes('poi='))map.overview(false);refresh()});
};
host.style.display='none';
root.prepend(css);
document.body.prepend(host);
const modal=q('#modal'),hero=q('#hero'),arrow=q('#book .link svg'),heart=q('#spot .heart svg');
q('#brand').src=logo;
qa('#services img').forEach((el,i)=>{if(!i)el.fetchPriority='high';el.src=photos[i]});
const route=sel=>{modal.close();$(sel)?.click()};
const go=i=>route(i===4?'.v5-hub .v5-link':'.v5-card:nth-child('+(i+1)+')');
function menu(title){
 modal.replaceChildren();
 const h=make('div','modalHead');
 h.append(make('h2','grow',title),button('×',()=>modal.close(),'round'));
 const body=make('div','inner'); modal.append(h,body);
 if(!modal.open)modal.showModal();
 body.scrollTop=0;return body;
}
modal.onclick=e=>{if(e.target===modal)modal.close()};
const nativeSaved=()=>route('[data-ce-panel=saved]');
const navLink=(label,path)=>button(label,()=>{location.href=path});
function account(){route('#auth-actions [data-open-auth]')}
function bookings(){
 if(window.CEGroupUI?.open)return window.CEGroupUI.open();
 const body=menu(tr('Moje rezerwacje','My bookings','ההזמנות שלי'));
 body.append(button(tr('Zaplanuj razem','Plan together','תכנון משותף'),()=>go(4),'primary wide'));
 qa('#services b').forEach((el,i)=>{const row=button('',()=>go(i));row.append(img(photos[i]),make('b','grow',el.textContent),arrow.cloneNode(true));body.append(row)});
 body.append(button(tr('Koszyk sklepu','Shop cart','סל קניות'),()=>route('#btnOpenCart')),navLink(tr('Moje zamówienia i rezerwacje','Orders and bookings','הזמנות'),'/yourbooking.html'));
}
function expand(){
 const full=hero.classList.toggle('zoomed');
 document.body.classList.toggle('v8-expanded',full);
 window.dispatchEvent(new Event('ce:map-mode'));
 q('#tools button').setAttribute('aria-pressed',String(full));
 q('#tools button').ariaLabel=full?tr('Zamknij','Close','סגירה'):tr('Pełny ekran','Full screen','מסך מלא');
 requestAnimationFrame(()=>map.overview(false));
}
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.open&&hero.classList.contains('zoomed')&&!document.querySelector('.trip-modal.active,.comments-modal:not([hidden]),[role=dialog][aria-modal=true]:not([hidden]):not([style*="display: none"]):not([style*="display:none"])'))expand()});
function layers(){
 const body=menu(tr('Styl mapy','Map style','סוג מפה'));
 for(const [k,v] of [['',tr('Wyspa','Island','אי')],['road',tr('Drogi','Roads','כבישים')],['hybrid',tr('Hybrydowa','Hybrid','משולבת')],['satellite',tr('Satelita','Satellite','לוויין')]])body.append(button(v,()=>{modal.close();if(k)map.setLayer(k);else map.showArtwork()}));
}
const status=$('#currentPlaceCheckInStatus');
const nativeCheck=$('#currentPlaceCheckInBtn');
const visitedLabel=()=>tr('✓ Już tu byłeś','✓ Already visited','✓ כבר ביקרת כאן');
const say=make('div','feedback');
say.setAttribute('role','status');
say.hidden=true;root.append(say);
let timer;
// The native bridge also emits a toast when a refresh discovers a previous visit.
new MutationObserver(records=>{
 for(const record of records)for(const node of record.addedNodes){
  if(!node.matches?.('.ce-toast'))continue;
  const text=node.textContent.trim();
  if(nativeCheck.classList.contains('is-visited')&&node.matches('.ce-toast--info')&&text===nativeCheck.textContent.replace(/^\s*✓\s*/,'').trim()){
   node.style.setProperty('display','none','important');
  }else if(text&&text===status?.textContent.trim())say.hidden=true;
 }
}).observe(document.body,{childList:true});
function feedback(){
 clearTimeout(timer);
 const text=status.textContent.trim();
 say.hidden=true;
 if(!text||nativeCheck.classList.contains('is-visited')||map.current()?.type!=='poi')return;
 say.textContent=text;say.hidden=false;
 timer=setTimeout(()=>say.hidden=true,5500);
}
if(status)new MutationObserver(feedback).observe(status,{childList:true,subtree:true,characterData:true});
new MutationObserver(spotlight).observe(nativeCheck,{attributes:true,attributeFilter:['class','disabled'],childList:true,subtree:true,characterData:true});
const card16=q('#spot');
card16.style.cursor='pointer';
card16.addEventListener('click',e=>{
 if(e.target.closest('button,a,input'))return;
 showCurrent();
});
function showCurrent(){
 if(!map.current())return;
 route('#currentPlaceCommentsBtn');
}
const detailsPanel=$('#commentsModal');
const cover12=img(logo);
cover12.className='cover12';cover12.hidden=true;
$('#modalPoiDescriptionSection').before(cover12);
function picture12(){
 if(detailsPanel.hidden){cover12.hidden=true;return}
 const title=$('#commentsModalTitle').textContent.trim();
 const current=map.current();
 const a=current?.name===title?current:map.all().find(x=>x.type==='poi'&&x.name===title);
 const hasGallery=!$('#modalPoiGallerySection').hidden&&$('#modalPoiGalleryTrack').childElementCount>0;
 cover12.hidden=!!(hasGallery||!a?.image||a.image===logo);
 if(!cover12.hidden){cover12.alt=title;cover12.src=a.image}
}
const pictures=new MutationObserver(picture12);
pictures.observe(detailsPanel,{attributes:true,attributeFilter:['hidden']});
pictures.observe($('#commentsModalTitle'),{childList:true,subtree:true,characterData:true});
pictures.observe($('#modalPoiGalleryTrack'),{childList:true});
pictures.observe($('#modalPoiGallerySection'),{attributes:true,attributeFilter:['hidden']});

function spotlight(){
 const a=map.current();
 const count=map.count();
 q('#amount').textContent=tr('Lista miejsc','List of places','רשימת מקומות');
 q('.places17').title=q('#amount').textContent+' ('+count+')';
 const cats=tr('Kategorie','Categories','קטגוריות');
 const c=q('#full5 .chip');
 c.lastChild.textContent=cats+' · '+count;
 q('#spot').style.visibility=count&&a?'visible':'hidden';
 if(!a||!count)return;
 const image=q('#spot img');
 if(image.getAttribute('src')!==(a.image||logo))image.src=a.image||logo;
 q('#spot .eyebrow').textContent=[a.category.name,a.id==='blue-lagoon-akamas'?'Akamas':a.city].filter(Boolean).join(' · ');
 q('#spot h2').textContent=localTitle(String(a.name).split(' (')[0]);
 const b=q('#spot .check5');
 const visited=a.type==='poi'&&nativeCheck.classList.contains('is-visited');
 b.classList.toggle('visited11',visited);
 b.style.display=a.type==='poi'&&!visited&&!a.xp?'none':'';
 if(visited||a.type!=='poi')say.hidden=true;
 b.textContent=visited?visitedLabel():a.type==='poi'?a.xp+' XP':a.promo?tr('Zobacz kod','Show code','הצגת קוד'):a.type==='hotel'?tr('Noclegi','Stays','לינה'):tr('Polecane','Recommended','מומלץ');
 q('#spot .heart').classList.toggle('saved',$('#currentPlaceSaveBtn').getAttribute('aria-pressed')==='true');
}
function filter(v='',ids=[],query=''){
 const values=v?[v]:ids;
 map.applyView(values,query);
 const shortcuts=['','','recommended','promo'];
 qa('#cats button').forEach((b,i)=>{
  b.classList.toggle('on',(!values.length?i===1:i>1&&values.includes(shortcuts[i])));
 });
}
function browse(event){
 const body=menu(tr('Miejsca na Cyprze','Places in Cyprus','מקומות בקפריסין'));
 const all=map.all(),input=make('input','search'),chips=make('div','options'),results=make('div','results');
 input.type='search';input.placeholder=tr('Szukaj miejsca lub miasta','Find a place or city','חיפוש מקום');
 const view=map.filters(),active=new Set(view.keys);
 input.value=view.query;
 const hint=make('p','',tr('Możesz zaznaczyć kilka kategorii.','Choose one or more categories.','אפשר לבחור כמה קטגוריות.'));
 hint.style.cssText='font-size:13px;margin:12px 0 0;color:#416270';
 body.append(input,hint,chips,results);
 const labels=new Map();
 all.forEach(a=>{if(a.type!=='hotel'&&a.category.slug)labels.set('cat:'+a.category.slug,a.category.name)});
 const choices=[['',tr('Wszystko','All','הכול')],['recommended',tr('Polecane','Recommended','מומלץ')],['promo',tr('Kupony','Coupons','קופונים')],['hotels',tr('Noclegi','Stays','לינה')],['saved',tr('Zapisane','Saved','שמורים')],...labels];
 for(const [id,title] of choices){
  const b=button(title,()=>{
   if(!id){active.clear();input.value=''}
   else if(active.has(id))active.delete(id);
   else active.add(id);
   draw();
  },'chip');
  b.dataset.id=id;b.dataset.label=title;chips.append(b);
 }
 function commit(){modal.close();filter('',Array.from(active),input.value)}
 const apply=button('',commit,'primary wide');
 const foot=make('div','dock');foot.append(apply);modal.append(foot);
 function draw(){
  for(const b of chips.children){
   const on=b.dataset.id?active.has(b.dataset.id):!active.size;
   b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));
   b.textContent=(on?'✓ ':'')+b.dataset.label;
  }
  const matches=all.filter(a=>map.accepts(a,active,input.value));
  apply.textContent=tr('Pokaż na mapie','Show on map','הצגה במפה')+' · '+matches.length;
  apply.disabled=!matches.length;
  const list=document.createDocumentFragment();
  for(const a of matches){
   const b=button('',()=>{commit();map.select(a);requestAnimationFrame(showCurrent)});
   b.dataset.place=a.type+':'+a.id;
   const txt=make('span','grow');txt.append(make('b','',a.name),make('small','',a.category.name));
   b.append(img(a.image),txt,arrow.cloneNode(true));list.append(b);
  }
  if(!matches.length)list.append(make('p','',tr('Brak pasujących miejsc.','No matching places.','לא נמצאו מקומות מתאימים.')));
  results.replaceChildren(list);
 }
 input.oninput=draw;draw();
 if(event?.currentTarget?.matches('.search,#full5 .round:first-of-type'))input.focus();
 else input.blur();
}
const actions={
 'home()':()=>{if(hero.classList.contains('zoomed'))expand();filter();window.scrollTo(0,0)},
 'choose()':()=>q('#book').scrollIntoView({behavior:'smooth'}),'myPlan()':()=>route('[data-ce-route=planner]'),
 'sos()':()=>route('#sosToggle'),'favorites()':nativeSaved,'showCart()':bookings,'account()':account,
 'browse()':browse,'browse(cat,currentQuery)':browse,'expandMap()':expand,'map.zoomIn()':()=>map.zoom(1),'map.zoomOut()':()=>map.zoom(-1),'locate()':()=>map.locate(),'fit()':()=>map.overview(false),'styleMap()':layers,
 'turn(-1,false)':()=>route('#prevPlaceBtn'),'turn(1,false)':()=>route('#nextPlaceBtn'),
 "toggleSave('current',this)":()=>route('#currentPlaceSaveBtn'),"detail('current')":showCurrent,
 "setCat('')":()=>filter(),"setCat('recommended')":()=>filter('recommended'),"setCat('promo')":()=>filter('promo')
};
['trips','cars','ride','stay'].forEach((key,i)=>actions["service('"+key+"')"]=()=>go(i));
qa('[data-do]').forEach(b=>b.onclick=actions[b.dataset.do]);
const heArticleTitles={"Jak wybrać najlepszy wynajem auta bez kaucji na Cyprze? Poradnik 2026": "איך לבחור רכב שכור ללא פיקדון בקפריסין? מדריך 2026", "Troodos i Lefkara z Pafos: jak zaplanować jednodniową wycieczkę?": "הרי הטרודוס ולפקרה מפאפוס – איך לתכנן טיול יום?", "Blue Lagoon na Cyprze: jak zaplanować wycieczkę z Pafos?": "הלגונה הכחולה בקפריסין – איך לתכנן טיול מפאפוס?", "Z lotniska Larnaka do centrum, Ayia Napa i Protaras: jak dojechać?": "מנמל התעופה של לרנקה למרכז העיר, לאיה נאפה ולפרוטארס – איך מגיעים?"};
// Populate the three index2 rails from the same authorized results as the native grids.
const placeNames={'Aphrodite’s Rock Route':'מסלול סלע אפרודיטה','Blue Lagoon':'הלגונה הכחולה','Lefkara':'לפקארה','Paphos':'פאפוס','Larnaca':'לרנקה','Ayia Napa':'איה נאפה','Limassol':'לימסול','Nicosia':'ניקוסיה','Akamas':'אקאמאס'};
function localTitle(value){return lang()==='he'?value.split(' • ').map(v=>placeNames[v]||v).join(' • '):value}
const catalogs=new Map();
const progressive=window.CE_HOME_PROGRESSIVE;
if(progressive?.mount){
 const mount=progressive.mount.bind(progressive);
 progressive.mount=config=>{
  const id=config?.grid?.id;
  if(!['tripsHomeGrid','recommendationsHomeGrid','blogHomeGrid'].includes(id))return mount(config);
  const items=config.items||[],size=Math.max(items.length,1);
  catalogs.set(id,items);
  return mount({...config,batchByViewport:{mobile:size,tablet:size,desktop:size}});
 };
}
for(const grid of document.querySelectorAll('#tripsHomeGrid,#recommendationsHomeGrid,#blogHomeGrid')){
 if(grid.ceRailConfig)progressive?.mount(grid.ceRailConfig);
}
const positions=new Map();
let railDeadline=false;
setTimeout(()=>{railDeadline=true;if(q('#sections [aria-busy=true]'))sections()},15000);
const pages=['/trips.html','/recommendations.html','/blog'];
function sections(){
 const target=q('#sections');
 for(const list of qa('#sections .rail10'))positions.set(list.id,list.scrollLeft);
 const groups=[
  ['tripsHomeGrid','.trip-home-card',tr('Pomysły na wycieczkę','Trip ideas','רעיונות לטיולים')],
  ['recommendationsHomeGrid','.recommendation-home-card',tr('Polecane na wyspie','Recommended on the island','מומלצים באי')],
  ['blogHomeGrid','a[href]',tr('Z przewodnika','From the guide','מהמדריך')]
 ];
 for(const [i,[id,selector,heading]] of groups.entries()){
  const source=$('#'+id),cards=Array.from(source.querySelectorAll(selector));
  const existing=q('#row-'+id);
  if(!i&&$('#tripsHomeTabs [data-city=all]:not(.active)')&&existing?.querySelector('article'))continue;
  if(existing?.querySelector('article')&&!cards.length&&!railDeadline)continue;
  const section=make('section','section'),bar=make('div','bar'),grid=make('div','grid other rail10');
  section.id='row-'+id;grid.id='rail-'+id;grid.ariaLabel=heading;grid.tabIndex=0;
  const controls=make('div','moves10'),next=button('›',()=>slide(1),'turn10'),prev=button('‹',()=>slide(-1),'turn10');
  prev.ariaLabel=tr('Poprzednie','Previous','הקודם')+' · '+heading;
  next.ariaLabel=tr('Następne','Next','הבא')+' · '+heading;
  const all=make('a','link',tr('Wszystkie','See all','הכול'));
  all.href=pages[i]+'?lang='+lang();all.append(arrow.cloneNode(true));
  controls.append(prev,next,all);bar.append(make('h2','',heading),controls);section.append(bar,grid);
  for(const [index,a] of cards.entries()){
   const image=a.querySelector('img'),entry=catalogs.get(id)?.[index];
   const translation=i===2?entry?.translations?.find(x=>x.lang===lang()&&x.title&&x.slug):null;
   const heFallback=i===2&&lang()==='he'&&!translation?heArticleTitles[entry?.translations?.find(x=>x.lang==='pl')?.title]:null;
   const title=translation?.title||heFallback||a.querySelector('h3,h2,.recommendation-home-title')?.textContent?.trim()||image?.alt;
   if(!title)continue;
   const tripNode=()=>{if(a.isConnected)return a;$('#tripsHomeTabs [data-city=all]')?.click();return source.querySelectorAll(selector)[index]};
   const show=()=>{if(i===2){location.assign(translation?'/blog/'+encodeURIComponent(translation.slug)+'?lang='+lang():a.href);return}
     (i===0?tripNode():a)?.click()};
   const tile=make('article','tile'),photo=button('',show,'photo'),h=make('h3','');
   photo.ariaLabel=localTitle(title);photo.append(i===2?articlePhoto(translation?.og_image_url||image?.src):img(image?.src));h.append(button(localTitle(title),show,''));
   tile.append(photo,h);
   const save=a.querySelector('[data-ce-save]');
   if(save){
    const b=button('',()=>{const nativeSave=(i===0?tripNode():a)?.querySelector('[data-ce-save]');nativeSave?.click()},'heart');
    b.ariaLabel=save.ariaLabel||tr('Zapisz','Save','שמירה');b.append(heart.cloneNode(true));
    b.classList.toggle('saved',save.classList.contains('is-saved')||save.getAttribute('aria-pressed')==='true');tile.append(b);
   }
   const b=make('div','bar'),detail=button(tr('Zobacz','View','פרטים'),show,'link');detail.append(arrow.cloneNode(true));
   const subtitle=i===2&&entry?.published_at?new Date(entry.published_at).toLocaleDateString(lang()):a.querySelector('p,.home-blog-card__meta')?.firstChild?.textContent?.trim().slice(0,60)||'';
   b.append(make('small','',heFallback?subtitle+' · מאמר באנגלית':localTitle(subtitle)),detail);tile.append(b);grid.append(tile);
  }
  if(!grid.childElementCount){
   prev.hidden=next.hidden=true;
   grid.className='railPending';
   grid.setAttribute('role','status');
   const busy=!railDeadline&&!!source.querySelector('[data-i18n$=".loading"]');
   grid.setAttribute('aria-busy',String(busy));
   if(busy){
    grid.ariaLabel=tr('Ładowanie','Loading','בטעינה')+' · '+heading;
    for(let n=0;n<4;n++)grid.append(make('span','railGhost'));
   }else{
    grid.textContent=tr('Brak wyników. Otwórz pełną listę.','No results. Open the full list.','אין תוצאות. פתחו את הרשימה המלאה.');
   }
  }
  function slide(d){if(!grid.firstElementChild)return;const gap=parseFloat(getComputedStyle(grid).columnGap)||0;
   grid.scrollBy({left:(lang()==='he'?-1:1)*d*(grid.firstElementChild.offsetWidth+gap),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}
  function arrows(){
   const delta=grid.scrollWidth-grid.clientWidth, offset=Math.abs(grid.scrollLeft);
   prev.disabled=offset<2;next.disabled=offset>=delta-2;
   prev.hidden=next.hidden=delta<2;
  }
  grid.onscroll=arrows;
  grid.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();slide((e.key==='ArrowRight'?1:-1)*(lang()==='he'?-1:1))}};
  if(existing)existing.replaceWith(section);
  else target.insertBefore(section,groups.slice(i+1).map(([k])=>q('#row-'+k)).find(Boolean)||null);
  if(!grid.classList.contains('rail10'))continue;
  grid.scrollLeft=positions.get(grid.id)||0;grid.adjust10=arrows;requestAnimationFrame(arrows);
 }
}
window.addEventListener('resize',()=>qa('.rail10').forEach(g=>g.adjust10()));
function refresh(){spotlight();sections()}
let scheduled;
function queue(){cancelAnimationFrame(scheduled);scheduled=requestAnimationFrame(sections)}
for(const selector of ['#tripsHomeGrid','#recommendationsHomeGrid','#blogHomeGrid'])new MutationObserver(queue).observe($(selector),{childList:true});
window.addEventListener('ce:v8-map',spotlight);
window.addEventListener('ce-auth:state',queue);
new MutationObserver(spotlight).observe($('#currentPlaceSaveBtn'),{attributes:true,attributeFilter:['aria-pressed']});
document.addEventListener('wakacjecypr:languagechange',()=>{queue();spotlight()});
const count=null;
if(count)new MutationObserver(()=>q('#count').textContent=Number(count.textContent)||'').observe(count,{childList:true,subtree:true});
const words={
 'Odkrywaj':['Explore','גילוי'],'Rezerwuj':['Book','הזמנה'],'Plan podróży':['Trip planner','תכנון טיול'],'Więcej':['More','עוד'],'Telefon':['Phone','טלפון'],
 'Odkryj Cypr':['Discover Cyprus','גלו את קפריסין'],'Znajdź miejsca, które warto zobaczyć.':['Find places worth visiting.','מצאו מקומות שכדאי לבקר בהם.'],
 'Szukaj miejsca lub miasta':['Search places or cities','חיפוש מקום או עיר'],'Kategorie':['Categories','קטגוריות'],'Wszystko':['All','הכול'],'Polecane':['Recommended','מומלץ'],'Kupony':['Coupons','קופונים'],'Zobacz miejsce':['View place','לצפייה במקום'],'Cała wyspa':['Whole island','כל האי'],
 'Mapa':['Map','מפה'],'Zapisane':['Saved','שמורים'],'Plan':['Plan','תכנון'],'Co chcesz zarezerwować?':['What would you like to book?','מה תרצו להזמין?'],'Moje rezerwacje':['My bookings','ההזמנות שלי'],
 'Wycieczki':['Trips','טיולים'],'Rejsy i wyprawy':['Cruises and tours','הפלגות וטיולים'],'Wynajem aut':['Car rental','השכרת רכב'],'Porównaj pojazdy':['Compare vehicles','השוואת רכבים'],'Transfery':['Transfers','הסעות'],'Z lotniska i między miastami':['Airports and cities','משדה התעופה ובין ערים'],'Noclegi':['Stays','לינה'],'Apartamenty i hotele':['Apartments and hotels','דירות ומלונות'],
 'Pełny ekran':['Full screen','מסך מלא'],'Przybliż':['Zoom in','התקרבות'],'Oddal':['Zoom out','התרחקות'],'Moja lokalizacja':['My location','המיקום שלי'],'Zmień styl mapy':['Map layers','שכבות מפה'],'Koszyk':['Cart','סל'],'Konto':['Account','חשבון'],'Lista miejsc':['Place list','רשימת מקומות'],'Szukaj miejsca':['Search places','חיפוש מקום'],'Poprzednie miejsce':['Previous place','המקום הקודם'],'Następne miejsce':['Next place','המקום הבא'],'Zapisz lub usuń z zapisanych':['Toggle saved','שמירה או הסרה']
};
const labels=[];
const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
while(walker.nextNode()){
 const n=walker.currentNode,v=n.textContent.trim();
 if(words[v])labels.push(()=>n.textContent=tr(v,...words[v]));
}
for(const el of qa('[title],[aria-label]'))for(const attr of ['title','aria-label']){
 const v=el.getAttribute(attr);if(words[v])labels.push(()=>el.setAttribute(attr,tr(v,...words[v])));
}
function localize(){
 labels.forEach(fn=>fn());
 for(const close of document.querySelectorAll('#detailModal .modal-close,#carHomeModal .modal-close,#tripModal .trip-modal-close,#hotelModal .trip-modal-close')){
  close.setAttribute('aria-label',tr('Zamknij','Close','סגירה'));
 }
 refresh();
}
const recDetails=$('#modalDetails');
if(recDetails)new MutationObserver(()=>{recDetails.scrollTop=0}).observe(recDetails,{childList:true});
new MutationObserver(localize).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
localize();
const languages=[['pl','🇵🇱','PL','Polski'],['en','🇬🇧','EN','English'],['he','🇮🇱','HE','עברית']];
const switcher=make('div','languages10');
const options=languages.map(([code,flag,abbr,label])=>{
 const b=button('',()=>chooseLang(code),'language10');
 b.title=label;b.ariaLabel=label;b.lang=code;
 b.append(make('span','flag10',flag),make('span','',abbr));
 switcher.append(b);return b;
});
function chooseLang(code){
 try{localStorage.setItem('ce_lang_selected','true');localStorage.setItem('ce_lang',code)}catch{}
 modal.close();
 if(lang()===code)return;
 const u=new URL(location.href);u.searchParams.set('lang',code);
 if(!window.appI18n?.setLanguage){location.assign(u.href);return}
 history.replaceState(history.state,'',u.href);
 window.appI18n.setLanguage(code,{syncProfile:true});
}
const compactLanguage=button('',()=>{
 const b=menu(tr('Język','Language','שפה'));
 for(const [code,flag,abbr,label] of languages){
  const item=button('',()=>chooseLang(code));item.lang=code;
  item.append(make('span','flag10',flag),make('strong','grow',label),make('span','',lang()===code?'✓':''));
  b.append(item);
 }
},'language10 short10');
function markLanguage(){
 const current=languages.find(l=>l[0]===lang())||languages[1];
 compactLanguage.textContent=current[1]+' '+current[2]+' ⌄';
 compactLanguage.ariaLabel=tr('Zmień język','Change language','שינוי שפה');
 switcher.ariaLabel=compactLanguage.ariaLabel;
 options.forEach(b=>b.setAttribute('aria-pressed',String(b.lang===lang())));
}
markLanguage();
new MutationObserver(markLanguage).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
q('#actions .ava').before(switcher,compactLanguage);
const original=$('header[data-site-navigation]');
const profile=$('.compact-header__profile');
const profileSlot=make('slot','profile10');profileSlot.name='site-account';
q('#actions').append(profileSlot);
function attachProfile(){
 if(!document.body.classList.contains('v8-live'))return;
 original.slot='site-account';host.append(original);mounting.disconnect();
}
const mounting=new MutationObserver(attachProfile);
mounting.observe(document.body,{attributes:true,attributeFilter:['class']});attachProfile();
function authLabel(){
 const logged=document.documentElement.dataset.authState==='authenticated'&&!profile.hidden;
 q('.ava').hidden=logged;
 q('.ava').ariaLabel=tr('Zaloguj się','Sign in','כניסה');
 q('.ava').title=q('.ava').ariaLabel;
}
const authObserver=new MutationObserver(authLabel);
authObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-auth-state','lang']});
authObserver.observe(profile,{attributes:true,attributeFilter:['hidden']});
authLabel();
function localFields(){
 for(const b of document.querySelectorAll('.ce-home-pill[data-filter=saved]')){
  const label=tr('Zapisane','Saved','שמורים')+' '+(b.getAttribute('aria-pressed')==='true'?'★':'☆');
  if(b.textContent!==label)b.textContent=label;
 }
 for(const s of document.querySelectorAll('#carsFinderPickupLocation,#carsFinderReturnLocation')){
  if(!s.value){
   const b=$('#'+s.id+'Display');
   if(b&&b.textContent!==tr('Wybierz miasto','Choose city','בחירת עיר'))b.textContent=tr('Wybierz miasto','Choose city','בחירת עיר');
  }
 }
 for(const b of document.querySelectorAll('#tripsHomeTabs [data-city]:not([data-city=all]),#hotelsHomeTabs [data-city]:not([data-city=all])')){
  if(lang()==='he'&&placeNames[b.dataset.city]&&b.textContent!==placeNames[b.dataset.city])b.textContent=placeNames[b.dataset.city];
 }
}
let labelsFrame;
const fieldWatcher=new MutationObserver(()=>{cancelAnimationFrame(labelsFrame);labelsFrame=requestAnimationFrame(localFields)});
for(const s of ['#tripsHomeTabs','#hotelsHomeTabs','#carsHomeFinder','#recommendationsHomeTabs','.v5-scroll']){
 const node=$(s);if(node)fieldWatcher.observe(node,{childList:true,subtree:true});
}
document.addEventListener('wakacjecypr:languagechange',localFields);localFields();
const hamburger=button('☰',()=>$('.ce-menu-toggle').click(),'hamb9');
hamburger.ariaLabel='Menu';q('header .wrap').prepend(hamburger);
const rail=$('#ce-site-menu');
const homeLink=rail.querySelector('a[data-ce-route="map"]');
const homeText=homeLink?.querySelector('[data-ce-label="map"]');
function labelHome(){
 const text=tr('Strona główna','Home','דף הבית');
 if(homeText.textContent!==text)homeText.textContent=text;
 homeLink.setAttribute('aria-label',text);
 homeLink.setAttribute('href','#cyprus-v5');
}
if(homeText){
 labelHome();
 new MutationObserver(labelHome).observe(homeText,{childList:true,characterData:true,subtree:true});
 new MutationObserver(labelHome).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
}
rail.addEventListener('click',e=>{
 const a=e.target.closest('a[data-ce-route]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 const i=['trips','cars','transport','hotels','map'].indexOf(a.dataset.ceRoute);
 if(i<0)return;
 e.preventDefault();
 if(document.body.classList.contains('ce-menu-open'))$('.ce-menu-toggle').click();
 if(i===4)actions['home()']();else go(i);
},true);
window.CEGroupUI.badge=n=>{q('#count').textContent=n||''};
rail.addEventListener('click',e=>{
 if(!e.target.closest('[data-ce-cart]'))return;
 e.stopImmediatePropagation();e.preventDefault();
 if(document.body.classList.contains('ce-menu-open'))$('.ce-menu-toggle').click();
 bookings();
},true);
// Initial POI selection and the sidebar can change Leaflet's viewport after CSS is ready.
let touched9=location.search.includes('poi='); if(!touched9)native.setAttribute('data-v5-overview','');
for(const event of ['click','keydown'])hero.addEventListener(event,()=>{touched9=true;native.removeAttribute('data-v5-overview')},{capture:true,passive:true});
let fitted9=false;
function fitFirst9(){
 if(touched9||fitted9||!map.current()||!map.count()||!window.CE_HOME_MAP.ready)return;
 fitted9=true;
 requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!touched9)map.overview(false)}));
}
window.addEventListener('ce:v8-map',fitFirst9);fitFirst9();
for(const width of [720,1280])matchMedia('(min-width:'+width+'px)').addEventListener('change',()=>{
 if(!touched9&&window.CE_HOME_MAP.ready)requestAnimationFrame(()=>requestAnimationFrame(()=>map.overview(false)));
});
modal.addEventListener('click',()=>{touched9=true;native.removeAttribute('data-v5-overview')},true);

})();
// One active native quote per service, never duplicate field IDs or pricing handlers.
(()=>{
'use strict';
const ui=window.CEGroupUI;
if(!ui||!document.querySelector('#cyprus-v5'))return;
const {contact,inputs,sync,names}=ui;
const he10={"Pay for your stay":"תשלום עבור השהייה","What would you like to book?": "מה תרצו להזמין?", "Your contact applies to every service. Check each booking below.": "פרטי הקשר ישמשו לכל ההזמנות. בדקו את פרטי כל שירות למטה.", "Details or price changed. Review again.": "הפרטים או המחיר השתנו. בדקו אותם שוב.", "Pending": "ממתין לחישוב", "Add to cart": "הוספה לסל", "Add another service": "הוספת שירות נוסף", "Edit service": "עריכת השירות", "Coupon code": "קוד הנחה", "Cart and bookings": "סל והזמנות", "Shop cart": "סל החנות", "This category is already in your cart. Remove the previous selection to change it.": "כבר בחרתם שירות בקטגוריה זו. הסירו אותו כדי לבחור שירות אחר.", "My bookings": "ההזמנות שלי", "Booking summary": "סיכום הזמנה", "Confirm each service with its provider.": "אשרו כל שירות מול הספק שלו.", "Confirm services": "אישור השירותים", "Book separately →": "הזמנה בנפרד ←", "Book together": "הזמנה משותפת", "Booking checked": "ההזמנה נבדקה", "Review all": "בדיקת כל הפרטים", "Check your contact and country code for each service.": "בדקו את פרטי הקשר וקידומת הטלפון לכל שירות.", "Remove": "הסרה", "Services": "שירותים", "Complete the required fields, check dates and wait for a quote.": "מלאו את שדות החובה, בדקו את התאריכים והמתינו להצעת המחיר.", "Enter coupon code": "הזינו קוד הנחה", "Edit details": "עריכת פרטים", "Back to cart": "חזרה לסל", "Back": "חזרה", "Deposit included · ": "מקדמה כלולה · ", "Close": "סגירה", "Plan together": "תכנון משותף", "days": "ימים", "adults": "מבוגרים", "children": "ילדים", "h": "שעות", "guests": "אורחים", "Total": "סה״כ", "Apply": "החלה", "Clear": "ניקוי"};
const t=(pl,en)=>document.documentElement.lang==='pl'?pl:document.documentElement.lang==='he'?(he10[en]||en):en;
const $=(s,root=document)=>root.querySelector(s);
const el=(tag,c,txt)=>{const a=document.createElement(tag);a.className=c;if(txt!=null)a.textContent=txt;return a};
const btn=(txt,fn,c='g9-link')=>{const b=el('button',c,txt);b.type='button';b.onclick=fn;return b};
const panels=['#tripModal','#carHomeModal','.home-transport-section','#hotelModal'];
const forms=['#bookingForm','#localReservationForm','#transportBookingForm','form[data-paid-form],form[data-request-form],#hotelBookingForm:not([hidden])'];
const active=i=>$(forms[i],$(panels[i]));
const price=['#modalTripPrice','.auto-price-summary__row--total dd','#transportQuoteTotal','[data-paid-total],[data-request-total],.ce-v2-quote strong,#modalHotelPrice'];
const title=['#modalTripTitle','#res_carDisplay',null,'#modalHotelTitle'];
const dates=[['#bookingDate'],['#res_pickup_date','#res_return_date'],['#transportTravelDate','#transportReturnDate'],['[name=arrival_date]','[name=departure_date]']];
const items=new Map();
const shell=el('div','g9-mask');shell.hidden=true;
const box=el('section','g9-box');box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','g9title');
const head=el('div','g9-head'),heading=el('h2',''),body=el('div','g9-body'),foot=el('div','g9-foot'),notice=el('p','g9-notice');
heading.id='g9title';notice.setAttribute('role','status');
const back=btn('←',()=>cart(),'g9-round'),close=btn('×',hide,'g9-round');
head.append(back,heading,close);box.append(head,body,notice,foot);shell.append(box);document.body.append(shell);
let mode='',opener,review,epoch=0;
function release(){
 for(const x of items.values())if(x.anchor){x.anchor.replaceWith(x.form);x.anchor=null}
}
function hide(){
 if(running)return;
 unpark12();release();epoch++;shell.hidden=true;mode='';document.body.classList.remove('group-open');
 opener?.focus?.({preventScroll:true});
}
function screen(key,text){
 release();epoch++;mode=key;
 if(shell.hidden)opener=document.activeElement;
 heading.textContent=text;back.hidden=key==='cart';back.ariaLabel=t('Wstecz','Back');close.ariaLabel=t('Zamknij','Close');
 body.replaceChildren();foot.replaceChildren();notice.textContent='';body.scrollTop=0;
 shell.hidden=false;document.body.classList.add('group-open');close.focus({preventScroll:true});
}
shell.onclick=e=>{if(e.target===shell)hide()};
window.addEventListener('keydown',e=>{
 if(shell.hidden)return;
 if(e.key==='Escape'&&!document.querySelector('dialog[open],.service-picker-backdrop:not([hidden]),.ce-phone-input__button[aria-expanded=true]')){
 e.preventDefault();e.stopImmediatePropagation();mode==='cart'?hide():cart();
 }
 if(e.key==='Tab'&&shell.contains(e.target)){
 const list=[...box.querySelectorAll('button:not(:disabled),a,input:not(:disabled),textarea,select')].filter(a=>a.tabIndex>=0&&a.getClientRects().length);
 if(e.target===(e.shiftKey?list[0]:list.at(-1))){e.preventDefault();(e.shiftKey?list.at(-1):list[0])?.focus()}
 }
},true);
function amount(x){
 const s=$(price[x.i],x.form)?.textContent?.trim().replace(/\s/g,'')||'';
 if(!/€|EUR/.test(s))return null;
 const n=Number(s.replace(/EUR|€/g,'').replace(/[.,](?=\d{3}(?:[.,]|$))/g,'').replace(',','.'));
 return n>0&&Number.isFinite(n)?Math.round(n*100):null;
}
const euro=n=>n==null?t('Do wyliczenia','Pending'):new Intl.NumberFormat(document.documentElement.lang,{style:'currency',currency:'EUR',minimumFractionDigits:n%100?2:0}).format(n/100);
function info(x){
 const {i,form}=x;
 const name=i===2?['#transportOrigin','#transportDestination'].map(s=>$(s,form)?.selectedOptions[0]?.textContent.trim()).join(' → '):$(title[i])?.textContent?.trim().split(' — ')[0]||names()[i];
 const when=(i===2&&$('#transportTripType').value!=='round_trip'?dates[i].slice(0,1):dates[i]).map(s=>$(s,form)?.value).filter(Boolean).map(d=>d.split('-').reverse().join('.')).join(' – ');
 return {name,when,amount:amount(x)};
}
function totals(){
 const all=[...items.values()].map(amount);
 return all.length&&all.every(Boolean)?all.reduce((a,b)=>a+b,0):null;
}
function footer(label,fn){
 const line=el('div','g9-sum');line.append(el('small','',t('Łącznie','Total')),el('strong','',euro(totals())));
 foot.append(line,btn(label,fn,'g9-primary'));
}
function update(){
 if(!mode)return;
 const sum=$('.g9-sum strong',foot);if(sum)sum.textContent=euro(totals());
 for(const x of items.values())if(x.cost)x.cost.textContent=euro(amount(x));
}
function park(i,yes){
 if(i===2)return;
 const node=$(panels[i]);
 node.classList.toggle('g9-park',yes);
 if(yes){document.body.style.overflow='';document.documentElement.style.overflow=''}
 else {document.body.style.overflow='hidden';node.scrollTop=0}
}
function edit(i){
 hide();ui.show(i);
 if(i!==2)park(i,false);
}
function remove(i){
 const x=items.get(i);if(!x)return;
 release();items.delete(i);x.watch.disconnect();
 if(i!==2){
  $(panels[i]).classList.remove('g9-park');
  [window.closeTripModal,window.closeCarHomeModal,null,window.closeHotelModal][i]?.();
 }
 ui.badge(items.size);cart();
}
function add(i){
 const form=active(i);if(!form)return;
 const prefill=details({form});
 prefill.forEach((f,j)=>{if(!inputs[j].value&&f?.value?.trim())inputs[j].value=f.value.trim()});
 sync();
 const prior=items.get(i);
 if(!prior||prior.form!==form){
  prior?.watch.disconnect();
  const watch=new MutationObserver(update);
  watch.observe(form,{childList:true,subtree:true,characterData:true});
  items.set(i,{i,form,watch});
 }
 park(i,true);ui.dismiss();ui.badge(items.size);cart();
}
function card(x,editable){
 const row=el('article','g9-card'),a=info(x);
 const text=el('div','g9-text');text.append(el('h3','',a.name),el('small','',a.when||names()[x.i]));
 const cost=el('strong','g9-price',euro(a.amount));x.cost=cost;
 const top=el('div','g9-line');top.append(text,cost);row.append(top);
 if(mode==='review'||mode==='done'||editable){
  const read=s=>$(s,x.form)?.value;
  const lines=[
    ()=>[read('#bookingAdults')+' '+t('dorosłych','adults'),read('#bookingChildren')+' '+t('dzieci','children'),$('#bookingHours',x.form)?.parentElement.style.display==='none'?null:read('#bookingHours')+' '+t('godz.','h'),$('#bookingDays',x.form)?.parentElement.style.display==='none'?null:read('#bookingDays')+' '+t('dni','days')],
    ()=>[$('#res_pickup_city_label',x.form)?.textContent+' '+read('#res_pickup_time')+' → '+$('#res_return_city_label',x.form)?.textContent+' '+read('#res_return_time')],
    ()=>[read('#transportTravelTime'),read('#transportTripType')==='round_trip'?read('#transportReturnTime'):null,read('#transportPassengers')+' '+t('os.','guests'),read('#transportPickupAddress'),read('#transportDropoffAddress')],
    ()=>[$('[name=room_type_id]',x.form)?.selectedOptions[0]?.textContent,read('[name=adults]')+' '+t('dorosłych','adults'),read('[name=children]')+' '+t('dzieci','children')]
  ][x.i]().filter(Boolean);
  if(lines.length)row.append(el('p','g9-summary',lines.join(' · ')));
  if(x.i===2&&$('#transportQuoteDeposit')?.textContent.trim())row.append(el('p','g9-amount-detail',t('Zaliczka w cenie · ','Deposit included · ')+$('#transportQuoteDeposit').textContent));
  if(x.i===3&&mode==='review'){
   const feedback=$('[data-paid-feedback],[data-request-feedback]',x.form);
   if(feedback)row.append(el('p','g9-amount-detail',feedback.textContent));
  }
 }
 if(editable){
  const bar=el('div','g9-line');bar.append(btn(t('Usuń','Remove'),()=>remove(x.i),'g9-remove'),btn(t('Rezerwuj osobno →','Book separately →'),()=>edit(x.i),'g9-light'));row.append(bar);
 }
 return row;
}
function cart(){
 if(running)return;
 unpark12();screen('cart',t('Koszyk i rezerwacje','Cart and bookings'));
 for(const x of items.values())body.append(card(x,true));
 if(items.size<4){
  body.append(el('h3','g9-caption',items.size?t('Dodaj kolejną usługę','Add another service'):t('Co chcesz zarezerwować?','What would you like to book?')));
  const grid=el('div','g9-grid');
  names().forEach((name,i)=>{if(!items.has(i))grid.append(btn(name+'  +',()=>{hide();ui.show(i)},'g9-light'))});body.append(grid);
 }
 const links=el('div','g9-line');
 const orders=el('a','g9-link',t('Moje rezerwacje','My bookings'));orders.href='/yourbooking.html';
 links.append(orders,btn(t('Koszyk sklepu','Shop cart'),()=>{hide();$('#btnOpenCart')?.click()}));body.append(links);
 if(items.size)footer(t('Rezerwuj wszystko','Book together'),combined);
 else foot.append(btn(t('Zaplanuj razem','Plan together'),()=>{hide();ui.show(4)},'g9-primary'));
}
ui.open=cart;
function details(x){
 const {form}=x;
 const list=['[name=name],[name=full_name],#transportCustomerName','[name=email],#transportCustomerEmail','[name=phone],#transportCustomerPhone'].map(s=>$(s,form));
 return list;
}
function combined(){
 screen('combined',t('Wspólna rezerwacja','Book together'));
 body.append(el('p','g9-tip',t('Dane kontaktowe dotyczą wszystkich usług. Sprawdź szczegóły każdej rezerwacji poniżej.','Your contact applies to every service. Check each booking below.')));
 body.append(contact);sync();
 for(const x of items.values()){
  const row=card(x,false);
  const fields=details(x);
  fields.forEach(field=>field?.closest('.form-field,.auto-field,.transport-field,label')?.classList.add('g9-contact-field'));
  x.anchor=document.createComment('native booking position');x.form.before(x.anchor);
  row.append(x.form,btn(t('Edytuj usługę','Edit service'),()=>edit(x.i)));
  body.append(row);
 }
 footer(t('Sprawdź całość','Review all'),check);
}
async function applyContact(){
 const token=epoch;
 for(const x of items.values()){
  if(token!==epoch)return false;
  const copy=$('.v5-copy',x.form);
  if(!copy)return false;
  await copy.onclick();
  if(token!==epoch)return false;
  const [name,email,phone]=details(x);
  if(name?.value.trim()!==inputs[0].value.trim()||email?.value.trim()!==inputs[1].value.trim()||(phone&&phone.value.replace(/\D/g,'')!==inputs[2].value.replace(/\D/g,'')))return false;
 }
 return true;
}
function invalid(x){
 const {form,i}=x;
 if(!form.isConnected||!amount(x))return true;
 if([...form.querySelectorAll('input[required]')].some(a=>a.type==='text'&&!a.disabled&&!a.value.trim()))return true;
 if(!form.checkValidity())return true;
 const codes=[['#bookingCouponCode','#bookingClearCoupon'],['#res_coupon_code','#btnClearCoupon'],['#transportCouponCode','#transportClearCoupon']][i];
 if(codes&&$(codes[0],form)?.value.trim()&&$(codes[1],form)?.hidden)return true;
 if(i===0){
 const d=$('#bookingDate').value,a=$('#arrivalDate').value,b=$('#departureDate').value;
 if((a&&b&&b<a)||(d&&((a&&d<a)||(b&&d>b))))return true;
 }
 if(i===2&&(!$('#transportAgreePolicy').checked||!$('#transportConfirmQuote').checked||$('#homeTransportStepSummary').hidden))return true;
 return !!$( '[type=submit]:disabled',form)||!!form.querySelector('[aria-busy=true]');
}
let completed12=[];
function unpark12(){
 if(!completed12.length)return;
 for(const x of completed12){
  delete x.form.dataset.ceBatchFrozen;
  if(x.i===2)continue;
  const panel=$(panels[x.i]);
  if(panel.classList.contains('g9-park')){
   [window.closeTripModal,window.closeCarHomeModal,null,window.closeHotelModal][x.i]?.();
   panel.classList.remove('g9-park');
  }
 }
 completed12=[];
}

let running=false, dispatching=null;
const strings12={
 send:['Zarezerwuj wszystko','Book all','הזמנת הכול'],
 wait:['Przetwarzanie rezerwacji…','Processing requests…','ההזמנות בטיפול…'],
 done:['Wynik rezerwacji','Booking results','תוצאות ההזמנה'],
 sent:['Zgłoszenie wysłane. Sprawdź potwierdzenie.','Request sent. Check your confirmation.','הבקשה נשלחה. יש לבדוק את האישור.'],
 verify:['Nie udało się potwierdzić wyniku. Sprawdź Moje rezerwacje lub skontaktuj się z nami przed kolejną próbą.','Result unknown. Check your bookings or contact us before trying again.','התוצאה אינה ברורה. יש לבדוק את ההזמנות או ליצור קשר לפני ניסיון נוסף.'],
 duplicate:['Wykryto wcześniejszą próbę. Pominięto, aby uniknąć duplikatu.','Previous attempt detected. Skipped to avoid a duplicate.','זוהה ניסיון קודם. ההזמנה לא נשלחה שוב.'],
 skip:['Nie wysłano','Not sent','לא נשלח'],
 blocked:['Nie można zabezpieczyć rezerwacji przed powtórzeniem. Sprawdź ustawienia pamięci przeglądarki.','Cannot prevent duplicate bookings. Check browser storage settings.','לא ניתן למנוע כפילויות. בדקו את הגדרות האחסון בדפדפן.'],
 receipt:['Sprawdź status noclegu i płatność','Review stay and payment','בדיקת מצב הלינה והתשלום'],
 note:['Jedno kliknięcie wysyła osobne zgłoszenia. Każda usługa wymaga potwierdzenia. Ewentualna płatność za nocleg odbywa się osobno.','One click sends separate requests. Each needs confirmation. Any hotel payment is separate.','לחיצה אחת שולחת בקשות נפרדות. כל שירות דורש אישור. תשלום עבור לינה מתבצע בנפרד.']
};
const copy12=k=>strings12[k][({pl:0,he:2})[document.documentElement.lang]??1];
const state12=x=>JSON.stringify([info(x),Array.from(x.form.elements,a=>[a.value,a.checked])]);
async function fingerprint(x){
 const {i,form}=x;
 const email=details(x)[1]?.value.trim().toLowerCase();
 const vals=selectors=>selectors.map(s=>$(s,form)?.value||'');
 const scope=[[],['[name=car]'],['#transportOrigin','#transportDestination','#transportTravelTime'],['[name=room_type_id]']][i];
 const fields=[i,email,vals(dates[i]),vals(scope),i===0?info(x).name:''];
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(fields)));
 return 'ce-batch-1:'+'live:'+Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
}
function previous(key){
 const data=JSON.parse(localStorage.getItem(key)||'null');
 return data&&data.expires>Date.now()?data:null;
}
function record(key,status){
 localStorage.setItem(key,JSON.stringify({status,expires:Date.now()+86400000}));
}
function executeNative(x){
 return new Promise(resolve=>{
  const {i,form}=x;
  const submit=form.querySelector('button[type=submit],input[type=submit]');
  const ac=new AbortController(), options={signal:ac.signal};
  let timer,observer;
  function finish(state){
   clearTimeout(timer);observer?.disconnect();ac.abort();resolve(state);
  }
  if(!submit||submit.disabled||!form.isConnected)return finish('skip');
  timer=setTimeout(()=>finish('verify'),45000);
  if(i===2){
   document.addEventListener('ce:transport:booking-submitted',e=>{
    finish(e.detail?.bookingId&&e.detail.bookingId!=='--------'?'sent':'verify');
   },options);
  }else if(i===3&&form.matches('[data-paid-form],[data-request-form]')){
   const hotel=$(panels[3]);
   observer=new MutationObserver(()=>{
    const receipt=hotel.querySelector('[data-hotel-v2-account-receipt]');
    if(receipt)finish(receipt.querySelectorAll('dd').length>1?'sent':'verify');
   });
   observer.observe(hotel,{childList:true,subtree:true});
  
  }
  document.addEventListener('ce:batch-write',e=>{
   if(e.detail.i===i)finish(e.detail.state);
  },options);
  try{
   dispatching=form;
   form.requestSubmit(submit);
  }catch{finish('verify')}finally{dispatching=null}
 });
}

window.addEventListener('submit',event=>{
 if(!forms.some(s=>event.target.matches(s)))return;
 if((running&&event.target!==dispatching)||event.target.dataset.ceBatchFrozen==='1'){
  event.preventDefault();event.stopImmediatePropagation();
 }
},true);
function report12(entry,state){
 entry.state=state;
 entry.result.className='result12'+(['verify','duplicate','blocked','skip'].includes(state)?' warn':'');
 entry.result.textContent=entry.name+' · '+copy12(state);
}
async function sendAll(){
 if(running||!items.size)return;
 running=true;
 const entries=Array.from(items.values(),x=>({x,name:info(x).name,initial:state12(x),result:el('div','result12','')}));
 const total=euro(totals());
 screen('sending',copy12('wait'));
 close.disabled=back.disabled=true;
 const progress=el('div','busy12',copy12('wait'));progress.setAttribute('role','status');
 body.append(progress);
 entries.forEach(e=>{e.result.setAttribute('role','status');body.append(e.result);report12(e,'skip')});
 try{
  if(!navigator.locks||!crypto.subtle)throw Error('Storage unavailable');
  for(const entry of entries)entry.key=await fingerprint(entry.x);
  await navigator.locks.request('ce-home-bookings-v1',{ifAvailable:true},async lock=>{
   if(!lock){entries.forEach(e=>report12(e,'duplicate'));return}
   for(const e of entries)if(previous(e.key))report12(e,'duplicate');
   if(entries.some(e=>e.state==='duplicate'))return;
   for(const e of entries){
    const x=e.x;
    if(invalid(x)||state12(x)!==e.initial)break;
    record(e.key,'pending');
    progress.textContent=copy12('wait')+' '+e.name;
    let result='verify';
    {
     result=await executeNative(x);
     if(result!=='skip'){
      x.form.dataset.ceBatchFrozen='1';
      x.watch.disconnect();items.delete(x.i);completed12.push(x);
      ui.badge(items.size);
     }
    }
    report12(e,result);
    if(result==='skip')localStorage.removeItem(e.key);
    else record(e.key,result);
    if(!(result==='sent'))break;
   }
  });
 }catch{
  const e=entries.find(e=>e.state==='skip');if(e)report12(e,'blocked');
 }finally{
  progress.remove();running=false;close.disabled=back.disabled=false;
  mode='done';heading.textContent=copy12('done');
  const hotel=entries.find(e=>e.x.i===3&&['sent','verify'].includes(e.state));
  if(hotel&&$('#hotelModal [data-hotel-v2-account-receipt]')){
   const pay=!!$('#hotelModal [data-web-payment="true"]')||!!$('#hotelModal [data-hotel-v2-account-receipt] progress')||!!$('#hotelModal [data-paid-checkout][href]');
   const openStay=()=>{park(3,false);edit(3);hotel.x.form.dispatchEvent(new Event('ce:hotel-cart-complete'))};
   body.append(btn(pay?t('Opłać nocleg','Pay for your stay'):copy12('receipt'),openStay,'g9-primary'));
   if(pay&&entries.every(e=>e.state==='sent'))queueMicrotask(()=>{if(mode==='done'&&!shell.hidden)openStay()});
  }
  {const orders=el('a','g9-link',t('Moje rezerwacje','My bookings'));orders.href='/yourbooking.html';body.append(orders)}
  if(entries.every(e=>e.state==='sent'))foot.append(el('strong','',total));
  foot.append(btn(t('Wróć do koszyka','Back to cart'),cart,'g9-primary'));
 }
}

function snapshot(){
 return JSON.stringify([...items.values()].map(x=>[info(x),[...x.form.elements].filter(a=>['INPUT','SELECT','TEXTAREA'].includes(a.tagName)).map(a=>[a.value,a.checked])]));
}
async function check(){
 if(!contact.reportValidity())return;
 const token=epoch,button=$('.g9-primary',foot);button.disabled=true;notice.textContent='';
 try{
  if(!await applyContact()){
   if(token===epoch)notice.textContent=t('Sprawdź dane i kierunkowy telefonu w każdej usłudze.','Check your contact and country code for each service.');return;
  }
  if(token!==epoch)return;
  for(const x of items.values())if(invalid(x)){
   const first=$(':invalid',x.form);
   notice.textContent=names()[x.i]+' · '+t('Uzupełnij wymagane pola, sprawdź termin i poczekaj na wycenę.','Complete the required fields, check dates and wait for a quote.');
   const field=first&&first.getClientRects().length?first:first?.id&&$('#'+CSS.escape(first.id)+'Picker');
   (field||x.form).scrollIntoView({block:'center'});field?.focus();field?.reportValidity?.();return;
  }
  review=snapshot();
  screen('review',t('Podsumowanie rezerwacji','Booking summary'));
  body.append(el('h3','',inputs[0].value),el('p','',inputs[1].value+' · '+inputs[2].value));
  function validReview(){
   if(review===snapshot()&&![...items.values()].some(invalid))return true;
   combined();notice.textContent=t('Dane lub cena uległy zmianie. Sprawdź ponownie.','Details or price changed. Review again.');return false;
  }
  body.append(el('p','g9-tip',copy12('note')));
  items.forEach(x=>{
   const row=card(x,false);
   const open=btn(t('Rezerwuj osobno →','Book separately →'),()=>{if(validReview())edit(x.i)},'g9-light g11-open');
   open.ariaLabel=open.textContent+' · '+info(x).name;
   row.append(open);body.append(row);
  });
  body.append(btn(t('Wróć do danych','Edit details'),combined));
  footer(copy12('send'),()=>{if(!running&&validReview())sendAll()});
 }finally{button.disabled=false}
}
function decorate(){
 forms.forEach((s,i)=>{
  const form=active(i);if(!form||$('.g9-add',form))return;
  const submit=$('[type=submit]',form);if(!submit)return;
  const button=btn(t('Dodaj do koszyka','Add to cart'),()=>add(i),'g9-primary g9-add');
  submit.before(button);
 });
}
for(const panel of panels)new MutationObserver(decorate).observe($(panel),{childList:true,subtree:true});
decorate();
function translated(){
 document.querySelectorAll('.g9-add').forEach(b=>b.textContent=t('Dodaj do koszyka','Add to cart'));
 const label=$('label[for=transportCouponCode]');
 if(label)label.textContent=t('Kod promocyjny','Coupon code');
 const coupon=$('#transportCouponCode');
 if(coupon)coupon.placeholder=t('Wpisz kod','Enter coupon code');
 for(const [id,pl,en] of [['transportApplyCoupon','Zastosuj','Apply'],['transportClearCoupon','Wyczyść','Clear']]){
  const b=$('#'+id);if(b)b.textContent=t(pl,en);
 }
}
new MutationObserver(translated).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
window.addEventListener('load',translated,{once:true});translated();
document.addEventListener('click',e=>{
 const i=['.trip-home-card','#carsHomeGrid .recommendation-home-card',null,'.hotel-home-card'].findIndex(s=>s&&e.target.closest(s));
 if(i<0||!items.has(i)||e.target.closest('[data-ce-save]'))return;
 e.preventDefault();e.stopImmediatePropagation();ui.dismiss();cart();
 notice.textContent=t('Masz już tę kategorię w koszyku. Usuń poprzedni wybór, aby wybrać inny.','This category is already in your cart. Remove the previous selection to change it.');
},true);
document.addEventListener('click',e=>{
 const i=panels.findIndex(s=>e.target.closest(s));if(i<0||!items.has(i)||i===2||!shell.hidden)return;
 if(e.target.closest('.trip-modal-close,.modal-close,.modal-overlay')||e.target===$(panels[i])){
 e.stopImmediatePropagation();e.preventDefault();add(i);
 }
},true);
window.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||!shell.hidden)return;
 for(const i of items.keys())if(i!==2&&!$(panels[i]).classList.contains('g9-park')&&$(panels[i]).getClientRects().length){
  e.stopImmediatePropagation();e.preventDefault();add(i);return;
 }
},true);
})();


