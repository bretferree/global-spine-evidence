import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1>Page not found</h1>
      <p>We could not find that page. If you were looking for a surgeon, try the search on the home page.</p>
      <p>
        <Link className="btn" href="/">
          Go to Find a Surgeon
        </Link>
      </p>
    </>
  );
}
