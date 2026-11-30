/** Transport for the approved OpenAPI contract. Demo screens intentionally use the local store. */
export class ApiError extends Error { constructor(public status:number, public code:string, message:string, public details:unknown[]=[], public requestId='', public retryAfter?:number){super(message);} }
export type ApiUser = {id:string;name:string;email:string;role:'student'|'teacher'|'admin';status:'active'|'suspended'|'closed';studentNumber:string|null;institutionDomain:string|null;emailVerified:boolean;createdAt:string};
export type SessionResponse = {user:ApiUser;csrfToken:string;expiresAt:string};
export type Registration = {name:string;email:string;password:string;studentNumber?:string;acceptedDocumentIds:string[];ageDeclaration:true;preferences?:{notifications:boolean;anonymousStatistics:boolean}};
export class EthicodeApi {
  constructor(private baseUrl='/api/v1', private csrfToken=''){}
  setCsrfToken(token:string){this.csrfToken=token;}
  async request<T>(path:string, options:{method?:string;body?:unknown;idempotencyKey?:string;signal?:AbortSignal}={}):Promise<T>{
    const method=(options.method??'GET').toUpperCase();
    const sendBody=['POST','PUT','PATCH'].includes(method)||options.body!==undefined;
    const headers:Record<string,string>={Accept:'application/json'};
    if(sendBody)headers['Content-Type']='application/json';
    if(method!=='GET'&&this.csrfToken)headers['X-CSRF-Token']=this.csrfToken;
    if(options.idempotencyKey)headers['Idempotency-Key']=options.idempotencyKey;
    const response=await fetch(this.baseUrl+path,{method,headers,credentials:'same-origin',signal:options.signal,body:sendBody?JSON.stringify(options.body??{}):undefined});
    if(!response.ok){if(response.status===401)this.csrfToken='';const e=await response.json().catch(()=>({}));throw new ApiError(response.status,e.code??'HTTP_ERROR',e.message??'No se pudo completar la solicitud.',e.details??[],e.requestId??'',response.headers.has('Retry-After')?Number(response.headers.get('Retry-After')):undefined);}
    return response.status===204?undefined as T:await response.json();
  }
  async session(){const session=await this.request<SessionResponse>('/auth/session');this.setCsrfToken(session.csrfToken);return session;}
  async login(email:string,password:string){const session=await this.request<SessionResponse>('/auth/login',{method:'POST',body:{email,password}});this.setCsrfToken(session.csrfToken);return session;}
  async logout(){await this.request<void>('/auth/logout',{method:'POST'});this.setCsrfToken('');}
  register(body:Registration){return this.request<void>('/auth/register',{method:'POST',body});}
  async downloadProgress(classId:string,studentId:string){const r=await fetch(`${this.baseUrl}/classes/${encodeURIComponent(classId)}/progress/${encodeURIComponent(studentId)}/pdf`,{credentials:'include'});if(!r.ok)throw new ApiError(r.status,'PDF_ERROR','No se pudo descargar el reporte.');return r.blob();}
}
export const api=new EthicodeApi('/api/v1');
