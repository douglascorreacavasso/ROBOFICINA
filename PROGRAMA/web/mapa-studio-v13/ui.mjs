import {inventory,studioLink} from './map.mjs';
import {projectSummary} from '../inspecao-v1/project.mjs';
const id=new URLSearchParams(location.search).get('id');
const back=document.querySelector('#back'),list=document.querySelector('#list'),filter=document.querySelector('#filter');
const add=(tag,s,parent)=>{const x=document.createElement(tag);x.textContent=s;parent.append(x);return x};
if(projectSummary(id))back.href=studioLink('overview',id);
function show(){
 list.replaceChildren();
 for(const [,name,state,note,k] of inventory){
  if(filter.value&&filter.value!==state)continue;
  const card=add('article','',list);card.className='card';
  add('h3',name,card);add('small',state,card);add('p',note,card);
  const target=studioLink(k,id);
  if(target)add('a','Abrir no Studio',card).href=target;
  else if(k)add('small','Sem destino comprovado para este projeto.',card);
 }
}
filter.onchange=show;show();
