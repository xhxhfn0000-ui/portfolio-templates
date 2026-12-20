// This file is loaded only by the separate necklace transition preview.
const demoOverlay = document.querySelector('.necklace-demo')
const demoPhoto = demoOverlay.querySelector('.necklace-demo-photo')
const demoWash = demoOverlay.querySelector('.necklace-demo-wash')
const demoModel = demoOverlay.querySelector('.necklace-demo-model')
const demoCanvas = demoModel.querySelector('canvas')
const demoPlay = document.querySelector('.necklace-demo-play')
const demoBack = demoOverlay.querySelector('.necklace-demo-back')
const demoCard = document.querySelector('#collection [data-product="0"]')
const demoCardPhoto = demoCard.querySelector('.photo')
const demoNote = document.querySelector('.necklace-demo-note')
let demoDraw
let demoOrigin = null
let demoTarget = 0
let demoProgress = 0
let demoAnimation = 0

function demoEase(value,from,to) {
  const t=Math.max(0,Math.min(1,(value-from)/(to-from)))
  return t*t*(3-2*t)
}

function renderNecklaceDemo() {
  demoAnimation=0
  demoProgress+=(demoTarget-demoProgress)*.17
  if (Math.abs(demoTarget-demoProgress)<.0006) demoProgress=demoTarget
  if (!demoProgress && !demoTarget) {
    demoOverlay.hidden=true
    demoNote.style.visibility=''
    demoOrigin=null
    return
  }
  const width=innerWidth
  const height=innerHeight
  const ratio=(demoPhoto.naturalWidth/demoPhoto.naturalHeight)||16/9
  const imageWidth=Math.min(width,height*ratio)
  const imageHeight=imageWidth/ratio
  const artX=(width-imageWidth)/2
  const artY=(height-imageHeight)/2
  const float=demoEase(demoProgress,0,.66)
  const dissolve=demoEase(demoProgress,.53,.91)
  const from=demoOrigin
  const endWidth=imageWidth*.25
  const endHeight=imageHeight*.48
  const endX=artX+imageWidth*.345-endWidth*.5
  const endY=artY+imageHeight*.54-endHeight*.5
  const between=(a,b)=>a+(b-a)*float
  const w=between(from.width,endWidth)
  const h=between(from.height,endHeight)
  demoModel.style.width=w+'px'
  demoModel.style.height=h+'px'
  demoModel.style.transform='translate('+between(from.x,endX)+'px,'+between(from.y,endY)+'px)'
  demoModel.style.opacity=1-dissolve
  demoPhoto.style.opacity=dissolve
  demoWash.style.opacity=demoEase(demoProgress,0,.48)

  if (demoDraw && dissolve<1) {
    const cw=Math.round(w*1.4)
    const ch=Math.round(h*1.4)
    if (demoCanvas.width!==cw) demoCanvas.width=cw
    if (demoCanvas.height!==ch) demoCanvas.height=ch
    demoDraw([0,0,0,1],0,0,-.10*Math.sin(float*Math.PI),.03*float)
  }
  if (demoProgress!==demoTarget) demoAnimation=requestAnimationFrame(renderNecklaceDemo)
}

function setNecklaceDemo(amount) {
  demoTarget=Math.max(0,Math.min(1,amount))
  if (demoTarget>0 && demoOverlay.hidden) {
    demoOrigin=demoCardPhoto.getBoundingClientRect()
    if (demoDraw===undefined) {
      try { demoDraw=makeJewel(demoCanvas) } catch { demoDraw=null }
    }
    demoNote.style.visibility='hidden'
    demoOverlay.hidden=false
  }
  if (!demoAnimation && demoOrigin) demoAnimation=requestAnimationFrame(renderNecklaceDemo)
}

window.addEventListener('wheel',event=>{
  const onCard=event.target instanceof Element && demoCard.contains(event.target)
  if (demoOverlay.hidden && (!onCard || event.deltaY<=0 || demoCard.closest('[inert]'))) return
  event.preventDefault()
  const pixels=event.deltaY*(event.deltaMode===1 ? 16 : event.deltaMode===2 ? innerHeight : 1)
  setNecklaceDemo(demoTarget+pixels/480)
},{passive:false})

demoPlay.onclick=()=>setNecklaceDemo(1)
demoBack.onclick=()=>setNecklaceDemo(0)
window.addEventListener('keydown',event=>{
  if (event.key==='Escape' && !demoOverlay.hidden) setNecklaceDemo(0)
})
function startAtCollection() {
  const destination=demoCard.closest('.pinned') ? document.querySelector('#collection-stop') : demoCard.closest('#collection')
  destination.scrollIntoView({block:'start',behavior:'instant'})
  followScroll()
}
if(document.readyState==='complete') startAtCollection()
else window.addEventListener('load',startAtCollection,{once:true})
