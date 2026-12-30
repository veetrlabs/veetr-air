# Veetr Air · kryt s externí anténou

Mechanický návrh pro [desku Veetr Air](../pcb/) s externí anténou.

- Air-SMA-test.stl obsahuje části dna a víka s vývody a vzorek stěny pro průchodku. Jako první vytiskněte z PETG ve stejné orientaci a se stejným nastavením jako celý kryt. Ověřte vůle, přemostění a uchycení průchodky.
- Air-SMA-full.stl obsahuje otevřený kryt s pantem a dvě lišty displeje. Tisková plocha cca 248 × 203 mm bez lemu. Skořepina bez lišt má půdorys při tisku 248 × 150 mm. Pant tiskněte propojený. Lišty displeje upevněte na sloupky základny až po zkoušce nasucho. Kabel displeje veďte mimo pant.
- Pro USB-C, RJ45 a SERV je před deskou přidaných 40 mm. Výchozí trasa vede dnem s krátkými úhlovými koncovkami směrem ke stěně. Před montáží ověřte rozměry koncovek, přístup k západce RJ45 a prostor za krabičkou. Alternativně veďte kabel rovně boční stěnou. Směry lze kombinovat.
- Před osazením oddělte jen potřebné záslepky. Každá má čtyři můstky 1 × 0,8 mm. Na boku jsou dva v každé polovině krytu. Odstraňte otřepy a ověřte, že se při zavírání kabel neskřípne. Malé průřezy mezi LAN a SERV jsou pro vázací pásek.
- Otvor Ø 6,6 mm ve 2mm stěně je pro panelový SMA konektor. Koaxiální propojka a anténa se pořizují zvlášť. Vyberte podle skutečného konektoru modulu, délky, poloměru ohybu, typu SMA a parametrů antény. Model nezahrnuje rezervu délky koaxu ani toleranci matice. Po změně antény ověřte rádiové vlastnosti celé sestavy.

Spusťte `python3 case.py` s numpy a manifold3d. Generátor kontroluje sítě STL, nominální obálky součástek, průchodnost vývodů a pohyb víka po 1° s uvolněnými západkami. Výsledek vyžaduje fyzický test.
