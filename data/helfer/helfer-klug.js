/* ================= Der kluge Teil des Helfers (13.12.2026) =================
   Läuft komplett auf dem Gerät, ohne Internet und ohne KI-Dienst. Wird von helfer.html geladen (nach kb.js und helfer-wissen.js).
   1. Verstehen:  Umgangssprache, Abkürzungen und Tippfehler werden auf dieselben Grundwörter gebracht (kt = Kern-Wörter),
                  dazu die Frageart (wann / wer / wie lange / wie schnell / Wortlaut / welche Taste …).
   2. Erinnern:   „und wer darf das?“, „und wenn sie besetzt ist?“ werden mit dem Thema davor zusammen gelesen.
   3. Antworten:  aus den geprüften Antwort-Karten (WISSEN, jede mit Fundstelle und wörtlichem Beleg) – sonst der passende
                  Satz aus der Richtlinie. Nichts wird erfunden: Passt nichts gut genug, entscheidet die bisherige Logik in helfer.html. */
const KLUG=(()=>{
const W=typeof WISSEN!=='undefined'?WISSEN:[];

/* ---------- 1. Verstehen ---------- */
/* Verschiedene Wörter für dieselbe Sache → ein Grundwort. Gilt für Fragen UND Karten, deshalb treffen sie sich.
   Geprüft wird auf dem vereinfachten Text (klein, ohne Umlaute), Reihenfolge ist wichtig. */
const KAN=[
 /* Erzählrahmen und Füllsätze langer Fragen: tragen nichts zum Thema bei */
 [/ (stell (dir|euch) vor|ich (hab|habe) (folgendes|ein|da ein) (problem|frage)|folgendes problem|folgende frage|kurze frage|mal ne frage|frage an dich|ich bin (der |als )?fdl( im \w+| in \w+| auf \w+)?|bei uns|bei mir|in der prufung|in meiner prufung|was (muss|soll) ich (jetzt |dann |da )?alles (machen|tun)|was jetzt|was nun|und so|oder so|und so weiter|(wie )?(gehts|geht das|geht sowas|lauft das|funktioniert das|macht man das))(?= )/g,' '],
 [/ nich /g,' nicht '], /* „danach“, „anschließend“ und Titel wie „Nach dem Nothaltauftrag“ treffen sich */
 [/^ nach (dem|der|einem|einer) /g,' nachher '],[/ (danach|anschliessend|nachher|im anschluss) /g,' nachher '],
 /* auf einen Auftrag antworten heißt ihn wiederholen */
 [/ (antworte|antworten|antwortet) (ich |man |der tf )?(\w+ ){0,3}auf (einen |den |ein |eine )?(auftrag|auftrage|befehl|meldung) /g,' wiederhol auftrag '],
 [/ auf (einen |den |ein |eine )?(auftrag|auftrage|befehl|meldung) (\w+ )?(antworte|antworten|antwortet|reagieren|reagiere) /g,' wiederhol auftrag '],[/ (weiterhin|immer noch|noch immer) /g,' bleib '],
 /* „Bestätigung bleibt aus“, „bestätigt nicht“, „meldet sich nicht zurück“ */
 [/ (nicht|keine?|nie) (\w+ ){0,2}(bestatig\w*|quittier\w*)|(bestatigung\w*|ruckmeldung\w*|meldung\w*) (bleibt|bleiben) (aus|weg)|(bleibt|bleiben) (aus|weg)|ausbleib\w*|ausgeblieben/g,m=>(/bestatig|quittier/.test(m)?' bestatig ':/ruckmeld/.test(m)?' ruckmeld ':/meldung/.test(m)?' meldung ':'')+' ausbleib '],
 /* „wieder in Ordnung“: die Anlage gilt wieder als ordnungsgemäß */
 [/ (wieder )?(in ordnung|ok|heil|normal) (ist|sind|gilt|gelten)?( wieder)? (?=\W|$)/g,m=>/wieder/.test(m)?' wieder ordnungsgemass ':m],
 /* Reihenfolge: was kommt zuerst, was danach */
 [/ (in welcher reihenfolge|reihenfolge|was kommt (zuerst|zurst)|was (zuerst|zurst)|zuerst|zurst|als erstes|erst \w+ (oder|und) dann|vorher oder nachher)(?= )/g,' reihenfolg '],
 /* „Signal ziehen“ heißt auf Fahrt stellen – nicht „gezogene Sperrfahrt“ */
 [/ (ziehen|zieh|ziehe|zieht|gezogen) /g,(m,s)=>/signal|esig|asig|zsig/.test(s)&&!/sperrfahrt|lok|schieb/.test(s)?' fahrtstellung ':m],
 /* trennbare Verben: „lässt … zu“, „stimmt … zu“ */
 [/ (lass|lasst|lasse|lassen) (.{1,30}?) zu /g,' zulass $2 '],[/ (stimm|stimmt|stimme|stimmen) (.{1,30}?) zu /g,' zustimm $2 '],
 [/ grund ?stellungs ?tast\w* /g,' grundstell taste '],
 /* Alltag am Gleis: gemeint ist ein Hindernis bzw. eine Person */
 [/ (kuh|kuhe|schaf\w*|pferd\w*|reh|rehe|wildschwein\w*|hund|hunde|tier|tiere|baum|baume|ast|aste|fels\w*|steine?|autos?|lkw|traktor|fahrrad|einkaufswagen|gegenstand\w*) (?=.*(gleis|schiene|strecke|weg|oberleitung))/g,' hindernis '],
 [/ (selbstmord\w*|suizid\w*|selbsttotung\w*|lebensmude\w*) /g,' person selbsttotungsabsicht '],
 [/ (fahrt|fahren|fahr) (\w+ )?nicht (los|weg|ab) /g,' nicht abfahr '],
 [/ falsch (ge)?leit\w* /g,' fehlleitung '],[/ (aufs? ?)?(klo|toilette|wc)( gehen)? /g,' arbeitsplatz verlassen '],
 [/ (antwortet|meldet sich|geht) nicht( ran| dran)? (?=$)/g,m=>/antwortet|meldet|ran/.test(m)?' nicht erreichbar ':m],
 [/ (im |in |beim? )?(sp ?dr ?s? ?60|spurplan ?stellwerk\w*) /g,' spurplan '],
 [/ (bahn ?ubergang\w*|schrank\w*|halbschrank\w*|bue|bu) /g,' bahnubergang '],
 [/ (lok ?fuhrer\w*|lokomotivfuhrer\w*|triebfahrzeugfuhrer\w*|zugfahrer\w*|tf) /g,' tf '],
 [/ (fahrdienst ?leiter\w*|fahrdienst|fahrdienstler|fdls?) /g,' fdl '],[/ (weichenwarter\w*|ww) /g,' ww '],[/ (rangierbegleiter\w*|rangierer\w*|rb) /g,' rb '],[/ (zugfuhrer\w*|zf) /g,' zf '],
 [/ (schluss ?lichte?r?|zug ?schluss ?signal\w*|schluss ?signal\w*|rucklicht\w*|schlussscheibe\w*|zg2) /g,' schlusssignal '],
 [/ (ersatz ?signal\w*) /g,' zs1 '],[/ (vorsicht ?s? ?signal\w*) /g,' zs7 '],
 [/ (bei|uber) rot (\w+ )?(gefahren|drubergefahren|druber ?gefahren|durchgefahren|gerauscht|vorbeigefahren) /g,' signal halt vorbeifahr '],[/ druber ?gefahren /g,' vorbeifahr '],
 [/ (rote?[sn]? (ampel|signal)|signal (auf|zeigt|ist) rot|halt ?zeigende\w* (haupt)?signal\w*) /g,' signal halt '],[/ ampel\w* /g,' signal '],[/ lichter /g,' signal '],
 [/ (geht|kommt|springt|schaltet|lasst sich|wird|will|fallt|bekomm\w*|krieg\w*)( das| die)?( signal| hauptsignal| ausfahrsignal| einfahrsignal)? (einfach |immer noch |noch )?nicht (auf|mehr auf|in) (grun|fahrt|fahrtstellung)( stellen| bringen)? /g,(m)=>(/signal/.test(m)?' signal':'')+' nicht fahrtstellung gestort '],
 [/ (geht|kommt|springt|schaltet|lasst sich|wird|will|fallt|bekomm\w*|krieg\w*)( das| die)?( signal| hauptsignal| ausfahrsignal| einfahrsignal)? (einfach |immer noch |noch )?nicht (auf|mehr auf|wieder auf) (rot|halt|haltstellung)( stellen| bringen| zuruckstellen)? /g,(m)=>(/signal/.test(m)?' signal':'')+' nicht haltstellung gestort '],[/ bleibt (nach \w+ \w+ )?(auf )?(grun|fahrt|auf fahrt) /g,' nicht haltstellung gestort '],
 /* „bleibt rot“: beim Signal kommt es nicht auf Fahrt, beim Gleis- oder Weichenmelder bleibt der Abschnitt besetzt */
 [/ (bleibt|bleib) (auf )?(rot|halt) /g,(m,s)=>/achs|gleis|weiche|melder|abschnitt|grundstell/.test(s)&&!/signal|esig|asig/.test(s)?' bleib besetzt ':' nicht fahrtstellung gestort '],
 [/ (bleibt|bleiben|bleib) (einfach |immer |weiter )?(an|eingeschaltet|leuchten|hell|stehen) /g,(m,s)=>/zs ?[178]|ersatz|vorsicht|signal|melder|lampe/.test(s)&&!/ (zug|lok|tf|fahrzeug)\w* (\w+ ){0,3}(bleibt|bleib) (\w+ )?stehen/.test(s)?' nicht erloschen losch ':m],
 [/ (lichthauptsignal|lichtsignal|hauptsignal|formsignal|einfahrsignal|ausfahrsignal|esig|asig|zsig|blocksignal|zwischensignal)(e|en|s)? /g,m=>/ein|esig/.test(m)?' signal einfahr ':/aus|asig/.test(m)?' signal ausfahr ':' signal '],
 [/ (geht|gehen|will|bekomm\w*|krieg\w*) (\w+ ){0,2}nicht (mehr |wieder )?(aus|weg|geloscht) /g,(m)=>' '+(m.match(/zs1|zs7|zs8|signal/)||[''])[0]+' nicht erloschen losch '],[/ nicht (mehr |wieder )?(ausgeht|weggeht|aus geht|weg geht) /g,' nicht erloschen losch '],
 [/ (dunkel|aus ?gefallen|erloschen|kein licht|erlosch\w*|erlischt|ohne licht|leuchtet nicht) /g,m=>/gefallen/.test(m)?' gestort ':' erloschen '],
 [/ (verbogen|verbeult|verworfen|gleisverwerfung\w*|schienenbruch\w*|schiene gebrochen|gebrochene schiene) /g,(m,s)=>/gleis|schiene/.test(s)?' gleislage schlecht ':m],
 [/ (kaputt|defekt|gestort\w*|storung\w*|spinnt|streikt|hangt|klemmt|tot|lahmgelegt|futsch|im eimer|hinuber|versagt|unregelmassig\w*|funktioniert nicht|funktionieren nicht|klappt nicht|geht nicht( mehr)?|gehen nicht|tut nicht|reagiert nicht) /g,' gestort '],
 [/ (geht|gehen|fahrt|kommt) nicht (runter|zu|hoch|auf|rauf) /g,' gestort '],[/ (schliesst|schliessen|offnet) nicht /g,' gestort '],
 [/ (lauft|laufen|geht|legt sich|stellt sich) nicht (richtig )?(um|in (die )?endlage) /g,' gestort umstell '],[/ lauft nicht /g,' gestort umstell '],
 /* Nebensatz mit Verb am Ende: „wenn die Schranke nicht zugeht“ */
 [/ nicht (mehr |richtig |ganz |wieder |sich )*(umlauft|umlaufen|umgeht|umstellt|umstellen lasst|in die endlage (kommt|geht|lauft)) /g,' gestort umstell '],[/ nicht (mehr |richtig |ganz |wieder )*(zugeht|zugehen|zu geht|runtergeht|runter geht|hochgeht|hoch geht|aufgeht|auf geht|schliesst|schliessen|offnet|funktioniert|funktionieren|klappt|geht|gehen|reagiert|tut) /g,' gestort '],
 [/ (d ?wege?|durchrutsch ?wege?s?) /g,' durchrutschweg '],
 [/ (gfma?|gleisfrei ?melde? ?anlage\w*|gleisfrei ?meld\w*) /g,' gleisfreimeld '],[/ achs ?zahler\w* /g,' achszahl gleisfreimeld '],[/ achs ?zahl ?grund ?stell\w* /g,' achszahl grundstell '],[/ gleisstrom ?kreis\w* /g,' gleisstromkreis gleisfreimeld '],
 [/ (rot(e\w*)?|besetzt\w*|belegt\w*) (\w+ ){0,2}(aber|obwohl|trotzdem|doch) (\w+ ){0,4}(frei|leer|nichts|nix|kein zug|keine fahrzeuge|niemand|keiner) (\w+ ){0,2}/g,' besetzt angezeigt frei gleisfreimeld gestort '],
 [/ (zugfolge ?abschnitt\w*|block ?abschnitt\w*) /g,' zugfolgeabschnitt '],[/ (ruck ?block\w*) /g,' ruckblockung '],[/ strecken ?block\w* /g,' streckenblock '],[/ block /g,' streckenblock '],
 [/ (vorzeitig|zu fruh|verfruht) /g,' vorzeitig '],
 [/ (wie schnell|tempo|geschwindigkeit\w*|hochst ?geschwindigkeit\w*|km ?h|kmh|v ?max|stundenkilometer) /g,' geschwindigkeit '],
 [/ (ankundigungstext|wortlaut\w*|was sag\w* (ich|man)|was muss (ich|man) sagen|wie (lautet|lauten|heisst)( der satz| der spruch)?|spruch|formulier\w*|was (spreche|melde) (ich|man)) /g,' wortlaut '],
 [/ (wagen|waggon\w*|waggons|fahrzeug\w*) /g,' fahrzeug '],[/ (leute?n?|mensch\w*|person\w*|jemand|kind\w*|personen) (im|auf|am|in) (dem )?(gleis\w*|bahnkorper) /g,' person gleis gefahr '],
 [/ (brennt|feuer|brand|in flammen|raucht|qualmt) /g,' brand '],[/ (notfall|notruf|gefahr|unfall\w*|not ?halt\w*|mayday) /g,m=>/halt|mayday|ruf/.test(m)?' nothaltauftrag gefahr ':' gefahr '],
 [/ (bleibt liegen|liegen ?geblieben\w*|liegen ?bleib\w*|steht auf freier strecke|bleibt stehen|liegengebliebenen) /g,' liegengeblieben '],
 [/ (vorbei ?gefahren\w*|uberfahren|uberfuhr|vorbei ?gerauscht|fahrt vorbei|vorbeifahrt\w*|vorbei ?fahren) /g,' vorbeifahr '],
 [/ (zuruck )?auf (fahrt|fahrtstellung|grun|gruen) (zu )?(stell\w*|gestellt\w*|geht|gehen|kommt|kommen|schalten|bringen)? ?/g,' fahrtstellung '],[/ (zuruck |wieder )*auf (halt|haltstellung|rot) (zu )?(stell\w*|gestellt\w*|zuruckstell\w*|geht|gehen|kommt|kommen|bringen)? ?/g,m=>/zuruck|wieder/.test(m)?' haltstellung halt zuruck ':' haltstellung halt '],
 [/ nicht (mehr |wieder )*fahrtstellung /g,' nicht fahrtstellung gestort '],[/ nicht (mehr |wieder )*haltstellung /g,' nicht haltstellung gestort '],
 [/ (auffahr\w*|aufgefahren\w*|aufzufahren) /g,' auffahr '],[/ (los ?fahr\w*|ab ?fahr\w*|weg ?fahr\w*) /g,' abfahr '],[/ stromkreis\w* /g,' gleisstromkreis '],[/ (weiter ?fahr\w*) /g,' weiterfahr '],[/ (nochmals?|noch mal|erneut|mehrfach|zweimal|noch einmal) (?=(druck|bedien|geb|anschalt|einschalt|stell))/g,' mehrmals '],[/ (wiederhol\w*|nochmal (sagen|aufsagen)|nachsprechen) /g,' wiederhol '],[/ (um ?stell\w*|um ?gestellt\w*|um ?leg\w*|um ?gelegt|um ?lauf\w*) /g,' umstell '],[/ (stell|stelle|stellt|lege?|legt|stellen|leg) (.{1,40}?) um /g,' umstell $2 '],
 [/ (biet|biete|bietet|biete[ns]) (.{0,40}?)an /g,' anbiet $2'],[/ (an ?biet\w*|an ?geboten\w*|angebot\w*) /g,' anbiet '],
 [/ (nehm|nehme|nimmt|nimm|nehmen) (.{0,40}?)an /g,' annehm $2'],[/ (an ?nehm\w*|an ?genommen\w*|annahme|an ?nimmt) /g,' annehm '],
 [/ (meld|melde|meldet|melden) (.{0,40}?)ab /g,' abmeld $2'],[/ (ab ?meld\w*|ab ?gemeldet\w*) /g,' abmeld '],
 [/ (meld|melde|meldet|melden) (.{0,40}?)zuruck /g,' ruckmeld $2'],[/ (ruck ?meld\w*|zuruck ?meld\w*|zuruck ?gemeldet|ruck ?gemeldet) /g,' ruckmeld '],
 [/ (nimm|nehme|nehmen|nimmt) (.{1,40}?)zuruck /g,' zurucknehm $2 '],[/ (zuruck ?nehm\w*|ruck ?nahm\w*|zuruck ?genommen|zurucknahme) /g,' zurucknehm '],
 [/ (los|lose|lost|losen) (.{1,40}?)nicht (.{0,10}?)auf /g,' $2 auflos gestort '],[/ lost (sich )?nicht auf /g,' auflos gestort '],[/ (los|lose|lost|losen) (.{1,40}?)auf /g,' auflos $2 '],[/ (auf ?los\w*|auf ?gelost\w*) /g,' auflos '],
 [/ (hilfs ?auflos\w*|notauflos\w*) /g,' hilfsauflos auflos '],
 [/ (auf ?heb\w*|auf ?bewahr\w*|lagern|archivier\w*|wegschmeiss\w*|wegwerf\w*) /g,' aufbewahr '],
 [/ (dienst|schicht|arbeits) ?(ubergab\w*|ubernahm\w*|wechsel\w*|ablosung\w*) /g,' arbeitsubergabe '],[/ (ubergabe|ablosung|ablose\w*) /g,' arbeitsubergabe '],
 [/ (zmb|zugmelde ?buch\w*) /g,' zugmeldebuch '],[/ (fsb|fernsprech ?buch\w*|telefonbuch) /g,' fernsprechbuch '],[/ (asb|arbeits ?(und )?storungs ?buch\w*|storungs ?buch\w*) /g,' storungsbuch '],
 [/ (raumungs? ?pruf(?! ?stell)\w*) /g,' raumungsprufung '],[/ (einzel ?raumungs? ?pruf\w*) /g,' einzelraumungsprufung raumungsprufung '],[/ (abschnitts? ?pruf\w*) /g,' abschnittsprufung '],[/ (fahrweg\w* ?pruf\w*|fahrweg\w* (prufen|gepruft)) /g,' fahrwegprufung '],
 [/ (zugnummer\w*|zugnr) /g,' zugnummer '],[/ (fernsprech\w*|telefon\w*|anruf\w*) /g,' fernsprech '],
 [/ (hauptgleis\w*) /g,' hauptgleis '],[/ (gegen ?gleis\w*|falsches gleis|falschen gleis|linkes gleis|linken gleis|falschfahr\w*) /g,' gegengleis '],
 [/ (zug ?stra(ss|s)en?|fahr ?stra(ss|s)en?|fahrweg(e|es|s)?) /g,m=>/zug/.test(m)?' zugstrasse fahrstrasse ':/weg/.test(m)?' fahrweg ':' fahrstrasse '],[/ rangier ?stra(ss|s)en? /g,' rangierstrasse fahrstrasse '],
 [/ (rangier\w*|rangiern|verschub\w*|verschieben|verschiebt) /g,' rangier '],[/ (klein ?wagen\w*) /g,' kleinwagen '],
 [/ (geschoben\w*|schiebt|schieben) /g,' geschoben '],[/ (gezogen\w*|zieht|ziehen) /g,' gezogen '],
 [/ (sperr ?fahrt\w*) /g,' sperrfahrt '],[/ (gleissperr(e|en)) /g,' gleissperre '],[/ (gleis ?sperrung\w*) /g,' gleis sperr '],[/ (ge ?sperrt\w*|sperren|sperre ich|sperrung\w*|dicht ?mach\w*|zumach\w*|(gleis|strecke|abschnitt) zu ?mach\w*) /g,(m,x)=>/ (gleis|strecke|abschnitt) /.test(m)?' '+m.trim().split(' ')[0]+' sperr ':' sperr '],
 [/ (befehle?n?s?|bef|schriftliche\w* auftrag\w*) /g,' befehl '],[/ (grund|grunde) (nr|nummer)? ?(\d+) /g,' grund$3 '],[/ befehl (nr |nummer )?(\d{1,2}) /g,' befehl befehl$2 '],
 [/ (tasten?|knopf|knopfe|button|drucken|druck\w*) /g,' taste '],[/ (melder|lampe|lampchen|leuchten?|lampen) /g,' melder '],
 [/ (aus ?mach\w*|aus ?schalt\w*|losch(e|t|en)?|geloscht|weg ?mach\w*|weg ?bekomm\w*|wieder (aus|weg)|abschalt\w*) /g,' losch '],[/ (leuchtet|brennt|angezeigt\w*|zeigt) /g,' anzeig '],[/ auf zeit /g,' aufzeit '],[/ (kein|keine|keinen|keiner|keinem|nie|niemals|verbot\w*|verboten) /g,' nicht '],
 [/ (zu ?stimm\w*|erlaubnis|genehmig\w*|o ?k ?geben) /g,' zustimm '],[/ (signal ?abhangig\w*) /g,' signalabhangig '],
 [/ (besetzt\w*|belegt\w*|steht (schon )?(was|einer|ein zug|etwas) (drauf|drin|im gleis)) /g,' besetzt '],
 [/ (bf|bahnhof\w*) /g,' bahnhof '],[/ (zmst|zugmelde ?stell\w*) /g,' zugmeldestelle '],
 [/ (schnee\w*|eis|vereist\w*|eiszapfen|winter) /g,m=>' '+(/eis|eiszapfen/.test(m)?'eis':'schnee')+' '],
 [/ (verspatung\w*|verspatet\w*) /g,' verspatung '],[/ (bedien\w*|betatig\w*) /g,' bedien '],[/ (einfahr\w*|reinfahr\w*|rein ?lassen) /g,' einfahr '],[/ (ausfahr\w*|rausfahr\w*|rauslassen) /g,' ausfahr '],
 [/ (ein ?trag\w*|auf ?schreib\w*|schreib\w*|notier\w*|dokumentier\w*|nachweis\w*|nach ?gewiesen\w*|fest ?halten) /g,' eintrag '],
 [/ (stoppen|stopp|an ?halt\w*|an ?zuhalten|angehalten\w*) /g,' anhalt '],
 /* unregelmäßige Verbformen */
 [/ (fest ?gestellt\w*|fest ?stell\w*|fest ?zustellen) /g,' feststell '],[/ (gestellt\w*|stellst|stellt|stelle|stellen|stell) /g,' stell '],[/ (fahrt|fahrst|gefahren|fahren|fahre|fahr) /g,' fahr '],[/ (genommen|nimmt|nehme|nimmst|nehmen) /g,' nehm '],
 [/ (verlass\w*|weggeh\w*|weg ?gehen) /g,' verlass '],[/ (gepruft\w*|prufen|prufe|pruft|pruf|kontrollier\w*|check\w*|nachsehen|nachgucken|schauen) /g,' pruf '],[/ (informier\w*|bescheid (geben|sagen)|benachrichtig\w*|verstandig\w*|sag\w* bescheid) /g,' benachrichtig '],
 [/ (widerruf\w*|widerrufen|zuruckzieh\w*) /g,' widerruf '],[/ (gerissen\w*|reiss\w*|riss) /g,' reiss '],[/ (abgestellt\w*|abstell\w*|abzustellen|stehen ?lassen) /g,' abstell '],[/ (fest ?leg\w*|festgelegt\w*) /g,' festleg '],[/ (angekommen\w*|ankunft|ankomm\w*) /g,' ankomm '],
];
const strip=s=>String(s).replace(/<[^>]+>/g,'');
/* Frageart */
const ART=[
 ['tempo',/ (wie schnell|tempo|geschwindigkeit|km h|kmh|vmax) /],['dauer',/ (wie lange?|wie viel\w* (sekunden|minuten|zeit|stunden|tage|monate|jahre)|wieviel zeit|welche frist|sekunden) /],
 ['wortlaut',/ (wortlaut|was sag\w* (ich|man)|was muss (ich|man) sagen|wie lautet|wie lauten|spruch|was melde (ich|man)) /],
 ['taste',/ (welche\w* (taste\w*|knopf\w*)|tasten) /],['befehl',/ (welche\w* befehl\w*|wofur ist befehl|fur was ist befehl) /],
 ['wer',/ (wer|wem|wessen|von wem) /],['wann',/ (wann|ab wann|wie fruh|fruhestens|spatestens|in welchem fall|in welchen (fallen|storungen|situationen|lagen)|bei welch\w*|anlasse|anlass) /],
 ['wo',/ (wo|wohin|woher|bis wohin|wie weit) /],['warum',/ (warum|wieso|weshalb|wozu|wofur|zweck) /],['zahl',/ (wie ?viele?|anzahl) /],
 ['wie',/ (wie (mach|geh|bedien|stell|funktionier|lauft|verfahr|fuhr|prufe|sperr|nehm|los|lose|widerruf|gebe|melde|biete|bekomm|krieg)\w*|was (muss|soll) (\w+ )?(ich|man|der fdl|der tf|er)|was (tun|mach\w*|tue)|vorgehen|ablauf|schritte|was jetzt|was nun) /],
 ['darf',/^ (darf|durfen|muss|mussen|kann|konnen|ist|sind|gilt|brauch\w*) /],['was',/ (was ist|was sind|was bedeutet|was heisst|definition|erklar\w*|bedeutung) /]];
const HART={tempo:1,dauer:1,wer:1,wortlaut:1,wo:1,taste:1,warum:1,befehl:1};   /* diese Fragearten müssen passen */
const artOf=n=>{for(const[a,re]of ART)if(re.test(n))return a;return'';};
const STOPK=new Set(('der die das den dem des ein eine einer eines einem einen ne nen nem ner und oder ist sind war was wie wo wer wen wem wann warum wieso weshalb wozu wofur welche welcher welches welchen mit von vom zu zum zur im in ins am an auf fur bei es ich du mir mich dir dich man sich bitte mal kannst kann konnen darf durfen muss mussen soll sollen wird werden wurde hat habe hab haben mein meine dein deine ihr unser genau eigentlich gerade jetzt immer beim da dann denn doch ja also als aus uber nach vor so noch auch nur schon mehr sein seine einfach nochmal alles heisst heissen bedeutet bedeutung gibt geben gib sag sage sagen erklar erklare steht stehen mach mache macht machen tun tue tut passiert passieren lang lange viel viele zeit nun los wenn dass dabei dafur davon damit dazu dort hier diese dieser dieses er sie wir ihn ihm mussen brauch brauche brauchen braucht musst darfst gar ganz wirklich schnell kurz sollte konnte wurde sowas etwas irgendwie irgendwas hey hi eh halt bekomm bekomme kriege krieg krieg ich gilt nr nummer fall fallen moglich richtig bis ob').split(' '));
STOPK.delete('halt');STOPK.delete('an');
/* Füllwörter aus Umgangssprache und langen Fragen: zählen nicht als Thema */
'aber obwohl bin wegen is isn isses nix uberhaupt eigentlich davor will willst wollen wollte mochte mochten uns unser unsere unserem weil dass sagt sagen meint meinst ruft alter ey digga folgendes problem schon eben echt vorher betrachte betrachten draussen sehe sieht seh irgendwann ok okay naja'.split(' ').forEach(w=>STOPK.add(w));
const stemk=t=>{if(/\d/.test(t)||t.length<5)return t;return t.replace(/(ungen|ung|enden|ende|ten|te|en|er|es|em|st|e|n|s|t)$/,x=>t.length-x.length>=4?'':x);};
const norm=q=>{let s=nz(String(q).replace(/(\d)\s?km\/h/gi,'$1 kmh')).replace(/ /g,'  ');s=' '+s.trim()+' ';for(const[re,r]of KAN)s=s.replace(re,(...m)=>{const x=typeof r==='function'?r(m[0].replace(/ +/g,' '),String(m[m.length-1])):r.replace(/\$(\d)/g,(_,i)=>m[+i]||'');return ' '+x+' ';}).replace(/ +/g,'  ');return s.replace(/ +/g,' ');};
/* KAN-Muster sind mit einfachen Leerzeichen geschrieben, der Text hat doppelte (damit Nachbarwörter beide treffen) */
KAN.forEach(k=>{k[0]=new RegExp(k[0].source.replace(/ \?/g,'\u0001').replace(/ /g,' +').replace(/\u0001/g,' *'),'g');});
/* Tippfehler: unbekannte Wörter auf das ähnlichste Wort aus Karten und Unterlagen ziehen, bevor Umgangssprache übersetzt wird */
let RAWV=null;const korrC=new Map();
function rawV(){if(RAWV)return RAWV;RAWV=new Map();const add=(s,w)=>nz(strip(s)).split(' ').forEach(x=>{if(x.length>=4&&!/\d/.test(x))RAWV.set(x,(RAWV.get(x)||0)+w);});
  W.forEach(c=>{add(c.t,6);(c.f||[]).forEach(f=>add(f,4));add(c.k,3);(c.p||[]).forEach(p=>add(p,2));});D.forEach(d=>add(d.title+' '+d.text,1));KAN.forEach(k=>k[0].source.replace(/[\\\[\]?+*(){},.]/g,' ').split(/[ |]+/).forEach(x=>{if(x.length>=4)RAWV.set(x,(RAWV.get(x)||0)+2);}));
  'wann warum wieso weshalb welche welcher welches welchen machen gemacht eigentlich nochmal erklaren erklar kannst bitte lange schnell schreiben brauche bedeutet heisst frage fragen beispiel einfacher lernen'.split(' ').forEach(x=>RAWV.set(x,50));return RAWV;}
/* Alltagswörter, die nicht in ein ähnliches Fachwort „verbessert“ werden dürfen */
const ECHT=new Set('angst aufs kopf klo toilette schlafen leite geleitet antwortet klingelt wichtiger baum kuh hund tier auto raucht check checke raff raffe kapier kapiere peil peile verdruckt gedruckt freund mutter essen trinken pause feierabend langweilig nervos aufgeregt stress gestresst traurig krank mude alter digga uberhaupt weiterhin draussen betrachte betrachten folgendes problem verbogen erfunden erfinden erfinder erfand erfindung'.split(' '));
function korrW(w){if(ECHT.has(w))return w;if(korrC.has(w))return korrC.get(w);let r=w;const V=rawV();if(w.length>=4&&!/\d/.test(w)&&!V.has(w)&&!V.has(w.replace(/(en|es|er|em|e|n|s|t|st)$/,''))){const max=w.length>=9?2:w.length>=5?1:(w.length===4?1:0);let bs=0;
    for(const[v,c]of V){if(Math.abs(v.length-w.length)>max)continue;if(v[0]!==w[0]&&v[1]!==w[0]&&w.length<7)continue;const d=dist(w,v,max);if(d<=max){const s=(3-d)*10+Math.log(c+1)-(v[0]!==w[0]?3:0);if(c>=3&&s>bs){bs=s;r=v;}}}}korrC.set(w,r);return r;}
const korr=q=>nz(q).trim().split(' ').map(korrW).join(' ');
/* Tasten- und Zählwerk-Abkürzungen (ErsGT, FHT, WHZ …) stehen für ihren langen Namen: beide Schreibweisen treffen sich */
let ABKM=null;const abk=()=>{if(ABKM)return ABKM;if(typeof TAS==='undefined'||!TAS.length)return new Map();ABKM=new Map();TAS.forEach(t=>{if(/^[A-ZÄÖÜ][A-Za-zäöüÄÖÜ]*[TZ]$/.test(t.a)&&t.a.length>=3&&t.n){const k=nz(t.a).trim();if(!ABKM.has(k))ABKM.set(k,t.n);else if(ABKM.get(k)!==t.n)ABKM.set(k,'');}});return ABKM;};
function kt(q){const out=[],add=t=>{if(!t||STOPK.has(t)||(t.length<2&&!/\d/.test(t)))return;const s=stemk(t);if(!out.includes(s))out.push(s);};
  norm(q).trim().split(' ').forEach(t=>{add(t);const l=abk().get(t);if(l)norm(l).trim().split(' ').forEach(add);});return out;}

/* ---------- Verzeichnis der Antwort-Karten ---------- */
let IDX=null;
function build(){if(IDX)return IDX;const df=new Map(),C=[];
  for(const c of W){const ph=[c.t,...(c.f||[])].map(f=>({n:nz(f),T:kt(f),a:artOf(nz(f))})).filter(p=>p.T.length);
    const bag=new Set(ph.flatMap(p=>p.T));const body=new Set(kt([c.k,...(c.p||[]),c.w||''].join(' ').replace(/<[^>]+>/g,' ')));
    const tn=nz(c.t);bag.forEach(t=>df.set(t,(df.get(t)||0)+1));C.push({c,ph,bag,body,txt:strip([c.k,...(c.p||[]),c.w||''].join(' ')),ntxt:nz(strip([c.k,...(c.p||[])].join(' . '))),kette:/→/.test(c.k)?new Set(kt(strip(c.k))):null,sp:spezOf(tn+(/^e-(rang|sperr|ab)/.test(c.id)?' rangier ':/^d-selbstblock/.test(c.id)?' selbstblock ':/^d-zb65/.test(c.id)?' zentralblock ':'')),q8:/^408/.test((c.s||[])[0]||'')});}
  const voc=new Map();C.forEach(x=>{x.bag.forEach(t=>voc.set(t,(voc.get(t)||0)+3));x.body.forEach(t=>voc.set(t,(voc.get(t)||0)+1));});
  const N=Math.max(1,C.length);IDX={C,df,voc,idf:t=>Math.log(1+N/(1+(df.get(t)||0))),byId:new Map(W.map(c=>[c.id,c]))};return IDX;}
/* Tippfehler: Abstand mit vertauschten Buchstaben (Damerau) */
function dist(a,b,max){if(Math.abs(a.length-b.length)>max)return 9;let pp=null,p=[...Array(b.length+1).keys()];
  for(let i=1;i<=a.length;i++){const c=[i];let mn=i;for(let j=1;j<=b.length;j++){let v=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,pp[j-2]+1);c[j]=v;if(v<mn)mn=v;}
    if(mn>max)return 9;pp=p;p=c;}return p[b.length];}
/* Wie ähnlich ist ein Fragewort den Wörtern der Karten? → Map Wort → 0…1 */
const simCache=new Map();
function sims(t){if(simCache.has(t))return simCache.get(t);const I=build(),m=new Map();
  if(I.voc.has(t))m.set(t,1);
  if(t.length>=4&&!/\d/.test(t)){const max=t.length>=9?2:1;for(const v of I.voc.keys()){if(v===t||/\d/.test(v))continue;
      if(v.length>=4&&(v.startsWith(t)||t.startsWith(v))){m.set(v,Math.max(.62,Math.min(v.length,t.length)/Math.max(v.length,t.length)));continue;}
      if(t.length>=5&&v.length>=5&&(v.endsWith(t)||t.endsWith(v)||(t.length>=6&&v.includes(t))||(v.length>=6&&t.includes(v)))){m.set(v,.55);continue;}
      if(!I.voc.has(t)&&v.length>=4&&(v[0]===t[0]||t.length>=7)){const d=dist(t,v,max);if(d<=max)m.set(v,d===1?.86:.72);}}}
  simCache.set(t,m);return m;}
/* Spezialgebiete: Karten, deren Titel so ein Wort trägt, treten zurück, wenn die Frage es nicht nennt */
const SPEZ=[/selbstblock|sb ?60/,/zentralblock|zb ?65/,/relaisblock/,/tragerfrequenz/,/berlin|hamburg/,/etcs/,/lzb/,/riegel|signaldraht|mechanisch/,/bahnhofsblock/,/rangier|ww |weichenwarter|ablauf|abstoss/,/sperrfahrt/,/kleinwagen/,/gegengleis/,/schiebelok|nachschieb/,/bahnubergang| bue? |schranke/,/grund (nr )?\d/];
const spezOf=s=>SPEZ.map(re=>re.test(s));
const bestIn=(m,set)=>{let b=0;for(const[v,s]of m)if(s>b&&set.has(v))b=s;return b;};

/* ---------- Suchen ---------- */
/* Der Fragende ist Fahrdienstleiter – „fdl“ und „zug“ unterscheiden kaum, „nicht“ zählt fest */
const LEICHT={nachh:.3,bevor:.5,reihenfolg:.3,nehm:.45,warten:.6,bleib:.8,fdl:.25,jedem:.8,jede:.8,jed:.8,beach:.4,dran:.3,drin:.3,spurplan:.4,genau:.3,trotzd:.4,zug:1.4,nich:1.6,bekomm:.6,lass:.6,fahr:1.6,richt:1.5,mitein:.5};
/* Was genau gefragt ist, über die Frageart hinaus:
   bed   = Voraussetzung („was muss ich prüfen, bevor …“, „darf ich …, wenn …“)
   folge = Reihenfolge („was kommt zuerst“, „in welcher Reihenfolge“)
   multi = mehrere Teilfragen in einem Satz („welcher Befehl, welcher Merkhinweis, welche Sperre“) */
function fxOf(n){const qw=(n.match(/ (welche[rnms]?|wann|wer|wem|warum|wieso|wie (schnell|lange?|viele?|mache|bediene|raume|lose|stelle|lautet)|was (muss|mache|tue|mach|gilt|passiert)) /g)||[]).length;
  return{bed:/ (bevor|voraussetzung\w*|bedingung\w*|unter welchen|was muss (\w+ ){0,4}(vorliegen|erfullt|gegeben|feststehen)) /.test(n)||/^ (darf|kann|muss|durfen) (ich|man|der \w+|die \w+) .* (wenn|obwohl|solange) /.test(n),
    folge:/ (in welcher reihenfolge|reihenfolge?|zuerst|zurst|als erstes|erst \w+ (oder|und) dann|erst (\w+ ){1,4}oder (erst )?\w+|vorher oder nachher|davor oder danach|was kommt (danach|dann|als nachstes)) /.test(n),
    multi:qw>=2&&/ (und|,|oder) /.test(n.replace(/[,]/g,' , '))};}
const BEDT=/^(wann (darf|kann|dürfen)|unter welchen)|bedingung|voraussetzung|vorliegen|\berst\b|was muss .*(prüfen|feststellen)/i,FOLGET=/ablauf|reihenfolge|komplett|kette|→/i;
function find(T,art,ctxT,ctxC,fx){const I=build();if(!I.C.length||!T.length)return[];fx=fx||{};if(fx.multi&&HART[art])art='';
  const all=T.map(t=>({t,w:1})).concat((ctxT||[]).filter(t=>!T.includes(t)).map(t=>({t,w:(n=>n>=3?.4:n>=1&&(ctxT||[]).length>=4?.55:.75)(T.filter(t=>t!=='nich').length)})));
  /* Wörter, die es in keiner Karte gibt und die keinem Kartenwort ähneln, verwässern nur: wenig Gewicht */
  const Q=all.map(q=>({m:sims(q.t),w:q.w*(LEICHT[q.t]||Math.min(6,I.voc.has(q.t)||!/^[a-z]+$/.test(q.t)?I.idf(q.t):sims(q.t).size?3.6:1.1))}));const sw=Q.reduce((a,q)=>a+q.w,0);const neg=T.includes('nich'),sq0=spezOf(' '+T.join(' ')+' '+(ctxT||[]).join(' ')+' '),regel=/^(wann|wer|darf|befehl|wortlaut)$/.test(art),hand=/^(wie|taste)$/.test(art);
  /* „wenn ich nicht hinsehen kann“: Karten, in denen genau dieses Wort verneint vorkommt („Kannst du nicht selbst hinsehen …“) */
  const negO=neg?T.filter(t=>t!=='nich'&&t.length>=4&&/^[a-z]+$/.test(t)):[],negRe=negO.length?new RegExp(' (nicht|kein\\w*)( \\w+){0,3} ('+negO.join('|')+')\\w*| ('+negO.join('|')+')\\w*( \\w+){0,2} (nicht|kein\\w*) '):null;
  const res=[];for(const x of I.C){let hit=0;const inBag=Q.map(q=>{const s=bestIn(q.m,x.bag);hit+=s;return s;});const inBody=Q.map((q,i)=>Math.max(inBag[i],.7*bestIn(q.m,x.body)));
    const covB=Q.reduce((a,q,i)=>a+q.w*inBody[i],0)/sw;if(covB<.3)continue;
    let bp=0,bpA=false,bt=0;for(const p of x.ph){let cq=0,cp=0,pw=0;const S=new Set(p.T);for(const q of Q)cq+=q.w*bestIn(q.m,S);cq/=sw;const pn=S.has('nich');
      for(const t of p.T){const w=LEICHT[t]||Math.min(6,I.idf(t));pw+=w;let b=0;for(const q of Q){const s=q.m.get(t)||0;if(s>b)b=s;}cp+=w*b;}cp/=pw;
      let s=Math.pow(cq,.62)*Math.pow(cp,.38);if(pn!==neg)s-=neg?.15:.1;if(art&&p.a===art)s+=.09;else if(art&&p.a&&art!==p.a)s-=.04;if(art&&p.a===art);else if(art&&p.a&&HART[art]&&p.a!==art)s-=.07;if(p===x.ph[0])bt=s;if(s>bp){bp=s;bpA=p.a===art;}}
    let s=.66*bp+.34*covB+.05*bt;if(art!=='wortlaut'&&/wortlaut/i.test(x.c.t)&&!T.includes('wortlau'))s-=.06;const arts=new Set(x.ph.map(p=>p.a));
    if(art&&HART[art]){if(arts.has(art))s+=.03;else s-=ctxC?.2:.09;}if(bpA)s+=.06;if(x.sp.some((v,i)=>v&&!sq0[i]))s-=.11;
    /* Frage nach Dauer, Tempo, Wortlaut: die Karte muss eine Zeit, eine Geschwindigkeit bzw. einen festen Satz enthalten */
    if(/^(dauer|tempo|wortlaut)$/.test(art)&&BEWEIS[art])s+=BEWEIS[art].test(x.txt)?.04:-.04;
    /* „wann …?“: eine Karte ohne jede Bedingung (wenn, bevor, sobald …) beantwortet das nicht */
    if(art==='wann'&&!BEWEIS.wann.test(x.txt))s-=.05;
    /* „warum …?“: Karten, die einen Zweck nennen (damit, dient, Zweck, schützt …), gehen vor */
    if(art==='warum')s+=/\b(damit|dient|Zweck|schützt|sicher(n|stellen)|verhinder\w*|sonst|weil|deshalb|darum)\b/.test(x.txt)?.03:-.03;if(regel&&x.q8||hand&&!x.q8)s+=.02;if(art==='wortlaut'&&x.c.w)s+=.05;
    if(ctxC&&ctxC!==x.c&&(ctxC.s||[])[0]&&(x.c.s||[]).some(r=>r.split('|')[0]===ctxC.s[0].split('|')[0]))s+=.05;
    /* Wortlaut-Karten beantworten nicht „wann“, „wer“, „warum“ oder „darf ich“ */
    if(/^(wann|wer|warum|darf|dauer|tempo|zahl|wo)$/.test(art)&&x.ph[0].a==='wortlaut'&&!arts.has(art))s-=.1;
    /* seltene Wörter im Titel, nach denen nicht gefragt ist („Zs 1“ in „Was hat Zs 1 mit … zu tun?“): die Karte handelt von etwas anderem */
    if(ctxT&&ctxT.length){let ex=0;for(const t of x.ph[0].T){if(I.idf(t)>=3&&!Q.some(q=>(q.m.get(t)||0)>=.8))ex++;}s-=Math.min(.06,.02*ex);}
    if(negRe&&negRe.test(x.ntxt))s+=.09;    if(fx.bed&&BEDT.test(x.c.t))s+=.1;if(fx.folge&&(FOLGET.test(x.c.t)||FOLGET.test(x.c.k)))s+=.08;
    /* Reihenfolge-Frage und eine Karte, deren Kern die Kette „A → B → C“ ist, in der mindestens zwei der gefragten Schritte stehen */
    if(fx.folge&&x.kette){const n=T.filter(t=>t!=='reihenfolg'&&bestIn(sims(t),x.kette)>=.8).length;if(n>=2)s+=.2*n;}
    if(fx.folge&&!x.kette&&!/\b(erst|zuerst|danach|dann|bevor|nachdem|vorher|anschließend|Reihenfolge)\b|→/.test(x.txt))s-=.05;if(fx.multi&&/^z-/.test(x.c.id))s+=.06;
    res.push({c:x.c,s,cov:covB,ph:bp});}
  return res.sort((a,b)=>b.s-a.s);}

/* ---------- 2. Erinnern: bezieht sich die Frage auf das Thema davor? ---------- */
const PRON=/ (das|dies|diese|dieser|dieses|es|da|dabei|dafur|davon|damit|dazu|dort|ihn|ihm|sie|er|denen|deren|hierbei|hierfur) /;
function isFollow(n,T,raw){if(!ctx.topicT||!ctx.topicT.length)return false;
  if(/^ (und|aber|oder|ok und|okay und|also|auch|dann) /.test(n)&&T.length<=4)return true;
  /* „was ist, wenn er das nicht bestätigt?“, „warum muss ich danach …“: knüpft an das Thema davor an */
  if(/^ (was ist|was passiert|was mache ich|was mach ich|was dann|und was) ?,? wenn /.test(n)&&T.length<=4&&PRON.test(n))return true;
  if(/ (danach|nachher|davor|vorher|anschliessend|dabei|dazu|dafur) /.test(n)&&T.filter(t=>t!=='nachher').length<=3)return true;
  if(T.length<=2&&PRON.test(n)&&!/ (was ist das|was bedeutet das) [a-z]/.test(n))return true;
  /* „welche Taste?“, „und welcher Befehl?“: nur nach einem Teil des Themas davor gefragt */
  if(T.length&&T.every(t=>ASPW.has(t)))return true;
  return T.length===0&&/ (wer|wann|wie|wo|warum|welche\w*|wie lange|wie schnell|muss|darf) /.test(n);}
const ASPW=new Set(['taste','tast','befehl','sperr','sperre','merkhinwei','merkhinweis','nachh','wortlau','eintrag','zahlwerk','melder','meld']);
function remember(T,c,q){if(T&&T.length){ctx.topicT=T.slice(0,7);ctx.topicC=c||null;ctx.topicQ=q;ctx.topicArt=artOf(nz(q));if(c){(ctx.hist=ctx.hist||[]).push({q,t:c.t});if(ctx.hist.length>30)ctx.hist.shift();}}}
function look(raw){const kr=korr(raw),n=nz(kr),T=kt(kr);let art=artOf(n);if(art==='wortlaut'&&T.length>1&&T.includes('wortlau'))T.splice(T.indexOf('wortlau'),1);const fol=isFollow(n,T,raw);const fx=fxOf(n);
  let R=find(T,art,null,null,fx),mode='solo';
  /* „Was muss ICH machen?“: Gefragt ist der Fahrdienstleiter, nicht der Tf */
  if(/ (ich|fdl) /.test(n)&&!/ (als tf|der tf (mach|tun|muss)\w*) /.test(n)){R.forEach(r=>{if(/(macht|muss|tut|darf) der (Tf|Ww|Rb)\b/.test(r.c.t))r.s-=.14;});R.sort((a,b)=>b.s-a.s);}
  if(fol){const newT=T.every(t=>ASPW.has(t))&&HART[art]?[]:T,old=ctx.topicT.filter(t=>!/^(geschwindigkeit|wortlaut|taste)$/.test(t)||!art);if(!art&&ctx.topicArt&&HART[ctx.topicArt])art=ctx.topicArt;
    /* dieselbe Karte nur noch einmal, wenn das Neue dort in den Punkten steht („und wenn sie geschoben wird?“) */
    const I=build(),tc=ctx.topicC&&I.C.find(x=>x.c===ctx.topicC),inBody=tc&&newT.length&&newT.filter(t=>Math.max(bestIn(sims(t),tc.body),bestIn(sims(t),tc.bag))>=.7).length>=newT.length/2;
    if(old.some(t=>TAS.some(x=>nz(x.a).trim()===t))&&!old.includes('taste'))old.push('taste');
    if(!newT.length&&art==='dauer'&&old.includes('taste')&&I.byId.has('f-bed-5sek'))return{R:[{c:I.byId.get('f-bed-5sek'),s:.95}],T:old,art,mode:'folge',n,neu:[]};
    /* Rückfrage nach einem Teil des Themas („und welche Sperre?“, „und wann ist sie wieder in Ordnung?“): steht er in der Karte davon, genau diesen Punkt zeigen */
    if(tc){const A=gefragt(raw);if(A.length===1){const P=[ctx.topicC.k,...(ctx.topicC.p||[])],PA=P.filter(p=>A[0][2].test(strip(p))),p=PA[0];
      /* nur, wenn genau ein Punkt das Gefragte enthält – sonst ist unklar, welcher gemeint ist */
      if(PA.length===1){const S=new Set(kt(strip(p))),nt=newT.filter(t=>!ASPW.has(t)&&t!=='nich');if(nt.every(t=>bestIn(sims(t),S)>=.8))return{R:[{c:ctx.topicC,s:.95}],T:old,art,mode:'folge',n,neu:[],punkt:p};}}}
    if(!newT.length&&HART[art]&&tc&&BEWEIS[art]){const p=[...(ctx.topicC.p||[])].find(p=>BEWEIS[art].test(strip(p)));if(p)return{R:[{c:ctx.topicC,s:.95}],T:old,art,mode:'folge',n,neu:[],punkt:p};}
    let R2=newT.length?find(newT,art,old,ctx.topicC,fx):find(old.length?old:ctx.topicT,art,[],ctx.topicC,fx);if(!inBody&&newT.length)R2=R2.filter(r=>r.c!==ctx.topicC);else if(inBody)R2.forEach(r=>{if(r.c===ctx.topicC)r.s+=.12;});R2.sort((a,b)=>b.s-a.s);
    /* das Neue der Rückfrage („… muss ich das eintragen?“) muss in der Antwort-Karte vorkommen, sonst ist es nur wieder das alte Thema */
    {const nt=newT.filter(t=>t!=='nich'),hat=r=>{const x=I.C.find(y=>y.c===r.c);return nt.filter(t=>Math.max(bestIn(sims(t),x.body),bestIn(sims(t),x.bag))>=.8).length>=Math.ceil(nt.length/2);};
      if(nt.length&&R2.length&&!hat(R2[0])){const i=R2.slice(0,8).findIndex(hat);if(i>0&&R2[i].s>=R2[0].s-.15)R2.unshift(R2.splice(i,1)[0]);}}
    if(R2.length&&!(R.length&&!PRON.test(n)&&(R[0].s>=.93&&T.length>=3||R[0].s>=1.02&&T.length>=2))){R=R2;mode='folge';return{R,T:[...new Set([...newT,...old])],art,mode,n,neu:newT};}}
  return{R,T,art,mode,n};}

/* ---------- 3. Antworten ---------- */
const refCache=new Map();
function docsOf(s){if(refCache.has(s))return refCache.get(s);const i=s.indexOf('|'),m=s.slice(0,i),x=s.slice(i+1);let r=[];
  if(/^408\./.test(m))r=D.filter(d=>d.type==='abs'&&d.ref.r==='Ril '+m&&d.ref.s==='Abschnitt '+x);
  else if(/^Ril /.test(m))r=D.filter(d=>d.type==='abs'&&d.ref.r===m&&d.ref.s===x);
  else if(m==='Begriff')r=D.filter(d=>d.type==='beg'&&d.title===x);
  else if(/^301/.test(m))r=D.filter(d=>d.type==='r301'&&d.ref.r==='Ril '+m&&(d.title===x.replace(/^\d+\s*/,'')||d.title===x));
  else if(/^Tasten/.test(m)){const t=TAS.find(t=>t.a===x);if(t)r=[{type:'tas',title:t.n,text:t.line,ref:{r:'Tasten-Tabelle',s:'Unterricht',d:'tasten',p:t.p},head:'Tasten-Tabelle · '+t.a}];}
  else if(/^Stelltisch/.test(m))r=[{type:'kl',title:'Stelltisch Kleinstadt',text:'',ref:{r:'Stelltisch Kleinstadt',s:'Plan',d:'kleinstadt',p:1},head:'Stelltisch-Plan Kleinstadt'}];
  refCache.set(s,r);return r;}
const sq=s=>s.replace(/[\s\-*­]+/g,'');
/* Auszug: der wörtliche Beleg steht markiert oben, darunter der ganze Abschnitt */
function part(d,bel){const B=(bel||[]).filter(b=>sq(d.text).includes(sq(b)));
  return`<div class="sh">${esc(d.head)}</div>`+B.map(b=>`<div class="wl"><mark>${esc(b)}</mark></div>`).join('')+(d.text?`<div class="wl${d.text.length>420?' clip':''}">${esc(d.text)}</div>${d.text.length>420?'<button class="wlmore">Ganzen Wortlaut zeigen</button>':''}`:'')+`<div>${fsChip(d.ref)}</div>`;}
/* Zusammenhang: Signale und Tasten, die in der Antwort vorkommen, als kleine Kacheln zum Weiterfragen */
function netz(c,q){const txt=(c.t+' '+c.k+' '+(c.p||[]).join(' ')).replace(/<[^>]+>/g,'');const out=[],seen=new Set();
  for(const s of findSigs(txt)){if(out.length>=2||s.ms)continue;if(seen.has(s.n))continue;seen.add(s.n);out.push(`<figure data-q="Was bedeutet ${esc(s.n)}?"><img src="${SIGP}${sigVars(s)[0].d}.png" alt="${esc(s.n)}"><b>${esc(s.n)}</b></figure>`);}
  const tas=[];for(const t of TAS){if(t.melder||tas.length>=3||seen.has(t.a))continue;if(new RegExp('(^|[^\\p{L}])('+t.a.replace(/[.*+?^${}()|[\]\\/]/g,'\\$&')+'|'+t.n.replace(/[.*+?^${}()|[\]\\/]/g,'\\$&')+')(?![\\p{L}])','u').test(txt)){seen.add(t.a);tas.push(`<button class="ent" data-ask="Was macht die ${esc(t.a)}?">${esc(t.a)}</button>`);}}
  const am=[];for(const[re,n,f]of[[/Zugmeldebuch/,'Zugmeldebuch','Was ist das Zugmeldebuch?'],[/Fernsprechbuch/,'Fernsprechbuch','Was ist ein Fernsprechbuch?'],[/Arbeits- und Störungsbuch/,'Arbeits- und Störungsbuch','Was ist das Arbeits- und Störungsbuch?'],[/Merkhinweis/,'Merkhinweis','Was ist ein Merkhinweis?'],[/Befehl (\d+)/,'',''] ]){const m=txt.match(re);if(!m)continue;const nm=n||'Befehl '+m[1];if(nz(q).includes(nz(nm).trim()))continue;am.push(`<button class="ent" data-ask="${esc(f||nm)}">${esc(nm)}</button>`);}
  return(out.length?`<div class="sigimg kl">${out.join('')}</div>`:'')+(tas.length+am.length?`<p class="netz">Hängt zusammen mit: ${[...tas,...am].slice(0,4).join(' · ')}</p>`:'');}
const rich=s=>esc(s).replace(/&lt;(\/?b)&gt;/g,'<$1>');
function cardHtml(c,q,opt={}){if(opt.punkt){const p=opt.punkt;c={...c,k:p,p:[c.k,...(c.p||[]).filter(x=>x!==p)]};}const docs=[...new Set((c.s||[]).flatMap(docsOf))].slice(0,6);
  return(opt.intro?`<p>${opt.intro}</p>`:'')+`<h4>${esc(c.t)}</h4>`+(opt.einfach&&einfach(c.id)?`<p class="kurz">${rich(einfach(c.id))}</p><div class="lbl">Das zählt in der Prüfung</div>`:'')+`<p class="kurz">${rich(c.k)}</p>`+(c.z&&window.planBild?window.planBild(c.z):'')+(c.w?`<div class="lbl">Wortlaut</div><div class="wl satz">${esc(c.w)}</div>`:'')+
    ((c.p||[]).length?`<ul class="ex">${c.p.map(x=>`<li>${linkify(rich(x),[nz(c.t).trim()],1)}</li>`).join('')}</ul>`:'')+(opt.dazu||'')+netz(c,q)+
    srcBtn(docs.map(d=>part(d,c.b)),docs.every(d=>isRil(d.ref))?(docs.length>1?docs.length+' Auszüge aus den Richtlinien':'Auszug aus der Richtlinie'):'Wo das steht');}
/* Zusatz-Karten aus einem eigenen Bereich, kommen erst zur Laufzeit dazu (nie Teil der App-Dateien).
   r = Muster auf der vereinfachten Frage: trifft eins, antwortet genau diese Karte. z = welches Planstück gezeigt wird (window.planBild). */
let ZK=[];
window.KL_DAZU=L=>{const da=new Set(W.map(c=>c.id));L=L.filter(c=>!da.has(c.id));if(!L.length)return 0;W.push(...L.filter(c=>!c.nur)); /* nur = antwortet allein auf ihr Muster, nicht über die Suche */ZK=ZK.concat(L.filter(c=>c.r).map(c=>({c,r:c.r.map(x=>new RegExp(x))})));IDX=null;simCache.clear();refCache.clear();RAWV=null;korrC.clear();build();return L.length;};
const fest=n=>{const k=n.trim().split(' ').length<=22&&ZK.find(k=>k.r.some(x=>x.test(n)));return k?k.c:null;};
function setLast(c){const d=docsOf((c.s||[])[0]||'')[0];const pl=[c.k,...(c.p||[])].map(s=>s.replace(/<[^>]+>/g,''));
  ctx.last={kind:'doc',karte:c.id,thema:c.id,d,ref:d?d.ref:null,name:c.t,x:pl.join('\n'),ov:pl};ctx.more=null;}
/* Anknüpfen wie im Gespräch – nicht jedes Mal, nie zweimal dasselbe */
let lastLead='';const lead=a=>{if(Math.random()<.45)return'';const L=a.filter(x=>x!==lastLead);lastLead=pick(L.length?L:a);return lastLead;};
/* Teilfragen: wonach genau gefragt ist (Taste, Befehl, Merkhinweis, Sperre, Tempo, Dauer, Wortlaut, Eintrag) und woran man die Antwort darauf erkennt */
const ASP=[['Taste',/ (welche\w* |mit welche\w* |die )?(taste\w*|knopf\w*)\b| womit (bediene|schalte|losche|stelle|lose)/,/\b[A-Z][A-Za-z]*T\b|[Tt]aste/],
 ['Befehl',/ welche\w* befehl| befehl\w* (brauch|bekomm|krieg|gibt|geb|muss)| was fur (einen )?befehl/,/Befehle? \d/],
 ['Merkhinweis',/ merkhinwei\w*/,/Merkhinweis|„(AP|RP|BUE|ARB|BEF|BGL|KL|NLF|LUE|LF|!)“/],
 ['Sperre',/ welche\w* sperre| sperre (nr|nummer|bring|kommt)| und sperre /,/Sperre Nr/],
 ['Geschwindigkeit',/ (wie schnell|geschwindigkeit|km ?h)/,/km\/h/],
 ['Dauer',/ (wie lange?|wie viele? (sekunden|minuten))/,/Sekunden|Minuten/],
 ['Wortlaut',/ (wortlaut|wie lautet|was sag\w* (ich|man))/,/„[^“]{6,}“/],
 ['Eintrag',/ (eintrag\w*|eintrag|nachweis\w*|aufschreib\w*|wo (trag|schreib)\w*)/,/Zugmeldebuch|Fernsprechbuch|Störungsbuch|nachweis|einträgst|eintragen/i],
 ['Ende',/ (wieder (in ordnung|ordnungsgemass|normal)|bis wann|wann (ist|endet|hort) (das|die|der|sie|es) (\w+ )?(auf|vorbei|wieder|beendet|zu ende))/,/wieder als ordnungsgemäß|wirkt die Anlage wieder|wieder ordnungsgemäß|^Ende|Ende:|bis eine Fachkraft|durchfahren worden|Beseitigung/i]];
const gefragt=q=>{const n=nz(q);return ASP.filter(a=>a[1].test(n));};
/* Punkte, die das Gefragte beantworten, nach vorn; fehlt etwas Gefragtes ganz, die passende Nachbarkarte dazu */
function teilAntwort(c,L,q){const A=gefragt(q);
  /* Frage nach der Reihenfolge: der Punkt, der die Reihenfolge der genannten Dinge nennt, kommt nach vorn */
  if(!A.length&&fxOf(norm(q)).folge&&L&&L.T&&(c.p||[]).length){const T=L.T.filter(t=>t!=='reihenfolg'),hat=p=>{const S=new Set(kt(strip(p)));return T.filter(t=>bestIn(sims(t),S)>=.8).length;};
    const P=c.p;let i=-1,b=0;P.forEach((p,j)=>{if(!/im Anschluss|zuerst|danach|vorher|erst |→|bevor|nachdem/.test(strip(p)))return;const h=hat(p);if(h>b){b=h;i=j;}});
    if(i>0&&!/→/.test(strip(c.k)))return{c:{...c,p:[P[i],...P.filter((_,j)=>j!==i)]},dazu:''};}
  if(!A.length)return{c,dazu:''};const P=c.p||[],has=(re,s)=>re.test(strip(s));
  const vorn=P.filter(p=>A.some(a=>has(a[2],p))),rest=P.filter(p=>!vorn.includes(p));const c2=vorn.length?{...c,p:[...vorn,...rest]}:c;
  const fehlt=A.filter(a=>!has(a[2],c.k)&&!has(a[2],c.t)&&!P.some(p=>has(a[2],p))&&!(c.w&&a[0]==='Wortlaut'));if(!fehlt.length||!L||!L.R)return{c:c2,dazu:''};
  const I=build(),T=L.T||[];const extra=[];for(const a of fehlt){const r=L.R.slice(1,12).find(r=>r.c!==c&&!extra.some(e=>e.c===r.c)&&r.s>=.5&&T.filter(t=>bestIn(sims(t),I.C.find(x=>x.c===r.c).bag)>=.8).length>=Math.max(Math.min(2,T.length),Math.ceil(.5*T.length))
    /* der Punkt mit dem Gefragten muss selbst vom Thema handeln (ein Wort der Frage im Punkt oder im Titel) */
    &&[r.c.k,...(r.c.p||[])].some(p=>has(a[2],p)&&(S=>T.some(t=>t.length>=4&&bestIn(sims(t),S)>=.8))(new Set(kt(strip(p+' '+r.c.t))))));if(r)extra.push({a,c:r.c});}
  if(!extra.length)return{c:c2,dazu:''};
  const kern=x=>{const s=[x.k,...(x.p||[])].find(s=>extra.some(e=>e.c===x&&has(e.a[2],s)))||x.k;return rich(s);};
  return{c:c2,dazu:extra.map(e=>`<div class="lbl">Zur Frage nach ${e.a[0]==='Eintrag'?'dem Eintrag':e.a[0]==='Dauer'?'der Dauer':e.a[0]==='Geschwindigkeit'?'der Geschwindigkeit':e.a[0]==='Taste'||e.a[0]==='Sperre'?'der '+e.a[0]:'dem '+e.a[0]}</div><div class="rows"><button class="rw" data-ask="${esc(e.c.t)}" data-karte="${esc(e.c.id)}"><b>${esc(e.c.t)}</b><span>${kern(e.c)}</span></button></div>`).join('')};}
function cardSay(c,L,q,others,sure){setLast(c);
  let intro='';if(L.mode==='folge')intro=lead(['Genau, dazu gehört:','Gute Anschlussfrage.','Bleiben wir dabei:','Dazu:'])||'';
  if(!sure)intro=pick(['Ich glaube, du meinst das hier:','Wenn ich dich richtig verstehe, geht es darum:','Am besten passt das:']);
  let punkt=L.punkt||null;if(!punkt&&L.mode==='folge'&&c===ctx.topicC&&L.neu&&L.neu.length){let b=0;(c.p||[]).forEach(p=>{const S=new Set(kt(strip(p)));const h=L.neu.filter(t=>bestIn(sims(t),S)>=.6).length+(BEWEIS[L.art]&&BEWEIS[L.art].test(p)?.5:0);if(h>b){b=h;punkt=p;}});}
  const alt=!sure&&others.length?`<div class="lbl">Oder meintest du</div><div class="rows">${others.map(o=>`<button class="rw" data-ask="${esc((o.c.f||[])[0]||o.c.t)}" data-karte="${esc(o.c.id)}"><b>${esc(o.c.t)}</b></button>`).join('')}</div>`:'';
  /* zweite Karte, die fast genauso gut passt, gleich mit zeigen – oft meint die Frage beides */
  const zwei=sure&&others.length?others.filter(o=>o.s>.72&&o.s>(L.R?L.R[0].s:1)-.09).slice(0,2):[];
  const dazu=zwei.length?`<div class="lbl">Passt auch dazu</div><div class="rows">${zwei.map(o=>`<button class="rw" data-ask="${esc(o.c.t)}" data-karte="${esc(o.c.id)}"><b>${esc(o.c.t)}</b><span>${rich(o.c.k)}</span></button>`).join('')}</div>`:'';
  remember(L.T,c,q);
  const ei=L.einfach||EINF.an,ch=[ei&&einfach(c.id)?'':'Einfacher erklärt','Zusammenhang zeigen',...(c.v||[]).filter(v=>{const r=find(kt(korr(v)),artOf(nz(v)))[0];return r&&r.s>=KLAR&&r.c!==c;}).slice(0,2),'Frag mich dazu ab'].filter(Boolean);
  const ta=punkt?{c,dazu:''}:teilAntwort(c,L,q);
  return botSay(cardHtml(ta.c,q,{intro,punkt,dazu:ta.dazu+dazu,einfach:ei})+alt,{mood:sure?'happy':'unsure',chips:ch,raw:1});}

/* Passender Satz aus der Richtlinie, wenn es keine Karte gibt: Abschnitte in Absätze zerlegt, Frageart zählt mit */
let CH=null;
function chunks(){if(CH)return CH;CH=[];D.forEach(d=>{if(d.type==='tas'||/408\.(2321|2411|0101A01|4801A01|0051)/.test(d.ref.r))return;
    const P=d.text.split(/(?=\(\d{1,2}\)\s)|(?<=[.:;,])\s+(?=[a-h]\)\s)/).map(s=>s.trim()).filter(s=>s.length>30);P.forEach(x=>CH.push({d,x,S:null}));});
  CH.forEach(c=>{c.S=new Set(kt(c.x.slice(0,900)));c.H=new Set(kt(c.d.title+' '+(c.d.kw||'')));});
  CH.df=new Map();CH.forEach(c=>new Set([...c.S,...c.H]).forEach(t=>CH.df.set(t,(CH.df.get(t)||0)+1)));return CH;}
const BEWEIS={tempo:/\d+\s*km\/h/,dauer:/\d+\s*(Sekunden|Minuten|Stunden|Tage|Monate|Jahre)|\b(fünf|drei|zehn)\s+(Sekunden|Minuten|Monate|Tage)/,wann:/\b(wenn|bevor|sobald|nachdem|frühestens|spätestens|Anlässe|folgenden Fällen)\b/,wer:/\b(Fdl|Bediener|Tf|Ww|Rb|Fahrdienstleiter|verantwortlich|zuständig)\b/,wortlaut:/„[^“]{8,}“|Wortlaut/,taste:/taste/i,befehl:/Befehl \d/,warum:/\b(damit|um .* zu|dient|Zweck)\b/,wo:/\b(Grenz|bis|Stelle|Signal)\b/};
function satz(T,art){const C=chunks(),N=C.length;if(!T.length)return null;const Q=T.map(t=>({t,w:Math.log(1+N/(1+(C.df.get(t)||0))),known:C.df.has(t)}));const sw=Q.reduce((a,q)=>a+q.w,0);let B=[];
  for(const c of C){let s=0,h=0;for(const q of Q){let v=c.S.has(q.t)?1:c.H.has(q.t)?.9:0;if(!v&&q.t.length>=6){for(const x of c.S)if(x.includes(q.t)){v=.6;break;}}if(v&&c.H.has(q.t))v*=1.25;if(v){h++;s+=q.w*v;}}
    if(!h)continue;s/=sw;if(BEWEIS[art])s*=BEWEIS[art].test(c.x)?1.15:.82;if(/408|482/.test(c.d.ref.r))s*=1.04;s*=1-Math.min(.15,Math.max(0,c.x.length-500)/5000);B.push({c,s,h});}
  B.sort((a,b)=>b.s-a.s);return B.length?{best:B[0],more:B.slice(1,4).filter(b=>b.s>B[0].s*.75),all:Q.every(q=>q.known)}:null;}

/* Schwellen: ab SICHER ohne Umschweife, ab KLAR mit „Oder meintest du“ */
const SICHER=.80,KLAR=.62;
/* Nur nach der Bedeutung/dem Aussehen eines Signals oder nach einer einzelnen Taste gefragt → dafür hat helfer.html eigene Antworten mit Bild */
function nurSignal(n,T){return /^( (was|wie|ist|ein|eine|das|die|der|bedeutet|heisst|sieht|aus|zeig|mir|signal|und|erklar\w*|denn|eigentlich|bild|von|als|formsignal|lichtsignal|nochmal|bitte)| (hp|ks|vr|zs|sh|ra|ne|lf|zp|so|ts|kl|el|fl|zg|bu|hl|sv|wn) ?\d{1,2}[a-z]?)+ $/.test(n.replace(/ /g,'  ').replace(/^ +/,' ').replace(/ +$/,' ').replace(/  /g,' '));}
/* Signale ohne eigenes Bild (Lf, Ts, Hl, Sv, Zp …): Bedeutung und Aussehen direkt aus der Ril 301 */
const SIGRE=/(^|\s)(hp|ks|vr|zs|sh|ra|ne|lf|zp|so|ts|kl|el|fl|zg|bü|bu|hl|sv|wn)\s?(\d{1,2}[a-z]?)(?=$|[\s?!.,])/i;
function r301Antwort(raw){const m=raw.match(SIGRE);if(!m||findSigs(raw).length)return null;const nm=(m[2]+' '+m[3]).toLowerCase().replace('bu ','bü ');
  const L=D.filter(d=>d.type==='r301'&&new RegExp('^signal '+nm+'(?![\\d/a-z])','i').test(d.title));const d=L[0];if(!d)return null;
  const P=d.text.split(/(?:^|\n)\((\d+)\)\s/),abs=i=>{const k=P.indexOf(String(i));return k>0?P[k+1].trim():'';};const k=abs(1),b=abs(2);if(!k)return null;
  const rest=[3,4,5].map(abs).filter(Boolean).map(x=>sentences(x).slice(0,2).join(' '));
  ctx.last={kind:'doc',thema:'sig',d,ref:d.ref,name:d.title.replace(/^Signal /,''),x:d.text,ov:[k,b,...rest].filter(Boolean)};ctx.more=null;remember(kt(raw),null,raw);
  return botSay(`<h4>${esc(d.title)}</h4><p class="kurz"><b>${esc(plain(k))}</b></p>`+(b?`<p>So sieht es aus: ${esc(plain(b))}</p>`:'')+(rest.length?`<ul class="ex">${rest.map(x=>`<li>${esc(plain(x))}</li>`).join('')}</ul>`:'')+srcBtn(L.slice(0,3).map(x=>part(x,[])),'Auszug aus der Richtlinie'),{mood:'happy',chips:['Einfacher erklärt','Frag mich Signale ab'],raw:1});}
async function antwort(raw,stufe){const n=nz(korr(raw));if(!W.length)return null;if(nurSignal(nz(raw))){const s=r301Antwort(raw);if(s)return s;}if(/ (unterschied\w*|unterscheid\w*|vergleich\w*|gegenuber\w*) /.test(n)){const r=find(kt(korr(raw)),'')[0];return r&&(r.s>=SICHER&&!/^(e-def|f-taste)/.test(r.c.id)||/unterschied| oder /i.test(r.c.t))&&/unterschied/i.test(r.c.t+(r.c.f||[]).join(' '))&&r.s>=.66&&(Q=>Q.filter(t=>bestIn(sims(t),build().C.find(x=>x.c===r.c).bag)>=.8).length>=Q.length*.6)(kt(korr(raw)).filter(t=>!/^(unterschie\w*|zwisch\w*|an|bei|einem)$/.test(t)))?cardSay(r.c,{T:kt(raw),mode:'solo'},raw,[],true):null;}
  const L=look(raw);if(L.mode==='solo'&&findSigs(raw).length&&nurSignal(n,L.T))return null;
  /* nach einer einzelnen Abkürzung gefragt („ESTW“, „was heißt Ww“): dafür gibt es die Abkürzungsliste; Tasten haben eigene Karten */
  if(L.mode==='solo'&&/^ ((was|wofur|bedeutet|heisst|ist|steht|abkurzung|fur|die|der|das|ein|eine|eigentlich|nochmal|denn|macht) )*[a-z0-9]{1,8} $/.test(n)){const w=raw.replace(/[^\p{L}\d\s]/gu,'').trim().split(/\s+/).pop();
    if(w.length<=8&&findAbk(w,w.length>4).length){const re=new RegExp('(^|[^\\p{L}])'+w+'($|[^\\p{L}])','iu');const c=L.R.find(r=>r.s>.75&&re.test(r.c.t)&&/^(f-taste|e-def)/.test(r.c.id));return c?cardSay(c.c,L,raw,[],true):null;}}
  const R=L.R;if(!R.length)return null;
  /* besteht die Frage zur Hälfte aus Wörtern, die es hier gar nicht gibt, ist es kein Fachthema */
  if(L.mode==='solo'&&R[0].s<.9){const X=L.T.filter(t=>fremd(t));if(X.length&&X.length>=L.T.length/2)return null;}
  const top=R[0],oth=R.slice(1,4).filter(r=>r.s>top.s-.16&&r.s>.45);
  const lim=L.mode==='folge'?(stufe==='not'?.48:.56):stufe==='sicher'?SICHER:stufe==='not'?.46:KLAR;
  /* lange Fragen mit Erzählung drumherum erreichen nie die volle Deckung: klarer Vorsprung und gute Abdeckung reichen dann */
  const lang=stufe!=='sicher'&&L.mode==='solo'&&L.T.length>=6&&top.s>=.5&&top.cov>=.6&&(R.length<2||top.s-R[1].s>=.04);
  if(top.s<lim&&!lang&&!(stufe==='sicher'&&L.mode==='solo'&&top.s>=.64&&L.T.length>=2&&(R.length<2||top.cov>=.75&&top.s-R[1].s>.07||top.s-R[1].s>.13))&&!(stufe==='sicher'&&L.mode==='solo'&&L.T.length>=4&&top.s>=.58&&R.length>1&&top.s-R[1].s>=.08&&(raw.match(/\b\d+\b/g)||[]).every(z=>new RegExp('\\b'+z+'\\b').test(strip(top.c.t+' '+top.c.k+' '+(top.c.p||[]).join(' '))))))return null;
  return cardSay(top.c,L,raw,oth,top.s>=(L.mode==='folge'?.6:SICHER)||(top.s>=.7&&(R.length<2||top.s-R[1].s>.08)));}
/* Frage, für die es keine Karte gibt: der passende Absatz, gekürzt auf die Sätze mit der Antwort */
function satzAntwort(raw){const L=look(raw);const r=satz(L.T,L.art);if(!r||r.best.s<.74||(r.best.h<2&&L.T.length>1))return null;
  const c=r.best.c,d=c.d;const S=sentences(c.x.replace(/^\(\d+\)\s*/,''));let i=0,bs=-1;S.forEach((s,k)=>{const K=new Set(kt(s));let v=L.T.filter(t=>K.has(t)).length+(BEWEIS[L.art]&&BEWEIS[L.art].test(s)?1.2:0);if(v>bs){bs=v;i=k;}});
  let a=S[i];if(a.length<120&&S[i+1])a+=' '+S[i+1];if(a.length>420)a=a.slice(0,418).replace(/\s\S*$/,'')+' …';
  ctx.last={kind:'doc',d,ref:d.ref,name:d.title,x:c.x};ctx.more=null;remember(L.T,null,raw);
  const docs=[d,...r.more.map(m=>m.c.d)].filter((x,k,A)=>A.indexOf(x)===k);
  return botSay(`<p>In der <b>${esc(d.ref.r)}</b> steht dazu:</p><h4>${esc(d.title)}</h4><p class="kurz">${linkify(esc(plain(a)),[],2)}</p>`+srcBtn(docs.map(x=>exPart(x,qToks(raw),true)),srcLabel(docs)),{mood:r.best.s>.9?'happy':'unsure',chips:['Wo steht das?','Frag mich ab']});}
const merke=q=>{const T=kt(q);if(T.length&&!isFollow(nz(q),T,q))remember(T,null,q);};
/* ---------- 4. Mehr als Fragen beantworten ---------- */
const modOf=c=>((c.s||[])[0]||'').split('|')[0];
const frage=c=>/\?$/.test(c.t)?c.t:(c.f||[]).find(f=>/^(was|wann|wer|wie|wo|warum|welche|darf|muss)/.test(nz(f).trim()))?.replace(/^./,x=>x.toUpperCase()).replace(/\??$/,'?')||'Was weißt du über: '+c.t+'?';
/* ---------- Einfacher erklären und Zusammenhänge ---------- */
const EINF={m:new Map(typeof EINFACH!=='undefined'?EINFACH:[]),get an(){try{return localStorage.getItem('hEinfach')==='1';}catch(e){return false;}},set an(v){try{localStorage.setItem('hEinfach',v?'1':'0');}catch(e){}}};
const einfach=id=>EINF.m.get(id)||'';
const EINFRE=/ (einfach\w*|simpel|simple\w*|leicht\w* erklar\w*|verstandlich\w*|idiotensicher|fur (dumme|dummies|anfanger|kinder|doofe)|wie (fur )?(ein|einem) kind|in einfach\w* worten) /;
function einfachAntwort(raw){const n=nz(raw);if(/ einfach (nicht|nur|so|mal|weiter) /.test(n)&&!/ (erklar\w*|versteh\w*|sag\w*|worte\w*) /.test(n)||!EINFRE.test(n)||/ (ist|geht|kann|darf|muss) (es |das |man |ich )?(einfach|nicht einfach) (so|nur|mal)? /.test(n))return null;
  if(/ (ab jetzt|immer|kunftig|ab sofort|von jetzt an|grundsatzlich) /.test(n)){EINF.an=true;return botSay('<p>Mach ich. Ab jetzt kommt zuerst die einfache Erklärung, darunter das, was in der Prüfung zählt. Mit „Wieder genau“ stellst du es zurück.</p>',{short:true,chips:['Wieder genau']});}
  const rest=raw.replace(/\b(erklär\w*|erklar\w*|sag\w*|bitte|mal|mir|nochmal|noch|einmal|in|einfach\w*|simpel|simpler|simple\w*|leicht\w*|verständlich\w*|verstandlich\w*|idiotensicher|für (dumme|dummies|anfänger|kinder|doofe)|wie (für )?(ein|einem) kind|worten|das|es|kannst|du|ich|versteh\w*|nicht)\b/gi,' ').replace(/(^|\s)(für|über|zu)(?=\s*$)/gi,' ').replace(/\s+/g,' ').trim();
  const T=kt(korr(rest));if(!T.length)return null;const L=look(rest);L.einfach=true;const top=L.R[0];if(!top||top.s<.6)return null;return cardSay(top.c,L,raw,L.R.slice(1,4).filter(r=>r.s>top.s-.1),true);}
/* Verwandte Karten: Anschlussfragen, Ablauf-Karten mit derselben Fundstelle, Karten desselben Moduls */
function verwandt(c,max=6){const I=build();const out=[],add=x=>{if(x&&x!==c&&!out.includes(x))out.push(x);};const S=new Set(c.s||[]);
  W.filter(x=>/^z-/.test(x.id)&&((x.v||[]).includes(c.t)||(x.s||[]).some(s=>S.has(s)))).map(x=>({x,n:(x.s||[]).filter(s=>S.has(s)).length+((x.v||[]).includes(c.t)?2:0)})).sort((a,b)=>b.n-a.n).slice(0,3).forEach(o=>add(o.x));
  (c.v||[]).forEach(t=>add(W.find(x=>x.t===t)));W.filter(x=>(x.v||[]).includes(c.t)).slice(0,3).forEach(add);
  const K=kt(c.t);W.filter(x=>modOf(x)===modOf(c)).map(x=>({x,n:kt(x.t).filter(t=>K.includes(t)).length})).sort((a,b)=>b.n-a.n).slice(0,4).forEach(o=>add(o.x));return out.slice(0,max);}
function zusammenhang(){const c=ctx.last&&ctx.last.karte&&build().byId.get(ctx.last.karte);if(!c)return null;const L=verwandt(c);if(!L.length)return null;const z=L.filter(x=>/^z-/.test(x.id)),r=L.filter(x=>!/^z-/.test(x.id));
  const row=x=>`<button class="rw" data-ask="${esc(x.t)}" data-karte="${esc(x.id)}"><b>${esc(x.t)}</b><span>${rich(x.k)}</span></button>`;
  return botSay(`<p>Das hängt mit <b>${esc(c.t.replace(/\?$/,''))}</b> zusammen:</p>`+(z.length?`<div class="lbl">Der ganze Ablauf</div><div class="rows">${z.map(row).join('')}</div>`:'')+(r.length?`<div class="lbl">Gehört dazu</div><div class="rows">${r.map(row).join('')}</div>`:''),{mood:'happy',chips:['Frag mich dazu ab']});}
/* Mündliche Prüfung: offene Frage, der Nutzer antwortet in eigenen Worten (tippen oder Spracheingabe der Tastatur).
   Verglichen wird mit den fett markierten Kernaussagen und den Punkten der Karte – gezeigt wird, was vorkam und was fehlte. */
/* Antwort-Karten aus Bereichen, die der Lehrgang freigegeben hat (ohne Lehrgang: alle) */
function offenW(){if(typeof lockOf!=='function')return W;const m={};return W.filter(c=>{const a=srcArea(modOf(c));if(!(a in m))m[a]=lockOf(a);return!m[a];});}
function oralStart(list,intro){ctx.quiz=null;
  /* Lehrgang: Fragen aus Bereichen, die noch nicht freigegeben sind (Signale, Spurplan, Richtlinien), fallen weg; bleibt nichts, kommt der Satz mit Datum */
  if(typeof lockOf==='function'){const zu=c=>lockOf(srcArea(modOf(c)));const L=list.filter(c=>!zu(c));
    if(list.length&&!L.length)return botSay(`<p>${esc(zu(list[0]))}</p>`,{short:true,chips:['Was kannst du?']});list=L;}
  ctx.oral={L:list,i:0,sum:0,n:0};return oralAsk(intro);}
function oralAsk(intro){const O=ctx.oral;if(O.i>=O.L.length)return oralEnd();const c=O.L[O.i];O.cur=c;O.wait=true;
  return botSay((intro?`<p>${intro}</p>`:'')+`<div class="lbl">Mündliche Frage ${O.i+1} von ${O.L.length}</div><p><b>${esc(frage(c))}</b></p><p class="netz">Antworte so, wie du es dem Prüfer sagen würdest.</p>`,{mood:'listen',chips:['Gib mir einen Tipp','Weiß ich nicht','Prüfung beenden']});}
function facts(c){const F=[];const bold=[...c.k.matchAll(/<b>(.+?)<\/b>/g)].map(m=>m[1]);const lang=bold.filter(x=>kt(strip(x)).length>=2||/\d/.test(x));
  /* nur einzelne Wörter fett: dann zählt der ganze Satz */
  (lang.length&&lang.length>=bold.length/2?bold:strip(c.k).split(/(?<=[.;!?])\s+/).filter(x=>x.length>8)).forEach(x=>F.push({x:strip(x),kern:1}));(c.p||[]).slice(0,5).forEach(x=>F.push({x:strip(x)}));return F.map(f=>({...f,T:kt(f.x)})).filter(f=>f.T.length);}
function rate(c,ans){const A=kt(ans),I=build(),S=new Set(A);A.forEach(t=>sims(t).forEach((v,w)=>{if(v>=.7)S.add(w);}));
  return facts(c).map(f=>{let g=0,h=0;const Q=new Set(kt(frage(c)));for(const t of f.T){const w=Math.min(5,I.idf(t))*(Q.has(t)?.35:1);g+=w;if(S.has(t))h+=w;}
    const num=f.x.match(/\d+/g);const nok=!num||num.every(z=>new RegExp('(^|\\D)'+z+'(\\D|$)').test(ans));return{...f,ok:h/g>=(f.kern?.5:.42)&&(nok||!f.kern)};});}
function oralAnswer(ans){const O=ctx.oral,c=O.cur;O.wait=false;O.i++;O.n++;const n=nz(ans),weiss=/weiss (ich )?(das )?nicht|keine ahnung|losung|kein plan|^ (ka|kp|nix) $/.test(n);
  const R=weiss?[]:rate(c,ans);const K=R.filter(f=>f.kern),kok=K.filter(f=>f.ok).length,pok=R.filter(f=>!f.kern&&f.ok);const p=weiss?0:K.length?kok/K.length:0;
  const gut=p>=.99,halb=p>0||pok.length>0;O.sum+=gut?1:halb?.5:0;setLast(c);remember(kt(c.t),c,frage(c));
  const hit=R.filter(f=>f.ok),miss=R.filter(f=>!f.ok).slice(0,4);
  const head=weiss?'Kein Problem, so lautet die Antwort:':gut?pick(['Stark, der Kern sitzt.','Genau das will der Prüfer hören.','Richtig, das Wichtigste war dabei.']):halb?pick(['Da war Richtiges dabei, aber es fehlt noch etwas.','Halb drin. Schau, was noch fehlt:']):'Die entscheidenden Punkte habe ich in deiner Antwort nicht gefunden. So steht es in der Richtlinie:';
  const li=(L,z)=>L.map(f=>`<li>${z} ${esc(f.x)}</li>`).join('');
  return botSay(`<p><b>${head}</b></p><p class="kurz">${rich(c.k)}</p>`+(!weiss&&hit.length?`<div class="lbl">Hattest du</div><ul class="ex chk">${li(hit,'✓')}</ul>`:'')+(miss.length&&!weiss?`<div class="lbl">Gehört noch dazu</div><ul class="ex chk">${li(miss,'○')}</ul>`:'')+(weiss&&(c.p||[]).length?`<ul class="ex">${c.p.map(x=>`<li>${rich(x)}</li>`).join('')}</ul>`:'')+
    (c.w?`<div class="lbl">Wortlaut – hier zählt jedes Wort</div><div class="wl satz">${esc(c.w)}</div>`:'')+srcOf(c),{mood:gut?'happy':weiss?'idle':'unsure',chips:[O.i<O.L.length?'Nächste Frage':'Ergebnis zeigen','Prüfung beenden'],raw:1});}
function oralEnd(){const O=ctx.oral;ctx.oral=null;if(!O||!O.n)return botSay('<p>Okay, dann ein andermal.</p>',{short:true,chips:['Frag mich ab','Was kannst du?']});
  const q=O.sum/O.n;return botSay(`<p>Mündliche Runde vorbei: <b>${O.n} ${O.n===1?'Frage':'Fragen'}, ungefähr ${Math.round(q*100)} %</b> der Kernpunkte.</p><p>${q>=.8?'So kannst du reingehen.':q>=.5?'Gute Grundlage. Die offenen Punkte einmal laut aufsagen, dann noch eine Runde.':'Lies dir die Antworten noch mal durch und probier es morgen wieder. Beim zweiten Mal bleibt deutlich mehr hängen.'}</p>`,{short:true,mood:q>=.5?'happy':'idle',chips:['Mündliche Prüfung','Frag mich ab']});}
const srcOf=c=>{const docs=[...new Set((c.s||[]).flatMap(docsOf))].slice(0,6);return srcBtn(docs.map(d=>part(d,c.b)),docs.every(d=>isRil(d.ref))?(docs.length>1?docs.length+' Auszüge aus den Richtlinien':'Auszug aus der Richtlinie'):'Wo das steht');};
const mischen=a=>shuffle(a);
/* Karten zu einem Thema (für Überblick und Abfragen) */
function zuThema(T,max=8){if(!T.length)return[];const R=find(T,'').filter(r=>r.s>.42);const I=build();
  const voll=R.filter(r=>{const x=I.C.find(y=>y.c===r.c);return T.every(t=>bestIn(sims(t),x.bag)>=.6);});return(voll.length>=2?voll:R).slice(0,max).map(r=>r.c);}
const THEMA=s=>kt(s.replace(/\b(alles|überblick|uberblick|übersicht|zusammenfass\w*|zusammen|fass|fasse|wichtigste\w*|wissen|muss|über|ueber|zum|zur|zu|thema|frag|frage|mich|ab|abfragen|mündlich\w*|muendlich\w*|prüf\w*|pruef\w*|prüfung|fragen|stell|stelle|mir|bitte|mal|noch|jetzt|5|fünf|erklär\w*|prüfungsfragen|üben|lernen|will|möchte|kurz|gib|zeig|was|gibt|es)\b/gi,' '));
function ueberblick(raw){const T=THEMA(raw);if(!T.length)return null;const L=zuThema(T,8);if(L.length<2)return null;
  const nm=raw.replace(/[?!.]+$/,'').replace(/^.*?\b(?:alles|überblick|uberblick|übersicht|wichtigste|zusammen|fass|fasse|wissen)\b\s*/i,'').replace(/^(?:(?:über|ueber|zum|zur|zu|von|das|die|der|den|dem|thema|wissen|muss)\s+)+/i,'').replace(/\s*(zusammen|wissen)$/i,'').trim();
  remember(T,L[0],raw);setLast(L[0]);ctx.last.name=nm||L[0].t;ctx.last.ov=L.map(c=>strip(c.k));ctx.last.x=ctx.last.ov.join('\n');
  return botSay(`<h4>${esc(nm?nm[0].toUpperCase()+nm.slice(1):'Überblick')}</h4><p>Das Wichtigste auf einen Blick. Tipp auf einen Punkt für die ganze Antwort:</p><div class="rows">${L.map(c=>`<button class="rw" data-ask="${esc(c.t)}" data-karte="${esc(c.id)}"><b>${esc(c.t)}</b><span>${rich(c.k)}</span></button>`).join('')}</div>`,{mood:'happy',chips:['Frag mich dazu ab']});}
/* Lernplan bis zur nächsten LEK oder Prüfung aus dem Kalender */
async function lernplan(){const today=isoOf(dayAt(0));let all=[];try{all=(await calData()).slice().sort(bySort);}catch(e){}
  const e=all.find(x=>x.date>=today&&(x.type==='lek'||x.type==='ex'));const L=learnData();
  const stand=L?`<p>Heute hast du <b>${L.today}</b> ${L.today===1?'Frage':'Fragen'} gemacht, diese Woche <b>${L.week}</b>.</p>`:'';
  if(!e)return botSay(`<p>In deinem Kalender steht keine LEK und keine Prüfung mehr. Dann ist Wiederholen dran: jeden Tag eine kurze Runde, immer ein anderes Thema.</p>${stand}`,{mood:'happy',chips:['Frag mich ab','Mündliche Prüfung']});
  const k=daysTo(e.date),tp=evTopic(e),T=THEMA(tp);const C=T.length?zuThema(T,24):[];
  /* Unterthemen nach Richtlinien-Modul, jedes Modul steht mit seinem Titel */
  const M=[...new Set(C.map(modOf))].slice(0,Math.max(1,Math.min(6,k-1)));const name=m=>{const x=C.find(c=>modOf(c)===m);return x?x.t:m;};
  const tag=i=>i===0?'Heute':i===1?'Morgen':WDL[dayAt(i).getDay()];const rows=[];
  if(k>=1){M.forEach((m,i)=>{if(i<k){const L2=C.filter(c=>modOf(c)===m).slice(0,3);rows.push(`<button class="rw" data-ask="${esc(name(m))}" data-karte="${esc(L2[0].id)}"><b>${tag(i)}: ${esc(name(m))}</b><span>${esc(L2.slice(1).map(c=>c.t).join(' · ')||'Antwort laut aufsagen, dann Karteikarten')}</span></button>`);}});
    /* freie Tage bis zur Wiederholung füllen */
    const FUELL=[['Mündliche Runde','Antworten laut sagen, ich vergleiche mit der Richtlinie.','Mündliche Prüfung'],['Fünf Fragen quer durch','Kurz, dafür jeden Tag.','Frag mich ab'],['Unsichere Karten','In Karteikarten nur das lernen, was noch nicht sitzt.',''],['Wortlaute aufsagen','Zugmeldungen, Nothaltauftrag, Sperrmeldung. Da zählt jedes Wort.','Wie lautet das Anbieten?']];
    for(let i=rows.length,j=0;i<k-1&&i<7;i++,j++){const x=FUELL[j%FUELL.length];rows.push(x[2]?`<button class="rw" data-ask="${x[2]}"><b>${tag(i)}: ${x[0]}</b><span>${x[1]}</span></button>`:`<div class="rw"><b>${tag(i)}: ${x[0]}</b><span>${x[1]}</span></div>`);}
    if(!rows.length)rows.push(`<div class="rw"><b>Heute: Karteikarten zum Thema</b><span>Erst lesen, dann ohne Hinsehen aufsagen.</span></div>`);
    if(k>=2)rows.push(`<div class="rw"><b>${tag(k-1)}: Wiederholen</b><span>Nur noch das, was heute oder gestern nicht saß. Danach Pause.</span></div>`);}
  return botSay(`<p><b>${esc(evHead(e))}</b>${tp?' – '+esc(tp):''} ist <b>${relDay(e.date)}</b>.${k===0?' Heute nichts Neues mehr, nur kurz auffrischen.':' So würde ich es aufteilen:'}</p>${rows.length?`<div class="rows">${rows.join('')}</div>`:''}${stand}`,{mood:'happy',chips:[...(T.length&&C.length?['Frag mich mündlich ab: '+tp]:['Mündliche Prüfung']),'Frag mich ab','Was steht morgen an?'].filter(c=>c.length<60)});}
function rueckblick(){const H=(ctx.hist||[]).slice(-8).reverse();if(!H.length)return botSay('<p>In diesem Gespräch noch über nichts. Leg los.</p>',{short:true,chips:['Was kannst du?']});
  const seen=new Set();return botSay(`<p>Darüber haben wir zuletzt gesprochen:</p><div class="rows">${H.filter(h=>!seen.has(h.t)&&seen.add(h.t)).map(h=>`<button class="rw" data-ask="${esc(h.q)}"><b>${esc(h.t)}</b></button>`).join('')}</div>`,{short:true});}
/* Läuft als Erstes: gibt ein Versprechen zurück, wenn es zuständig ist, sonst null */
/* Kommt in der Frage ein Wort vor, das es in den Unterlagen gar nicht gibt? Dann nicht „am nächsten dran“ raten */
function fremd(raw){const I=build(),C=chunks();return kt(korr(raw)).some(t=>t.length>2&&!/\d/.test(t)&&!I.voc.has(t)&&!C.df.has(t));}
/* „Ich check das mit dem Gegengleis nicht“, „versteh nicht, was ein D-Weg ist“: das Thema herausholen und einfach erklären */
const VST='(?:versteh\\w*|check\\w*|kapier\\w*|raff\\w*|begreif\\w*|blick\\w*|peil\\w*|schnall\\w*)';
function unklar(raw){const s=raw.trim().replace(/[?!.]+$/,'').replace(/^(hä+|äh+|hm+|man|mann|alter|ey|sorry|aber)[,\s]+/i,'');const FW='(?:(?:einfach|echt|gar|überhaupt|immer noch|noch|irgendwie|leider|halt|so)\\s+)*';
  const m=s.match(new RegExp('^(?:ich\\s+)?'+VST+'\\s+'+FW+'nicht,?\\s+'+FW+'(.+)$','i'))||s.match(new RegExp('^(?:ich\\s+)?'+VST+'\\s+(.+?)\\s+'+FW+'nicht$','i'))||s.match(new RegExp('^(.+?)\\s+'+VST+'\\s+ich\\s+'+FW+'nicht$','i'));if(!m)return null;
  const x=m[1].replace(/^(?:das|die sache|es)\s+mit\s+/i,'').replace(/^(?:de[rmns]|die|das|ein\w*)\s+/i,'').replace(/^(?:was|wie|wofür|warum|wozu)\s+/i,q=>q).trim();if(!kt(korr(x)).length)return null;
  const q=/^(was|wie|wofür|warum|wozu|wann|wo|wer)\b/i.test(x)?x:'was ist '+x;const L=look(q);L.einfach=true;const top=L.R[0];if(!top||top.s<.58)return null;
  return cardSay(top.c,L,raw,L.R.slice(1,4).filter(r=>r.s>top.s-.1),true);}
/* Alltag und Gefühle: freundlich antworten statt ein Fachwort hineinzulesen */
const ALLTAG=[
 [/ (kopf (raucht|brummt|platzt|qualmt|schwirrt)|kopfschmerz\w*|birne raucht|zu viel (stoff|auf einmal)|krieg\w* nichts? mehr rein) /,()=>[pick(['<p>Dann ist jetzt Pause dran. Zehn Minuten raus, was trinken, Handy weg. Danach bleibt mehr hängen als jetzt mit Gewalt.</p>','<p>Dein Kopf meldet „besetzt“. Erst räumen, dann den nächsten Zug annehmen: kurze Pause, danach eine kleine Runde.</p>']),['Danach 5 Fragen','Erzähl einen Witz']]],
 [/ (angst|panik|schiss|nervos|aufgeregt|bammel|lampenfieber) /,()=>[pick(['<p>Das geht fast jedem so, und ein bisschen Aufregung macht sogar wacher. Am besten hilft, die Lage vorher zu kennen: Ich spiele den Prüfer, du antwortest laut. Nach zwei, drei Runden fühlt sich das normal an.</p>','<p>Verständlich. Mach die große Prüfung klein: Heute ein Thema, morgen das nächste. Ich kann dir einen Plan bis zum Termin machen oder dich mündlich üben lassen.</p>']),['Mündliche Prüfung','Mach mir einen Lernplan','Frag mich ab']]],
 [/ (mir geht.?s?( es)? (heute )?(nicht (so )?gut|schlecht|mies|beschissen)|bin (so )?(traurig|gestresst|uberfordert|down)|(alles )?zu viel (fur mich|gerade)|ich kann nicht mehr) /,()=>['<p>Das tut mir leid. Lernen kann warten. Wenn dich etwas länger drückt, sprich mit jemandem, dem du vertraust. Und wenn du magst, lenke ich dich ein bisschen ab.</p>',['Erzähl einen Witz','Nur eine leichte Frage']]],
 [/ (auf|in|wahrend)( der| meiner)? (schicht|dienst|nachtschicht|stellwerk) .*(schlafen|pennen|nickerchen)| (schlafen|pennen) .*(schicht|dienst|stellwerk) /,()=>['<p>Nein, das lass lieber. Das Stellwerk schläft auch nicht. Wenn du zu müde bist, um sicher zu arbeiten, sag rechtzeitig Bescheid, damit dich jemand ablöst.</p>',['Wann darf ich den Arbeitsplatz verlassen?','Erzähl einen Witz']],true],
 [/ (tf|lokfuhrer|triebfahrzeugfuhrer) .*(antwortet|meldet sich|geht) nicht( ran| dran)? $| (erreiche?|krieg\w*|bekomm\w*) (den |die )?(tf|lokfuhrer|triebfahrzeugfuhrer) nicht/,()=>['<p>Eine eigene Regel „Tf antwortet nicht“ finde ich in deinen Unterlagen nicht. Das folgt aber aus den Regeln:</p><ul class="ex"><li>Ein <b>Befehl</b> oder eine mündliche Zustimmung gilt erst, wenn er sie wiederholt hat. Ohne Antwort hat er keine.</li><li>Droht <b>Gefahr</b>: Signal auf Halt und Nothaltauftrag.</li></ul>',['Wie lautet der Nothaltauftrag?','Wie übermittle ich einen Befehl?']]],
 [/ (verdruckt|vertippt|falsche taste|aus versehen) /,()=>['<p>Passiert. Eine eigene Regel „verdrückt“ gibt es in deinen Unterlagen nicht, es kommt darauf an, was du bedient hast. Droht Gefahr: <b>Signal sofort auf Halt</b>. Sonst sag mir, was passiert ist:</p>',['Wie stelle ich ein Signal auf Halt?','Wie nehme ich eine Zugstraße zurück?','Zug fehlgeleitet, was tun?']]],
 [/ (408|482|301) .*(oder|und|unterschied|zu) .*(408|482|301) /,()=>['<h4>301, 408 und 482</h4><p class="kurz"><b>301</b>: was die Signale bedeuten.<br><b>408</b>: wann du etwas darfst und was du tun musst.<br><b>482</b>: wie du es am Stellwerk bedienst.</p><p>In der Prüfung greift alles ineinander. Beispiel Ersatzsignal: Aussehen in der 301, Bedingungen in der 408, Tasten in der 482.</p>',['Wie stelle ich ein Ersatzsignal?','Wann darf ich Zs 1 geben?']]]
];
function alltag(raw){const n=nz(raw);
  if(/ (versaut\w*|schmutzig\w*|dreckig\w*|derb\w*|perver\w*|unanstandig\w*|gurtellinie|ab 18|schweinisch\w*|harter\w*|harten) /.test(n)&&(/ (witz\w*|gurtellinie|spruch\w*) /.test(n)||ctx.jk&&/ (noch|mehr|einen|was|bitte) /.test(n))){ctx.derb=true;return jokeSay();}
  if(/ (witz\w*|lustig\w*) /.test(n)&&/ (normal\w*|sauber\w*|harmlos\w*|jugendfrei\w*) /.test(n)){ctx.derb=false;return jokeSay();}
  if(ctx.jk&&/^ (der|das|boah|puh|alter)?\s?(war )?(jetzt |aber |echt |voll )*(schlecht|mies|flach|lahm|nicht lustig|nicht witzig) $/.test(n))return botSay(pick(['<p>Streng wie ein Prüfer. Neuer Versuch?</p>','<p>Zugegeben, der ist entgleist. Der nächste bleibt auf dem Gleis.</p>','<p>Beschwerden bitte an die Reiseinformation. Noch einer?</p>']),{short:true,mood:'wink',chips:['Noch einer','Zurück zum Lernen']});if(n.trim().split(' ').length>14)return null;for(const[re,f]of ALLTAG)if(re.test(n)){const[h,c]=f();return botSay(h,{mood:'happy',chips:c,short:h.length<260});}return null;}
async function vorab(raw){const n=nz(raw);const O=ctx.oral;
  if(ctx.want){const c=build().byId.get(ctx.want);ctx.want=null;if(c)return cardSay(c,{T:kt(c.t),mode:'solo'},raw,[],true);}
  if(O){if(/ (prufung|quiz|runde) beenden | aufhoren | genug | abbrechen |^ (stopp?|ende|beenden) $/.test(n))return oralEnd();
    if(/ergebnis/.test(n)&&!O.wait)return oralEnd();
    if(!O.wait&&/ (nachste|weiter|noch eine?) |^ ja /.test(n))return oralAsk();
    if(O.wait){if(/ (tipp|hinweis|hilf mir) /.test(n)){const c=O.cur,f=facts(c).filter(x=>!x.kern)[0]||facts(c)[0];const w=strip(f.x).split(' ');return botSay(`<p>Ein Anfang: „${esc(w.slice(0,Math.max(3,Math.ceil(w.length*.4))).join(' '))} …“</p>`,{short:true,mood:'wink',chips:['Weiß ich nicht','Prüfung beenden']});}
      if(!/\?\s*$/.test(raw))return oralAnswer(raw);O.wait=false;}}
  if(/ (wieder|lieber) (normal|genau|ausfuhrlich|wie in der richtlinie) /.test(n)&&EINF.an){EINF.an=false;return botSay('<p>Gut, dann wieder direkt die genaue Antwort.</p>',{short:true});}
  if(ZK.length&&!(ctx.quiz&&ctx.quiz.cur&&!ctx.quiz.cur.done)){const c=fest(n);if(c)return cardSay(c,{T:kt(c.t),mode:'solo'},raw,[],true);}
  if(!(ctx.quiz&&ctx.quiz.cur&&!ctx.quiz.cur.done)){const a=alltag(raw)||unklar(raw);if(a)return a;}
  {const e=einfachAntwort(raw);if(e)return e;}
  if(/ zusammenhang zeigen | (womit|was) hangt (das|damit|es) .*zusammen | was hat das (alles )?miteinander zu tun | was gehort (alles )?dazu |^ zusammenhange? $/.test(n)){const z=zusammenhang();if(z)return z;}
  if(W.length){const ab=/ (frag|frage|pruf|prufe|teste?|abfragen|abfrage) /.test(n)&&/ (mich|ab|abfragen|abfrage|uns) /.test(n);
    if(/ mundlich\w* (prufung|abfrag\w*|uben|test\w*|fragen|runde)|^ (bitte )?mundlich\w* $| frag\w* .*mundlich| prufer(in)? (spielen|sein)| (pruf|prufe) mich mundlich/.test(n)&&!/ (wann|wo|termin) /.test(n)){const T=THEMA(raw);const L=T.length?zuThema(T,10):[];return oralStart(L.length>=2?mischen(L):mischen(offenW().length?offenW():W).slice(0,8),pick(['Dann mal los, ich bin heute der Prüfer.','Gut. Stell dir vor, der Prüfer sitzt dir gegenüber.']));}
    if(ab&&/ (dazu|daruber|hierzu) /.test(n)&&ctx.last&&ctx.last.karte){const c=build().byId.get(ctx.last.karte),m=modOf(c);const L=W.filter(x=>x!==c&&modOf(x)===m);return oralStart([c,...mischen(L)].slice(0,6),'Gern. Antworte in eigenen Worten, ich vergleiche mit der Richtlinie.');}
    if(ab&&!/ (signal\w*|abkurzung\w*|begriff\w*|arbeitsmittel\w*|taste\w*|\d+ fragen) /.test(n)&&!findAm(raw)){const T=THEMA(raw);if(T.length){const L=zuThema(T,10);if(L.length>=2)return oralStart(mischen(L).slice(0,6),'Gern. Antworte in eigenen Worten, ich vergleiche mit der Richtlinie.');}}
    if(/ alles (uber|zu|zum|zur|was|von) | (uberblick|ubersicht|das wichtigste|zusammenfassung) | fasse? .*zusammen | was (muss|sollte) ich (alles )?(uber|zu|zum|zur) .* wissen /.test(n)&&!/ signale? /.test(n)){const u=ueberblick(raw);if(u)return u;}}
  if(/ (lernplan|lern plan) | was soll(te)? ich (heute |jetzt |als nachstes |morgen |noch )*lernen | wie bereite ich mich .*vor | wie (soll|lerne) ich .*(prufung|lek) /.test(n))return lernplan();
  if(/ (woruber|wovon) haben wir | was hab(e)? ich (dich )?(alles |vorhin |eben )*gefragt | zuruck zum thema | wo waren wir /.test(n))return rueckblick();
  if(/ (zusammenhang|zusammenhange) | (hangt|hangen) .* zusammen | (hat|haben) .* (zu tun|gemeinsam) /.test(n)){const v=vergleich(raw);if(v)return v;}
  /* Unterschied zweier Dinge: beide Seiten zeigen, nicht nur die Karte zu einer Seite (Signale vergleicht helfer.html mit Bildern) */
  /* gibt es eine Karte, die beide Seiten schon im Titel nennt, beantwortet die normale Suche das besser */
  if(/ (unterschied\w*|unterscheid\w*) /.test(n)&&findSigs(raw).length<2){const P=paar(raw),top=P&&look(raw).R[0],TS=top&&new Set(kt(top.c.t));
    if(P&&!(top&&top.s>=.7&&P.every(p=>kt(korr(p)).some(t=>bestIn(sims(t),TS)>=.8)))){const v=vergleich(raw);if(v)return v;}}
  return null;}
/* Vergleich und Zusammenhang: zu beiden Seiten die passende Karte, darunter was sie gemeinsam haben */
function seite(txt,zus){const T=kt(korr(txt));if(!T.length)return null;const R=find(T,'was').filter(r=>T.every(t=>bestIn(sims(t),build().C.find(x=>x.c===r.c).bag)>=.6));
  const karte=r=>({n:txt,k:strip(r.c.k),c:r.c,docs:(r.c.s||[]).flatMap(docsOf)});
  /* nur Karten, die das Wort wirklich erklären („Was ist …“, „Wofür ist …“, „Was bedeutet …“) */
  const imT=r=>{const S=new Set(kt(r.c.t).filter(t=>!/^(zug|zuge|laut|lautet|wortlau|fdl)$/.test(t)));return S.size<=T.length+1&&T.every(t=>bestIn(sims(t),S)>=.8);};
  const gz=r=>{const S=new Set(kt(r.c.t));return T.every(t=>S.has(t))&&nz(r.c.t).includes(nz(txt).trim());},WAS=/^(was (ist|sind|bedeutet|heißt|macht)|wofür (ist|sind)|wozu)/i;
  const r=R.find(r=>gz(r)&&imT(r)&&(/^e-def/.test(r.c.id)||WAS.test(r.c.t)))||R.find(r=>/^e-def/.test(r.c.id)&&imT(r))||R.find(r=>imT(r)&&/^(was (ist|sind|bedeutet|heißt|macht)|wofür (ist|sind))/i.test(r.c.t));if(r)return karte(r);
  const s=findSigs(txt)[0];if(s&&!s.ms)return{n:s.n,k:sigMean(s),sig:s,docs:[]};const b=findBeg(txt)[0];if(b)return{n:b.t,k:plain(sentences(b.x)[0]),docs:D.filter(d=>d.type==='beg'&&d.title===b.t).slice(0,1)};
  const a=findTas(txt,txt)[0]||TAS.find(t=>nz(t.a).trim()===nz(txt).trim());if(a)return{n:a.a,k:a.n+(a.was?' – '+a.was:''),docs:[]};
  /* keine Begriffskarte: die Karte, die das Wort am besten erklärt (alle Wörter im Titel oder in den Beispielfragen) */
  /* nur, wenn die Karte das Wort wirklich erklärt: eine ihrer Fragen ist „Was ist …“ dazu oder nennt nur dieses Wort */
  if(!zus){const r=R.slice(0,6).find(r=>r.s>=.7&&imT(r));if(r)return karte(r);}
  if(!zus&&R[0]&&R[0].s>=.7){const x=build().C.find(y=>y.c===R[0].c);if(x.ph.some(p=>(p.a==='was'||p.T.length<=T.length)&&T.every(t=>bestIn(sims(t),new Set(p.T))>=.8)))return karte(R[0]);}
  return zus&&R[0]&&R[0].s>=.6?{n:txt,k:'',docs:[]}:null;}
const putz=s=>s.replace(/^[\s,]+|[\s?!.,]+$/g,'').replace(/^(?:(?:ein|eine|einem|einer|eines|der|die|das|dem|den|des|vom|zum|zur)\s+)+/i,'').trim();
function paar(raw){const s=raw.replace(/\bzw\.?\s+/gi,'zwischen ').replace(/(^|\s)u\.\s+/gi,' und ').replace(/\b(wo|was|worin)\s+(ist|liegt|besteht)\s+(da\s+|denn\s+|hier\s+)?(eigentlich\s+)?(der|die|n)\s+(?=unterschied)/gi,'').replace(/\b(was|wo)\s+(is|ist)\s+(n|der|da der)\s+(?=unterschied)/gi,'').replace(/\b(mal|bitte|eigentlich|denn|genau|nochmal|gibt es|erklär\w*|mir|kurz)\b/gi,' ').replace(/\s+/g,' ');
  /* „gezogene und geschobene Sperrfahrt“, „Unterschied gezogene geschobene Sperrfahrt“: das Hauptwort gilt für beide Seiten */
  const adj=/^\S+(e|en|er|es)$/i;let ma=s.match(/(?:unterschied\w*|vergleich\w*)\s+(?:zwischen\s+)?(\S+)\s+(?:und\s+|oder\s+)?(\S+)\s+(\S+)\W*$/i);
  if(ma&&adj.test(ma[1])&&adj.test(ma[2])&&!/^(und|oder|zu|von|mit)$/i.test(ma[2])&&ma[3].length>4)return[ma[1]+' '+ma[3],ma[2]+' '+ma[3]];
  let m=s.match(/(?:unterschied\w*|unterscheid\w*(?:\s+sich)?|vergleich\w*)\s+(?:zwischen\s+)?(.+?)\s+(?:und|zu|vs\.?|oder|von|mit|gegenüber)\s+(.+?)$/i)||s.match(/(?:was|wie)\s+(?:hat|haben|hängt|hängen|haengt|haengen|hangt)\s+(.+?)\s+(?:mit|und)\s+(.+?)\s+(?:zu tun|zusammen|gemeinsam|miteinander.*)\W*$/i)||s.match(/zusammenhang\s+(?:zwischen\s+|von\s+)?(.+?)\s+(?:und|mit)\s+(.+?)$/i)||s.match(/^(.+?)\s+(?:und|vs\.?|oder)\s+(.+?)\s*[,:–-]?\s*(?:unterschied\w*|zusammenhang|vergleich)/i);
  if(m){let a=putz(m[1]),b=putz(m[2]);if(adj.test(a)&&!/\s/.test(a)&&/\s/.test(b)&&adj.test(b.split(' ')[0]))a+=' '+b.split(' ').slice(1).join(' ');return[a,b];}m=s.match(/(?:unterschied\w*|vergleich\w*)\s+(\S+)\s+(\S+)\W*$/i);return m?[putz(m[1]),putz(m[2])]:null;}
function vergleich(raw){const P=paar(raw);if(!P)return null;
  /* gibt es genau dafür eine Karte („Was hat A mit B zu tun?“, „Unterschied A und B“), ist sie die beste Antwort */
  {const z=/zusammen|zu tun|gemeinsam/i.test(raw),TT=[kt(korr(P[0])),kt(korr(P[1]))],re=z?/zu tun|zusammen/i:/unterschied|^\S+ oder \S+/i;
    if(TT.every(T=>T.length)&&String(TT[0])!==String(TT[1])){const c=W.filter(c=>re.test(c.t)&&(S=>TT.every(T=>T.every(t=>S.has(t))))(new Set(kt(c.t)))).sort((a,b)=>a.t.length-b.t.length)[0];if(c)return cardSay(c,{T:[...TT[0],...TT[1]].slice(0,6),mode:'solo'},raw,[],true);
    /* sonst die beste Karte, die genau diesen Zusammenhang bzw. Unterschied erklärt und beide Seiten enthält */
    if(TT.every(T=>T.length)){const I=build(),reT=z?/zu tun|zusammen|hängen|hängt|Ablauf|komplett/i:/unterschied|^[^,]{3,40} oder [^,]{3,40}[?:]|wann .*, wann|\bvs\b/i;
      const both=r=>{const x=I.C.find(y=>y.c===r.c),S=new Set([...x.bag,...x.body]);return TT.every(T=>T.some(t=>bestIn(sims(t),S)>=.8));};
      const r=find([...new Set([...TT[0],...TT[1]])],'',null,null,{}).filter(r=>reT.test(r.c.t)&&r.s>=.6).find(both);
      if(r)return cardSay(r.c,{T:[...TT[0],...TT[1]].slice(0,6),mode:'solo'},raw,[],true);}}}
  const zus=/zusammen|zu tun|gemeinsam/i.test(raw),A=seite(P[0],zus),B=seite(P[1],zus);if(!A||!B)return null;
  /* beide Seiten stehen in derselben Karte (z. B. gezogene und geschobene Sperrfahrt): dann ist das die Antwort */
  if(A.c&&A.c===B.c||!A.c&&!B.c&&A.n===B.n){if(String(kt(korr(P[0])))===String(kt(korr(P[1]))))return null;
    /* die Karte, in der beide Seiten mit allen Wörtern vorkommen („gezogene“ und „geschobene“ Sperrfahrt) */
    const ta=kt(korr(P[0])),tb=kt(korr(P[1])),I=build(),voll=r=>{const x=I.C.find(y=>y.c===r.c),S=new Set([...x.bag,...x.body]);return[ta,tb].every(T=>T.every(t=>bestIn(sims(t),S)>=.8));};
    const r=find([...new Set([...ta,...tb])],'',null,null,{}).slice(0,8).find(r=>r.s>=.55&&voll(r));if(r)return cardSay(r.c,{T:[...ta,...tb].slice(0,6),mode:'solo'},raw,[],true);if(!A.c)return null;return cardSay(A.c,{T:[...kt(korr(P[0])),...kt(korr(P[1]))].slice(0,6),mode:'solo'},raw,[],true);}
  /* Stellen, in denen beide zusammen vorkommen */
  const ta=kt(korr(P[0])),tb=kt(korr(P[1]));const beide=build().C.filter(x=>x.c!==A.c&&x.c!==B.c&&[ta,tb].every(T=>T.every(t=>bestIn(sims(t),new Set([...x.bag,...x.body]))>=.8))).map(x=>({x,s:[...ta,...tb].filter(t=>x.bag.has(t)).length})).sort((a,b)=>b.s-a.s).slice(0,4).map(o=>o.x.c);
  if(zus&&!beide.length&&(!A.k||!B.k))return null;
  remember([...ta,...tb].slice(0,6),A.c||B.c||null,raw);const pl=[A.k&&`${A.n}: ${A.k}`,B.k&&`${B.n}: ${B.k}`,...beide.map(c=>strip(c.k))].filter(Boolean);const d0=[...A.docs,...B.docs][0];ctx.last={kind:'doc',thema:'vgl',d:d0||null,ref:d0?d0.ref:null,name:A.n+' und '+B.n,x:pl.join('\n'),ov:pl};ctx.more=null;
  const gross=s=>s?s[0].toUpperCase()+s.slice(1):s;const box=o=>!o.k?'':`<div class="lbl">${esc(gross(o.n))}</div><p class="kurz">${o.c?rich(o.c.k):esc(o.k)}</p>`+(o.c&&!zus?`<ul class="ex">${(o.c.p||[]).slice(0,2).map(x=>`<li>${rich(x)}</li>`).join('')}</ul>`:'');
  const docs=[...new Set([...A.docs,...B.docs])].slice(0,6),bel=[...((A.c||{}).b||[]),...((B.c||{}).b||[])];
  return botSay(`<h4>${esc(gross(A.n))} und ${esc(gross(B.n))}</h4>`+box(A)+box(B)+(beide.length?`<div class="lbl">${zus?'So hängen sie zusammen':'Hier treffen sich beide'}</div><div class="rows">${beide.map(c=>`<button class="rw" data-ask="${esc(c.t)}" data-karte="${esc(c.id)}"><b>${esc(c.t)}</b><span>${rich(c.k)}</span></button>`).join('')}</div>`:'')+(docs.length?srcBtn(docs.map(d=>part(d,bel))):''),{mood:'happy',chips:[]});}
/* Mehrere Fragen in einer Nachricht: nacheinander beantworten */
function teile(raw){if(ctx.quiz&&ctx.quiz.cur&&!ctx.quiz.cur.done||ctx.oral&&ctx.oral.wait)return[raw];let P=raw.split(/(?<=\?)\s+|\n+/).map(s=>s.trim()).filter(s=>s.length>3);
  /* „Welches Signal brauche ich … und was sage ich …“: zwei Fragen in einem Satz */
  if(P.length===1&&raw.length>45&&!/unterschied|zusammen|vergleich/i.test(raw)){const FR='(?:was|wie|welche[rnms]?|wer|wem|wann|muss|darf|wo|warum|für wen|als was|wohin|bis wann)';const g=look(raw).R[0];
    for(const m of raw.matchAll(new RegExp('(,? und)\\s+(?='+FR+'\\s)','gi'))){const m1=raw.slice(0,m.index).trim(),m2=raw.slice(m.index+m[0].length).trim();if(m1.length<12||m2.length<10||!kt(m1).length||!kt(m2).length)continue;
      const fr=/(^|\s)(was|wie|welche\w*|wer|wem|wann|muss|darf|wo|wenn|wohin|warum)\s/i.test(' '+m1+' '),und=/und/i.test(m[1]);if(!fr&&!und)continue;
      /* fragt der zweite Teil nach etwas (Eintrag, Taste, Befehl …), das die beste Karte zur ganzen Frage nicht enthält, gehört er eigens beantwortet */
      const fehlt=g&&gefragt(m2).some(as=>!as[2].test(strip(g.c.k+' '+(g.c.p||[]).join(' ')+' '+(g.c.w||''))));
      const a=look(m1).R[0];if(a&&a.s>=(fr?.7:.8)&&(!g||g.s<.85||und&&fr&&g.s<1||fehlt))return[m1,'und '+m2.replace(/^und\s+/i,'')];}}
  if(P.length<2||P.length>4||P.some(p=>nz(p).trim().split(' ').length<2)||P.filter(p=>/\?$/.test(p)).length<2)return[raw];return P;}
/* Nichts Passendes gefunden: die nächstliegenden Fragen anbieten */
function vorschlag(raw){const T=kt(raw);if(!T.length||!W.length)return null;const I=build();const known=T.filter(t=>I.voc.has(t)||[...sims(t).values()].some(v=>v>=.72));
  /* ein klares Fachwort reicht, auch wenn der Rest unbekannt ist („vergesse“, „überhaupt“ …) */
  const stark=known.filter(t=>t.length>=5&&I.voc.has(t)&&I.idf(t)>=2.5&&(I.df.get(t)||0)>=3);
  if(!known.length||known.length/T.length<=.5&&T.length>1&&!stark.length)return null;
  /* Frage außerhalb der Unterlagen („wer hat die Eisenbahn erfunden“) ohne echtes Fachwort: keine Zufallsvorschläge */
  if(!stark.length&&fremd(raw))return null;
  const R=find(known,artOf(nz(raw))).filter(r=>r.s>.33).slice(0,4);if(!R.length)return null;
  /* ehrlich sagen, was verstanden ist, wenn nicht alles bekannt ist */
  const wo=raw.split(/[\s,.;:!?]+/).filter(w=>w.length>=4&&kt(w).some(t=>stark.includes(t)));const teil=known.length<T.length&&wo.length;
  return botSay(`<p>${teil?`Genau diese Frage steht so nicht in deinen Unterlagen. Verstanden habe ich: <b>${esc([...new Set(wo)].join(', '))}</b>.`:''}${teil?'':pick(['Ganz sicher bin ich mir nicht, was du meinst.','Das kann ich verschieden verstehen.'])} Ist es eine davon?</p><div class="rows">${R.map(r=>`<button class="rw" data-ask="${esc(r.c.t)}" data-karte="${esc(r.c.id)}"><b>${esc(r.c.t)}</b></button>`).join('')}</div>`,{short:true,mood:'unsure'});}
const nach=raw=>{if(ctx.topicQ!==raw&&!ctx.oral&&!ctx.quiz)merke(raw);};
/* Fragt die Frage etwas Bestimmtes (wann, wer, warum, wie lange, Reihenfolge, Voraussetzung, Zusammenhang, mehrere Teilfragen)?
   Dann ist eine allgemeine Themen-Übersicht die falsche Antwort, wenn es eine passende Karte gibt. */
function spezifisch(raw){const n=nz(korr(raw)),a=artOf(n),f=fxOf(n);return /^(wann|wer|warum|dauer|tempo|wo|zahl|befehl|taste)$/.test(a)||f.bed||f.folge||f.multi||/ (zusammenhang|zusammenhange|zu tun|hangt|hangen|passiert|vergess\w*|bevor|nachdem|danach|warum|wieso|weshalb|wozu) /.test(n);}
/* Wie viele Fachwörter stecken in der Frage? Fachwort = kommt in Karten vor und ist nicht allgemein (hohe Seltenheit) */
function fach(raw){const I=build();return kt(korr(raw)).filter(t=>t.length>=4&&!/^(zug|fahr|zuge|mach|frag|lern|prufung|pruf|zeit|heut|morg)$/.test(t)&&(I.voc.has(t)&&I.idf(t)>=2.2||[...sims(t)].some(([v,s])=>s>=.86&&I.idf(v)>=2.2))).length;}
setTimeout(()=>{try{build();}catch(e){console.warn(e);}},400);
return{fxOf,spezifisch,fach,fremd,unklar,alltag,korr,einfach,einfachAntwort,verwandt,EINF,vergleich,vorab,teile,nach,vorschlag,zuThema,rate,facts,W,kt,norm,artOf,find,look,antwort,satzAntwort,satz,merke,remember,docsOf,cardHtml,cardSay,setLast,build,rich,isFollow,sims};
})();
