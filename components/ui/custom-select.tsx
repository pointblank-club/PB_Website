"use client";

import React, { useState, useRef, useEffect, forwardRef, useId } from "react";
import { ChevronDownIcon } from "lucide-react";

interface Option {
  value: string;
  label: string;
}

interface CustomSelectProps {
  options: Option[];
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  name?: string;
  className?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  /** Id of the visible label, so screen readers announce the field's name. */
  labelledBy?: string;
}

const CustomSelect = forwardRef<HTMLInputElement, CustomSelectProps>(
  (
    {
      options,
      value = "",
      onChange,
      placeholder = "Select an option",
      name,
      className = "",
      error,
      required = false,
      disabled = false,
      labelledBy,
      ...props
    },
    ref
  ) => {
    const [isOpen, setIsOpen] = useState(false);
    const [highlightedIndex, setHighlightedIndex] = useState(-1);
    const selectRef = useRef<HTMLDivElement>(null);
    const reactId = useId();
    const dropdownId = `dropdown-${reactId}`;

    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (
          selectRef.current &&
          !selectRef.current.contains(event.target as Node)
        ) {
          setIsOpen(false);
          setHighlightedIndex(-1);
        }
      };

      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
      if (!isOpen) {
        setHighlightedIndex(-1);
      }
    }, [isOpen]);

    const handleKeyDown = (event: React.KeyboardEvent) => {
      if (disabled) return;

      switch (event.key) {
        case "Enter":
        case " ":
          event.preventDefault();
          if (highlightedIndex >= 0 && onChange) {
            onChange(options[highlightedIndex].value);
            setIsOpen(false);
          } else {
            setIsOpen(!isOpen);
          }
          break;
        case "ArrowDown":
          event.preventDefault();
          if (!isOpen) {
            setIsOpen(true);
          } else {
            setHighlightedIndex((prev) =>
              prev < options.length - 1 ? prev + 1 : 0
            );
          }
          break;
        case "ArrowUp":
          event.preventDefault();
          if (!isOpen) {
            setIsOpen(true);
          } else {
            setHighlightedIndex((prev) =>
              prev > 0 ? prev - 1 : options.length - 1
            );
          }
          break;
        case "Escape":
          setIsOpen(false);
          setHighlightedIndex(-1);
          break;
      }
    };

    const selectedOption = options.find((option) => option.value === value);

    const handleOptionClick = (optionValue: string) => {
      if (disabled) return;
      onChange?.(optionValue);
      setIsOpen(false);
    };

    return (
      <div className={`relative ${className}`} ref={selectRef}>
        <input
          ref={ref}
          type="hidden"
          name={name}
          value={value}
          required={required}
          {...props}
        />

        <div
          className={`field flex cursor-pointer items-center justify-between ${
            error ? "border-danger" : ""
          } ${isOpen ? "border-fg" : ""} ${
            disabled ? "cursor-not-allowed opacity-50" : ""
          }`}
          onClick={() => !disabled && setIsOpen(!isOpen)}
          onKeyDown={handleKeyDown}
          tabIndex={disabled ? -1 : 0}
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={dropdownId}
          aria-haspopup="listbox"
          aria-labelledby={labelledBy}
          aria-disabled={disabled}
        >
          <span className={selectedOption ? "" : "text-fg-muted"}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <ChevronDownIcon
            className={`size-5 text-fg-muted ${isOpen ? "rotate-180" : ""}`}
          />
        </div>

        {isOpen && !disabled && (
            <div
              id={dropdownId}
              className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-xs border border-fg bg-surface"
              role="listbox"
            >
              {options.map((option, index) => (
                <div
                  key={option.value}
                  className={`cursor-pointer px-3.5 py-2.5 ${
                    index === highlightedIndex ? "bg-page-sunk" : ""
                  } ${value === option.value ? "font-medium" : ""}`}
                  onClick={() => handleOptionClick(option.value)}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  role="option"
                  aria-selected={value === option.value}
                >
                  {option.label}
                </div>
              ))}
            </div>
        )}

        {error && <p className="mt-1 text-sm text-danger">{error}</p>}
      </div>
    );
  }
);

CustomSelect.displayName = "CustomSelect";

export default CustomSelect;
