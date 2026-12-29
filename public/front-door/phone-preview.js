(()=>{
 const profile=document.querySelector('#company-profile')
 profile.querySelector('p').textContent=document.querySelector('#company p').textContent
 document.querySelector('.profile-link').onclick=()=>profile.showModal()
 const viewer=document.querySelector('#phone-view')
 const fit=new ResizeObserver(entries=>{
   for(const {target,contentRect} of entries){
     const screen=target.querySelector('iframe')
     if(screen && contentRect.width)screen.style.transform='scale('+contentRect.width/390+')'
   }
 })
 fit.observe(viewer.querySelector('.phone-screen'))
 const radio=document.querySelector('#radio'),toggle=document.querySelector('#motion')
 const frames=[...radio.querySelectorAll('iframe')],links=[...radio.querySelectorAll('.airwave')]
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const ready=new Set()
 let stage=0,count=4,visible=false,paused=false,timer,remaining=500,deadline=0
 const state=[{count:4,letters:0},{count:4,letters:0}]
 function update(frame){
   const index=frame.dataset.src.includes('receiver')?1:0
   frame.contentWindow?.postMessage({type:'radio-preview',...state[index]},location.origin)
 }
 function paint(){
   frames.forEach(update)
   const big=viewer.querySelector('iframe')
   if(big)update(big)
 }
 function tick(){
   timer=undefined
   const sender=count%2===0?1:0
   const path=sender?[...links].reverse():links
   radio.classList.toggle('reverse',sender===1)
   if(stage<23){
     state[sender].letters=++stage
     remaining=stage===23?300:52
   }else if(stage<26){
     state[sender]={count:count+1,letters:0}
     const hop=stage++-23
     remaining=hop===1?1150:670
     if(hop)path[hop-1].classList.remove('active')
     path[hop].style.setProperty('--hop',remaining+'ms')
     path[hop].classList.add('active')
   }else if(stage===26){
     path[2].classList.remove('active')
     state[1-sender]={count:++count,letters:0}
     stage=count===8?27:0
     remaining=count===8?3600:1300
   }else{
     count=4
     stage=0
     state.forEach(s=>{s.count=count;s.letters=0})
     remaining=1100
   }
   paint()
   schedule()
 }
 function schedule(){
   const run=(visible||viewer.open)&&ready.size===2&&!paused&&!motion.matches&&!document.hidden&&!radio.hidden
   radio.classList.toggle('paused',!run)
   if(run&&timer===undefined){
     deadline=performance.now()+remaining
     timer=setTimeout(tick,remaining)
   }else if(!run&&timer!==undefined){
     remaining=Math.max(0,deadline-performance.now())
     clearTimeout(timer)
     timer=undefined
   }
 }
 function preference(){
   toggle.hidden=motion.matches
   links.forEach(line=>line.classList.remove('active'))
   stage=0
   count=motion.matches?8:4
   state.forEach(s=>{s.count=count;s.letters=0})
   paint()
   schedule()
 }
 toggle.onclick=()=>{
   paused=!paused
   toggle.textContent=paused?'▶':'Ⅱ'
   toggle.setAttribute('aria-label',paused?'Resume conversation':'Pause conversation')
   schedule()
 }
 motion.addEventListener('change',preference)
 document.addEventListener('visibilitychange',schedule)
 new IntersectionObserver(([entry])=>{
   visible=entry.intersectionRatio>.15
   schedule()
 },{threshold:[0,.16]}).observe(radio.querySelector('.crossing'))
 new MutationObserver(schedule).observe(radio,{attributes:true,attributeFilter:['hidden']})
 preference()
 for(const phone of document.querySelectorAll('.handset .phone-screen')){
 const frame=phone.querySelector('iframe')
 fit.observe(phone)
 frame.onload=()=>{if(frame.hasAttribute('src')){ready.add(frame);update(frame);schedule()}}
 new IntersectionObserver(([entry],observer)=>{
   if(entry.isIntersecting){
     frame.src=frame.dataset.src
     observer.disconnect()
   }
 }).observe(phone)
 phone.querySelector('button').onclick=()=>{
   const expanded=frame.cloneNode()
   expanded.onload=()=>update(expanded)
   expanded.loading='eager'
   expanded.src=frame.dataset.src
   viewer.querySelector('.phone-screen').replaceChildren(expanded)
   viewer.showModal();schedule()
 }
 }
 viewer.onclose=()=>{viewer.querySelector('.phone-screen').replaceChildren();schedule()}
})()
