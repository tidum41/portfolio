import FigureZoom from "@/components/joola/v68/FigureZoom";
import "./hero-stage.css";

const ALT =
  "JOOLA wholesale portal for Maya Collins at Dick's Sporting Goods: the New order page; the Import order form review with details Autofilled from import and a banner reading Scorpeus Pro V is 3,600. You usually order 36, with Use 36 and Keep 3,600; the Review fields tagged Autofilled from import with orders@dickssportinggoods.com; and the rep decision panel for Sports Basement, over the limit by $7,800.00.";

const V = "/images/joola/v67/";
const V65 = "/images/joola/v65/";

/* The stage's width in the 1440 column. The lightbox lays it out here and scales it as one picture. */
const STAGE_W = 910;

/* Static HTML hero: four screens as .jf-ui cards on the figure ground. Theme comes from tokens.
   t462u: the same 16:10 desktop composition at every width; tap or click opens it enlarged. */
export default function HeroStage() {
  return (
    <FigureZoom width={STAGE_W} name="Four portal screens" fluid pad={0}>
      <figure className="jh-stage" role="img" aria-label={ALT}>
        <div className="jf-ui jh-c jh-portal">
          <img src={`${V}hero-portal.webp`} width={2400} height={1846} alt="" decoding="async" />
        </div>
        <div className="jf-ui jh-c jh-import">
          <img src={`${V65}imp-final-3x.webp`} width={2280} height={2208} alt="" decoding="async" fetchPriority="high" loading="eager" />
        </div>
        <div className="jf-ui jh-c jh-autofill">
          <img src={`${V65}af-final-d-3x.webp`} width={2442} height={1044} alt="" decoding="async" />
        </div>
        <div className="jf-ui jh-c jh-rep">
          <img src={`${V65}panel-3x.webp`} width={1332} height={1832} alt="" decoding="async" />
        </div>
      </figure>
    </FigureZoom>
  );
}
