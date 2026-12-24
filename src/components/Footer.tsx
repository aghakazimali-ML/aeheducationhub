import Image from "next/image";
import Link from "next/link";
import { CATEGORIES } from "@/lib/courses";
import { SITE } from "@/content/site";
import { Icon, SocialIcon } from "./icons";
import { Socials } from "./Socials";
import { Year } from "./Year";

const LINKS: [string, string][] = [
  ["Home", "/"], ["Courses", "/courses"], ["Workshops", "/workshops"], ["About", "/about"], ["Our Directors", "/directors"],
  ["Teachers", "/teachers"], ["Testimonials", "/testimonials"], ["FAQs", "/faqs"], ["Terms", "/terms"], ["Privacy", "/privacy"],
];

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link className="brand" href="/" aria-label="AEH Education Hub home">
              <Image src="/logo.jpg" alt="" width={44} height={44} />
              <span>AEH<small>EDUCATION HUB</small></span>
            </Link>
            <p className="tag">{SITE.tagline}</p>
            <p>An online learning platform making quality education accessible, engaging and meaningful for every learner.</p>
            <Socials />
          </div>
          <div>
            <h4>Courses</h4>
            <ul>{CATEGORIES.map((c) => <li key={c.id}><Link href={c.href}>{c.name}</Link></li>)}</ul>
          </div>
          <div>
            <h4>Explore</h4>
            <ul>{LINKS.map(([l, h]) => <li key={h}><Link href={h}>{l}</Link></li>)}</ul>
          </div>
          <div>
            <h4>Get in Touch</h4>
            <ul>
              <li><a className="contact-item" href={`tel:${SITE.tel}`}><span className="icon"><Icon name="phone" /></span><span>{SITE.phone}</span></a></li>
              <li><a className="contact-item" href={`mailto:${SITE.email}`}><span className="icon"><Icon name="mail" /></span><span>{SITE.email}</span></a></li>
              <li><a className="contact-item" href={SITE.social.instagram} target="_blank" rel="noopener noreferrer"><span className="icon"><SocialIcon network="instagram" /></span><span>{SITE.instagramHandle}</span></a></li>
            </ul>
            <p style={{ marginTop: 14 }}>
              <Link href="/student-login">Student Portal</Link> · <Link href="/parent-login">Parent Portal</Link> · <Link href="/teacher-login">Teacher Portal</Link>
            </p>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© <Year /> AEH Education Hub. All rights reserved.</span>
          <span className="script">{SITE.motto}</span>
          <span>Learn • Grow • Achieve.</span>
        </div>
      </div>
    </footer>
  );
}
