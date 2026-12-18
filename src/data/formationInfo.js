// src/data/formationInfo.js
// Contenu des fiches « i » de la question 97 (formations après le bac).
// Sources : Onisep, Atlas des formations Onisep, ministère de l'Enseignement supérieur.

export const formationInfo = {
  A: {
    title: "BTS — Brevet de technicien supérieur",
    summary:
      "Diplôme professionnalisant préparé en 2 ans après le bac, dans un lycée ou une école spécialisée. Il existe 119 spécialités, dans la production comme dans les services.",
    facts: [
      "Durée : 2 ans (niveau bac+2).",
      "Admission : sur dossier via Parcoursup, parfois avec un entretien.",
      "Lieu : lycée (section de technicien supérieur) ou école spécialisée.",
    ],
    pros: [
      "Formation courte, concrète et centrée sur un métier précis.",
      "Encadrement proche de celui du lycée, avec un suivi régulier.",
      "Insertion rapide dans l'emploi possible dès le bac+2.",
      "Possible en alternance dans de nombreuses spécialités.",
    ],
    cons: [
      "Spécialisation précoce : moins de souplesse si on change d'avis.",
      "Moins de théorie générale que la licence ou le BUT.",
      "Pour viser un bac+5, il faut poursuivre (licence pro, école, L3) et être admis.",
    ],
  },
  B: {
    title: "BUT — Bachelor universitaire de technologie",
    summary:
      "Diplôme national préparé en 3 ans en IUT (institut universitaire de technologie), au sein d'une université. Il alterne enseignements théoriques, techniques et professionnels.",
    facts: [
      "Durée : 3 ans (180 crédits ECTS, grade de licence).",
      "Admission : via Parcoursup, après un bac général ou technologique, avec une sélection sur dossier.",
      "Lieu : IUT rattaché à une université.",
    ],
    pros: [
      "Formation à la fois théorique et professionnalisante.",
      "Grade de licence : bonne base pour poursuivre en master, école d'ingénieurs ou de commerce.",
      "Stages et projets tout au long du cursus ; alternance possible.",
    ],
    cons: [
      "Sélectif à l'entrée dans beaucoup d'IUT.",
      "Rythme soutenu, avec de nombreux contrôles et projets.",
      "Spécialité choisie dès l'entrée, même si le parcours reste assez large.",
    ],
  },
  C: {
    title: "Licence universitaire",
    summary:
      "Diplôme de l'université en 3 ans (bac+3), avec une spécialisation progressive. C'est la voie classique vers le master.",
    facts: [
      "Durée : 3 ans (6 semestres, 180 crédits ECTS).",
      "Admission : via Parcoursup après un bac, de préférence général.",
      "Lieu : université.",
    ],
    pros: [
      "Beaucoup de choix de disciplines et de parcours.",
      "Spécialisation progressive, avec des possibilités de réorientation.",
      "Autonomie et liberté d'organisation.",
      "Voie naturelle vers le master.",
    ],
    cons: [
      "Moins d'encadrement : il faut s'organiser seul.",
      "Cours souvent plus théoriques, avec peu de contact direct avec le métier.",
      "Les amphithéâtres sont parfois très remplis, surtout en première année.",
    ],
  },
  D: {
    title: "CPGE — Classe préparatoire aux grandes écoles",
    summary:
      "Formation de 2 ans dans un lycée, qui prépare aux concours d'entrée des grandes écoles (ingénieurs, commerce, ENS). Il existe trois filières : scientifique, économique et commerciale, littéraire.",
    facts: [
      "Durée : 2 ans, avec un redoublement possible uniquement en 2e année.",
      "Admission : sur dossier via Parcoursup.",
      "Objectif : réussir les concours des grandes écoles.",
    ],
    pros: [
      "Très bonne préparation théorique et méthodologique.",
      "Accès à de nombreuses grandes écoles par concours.",
      "Les crédits obtenus permettent aussi d'intégrer une licence si on change de voie.",
    ],
    cons: [
      "Charge de travail très élevée et rythme intense.",
      "Concours compétitifs : aucun résultat n'est garanti.",
      "Peu de pratique professionnelle pendant les deux années.",
    ],
  },
  E: {
    title: "École spécialisée (ingénierie, commerce, art, santé, etc.)",
    summary:
      "École publique ou privée qui forme à un domaine précis. La durée va de 3 à 5 ans selon le niveau d'entrée et le diplôme visé.",
    facts: [
      "Durée : 3, 4 ou 5 ans selon l'école et le diplôme.",
      "Admission : via Parcoursup ou par concours, après le bac ou après une prépa, un BTS ou un BUT.",
      "Statut : publique ou privée, avec des frais de scolarité très variables.",
    ],
    pros: [
      "Parcours construit autour d'un secteur et d'un métier.",
      "Stages, projets et contacts avec les entreprises souvent nombreux.",
      "Certaines formations permettent d'obtenir un diplôme d'ingénieur ou de master en 5 ans.",
    ],
    cons: [
      "Frais de scolarité parfois élevés dans le privé.",
      "Il faut vérifier la reconnaissance du diplôme (visa, grade, titre RNCP).",
      "Spécialisation précoce, avec moins de souplesse pour changer de voie.",
    ],
  },
  F: {
    title: "Formation en alternance",
    summary:
      "Elle combine des périodes de cours dans un établissement et des périodes de travail en entreprise. Les deux principaux contrats sont l'apprentissage et la professionnalisation.",
    facts: [
      "Existe du BTS au diplôme d'ingénieur, dans de nombreux domaines.",
      "Il faut trouver une entreprise qui accepte de signer un contrat.",
      "L'étudiant est rémunéré pendant sa formation.",
    ],
    pros: [
      "Expérience professionnelle solide dès les études.",
      "Rémunération et frais de scolarité généralement pris en charge.",
      "Facilite l'insertion et peut déboucher sur une embauche.",
    ],
    cons: [
      "Il faut trouver une entreprise, et la recherche peut être longue.",
      "Rythme exigeant : cours et travail se cumulent.",
      "Moins de temps libre et moins de souplesse qu'en formation à temps plein.",
    ],
  },
  G: {
    title: "Entrer directement dans la vie professionnelle",
    summary:
      "Commencer à travailler juste après le bac, sans poursuivre d'études supérieures immédiatement. On peut aussi se former ensuite, par exemple en reprenant des études ou en formation continue.",
    facts: [
      "Les opportunités dépendent du secteur et de la région.",
      "Certaines entreprises proposent des formations en interne.",
      "Une reprise d'études reste possible plus tard.",
    ],
    pros: [
      "Gain d'autonomie financière et d'expérience rapidement.",
      "Permet de tester un secteur avant de se former.",
      "Pas de frais d'études supplémentaires.",
    ],
    cons: [
      "Choix de postes plus limité sans diplôme supérieur.",
      "Les perspectives d'évolution et de salaire peuvent être plus restreintes.",
      "Reprendre des études plus tard demande de l'organisation.",
    ],
  },
  H: {
    title: "Année de réflexion ou de césure avec un projet défini",
    summary:
      "Prendre un temps après le bac pour préciser son projet : stage, service civique, bénévolat, voyage organisé, job, découverte de métiers. L'année est plus utile si elle a des objectifs clairs.",
    facts: [
      "Elle s'organise par ses propres moyens : aucune structure unique.",
      "Elle gagne à avoir un objectif et un planning dès le départ.",
      "On peut s'inscrire dans une formation après l'année, selon les règles de chaque établissement.",
    ],
    pros: [
      "Temps pour explorer, tester et mieux choisir.",
      "Expériences concrètes qui peuvent enrichir un dossier.",
      "Maturité et confiance en soi.",
    ],
    cons: [
      "Risque de perdre le rythme des études.",
      "Il faut se discipliner et organiser son année soi-même.",
      "Il faut vérifier les conditions pour candidater après cette année.",
    ],
  },
};
