import { createContext, useContext, useState, useRef, useEffect } from 'react';
const ToastContext=createContext(()=>{});
export const useToast=()=>useContext(ToastContext);
export default function ToastProvider({children}) {
  const [messages,setMessages]=useState([]);
  const timers=useRef(new Map());
  const nextId=useRef(0);
  const dismiss=id=>{clearTimeout(timers.current.get(id));timers.current.delete(id);setMessages(old=>old.filter(m=>m.id!==id));};
  const notify=(message,type='success')=>{const id=++nextId.current;setMessages(old=>[...old.slice(-4),{id,message,type}]);timers.current.set(id,setTimeout(()=>dismiss(id),6000));};
  useEffect(()=>()=>{for(const timer of timers.current.values())clearTimeout(timer);},[]);
  return <ToastContext.Provider value={notify}>{children}<div className="toast-stack" aria-live="polite">{messages.map(m=><div key={m.id} className={'toast-message toast-'+m.type} role={m.type==='error'?'alert':'status'}><span>{m.message}</span><button aria-label="Dismiss notification" onClick={()=>dismiss(m.id)}>×</button></div>)}</div></ToastContext.Provider>;
}
