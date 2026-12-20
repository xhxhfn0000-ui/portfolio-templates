// 맞춤 제작 영역: 목걸이(0) · 귀걸이(2) · 팔찌(3).
//
// 규칙
// - 컬렉션에서 카드에 커서를 올려 사진이 3D로 바뀐 상태일 때만, 스크롤할 자리(2.6화면)를 붙인다.
//   그 상태로 스크롤하면 카드 속 3D 주얼리가 착용 사진 속 같은 자리로 날아가 사진으로 녹아든다.
// - 커서를 올리지 않았거나 반지 카드라면 자리를 붙이지 않는다. 스크롤하면 페이지가 그대로 이어진다.
// - 어느 영역으로 갈지는 컬렉션 끝 지점에서만 정한다. 영역에 들어간 뒤에는 위로 올려 컬렉션으로
//   돌아올 때까지 바뀌지 않는다.
// - 스크롤은 막지 않는다. 모든 화면은 progress(0~1) 하나로 계산되므로 위로 올리면 그대로 되돌아간다.
function createBespokeAreas({pinned, header, collection, journey, fade, followScroll}) {
  const LENGTH = 2.6   // 맞춤 제작 영역 길이(화면 수). 원석→선물 장면 길이는 story-scenes.js
  const wide = matchMedia('(prefers-reduced-motion: no-preference) and (min-width: 720px) and (min-aspect-ratio: 1/1)')
  const flyer = pinned.querySelector('.bespoke-flyer')
  const collectionStop = document.querySelector('#collection-stop')
  const story = createStoryScenes({pinned, header, fade})
  const flyCanvas = flyer.querySelector('canvas')
  const smoothstep = (a,b,v) => { const t = Math.min(1,Math.max(0,(v-a)/(b-a))); return t*t*(3-2*t) }
  const light = (r,g,b) => .299*r+.587*g+.114*b

  const metals = {
    yellow:{label:'Yellow Gold', rgb:null, paint:null},
    white:{label:'White Gold', rgb:[[.30,.31,.34],[.93,.94,.96],[.98,.98,1]],
      paint:(r,g,b) => { const y = light(r,g,b); return [y*1.02,y*1.05,y*1.1] }},
    rose:{label:'Rose Gold', rgb:[[.34,.15,.11],[.98,.70,.58],[.99,.83,.74]],
      paint:(r,g,b) => { const y = light(r,g,b); return [y*1.2,y*.86,y*.77] }}
  }
  // 사진 속 원석은 모두 블루 사파이어로 찍혀 있다. 다른 원석은 그 픽셀만 다시 칠한다.
  const stones = {
    sapphire:{label:'Sapphire', rgb:[.045,.21,.90], paint:null},
    emerald:{label:'Emerald', rgb:[.02,.58,.27], paint:(r,g,b) => [r*.7,b*.9,g*.8]},
    ruby:{label:'Ruby', rgb:[.85,.03,.13], paint:(r,g,b) => [b,r*.7,g*.85]},
    diamond:{label:'Diamond', rgb:[.72,.80,.90], paint:(r,g,b) => { const d = 75+light(r,g,b)*1.7; return [d*.95,d*.98,d] }}
  }

  // ---- 상품별 설정 --------------------------------------------------------------
  // image: 사진 크기와 화면에 쓸 부분(top 아래, 왼쪽 sceneWidth만큼).
  // land: 3D 캔버스가 내려앉을 상자(사진 좌표). pose: 그때 3D의 각도.
  // photos: 옵션에 따라 바꿔 보여 줄 사진. gold/stone은 색을 바꿀 픽셀을 찾는 범위,
  //   sat은 금색으로 볼 채도(마네킹의 따뜻한 그림자가 섞이지 않게).
  const lengths = [
    {label:'16 in', price:-80}, {label:'18 in', price:0}, {label:'20 in', price:60}, {label:'24 in', price:160}
  ]
  const necklaceFit = .44
  const configs = {
    0:{
      weights:[0,0,0,1],
      image:{width:1344, height:756, sceneWidth:896, top:94},
      land:{x:464.2-206.7*necklaceFit, y:542.5-258.2*necklaceFit, width:406*necklaceFit, height:439*necklaceFit},
      pose:{time:0, tiltX:0, tiltY:0},
      photos:{main:{src:'images/bespoke/bespoke-necklace.png', gold:{x0:270,x1:660,y0:200,y1:610}, stone:{x:465,y:542,rx:22,ry:29}}},
      choice:{metal:'yellow', stone:'sapphire', length:1, engraving:''},
      photo:() => 'main',
      stone:c => c.stone,
      custom:c => ({stone:stones[c.stone].rgb}),
      total:c => stones[c.stone].price+lengths[c.length].price+(c.engraving.trim() ? 30 : 0),
      spec:c => [metals[c.metal].label, stones[c.stone].label, 'Chain length '+lengths[c.length].label]
        .concat(c.engraving.trim() ? ['Engraving “'+c.engraving.trim()+'”'] : []),
      caption:c => c.engraving.trim() ? '펜던트 뒷면 각인 · “'+c.engraving.trim()+'”' : '',
      read(c,name,value) {
        if (name==='stone') c.stone = value
        else if (name==='length' || name==='length-range') c.length = Number(value)
        else if (name==='engraving') c.engraving = value
        else return false
        return true
      },
      show(c,form,panel) {
        form.elements['stone-label'].value = stones[c.stone].label
        form.elements['length-label'].value = lengths[c.length].label
        form.elements['length-range'].value = c.length
        form.querySelector('input[name="length"][value="'+c.length+'"]').checked = true
        panel.querySelectorAll('.neck-diagram [data-length]').forEach(line =>
          line.classList.toggle('is-active',Number(line.dataset.length)===c.length))
      }
    },
    2:{
      weights:[0,0,1,0],
      image:{width:1536, height:1024, sceneWidth:1536, top:0},
      // 사진 속 귀걸이(금색 범위 746~896, 330~683)와 400×600 캔버스의 3D 귀걸이를 맞춘 값.
      land:{x:616.6, y:215.5, width:406, height:608},
      pose:{time:0, tiltX:0, tiltY:0},
      photos:{
        pearl:{src:'images/bespoke/earring-pearl.png', gold:{x0:720,x1:930,y0:320,y1:700}, sat:[.42,.56], stone:null},
        gem:{src:'images/bespoke/earring-gem.png', gold:{x0:720,x1:930,y0:320,y1:700}, sat:[.42,.56], stone:{x:811,y:597,rx:42,ry:58}}
      },
      choice:{metal:'yellow', drop:'pearl', size:1, closure:'huggie'},
      drops:{pearl:{label:'Pearl', price:0}, sapphire:{label:'Sapphire', price:180}, emerald:{label:'Emerald', price:220}, diamond:{label:'Diamond', price:480}},
      sizes:[{label:'Mini · 10 mm', fit:.85, price:-60}, {label:'Classic · 12 mm', fit:1, price:0}, {label:'Statement · 15 mm', fit:1.2, price:90}],
      closures:{huggie:'Huggie', stud:'Stud post', hook:'Hook'},
      photo:c => c.drop==='pearl' ? 'pearl' : 'gem',
      stone:c => c.drop==='pearl' ? 'sapphire' : c.drop,
      custom(c) { return {pearl:c.drop==='pearl', stone:stones[c.drop]?.rgb, fit:this.sizes[c.size].fit} },
      total(c) { return this.drops[c.drop].price+this.sizes[c.size].price },
      spec(c) { return [metals[c.metal].label, this.drops[c.drop].label+' drop', this.sizes[c.size].label, this.closures[c.closure], 'Pair'] },
      caption(c) { return c.closure==='huggie' ? '' : this.closures[c.closure]+' 잠금 · 사진은 허기 기준이에요' },
      read(c,name,value) {
        if (name==='drop' || name==='closure') c[name] = value
        else if (name==='size') c.size = Number(value)
        else return false
        return true
      },
      show(c,form,panel) {
        form.elements['drop-label'].value = this.drops[c.drop].label
        form.elements['size-label'].value = this.sizes[c.size].label
        form.elements['closure-label'].value = this.closures[c.closure]
        panel.querySelectorAll('.ear-diagram [data-size]').forEach(ring =>
          ring.classList.toggle('is-active',Number(ring.dataset.size)===c.size))
      }
    },
    3:{
      weights:[1,0,0,0],
      image:{width:1536, height:1024, sceneWidth:1536, top:0},
      // 사진 속 뱅글(폭 543~978, 사파이어 중심 761,739)과 600×400 캔버스의 3D 뱅글
      // (사파이어가 정면에 오도록 살짝 돌리고 눕힌 각도)을 겹치도록 맞춘 값.
      land:{x:499, y:573.3, width:529, height:353},
      pose:{time:0, tiltX:.08, tiltY:-.26},
      photos:{
        rope:{src:'images/bespoke/bracelet-rope.png', gold:{x0:500,x1:1020,y0:640,y1:830}, sat:[.42,.56], stone:{x:761,y:738,rx:36,ry:46}},
        smooth:{src:'images/bespoke/bracelet-smooth.png', gold:{x0:500,x1:1020,y0:640,y1:830}, sat:[.42,.56], stone:{x:761,y:738,rx:36,ry:46}},
        pave:{src:'images/bespoke/bracelet-pave.png', gold:{x0:500,x1:1020,y0:640,y1:830}, sat:[.42,.56], stone:{x:761,y:738,rx:36,ry:46}}
      },
      choice:{metal:'yellow', twist:'rope', size:1, engraving:''},
      twists:{rope:{label:'Torsade Rope', price:0}, smooth:{label:'Smooth Band', price:-100}, pave:{label:'Pavé Diamond', price:650}},
      sizes:[{label:'S · 6.0 in'}, {label:'M · 6.5 in'}, {label:'L · 7.0 in'}],
      photo:c => c.twist,
      stone:() => 'sapphire',
      custom:c => ({rope:c.twist==='rope' ? 1 : 0, pave:c.twist==='pave' ? 1 : 0}),
      total(c) { return this.twists[c.twist].price+(c.engraving.trim() ? 30 : 0) },
      spec(c) {
        return [metals[c.metal].label, this.twists[c.twist].label, 'Wrist '+this.sizes[c.size].label]
          .concat(c.engraving.trim() ? ['Engraving “'+c.engraving.trim()+'”'] : [])
      },
      caption:c => c.engraving.trim() ? '뱅글 안쪽 각인 · “'+c.engraving.trim()+'”' : '',
      read(c,name,value) {
        if (name==='twist') c.twist = value
        else if (name==='size') c.size = Number(value)
        else if (name==='engraving') c.engraving = value
        else return false
        return true
      },
      show(c,form,panel) {
        form.elements['twist-label'].value = this.twists[c.twist].label
        form.elements['size-label'].value = this.sizes[c.size].label
        panel.querySelectorAll('.wrist-diagram [data-size]').forEach(ring =>
          ring.classList.toggle('is-active',Number(ring.dataset.size)===c.size))
      }
    }
  }

  // ---- 영역 하나 만들기 ---------------------------------------------------------
  function makeArea(id, config) {
    const section = pinned.querySelector('.bespoke-area[data-product="'+id+'"]')
    const scene = section.querySelector('.bespoke-scene')
    const holder = scene.querySelector('.bespoke-photo')
    const caption = scene.querySelector('.bespoke-caption')
    const dots = [...scene.querySelectorAll('.bespoke-dots span')]
    const panel = section.querySelector('.bespoke-panel')
    const form = panel.querySelector('form')
    const price = panel.querySelector('.bespoke-price')
    const card = collection.querySelector('.card[data-product="'+id+'"]')
    const choice = {...config.choice}
    const {image} = config
    const photos = {}
    let geometry = null

    // 사진마다 캔버스 하나. 금색 픽셀과 원석 픽셀을 한 번 골라 두고, 선택이 바뀌면 그 픽셀만 다시 칠한다.
    for (const [key, info] of Object.entries(config.photos)) {
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      holder.append(canvas)
      const entry = photos[key] = {canvas, pixels:null}
      const source = new Image()
      source.onload = () => {
        const context = canvas.getContext('2d', {willReadFrequently:true})
        context.drawImage(source,0,0,image.width,image.height)
        let data
        try { data = context.getImageData(0,0,image.width,image.height) } catch { return }
        const original = new Uint8ClampedArray(data.data)
        const box = info.gold ?? {x0:0, x1:image.width, y0:image.top, y1:image.height}
        const gold = [], stone = []
        for (let y=box.y0; y<box.y1; y++) {
          for (let x=box.x0; x<box.x1; x++) {
            const i = (y*image.width+x)*4
            const r = original[i], g = original[i+1], b = original[i+2]
            const max = Math.max(r,g,b), min = Math.min(r,g,b)
            if (!max || max===min) continue
            const saturation = (max-min)/max, value = max/255
            let hue = max===r ? ((g-b)/(max-min))%6 : max===g ? (b-r)/(max-min)+2 : (r-g)/(max-min)+4
            hue = (hue*60+360)%360
            const s = info.stone
            const inStone = !s || ((x-s.x)/s.rx)**2+((y-s.y)/s.ry)**2 < 1
            if (inStone && hue>190 && hue<270) {
              const weight = smoothstep(.18,.38,saturation)
              if (weight>0) stone.push(i,weight)
            } else if (hue>22 && hue<62) {
              const weight = smoothstep(...(info.sat ?? [.27,.42]),saturation)*smoothstep(.16,.3,value)
              if (weight>0) gold.push(i,weight)
            }
          }
        }
        entry.pixels = {context, data, original, gold, stone}
        recolor()
      }
      source.src = info.src
    }

    function recolor() {
      const shown = config.photo(choice)
      for (const [key, {canvas, pixels}] of Object.entries(photos)) {
        canvas.classList.toggle('is-shown',key===shown)
        if (!pixels) continue
        const {context, data, original, gold, stone} = pixels
        const out = data.data
        out.set(original)
        const paint = (list, target) => {
          if (!target) return
          for (let k=0; k<list.length; k+=2) {
            const i = list[k], w = list[k+1]
            const [r,g,b] = target(original[i],original[i+1],original[i+2])
            out[i] += (r-out[i])*w
            out[i+1] += (g-out[i+1])*w
            out[i+2] += (b-out[i+2])*w
          }
        }
        paint(gold,metals[choice.metal].paint)
        paint(stone,stones[config.stone(choice)]?.paint)
        context.putImageData(data,0,0)
      }
    }

    function layout() {
      const width = pinned.clientWidth, height = pinned.clientHeight
      const top = header.offsetHeight
      // 창이 좁으면 옵션 패널이 들어갈 자리를 더 준다.
      const sceneWidth = Math.round(width*(width<1100 ? .58 : 2/3))
      const sceneHeight = height-top
      const cropHeight = image.height-image.top
      const scale = Math.max(sceneWidth/image.sceneWidth, sceneHeight/cropHeight)
      const left = (sceneWidth-image.sceneWidth*scale)/2
      const offset = -image.top*scale+(sceneHeight-cropHeight*scale)/2
      section.style.setProperty('--header',top+'px')
      section.style.setProperty('--scene',sceneWidth+'px')
      holder.style.width = image.width*scale+'px'
      holder.style.height = image.height*scale+'px'
      holder.style.transform = 'translate('+left+'px,'+offset+'px)'
      const {land} = config
      geometry = {x:left+land.x*scale, y:top+offset+land.y*scale, width:land.width*scale, height:land.height*scale}
    }

    function custom() {
      return {metal:metals[choice.metal].rgb ?? undefined, ...config.custom(choice)}
    }

    function render(amount) {
      const on = amount>0
      card.classList.toggle('bespoke-source',amount>.03)
      section.hidden = !on
      if (!on) return
      if (!geometry) layout()
      const travel = fade(amount,0,.62)
      const dissolve = fade(amount,.5,.86)
      section.style.setProperty('--wash',fade(amount,0,.45))
      section.style.setProperty('--panel',fade(amount,.6,.92))
      holder.style.opacity = dissolve
      panel.inert = amount<.9
      if (dissolve>=1) return

      // 카드 속 3D → 사진 속 같은 자리. 비율은 끝 상자 그대로 두고 카드 안에 맞춘다.
      const bounds = pinned.getBoundingClientRect()
      const from = card.querySelector('.photo').getBoundingClientRect()
      const ratio = geometry.width/geometry.height
      const startWidth = Math.min(from.width, from.height*ratio)
      const start = {
        x:from.left-bounds.left+(from.width-startWidth)/2,
        y:from.top-bounds.top+(from.height-startWidth/ratio)/2,
        width:startWidth
      }
      const between = (a,b) => a+(b-a)*travel
      const width = between(start.width,geometry.width)
      const density = Math.min(2,devicePixelRatio||1)
      const canvasWidth = Math.round(geometry.width*density), canvasHeight = Math.round(geometry.height*density)
      if (flyCanvas.width!==canvasWidth) flyCanvas.width = canvasWidth
      if (flyCanvas.height!==canvasHeight) flyCanvas.height = canvasHeight
      flyer.hidden = false
      flyer.style.width = width+'px'
      flyer.style.height = width/ratio+'px'
      flyer.style.transform = 'translate('+between(start.x,geometry.x)+'px,'+between(start.y,geometry.y)+'px)'
      flyer.style.opacity = fade(amount,0,.03)*(1-dissolve)
      if (draw===undefined) {
        try { draw = makeJewel(flyCanvas) } catch { draw = null }
      }
      const swing = Math.sin(travel*Math.PI), {pose} = config
      if (draw) draw(config.weights,pose.time,0,pose.tiltX-.1*swing,pose.tiltY+.03*swing,0,null,null,custom())
    }

    function total() {
      return items[id].price+config.total(choice)
    }
    function refresh() {
      form.elements['metal-label'].value = metals[choice.metal].label
      config.show(choice,form,panel)
      caption.textContent = config.caption(choice)
      price.textContent = money(total())
    }
    function showStep(index) {
      dots.forEach((dot,i) => dot.classList.toggle('is-active',i===index))
    }

    form.addEventListener('input',event => {
      const {name, value} = event.target
      if (name==='metal') choice.metal = value
      else if (!config.read(choice,name,value)) return
      recolor()
      refresh()
      if (progress>0 && progress<1) update(lastPast)
    })
    for (const type of ['focusin','pointerover']) {
      form.addEventListener(type,event => {
        const step = event.target.closest('[data-step]')
        if (step) showStep(Number(step.dataset.step))
      })
    }
    form.addEventListener('submit',event => {
      event.preventDefault()
      cart.push({p:id, price:total(), spec:config.spec(choice)})
      window.update()
      bag()
    })
    refresh()
    showStep(0)
    return {render, forget:() => { geometry = null }}
  }

  const areas = {}
  for (const id of Object.keys(configs)) areas[id] = makeArea(Number(id), configs[id])

  let hovered = null
  let chosen = null     // 카드 id(맞춤 제작) · 'story'(원석 → 각인 → 선물) · null(자리 없음)
  let progress = 0
  let lastPast = 0
  let draw

  // 고른 것에 맞춰 스크롤할 자리를 붙인다. 바뀐 게 있으면 true.
  function choose(next) {
    if (next===chosen) return false
    chosen = next
    journey.classList.toggle('has-room',areas[next]!==undefined)
    journey.classList.toggle('has-story',next==='story')
    return true
  }

  // 컬렉션 카드의 3D 미리보기가 바뀔 때 불린다(id 또는 null).
  function hover(id) {
    hovered = wide.matches && areas[id] ? id : null
    if (!wide.matches) return
    if (lastPast<=.002) {
      if (choose(hovered ?? 'story')) followScroll()
      return
    }
    // 휠의 관성으로 컬렉션 끝을 살짝 지나 원석 장면이 시작되기 전(컬렉션이 그대로 보이는 구간)이라면,
    // 커서를 올린 카드의 맞춤 제작으로 바꾸고 컬렉션 끝 지점으로 맞춘다.
    if (chosen==='story' && hovered!==null && lastPast<story.hold) {
      choose(hovered)
      const stop = collectionStop.getBoundingClientRect().top+scrollY
      if (scrollY>stop) scrollTo({top:stop, behavior:'instant'})
      followScroll()
    }
  }

  // past: 컬렉션 끝 지점을 지나 스크롤한 거리(화면 높이 단위).
  // 컬렉션을 얼마나 가릴지(0~1)를 돌려준다.
  function update(past) {
    lastPast = past
    if (!wide.matches) choose(null)
    else if (past<=.002) choose(hovered ?? 'story')
    flyer.hidden = true
    progress = areas[chosen] ? Math.min(1,past/LENGTH) : 0
    for (const [id, area] of Object.entries(areas)) area.render(Number(id)===chosen ? progress : 0)
    story.render(chosen==='story' ? past : 0)
    return chosen==='story' ? fade(past,story.hold,story.hold+.8) : progress
  }

  // 지금 붙어 있는 스크롤 자리(화면 수)
  function roomLength() {
    return areas[chosen] ? LENGTH : chosen==='story' ? story.length : 0
  }

  wide.addEventListener('change',() => { hover(null); followScroll() })
  new ResizeObserver(() => {
    for (const area of Object.values(areas)) area.forget()
    if (progress>0) update(lastPast)
  }).observe(pinned)

  return {update, hover, roomLength}
}
