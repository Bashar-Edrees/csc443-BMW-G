const base=(import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/,'');
export async function api(path,{method='GET',body,token=localStorage.getItem('mafqoud-token')}={}){
  let response;
  try{
    response=await fetch(base+path,{method,headers:{...(body!==undefined?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
  }catch{throw new Error('Cannot reach the API. Check your connection and try again.');}
  let data;
  try{data=await response.json();}catch{throw new Error('The API returned an unexpected response.');}
  if(!response.ok){
    if(response.status===401&&token){localStorage.removeItem('mafqoud-token');window.dispatchEvent(new Event('mafqoud-session-expired'));}
    const error=new Error(data.message||'Request failed.');error.status=response.status;throw error;
  }
  return data;
}
