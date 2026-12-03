import Image from "next/image";
import Link from "next/link";

/* - Marca do produto - */

const Wordmark = ({ className = "" }: { className?: string }) => (
  <Link
    href="/"
    className={`inline-flex items-center gap-2.5 font-display text-lg font-semibold tracking-tight ${className}`}
  >
    <Image
      src="/logo.png"
      alt="GeneraThor Logo"
      width={28}
      height={28}
      className="rounded-lg"
      priority
      unoptimized
    />
    <span>GeneraThor</span>
  </Link>
);

export { Wordmark };
