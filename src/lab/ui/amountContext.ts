import { createContext, useContext } from "react";

export const AmountCtx = createContext<{ hidden: boolean; toggle: () => void }>({ hidden: false, toggle: () => {} });

export const useAmountVisibility = () => useContext(AmountCtx);
