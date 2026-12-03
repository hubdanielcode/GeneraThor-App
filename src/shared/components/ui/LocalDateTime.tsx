"use client";

import { useEffect, useState } from "react";

/* - Data e hora no fuso local - */

const formatDateTime = (isoDate: string, timeZone?: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "medium",
    ...(timeZone ? { timeZone } : {}),
  }).format(new Date(isoDate));

const LocalDateTime = ({ isoDate }: { isoDate: string }) => {
  // Inicializa em America/Sao_Paulo no SSR (evitando UTC da Vercel e mismatch de hidratação) e depois ajusta para o fuso real do navegador.

  const [formattedDate, setFormattedDate] = useState(() => formatDateTime(isoDate, "America/Sao_Paulo"));

  useEffect(() => {
    setFormattedDate(formatDateTime(isoDate));
  }, [isoDate]);

  return <time dateTime={isoDate}>{formattedDate}</time>;
};

export { LocalDateTime };
