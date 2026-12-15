import { createContext, useContext } from 'react';
import type { PrototypeData } from './types';
import type { DemoAction } from './store';
export const StoreContext=createContext<{data:PrototypeData;dispatch:(action:DemoAction)=>void;persisted:boolean}|null>(null);
export function useDemo(){const ctx=useContext(StoreContext);if(!ctx)throw new Error('Se necesita el proveedor local.');return ctx;}
