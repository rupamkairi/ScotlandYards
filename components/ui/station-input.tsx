// components/ui/station-input.tsx
import React, { useState } from "react";
import { Input, InputProps } from "./input";

export interface StationInputProps extends Omit<InputProps, "keyboardType" | "placeholder"> {
  value: string;
  onChangeText: (text: string) => void;
  onValidChange?: (isValid: boolean, value: string) => void;
  customPlaceholder?: string;
}

export function StationInput({
  value,
  onChangeText,
  onValidChange,
  customPlaceholder,
  ...props
}: StationInputProps) {
  const [error, setError] = useState<string | null>(null);

  const handleChangeText = (text: string) => {
    onChangeText(text);
    
    // Validate station number
    if (text.trim() === "") {
      setError(null);
      onValidChange?.(false, text);
      return;
    }
    
    const stationNum = parseInt(text);
    if (isNaN(stationNum) || stationNum < 1 || stationNum > 199) {
      setError("Station must be between 1-199");
      onValidChange?.(false, text);
    } else {
      setError(null);
      onValidChange?.(true, text);
    }
  };

  return (
    <Input
      label={props.label || "Station Number"}
      placeholder={customPlaceholder || "Enter station (1-199)"}
      keyboardType="number-pad"
      value={value}
      onChangeText={handleChangeText}
      error={error || props.error}
      {...props}
    />
  );
}