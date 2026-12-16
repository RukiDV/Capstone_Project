import type { ReactNode } from "react";
import "./GameCabinet.css";

type GameCabinetProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
};

export function GameCabinet({ title, subtitle, children }: GameCabinetProps) {
  return (
    <article className="cabinet">
      <h2>{title}</h2>
      <p className="cabinet-subtitle">{subtitle}</p>
      <div className="cabinet-actions">{children}</div>
    </article>
  );
}
