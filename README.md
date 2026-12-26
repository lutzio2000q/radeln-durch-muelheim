# Radeln durch Mülheim

Ein 3D-Fahrradspiel im Browser: frei durch ganz Mülheim an der Ruhr fahren, Start ist der Heißener Marktplatz. Es läuft auf Computer, Tablet und Handy, ohne Anmeldung und ohne Installation.

Hier liegt nur das fertige Spiel. Beim Spielen wird nichts von anderen Diensten geladen. Ausnahme ist „Zusammen fahren“ für bis zu acht Leute: Dafür verbinden sich die Browser direkt miteinander, den ersten Kontakt vermitteln [PeerJS](https://peerjs.com) und ein STUN-Server von Google. Mitfahrende und diese Dienste können dabei die Internetadresse sehen.

## Tasten

Pfeile oder WASD fahren, Umschalt kräftig treten, Leertaste bremsen, `M` Stadtplan, `C` Kamera, `L` Tageszeit und Wetter, `B` klingeln, `N` Ton an und aus, `R` zurück auf den Weg, `T` zusammen fahren, `G` Grafikstufe, `Esc` anhalten und Menü. Auf dem Handy erscheinen Lenkknauf, „Treten“ und „Bremse“.

## Quellen und Lizenzen

- Karte: © OpenStreetMap-Mitwirkende, [ODbL](https://www.openstreetmap.org/copyright). Die daraus abgeleiteten Dateien in `daten/` stehen ebenfalls unter der ODbL.
- Straßennamen, Erläuterungen und Stadtteile: Datenquelle: Stadt Mülheim an der Ruhr – open.muelheim-ruhr.de, [CC BY 3.0 DE](https://creativecommons.org/licenses/by/3.0/de/), aufbereitet.
- Radverkehrsnetz und Knotenpunkte: Radverkehrsnetz NRW, Ministerium für Umwelt, Naturschutz und Verkehr des Landes Nordrhein-Westfalen, [Datenlizenz Deutschland – Zero – Version 2.0](https://www.govdata.de/dl-de/zero-2-0), aufbereitet. Namen und Verlauf der Themenrouten und die Standorte kartierter Wegweiser stammen aus OpenStreetMap (ODbL).
- Gelände: Digitales Geländemodell DGM1, [Geobasis NRW](https://www.opengeodata.nrw.de/produkte/geobasis/hm/dgm1_tiff/dgm1_tiff/), [Datenlizenz Deutschland – Zero – Version 2.0](https://www.govdata.de/dl-de/zero-2-0), aufbereitet von [Mapterhorn](https://mapterhorn.com/attribution/).
- Einzelbäume: [Regionalverband Ruhr](https://www.rvr.ruhr), Einzelbäume 2024 ([Kartendienst](https://geodaten.metropoleruhr.de/einzelbaum/einzelbaum_2024?SERVICE=WMS&REQUEST=GetCapabilities)), [Datenlizenz Deutschland – Namensnennung – Version 2.0](https://www.govdata.de/dl-de/by-2-0). Lage, Höhe und Krone gerundet, Stämme verschoben, Arten ergänzt.
- Gebäudehöhen: [ETHOS.BUILDA 1.0.0](https://doi.org/10.5281/zenodo.11845992) (Dabrock, Pflugradt, Weinand, Stolten 2024), [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). Darin enthalten: 3D-Gebäudemodell LoD2, Geobasis NRW, Stand April 2022, [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0), bearbeitet.
- Haltestellen und Fahrpläne: Verkehrsverbund Rhein-Ruhr (VRR AöR), [Soll-Fahrplandaten](https://opendata.ruhr/dataset/soll-fahrplandaten-vrr), Ausgabe Dezember 2026, [Creative Commons Namensnennung (CC BY)](https://opendefinition.org/licenses/cc-by/), für Mülheim ausgewählt, Namen ausgeschrieben, Lage und Linienwege an OpenStreetMap angepasst. Ohne Gewähr; es gibt keine Echtzeitdaten.
- Oberflächen und Himmel: [Poly Haven](https://polyhaven.com) und [ambientCG](https://ambientcg.com), CC0.
- Baummodelle: erzeugt mit [ez-tree](https://github.com/dgreenheck/ez-tree), MIT.
- 3D-Technik: [three.js](https://threejs.org), MIT.
- Zusammen fahren: [PeerJS](https://peerjs.com), MIT. Schrift: Overpass, [SIL Open Font License 1.1](https://openfontlicense.org). Lizenztexte in `fremd/`.

Vereinfacht oder erfunden sind die Zeichen der Themenrouten (eigene Schildchen statt der Logos), die Standorte der meisten Radwegweiser, Fassaden, viele Farben, parkende Autos, ein Teil der Laternen, Baumarten, Büsche und Kirchtürme.
