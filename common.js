// Shared by host.html (projector) and index.html (phones)
const ROOM = "gisele-halimi-quiz-7f3k9q";
const BROKERS = ["wss://broker.hivemq.com:8884/mqtt", "wss://broker.emqx.io:8084/mqtt"];
const T = { state: ROOM + "/state", join: ROOM + "/join", answer: ROOM + "/answer" };
const TIME = 20; // seconds per question

const Q = [
  { q:"Dans quel pays est née Gisèle Halimi ?", a:["Algérie","Maroc","Tunisie","Liban"], ok:2,
    f:"Elle est née en 1927 à La Goulette, près de Tunis." },
  { q:"Quel était son vrai prénom à la naissance ?", a:["Gisela","Zeiza","Leïla","Zohra"], ok:1,
    f:"Elle s'appelle Zeiza Taïeb. « Halimi », c'est le nom de son premier mari." },
  { q:"À 13 ans, elle fait une grève de la faim pour…", a:["Avoir un vélo","Changer d'école","Adopter un chien","Ne plus faire le lit de son frère"], ok:3,
    f:"Au bout de trois jours, ses parents cèdent : sa première victoire !" },
  { q:"Quelle militante algérienne a-t-elle défendue en 1960 ?", a:["Djamila Boupacha","Assia Djebar","Hassiba Ben Bouali","Louisa Hanoune"], ok:0,
    f:"Djamila Boupacha avait 22 ans et avait été torturée par des militaires français." },
  { q:"Quel artiste a fait un dessin de Djamila Boupacha ?", a:["Matisse","Dalí","Monet","Picasso"], ok:3,
    f:"Le portrait de Picasso a fait connaître l'affaire dans le monde entier." },
  { q:"Qui a créé un comité de soutien pour Djamila Boupacha ?", a:["Édith Piaf","Simone de Beauvoir","Marie Curie","Coco Chanel"], ok:1,
    f:"Simone de Beauvoir, écrivaine et philosophe, était une grande amie de Gisèle Halimi." },
  { q:"Le « Manifeste des 343 » (1971), c'est…", a:["343 avocats en grève","343 nouvelles lois","343 femmes qui disent « j'ai avorté »","343 députées élues"], ok:2,
    f:"Elles risquaient la prison. Gisèle Halimi a signé : la seule avocate." },
  { q:"Quelle association crée-t-elle en 1971 ?", a:["« Choisir la cause des femmes »","« Les Restos du cœur »","« SOS Racisme »","« Amnesty International »"], ok:0,
    f:"« Choisir » défendait gratuitement les femmes poursuivies pour avortement." },
  { q:"Au procès de Bobigny (1972), Marie-Claire, 16 ans, est…", a:["Condamnée à la prison","Condamnée à une amende","Expulsée de son lycée","Pas punie"], ok:3,
    f:"Gisèle Halimi : « Le problème, ce n'est pas cette jeune fille. C'est la loi ! »" },
  { q:"Quelle loi autorise l'avortement en 1975 ?", a:["La loi Ferry","La loi Veil","La loi Badinter","La loi Halimi"], ok:1,
    f:"Portée par Simone Veil, ministre de la Santé." },
  { q:"Après le procès d'Aix (1978), la loi de 1980…", a:["Dit que le viol est un crime","Abolit la peine de mort","Crée un ministère des Femmes","Interdit la robe d'avocat"], ok:0,
    f:"La peine de mort est abolie en 1981 : autre combat, autre avocat, Robert Badinter." },
  { q:"En 1981, Gisèle Halimi devient…", a:["Ministre","Juge","Députée","Présidente"], ok:2,
    f:"Députée de 1981 à 1984 : elle porte ses combats jusqu'à l'Assemblée nationale." },
  { q:"Elle a représenté la France auprès de…", a:["L'OTAN","L'UNESCO","La FIFA","La NASA"], ok:1,
    f:"Ambassadrice de la France auprès de l'UNESCO en 1985-1986." },
  { q:"Quel livre de 2009 est devenu sa devise ?", a:["« Liberté chérie »","« Tous égaux »","« Je me suis fait avorter »","« Ne vous résignez jamais »"], ok:3,
    f:"« Je me suis fait avorter », c'est la phrase du Manifeste des 343, pas un livre !" },
  { q:"En 2023, où la France lui a-t-elle rendu hommage ?", a:["Au Panthéon","À l'Élysée","Au Palais de justice de Paris","À Tunis"], ok:2,
    f:"Le 8 mars 2023, Journée internationale des droits des femmes, avec un discours d'Emmanuel Macron." },
];

const SHAPES = [
  '<svg viewBox="0 0 10 10"><polygon points="5,1 9.5,9 0.5,9" fill="#fff"/></svg>',
  '<svg viewBox="0 0 10 10"><polygon points="5,0.5 9.5,5 5,9.5 0.5,5" fill="#fff"/></svg>',
  '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4.3" fill="#fff"/></svg>',
  '<svg viewBox="0 0 10 10"><rect x="1" y="1" width="8" height="8" fill="#fff"/></svg>',
];

// Connect to the first broker that answers; same order on host and phones.
function connectBroker(onConnect, onStatus) {
  let idx = 0, client = null;
  function attempt() {
    const url = BROKERS[idx];
    onStatus && onStatus("connexion…");
    client = mqtt.connect(url, { connectTimeout: 6000, reconnectPeriod: 2000, clean: true,
                                 clientId: "ghq_" + Math.random().toString(36).slice(2, 10) });
    let ok = false;
    const giveUp = setTimeout(() => {
      if (!ok && BROKERS.length > 1) { client.end(true); idx = (idx + 1) % BROKERS.length; attempt(); }
    }, 7000);
    client.on("connect", () => { ok = true; clearTimeout(giveUp); onStatus && onStatus("connecté"); onConnect(client); });
    client.on("reconnect", () => onStatus && onStatus("reconnexion…"));
    client.on("offline", () => onStatus && onStatus("hors ligne"));
  }
  attempt();
}

function rankOf(scores, id) {
  const mine = scores[id] ? scores[id].s : 0;
  return 1 + Object.values(scores).filter(v => v.s > mine).length;
}
