"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
// Ajuste o caminho para onde o inputClassName está definido no seu projeto.
import { inputClassName } from "@/shared/components";

type SelectOption = { value: string; label: string };

type SelectProps = {
  label: string;
  name: string;
  options: SelectOption[];
  defaultValue?: string;
};

/* - Select customizado: gatilho (button) + lista (ul/li) e um input hidden para o <form> enviar o valor - */

const Select = ({ label, name, options, defaultValue }: SelectProps) => {
  const labelId = useId();
  const listId = useId();
  const containerReference = useRef<HTMLDivElement>(null);

  const initialIndex = Math.max(
    0,
    options.findIndex((option) => option.value === defaultValue),
  );

  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(initialIndex);
  const [activeIndex, setActiveIndex] = useState(initialIndex);

  // Fecha a lista ao clicar fora do componente.

  useEffect(() => {
    if (!isOpen) return;

    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!containerReference.current?.contains(event.target as Node)) setIsOpen(false);
    };

    document.addEventListener("mousedown", closeOnOutsideClick);

    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [isOpen]);

  const openList = () => {
    setActiveIndex(selectedIndex);
    setIsOpen(true);
  };

  const chooseOption = (index: number) => {
    setSelectedIndex(index);
    setIsOpen(false);
  };

  // Teclado: setas, Home/End, Enter/Espaço para escolher, Esc/Tab para fechar.

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (isOpen) setActiveIndex((index) => Math.min(index + 1, options.length - 1));
        else openList();
        break;
      case "ArrowUp":
        event.preventDefault();
        if (isOpen) setActiveIndex((index) => Math.max(index - 1, 0));
        else openList();
        break;
      case "Home":
        if (isOpen) {
          event.preventDefault();
          setActiveIndex(0);
        }
        break;
      case "End":
        if (isOpen) {
          event.preventDefault();
          setActiveIndex(options.length - 1);
        }
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        if (isOpen) chooseOption(activeIndex);
        else openList();
        break;
      case "Escape":
      case "Tab":
        setIsOpen(false);
        break;
    }
  };

  return (
    <div
      ref={containerReference}
      className="flex flex-col gap-3"
    >
      <span
        id={labelId}
        className="text-sm font-medium"
      >
        {label}
      </span>

      <div className="relative">
        <input
          type="hidden"
          name={name}
          value={options[selectedIndex].value}
        />

        <button
          type="button"
          className={`${inputClassName} select-trigger`}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-labelledby={labelId}
          aria-activedescendant={isOpen ? `${listId}-${activeIndex}` : undefined}
          onClick={() => (isOpen ? setIsOpen(false) : openList())}
          onKeyDown={handleKeyDown}
        >
          <span>{options[selectedIndex].label}</span>

          <svg
            className="select-chevron"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 7.5l5 5 5-5" />
          </svg>
        </button>

        {isOpen && (
          <ul
            id={listId}
            role="listbox"
            aria-labelledby={labelId}
            className="select-menu"
          >
            {options.map((option, index) => (
              <li
                key={option.value}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === selectedIndex}
                data-active={index === activeIndex}
                className="select-option"
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => chooseOption(index)}
              >
                {option.label}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export { Select };
