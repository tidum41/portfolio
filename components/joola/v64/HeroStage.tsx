import Image from "next/image";
import FigureZoom from "@/components/joola/v68/FigureZoom";
import "./hero-stage.css";

const ALT =
  "JOOLA wholesale portal: the Import order form review with details Autofilled from import and a banner reading Scorpeus Pro V is 3,600. You usually order 36, with Use 36 and Keep 3,600; and the rep decision panel for Big 5 Sporting Goods, over the limit by $7,800.00.";

const V = "/images/joola/v69/";
/* t484: the import layer is recaptured from the current prototype data (no SKU error); the panel layer is unchanged. */
const V_IMPORT = "/images/joola/v73/";

/* The stage's width in the 1440 column. The lightbox lays it out here and scales it as one picture. */
const STAGE_W = 910;

/* Static HTML hero: two screens as .jf-ui cards on the figure ground. Theme comes from tokens.
   t462u: the same 16:10 desktop composition at every width; tap or click opens it enlarged. */
export default function HeroStage() {
  return (
    <FigureZoom width={STAGE_W} name="Two portal screens" fluid pad={0}>
      <figure className="jh-stage" role="img" aria-label={ALT}>
        <div className="jf-ui jh-c jh-import">
          <Image
            src={`${V_IMPORT}hero-import-3x.webp`}
            width={2274}
            height={1980}
            alt=""
            priority
            quality={92}
            sizes="(max-width: 767px) 60vw, 540px"
          />
        </div>
        <div className="jf-ui jh-c jh-rep">
          <Image
            src="/images/joola/v80/hero-panel-big5-3x.webp"
            width={1332}
            height={1832}
            alt=""
            loading="eager"
            quality={90}
            sizes="(max-width: 767px) 30vw, 270px"
          />
        </div>
      </figure>
    </FigureZoom>
  );
}
