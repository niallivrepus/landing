const hero=document.querySelector('main')
const film=hero.querySelector('.night-film')
const control=hero.querySelector('.film-toggle')
const portrait=matchMedia('(max-width:650px)')
const reduce=matchMedia('(prefers-reduced-motion:reduce)')
let paused=reduce.matches||!!navigator.connection?.saveData
let visible=false
function render(){
  control.setAttribute('aria-label',paused?'Play background video':'Pause background video')
  control.querySelector('path').setAttribute('d',paused?'M4 2l10 6-10 6z':'M4 2h3v12H4zm5 0h3v12H9z')
  const active=visible&&!document.hidden&&hero.dataset.id==='0'&&!hero.classList.contains('down')&&!document.querySelector('dialog[open]')
  if(!active||paused){film.pause();return}
  const url=portrait.matches?'city-m.mp4?v=slow3':'city-d.mp4?v=slow3'
  if(film.getAttribute('src')!==url){
    film.classList.remove('ready')
    film.src=url
  }
  film.muted=true
  film.play().catch(error=>{
    if(error.name==='NotAllowedError'){paused=true;render()}
  })
}
film.onplaying=()=>film.classList.add('ready')
film.onerror=()=>{film.classList.remove('ready');control.hidden=true}
control.onclick=()=>{paused=!paused;render()}
control.hidden=false
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;render()}).observe(hero)
const observer=new MutationObserver(render)
observer.observe(hero,{attributes:true,attributeFilter:['class','data-id']})
document.querySelectorAll('dialog').forEach(el=>observer.observe(el,{attributes:true,attributeFilter:['open']}))
document.addEventListener('visibilitychange',render)
portrait.addEventListener('change',render)
reduce.addEventListener('change',()=>{paused=reduce.matches;render()})

const story=hero.querySelector('.local-story')
function cue(){
  const t=film.currentTime
  const beat=t<6.15||t>13.5?'quiet':t<9.35?'ask':'reply'
  if(story.dataset.beat!==beat)story.dataset.beat=beat
}
film.addEventListener('timeupdate',cue)
film.addEventListener('emptied',cue)

// Sync one short decode with the first block of windows going dark.
// Keep the real text intact inside the live region for assistive technology.
const label=hero.querySelector('article small')
const original=label.textContent
const cipher=document.createElement('span')
cipher.setAttribute('aria-hidden','true')
cipher.className='cipher'
const glyphs='01XZ7K39V+<>/#'
let decoding,armed=true
function clearCipher(){
  clearInterval(decoding)
  cipher.remove()
}
function decode(){
  let frame=0
  function step(){
    if(!cipher.isConnected||film.paused||reduce.matches||document.hidden||frame>=16){
      clearCipher()
      return
    }
    const edge=frame*1.8
    cipher.textContent=Array.from(original,(ch,i)=>
      ch===' '||ch==='·'||i<edge-6||i>edge?ch:glyphs[Math.floor(Math.random()*glyphs.length)]
    ).join('')
    frame++
  }
  label.append(cipher)
  step()
  decoding=setInterval(step,48)
}
film.addEventListener('timeupdate',()=>{
  if(film.currentTime<1)armed=true
  if(!armed||film.currentTime<4.55||film.currentTime>5.12)return
  armed=false
  if(!reduce.matches&&!film.paused&&visible&&label.textContent===original)decode()
})
film.addEventListener('pause',clearCipher)
film.addEventListener('emptied',clearCipher)
