/* Fahrt frei – Signale (nur die Signale aus Selmans Liste). Bilder: Originale aus der Ril 301 (gen/sig/*.png).
   v = Ansichten. d = Tageszeichen/Bild, nt = Nachtzeichen (eigenes Bild), licht:true = Lichtsignal (Tag und Nacht gleich),
   ton = Hörsignal. alt = weitere Formen aus der 301. own:true = Bild selbst erstellt (301 hat keins). */
const SIGGROUPS=['Hauptsignale','Vorsignale','Zusatzsignale','Schutzsignale','Rangiersignale','Signale am Zug','Weitere Signale','Nebensignale (Ne)','Mastschilder'];
const SIGS=[
 {k:'hp0',n:'Hp 0',g:'Hauptsignale',sec:'Signal Hp 0',mod:'301.0101',v:[
   {l:'Formsignal',d:'hp0_tag',nt:'hp0_nacht'},
   {l:'Lichtsignal',d:'hp0_licht',licht:true,alt:[{i:'hp0_licht2',c:'Zwei rote Lichter nebeneinander'}]}]},
 {k:'hp1',n:'Hp 1',g:'Hauptsignale',sec:'Signal Hp 1',mod:'301.0101',v:[
   {l:'Formsignal',d:'hp1_tag',nt:'hp1_nacht'},{l:'Lichtsignal',d:'hp1_licht',licht:true}]},
 {k:'hp2',n:'Hp 2',g:'Hauptsignale',sec:'Signal Hp 2',mod:'301.0101',v:[
   {l:'Formsignal',d:'hp2_tag',nt:'hp2_nacht'},{l:'Lichtsignal',d:'hp2_licht',licht:true}]},
 {k:'ks1',n:'Ks 1',g:'Hauptsignale',sec:'Signal Ks 1',mod:'301.0102',v:[
   {l:'Lichtsignal',d:'ks1_licht',licht:true,alt:[{i:'ks1_blink',c:'Grünes Blinklicht mit Zs 3v'}]}]},
 {k:'ks2',n:'Ks 2',g:'Hauptsignale',sec:'Signal Ks 2',mod:'301.0102',v:[{l:'Lichtsignal',d:'ks2_licht',licht:true}]},

 {k:'vr0',n:'Vr 0',g:'Vorsignale',sec:'Signal Vr 0',mod:'301.0201',v:[
   {l:'Formsignal',d:'vr0_tag',nt:'vr0_nacht',ntalt:[{i:'vr0_nacht1',c:'Nur ein gelbes Licht (DV 301, Vorsignal nicht am Hauptsignal)'}]},
   {l:'Lichtsignal',d:'vr0_licht',licht:true,alt:[{i:'vr0_lichths',c:'Am Mast eines Hauptsignals'}]}]},
 {k:'vr1',n:'Vr 1',g:'Vorsignale',sec:'Signal Vr 1',mod:'301.0201',v:[
   {l:'Formsignal',d:'vr1_tag',nt:'vr1_nacht',ntalt:[{i:'vr1_nacht1',c:'Nur ein grünes Licht (DV 301, Vorsignal nicht am Hauptsignal)'}]},
   {l:'Lichtsignal',d:'vr1_licht',licht:true,alt:[{i:'vr1_lichths',c:'Am Mast eines Hauptsignals'}]}]},
 {k:'vr2',n:'Vr 2',g:'Vorsignale',sec:'Signal Vr 2',mod:'301.0201',v:[
   {l:'Formsignal',d:'vr2_tag',nt:'vr2_nacht',ntalt:[{i:'vr2_nacht1',c:'Grün und nach rechts steigend Gelb (DV 301)'}]},
   {l:'Lichtsignal',d:'vr2_licht',licht:true,alt:[{i:'vr2_lichths',c:'Grün und nach rechts steigend Gelb (DV 301)'}]}]},

 {k:'zs1',n:'Zs 1',g:'Zusatzsignale',sec:'Signal Zs 1',mod:'301.0301',v:[
   {l:'Lichtsignal',d:'zs1_licht',licht:true,alt:[{i:'zs1_blink',c:'Ein weißes Blinklicht'}]}]},
 {k:'zs2',n:'Zs 2',g:'Zusatzsignale',sec:'Signal Zs 2 ',mod:'301.0301',v:[{l:'Lichtsignal',d:'zs2_licht',licht:true}]},
 {k:'zs2v',n:'Zs 2v',g:'Zusatzsignale',sec:'Signal Zs 2v',mod:'301.0301',v:[{l:'Lichtsignal',d:'zs2v_licht',licht:true}]},
 {k:'zs3',n:'Zs 3',g:'Zusatzsignale',sec:'Signal Zs 3 ',mod:'301.0301',v:[
   {l:'Formsignal',d:'zs3_form',alt:[{i:'zs3_form2',c:'Bei beschränktem Raum: Spitze nach oben'}]},{l:'Lichtsignal',d:'zs3_licht',licht:true}]},
 {k:'zs3v',n:'Zs 3v',g:'Zusatzsignale',sec:'Signal Zs 3v',mod:'301.0301',v:[
   {l:'Formsignal',d:'zs3v_form'},{l:'Lichtsignal',d:'zs3v_licht',licht:true}]},
 {k:'zs6',n:'Zs 6',g:'Zusatzsignale',sec:'Signal Zs 6',mod:'301.0301',v:[
   {l:'Formsignal',d:'zs6_form'},{l:'Lichtsignal',d:'zs6_licht',licht:true,alt:[{i:'zs6_licht2',c:'DV 301: Enden nicht abgewinkelt'}]}]},
 {k:'zs7',n:'Zs 7',g:'Zusatzsignale',sec:'Signal Zs 7',mod:'301.0301',v:[{l:'Lichtsignal',d:'zs7_licht',licht:true}]},
 {k:'zs8',n:'Zs 8',g:'Zusatzsignale',sec:'Signal Zs 8',mod:'301.0301',v:[
   {l:'Lichtsignal',d:'zs8_licht',licht:true,alt:[{i:'zs8_licht2',c:'Weißblinkender Lichtstreifen, von rechts nach links steigend'}]}]},
 {k:'zs10',n:'Zs 10',g:'Zusatzsignale',sec:'Signal Zs 10',mod:'301.0301',v:[
   {l:'Formsignal',d:'zs10_form'},{l:'Lichtsignal',d:'zs10_licht',licht:true}]},
 {k:'zs12',n:'Zs 12',g:'Zusatzsignale',sec:'Signal Zs 12',mod:'301.0301',v:[{l:'Formsignal',d:'zs12_form'}]},
 {k:'zs13',n:'Zs 13',g:'Zusatzsignale',sec:'Signal Zs 13',mod:'301.0301',v:[
   {l:'Formsignal',d:'zs13_form'},{l:'Lichtsignal',d:'zs13_licht',licht:true}]},

 {k:'sh0',n:'Sh 0',g:'Schutzsignale',sec:'Signal Sh 0',mod:'301.0601',v:[{l:'Formsignal',d:'sh0_form'}]},
 {k:'sh1',n:'Sh 1',g:'Schutzsignale',sec:'Signal Sh 1',mod:'301.0601',v:[
   {l:'Formsignal',d:'sh1_form'},{l:'Lichtsignal',d:'sh1_licht',licht:true}]},
 {k:'sh2',n:'Sh 2',g:'Schutzsignale',sec:'Signal Sh 2',mod:'301.0601',v:[{l:'Scheibe',d:'sh2_tag',nt:'sh2_nacht'}]},
 {k:'sh3',n:'Sh 3',g:'Schutzsignale',sec:'Signal Sh 3',mod:'301.0601',v:[{l:'Handsignal',d:'sh3_tag',nt:'sh3_nacht'}]},
 {k:'sh5',n:'Sh 5',g:'Schutzsignale',sec:'Signal Sh 5',mod:'301.0601',v:[{l:'Hörsignal',d:'sh5_toene',ton:true}]},

 {k:'ra1',n:'Ra 1',g:'Rangiersignale',sec:'Signal Ra 1',mod:'301.0701',v:[{l:'Handsignal',d:'ra1_tag',nt:'ra1_nacht'},{l:'Hörsignal',d:'ra1_ton',ton:true}]},
 {k:'ra2',n:'Ra 2',g:'Rangiersignale',sec:'Signal Ra 2',mod:'301.0701',v:[{l:'Handsignal',d:'ra2_tag',nt:'ra2_nacht'},{l:'Hörsignal',d:'ra2_ton',ton:true}]},
 {k:'ra3',n:'Ra 3',g:'Rangiersignale',sec:'Signal Ra 3',mod:'301.0701',v:[{l:'Handsignal',d:'ra3_tag',nt:'ra3_nacht'},{l:'Hörsignal',d:'ra3_ton',ton:true}]},
 {k:'ra4',n:'Ra 4',g:'Rangiersignale',sec:'Signal Ra 4',mod:'301.0701',v:[{l:'Handsignal',d:'ra4_tag',nt:'ra4_nacht'},{l:'Hörsignal',d:'ra4_ton',ton:true}]},
 {k:'ra5',n:'Ra 5',g:'Rangiersignale',sec:'Signal Ra 5',mod:'301.0701',v:[{l:'Handsignal',d:'ra5_tag',nt:'ra5_nacht'},{l:'Hörsignal',d:'ra5_ton',ton:true}]},
 {k:'ra10',n:'Ra 10',g:'Rangiersignale',sec:'Signal Ra 10',mod:'301.0703',v:[{l:'Tafel',d:'ra10_form',alt:[{i:'ra10_form2',c:'Tafel ohne Aufschrift'}]}]},
 {k:'ra11',n:'Ra 11',g:'Rangiersignale',sec:'Signal Ra 11',mod:'301.0703',v:[{l:'Formsignal',d:'ra11_form',alt:[{i:'ra11b_form',c:'Ra 11b (DV 301): weißes W'}]}]},
 {k:'ra12',n:'Ra 12',g:'Rangiersignale',sec:'Signal Ra 12 (DS 301)',mod:'301.0703',v:[{l:'Zeichen',d:'ra12_form'}]},
 {k:'ra13',n:'Ra 13',g:'Rangiersignale',sec:'Signal Ra 13',mod:'301.0703',v:[{l:'Zeichen',d:'ra13_form'}]},

 {k:'zg1',n:'Zg 1',g:'Signale am Zug',sec:'Signal Zg 1',mod:'301.1101',v:[{l:'Zg 1a',d:'zg1a',zgnote:true},{l:'Zg 1b',d:'zg1b',zgnote:true}]},
 {k:'zg2',n:'Zg 2',g:'Signale am Zug',sec:'Signal Zg 2',mod:'301.1101',v:[{l:'Rote Lichter',d:'zg2'},{l:'Schilder',d:'zg2_alt'}]},
 {k:'fz2',n:'Fz 2',g:'Signale am Zug',sec:'Signal Fz 2',mod:'301.1201',v:[{l:'Fahne',d:'fz2_tag',nt:'fz2_nacht',ntown:true}]},

 {k:'ts3',n:'Ts 3',g:'Weitere Signale',sec:'Signal Ts 3',mod:'301.0401',v:[{l:'Scheibe',d:'ts3_form'}]},
 {k:'zp1',n:'Zp 1',g:'Weitere Signale',sec:'Signal Zp 1',mod:'301.0901',v:[{l:'Hörsignal',d:'zp1_ton',ton:true}]},
 {k:'el6',n:'El 6',g:'Weitere Signale',sec:'Signal El 6',mod:'301.1001',v:[{l:'Formsignal',d:'el6_form'}]},

 {k:'ne1',n:'Ne 1',g:'Nebensignale (Ne)',mod:'301.1401',sec:'Signal Ne 1',v:[{l:'Tafel',d:'ne1',alt:[{i:'ne1_km',c:'Mit Kilometerangabe'}]}]},
 {k:'ne2',n:'Ne 2',g:'Nebensignale (Ne)',mod:'301.1401',sec:'Signal Ne 2',v:[{l:'Tafel',d:'ne2',alt:[{i:'ne2_dv',c:'DV 301: dreibegriffiges Formvorsignal'},{i:'ne2_b',c:'Weitere Form aus der 301'},{i:'ne2_c',c:'Weitere Form aus der 301'},{i:'ne2_d',c:'Weitere Form aus der 301'}]}]},
 {k:'ne3',n:'Ne 3',g:'Nebensignale (Ne)',mod:'301.1401',sec:'Signal Ne 3',v:[{l:'Baken',d:'ne3_1',alt:[{i:'ne3_2',c:'Zweite Bake'},{i:'ne3_3',c:'Dritte Bake'}]}]},
 {k:'ne4',n:'Ne 4',g:'Nebensignale (Ne)',mod:'301.1401',sec:'Signal Ne 4',v:[{l:'Tafel',d:'ne4'}]},
 {k:'ne5',n:'Ne 5',g:'Nebensignale (Ne)',mod:'301.1401',sec:'Signal Ne 5',v:[{l:'Tafel',d:'ne5',alt:[{i:'ne5_2',c:'Schwarze Tafel mit weißem H'}]}]},
 {k:'ne6',n:'Ne 6',g:'Nebensignale (Ne)',mod:'301.1401',sec:'Signal Ne 6',v:[{l:'Tafel',d:'ne6'}]},
 {k:'ne7',n:'Ne 7',g:'Nebensignale (Ne)',mod:'301.1401',sec:'Signal Ne 7',v:[{l:'a) Pflugschar heben',d:'ne7a',alt:[{i:'ne7a_2',c:'Gelbe Pfeilspitze'}]},{l:'b) Pflugschar senken',d:'ne7b',alt:[{i:'ne7b_2',c:'Gelbe Pfeilspitze'}]}]},
 {k:'ne14',n:'Ne 14',g:'Nebensignale (Ne)',mod:'301.1401',sec:'Signal Ne 14',v:[{l:'Tafel',d:'ne14'}]},

 {k:'ms_wrw',n:'weiß-rot-weiß',g:'Mastschilder',ms:true,mod:'301.0003',ab:'1 (4) a)',v:[{l:'Mastschild',d:'ms_wrw'}],
   m:'Weiß-rot-weißes Mastschild an Lichthauptsignalen und Sperrsignalen.',
   x:'Lichthauptsignal (Ril 301.0003 Abschnitt 1 (4) a):\nAn einem Halt zeigenden oder gestörten Lichthauptsignal, das gekennzeichnet ist durch ein weiß-rot-weißes Mastschild, darf ein Zug nur auf Ersatzsignal, Vorsichtsignal, Gegengleisfahrt-Ersatzsignal, Befehl oder – bei Signal Zs 12 – auf mündlichen bzw. fernmündlichen Auftrag vorbeifahren.\nRangierfahrten dürfen nur mit Zustimmung des zuständigen Wärters am Signal vorbeifahren.\nSperrsignal (Ril 301.0003 Abschnitt 3 (3) b):\nAn einem Halt zeigenden Sperrsignal (Lichtsignal) mit weiß-rot-weißem Mastschild darf ein Zug nur auf Befehl vorbeifahren.\nRangierfahrten dürfen nur mit Zustimmung des zuständigen Weichenwärters am Signal vorbeifahren.'},
 {k:'ms_wgwgw',n:'weiß-gelb-weiß-gelb-weiß',g:'Mastschilder',ms:true,mod:'301.0003',ab:'1 (4) b)',v:[{l:'Mastschild',d:'ms_wgwgw'}],
   m:'Weiß-gelb-weiß-gelb-weißes Mastschild an Lichthauptsignalen.',
   x:'Ril 301.0003 Abschnitt 1 (4) b):\nAn einem Halt zeigenden oder gestörten Lichthauptsignal, das gekennzeichnet ist durch ein weiß-gelb-weiß-gelb-weißes Mastschild, darf ein Zug, wenn nach dem Anhalten vor diesem Signal eine Verständigung mit dem Fahrdienstleiter nicht möglich ist, ohne Zustimmung vorbeifahren und müssen bis zum nächsten Hauptsignal auf Sicht fahren.'},
 {k:'ms_punkte',n:'weiß mit zwei schwarzen Punkten',g:'Mastschilder',ms:true,mod:'301.0003',ab:'3 (3) a)',v:[{l:'Mastschild',d:'ms_punkte'}],
   m:'Weißes Mastschild mit zwei schwarzen Punkten an Sperrsignalen (Lichtsignal).',
   x:'Ril 301.0003 Abschnitt 3 (3) a):\nAn einem Halt zeigenden Sperrsignal (Lichtsignal), das gekennzeichnet ist durch ein weißes Mastschild mit zwei schwarzen Punkten, darf ein Zug nur auf Befehl vorbeifahren.\nEin mit diesem Mastschild gekennzeichnetes Sperrsignal (Lichtsignal), das erloschen ist, hat für Zugfahrten keine Bedeutung.\nRangierfahrten dürfen nur mit Zustimmung des zuständigen Weichenwärters am Signal vorbeifahren.'},
 {k:'ms_dreieck',n:'gelbes Dreieck (Vorsignalfunktion)',g:'Mastschilder',ms:true,mod:'301.0003',ab:'1 (4) c)',v:[{l:'Mastschild',d:'ms_dreieck',alt:[{i:'ms_c1',c:'Unter weiß-rot-weißem Mastschild'},{i:'ms_c2',c:'Unter weiß-gelb-weiß-gelb-weißem Mastschild'}]}],
   m:'Kennzeichnet die Vorsignalfunktion eines Hauptsignals.',
   x:'Ril 301.0003 Abschnitt 1 (4) c):\nEin zusätzlich zum Mastschild angebrachtes dreieckiges gelbes Mastschild mit nach unten weisender Spitze kennzeichnet die Vorsignalfunktion eines Hauptsignals.\nDas dreieckige gelbe Mastschild ist grundsätzlich unter dem Mastschild des Hauptsignals angeordnet.\nHinweis zu c) 1.:\nDer Fahrweg kann auch in ein Gleis führen, für den die Vorsignalinformation nicht zutrifft.'},
];
/* Allgemeines Wissen (bleibt drin, auch ohne eigenes Signalbild) */
const SIGKNOW=[
 {t:'Nachtzeichen der Signale',sec:'Nachtzeichen der Signale',mod:'301.0002'},
 {t:'Mastschilder (allgemein)',sec:'Mastschilder',mod:'301.0002'},
 {t:'Hauptsignale (allgemein)',sec:'Hauptsignale',mod:'301.0003'},
 {t:'Vorsignale (allgemein)',sec:'Vorsignale',mod:'301.0003'},
 {t:'Sperrsignale',sec:'Sperrsignale',mod:'301.0003'},
 {t:'Geltung der Hp-Signale',sec:'Geltung der Hp-Signale',mod:'301.0101'},
 {t:'Ks-Signale: Allgemeines',sec:'Allgemeine Bestimmungen zu den Kombinationssigna',mod:'301.0102'},
 {t:'Hl-Signale (DV 301): Allgemeines',sec:'Allgemeine Bestimmungen zu den Hl-Signalen',mod:'301.0103'},
 {t:'Sv-Signale: Allgemeines',sec:'Allgemeines',mod:'301.0104'},
 {t:'Vr-Signale: Allgemeines',sec:'Allgemeine Bestimmungen zu den Vr-Signalen',mod:'301.0201'},
 {t:'Zusatzsignale: Allgemeines',sec:'Allgemeines',mod:'301.0301'},
 {t:'Schutzsignale: Allgemeines',sec:'Allgemeines',mod:'301.0601'},
 {t:'Rangiersignale: Allgemeines',sec:'Allgemeines',mod:'301.0701'},
 {t:'Signale an Zügen: Allgemeines',sec:'Allgemeines',mod:'301.1101'},
 {t:'Begriffsbestimmungen',sec:'Begriffsbestimmungen',mod:''},
 {t:'Allgemeine Bestimmungen für Signale',sec:'Allgemeine Bestimmungen für Signale',mod:''},
 {t:'Nicht deutlich wahrnehmbare oder zweifelhafte Signale',sec:'Nicht deutlich wahrnehmbare',mod:''},
 {t:'Ungültige Signale',sec:'Ungültige Signale',mod:''},
];
