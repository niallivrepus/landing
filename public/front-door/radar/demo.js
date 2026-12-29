import {mount} from './surface.js?v=pulse2'
const host=document.querySelector('#radar-stage'), pane=document.querySelector('#radar-panel'), label=pane.querySelector('h3'), copy=pane.querySelector('p'), trail=pane.querySelector('.relay'), toggle=document.querySelector('#pulse-control')
const people=[
 ['ada','Ada','Jokuh'],['kai','Kai','Bitchat'],['trey','Trey','Jokuh'],['radio','Relay','LoRa'],['mia','Mia','Bitchat']
].map(([id,name,net])=>({id,name:name+' · '+net,net,photo:net==='Jokuh'?'radar/'+id+'.webp':net==='LoRa'?'m-powered.svg':null}))
const notes={
 Jokuh:['Call or text nearby.','Open a chat together before going offline. Bluetooth carries nearby texts and starts one-to-one calls. Direct Wi-Fi carries the conversation.',['You','Nearby','Jokuh']],
 Bitchat:['Two apps. One conversation.','Send a plain text over Bluetooth to someone using Bitchat. They can reply in their own app. Calls stay on Jokuh.',['Jokuh','Bluetooth','Bitchat']],
 LoRa:['Beyond Bluetooth range.','A nearby Jokuh phone can share its paired radio. Your short text can then travel over LoRa to another radio and reach a Jokuh chat. Both ends need radio access.',['You','Radio','Radio','Jokuh']]
}
function choose(person){
 const [title,detail,nodes]=notes[person.net]
 label.textContent=title;copy.textContent=detail
 pane.querySelector('.channel').textContent=person.name
 host.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.route===person.id))
 trail.replaceChildren()
 nodes.forEach((node,i)=>{
   if(i){const line=document.createElement('i');line.style.animationDelay=(i-1)*.5+'s';trail.append(line)}
   const span=document.createElement('span');span.textContent=node;trail.append(span)
 })
 pane.querySelector('details').hidden=person.net!=='LoRa'
}
const motion = matchMedia('(prefers-reduced-motion: reduce)')
let visible=false, paused=false, control, dispose, selected=people[0]
function syncPulse(){
  if(visible && !dispose){
    dispose=mount(host,people,person=>{selected=person; choose(person)},fn=>{control=fn})
    choose(selected)
  }
  toggle.hidden=motion.matches
  control?.(visible && !paused && !document.hidden && !motion.matches && !document.querySelector('dialog[open]'))
}
toggle.onclick=()=>{
  paused=!paused
  toggle.title=paused?'Resume pulse':'Pause pulse'
  toggle.setAttribute('aria-label',toggle.title)
  toggle.querySelector('path').setAttribute('d',paused?'M5 3L17 10L5 17Z':'M5 3h3v14H5zM12 3h3v14h-3z')
  syncPulse()
}
document.addEventListener('visibilitychange',syncPulse)
const dialogs=new MutationObserver(syncPulse)
document.querySelectorAll('dialog').forEach(d=>dialogs.observe(d,{attributes:true,attributeFilter:['open']}))
motion.addEventListener('change',()=>{
  dispose?.()
  dispose=control=undefined
  syncPulse()
})
const resize=new ResizeObserver(([entry])=>host.style.setProperty('--scale',entry.contentRect.width/310))
resize.observe(host.parentElement)
new IntersectionObserver(([e])=>{
  visible=e.isIntersecting && e.intersectionRatio>=.1
  syncPulse()
},{threshold:[0,.1]}).observe(host.parentElement)
