const plan=document.querySelector('.meet')
if(plan){
 const send=plan.querySelector('button'),status=plan.querySelector('output')
 plan.oninput=()=>{status.textContent=''}
 send.onclick=async()=>{
  const inputs=[...plan.querySelectorAll('input')]
  for(const input of inputs){
   input.setCustomValidity(input.value.trim()?'':'Fill in this detail first.')
   if(!input.reportValidity())return
  }
  const [spot,time,backup]=inputs.map(i=>i.value.trim())
  const text='Going solo too? Meet me at '+spot+' — '+time+'. If we miss each other, '+backup+'. Want to join?'
  try{await navigator.clipboard.writeText(text);status.textContent='Copied. Paste this into your chat.'}
  catch{status.textContent='Select and copy this message. '+text}
 }
}
const fitting=document.querySelector('.fit')
if(fitting){
 const image=fitting.querySelector('img'),wear=fitting.querySelector('.action'),looks=[...fitting.querySelectorAll('.looks button')]
 let look=2,on=false
 function draw(){
  image.src=(8+look*48+(on?24:0))+'.webp'
  image.alt='Sunita in '+looks[look].textContent+(on?' wearing Solstice':', barefoot')
  looks.forEach((b,i)=>b.setAttribute('aria-pressed',i===look))
  wear.textContent=on?'Go barefoot':'Try on Solstice'
  wear.setAttribute('aria-pressed',on)
 }
 looks.forEach((b,i)=>b.onclick=()=>{look=i;draw()})
 wear.onclick=()=>{on=!on;draw()}
}
