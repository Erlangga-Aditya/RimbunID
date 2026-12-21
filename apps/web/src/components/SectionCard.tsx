import type { ReactNode } from "react";
import { cleanupText } from "@/domain/health";

interface Props {
  title: string;
  content: string;
  icon?: ReactNode;
}

/** Kartu section hasil analisis (Ringkasan, Penyakit, Penyebab, dsb.). */
export function SectionCard({ title, content, icon }: Props) {
  return (
    <section className="card section">
      <div className="section__head">
        {icon ? <span className="section__icon">{icon}</span> : null}
        <h3 className="section__title">{title}</h3>
      </div>
      <p className="section__content">{cleanupText(content)}</p>
    </section>
  );
}
