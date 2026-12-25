import { useEffect, useRef, useState } from 'react';

interface LandingPageProps {
  onGetStarted: () => void;
  onLogin: () => void;
}

// Remplace '#' par les vraies URLs de vos pages sociales
const SOCIAL_LINKS = [
  { label: 'Facebook', url: '#' },
  { label: 'Instagram', url: '#' },
  { label: 'LinkedIn', url: '#' },
];

const NAV_ITEMS = [
  { label: 'Accueil', target: 'accueil' },
  { label: 'Services', target: 'services' },
  { label: 'Tarifs', target: 'tarifs' },
];

const STATS = [
  { icon: '🏢', end: 50, prefix: '', suffix: '+', decimals: 0, label: 'Espaces' },
  { icon: '👥', end: 500, prefix: '', suffix: '+', decimals: 0, label: 'Utilisateurs' },
  { icon: '⭐', end: 4.9, prefix: '', suffix: '/5', decimals: 1, label: 'Satisfaction' },
  { icon: '💰', end: 60, prefix: '-', suffix: '%', decimals: 0, label: 'Économies' },
];

const FEATURES = [
  { icon: '⚡', title: 'Réservation Instantanée', desc: 'Réservez en 30 secondes chrono', color: 'from-yellow-400 to-orange-500' },
  { icon: '💎', title: 'Espaces Premium', desc: 'WiFi ultra-rapide, café gratuit', color: 'from-blue-400 to-purple-500' },
  { icon: '🎓', title: 'Réductions Étudiants', desc: "Jusqu'à -60% pour les universitaires", color: 'from-pink-400 to-red-500' },
];

const PRICES = [
  { emoji: '🌅', label: 'Heures Creuses', discount: '-30%', time: '8h-11h' },
  { emoji: '🎓', label: 'Étudiants', discount: '-30%', time: '@univ-*.dz' },
  { emoji: '📆', label: 'Week-end', discount: '+20%', time: 'Sam-Dim' },
  { emoji: '🎉', label: 'Combiné', discount: '-60%', time: 'Max économies' },
];

const STYLES = `
  @keyframes fadeInUp {
    from { opacity: 0; transform: translateY(24px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes float {
    0%, 100% { transform: translateY(0px); }
    50% { transform: translateY(-18px); }
  }
  @keyframes gradientShift {
    0%, 100% { background-position: 0% 50%; }
    50% { background-position: 100% 50%; }
  }
  @keyframes modalIn {
    from { opacity: 0; transform: scale(0.95) translateY(12px); }
    to { opacity: 1; transform: scale(1) translateY(0); }
  }
  @keyframes shine {
    0% { transform: translateX(-100%); }
    100% { transform: translateX(100%); }
  }

  .reveal {
    opacity: 0;
    transform: translateY(32px);
    transition: opacity 0.7s ease-out, transform 0.7s ease-out;
  }
  .reveal-visible {
    opacity: 1;
    transform: translateY(0);
  }
  .hero-enter { animation: fadeInUp 0.9s ease-out both; }
  .hero-enter-delay-1 { animation: fadeInUp 0.9s ease-out 0.15s both; }
  .hero-enter-delay-2 { animation: fadeInUp 0.9s ease-out 0.3s both; }
  .hero-enter-delay-3 { animation: fadeInUp 0.9s ease-out 0.45s both; }
  .blob-1 { animation: float 9s ease-in-out infinite; }
  .blob-2 { animation: float 11s ease-in-out infinite reverse; }
  .blob-3 { animation: float 13s ease-in-out infinite; }
  .gradient-text {
    background-size: 200% 200%;
    animation: gradientShift 6s ease infinite;
  }
  .modal-enter { animation: modalIn 0.3s ease-out both; }
  .shine-effect::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(120deg, transparent, rgba(255,255,255,0.35), transparent);
    transform: translateX(-100%);
  }
  .shine-effect:hover::after {
    animation: shine 0.9s ease;
  }

  @media (prefers-reduced-motion: reduce) {
    .reveal, .hero-enter, .hero-enter-delay-1, .hero-enter-delay-2, .hero-enter-delay-3,
    .blob-1, .blob-2, .blob-3, .gradient-text, .modal-enter {
      animation: none !important;
      transition: none !important;
      opacity: 1 !important;
      transform: none !important;
    }
  }
`;

function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, visible };
}

function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const { ref, visible } = useReveal<HTMLDivElement>();
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`reveal ${visible ? 'reveal-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

function AnimatedNumber({ end, decimals = 0 }: { end: number; decimals?: number }) {
  const { ref, visible } = useReveal<HTMLSpanElement>();
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!visible) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setValue(end);
      return;
    }
    const duration = 1600;
    let start: number | null = null;
    let frame = 0;
    const step = (ts: number) => {
      if (start === null) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(end * eased);
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [visible, end]);

  return <span ref={ref}>{value.toFixed(decimals)}</span>;
}

export default function LandingPage({ onGetStarted, onLogin }: LandingPageProps) {
  const [showAbout, setShowAbout] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Barre de navigation qui change d'aspect au scroll
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Fermer le modal avec Échap + bloquer le scroll du fond
  useEffect(() => {
    if (!showAbout) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowAbout(false);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [showAbout]);

  const scrollToSection = (id: string) => {
    setMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openAbout = () => {
    setMenuOpen(false);
    setShowAbout(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-800 overflow-x-hidden">
      <style>{STYLES}</style>

      {/* Navbar */}
      <nav
        className={`fixed top-0 left-0 right-0 z-50 backdrop-blur-lg border-b transition-all duration-300 ${
          scrolled ? 'bg-black/40 border-white/10 shadow-lg' : 'bg-white/10 border-white/20'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <button
              onClick={() => scrollToSection('accueil')}
              className="flex items-center space-x-2 hover:scale-105 transition-transform"
            >
              <span className="text-3xl">🏢</span>
              <span className="text-2xl font-bold text-white">DZ-Cowork</span>
            </button>

            <div className="hidden md:flex items-center space-x-8">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.label}
                  onClick={() => scrollToSection(item.target)}
                  className="relative text-white hover:text-pink-200 transition-colors after:absolute after:left-0 after:-bottom-1 after:h-0.5 after:w-0 after:bg-pink-300 after:transition-all hover:after:w-full"
                >
                  {item.label}
                </button>
              ))}
              <button
                onClick={openAbout}
                className="relative text-white hover:text-pink-200 transition-colors after:absolute after:left-0 after:-bottom-1 after:h-0.5 after:w-0 after:bg-pink-300 after:transition-all hover:after:w-full"
              >
                À propos
              </button>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={onLogin}
                className="px-6 py-2 bg-white text-purple-900 font-semibold rounded-full hover:bg-pink-100 transition-all transform hover:scale-105 shadow-lg"
              >
                Connexion
              </button>
              <button
                onClick={() => setMenuOpen((o) => !o)}
                aria-label="Menu"
                aria-expanded={menuOpen}
                className="md:hidden text-white text-2xl p-2"
              >
                {menuOpen ? '✕' : '☰'}
              </button>
            </div>
          </div>
        </div>

        {/* Menu mobile */}
        <div
          className={`md:hidden overflow-hidden transition-all duration-300 ${
            menuOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
          }`}
        >
          <div className="flex flex-col px-6 pb-4 space-y-3">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.label}
                onClick={() => scrollToSection(item.target)}
                className="text-left text-white py-2 hover:text-pink-200"
              >
                {item.label}
              </button>
            ))}
            <button onClick={openAbout} className="text-left text-white py-2 hover:text-pink-200">
              À propos
            </button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section id="accueil" className="relative pt-32 pb-20 px-4 sm:px-6 lg:px-8 min-h-screen flex items-center">
        <div className="max-w-7xl mx-auto w-full">
          <div className="text-center">
            <div className="hero-enter inline-flex items-center px-4 py-2 bg-white/20 backdrop-blur-md rounded-full mb-8">
              <span className="text-yellow-300 mr-2">⭐</span>
              <span className="text-white text-sm font-medium">Plateforme N°1 en Algérie</span>
            </div>

            <h1 className="hero-enter-delay-1 text-5xl md:text-7xl font-black text-white mb-6 leading-tight">
              Votre Espace de Travail
              <br />
              <span className="gradient-text text-transparent bg-clip-text bg-gradient-to-r from-pink-400 via-yellow-300 to-pink-400">
                Idéal Vous Attend
              </span>
            </h1>

            <p className="hero-enter-delay-2 text-xl md:text-2xl text-purple-100 mb-12 max-w-3xl mx-auto">
              Réservez instantanément des salles de réunion, bureaux privés et espaces de coworking partout en Algérie
            </p>

            <div className="hero-enter-delay-3 flex flex-col sm:flex-row gap-4 justify-center mb-16">
              <button
                onClick={onGetStarted}
                className="shine-effect relative overflow-hidden px-8 py-4 bg-gradient-to-r from-pink-500 to-yellow-500 text-white text-lg font-bold rounded-full transform hover:scale-105 transition-all shadow-2xl"
              >
                🚀 Commencer Gratuitement
              </button>
              <button
                onClick={openAbout}
                className="px-8 py-4 bg-white/20 backdrop-blur-md text-white text-lg font-semibold rounded-full border-2 border-white/40 hover:bg-white/30 transition-all transform hover:scale-105"
              >
                📖 En savoir plus
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto">
              {STATS.map((stat, i) => (
                <Reveal key={stat.label} delay={i * 120}>
                  <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 hover:bg-white/20 hover:-translate-y-1 transition-all">
                    <div className="text-4xl mb-2">{stat.icon}</div>
                    <div className="text-3xl font-bold text-white mb-1">
                      {stat.prefix}
                      <AnimatedNumber end={stat.end} decimals={stat.decimals} />
                      {stat.suffix}
                    </div>
                    <div className="text-purple-200 text-sm">{stat.label}</div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>

        {/* Formes flottantes */}
        <div className="blob-1 absolute top-40 left-10 w-72 h-72 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 pointer-events-none" />
        <div className="blob-2 absolute top-60 right-10 w-96 h-96 bg-yellow-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 pointer-events-none" />
        <div className="blob-3 absolute bottom-20 left-1/2 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 pointer-events-none" />
      </section>

      {/* Services */}
      <section id="services" className="py-20 px-4 sm:px-6 lg:px-8 bg-white/5 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto">
          <Reveal className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-black text-white mb-4">Pourquoi Nous Choisir ?</h2>
            <p className="text-xl text-purple-200">Une expérience unique et moderne</p>
          </Reveal>

          <div className="grid md:grid-cols-3 gap-8">
            {FEATURES.map((feature, i) => (
              <Reveal key={feature.title} delay={i * 150}>
                <div className="group relative h-full bg-white/10 backdrop-blur-md rounded-3xl p-8 border border-white/20 hover:bg-white/20 transition-all duration-300 transform hover:-translate-y-2 hover:shadow-2xl overflow-hidden">
                  <div
                    className={`text-6xl mb-4 bg-gradient-to-r ${feature.color} bg-clip-text text-transparent group-hover:scale-110 transition-transform duration-300 inline-block`}
                  >
                    {feature.icon}
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-3">{feature.title}</h3>
                  <p className="text-purple-200">{feature.desc}</p>
                  <div
                    className={`absolute inset-0 bg-gradient-to-r ${feature.color} opacity-0 group-hover:opacity-10 rounded-3xl transition-opacity duration-300`}
                  />
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Tarifs */}
      <section id="tarifs" className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <Reveal className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-black text-white mb-4">Tarification Simple</h2>
            <p className="text-xl text-purple-200">Des prix adaptés à tous</p>
          </Reveal>

          <div className="grid md:grid-cols-4 gap-6">
            {PRICES.map((price, i) => (
              <Reveal key={price.label} delay={i * 100}>
                <div className="h-full bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 hover:scale-105 transition-transform duration-300">
                  <div className="text-5xl mb-3">{price.emoji}</div>
                  <div className="text-sm text-purple-200 mb-2">{price.label}</div>
                  <div
                    className={`text-3xl font-bold mb-2 ${
                      price.discount.includes('-')
                        ? 'text-green-400'
                        : price.discount.includes('+')
                        ? 'text-orange-400'
                        : 'text-pink-400'
                    }`}
                  >
                    {price.discount}
                  </div>
                  <div className="text-xs text-purple-300">{price.time}</div>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal delay={200} className="mt-12">
            <div className="bg-gradient-to-r from-green-500/20 to-blue-500/20 backdrop-blur-md rounded-3xl p-8 border border-white/20">
              <div className="text-center">
                <div className="text-4xl mb-4 animate-bounce">💡</div>
                <h3 className="text-2xl font-bold text-white mb-2">Exemple de Calcul</h3>
                <p className="text-purple-200 text-lg">
                  Salle 2h à 1500 DZD/h = 3000 DZD
                  <br />
                  <span className="text-green-400 font-bold">Avec réductions : 1200 DZD (60% d'économie !)</span>
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* CTA final */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <Reveal className="max-w-4xl mx-auto text-center">
          <div className="bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 rounded-3xl p-12 shadow-2xl hover:shadow-pink-500/40 transition-shadow duration-500">
            <h2 className="text-4xl md:text-5xl font-black text-white mb-6">Prêt à Démarrer ?</h2>
            <p className="text-xl text-white/90 mb-8">Rejoignez des centaines d'entrepreneurs et étudiants</p>
            <button
              onClick={onGetStarted}
              className="px-10 py-5 bg-white text-purple-900 text-xl font-bold rounded-full hover:bg-yellow-300 transition-all transform hover:scale-110 shadow-2xl"
            >
              🎯 Réserver Maintenant
            </button>
          </div>
        </Reveal>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 sm:px-6 lg:px-8 bg-black/30 backdrop-blur-md border-t border-white/10">
        <div className="max-w-7xl mx-auto text-center">
          <div className="text-3xl mb-4">🏢</div>
          <h3 className="text-2xl font-bold text-white mb-2">DZ-Cowork</h3>
          <p className="text-purple-300 mb-6">La révolution des espaces de travail en Algérie</p>
          <div className="flex justify-center space-x-6 mb-6">
            {SOCIAL_LINKS.map((s) => (
              <a
                key={s.label}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white hover:text-pink-300 hover:-translate-y-0.5 transition-all"
              >
                {s.label}
              </a>
            ))}
          </div>
          <div className="text-sm text-purple-400">
            © 2026 DZ-Cowork | Projet ESTIN
            <br />
            👥 GUENOUN MASTIGAS • YACINE Boudrissa • KIHAL WAIL
          </div>
        </div>
      </footer>

      {/* Modal À propos */}
      {showAbout && (
        <div
          onClick={(e) => e.target === e.currentTarget && setShowAbout(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="about-title"
          className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[60] p-4"
        >
          <div className="modal-enter bg-gradient-to-br from-purple-900 to-indigo-900 rounded-3xl max-w-2xl w-full p-8 shadow-2xl border border-white/20 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-6">
              <h2 id="about-title" className="text-3xl font-bold text-white">
                À Propos de DZ-Cowork
              </h2>
              <button
                onClick={() => setShowAbout(false)}
                aria-label="Fermer"
                className="text-white hover:text-pink-300 hover:rotate-90 transition-all duration-300 text-2xl"
              >
                ✕
              </button>
            </div>

            <div className="space-y-6 text-purple-100">
              <div>
                <h3 className="text-xl font-bold text-white mb-2 flex items-center">
                  <span className="mr-2">🎯</span> Notre Mission
                </h3>
                <p>
                  DZ-Cowork révolutionne l'accès aux espaces de travail en Algérie. Nous offrons une plateforme moderne et
                  intuitive pour réserver instantanément des salles de réunion, bureaux privés et espaces de coworking.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-bold text-white mb-2 flex items-center">
                  <span className="mr-2">💡</span> Innovation
                </h3>
                <p>
                  Première plateforme algérienne à proposer une tarification dynamique intelligente avec jusqu'à 60% de
                  réduction pour les étudiants et heures creuses.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-bold text-white mb-2 flex items-center">
                  <span className="mr-2">🏆</span> Nos Valeurs
                </h3>
                <ul className="list-disc list-inside space-y-2">
                  <li>Accessibilité pour tous</li>
                  <li>Transparence des prix</li>
                  <li>Innovation technologique</li>
                  <li>Service client d'excellence</li>
                </ul>
              </div>

              <div>
                <h3 className="text-xl font-bold text-white mb-2 flex items-center">
                  <span className="mr-2">👥</span> L'Équipe
                </h3>
                <p className="mb-3">Projet développé par des étudiants de l'ESTIN :</p>
                <div className="bg-white/10 rounded-xl p-4 space-y-2">
                  {['GUENOUN MASTIGAS', 'YACINE Boudrissa', 'KIHAL WAIL'].map((name) => (
                    <div key={name} className="flex items-center">
                      <span className="text-pink-400 mr-2">👨‍💻</span>
                      <span>{name}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xl font-bold text-white mb-2 flex items-center">
                  <span className="mr-2">🛠️</span> Technologies
                </h3>
                <div className="flex flex-wrap gap-2">
                  {['React', 'TypeScript', 'FastAPI', 'PostgreSQL', 'Tailwind CSS'].map((tech) => (
                    <span key={tech} className="px-3 py-1 bg-white/20 rounded-full text-sm hover:bg-white/30 transition-colors">
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowAbout(false)}
              className="mt-8 w-full px-6 py-3 bg-gradient-to-r from-pink-500 to-purple-500 text-white font-bold rounded-full hover:from-pink-600 hover:to-purple-600 transition-all"
            >
              Fermer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}