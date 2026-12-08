import Image from "next/image";

export function BrandMark({ className = "" }: { className?: string }) {
  const classes = ["brand-mark", className].filter(Boolean).join(" ");

  return (
    <span aria-hidden="true" className={classes}>
      <Image src="/brand/memeland-emblem.webp" width={36} height={36} alt="" />
    </span>
  );
}


export function BrandWordmark() {
  return (
    <span className="brand-wordmark" dir="ltr" lang="en" aria-label="MemeLand">
      <span>Meme</span><span className="brand-wordmark__accent">Land</span>
    </span>
  );
}
