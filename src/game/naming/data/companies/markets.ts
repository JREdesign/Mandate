import type { Sector } from './families';

interface Market {
  group: string;
  roots: string[];
  descriptors?: Record<Sector, string>;
}

function market(group: string, roots: string, descriptors?: Record<Sector, string>): Market {
  return { group, roots: roots.split(' '), descriptors };
}

// Raíces comerciales sintéticas y descriptores de área para los mercados con vocabulario propio.
export const markets: Partial<Record<string, Market>> = {
  de: market('Gruppe',
    'Rheinwerk Eichenberg Hansa Elbstein Falkenau Bergfeld Silberbach Westtal Lindenhof Adlerstein Morgenstern Nordhafen Blauwald', {
      agro: 'Agrar', industry: 'Industrie', fashion: 'Mode', food: 'Lebensmittel',
      tech: 'Technik', health: 'Medizin', energy: 'Energie', education: 'Bildung',
      trade: 'Handel', travel: 'Reisen', finance: 'Finanz', construction: 'Bau',
      services: 'Dienste', transport: 'Verkehr', culture: 'Medien',
    }),
  fr: market('Groupe',
    'Montclair Clairval Valmont Bellarive Rochefort Beaumont Aubépine Étoile Bellecour Fontaine Montfleury Saint-Roch Vermeil', {
      agro: 'Terroirs', industry: 'Industrie', fashion: 'Couture', food: 'Saveurs',
      tech: 'Technologies', health: 'Santé', energy: 'Énergie', education: 'Formation',
      trade: 'Distribution', travel: 'Voyages', finance: 'Finance', construction: 'Bâtiment',
      services: 'Services', transport: 'Transports', culture: 'Créations',
    }),
  it: market('Gruppo',
    'Bellavita Valverde Riviera Levante Altavalle Monteluce Nuvola Alba Valleverde Orizzonte Stella Vento Fiorenza', {
      agro: 'Agricola', industry: 'Industrie', fashion: 'Moda', food: 'Sapori',
      tech: 'Sistemi', health: 'Salute', energy: 'Energia', education: 'Formazione',
      trade: 'Commercio', travel: 'Viaggi', finance: 'Finanza', construction: 'Costruzioni',
      services: 'Servizi', transport: 'Trasporti', culture: 'Cultura',
    }),
  pt: market('Grupo',
    'Lusovento Serra Valeverde Horizonte Atlântico Monteluz Beira Estrela Fontes Aurora Costa Ribeira Azulejo', {
      agro: 'Agro', industry: 'Indústrias', fashion: 'Moda', food: 'Alimentos',
      tech: 'Sistemas', health: 'Saúde', energy: 'Energia', education: 'Formação',
      trade: 'Comércio', travel: 'Viagens', finance: 'Capital', construction: 'Construções',
      services: 'Serviços', transport: 'Transportes', culture: 'Cultura',
    }),
  tr: market('Grubu',
    'Anadolu Marmara Yıldız Ege Kuzey Altınova Toros Kıyı Başkent Doğa Umut Deniz Güneş', {
      agro: 'Tarım', industry: 'Endüstri', fashion: 'Moda', food: 'Gıda',
      tech: 'Teknoloji', health: 'Sağlık', energy: 'Enerji', education: 'Eğitim',
      trade: 'Ticaret', travel: 'Turizm', finance: 'Finans', construction: 'İnşaat',
      services: 'Hizmetleri', transport: 'Taşımacılık', culture: 'Medya',
    }),
  ja: market('Group',
    'Takamori Aozora Hinode Yamashiro Kitahama Mizukawa Akatsuki Shinsei Hoshikawa Hikari Minato Aoyama Harumi', {
      agro: 'Nōgyō', industry: 'Kōgyō', fashion: 'Fashion', food: 'Shokuhin',
      tech: 'Giken', health: 'Iryō', energy: 'Denryoku', education: 'Kyōiku',
      trade: 'Shōji', travel: 'Kankō', finance: 'Finance', construction: 'Kensetsu',
      services: 'Service', transport: 'Unyu', culture: 'Media',
    }),
  zh: market('Group',
    'Longwei Tianhe Yunfeng Haixing Jinhai Mingyuan Huaxin Dongsheng Xinguang Hongda Qingyun Haoyang Lantian', {
      agro: 'Nongye', industry: 'Gongye', fashion: 'Fushi', food: 'Shipin',
      tech: 'Keji', health: 'Yiliao', energy: 'Nengyuan', education: 'Jiaoyu',
      trade: 'Shangmao', travel: 'Lüyou', finance: 'Jinrong', construction: 'Jianshe',
      services: 'Fuwu', transport: 'Yunshu', culture: 'Wenhua',
    }),
  ko: market('Group',
    'Mirae Hanbit Daesung Haneul Donghae Nuri Hansol Saerom Haedam Seorin Seongjin Jinsung Daeun', {
      agro: 'Farms', industry: 'Industrial', fashion: 'Fashion', food: 'Foods',
      tech: 'Tech', health: 'Medical', energy: 'Energy', education: 'Education',
      trade: 'Trading', travel: 'Travel', finance: 'Capital', construction: 'Construction',
      services: 'Services', transport: 'Transport', culture: 'Media',
    }),
  en: market('Group',
    'Westbridge Northfield Ashbrook Stonehaven Eastgate Highmoor Faircrest Whitecliff Blackwater Cedarfield Oakridge Brookhaven Kingsford Hillcrest Southbank Clearview'),
  nl: market('Groep',
    'Noordzee Rijnland Veerhaven Blauwberg Westland Waterkant Zilverdam Kraanwijk Dijkzicht Veldhuis', {
      agro: 'Agro', industry: 'Industrie', fashion: 'Mode', food: 'Voeding',
      tech: 'Techniek', health: 'Zorg', energy: 'Energie', education: 'Onderwijs',
      trade: 'Handel', travel: 'Reizen', finance: 'Financiën', construction: 'Bouw',
      services: 'Diensten', transport: 'Transport', culture: 'Media',
    }),
  ar: market('Group',
    'Nour Hilal Manara Najma Waha Safa Jabal Sahil Qamar Riyada Fajr Rawda'),
  hi: market('Group',
    'Pragati Nirmaan Aarav Jyoti Akash Udaan Sangam Uday Kiran Surya Navrang Vikas'),
  ru: market('Gruppa',
    'Vostok Severnaya Volna Raduga Luch Neva Ural Vektor Granit Orlov Iskra Volga'),
  sv: market('Group',
    'Bergvik Norrsund Lindholm Nordvik Silversjö Sjödal Västhamn Sundberg Ekholm Ljusdal', {
      agro: 'Agro', industry: 'Industri', fashion: 'Mode', food: 'Livsmedel',
      tech: 'Teknik', health: 'Hälsa', energy: 'Energi', education: 'Utbildning',
      trade: 'Handel', travel: 'Resor', finance: 'Finans', construction: 'Bygg',
      services: 'Tjänster', transport: 'Transport', culture: 'Media',
    }),
  pl: market('Grupa',
    'Warta Wisła Bałtyk Brzoza Orzeł Bursztyn Wschód Jantar Karpaty Polana'),
  fi: market('Group',
    'Järvi Koivu Pohjola Saaristo Valo Lumi Aalto Ranta Kallio Tähti'),
  id: market('Group',
    'Nusantara Bintang Cakra Mandiri Surya Samudra Jaya Utama Sentosa Lestari'),
  vi: market('Group',
    'MinhLong ViệtTín ĐôngHải AnPhú ĐạiAn HưngThịnh HoàngGia ÁnhDương TânPhát'),
};
