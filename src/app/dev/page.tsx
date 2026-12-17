import { notFound } from "next/navigation";
import Link from "next/link";

export default function DevGallery() {
  if (process.env.NODE_ENV === "production") notFound();
  const links = ["/", "/send/amount", "/send/who", "/send/cart", "/send/quick", "/send/extras", "/send/pick", "/send/when"];
  return (
    <main className="app paper">
      <div className="screen">
        <h1>Gallery</h1>
        <div className="stack">
          {links.map((href) => (
            <Link key={href} href={href}>
              {href}
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
