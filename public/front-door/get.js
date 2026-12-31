const dialog=document.querySelector('#install')
const devices=dialog.querySelectorAll('[data-os]')
const ua=navigator.userAgent
const current=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1)?'ios':/Android/.test(ua)?'android':/Macintosh|Mac OS X/.test(ua)?'mac':'web'
const desktop=['mac','web'].includes(current)
const options={
  ios:['https://testflight.apple.com/join/tjudrA2u','Join on TestFlight ↗','Install Jokuh through TestFlight. Text over Bluetooth, call over direct Wi-Fi and download Pocket OO on supported devices.','iPhone & iPad · Beta'],
  android:['https://www.jokuh.com/downloads/Jokuh.apk','Download for Android ↓','Install the APK. Text nearby over Bluetooth. Calls use shared Wi-Fi or a hotspot, even without internet.','APK · In development: Pocket OO and direct calls on supported Android devices.'],
  mac:['https://www.jokuh.com/downloads/Jokuh.dmg','Download for Mac ↓','Drag Jokuh from the DMG to Applications. Text over Bluetooth, call over direct Wi-Fi and download Pocket OO on supported Macs.','DMG'],
  web:['https://app.jokuh.com/','Open Jokuh ↗','Connect online in your browser. For nearby calls and texts without internet, install the app.','No download required']
}
function choose(os){
  devices.forEach(button=>{
    const expanded=button.dataset.os===os
    button.setAttribute('aria-expanded',String(expanded))
    button.nextElementSibling.inert=!expanded
  })
}
devices.forEach(button=>{
  const os=button.dataset.os
  const [url,label,help,format]=options[os]
  const panel=document.createElement('div')
  const id='install-'+os
  panel.className='delivery'
  button.setAttribute('aria-controls',id)
  const scan=desktop&&['ios','android'].includes(os)
  if(scan){
    const qr=new Image(108,108)
    qr.src=os+'.svg'
    qr.alt=os==='ios'?'Scan to open TestFlight':'Scan to download the Android APK'
    panel.append(qr)
  }
  const body=document.createElement('div')
  const instructions=document.createElement('p')
  instructions.textContent=(scan?(os==='ios'?'Scan with your iPhone or iPad. ':'Scan with your Android phone. '):'')+help
  const link=document.createElement('a')
  link.href=url
  link.textContent=label
  const meta=document.createElement('div')
  meta.textContent=format
  body.append(instructions,link,meta)
  panel.append(body)
  const fold=document.createElement('div')
  const clip=document.createElement('div')
  fold.className='device-fold'
  fold.inert=true
  fold.id=id
  clip.append(panel)
  fold.append(clip)
  button.after(fold)
  button.onclick=()=>choose(fold.inert?os:null)
})
function openDownloads(){
  choose(current)
  dialog.showModal()
  dialog.scrollTop=0
}
document.querySelectorAll('.get').forEach(b=>{
  b.setAttribute('aria-haspopup','dialog')
  b.onclick=openDownloads
})
dialog.onclick=e=>{
  if(e.target!==dialog)return
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
}
const requested = new URLSearchParams(location.search).get('get')
if(requested==='1'||Object.hasOwn(options,requested)){
  openDownloads()
  if(requested!=='1')choose(requested)
}
