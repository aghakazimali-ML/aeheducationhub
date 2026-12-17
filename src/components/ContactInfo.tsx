import { SITE } from "@/content/site";
import { Icon, SocialIcon } from "./icons";
import { Socials } from "./Socials";

export function ContactInfo() {
  return (
    <div className="card">
      <h3>Get in Touch</h3>
      <p>Have questions? We&apos;re here to help! Ask us about courses, fees or class timings.</p>
      <a className="contact-item" href={`tel:${SITE.tel}`}><span className="icon"><Icon name="phone" /></span><div><b>Phone</b><span>{SITE.phone}</span></div></a>
      <a className="contact-item" href={SITE.social.whatsapp} target="_blank" rel="noopener noreferrer"><span className="icon"><SocialIcon network="whatsapp" /></span><div><b>WhatsApp</b><span>Chat with us on {SITE.phone}</span></div></a>
      <a className="contact-item" href={`mailto:${SITE.email}`}><span className="icon"><Icon name="mail" /></span><div><b>Email</b><span>{SITE.email}</span></div></a>
      <a className="contact-item" href={SITE.social.instagram} target="_blank" rel="noopener noreferrer"><span className="icon"><SocialIcon network="instagram" /></span><div><b>Instagram</b><span>{SITE.instagramHandle}</span></div></a>
      <p className="script" style={{ fontSize: "1.3rem", margin: "18px 0 4px" }}>{SITE.motto}</p>
      <Socials />
    </div>
  );
}
