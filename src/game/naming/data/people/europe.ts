// Variantes europeas y americanas. El repertorio eslavo de Nomenclátor se distribuye por convención.
import { vocabulary } from './vocabulary';

export const europeAndAmericas = {
  latino: vocabulary('es',
    'Emiliano|Juan Camilo|José Luis|Diego Andrés|Carlos Andrés|José Manuel|Santiago|Luis Miguel|Miguel Ángel|Sebastián|' +
    'Ricardo|Fernando|Leonardo|Ángel|Andrés|Ernesto|Facundo|Diego|Rafael|Martín|Joaquín|Felipe',
    'Mariana|María Fernanda|Fernanda|Luciana|Gabriela|Ximena|María Camila|Camila|Daniela|Alejandra|Sofía|Carolina|' +
    'Jimena|Valentina|María Paz|Julieta|Belén|Natalia|Emilia|Florencia|Paulina',
    'López|García|Torres|González|Ramírez|Cruz|Hernández|Ríos|Mendoza|Guzmán|Reyes|Castro|Díaz|Medina|Moreno|Vargas|' +
    'Delgado|Fuentes|Flores|Molina|Cárdenas|Paredes|Cortés|Quispe|Vásquez|Herrera|Benítez|Castañeda|Zambrano|Carrillo|' +
    'Cabrera|Ospina|Espinoza|Martínez|Soto',
    { order: 'double' }),
  brasil: vocabulary('pt',
    'João Pedro|Gustavo|Gabriel|Paulo|Lucas|João|Carlos|Rafael|José|Pedro|Miguel|Vinícius|Bruno|Matheus|Marcelo|Luiz|' +
    'Antônio|Guilherme|Tiago|Carlos Eduardo|Thiago|Caio|Felipe|Vitor',
    'Maria Aparecida|Ana Clara|Ana Júlia|Paula|Beatriz|Patrícia|Júlia|Fernanda|Camila|Renata|Juliana|Gabriela|Mariana|' +
    'Amanda|Bruna|Letícia|Ana Paula|Luana|Márcia|Vitória|Alessandra',
    'da Silva|Santos|de Oliveira|Souza|Rodrigues|Ferreira|Alves|Pereira|Lima|Gomes|Costa|Ribeiro|Martins|Carvalho|' +
    'Silva|Almeida|Lopes|Fernandes|Barbosa|Melo|Araújo|Nascimento|Rocha|Moreira|Teixeira|dos Santos|Ramos|Batista|' +
    'Castro|Andrade|Alves de Souza|Duarte|Cardoso',
    { order: 'portuguese' }),
  neerlandes: vocabulary('nl',
    'Daan|Bram|Joris|Pieter|Jan|Maarten|Willem|Thijs|Luuk|Wouter|Sander|Lars|Hendrik',
    'Sanne|Femke|Marieke|Anne|Anouk|Eva|Iris|Ilse|Lotte|Lieke|Sofie|Noor|Annelies',
    'de Jong|Jansen|de Vries|van den Berg|van Dijk|Bakker|Visser|Smit|Meijer|de Boer|Mulder|de Groot|de Bruin|Bos|' +
    'Vermeer|van Loon|Willems|van der Meer',
  ),
  fines: vocabulary('fi',
    'Juha|Mikko|Eero|Jari|Timo|Lauri|Petri|Olli|Antti|Joonas|Onni|Sami|Ville',
    'Aino|Sanna|Marja|Anni|Laura|Kaisa|Liisa|Leena|Elina|Maija|Katja|Heli|Emilia',
    'Korhonen|Virtanen|Mäkinen|Nieminen|Mäkelä|Hämäläinen|Laine|Heikkinen|Koskinen|Järvinen|Lehtonen|Saarinen|Salonen|' +
    'Kallio|Aaltonen|Karjalainen|Nurmi|Heino',
  ),
  islandes: vocabulary('is',
    'Jón|Ólafur|Einar|Bjarni|Gunnar|Magnús|Þór|Ari|Arnar|Sigurður|Björn|Kristján|Helgi',
    'Anna|Sigríður|Guðrún|Katrín|Helga|Ragnheiður|Hildur|Elín|Þóra|Unnur|Birna|Ásta|Brynja',
    'Jónsson~Jónsdóttir|Ólafsson~Ólafsdóttir|Einarsson~Einarsdóttir|Bjarnason~Bjarnadóttir|Gunnarsson~Gunnarsdóttir|' +
    'Magnúsarson~Magnúsardóttir|Þórsson~Þórsdóttir|Arason~Aradóttir|Arnarsson~Arnarsdóttir|Sigurðarson~Sigurðardóttir|' +
    'Björnsson~Björnsdóttir|Kristjánsson~Kristjánsdóttir|Helgason~Helgadóttir|Jóhannsson~Jóhannsdóttir|' +
    'Stefánsson~Stefánsdóttir|Karlsson~Karlsdóttir|Davíðsson~Davíðsdóttir|Hauksson~Hauksdóttir',
    { order: 'patronymic' }),
  eslavo: vocabulary('ru',
    'Aleksandr|Iván|Nikolái|Serguéi|Mijaíl|Dmitri|Alekséi|Ígor|Andréi|Víktor|Oleg|Pável|Antón|Maksim|Vladímir|Yuri|' +
    'Román|Borís',
    'Elena|Irina|Natalia|Olga|Svetlana|Tatiana|Veronika|Daria|Milena|Yulia|Anastasia|Marina|María|Ekaterina|Anna|' +
    'Valentina|Nina|Polina',
    'Volkov~Volkova|Sokolov~Sokolova|Petrov~Petrova|Morozov~Morozova|Orlov~Orlova|Smirnov~Smirnova|' +
    'Kuznetsov~Kuznetsova|Popov~Popova|Lebedev~Lebedeva|Ivánov~Ivánova|Kozlov~Kozlova|Romanov~Romanova|' +
    'Fiódorov~Fiódorova|Belov~Belova|Pavlov~Pavlova|Antonov~Antonova|Nikitin~Nikitina|Makarov~Makarova|' +
    'Sorokin~Sorokina|Mijáilov~Mijáilova',
    { patronymics: 'Ivánovich~Ivánovna|Aleksándrovich~Aleksándrovna|Mijáilovich~Mijáilovna|Serguéievich~Serguéievna|Nikoláievich~Nikoláievna|Dmítrievich~Dmítrievna|Pávlovich~Pávlovna|Víktorovich~Víktorovna|Andréievich~Andréievna|Olegóvich~Olégovna' }),
  ucraniano: vocabulary('uk',
    'Andrii|Bohdan|Maksym|Oleksandr|Ivan|Dmytro|Serhii|Mykola|Artem|Yurii|Oleh|Taras',
    'Iryna|Kateryna|Olena|Oksana|Nataliia|Yuliia|Mariia|Viktoriia|Hanna|Tetiana|Svitlana|Sofiia',
    'Koval|Bondarenko|Shevchenko|Melnyk|Boiko|Tkachenko|Kravchenko|Kovalenko|Oliinyk|Shevchuk|Rudenko|Savchuk|' +
    'Marchenko|Pavlenko|Hrytsenko|Moroz|Lysenko|Sydorenko',
  ),
  polaco: vocabulary('pl',
    'Marek|Jakub|Kacper|Filip|Szymon|Jan|Piotr|Tomasz|Andrzej|Cezary|Damian|Emil|Grzegorz|Kamil|Paweł|Mateusz|Michał',
    'Zofia|Maja|Hanna|Alicja|Wiktoria|Oliwia|Katarzyna|Agnieszka|Natalia|Magdalena|Anna|Monika|Ewa|Zuzanna|Joanna|' +
    'Marta|Irena',
    'Kowalski~Kowalska|Nowak|Wiśniewski~Wiśniewska|Wójcik|Kowalczyk|Kamiński~Kamińska|Lewandowski~Lewandowska|' +
    'Zieliński~Zielińska|Szymański~Szymańska|Woźniak|Dąbrowski~Dąbrowska|Kozłowski~Kozłowska|Jankowski~Jankowska|Mazur|' +
    'Kwiatkowski~Kwiatkowska|Krawczyk|Piotrowski~Piotrowska|Grabowski~Grabowska|Pawłowski~Pawłowska|' +
    'Michalski~Michalska|Król|Wieczorek|Jabłoński~Jabłońska|Wróbel|Nowakowski~Nowakowska|Majewski~Majewska|' +
    'Olszewski~Olszewska|Stępień|Malinowski~Malinowska|Jaworski~Jaworska|Adamczyk|Dudek|Górski~Górska',
  ),
  checo: vocabulary('cs',
    'Jan|Petr|Pavel|Jiří|Martin|Jakub|David|Lukáš|Tomáš|Michal|Ondřej|Josef|Matěj',
    'Jana|Marie|Petra|Lucie|Lenka|Eva|Hana|Tereza|Anna|Kateřina|Veronika|Klára|Alena',
    'Novák~Nováková|Svoboda~Svobodová|Dvořák~Dvořáková|Černý~Černá|Procházka~Procházková|Kučera~Kučerová|Veselý~Veselá|' +
    'Horák~Horáková|Němec~Němcová|Pokorný~Pokorná|Marek~Marková|Hájek~Hájková|Král~Králová|Beneš~Benešová|' +
    'Fiala~Fialová|Kříž~Křížová|Malý~Malá|Urban~Urbanová',
  ),
  balcanico: vocabulary('hr',
    'Ivan|Marko|Nikola|Milan|Luka|Stefan|Petar|Mario|Filip|Tomislav|Josip|Igor|Goran|Dušan',
    'Jelena|Ivana|Milena|Katarina|Marija|Ana|Maja|Nina|Petra|Sara|Sanja|Vesna|Nikolina|Iva',
    'Horvat|Kovačević|Jovanović|Petrović|Marković|Nikolić|Marić|Popović|Pavlović|Perić|Kovačić|Tomić|Stojanović|Ilić|' +
    'Matić|Babić|Novak|Radić',
  ),
  bulgaro: vocabulary('bg',
    'Ivan|Georgi|Dimitar|Petar|Nikolay|Stefan|Viktor|Aleksandar|Mihail|Martin|Boris|Atanas',
    'Maria|Elena|Ivana|Kalina|Viktoria|Mila|Desislava|Gergana|Iva|Daniela|Tsvetana|Yana',
    'Ivanov~Ivanova|Georgiev~Georgieva|Dimitrov~Dimitrova|Petrov~Petrova|Nikolov~Nikolova|Hristov~Hristova|' +
    'Stoyanov~Stoyanova|Popov~Popova|Vasilev~Vasileva|Kolev~Koleva|Iliev~Ilieva|Todorov~Todorova|Angelov~Angelova|' +
    'Pavlov~Pavlova|Marinov~Marinova|Borisov~Borisova|Aleksandrov~Aleksandrova|Kirilov~Kirilova',
  ),
  griego: vocabulary('el',
    'Nikos|Georgios|Dimitris|Kostas|Ioannis|Alexandros|Andreas|Petros|Michalis|Christos|Yannis|Vasilis',
    'Eleni|Maria|Sofia|Katerina|Anna|Christina|Dimitra|Georgia|Vasiliki|Alexandra|Ioanna|Irene',
    'Papadopoulos~Papadopoulou|Nikolaidis~Nikolaidou|Georgiou|Dimitriou|Antoniou|Ioannou|Papadakis~Papadaki|' +
    'Pappas~Pappa|Alexandrou|Christou|Petrou|Konstantinou|Theodorou|Vasileiou|Pavlou|Stavrou|Economou|Demetriou',
  ),
  rumano: vocabulary('ro',
    'Andrei|Ion|Alexandru|Mihai|Daniel|Florin|Cristian|Ștefan|Adrian|Vasile|Victor|Bogdan',
    'Andreea|Ioana|Maria|Gabriela|Elena|Ana|Cristina|Alina|Alexandra|Daniela|Mihaela|Irina',
    'Popescu|Ionescu|Popa|Dumitru|Stan|Stoica|Radu|Gheorghe|Marin|Tudor|Dobre|Diaconu|Matei|Neagu|Munteanu|Rusu|Ilie|' +
    'Pavel',
  ),
  hungaro: vocabulary('hu',
    'István|László|Gábor|Tamás|Zoltán|Péter|Bence|Csaba|Ádám|Ferenc|Imre|András',
    'Anna|Katalin|Erika|Eszter|Zsófia|Júlia|Réka|Éva|Ágnes|Dóra|Emese|Krisztina',
    'Nagy|Kovács|Tóth|Szabó|Horváth|Varga|Kiss|Molnár|Németh|Farkas|Balogh|Papp|Lakatos|Takács|Juhász|Mészáros|Simon|' +
    'Rácz',
    { order: 'familyFirst' }),
  albanes: vocabulary('sq',
    'Arben|Ilir|Artan|Dritan|Gent|Adrian|Luan|Arjan|Endrit|Besnik|Altin|Ermal',
    'Besa|Arta|Elira|Mira|Lira|Drita|Albana|Era|Blerta|Nora|Valbona|Lindita',
    'Hoxha|Çela|Dervishi|Berisha|Kola|Gashi|Kelmendi|Krasniqi|Leka|Meta|Kastrati|Deda|Lleshi|Gjoka|Malaj|Rama|Shehu|' +
    'Shala',
  ),
  estonio: vocabulary('et',
    'Jaan|Martin|Andres|Toomas|Priit|Jüri|Peeter|Tarmo|Rein|Marko|Urmas|Karl',
    'Katrin|Liis|Tiina|Kristiina|Mari|Kaja|Kadri|Laura|Piret|Maarja|Anu|Anneli',
    'Tamm|Saar|Sepp|Mägi|Kask|Kukk|Ilves|Rebane|Pärn|Kuusk|Vaher|Põder|Oja|Raud|Koppel|Lepp|Mänd|Lill',
  ),
  leton: vocabulary('lv',
    'Jānis|Andris|Māris|Juris|Edgars|Artūrs|Roberts|Aivars|Kristaps|Uldis|Pēteris|Mārtiņš',
    'Anna|Inese|Laura|Ilze|Līga|Dace|Kristīne|Baiba|Marta|Ieva|Aija|Evija',
    'Bērziņš~Bērziņa|Kalniņš~Kalniņa|Ozols~Ozola|Liepiņš~Liepiņa|Krūmiņš~Krūmiņa|Balodis~Balode|Eglītis~Eglīte|' +
    'Ozoliņš~Ozoliņa|Jansons~Jansone|Zariņš~Zariņa|Kļaviņš~Kļaviņa|Vītols~Vītola|Lapiņš~Lapiņa|Puriņš~Puriņa|' +
    'Briedis~Briede|Vilks~Vilka',
  ),
  lituano: vocabulary('lt',
    'Jonas|Mantas|Tomas|Lukas|Antanas|Paulius|Darius|Mindaugas|Tadas|Vytautas|Justas|Andrius',
    'Lina|Ieva|Rūta|Eglė|Monika|Laura|Inga|Aistė|Viktorija|Elena|Agnė|Vilma',
    'Kazlauskas~Kazlauskė|Petrauskas~Petrauskė|Jankauskas~Jankauskė|Paulauskas~Paulauskė|Stankevičius~Stankevičė|' +
    'Vaitkus~Vaitkė|Žukauskas~Žukauskė|Butkus~Butkė|Balčiūnas~Balčiūnė|Kavaliauskas~Kavaliauskė|Rimkus~Rimkė|' +
    'Šimkus~Šimkė|Pocius~Pocė|Vasiliauskas~Vasiliauskė|Jakubauskas~Jakubauskė|Andriūnas~Andriūnė',
  ),
  georgiano: vocabulary('ka',
    'Giorgi|Davit|Aleksandre|Levan|Zurab|Irakli|Luka|Nikoloz|Shota|Vakhtang|Gela|Lasha',
    'Nino|Mariam|Tamar|Ana|Eka|Salome|Maia|Natia|Lali|Teona|Elene|Ketevan',
    'Beridze|Gelashvili|Kapanadze|Kharazishvili|Maisuradze|Abashidze|Kalandadze|Tsiklauri|Japaridze|Lomidze|Giorgadze|' +
    'Gogoladze|Geladze|Chikovani|Kvaratskhelia|Kobakhidze',
  ),
  armenio: vocabulary('hy',
    'Aram|Armen|Tigran|Hayk|Davit|Vahan|Levon|Arman|Ruben|Gevorg|Artur|Karen',
    'Ani|Anahit|Mariam|Lilit|Sona|Nare|Kristine|Marine|Tatev|Anna|Gayane|Lusine',
    'Sargsyan|Petrosyan|Grigoryan|Harutyunyan|Avetisyan|Hovhannisyan|Abrahamyan|Hakobyan|Khachatryan|Mkrtchyan|' +
    'Poghosyan|Karapetyan|Vardanyan|Martirosyan|Manukyan|Davtyan',
  ),
};
