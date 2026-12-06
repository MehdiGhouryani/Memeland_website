import Image from "next/image";
import { useId, type ReactNode } from "react";

type BrandEmptyStateProps = {
  eyebrow?: string;
  title?: string;
  description: string;
  action?: ReactNode;
  className?: string;
};

export function BrandEmptyState({
  eyebrow,
  title,
  description,
  action,
  className = "",
}: BrandEmptyStateProps) {
  const titleId = useId();
  const descriptionId = useId();
  const classes = ["brand-empty-state", className].filter(Boolean).join(" ");

  return (
    <section className={classes} aria-labelledby={title ? titleId : descriptionId}>
      <div className="brand-empty-state__copy">
        {eyebrow ? <p className="brand-empty-state__eyebrow eyebrow">{eyebrow}</p> : null}
        {title ? <h2 className="brand-empty-state__title" id={titleId}>{title}</h2> : null}
        <p className="brand-empty-state__description" id={title ? undefined : descriptionId}>
          {description}
        </p>
        {action ? <div className="brand-empty-state__action">{action}</div> : null}
      </div>
      <Image src="/brand/memeland-frog-mascot.svg" alt="" width={112} height={118} className="brand-empty-state__mascot" />
    </section>
  );
}
