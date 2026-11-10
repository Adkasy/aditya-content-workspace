import {useEffect,useRef} from 'react';
import {X} from 'lucide-react';
export default function Modal({title,subtitle,children,onClose,wide=false}) {
  const ref=useRef(null);
  useEffect(()=>{const d=ref.current;d.showModal();const before=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{d.close();document.body.style.overflow=before;};},[]);
  return <dialog ref={ref} aria-labelledby="modal-title" onCancel={e=>{e.preventDefault();onClose();}} className={`modal ${wide?'wide':''}`}><header className="modal-head"><div><p className="eyebrow">{subtitle}</p><h2 id="modal-title">{title}</h2></div><button className="icon-btn" aria-label="Tutup modal" onClick={onClose}><X size={20}/></button></header><div className="modal-body">{children}</div></dialog>;
}
