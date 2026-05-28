import { useState, useEffect } from "react";
import { ChevronDown, ChevronUp, Info, Check, LogOut, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface Section {
  id: string;
  title: string;
  expanded: boolean;
}

interface Question {
  id: string;
  section: string;
  title: string;
  definition: string;
  doNotMeasure: string[];
  options: string[];
  placeholder?: string;
}

const baseQuestions: Question[] = [
  {
    id: "gift-choice-1",
    section: "Ton Cadeau",
    title: "Quel cadeau souhaites-tu recevoir ?",
    definition:
      "Choisis le type de cadeau qui t'intéresse. Tu ne peux sélectionner qu'une seule option.",
    doNotMeasure: [
      "Un compte par personne uniquement",
      "Soyez honnête dans vos réponses",
      "Les comptes multiples seront disqualifiés",
    ],
    options: ["Robux", "Nitro Discord", "Carte cadeau"],
  },
  {
    id: "contact-1",
    section: "Informations de Contact",
    title: "Complète tes informations de contact",
    definition:
      "Entre ton pseudo Discord et ton ID Discord. Ces informations nous permettront de te contacter et de t'envoyer ton cadeau.",
    doNotMeasure: [
      "Tous les champs sont obligatoires",
      "Vérifie bien tes informations avant de continuer",
      "Ne partage jamais ton mot de passe avec personne",
    ],
    options: ["contact-multiinput"],
    placeholder: "Informations de contact",
  },
];

const getQuantityQuestion = (giftChoice: string): Question => {
  const baseQuestion = {
    id: "quantity-1",
    section: "Quantité & Plateforme",
    doNotMeasure: [
      "Une seule quantité par personne",
      "Les demandes excessives seront refusées",
      "L'annonce des gagnants se fera sur Discord ou via le site",
    ],
  };

  if (giftChoice === "Robux") {
    return {
      ...baseQuestion,
      title: "Combien de Robux veux-tu ?",
      definition:
        "Choisis le montant souhaité : 100, 500, 1000 ou 5000 Robux.",
      options: ["100 Robux", "500 Robux", "1000 Robux", "5000 Robux"],
    };
  } else if (giftChoice === "Nitro Discord") {
    return {
      ...baseQuestion,
      title: "Quel type de Nitro Discord veux-tu ?",
      definition:
        "Nitro Classic : émojis custom et GIFs animés. Nitro Full : jeux inclus. Choisis une option.",
      options: ["Nitro Classic (1 mois)", "Nitro Full (1 mois)"],
    };
  } else if (giftChoice === "Carte cadeau") {
    return {
      ...baseQuestion,
      title: "Quel montant de carte cadeau veux-tu ?",
      definition:
        "Choisis ton montant : 10€, 25€, 50€ ou 100€.",
      options: ["10€", "25€", "50€", "100€"],
    };
  }

  return {
    ...baseQuestion,
    title: "Sélectionne d'abord un cadeau",
    definition: "Complète la section 'Ton Cadeau' pour continuer.",
    options: [],
  };
};

const getQuestions = (answers: Record<string, string>): Question[] => {
  const giftChoice = answers["gift-choice-1"];
  const quantityQuestion = getQuantityQuestion(giftChoice);

  return [
    baseQuestions[0],
    quantityQuestion,
    baseQuestions[1],
  ];
};

export default function Index() {
  const { toast } = useToast();

  // Authentication State
  const [token, setToken] = useState<string | null>(localStorage.getItem("token"));
  const [user, setUser] = useState<{ username: string } | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authUsername, setAuthUsername] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");

  // Loading States
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isFormLoading, setIsFormLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Giveaway Submission State
  const [submission, setSubmission] = useState<{
    answers: Record<string, string>;
    submittedAt: string;
    status: string;
  } | null>(null);

  // Form State
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [sections, setSections] = useState<Section[]>([
    { id: "gift", title: "Ton Cadeau", expanded: true },
    { id: "quantity", title: "Quantité & Plateforme", expanded: false },
    { id: "contact", title: "Informations de Contact", expanded: false },
  ]);

  const questions = getQuestions(answers);

  // Auto-verify session on mount
  useEffect(() => {
    const checkAuth = async () => {
      const storedToken = localStorage.getItem("token");
      if (!storedToken) {
        setIsAuthLoading(false);
        return;
      }

      try {
        const res = await fetch("/api/auth/me", {
          headers: {
            "Authorization": `Bearer ${storedToken}`,
          },
        });
        const data = await res.json();
        if (data.success) {
          setUser(data.user);
          setToken(storedToken);

          // Beautiful load transition
          setIsFormLoading(true);

          // Fetch previous submission if any
          const subRes = await fetch("/api/auth/submission", {
            headers: {
              "Authorization": `Bearer ${storedToken}`,
            },
          });
          const subData = await subRes.json();
          if (subData.success && subData.submission) {
            setSubmission(subData.submission);
            setAnswers(subData.submission.answers);
          }

          setTimeout(() => {
            setIsFormLoading(false);
          }, 1200);
        } else {
          // Token expired or invalid
          localStorage.removeItem("token");
          setToken(null);
        }
      } catch (err) {
        console.error("Session check failed", err);
      } finally {
        setIsAuthLoading(false);
      }
    };

    checkAuth();
  }, []);

  // Handle register / login submission
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUsername.trim() || !authPassword) {
      setAuthError("Tous les champs sont obligatoires.");
      return;
    }

    setAuthError("");
    setIsAuthLoading(true);

    const url = authMode === "login" ? "/api/auth/login" : "/api/auth/register";

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: authUsername,
          password: authPassword,
        }),
      });

      const data = await res.json();
      if (data.success) {
        localStorage.setItem("token", data.token);
        setToken(data.token);
        setUser(data.user);

        toast({
          title: authMode === "login" ? "Connexion réussie !" : "Compte créé avec succès !",
          description: `Ravi de te revoir, ${data.user.username} !`,
        });

        // Trigger loading transition screen
        setIsFormLoading(true);

        // Reset auth fields
        setAuthUsername("");
        setAuthPassword("");

        // Fetch user submission
        const subRes = await fetch("/api/auth/submission", {
          headers: {
            "Authorization": `Bearer ${data.token}`,
          },
        });
        const subData = await subRes.json();
        if (subData.success && subData.submission) {
          setSubmission(subData.submission);
          setAnswers(subData.submission.answers);
        } else {
          setSubmission(null);
          setAnswers({});
        }

        setTimeout(() => {
          setIsFormLoading(false);
        }, 1200);
      } else {
        setAuthError(data.message || "Une erreur est survenue.");
      }
    } catch (err) {
      console.error(err);
      setAuthError("Erreur de connexion avec le serveur.");
    } finally {
      setIsAuthLoading(false);
    }
  };

  // Handle logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
    setSubmission(null);
    setAnswers({});
    toast({
      title: "Déconnexion",
      description: "À bientôt !",
    });
  };

  // Handle answering questions
  const handleAnswer = (questionId: string, value: string) => {
    if (submission) return; // Prevent edits if already submitted
    setAnswers({ ...answers, [questionId]: value });
  };

  // Handle submitting the giveaway
  const handleFormSubmit = async () => {
    if (submission) return;

    // Validate inputs
    const giftChoice = answers["gift-choice-1"];
    const quantity = answers["quantity-1"];
    const discordPseudo = answers["contact-discord"];
    const discordId = answers["contact-discord-id"];

    if (!giftChoice) {
      toast({
        variant: "destructive",
        title: "Formulaire incomplet",
        description: "Veuillez sélectionner un cadeau dans la section 'Ton Cadeau'.",
      });
      return;
    }

    if (!quantity) {
      toast({
        variant: "destructive",
        title: "Formulaire incomplet",
        description: "Veuillez choisir le montant ou le type dans la section 'Quantité & Plateforme'.",
      });
      return;
    }

    if (!discordPseudo || !discordPseudo.trim() || !discordId || !discordId.trim()) {
      toast({
        variant: "destructive",
        title: "Formulaire incomplet",
        description: "Veuillez compléter vos informations Discord dans la section 'Informations de Contact'.",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch("/api/auth/submission", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({ answers }),
      });

      const data = await res.json();
      if (data.success) {
        setSubmission(data.submission);
        toast({
          title: "Demande envoyée !",
          description: "Ta participation au giveaway a bien été enregistrée.",
        });
      } else {
        toast({
          variant: "destructive",
          title: "Erreur",
          description: data.message || "Impossible d'envoyer la demande.",
        });
      }
    } catch (err) {
      console.error(err);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Erreur de connexion avec le serveur.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleSection = (sectionId: string) => {
    setSections(
      sections.map((section) =>
        section.id === sectionId
          ? { ...section, expanded: !section.expanded }
          : section
      )
    );
  };

  // Dynamically calculate completed sections
  const getCompletedCount = () => {
    let count = 0;
    if (answers["gift-choice-1"]) count++;
    if (answers["quantity-1"]) count++;
    if (answers["contact-discord"] && answers["contact-discord-id"]) count++;
    return count;
  };

  const completedSections = getCompletedCount();

  // Loading Session State (Initial Page Load)
  if (isAuthLoading && !user) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center space-y-4">
        <img
          src="https://cdn3.emoji.gg/emojis/1181-maruloader.gif"
          width="64"
          height="64"
          alt="maruloader"
        />
        <p className="text-xs text-muted-foreground font-semibold tracking-widest uppercase">
          Vérification de la session...
        </p>
      </div>
    );
  }

  // Loaded & Authenticated, showing brief initial loader before entering form ("tu vois direct le form avec un chargement au début")
  if (isFormLoading) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center space-y-4">
        <img
          src="https://cdn3.emoji.gg/emojis/1181-maruloader.gif"
          width="64"
          height="64"
          alt="maruloader"
        />
        <p className="text-xs text-primary font-semibold tracking-widest uppercase animate-pulse">
          Chargement du formulaire...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Translucent loading overlay during submission */}
      {isSubmitting && (
        <div className="fixed inset-0 bg-background/85 backdrop-blur-xs flex flex-col items-center justify-center space-y-4 z-50 animate-in fade-in duration-200">
          <img
            src="https://cdn3.emoji.gg/emojis/1181-maruloader.gif"
            width="64"
            height="64"
            alt="maruloader"
          />
          <p className="text-xs text-primary font-semibold tracking-widest uppercase animate-pulse">
            Envoi de ta demande...
          </p>
        </div>
      )}

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Profile Info Bar (only shown if user is logged in) */}
        {user && (
          <div className="flex justify-between items-center bg-secondary border border-border rounded-lg px-4 py-3 mb-8 text-sm animate-in slide-in-from-top-2 duration-300">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse"></span>
              <span>Connecté en tant que <strong className="text-primary font-bold">{user.username}</strong></span>
            </div>
            <button
              onClick={handleLogout}
              className="text-xs bg-background hover:bg-muted border border-border text-muted-foreground hover:text-foreground px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5 font-semibold"
            >
              <LogOut className="w-3.5 h-3.5" />
              Se déconnecter
            </button>
          </div>
        )}

        {/* Giveaway Status Banner if already submitted */}
        {user && submission && (
          <div className="mb-8 p-6 bg-green-950/20 border border-green-500/30 rounded-lg space-y-3 animate-in slide-in-from-top-4 duration-500">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-500/10 text-green-400 rounded-full">
                <Check className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-green-400">Demande Enregistrée !</h3>
                <p className="text-sm text-green-500/80">Ta participation a bien été reçue et est en cours de validation.</p>
              </div>
            </div>
            <div className="text-xs text-muted-foreground border-t border-green-500/10 pt-3 flex flex-wrap gap-x-6 gap-y-1">
              <span>Soumis le : {new Date(submission.submittedAt).toLocaleDateString("fr-FR", { hour: '2-digit', minute: '2-digit' })}</span>
              <span>Statut : <span className="font-bold text-yellow-500">{submission.status}</span></span>
            </div>
          </div>
        )}

        {/* Header */}
        {user && (
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-2">
              Giveaway & Dream Form
            </h1>
            <p className="text-sm text-muted-foreground">
              {completedSections} of 3 sections completed
            </p>
          </div>
        )}

        {/* Instructions */}
        {user && (
          <div className="mb-8 space-y-4">
            <p className="text-sm">Tu peux t'inscrire une seule fois. Remplis le formulaire avec soin :</p>
            <ul className="text-sm space-y-2 ml-4">
              <li className="flex gap-2">
                <span className="text-primary">•</span>
                <span>
                  Une inscription par personne. Aucune modification possible après envoi.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-primary">•</span>
                <span>
                  Réponds honnêtement. Les fausses réponses entraîneront une disqualification.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-primary">•</span>
                <span>
                  Tous les champs obligatoires. Les formulaires incomplets seront rejetés.
                </span>
              </li>
            </ul>
          </div>
        )}

        {/* Dynamic Interactive Body */}
        {!user ? (
          /* NOT LOGGED IN: Register / Login styled EXACTLY as the Form Sections */
          <div className="space-y-4">
            <div className="border border-border rounded-lg bg-card overflow-hidden relative">
              
              {/* Loader overlay for requests */}
              {isAuthLoading && (
                <div className="absolute inset-0 bg-background/90 backdrop-blur-xs flex flex-col items-center justify-center space-y-4 z-50 animate-in fade-in duration-200">
                  <img
                    src="https://cdn3.emoji.gg/emojis/1181-maruloader.gif"
                    width="64"
                    height="64"
                    alt="maruloader"
                  />
                  <p className="text-xs text-primary font-semibold tracking-widest uppercase">
                    {authMode === "login" ? "Connexion en cours..." : "Création du compte..."}
                  </p>
                </div>
              )}

              {/* Section Header mimicking Ton Cadeau etc */}
              <div className="w-full flex items-center justify-between px-4 py-3 bg-black text-white border-b border-border">
                <h2 className="text-base font-semibold">Connexion via Discord requise</h2>
                <div className="flex gap-2">
                  <span className="text-xs text-muted-foreground bg-zinc-900 px-2.5 py-1 border border-border rounded-md">
                    Étape Obligatoire
                  </span>
                </div>
              </div>

              {/* Form Content styled exactly like the accordion inner content */}
              <div className="px-4 py-6 space-y-6">

                <div className="space-y-4 max-w-lg">
                  {authError && (
                    <div className="p-3 bg-red-950/40 border border-red-500/30 rounded-lg text-red-400 text-xs font-semibold animate-in fade-in duration-200 flex items-start gap-2">
                      <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      <span>{authError}</span>
                    </div>
                  )}

                  <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/20 rounded-lg p-4">
                    <p className="text-sm text-foreground font-medium mb-3">
                      Connecte-toi avec ton compte Discord pour continuer.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthError("Discord OAuth non encore configuré");
                      }}
                      className="w-full bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white px-6 py-3 rounded-lg font-semibold transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-2"
                    >
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M20.317 4.3671a19.8062 19.8062 0 00-4.885-1.515.0741.0741 0 00-.0785.0371c-.211.3671-.445.8452-.608 1.2225a18.268 18.268 0 00-5.487 0 12.64 12.64 0 00-.617-1.2225.077.077 0 00-.079-.037 19.7512 19.7512 0 00-4.885 1.515.0699.0699 0 00-.032.0277C1.533 8.93 0 12.08 0 15.1422a.0722.0722 0 00.3154.0398 19.9594 19.9594 0 006.0255-3.0624.0765.0765 0 00.027-.0867c-.4164-.6555-.8402-1.345-1.239-2.0637a.076.076 0 00-.033-.0857 13.6361 13.6361 0 01-1.822-.892.077.077 0 01-.008-.128 10.2137 10.2137 0 00.372-.292.074.074 0 01.077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 01.078.009c.12.098.246.198.373.292a.077.077 0 01-.006.127 12.299 12.299 0 01-1.823.892.076.076 0 00-.034.085c.404.658.808 1.338 1.24 2.062a.076.076 0 00.026.087 19.86 19.86 0 006.027 3.062.076.076 0 00.315-.04c.5-3.578-.84-6.881-3.565-9.725a.061.061 0 00-.032-.027zM8.02 12.6823c-1.316 0-2.401-1.207-2.401-2.688 0-1.48.1077-2.688 1.085-2.688 1.316 0 2.402 1.206 2.402 2.688 0 1.481-.1077 2.688-1.086 2.688zm7.952 0c-1.316 0-2.401-1.207-2.401-2.688 0-1.48.1077-2.688 1.085-2.688 1.316 0 2.402 1.206 2.402 2.688 0 1.481-.1077 2.688-1.086 2.688z" />
                      </svg>
                      Se connecter avec Discord
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* LOGGED IN: Render the actual Giveaway Form Sections */
          <div className="space-y-4">
            {sections.map((section) => (
              <div key={section.id} className="border border-border rounded-lg">
                <button
                  onClick={() => toggleSection(section.id)}
                  className="w-full flex items-center justify-between px-4 py-2 hover:bg-secondary transition-colors"
                >
                  <h2 className="text-base font-semibold">{section.title}</h2>
                  <div className="flex items-center gap-2">
                    {questions.some(
                      (q) => q.section === section.title && (answers[q.id] || (q.options[0] === "contact-multiinput" && answers["contact-discord"] && answers["contact-discord-id"]))
                    ) && <Check className="w-5 h-5 text-primary" />}
                    {section.expanded ? (
                      <ChevronUp className="w-5 h-5" />
                    ) : (
                      <ChevronDown className="w-5 h-5" />
                    )}
                  </div>
                </button>

                {section.expanded && (
                  <div className="border-t border-border px-4 py-4 space-y-6">
                    {questions
                      .filter((q) => q.section === section.title)
                      .map((question) => (
                        <div key={question.id} className="space-y-4">
                          <h3 className="font-semibold">{question.title}</h3>

                          <div className="space-y-2">
                            <p className="text-sm">
                              <span className="font-semibold">{question.section}:</span>{" "}
                              {question.definition}
                            </p>
                            <p className="text-sm font-semibold">À respecter :</p>
                            <ul className="text-sm space-y-1 ml-4">
                              {question.doNotMeasure.map((item, idx) => (
                                <li key={idx} className="flex gap-2">
                                  <span className="text-primary">•</span>
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {question.options[0] === "contact-multiinput" ? (
                            <div className="space-y-3">
                              <div>
                                <label className="block text-sm font-semibold mb-2">Pseudonyme Discord *</label>
                                <input
                                  type="text"
                                  placeholder="Ton pseudo Discord"
                                  value={(answers["contact-discord"] || "")}
                                  onChange={(e) =>
                                    setAnswers({
                                      ...answers,
                                      "contact-discord": e.target.value,
                                    })
                                  }
                                  disabled={!!submission}
                                  className="w-full px-4 py-3 border border-border rounded-lg text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-semibold mb-2">ID Discord *</label>
                                <input
                                  type="text"
                                  placeholder="Ton ID Discord (ex: 123456789012345678)"
                                  value={(answers["contact-discord-id"] || "")}
                                  onChange={(e) =>
                                    setAnswers({
                                      ...answers,
                                      "contact-discord-id": e.target.value,
                                    })
                                  }
                                  disabled={!!submission}
                                  className="w-full px-4 py-3 border border-border rounded-lg text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                                />
                              </div>
                              {answers["contact-discord"] && answers["contact-discord-id"] && (
                                <div className="flex items-center gap-2 text-green-600 text-sm font-semibold animate-in slide-in-from-top-2 duration-300">
                                  <Check className="w-5 h-5" />
                                  Informations enregistrées
                                </div>
                              )}
                            </div>
                          ) : question.options[0] === "textinput" ? (
                            <div className="space-y-3">
                              <input
                                type="text"
                                placeholder={question.placeholder || "Saisis ta réponse..."}
                                value={answers[question.id] || ""}
                                onChange={(e) =>
                                  handleAnswer(question.id, e.target.value)
                                }
                                disabled={!!submission}
                                className="w-full px-4 py-3 border border-border rounded-lg text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                              />
                              {answers[question.id] && (
                                <div className="flex items-center gap-2 text-green-600 text-sm font-semibold animate-in slide-in-from-top-2 duration-300">
                                  <Check className="w-5 h-5" />
                                  Pseudo enregistré
                              </div>
                            )}
                          </div>
                        ) : (
                          <fieldset className="space-y-3">
                            {question.options.map((option) => (
                              <div key={option}>
                                <label className="flex items-center gap-3 cursor-pointer">
                                  <input
                                    type="radio"
                                    name={question.id}
                                    value={option}
                                    checked={answers[question.id] === option}
                                    onChange={(e) =>
                                      handleAnswer(question.id, e.target.value)
                                    }
                                    disabled={!!submission}
                                    className="w-4 h-4 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                                  />
                                  <span className={cn("text-sm", submission && "opacity-70")}>{option}</span>
                                </label>
                                {answers[question.id] === option && (
                                  <div className="mt-2 flex items-center gap-2 text-green-600 text-sm font-semibold animate-in slide-in-from-top-2 duration-300">
                                    <Check className="w-4 h-4" />
                                    Choix confirmé
                                  </div>
                                )}
                              </div>
                            ))}
                          </fieldset>
                        )}
                      </div>
                    ))}
                </div>
              )}
            </div>
          ))}
        </div>
        )}

        {/* Summary Section */}
        {user && (
          <div className="mt-12 space-y-6">
            <div className="space-y-4">
              <p className="text-sm font-semibold">
                Après avoir soumis, tu verras l'annonce du giveaway sur Discord ou recevras une notification sur le site.
                Les gagnants seront notifiés directement.
              </p>
              <h3 className="font-semibold mt-4">Points importants</h3>
              <ul className="text-sm space-y-2 ml-4">
                <li className="flex gap-2">
                  <span className="text-primary">•</span>
                  <span>
                    Une fois soumise, tu ne pourras pas modifier ta demande. Vérifie tout avant d'envoyer.
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="text-primary">•</span>
                  <span>
                    Les gagnants sont choisis au hasard parmi les participants.
                  </span>
                </li>
              </ul>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold">Si tu gagnes</h3>
              <p className="text-sm">
                En participant, tu acceptes nos conditions. Si tu es sélectionné, tu recevras ton cadeau via Discord ou email.
              </p>
              <ul className="text-sm space-y-2 ml-4">
                <li className="flex gap-2">
                  <span className="text-primary">•</span>
                  <span>
                    <span className="font-semibold">Annonce :</span> L'annonce sera faite sur Discord et/ou le site.
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="text-primary">•</span>
                  <span>
                    <span className="font-semibold">Réception :</span> Tu recevras ton cadeau via Discord ou email selon le type.
                  </span>
                </li>
              </ul>
            </div>

            <p className="text-sm">
              Des questions ? Consulte{" "}
              <a href="#" className="text-primary hover:underline">
                la FAQ
              </a>
              {" "}ou contacte le support.
            </p>
          </div>
        )}

        {/* Results Section */}
        {user && (
          <div className="mt-12 space-y-6 pb-8">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-base">Statut de ta Demande</h3>
                <Info className="w-4 h-4 text-muted-foreground" />
              </div>
              <p className="text-sm font-semibold">Étape Actuelle</p>
              {submission ? (
                <div className="flex items-center gap-2 text-green-600 font-semibold">
                  <Check className="w-5 h-5" />
                  <span>Soumise le {new Date(submission.submittedAt).toLocaleDateString("fr-FR")} : {answers["gift-choice-1"]} ({answers["quantity-1"]})</span>
                </div>
              ) : answers["gift-choice-1"] ? (
                <div className="flex items-center gap-2 text-yellow-500 font-semibold">
                  <span className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></span>
                  <span>Cadeau sélectionné : {answers["gift-choice-1"]} - Prêt à envoyer</span>
                </div>
              ) : (
                <>
                  <div className="text-sm text-muted-foreground">En attente</div>
                  <p className="text-sm text-muted-foreground">
                    Complète le formulaire pour continuer
                  </p>
                </>
              )}
            </div>

            <div className="border-t border-border pt-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-base">Disponibilité</h3>
                <Info className="w-4 h-4 text-muted-foreground" />
              </div>
              <div className="flex gap-8">
                <div>
                  <p className="text-sm font-semibold mb-2">Régions Acceptées</p>
                  <p className="text-sm text-muted-foreground">Monde entier</p>
                </div>
                <div>
                  <p className="text-sm font-semibold mb-2">Restrictions</p>
                  <p className="text-sm text-muted-foreground">Aucune</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Action Button */}
        {user && (
          <div className="pb-8">
            {submission ? (
              <button
                disabled
                className="bg-muted text-muted-foreground px-6 py-2.5 rounded-lg font-semibold cursor-not-allowed border border-border flex items-center gap-2"
              >
                <Check className="w-4 h-4" />
                Demande déjà envoyée
              </button>
            ) : (
              <button
                onClick={handleFormSubmit}
                className="bg-primary text-primary-foreground px-6 py-2.5 rounded-lg font-semibold hover:opacity-90 active:scale-[0.98] transition-all shadow-md shadow-primary/20"
              >
                Envoyer ma demande
              </button>
            )}
          </div>
        )}

        {/* Footer */}
        {user && (
          <footer className="text-xs text-muted-foreground mt-12 pt-6 border-t border-border space-y-2">
            <p>©2026 Dream Giveaway. Tous droits réservés.</p>
            <div className="flex gap-4">
              <a href="#" className="hover:text-foreground">
                Conditions d'utilisation
              </a>
              <a href="#" className="hover:text-foreground">
                Confidentialité
              </a>
              <a href="#" className="hover:text-foreground">
                Accessibilité
              </a>
              <a href="#" className="hover:text-foreground">
                Support
              </a>
              <a href="#" className="hover:text-foreground">
                Paramètres de confidentialité
              </a>
            </div>
          </footer>
        )}
      </div>
    </div>
  );
}
