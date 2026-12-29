const previewPods = (() => {
  const grid = document.querySelector(".pod-grid"),
    hint = document.querySelector(".pod-hint"),
    tiles = [...grid.querySelectorAll("button")];
  const tip = hint.textContent;
  const people = [
    ['Ada','Visual artist','Mexico City',[
      ['Gallery','image','Tokyo after dark','Sunita designed the installation.',1,'gallery'],
      ['Events','calendar','Night Shift','A rooftop show with Zuri.',2,'music'],
      ['Shop','store','Silver studies','A print series with Sunita.',1],
      ['Blurbs','blurbs','“Meet me on the roof.”','Zuri found the venue.',2]]],
    ['Sunita','Designer','Tokyo',[
      ['Music','music','After hours','Recorded live by Zuri in Lagos.',2,'music'],
      ['Studio','image','Glass house','Photography by Ada.',0,'gallery'],
      ['Places','maps','Mexico City','A gallery walk curated by Ada.',0],
      ['Events','calendar','Listening room','A night of live sets with Zuri.',2]]],
    ['Zuri','Producer','Lagos',[
      ['Shows','calendar','Rooftop sessions','Stage design by Sunita.',1,'music'],
      ['Gallery','image','Behind the set','A photo series by Ada.',0,'gallery'],
      ['Music','music','Blue hour','Recorded at Sunita’s studio.',1],
      ['Blurbs','blurbs','“The city is our stage.”','Ada shot the cover at dawn.',0]]]
  ];
  const layouts=people.map(()=>['0','1','2','3']);
  const demo=grid.parentElement.parentElement, find=s=>demo.querySelector(s);
  const panel=find('.world-detail'), video=find('video'), back=find('.world-back'),
    meet=find('.meet'), arrange=find('.arrange'), city=find('.world-city');
  const trail=[];
  let person=0, opened=null, arranging=false, picked, drag;
  function draw(){
    const [name,role,place,pods]=people[person];
    find('.profile b').textContent=name;
    find('.profile span').textContent=role;
    find('.profile').style.backgroundImage='linear-gradient(transparent 45%,#040408ee),url(worlds/'+name.toLowerCase()+'.webp)';
    city.textContent=place+' · Demo';
    tiles.forEach((tile,i)=>{
      tile.querySelector('span').textContent=pods[i][0];
      tile.querySelector('img').src=pods[i][5]?'worlds/'+pods[i][5]+'.jpg':'images/pod-thumbs/'+pods[i][1]+'.webp';
      tile.style.order=layouts[person][i];
    });
    back.hidden=!trail.length;
    setMode(false);
  }
  function setMode(value){
    arranging=value;
    arrange.textContent=value?'Done':'Arrange';
    arrange.setAttribute('aria-pressed',value);
    choose(null);
  }
  arrange.onclick=()=>setMode(!arranging);
  function enter(i){
    opened=i;
    const tile=tiles[i],r=tile.getBoundingClientRect(),g=grid.getBoundingClientRect();
    const [label,,title,credit,next,film]=people[person][3][i];
    panel.style.backgroundImage='url("'+tile.querySelector('img').src+'")';
    find('.world-credit strong').textContent=title;
    find('.world-credit span').textContent=credit;
    meet.textContent='Meet '+people[next][0]+' ↗';
    city.textContent=people[person][0]+' · '+label;
    hint.textContent='Explore '+people[next][0]+'’s profile in '+people[next][2]+'.';
    panel.hidden=back.hidden=false;
    grid.inert=arrange.hidden=true;
    if(film && !reduced.matches){
      video.src='worlds/'+film+'.mp4';
      video.play().catch(()=>{});
    }
    if(!reduced.matches)panel.animate([{transformOrigin:'0 0',transform:'translate('+(r.x-g.x)+'px,'+(r.y-g.y)+'px) scale('+r.width/g.width+','+r.height/g.height+')'},{transformOrigin:'0 0',transform:'none'}],{duration:480,easing:'cubic-bezier(.2,.78,.2,1)'});
    meet.focus({preventScroll:true});
  }
  function closePod(){
    panel.getAnimations().forEach(a=>a.cancel());
    video.pause();video.removeAttribute('src');video.load();
    panel.hidden=true;grid.inert=arrange.hidden=false;
    opened=null;
  }
  meet.onclick=()=>{
    trail.push([person,opened]);
    person=people[person][3][opened][4];
    closePod();draw();
    if(!reduced.matches)grid.animate([{transform:'scale(.68)',opacity:0},{transform:'none',opacity:1}],{duration:490,easing:'cubic-bezier(.18,.78,.18,1)'});
    tiles[0].focus({preventScroll:true});
    hint.textContent=people[person][0]+' · '+people[person][2]+' · Open another Pod.';
  };
  back.onclick=()=>{
    if(opened!==null){
      const t=tiles[opened];closePod();draw();t.focus({preventScroll:true});
    }else if(trail.length){
      const [id,i]=trail.pop();person=id;draw();enter(i);
    }
  };
  demo.onkeydown=e=>{
    if(e.key==='Escape'){
      clearDrag();
      if(arranging)setMode(false);else back.click();
    }
  };
  reduced.addEventListener('change',()=>{if(reduced.matches)video.pause()});
  new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)video.pause()}).observe(panel);
  function choose(tile){
    picked=tile;
    tiles.forEach(t=>arranging?t.setAttribute('aria-pressed',t===tile):t.removeAttribute('aria-pressed'));
    hint.textContent=tile?tile.innerText+' selected. Choose another Pod.':arranging?'Choose two Pods to swap.':tip;
  }
  function swap(a, b, demo = false) {
    const pair = [a, b],
      before = pair.map((t) => t.getBoundingClientRect());
    [a.style.order, b.style.order] = [b.style.order, a.style.order];
    choose(null);
    layouts[person]=tiles.map(t=>t.style.order);
    if (!demo)
      hint.textContent = a.innerText + " and " + b.innerText + " swapped.";
    if (!reduced.matches)
      pair.forEach((t, i) => {
        const r = t.getBoundingClientRect();
        t.animate(
          [
            {
              transform:
                "translate(" +
                (before[i].x - r.x) +
                "px," +
                (before[i].y - r.y) +
                "px)",
            },
            { transform: "none" },
          ],
          { duration: demo ? 750 : 320, easing: "cubic-bezier(.22,.8,.25,1)" },
        );
      });
  }
  function clearDrag() {
    if (drag) {
      drag.tile.style.transform = "";
      drag.tile.classList.remove("dragging");
      drag = null;
    }
    tiles.forEach((t) => t.classList.remove("target"));
  }
  function tap(t) {
    if (!arranging) return enter(tiles.indexOf(t));
    if (picked && t !== picked) swap(picked, t);
    else choose(picked === t ? null : t);
  }
  tiles.forEach((tile) => {

    tile.onclick = (e) => {
      if (e.detail === 0) tap(tile);
    };
    tile.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0 || drag) return;

      tile.setPointerCapture(e.pointerId);
      drag = { tile, id: e.pointerId, x: e.clientX, y: e.clientY };
    };
    tile.onpointermove = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 6) return;
      drag.moved = true;
      tile.classList.add("dragging");
      tile.style.transform = "translate(" + dx + "px," + dy + "px) scale(1.05)";
      drag.to = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest(".pod-grid button");
      tiles.forEach((t) => t.classList.toggle("target", drag.to === t));
    };
    tile.onpointerup = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { to, moved } = drag;
      clearDrag();
      if (!moved) tap(tile);
      else if (to && to !== tile) swap(tile, to);
    };
    tile.onlostpointercapture = tile.onpointercancel = clearDrag;
  });
  return active=>{
    clearDrag();closePod();setMode(false);
    if(!active){trail.length=0;person=0;return}
    draw();
  };
})();
