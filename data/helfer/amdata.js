/* Arbeitsmittel – nur belegte Inhalte. Jede Aussage hat eine Fundstelle: [Richtlinie, Stelle, Dokument-ID, PDF-Seite]
   Muster-Bilder: gen/am/ (aus der Ril 408 ausgeschnitten, nicht verändert). */
const F=(r,s,d,p)=>({r,s,d,p});
const R408=(m,s,p)=>F('Ril '+m,s,'r408',p);

const AM=[
{ k:'zmb', n:'Zugmeldebuch', ic:'ZMB', farbe:'b',
  kurz:'Hier stehen alle Zugmeldungen und viele andere Vorgänge, die du nachweisen musst. Es ist dein wichtigster Nachweis.',
  teile:[
   {h:'Wozu', pts:[
     {t:'Aufträge, Meldungen oder Vorgänge zur Durchführung der Züge müssen nachgewiesen werden, wenn es Zugmeldungen sind, wenn es in der 408 oder im Streckenbuch angeordnet ist oder wenn ein Mitarbeiter den Nachweis für erforderlich hält.', f:R408('408.0203','Abschnitt 1 (1)',59)},
     {t:'Als Zugmeldebücher werden in der Regel die Vordrucke 408.0203V11 bis V33 verwendet: V11 eingleisige Strecke, V21 zweigleisige Strecke, V31/V32 und V33/V34 zwei zusammenlaufende zweigleisige Strecken (Gemeinschaftsstrecke links bzw. rechts).', f:R408('408.0203','Abschnitt 2 a)',60)},
     {t:'Selbsttätige oder virtuelle Blockstellen, die nicht zugleich Bahnhof oder Abzweigstelle sind, führen kein Zugmeldebuch.', f:R408('408.0203','Abschnitt 2 c)',60)},
     {t:'Wo Zugmeldungen durch selbsttätig wirkende Einrichtungen aufgezeichnet werden, ersetzen diese den Eintrag im Zugmeldebuch.', f:R408('408.0203','Abschnitt 1 (1) a)',59)},
   ]},
   {h:'Bei Schichtübernahme', pts:[
     {t:'Übergabe und Übernahme mit Unterschrift, Namen in Druckbuchstaben und genauer Zeit in der Unterlage bescheinigen, die das Streckenbuch bestimmt. Alle Unterlagen der Betriebsabwicklung übergeben.', f:R408('408.0111','Abschnitt 6 (1)',53)},
     {t:'Der Übergebende weist auf Besonderheiten hin. Der Übernehmende muss die Unterlagen und das Auftragsbuch sofort nach Arbeitsaufnahme einsehen.', f:R408('408.0111','Abschnitt 6 (1)',53)},
     {t:'Den Arbeitsplatz erst verlassen, wenn der Übernehmende die Übernahme bescheinigt hat (Streckenbuch kann abweichen).', f:R408('408.0111','Abschnitt 6 (2)',53)},
     {t:'Beim ersten Eintrag nach Arbeitsaufnahme das Namenszeichen in Spalte „Meldungen und Vermerke“ eintragen. Es gilt für alle weiteren Einträge. Tragen mehrere in einer Zeile ein, setzt jeder sein Namenszeichen.', f:R408('408.0111','Abschnitt 6 (4)',54)},
   ]},
   {h:'Wann und wie eintragen', pts:[
     {t:'Unmittelbar vor Abgabe oder sofort nach Eingang eintragen – außer bei Gefahr.', f:R408('408.0203','Abschnitt 1 (3)',59), wichtig:true},
     {t:'Nicht mit Bleistift, nicht radieren. Irrtümliche Einträge so durchstreichen, dass sie lesbar bleiben.', f:R408('408.0203','Abschnitt 1 (4)',59), wichtig:true},
     {t:'Vorbereitende Gespräche müssen nicht eingetragen werden.', f:R408('408.0203','Abschnitt 1 (2)',59)},
     {t:'Einträge nach der Anleitung auf der Titelseite oder nach den Mustern der 408 (Muster beziehen sich auf Bf Beheim). Einträge ohne eigene Spalte sind an keine Form gebunden und dürfen quer über die Spalten geschrieben werden.', f:R408('408.0203','Abschnitt 1 (1) a)',59)},
     {t:'Ankunftszeit bei haltenden Zügen: wenn der Zug am (ersten) gewöhnlichen Halteplatz hält. Kann der Fdl das Halten nicht feststellen: wenn der Zug den Abschnitt am ersten gewöhnlichen Halteplatz besetzt.', f:R408('408.0203','Abschnitt 1 (1) a)',59)},
     {t:'Ohne gewöhnlichen Halteplatz: Ankunft, wenn der Zug am Zielsignal hält (sonst: wenn er den Abschnitt vor dem Zielsignal besetzt). Bei durchfahrenden Zügen ist die Ankunftszeit die Durchfahrtszeit. Ab- oder Durchfahrtszeit ist die beim Abmelden gemeldete Zeit.', f:R408('408.0203','Abschnitt 1 (1) a)',59)},
     {t:'Weicht die tatsächliche Ab- oder Durchfahrtszeit um zwei Minuten oder mehr ab, muss die Zugmeldung möglichst frühzeitig berichtigt werden („Berichtigte Zugmeldung“). Berichtigung oder Rücknahme wird im Zugmeldebuch nach Muster nachgewiesen.', f:R408('408.0221','Abschnitt 3 (8)',78)},
   ]},
   {h:'Aufbewahren', pts:[
     {t:'Abgeschlossene Zugmeldebücher, Fernsprechbücher, Vordrucke, Anordnungen über den Zugverkehr und Befehle werden bei der im Streckenbuch genannten Stelle aufbewahrt.', f:R408('408.0203','Abschnitt 4',60)},
   ]},
  ],
  muster:[
   {img:'m054_1.png', cap:'Arbeitsaufnahme, Übergabe/Übernahme und Arbeitsschluss im Zugmeldebuch', f:R408('408.0111','Abschnitt 6 (3)',54), art:'regel'},
   {img:'m078_1.png', cap:'Berichtigung und Rücknahme einer Zugmeldung', f:R408('408.0221','Abschnitt 3 (8)',78), art:'regel'},
   {img:'m113_1.png', cap:'Räumungsprüfung nachweisen (Selbstblock ohne ESTW)', f:R408('408.0245','Abschnitt 3 (1)',113), art:'stoer'},
   {img:'m114_1.png', cap:'Anlass für Einzelräumungsprüfung (Selbstblock ohne ESTW)', f:R408('408.0245','Abschnitt 4',114), art:'stoer'},
   {img:'m116_1.png', cap:'Räumungsprüfung auf Zeit (Rpz) einführen (Selbstblock ohne ESTW)', f:R408('408.0245','Rpz',116), art:'stoer'},
   {img:'m118_1.png', cap:'Rpz aufheben (Selbstblock ohne ESTW)', f:R408('408.0245','Rpz',118), art:'stoer'},
   {img:'m118_2.png', cap:'Rückmeldeposten (Selbstblock ohne ESTW)', f:R408('408.0245','Rückmeldeposten',118), art:'stoer'},
   {img:'m120_1.png', cap:'Zugschlussmeldung bzw. Zugvollständigkeitsmeldung nachweisen (Selbstblock ohne ESTW)', f:R408('408.0245','Zugschlussmeldung',120), art:'stoer'},
   {img:'m122_1.png', cap:'Anlass für Einzelräumungsprüfung (Zentralblock ohne ESTW)', f:R408('408.0246','Abschnitt 4',122), art:'stoer'},
   {img:'m123_1.png', cap:'Blockabschnittsprüfung nachweisen (Zentralblock ohne ESTW)', f:R408('408.0246','Blockabschnittsprüfung',123), art:'stoer'},
   {img:'m100_1.png', cap:'Rückmelden einführen (nichtselbsttätiger Streckenblock)', f:R408('408.0243','Abschnitt 1 (2) b)',100), art:'stoer'},
   {img:'m101_1.png', cap:'Rückmelden aufheben (nichtselbsttätiger Streckenblock)', f:R408('408.0243','Abschnitt 1 (4) c)',101), art:'stoer'},
   {img:'m259_1.png', cap:'Bahnübergangsposten (BÜP) über Zugfahrten benachrichtigen', f:R408('408.0421','Abschnitt 1 (10)',259), art:'stoer'},
   {img:'m263_1.png', cap:'Arbeitsstellen auf der freien Strecke benachrichtigen', f:R408('408.0423','Muster',263), art:'stoer'},
   {img:'m269_1.png', cap:'Lademaßüberschreitung (Lü)', f:R408('408.0435','Muster',269), art:'stoer'},
   {img:'m274_1.png', cap:'Nachschieben mit nicht gekuppeltem Schiebetriebfahrzeug', f:R408('408.0441','Muster',274), art:'stoer'},
   {img:'m310_1.png', cap:'Fahren auf dem Gegengleis', f:R408('408.0463','Muster',310), art:'stoer'},
   {img:'m381_1.png', cap:'Zug hält aus unvorhergesehenem Anlass (Zugtrennung, Sperrfahrt)', f:R408('408.0571','Muster',381), art:'stoer'},
   {img:'m385_1.png', cap:'Zug zurücksetzen', f:R408('408.0572','Muster',385), art:'stoer'},
  ],
  vordruck:[{img:'v061.jpg',cap:'Vordruck 408.0203V11 – Zugmeldebuch eingleisige Strecken',f:R408('408.0203V11','Seite 1',61)},{img:'v063.jpg',cap:'Vordruck 408.0203V21 – Zugmeldebuch zweigleisige Strecken',f:R408('408.0203V21','Seite 1',63)}],
  fragen:[
   {q:'Wann musst du eine Zugmeldung ins Zugmeldebuch eintragen?', a:['Unmittelbar vor Abgabe oder sofort nach Eingang – außer bei Gefahr','Spätestens am Schichtende','Innerhalb von 5 Minuten','Nur wenn der Zug verspätet ist'], r:0, f:R408('408.0203','Abschnitt 1 (3)',59)},
   {q:'Du hast dich im Zugmeldebuch verschrieben. Was ist richtig?', a:['So durchstreichen, dass es lesbar bleibt','Sauber radieren','Mit Tipp-Ex abdecken','Seite herausnehmen und neu schreiben'], r:0, f:R408('408.0203','Abschnitt 1 (4)',59)},
   {q:'Womit darf nicht ins Zugmeldebuch eingetragen werden?', a:['Mit Bleistift','Mit Kugelschreiber','Mit Füller','Mit dokumentenechtem Stift'], r:0, f:R408('408.0203','Abschnitt 1 (4)',59)},
   {q:'Was trägst du beim ersten Eintrag nach Arbeitsaufnahme in Spalte „Meldungen und Vermerke“ ein?', a:['Dein Namenszeichen','Die Wetterlage','Die Zählwerksstände','Nichts, das macht der Vorgänger'], r:0, f:R408('408.0111','Abschnitt 6 (4)',54)},
   {q:'Ab welcher Abweichung von der gemeldeten Ab- oder Durchfahrtszeit musst du die Zugmeldung berichtigen?', a:['Ab zwei Minuten','Ab einer Minute','Ab fünf Minuten','Nie'], r:0, f:R408('408.0221','Abschnitt 3 (8)',78)},
   {q:'Welche Zeit trägst du bei einem durchfahrenden Zug als Ankunftszeit ein?', a:['Die Durchfahrtszeit','Die Fahrplanzeit','Gar keine','Die Zeit der Annahme'], r:0, f:R408('408.0203','Abschnitt 1 (1) a)',59)},
   {q:'Welcher Vordruck ist das Zugmeldebuch für zweigleisige Strecken?', a:['408.0203V21','408.0203V11','408.0203V41','408.0401V01'], r:0, f:R408('408.0203','Abschnitt 2 a)',60)},
   {q:'Müssen vorbereitende Gespräche ins Zugmeldebuch?', a:['Nein','Ja, immer','Nur nachts','Nur bei Störungen'], r:0, f:R408('408.0203','Abschnitt 1 (2)',59)},
  ]},

{ k:'fsb', n:'Fernsprechbuch', ic:'FSB', farbe:'b',
  kurz:'Für Nachweise, für die es im Zugmeldebuch keine Spalte gibt oder wo kein Zugmeldebuch geführt wird – z. B. Meldungen von Tf und Dritten.',
  hinweis:'„Fernsprechbuch klein und groß“: In deinen Richtlinien gibt es nur den Vordruck 408.0203V41 (Format A5, 80 Seiten). Was ihr im Unterricht mit „klein“ und „groß“ meint, steht nicht in deinen Unterlagen – schick mir dazu gern ein Foto oder eine Erklärung.',
  teile:[
   {h:'Wozu', pts:[
     {t:'Im Fernsprechbuch wird eingetragen, wenn kein Zugmeldebuch geführt wird oder wenn für einen Eintrag im Zugmeldebuch keine Spalte vorgesehen ist und der Nachweis im Fernsprechbuch zweckmäßig ist.', f:R408('408.0203','Abschnitt 1 (1) b)',59)},
     {t:'Als Fernsprechbuch wird in der Regel der Vordruck 408.0203V41 verwendet. Im Streckenbuch können Regeln dafür gegeben sein.', f:R408('408.0203','Abschnitt 3',60)},
     {t:'Auf dem Vordruck stehen „für …“, „Begonnen am …, abgeschlossen am …“ und „Inhalt: 80 Seiten“.', f:R408('408.0203V41','Seite 1',69)},
   ]},
   {h:'Wann eintragen – typische Fälle', pts:[
     {t:'Meldungen von Tf oder Dritten über Mängel (oder Verdacht) an Fahrbahn, Ingenieurbauwerken, Oberleitung, Leit- und Sicherungstechnik (z. B. eingeschränkte Signalsicht), über Hindernisse oder andere Meldungen: an die EVZS weitermelden und im Fernsprechbuch nachweisen.', f:R408('408.0203','Abschnitt 5',60), wichtig:true},
     {t:'Übermittlungsbestätigung von Befehlen (anhand der eindeutigen Kennung). Der Fdl darf sie auch im Vordruck 408.0411V02 oder im Zugmeldebuch nachweisen.', f:R408('408.0411','Abschnitt 2.6',189)},
     {t:'Mittelbares Feststellen einführen und aufheben – mit Uhrzeit, Wortlaut: „… (Betriebsstelle) Mittelbares Feststellen von … bis … eingeführt“ bzw. „… aufgehoben“.', f:R408('408.0231','Abschnitt 4 (1) a)',92)},
   ]},
   {h:'Wie eintragen', pts:[
     {t:'Es gelten dieselben Grundregeln wie für alle Nachweise: unmittelbar vor Abgabe oder sofort nach Eingang (außer bei Gefahr), nicht mit Bleistift, nicht radieren, Irrtümer lesbar durchstreichen.', f:R408('408.0203','Abschnitt 1 (3), (4)',59)},
   ]},
  ],
  muster:[],
  vordruck:[{img:'v069.jpg',cap:'Vordruck 408.0203V41 – Fernsprechbuch (Titelseite)',f:R408('408.0203V41','Seite 1',69)},{img:'v070.jpg',cap:'Vordruck 408.0203V41 – Fernsprechbuch (Innenseite)',f:R408('408.0203V41','Seite 2',70)}],
  fragen:[
   {q:'Ein Tf meldet dir eine eingeschränkte Signalsicht. Was musst du tun?', a:['An die EVZS weitermelden und im Fernsprechbuch nachweisen','Nur merken','Nur im Zugmeldebuch eintragen','Dem nächsten Tf Bescheid sagen'], r:0, f:R408('408.0203','Abschnitt 5',60)},
   {q:'Welcher Vordruck ist das Fernsprechbuch?', a:['408.0203V41','408.0203V11','408.0411V01','408.0401V01'], r:0, f:R408('408.0203','Abschnitt 3',60)},
   {q:'Wo wird die Übermittlungsbestätigung eines Befehls nachgewiesen?', a:['Im Fernsprechbuch (auch V02 oder Zugmeldebuch erlaubt)','Nur auf dem Befehl selbst','Gar nicht','Im Arbeits- und Störungsbuch'], r:0, f:R408('408.0411','Abschnitt 2.6',189)},
   {q:'Wann wird statt ins Zugmeldebuch ins Fernsprechbuch eingetragen?', a:['Wenn kein Zugmeldebuch geführt wird oder es keine passende Spalte gibt','Immer nachts','Wenn das Zugmeldebuch voll ist','Bei Güterzügen'], r:0, f:R408('408.0203','Abschnitt 1 (1) b)',59)},
  ]},

{ k:'bef', n:'Befehle', ic:'BEF', farbe:'r',
  kurz:'Mit Befehlen gibst du dem Tf schriftliche Aufträge, z. B. an einem Halt zeigenden Signal vorbeizufahren. Vordruck 408.0411V01, Ausfüllanleitung 408.0411A01.',
  teile:[
   {h:'Grundregeln', pts:[
     {t:'Befehle müssen mit Vordruck 408.0411V01 gegeben werden. Fehlt der Vordruck ausnahmsweise, gilt sein Wortlaut.', f:R408('408.0411','Abschnitt 2.1',185)},
     {t:'Vordrucke dürfen vorbereitet werden, aber nur vorbereitete Befehle dürfen nicht übermittelt werden.', f:R408('408.0411','Abschnitt 2.1',185)},
     {t:'Falsche Eintragungen dürfen nicht korrigiert werden. Falsch ausgefüllte, noch nicht übermittelte Vordrucke werden durchgestrichen und entsorgt.', f:R408('408.0411','Abschnitt 2.1',185), wichtig:true},
     {t:'Der Vordruck darf nur einseitig beschrieben werden (Seite 1–9 oder Seite 21–95). Kopfzeile auf dem ersten, Fußzeile auf dem letzten Vordruck ausfüllen.', f:R408('408.0411A01','Seite 1',193)},
     {t:'Zutreffende Befehle: Kästchen hinter der Nummer ankreuzen. Zutreffende Aufträge: Kästchen über der Nummer ankreuzen. Nicht zutreffende Optionen durchstreichen.', f:R408('408.0411A01','Seite 3',195)},
   ]},
   {h:'Eindeutige Kennung', pts:[
     {t:'Jeder Vordruck bekommt vom Fdl, der den Inhalt bestimmt, eine eindeutige Kennung: Abkürzung laut Streckenbuch + laufende dreistellige Nummer + Zugnummer, z. B. YKL-025-(Zugnummer).', f:R408('408.0411','Abschnitt 2.3',186)},
     {t:'Bei mehreren Vordrucken bekommt nur der letzte die Kennung. Sie bleibt gleich, bis der Anlass weggefallen ist. Ändert sich der Inhalt oder tritt der Anlass erneut auf, gibt es eine neue Kennung.', f:R408('408.0411','Abschnitt 2.3',186)},
   ]},
   {h:'Übermitteln und Aushändigen', pts:[
     {t:'Erlaubt: dem haltenden Tf diktieren; einem anderen Mitarbeiter (laut Streckenbuch) diktieren, der aushändigt; mit Kopie ausfertigen und selbst oder per Bote aushändigen; Befehle 5, 6, 8, 9 oder 95 (95.10/95.95) von einem anderen Fdl/Mitarbeiter in eigener Zuständigkeit ausfertigen lassen.', f:R408('408.0411','Abschnitt 2.4',187)},
     {t:'Beim Aushändigen muss der Zug halten. Der Tf bestätigt den Empfang auf der Kopie/Durchschrift, er bekommt das Original, der Aushändigende behält die Kopie.', f:R408('408.0411','Abschnitt 2.4',187)},
     {t:'Wer übermittelt oder aushändigt, bestätigt das dem Fdl anhand der eindeutigen Kennung. Bleibt die Bestätigung aus, muss der Fdl den Zug anhalten. Nachweis im Fernsprechbuch (oder V02 / Zugmeldebuch).', f:R408('408.0411','Abschnitt 2.6',189), wichtig:true},
     {t:'Fußzeile: Datum und Uhrzeit eintragen, nachdem die Wiederholung mit „Richtig“ bestätigt wurde oder unmittelbar vor dem Aushändigen. Name des Anweisenden immer in Druckbuchstaben.', f:R408('408.0411A01','Seite 6',198)},
   ]},
   {h:'Widerrufen', pts:[
     {t:'Befehle werden mit Befehl 4 widerrufen (bei mehreren Befehlen alle). Befehl 3 („Verbleiben im Stillstand“) wird durch Befehl 1, 2 oder 7 widerrufen, Befehl 4 ist dann nicht nötig.', f:R408('408.0411','Abschnitt 2.7',190)},
     {t:'Vordrucke widerrufener Befehle werden durchgekreuzt; in Klammern kommt die Kennung des widerrufenden Befehls dazu.', f:R408('408.0411','Abschnitt 2.7',190)},
   ]},
  ],
  muster:[
   {img:'b197.png', cap:'Kopfzeile (Befehle 1–9)', f:R408('408.0411A01','Seite 5',197), art:'regel'},
   {img:'b199.png', cap:'Fußzeile – vier Fälle: Fdl diktiert an Tf, Tf hat ausgefertigt, Fdl diktiert an Schrankenwärter, Schrankenwärter händigt aus', f:R408('408.0411A01','Seite 7',199), art:'regel'},
   {img:'b201.png', cap:'Befehl 1 – Vorbeifahrt am EOA / Signal', f:R408('408.0411A01','Seite 9',201), art:'stoer'},
   {img:'b203.png', cap:'Befehl 2 – Weiterfahren', f:R408('408.0411A01','Seite 11',203), art:'stoer'},
   {img:'b205.png', cap:'Befehl 3 – Verbleiben im Stillstand',f:R408('408.0411A01','Seite 13',205), art:'stoer'},
   {img:'b207.png', cap:'Befehl 4 – Widerruf', f:R408('408.0411A01','Seite 15',207), art:'stoer'},
   {img:'b209.png', cap:'Befehl 5 – Fahren mit Geschwindigkeitsbeschränkung', f:R408('408.0411A01','Seite 17',209), art:'stoer'},
   {img:'b211.png', cap:'Befehl 6', f:R408('408.0411A01','Seite 19',211), art:'stoer'},
   {img:'b213.png', cap:'Befehl 7', f:R408('408.0411A01','Seite 21',213), art:'stoer'},
   {img:'b215.png', cap:'Befehl 8', f:R408('408.0411A01','Seite 23',215), art:'stoer'},
   {img:'b217.png', cap:'Befehl 9', f:R408('408.0411A01','Seite 25',217), art:'stoer'},
   {img:'b219.png', cap:'Befehl 21', f:R408('408.0411A01','Seite 27',219), art:'stoer'},
   {img:'b221.png', cap:'Befehl 22', f:R408('408.0411A01','Seite 29',221), art:'stoer'},
   {img:'b223.png', cap:'Befehl 23', f:R408('408.0411A01','Seite 31',223), art:'stoer'},
   {img:'b225.png', cap:'Befehl 24', f:R408('408.0411A01','Seite 33',225), art:'stoer'},
   {img:'b227.png', cap:'Befehl 25', f:R408('408.0411A01','Seite 35',227), art:'stoer'},
   {img:'b229.png', cap:'Befehl 26', f:R408('408.0411A01','Seite 37',229), art:'stoer'},
   {img:'b231.png', cap:'Befehl 27', f:R408('408.0411A01','Seite 39',231), art:'stoer'},
   {img:'b233.png', cap:'Befehl 28', f:R408('408.0411A01','Seite 41',233), art:'stoer'},
   {img:'b235.png', cap:'Befehl 29', f:R408('408.0411A01','Seite 43',235), art:'stoer'},
   {img:'b237.png', cap:'Befehl 30', f:R408('408.0411A01','Seite 45',237), art:'stoer'},
   {img:'b239.png', cap:'Befehl 31', f:R408('408.0411A01','Seite 47',239), art:'stoer'},
   {img:'b241.png', cap:'Befehl 32', f:R408('408.0411A01','Seite 49',241), art:'stoer'},
   {img:'b243.png', cap:'Befehl 33', f:R408('408.0411A01','Seite 51',243), art:'stoer'},
   {img:'b245.png', cap:'Befehl 34', f:R408('408.0411A01','Seite 53',245), art:'stoer'},
   {img:'b247.png', cap:'Befehl 95 – Zusätzliche Anweisungen', f:R408('408.0411A01','Seite 55',247), art:'stoer'},
  ],
  vordruck:[],
  fragen:[
   {q:'Du hast dich auf einem Befehlsvordruck verschrieben, der Befehl ist noch nicht übermittelt. Was tust du?', a:['Durchstreichen, entsorgen und neu ausfertigen','Sauber korrigieren und abzeichnen','Überschreiben','So lassen und mündlich erklären'], r:0, f:R408('408.0411','Abschnitt 2.1',185)},
   {q:'Woraus setzt sich die eindeutige Kennung zusammen?', a:['Abkürzung laut Streckenbuch, laufende dreistellige Nummer, Zugnummer','Datum und Uhrzeit','Name des Tf und Zugnummer','Nur aus der Zugnummer'], r:0, f:R408('408.0411','Abschnitt 2.3',186)},
   {q:'Die Bestätigung für die Übermittlung eines Befehls bleibt aus. Was musst du tun?', a:['Den Zug anhalten','Abwarten','Den Befehl nochmal faxen','Nichts'], r:0, f:R408('408.0411','Abschnitt 2.6',189)},
   {q:'Womit wird Befehl 3 („Verbleiben im Stillstand“) widerrufen?', a:['Mit Befehl 1, 2 oder 7 (Befehl 4 nicht nötig)','Nur mit Befehl 4','Mit Befehl 9','Gar nicht'], r:0, f:R408('408.0411','Abschnitt 2.7',190)},
   {q:'Darf ein nur vorbereiteter Befehl übermittelt werden?', a:['Nein','Ja','Nur nachts','Nur Befehl 1'], r:0, f:R408('408.0411','Abschnitt 2.1',185)},
   {q:'Was muss beim Aushändigen eines Befehls gelten?', a:['Der Zug muss halten','Der Zug darf langsam rollen','Der Tf muss aussteigen','Nichts Besonderes'], r:0, f:R408('408.0411','Abschnitt 2.4',187)},
   {q:'Wer bekommt das Original des ausgehändigten Befehls?', a:['Der Tf','Der Fdl','Der Bote','Das Archiv'], r:0, f:R408('408.0411','Abschnitt 2.4',187)},
  ]},

{ k:'anord', n:'Anordnungen über den Zugverkehr', ic:'AZ', farbe:'g',
  kurz:'Hier trägst du Anordnungen ein, die für das Verkehren der Züge wichtig sind – Vordruck 408.0401V01 mit den Mappen „mit/ohne Gültigkeitstag“ und „Heute gültige Anordnungen“.',
  teile:[
   {h:'Wozu', pts:[
     {t:'Den Eingang von Anordnungen über den Zugverkehr oder Berichtigungen von Fahrplanunterlagen der im Streckenbuch genannten Stelle bestätigen.', f:R408('408.0401','Abschnitt 1',167)},
     {t:'Alle Anordnungen eintragen, die für das Verkehren der Züge wichtig sind – z. B. Züge befahren laut Betra das Gegengleis, Züge des Gelegenheitsverkehrs, Ausfall von Zügen, außergewöhnliche Sendungen oder Fahrzeuge. Umfangreiche Anordnungen (z. B. Betra, Erteilen von Befehlen) dürfen quer über die Spalten eingetragen werden.', f:R408('408.0401','Abschnitt 2 (1) a)',167)},
     {t:'Auf den Vordruck darf verzichtet werden, wenn die Fplo-Datenbank nutzbar ist und die Anordnung dort eingetragen wurde. Das Streckenbuch kann Abweichungen regeln.', f:R408('408.0401','Abschnitt 2 (1)',167)},
   ]},
   {h:'Wann und wie eintragen', pts:[
     {t:'Spalten 1 bis 8 ausfüllen: bei Anordnungen mit Gültigkeitstag sofort nach Eingang, ohne Gültigkeitstag sofort nach Bekanntgabe des Gültigkeitstages. Bei fernmündlicher Bekanntgabe die Eingangszeit in Spalte 8.', f:R408('408.0401','Abschnitt 2 (1) c)',167)},
     {t:'Mappen: „Anordnungen mit Gültigkeitstag“ (tageweise geordnet) und „Anordnungen ohne Gültigkeitstag“ (nach Nummer geordnet). Der Vordruck kommt nach dem ersten Eintrag unter dem eingetragenen Tag in die Mappe „mit Gültigkeitstag“.', f:R408('408.0401','Abschnitt 2 (1) b), c)',167)},
     {t:'Die zu benachrichtigenden Stellen stehen im Streckenbuch; sie werden im Kopf von Spalte 9 (obere Hälfte) vorgetragen. In Spalte 9 und 10 gilt die obere Hälfte für die bekanntgebende, die untere für die zu benachrichtigende Stelle; die jeweils ungültige Hälfte schräg durchstreichen.', f:R408('408.0401','Abschnitt 2 (1) d), e)',168)},
     {t:'Um Mitternacht die für den Tag gültigen Anordnungen in zeitlicher Reihenfolge bekannt geben, später eingehende sofort nach Eintrag. Bei unterbrochener Arbeitszeit sofort nach Arbeitsaufnahme. Die Anordnungen kommen in die Mappe „Heute gültige Anordnungen“.', f:R408('408.0401','Abschnitt 2 (1) f)',168), wichtig:true},
     {t:'In Spalte 9 für jede zu benachrichtigende Stelle die Zeit der Benachrichtigung eintragen. Erledigte Einträge: Zugnummer oder Anordnung schräg durchstreichen.', f:R408('408.0401','Abschnitt 2 (1) g), h)',168)},
     {t:'Fahrplanänderungen so lange eintragen, bis die Fahrplanunterlagen bei den zu benachrichtigenden Stellen berichtigt sind. Erledigte Berichtigungen auf der Anordnung vermerken.', f:R408('408.0401','Abschnitt 3',168)},
   ]},
  ],
  muster:[],
  vordruck:[{img:'v169.jpg',cap:'Vordruck 408.0401V01 – Anordnungen über den Zugverkehr',f:R408('408.0401V01','Seite 1',169)}],
  fragen:[
   {q:'Wann gibst du die für den laufenden Tag gültigen Anordnungen bekannt?', a:['Um Mitternacht, später eingehende sofort nach Eintrag','Bei Schichtbeginn am Morgen','Einmal pro Woche','Nur auf Nachfrage'], r:0, f:R408('408.0401','Abschnitt 2 (1) f)',168)},
   {q:'Wie kennzeichnest du erledigte Einträge im Vordruck 408.0401V01?', a:['Zugnummer oder Anordnung schräg durchstreichen','Mit Haken','Mit Textmarker','Gar nicht'], r:0, f:R408('408.0401','Abschnitt 2 (1) h)',168)},
   {q:'Wo stehen die Stellen, die du über Anordnungen benachrichtigen musst?', a:['Im Streckenbuch','Im Fahrplan für Zugmeldestellen','Im Fernsprechbuch','In der 301'], r:0, f:R408('408.0401','Abschnitt 2 (1) d)',168)},
   {q:'In welche Mappe kommen Anordnungen ohne Gültigkeitstag?', a:['„Anordnungen ohne Gültigkeitstag“, nach Nummer geordnet','„Heute gültige Anordnungen“','In den Papierkorb','Ins Zugmeldebuch'], r:0, f:R408('408.0401','Abschnitt 2 (1) b)',167)},
  ]},

{ k:'merk', n:'Merkhinweise und Sperren', ic:'MH', farbe:'y',
  kurz:'Merkhinweise erinnern dich an Besonderheiten, Sperren verhindern falsche Bedienung. Für Kleinstadt (Sp Dr 60, Relaisstellwerk) gilt jeweils Abschnitt 2.',
  teile:[
   {h:'Merkhinweise im Relaisstellwerk (Auswahl)', pts:[
     {t:'Nr. 1 KL (Kleinwagen) – im betroffenen Gleis- oder Weichenabschnitt.', f:R408('408.0402','Abschnitt 2 Nr. 1',174)},
     {t:'Nr. 2 RP (Räumungsprüfung) – an oder neben der Zieltaste der Zugstraßen bzw. im ersten Zugfolgeabschnitt; beim selbsttätigen Blocksignal neben der Signaltaste.', f:R408('408.0402','Abschnitt 2 Nr. 2',174)},
     {t:'Nr. 3 BUE (Bahnübergang) – an oder neben der Start- oder Zieltaste bzw. im ersten Zugfolgeabschnitt.', f:R408('408.0402','Abschnitt 2 Nr. 3',174)},
     {t:'Nr. 4 ARB (Arbeitsstelle), Nr. 6 LUE (Lademaßüberschreitung) – an oder neben der Zieltaste der Zugstraßen bzw. im ersten Zugfolgeabschnitt.', f:R408('408.0402','Abschnitt 2 Nr. 4, 6',174)},
     {t:'Nr. 5 NLF (Gegengleis nicht befahren) – an oder neben der Zieltaste der Zug- bzw. Zughilfsstraßen in das Gegengleis.', f:R408('408.0402','Abschnitt 2 Nr. 5',174)},
     {t:'Nr. 11 AP (Abschnittsprüfung) – im betroffenen Gleis- oder Weichenabschnitt. Nr. 14 „!“ (Betriebliche Bedingung) – an der genannten Einrichtung. Nr. 15 BEF (Befehl erforderlich) – an oder neben der Start- oder Zieltaste.', f:R408('408.0402','Abschnitt 2 Nr. 11, 14, 15',175)},
   ]},
   {h:'Sperren im Relaisstellwerk (Auswahl)', pts:[
     {t:'Nr. 1: Hilfssperre an den Start- oder Zieltasten der betroffenen Zugstraßen.', f:R408('408.0403','Abschnitt 2 Nr. 1',181)},
     {t:'Nr. 3: Einzelsperrung der Weichen und Flankenschutzeinrichtungen; wenn nicht möglich, Hilfssperre an deren Tasten.', f:R408('408.0403','Abschnitt 2 Nr. 3',181)},
     {t:'Nr. 7: Hilfssperre an der Taste für das Einschalten des Selbststellbetriebs.', f:R408('408.0403','Abschnitt 2 Nr. 7',181)},
     {t:'Nr. 9: Einzelsperrung des selbsttätigen Blocksignals.', f:R408('408.0403','Abschnitt 2 Nr. 9',181)},
     {t:'Nr. 14: Bedienungsausschaltung des Signals oder Hilfssperre an der Signaltaste oder Einzelsperrung des Signals.', f:R408('408.0403','Abschnitt 2 Nr. 14',182)},
     {t:'Rote Sperrkappen sind Hilfssperren, durchsichtige oder graue Sperrkappen sind Vergreifschutz für Gruppentasten mit Zählwerk und Zughilfsstraßentasten.', f:F('Ril 482.9009','§ 2 (4)','r4829009',12)},
   ]},
  ],
  muster:[], vordruck:[],
  fragen:[
   {q:'Welcher Merkhinweis steht für Räumungsprüfung?', a:['RP','AP','ARB','KL'], r:0, f:R408('408.0402','Abschnitt 2 Nr. 2',174)},
   {q:'Was bedeutet der Merkhinweis „AP“?', a:['Abschnittsprüfung','Arbeitsplatz','Abfahrt planmäßig','Ausfahrt prüfen'], r:0, f:R408('408.0402','Abschnitt 2 Nr. 11',175)},
   {q:'Welche Farbe hat eine Sperrkappe, die als Hilfssperre dient?', a:['Rot','Grau','Durchsichtig','Gelb'], r:0, f:F('Ril 482.9009','§ 2 (4)','r4829009',12)},
   {q:'Was bedeutet der Merkhinweis „BEF“?', a:['Befehl erforderlich','Befahrbar','Betriebsfahrt','Bereitschaft'], r:0, f:R408('408.0402','Abschnitt 2 Nr. 15',175)},
   {q:'Wo bringst du im Relaisstellwerk die Sperre Nr. 7 an?', a:['An der Taste für das Einschalten des Selbststellbetriebs','An der Weichentaste','Am Signal','Im Fernsprechbuch'], r:0, f:R408('408.0403','Abschnitt 2 Nr. 7',181)},
  ]},

{ k:'fzm', n:'Fahrplan für Zugmeldestellen', ic:'FPL', farbe:'g',
  kurz:'Er schreibt vor, welche Gleise die Züge im Bahnhof benutzen, und enthält Zugnummern, Verkehrstage und Haltearten.',
  teile:[
   {h:'Was drinsteht', pts:[
     {t:'Wo es für eine Richtung mehrere Zugstraßen gibt, ist die Benutzung der Gleise im Fahrplan für Zugmeldestellen vorgeschrieben (bei Zuglenkung im Zuglenkplan).', f:R408('408.0211','Abschnitt 1 (1)',71)},
     {t:'Hinter der Zugnummer stehen die Verkehrstage – keine Angabe heißt täglich. Bedarfszüge haben ein „B“ vor der Zugnummer.', f:R408('408.0211','Abschnitt 1 (2), (3)',71)},
     {t:'Ein „+“ vor der Ankunftszeit bedeutet Betriebshalt, ein „x“ bedeutet Bedarfshalt.', f:R408('408.0211','Abschnitt 1 (4)',71), wichtig:true},
     {t:'Auf Abzweigstellen ist die Fahrtrichtung oder Gleisbenutzung im Fahrplan für Zugmeldestellen oder im Streckenfahrplan vorgeschrieben.', f:R408('408.0212','Abschnitt 3 (1)',73)},
   ]},
   {h:'Abweichen', pts:[
     {t:'Der Fdl darf vom Fahrplan für Zugmeldestellen abweichen. Er muss dabei die Regeln für Züge des Gelegenheitsverkehrs beachten, Mitarbeiter beteiligter Stellen unterrichten und Tf planmäßig haltender Reisezüge verständigen.', f:R408('408.0461','Abschnitt 1',299)},
     {t:'Muss ein Reisezug mit Halt in ein Gleis mit kürzerem Bahnsteig, verständigt der Fdl vorher den Tf über den Wechsel und die abweichende Bahnsteignutzlänge.', f:R408('408.0461','Abschnitt 2',299)},
     {t:'Durchfahrende Züge über 60 km/h: nur Zugstraßen ohne Geschwindigkeitseinschränkung oder mit signalmäßiger Vorankündigung. Reisezug über Güterzuggleis: Befehl 5 mit Grund Nr. 18, höchstens 40 km/h.', f:R408('408.0211','Abschnitt 2 (1), (2)',71)},
   ]},
  ],
  muster:[], vordruck:[],
  fragen:[
   {q:'Was bedeutet ein „x“ vor der Ankunftszeit im Fahrplan für Zugmeldestellen?', a:['Bedarfshalt','Betriebshalt','Zug fällt aus','Durchfahrt'], r:0, f:R408('408.0211','Abschnitt 1 (4)',71)},
   {q:'Was bedeutet ein „+“ vor der Ankunftszeit?', a:['Betriebshalt','Bedarfshalt','Verspätung','Zusatzzug'], r:0, f:R408('408.0211','Abschnitt 1 (4)',71)},
   {q:'Bei einer Zugnummer stehen keine Verkehrstage. Was gilt?', a:['Der Zug verkehrt täglich','Der Zug verkehrt nur werktags','Der Zug fällt aus','Bedarfszug'], r:0, f:R408('408.0211','Abschnitt 1 (2)',71)},
   {q:'Woran erkennst du einen Bedarfszug?', a:['An einem „B“ vor der Zugnummer','An einem „x“','An einem „+“','An roter Schrift'], r:0, f:R408('408.0211','Abschnitt 1 (3)',71)},
   {q:'Darfst du vom Fahrplan für Zugmeldestellen abweichen?', a:['Ja, unter Beachtung der Regeln und mit Unterrichtung der Beteiligten','Nein, nie','Nur mit Befehl','Nur mit Zustimmung des Tf'], r:0, f:R408('408.0461','Abschnitt 1',299)},
  ]},

{ k:'sb', n:'Streckenbuch', ic:'SB', farbe:'g',
  kurz:'Das Streckenbuch enthält die örtlichen Regeln deiner Betriebsstelle. Die 408 verweist an sehr vielen Stellen darauf („… im Streckenbuch bestimmt“).',
  teile:[
   {h:'Beispiele, was im Streckenbuch geregelt ist', pts:[
     {t:'Abgrenzung der Verantwortung, wenn mehrere Mitarbeiter gemeinsam arbeiten.', f:R408('408.0111','Abschnitt 3',53)},
     {t:'Ob und wo du dich bei Arbeitsaufnahme und Arbeitsschluss melden musst.', f:R408('408.0111','Abschnitt 5',53)},
     {t:'In welcher Unterlage Arbeitsübergabe und -übernahme bescheinigt werden.', f:R408('408.0111','Abschnitt 6 (1)',53)},
     {t:'Die Kontaktstelle bei unterbrochener Arbeitszeit und wo zu übergebende Unterlagen hinterlegt werden.', f:R408('408.0111','Abschnitt 7',54)},
     {t:'Wann und wie die Uhrzeit verglichen wird.', f:R408('408.0111','Abschnitt 9',55)},
     {t:'Besondere Regeln für Zugmeldebuch und Fernsprechbuch sowie die Stelle, an der abgeschlossene Unterlagen aufbewahrt werden.', f:R408('408.0203','Abschnitt 2 b), 3 b), 4',60)},
     {t:'Die Fernsprechverbindung für Zugmeldungen.', f:R408('408.0221','Abschnitt 1 (2)',75)},
     {t:'Die Abkürzung der Betriebsstelle für die eindeutige Kennung von Befehlen.', f:R408('408.0411','Abschnitt 2.3',186)},
     {t:'Die Stellen, die über Anordnungen über den Zugverkehr zu benachrichtigen sind.', f:R408('408.0401','Abschnitt 2 (1) d)',168)},
     {t:'Zugelassene Zugstraßen für durchfahrende Züge des Gelegenheitsverkehrs.', f:R408('408.0211','Abschnitt 2 (1)',71)},
     {t:'Grundstellung von Weichen oder Gleissperren, wo sie ausnahmsweise nötig ist.', f:R408('408.0131','Abschnitt 1',57)},
   ]},
  ],
  muster:[], vordruck:[],
  fragen:[
   {q:'Wo ist geregelt, wann und wie du die Uhrzeit vergleichst?', a:['Im Streckenbuch','Im Fernsprechbuch','In der 301','Im Fahrplan für Zugmeldestellen'], r:0, f:R408('408.0111','Abschnitt 9',55)},
   {q:'Wo steht, in welcher Unterlage du die Arbeitsübernahme bescheinigst?', a:['Im Streckenbuch','Im Befehlsvordruck','Im Arbeits- und Störungsbuch','Nirgends'], r:0, f:R408('408.0111','Abschnitt 6 (1)',53)},
   {q:'Woher nimmst du die Abkürzung für die eindeutige Kennung eines Befehls?', a:['Aus dem Streckenbuch','Aus dem Fahrplan','Vom Tf','Frei gewählt'], r:0, f:R408('408.0411','Abschnitt 2.3',186)},
  ]},

{ k:'ueb', n:'Dienstübergabe und Uhrzeit', ic:'⏱', farbe:'b',
  kurz:'Was bei Schichtwechsel, unterbrochener Arbeitszeit und der Zeitumstellung (MESZ) zu tun und einzutragen ist.',
  teile:[
   {h:'Schichtwechsel', pts:[
     {t:'Übergabe und Übernahme mit Unterschrift, Namen in Druckbuchstaben und genauer Zeit bescheinigen; alle Unterlagen übergeben; auf Besonderheiten hinweisen; der Übernehmende sieht Unterlagen und Auftragsbuch sofort ein.', f:R408('408.0111','Abschnitt 6 (1)',53)},
     {t:'Ein Mitarbeiter, der einem Fdl zugeteilt ist, darf den Stellwerksraum nur mit Zustimmung des Fdl verlassen.', f:R408('408.0111','Abschnitt 8',55)},
     {t:'Bei der ersten Zugmeldung nach Arbeitsübernahme musst du deinen Namen nennen.', f:R408('408.0221','Abschnitt 1 (3)',75)},
   ]},
   {h:'Unterbrochene Arbeitszeit', pts:[
     {t:'Beginn und Ende der Unterbrechung der Kontaktstelle (Streckenbuch) mitteilen. Bei Beginn auch ausgesetzte Fahrzeuge mit orangefarbener Tafel (Fahrzeugnummer, UN-Nummern, Tag, Zugnummer) melden. Beide Seiten weisen die Meldung nach.', f:R408('408.0111','Abschnitt 7',54)},
     {t:'Bei Ende der Unterbrechung die Kontaktstelle nach Besonderheiten fragen – erst danach Zugfahrten zulassen.', f:R408('408.0111','Abschnitt 7',54), wichtig:true},
   ]},
   {h:'Zeitumstellung (MESZ)', pts:[
     {t:'Beginn MESZ: Um 3.00 Uhr MESZ die Uhrzeit mit den zu benachrichtigenden Stellen nach der persönlichen Uhr vergleichen – Eintrag „(Uhrzeit), Uhren zeigen richtig nach MESZ“. Nach dem Umstellen der Bahnuhren: „(Uhrzeit), Bahnuhren zeigen richtig nach MESZ“.', f:R408('408.0111','Abschnitt 10 (2)',55)},
     {t:'Ende MESZ: Die Stunde 2 bis 3 Uhr gibt es doppelt – 2A (MESZ) und 2B (MEZ), z. B. „2A Uhr … Minuten“. Um 2B.00 Uhr vergleichen – Eintrag „(Uhrzeit), Uhren zeigen richtig nach MEZ“, danach „(Uhrzeit), Bahnuhren zeigen richtig nach MEZ“.', f:R408('408.0111','Abschnitt 10 (3)',55)},
     {t:'Geräte mit Zeitausdruck zeigen während der Umstellung eine falsche Zeit; danach Probedruck. Weichen Uhren nach der Umstellung ab, gilt die persönliche Uhr.', f:R408('408.0111','Abschnitt 10 (5), (6)',56)},
   ]},
  ],
  muster:[{img:'m054_1.png', cap:'Arbeitsaufnahme „Vo Arbeitsaufnahme 5.35 Vogel“, Übergabe „überg 12.25 übern Vogel Schulz“ und „Arbeitsschluss 23:30 Heinze“', f:R408('408.0111','Abschnitt 6 (3)',54), art:'regel'}],
  vordruck:[],
  fragen:[
   {q:'Was musst du nach dem Ende einer unterbrochenen Arbeitszeit tun, bevor du Zugfahrten zulässt?', a:['Die Kontaktstelle nach Besonderheiten fragen','Nur die Uhr stellen','Den Tf anrufen','Nichts'], r:0, f:R408('408.0111','Abschnitt 7',54)},
   {q:'Wie wird die doppelte Stunde am Ende der MESZ bezeichnet?', a:['2A und 2B','2 und 2+','2a und 3a','Gar nicht'], r:0, f:R408('408.0111','Abschnitt 10 (3)',55)},
   {q:'Welcher Eintrag folgt beim Beginn der MESZ um 3.00 Uhr nach dem Uhrzeitvergleich?', a:['„(Uhrzeit), Uhren zeigen richtig nach MESZ“','„Sommerzeit ok“','„Uhren umgestellt“','Kein Eintrag'], r:0, f:R408('408.0111','Abschnitt 10 (2)',55)},
   {q:'Wann darfst du bei durchgehender Arbeitszeit deinen Arbeitsplatz verlassen?', a:['Wenn der Übernehmende die Übernahme bescheinigt hat','Sobald er im Raum ist','Pünktlich zum Schichtende','Nach der letzten Zugmeldung'], r:0, f:R408('408.0111','Abschnitt 6 (2)',53)},
  ]},

{ k:'asb', n:'Arbeits- und Störungsbuch', ic:'A+S', farbe:'r',
  kurz:'Hier werden Arbeiten und Störungen an der Signalanlage eingetragen, unter anderem von der Fachkraft. Viele Regeln der 408 hängen an so einem Eintrag.',
  hinweis:'Wie das Buch aufgebaut ist und wie du als Fdl Störungen einträgst (Spalten, Wortlaut), steht im allgemeinen Teil der 482 („Signalanlagen bedienen“). Diese Richtlinie fehlt noch in deinen Unterlagen. Deshalb zeige ich hier nur, was die 408 und die 482.0009 belegen. Schick mir diesen Teil, dann ergänze ich Muster und Fragen.',
  teile:[
   {h:'Was ein Eintrag der Fachkraft bewirkt', pts:[
     {t:'Rückmelden ist einzuführen, wenn die Fachkraft es im Arbeits- und Störungsbuch angeordnet hat.', f:R408('408.0243','Abschnitt 1 (1) d)',99)},
     {t:'Rückmelden wegen vorzeitig frei gewordener Streckenblockeinrichtungen o. Ä.: Zum Aufheben muss im Arbeits- und Störungsbuch außerdem das Ende der Arbeiten eingetragen sein.', f:R408('408.0243','Abschnitt 1 (4) a)',100)},
     {t:'Hauptsignal bei abgebundenen Weichen, Gleissperren oder Riegeln: nur auf Fahrt stellen, wenn die Fachkraft im Arbeits- und Störungsbuch dies für zulässig oder die Signalabhängigkeit für aufgehoben erklärt hat.', f:R408('408.0601','Abschnitt 4',395), wichtig:true},
     {t:'Bahnhofsblock gestört: Das Ankündigen der Blockbedienung darf erst aufgehoben werden, nachdem die Fachkraft die Beseitigung der Störung eingetragen hat.', f:R408('408.0621','Abschnitt 1 (2)',403)},
     {t:'Gleisfreimeldeanlage gestört: Sie gilt so lange als gestört, bis die Fachkraft im Arbeits- und Störungsbuch die Beseitigung der Störung eingetragen hat (oder die Bedingungen nach Befahren erfüllt sind).', f:R408('408.0625','Abschnitt 1',409)},
   ]},
   {h:'Hilfsbedienungen', pts:[
     {t:'Hilfsbedienungen können u. a. bei Arbeiten an der Signalanlage gemäß Eintrag im Arbeits- und Störungsbuch nötig werden.', f:F('Ril 482.0009','Hilfsbedienung','r4820009',9)},
     {t:'Hilfsbedienungen sind besonders nachzuweisen durch Begründungen: im Nachweis der Zählwerke, auf dem Störungsdrucker, in der Kommunikationsanzeige oder im Arbeits- und Störungsbuch nach dem Lösen von Überwachungssiegeln.', f:F('Ril 482.0009','Hilfsbedienung','r4820009',9), wichtig:true},
     {t:'Überwachungssiegel sind an Bedieneinrichtungen, die nur nach erfüllten betrieblichen Voraussetzungen für eine Hilfsbedienung gelöst werden dürfen. Im Sp Dr 60 z. B. am Ersatzschlüsselkasten, an Ersatzschlüsseln, Handkurbel und Spannungsabschalter.', f:F('Ril 482.9009','§ 2 (1) b)','r4829009',11)},
   ]},
  ],
  muster:[], vordruck:[],
  fragen:[
   {q:'Weichen einer Fahrstraße sind abgebunden. Wann darfst du das Hauptsignal auf Fahrt stellen?', a:['Wenn die Fachkraft es im Arbeits- und Störungsbuch für zulässig oder die Signalabhängigkeit für aufgehoben erklärt hat','Sobald die Weichen richtig liegen','Nach Rücksprache mit dem Tf','Nie'], r:0, f:R408('408.0601','Abschnitt 4',395)},
   {q:'Bis wann gilt eine gestörte Gleisfreimeldeanlage (Gleisstromkreise) als gestört, wenn kein Fahrzeug durchgefahren ist?', a:['Bis die Fachkraft die Beseitigung im Arbeits- und Störungsbuch eingetragen hat','Eine Stunde','Bis zum Schichtende','Bis der Melder wieder dunkel ist'], r:0, f:R408('408.0625','Abschnitt 1',409)},
   {q:'Wo wird eine Hilfsbedienung nach dem Lösen eines Überwachungssiegels begründet?', a:['Im Arbeits- und Störungsbuch','Im Fahrplan für Zugmeldestellen','Im Befehl','Nirgends'], r:0, f:F('Ril 482.0009','Hilfsbedienung','r4820009',9)},
   {q:'Wer kann im Arbeits- und Störungsbuch das Rückmelden anordnen?', a:['Die Fachkraft','Der Tf','Der Zugführer','Der Kunde'], r:0, f:R408('408.0243','Abschnitt 1 (1) d)',99)},
  ]},

{ k:'zw', n:'Nachweis der Zählwerke', ic:'Σ', farbe:'y',
  kurz:'Zählwerke zählen nachweispflichtige Bedienhandlungen (Hilfsbedienungen). Jeder Zählerstand muss begründet werden.',
  hinweis:'Wie der Nachweis der Zählwerke als Vordruck aussieht und wie genau eingetragen wird, steht ebenfalls im allgemeinen Teil der 482, der noch fehlt. Bis dahin hier nur die belegten Grundlagen.',
  teile:[
   {h:'Grundlagen', pts:[
     {t:'Das Zählwerk ist eine technische Einrichtung zum Zählen nachweispflichtiger Bedienhandlungen.', f:F('Ril 482.0009','Zählwerk','r4820009',14)},
     {t:'Hilfsbedienungen übertragen die Sicherheitsverantwortung ganz oder teilweise auf den Bediener. Sie dürfen nicht zur Beschleunigung des Betriebs ausgeführt werden. Vorher prüfen, dass die nötigen betrieblichen Maßnahmen durchgeführt sind.', f:F('Ril 482.0009','Hilfsbedienung','r4820009',9), wichtig:true},
     {t:'Hilfsbedienungen sind durch Begründungen im Nachweis der Zählwerke (oder Störungsdrucker, Kommunikationsanzeige, Arbeits- und Störungsbuch) nachzuweisen.', f:F('Ril 482.0009','Hilfsbedienung','r4820009',9)},
   ]},
   {h:'Im Sp Dr 60 (Kleinstadt)', pts:[
     {t:'Bedienungen mit wichtigen Außentasten (z. B. Fahrstraßenhilfstaste, Weichenhilfstaste, Ersatzsignalgruppentaste) werden von Einzelzählwerken oder vom Störungsdrucker registriert, zum Teil zusätzlich vom Gesamtzählwerk.', f:F('Ril 482.9009','§ 2 (2)','r4829009',11)},
     {t:'Der Störungsdrucker ersetzt die Einzelzählwerke; für bestimmte Hilfsbedienungen sind handschriftliche Ergänzungen nötig. Ist er ausgeschaltet, zählt das Störungsdruckerzählwerk, das Ausschalten zählt das Störungsdruckerumschaltzählwerk.', f:F('Ril 482.9009','§ 2 (3)','r4829009',11)},
     {t:'Eine Liste aller Zählwerke mit Abkürzungen (z. B. AzGrZ, BLZ, DHZ, EAZ, GAZ) steht im Verzeichnis der Tasten, Melder und Zählwerke.', f:F('Ril 482.9009','Verzeichnis','r4829009',5)},
   ]},
  ],
  muster:[], vordruck:[],
  fragen:[
   {q:'Was zählt ein Zählwerk?', a:['Nachweispflichtige Bedienhandlungen','Alle Zugfahrten','Die Arbeitsstunden','Die Achsen eines Zuges'], r:0, f:F('Ril 482.0009','Zählwerk','r4820009',14)},
   {q:'Darfst du eine Hilfsbedienung ausführen, um den Betrieb zu beschleunigen?', a:['Nein, grundsätzlich nicht','Ja, wenn es eilt','Ja, bei Verspätung','Nur nachts'], r:0, f:F('Ril 482.0009','Hilfsbedienung','r4820009',9)},
   {q:'Was ersetzt im Sp Dr 60 die Einzelzählwerke, wenn er eingeschaltet ist?', a:['Der Störungsdrucker','Das Zugmeldebuch','Der Zugnummerndrucker','Das Fernsprechbuch'], r:0, f:F('Ril 482.9009','§ 2 (3)','r4829009',11)},
  ]},

{ k:'vu', n:'Verschlussunterlagen', ic:'VU', farbe:'g',
  kurz:'Verschlussplan, Verschlusskartei und Bildkartei gehören zu den Verschlussunterlagen (so steht es in deiner Lernkartei, Modul 3 und Modul 10). Nach ihnen richtet sich, welche Fahrten sich ausschließen und was für eine Fahrt gesichert sein muss. Wie Plan, Kartei und Bildkartei aufgebaut sind und wie man sie liest, steht in deinen Richtlinien nicht – dafür brauche ich Fotos oder Unterlagen aus dem Unterricht. Bis dahin erfinde ich nichts.',
  teile:[
   {h:'Wo sie liegen', pts:[
     {t:'Im Betriebsraum liegen für den Bediener u. a. die Verschlussunterlagen (auch als Kartei).', f:F('Ril 482.9009','§ 1 (16)','r4829009',10)},
   ]},
   {h:'Wie du sie anwendest', pts:[
     {t:'Fahrten, die sich nach den Verschlussunterlagen ausschließen, darf der Fdl auf Signal Zs 1, Zs 7, Zs 8, Sh 1, Ts 3, Befehl oder mündlichen Auftrag nicht gleichzeitig zulassen.', f:R408('408.0455','Abschnitt 3 (1)',289), wichtig:true},
   ]},
   {h:'Noch offen (bitte Unterlagen schicken)', pts:[
     {t:'Verschlussplan, Verschlusskartei und Bildkartei: Aufbau, wie man sie liest, Beispiele mit Erklärung. In 408, 482.0009, 482.9009 und 482.9021 stehen sie nur als Namen bzw. als „Verschlussunterlagen (auch als Kartei)“.', f:F('Ril 482.9009','§ 1 (16)','r4829009',10)},
   ]},
  ],
  muster:[], vordruck:[],
  fragen:[
   {q:'Fahrten schließen sich nach den Verschlussunterlagen aus. Darfst du sie auf Zs 1 oder Befehl gleichzeitig zulassen?', a:['Nein','Ja, wenn es eilt','Ja, mit Zs 1 schon','Nur nachts'], r:0, f:R408('408.0455','Abschnitt 3 (1)',289)},
   {q:'Wo liegen im Sp Dr 60 die Verschlussunterlagen für den Bediener?', a:['Im Betriebsraum, auch als Kartei','Nur in der Betriebszentrale','Im Führerraum des Zuges','Gar nicht, es gibt nur den Stelltisch'], r:0, f:F('Ril 482.9009','§ 1 (16)','r4829009',10)},
  ]},

{ k:'offen', n:'Noch nicht in deinen Unterlagen', ic:'?', farbe:'g', offen:true,
  kurz:'Zu diesen Arbeitsmitteln habe ich in deinen Richtlinien nichts Belastbares gefunden. Ich erfinde nichts – schick mir die passenden Unterlagen oder Fotos aus dem Unterricht.',
  teile:[
   {h:'Fehlt noch', pts:[
     {t:'Nachweis der vorübergehenden Änderungen – der Begriff steht so nicht in deinen Richtlinien. Verwandt sind die Anordnungen über den Zugverkehr (408.0401) und die „Zusammenstellung der vorübergehenden La“ (Abkürzung in der 408).', f:R408('408.0054','Abkürzungen',19)},
     {t:'Fernsprechbuch klein und groß – in der 408 gibt es nur Vordruck V41.', f:R408('408.0203','Abschnitt 3',60)},
     {t:'Aufbau des Arbeits- und Störungsbuchs und des Nachweises der Zählwerke (allgemeiner Teil der 482).', f:F('Ril 482.0009','Hilfsbedienung','r4820009',9)},
   ]},
   {h:'Weitere Unterlagen im Betriebsraum (Sp Dr 60)', pts:[
     {t:'Die Verschlussunterlagen (auch als Kartei), die Bestimmungen über das Sichern von Fahrwegen für Fahrten ohne Hauptsignal oder bei gestörtem Hauptsignal und die betrieblichen Anweisungen bei Ausfall der Stelltischausleuchtung.', f:F('Ril 482.9009','§ 1 (16)','r4829009',10)},
   ]},
  ],
  muster:[], vordruck:[], fragen:[]},
];
