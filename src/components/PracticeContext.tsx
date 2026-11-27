"use client";

import React, { createContext, useContext, useState } from "react";
import { PracticeFilter } from "@/lib/types";

interface PracticeContextValue {
  practice: PracticeFilter;
  setPractice: (p: PracticeFilter) => void;
}

const PracticeContext = createContext<PracticeContextValue>({
  practice: "all",
  setPractice: () => {},
});

export function PracticeProvider({ children }: { children: React.ReactNode }) {
  const [practice, setPractice] = useState<PracticeFilter>("all");
  return (
    <PracticeContext.Provider value={{ practice, setPractice }}>
      {children}
    </PracticeContext.Provider>
  );
}

export function usePractice() {
  return useContext(PracticeContext);
}
