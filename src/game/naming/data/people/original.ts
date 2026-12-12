// Nomenclátor, peopleData.ts. Selección ampliada y revisada. Las variantes eslavas se separan en europe.ts.
import { vocabulary } from './vocabulary';

export const original = {
  hispano: vocabulary('es',
    'Mateo|Alejandro|Diego|Sebastián|Álvaro|Nicolás|Lucas|Martín|Hugo|Daniel|Pablo|Javier|Carlos|Miguel|Adrián|Gonzalo|' +
    'Andrés|Fernando|Rodrigo|Joaquín|Tomás|Rafael|Sergio|Héctor|Marcos|Emilio|Iván|Esteban|Bruno|Víctor|Eloy|Gabriel|' +
    'Luis|Darío|Manuel|José|José Luis|José Manuel|José Antonio|Juan|Juan Carlos|Juan José|Juan Pablo|Pedro|José María|' +
    'Francisco|Francisco Javier|Antonio|Jesús|Ángel|Miguel Ángel|José Ángel|Vicente|Alfonso|Raúl|Enrique|Jorge|David|' +
    'Ramón|César|Ricardo|Ignacio|Mario|Salvador|Julián|Santiago|Jaime|Óscar|Felipe|Alberto|Rubén|Roberto|Guillermo|' +
    'Valentín|Julio|Carlos Alberto|Matías|Eduardo|Iker|Asier|Ismael|Víctor Manuel|Fermín|Félix|Arturo|Xavier|Xabier|' +
    'Marc|Oriol|Jordi|Antoni|Albert|Pau|Iñaki|Unai|Brais|Manuel Jesús|Xoán',
    'Lucía|Sofía|Valentina|Camila|Martina|Elena|Paula|Alba|Carmen|Isabel|Clara|Inés|Jimena|Valeria|Renata|Mariana|' +
    'Daniela|Natalia|Beatriz|Claudia|Nuria|Aitana|Rocío|Paloma|Gabriela|Adriana|Lorena|Estela|Mónica|Celia|Marta|' +
    'Amalia|Leire|Irene|Carla|Sara|Nadia|Teresa|Elvira|María|María del Carmen|María José|María Teresa|María Elena|' +
    'María Pilar|María Isabel|María Luisa|María Ángeles|Ana|Ana María|Ana Belén|Ana Isabel|María Jesús|María del Mar|' +
    'Josefa|Pilar|Cristina|Laura|María Carmen|Mercedes|Antonia|Julia|Rosario|Raquel|Manuela|Ángeles|Patricia|Eva|Rosa|' +
    'Rosa María|Sonia|Silvia|Consuelo|Susana|Luisa|Estefanía|Margarita|Amparo|Asunción|Montserrat|Mireia|Núria|Judit|' +
    'Laia|Meritxell|Ainhoa|Nerea|Edurne|María Cruz|Ane|Maite|Amaia|Uxía|Iria|Sabela|Fátima|Noelia|Esther|Alicia|' +
    'Dolores|Marina|Begoña|Míriam|Milagros|Verónica|Sandra|Encarnación|Emma|Victoria',
    'García|Martínez|López|Sánchez|González|Rodríguez|Fernández|Pérez|Gómez|Díaz|Hernández|Ruiz|Moreno|Jiménez|Álvarez|' +
    'Romero|Navarro|Torres|Domínguez|Vázquez|Ramos|Serrano|Molina|Morales|Ortega|Delgado|Castro|Ortiz|Rubio|Marín|' +
    'Mendoza|Herrera|Castillo|Vargas|Medina|Aguilar|Salazar|Reyes|Guerrero|Cordero|Valdivia|Montalbán|Soler|Fuentes|' +
    'Ibarra|Vidal|Ferrer|Pardo|Gil|Beltrán|León|Ribas|Sierra|Lozano|Sáez|Benítez|Rey|Acosta|Peña|Cuesta|Funes|Gálvez|' +
    'Valdés|Martín|Muñoz|Alonso|Gutiérrez|Ramírez|Sanz|Suárez|Iglesias|Blanco|Núñez|Méndez|Garrido|Campos|Roldán|' +
    'Cabrera|Cortés|Solís|Montero|Prieto|Santiago|Calvo|Bravo|Carrasco|Cano|Velasco|Nieto|Pastor|Caballero|Roig|Roca|' +
    'Serra|Puig|Casals|Martí|Batlle|Domènech|Salas|Rovira|Vives|Pujol|Estévez|Rego|Pereira|Seoane|Otero|Barreiro|Souto|' +
    'Varela|Loureiro|Lamas|Aguirre|Etxebarria|Arrieta|Uriarte|Echeverría|Landa|Elizondo|Mendizábal|Santana|Perdomo|' +
    'Mesa|Quintana|Arias|San Martín|de la Fuente|del Río|de la Cruz|de la Torre|García-Moreno|Ruiz de Aranda|' +
    'Sáenz de Tejada|Santamaría|Alarcón|Cifuentes|Peñalver|Castellanos|Navarrete|Aranda|Paredes|Montes|Cervera|Bueno|' +
    'Barrera|Hidalgo|Salinas|Zamora|Escudero|Aparicio|Durán|Ávila|Linares|Rojas',
    { order: 'double', neutral: 'Cruz|Reyes|Ariel|Denis|Álex|Cris|Guadalupe' }),
  anglosajon: vocabulary('en',
    'Oliver|Arthur|Henry|Liam|William|James|Edward|Theodore|Jack|Thomas|George|Owen|Caleb|Nathan|Miles|Samuel|Callum|' +
    'Declan|Harrison|Graham|Malcolm|Julian|Simon|Patrick|Wesley|Elliott|Alistair|Duncan|Ronan|Gavin|John|Michael|' +
    'Alexander|Robert|David|Peter|Mark|Louis|Benjamin|Daniel|Martin|Joseph|Alan|Richard|Christopher|Andrew|Matthew',
    'Charlotte|Eleanor|Amelia|Olivia|Clara|Hannah|Grace|Evelyn|Abigail|Hazel|Audrey|Nora|Scarlett|Ruby|Alice|Lydia|' +
    'Phoebe|Beatrice|Imogen|Cora|Mabel|Harriet|Tessa|Isobel|Violet|Fiona|Maeve|Georgia|Naomi|Claire|Emily|Samantha|' +
    'Sarah|Jennifer|Anne|Susan|Elizabeth|Mary|Jessica|Ashley|Sophia|Jane|Margaret|Amy|Lily|Rachel|Catherine',
    'Bennett|Thornton|Carter|Sterling|Gallagher|Mercer|Whitaker|Harrington|Aldridge|Caldwell|Fletcher|Holloway|' +
    'Sinclair|Kensington|Ashford|Bradford|Crawford|Donovan|Ellington|Fairfax|Goodwin|Hastings|Ingram|Jennings|Keller|' +
    'Langley|MacLeod|Nolan|O’Connor|Prescott|Quigley|Redmond|Sutton|Turnbull|Vaughan|Wallace|York|Bramwell|Chambers|' +
    'Dalton|Fielding|Garrison|Hartwell|Lockwood|Pritchard|Smith|Johnson|Brown|Williams|Taylor|Anderson|Wilson|White|' +
    'Davis|Jones|Robinson|Lewis|Martin|Harris|Scott|Campbell|King|Hill|Green|Miller|Murphy|O’Neill',
    { neutral: 'Morgan|Rowan|Quinn|Avery|Jordan|Taylor|Harper|Riley|Casey|Ellis|Blair|Robin' }),
  germanico: vocabulary('de',
    'Lukas|Maximilian|Felix|Moritz|Jonas|Niklas|Tobias|Stefan|Florian|Matthias|Heinrich|Konrad|Friedrich|Dietrich|' +
    'Kaspar|Bastian|Christoph|Gerhard|Hermann|Jürgen|Klaus|Lothar|Oskar|Rainer|Sebastian|Ulrich|Volker|Werner|Wolfgang|' +
    'Jakob|Markus|Michael|Thomas|Peter|Andreas|Paul',
    'Hannah|Freya|Greta|Klara|Lina|Frieda|Anneliese|Katharina|Marlene|Heidi|Sabine|Ulrike|Johanna|Lotte|Katrin|Astrid|' +
    'Bettina|Franziska|Helena|Inga|Liesel|Miriam|Nadine|Petra|Silke|Tanja|Verena|Waltraud|Amelie|Mathilda|Anna|Maria|' +
    'Laura|Julia|Sophia|Claudia|Christine',
    'Weber|Richter|Hoffmann|Lindemann|Vogel|Brandt|Krämer|Schneider|Fischer|Meyer|Wagner|Becker|Schulz|Schäfer|Koch|' +
    'Bauer|Klein|Wolf|Schröder|Neumann|Schwarz|Zimmermann|Braun|Krüger|Hofmann|Hartmann|Lange|Schmitt|Werner|Schmitz|' +
    'Krause|Meier|Lehmann|Schmid|Schulze|Maier|Köhler|Herrmann|König|Walter|Mayer|Huber|Kaiser|Fuchs|Bergmann|Müller|' +
    'Schmidt|Weiß|Gruber|Graf|von Berg',
    { neutral: 'Kim|Mika|Toni|Sascha|Alex|Robin|Eike' }),
  frances: vocabulary('fr',
    'Antoine|Bastien|Julien|Théo|Lucas|Gabriel|Raphaël|Louis|Arthur|Jules|Henri|Étienne|Laurent|Matthieu|Benoît|' +
    'Clément|Damien|Édouard|Fabien|Guillaume|Hugues|Jean|Léon|Maxime|Nicolas|Olivier|Pierre|Quentin|Sébastien|Thibault|' +
    'Jean-Luc|Jean-Pierre|Paul|Marc|François|André|Michel|Vincent|Charles',
    'Camille|Claire|Margaux|Chloé|Manon|Léa|Juliette|Adèle|Céline|Amélie|Mathilde|Élodie|Pauline|Anaïs|Joséphine|' +
    'Colette|Delphine|Estelle|Fleur|Geneviève|Hélène|Inès|Louise|Madeleine|Noémie|Océane|Sandrine|Solène|Sylvie|' +
    'Victoire|Anne-Marie|Marie-Claire|Émilie|Aurélie|Nathalie|Catherine|Marie',
    'Laurent|Moreau|Lefèvre|Delacroix|Mercier|Beaumont|Dupont|Bernard|Dubois|Thomas|Robert|Richard|Petit|Durand|Leroy|' +
    'Simon|Michel|Lefebvre|Roux|David|Bertrand|Morel|Fournier|Girard|Bonnet|Lambert|Fontaine|Rousseau|Vincent|Muller|' +
    'Faure|André|Blanc|Guérin|Boyer|Garnier|Chevalier|François|Legrand|Gauthier|Perrin|Morin|Mathieu|Marchand|Vasseur|' +
    'Martin|Lefort|Le Goff|Le Gall|de la Roche',
    { neutral: 'Camille|Dominique|Claude|Alix|Lou|Sacha|Charlie' }),
  italiano: vocabulary('it',
    'Matteo|Lorenzo|Leonardo|Francesco|Alessandro|Andrea|Gabriele|Riccardo|Edoardo|Tommaso|Davide|Federico|Marco|Luca|' +
    'Giacomo|Giovanni|Filippo|Emanuele|Enrico|Fabio|Giulio|Massimo|Michele|Niccolò|Paolo|Pietro|Roberto|Samuele|Simone|' +
    'Stefano|Giuseppe|Antonio|Salvatore',
    'Giulia|Chiara|Elena|Sofia|Aurora|Alice|Giorgia|Martina|Beatrice|Vittoria|Bianca|Caterina|Costanza|Eleonora|' +
    'Elisabetta|Federica|Flavia|Francesca|Ginevra|Ilaria|Lavinia|Letizia|Ludovica|Margherita|Noemi|Paola|Rachele|' +
    'Serena|Silvia|Valeria|Maria|Anna|Rosa',
    'Moretti|Conti|Ferretti|Lombardi|Romano|Bellini|Rossi|Russo|Ferrari|Esposito|Bianchi|Colombo|Ricci|Marino|Greco|' +
    'Bruno|Gallo|De Luca|Mancini|Costa|Giordano|Rizzo|Barbieri|Fontana|Santoro|Mariani|Rinaldi|Caruso|Ferrara|Galli|' +
    'Martini|Leone|Longo|Gentile|Martinelli|Vitale|Serra|Coppola|De Santis|D’Angelo|Marchetti|Parisi|Villa|Cattaneo|' +
    'Visconti|Di Marco|D’Amico|De Angelis',
    { neutral: 'Celeste|Luce|Diamante' }),
  nordico: vocabulary('sv',
    'Søren|Erik|Henrik|Anders|Mikkel|Oskar|Kasper|Lukas|Magnus|Håkon|Björn|Torsten|Gunnar|Leif|Nils|Olof|Rasmus|Sander|' +
    'Stian|Tobias|Ulf|Viggo|Aksel|Birk|Einar|Espen|Fredrik|Gustav|Ivar|Johan|Karl|Jens|Finn',
    'Astrid|Freja|Ingrid|Sigrid|Maja|Ebba|Linnea|Saga|Signe|Alma|Nora|Emilie|Klara|Solveig|Tove|Annika|Birgitta|Elin|' +
    'Frida|Hedda|Ida|Jorunn|Kirsten|Liv|Malin|Nanna|Ragnhild|Sunniva|Tuva|Ylva|Johanne|Lene|Mari',
    'Lindqvist|Solberg|Holm|Nyström|Bergström|Halvorsen|Andersson|Johansson|Karlsson|Nilsson|Eriksson|Larsson|Olsson|' +
    'Persson|Svensson|Gustafsson|Pettersson|Jonsson|Jansson|Hansson|Bengtsson|Jönsson|Lindberg|Jakobsson|Magnusson|' +
    'Olofsson|Lindström|Lindgren|Axelsson|Berg|Berglund|Lundberg|Lundgren|Sandberg|Forsberg|Sjöberg|Wallin|Engström|' +
    'Eklund|Danielsson|Håkansson|Dahl|Nygaard|Krog|Vestergaard|Nielsen|Jensen|Larsen|Hansen|Johansen|Olsen|Bergersen|' +
    'Sørensen',
    { neutral: 'Kim|Mika|Robin' }),
  japones: vocabulary('ja',
    'Haruto|Kenji|Ren|Sota|Yuto|Riku|Haruki|Kaito|Asahi|Minato|Akira|Daiki|Hayato|Hiroshi|Itsuki|Jun|Kazuo|Kenta|Kohei|' +
    'Makoto|Masato|Naoki|Ryo|Satoshi|Shinji|Shota|Takeru|Takumi|Tatsuya|Yuki',
    'Aoi|Sakura|Hina|Yui|Mei|Rin|Mio|Yuna|Koharu|Himari|Akari|Ayaka|Chihiro|Emi|Fumiko|Hana|Haruka|Honoka|Kaede|Kana|' +
    'Kasumi|Keiko|Maki|Misaki|Nana|Natsuki|Nozomi|Riko|Shiori|Yoko',
    'Takahashi|Sato|Nakamura|Watanabe|Kobayashi|Ito|Suzuki|Tanaka|Yamamoto|Yoshida|Yamada|Sasaki|Yamaguchi|Matsumoto|' +
    'Inoue|Kimura|Hayashi|Shimizu|Yamazaki|Mori|Abe|Ikeda|Hashimoto|Yamashita|Ishikawa|Nakajima|Maeda|Fujita|Ogawa|' +
    'Goto|Okada|Hasegawa|Murakami|Kondo|Ishii|Saito|Sakamoto|Endo|Aoki|Fujii|Nishimura|Fukuda|Ota|Miura|Fujiwara',
    { neutral: 'Ren|Aoi|Yuki|Haru|Sora|Akira|Kaoru|Hikaru|Natsu|Rei|Makoto|Ryo' }),
  arabe: vocabulary('ar',
    'Tariq|Omar|Karim|Zayd|Amir|Rami|Sami|Youssef|Adam|Bilal|Fadi|Farid|Hakim|Hassan|Ibrahim|Idris|Jamal|Khalid|Malik|' +
    'Mansour|Marwan|Nabil|Nasser|Qasim|Rashid|Saad|Salim|Samir|Walid|Zaki',
    'Layla|Nadia|Yasmin|Amira|Salma|Farah|Nour|Samira|Amina|Dalia|Hana|Iman|Jamila|Karima|Lina|Malak|Mariam|Mona|Nawal|' +
    'Rania|Reem|Safa|Sahar|Sana|Soraya|Wafa|Yara|Zahra|Zainab|Leila',
    'Al-Mansoor|Haddad|Farouk|Khoury|Darwish|Salama|Mansour|Nassar|Sabbagh|Shalabi|Taha|Zidan|Abbas|Abdelrahman|' +
    'Al-Farsi|Al-Harbi|Al-Jamil|Al-Khatib|Al-Masri|Al-Najar|Al-Rashid|Al-Sayed|Al-Sharif|Al-Zahrani|Aziz|Bakri|Barakat|' +
    'Bishara|Chahine|Dabbagh|Elias|Ghanem|Habib|Hakim|Hamdan|Hariri|Hashim|Hijazi|Jaber|Karam|Khalil|Maalouf|Mourad|' +
    'Najjar|Qassem',
    { neutral: 'Nour|Wissam|Ihsan|Rida|Salam|Shams' }),
  luso: vocabulary('pt',
    'Tiago|Diogo|João|Miguel|Duarte|Afonso|Henrique|Gonçalo|Tomás|Rafael|Pedro|Bernardo|Guilherme|Rodrigo|Martim|Vasco|' +
    'Lourenço|Caio|Heitor|Murilo|Vinícius|Gustavo|Eduardo|Artur|Filipe|Nuno|Rui|Sérgio|Bruno|Marcelo|António|José|' +
    'Manuel|Francisco|José Manuel|João Pedro',
    'Inês|Beatriz|Mariana|Leonor|Matilde|Catarina|Carolina|Mafalda|Joana|Francisca|Helena|Luísa|Clara|Lara|Alice|' +
    'Isabela|Letícia|Manuela|Rafaela|Vitória|Camila|Branca|Amália|Teresa|Bárbara|Raquel|Renata|Tânia|Juliana|Lívia|Ana|' +
    'Maria|Maria João|Ana Sofia',
    'Silva|Santos|Ferreira|Pereira|Oliveira|Costa|Rodrigues|Martins|Jesus|Sousa|Fernandes|Gonçalves|Gomes|Lopes|' +
    'Marques|Alves|Almeida|Ribeiro|Pinto|Carvalho|Teixeira|Moreira|Correia|Mendes|Nunes|Soares|Vieira|Monteiro|Cardoso|' +
    'Rocha|Raposo|Neves|Coelho|Cruz|Cunha|Pires|Ramos|Reis|Simões|Antunes|Matos|Fonseca|Machado|Azevedo|Tavares|' +
    'da Silva|de Sousa|da Costa|dos Santos',
    { order: 'portuguese', neutral: 'Ariel|Alex|Cris|Rafa|Dani' }),
};
