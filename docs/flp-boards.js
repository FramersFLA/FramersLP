(() => {
  const api="https://flp-suggestion-boards.ceruleandish5.chatgpt.site" + "/api/boards/";
  for(const section of document.querySelectorAll("[data-board]")) {
    const endpoint=api+encodeURIComponent(section.dataset.board);
    const form=section.querySelector(".flp-post"), input=form.elements.body;
    const post=form.querySelector("button"), refresh=section.querySelector(".flp-refresh");
    const status=section.querySelector(".flp-status"), load=section.querySelector(".flp-load");
    const list=section.querySelector(".flp-comments");
    let rows=[], pending=false, serial=0;
    function draw() {
      list.replaceChildren(...rows.map(row=>{
        const li=document.createElement("li"), p=document.createElement("p"), meta=document.createElement("small");
        p.textContent=row.body;
        const date=new Date(row.created_at);
        meta.textContent=(Number.isNaN(+date)?"":date.toLocaleString()+" · ")+"Ref: "+row.id;
        li.append(p,meta); return li;
      }));
      load.textContent=rows.length?"Showing the latest "+rows.length+".":"No suggestions yet. Be the first.";
    }
    async function update() {
      const order=++serial; refresh.disabled=true;
      try {
        const r=await fetch(endpoint,{signal:AbortSignal.timeout(10000)});
        if(!r.ok) throw Error();
        const data=await r.json();
        if(!Array.isArray(data.suggestions))throw Error();
        if(order===serial){rows=data.suggestions; draw();}
      } catch {if(order===serial)load.textContent="Could not load suggestions. Try Refresh.";}
      finally {if(order===serial)refresh.disabled=false;}
    }
    refresh.addEventListener("click",update);
    form.addEventListener("submit",async e=>{
      e.preventDefault(); if(pending)return;
      const body=input.value.trim();
      if(body.length<3||body.length>600){status.textContent="Enter 3 to 600 characters.";return;}
      pending=true; post.disabled=true; input.readOnly=true; status.textContent="Posting…";
      try {
        const r=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({body,website:form.elements.website.value}),signal:AbortSignal.timeout(10000)});
        const data=await r.json();
        if(!r.ok){status.textContent=data.error||"Could not post. Try again.";return;}
        if(!data.suggestion?.id)throw Error();
        ++serial; refresh.disabled=false;
        rows=[data.suggestion,...rows.filter(row=>row.id!==data.suggestion.id)].slice(0,50);
        draw(); input.value=""; status.textContent="Posted.";
      } catch {status.textContent="Could not confirm your post. Refresh before trying again.";}
      finally {pending=false; post.disabled=false; input.readOnly=false;}
    });
    post.disabled=false;
    update();
  }
})();
