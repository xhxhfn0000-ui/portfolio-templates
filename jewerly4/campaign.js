// Curves share a scalar timeline so an interrupted transformation can reverse
// from the exact geometry on screen, including halfway through a drag.
const hero = document.querySelector('.hero')
const stage = hero.querySelector('.stage')
let canvas = stage.querySelector('canvas')
const shadow = hero.querySelector('.shadow')
const playback = hero.querySelector('.playback')
const progress = playback.querySelector('.timer')
const labels = [...hero.querySelectorAll('.forms button')]
const explore = hero.querySelector('.explore')
const controls = [...document.querySelectorAll('[data-piece]')]
const countForms = labels.length
const formOrder = [0,2,1,3]
const wrap = n => ((n % countForms) + countForms) % countForms
const smooth = t => t*t*(3-2*t)
const holdTime = 1900
const morphTime = 2100
let paused = reducedMotion.matches
let visible = false
let gesture = null
let motion = null
let position = 3
let elapsed = 0
let current = -1
let time = 0
let lastTime = 0
let request = 0
let tiltX=0, tiltY=0, targetX=0, targetY=0
hero.addEventListener('pointermove',event=>{
  if (event.pointerType!=='mouse' || reducedMotion.matches) return
  const rect=stage.getBoundingClientRect()
  targetX=Math.max(-.19,Math.min(.19,((event.clientX-rect.left)/rect.width-.5)*.38))
  targetY=((event.clientY-rect.top)/rect.height-.5)*.14
  schedule()
})
hero.onpointerleave=()=>{ targetX=targetY=0; schedule() }
let necklacePose=necklaceAt(0)
let wear=0
let draw
try { draw = makeJewel(canvas) } catch (error) { console.warn(error) }
const hasLive3D = Boolean(draw)
if (!draw) {
  const replacement = canvas.cloneNode()
  canvas.replaceWith(replacement)
  canvas = replacement
  draw = preparedFrames(canvas)
}

// WebGL-disabled browsers use the same geometry, pre-rendered at 40
// intervals per transformation. Only keep the nearby sheets decoded.
function preparedFrames(surface) {
  const ctx = surface.getContext('2d')
  const cache = new Map()
  let wanted = 0
  let paint
  function load(sheet) {
    if (!cache.has(sheet)) {
      const img = new Image()
      cache.set(sheet,img)
      img.onload = () => { if (sheet===wanted) paint() }
      img.src = 'motion/' + sheet + '.webp'
    }
    return cache.get(sheet)
  }
  let previous = ''
  return ([b,r,h,c],time,pos,yaw,pitch,wear,pose,detailView) => {
    const frame = detailView
      ? 160+Math.round(detailView.turn*40)%40
      : Math.round(wrap(pos)*40)%160
    const {width,height} = surface
    const key = frame+'-'+width+'-'+height
    if (key===previous) return
    previous = key
    wanted = Math.floor(frame/10)
    const img = load(wanted)
    for(const id of cache.keys()) {
      const distance = Math.abs(id-wanted)
      if(distance>1 && distance<15) cache.delete(id)
    }
    const firstSheet = detailView ? 16 : 0
    const sheetCount = detailView ? 4 : 16
    load(firstSheet+(wanted-firstSheet+1)%sheetCount)
    load(firstSheet+(wanted-firstSheet+sheetCount-1)%sheetCount)
    paint = () => {
      const size=3.95*b+2.54*r+1.87*h+2.31*c
      const extent=2.7+3.55*b*r+.18*h+.46*c*b-.56*h*r
      const H = height*Math.min(width/height/size,1/extent)/Math.min(4/3/size,1/extent)
      const W = H*4/3
      const x = (width-W)/2, y = (height-H)*.44
      const sx = frame%5*896, sy = Math.floor(frame%10/5)*672
      ctx.clearRect(0,0,width,height)
      // Carry the chain through the upper edge on tall, narrow displays.
      if (y>0 && c>.4) {
        const top = y*Math.min(1,(c-.4)*4)
        ctx.drawImage(img,sx,sy,896,168,x,y-top,W,H/4+top)
        ctx.drawImage(img,sx,sy+168,896,504,x,y+H/4,W,H*.75)
      } else {
        ctx.drawImage(img,sx,sy,896,672,x,y,W,H)
      }
    }
    if(img.naturalWidth) paint()
  }
}

const formName = hero.querySelector('h1 em')
const number = hero.querySelector('#number')
function selectLabel(index) {
  if (current === index) return
  current = index
  number.textContent = String(wrap(index+1)+1).padStart(2,'0')
  formName.textContent = labels[index].textContent
  if (!reducedMotion.matches) formName.animate(
    [{opacity:.2, transform:'translateY(9px)'},{opacity:1, transform:'none'}],
    {duration:380,easing:'ease-out'}
  )
  const piece = labels[index].dataset.piece
  controls.forEach(b => b.setAttribute('aria-current',b.dataset.piece === piece))
  const title = document.querySelector('nav [data-piece="'+piece+'"]').textContent.toLowerCase()
  explore.dataset.id = piece
  explore.setAttribute('aria-label','Explore ' + title)
  explore.querySelector('span').textContent = 'Shop ' + title
  stage.setAttribute('aria-label',labels[index].textContent + ' · Change jewelry shape')
}

function render(view = null) {
  const start = Math.floor(position)
  const t = smooth(position-start)
  const weights = [0,0,0,0]
  weights[formOrder[wrap(start)]] = 1-t
  weights[formOrder[wrap(start+1)]] = t
  selectLabel(wrap(Math.round(position)))
  tiltX += (targetX-tiltX)*.085
  tiltY += (targetY-tiltY)*.085
  draw(weights,time,position,view?.yaw ?? tiltX,view?.pitch ?? tiltY,wear,necklacePose,view)
  const [b,r,e,n]=weights
  shadow.style.transform = 'scale(' + (.94*b+.49*r+.28*e+.37*n) + ',' + (1-.1*Math.sin(time*1.35)) + ')'
  shadow.style.opacity = .9-.5*n
  progress.style.strokeDashoffset = tracking ? 1-lastScroll : 1 - (motion ? (holdTime + motion.fraction*morphTime) : elapsed)/(holdTime+morphTime)
}

function transformTo(target) {
  tracking=false
  const distance = Math.abs(position-target)
  elapsed = 0
  motion = distance > .0001 ? {
    start:position, target, fraction:0, duration:morphTime*Math.min(1.3,distance), frozen:false
  } : null
  if (reducedMotion.matches || !motion) {
    position = wrap(target)
    motion = null
  }
  render()
  schedule()
}
function advance(step) {
  transformTo(step>0 ? Math.floor(position+.005)+1 : Math.ceil(position-.005)-1)
}
let zoom = reducedMotion.matches ? 1 : -1
const journey = document.querySelector('.journey')
const pinned = journey.querySelector('.pinned')
let scrollStart = 0
let scrollOrigin = 0
let lastScroll = 0
let tracking = false
let collectionReady = reducedMotion.matches
const galleryHold = .68
const rotateLength = 2.8   // 360° 회전 구간(화면 수)
const explodeLength = 1.6  // 회전 뒤 반지가 부품으로 나뉘었다 합쳐지는 구간(화면 수). style.css의 .journey 높이도 같이 늘렸다.
const studyLength = rotateLength+explodeLength
const rotateEnd = .67      // showRingStudy 값에서 회전이 끝나는 지점
// 컬렉션 다음 맞춤 제작 영역의 진행도(0~1). 카드에 커서를 올려 3D가 보일 때만 이어진다(bespoke-areas.js).
let areaProgress = 0
const desktopStudy = matchMedia('(prefers-reduced-motion: no-preference)')
let studying = false
function followScroll() {
  if (drawer.open || reducedMotion.matches) return
  const height=pinned.offsetHeight
  const paperLength = height * 0.82
  const revealDistance = -journey.getBoundingClientRect().top
  revealPaper(revealDistance / paperLength)
  const distanceScrolled = revealDistance - height * 1.27
  updateZoom(Math.max(0, Math.min(1,distanceScrolled/height)))
  const galleryDistance = distanceScrolled - height
  if (zoom===1) revealCollection(galleryDistance / (height * galleryHold))
  const room = desktopStudy.matches && bespokeAreas ? bespokeAreas.roomLength() : 0
  const length = journey.offsetHeight-(3.27+galleryHold+(desktopStudy.matches ? studyLength+room : 0))*height
  if (length<=0) return
  const fraction = Math.min(1,Math.max(0,(galleryDistance-height*galleryHold)/length))
  if (desktopStudy.matches) {
    const studyProgress = (galleryDistance-height*galleryHold-length)/(height*studyLength)
    areaProgress = bespokeAreas ? bespokeAreas.update(Math.max(0,(studyProgress-1)*studyLength)) : 0
    // 스크롤 진행도 → 장면 값. 회전(0~.67)은 원래 속도 그대로, 끝나면 그 자리에서 분해 구간(값 고정), 이어서 컬렉션으로 내려앉는다.
    const r = Math.min(1,studyProgress)
    const a = rotateLength*rotateEnd/studyLength, b = a+explodeLength/studyLength
    const value = r<a ? r/a*rotateEnd : r<b ? rotateEnd : rotateEnd+(r-b)/(1-b)*(1-rotateEnd)
    showRingStudy(r<0 ? r : value, r<a ? 0 : r<b ? (r-a)/(b-a) : 1)
    if (studying) return
  }
  if (fraction===lastScroll) return
  if (zoom<1) {lastScroll=0;return}
  // Align the scroll path to the current pose, even when autoplay is between forms.
  if (!tracking) {
    scrollOrigin = lastScroll
    scrollStart = position-lastScroll*(countForms-1)
  }
  tracking = fraction>0
  motion=null
  elapsed=0
  const distance = Math.abs(fraction-scrollOrigin)*(countForms-1)
  const correction = (Math.round(scrollStart)-scrollStart)*smooth(Math.min(1,distance))
  position=wrap(scrollStart + correction + fraction*(countForms-1))
  lastScroll=fraction
  render()
  schedule()
}
window.addEventListener('scroll',followScroll,{passive:true})
window.addEventListener('resize',followScroll)
function schedule() {
  if (zoom<1 || !collectionReady || studying || request || !visible || drawer.open || document.hidden || gesture || (paused && (!motion || motion.frozen))) return
  request = requestAnimationFrame(tick)
}
function tick(now) {
  request = 0
  const dt = lastTime ? Math.min(68,now-lastTime) : 0
  lastTime = now
  if (zoom<1 || !collectionReady || studying || !visible || document.hidden || drawer.open || gesture || motion?.frozen) return
  if (!paused || motion) time += dt/1000
  if (motion) {
    motion.fraction = Math.min(1,motion.fraction+dt/motion.duration)
    position = motion.start + (motion.target-motion.start)*motion.fraction
    if (motion.fraction===1) {
      position = wrap(motion.target)
      motion = null
      elapsed = 0
    }
  } else if (!paused && !tracking) {
    elapsed += dt
    if (elapsed >= holdTime) {
      advance(1)
      return
    }
  }
  render()
  schedule()
}

function resize() {
  const density = Math.min(2.5,Math.max(1.5,devicePixelRatio),2600/stage.clientWidth)
  const width = Math.round(stage.clientWidth*density)
  const height = Math.round(stage.clientHeight*density)
  if(canvas.width!==width) canvas.width = width
  if(canvas.height!==height) canvas.height = height
  render()
}
function setPaused(value) {
  paused = value
  if (motion) motion.frozen = paused
  playback.classList.toggle('stopped',paused)
  playback.setAttribute('aria-label',paused ? 'Play transformation' : 'Pause transformation')
  lastTime = 0
  schedule()
}
playback.onclick = () => {
  tracking=false
  setPaused(!paused)
}
reducedMotion.addEventListener('change',()=>{
  setPaused(reducedMotion.matches)
  if(reducedMotion.matches) { revealPaper(1); updateZoom(1) }
  else followScroll()
})
controls.forEach(button => button.onclick = () => {
  if (studying && !header.inert) {
    detail(Number(button.dataset.piece))
    return
  }
  const index = labels.findIndex(item => item.dataset.piece===button.dataset.piece)
  const target = index + countForms*Math.round((position-index)/countForms)
  transformTo(target)
})
hero.onkeydown = event => {
  if (!['ArrowRight','ArrowLeft'].includes(event.key)) return
  event.preventDefault()
  advance(event.key==='ArrowRight'?1:-1)
}
let dragged=false
stage.onpointerdown = event => {
  if (event.button!==0 || !event.isPrimary) return
  dragged=false
  gesture={id:event.pointerId,start:event.clientX,origin:position}
  stage.setPointerCapture(event.pointerId)
}
stage.onpointermove = event => {
  if (gesture?.id!==event.pointerId) return
  const delta = gesture.start-event.clientX
  if (!dragged && Math.abs(delta)<6) return
  dragged=true
  motion=null
  position=gesture.origin+delta/Math.min(stage.clientWidth*.55,430)
  render()
}
function release(event) {
  if (gesture?.id!==event.pointerId) return
  const dx=position-gesture.origin
  const origin=gesture.origin
  gesture=null
  if (dragged) {
    const shift=Math.abs(dx)>.12 && Math.abs(dx)<.5 ? Math.sign(dx) : Math.round(dx)
    transformTo(Math.round(origin)+shift)
  } else schedule()
}
stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=release
stage.onclick=event=>{ if(!dragged || !event.detail)advance(1) }
new ResizeObserver(resize).observe(stage)
new IntersectionObserver(([entry])=>{
  visible = entry.isIntersecting
  lastTime=0
  schedule()
}).observe(hero)
document.addEventListener('visibilitychange',schedule)
new MutationObserver(schedule).observe(drawer,{attributes:true,attributeFilter:['open']})
canvas.addEventListener('webglcontextlost',event=>event.preventDefault())
canvas.addEventListener('webglcontextrestored',()=>{
  draw=makeJewel(canvas)
  render()
})
resize()
setPaused(paused)

const signature = document.querySelector('.signature')
signature.replaceChildren(...Array.from(signature.textContent,(letter,i)=>{
  const span=document.createElement('span')
  span.textContent=letter
  span.style.setProperty('--order',i)
  return span
}))
const film = document.querySelector('.film video')
const filmControl = document.querySelector('.film-control')
let filmVisible = false
let filmPaused = reducedMotion.matches
function syncFilm() {
  if (paperProgress<.23 || zoom>0 || filmPaused || !filmVisible || document.hidden || drawer.open) film.pause()
  else film.play().catch(updateFilmControl)
}
function updateFilmControl(){
  filmControl.classList.toggle('playing',!film.paused)
  filmControl.setAttribute('aria-label',film.paused?'Play film':'Pause film')
}
film.onplay=film.onpause=updateFilmControl
filmControl.onclick=()=>{ filmPaused=!film.paused; syncFilm() }
new IntersectionObserver(([entry])=>{
  filmVisible=entry.isIntersecting
  syncFilm()
}).observe(film)
new MutationObserver(syncFilm).observe(drawer,{attributes:true,attributeFilter:['open']})
document.addEventListener('visibilitychange',syncFilm)
reducedMotion.addEventListener('change',()=>{ filmPaused=reducedMotion.matches; syncFilm() })

const paper = document.querySelector('.paper-opening')
const paperFrame = paper.querySelector('.paper-frame')
const paperFrames = []
let paperProgress = reducedMotion.matches ? 1 : 0

if (!reducedMotion.matches) {
  for (let frame = 0; frame <= 108; frame += 2) {
    const image = new Image()
    image.src = 'story/paper/' + frame + '.webp'
    paperFrames.push(image)
    image.addEventListener('load', () => revealPaper(paperProgress), {once:true})
  }
}

function revealPaper(progress) {
  const previous = paperProgress
  paperProgress = Math.max(0,Math.min(1,progress))
  paper.hidden = paperProgress===1
  paper.inert = paperProgress>.38
  const frame = Math.round(Math.min(1,paperProgress/.73)*54)
  const image = paperFrames[frame]
  if (image?.naturalWidth && paperFrame.src!==image.src) paperFrame.src=image.src
  paper.style.setProperty('--paper-open',1+3.8*smooth(Math.max(0,(paperProgress-.7)/.3)))
  paper.style.setProperty('--paper-opacity',1-Math.max(0,(paperProgress-.8)/.2))
  paper.style.setProperty('--mark-opacity',1-Math.min(1,paperProgress/.35))
  if ((previous<.23)!==(paperProgress<.23)) syncFilm()
}

const opening=film.parentElement
const header=pinned.querySelector('header')
const overlay=[...hero.querySelectorAll('.intro,.forms,.playback,.scroll')]
const fade=(t,a,b)=>smooth(Math.min(1,Math.max(0,(t-a)/(b-a))))
function updateZoom(t) {
  const previous=zoom
  zoom=t
  if(reducedMotion.matches) {
    wear=0
    header.style.opacity=""
    opening.removeAttribute('style')
    film.removeAttribute('style')
    stage.removeAttribute('style')
    shadow.style.translate=""
    for (const el of [...overlay,...opening.querySelectorAll('.film-caption,.film-nav')]) el.removeAttribute('style')
    opening.inert=hero.inert=header.inert=stage.inert=false
    overlay.forEach(el=>{ el.inert=false })
    collectionReady=true
    schedule()
    return
  }
  pinned.style.setProperty('--header-height',header.offsetHeight+'px')
  if (previous!==t && (previous<=0 || t===0)) syncFilm()
  if(t<1 && (previous===1 || previous<0)) {
    position=3
    motion=null
    tracking=false
    lastScroll=elapsed=time=0
    tiltX=tiltY=targetX=targetY=0
    render()
  }
  if(previous===1 && t===1)return
  const arrived=t===1
  pinned.classList.toggle('arrived',arrived)
  opening.inert=t>.35 || paperProgress<.98
  header.inert=hero.inert=true
  collectionReady=false
  const width=pinned.clientWidth,height=pinned.clientHeight
  const vw=Math.max(width,height*16/9),vh=vw*9/16
  // Use the same frame landmarks as the 24 fps composite during the handoff.
  necklacePose=necklaceAt(Math.floor(film.currentTime*24)/24)
  const px=necklacePose.x/360,py=necklacePose.y/202.5
  const x=vw*px+(width-vw)*(width<=height ? .48 : .50)
  const y=vh*py+(height-vh)*.64
  film.style.width=vw+'px'
  film.style.height=vh+'px'
  header.style.opacity=0
  const close=fade(t,0,.7),land=fade(t,.63,1)
  const nextWear=1-fade(t,.70,.96)
  if(wear!==nextWear || (t>0 && previous===0)) {
    wear=nextWear
    render()
  }
  const size=1+close*Math.min(1.94,1.35*width/vw)
  const cx=x+(width*.5-x)*close
  const cy=Math.max(height-(1-py)*vh*size,y+(height*.54-y)*close)
  film.style.transform='translate('+(cx-vw*px*size)+'px,'+(cy-vh*py*size)+'px) scale('+size+')'
  // Reveal the actual sand background from the edges in. Keep the filmed
  // pendant in focus until its aligned WebGL counterpart is fully visible.
  const dissolve=fade(t,.32,.82)
  const edges=fade(t,.16,.66)
  film.style.filter=t ? 'blur('+(fade(t,.52,.8)*9)+'px) saturate('+(1-.48*dissolve)+')' : 'none'
  opening.style.maskImage=edges
    ? 'radial-gradient(ellipse farthest-corner at '+cx+'px '+cy+'px, black 12%, rgba(0,0,0,'+(1-edges)+') 90%)'
    : 'none'
  opening.style.opacity=1-dissolve
  opening.style.visibility=arrived?'hidden':'visible'
  opening.style.setProperty('--shade',1-fade(t,0,.42))
  for(const el of opening.querySelectorAll('.film-caption,.film-nav'))el.style.opacity=1-fade(t,0,.24)
  for(const el of overlay) el.style.opacity=0
  // Match the live gem to the filmed gem before lifting the necklace away.
  const unit=Math.min(stage.clientWidth/2.31,stage.clientHeight/2.7)
  const centerY=stage.clientHeight*.365+unit*.59
  const match=necklacePose.unit/202.5*vh*size/unit
  const dx=cx-stage.offsetLeft-stage.offsetWidth*.5
  const dy=cy-stage.offsetTop-centerY
  stage.style.transformOrigin='50% '+centerY+'px'
  stage.style.opacity=fade(t,.32,.55)
  const centerShift = centeredJewelOffset()
  const horizontalOffset = dx*(1-land)+centerShift*land
  stage.style.transform = 'translate('+horizontalOffset+'px,'+dy*(1-land)+'px) scale('+(match+(1-match)*land)+')'
  shadow.style.translate = 'calc(-50% + '+horizontalOffset+'px) -50%'
}

function centeredJewelOffset() {
  return pinned.clientWidth*.5-stage.offsetLeft-stage.offsetWidth*.5
}

function revealCollection(progress) {
  const movement = fade(progress,.28,.9)
  const offset = centeredJewelOffset()*(1-movement)
  stage.style.transform = offset ? 'translateX('+offset+'px)' : 'none'
  stage.style.opacity=1
  shadow.style.translate = 'calc(-50% + '+offset+'px) -50%'
  header.style.opacity = fade(progress,.72,.98)
  overlay.forEach(el => {
    el.style.opacity = el.classList.contains('intro') ? fade(progress,.63,.96) : fade(progress,.75,1)
  })

  const ready = progress >= 1
  if (!ready && (collectionReady || position!==3)) {
    position=3
    motion=null
    tracking=false
    lastScroll=elapsed=time=0
    render()
  }
  hero.inert=header.inert=!ready
  if (ready && !collectionReady) lastTime=0
  collectionReady=ready
  schedule()
}
const ringStory = document.querySelector('.ring-story')
const ringNotes = [...ringStory.querySelectorAll('.ring-note')]
const ringAngle = ringStory.querySelector('.ring-angle')
const ringRotate = document.querySelector('.ring-rotate')
const ringRotateHint = document.querySelector('#ring-rotate-hint')
let ringAzimuth = 0
let ringDrag = null
let ringStudyProgress = 0

function turnRingHorizontally(angle) {
  const fullTurn = Math.PI * 2
  // Keep the shortest return path to the product photograph.
  ringAzimuth = ((angle+Math.PI)%fullTurn+fullTurn)%fullTurn-Math.PI
  showRingStudy(ringStudyProgress)
}

ringRotate.addEventListener('pointerdown',event=>{
  if (!event.isPrimary || event.button!==0) return
  ringDrag = {id:event.pointerId,x:event.clientX,angle:ringAzimuth}
  ringRotate.setPointerCapture(event.pointerId)
  ringRotate.classList.add('dragging')
})
ringRotate.addEventListener('pointermove',event=>{
  if (ringDrag?.id!==event.pointerId) return
  const distance = event.clientX-ringDrag.x
  turnRingHorizontally(ringDrag.angle+distance*Math.PI*2/ringRotate.clientWidth)
})
ringRotate.addEventListener('lostpointercapture',()=>{
  ringDrag = null
  ringRotate.classList.remove('dragging')
})
ringRotate.addEventListener('keydown',event=>{
  if (!['ArrowLeft','ArrowRight','Home'].includes(event.key)) return
  event.preventDefault()
  const step = event.key==='ArrowLeft' ? -Math.PI/12 : Math.PI/12
  turnRingHorizontally(event.key==='Home' ? 0 : ringAzimuth+step)
})
const collection = document.querySelector('#collection')
const collectionHeading = collection.querySelector('h2')
const collectionCards = [...collection.querySelectorAll('.card')]
const ringCard = collectionCards.find(card => card.dataset.product==='1')
const ringPhoto = ringCard.querySelector('.photo')
const collectionHome = document.createComment('collection position')
collection.before(collectionHome)

function placeCollection() {
  if (desktopStudy.matches) {
    pinned.insertBefore(collection,paper)
    pinned.classList.add('with-ring-study')
  } else {
    collectionHome.after(collection)
    pinned.classList.remove('with-ring-study','ring-docking')
    collection.style.cssText=''
    collection.inert=false
    ringStory.hidden=ringRotate.hidden=true
    ringRotateHint.hidden=true
    ringAzimuth=0
    studying=false
  }
}

function showRingStudy(value, explodePhase=0) {
  ringStudyProgress = value
  const wasStudying = studying
  studying = value >= 0
  const canRotate = hasLive3D && value >= .12 && value < .67
  ringRotate.hidden = ringRotateHint.hidden = !canRotate
  if (!canRotate && ringDrag) {
    if (ringRotate.hasPointerCapture(ringDrag.id)) ringRotate.releasePointerCapture(ringDrag.id)
    ringDrag=null
    ringRotate.classList.remove('dragging')
  }
  ringStory.hidden = !studying || value >= .76
  collection.inert = value < .97 || areaProgress>.03
  if (value < .97) collectionPreview?.reset()
  collection.style.visibility = value >= .69 ? 'visible' : 'hidden'
  pinned.classList.toggle('ring-docking',studying && value >= .69)
  if (!studying) {
    if (wasStudying) {
      ringAzimuth=0
      stage.style.opacity=1
      lastScroll=-1
    }
    return
  }

  const dock = fade(value,.69,.955)
  const introFade = 1-fade(value,0,.10)
  const collectionEntry = fade(value,.78,.97)
  const centered = fade(value,0,.12)
  const turn = Math.min(1, Math.max(0,(value-.12)/.55))
  const degrees = turn * 360
  const offset = centeredJewelOffset() * centered
  const bounds = pinned.getBoundingClientRect()
  const target = ringPhoto.getBoundingClientRect()
  const stageWidth = stage.offsetWidth
  const stageHeight = stage.offsetHeight
  const endOffsetX = target.left-bounds.left+target.width*.5-stage.offsetLeft-stageWidth*.5
  const endOffsetY = target.top-bounds.top+target.height*.52-stage.offsetTop-stageHeight*.5
  const endScale = Math.min(target.width/stageWidth,target.height/stageHeight)*1.02
  const x = offset+(endOffsetX-offset)*dock
  const y = -8*centered+(endOffsetY+8*centered)*dock
  const scale = 1-.04*centered+(endScale-1+.04*centered)*dock

  // Hold the final ring geometry regardless of the form last selected with the buttons.
  position=2
  motion=null
  tracking=true
  lastScroll=1
  time=0
  hero.inert=true
  header.inert=value<.97
  // 분해 구간: 0~.12 정지 → .12~.42 벌어짐 → .42~.72 설명 → .72~.95 다시 합쳐짐
  const spread = fade(explodePhase,.12,.42)*(1-fade(explodePhase,.72,.95))
  const azimuth = ringAzimuth*(1-fade(value,.67,.8))*(1-fade(explodePhase,0,.12))
  render({turn,upright:centered,azimuth,explode:spread*spread*(3-2*spread)})
  ringStory.style.setProperty('--parts-opacity',fade(explodePhase,.3,.5)*(1-fade(explodePhase,.6,.74)))
  stage.style.opacity=1-fade(areaProgress,0,.15)
  stage.style.transformOrigin='50% 50%'
  stage.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')'
  stage.style.setProperty('--dock-shadow',dock*.64)
  shadow.style.translate='calc(-50% + '+offset+'px) -50%'
  shadow.style.opacity=(1-dock)*.4
  for (const el of overlay) el.style.opacity=introFade
  header.style.opacity=Math.max(introFade,collectionEntry)

  const panelOpacity = fade(value,.055,.16)*(1-fade(value,.64,.75))*(1-fade(explodePhase,0,.1))
  const front = Math.max(1-fade(degrees,38,65),fade(degrees,310,339))
  const side = Math.max(
    fade(degrees,47,71)*(1-fade(degrees,114,141)),
    fade(degrees,221,246)*(1-fade(degrees,294,318))
  )
  const back = fade(degrees,125,153)*(1-fade(degrees,204,233))
  const notesOpacity = [front,side,back].map(amount=>amount*panelOpacity)
  ringStory.style.setProperty('--panel-opacity',panelOpacity)
  ringStory.style.setProperty('--word-opacity',fade(value,.055,.16)*(1-fade(value,.64,.75)))
  ringStory.style.setProperty('--footer-opacity',panelOpacity*(1-fade(value,.55,.64)))
  ringAngle.textContent = Math.round(degrees)+'°'
  ringNotes.forEach((el,i)=>{
    el.style.opacity=notesOpacity[i]
    el.style.transform='translateY('+14*(1-notesOpacity[i])+'px)'
    el.setAttribute('aria-hidden',notesOpacity[i]<.45)
  })

  collection.style.opacity=1-fade(areaProgress,.03,.4)
  collection.style.setProperty('--card-surface',fade(value,.70,.93))
  collectionHeading.style.opacity=fade(value,.84,.97)
  collectionCards.forEach((card,i)=>{
    const featured = i===0
    const start = .79+i*.028
    const arrival = fade(value,start,Math.min(.99,start+.11))
    const caption = featured ? fade(value,.90,.985) : fade(value,start+.06,Math.min(1,start+.139))
    card.style.setProperty('--caption-opacity',caption)
    card.style.opacity=featured ? 1 : arrival
    card.style.transform=featured ? 'none' : 'translate('+(1-arrival)*52+'px,'+(1-arrival)*15+'px)'
  })
}

desktopStudy.addEventListener('change',()=>{
  placeCollection()
  collectionHeading.removeAttribute('style')
  collectionCards.forEach(card=>card.removeAttribute('style'))
  collectionPreview.reset()
  followScroll()
})
document.addEventListener('click',event=>{
  const link = event.target.closest('a[href="#collection"]')
  if (!link || !desktopStudy.matches) return
  event.preventDefault()
  document.querySelector('#collection-stop').scrollIntoView()
})
placeCollection()
const collectionPreview=createCollectionPreview(collection,id=>bespokeAreas?.hover(id))
var bespokeAreas=createBespokeAreas({pinned,header,collection,journey,fade,followScroll})
followScroll()
