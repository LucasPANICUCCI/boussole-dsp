import { useState, useMemo, useRef, useEffect } from "react";

// ————————————————————————————————————————————
// Boussole du rapport au conflit — DSP Avocats / Revela — V4
// 35 items, 3 formats (curseur, dilemme, fréquence),
// parcours en 5 chapitres de vie — les axes ne sont jamais montrés
// pendant le questionnaire, seulement à la boussole finale.
// ————————————————————————————————————————————

const P = {
  cream: "#F7F3EA", paper: "#FBF8F1", navy: "#1B2A4A", navySoft: "#31456E",
  gold: "#B9924C", goldLight: "#D8BC85", sage: "#8A9B8E", crimson: "#8E3B46", ink: "#22283A",
};

// Quatre familles de posture — la couleur d'un pétale dit quelle posture domine.
const FAMILIES = {
  affirmation: { label: "Affirmation", color: "#1B2A4A" }, // marine
  lien:        { label: "Lien",        color: "#B9924C" }, // or
  methode:     { label: "Méthode",     color: "#8A9B8E" }, // sauge
  sensibilite: { label: "Sensibilité", color: "#A65A4E" }, // terracotta
};
const NEUTRAL = "#9A9384"; // équilibre : gris-sauge pâle

// Chaque pôle appartient à une famille. left = pôle gauche, right = pôle droit.
const AXES = [
  { id: "droit-relation",          left: "Droit",        right: "Relation",     famLeft: "affirmation", famRight: "lien" },
  { id: "affrontement-evitement",  left: "Affrontement", right: "Évitement",    famLeft: "affirmation", famRight: "sensibilite" },
  { id: "cooperation-competition", left: "Coopération",  right: "Compétition",  famLeft: "lien",        famRight: "affirmation" },
  { id: "emotion-rationalite",     left: "Émotion",      right: "Rationalité",  famLeft: "sensibilite", famRight: "methode" },
  { id: "controle-adaptation",     left: "Contrôle",     right: "Adaptation",   famLeft: "methode",     famRight: "sensibilite" },
  { id: "decision-exploration",    left: "Décision",     right: "Exploration",  famLeft: "methode",     famRight: "sensibilite" },
  { id: "confiance-mefiance",      left: "Confiance",    right: "Méfiance",     famLeft: "lien",        famRight: "methode" },
];

// ——— 35 items répartis en 5 chapitres de vie ———————————————
// slider : value = position 0 (pôle gauche) → 100 (pôle droit)
// dilemma : A → 15, B → 85
// frequency : Rarement/Parfois/Souvent/Presque toujours, mappé vers le pôle mesuré
const CHAPTERS = [
  {
    title: "Logement", intro: "Bail, réparations, état des lieux — le quotidien du toit.",
    items: [
      { axis: "affrontement-evitement", type: "slider", prompt: "Le bailleur tarde sur des réparations prévues au bail.", l: "Je l'interpelle fermement dès le premier retard", r: "Je laisse passer du temps avant d'aborder le sujet" },
      { axis: "decision-exploration", type: "slider", prompt: "Un différend porte sur l'état des lieux.", l: "Je cherche une résolution rapide", r: "Je prends le temps d'examiner toutes les options" },
      { axis: "confiance-mefiance", type: "slider", prompt: "Le bailleur propose un arrangement amiable non formalisé.", l: "J'accepte sur la base de la confiance", r: "Je souhaite un document écrit" },
      { axis: "controle-adaptation", type: "dilemma", prompt: "La visite de sortie du logement approche.",
        a: "J'arrive avec une liste de vérification préparée pièce par pièce", b: "Je fais le tour sur place et je vois ce qui se présente" },
      { axis: "emotion-rationalite", type: "frequency", pole: "left", prompt: "Face à un problème dans mon logement, il m'arrive de réagir à chaud, sous le coup de l'agacement." },
    ],
  },
  {
    title: "Travail", intro: "Salaire, projets communs, échanges avec l'employeur.",
    items: [
      { axis: "droit-relation", type: "slider", prompt: "Une prime due ne vous a pas été versée.", l: "Je réclame mon dû, quitte à envisager une procédure", r: "Je privilégie le dialogue pour préserver la relation" },
      { axis: "cooperation-competition", type: "slider", prompt: "Désaccord sur la répartition d'un projet commun.", l: "Je cherche une solution qui convienne aux deux", r: "Je défends la part qui me revient" },
      { axis: "controle-adaptation", type: "slider", prompt: "Un entretien difficile est prévu avec l'employeur.", l: "Je prépare précisément ce que je vais dire", r: "Je préfère improviser selon la tournure" },
      { axis: "affrontement-evitement", type: "dilemma", prompt: "En réunion, une erreur vous est attribuée à tort devant l'équipe.",
        a: "Je rectifie sur-le-champ, calmement mais publiquement", b: "Je laisse passer et je clarifierai plus tard, en privé ou pas du tout" },
      { axis: "controle-adaptation", type: "frequency", pole: "left", prompt: "Avant un échange professionnel important, il m'arrive de préparer des notes écrites." },
    ],
  },
  {
    title: "Famille & succession", intro: "Héritages, biens communs, équilibres familiaux.",
    items: [
      { axis: "droit-relation", type: "slider", prompt: "Un frère conteste la répartition prévue par vos parents.", l: "Je fais valoir ce qui me revient légalement", r: "Je privilégie un arrangement qui préserve la relation" },
      { axis: "cooperation-competition", type: "slider", prompt: "Désaccord sur la garde d'un bien familial.", l: "Je propose des solutions qui satisfassent chacun", r: "Je défends la solution qui protège mes intérêts" },
      { axis: "emotion-rationalite", type: "slider", prompt: "Une tension familiale ravive d'anciens différends.", l: "L'émotion du moment guide mes décisions", r: "Je raisonne indépendamment de l'histoire familiale" },
      { axis: "droit-relation", type: "dilemma", prompt: "Votre sœur vous demande de renoncer à une partie de votre part pour aider un neveu en difficulté.",
        a: "Je rappelle d'abord le cadre légal, puis je vois ce qui est possible", b: "J'accepte d'en discuter — la famille d'abord, le cadre ensuite" },
      { axis: "decision-exploration", type: "frequency", pole: "left", prompt: "Dans les décisions familiales sensibles, il m'arrive de trancher vite pour passer à autre chose." },
    ],
  },
  {
    title: "Voisinage & copropriété", intro: "Limites de terrain, nuisances, assemblées générales.",
    items: [
      { axis: "droit-relation", type: "slider", prompt: "Un voisin empiète légèrement sur votre terrain depuis des années.", l: "Je fais valoir mon droit sans attendre", r: "Je préserve d'abord la bonne entente" },
      { axis: "affrontement-evitement", type: "slider", prompt: "Des travaux non autorisés sont réalisés dans l'immeuble.", l: "J'interviens sans délai", r: "Je laisse le sujet mûrir" },
      { axis: "emotion-rationalite", type: "slider", prompt: "Le différend prend une tournure personnelle.", l: "Ma réaction suit ce que je ressens sur le moment", r: "Je prends du recul et raisonne sur les faits" },
      { axis: "decision-exploration", type: "slider", prompt: "Une nuisance se répète depuis plusieurs mois.", l: "Je veux une solution rapide et définitive", r: "Je garde plusieurs pistes ouvertes" },
      { axis: "confiance-mefiance", type: "dilemma", prompt: "Un voisin propose de partager les frais d'une clôture, sur parole.",
        a: "Son accord verbal me suffit — on se connaît", b: "Je propose qu'on l'écrive en quelques lignes, même simplement" },
      { axis: "cooperation-competition", type: "frequency", pole: "left", prompt: "Quand un désaccord survient avec un voisin ou en copropriété, il m'arrive de chercher d'abord un terrain d'entente." },
      { axis: "confiance-mefiance", type: "slider", prompt: "Le syndic annonce un changement de gestion.", l: "J'accorde ma confiance spontanément", r: "Je vérifie et demande des justificatifs" },
    ],
  },
  {
    title: "Consommation & contrats", intro: "Achats, garanties, prestataires, engagements signés.",
    items: [
      { axis: "cooperation-competition", type: "slider", prompt: "Un commerçant refuse un remboursement.", l: "Je cherche un compromis", r: "Je fais valoir strictement mes droits" },
      { axis: "decision-exploration", type: "slider", prompt: "Un litige survient avec un prestataire.", l: "Je veux trancher rapidement", r: "Je préfère explorer plusieurs solutions" },
      { axis: "confiance-mefiance", type: "slider", prompt: "Une garantie vous est promise oralement.", l: "Je fais confiance à sa parole", r: "Je demande un écrit" },
      { axis: "emotion-rationalite", type: "slider", prompt: "Un partenaire manque à sa parole sur une clause convenue.", l: "Je réagis d'abord à la déception ressentie", r: "J'analyse la situation avant de réagir" },
      { axis: "affrontement-evitement", type: "slider", prompt: "Un partenaire commercial ne respecte pas une clause.", l: "Je soulève le désaccord dès que je le constate", r: "J'attends le bon moment pour l'aborder" },
      { axis: "controle-adaptation", type: "slider", prompt: "Négociation d'une clause délicate à venir.", l: "Je prépare minutieusement chaque étape", r: "Je m'ajuste au fil de l'échange" },
      { axis: "decision-exploration", type: "dilemma", prompt: "Deux propositions de règlement amiable vous parviennent le même jour.",
        a: "Je signe la meilleure des deux sans attendre", b: "Je demande un délai pour explorer si une troisième voie existe" },
      { axis: "emotion-rationalite", type: "dilemma", prompt: "Un produit défectueux gâche un événement important pour vous.",
        a: "J'exprime d'abord ma déception au vendeur, telle que je la ressens", b: "Je liste les faits, les préjudices, et je demande réparation posément" },
      { axis: "droit-relation", type: "frequency", pole: "left", prompt: "Quand un désaccord survient, il m'arrive de vérifier ce que dit la loi avant même d'en parler à la personne concernée." },
      { axis: "affrontement-evitement", type: "frequency", pole: "right", prompt: "Face à une conversation qui s'annonce difficile, il m'arrive de la reporter." },
      { axis: "confiance-mefiance", type: "frequency", pole: "right", prompt: "Avant de m'engager, il m'arrive de demander une trace écrite, même pour de petites choses." },
    ],
  },
];

const FREQ_LABELS = ["Rarement", "Parfois", "Souvent", "Presque toujours"];
// pole:left → fréquence élevée = pôle gauche (score bas) ; pole:right → inverse
const freqToScore = (idx, pole) => {
  const base = [10, 37, 63, 90][idx];
  return pole === "left" ? 100 - base : base;
};

// ——— Orientations (inchangées, V3) ——————————————
const ORIENTATIONS = {
  "droit-relation": {
    left: { apprendre: "Approfondir les limites de vos droits et les recours amiables disponibles avant d'agir.", resoudre: "Formaliser par écrit ce qui vous semble non négociable avant d'engager une démarche.", entreprendre: "Envisager une mise en demeure ou une saisine, en mesurant l'impact sur la relation." },
    right: { apprendre: "Découvrir des techniques de négociation qui protègent vos droits sans rompre le lien.", resoudre: "Proposer un temps d'échange direct avant toute démarche formelle.", entreprendre: "Structurer un accord amiable écrit pour sécuriser la relation dans la durée." },
    balance: { apprendre: "Explorer comment articuler fermeté sur le droit et attention à la relation selon les enjeux.", resoudre: "Choisir au cas par cas entre voie amiable et affirmation de vos droits.", entreprendre: "Construire une grille personnelle de décision entre droit et relation." },
  },
  "affrontement-evitement": {
    left: { apprendre: "Apprendre à cadrer une confrontation pour qu'elle reste constructive.", resoudre: "Préparer votre prochain échange en distinguant le fait du reproche.", entreprendre: "Se former à la négociation raisonnée pour transformer la confrontation en dialogue utile." },
    right: { apprendre: "Comprendre le coût, dans le temps, de différer un désaccord non traité.", resoudre: "Fixer une échéance à vous-même pour aborder le sujet plutôt que de le laisser sans terme.", entreprendre: "Vous entraîner à ouvrir une conversation difficile plus tôt qu'à l'habitude." },
    balance: { apprendre: "Identifier les situations où confronter vite sert la solution, et celles où attendre la sert davantage.", resoudre: "Évaluer, avant d'agir, si le moment choisi sert la résolution ou seulement votre confort.", entreprendre: "Formaliser vos propres critères pour décider quand agir et quand temporiser." },
  },
  "cooperation-competition": {
    left: { apprendre: "Apprendre à sécuriser un accord coopératif par un écrit clair, pour qu'il tienne dans la durée.", resoudre: "Formuler la solution commune envisagée par écrit avant de la proposer.", entreprendre: "Vous former à la médiation pour structurer vos réflexes coopératifs." },
    right: { apprendre: "Comprendre à partir de quel seuil défendre son intérêt ferme un accord plutôt que de l'obtenir.", resoudre: "Clarifier, avant l'échange, ce qui est réellement négociable pour vous.", entreprendre: "Vous entraîner à défendre une position sans fermer la porte à une contrepartie." },
    balance: { apprendre: "Explorer selon quels critères basculer entre défense de vos intérêts et recherche commune.", resoudre: "Nommer explicitement, dans l'échange, ce qui relève du commun et ce qui relève de vos intérêts.", entreprendre: "Construire une méthode personnelle de négociation combinant les deux réflexes." },
  },
  "emotion-rationalite": {
    left: { apprendre: "Apprendre à repérer le moment où l'émotion prend le pas sur l'analyse des faits.", resoudre: "Laisser un délai avant de répondre, le temps que l'émotion se stabilise.", entreprendre: "Vous former à des techniques simples de régulation avant un échange difficile." },
    right: { apprendre: "Comprendre pourquoi la reconnaissance du ressenti de l'autre facilite parfois la résolution.", resoudre: "Nommer, même brièvement, la dimension humaine avant de passer aux faits.", entreprendre: "Vous entraîner à intégrer l'écoute émotionnelle dans une négociation par ailleurs analytique." },
    balance: { apprendre: "Identifier vos propres signaux de bascule entre ressenti et raisonnement.", resoudre: "Vérifier, avant de trancher, que le fait et le ressenti ont chacun été pris en compte.", entreprendre: "Formaliser une méthode personnelle articulant les deux selon le type de désaccord." },
  },
  "controle-adaptation": {
    left: { apprendre: "Apprendre à préparer l'essentiel sans chercher à tout anticiper.", resoudre: "Lister vos trois points non négociables avant l'échange plutôt que tout scénariser.", entreprendre: "Vous entraîner à improviser sur un point mineur pour gagner en aisance face à l'imprévu." },
    right: { apprendre: "Comprendre l'intérêt de préparer un minimum de repères avant un échange important.", resoudre: "Noter, avant l'échange, deux ou trois points que vous ne voulez pas oublier.", entreprendre: "Vous former à la préparation structurée d'une négociation." },
    balance: { apprendre: "Explorer le niveau de préparation qui vous sert le mieux selon le type d'échange.", resoudre: "Ajuster votre degré de préparation à l'enjeu réel de la situation.", entreprendre: "Construire une méthode de préparation modulable selon les enjeux." },
  },
  "decision-exploration": {
    left: { apprendre: "Apprendre à repérer les options qu'une décision rapide peut fermer trop tôt.", resoudre: "Vous accorder un délai minimal avant de trancher, même bref.", entreprendre: "Vous entraîner à formuler au moins une option alternative avant de conclure." },
    right: { apprendre: "Comprendre à quel moment prolonger l'exploration retarde inutilement une solution.", resoudre: "Fixer une échéance claire à votre réflexion pour éviter l'attentisme.", entreprendre: "Vous former à des méthodes de décision qui structurent le choix final." },
    balance: { apprendre: "Identifier les situations qui demandent une décision rapide et celles qui gagnent à mûrir.", resoudre: "Évaluer le temps réellement disponible avant de choisir votre rythme de décision.", entreprendre: "Formaliser vos propres critères de bascule entre rapidité et exploration." },
  },
  "confiance-mefiance": {
    left: { apprendre: "Apprendre à repérer les engagements qui gagnent à être écrits, même entre personnes de confiance.", resoudre: "Demander, cette fois, une confirmation écrite avant de vous engager.", entreprendre: "Vous former aux bons réflexes de formalisation dans un cadre amiable." },
    right: { apprendre: "Comprendre ce qu'apporte, et ce que coûte, une vérification systématique.", resoudre: "Choisir consciemment, pour cette situation précise, le niveau de vérification nécessaire.", entreprendre: "Vous entraîner à accorder une confiance mesurée dans un cadre sécurisé." },
    balance: { apprendre: "Explorer les critères qui, pour vous, justifient de vérifier ou de faire confiance.", resoudre: "Nommer explicitement le niveau de garantie dont vous avez besoin dans ce cas précis.", entreprendre: "Construire une grille personnelle de vérification proportionnée aux enjeux." },
  },
};

function orientationFor(axisId, mean) {
  const dist = Math.abs(mean - 50);
  const o = ORIENTATIONS[axisId];
  if (dist < 12) return o.balance;
  return mean < 50 ? o.left : o.right;
}

// Indexation globale des items
const ALL_ITEMS = CHAPTERS.flatMap((ch, ci) => ch.items.map((it, ii) => ({ ...it, chapter: ci, key: `${ci}-${ii}` })));
function initAnswers() {
  const a = {};
  ALL_ITEMS.forEach((it) => { a[it.key] = it.type === "slider" ? 50 : null; });
  return a;
}

export default function BoussoleConflit() {
  const [phase, setPhase] = useState("accueil");
  const [chapterIndex, setChapterIndex] = useState(0);
  const [answers, setAnswers] = useState(initAnswers);
  const [openNote, setOpenNote] = useState("");
  const reduceMotion = useRef(typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches).current;

  useEffect(() => {
    if (phase === "transition") {
      const t = setTimeout(() => setPhase("resultat"), reduceMotion ? 150 : 1400);
      return () => clearTimeout(t);
    }
  }, [phase, reduceMotion]);

  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [phase, chapterIndex]);

  const scores = useMemo(() => {
    const s = {};
    AXES.forEach((ax) => {
      const vals = ALL_ITEMS.filter((it) => it.axis === ax.id)
        .map((it) => answers[it.key])
        .filter((v) => v != null);
      if (!vals.length) { s[ax.id] = { mean: 50, spread: 0 }; return; }
      s[ax.id] = { mean: vals.reduce((a, b) => a + b, 0) / vals.length, spread: Math.max(...vals) - Math.min(...vals) };
    });
    return s;
  }, [answers]);

  const setAnswer = (key, v) => setAnswers((a) => ({ ...a, [key]: v }));
  const reset = () => { setAnswers(initAnswers()); setOpenNote(""); setChapterIndex(0); setPhase("accueil"); };

  return (
    <div style={{ minHeight: "100vh", background: P.cream, color: P.ink, fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,400&family=DM+Sans:wght@300;400;500&display=swap');
        button:focus-visible, textarea:focus-visible, input:focus-visible { outline: 2px solid ${P.gold}; outline-offset: 2px; }
        input[type=range] { -webkit-appearance: none; width: 100%; height: 2px; background: ${P.navy}33; border-radius: 2px; outline: none; margin: 14px 0 6px; }
        input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 18px; height: 18px; border-radius: 50%; background: ${P.navy}; border: 2px solid ${P.cream}; box-shadow: 0 0 0 1px ${P.navy}; cursor: pointer; }
        input[type=range]::-moz-range-thumb { width: 18px; height: 18px; border-radius: 50%; background: ${P.navy}; border: 2px solid ${P.cream}; box-shadow: 0 0 0 1px ${P.navy}; cursor: pointer; }
        @media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
        .fade { animation: fadeIn 0.4s ease both; }
        @keyframes pulse { 0%,100% { opacity: 0.35; } 50% { opacity: 0.9; } }
        .pulse { animation: pulse 1.6s ease-in-out infinite; }
        .pill { padding: 7px 12px; font-size: 11px; letter-spacing: 0.03em; border: 1px solid ${P.navy}44; background: transparent; color: ${P.navy}; cursor: pointer; font-family: 'DM Sans', sans-serif; }
        .pill[aria-pressed="true"] { background: ${P.navy}; color: ${P.cream}; border-color: ${P.navy}; }
        .choice { display: block; width: 100%; text-align: left; padding: 14px 16px; font-size: 14px; line-height: 1.5; color: ${P.ink}; background: ${P.paper}; border: 1px solid ${P.navy}33; cursor: pointer; font-family: 'DM Sans', sans-serif; transition: border-color 0.15s, background 0.15s; }
        .choice[aria-pressed="true"] { border-color: ${P.navy}; background: ${P.navy}0d; box-shadow: inset 3px 0 0 ${P.gold}; }
        .freq { padding: 8px 14px; font-size: 12px; border: 1px solid ${P.navy}44; background: transparent; color: ${P.navy}; cursor: pointer; font-family: 'DM Sans', sans-serif; }
        .freq[aria-pressed="true"] { background: ${P.navy}; color: ${P.cream}; border-color: ${P.navy}; }
      `}</style>

      {phase === "accueil" && <Accueil onStart={() => setPhase("ouverture")} />}
      {phase === "ouverture" && <Ouverture value={openNote} onChange={setOpenNote} onNext={() => { setChapterIndex(0); setPhase("chapitres"); }} />}
      {phase === "chapitres" && (
        <ChapterScreen
          chapter={CHAPTERS[chapterIndex]} index={chapterIndex} total={CHAPTERS.length}
          answers={answers} onAnswer={setAnswer}
          onBack={() => (chapterIndex === 0 ? setPhase("ouverture") : setChapterIndex((n) => n - 1))}
          onNext={() => (chapterIndex === CHAPTERS.length - 1 ? setPhase("transition") : setChapterIndex((n) => n + 1))}
        />
      )}
      {phase === "transition" && <Transition />}
      {phase === "resultat" && <Resultat scores={scores} onReset={reset} />}
    </div>
  );
}

function Shell({ children, narrow, full }) {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: full ? "flex-start" : "center", padding: full ? "28px 20px 40px" : "40px 24px" }}>
      <div style={{ width: "100%", maxWidth: full ? 780 : narrow ? 560 : 680 }}>{children}</div>
    </div>
  );
}
function Eyebrow({ children }) {
  return <div style={{ fontSize: 11, letterSpacing: "0.22em", textTransform: "uppercase", color: P.gold, fontWeight: 500, marginBottom: 10 }}>{children}</div>;
}

function Accueil({ onStart }) {
  return (
    <Shell narrow>
      <div className="fade">
        <Eyebrow>DSP Avocats · Revela</Eyebrow>
        <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 500, fontSize: "clamp(32px, 5vw, 46px)", color: P.navy, margin: "0 0 18px", lineHeight: 1.15 }}>
          La boussole du rapport au conflit
        </h1>
        <p style={{ fontSize: 16, lineHeight: 1.7, color: P.ink + "cc", margin: "0 0 14px" }}>
          Ceci n'est pas un test de personnalité, ni un diagnostic de votre relation aux autres. C'est un point de départ pour apprendre, résoudre ce qui est en cours, et progresser.
        </p>
        <p style={{ fontSize: 16, lineHeight: 1.7, color: P.ink + "cc", margin: "0 0 30px" }}>
          Cinq chapitres de vie — logement, travail, famille, voisinage, contrats. Aucune réponse n'est bonne ou mauvaise ; le résultat n'est jamais un jugement.
        </p>
        <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
          <button onClick={onStart} style={btn("solid")}>Commencer — 15 minutes</button>
          <span style={{ fontSize: 12, color: P.ink + "77" }}>Vos réponses ne sont pas enregistrées sans votre accord.</span>
        </div>
      </div>
    </Shell>
  );
}

function Ouverture({ value, onChange, onNext }) {
  return (
    <Shell narrow>
      <div className="fade">
        <Eyebrow>Avant de commencer</Eyebrow>
        <h2 style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 500, fontSize: 28, color: P.navy, margin: "0 0 16px" }}>
          Repensez à un désaccord récent — petit ou grand.
        </h2>
        <p style={{ fontSize: 15, lineHeight: 1.6, color: P.ink + "aa", margin: "0 0 18px" }}>
          Que s'est-il passé, comment cela s'est-il terminé ? Cette réponse n'est pas notée : elle sert de point de départ à l'échange avec votre avocat.
        </p>
        <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder="Écrivez librement, quelques lignes suffisent…" rows={5}
          style={{ width: "100%", padding: "14px 16px", fontFamily: "'DM Sans', sans-serif", fontSize: 14, color: P.ink, background: P.paper, border: `1px solid ${P.navy}33`, resize: "vertical", boxSizing: "border-box" }} />
        <div style={{ display: "flex", gap: 14, marginTop: 22 }}>
          <button onClick={onNext} style={btn("solid")}>Continuer</button>
          <button onClick={onNext} style={btn("text")}>Passer cette étape</button>
        </div>
      </div>
    </Shell>
  );
}

// ——— Écran chapitre : formats mélangés ————————————————
function ChapterScreen({ chapter, index, total, answers, onAnswer, onBack, onNext }) {
  const unanswered = chapter.items.filter((it, ii) => it.type !== "slider" && answers[`${index}-${ii}`] == null).length;

  return (
    <Shell>
      <div className="fade" key={chapter.title}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 22 }}>
          {Array.from({ length: total }, (_, i) => (
            <div key={i} style={{ height: 3, flex: 1, background: i <= index ? P.gold : P.navy + "22", transition: "background 0.2s" }} />
          ))}
        </div>
        <span style={{ fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase", color: P.gold, fontWeight: 500 }}>Chapitre {index + 1} / {total}</span>
        <h2 style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 500, fontSize: 34, color: P.navy, margin: "6px 0 4px" }}>{chapter.title}</h2>
        <p style={{ fontSize: 14, color: P.ink + "88", margin: "0 0 30px", fontStyle: "italic" }}>{chapter.intro}</p>

        <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
          {chapter.items.map((it, ii) => {
            const key = `${index}-${ii}`;
            return (
              <div key={key}>
                {it.type === "slider" && (
                  <>
                    <p style={{ fontSize: 15.5, color: P.ink, margin: "0 0 4px", lineHeight: 1.5 }}>{it.prompt}</p>
                    <input type="range" min={0} max={100} value={answers[key]} onChange={(e) => onAnswer(key, Number(e.target.value))} aria-label={`${it.l} à ${it.r}`} />
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: P.ink + "99" }}>
                      <span style={{ maxWidth: "46%" }}>{it.l}</span>
                      <span style={{ maxWidth: "46%", textAlign: "right" }}>{it.r}</span>
                    </div>
                  </>
                )}
                {it.type === "dilemma" && (
                  <>
                    <div style={{ fontSize: 10.5, letterSpacing: "0.1em", textTransform: "uppercase", color: P.sage, fontWeight: 500, marginBottom: 6 }}>Un choix à faire</div>
                    <p style={{ fontSize: 15.5, color: P.ink, margin: "0 0 12px", lineHeight: 1.5 }}>{it.prompt}</p>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      <button className="choice" aria-pressed={answers[key] === 15} onClick={() => onAnswer(key, 15)}>{it.a}</button>
                      <button className="choice" aria-pressed={answers[key] === 85} onClick={() => onAnswer(key, 85)}>{it.b}</button>
                    </div>
                  </>
                )}
                {it.type === "frequency" && (
                  <>
                    <div style={{ fontSize: 10.5, letterSpacing: "0.1em", textTransform: "uppercase", color: P.sage, fontWeight: 500, marginBottom: 6 }}>Ces dernières années</div>
                    <p style={{ fontSize: 15.5, color: P.ink, margin: "0 0 12px", lineHeight: 1.5 }}>{it.prompt}</p>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {FREQ_LABELS.map((fl, fi) => (
                        <button key={fl} className="freq" aria-pressed={answers[key] === freqToScore(fi, it.pole)} onClick={() => onAnswer(key, freqToScore(fi, it.pole))}>{fl}</button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>

        <div style={{ display: "flex", gap: 14, marginTop: 38, alignItems: "center", flexWrap: "wrap" }}>
          <button onClick={onBack} style={btn("text")}>← Précédent</button>
          <button onClick={onNext} disabled={unanswered > 0} style={{ ...btn("solid"), opacity: unanswered > 0 ? 0.45 : 1, cursor: unanswered > 0 ? "not-allowed" : "pointer" }}>
            {index === total - 1 ? "Voir mes orientations" : "Chapitre suivant"}
          </button>
          {unanswered > 0 && <span style={{ fontSize: 12, color: P.ink + "77" }}>{unanswered} question{unanswered > 1 ? "s" : ""} sans réponse dans ce chapitre.</span>}
        </div>
      </div>
    </Shell>
  );
}

function Transition() {
  return (
    <Shell narrow>
      <div style={{ textAlign: "center" }}>
        <div className="pulse" style={{ width: 10, height: 10, borderRadius: "50%", background: P.gold, margin: "0 auto 22px" }} />
        <p style={{ fontFamily: "'Cormorant Garamond', serif", fontStyle: "italic", fontSize: 22, color: P.navy }}>Vos orientations se dessinent…</p>
      </div>
    </Shell>
  );
}

// ——— Résultat (V3, inchangé dans son principe) ————————————
const VERBS = [
  { key: "apprendre", label: "Apprendre", color: P.sage },
  { key: "resoudre", label: "Résoudre", color: P.navySoft },
  { key: "entreprendre", label: "Entreprendre", color: P.gold },
];

function OrientationCard({ axis, orientation }) {
  return (
    <div style={{ padding: "18px 20px", background: P.paper, border: `1px solid ${P.navy}22` }}>
      <div style={{ fontSize: 10.5, letterSpacing: "0.1em", textTransform: "uppercase", color: P.gold, fontWeight: 500, marginBottom: 12 }}>
        {axis.left} / {axis.right}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {VERBS.map((v) => (
          <div key={v.key} style={{ display: "flex", gap: 12, alignItems: "baseline" }}>
            <span style={{ fontSize: 10, letterSpacing: "0.08em", textTransform: "uppercase", color: v.color, fontWeight: 600, width: 82, flexShrink: 0 }}>{v.label}</span>
            <span style={{ fontSize: 14, color: P.ink, lineHeight: 1.5 }}>{orientation[v.key]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Resultat({ scores, onReset }) {
  const [mounted, setMounted] = useState(false);
  const [view, setView] = useState("synthese");
  const [selected, setSelected] = useState(null);
  useEffect(() => { const t = setTimeout(() => setMounted(true), 80); return () => clearTimeout(t); }, []);

  const size = 680, cx = size / 2, cy = size / 2, R = size * 0.30;
  const n = AXES.length;

  // Chaque axe devient un petale : toujours present, toujours plein.
  // - inclinaison du petale = pole dominant (gauche = sens horaire negatif)
  // - intensite de l'inclinaison = force de la tendance
  // - largeur du petale = variabilite selon le contexte (spread)
  const petals = AXES.map((ax, i) => {
    const baseAngle = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const { mean, spread } = scores[ax.id];
    const t = (mean - 50) / 50; // -1 (gauche) .. +1 (droite)
    const bend = t * 0.85; // inclinaison max ~48 deg : la tendance se voit
    const tipAngle = baseAngle + bend;
    const L = R * (0.72 + 0.28 * Math.abs(t)); // plus la tendance est nette, plus le petale s'etire
    const w = R * (0.10 + 0.22 * (spread / 100)); // largeur = variabilite selon le contexte

    const tip = [cx + Math.cos(tipAngle) * L, cy + Math.sin(tipAngle) * L];
    const midAngle = baseAngle + bend * 0.45;
    const midR = L * 0.52;
    const perp = midAngle + Math.PI / 2;
    const m1 = [cx + Math.cos(midAngle) * midR + Math.cos(perp) * w, cy + Math.sin(midAngle) * midR + Math.sin(perp) * w];
    const m2 = [cx + Math.cos(midAngle) * midR - Math.cos(perp) * w, cy + Math.sin(midAngle) * midR - Math.sin(perp) * w];
    const d = `M ${cx} ${cy} Q ${m1[0].toFixed(1)} ${m1[1].toFixed(1)} ${tip[0].toFixed(1)} ${tip[1].toFixed(1)} Q ${m2[0].toFixed(1)} ${m2[1].toFixed(1)} ${cx} ${cy} Z`;

    // Nervure centrale
    const v1 = [cx + Math.cos(midAngle) * midR, cy + Math.sin(midAngle) * midR];
    const vein = `M ${cx} ${cy} Q ${v1[0].toFixed(1)} ${v1[1].toFixed(1)} ${tip[0].toFixed(1)} ${tip[1].toFixed(1)}`;

    const dist = Math.abs(mean - 50);
    const dominant = dist < 12 ? null : mean < 50 ? ax.left : ax.right;
    const domFamily = dist < 12 ? null : mean < 50 ? ax.famLeft : ax.famRight;
    // Couleur = famille de posture du pôle dominant ; neutre à l'équilibre.
    const color = domFamily == null ? NEUTRAL : FAMILIES[domFamily].color;
    const strength = Math.min(1, dist / 40); // 0 (equilibre) -> 1 (tendance nette)
    const labelR = L + 40;
    const lx = cx + Math.cos(tipAngle) * labelR, ly = cy + Math.sin(tipAngle) * labelR;
    return { ax, i, d, vein, tip, tipAngle, dominant, domFamily, dist, spread, lx, ly, mean, color, strength };
  });

  const priorityIndices = useMemo(() => {
    const bySkew = petals.map((p) => ({ i: p.i, skew: p.dist, spread: p.spread })).sort((a, b) => b.skew - a.skew);
    const top2 = bySkew.slice(0, 2).map((x) => x.i);
    const rest = bySkew.filter((x) => !top2.includes(x.i)).sort((a, b) => b.spread - a.spread);
    const third = rest[0]?.i;
    return [...top2, third].filter((x) => x !== undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scores]);

  // Spirale ouverte façon logo DSP (spirale d'Archimède, ~1,25 tour)
  const spiralPath = useMemo(() => {
    const turns = 1.25, steps = 90, rMax = 26;
    let d = "";
    for (let k = 0; k <= steps; k++) {
      const f = k / steps;
      const a = -Math.PI / 2 + f * turns * 2 * Math.PI;
      const r = rMax * f;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      d += (k === 0 ? "M" : "L") + " " + x.toFixed(1) + " " + y.toFixed(1) + " ";
    }
    return d.trim();
  }, [cx, cy]);
  const spiralLen = 115; // longueur réelle de la spirale (~107) pour un tracé propre

  const openDetail = (i) => { setSelected(i); setView("detail"); };
  const sel = selected != null ? petals[selected] : null;

  return (
    <Shell full>
      <div className="fade" style={{ textAlign: "center", marginBottom: 4 }}>
        <Eyebrow>Votre rose du conflit</Eyebrow>
        <p style={{ fontSize: 13.5, color: P.ink + "88", maxWidth: 480, margin: "0 auto 4px", lineHeight: 1.5 }}>
          Ce n'est pas un diagnostic de votre relation aux autres. Ce sont des pistes concrètes à apprendre, à résoudre, à entreprendre.
        </p>
      </div>

      <div style={{ display: "flex", justifyContent: "center" }}>
        <svg viewBox={`0 0 ${size} ${size}`} width="100%" style={{ maxWidth: 600 }} role="img" aria-label="Rose du rapport au conflit">
          {/* Double anneau — sceau, d'après le logo DSP */}
          <circle cx={cx} cy={cy} r={R + 22} fill="none" stroke={P.navy} strokeOpacity="0.22" strokeWidth="1.4" />
          <circle cx={cx} cy={cy} r={R + 17} fill="none" stroke={P.navy} strokeOpacity="0.12" strokeWidth="0.8" />

          {/* Petales */}
          {petals.map((p) => {
            const isPriority = priorityIndices.includes(p.i);
            const isSel = selected === p.i;
            return (
              <g key={p.i}
                onClick={() => openDetail(p.i)}
                style={{
                  cursor: "pointer",
                  transformOrigin: `${cx}px ${cy}px`,
                  transform: mounted ? "scale(1)" : "scale(0)",
                  transition: `transform 0.9s cubic-bezier(.16,.84,.44,1) ${600 + p.i * 110}ms, opacity 0.3s`,
                  opacity: selected == null || isSel ? 1 : 0.35,
                }}>
                <path d={p.d}
                  fill={p.color}
                  fillOpacity={0.10 + p.strength * 0.34}
                  stroke={p.color}
                  strokeWidth={isSel ? 2.4 : 1.2 + p.strength * 1.4} />
                <path d={p.vein} fill="none" stroke={p.color} strokeWidth={0.8 + p.strength * 0.8} strokeOpacity="0.75" />
                <circle cx={p.tip[0]} cy={p.tip[1]} r={3 + p.strength * 2.2} fill={p.color} />
                {isPriority && (
                  <circle cx={p.tip[0]} cy={p.tip[1]} r={8.5 + p.strength * 2} fill="none" stroke={P.gold} strokeWidth="1.4" />
                )}
              </g>
            );
          })}

          {/* Coeur — spirale du logo DSP, tracée depuis le centre */}
          <path d={spiralPath} fill="none" stroke={P.navy} strokeWidth="1.6" strokeLinecap="round"
            strokeDasharray={spiralLen} strokeDashoffset={mounted ? 0 : spiralLen}
            style={{ transition: "stroke-dashoffset 1.1s ease" }} opacity="0.9" />
          <circle cx={cx} cy={cy} r={5} fill={P.navy} />

          {/* Etiquettes : pole dominant en tete, ou equilibre */}
          {petals.map((p) => (
            <g key={`lbl-${p.i}`} onClick={() => openDetail(p.i)} style={{ cursor: "pointer" }}
              fontFamily="DM Sans, sans-serif" textAnchor="middle">
              <text x={p.lx} y={p.ly - 4} fontSize="14" fontWeight="600" fill={p.color}>
                {p.dominant ?? "Équilibre"}
              </text>
              <text x={p.lx} y={p.ly + 11} fontSize="9.5" letterSpacing="0.06em" fill={P.ink + "77"}>
                {p.domFamily ? FAMILIES[p.domFamily].label : `${p.ax.left} / ${p.ax.right}`}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div style={{ textAlign: "center", fontSize: 11.5, color: P.ink + "77", margin: "2px 0 20px", maxWidth: 520, marginLeft: "auto", marginRight: "auto", lineHeight: 1.5 }}>
        Chaque pétale prend la couleur de la posture qui domine cette dimension. Plus la tendance est nette, plus le pétale s'incline, s'étire et se colore ; un pétale large varie selon le contexte, un pétale fin est constant. Un cercle d'or à la pointe marque vos trois priorités.
      </div>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center", marginBottom: 22 }}>
        {Object.values(FAMILIES).map((f) => (
          <div key={f.label} style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12, color: P.ink + "cc" }}>
            <span style={{ width: 11, height: 11, borderRadius: "50%", background: f.color, display: "inline-block" }} />
            {f.label}
          </div>
        ))}
        <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12, color: P.ink + "99" }}>
          <span style={{ width: 11, height: 11, borderRadius: "50%", background: NEUTRAL, display: "inline-block" }} />
          Équilibre
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center", marginBottom: 22 }}>
        <button className="pill" aria-pressed={view === "synthese"} onClick={() => { setView("synthese"); setSelected(null); }}>Mes 3 priorités</button>
        {AXES.map((ax, i) => (
          <button key={ax.id} className="pill" aria-pressed={view === "detail" && selected === i} onClick={() => openDetail(i)}>{ax.left} / {ax.right}</button>
        ))}
      </div>

      {view === "synthese" && (
        <div className="fade" key="synthese">
          <h3 style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 500, fontSize: 22, color: P.navy, margin: "0 0 4px", textAlign: "center" }}>
            Vos trois priorités du moment
          </h3>
          <p style={{ fontSize: 12.5, color: P.ink + "88", textAlign: "center", margin: "0 0 20px" }}>
            Les deux dimensions les plus marquées, et celle qui varie le plus selon le contexte.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16, marginBottom: 8 }}>
            {priorityIndices.map((i) => (
              <OrientationCard key={i} axis={petals[i].ax} orientation={orientationFor(petals[i].ax.id, petals[i].mean)} />
            ))}
          </div>
        </div>
      )}

      {view === "detail" && sel && (
        <div className="fade" key={selected}>
          <div style={{ marginBottom: 14 }}>
            <button onClick={() => { setView("synthese"); setSelected(null); }} style={btn("text")}>← Revenir à mes priorités</button>
          </div>
          <OrientationCard axis={sel.ax} orientation={orientationFor(sel.ax.id, sel.mean)} />
        </div>
      )}

      <div style={{ padding: "14px 18px", border: `1px solid ${P.navy}22`, fontSize: 12.5, color: P.ink + "99", lineHeight: 1.6, margin: "26px 0 24px", textAlign: "center" }}>
        Ces orientations sont des points de départ, pas des conclusions. Un avocat DSP peut vous aider à les transformer en démarche concrète.
      </div>

      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center" }}>
        <a href="https://dspavocats.myshopify.com/pages/entreprendre" target="_blank" rel="noopener noreferrer" style={{ ...btn("solid"), textDecoration: "none", display: "inline-block" }}>En discuter avec un avocat DSP</a>
        <button onClick={onReset} style={btn("text")}>Recommencer</button>
      </div>

      <div style={{ marginTop: 28, paddingTop: 18, borderTop: `1px solid ${P.navy}18`, textAlign: "center", fontSize: 12, color: P.ink + "88" }}>
        Une question ? Écrivez-nous à{" "}
        <a href="mailto:contact@dsp-avocats.fr" style={{ color: P.navy, textDecoration: "underline", textUnderlineOffset: 2 }}>contact@dsp-avocats.fr</a>
      </div>
    </Shell>
  );
}

function btn(kind) {
  const base = { padding: "12px 22px", fontSize: 13, letterSpacing: "0.04em", fontFamily: "'DM Sans', sans-serif", fontWeight: 500, cursor: "pointer", borderRadius: 0 };
  if (kind === "solid") return { ...base, background: P.navy, color: P.cream, border: `1px solid ${P.navy}` };
  if (kind === "text") return { ...base, background: "transparent", color: P.navy, border: "none", textDecoration: "underline", textUnderlineOffset: 3 };
  return { ...base, background: "transparent", color: P.navy, border: `1px solid ${P.navy}66` };
}
