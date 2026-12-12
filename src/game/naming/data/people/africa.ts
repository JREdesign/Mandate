// Selección sintética de formas de uso y romanizaciones para la simulación.
import { vocabulary } from './vocabulary';

export const africaAndPacific = {
  magrebi: vocabulary('ar',
    'Youssef|Mohamed|Amine|Karim|Hamza|Rachid|Omar|Walid|Nabil|Anas|Mehdi|Samir|Idriss',
    'Fatima|Samira|Amina|Khadija|Leila|Sara|Imane|Aïcha|Salma|Yasmina|Souad|Nadia|Houda',
    'Benali|El Mansouri|Alaoui|Bensalem|Bennani|Amrani|Boudiaf|Bensaïd|Bouzid|Trabelsi|El Idrissi|Ben Youssef|Mansouri|' +
    'Aït Salem|El Fassi|Haddadi|Belkacem|Amara',
  ),
  yoruba: vocabulary('yo',
    'Adebayo|Adewale|Olusegun|Tunde|Babatunde|Olumide|Olufemi|Femi|Ayodele|Kayode|Olamide|Akintunde',
    'Abimbola|Folake|Yewande|Temitope|Funmilayo|Omolara|Adeola|Yetunde|Kemi|Morenike|Aderonke|Bukola',
    'Adeyemi|Ogunleye|Adebayo|Afolabi|Alabi|Oladipo|Akinola|Balogun|Ogunbiyi|Adesina|Ajayi|Adeoye|Ojo|Okunola|Salami|' +
    'Olawale|Adekunle|Lawal',
  ),
  akan: vocabulary('ak',
    'Kwame|Kwasi|Kwaku|Kofi|Kwabena|Kojo|Yaw|Kwadwo|Nana|Kweku|Kwesi|Akwasi',
    'Akosua|Adwoa|Abena|Akua|Yaa|Afia|Ama|Afua|Adwoah|Akos|Nana|Esi',
    'Mensah|Owusu|Asante|Osei|Boateng|Appiah|Agyeman|Opoku|Addo|Antwi|Adu|Frimpong|Asamoah|Boakye|Acheampong|Obeng|' +
    'Ofori|Gyasi',
  ),
  sahel: vocabulary('fr',
    'Moussa|Mamadou|Ibrahima|Abdoulaye|Amadou|Cheikh|Boubacar|Ousmane|Youssouf|Modou|Souleymane|Aliou',
    'Aïssatou|Fatou|Aminata|Mariama|Adama|Khady|Fanta|Binta|Mame|Coumba|Awa|Ndeye',
    'Diop|Ndiaye|Fall|Faye|Sow|Ba|Diallo|Traoré|Diouf|Sarr|Camara|Gueye|Cissé|Sy|Mbaye|Touré|Keïta|Konaté',
  ),
  hausa: vocabulary('ha',
    'Musa|Ibrahim|Abdullahi|Abubakar|Sani|Aliyu|Usman|Umar|Bello|Hassan|Yusuf|Kabiru',
    'Amina|Zainab|Fatima|Maryam|Halima|Hadiza|Hauwa|Safiya|Asma’u|Rabi|Khadija|Binta',
    'Bello|Musa|Garba|Abdullahi|Ibrahim|Adamu|Umar|Hassan|Suleiman|Yusuf|Abubakar|Aliyu|Usman|Lawal|Sani|Mohammed|' +
    'Danjuma|Isah',
    { order: 'patronymic' }),
  suajili: vocabulary('sw',
    'Juma|Baraka|Rashid|Salim|Hassan|Bakari|Hamisi|Said|Musa|Abdalla|Omar|Suleiman',
    'Asha|Zawadi|Rehema|Fatuma|Saida|Amina|Neema|Amani|Halima|Mariam|Zainabu|Jamila',
    'Juma|Hassan|Mwinyi|Ali|Salim|Khamis|Abdalla|Said|Omar|Suleiman|Bakari|Rashid|Mussa|Abdallah|Hamisi|Mwalimu|' +
    'Mohamed|Shabani',
  ),
  kikuyu: vocabulary('ki',
    'Kamau|John|Peter|David|James|Samuel|Daniel|Joseph|Michael|Paul|Simon|Stephen',
    'Wanjiku|Mary|Grace|Ann|Jane|Lucy|Esther|Faith|Ruth|Sarah|Margaret|Elizabeth',
    'Mwangi|Maina|Kariuki|Kamau|Njoroge|Waweru|Mbugua|Kimani|Njuguna|Karanja|Kinyua|Wainaina|Githinji|Murithi|Gitau|' +
    'Gikonyo|Macharia|Ndungu',
  ),
  somali: vocabulary('so',
    'Cabdi|Xasan|Maxamed|Cali|Axmed|Ibraahim|Cumar|Yuusuf|Cabdiraxmaan|Ismaaciil|Xuseen|Aadan',
    'Ayaan|Fadumo|Xaliimo|Sahra|Hodan|Hawo|Maryan|Nimco|Amina|Deeqo|Farxiya|Nasra',
    'Maxamed|Cali|Axmed|Cabdi|Ibraahim|Xasan|Cumar|Yuusuf|Ismaaciil|Cabdiraxmaan|Aadan|Xuseen|Cabdulle|Faarax|Jaamac|' +
    'Nuur|Warsame|Muuse',
    { order: 'lineage' }),
  amharico: vocabulary('am',
    'Dawit|Tesfaye|Abebe|Yonas|Samuel|Getachew|Daniel|Abiy|Solomon|Elias|Girma|Tadesse',
    'Hana|Selam|Almaz|Meseret|Rahel|Tigist|Meron|Bethlehem|Helen|Genet|Makeda|Senait',
    'Kebede|Abebe|Tesfaye|Alemu|Tadesse|Desta|Haile|Bekele|Girma|Getachew|Mengistu|Yohannes|Demeke|Assefa|Mulugeta|' +
    'Mekonnen|Tekle|Tamrat',
    { order: 'patronymic' }),
  congo: vocabulary('fr',
    'Jean Pierre|Patrick|Emmanuel|Christian|Joseph|Alain|David|Michel|Pierre|Paul|André|Jean-Claude',
    'Thérèse|Chantal|Marie|Françoise|Sylvie|Grâce|Nadine|Esther|Sandrine|Martine|Alice|Pauline',
    'Mbemba|Kabila|Kasongo|Ilunga|Tshibanda|Mutombo|Mbuyi|Ngoma|Kabongo|Mukendi|Lufuluabo|Mputu|Kalala|Mwamba|' +
    'Tshilombo|Nkosi|Kanku|Kabeya',
  ),
  grandesLagos: vocabulary('rw',
    'Jean Claude|Emmanuel|Patrick|Didier|Olivier|Eric|Jacques|Claude|Michel|David|André|Jean Paul',
    'Chantal|Marie|Diane|Alice|Aline|Claudine|Yvonne|Sandrine|Josiane|Sylvie|Grâce|Jeanne',
    'Uwimana|Niyonzima|Habimana|Nkurunziza|Mugisha|Ndayisaba|Nshimiyimana|Ndayishimiye|Nsengimana|Hakizimana|' +
    'Niyitegeka|Uwamahoro|Habyarimana|Ndikumana|Bizimana|Irakoze',
    { order: 'personal' }),
  nguni: vocabulary('zu',
    'Sipho|Themba|Sibusiso|Mandla|Bongani|Sandile|Thabo|Vusi|Siyabonga|Dumisani|Bheki|Ayanda',
    'Zanele|Nomsa|Thandiwe|Lindiwe|Nandi|Busisiwe|Nokuthula|Thandeka|Lerato|Nosipho|Zinhle|Ayanda',
    'Dlamini|Nkosi|Ndlovu|Mkhize|Zulu|Khumalo|Mthembu|Maseko|Sithole|Nxumalo|Mokoena|Ngcobo|Mhlongo|Zwane|Cele|Radebe|' +
    'Dube|Buthelezi',
  ),
  shona: vocabulary('sn',
    'Tendai|Tawanda|Farai|Takudzwa|Simbarashe|Tinashe|Kudakwashe|Tapiwa|Tatenda|Tafadzwa|Brighton|Brian',
    'Rudo|Chipo|Nyasha|Tariro|Rutendo|Tsitsi|Tendai|Faith|Mercy|Fadzai|Rumbidzai|Tatenda',
    'Moyo|Ncube|Dube|Sibanda|Ndlovu|Mupfumi|Mavhunga|Muchengeti|Chikomba|Chikowore|Mataruse|Mutasa|Chirwa|Gondo|Marufu|' +
    'Dzingai',
  ),
  malgache: vocabulary('mg',
    'Andry|Tojo|Hery|Rija|Tiana|Lova|Toky|Solo|Feno|Tahina|Njaka|Haja',
    'Mialy|Fara|Hanitra|Lalao|Vola|Voahangy|Noro|Onja|Sahondra|Lova|Miora|Tiana',
    'Rakoto|Rabe|Rakotomalala|Randrianaivo|Andriamanga|Rakotondrabe|Ravelomanana|Razafindrakoto|Ratsimba|Rasoa|Rajaona|' +
    'Raharison|Randrianarisoa|Rasoanaivo|Rakotovao|Raveloson',
  ),
  polinesio: vocabulary('sm',
    'Tavita|Mika|Ioane|Laki|Pita|Sione|Samu|Tevita|Maleko|Tasi|Tui|Iosefa',
    'Lina|Sina|Mele|Luisa|Leilani|Ana|Talia|Moana|Malia|Lani|Alofa|Lupe',
    'Tui|Tupuola|Fale|Tuala|Faumuina|Lui|Tufuga|Satele|Tupu|Saelua|Leota|Siu|Faletau|Niumata|Fetu|Tofilau',
  ),
};
