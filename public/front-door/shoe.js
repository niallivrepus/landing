// Keep the Armory GPU context out of collapsed stories and search results.
for (const stage of document.querySelectorAll('.shoe-stage')) {
  let frame
  const observe = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !frame) {
      frame = document.createElement('iframe')
      frame.title = 'Solstice 3D sneaker. Drag to rotate or use the arrow buttons.'
      frame.src = stage.dataset.model
      frame.addEventListener('load', () => {
        if(frame) stage.querySelector('img').hidden = true
      }, {once:true})
      stage.append(frame)
    } else if (!entry.isIntersecting && frame) {
      frame.remove()
      frame = null
      stage.querySelector('img').hidden = false
    }
  }, {rootMargin:'120px'})
  observe.observe(stage)
}
