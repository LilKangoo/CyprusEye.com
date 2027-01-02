/* A draft belongs to one album. Removing a reference never deletes a shared file. */
(function(root){
  'use strict';
  function mount(host,{lang,urls,available=[],property=false,cover,onChange}){
    const t=(pl,en,he)=>lang==='pl'?pl:lang==='he'?he:en;
    const rtl=lang==='he';
    const photos=Array.from(new Set(urls.filter(Boolean)));
    const library=new Set([...photos,...available.filter(Boolean)]);
    let lead=photos.includes(cover)?cover:photos[0];
    const get=()=>({photos:photos.slice(),cover:lead||null});
    function node(tag,cls,content){
      const el=document.createElement(tag);
      el.className=cls;
      if(content!=null)el.textContent=content;
      return el;
    }
    const box=node('div','cea-editor');
    box.dir=rtl?'rtl':'ltr';
    const status=node('div','cea-status');
    status.setAttribute('role','status');
    const list=node('div','cea-list');
    const extra=node('details','cea-extra');
    const summary=node('summary','');
    const other=node('div','cea-list');
    extra.append(summary,other);
    box.append(status,list,extra);
    host.replaceChildren(box);
    function control(action,caption,title,disabled=false){
      const btn=node('button','cea-'+action,caption);
      btn.type='button';
      btn.dataset.albumAction=action;
      btn.disabled=disabled;
      btn.title=title;
      btn.setAttribute('aria-label',title);
      return btn;
    }
    function card(url,i,selected){
      const item=node('div','cea-item');
      item.dataset.pos=String(i);
      const img=node('img','');
      if(/^(https?:\/\/|\/[^/]|blob:)/i.test(url))img.src=url;
      img.alt=t('Zdjęcie','Photo','תמונה')+' '+(i+1);
      img.loading='lazy';
      img.draggable=false;
      item.append(img);
      if(!selected){
        item.append(control('add','+ '+t('Dodaj','Add','הוספה'),t('Dodaj','Add','הוספה')+' '+img.alt));
        return item;
      }
      item.append(node('span','cea-index',i+1));
      const tools=node('div','cea-tools');
      tools.append(
        control('back',rtl?'→':'←',t('Przesuń wcześniej','Move earlier','העברה אחורה')+' · '+img.alt,i===0),
        control('next',rtl?'←':'→',t('Przesuń dalej','Move later','העברה קדימה')+' · '+img.alt,i===photos.length-1),
        control('remove','×',t('Usuń z galerii','Remove from album','הסרה מהגלריה')+' · '+img.alt)
      );
      item.append(tools);
      if(property){
        const label=url===lead?t('✓ Okładka','✓ Cover','✓ תמונת שער'):t('Ustaw okładkę','Set cover','בחירה לשער');
        const btn=control('cover',label,label+' · '+img.alt);
        btn.setAttribute('aria-pressed',String(url===lead));
        item.append(btn);
      }
      return item;
    }
    let rest=[];
    function draw(message='',focus,action){
      rest=Array.from(library).filter(u=>!photos.includes(u));
      status.textContent=t('W galerii','In album','בגלריה')+' · '+photos.length+(message?' — '+message:'');
      list.replaceChildren(...photos.map((u,i)=>card(u,i,true)));
      other.replaceChildren(...rest.map((u,i)=>card(u,i,false)));
      summary.textContent=t('Dodaj ponownie lub wybierz z dostępnych','Restore or add existing photos','שחזור או הוספת תמונות קיימות')+' ('+rest.length+')';
      extra.hidden=!rest.length;
      const item=list.children[focus];
      if(item){
        (item.querySelector(`[data-album-action="${action}"]:enabled`)||item.querySelector('button:enabled'))?.focus({preventScroll:true});
        item.scrollIntoView({block:'nearest'});
      }else if(!photos.length && rest.length)summary.focus({preventScroll:true});
      onChange?.(get());
    }
    function add(urls){
      const start=photos.length;
      for(const u of urls)if(u&&!photos.includes(u)){photos.push(u);library.add(u);}
      if(!lead)lead=photos[0];
      draw(t('Dodano','Added','נוספו')+' '+(photos.length-start),start,'back');
    }
    box.addEventListener('click',event=>{
      const btn=event.target.closest('button[data-album-action]');
      if(!btn||btn.disabled)return;
      const action=btn.dataset.albumAction;
      const i=Number(btn.closest('.cea-item').dataset.pos);
      if(action==='add'){add([rest[i]]);return;}
      if(action==='cover'){
        lead=photos[i];
        draw(t('Nowa okładka','Cover selected','תמונת שער נבחרה'),i,action);
      }else if(action==='remove'){
        if(photos.splice(i,1)[0]===lead)lead=photos[0];
        draw(t('Usunięto tylko z tego albumu','Removed from this album only','הוסר מאלבום זה בלבד'),Math.min(i,photos.length-1),'back');
      }else{
        const j=i+(action==='back'?-1:1);
        if(j<0||j>=photos.length)return;
        [photos[i],photos[j]]=[photos[j],photos[i]];
        draw(t('Pozycja','Position','מיקום')+' '+(j+1),j,action);
      }
    });
    draw();
    return {get,add};
  }
  root.CEHotelAlbum=Object.freeze({mount});
})(window);
