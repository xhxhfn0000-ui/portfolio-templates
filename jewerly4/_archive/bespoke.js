function createBespoke({pinned,collection,cards,stage,shadow,enabled,followScroll,fade}) {
  const object = pinned.querySelector('.bespoke-object')
  const canvas = object.querySelector('canvas')
  const image = object.querySelector('img')
  const inscription = object.querySelector('.bespoke-inscription')
  const panel = pinned.querySelector('.bespoke-panel')
  const art = pinned.querySelector('.bespoke-art')
  const artImage = art.querySelector('img')
  const inline = document.querySelector('.bespoke-inline')
  const inlineVisual = inline.querySelector('.bespoke-inline-visual')
  const home = document.createComment('bespoke home')
  art.before(home)
  let inlineActive = false
  const views = [...panel.querySelectorAll('[data-view]')]
  const artFiles = ['necklace','ring','earrings','bracelet']
  let artProduct = null
  let previewMode = 'image'
  const form = panel.querySelector('form')
  const name = panel.querySelector('.bespoke-piece')
  const launch = collection.querySelector('.collection-bespoke')
  const choice = launch.querySelector('p')
  const settings = new Map()
  const shapes = [[0,0,0,1],[0,1,0,0],[0,0,1,0],[1,0,0,0]]
  const fits = [
    ['체인 길이',['16 in','18 in','20 in','24 in']],
    ['반지 사이즈',['US 5','US 6','US 7']],
    ['후프 크기',['10 mm','12 mm','16 mm']],
    ['손목 사이즈',['S · 15.2 cm','M · 16.5 cm','L · 17.8 cm']]
  ]
  const metals = [
    null,
    [[.15,.17,.20],[.78,.81,.86],[.95,.97,1]],
    [[.34,.102,.063],[1,.59,.49],[1,.79,.71]]
  ]
  const stones = [[.045,.21,.90],[.03,.60,.30],[.84,.042,.09],[.64,.70,.81]]
  const metalNames=['옐로우 골드','화이트 골드','로즈 골드']
  const stoneNames=['사파이어','에메랄드','루비','다이아몬드']
  const earringDrops=['진주','사파이어','에메랄드','다이아몬드']
  const braceletStyles=['꼬임','매끈한 밴드','다이아몬드 파베']
  const accentColors=['#d8a04c','#c1c5cb','#d49b83']
  let draw
  let hover = null
  let selected = null
  let requested = null
  let progress = 0
  let pointer = {x:0,y:0}
  let frame = 0
  let displayed = null

  function config(id) {
    if (!settings.has(id)) settings.set(id,{metal:0,stone:0,fit:1,style:0,engraving:''})
    return settings.get(id)
  }

  function drawObject(now) {
    frame=0
    if (object.hidden || Number(object.style.opacity)===0) return
    if (draw) {
      const state=config(displayed)
      const yaw=pointer.x*.54
      draw(shapes[displayed],now/1900,0,yaw,pointer.y*.22,0,null,
        displayed===1 ? {turn:0,upright:1,azimuth:yaw} : null,
        {metal:metals[state.metal],
          stone:stones[displayed===2 ? [0,0,1,3][state.stone] : state.stone],
          fit:(displayed===0 ? [.88,1,1.12,1.25] : [.88,1,1.12])[state.fit],
          rope:state.style===0 ? 1 : 0,
          pave:state.style===2 ? 1 : 0,
          pearl:displayed===2 && state.stone===0})
    }
    if (!document.hidden) frame=requestAnimationFrame(drawObject)
  }

  function showModel(id,rect,transition) {
    if (draw===undefined) {
      const resolution=Math.min(800,Math.round(460*devicePixelRatio))
      canvas.width=canvas.height=resolution
      try { draw=makeJewel(canvas) } catch { draw=null }
      canvas.hidden=!draw
      image.hidden=Boolean(draw)
      panel.querySelector('.bespoke-fallback').hidden=Boolean(draw)
      views[1].disabled=!draw
    }
    if (displayed!==id) {
      displayed=id
      if (!draw) image.src='campaign/'+items[id].shot
    }
    object.hidden=false
    const width=Math.min(rect.width,rect.height)*1.04
    object.style.width=width+'px'
    object.style.height=width+'px'
    object.style.transform='translate('+ (rect.x+(rect.width-width)/2)+'px,'+(rect.y+(rect.height-width)/2)+'px)'
    inscription.textContent=transition>.84 ? config(id).engraving : ''
    if (!frame && Number(object.style.opacity)>0) frame=requestAnimationFrame(drawObject)
  }

  function showOptions(id) {
    const state=config(id)
    name.textContent=items[id].name
    form.replaceChildren()
    const group = (label,key,values,colors=[]) => {
      const field=document.createElement('fieldset')
      const legend=document.createElement('legend')
      legend.textContent=label
      field.append(legend)
      values.forEach((caption,index)=>{
        const label=document.createElement('label')
        const input=document.createElement('input')
        input.type='radio'
        input.name=key
        input.value=index
        input.checked=state[key]===index
        input.onchange=()=>{
          state[key]=index
          setView('model')
          document.dispatchEvent(new Event('bespokechange'))
        }
        label.append(input)
        if (colors[index]) {
          const swatch=document.createElement('span')
          swatch.className='bespoke-swatch'
          swatch.style.setProperty('--swatch',colors[index])
          swatch.setAttribute('aria-hidden','true')
          label.append(swatch)
        }
        label.append(document.createTextNode(caption))
        field.append(label)
      })
      form.append(field)
    }
    group('금속','metal',metalNames,accentColors)
    if (id===3) group('밴드 스타일','style',braceletStyles)
    else if (id===2) group('드롭','stone',earringDrops,['#e8d9c3','#283a69','#216a52','#f4f7fb'])
    else group(id===0 ? '펜던트 원석' : '원석','stone',stoneNames,['#283a69','#216a52','#8b2338','#f4f7fb'])
    group(fits[id][0],'fit',fits[id][1])
    const label=document.createElement('label')
    label.className='bespoke-engraving'
    label.textContent='각인 문구'
    const input=document.createElement('input')
    input.type='text'
    input.maxLength=24
    input.placeholder='Always, with you.'
    input.value=state.engraving
    input.oninput=()=>{
      state.engraving=input.value
      inscription.textContent=input.value
      document.dispatchEvent(new Event('bespokechange'))
    }
    label.append(input)
    form.append(label)
    paintViewButtons()
  }

  function start(id=hover??0) {
    if (!enabled()) {
      inlineActive=true
      selected=id
      previewMode='image'
      showOptions(id)
      layout()
      document.dispatchEvent(new Event('bespokechange'))
      inline.scrollIntoView({block:'start'})
      return
    }
    requested=id
    hover=id
    document.querySelector('#bespoke-stop').scrollIntoView()
  }

  function highlight(id,event) {
    if (!enabled() || collection.inert || progress>0) return
    hover=id
    if (event?.type==='pointermove') {
      const bounds=event.currentTarget.getBoundingClientRect()
      pointer={x:(event.clientX-bounds.left)/bounds.width-.5,y:(event.clientY-bounds.top)/bounds.height-.5}
    }
    followScroll()
  }

  cards.forEach(card=>{
    const id=Number(card.dataset.product)
    card.addEventListener('pointermove',event=>highlight(id,event))
    card.addEventListener('focus',event=>highlight(id,event))
  })
  launch.querySelector('button').onclick=()=>start()
  const gift = document.querySelector('#gifting')
  const giftSummary = gift.querySelector('.gifting-selection')
  panel.querySelector('.bespoke-next').onclick=()=>gift.scrollIntoView()
  document.addEventListener('bespokechange',()=>{
    if (selected===null) return
    const state=config(selected)
    giftSummary.textContent=[
      items[selected].name,
      metalNames[state.metal],
      selected===3 ? braceletStyles[state.style] : (selected===2 ? earringDrops : stoneNames)[state.stone],
      fits[selected][1][state.fit],
      state.engraving
    ].filter(Boolean).join(' · ')
  })

  function paintViewButtons() {
    views.forEach(button=>button.setAttribute('aria-pressed',button.dataset.view===previewMode))
  }

  function setView(mode) {
    if (mode==='model' && !draw) return
    previewMode=mode
    paintViewButtons()
    if (enabled()) followScroll()
    else updateInline()
  }
  views.forEach(button=>button.onclick=()=>setView(button.dataset.view))

  function setArt(id) {
    if (artProduct===id) return
    artProduct=id
    artImage.src='previews/bespoke/bespoke-'+artFiles[id]+'.png'
    artImage.alt=items[id].name+' 디자인 시안'
  }

  function updateInline() {
    if (!inlineActive || selected===null || enabled()) return
    setArt(selected)
    art.hidden=false
    art.style.opacity=previewMode==='image' ? 1 : 0
    object.style.opacity=previewMode==='model' ? 1 : 0
    showModel(selected,{x:0,y:0,width:inlineVisual.clientWidth,height:inlineVisual.clientHeight},1)
  }

  function layout() {
    if (enabled()) {
      if (inline.contains(panel)) home.after(art,object,panel)
      inline.hidden=true
      return
    }
    launch.hidden=false
    choice.textContent='목걸이·반지·팔찌·귀걸이 맞춤 제작 시안'
    inline.hidden=!inlineActive
    if (inlineActive) {
      inlineVisual.append(art,object)
      inline.append(panel)
      panel.hidden=false
      panel.inert=false
      panel.style.setProperty('--bespoke-opacity',1)
      updateInline()
    }
  }

  function update(amount,study) {
    if (!enabled()) return
    launch.hidden=study<.965
    if (study<.965) {
      hover=selected=null
      progress=0
      art.hidden=object.hidden=panel.hidden=true
      cards.forEach(card=>card.classList.remove('is-preview'))
      return
    }
    progress=Math.max(0,amount)
    if (amount<=0) selected=null
    if (amount>0 && selected===null) {
      selected=requested??hover??0
      requested=null
      previewMode='image'
      showOptions(selected)
      document.dispatchEvent(new Event('bespokechange'))
    }

    const id=selected??hover
    const photo=cards.find(card=>Number(card.dataset.product)===id)?.querySelector('.photo')
    const transition=fade(amount,0,.83)
    const controls=fade(amount,.44,.88)
    panel.hidden=amount<=0
    panel.inert=amount<.86
    panel.style.setProperty('--bespoke-opacity',controls)
    collection.style.opacity=1-fade(amount,.025,.55)
    collection.inert=study<.97 || amount>.025

    const hint = hover===null ? '주얼리에 커서를 올리고 스크롤해 보세요.' :
      items[hover].name+' · '+fits[hover][0]+' · 원석 · 금속'
    if (choice.textContent!==hint) choice.textContent=hint
    cards.forEach(card=>card.classList.toggle('is-preview',id!==null && Number(card.dataset.product)===id))
    if (!photo) { art.hidden=object.hidden=true; return }

    if (id===1) {
      stage.style.opacity=0
      shadow.style.opacity=0
    } else {
      stage.style.opacity=1-fade(amount,0,.36)
    }
    if (amount>0 && form.childElementCount===0) showOptions(id)
    const bounds=pinned.getBoundingClientRect()
    const source=photo.getBoundingClientRect()
    const endWidth=Math.min(bounds.width*.46,bounds.height*.68)
    const lerp=(a,b)=>a+(b-a)*transition
    const artOpacity=selected!==null && previewMode==='image' ? fade(amount,.68,.93) : 0
    art.hidden=selected===null
    art.style.opacity=artOpacity
    if (selected!==null) setArt(id)
    object.style.opacity=1-artOpacity
    showModel(id,{
      x:lerp(source.left-bounds.left,bounds.width*.30-endWidth*.5),
      y:lerp(source.top-bounds.top,bounds.height*.50-endWidth*.5),
      width:lerp(source.width,endWidth),
      height:lerp(source.height,endWidth)
    },transition)
    if (amount>0) pointer={x:0,y:0}
  }

  form.addEventListener('submit',event=>event.preventDefault())
  window.addEventListener('visibilitychange',()=>{
    if (!document.hidden && !object.hidden && !frame) frame=requestAnimationFrame(drawObject)
  })
  return {enabled:()=>true,start,update,layout,selection:()=>selected===null ? null : {id:selected,...config(selected)}}
}
