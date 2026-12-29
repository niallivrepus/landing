const link = document.querySelector('#agent .cta')
const dialog = document.createElement('dialog')
dialog.id = 'meet-cast'
dialog.setAttribute('aria-labelledby', 'cast-name')
dialog.innerHTML = `
  <form method="dialog"><button aria-label="Close portraits">×</button></form>
  <img alt="" src="cast/q-zuri-2.webp">
  <div class="cast-switch">
    <button aria-label="Previous OO Villain">‹</button>
    <h2 id="cast-name" aria-live="polite">Zuri</h2>
    <button aria-label="Next OO Villain">›</button>
  </div>
  <a>Customize your OO →</a>`
document.body.append(dialog)
const names = ['Zuri', 'Sunita', 'Lorenzo', 'Ada', 'Orlando', 'Cameron', 'Celeste']
let index = 0
function turn(step) {
  index = (index + step + names.length) % names.length
  const builder = new URL(link.href)
  builder.searchParams.set('villain', names[index].toLowerCase())
  dialog.querySelector('a').href = builder.href
  dialog.querySelector('h2').textContent = names[index]
  dialog.querySelector('img').src = 'cast/q-' + names[index].toLowerCase() + '-2.webp'
}
turn(0)
const [prev,next] = dialog.querySelectorAll('.cast-switch button')
prev.onclick = () => turn(-1)
next.onclick = () => turn(1)
dialog.onkeydown = event => {
  if(event.key === 'ArrowLeft') turn(-1)
  if(event.key === 'ArrowRight') turn(1)
}
link.setAttribute('aria-haspopup','dialog')
link.onclick = event => {
  event.preventDefault()
  dialog.showModal()
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    dialog.querySelector('img').animate([{transform:'scale(.8)',opacity:0},{transform:'none',opacity:1}], {duration:350,easing:'ease-out'})
}
