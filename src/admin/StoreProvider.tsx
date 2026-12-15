import { useEffect, useReducer, useState, type ReactNode } from 'react';
import { fixture } from './demo';
import { reduceDemo, STORAGE_KEY, validSnapshot } from './store';
import { StoreContext } from './storeContext';
import type { Scenario } from './types';
export function StoreProvider({scenario,children}:{scenario:Scenario;children:ReactNode}){
 const [data,dispatch]=useReducer(reduceDemo,scenario,(mode)=>{
   if(mode==='demo')try{const stored:unknown=JSON.parse(localStorage.getItem(STORAGE_KEY)??'null');if(validSnapshot(stored))return stored;}catch{/* local storage is optional */}
   return fixture(mode);
 });
 const [persisted,setPersisted]=useState(true);
 useEffect(()=>{if(scenario!=='demo')return;try{localStorage.setItem(STORAGE_KEY,JSON.stringify(data));setPersisted(true);}catch{setPersisted(false);}},[data,scenario]);
 return <StoreContext.Provider value={{data,dispatch,persisted}}>{children}</StoreContext.Provider>;
}
