import { recipes } from '../data/catalog';
import { baseId } from '../runtime/content';
import { itemAvatar, locationAvatar } from './avatars';
import { esc } from './format';

const fields:Record<string,string>={location:'Working location',destination:'Destination',craft:'Spacecraft',buyItem:'Supplies',buildItem:'Construction target',recipe:'Production process',graphRecipe:'Production target',supportGroup:'Residents',tankDesign:'Vessel design',tankMaterial:'Material / phase'};
function kind(select:HTMLSelectElement) {
  return select.dataset.part==='item'?'cargo':select.dataset.field??'';
}
function picture(field:string,value:string) {
  if(field==='location'||field==='destination')return locationAvatar(value);
  if(field==='recipe'||field==='graphRecipe') {
    const r=recipes.find(r=>r.id===value);value=r?Object.keys(r.outputs)[0]??r.uses.find(u=>u.kind==='use-item')?.item??'factory':'factory';
  }
  return itemAvatar(baseId(value));
}
/** Keep the native select as the form's single value and change-event source.
 * The visible control and searchable dialog provide the illustrated choices. */
export function illustratePickers(markup:string):string {
  const template=document.createElement('template');template.innerHTML=markup;
  for(const select of template.content.querySelectorAll('select')) {
    const field=kind(select);if(!fields[field]&&field!=='cargo')continue;
    const value=select.value,label=select.selectedOptions[0]?.textContent??'Choose…';
    const key=field==='cargo'?`cargo-${select.dataset.cargo}`:field;
    const wrapper=document.createElement('span');wrapper.className='mp-illustrated-picker';
    select.replaceWith(wrapper);wrapper.append(select);
    select.hidden=true;select.tabIndex=-1;select.setAttribute('aria-hidden','true');
    wrapper.insertAdjacentHTML('beforeend',`<button type="button" data-picker="${key}" aria-haspopup="dialog" aria-label="${esc(fields[field]??'Cargo')}: ${esc(label)}">${picture(field,value)}<span>${esc(label)}</span><b aria-hidden="true">⌄</b></button>`);
  }
  return template.innerHTML;
}

export function createPicturePicker(root:HTMLElement,container:HTMLElement) {
  const dialog=document.createElement('dialog');dialog.className='mp-picker-dialog';dialog.setAttribute('aria-labelledby','mp-picker-title');container.append(dialog);
  let selected:HTMLSelectElement|undefined,returnKey='';
  let choices:{value:string;label:string;disabled:boolean}[]=[],field='';
  function draw(query='') {
    const matches=choices.filter(c=>c.label.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
    const grid=dialog.querySelector('.mp-picker-grid')!;
    grid.innerHTML=matches.map(c=>`<button type="button" data-choice="${esc(c.value)}" aria-pressed="${c.value===selected?.value}" ${c.disabled?'disabled':''}>${picture(field,c.value)}<span>${esc(c.label)}</span>${c.value===selected?.value?'<b aria-hidden="true">✓</b>':''}</button>`).join('')||'<p class="mp-empty">No matches. Try a material, world, or machine name.</p>';
    dialog.querySelector('[data-results]')!.textContent=`${matches.length} choices`;
  }
  root.addEventListener('click',e=>{
    const button=(e.target as Element).closest<HTMLButtonElement>('[data-picker]');if(!button)return;
    selected=button.closest('.mp-illustrated-picker')!.querySelector('select')!;
    returnKey=button.dataset.picker!;field=kind(selected);
    choices=[...selected.options].map(o=>({value:o.value,label:o.textContent??o.value,disabled:o.disabled}));
    dialog.innerHTML=`<header><div><p>CATALOG / ${field==='location'||field==='destination'?'PLACES':'ITEMS & MACHINES'}</p><h2 id="mp-picker-title">${esc(fields[field]??'Choose cargo')}</h2></div><button type="button" data-close aria-label="Close chooser">×</button></header><div class="mp-picker-search"><input type="search" aria-label="Search choices" placeholder="Find something…" autocomplete="off"><small data-results aria-live="polite"></small></div><div class="mp-picker-grid"></div><footer>Choose a picture · type to filter · Esc to return</footer>`;
    draw();dialog.showModal();dialog.querySelector('input')!.focus();
  });
  dialog.addEventListener('input',e=>draw((e.target as HTMLInputElement).value));
  dialog.addEventListener('click',e=>{
    const button=(e.target as Element).closest<HTMLButtonElement>('button');
    if(button?.hasAttribute('data-close'))dialog.close();
    if(button?.dataset.choice!==undefined&&selected) {
      selected.value=button.dataset.choice;
      selected.dispatchEvent(new Event('change',{bubbles:true}));dialog.close();
    }
    if(e.target===dialog) {const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}
  });
  dialog.addEventListener('close',()=>root.querySelector<HTMLElement>(`[data-picker="${CSS.escape(returnKey)}"]`)?.focus({preventScroll:true}));
  dialog.addEventListener('keydown',e=>{
    if(!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    const buttons=[...dialog.querySelectorAll<HTMLButtonElement>('[data-choice]:not(:disabled)')];if(!buttons.length)return;
    const index=buttons.indexOf(document.activeElement as HTMLButtonElement);
    if(index<0&&e.key!=='ArrowDown')return;
    e.preventDefault();
    const columns=Math.max(1,Math.round(dialog.querySelector('.mp-picker-grid')!.clientWidth/buttons[0].offsetWidth));
    const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:index<0?0:index+(e.key==='ArrowDown'?columns:e.key==='ArrowUp'?-columns:e.key==='ArrowRight'?1:-1);
    buttons[Math.max(0,Math.min(buttons.length-1,next))].focus();
  });
  return {isOpen:()=>dialog.open,destroy:()=>dialog.remove()};
}
