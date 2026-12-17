import Link from "next/link";

export default function NotFound() {
  return (
    <section className="page-banner" style={{ textAlign: "center", padding: "100px 0" }}>
      <div className="container">
        <span className="script" style={{ fontSize: "1.6rem" }}>Oops</span>
        <h1>Page not found</h1>
        <p style={{ margin: "0 auto" }}>The page you are looking for does not exist or has moved.</p>
        <div className="btn-row" style={{ justifyContent: "center", marginTop: 24 }}>
          <Link className="btn btn-primary" href="/">Back to home</Link>
          <Link className="btn btn-outline" href="/courses">Browse all courses</Link>
        </div>
      </div>
    </section>
  );
}
