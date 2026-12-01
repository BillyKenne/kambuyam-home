// Données de Kambuyam Éducation : matières, niveaux, examens, guides, quiz et profils d'exemple.
// Les profils de répétiteurs sont des EXEMPLES (personnes fictives) pour la démonstration.
window.KE_DATA = (function () {
  const subjects = {
    maths: { fr: 'Mathématiques', en: 'Mathematics' },
    physique: { fr: 'Physique', en: 'Physics' },
    chimie: { fr: 'Chimie', en: 'Chemistry' },
    svt: { fr: 'SVT', en: 'Biology' },
    francais: { fr: 'Français', en: 'French' },
    anglais: { fr: 'Anglais', en: 'English Language' },
    philo: { fr: 'Philosophie', en: 'Philosophy' },
    histgeo: { fr: 'Histoire-Géo / ECM', en: 'History & Geography' },
    info: { fr: 'Informatique', en: 'Computer Science' },
    eco: { fr: 'Économie', en: 'Economics' },
    compta: { fr: 'Comptabilité', en: 'Accounting' },
    langues: { fr: 'Allemand / Espagnol', en: 'German / Spanish' },
    base: { fr: 'Lecture, écriture, calcul', en: 'Reading, writing, numeracy' },
    lit: { fr: 'Littérature', en: 'Literature in English' }
  };

  const levels = {
    primaire: { fr: 'Primaire (SIL à CM2)', en: 'Primary (Class 1 to 6)' },
    college: { fr: 'Collège (6e à 3e)', en: 'Secondary (Form 1 to 5)' },
    lycee: { fr: 'Lycée (2nde à Tle)', en: 'High school (Lower & Upper Sixth)' },
    sup: { fr: 'Université / BTS', en: 'University / HND' },
    concours: { fr: 'Concours (ENS, médecine, polytech…)', en: 'Competitive entrance exams' }
  };

  const modes = {
    dom: { fr: 'À domicile', en: 'At home' },
    chez: { fr: 'Chez le prof', en: "At the tutor's place" },
    ligne: { fr: 'En ligne (WhatsApp, appel)', en: 'Online (WhatsApp, call)' },
    groupe: { fr: 'Petit groupe', en: 'Small group' }
  };

  const cities = ['Douala', 'Yaoundé', 'Bafoussam', 'Bamenda', 'Buea', 'Limbé', 'Garoua', 'Maroua', 'Ngaoundéré', 'Bertoua', 'Ebolowa', 'Kribi', 'Dschang', 'Kumba', 'Nkongsamba'];

  // Profils d'exemple (fictifs).
  const tutors = [
    { id: 't1', name: 'Hervé Tchinda', city: 'Douala', area: 'Bonamoussadi', sys: 'fr', subjects: ['maths', 'physique'], levels: ['college', 'lycee'], modes: ['dom', 'ligne', 'groupe'], price: 3500, rating: 4.9, reviews: 38, years: 7, diploma: { fr: 'Master de mathématiques, Université de Douala', en: "Master's in Mathematics, University of Douala" }, bio: { fr: "Professeur de maths au lycée depuis 7 ans. Je prépare surtout au Probatoire et au Bac C et D : méthode, rigueur, et beaucoup d'anciens sujets corrigés ensemble.", en: 'High-school maths teacher for 7 years. I mainly prepare students for the Probatoire and Bac C/D with method, rigour and lots of past papers.' }, exams: ['probatoire', 'bac'], avail: { fr: 'Soirs en semaine, samedi matin', en: 'Weekday evenings, Saturday morning' } },
    { id: 't2', name: 'Grace Ayuk', city: 'Buea', area: 'Molyko', sys: 'en', subjects: ['svt', 'chimie'], levels: ['college', 'lycee'], modes: ['dom', 'ligne'], price: 3000, rating: 4.8, reviews: 27, years: 5, diploma: { fr: 'Licence de biochimie, Université de Buea', en: 'BSc Biochemistry, University of Buea' }, bio: { fr: "J'accompagne les élèves anglophones en Biology et Chemistry pour le GCE O et A Level. Fiches claires et exercices de type examen.", en: 'I help students in Biology and Chemistry for GCE O and A Level, with clear notes and exam-style practice.' }, exams: ['gceo', 'gcea'], avail: { fr: 'Après-midi et week-end', en: 'Afternoons and weekends' } },
    { id: 't3', name: 'Mireille Ngo Bassa', city: 'Yaoundé', area: 'Bastos', sys: 'fr', subjects: ['francais', 'philo'], levels: ['lycee', 'concours'], modes: ['dom', 'chez', 'ligne'], price: 4000, rating: 5.0, reviews: 19, years: 9, diploma: { fr: 'DIPES II Lettres modernes, ENS Yaoundé', en: 'DIPES II Modern Letters, ENS Yaoundé' }, bio: { fr: "Professeure certifiée de lettres. Dissertation, commentaire, contraction de texte : on apprend la méthode pas à pas jusqu'à ce qu'elle devienne naturelle.", en: 'Certified literature teacher. Essays, commentary, summary writing: we learn the method step by step.' }, exams: ['bac', 'probatoire', 'concours'], avail: { fr: 'Mercredi, samedi', en: 'Wednesday, Saturday' } },
    { id: 't4', name: 'Emmanuel Fon', city: 'Bamenda', area: 'Nkwen', sys: 'en', subjects: ['maths', 'physique'], levels: ['college', 'lycee'], modes: ['ligne', 'groupe'], price: 2500, rating: 4.7, reviews: 44, years: 6, diploma: { fr: 'Licence de physique, Université de Bamenda', en: 'BSc Physics, University of Bamenda' }, bio: { fr: "Cours en ligne par WhatsApp et appel pour les élèves qui ne peuvent pas aller en classe. Petits groupes pour réduire le prix.", en: "Online lessons by WhatsApp and phone for students who can't attend school regularly. Small groups to keep prices low." }, exams: ['gceo', 'gcea'], avail: { fr: 'Tous les jours, 16 h à 20 h', en: 'Every day, 4 pm to 8 pm' } },
    { id: 't5', name: 'Aïssatou Bello', city: 'Garoua', area: 'Plateau', sys: 'fr', subjects: ['maths', 'francais', 'base'], levels: ['primaire', 'college'], modes: ['dom', 'groupe'], price: 2000, rating: 4.9, reviews: 31, years: 4, diploma: { fr: 'Institutrice, ENIEG de Garoua', en: 'Primary school teacher, ENIEG Garoua' }, bio: { fr: "Institutrice. J'aide les enfants qui ont du mal à lire et à compter, et je prépare au CEP et au concours d'entrée en 6e.", en: 'Primary teacher. I help children who struggle with reading and maths, and prepare for the CEP and entrance exam.' }, exams: ['cep'], avail: { fr: 'Après 15 h et samedi', en: 'After 3 pm and Saturday' } },
    { id: 't6', name: 'Brice Kamdem', city: 'Bafoussam', area: 'Tamdja', sys: 'fr', subjects: ['info', 'maths'], levels: ['lycee', 'sup'], modes: ['ligne', 'chez'], price: 3500, rating: 4.6, reviews: 15, years: 3, diploma: { fr: "Ingénieur informaticien, ENSP Yaoundé", en: 'Computer engineer, ENSP Yaoundé' }, bio: { fr: "Algorithmique, programmation, bureautique, et maths pour la prépa aux concours d'ingénieurs.", en: 'Algorithms, programming, office tools and maths for engineering entrance exams.' }, exams: ['bac', 'concours'], avail: { fr: 'Soirs et dimanche', en: 'Evenings and Sunday' } },
    { id: 't7', name: 'Sandrine Mbarga', city: 'Yaoundé', area: 'Ngoa-Ekellé', sys: 'both', subjects: ['anglais', 'francais'], levels: ['college', 'lycee', 'sup'], modes: ['dom', 'ligne'], price: 3000, rating: 4.8, reviews: 52, years: 8, diploma: { fr: 'Licence bilingue anglais-français, Université de Yaoundé I', en: 'BA Bilingual Studies, University of Yaoundé I' }, bio: { fr: "Je fais progresser les francophones en anglais et les anglophones en français. Utile pour l'épreuve de langue au BEPC, au Bac et au GCE.", en: 'I help francophones with English and anglophones with French, for the BEPC, Bac and GCE language papers.' }, exams: ['bepc', 'bac', 'gceo'], avail: { fr: 'Lundi au samedi', en: 'Monday to Saturday' } },
    { id: 't8', name: 'Jean-Paul Essomba', city: 'Douala', area: 'Logpom', sys: 'fr', subjects: ['svt', 'chimie'], levels: ['lycee', 'concours'], modes: ['dom', 'groupe'], price: 4500, rating: 4.9, reviews: 23, years: 11, diploma: { fr: 'Doctorat en biologie, Université de Douala', en: 'PhD in Biology, University of Douala' }, bio: { fr: "Je prépare au Bac D et aux concours de médecine (FMSB, FMSP) : cours, QCM chronométrés et suivi du rythme de révision.", en: 'I prepare students for the Bac D and medical school entrance exams with lessons, timed MCQs and revision follow-up.' }, exams: ['bac', 'concours'], avail: { fr: 'Samedi et dimanche', en: 'Saturday and Sunday' } },
    { id: 't9', name: 'Christelle Ndi', city: 'Limbé', area: 'Down Beach', sys: 'en', subjects: ['eco', 'compta'], levels: ['lycee', 'sup'], modes: ['dom', 'ligne'], price: 3000, rating: 4.7, reviews: 12, years: 4, diploma: { fr: 'Master en comptabilité, Université de Buea', en: 'MSc Accounting, University of Buea' }, bio: { fr: "Economics et Accounting pour le GCE A Level et les étudiants de HND.", en: 'Economics and Accounting for GCE A Level and HND students.' }, exams: ['gcea'], avail: { fr: 'Soirs en semaine', en: 'Weekday evenings' } },
    { id: 't10', name: 'Ibrahim Moussa', city: 'Maroua', area: 'Domayo', sys: 'fr', subjects: ['maths', 'physique', 'chimie'], levels: ['college', 'lycee'], modes: ['dom', 'ligne', 'groupe'], price: 2000, rating: 4.8, reviews: 29, years: 5, diploma: { fr: 'Licence de physique, Université de Maroua', en: 'BSc Physics, University of Maroua' }, bio: { fr: "Je donne aussi des cours solidaires aux élèves déplacés de l'Extrême-Nord. Explications simples, en français et en fulfulde si besoin.", en: 'I also give free solidarity lessons to displaced students in the Far North. Simple explanations, in French or Fulfulde if needed.' }, exams: ['bepc', 'probatoire'], avail: { fr: 'Tous les jours après 16 h', en: 'Every day after 4 pm' }, solidarity: true },
    { id: 't11', name: 'Paulette Owona', city: 'Ebolowa', area: 'Centre', sys: 'fr', subjects: ['histgeo', 'francais'], levels: ['college', 'lycee'], modes: ['dom', 'chez'], price: 2500, rating: 4.6, reviews: 9, years: 6, diploma: { fr: 'DIPES II Histoire-Géographie, ENS Yaoundé', en: 'DIPES II History-Geography, ENS Yaoundé' }, bio: { fr: "Histoire, géographie et ECM : apprendre ses leçons sans les réciter bêtement, avec des cartes et des frises.", en: 'History, geography and citizenship: learning with maps and timelines rather than rote recitation.' }, exams: ['bepc', 'probatoire', 'bac'], avail: { fr: 'Mercredi après-midi, samedi', en: 'Wednesday afternoon, Saturday' } },
    { id: 't12', name: 'Derick Tabi', city: 'Kumba', area: 'Fiango', sys: 'en', subjects: ['maths', 'base'], levels: ['primaire', 'college'], modes: ['dom', 'groupe', 'ligne'], price: 2000, rating: 4.9, reviews: 21, years: 5, diploma: { fr: 'Grade I Teacher, GTTC Kumba', en: 'Grade I Teacher, GTTC Kumba' }, bio: { fr: "Je prépare les enfants anglophones au Common Entrance et au FSLC, et je remets à niveau ceux qui ont perdu des années d'école.", en: 'I prepare children for the Common Entrance and FSLC, and help those who lost school years catch up.' }, exams: ['cep'], avail: { fr: 'Lundi au vendredi après 14 h', en: 'Monday to Friday after 2 pm' }, solidarity: true },
    { id: 't13', name: 'Arnaud Fotso', city: 'Dschang', area: 'Foto', sys: 'fr', subjects: ['eco', 'maths'], levels: ['lycee', 'sup', 'concours'], modes: ['ligne', 'chez'], price: 3000, rating: 4.5, reviews: 11, years: 3, diploma: { fr: "Master d'économie, Université de Dschang", en: "Master's in Economics, University of Dschang" }, bio: { fr: "Économie générale, statistiques, et préparation aux concours ESSEC, IRIC et ENAM (épreuves de culture générale et de synthèse).", en: 'Economics, statistics and preparation for ESSEC, IRIC and ENAM entrance exams.' }, exams: ['concours'], avail: { fr: 'Soirs et week-end', en: 'Evenings and weekends' } },
    { id: 't14', name: 'Rosine Abena', city: 'Douala', area: 'Akwa', sys: 'fr', subjects: ['base', 'francais', 'maths'], levels: ['primaire'], modes: ['dom'], price: 2000, rating: 4.9, reviews: 40, years: 12, diploma: { fr: 'Institutrice principale, ENIEG Douala', en: 'Senior primary teacher, ENIEG Douala' }, bio: { fr: "Aide aux devoirs et remise à niveau pour les petits, avec un cahier de liaison pour les parents après chaque séance.", en: 'Homework help and catch-up for young children, with a notebook for parents after each session.' }, exams: ['cep'], avail: { fr: 'Lundi au vendredi, 16 h à 18 h', en: 'Monday to Friday, 4 pm to 6 pm' } },
    { id: 't15', name: 'Samuel Ekane', city: 'Yaoundé', area: 'Biyem-Assi', sys: 'both', subjects: ['physique', 'maths', 'chimie'], levels: ['lycee', 'concours'], modes: ['dom', 'ligne', 'groupe'], price: 4000, rating: 4.8, reviews: 34, years: 10, diploma: { fr: 'Ingénieur, École Nationale Supérieure Polytechnique', en: 'Engineer, National Advanced School of Engineering' }, bio: { fr: "Bilingue. Je prépare au concours de Polytechnique et au Bac C/E comme au GCE A Level (Physics, Further Maths).", en: 'Bilingual. I prepare students for the Polytechnique entrance exam, the Bac C/E and GCE A Level Physics and Further Maths.' }, exams: ['bac', 'gcea', 'concours'], avail: { fr: 'Samedi et dimanche', en: 'Saturday and Sunday' } },
    { id: 't16', name: 'Clarisse Nkeng', city: 'Ngaoundéré', area: 'Dang', sys: 'fr', subjects: ['svt', 'histgeo'], levels: ['college', 'lycee'], modes: ['dom', 'groupe'], price: 2500, rating: 4.7, reviews: 14, years: 4, diploma: { fr: 'Licence de biologie, Université de Ngaoundéré', en: 'BSc Biology, University of Ngaoundéré' }, bio: { fr: "SVT pour le BEPC et le Bac A et D, avec des schémas simples à reproduire le jour de l'examen.", en: 'Biology for the BEPC and Bac A/D, with simple diagrams to reproduce on exam day.' }, exams: ['bepc', 'bac'], avail: { fr: 'Après 15 h', en: 'After 3 pm' } }
  ];

  // Dates estimées d'après le calendrier officiel 2026 : à confirmer par les communiqués officiels.
  const exams = [
    { id: 'cep', sys: 'both', name: { fr: 'CEP / FSLC et entrée en 6e', en: 'FSLC / CEP and Common Entrance' }, who: { fr: 'Fin du primaire. Organisé par le MINEDUB.', en: 'End of primary school. Organised by MINEDUB.' }, date: '2027-06-15', level: 'primaire', subjects: ['base', 'francais', 'anglais', 'histgeo'], color: '#f2a33a' },
    { id: 'bepc', sys: 'fr', name: { fr: 'BEPC', en: 'BEPC' }, who: { fr: 'Fin du collège (3e). Organisé par la DECC du MINESEC.', en: 'End of lower secondary (3e), francophone system. Organised by MINESEC.' }, date: '2027-06-01', level: 'college', subjects: ['maths', 'francais', 'anglais', 'svt', 'physique', 'histgeo'], color: '#1d9fb2' },
    { id: 'gceo', sys: 'en', name: { fr: 'GCE Ordinary Level', en: 'GCE Ordinary Level' }, who: { fr: 'Fin du Form 5, système anglophone. Organisé par le GCE Board.', en: 'End of Form 5, anglophone system. Organised by the Cameroon GCE Board.' }, date: '2027-06-01', level: 'college', subjects: ['maths', 'anglais', 'svt', 'chimie', 'physique', 'histgeo', 'eco'], color: '#24b562' },
    { id: 'probatoire', sys: 'fr', name: { fr: 'Probatoire', en: 'Probatoire' }, who: { fr: "Fin de la 1re. Organisé par l'Office du Baccalauréat du Cameroun (OBC).", en: 'End of Première, francophone system. Organised by the OBC.' }, date: '2027-06-08', level: 'lycee', subjects: ['maths', 'physique', 'chimie', 'svt', 'francais', 'anglais', 'histgeo'], color: '#7b61c9' },
    { id: 'bac', sys: 'fr', name: { fr: 'Baccalauréat', en: 'Baccalauréat' }, who: { fr: "Fin de la Terminale. Organisé par l'Office du Baccalauréat du Cameroun (OBC).", en: 'End of Terminale, francophone system. Organised by the OBC.' }, date: '2027-05-24', level: 'lycee', subjects: ['maths', 'physique', 'chimie', 'svt', 'philo', 'francais', 'anglais', 'histgeo'], color: '#e0503a' },
    { id: 'gcea', sys: 'en', name: { fr: 'GCE Advanced Level', en: 'GCE Advanced Level' }, who: { fr: 'Fin de l\'Upper Sixth, système anglophone. Organisé par le GCE Board.', en: 'End of Upper Sixth. Organised by the Cameroon GCE Board.' }, date: '2027-06-01', level: 'lycee', subjects: ['maths', 'physique', 'chimie', 'svt', 'eco', 'lit', 'histgeo'], color: '#13707d' },
    { id: 'concours', sys: 'both', name: { fr: 'Concours des grandes écoles', en: 'Higher-school entrance exams' }, who: { fr: 'ENS, Polytechnique, médecine, ENAM, IRIC, ESSEC… Dates fixées par chaque école, en général de juillet à octobre.', en: 'ENS, Polytechnique, medicine, ENAM, IRIC, ESSEC… Each school sets its own dates, usually July to October.' }, date: '2027-08-01', level: 'concours', subjects: ['maths', 'physique', 'svt', 'francais', 'anglais', 'histgeo'], color: '#c2410c' }
  ];

  // Conseils propres à chaque examen.
  const examTips = {
    cep: { fr: ["Lire chaque jour 15 minutes à voix haute avec un adulte.", "Réciter les tables de multiplication en jouant, pas seulement en les copiant.", "Faire une dictée courte deux fois par semaine et corriger ensemble chaque faute.", "S'entraîner aux problèmes de la vie courante : monnaie, marché, distances."], en: ['Read aloud for 15 minutes every day with an adult.', 'Practise times tables through games, not only by copying.', 'Do a short dictation twice a week and correct every mistake together.', 'Practise everyday word problems: money, market, distances.'] },
    bepc: { fr: ["Les maths et le français pèsent lourd : ne les abandonne jamais, même une semaine.", "Pour l'histoire-géo, fais des frises et des cartes de mémoire plutôt que de recopier le cours.", "Refais les anciennes épreuves du BEPC en temps limité, puis corrige avec ton prof.", "Soigne la présentation : écriture lisible, résultats encadrés, marges."], en: ['Maths and French carry a lot of weight: never drop them, even for a week.', 'For history and geography, draw timelines and maps from memory instead of copying notes.', 'Redo past BEPC papers under time limits, then correct them with a tutor.', 'Care about presentation: readable handwriting, boxed answers, margins.'] },
    gceo: { fr: ["Choisis bien tes matières : il faut en général réussir au moins 4 papers, dont l'anglais, selon la filière visée.", "Les papers 1 sont des QCM : entraîne-toi au chronomètre, environ une minute par question.", "Pour les sciences, apprends les schémas annotés : ils rapportent des points faciles.", "Lis les rapports d'examinateurs quand ton école les a : ils montrent les erreurs fréquentes."], en: ['Pick your subjects carefully: you usually need at least 4 passes, including English, depending on your next stream.', 'Paper 1 is multiple choice: practise with a timer, about one minute per question.', 'In sciences, learn labelled diagrams: they are easy marks.', "Read examiners' reports when your school has them: they show common mistakes."] },
    probatoire: { fr: ["Le Probatoire conditionne l'entrée en Terminale : il se prépare dès la rentrée.", "Matières à fort coefficient de ta série d'abord : vérifie-les avec ton professeur principal.", "En physique-chimie, apprends les formules avec leurs unités, c'est là qu'on perd des points.", "Fais une épreuve complète par semaine à partir de mars."], en: ['The Probatoire decides entry into Terminale: start preparing from the first term.', 'Focus first on the high-weight subjects of your stream (check with your class teacher).', 'In physics and chemistry, learn formulas with their units: that is where marks are lost.', 'Do one complete past paper per week from March.'] },
    bac: { fr: ["En 2026, seuls 42 % des candidats ont réussi le Bac général (résultats provisoires de l'OBC) : la régularité fait la différence.", "La philosophie se prépare toute l'année : une dissertation rédigée et corrigée toutes les deux semaines.", "Pour les séries C, D et E, les maths et les sciences physiques décident souvent du résultat.", "Les deux dernières semaines : plus de nouveau cours, seulement des sujets et des fiches."], en: ['In 2026 only 42% of candidates passed the general Bac (OBC provisional results): steady work makes the difference.', 'Philosophy is prepared all year: one essay written and corrected every two weeks.', 'For C, D and E streams, maths and physics often decide the result.', 'Last two weeks: no new lessons, only past papers and summary notes.'] },
    gcea: { fr: ["En 2026, le taux de réussite à l'A Level est tombé à 61,78 % (GCE Board) : commence tôt.", "Trois matières principales, c'est un programme lourd : un planning par matière dès le Lower Sixth.", "Entraîne-toi sur les papers structurés : la façon de rédiger compte autant que la réponse.", "Les candidats externes réussissent beaucoup moins (49 % en 2026) : rejoins un groupe ou un répétiteur pour garder le rythme."], en: ['In 2026 the A Level pass rate fell to 61.78% (GCE Board): start early.', 'Three main subjects is a heavy load: plan each subject from Lower Sixth.', 'Practise structured papers: how you write counts as much as the answer.', 'External candidates pass far less often (49% in 2026): join a group or get a tutor to keep the pace.'] },
    concours: { fr: ["Vérifie le communiqué officiel de chaque école : dates, pièces du dossier, frais, épreuves.", "Méfie-toi des « listes déjà prêtes » et des intermédiaires qui demandent de l'argent pour être admis : c'est une arnaque et c'est puni.", "La culture générale se travaille en lisant l'actualité un peu chaque jour.", "Entraîne-toi aux QCM chronométrés : la vitesse compte autant que le savoir."], en: ["Check each school's official notice: dates, documents, fees, papers.", 'Beware of "ready lists" and middlemen asking money for admission: it is a scam and it is punished.', 'General knowledge comes from reading the news a little every day.', 'Practise timed MCQs: speed matters as much as knowledge.'] }
  };

  // Quiz d'entraînement (questions originales écrites pour Kambuyam). a = index de la bonne réponse.
  const quizzes = {
    cep: [
      { s: 'maths', q: { fr: 'Maman achète 3 kg de tomates à 600 FCFA le kilo. Elle paie avec 2 000 FCFA. Combien lui rend-on ?', en: 'Mum buys 3 kg of tomatoes at 600 FCFA per kilo and pays with 2,000 FCFA. How much change does she get?' }, o: ['200 FCFA', '1 400 FCFA', '1 800 FCFA', '600 FCFA'], a: 0, e: { fr: '3 × 600 = 1 800 FCFA. 2 000 − 1 800 = 200 FCFA.', en: '3 × 600 = 1,800. 2,000 − 1,800 = 200 FCFA.' } },
      { s: 'histgeo', q: { fr: 'Quelle est la capitale politique du Cameroun ?', en: 'What is the political capital of Cameroon?' }, o: ['Douala', 'Yaoundé', 'Bamenda', 'Garoua'], a: 1, e: { fr: 'Yaoundé est la capitale politique ; Douala est la capitale économique.', en: 'Yaoundé is the political capital; Douala is the economic capital.' } },
      { s: 'francais', q: { fr: 'Dans « Les enfants jouent dans la cour », quel est le verbe ?', en: 'In the French sentence « Les enfants jouent dans la cour », which word is the verb?' }, o: ['enfants', 'jouent', 'dans', 'cour'], a: 1, e: { fr: '« Jouent » exprime l\'action : c\'est le verbe jouer au présent.', en: '« Jouent » is the action: the verb jouer (to play) in the present tense.' } },
      { s: 'maths', q: { fr: 'Combien font 7 × 8 ?', en: 'What is 7 × 8?' }, o: ['54', '56', '63', '48'], a: 1, e: { fr: '7 × 8 = 56.', en: '7 × 8 = 56.' } },
      { s: 'histgeo', q: { fr: 'Combien de régions compte le Cameroun ?', en: 'How many regions does Cameroon have?' }, o: ['8', '10', '12', '58'], a: 1, e: { fr: 'Le Cameroun compte 10 régions (et 58 départements).', en: 'Cameroon has 10 regions (and 58 divisions).' } },
      { s: 'base', q: { fr: 'Quel est le plus haut sommet du Cameroun ?', en: "What is Cameroon's highest peak?" }, o: ['Le mont Manengouba', 'Le mont Cameroun', 'Le mont Oku', 'Les monts Mandara'], a: 1, e: { fr: 'Le mont Cameroun, près de Buea, culmine à plus de 4 000 m.', en: 'Mount Cameroon, near Buea, rises above 4,000 m.' } }
    ],
    bepc: [
      { s: 'maths', q: { fr: 'Résous : 3x − 5 = 10', en: 'Solve: 3x − 5 = 10' }, o: ['x = 3', 'x = 5', 'x = 15', 'x = 5/3'], a: 1, e: { fr: '3x = 15 donc x = 5.', en: '3x = 15 so x = 5.' } },
      { s: 'maths', q: { fr: 'Un triangle rectangle a des côtés de l\'angle droit de 6 cm et 8 cm. Combien mesure l\'hypoténuse ?', en: 'A right triangle has legs of 6 cm and 8 cm. How long is the hypotenuse?' }, o: ['10 cm', '14 cm', '12 cm', '9 cm'], a: 0, e: { fr: 'Pythagore : 6² + 8² = 36 + 64 = 100, donc 10 cm.', en: 'Pythagoras: 36 + 64 = 100, so 10 cm.' } },
      { s: 'svt', q: { fr: 'Au cours de la photosynthèse, la plante rejette :', en: 'During photosynthesis, a plant releases:' }, o: ['du dioxyde de carbone', 'du dioxygène', "de l'azote", 'de la vapeur de sel'], a: 1, e: { fr: 'La plante absorbe le CO₂ et rejette le dioxygène (O₂) à la lumière.', en: 'The plant takes in CO₂ and releases oxygen (O₂) in light.' } },
      { s: 'physique', q: { fr: "Quelle est l'unité de la tension électrique ?", en: 'What is the unit of electrical voltage?' }, o: ["l'ampère", 'le volt', 'le watt', "l'ohm"], a: 1, e: { fr: 'La tension se mesure en volts (V) avec un voltmètre.', en: 'Voltage is measured in volts (V) with a voltmeter.' } },
      { s: 'histgeo', q: { fr: 'Le Cameroun sous administration française devient indépendant le :', en: 'French-administered Cameroon became independent on:' }, o: ['1er janvier 1960', '1er octobre 1961', '20 mai 1972', '11 février 1961'], a: 0, e: { fr: '1er janvier 1960. La réunification avec le Southern Cameroons date du 1er octobre 1961.', en: '1 January 1960. Reunification with Southern Cameroons came on 1 October 1961.' } },
      { s: 'francais', q: { fr: 'Conjugue « finir » à la 1re personne du pluriel du présent :', en: 'Conjugate « finir » (1st person plural, present tense):' }, o: ['nous finissons', 'nous finons', 'nous finirons', 'nous finissions'], a: 0, e: { fr: 'Verbe du 2e groupe : nous finissons.', en: 'Second-group verb: nous finissons.' } },
      { s: 'maths', q: { fr: 'Calcule 3/4 + 1/2', en: 'Calculate 3/4 + 1/2' }, o: ['4/6', '5/4', '1', '3/8'], a: 1, e: { fr: '3/4 + 2/4 = 5/4.', en: '3/4 + 2/4 = 5/4.' } }
    ],
    gceo: [
      { s: 'maths', q: { fr: 'Résous 2x + 3 = 11', en: 'Solve 2x + 3 = 11' }, o: ['x = 4', 'x = 7', 'x = 5', 'x = 3'], a: 0, e: { fr: '2x = 8 donc x = 4.', en: '2x = 8 so x = 4.' } },
      { s: 'maths', q: { fr: 'Aire d\'un cercle de rayon 7 cm (π = 22/7) ?', en: 'Area of a circle of radius 7 cm (take π = 22/7)?' }, o: ['44 cm²', '154 cm²', '49 cm²', '308 cm²'], a: 1, e: { fr: 'πr² = 22/7 × 49 = 154 cm².', en: 'πr² = 22/7 × 49 = 154 cm².' } },
      { s: 'svt', q: { fr: 'Dans quel organite a lieu la respiration cellulaire ?', en: 'In which organelle does cellular respiration take place?' }, o: ['Nucleus', 'Mitochondrion', 'Ribosome', 'Cell wall'], a: 1, e: { fr: 'La mitochondrie produit l\'énergie (ATP).', en: 'The mitochondrion releases energy (ATP).' } },
      { s: 'chimie', q: { fr: 'Le numéro atomique d\'un élément est égal au nombre de :', en: 'The atomic number of an element equals the number of:' }, o: ['neutrons', 'protons', 'nucleons', 'shells'], a: 1, e: { fr: 'Numéro atomique Z = nombre de protons.', en: 'Atomic number Z = number of protons.' } },
      { s: 'physique', q: { fr: 'Unité SI de la force ?', en: 'SI unit of force?' }, o: ['Joule', 'Newton', 'Watt', 'Pascal'], a: 1, e: { fr: 'La force se mesure en newtons (N).', en: 'Force is measured in newtons (N).' } },
      { s: 'anglais', q: { fr: 'Choisis le mot le plus proche de « reluctant » :', en: 'Choose the word closest in meaning to "reluctant":' }, o: ['eager', 'unwilling', 'angry', 'tired'], a: 1, e: { fr: '« Reluctant » = qui n\'a pas envie, hésitant.', en: 'Reluctant means unwilling or hesitant.' } },
      { s: 'histgeo', q: { fr: 'En quelle année a eu lieu la réunification du Cameroun ?', en: 'In which year did the reunification of Cameroon take place?' }, o: ['1960', '1961', '1972', '1984'], a: 1, e: { fr: '1er octobre 1961.', en: '1 October 1961.' } }
    ],
    probatoire: [
      { s: 'maths', q: { fr: 'Dérivée de f(x) = x² + 3x ?', en: 'Derivative of f(x) = x² + 3x?' }, o: ['2x + 3', 'x + 3', '2x', 'x² + 3'], a: 0, e: { fr: "(x²)' = 2x et (3x)' = 3.", en: "(x²)' = 2x and (3x)' = 3." } },
      { s: 'maths', q: { fr: "L'équation x² − 4x + 4 = 0 a :", en: 'The equation x² − 4x + 4 = 0 has:' }, o: ['deux solutions', 'une solution double', 'aucune solution réelle', 'trois solutions'], a: 1, e: { fr: 'Δ = 16 − 16 = 0 : une solution double x = 2.', en: 'Δ = 16 − 16 = 0: one repeated root x = 2.' } },
      { s: 'physique', q: { fr: 'Un appareil alimenté sous 220 V consomme 0,5 A. Sa puissance est :', en: 'A device on 220 V draws 0.5 A. Its power is:' }, o: ['110 W', '440 W', '220,5 W', '44 W'], a: 0, e: { fr: 'P = U × I = 220 × 0,5 = 110 W.', en: 'P = U × I = 220 × 0.5 = 110 W.' } },
      { s: 'chimie', q: { fr: "À 25 °C, une solution neutre a un pH égal à :", en: 'At 25 °C a neutral solution has a pH of:' }, o: ['0', '7', '14', '1'], a: 1, e: { fr: 'pH = 7 : ni acide, ni basique.', en: 'pH 7: neither acidic nor basic.' } },
      { s: 'francais', q: { fr: '« Cet homme est un lion » est :', en: '« Cet homme est un lion » is:' }, o: ['une comparaison', 'une métaphore', 'une litote', 'un euphémisme'], a: 1, e: { fr: "Rapprochement sans outil de comparaison (comme, tel…) : métaphore.", en: 'A comparison without "like/as": a metaphor.' } },
      { s: 'svt', q: { fr: 'Le support de l\'information génétique est :', en: 'Genetic information is carried by:' }, o: ["l'ADN", 'les lipides', 'le glucose', "l'amidon"], a: 0, e: { fr: "L'ADN, contenu dans les chromosomes.", en: 'DNA, found in chromosomes.' } }
    ],
    bac: [
      { s: 'maths', q: { fr: 'Que vaut ln(e²) ?', en: 'What is ln(e²)?' }, o: ['e', '2', '1', '2e'], a: 1, e: { fr: 'ln(e²) = 2 ln(e) = 2.', en: 'ln(e²) = 2 ln(e) = 2.' } },
      { s: 'maths', q: { fr: '∫ de 0 à 1 de 2x dx = ?', en: '∫ from 0 to 1 of 2x dx = ?' }, o: ['2', '1', '1/2', '0'], a: 1, e: { fr: 'Primitive x², donc 1² − 0² = 1.', en: 'Antiderivative x², so 1 − 0 = 1.' } },
      { s: 'philo', q: { fr: 'Qui a écrit « Je pense, donc je suis » ?', en: 'Who wrote "I think, therefore I am"?' }, o: ['Platon', 'Descartes', 'Kant', 'Rousseau'], a: 1, e: { fr: 'René Descartes, Discours de la méthode (1637).', en: 'René Descartes, Discourse on the Method (1637).' } },
      { s: 'svt', q: { fr: 'La méiose d\'une cellule produit :', en: 'Meiosis of one cell produces:' }, o: ['2 cellules diploïdes', '4 cellules haploïdes', '2 cellules haploïdes', '4 cellules diploïdes'], a: 1, e: { fr: 'Deux divisions successives : 4 cellules haploïdes (gamètes).', en: 'Two successive divisions: 4 haploid cells.' } },
      { s: 'physique', q: { fr: 'Deuxième loi de Newton :', en: "Newton's second law:" }, o: ['F = m × a', 'F = m / a', 'E = m × c', 'P = m × g × h'], a: 0, e: { fr: 'Somme des forces = masse × accélération.', en: 'Net force = mass × acceleration.' } },
      { s: 'histgeo', q: { fr: "L'Organisation des Nations unies a été créée en :", en: 'The United Nations was founded in:' }, o: ['1919', '1945', '1960', '1948'], a: 1, e: { fr: 'En 1945, à la fin de la Seconde Guerre mondiale (Charte de San Francisco).', en: 'In 1945, at the end of WWII (San Francisco Charter).' } },
      { s: 'chimie', q: { fr: 'Un acide fort dans l\'eau :', en: 'A strong acid in water:' }, o: ['se dissocie totalement', 'ne se dissocie pas', 'devient une base', 'se dissocie à moitié'], a: 0, e: { fr: 'Réaction totale avec l\'eau, ex. HCl.', en: 'It reacts completely with water, e.g. HCl.' } }
    ],
    gcea: [
      { s: 'maths', q: { fr: 'd/dx (sin x) = ?', en: 'd/dx (sin x) = ?' }, o: ['−cos x', 'cos x', '−sin x', 'tan x'], a: 1, e: { fr: 'La dérivée de sin x est cos x.', en: 'The derivative of sin x is cos x.' } },
      { s: 'physique', q: { fr: 'Unité de la quantité de mouvement ?', en: 'Unit of momentum?' }, o: ['kg m s⁻¹', 'kg m s⁻²', 'N m', 'J s⁻¹'], a: 0, e: { fr: 'p = m × v : kg·m/s.', en: 'p = mv: kg m s⁻¹.' } },
      { s: 'chimie', q: { fr: 'Constante d\'Avogadro (environ) ?', en: 'Avogadro constant (approx.)?' }, o: ['6.02 × 10²³ mol⁻¹', '3.00 × 10⁸ mol⁻¹', '9.81 mol⁻¹', '1.60 × 10⁻¹⁹ mol⁻¹'], a: 0, e: { fr: 'Nombre d\'entités dans une mole.', en: 'Number of particles in one mole.' } },
      { s: 'svt', q: { fr: "Dans l'ADN, l'adénine s'apparie avec :", en: 'In DNA, adenine pairs with:' }, o: ['guanine', 'thymine', 'cytosine', 'uracil'], a: 1, e: { fr: 'A–T et G–C.', en: 'A–T and G–C.' } },
      { s: 'eco', q: { fr: "Si le prix monte de 10 % et la quantité demandée baisse de 20 %, l'élasticité-prix vaut :", en: 'If price rises 10% and quantity demanded falls 20%, price elasticity of demand is:' }, o: ['−0.5', '−2', '2', '−20'], a: 1, e: { fr: '−20 % / 10 % = −2 : demande élastique.', en: '−20% / 10% = −2: elastic demand.' } },
      { s: 'maths', q: { fr: '∫ eˣ dx = ?', en: '∫ eˣ dx = ?' }, o: ['eˣ + c', 'x eˣ + c', 'ln x + c', 'eˣ⁺¹ + c'], a: 0, e: { fr: 'eˣ est sa propre primitive.', en: 'eˣ is its own antiderivative.' } }
    ],
    concours: [
      { s: 'histgeo', q: { fr: 'Quelle est la devise du Cameroun ?', en: "What is Cameroon's motto?" }, o: ['Unité – Travail – Progrès', 'Paix – Travail – Patrie', 'Liberté – Égalité – Fraternité', 'Travail – Famille – Patrie'], a: 1, e: { fr: 'Paix – Travail – Patrie.', en: 'Peace – Work – Fatherland.' } },
      { s: 'maths', q: { fr: 'Suite logique : 2, 6, 12, 20, … ?', en: 'Next term: 2, 6, 12, 20, … ?' }, o: ['28', '30', '32', '26'], a: 1, e: { fr: 'On ajoute 4, 6, 8, puis 10 : 30.', en: 'Add 4, 6, 8, then 10: 30.' } },
      { s: 'maths', q: { fr: 'Un article à 25 000 FCFA est soldé à −20 %. Nouveau prix ?', en: 'A 25,000 FCFA item is 20% off. New price?' }, o: ['20 000 FCFA', '5 000 FCFA', '22 500 FCFA', '24 800 FCFA'], a: 0, e: { fr: '25 000 × 0,8 = 20 000 FCFA.', en: '25,000 × 0.8 = 20,000 FCFA.' } },
      { s: 'histgeo', q: { fr: "Quelles sont les deux langues officielles du Cameroun ?", en: "What are Cameroon's two official languages?" }, o: ['Français et anglais', 'Français et pidgin', 'Anglais et fulfulde', 'Français et ewondo'], a: 0, e: { fr: 'Le français et l\'anglais, à égalité selon la Constitution.', en: 'French and English, with equal status under the Constitution.' } },
      { s: 'svt', q: { fr: 'Quel organe filtre le sang pour produire l\'urine ?', en: 'Which organ filters blood to make urine?' }, o: ['Le foie', 'Le rein', 'Le cœur', 'La rate'], a: 1, e: { fr: 'Les reins, grâce aux néphrons.', en: 'The kidneys, through nephrons.' } },
      { s: 'physique', q: { fr: 'Vitesse de la lumière dans le vide (environ) ?', en: 'Speed of light in a vacuum (approx.)?' }, o: ['300 000 km/s', '340 m/s', '30 000 km/s', '3 000 km/s'], a: 0, e: { fr: '3 × 10⁸ m/s. 340 m/s, c\'est le son dans l\'air.', en: '3 × 10⁸ m/s. 340 m/s is sound in air.' } }
    ]
  };

  // Guides méthodes (textes originaux Kambuyam).
  const guides = [
    { id: 'planning', icon: 'cal', t: { fr: 'Faire un planning de révision qui tient', en: 'Build a revision plan you can keep' },
      sum: { fr: 'Peu d\'heures, mais tous les jours : la méthode qui marche.', en: 'Few hours, but every day: the method that works.' },
      body: { fr: [
        ['Commence par la date', "Compte les semaines qu'il te reste avant l'examen. Divise-les en trois phases : comprendre (la moitié du temps), t'entraîner sur des sujets, puis réviser les fiches les deux dernières semaines."],
        ['Mets tes matières faibles en premier', "On a tendance à réviser ce qu'on aime. Fais l'inverse : les matières où tu as moins de 10 passent en premier dans la journée, quand tu es frais."],
        ['Des séances courtes', '45 minutes de travail, 10 minutes de pause. Trois séances bien faites valent mieux qu\'une nuit blanche.'],
        ['Écris-le et affiche-le', "Un planning dans la tête n'existe pas. Note-le sur une feuille au mur ou dans ton téléphone. Coche chaque séance faite."],
        ['Prévois un jour de rattrapage', "Le dimanche après-midi sert à rattraper ce qui n'a pas été fait (coupure de courant, maladie, deuil, travail à la maison)."]
      ], en: [
        ['Start from the date', 'Count the weeks left before the exam. Split them into three phases: understanding (half the time), practising past papers, then reviewing your notes in the last two weeks.'],
        ['Weak subjects first', 'We tend to revise what we like. Do the opposite: subjects where you score below average come first in the day, when you are fresh.'],
        ['Short sessions', '45 minutes of work, 10 minutes break. Three good sessions beat a sleepless night.'],
        ['Write it down', 'A plan in your head does not exist. Put it on the wall or in your phone and tick each session.'],
        ['Keep a catch-up day', 'Sunday afternoon is for catching up on what was missed (power cuts, illness, family duties).']
      ] } },
    { id: 'actif', icon: 'brain', t: { fr: 'Apprendre activement, pas recopier', en: 'Learn actively, not by copying' },
      sum: { fr: 'Fiches, questions, rappel : retenir plus en moins de temps.', en: 'Notes, questions, recall: remember more in less time.' },
      body: { fr: [
        ['Relire ne suffit pas', "Relire un cours donne l'impression de savoir. Pour vraiment retenir, ferme le cahier et essaie de redire ou de réécrire ce que tu viens de lire."],
        ['Une fiche par chapitre', "Sur une demi-page : les définitions, les formules avec leurs unités, un exemple. Si ça ne tient pas, c'est que tu recopies au lieu de résumer."],
        ['Pose-toi des questions', "Transforme chaque titre du cours en question. « Les causes de la Première Guerre mondiale » devient « Quelles sont les causes… ? ». Réponds sans regarder."],
        ['Revois à J+1, J+7, J+30', "Revoir une fiche le lendemain, puis une semaine après, puis un mois après, ancre la leçon dans la mémoire longue."],
        ['Explique à quelqu\'un', "Si tu peux expliquer à ton petit frère ou à un camarade, tu as compris. Sinon, tu sais où retravailler."]
      ], en: [
        ['Re-reading is not enough', 'Re-reading gives the illusion of knowing. Close the book and try to say or write what you just read.'],
        ['One sheet per chapter', 'Half a page: definitions, formulas with units, one example. If it does not fit, you are copying instead of summarising.'],
        ['Ask yourself questions', 'Turn every heading into a question and answer it without looking.'],
        ['Review at D+1, D+7, D+30', 'Reviewing a sheet the next day, a week later and a month later anchors it in long-term memory.'],
        ['Explain it to someone', 'If you can explain it to a younger sibling or classmate, you understand it.']
      ] } },
    { id: 'sujets', icon: 'paper', t: { fr: "S'entraîner sur les anciens sujets", en: 'Practise with past papers' },
      sum: { fr: "La meilleure préparation : faire l'examen avant l'examen.", en: 'Best preparation: sit the exam before the exam.' },
      body: { fr: [
        ['Où les trouver', "Demande à ton établissement, à tes aînés, aux bibliothèques et aux annales vendues en librairie. Les répétiteurs Kambuyam partagent aussi leurs sujets corrigés."],
        ['Dans les vraies conditions', "Chronomètre, table rangée, téléphone éteint, durée officielle. C'est la seule façon de savoir si tu termines à temps."],
        ['Corrige sérieusement', "Compare avec un corrigé ou avec ton prof. Note chaque erreur dans un « carnet d'erreurs » et relis-le chaque semaine."],
        ['Repère ce qui revient', "Certains types d'exercices tombent presque chaque année. Fais-en une liste et maîtrise-les à fond."]
      ], en: [
        ['Where to find them', 'Ask your school, older students, libraries and bookshops. Kambuyam tutors also share corrected papers.'],
        ['Real conditions', 'Timer, clear desk, phone off, official duration. It is the only way to know if you finish in time.'],
        ['Correct seriously', 'Compare with a marking guide or your tutor. Write every mistake in an "error notebook" and review it weekly.'],
        ['Spot what comes back', 'Some question types appear almost every year. List them and master them.']
      ] } },
    { id: 'delestage', icon: 'bulb', t: { fr: 'Réviser malgré les délestages et une connexion faible', en: 'Revise despite power cuts and weak internet' },
      sum: { fr: 'Le soleil, le papier et le téléphone en mode économie.', en: 'Daylight, paper and a phone in saving mode.' },
      body: { fr: [
        ['Travaille avec le jour', "Place les matières difficiles le matin et en début d'après-midi. Garde le soir pour les fiches, la récitation et les QCM, qui demandent peu de lumière."],
        ['Prévois une lampe', "Une lampe solaire rechargeable ou une torche coûte moins cher que des semaines de bougies, et abîme moins les yeux."],
        ['Télécharge quand le réseau est bon', "Kambuyam Éducation fonctionne même hors connexion une fois ouvert : les guides et les quiz restent disponibles. Ouvre-les quand tu as du réseau."],
        ['Économise ton forfait', "Préfère les messages vocaux et les photos de cahier aux appels vidéo pour les cours en ligne. Un cours par appel audio consomme très peu."],
        ['Le papier ne tombe jamais en panne', "Garde toujours tes fiches imprimées ou écrites à la main : elles marchent sans courant ni batterie."]
      ], en: [
        ['Work with daylight', 'Put hard subjects in the morning and early afternoon. Keep evenings for notes, recitation and MCQs.'],
        ['Get a lamp', 'A solar rechargeable lamp costs less than weeks of candles and is easier on the eyes.'],
        ['Load when the network is good', 'Kambuyam Education works offline once opened: guides and quizzes stay available.'],
        ['Save your data', 'For online lessons, prefer voice notes and photos of your notebook to video calls. An audio-call lesson uses very little data.'],
        ['Paper never breaks down', 'Always keep handwritten or printed notes: they work without power or battery.']
      ] } },
    { id: 'groupe', icon: 'people', t: { fr: 'Réviser en groupe sans perdre son temps', en: 'Study in a group without wasting time' },
      sum: { fr: 'Le groupe fait gagner du temps… s\'il a des règles.', en: 'Groups save time… if they have rules.' },
      body: { fr: [
        ['3 à 5 personnes maximum', 'Au-delà, on bavarde. Choisis des camarades sérieux, pas forcément tes meilleurs amis.'],
        ['Un objectif par séance', "« Aujourd'hui : le sujet de maths du BEPC 2024 » plutôt que « on révise »."],
        ["Chacun prépare d'abord seul", "On cherche les exercices chez soi, puis on compare et on s'explique les erreurs en groupe."],
        ['Partagez un répétiteur', "Sur Kambuyam, un cours en petit groupe coûte beaucoup moins cher par élève, avec le même professeur."]
      ], en: [
        ['3 to 5 people', 'Beyond that, people chat. Pick serious classmates, not necessarily your best friends.'],
        ['One goal per session', '"Today: the 2024 maths paper" rather than "let\'s revise".'],
        ['Prepare alone first', 'Try the exercises at home, then compare and explain mistakes together.'],
        ['Share a tutor', 'On Kambuyam, a small-group lesson costs much less per student, with the same tutor.']
      ] } },
    { id: 'jourj', icon: 'heart', t: { fr: 'Gérer le stress, la veille et le jour J', en: 'Handle stress, the night before and exam day' },
      sum: { fr: 'Dormir, manger, arriver tôt : les points faciles à ne pas perdre.', en: 'Sleep, eat, arrive early: easy points not to lose.' },
      body: { fr: [
        ['La veille', "Pas de nouveau cours. Relis tes fiches, prépare ta convocation, ta carte d'identité, tes stylos, ta calculatrice autorisée, ta règle. Dors au moins 7 heures."],
        ['Le matin', "Mange, même un peu, et bois de l'eau. Pars tôt : embouteillages, pluie et contrôle à l'entrée prennent du temps."],
        ['Devant la copie', "Lis tout le sujet d'abord. Commence par ce que tu sais faire. Garde 10 minutes à la fin pour relire."],
        ['Si tu bloques', "Respire lentement quatre fois, passe à la question suivante, reviens plus tard. Une question ratée n'est pas un examen raté."],
        ['Après chaque épreuve', "Ne refais pas l'épreuve avec les camarades devant le centre : pense à la suivante."]
      ], en: [
        ['The night before', 'No new lessons. Review your notes, prepare your exam slip, ID card, pens, approved calculator and ruler. Sleep at least 7 hours.'],
        ['The morning', 'Eat something and drink water. Leave early: traffic, rain and entry checks take time.'],
        ['In front of the paper', 'Read the whole paper first. Start with what you can do. Keep 10 minutes to check.'],
        ['If you get stuck', 'Breathe slowly four times, move on, come back later. One missed question is not a failed exam.'],
        ['After each paper', "Don't redo it with friends outside the centre: think about the next one."]
      ] } },
    { id: 'fuites', icon: 'shield', t: { fr: "Fuites d'épreuves sur WhatsApp : le piège", en: 'Leaked papers on WhatsApp: the trap' },
      sum: { fr: 'Payer pour des « sujets » coûte de l\'argent, du temps et parfois l\'examen.', en: 'Paying for "papers" costs money, time and sometimes the exam.' },
      body: { fr: [
        ['Presque toujours une arnaque', "Chaque année, des groupes vendent de prétendues épreuves contre du crédit ou du mobile money. Dans l'immense majorité des cas, ce sont de faux sujets."],
        ['Le temps perdu', "La nuit passée à apprendre un faux sujet est une nuit sans sommeil ni vraie révision."],
        ['Les sanctions', "La fraude est sanctionnée : annulation des résultats, exclusion des examens pendant plusieurs années. En 2026, le GCE Board a sanctionné 2 792 cas de fraude."],
        ['Ce qui marche vraiment', "Les anciens sujets officiels, un planning, et un répétiteur ou un groupe sérieux. C'est moins rapide, mais c'est à toi pour toujours."]
      ], en: [
        ['Almost always a scam', 'Every year, groups sell so-called exam papers for airtime or mobile money. In the vast majority of cases they are fake.'],
        ['Lost time', 'A night spent learning a fake paper is a night without sleep or real revision.'],
        ['Sanctions', 'Malpractice is punished: results cancelled, bans from exams for years. In 2026 the GCE Board sanctioned 2,792 malpractice cases.'],
        ['What really works', 'Official past papers, a plan, and a serious tutor or study group.']
      ] } },
    { id: 'orientation', icon: 'compass', t: { fr: 'Après le Bac ou le GCE : bien choisir', en: 'After the Bac or GCE: choosing well' },
      sum: { fr: 'Université, grandes écoles, BTS, formation pro : poser les bonnes questions.', en: 'University, higher schools, HND, vocational training: the right questions.' },
      body: { fr: [
        ['Pars de ce que tu aimes et de tes notes', "Liste les matières où tu réussis et celles qui t'intéressent. Une filière doit allier les deux."],
        ['Regarde les débouchés au Cameroun', "Demande à des personnes qui exercent le métier : où travaillent-elles, combien de temps pour trouver un emploi ?"],
        ['Prépare plusieurs concours', "Les places sont limitées. Prépare au moins deux concours et garde une inscription à l'université en parallèle."],
        ['Les filières courtes comptent', "BTS, HND, IUT, formations techniques : elles mènent vite à un métier et on peut poursuivre ensuite."],
        ['Vérifie toujours les sources', "Les dates et les conditions des concours sont publiées par les ministères et les écoles. Ne paie jamais un intermédiaire pour « garantir » une place."]
      ], en: [
        ['Start with what you like and your grades', 'List the subjects where you succeed and those you enjoy. A good path combines both.'],
        ['Look at jobs in Cameroon', 'Ask people in the job: where do they work, how long did it take to find work?'],
        ['Prepare several entrance exams', 'Places are limited. Prepare at least two and keep a university registration in parallel.'],
        ['Short programmes count', 'HND, BTS, IUT and technical training lead quickly to a job, and you can continue later.'],
        ['Always check sources', 'Dates and conditions are published by ministries and schools. Never pay a middleman to "guarantee" a place.']
      ] } }
  ];

  return { subjects, levels, modes, cities, tutors, exams, examTips, quizzes, guides };
})();
