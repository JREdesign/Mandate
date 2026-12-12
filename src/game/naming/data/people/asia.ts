// Selección sintética de formas de uso y romanizaciones para la simulación.
import { vocabulary } from './vocabulary';

export const asia = {
  chino: vocabulary('zh',
    'Wei|Jun|Jian|Lei|Ming|Hao|Yang|Yong|Qiang|Tao|Feng|Bo|Zhiwei|Jianguo|Haoran|Wenbo|Haoyu|Zhiyuan|Liang|Rui|Peng|' +
    'Zhen|Yiming|Long|Zhihao',
    'Mei|Li|Yan|Jing|Min|Ling|Xin|Ting|Jia|Xue|Lan|Hui|Ying|Xia|Jie|Na|Yue|Yuting|Xiaoyu|Fang|Lin|Xinyi|Yanyan|Lihua|' +
    'Yuxin',
    'Wang|Li|Zhang|Liu|Chen|Yang|Huang|Zhao|Wu|Zhou|Xu|Sun|Ma|Zhu|Hu|Guo|He|Luo|Lin|Gao|Song|Zheng|Xie|Han|Tang|Feng|' +
    'Yu|Dong|Xiao|Cheng|Cao|Yuan|Deng|Peng|Shi|Lu|Kong|Jiang',
    { order: 'familyFirst', neutral: 'Wei|Chen|Yang|Jie|Hui|Yun|Lin|Rui|Yu|Jing' }),
  coreano: vocabulary('ko',
    'Min-jun|Ji-ho|Seo-jun|Dong-hyun|Jae-won|Hyun-woo|Seung-ho|Ji-hoon|Sung-min|Jun-ho|Tae-hyun|Min-ho|Jin-woo|Do-yun|' +
    'Jun-seo|Seung-min|Young-ho|Jae-hyun|Woo-jin|Sang-ho',
    'Ji-woo|Seo-yeon|Min-ji|Su-jin|Hye-jin|Ha-eun|Ji-hye|Yu-na|Soo-yeon|Eun-ji|Na-yeon|Ye-jin|So-yeon|Seo-hyun|Da-eun|' +
    'Ji-eun|Hyun-joo|Min-seo|Ji-min|Ji-yeon',
    'Kim|Lee|Park|Choi|Jung|Kang|Cho|Yoon|Jang|Lim|Han|Oh|Shin|Kwon|Hwang|Ahn|Song|Jeon|Hong|Yoo|Ko|Moon|Sohn|Yang|Seo|' +
    'Bae|Heo|Baek|Nam|Shim|Ryu|Ha',
    { order: 'familyFirst', neutral: 'Ji-woo|Min-su|Ji-min|Hyun-jin|Su-bin|Ji-won|Seo-jin|Ha-neul' }),
  vietnamita: vocabulary('vi',
    'Văn An|Đức Minh|Xuân Sơn|Quốc Bảo|Minh Quân|Văn Hùng|Hải Đăng|Tuấn Anh|Văn Nam|Hữu Phước|Quang Huy|Trung Kiên|' +
    'Thành Công|Đức Anh',
    'Thị Lan|Thu Hà|Ngọc Mai|Minh Châu|Thị Thu|Mỹ Linh|Thanh Thảo|Bảo Ngọc|Kim Anh|Thị Hoa|Phương Anh|Hải Yến|' +
    'Thùy Linh|Ngọc Anh',
    'Nguyễn|Trần|Lê|Phạm|Hoàng|Vũ|Phan|Đặng|Bùi|Đỗ|Hồ|Ngô|Dương|Lý|Đinh|Huỳnh|Võ|Đoàn|Trương|Cao',
    { order: 'familyFirst' }),
  tailandes: vocabulary('th',
    'Somchai|Niran|Chaiwat|Anan|Kittisak|Preecha|Apichat|Surasak|Thana|Boonchai|Somsak|Prasert',
    'Suda|Malee|Siriporn|Lalita|Kanya|Mali|Araya|Suchada|Nattaya|Somjai|Supaporn|Kanokwan',
    'Suwanrat|Wongchai|Saengsri|Charoensuk|Srisawat|Boonmee|Rattanakul|Suksawat|Panyasri|Chaisiri|Thongdee|Pongsakorn|' +
    'Saengchan|Sombun|Intharat|Srikul|Wongsawat|Kittikul',
  ),
  indonesio: vocabulary('id',
    'Budi|Adi|Agus|Dimas|Bambang|Fajar|Rizky|Ahmad|Eko|Arif|Wahyu|Rudi|Putra',
    'Ayu|Dewi|Sari|Rina|Indah|Sri|Fitri|Putri|Nur|Ratna|Yuni|Wulan|Maya',
    'Santoso~Santika|Wijaya|Saputra~Saputri|Nugroho~Nugraheni|Prasetyo~Pratiwi|Hidayat~Hidayati|Kusuma|' +
    'Setiawan~Setiawati|Wibowo~Wulandari|Gunawan~Kirana|Hartono~Lestari|Utama~Utami|Permana~Permata|' +
    'Kurniawan~Kurniasari|Purnama|Susanto~Susanti|Darmawan~Rahayu|Cahya',
    { order: 'personal' }),
  malayo: vocabulary('ms',
    'Ahmad|Amir|Hafiz|Farid|Azlan|Imran|Zaid|Fikri|Hakim|Irfan|Arif|Rizal|Syafiq',
    'Nur Aisyah|Farah|Siti Aminah|Nurul|Aina|Aisyah|Nadiah|Amira|Zulaikha|Hana|Izzah|Adilah',
    'bin Ibrahim~binti Ibrahim|bin Ismail~binti Ismail|bin Abdullah~binti Abdullah|bin Ahmad~binti Ahmad|' +
    'bin Rahman~binti Rahman|bin Yusof~binti Yusof|bin Hassan~binti Hassan|bin Osman~binti Osman|' +
    'bin Abdul Razak~binti Abdul Razak|bin Hamid~binti Hamid|bin Salleh~binti Salleh|bin Idris~binti Idris|' +
    'bin Samad~binti Samad|bin Karim~binti Karim|bin Zakaria~binti Zakaria|bin Mahmud~binti Mahmud|bin Musa~binti Musa|' +
    'bin Ali~binti Ali',
    { order: 'patronymic' }),
  filipino: vocabulary('fil',
    'Jose|Miguel|Paolo|Carlo|Manuel|Antonio|Angelo|Juan|Francis|Mark|Gabriel|Roberto|Rafael',
    'Maria Clara|Joy|Angelica|Christine|Liza|Ana|Patricia|Andrea|Cristina|Rosario|Sofia|Isabel',
    'Dela Cruz|Reyes|Santos|Garcia|Mendoza|Ramos|Aquino|Bautista|Flores|Gonzales|Cruz|Villanueva|Torres|Ocampo|' +
    'Castillo|Navarro|Lim|Santiago',
  ),
  jemer: vocabulary('km',
    'Sokha|Dara|Vannak|Rithy|Piseth|Vuthy|Sovann|Vichet|Samnang|Veasna|Chantha|Makara',
    'Sreypov|Bopha|Sreyneang|Sophea|Malis|Sreymao|Sreymom|Kanha|Chenda|Rotha|Sopheak|Raksmey',
    'Sok|Chan|Chea|Kim|Heng|Lim|Keo|Phan|Khim|Chhun|Meas|Thach|Mao|Ly|Hun|Tep',
    { order: 'familyFirst' }),
  birmano: vocabulary('my',
    'Aung|Min|Kyaw|Thant|Htet|Maung|Zaw|Thein|Khin|Myo|Wai|Ye',
    'Aye|May|Khin|Su|Thiri|Hnin|Mya|Ei|Nwe|Swe|Moe|Thin',
    'Min|Hlaing|Win|Htun|Thant|Aung|Lynn|Myint|Wai|Oo|Kyaw|Myo|Thu|Naing|Htet|Mon|Zaw|Soe',
    { order: 'personal' }),
  mongol: vocabulary('mn',
    'Batbold|Batsaikhan|Temuulen|Ganbaatar|Bold|Altan|Batbayar|Enkhbat|Erdene|Munkhbat|Dorj|Anand',
    'Bolormaa|Oyun|Saruul|Khulan|Enkhtuya|Nomin|Anu|Tuya|Solongo|Tsetseg|Narantuya|Oyuuna',
    'Boldyn|Dorjiin|Batyn|Ganiin|Tumuriin|Batbayaryn|Ganbaataryn|Sukhbaataryn|Davaagiin|Baataryn|Enkhbatyn|' +
    'Naranbaataryn|Pureviin|Dashiin|Jargalyn|Bayaryn',
    { order: 'patronymicFirst' }),
  persa: vocabulary('fa',
    'Ali|Arash|Reza|Amir|Hassan|Mehdi|Saeed|Farhad|Omid|Hossein|Mehran|Peyman',
    'Leila|Shirin|Fatemeh|Sara|Neda|Parisa|Maryam|Nazanin|Mahsa|Shadi|Roya|Mina',
    'Ahmadi|Mohammadi|Karimi|Hosseini|Rahimi|Akbari|Ebrahimi|Rezaei|Abbasi|Moradi|Jafari|Asadi|Sadeghi|Rahmani|Azizi|' +
    'Kazemi|Mousavi|Sharifi',
  ),
  turco: vocabulary('tr',
    'Mehmet|Mustafa|Ahmet|Ali|Murat|Yusuf|Emre|Can|Burak|Ömer|Kerem|İbrahim|Barış',
    'Elif|Zeynep|Ayşe|Fatma|Melis|Derya|Ece|Hatice|Özge|Selin|Merve|Esra|Aslı',
    'Yılmaz|Kaya|Demir|Şahin|Çelik|Yıldız|Yıldırım|Öztürk|Aydın|Özdemir|Arslan|Doğan|Kılıç|Aslan|Çetin|Koç|Eren|Güneş',
    { neutral: 'Deniz|Eylül|Derya|Yağmur|Özgür|Evrim' }),
  hebreo: vocabulary('he',
    'David|Eitan|Daniel|Noam|Amir|Yoav|Itai|Yossi|Moshe|Oren|Avi|Shai',
    'Yael|Noa|Tamar|Maya|Michal|Shira|Hila|Neta|Avital|Talia|Adi|Lior',
    'Cohen|Levi|Mizrahi|Peretz|Ben-David|Friedman|Katz|Azulay|Biton|Shapiro|Avraham|Golan|Shalev|Barak|Rosen|Segal|' +
    'Dayan|Goldstein',
    { neutral: 'Noam|Lior|Tal|Adi|Gal|Yuval|Shai' }),
  centroasiatico: vocabulary('uz',
    'Aziz|Rustam|Timur|Bekzod|Jasur|Olim|Jamshid|Kamol|Anvar|Alisher|Azizbek|Sardor',
    'Dilnoza|Madina|Shahnoza|Gulnora|Nilufar|Zilola|Malika|Sevara|Farida|Nodira|Nargiza|Zarina',
    'Karimov~Karimova|Usmonov~Usmonova|Rustamov~Rustamova|Ergashev~Ergasheva|Akhmedov~Akhmedova|Aliyev~Aliyeva|' +
    'Rahimov~Rahimova|Tursunov~Tursunova|Ismoilov~Ismoilova|Yusupov~Yusupova|Saidov~Saidova|Umarov~Umarova|' +
    'Nazarov~Nazarova|Oripov~Oripova|Murodov~Murodova|Sobirov~Sobirova|Hasanov~Hasanova|Salimov~Salimova',
  ),
  hindi: vocabulary('hi',
    'Aditya|Rahul|Rohan|Arjun|Vivek|Amit|Ajay|Rajesh|Ravi|Ashok|Anil|Raj|Karan|Deepak|Arvind|Nikhil',
    'Priya|Neha|Anita|Pooja|Asha|Lakshmi|Anjali|Kavita|Nisha|Meera|Sunita|Divya|Shreya|Sonal|Ritika',
    'Sharma|Gupta|Singh|Kumar|Mehta|Verma|Joshi|Kapoor|Yadav|Agarwal|Jain|Chandra|Mishra|Chauhan|Tiwari|Malhotra|' +
    'Bansal|Patel|Shah|Desai|Khanna|Pandey|Tripathi',
  ),
  tamil: vocabulary('ta',
    'Arun|Karthik|Murugan|Saravanan|Ramesh|Vijay|Suresh|Ashwin|Senthil|Kumar|Prakash|Rajan|Dinesh',
    'Priya|Anitha|Kavitha|Divya|Revathi|Meena|Lakshmi|Shalini|Deepa|Anjali|Vidya|Radha|Vaishnavi',
    'Raman|Krishnan|Balaji|Kumar|Siva|Subramanian|Rajendran|Ganesan|Venkatesan|Mani|Narayanan|Rajan|Arumugam|Chandran|' +
    'Srinivasan|Selvam|Raghavan|Prabhu',
    { order: 'patronymic' }),
  bengali: vocabulary('bn',
    'Arup|Subrata|Suman|Anirban|Abhijit|Pranab|Arindam|Debashish|Amit|Ranjit|Anup|Sanjay',
    'Ananya|Mousumi|Riya|Sujata|Rina|Debjani|Aparna|Nandita|Shreya|Sushmita|Piyali|Jaya',
    'Das|Ghosh|Chatterjee|Roy|Saha|Mukherjee|Banerjee|Sen|Dutta|Bose|Paul|Chakraborty|Pal|Mitra|Ghoshal|Sinha|Sarkar|' +
    'Mondal',
  ),
  pakistani: vocabulary('ur',
    'Ali|Ahmed|Bilal|Hassan|Usman|Imran|Zain|Hamza|Saad|Salman|Omar|Faisal|Asif',
    'Ayesha|Fatima|Zara|Hina|Sana|Mariam|Hira|Nadia|Rabia|Zainab|Mahira|Iqra|Amina',
    'Khan|Ahmed|Ali|Hussain|Malik|Shah|Sheikh|Qureshi|Abbas|Iqbal|Mirza|Siddiqui|Butt|Farooq|Mahmood|Akhtar|Chaudhry|' +
    'Aslam',
  ),
  bangladesi: vocabulary('bn',
    'Hasan|Tanvir|Arif|Rahim|Imran|Masud|Mahmud|Shakib|Rakib|Rafiq|Kamal|Nasir',
    'Farhana|Nusrat|Tasnim|Jannat|Sharmin|Sadia|Ayesha|Ruma|Salma|Sumaiya|Samira|Farida',
    'Rahman|Hossain|Islam|Ahmed|Chowdhury|Ali|Khan|Alam|Haque|Karim|Hasan|Uddin|Kabir|Talukder|Bhuiyan|Mahmud|Sarkar|' +
    'Sarker',
  ),
  cingales: vocabulary('si',
    'Kasun|Nimal|Chamara|Dinesh|Lahiru|Saman|Roshan|Amila|Chathura|Tharindu|Ashan|Nuwan',
    'Thilini|Ishara|Nadeesha|Dilini|Sanduni|Achini|Chamari|Nirmala|Nisansala|Anusha|Chathuri|Amali',
    'Perera|Fernando|Silva|Jayasinghe|Kumara|Bandara|Gunawardena|Wickramasinghe|Ranasinghe|Dissanayake|Karunaratne|' +
    'Senanayake|De Silva|Wijesinghe|Rajapaksa|Samarasinghe',
  ),
  nepali: vocabulary('ne',
    'Ram|Sunil|Dipak|Prakash|Sagar|Rajesh|Anil|Binod|Suraj|Bikash|Kiran|Santosh',
    'Sita|Sunita|Maya|Gita|Sabina|Anita|Puja|Sarita|Manisha|Rina|Priya|Asha',
    'Shrestha|Thapa|Tamang|Rai|Gurung|Sharma|Karki|Lama|Magar|Adhikari|Ghimire|Bhandari|Basnet|Pandey|Joshi|Bhattarai|' +
    'Poudel|Chaudhary',
  ),
};
