// Adapted from the personal portal's invitation.js. Keep the original five gaze poses.
const scene = document.querySelector('.vision-cast')
const section = scene.parentElement
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const cast = [
  ['celeste',40,42,25,.28], ['cameron',60,42,25,.28],
  ['orlando',14,71,33,.68], ['ada',86,71,33,.68],
  ['lorenzo',30,66,42,.9], ['sunita',70,66,42,.9], ['zuri',50,63,54,1]
]
let faces, timer, visible, start, target, moved
function portrait([name,x,y,size,light]) {
  const box=document.createElement('div')
  box.style.cssText='left:'+x+'%;top:'+y+'%;width:'+size+'%;opacity:'+light
  const frames=[0,1,2,3,4].map(i=>{
    const img=new Image()
    img.alt=''
    img.style.opacity=i===2?1:0
    img.src=new URL('q-'+name+'-'+i+'.webp',import.meta.url)
    box.append(img)
    return img
  })
  scene.append(box)
  return {frames,x,pose:2}
}
function gaze(){
  const t=performance.now()
  const point=t-moved<4000?target:50+42*Math.sin((t-start)/1900)
  for(const f of faces){
    const wanted=Math.max(0,Math.min(4,2+Math.round((point-f.x)/15)))
    if(wanted===f.pose)continue
    const next=f.pose+Math.sign(wanted-f.pose)
    if(!f.frames[next].naturalWidth)continue
    f.frames[f.pose].style.opacity=0
    f.frames[next].style.opacity=1
    f.pose=next
  }
}
function sync(){
  clearInterval(timer)
  if(!visible||document.hidden)return
  faces??=cast.map(portrait)
  if(calm.matches)return
  start=performance.now()
  timer=setInterval(gaze,145)
}
section.addEventListener('pointermove',e=>{
  target=e.clientX/innerWidth*100
  moved=performance.now()
},{passive:true})
document.addEventListener('visibilitychange',sync)
calm.addEventListener('change',sync)
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(scene)
