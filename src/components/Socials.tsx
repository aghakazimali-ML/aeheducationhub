import { SITE, type SocialNetwork } from "@/content/site";
import { SocialIcon } from "./icons";

const LABEL: Record<SocialNetwork, string> = { instagram: "Instagram", facebook: "Facebook", whatsapp: "WhatsApp" };

export function Socials({ style }: { style?: React.CSSProperties }) {
  return (
    <div className="socials" style={style}>
      {(Object.entries(SITE.social) as [SocialNetwork, string][]).filter(([, url]) => url).map(([k, url]) => (
        <a key={k} href={url} target="_blank" rel="noopener noreferrer" aria-label={`AEH Education Hub on ${LABEL[k]}`} title={LABEL[k]}>
          <SocialIcon network={k} />
        </a>
      ))}
    </div>
  );
}

export function WhatsAppFloat() {
  return (
    <a className="wa-float" href={`${SITE.social.whatsapp}?text=${encodeURIComponent("Hello AEH Education Hub, I would like to know more about your courses.")}`} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp">
      <SocialIcon network="whatsapp" />
      <span className="tip">Chat on WhatsApp</span>
    </a>
  );
}
