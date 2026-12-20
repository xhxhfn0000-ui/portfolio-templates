// The four-card Collection is the end of this desktop preview.
function createCollectionPreview(collection, onChange=()=>{}) {
  const canvas = document.createElement('canvas')
  canvas.className='collection-preview-canvas'
  canvas.setAttribute('aria-hidden','true')
  const shapes=[[0,0,0,1],[0,1,0,0],[0,0,1,0],[1,0,0,0]]
  const cards=[...collection.querySelectorAll('.card')]
  const choice=collection.querySelector('.collection-choice')
  const button=collection.querySelector('.collection-tools button')
  let draw
  let active=null
  let lastProduct=1
  let orbit=0
  let lift=0
  let animation=0

  function render(now) {
    animation=0
    if (!active || collection.inert) {
      reset()
      return
    }
    const id=Number(active.dataset.product)
    const area=canvas.parentElement
    const density=Math.min(2,devicePixelRatio)
    const width=Math.round(area.clientWidth*density)
    const height=Math.round(area.clientHeight*density)
    if (canvas.width!==width) canvas.width=width
    if (canvas.height!==height) canvas.height=height
    draw(shapes[id],now/2200,0,orbit,lift,0,null,
      id===1 ? {turn:0,upright:1,azimuth:orbit} : null,{pearl:id===2})
    if (!document.hidden) animation=requestAnimationFrame(render)
  }

  function reset() {
    if (!active) return
    active.classList.remove('is-preview')
    active=null
    canvas.remove()
    if (animation) cancelAnimationFrame(animation)
    animation=0
    choice.textContent='주얼리에 커서를 올려 3D로 살펴보세요.'
    onChange(null)
  }

  function preview(card,event) {
    if (collection.inert || reducedMotion.matches) return
    const id=Number(card.dataset.product)
    lastProduct=id
    if (id===1 && collection.closest('.with-ring-study')) {
      reset()
      return
    }
    if (draw===undefined) {
      try { draw=makeJewel(canvas) } catch { draw=null }
    }
    if (!draw) return
    if (card!==active) {
      reset()
      active=card
      card.classList.add('is-preview')
      card.querySelector('.photo').append(canvas)
      choice.textContent=items[id].name+(id===1 ? '' : ' · 그대로 스크롤하면 맞춤 제작으로 이어져요')
      orbit=lift=0
      onChange(id)
    }
    if (event.type==='pointermove') {
      const box=card.querySelector('.photo').getBoundingClientRect()
      orbit=.55*Math.max(-.5,Math.min(.5,(event.clientX-box.left)/box.width-.5))
      lift=.35*Math.max(-.5,Math.min(.5,(event.clientY-box.top)/box.height-.5))
    }
    if (!animation) animation=requestAnimationFrame(render)
  }

  for (const card of cards) {
    card.addEventListener('pointermove',event=>preview(card,event))
    card.addEventListener('pointerleave',()=>{ if (active===card) reset() })
    card.addEventListener('focus',event=>preview(card,event))
    card.addEventListener('blur',()=>{ if (active===card) reset() })
  }
  document.addEventListener('visibilitychange',()=>{
    if (!document.hidden && active && !animation) animation=requestAnimationFrame(render)
  })
  button.onclick=()=>detail(lastProduct)
  return {reset}
}
