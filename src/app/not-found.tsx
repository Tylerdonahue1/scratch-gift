import Link from "next/link";

export default function Missing() {
  return (
    <main className="app dark">
      <div className="screen">
        <div className="grow">
          <p className="wordmark">scratch·gift</p>
          <h1>That link is closed.</h1>
          <p className="lede">If someone sent you a scratch, ask them to send it again.</p>
        </div>
        <div className="dock">
          <Link className="btn btn-block" href="/">
            Make one
          </Link>
        </div>
      </div>
    </main>
  );
}
