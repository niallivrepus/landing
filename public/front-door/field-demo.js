(()=>{
  // Web adaptation of Sources/field-kit/field-kit-compass-dial.swift. Sample values only.
  const el=id=>document.getElementById(id)
  let face='<path d="M0 -98L-6 -84H6Z" fill="#ff574f"/>'
  for(let n=0;n<360;n+=5){
    const major=n%30===0, cardinal=n%90===0
    face+='<g transform="rotate('+n+')"><path d="M0 -112V-'+(major?100:107)+'" stroke="'+(major?'#eee':'#ffffff65')+'" stroke-width="'+(major?2:1)+'"/>'
    if(major)face+='<text y="'+(cardinal?-67:-84)+'" fill="'+(!n?'#ff574f':cardinal?'white':'#aaa')+'" font-size="'+(cardinal?16:11)+'">'+(cardinal?'NESW'[n/90]:n)+'</text>'
    face+='</g>'
  }
  el('card').innerHTML=face
  const slider=el('heading')
  function turn(){
    const h=+slider.value,d=(86-h+540)%360-180
    el('card').setAttribute('transform','rotate('+(-h)+')')
    el('pointer').setAttribute('transform','rotate('+(86-h)+')')
    el('degrees').textContent=h+'°'
    el('direction').textContent=['N','NE','E','SE','S','SW','W','NW'][Math.round(h/45)%8]
    el('turn').textContent='180 m · '+(d?Math.abs(d)+'° '+(d>0?'right':'left'):'Straight ahead')
    slider.setAttribute('aria-valuetext',h+' degrees, '+el('turn').textContent)
  }
  slider.oninput=turn
  turn()
})()
