import type { Client, Payment, Project, PrototypeData, Quote, RequestItem, Resource } from './types.ts';
import { event, fixture } from './demo.ts';
export const STORAGE_KEY = 'mc-admin-prototype-v2';
export type DemoAction =
 | { type: 'request.save'; item: RequestItem }
 | { type: 'request.read' | 'request.archive' | 'request.restore' | 'request.hire'; id: string }
 | { type: 'client.save'; item: Client }
 | { type: 'quote.save'; item: Quote }
 | { type: 'quote.send' | 'quote.duplicate'; id: string }
 | { type: 'project.save'; item: Project }
 | { type: 'project.milestone'; id: string; milestoneId: string }
 | { type: 'payment.save'; item: Payment }
 | { type: 'payment.receive'; id: string; date: string; method: string; notes: string }
 | { type: 'resource.save'; item: Resource }
 | { type: 'resource.renew'; id: string; date: string; nextDate: string }
 | { type: 'profile.save'; profile: PrototypeData['profile'] }
 | { type: 'contact.prepare'; module: 'solicitudes' | 'clientes' | 'cobros'; recordId: string; text: string }
 | { type: 'reset' };
export function nextId(prefix: string, rows: { id: string }[]) {
  const max = Math.max(0,...rows.map(r=>Number(r.id.replace(/^\D+/,''))).filter(Number.isFinite));
  return prefix === 'P-' ? `${prefix}${String(max+1).padStart(4,'0')}` : `${prefix}${max+1}`;
}
const upsert = <T extends {id:string}>(rows:T[],item:T) => rows.some(r=>r.id===item.id)?rows.map(r=>r.id===item.id?item:r):[item,...rows];
export function reduceDemo(state: PrototypeData, action: DemoAction): PrototypeData {
  if(action.type==='reset') return fixture();
  const data=structuredClone(state);
  const add=(text:string,module:PrototypeData['activity'][number]['module'],id?:string)=>{
    const item=event(`evt-${data.activity.length+1}-${data.requests.length}-${data.quotes.length}`,text,module,id,data.referenceDate);
    data.activity.unshift(item);return item;
  };
  switch(action.type){
    case 'request.save': data.requests=upsert(data.requests,{...action.item,history:[add('Se actualizaron los datos de la solicitud.','solicitudes',action.item.id),...action.item.history]});break;
    case 'request.read': {const r=data.requests.find(r=>r.id===action.id);if(r&&!r.read){r.read=true;r.history.unshift(add('Se abrió la solicitud.','solicitudes',r.id));}break;}
    case 'request.archive': {const r=data.requests.find(r=>r.id===action.id);if(r&&r.status!=='archived'&&r.status!=='hired'){r.previousStatus=r.status;r.status='archived';r.history.unshift(add('Se archivó la solicitud.','solicitudes',r.id));}break;}
    case 'request.restore': {const r=data.requests.find(r=>r.id===action.id);if(r?.status==='archived'){r.status=r.previousStatus??'new';r.history.unshift(add('Se recuperó la solicitud.','solicitudes',r.id));}break;}
    case 'request.hire': {const r=data.requests.find(r=>r.id===action.id);if(!r||r.status==='archived')break;if(!r.clientId){const existing=data.clients.find(c=>c.business.trim().toLocaleLowerCase('es-AR')===r.business.trim().toLocaleLowerCase('es-AR'));if(existing)r.clientId=existing.id;}if(!r.clientId){const id=nextId('c',data.clients);r.clientId=id;data.clients.unshift({id,business:r.business,person:r.person,industry:r.industry,service:r.service,email:r.email,phone:r.phone,status:'Activo',monthly:0,currency:'ARS',joinedAt:data.referenceDate,notes:r.notes,history:[add('Cliente creado a partir de una solicitud.','clientes',id)]});}r.status='hired';r.read=true;r.history.unshift(add('La solicitud se convirtió en cliente.','solicitudes',r.id));data.quotes.filter(q=>q.requestId===r.id).forEach(q=>q.clientId=r.clientId);break;}
    case 'client.save': data.clients=upsert(data.clients,{...action.item,history:[add('Se actualizaron los datos del cliente.','clientes',action.item.id),...action.item.history]});break;
    case 'quote.save': {const old=data.quotes.find(q=>q.id===action.item.id);const item={...action.item,updatedAt:data.referenceDate,versions:old?[...old.versions,{number:old.versions.length+1,date:data.referenceDate,description:'Edición de contenido y alcance'}]:action.item.versions,history:[add('Se guardó una versión de la propuesta.','presupuestos',action.item.id),...(old?.history??[])]};data.quotes=upsert(data.quotes,item);break;}
    case 'quote.send': {const q=data.quotes.find(q=>q.id===action.id);if(!q)break;if(!q.sentAt){q.sentAt=data.referenceDate;q.status=q.status==='Aceptado'?'Aceptado':'Enviado';q.updatedAt=data.referenceDate;q.history.unshift(add('Se confirmó el envío del presupuesto.','presupuestos',q.id));const r=data.requests.find(r=>r.id===q.requestId);if(r&&r.status!=='hired'&&r.status!=='archived'){r.status='sent';r.history.unshift(add(`Se registró el envío de ${q.id}.`,'solicitudes',r.id));}}break;}
    case 'quote.duplicate': {const q=data.quotes.find(q=>q.id===action.id);if(q){const id=nextId('P-',data.quotes);data.quotes.unshift({...q,id,status:'Borrador',createdAt:data.referenceDate,updatedAt:data.referenceDate,sentAt:undefined,versions:[{number:1,date:data.referenceDate,description:`Copia de ${q.id}`}],history:[add(`Se duplicó ${q.id}.`,'presupuestos',id)]});}break;}
    case 'project.save': data.projects=upsert(data.projects,{...action.item,updatedAt:data.referenceDate,history:[add('Se actualizó el proyecto.','proyectos',action.item.id),...action.item.history]});break;
    case 'project.milestone': {const p=data.projects.find(p=>p.id===action.id);const m=p?.milestones.find(m=>m.id===action.milestoneId);if(p&&m){m.done=!m.done;p.updatedAt=data.referenceDate;p.history.unshift(add(`${m.done?'Se completó':'Se reabrió'}: ${m.title}.`,'proyectos',p.id));}break;}
    case 'payment.save': if(action.item.amount>0&&data.clients.some(c=>c.id===action.item.clientId))data.payments=upsert(data.payments,{...action.item,history:[add('Se guardó el registro de cobro.','cobros',action.item.id),...action.item.history]});break;
    case 'payment.receive': {const p=data.payments.find(p=>p.id===action.id);if(p&&!p.paidAt&&/^\d{4}-\d{2}-\d{2}$/.test(action.date)){p.paidAt=action.date;p.method=action.method;p.notes=action.notes;p.history.unshift(add('Se registró el pago completo.','cobros',p.id));}break;}
    case 'resource.save': if(action.item.cost>=0)data.resources=upsert(data.resources,action.item);add('Se actualizaron los datos del recurso.','infraestructura',action.item.id);break;
    case 'resource.renew': {const r=data.resources.find(r=>r.id===action.id);if(r&&action.nextDate>action.date){r.renewals.unshift({id:`renew-${r.id}-${r.renewals.length+1}`,date:action.date,cost:r.cost,currency:r.currency});r.renewalAt=action.nextDate;add('Se registró una renovación.','infraestructura',r.id);}break;}
    case 'contact.prepare': {data.messages??=[];const old=data.messages.find(m=>m.module===action.module&&m.recordId===action.recordId);if(old){old.text=action.text;old.date=data.referenceDate;}else data.messages.unshift({id:nextId('msg',data.messages),module:action.module,recordId:action.recordId,text:action.text,date:data.referenceDate});const entry=add('Se guardó un borrador de contacto. No se envió un mensaje.',action.module,action.recordId);const row=action.module==='solicitudes'?data.requests.find(r=>r.id===action.recordId):action.module==='clientes'?data.clients.find(c=>c.id===action.recordId):data.payments.find(p=>p.id===action.recordId);row?.history.unshift(entry);break;}
    case 'profile.save':data.profile=action.profile;add('Se actualizaron los datos del perfil.','configuracion');break;
  }
  return data;
}
/** Validate an imported local snapshot before presenting it. Never accept remote data. */
export function validSnapshot(value: unknown): value is PrototypeData {
  if(!value||typeof value!=='object')return false;
  const data=value as PrototypeData;
  if(data.version!==2||!/^\d{4}-\d{2}-\d{2}$/.test(data.referenceDate)||!data.profile||typeof data.profile.name!=='string')return false;
  const keys=['clients','requests','quotes','projects','payments','resources','activity','notices'] as const;
  if(!keys.every(k=>Array.isArray(data[k])&&data[k].every(row=>row&&typeof row==='object'&&typeof row.id==='string')))return false;
  const text=(row:unknown,fields:string[])=>!!row&&typeof row==='object'&&fields.every(k=>typeof (row as Record<string,unknown>)[k]==='string');
  const finite=(n:unknown)=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
  const currency=(c:unknown)=>c==='ARS'||c==='USD';
  const history=(h:unknown)=>Array.isArray(h)&&h.every(e=>e&&typeof e==='object'&&text(e,['id','date','text','module']));
  if(!text(data.profile,['name','role','email','profession','city','description']))return false;
  if(!data.requests.every(r=>text(r,['business','person','industry','service','email','phone','receivedAt','needs','notes'])&&['new','sent','hired','archived'].includes(r.status)&&typeof r.read==='boolean'&&Array.isArray(r.features)&&r.features.every(f=>typeof f==='string')&&history(r.history)))return false;
  if(!data.clients.every(c=>text(c,['business','person','industry','service','email','phone','joinedAt','notes'])&&['Activo','Pausado'].includes(c.status)&&finite(c.monthly)&&currency(c.currency)&&history(c.history)))return false;
  if(!data.quotes.every(q=>text(q,['business','person','industry','createdAt','updatedAt','description','modality','conditions','notes'])&&['Borrador','Enviado','Aceptado'].includes(q.status)&&finite(q.amount)&&finite(q.monthly)&&currency(q.currency)&&Array.isArray(q.services)&&Array.isArray(q.features)&&Array.isArray(q.plans)&&q.plans.every(p=>text(p,['name'])&&finite(p.amount)&&finite(p.monthly))&&Array.isArray(q.versions)&&q.versions.every(v=>v&&typeof v.number==='number'&&text(v,['date','description']))&&history(q.history)))return false;
  if(!data.projects.every(p=>text(p,['clientId','name','type','status','startAt','updatedAt','description','scope','site','repository','notes'])&&Array.isArray(p.features)&&Array.isArray(p.milestones)&&p.milestones.every(m=>text(m,['id','title','dueAt'])&&typeof m.done==='boolean')&&history(p.history)))return false;
  if(!data.payments.every(p=>text(p,['clientId','concept','period','dueAt','notes'])&&finite(p.amount)&&currency(p.currency)&&history(p.history)))return false;
  if(!data.resources.every(r=>text(r,['name','provider','type','frequency','renewalAt','status','payer','notes'])&&finite(r.cost)&&currency(r.currency)&&Array.isArray(r.renewals)&&r.renewals.every(v=>text(v,['id','date'])&&finite(v.cost)&&currency(v.currency))))return false;
  if(!history(data.activity)||!data.notices.every(n=>text(n,['category','title','description','date','module'])))return false;
  if(data.messages!==undefined&&(!Array.isArray(data.messages)||!data.messages.every(m=>text(m,['id','module','recordId','text','date']))))return false;
  return relationProblems(data).length===0;
}
export function relationProblems(data: PrototypeData): string[] {
  const errors:string[]=[];
  for(const r of data.requests)if(r.status==='hired'&&!data.clients.some(c=>c.id===r.clientId))errors.push(`Cliente ausente para ${r.id}`);
  for(const p of data.projects)if(!data.clients.some(c=>c.id===p.clientId))errors.push(`Cliente ausente para ${p.id}`);
  for(const p of data.payments)if(!data.clients.some(c=>c.id===p.clientId)||!Number.isFinite(p.amount)||p.amount<=0)errors.push(`Cobro inválido ${p.id}`);
  for(const q of data.quotes)if((q.clientId&&!data.clients.some(c=>c.id===q.clientId))||(q.requestId&&!data.requests.some(r=>r.id===q.requestId)))errors.push(`Presupuesto sin vínculo ${q.id}`);
  for(const r of data.resources)if((r.clientId&&!data.clients.some(c=>c.id===r.clientId))||(r.projectId&&!data.projects.some(p=>p.id===r.projectId)))errors.push(`Recurso sin vínculo ${r.id}`);
  return errors;
}
