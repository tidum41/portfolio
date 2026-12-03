import "./hero-stage.css";

const ALT =
  "JOOLA wholesale portal, New order page softened behind the Import order form review for Dick's Sporting Goods: details Autofilled from import, and a banner reading Scorpeus Pro V is 3,600. You usually order 36, with Use 36 and Keep 3,600.";

const P = "/images/joola/v64/";

/* Plain img layers on purpose: static webp, no optimizer, CSS-only settle. */
export default function HeroStage() {
  return (
    <figure className="jh-stage" role="img" aria-label={ALT}>
      <img className="jh-bg jh-d" src={`${P}hero-bg-d.webp`} width={2560} height={1600} alt="" aria-hidden="true" decoding="async" />
      <img className="jh-bg jh-m" src={`${P}hero-bg-m.webp`} width={1170} height={2532} alt="" aria-hidden="true" decoding="async" />
      <span className="jh-veil" aria-hidden="true" />
      <img className="jh-fg jh-d" src={`${P}hero-fg-d.webp`} width={2280} height={2205} alt="" aria-hidden="true" decoding="async" fetchPriority="high" loading="eager" />
      <img className="jh-fg jh-m" src={`${P}hero-fg-m.webp`} width={996} height={1618} alt="" aria-hidden="true" decoding="async" loading="eager" />
    </figure>
  );
}
