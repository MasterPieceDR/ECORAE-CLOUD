import { useState } from 'react';
import creditos from '../../../public/productos/creditos.json';

function tipoFoto(categoria) {
  const c = String(categoria ?? '').toLowerCase();
  if (/refriger/.test(c)) return 'refrigeradora';
  if (/lavadora/.test(c)) return 'lavadora';
  if (/microondas/.test(c)) return 'microondas';
  if (/televisor/.test(c)) return 'televisor';
  if (/monitor/.test(c)) return 'monitor';
  if (/escritorio/.test(c)) return 'escritorio';
  if (/portátil|laptop/.test(c)) return 'portatil';
  if (/celular|teléfono/.test(c)) return 'celular';
  if (/tablet/.test(c)) return 'tablet';
  if (/impresora/.test(c)) return 'impresora';
  if (/router|switch|equipo.*red/.test(c)) return 'equipo_red';
  if (/almacenamiento/.test(c)) return 'disco';
  if (/batería/.test(c)) return 'bateria';
  if (/circuito/.test(c)) return 'placa';
  if (/electrodoméstico/.test(c)) return 'peq_electro';
  return null;
}
export function EquipoIlustracion({ categoria = '' }) {
  const [fallo, setFallo] = useState('');
  const tipo = tipoFoto(categoria), credito = creditos[tipo];
  if (credito && fallo !== tipo) return <img src={`/productos/${tipo}.webp`} alt={`Foto de ${categoria}`} title={`Foto: ${credito.autor}, ${credito.licencia}`} onError={() => setFallo(tipo)} style={{width:'100%', aspectRatio:'4 / 3', objectFit:'cover', borderRadius: 12}} />;
  return <Ilustracion categoria={categoria} />;
}
// Ilustraciones originales como respaldo.

function Ilustracion({ categoria = '' }) {
  const c = String(categoria ?? '').toLowerCase();
  let dibujo;
  if (/impresora|esc[aá]ner/.test(c)) dibujo = <><rect x="46" y="15" width="68" height="35" rx="3" fill="#F6EEDC" stroke="#5C6300" strokeWidth="4"/><path d="M57 26h45M57 33h30" stroke="#D8C09D" strokeWidth="3"/><rect x="27" y="43" width="106" height="43" rx="9" fill="#5C6300"/><rect x="47" y="68" width="66" height="27" fill="#F6EEDC"/><path d="M55 76h50M55 83h40" stroke="#EBA200" strokeWidth="3"/><circle cx="118" cy="54" r="4" fill="#E5C300"/></>;
  else if (/red|router|m[oó]dem/.test(c)) dibujo = <><path d="M51 58 42 25M109 58l9-33" stroke="#5C6300" strokeWidth="5" strokeLinecap="round"/><rect x="29" y="55" width="102" height="33" rx="8" fill="#5C6300"/><path d="M59 32q21-21 42 0M68 41q12-12 24 0" fill="none" stroke="#EBA200" strokeWidth="5" strokeLinecap="round"/><circle cx="53" cy="72" r="4" fill="#E5C300"/><circle cx="68" cy="72" r="4" fill="#E5C300"/><path d="M94 72h22" stroke="#F6EEDC" strokeWidth="4"/></>;
  else if (/electrodom[eé]stico|tostadora|peque[ñn]o/.test(c)) dibujo = <><path d="M42 56q0-22 22-22h31q22 0 22 22v29H42z" fill="#EBA200" stroke="#5C6300" strokeWidth="4"/><path d="M59 34V23h42v11M60 47h39" fill="none" stroke="#5C6300" strokeWidth="5" strokeLinecap="round"/><circle cx="100" cy="69" r="7" fill="#F6EEDC"/><path d="M48 89h62" stroke="#5C6300" strokeWidth="5" strokeLinecap="round"/></>;
  else if (/bater[ií]a|pila/.test(c)) dibujo = <><rect x="52" y="22" width="56" height="69" rx="7" fill="#5C6300"/><path d="M70 22v-8h20v8" fill="#5C6300"/><path d="M84 36 68 60h12l-5 18 18-27H81z" fill="#E5C300"/></>;
  else if (/cable|accesorio/.test(c)) dibujo = <><path d="M47 37c0 37 64 6 64 34 0 20-47 24-47 4" fill="none" stroke="#5C6300" strokeWidth="7" strokeLinecap="round"/><path d="M38 20h18v20H38zM42 14v-6m10 6v-6M56 70h17v15H56z" fill="#EBA200" stroke="#5C6300" strokeWidth="4" strokeLinecap="round"/></>;
  else if (/refriger|lavadora|grande/.test(c)) dibujo = <><rect x="51" y="13" width="58" height="83" rx="6" fill="#F6EEDC" stroke="#5C6300" strokeWidth="5"/><path d="M52 44h56M62 27v9M62 56v15" stroke="#5C6300" strokeWidth="4" strokeLinecap="round"/></>;
  else if (/audio|parlante|altavoz/.test(c)) dibujo = <><rect x="47" y="13" width="66" height="84" rx="8" fill="#5C6300"/><circle cx="80" cy="65" r="22" fill="#D8C09D"/><circle cx="80" cy="65" r="11" fill="#EBA200"/><circle cx="80" cy="31" r="8" fill="#E5C300"/></>;
  else if (/tel[eé]fono|celular|tablet/.test(c)) dibujo = <><rect x="59" y="14" width="42" height="82" rx="8" fill="#5C6300"/><rect x="64" y="21" width="32" height="62" rx="3" fill="#F6EEDC"/><circle cx="80" cy="89" r="3" fill="#E5C300"/></>;
  else if (/monitor|televisor|pantalla/.test(c)) dibujo = <><rect x="35" y="22" width="90" height="58" rx="5" fill="#5C6300"/><rect x="41" y="28" width="78" height="45" fill="#F6EEDC"/><path d="M76 80h8v9h15v5H61v-5h15z" fill="#5C6300"/></>;
  else if (/port[aá]til|laptop|computador/.test(c)) dibujo = <><rect x="35" y="22" width="90" height="58" rx="5" fill="#5C6300"/><rect x="41" y="28" width="78" height="45" fill="#F6EEDC"/><path d="M28 82h104l-7 8H35z" fill="#5C6300"/></>;
  else dibujo = <><rect x="48" y="23" width="64" height="64" rx="8" fill="#5C6300"/><path d="M65 46h30M65 55h30M65 64h20" stroke="#F6EEDC" strokeWidth="5" strokeLinecap="round"/><circle cx="100" cy="75" r="4" fill="#E5C300"/></>;
  return <svg viewBox="0 0 160 110" role="img" aria-label={`Ilustración de ${categoria || 'equipo electrónico'}`}><rect width="160" height="110" rx="14" fill="#e9d9bf"/><circle cx="80" cy="55" r="43" fill="#E5C300" opacity=".35"/>{dibujo}</svg>;
}
